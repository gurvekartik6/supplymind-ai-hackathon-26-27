"""Internal lifecycle tools; all mutations are tenant-scoped and audited."""
from pydantic import Field
from sqlalchemy import select,func
from fastapi import Depends
from .db import *
from .main import app,P,db,org_context,guard,lock_org,owned,output,audit,error,Schema,PLAN,MODELS
WAREHOUSE_ROLES={'admin','manager','warehouse'}
class ReserveInput(Schema):
    stock_id:str
    order_id:str
    quantity:int=Field(gt=0,le=10**7)
    request_key:str=Field(min_length=8,max_length=80)
class ReservationRef(Schema):
    reservation_id:str
class QuoteInput(Schema):
    supplier_id:str
    product_id:str
    quantity:int=Field(gt=0,le=10**7)
    deadline_days:int=Field(gt=0,le=3650)
    request_key:str=Field(min_length=8,max_length=80)
class QuoteResponseInput(Schema):
    offer_id:str
    reference:str=Field(min_length=1,max_length=160)
class RuleInput(Schema):
    product_id:str
    daily_demand:int=Field(ge=0,le=10**7)
    replenishment_days:int=Field(ge=0,le=3650)
    safety_stock:int=Field(ge=0,le=10**7)
    penalty_paise_per_unit_day:int=Field(ge=0,le=10**10)
class OperationRef(Schema):
    operation_id:str

def demo(s,oid):
    org=lock_org(s,oid)
    if not org.demo: error(403,'Demonstration organization required')
    return org
@app.post(P+'/manual-reservations',status_code=201)
def reserve(data:ReserveInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,WAREHOUSE_ROLES);oid=ctx[1].org_id;demo(s,oid)
    prior=s.scalar(select(ManualReservation).where(ManualReservation.org_id==oid,ManualReservation.request_key==data.request_key))
    if prior:
        if prior.creator_id!=ctx[0].id or (prior.stock_id,prior.order_id,prior.quantity)!=(data.stock_id,data.order_id,data.quantity): error(409,'Request key reused')
        return output(prior)
    stock=owned(s,Stock,data.stock_id,oid);order=owned(s,Order,data.order_id,oid)
    if order.status!='OPEN' or stock.product_id!=order.product_id: error(409,'Reservation does not match an open order')
    already=s.scalar(select(func.coalesce(func.sum(ManualReservation.quantity),0)).where(ManualReservation.org_id==oid,ManualReservation.order_id==order.id,ManualReservation.status=='ACTIVE'))
    if data.quantity+already>order.quantity or data.quantity>stock.quantity-stock.reserved: error(409,'Reservation exceeds demand or unreserved stock')
    stock.reserved+=data.quantity
    row=ManualReservation(org_id=oid,creator_id=ctx[0].id,status='ACTIVE',**data.model_dump())
    s.add(row);s.flush();audit(s,ctx,'inventory.reserved',{'id':row.id,'quantity':row.quantity});return output(row)
@app.post(P+'/manual-reservations/{reservation_id}/release')
def release(reservation_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,WAREHOUSE_ROLES);oid=ctx[1].org_id;demo(s,oid);row=owned(s,ManualReservation,reservation_id,oid)
    if row.status=='RELEASED': return output(row)
    if row.status!='ACTIVE': error(409,'Reservation not active')
    stock=owned(s,Stock,row.stock_id,oid)
    if stock.reserved<row.quantity: error(409,'Reservation ledger mismatch')
    stock.reserved-=row.quantity;row.status='RELEASED';audit(s,ctx,'inventory.released',{'id':row.id});return output(row)
@app.post(P+'/quote-requests',status_code=201)
def quote(data:QuoteInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,PLAN);oid=ctx[1].org_id;demo(s,oid)
    supplier=owned(s,Supplier,data.supplier_id,oid);owned(s,Product,data.product_id,oid)
    if not supplier.active: error(409,'Supplier inactive')
    old=s.scalar(select(QuoteRequest).where(QuoteRequest.org_id==oid,QuoteRequest.request_key==data.request_key))
    if old:
        if old.creator_id!=ctx[0].id or any(getattr(old,k)!=v for k,v in data.model_dump().items()): error(409,'Request key reused')
        return output(old)
    row=QuoteRequest(org_id=oid,creator_id=ctx[0].id,status='INTERNAL_REQUESTED',**data.model_dump())
    s.add(row);s.flush();audit(s,ctx,'quotation.requested',{'id':row.id,'external_dispatch':False});return output(row)

def quote_evidence(s,oid,quote_id,action):
    return s.scalar(select(Audit).where(Audit.org_id==oid,Audit.action==action,Audit.detail['quote_id'].as_string()==quote_id).order_by(Audit.at.desc(),Audit.id.desc()).limit(1))

def quote_terms(offer):
    return {'offer_id':offer.id,'supplier_id':offer.supplier_id,'product_id':offer.product_id,'price_paise':offer.price_paise,'capacity':offer.capacity,'lead_days':offer.lead_days}

@app.get(P+'/quotation-register')
def quotation_register(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id
    quotes=s.scalars(select(QuoteRequest).where(QuoteRequest.org_id==oid).order_by(QuoteRequest.created_at.desc(),QuoteRequest.id).limit(200)).all()
    if not quotes:return []
    supplier_ids={q.supplier_id for q in quotes}
    product_ids={q.product_id for q in quotes}
    quote_ids={q.id for q in quotes}
    suppliers={sup.id:sup for sup in s.scalars(select(Supplier).where(Supplier.org_id==oid,Supplier.id.in_(supplier_ids)))}
    products={p.id:p for p in s.scalars(select(Product).where(Product.org_id==oid,Product.id.in_(product_ids)))}
    responses={}
    selections={}
    for row in s.scalars(select(Audit).where(Audit.org_id==oid,Audit.action.in_(['quotation.response_recorded','quotation.selected']),Audit.detail['quote_id'].as_string().in_(quote_ids)).order_by(Audit.at.asc(),Audit.id.asc())):
        qid=row.detail.get('quote_id')
        if row.action=='quotation.response_recorded':responses[qid]=row.detail
        else:selections[qid]=row.detail
    result=[]
    for q in quotes:
        supplier=suppliers.get(q.supplier_id)
        product=products.get(q.product_id)
        if not supplier or not product:error(404,'Record not found')
        response=responses.get(q.id)
        selection=selections.get(q.id)
        result.append({**output(q),'supplier':supplier.name,'product':product.name,'response':response,'purchase_operation_id':selection['operation_id'] if selection else None})
    return result

@app.post(P+'/quote-requests/{quote_id}/response')
def record_quote_response(quote_id:str,data:QuoteResponseInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,PLAN);oid=ctx[1].org_id;demo(s,oid);q=owned(s,QuoteRequest,quote_id,oid)
    if q.status!='INTERNAL_REQUESTED':error(409,'Quotation request is not awaiting a response')
    offer=owned(s,Offer,data.offer_id,oid)
    if offer.supplier_id!=q.supplier_id or offer.product_id!=q.product_id:error(422,'Quotation must match the requested supplier and product')
    if not owned(s,Supplier,q.supplier_id,oid).active:error(409,'Supplier inactive')
    reference=data.reference.strip()
    if not reference:error(422,'Response reference required')
    terms=quote_terms(offer)
    detail={'quote_id':q.id,'reference':reference,'terms':terms,'requested_units':q.quantity,'deadline_days':q.deadline_days,'eligible':offer.capacity>=q.quantity and offer.lead_days<=q.deadline_days}
    q.status='RESPONSE_RECORDED';audit(s,ctx,'quotation.response_recorded',detail);s.flush()
    return {'request':output(q),'response':detail}

@app.post(P+'/quote-requests/{quote_id}/select')
def select_quote(quote_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    from .operations import propose,OperationInput,Procurement
    guard(ctx,PLAN);oid=ctx[1].org_id;demo(s,oid);q=owned(s,QuoteRequest,quote_id,oid)
    if q.status=='SELECTED':
        selected=quote_evidence(s,oid,q.id,'quotation.selected')
        if not selected:error(409,'Selection ledger missing')
        return {'request':output(q),'operation':output(owned(s,BusinessOperation,selected.detail['operation_id'],oid)),'replayed':True}
    if q.status!='RESPONSE_RECORDED':error(409,'Record a response before selecting a quotation')
    response=quote_evidence(s,oid,q.id,'quotation.response_recorded')
    if not response:error(409,'Response ledger missing')
    terms=response.detail['terms'];offer=owned(s,Offer,terms['offer_id'],oid)
    if quote_terms(offer)!=terms:error(409,'Quotation terms changed; create a fresh request')
    if offer.capacity<q.quantity or offer.lead_days>q.deadline_days:error(409,'Quotation cannot meet requested quantity or deadline')
    operation=propose(OperationInput(request_key='quote-selection:'+q.id,action=Procurement(kind='PROCUREMENT_DRAFT',offer_id=offer.id,quantity=q.quantity)),ctx,s)
    q.status='SELECTED';audit(s,ctx,'quotation.selected',{'quote_id':q.id,'operation_id':operation['id']});s.flush()
    return {'request':output(q),'operation':operation,'replayed':False}

@app.post(P+'/quote-requests/{quote_id}/decline')
def decline_quote(quote_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,PLAN);oid=ctx[1].org_id;demo(s,oid);q=owned(s,QuoteRequest,quote_id,oid)
    if q.status=='DECLINED':return output(q)
    if q.status not in ('INTERNAL_REQUESTED','RESPONSE_RECORDED'):error(409,'Selected quotations require procurement cancellation')
    q.status='DECLINED';audit(s,ctx,'quotation.declined',{'quote_id':q.id});return output(q)

@app.post(P+'/business-rules')
def rule(data:RuleInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin','manager'});oid=ctx[1].org_id;demo(s,oid);owned(s,Product,data.product_id,oid)
    row=s.scalar(select(BusinessRule).where(BusinessRule.org_id==oid,BusinessRule.product_id==data.product_id))
    if not row: row=BusinessRule(org_id=oid,**data.model_dump());s.add(row)
    else:
        for k,v in data.model_dump().items(): setattr(row,k,v)
    s.flush();audit(s,ctx,'business_rule.updated',{'id':row.id});return output(row)
@app.post(P+'/purchase-requests/{operation_id}/cancel')
def cancel(operation_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,PLAN);oid=ctx[1].org_id;demo(s,oid);op=owned(s,BusinessOperation,operation_id,oid)
    if op.kind!='PROCUREMENT_DRAFT': error(422,'Not a procurement draft')
    if op.status=='CANCELLED': return output(op)
    if op.status not in ('AWAITING_APPROVAL','APPROVED','STALE'): error(409,'Only unexecuted purchase requests may be cancelled')
    if op.creator_id!=ctx[0].id and ctx[1].role!='admin': error(403,'Only creator or admin may cancel')
    op.status='CANCELLED';audit(s,ctx,'purchase.cancelled',{'id':op.id});return output(op)
MODELS.update({'manual_reservations':ManualReservation,'quote_requests':QuoteRequest,'business_rules':BusinessRule})
