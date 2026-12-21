import os, hashlib, json, secrets, time, re, logging
from contextlib import asynccontextmanager
from pathlib import Path
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError,InvalidHashError
from fastapi import FastAPI, Depends, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy import select, text, func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from .db import *
from .optimizer import optimize
from .notification_service import approval_requested,status_changed
from .auth_limits import LIMITS, consume, ACCOUNT_LIMITS, consume_account,consume_key
from starlette.concurrency import run_in_threadpool

log=logging.getLogger('supplymind.api')
PH=PasswordHasher(); DUMMY=PH.hash('not-a-real-password'); COOKIE='supplymind_session'; TTL=8*3600
ROLES={'admin','manager','procurement','warehouse','logistics','finance','auditor'}
WRITE={'admin','manager','procurement','warehouse','logistics'}; APPROVE={'admin','finance'}; PLAN={'admin','manager','procurement'}
PROD=os.getenv('APP_ENV')=='production'
HOSTED=os.getenv('RENDER','').lower()=='true' or os.getenv('APP_ENV')=='hosted_demo'
def account_email_configured():
 provider=os.getenv('ACCOUNT_EMAIL_PROVIDER','smtp')
 if os.getenv('ENABLE_ACCOUNT_EMAIL','false').lower()!='true':return False
 if provider=='resend':return all(os.getenv(x) for x in ('RESEND_API_KEY','SMTP_FROM'))
 return provider=='smtp' and all(os.getenv(x) for x in ('SMTP_HOST','SMTP_USER','SMTP_PASSWORD','SMTP_FROM'))
if os.getenv('REQUIRE_VERIFIED_EMAIL','false').lower()=='true' and not account_email_configured():raise RuntimeError('Email verification requires configured account email delivery')
if PROD: raise RuntimeError('Pilot release: production disabled until identity verification, rate limiting, PostgreSQL tests and security review are complete')
@asynccontextmanager
async def lifespan(app):
 import asyncio
 from contextlib import AsyncExitStack
 if not HOSTED and not PROD: Base.metadata.create_all(engine)
 async with AsyncExitStack() as stack:
  if os.getenv('ENABLE_HOSTED_MCP','false').lower()=='true':
   from .hosted_mcp import build
   from starlette.routing import Mount
   server,transport=build()
   route=Mount('/mcp',app=transport);app.router.routes.append(route)
   stack.callback(app.router.routes.remove,route)
   await stack.enter_async_context(server.session_manager.run())
  if os.getenv('ENABLE_EMBEDDED_WORKER','false').lower()=='true':
   if engine.dialect.name!='postgresql':raise RuntimeError('Embedded worker requires PostgreSQL')
   from .worker import serve
   stop=asyncio.Event();app.state.worker_status={'state':'STARTING','last_tick':None}
   task=asyncio.create_task(serve(stop,app.state.worker_status))
   async def stop_worker():
    stop.set();await task
   stack.push_async_callback(stop_worker)
  yield

app=FastAPI(title='SupplyMind AI',version='0.1.0',lifespan=lifespan)
STATIC=Path(__file__).parent/'static'
app.mount('/static',StaticFiles(directory=STATIC),name='static')
_HOME_CACHE:dict[str,tuple[tuple[int,int],str]]={}
@app.api_route('/',methods=['GET','HEAD'],include_in_schema=False)
def home():
 # Asset fingerprints prevent mixed old/new frontend bundles after deployment.
 # Cache by file (mtime_ns, size) to avoid re-reading and hashing on every request.
 index_path=STATIC/'index.html'
 js_path=STATIC/'app.js'
 css_path=STATIC/'style.css'
 sig=tuple((p.stat().st_mtime_ns,p.stat().st_size) for p in (index_path,js_path,css_path))
 cached=_HOME_CACHE.get('html')
 if not cached or cached[0]!=sig:
  html=index_path.read_text(encoding='utf-8')
  for filename,fpath in (('app.js',js_path),('style.css',css_path)):
   fp=hashlib.sha256(fpath.read_bytes()).hexdigest()[:16]
   html=html.replace('/static/'+filename,'/static/'+filename+'?v='+fp)
  _HOME_CACHE['html']=(sig,html)
 else:
  html=cached[1]
 return HTMLResponse(html,headers={'Cache-Control':'no-store'})
@app.get('/api/v1/ui-version')
def ui_version():
 return {'workspace':'0.3.1','commit':os.getenv('RENDER_GIT_COMMIT','')[:12],'assets':{f:hashlib.sha256((STATIC/f).read_bytes()).hexdigest()[:16] for f in ('app.js','style.css')}}
def error(code,msg): raise HTTPException(code,msg)
@app.middleware('http')
async def security(request,call_next):
 if request.url.path.startswith('/api/') and request.method not in {'GET','HEAD','OPTIONS'} and request.headers.get('x-supplymind-request')!='1':
  return JSONResponse({'detail':'Missing request protection header'},403)
 if request.method=='POST' and request.url.path in LIMITS:
  try:
   allowed,retry_after=await run_in_threadpool(consume,request.url.path,request.client.host if request.client else 'unknown')
   if allowed and request.url.path in ACCOUNT_LIMITS:
    try: payload=await request.json()
    except (ValueError,UnicodeError): payload=None
    identifier=payload.get('email') if isinstance(payload,dict) else None
    if isinstance(identifier,str) and 0<len(identifier)<=254:
     allowed,retry_after=await run_in_threadpool(consume_account,request.url.path,identifier)
  except SQLAlchemyError:
   return JSONResponse({'detail':'Authentication temporarily unavailable'},503,headers={'Cache-Control':'no-store'})
  if not allowed:
   return JSONResponse({'detail':'Too many authentication requests; try again later'},429,headers={'Retry-After':str(retry_after),'Cache-Control':'no-store'})
 # Limit expensive business operations before entering the tenant transaction.
 if request.method=='POST' and request.url.path.startswith('/api/v1/organizations/'):
  route=request.url.path.split('/')[5:]
  heavy=bool(route and route[0] in {'copilot','agent-team','integrated-planning','integrated-plans','portfolio','digital-simulations','knowledge','tools','action-tools','conversations','workflow-jobs'})
  identity=request.cookies.get(COOKIE,'')
  if identity:
   try:
    allowed,retry=await run_in_threadpool(consume_key,'business-heavy' if heavy else 'business-write',identity,60 if heavy else 180,60)
   except SQLAlchemyError:
    return JSONResponse({'detail':'Business service temporarily unavailable'},503,headers={'Cache-Control':'no-store'})
   if not allowed:return JSONResponse({'detail':'Request limit reached; retry later'},429,headers={'Retry-After':str(retry),'Cache-Control':'no-store'})
 response=await call_next(request)
 response.headers['Permissions-Policy']='camera=(), microphone=(), geolocation=(), payment=()'
 if HOSTED: response.headers['Strict-Transport-Security']='max-age=31536000'
 response.headers['X-Content-Type-Options']='nosniff'; response.headers['X-Frame-Options']='DENY'; response.headers['Referrer-Policy']='same-origin'
 response.headers['Content-Security-Policy']="default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
 if request.url.path.startswith(('/api/','/static/')) or request.url.path=='/': response.headers['Cache-Control']='no-store'
 return response
# Bound request bytes before JSON parsing, including chunked bodies.
from .request_bounds import RequestBounds
app.add_middleware(RequestBounds)
# Correlate all API responses, including rate-limit and request-bound failures.
@app.middleware('http')
async def observe_request(request,call_next):
 correlation=uid()
 request.state.request_id=correlation
 started=time.monotonic()
 try:
  response=await call_next(request)
 except Exception as exc:
  log.error('request_failure request_id=%s error_type=%s',correlation,type(exc).__name__)
  response=JSONResponse({'detail':'Internal service error','code':'INTERNAL_ERROR','request_id':correlation},500)
 response.headers['X-Request-ID']=correlation
 if response.status_code>=400: response.headers['Cache-Control']='no-store'
 log.info('request_id=%s method=%s status=%s duration_ms=%s',correlation,request.method,response.status_code,round((time.monotonic()-started)*1000,2))
 return response

from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.exception_handlers import http_exception_handler, request_validation_exception_handler
from fastapi.exceptions import RequestValidationError

ERROR_CODES={400:'BAD_REQUEST',401:'AUTHENTICATION_REQUIRED',403:'FORBIDDEN',404:'NOT_FOUND',405:'METHOD_NOT_ALLOWED',409:'CONFLICT',413:'PAYLOAD_TOO_LARGE',422:'VALIDATION_ERROR',429:'RATE_LIMITED',503:'SERVICE_UNAVAILABLE'}

@app.exception_handler(StarletteHTTPException)
async def http_error(request,exc):
 response=await http_exception_handler(request,exc)
 if not request.url.path.startswith('/api/'):return response
 return JSONResponse({'detail':exc.detail,'code':ERROR_CODES.get(exc.status_code,'HTTP_ERROR'),'request_id':getattr(request.state,'request_id',None)},status_code=exc.status_code,headers=exc.headers)

@app.exception_handler(RequestValidationError)
async def validation_error(request,exc):
 if not request.url.path.startswith('/api/'):return await request_validation_exception_handler(request,exc)
 # Do not reflect submitted passwords, credentials or arbitrary input values.
 issues=[{'loc':list(e['loc']),'msg':e['msg'],'type':e['type']} for e in exc.errors()]
 return JSONResponse({'detail':issues,'code':'VALIDATION_ERROR','request_id':getattr(request.state,'request_id',None)},422)

@app.exception_handler(IntegrityError)
async def conflict(request,exc):
 return JSONResponse({'detail':'Conflicting or invalid record','code':'RECORD_CONFLICT','request_id':getattr(request.state,'request_id',None)},409)
@app.exception_handler(SQLAlchemyError)
async def db_error(request,exc):
 correlation=getattr(request.state,'request_id',None)
 log.warning('database_failure request_id=%s error_type=%s',correlation,type(exc).__name__)
 return JSONResponse({'detail':'Database operation unavailable','code':'DATABASE_UNAVAILABLE','request_id':correlation},503)
def db(request:Request):
 with Session() as s:
  try:
   if URL.startswith('sqlite') and request.method not in {'GET','HEAD','OPTIONS'}: s.execute(text('BEGIN IMMEDIATE'))
   yield s
   s.commit()
  except Exception:
   s.rollback(); raise

def digest(value): return hashlib.sha256(value.encode()).hexdigest()
def email(value):
 value=value.strip().lower()
 if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',value): error(422,'Invalid email')
 return value
def login_cookie(s,u,response):
 token=secrets.token_urlsafe(32); s.add(LoginSession(token_hash=digest(token),user_id=u.id,expires=now()+TTL)); s.flush()
 response.set_cookie(COOKIE,token,max_age=TTL,httponly=True,secure=(PROD or HOSTED),samesite='strict',path='/')
def user(request:Request,s=Depends(db,scope="function")):
 token=request.cookies.get(COOKIE,'')
 if not token: error(401,'Sign in required')
 sess=s.get(LoginSession,digest(token))
 if not sess or sess.expires<=now(): error(401,'Sign in required')
 u=s.get(User,sess.user_id)
 if not u: error(401,'Sign in required')
 return u

def require_verified(u):
 if os.getenv('REQUIRE_VERIFIED_EMAIL','false').lower()=='true' and u.email_verified_at is None:error(403,'Verify your email before accessing organization records')

def org_context(org_id:str, request:Request, u=Depends(user,scope="function"),s=Depends(db,scope="function")):
 require_verified(u)
 m=s.scalar(select(Membership).where(Membership.user_id==u.id,Membership.org_id==org_id))
 if not m: error(404,'Organization not found')
 if request.method not in {'GET','HEAD','OPTIONS'}:
  lock_org(s,org_id)
  m=s.scalar(select(Membership).where(Membership.user_id==u.id,Membership.org_id==org_id).execution_options(populate_existing=True))
  if not m:error(404,'Organization not found')
 return (u,m)
def guard(ctx,roles):
 if ctx[1].role not in roles: error(403,'Insufficient permission')
def lock_org(s,org_id):
 o=s.scalar(select(Organization).where(Organization.id==org_id).with_for_update())
 if not o: error(404,'Organization not found')
 return o
def owned(s,model,id,org_id):
 obj=s.scalar(select(model).where(model.id==id,model.org_id==org_id))
 if not obj: error(404,'Record not found')
 return obj
def rows(s,model,org_id): return list(s.scalars(select(model).where(model.org_id==org_id).order_by(model.id)))
EVENT_ACTIONS={'inventory.created','inventory.updated','inventory.reserved','inventory.released','offer.created','offer.updated','offer.minimum_order_updated','supplier.updated','order.created','budget.updated','disruption.ticket_created','operation.execute','demo.seeded','extended_demo.seeded'}
def audit(s,ctx,action,detail):
 s.add(Audit(org_id=ctx[1].org_id,actor_id=ctx[0].id,action=action,detail=detail))
 if action in EVENT_ACTIONS: s.add(DomainEvent(org_id=ctx[1].org_id,actor_id=ctx[0].id,event_type=action,payload=detail))
def output(obj): return {c.name:getattr(obj,c.name) for c in obj.__table__.columns}
class Schema(BaseModel): model_config=ConfigDict(extra='forbid')
class Register(Schema):
 email:str=Field(max_length=254); name:str=Field(min_length=1,max_length=120); password:str=Field(min_length=12,max_length=128)
class Login(Schema): email:str=Field(max_length=254); password:str=Field(min_length=1,max_length=128)
class OrgInput(Schema): name:str=Field(min_length=1,max_length=120); budget_paise:int=Field(ge=0,le=10**14); demo:bool=True
class InviteInput(Schema): email:str=Field(max_length=254); role:str
class TokenInput(Schema): token:str=Field(min_length=20,max_length=128)
class ProductInput(Schema): name:str=Field(min_length=1,max_length=120); sku:str=Field(min_length=1,max_length=60)
class NameInput(Schema): name:str=Field(min_length=1,max_length=120)
class StockInput(Schema): product_id:str; warehouse_id:str; quantity:int=Field(ge=0,le=10**7)
class OfferInput(Schema): supplier_id:str; product_id:str; price_paise:int=Field(gt=0,le=10**10); capacity:int=Field(ge=0,le=10**7); lead_days:int=Field(ge=0,le=3650)
class CustomerInput(Schema):
 name:str=Field(min_length=1,max_length=120); code:str=Field(min_length=1,max_length=60)
class CustomerUpdate(CustomerInput):
 active:bool=True
class OrderInput(Schema):
 customer:str|None=Field(default=None,min_length=1,max_length=120); customer_id:str|None=None
 product_id:str; quantity:int=Field(gt=0,le=10**7); deadline_days:int=Field(gt=0,le=3650)
class PlanInput(Schema): order_id:str
class ScenarioInput(Schema): order_id:str; quantity:int|None=Field(default=None,gt=0,le=10**7); deadline_days:int|None=Field(default=None,gt=0,le=3650); budget_paise:int|None=Field(default=None,ge=0,le=10**14)
@app.get('/api/v1/health/live')
def live(): return {'status':'ok','version':'0.1.0'}
@app.get('/api/v1/health/ready')
def ready(request:Request,s=Depends(db,scope="function")):
 s.execute(text('SELECT 1'))
 if HOSTED:
  if engine.dialect.name!='postgresql': error(503,'Hosted demo requires PostgreSQL')
  revision=s.scalar(text('SELECT version_num FROM alembic_version'))
  if revision!='0017_receipts': error(503,'Database schema upgrade required')
 worker=getattr(request.app.state,'worker_status',None)
 return {'status':'ready','database':engine.dialect.name,'mode':'hosted_demo' if HOSTED else 'local_demo','worker_state':worker.get('state') if worker else 'DISABLED','mcp_active':any(getattr(route,'path',None)=='/mcp' for route in request.app.router.routes)}
@app.post('/api/v1/auth/register',status_code=201)
def register(data:Register,response:Response,s=Depends(db,scope="function")):
 u=User(email=email(data.email),name=data.name,password_hash=PH.hash(data.password)); s.add(u); s.flush(); login_cookie(s,u,response); return {'id':u.id,'name':u.name,'email':u.email}
@app.post('/api/v1/auth/login')
def login(data:Login,response:Response,s=Depends(db,scope="function")):
 u=s.scalar(select(User).where(User.email==email(data.email)))
 try: valid=PH.verify(u.password_hash if u else DUMMY,data.password)
 except (VerificationError,InvalidHashError): valid=False
 if not u or not valid: error(401,'Invalid email or password')
 login_cookie(s,u,response); return {'id':u.id,'name':u.name,'email':u.email}
@app.post('/api/v1/auth/logout')
def logout(request:Request,response:Response,s=Depends(db,scope="function")):
 sess=s.get(LoginSession,digest(request.cookies.get(COOKIE,'')))
 if sess: s.delete(sess)
 response.delete_cookie(COOKIE,path='/',secure=(PROD or HOSTED),httponly=True,samesite='strict'); return {'status':'signed_out'}
@app.get('/api/v1/auth/me')
def me(u=Depends(user,scope="function"),s=Depends(db,scope="function")):
 memberships=s.execute(select(Membership,Organization.name).join(Organization,Organization.id==Membership.org_id).where(Membership.user_id==u.id).order_by(Organization.name,Membership.org_id)).all()
 return {'id':u.id,'name':u.name,'email':u.email,'email_verified':u.email_verified_at is not None,'organizations':[{'id':m.org_id,'role':m.role,'name':name} for m,name in memberships]}
@app.post('/api/v1/organizations',status_code=201)
def create_org(data:OrgInput,u=Depends(user,scope="function"),s=Depends(db,scope="function")):
 require_verified(u)
 if not data.demo: error(422,'Only isolated demonstration organizations are enabled')
 o=Organization(**data.model_dump()); s.add(o); s.flush(); m=Membership(org_id=o.id,user_id=u.id,role='admin'); s.add(m); audit(s,(u,m),'organization.created',{'id':o.id}); return output(o)
P='/api/v1/organizations/{org_id}'
@app.post(P+'/invitations',status_code=201)
def invite(data:InviteInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,{'admin'}); oid=ctx[1].org_id; lock_org(s,oid)
 if data.role not in ROLES-{'admin'}: error(422,'Invalid staff role')
 token=secrets.token_urlsafe(32); i=Invitation(org_id=oid,email=email(data.email),role=data.role,token_hash=digest(token),expires=now()+86400); s.add(i); s.flush(); audit(s,ctx,'invitation.created',{'id':i.id,'role':i.role}); return {'token':token,'expires':i.expires,'delivery':'Copy privately to intended staff; email adapter not configured'}
@app.post('/api/v1/invitations/accept')
def accept(data:TokenInput,u=Depends(user,scope="function"),s=Depends(db,scope="function")):
 require_verified(u)
 i=s.scalar(select(Invitation).where(Invitation.token_hash==digest(data.token)).with_for_update())
 if not i or i.used or i.expires<=now() or i.email!=u.email: error(400,'Invalid, expired or mismatched invitation')
 lock_org(s,i.org_id); m=Membership(org_id=i.org_id,user_id=u.id,role=i.role); s.add(m); i.used=True; audit(s,(u,m),'invitation.accepted',{'id':i.id}); return {'org_id':i.org_id,'role':i.role}
def create(s,ctx,model,data,action):
 guard(ctx,WRITE); oid=ctx[1].org_id; lock_org(s,oid)
 for key in ('name','sku','code'):
  if key in data:
   data[key]=data[key].strip()
   if not data[key]: error(422,'Name or code cannot be blank')
 obj=model(org_id=oid,**data); s.add(obj); s.flush(); audit(s,ctx,action,{'id':obj.id}); return output(obj)
@app.post(P+'/products')
def product(data:ProductInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")): guard(ctx,PLAN); return create(s,ctx,Product,data.model_dump(),'product.created')
@app.post(P+'/warehouses')
def warehouse(data:NameInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")): guard(ctx,{'admin','manager','warehouse'}); return create(s,ctx,Warehouse,data.model_dump(),'warehouse.created')
@app.post(P+'/suppliers')
def supplier(data:NameInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")): guard(ctx,PLAN); return create(s,ctx,Supplier,data.model_dump(),'supplier.created')
@app.post(P+'/inventory')
def stock(data:StockInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,{'admin','warehouse','manager'}); oid=ctx[1].org_id; lock_org(s,oid); owned(s,Product,data.product_id,oid); owned(s,Warehouse,data.warehouse_id,oid)
 existing=s.scalar(select(Stock).where(Stock.org_id==oid,Stock.product_id==data.product_id,Stock.warehouse_id==data.warehouse_id))
 if existing:
  if data.quantity<existing.reserved: error(409,'Quantity cannot be less than reservations')
  existing.quantity=data.quantity; audit(s,ctx,'inventory.updated',{'id':existing.id}); return output(existing)
 return create(s,ctx,Stock,data.model_dump(),'inventory.created')
@app.post(P+'/offers')
def offer(data:OfferInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,PLAN); oid=ctx[1].org_id; lock_org(s,oid); owned(s,Supplier,data.supplier_id,oid); owned(s,Product,data.product_id,oid)
 existing=s.scalar(select(Offer).where(Offer.org_id==oid,Offer.supplier_id==data.supplier_id,Offer.product_id==data.product_id))
 if existing:
  for k,v in data.model_dump().items(): setattr(existing,k,v)
  audit(s,ctx,'offer.updated',{'id':existing.id}); return output(existing)
 return create(s,ctx,Offer,data.model_dump(),'offer.created')
@app.post(P+'/customers',status_code=201)
def customer_create(data:CustomerInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,PLAN)
 values=data.model_dump(); values['code']=values['code'].strip().upper(); values['name']=values['name'].strip()
 if not values['code'] or not values['name']: error(422,'Name and code are required')
 return create(s,ctx,Customer,values,'customer.created')
@app.post(P+'/customers/{customer_id}')
def customer_update(customer_id:str,data:CustomerUpdate,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,PLAN); oid=ctx[1].org_id; lock_org(s,oid); c=owned(s,Customer,customer_id,oid)
 code=data.code.strip().upper(); name=data.name.strip()
 if not code or not name: error(422,'Name and code are required')
 c.name=name; c.code=code; c.active=data.active; s.flush()
 audit(s,ctx,'customer.updated',{'id':c.id,'active':c.active}); return output(c)
@app.post(P+'/orders')
def order(data:OrderInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,PLAN); oid=ctx[1].org_id; lock_org(s,oid); owned(s,Product,data.product_id,oid)
 values=data.model_dump()
 if data.customer_id:
  c=owned(s,Customer,data.customer_id,oid)
  if not c.active: error(409,'Customer is inactive')
  values['customer']=c.name
 elif not data.customer or not data.customer.strip(): error(422,'Select a customer or supply a customer name')
 else: values['customer']=data.customer.strip()
 return create(s,ctx,Order,values,'order.created')
@app.post(P+'/demo-seed')
def seed(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 if HOSTED: error(404,'Not available in hosted workspaces')
 guard(ctx,{'admin'}); oid=ctx[1].org_id; o=lock_org(s,oid)
 if not o.demo or rows(s,Product,oid): error(409,'Seed requires empty demonstration organization')
 p=Product(org_id=oid,name='Laptop',sku='LAP-001'); w=Warehouse(org_id=oid,name='Pune warehouse'); s.add_all([p,w]); s.flush(); s.add(Stock(org_id=oid,product_id=p.id,warehouse_id=w.id,quantity=120))
 for name,price,lead in [('Supplier A',3200000,5),('Supplier B',3350000,2),('Supplier C',3100000,7)]:
  sup=Supplier(org_id=oid,name=name); s.add(sup); s.flush(); s.add(Offer(org_id=oid,supplier_id=sup.id,product_id=p.id,price_paise=price,capacity=100,lead_days=lead))
 c=Customer(org_id=oid,name='Fictional electronics retailer',code='DEMO-001'); s.add(c); s.flush()
 order=Order(org_id=oid,customer=c.name,customer_id=c.id,product_id=p.id,quantity=200,deadline_days=3); s.add(order); s.flush(); s.add(Disruption(org_id=oid,order_id=order.id,kind='SUPPLIER_DELAY')); audit(s,ctx,'demo.seeded',{'order_id':order.id}); return {'order_id':order.id}
MODELS={'products':Product,'warehouses':Warehouse,'inventory':Stock,'suppliers':Supplier,'offers':Offer,'customers':Customer,'orders':Order,'disruptions':Disruption,'plans':Plan,'purchases':Purchase,'reservations':Reservation,'shipments':Shipment,'audit':Audit}
def scoped_records(kind,ctx):
 if kind not in MODELS:error(404,'Unknown record type')
 oid=ctx[1].org_id;model=MODELS[kind];stmt=select(model).where(model.org_id==oid)
 if kind in ('audit','domain_events'):guard(ctx,{'admin','auditor','manager'})
 if kind=='agent_runs':stmt=stmt.where(AgentRun.user_id==ctx[0].id)
 if kind=='workflow_jobs':
  guard(ctx,PLAN)
  if ctx[1].role!='admin':stmt=stmt.where(WorkflowJob.requested_by==ctx[0].id)
 return model,stmt
@app.get(P+'/records/{kind}')
def records(kind:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 model,stmt=scoped_records(kind,ctx)
 if kind=='workflow_jobs':stmt=stmt.order_by(WorkflowJob.created_at.desc(),WorkflowJob.id).limit(200)
 else:stmt=stmt.order_by(model.id)
 return [output(x) for x in s.scalars(stmt)]
@app.get(P+'/dashboard')
def dashboard(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 oid=ctx[1].org_id; o=s.get(Organization,oid)
 def count(model,*conditions):
  return select(func.count()).select_from(model).where(model.org_id==oid,*conditions).scalar_subquery()
 expressions={
  'open_orders':count(Order,Order.status=='OPEN'),
  'available_units':select(func.coalesce(func.sum(Stock.quantity-Stock.reserved),0)).where(Stock.org_id==oid).scalar_subquery(),
  'open_disruptions':count(Disruption,Disruption.status.in_(['OPEN','RECOVERY_PLANNED'])),
  'pending_approvals':count(Plan,Plan.status=='AWAITING_APPROVAL')+count(BusinessOperation,BusinessOperation.status=='AWAITING_APPROVAL'),
  'active_shipments':count(Shipment,Shipment.status.in_(['PLANNED','IN_TRANSIT','DELAYED'])),
 }
 metrics=dict(s.execute(select(*(v.label(k) for k,v in expressions.items()))).one()._mapping)
 metrics['available_budget_paise']=o.budget_paise-o.committed_paise
 orders=s.scalars(select(Order).where(Order.org_id==oid,Order.status=='OPEN').order_by(Order.deadline_days,Order.id).limit(5)).all()
 # Combine independent count subqueries into one round trip, preserving each count.
 labels=[(k,v) for k,v in MODELS.items() if k!='audit']
 totals=s.execute(select(*(select(func.count()).select_from(v).where(v.org_id==oid).scalar_subquery().label(k) for k,v in labels))).one()
 return {'organization':o.name,'demo':o.demo,'budget_paise':o.budget_paise,'committed_paise':o.committed_paise,'metrics':metrics,'orders_to_review':[{'id':row.id,'customer':row.customer,'quantity':row.quantity,'deadline_days':row.deadline_days,'status':row.status} for row in orders],'counts':dict(zip((k for k,_ in labels),totals))}
def snapshot(s,oid,order_id):
 o=s.get(Organization,oid); order=owned(s,Order,order_id,oid)
 stocks=[output(x) for x in s.scalars(select(Stock).where(Stock.org_id==oid,Stock.product_id==order.product_id).order_by(Stock.id))]
 offers=[]
 for offer,sup in s.execute(select(Offer,Supplier).join(Supplier,(Supplier.id==Offer.supplier_id)&(Supplier.org_id==oid)).where(Offer.org_id==oid,Offer.product_id==order.product_id).order_by(Offer.id)):
  offers.append({**output(offer),'active':sup.active,'supplier':sup.name})
 from .offer_policies import minimums
 policies=minimums(s,oid,[x['id'] for x in offers])
 for offer in offers:
  minimum=policies.get(offer['id'],{}).get('minimum_order_units',1)
  if minimum>1:offer['minimum_order_units']=minimum
 return {'order':output(order),'stock':stocks,'offers':offers,'budget_paise':o.budget_paise,'committed_paise':o.committed_paise}
def fingerprint(data): return digest(json.dumps(data,sort_keys=True,separators=(',',':')))
@app.post(P+'/simulations')
def simulate(data:ScenarioInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 oid=ctx[1].org_id; lock_org(s,oid); snap=snapshot(s,oid,data.order_id); baseline=optimize(snap)
 if data.quantity is not None: snap['order']['quantity']=data.quantity
 if data.deadline_days is not None: snap['order']['deadline_days']=data.deadline_days
 if data.budget_paise is not None: snap['budget_paise']=data.budget_paise
 return {'mode':'isolated deterministic what-if calculation','baseline':baseline,'scenario':optimize(snap)}
@app.post(P+'/plans')
def plan(data:PlanInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,PLAN); oid=ctx[1].org_id; lock_org(s,oid); snap=snapshot(s,oid,data.order_id)
 if snap['order']['status']!='OPEN': error(409,'Order already planned')
 if s.scalar(select(ManualReservation.id).where(ManualReservation.org_id==oid,ManualReservation.order_id==data.order_id,ManualReservation.status=='ACTIVE').limit(1)): error(409,'Release manual reservations for this order before generating a recovery plan')
 result=optimize(snap); p=Plan(org_id=oid,order_id=data.order_id,creator_id=ctx[0].id,status='AWAITING_APPROVAL' if result['solver_status']=='OPTIMAL' else 'INFEASIBLE',fingerprint=fingerprint(snap),proposal=result,expires=now()+3600); s.add(p); s.flush(); audit(s,ctx,'plan.generated',{'id':p.id,'solver_status':result['solver_status']})
 if p.status=='AWAITING_APPROVAL': approval_requested(s,oid,ctx[0].id,p.id,'recovery plan')
 return output(p)
def plan_inputs_current(s,p):
 from .integrated_execution import current_hash
 return p.fingerprint==current_hash(s,p)
def approval_current(s,oid,approver_id,creator_id):
 if not approver_id or approver_id==creator_id:return False
 return s.scalar(select(Membership.id).where(Membership.org_id==oid,Membership.user_id==approver_id,Membership.role.in_(APPROVE))) is not None

def sync_agent_plan(s,p):
 for run in s.scalars(select(AgentRun).where(AgentRun.org_id==p.org_id,AgentRun.order_id==p.order_id)):
  if run.result.get('plan_id')==p.id:
   run.result={**run.result,'approval_status':p.status,'execution_phase':'VERIFIED' if p.status=='VERIFIED' else 'READY_TO_EXECUTE' if p.status=='APPROVED' else p.status}
class ResumePolicy(Schema):
 enabled:bool
@app.post(P+'/plans/{plan_id}/resume-policy')
def resume_policy(plan_id:str,data:ResumePolicy,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,PLAN);oid=ctx[1].org_id;org=lock_org(s,oid);p=owned(s,Plan,plan_id,oid)
 if not org.demo or p.creator_id!=ctx[0].id:error(403,'Only the internal proposal creator can configure resumption')
 if p.status!='AWAITING_APPROVAL' or p.expires<=now():error(409,'Configure resumption before approval')
 p.proposal={**p.proposal,'auto_resume':data.enabled}
 audit(s,ctx,'plan.resume_policy_updated',{'id':p.id,'enabled':data.enabled})
 return output(p)
@app.post(P+'/plans/{plan_id}/approve')
def approve(plan_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,APPROVE); oid=ctx[1].org_id; lock_org(s,oid); p=owned(s,Plan,plan_id,oid)
 if p.creator_id==ctx[0].id: error(403,'Separate approver required')
 if p.status!='AWAITING_APPROVAL': error(409,'Plan not awaiting approval')
 if p.expires<=now(): p.status='EXPIRED'
 elif not plan_inputs_current(s,p): p.status='STALE'
 else: p.status='APPROVED'; p.approver_id=ctx[0].id
 audit(s,ctx,'plan.approval_result',{'id':p.id,'status':p.status}); status_changed(s,oid,p.creator_id,ctx[0].id,p.id,'recovery plan',p.status); sync_agent_plan(s,p); return output(p)
@app.post(P+'/plans/{plan_id}/reject')
def reject(plan_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,APPROVE); oid=ctx[1].org_id; lock_org(s,oid); p=owned(s,Plan,plan_id,oid)
 if p.creator_id==ctx[0].id: error(403,'Separate approver required')
 if p.status!='AWAITING_APPROVAL': error(409,'Plan not awaiting approval')
 p.status='REJECTED'; audit(s,ctx,'plan.rejected',{'id':p.id}); status_changed(s,oid,p.creator_id,ctx[0].id,p.id,'recovery plan',p.status); sync_agent_plan(s,p); return output(p)
def verify(s,p):
 purchases=list(s.scalars(select(Purchase).where(Purchase.org_id==p.org_id,Purchase.plan_id==p.id))); reservations=list(s.scalars(select(Reservation).where(Reservation.org_id==p.org_id,Reservation.plan_id==p.id))); shipment=s.scalar(select(Shipment).where(Shipment.org_id==p.org_id,Shipment.plan_id==p.id))
 expected_p=sorted((x['offer_id'],x['quantity'],x['cost_paise']) for x in p.proposal['purchases']); actual_p=sorted((x.offer_id,x.quantity,x.cost_paise) for x in purchases); expected_r=sorted((x['stock_id'],x['quantity']) for x in p.proposal['allocations']); actual_r=sorted((x.stock_id,x.quantity) for x in reservations)
 schedule_ok,schedule_id=True,None
 if p.proposal.get('planning_mode')=='integrated':
  from .integrated_execution import verify_schedule
  schedule_ok,schedule_id=verify_schedule(s,p,shipment)
 return {'schedule_id':schedule_id,'verified':schedule_ok and expected_p==actual_p and expected_r==actual_r and shipment is not None and shipment.quantity==p.proposal['demand'] and shipment.order_id==p.order_id,'purchase_ids':[x.id for x in purchases],'reservation_ids':[x.id for x in reservations],'shipment_id':shipment.id if shipment else None,'external_commitments':False}
@app.post(P+'/plans/{plan_id}/execute')
def execute(plan_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 guard(ctx,PLAN); oid=ctx[1].org_id; o=lock_org(s,oid); p=owned(s,Plan,plan_id,oid)
 if not o.demo: error(403,'Demonstration organizations only')
 if p.status=='VERIFIED': return {'plan':output(p),'verification':verify(s,p),'replayed':True}
 if p.status!='APPROVED': error(409,'Approved plan required')
 if p.expires<=now() or not approval_current(s,oid,p.approver_id,p.creator_id) or not plan_inputs_current(s,p):
  p.status='EXPIRED' if p.expires<=now() else 'STALE'; audit(s,ctx,'plan.invalidated',{'id':p.id,'status':p.status}); sync_agent_plan(s,p); return {'plan':output(p),'verification':None}
 result=p.proposal
 integrated=result.get('planning_mode')=='integrated'
 if integrated:
  from .integrated_execution import inputs,validate
  validate(result,inputs(s,oid,p.order_id,result['carrier_id']),result['minimum_order_units'])
 for a in result['allocations']:
  stock=owned(s,Stock,a['stock_id'],oid); stock.reserved+=a['quantity']; s.add(Reservation(org_id=oid,plan_id=p.id,stock_id=stock.id,quantity=a['quantity']))
 for a in result['purchases']:
  offer=owned(s,Offer,a['offer_id'],oid); offer.capacity-=a['quantity']; s.add(Purchase(org_id=oid,plan_id=p.id,offer_id=offer.id,quantity=a['quantity'],cost_paise=a['cost_paise']))
 o.committed_paise+=result['total_cost_paise'] if integrated else result['procurement_cost_paise']; order=owned(s,Order,p.order_id,oid); order.status='RECOVERY_PLANNED'; shipment=Shipment(org_id=oid,plan_id=p.id,order_id=order.id,quantity=order.quantity);s.add(shipment);s.flush()
 if integrated:
  from .integrated_execution import schedule
  schedule(s,p,shipment)
 for d in rows(s,Disruption,oid):
  if d.order_id==order.id and d.status=='OPEN': d.status='RECOVERY_PLANNED'
 s.flush(); evidence=verify(s,p)
 if not evidence['verified']: error(500,'Execution verification failed; rolled back')
 p.status='VERIFIED'; audit(s,ctx,'plan.verified',{'id':p.id,**evidence}); status_changed(s,oid,p.creator_id,ctx[0].id,p.id,'recovery plan',p.status); sync_agent_plan(s,p); return {'plan':output(p),'verification':evidence,'replayed':False}
@app.get(P+'/plans/{plan_id}/verify')
def verification(plan_id:str,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 p=owned(s,Plan,plan_id,ctx[1].org_id); return verify(s,p)

# Explicit, bounded read-only tool console. Group labels are not autonomous agents.
from .tools import REGISTRY, OrderArgs, metadata, run_read_tool, FILTER_MODELS, filtered_snapshot
from pydantic import ValidationError
class ToolInput(Schema):
 name:str=Field(min_length=1,max_length=80)
 arguments:dict|OrderArgs
@app.get(P+'/tools')
def tool_registry(ctx=Depends(org_context,scope="function")):
 return metadata()
@app.post(P+'/tools/execute')
def tool_execute(data:ToolInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
 if data.name not in REGISTRY: error(404,'Tool not registered')
 try: arguments=FILTER_MODELS.get(data.name,OrderArgs).model_validate(data.arguments.model_dump() if isinstance(data.arguments,OrderArgs) else data.arguments)
 except ValidationError: error(422,'Invalid arguments for selected tool')
 oid=ctx[1].org_id; lock_org(s,oid); agent,desc,fn=REGISTRY[data.name]; start=time.monotonic(); snap=tool_snapshot(s,oid,arguments.order_id)
 if data.name in FILTER_MODELS:
  if getattr(arguments,'warehouse_id',None):owned(s,Warehouse,arguments.warehouse_id,oid)
  if getattr(arguments,'supplier_id',None):owned(s,Supplier,arguments.supplier_id,oid)
  snap=filtered_snapshot(data.name,snap,arguments)
 result=run_read_tool(data.name,snap); trace=uid()
 evidence={'trace_id':trace,'tool':data.name,'agent_group':agent,'order_id':arguments.order_id,'arguments':arguments.model_dump(exclude_none=True),'snapshot_fingerprint':fingerprint(snap),'duration_ms':round((time.monotonic()-start)*1000,3),'result':result,'mode':'explicit read-only tool selection'}
 audit(s,ctx,'tool.executed',evidence); return evidence

from . import operations

def tool_snapshot(s,oid,order_id):
 snap=snapshot(s,oid,order_id)
 product_id=snap['order']['product_id']
 supplier_ids={o['supplier_id'] for o in snap['offers']}
 offer_ids=[o['id'] for o in snap['offers']]
 snap['shipments']=[output(x) for x in s.scalars(select(Shipment).where(Shipment.org_id==oid,Shipment.order_id==order_id).order_by(Shipment.id))]
 snap['transport_providers']=[output(x) for x in rows(s,TransportProvider,oid)]
 snap['related_orders']=[output(x) for x in s.scalars(select(Order).where(Order.org_id==oid,Order.product_id==product_id).order_by(Order.id))]
 snap['disruptions']=[output(x) for x in s.scalars(select(Disruption).where(Disruption.org_id==oid,Disruption.order_id==order_id).order_by(Disruption.id))]
 snap['simulations']=[output(x) for x in reversed(list(s.scalars(select(SimulationRecord).where(SimulationRecord.org_id==oid,SimulationRecord.order_id==order_id).order_by(SimulationRecord.created_at.desc(),SimulationRecord.id.desc()).limit(20))))]
 snap['demo']=s.get(Organization,oid).demo
 rule=s.scalar(select(BusinessRule).where(BusinessRule.org_id==oid,BusinessRule.product_id==product_id))
 snap['business_rule']=output(rule) if rule else None
 snap['supplier_performance']=[output(x) for x in s.scalars(select(SupplierPerformance).where(SupplierPerformance.org_id==oid,SupplierPerformance.supplier_id.in_(supplier_ids)).order_by(SupplierPerformance.id))] if supplier_ids else []
 snap['route_matrices']=[output(x) for x in reversed(list(s.scalars(select(RouteMatrix).where(RouteMatrix.org_id==oid).order_by(RouteMatrix.created_at.desc(),RouteMatrix.id.desc()).limit(10))))]
 snap['supplier_purchase_history']=[output(p) for p in s.scalars(select(Purchase).where(Purchase.org_id==oid,Purchase.offer_id.in_(offer_ids)).order_by(Purchase.id)).all()] if offer_ids else []
 return snap
from . import intelligence

from . import knowledge

from . import notifications
from . import lifecycle
from . import logistics
from . import action_gateway

from . import workflow_jobs,extended_seed

from . import account_recovery

from . import management

from . import analytics

from . import memory

from . import mcp_credentials

from . import monitoring,incidents,portfolio,offer_policies
