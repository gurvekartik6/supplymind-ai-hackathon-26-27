"""Scoped master data maintenance, reporting and account controls."""
from fastapi import Depends,Query,Response,Request
from pydantic import Field
from sqlalchemy import select,func,delete,update
from argon2.exceptions import VerificationError,InvalidHashError
from .db import *
from .main import app,P,db,org_context,user,guard,lock_org,owned,output,audit,error,Schema,PLAN,MODELS,PH,login_cookie,digest,COOKIE

class ProfileInput(Schema):
    name:str=Field(min_length=1,max_length=120)
class PasswordInput(Schema):
    current_password:str=Field(min_length=1,max_length=128)
    new_password:str=Field(min_length=12,max_length=128)
class ProductUpdate(Schema):
    name:str=Field(min_length=1,max_length=120)
    sku:str=Field(min_length=1,max_length=60)
class SupplierUpdate(Schema):
    name:str=Field(min_length=1,max_length=120)
    active:bool
class WarehouseUpdate(Schema):
    name:str=Field(min_length=1,max_length=120)
class MemberUpdate(Schema):
    role:str
class BudgetInput(Schema):
    budget_paise:int=Field(ge=0,le=10**14)

@app.post('/api/v1/auth/profile')
def profile(data:ProfileInput,u=Depends(user,scope="function"),s=Depends(db,scope="function")):
    u.name=data.name.strip()
    if not u.name:error(422,'Name required')
    return {'id':u.id,'name':u.name}
@app.post('/api/v1/auth/change-password')
def password(data:PasswordInput,response:Response,u=Depends(user,scope="function"),s=Depends(db,scope="function")):
    current=s.scalar(select(User).where(User.id==u.id).with_for_update().execution_options(populate_existing=True))
    try:valid=PH.verify(current.password_hash,data.current_password)
    except (VerificationError,InvalidHashError):valid=False
    if not valid:error(401,'Invalid current password')
    current.password_hash=PH.hash(data.new_password)
    s.execute(delete(LoginSession).where(LoginSession.user_id==u.id))
    s.execute(delete(AccountToken).where(AccountToken.user_id==u.id))
    s.execute(update(McpCredential).where(McpCredential.user_id==u.id,McpCredential.revoked_at.is_(None)).values(revoked_at=now()))
    login_cookie(s,current,response)
    return {'status':'password_changed','other_sessions_revoked':True}
@app.post('/api/v1/auth/revoke-other-sessions')
def revoke(request:Request,u=Depends(user,scope="function"),s=Depends(db,scope="function")):
    current=digest(request.cookies.get(COOKIE,''))
    result=s.execute(delete(LoginSession).where(LoginSession.user_id==u.id,LoginSession.token_hash!=current))
    return {'revoked':result.rowcount}

def edit(s,ctx,model,id,data,roles,action):
    guard(ctx,roles);oid=ctx[1].org_id;lock_org(s,oid);item=owned(s,model,id,oid)
    values=data.model_dump()
    for key,value in values.items():
        if isinstance(value,str):
            value=value.strip()
            if not value:error(422,'Empty field')
        setattr(item,key,value)
    s.flush();audit(s,ctx,action,{'id':id,'fields':list(values)});return output(item)
@app.post(P+'/products/{record_id}')
def product(record_id:str,data:ProductUpdate,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    return edit(s,ctx,Product,record_id,data,PLAN,'product.updated')
@app.post(P+'/suppliers/{record_id}')
def supplier(record_id:str,data:SupplierUpdate,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    return edit(s,ctx,Supplier,record_id,data,PLAN,'supplier.updated')
@app.post(P+'/warehouses/{record_id}')
def warehouse(record_id:str,data:WarehouseUpdate,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    return edit(s,ctx,Warehouse,record_id,data,{'admin','manager','warehouse'},'warehouse.updated')
@app.post(P+'/budget')
def budget(data:BudgetInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin','finance'});org=lock_org(s,ctx[1].org_id)
    if not org.demo:error(403,'Demo organization required')
    if data.budget_paise<org.committed_paise:error(409,'Budget cannot be lower than commitments')
    org.budget_paise=data.budget_paise;audit(s,ctx,'budget.updated',{'budget_paise':data.budget_paise});return output(org)
@app.post(P+'/members/{member_user_id}/role')
def role(member_user_id:str,data:MemberUpdate,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin'});oid=ctx[1].org_id;lock_org(s,oid)
    if data.role not in {'manager','procurement','warehouse','logistics','finance','auditor'}:error(422,'Invalid staff role')
    row=s.scalar(select(Membership).where(Membership.org_id==oid,Membership.user_id==member_user_id))
    if not row:error(404,'Member not found')
    if row.role=='admin' or member_user_id==ctx[0].id:error(403,'Administrator membership protected')
    row.role=data.role;audit(s,ctx,'member.role_changed',{'member_id':row.id,'role':row.role});return output(row)
@app.post(P+'/members/{member_user_id}/remove')
def remove(member_user_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin'});oid=ctx[1].org_id;lock_org(s,oid)
    row=s.scalar(select(Membership).where(Membership.org_id==oid,Membership.user_id==member_user_id))
    if not row:error(404,'Member not found')
    if row.role=='admin' or member_user_id==ctx[0].id:error(403,'Administrator membership protected')
    s.delete(row);audit(s,ctx,'member.removed',{'user_id':member_user_id});return {'removed':True}
@app.get(P+'/records-page/{kind}')
def page(kind:str,limit:int=Query(50,ge=1,le=100),offset:int=Query(0,ge=0,le=100000),q:str=Query('',max_length=120),sort:str='id',descending:bool=False,status:str=Query('',max_length=40),ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    from .main import scoped_records
    model,stmt=scoped_records(kind,ctx);oid=ctx[1].org_id
    cols={c.name:c for c in model.__table__.columns}
    if sort not in cols or sort not in {'id','name','sku','code','status','created_at','at','quantity','lead_days','price_paise'}:error(422,'Unsupported sort')
    from sqlalchemy import or_,String
    searchable=[c for c in cols.values() if isinstance(c.type,String) and c.name in {'name','sku','code','status','kind','customer'}]
    if status:
        if 'status' in cols:stmt=stmt.where(cols['status']==status)
        elif 'active' in cols and status in ('ACTIVE','INACTIVE'):stmt=stmt.where(cols['active']==(status=='ACTIVE'))
        else:error(422,'Unsupported status filter')
    if q:
        conditions=[c.icontains(q,autoescape=True) for c in searchable]
        if kind in ('inventory','orders','offers'):
            conditions.append(model.product_id.in_(select(Product.id).where(Product.org_id==oid,or_(Product.name.icontains(q,autoescape=True),Product.sku.icontains(q,autoescape=True)))))
        if kind=='inventory':
            conditions.append(Stock.warehouse_id.in_(select(Warehouse.id).where(Warehouse.org_id==oid,Warehouse.name.icontains(q,autoescape=True))))
        if kind=='offers':
            conditions.append(Offer.supplier_id.in_(select(Supplier.id).where(Supplier.org_id==oid,Supplier.name.icontains(q,autoescape=True))))
        if conditions:stmt=stmt.where(or_(*conditions))
        else:error(422,'Search is not supported for this record type')
    total=s.scalar(select(func.count()).select_from(stmt.subquery()))
    col=cols[sort];stmt=stmt.order_by(col.desc() if descending else col.asc(),model.id).offset(offset).limit(limit)
    return {'items':[output(x) for x in s.scalars(stmt)],'total':total,'offset':offset,'limit':limit}
@app.get(P+'/reports/summary')
def report(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id;org=s.get(Organization,oid)
    def counts(model,column):
        return {str(k):v for k,v in s.execute(select(column,func.count()).where(model.org_id==oid).group_by(column))}
    return {'orders_by_status':counts(Order,Order.status),'disruptions_by_status':counts(Disruption,Disruption.status),'plans_by_status':counts(Plan,Plan.status),'shipments_by_status':counts(Shipment,Shipment.status),'inventory_units':s.scalar(select(func.coalesce(func.sum(Stock.quantity),0)).where(Stock.org_id==oid)),'reserved_units':s.scalar(select(func.coalesce(func.sum(Stock.reserved),0)).where(Stock.org_id==oid)),'budget_paise':org.budget_paise,'committed_paise':org.committed_paise,'remaining_paise':org.budget_paise-org.committed_paise}
@app.get(P+'/reports/summary.csv')
def report_csv(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    import csv,io
    from fastapi.responses import Response
    data=report(ctx,s);stream=io.StringIO(newline='')
    writer=csv.writer(stream)
    writer.writerow(['Category','Metric','Value','Unit'])
    for key,value in data.items():
        if isinstance(value,dict):
            for label,count in sorted(value.items()):
                # Status labels are stored operational values. Escape formula prefixes.
                label=str(label)
                if label.startswith(('=','+','-','@','\t','\r','\n')):label="'"+label
                writer.writerow([key,label,count,'records'])
        elif key.endswith('_paise'):
            writer.writerow(['budget',key.removesuffix('_paise'),str(value//100)+'.'+str(value%100).zfill(2),'INR'])
        else:writer.writerow(['inventory',key,value,'units'])
    return Response(stream.getvalue(),media_type='text/csv',headers={'Content-Disposition':'attachment; filename="supplymind-summary.csv"','Cache-Control':'no-store'})
@app.get(P+'/reports/summary.pdf')
def report_pdf(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    from io import BytesIO
    from datetime import datetime,timezone
    from fastapi.responses import Response
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle
    data=report(ctx,s);buffer=BytesIO()
    styles=getSampleStyleSheet()
    rows=[['Category','Metric','Value','Unit']]
    for key,value in data.items():
        if isinstance(value,dict):
            for label,count in sorted(value.items()):rows.append([key.replace('_by_status','').title(),str(label)[:80],str(count),'records'])
        elif key.endswith('_paise'):rows.append(['Budget',key.removesuffix('_paise').replace('_',' ').title(),f'{value//100:,}.{value%100:02d}','INR'])
        else:rows.append(['Inventory',key.replace('_',' ').title(),str(value),'units'])
    table=Table(rows,colWidths=[100,190,105,65],repeatRows=1)
    table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#123b49')),('TEXTCOLOR',(0,0),(-1,0),colors.white),('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#eef4f5')]),('VALIGN',(0,0),(-1,-1),'TOP'),('FONTSIZE',(0,0),(-1,-1),9),('BOTTOMPADDING',(0,0),(-1,-1),9)]))
    doc=SimpleDocTemplate(buffer,pagesize=A4,title='SupplyMind AI operational summary',author='SupplyMind AI',leftMargin=50,rightMargin=50,topMargin=48,bottomMargin=48)
    doc.build([Paragraph('SupplyMind AI',styles['Title']),Paragraph('Operational summary',styles['Heading2']),Paragraph('Generated '+datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),styles['Normal']),Spacer(1,14),table,Spacer(1,12),Paragraph('Recorded internal operations only. This report does not establish external supplier or carrier commitments.',styles['Normal'])])
    return Response(buffer.getvalue(),media_type='application/pdf',headers={'Content-Disposition':'attachment; filename="supplymind-summary.pdf"','Cache-Control':'no-store'})
@app.get(P+'/approvals')
def approvals(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id
    return {'recovery_plans':[output(x) for x in s.scalars(select(Plan).where(Plan.org_id==oid,Plan.status.in_(['AWAITING_APPROVAL','APPROVED'])))],'operations':[output(x) for x in s.scalars(select(BusinessOperation).where(BusinessOperation.org_id==oid,BusinessOperation.status.in_(['AWAITING_APPROVAL','APPROVED'])))]}

@app.get(P+'/system-status')
def system_status(request:Request,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    import os
    from .account_recovery import configured
    guard(ctx,{'admin','manager','auditor'})
    oid=ctx[1].org_id
    def counts(model,column):
        return {str(k):v for k,v in s.execute(select(column,func.count()).where(model.org_id==oid).group_by(column))}
    worker=getattr(request.app.state,'worker_status',None)
    last_event=s.scalar(select(func.max(DomainEvent.processed_at)).where(DomainEvent.org_id==oid,DomainEvent.status=='PROCESSED'))
    last_step=s.scalar(select(func.max(Audit.at)).where(Audit.org_id==oid,Audit.action=='workflow.step_completed'))
    pool=engine.pool
    pool_metrics={key:getattr(pool,key)() for key in ('size','checkedin','checkedout','overflow') if callable(getattr(pool,key,None))}
    from time import time
    tick=(worker or {}).get('last_tick')
    worker_age=max(0,int(time()-tick)) if isinstance(tick,(float,int)) else None
    oldest_pending=s.scalar(select(func.min(DomainEvent.created_at)).where(DomainEvent.org_id==oid,DomainEvent.status=='PENDING'))
    return {'database_pool':pool_metrics,'worker_heartbeat_age_seconds':worker_age,'worker_heartbeat_stale':worker_age>120 if worker_age is not None else None,'oldest_pending_event_at':oldest_pending,'email_provider':os.getenv('ACCOUNT_EMAIL_PROVIDER','smtp'),'identity_verification_required':os.getenv('REQUIRE_VERIFIED_EMAIL','false').lower()=='true','last_processed_event_at':last_event,'last_completed_tool_step_at':last_step,'database':engine.dialect.name,'worker':worker or {'state':'NOT_RUNNING_IN_THIS_PROCESS','last_tick':None},
        'jobs_by_status':counts(WorkflowJob,WorkflowJob.status),'events_by_status':counts(DomainEvent,DomainEvent.status),
        'smtp_configured':configured(),'local_model_configured':os.getenv('ENABLE_LOCAL_MODEL','false').lower()=='true' and bool(os.getenv('LOCAL_CHAT_MODEL')),
        'hosted_ai_configured':os.getenv('ENABLE_HOSTED_AI','false').lower()=='true' and os.getenv('ALLOW_HOSTED_AI_DATA','false').lower()=='true' and bool(os.getenv('GEMINI_MODEL') if os.getenv('AI_PROVIDER','openai').lower()=='gemini' else os.getenv('HOSTED_LLM_MODEL')),
        'ai_provider':os.getenv('AI_PROVIDER','openai').lower(),
        'native_mcp_configured':os.getenv('ENABLE_HOSTED_MCP','false').lower()=='true',
        'production_mode':False,'external_transactions_enabled':False,
        'scope':'Configuration flags do not establish provider connectivity; worker status is process-local.'}

@app.post(P+'/runtime/verify')
def verify_runtime(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    """Explicit administrator diagnostics; only a non-business local test prompt."""
    import os
    from .local_model import choose_tools,embedding
    guard(ctx,{'admin'})
    result={'model':'DISABLED','embedding':'DISABLED','external_calls':False}
    if os.getenv('ENABLE_LOCAL_MODEL','false').lower()!='true':return result
    try:
        chosen=choose_tools('Select the listed read-only tool.',[{'name':'get_inventory','description':'Read inventory'}])
        result['model']='VERIFIED' if chosen==['get_inventory'] else 'UNAVAILABLE'
    except RuntimeError:result['model']='UNAVAILABLE'
    if os.getenv('LOCAL_EMBEDDING_MODEL'):
        try:
            name,vector=embedding('SupplyMind local runtime diagnostic')
            result['embedding']='VERIFIED' if len(vector)==768 else 'UNAVAILABLE'
        except RuntimeError:result['embedding']='UNAVAILABLE'
    return result
