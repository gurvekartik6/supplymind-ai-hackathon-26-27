"""Internal disruption triage with an append-only decision ledger."""
from typing import Literal
from pydantic import Field
from fastapi import Depends
from sqlalchemy import select,func
from .db import *
from .main import app,P,db,org_context,lock_org,owned,guard,audit,error,output,Schema
from .notification_service import deliver
MANAGE={'admin','manager'}
TRIAGE=MANAGE|{'procurement','warehouse','logistics'}

class IncidentDecision(Schema):
    action:Literal['assign','escalate','resolve']
    assignee_id:str|None=None
    reason:str=Field(min_length=3,max_length=500)

def state(s,oid,did):
    row=s.scalar(select(Audit).where(Audit.org_id==oid,Audit.action=='disruption.decision',Audit.detail['incident_id'].as_string()==did).order_by(Audit.detail['revision'].as_integer().desc()).limit(1))
    return row.detail if row else {'revision':0,'assignee_id':None,'escalated':False}

@app.get(P+'/disruption-register')
def register(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id
    disruptions=s.scalars(select(Disruption).where(Disruption.org_id==oid).order_by(Disruption.id)).all()
    if not disruptions:return []
    order_ids={d.order_id for d in disruptions}
    orders={o.id:o for o in s.scalars(select(Order).where(Order.org_id==oid,Order.id.in_(order_ids)))}
    incident_ids={d.id for d in disruptions}
    latest_decisions={}
    for row in s.scalars(select(Audit).where(Audit.org_id==oid,Audit.action=='disruption.decision',Audit.detail['incident_id'].as_string().in_(incident_ids)).order_by(Audit.detail['revision'].as_integer())):
        did=row.detail.get('incident_id')
        if did:latest_decisions[did]=row.detail
    assignee_ids={st.get('assignee_id') for st in latest_decisions.values() if st.get('assignee_id')}
    members={m.user_id:m for m in s.scalars(select(Membership).where(Membership.org_id==oid,Membership.user_id.in_(assignee_ids)))} if assignee_ids else {}
    users={u.id:u for u in s.scalars(select(User).where(User.id.in_(members.keys())))} if members else {}
    result=[]
    for d in disruptions:
        order=orders.get(d.order_id)
        if not order:error(404,'Record not found')
        st=latest_decisions.get(d.id,{'revision':0,'assignee_id':None,'escalated':False})
        member=members.get(st.get('assignee_id'))
        actor=users.get(member.user_id) if member else None
        result.append({**output(d),'customer':order.customer,'order_status':order.status,'assignee':actor.name if actor else None,'assignment_active':bool(member and member.role in TRIAGE),'decision':st})
    return result

@app.post(P+'/disruptions/{incident_id}/decision')
def decide(incident_id:str,data:IncidentDecision,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,TRIAGE);oid=ctx[1].org_id;lock_org(s,oid);d=owned(s,Disruption,incident_id,oid)
    if d.status=='RESOLVED':error(409,'Resolved incident cannot be changed')
    current=state(s,oid,d.id);reason=data.reason.strip()
    if len(reason)<3:error(422,'Decision reason required')
    detail={**current,'incident_id':d.id,'revision':current['revision']+1,'decision':data.action,'reason':reason}
    actor=ctx[0].id
    if data.action=='assign':
        guard(ctx,MANAGE)
        member=s.scalar(select(Membership).where(Membership.org_id==oid,Membership.user_id==data.assignee_id))
        if not member or member.role not in TRIAGE:error(422,'Choose an authorized organization member')
        detail.update({'assignee_id':member.user_id,'escalated':False})
        recipients=[member.user_id]
    elif data.action=='escalate':
        if data.assignee_id:error(422,'Assignment is a separate decision')
        if ctx[1].role not in MANAGE and current.get('assignee_id')!=actor:error(403,'Only assigned owner or manager can escalate')
        if current['escalated']:error(409,'Incident already escalated')
        detail['escalated']=True
        recipients=list(s.scalars(select(Membership.user_id).where(Membership.org_id==oid,Membership.role.in_(MANAGE))))
    else:
        guard(ctx,MANAGE)
        if data.assignee_id:error(422,'Assignment is a separate decision')
        order=owned(s,Order,d.order_id,oid)
        if order.status=='DELIVERED':basis='ORDER_DELIVERED'
        elif d.kind=='INVENTORY_SHORTAGE':
            available=s.scalar(select(func.coalesce(func.sum(Stock.quantity-Stock.reserved),0)).where(Stock.org_id==oid,Stock.product_id==order.product_id))
            if order.status!='OPEN' or available<order.quantity:error(409,'Shortage not reconciled; verify fulfillment or available stock')
            basis='AVAILABLE_STOCK_RECONCILED'
        elif d.kind=='TRANSPORT_DELAY':
            shipments=s.scalars(select(Shipment).where(Shipment.org_id==oid,Shipment.order_id==order.id)).all()
            if not shipments or any(x.status=='DELAYED' for x in shipments):error(409,'Recorded transport delay remains unresolved')
            basis='RECORDED_SHIPMENT_STATUS_RECONCILED'
        else:
            # Supplier and demand changes require an authorized human attestation;
            # no external confirmation or automatically verified cause is claimed.
            basis='MANAGER_ATTESTATION'
        d.status='RESOLVED';detail['resolution_basis']=basis
        recipients=[current['assignee_id']] if current.get('assignee_id') else []
    audit(s,ctx,'disruption.decision',detail)
    for recipient in recipients:
        deliver(s,oid,recipient,actor,'incident:'+d.id+':'+str(detail['revision']),'DISRUPTION_UPDATE','Disruption '+data.action,'Review the recorded decision and current evidence in Disruption monitor.',d.id)
    s.flush();return {'incident':output(d),'decision':detail}
