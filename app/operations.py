"""Tenant-scoped operations with human approval and no external commitments."""
from typing import Literal, Annotated
from pydantic import Field
from sqlalchemy import select
from fastapi import Depends
from .db import *
from .notification_service import approval_requested,status_changed
from .main import app, P, db, org_context, guard, lock_org, owned, audit, output, error, PLAN, APPROVE, Schema, MODELS

class Transfer(Schema):
    kind:Literal['TRANSFER']
    stock_id:str
    destination_warehouse_id:str
    quantity:int=Field(gt=0,le=10**7)
class Receipt(Schema):
    kind:Literal['RECEIPT']
    stock_id:str
    quantity:int=Field(gt=0,le=10**7)
class RecoveryReceipt(Schema):
    kind:Literal['PURCHASE_RECEIPT']
    purchase_id:str
    stock_id:str
    quantity:int=Field(gt=0,le=10**7)
class StandaloneReceipt(Schema):
    kind:Literal['STANDALONE_RECEIPT']
    purchase_operation_id:str
    stock_id:str
    quantity:int=Field(gt=0,le=10**7)
class PurchaseCancellation(Schema):
    kind:Literal['PURCHASE_CANCELLATION']
    purchase_operation_id:str
    reason:str=Field(min_length=3,max_length=500)
class Procurement(Schema):
    kind:Literal['PROCUREMENT_DRAFT']
    offer_id:str
    quantity:int=Field(gt=0,le=10**7)
class Tracking(Schema):
    kind:Literal['SHIPMENT_STATUS']
    shipment_id:str
    status:Literal['IN_TRANSIT','DELAYED','DELIVERED']
class OperationInput(Schema):
    request_key:str=Field(min_length=8,max_length=80)
    action:Annotated[Transfer|Receipt|RecoveryReceipt|StandaloneReceipt|PurchaseCancellation|Procurement|Tracking,Field(discriminator='kind')]
class TransportInput(Schema):
    name:str=Field(min_length=1,max_length=120)
    capacity:int=Field(gt=0,le=10**7)
    cost_paise:int=Field(ge=0,le=10**14)
    lead_days:int=Field(ge=0,le=3650)
ROLES_BY_KIND={'TRANSFER':{'admin','manager','warehouse'},'RECEIPT':{'admin','manager','warehouse'},'PURCHASE_RECEIPT':{'admin','manager','warehouse'},'STANDALONE_RECEIPT':{'admin','manager','warehouse'},'PROCUREMENT_DRAFT':PLAN,'PURCHASE_CANCELLATION':PLAN,'SHIPMENT_STATUS':{'admin','manager','logistics'}}
NEXT={'PLANNED':{'IN_TRANSIT','DELAYED'},'IN_TRANSIT':{'DELAYED','DELIVERED'},'DELAYED':{'IN_TRANSIT','DELIVERED'},'DELIVERED':set()}
def standalone_balance(s,oid,op):
    if op.kind!='PROCUREMENT_DRAFT' or op.status!='EXECUTED' or not op.result:
        error(409,'Executed purchase commitment required')
    # Existing operation rows and stock movements are the durable receipt ledger.
    receipts=[r for r in s.scalars(select(BusinessOperation).where(BusinessOperation.org_id==oid,BusinessOperation.kind=='STANDALONE_RECEIPT',BusinessOperation.status=='EXECUTED')) if r.payload['action']['purchase_operation_id']==op.id]
    received=sum(r.payload['action']['quantity'] for r in receipts)
    cancellations=[r for r in s.scalars(select(BusinessOperation).where(BusinessOperation.org_id==oid,BusinessOperation.kind=='PURCHASE_CANCELLATION',BusinessOperation.status=='EXECUTED')) if r.payload['action']['purchase_operation_id']==op.id]
    cancelled=sum(r.result['cancelled_units'] for r in cancellations)
    remaining=op.result['quantity']-received-cancelled
    if remaining<0:error(409,'Purchase ledger inconsistent')
    return {'ordered_units':op.result['quantity'],'received_units':received,'cancelled_units':cancelled,'remaining_units':remaining,'receipt_ids':sorted(r.id for r in receipts),'cancellation_ids':sorted(r.id for r in cancellations)}

def preview(s,oid,action):
    kind=action['kind']
    if kind=='PURCHASE_CANCELLATION':
        purchase=owned(s,BusinessOperation,action['purchase_operation_id'],oid)
        balance=standalone_balance(s,oid,purchase);remaining=balance['remaining_units']
        if remaining<=0:error(409,'No outstanding units to cancel')
        offer=owned(s,Offer,purchase.result['supplier_offer_id'],oid)
        org=s.get(Organization,oid)
        original_price=purchase.payload['preview']['price_paise']
        refund=remaining*original_price
        if org.committed_paise<refund:error(409,'Committed budget does not reconcile')
        # Release the original internal cost, but do not invent new supplier availability.
        # Supplier capacity must be reconfirmed using the normal quote workflow.
        return {**balance,'refund_paise':refund,'committed_paise':org.committed_paise,'offer_id':offer.id,'capacity_not_restored':True}
    if kind=='STANDALONE_RECEIPT':
        purchase=owned(s,BusinessOperation,action['purchase_operation_id'],oid)
        balance=standalone_balance(s,oid,purchase)
        stock=owned(s,Stock,action['stock_id'],oid);offer=owned(s,Offer,purchase.result['supplier_offer_id'],oid)
        if stock.product_id!=offer.product_id:error(409,'Receiving stock must match purchased product')
        if action['quantity']>balance['remaining_units'] or stock.quantity+action['quantity']>10**7:error(409,'Receipt exceeds outstanding quantity or stock limit')
        return {**balance,'stock_id':stock.id,'quantity_before':stock.quantity,'reserved':stock.reserved}
    if kind=='PURCHASE_RECEIPT':
        from .reconciliation import receipt_preview
        return receipt_preview(s,oid,action)
    if kind in ('TRANSFER','RECEIPT'):
        stock=owned(s,Stock,action['stock_id'],oid)
        if kind=='RECEIPT':
            if stock.quantity+action['quantity']>10**7: error(409,'Stock limit exceeded')
            return {'stock_id':stock.id,'quantity_before':stock.quantity,'reserved':stock.reserved,'quantity_after':stock.quantity+action['quantity']}
        w=owned(s,Warehouse,action['destination_warehouse_id'],oid)
        if w.id==stock.warehouse_id: error(422,'Choose a different warehouse')
        if stock.quantity-stock.reserved<action['quantity']: error(409,'Insufficient unreserved stock')
        dest=s.scalar(select(Stock).where(Stock.org_id==oid,Stock.product_id==stock.product_id,Stock.warehouse_id==w.id))
        if dest and dest.quantity+action['quantity']>10**7: error(409,'Destination stock limit exceeded')
        return {'source_quantity':stock.quantity,'source_reserved':stock.reserved,'destination_quantity':dest.quantity if dest else 0,'destination_stock_id':dest.id if dest else None}
    if kind=='PROCUREMENT_DRAFT':
        offer=owned(s,Offer,action['offer_id'],oid); supplier=owned(s,Supplier,offer.supplier_id,oid)
        if not supplier.active or offer.capacity<action['quantity']: error(409,'Supplier capacity unavailable')
        from .offer_policies import minimums
        minimum=minimums(s,oid,[offer.id]).get(offer.id,{}).get('minimum_order_units',1)
        if action['quantity']<minimum:error(409,'Purchase quantity below recorded supplier minimum')
        org=s.get(Organization,oid); cost=offer.price_paise*action['quantity']
        if cost>org.budget_paise-org.committed_paise: error(409,'Insufficient budget')
        return {'cost_paise':cost,'capacity':offer.capacity,'price_paise':offer.price_paise,'committed_paise':org.committed_paise,'budget_paise':org.budget_paise,**({'minimum_order_units':minimum} if minimum>1 else {})}
    shipment=owned(s,Shipment,action['shipment_id'],oid)
    if action['status'] not in NEXT.get(shipment.status,set()): error(409,'Invalid shipment transition')
    result={'previous_status':shipment.status,'next_status':action['status']}
    if action['status'] in ('IN_TRANSIT','DELIVERED'):
        from .reconciliation import shipment_preview
        result['stock_ledger']=shipment_preview(s,oid,shipment)
    return result
@app.post(P+'/transport-providers',status_code=201)
def provider(data:TransportInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin','manager','logistics'}); oid=ctx[1].org_id; lock_org(s,oid)
    p=TransportProvider(org_id=oid,**data.model_dump()); s.add(p); s.flush(); audit(s,ctx,'transport.created',{'id':p.id}); return output(p)
@app.post(P+'/operations',status_code=201)
def propose(data:OperationInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id; action=data.action.model_dump(); guard(ctx,ROLES_BY_KIND[action['kind']]); org=lock_org(s,oid)
    if not org.demo: error(403,'Demonstration organizations only')
    old=s.scalar(select(BusinessOperation).where(BusinessOperation.org_id==oid,BusinessOperation.request_key==data.request_key))
    if old:
        if old.creator_id!=ctx[0].id or old.payload['action']!=action: error(409,'Request key already used')
        return output(old)
    op=BusinessOperation(org_id=oid,kind=action['kind'],status='AWAITING_APPROVAL',payload={'action':action,'preview':preview(s,oid,action)},creator_id=ctx[0].id,request_key=data.request_key)
    s.add(op); s.flush(); audit(s,ctx,'operation.proposed',{'id':op.id,'kind':op.kind}); approval_requested(s,oid,ctx[0].id,op.id,'operation'); return output(op)
@app.post(P+'/operations/{operation_id}/{decision}')
def decide(operation_id:str,decision:Literal['approve','reject','execute'],ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id; org=lock_org(s,oid); op=owned(s,BusinessOperation,operation_id,oid)
    if not org.demo: error(403,'Demonstration organizations only')
    if op.kind=='PORTFOLIO_RECOVERY':
        from .portfolio import decide as decide_portfolio
        return decide_portfolio(op,decision,ctx,s)
    action=op.payload['action']; kind=op.kind
    if kind not in ROLES_BY_KIND:error(422,'Use the correct operation workflow')
    if decision!='execute':
        guard(ctx,APPROVE)
        if op.creator_id==ctx[0].id: error(403,'Separate approver required')
        if op.status!='AWAITING_APPROVAL': error(409,'Not awaiting approval')
        if decision=='reject': op.status='REJECTED'
        elif now()>=op.created_at+86400:op.status='EXPIRED'
        else:
            if preview(s,oid,action)!=op.payload['preview']: op.status='STALE'
            else: op.status='APPROVED'; op.approver_id=ctx[0].id
    else:
        guard(ctx,ROLES_BY_KIND[kind])
        if op.status=='EXECUTED': return output(op)
        if op.status!='APPROVED' or not op.approver_id: error(409,'Approved operation required')
        from .main import approval_current
        if now()>=op.created_at+86400 or not approval_current(s,oid,op.approver_id,op.creator_id):
            op.status='EXPIRED' if now()>=op.created_at+86400 else 'STALE'
            audit(s,ctx,'operation.invalidated',{'id':op.id,'status':op.status});status_changed(s,oid,op.creator_id,ctx[0].id,op.id,'operation',op.status);return output(op)
        current=preview(s,oid,action)
        if current!=op.payload['preview']: op.status='STALE'
        else:
            q=action.get('quantity',0); result={'external_commitments':False}
            if kind in ('RECEIPT','TRANSFER'):
                stock=owned(s,Stock,action['stock_id'],oid); delta=q if kind=='RECEIPT' else -q; stock.quantity+=delta
                s.add(StockMovement(org_id=oid,operation_id=op.id,stock_id=stock.id,delta=delta))
                if kind=='TRANSFER':
                    dest=s.scalar(select(Stock).where(Stock.org_id==oid,Stock.product_id==stock.product_id,Stock.warehouse_id==action['destination_warehouse_id']))
                    if not dest:
                        dest=Stock(org_id=oid,product_id=stock.product_id,warehouse_id=action['destination_warehouse_id'],quantity=0,reserved=0); s.add(dest); s.flush()
                    dest.quantity+=q; s.add(StockMovement(org_id=oid,operation_id=op.id,stock_id=dest.id,delta=q)); result['destination_stock_id']=dest.id
                result['stock_id']=stock.id; result['quantity_after']=stock.quantity
            elif kind=='PURCHASE_CANCELLATION':
                org.committed_paise-=current['refund_paise']
                result.update({'purchase_operation_id':action['purchase_operation_id'],'cancelled_units':current['remaining_units'],'released_budget_paise':current['refund_paise'],'received_units_retained':current['received_units'],'capacity_not_restored':True})
            elif kind=='STANDALONE_RECEIPT':
                stock=owned(s,Stock,action['stock_id'],oid);stock.quantity+=q
                s.add(StockMovement(org_id=oid,operation_id=op.id,stock_id=stock.id,delta=q))
                result.update({'purchase_operation_id':action['purchase_operation_id'],'stock_id':stock.id,'received_units':q,'remaining_units':current['remaining_units']-q,'quantity_after':stock.quantity})
            elif kind=='PURCHASE_RECEIPT':
                from .reconciliation import receive
                result.update(receive(s,oid,action,op.id))
            elif kind=='PROCUREMENT_DRAFT':
                offer=owned(s,Offer,action['offer_id'],oid); offer.capacity-=q; org.committed_paise+=current['cost_paise']
                result.update({'internal_purchase_reference':op.id,'cost_paise':current['cost_paise'],'quantity':q,'supplier_offer_id':offer.id})
            else:
                shipment=owned(s,Shipment,action['shipment_id'],oid)
                if action['status']=='DELIVERED':
                    from .reconciliation import consume_delivery
                    result.update(consume_delivery(s,oid,shipment,op.id,current['stock_ledger']))
                shipment.status=action['status']
                s.add(ShipmentEvent(org_id=oid,shipment_id=shipment.id,operation_id=op.id,status=shipment.status)); result.update({'shipment_id':shipment.id,'status':shipment.status})
            op.result=result; op.status='EXECUTED'; s.flush()
    audit(s,ctx,'operation.'+decision,{'id':op.id,'status':op.status}); status_changed(s,oid,op.creator_id,ctx[0].id,op.id,'operation',op.status); return output(op)
@app.post(P+'/disruptions/detect')
def detect(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,PLAN); oid=ctx[1].org_id; lock_org(s,oid); created=[]
    from sqlalchemy import func
    available=select(Stock.product_id,func.sum(Stock.quantity-Stock.reserved).label('units')).where(Stock.org_id==oid).group_by(Stock.product_id).subquery()
    shortage_ids=s.scalars(select(Order.id).outerjoin(available,available.c.product_id==Order.product_id).where(Order.org_id==oid,Order.status=='OPEN',func.coalesce(available.c.units,0)<Order.quantity)).all()
    delayed_ids=s.scalars(select(Shipment.order_id).where(Shipment.org_id==oid,Shipment.status=='DELAYED').distinct()).all()
    active={(d.order_id,d.kind) for d in s.scalars(select(Disruption).where(Disruption.org_id==oid,Disruption.status.in_(['OPEN','RECOVERY_PLANNED'])))}
    for kind,ids in [('INVENTORY_SHORTAGE',shortage_ids),('TRANSPORT_DELAY',delayed_ids)]:
        for order_id in ids:
            if (order_id,kind) in active:continue
            d=Disruption(org_id=oid,order_id=order_id,kind=kind);s.add(d);s.flush();created.append(d.id)
            active.add((order_id,kind))
    audit(s,ctx,'disruption.detected',{'ids':created});return {'created':created}
MODELS.update({'operations':BusinessOperation,'stock_movements':StockMovement,'transport-providers':TransportProvider,'shipment_events':ShipmentEvent,'simulation_records':SimulationRecord,'purchase_receipts':PurchaseReceipt})

@app.get(P+'/standalone-purchases')
def standalone_purchases(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id
    ops=s.scalars(select(BusinessOperation).where(BusinessOperation.org_id==oid,BusinessOperation.kind=='PROCUREMENT_DRAFT').order_by(BusinessOperation.created_at.desc(),BusinessOperation.id).limit(200)).all()
    if not ops:return []
    offer_ids={op.payload['action']['offer_id'] for op in ops}
    offers={o.id:o for o in s.scalars(select(Offer).where(Offer.org_id==oid,Offer.id.in_(offer_ids)))}
    supplier_ids={o.supplier_id for o in offers.values()}
    product_ids={o.product_id for o in offers.values()}
    suppliers={sup.id:sup for sup in s.scalars(select(Supplier).where(Supplier.org_id==oid,Supplier.id.in_(supplier_ids)))} if supplier_ids else {}
    products={p.id:p for p in s.scalars(select(Product).where(Product.org_id==oid,Product.id.in_(product_ids)))} if product_ids else {}
    has_executed=any(op.status=='EXECUTED' for op in ops)
    receipts_by_op={}
    cancels_by_op={}
    if has_executed:
        for r in s.scalars(select(BusinessOperation).where(BusinessOperation.org_id==oid,BusinessOperation.kind.in_(['STANDALONE_RECEIPT','PURCHASE_CANCELLATION']),BusinessOperation.status=='EXECUTED')):
            pid=r.payload['action']['purchase_operation_id']
            if r.kind=='STANDALONE_RECEIPT':receipts_by_op.setdefault(pid,[]).append(r)
            else:cancels_by_op.setdefault(pid,[]).append(r)
    result=[]
    for op in ops:
        offer=offers.get(op.payload['action']['offer_id'])
        if not offer:error(404,'Record not found')
        supplier=suppliers.get(offer.supplier_id);product=products.get(offer.product_id)
        if not supplier or not product:error(404,'Record not found')
        balance=None
        if op.status=='EXECUTED':
            if not op.result:error(409,'Executed purchase commitment required')
            received=sum(r.payload['action']['quantity'] for r in receipts_by_op.get(op.id,[]))
            cancelled=sum(r.result['cancelled_units'] for r in cancels_by_op.get(op.id,[]))
            remaining=op.result['quantity']-received-cancelled
            if remaining<0:error(409,'Purchase ledger inconsistent')
            balance={'received_units':received,'cancelled_units':cancelled,'remaining_units':remaining}
        result.append({'id':op.id,'supplier':supplier.name,'product':product.name,'product_id':product.id,'status':('CANCELLED' if balance['cancelled_units'] and not balance['received_units'] else 'PARTIALLY_RECEIVED_CLOSED' if balance['cancelled_units'] else 'RECEIVED' if balance['remaining_units']==0 else 'PARTIALLY_RECEIVED' if balance['received_units'] else 'COMMITTED') if balance else op.status,'quantity':op.payload['action']['quantity'],'cost_paise':op.payload['preview']['cost_paise'],'received_units':balance['received_units'] if balance else 0,'cancelled_units':balance['cancelled_units'] if balance else 0,'remaining_units':balance['remaining_units'] if balance else None,'external_commitments':False})
    return result
