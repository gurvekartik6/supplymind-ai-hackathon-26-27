import os, tempfile
from pathlib import Path
# isolated test database; never use configured production database
TEST_DIR=tempfile.TemporaryDirectory()
# Accept only a dedicated local CI database, never a deployed database.
from urllib.parse import urlsplit
test_url = os.environ.get('SUPPLYMIND_TEST_DATABASE_URL')
if test_url:
    parsed = urlsplit(test_url)
    if parsed.scheme not in ('postgresql', 'postgresql+psycopg') or parsed.hostname not in ('localhost', '127.0.0.1') or parsed.path != '/supplymind_test':
        raise RuntimeError('Refusing non-disposable PostgreSQL test target')
os.environ['DATABASE_URL'] = test_url or 'sqlite:///'+(Path(TEST_DIR.name)/'tests.db').as_posix()
os.environ['APP_ENV']='test'
# Tests must never inherit enabled production integrations from a developer shell.
for key in ('RENDER','ENABLE_LOCAL_MODEL','ENABLE_ACCOUNT_EMAIL','REQUIRE_VERIFIED_EMAIL','ENABLE_EMBEDDED_WORKER','ENABLE_HOSTED_MCP','ENABLE_WORKFLOW_WORKER'):
    os.environ[key]='false'
from fastapi.testclient import TestClient
from app.main import app
from app.optimizer import optimize
from app.db import Session, Stock, User, engine
from sqlalchemy import select, text
import pytest
@pytest.fixture(scope='session',autouse=True)
def close_test_database():
    yield
    engine.dispose()

H={'X-SupplyMind-Request':'1'}
PW='demonstration-password-123'
def post(c,url,d=None,expected=200):
 r=c.post('/api/v1'+url,json=d or {},headers=H); assert r.status_code==expected,(url,r.status_code,r.text);return r.json()
def get(c,url):
 r=c.get('/api/v1'+url); assert r.status_code==200,r.text; return r.json()
@pytest.fixture
def setup():
 import uuid
 suffix=uuid.uuid4().hex
 with TestClient(app,client=('198.18.'+str(int(suffix[:2],16))+'.'+str(int(suffix[2:4],16)),51000)) as admin,TestClient(app,client=('198.19.'+str(int(suffix[:2],16))+'.'+str(int(suffix[2:4],16)),51001)) as finance,TestClient(app,client=('198.20.'+str(int(suffix[:2],16))+'.'+str(int(suffix[2:4],16)),51002)) as outsider:
  for c,tag in [(admin,'admin'),(finance,'finance'),(outsider,'outside')]: post(c,'/auth/register',{'name':tag,'email':tag+suffix+'@example.test','password':PW},201)
  org=post(admin,'/organizations',{'name':'Test','budget_paise':300000000,'demo':True},201); root='/organizations/'+org['id']
  inv=post(admin,root+'/invitations',{'email':'finance'+suffix+'@example.test','role':'finance'},201)
  post(finance,'/invitations/accept',{'token':inv['token']}); post(finance,'/invitations/accept',{'token':inv['token']},400)
  order=post(admin,root+'/demo-seed')['order_id'];yield admin,finance,outsider,root,order

def test_closed_loop(setup):
 a,f,o,root,order=setup
 p=post(a,root+'/plans',{'order_id':order});assert p['proposal']['shortage']==80;assert p['proposal']['procurement_cost_paise']==268000000;assert p['proposal']['purchases'][0]['supplier']=='Supplier B'
 path=root+'/plans/'+p['id'];post(a,path+'/execute',expected=409);post(a,path+'/approve',expected=403);post(o,path+'/approve',expected=404);assert post(f,path+'/approve')['status']=='APPROVED';post(f,path+'/execute',expected=403)
 r=post(a,path+'/execute');assert r['verification']['verified']; assert post(a,path+'/execute')['replayed'];assert get(a,path+'/verify')['verified'];assert len(get(a,root+'/records/purchases'))==1;assert get(a,root+'/records/inventory')[0]['reserved']==120;assert get(a,root+'/dashboard')['committed_paise']==268000000

def test_stale_after_approval(setup):
 a,f,o,root,order=setup;p=post(a,root+'/plans',{'order_id':order});path=root+'/plans/'+p['id'];post(f,path+'/approve'); stock=get(a,root+'/records/inventory')[0];post(a,root+'/inventory',{'product_id':stock['product_id'],'warehouse_id':stock['warehouse_id'],'quantity':119});assert post(a,path+'/execute')['plan']['status']=='STALE';assert get(a,root+'/records/purchases')==[]

def test_rejected(setup):
 a,f,o,root,order=setup;p=post(a,root+'/plans',{'order_id':order});path=root+'/plans/'+p['id'];assert post(f,path+'/reject')['status']=='REJECTED';post(a,path+'/execute',expected=409);assert get(a,root+'/records/reservations')==[]

def test_simulation_isolated(setup):
 a,f,o,root,order=setup; before=get(a,root+'/records/inventory');r=post(a,root+'/simulations',{'order_id':order,'quantity':250});assert r['scenario']['solver_status']=='INFEASIBLE';assert get(a,root+'/records/inventory')==before;assert get(a,root+'/records/plans')==[]

def test_tenant_boundary(setup):
 a,f,o,root,order=setup;assert o.get('/api/v1'+root+'/records/inventory').status_code==404
 other=post(o,'/organizations',{'name':'Other','budget_paise':0},201);post(o,'/organizations/'+other['id']+'/plans',{'order_id':order},404)

def test_auth_and_request_protection(setup):
 a,f,o,root,order=setup;email=get(a,'/auth/me')['email'];assert a.post('/api/v1/auth/logout').status_code==403;post(a,'/auth/logout');assert a.get('/api/v1/auth/me').status_code==401;post(a,'/auth/login',{'email':email,'password':'bad'},401);post(a,'/auth/login',{'email':email,'password':PW});assert get(a,'/auth/me')['email']==email
 with Session() as s: assert s.scalar(select(User).where(User.email==email)).password_hash.startswith('$argon2')

def test_budget_and_capacity(setup):
 a,f,o,root,order=setup;r=post(a,root+'/simulations',{'order_id':order,'budget_paise':1});assert r['scenario']['solver_status']=='INFEASIBLE';assert 'budget' in r['scenario']['reason'];r=post(a,root+'/simulations',{'order_id':order,'deadline_days':7});assert r['scenario']['purchases'][0]['supplier']=='Supplier C';assert r['scenario']['procurement_cost_paise']==248000000

def test_health_and_frontend(setup):
 a,*_=setup;assert get(a,'/health/live')['status']=='ok';assert get(a,'/health/ready')['status']=='ready';assert a.get('/').status_code==200;assert a.get('/static/app.js').status_code==200

def test_tool_registry_execution(setup):
 a,f,o,root,order=setup;tools=get(a,root+'/tools');assert len(tools)==35
 for t in tools:
  assert t['output_schema'] and t['permissions']
  r=post(a,root+'/tools/execute',{'name':t['name'],'arguments':{'order_id':order}});assert r['tool']==t['name'] and r['trace_id'] and isinstance(r['result'],dict)
 assert len([x for x in get(a,root+'/records/audit') if x['action']=='tool.executed'])==35
 post(o,root+'/tools/execute',{'name':'get_inventory','arguments':{'order_id':order}},404)
 post(a,root+'/tools/execute',{'name':'arbitrary_sql','arguments':{'order_id':order}},404)
 post(a,root+'/tools/execute',{'name':'get_inventory','arguments':{'order_id':order,'org_id':'forged'}},422)

def test_concurrent_execution_is_idempotent(setup):
 from concurrent.futures import ThreadPoolExecutor
 a,f,o,root,order=setup;p=post(a,root+'/plans',{'order_id':order});path=root+'/plans/'+p['id'];post(f,path+'/approve')
 cookie=a.cookies.get('supplymind_session')
 def worker():
  with TestClient(app) as c:
   c.cookies.set('supplymind_session',cookie);return post(c,path+'/execute')
 with ThreadPoolExecutor(max_workers=2) as pool: results=list(pool.map(lambda _:worker(),range(2)))
 assert all(x['verification']['verified'] for x in results);assert sum(x['replayed'] for x in results)==1;assert len(get(a,root+'/records/purchases'))==1

def test_concurrent_plans_cannot_overallocate(setup):
 a,f,o,root,order=setup;stock=get(a,root+'/records/inventory')[0];other=post(a,root+'/orders',{'customer':'Second fictional customer','product_id':stock['product_id'],'quantity':100,'deadline_days':3})
 p1=post(a,root+'/plans',{'order_id':order});p2=post(a,root+'/plans',{'order_id':other['id']});paths=[root+'/plans/'+p['id'] for p in (p1,p2)]
 for path in paths:assert post(f,path+'/approve')['status']=='APPROVED'
 assert post(a,paths[0]+'/execute')['verification']['verified'];assert post(a,paths[1]+'/execute')['plan']['status']=='STALE';assert get(a,root+'/records/inventory')[0]['reserved']==120

def test_database_dialect_and_vector_extension():
    expected = 'postgresql' if test_url else 'sqlite'
    assert engine.dialect.name == expected
    with Session() as s:
        assert s.execute(text('SELECT 1')).scalar_one() == 1
        if expected == 'postgresql':
            assert s.execute(text("SELECT extversion FROM pg_extension WHERE extname = 'vector'")).scalar_one()
            assert s.execute(text("SELECT '[1,2,3]'::vector <-> '[1,2,3]'::vector")).scalar_one() == 0

def test_database_rejects_invalid_stock(setup):
    from sqlalchemy.exc import IntegrityError
    a,f,o,root,order=setup
    stock=get(a,root+'/records/inventory')[0]
    with Session() as s:
        entry=s.get(Stock,stock['id'])
        entry.reserved=entry.quantity+1
        with pytest.raises(IntegrityError):
            s.flush()
        s.rollback()
    assert get(a,root+'/records/inventory')[0]['reserved']==0

def test_login_throttle_persists_and_ignores_forwarded_header():
    with TestClient(app,client=('198.51.100.77', 50100)) as c:
        for i in range(20):
            response=c.post('/api/v1/auth/login',json={'email':f'missing{i}@example.test','password':'invalid'},headers={**H,'X-Forwarded-For':f'203.0.113.{i+1}'})
            assert response.status_code==401
    with TestClient(app,client=('198.51.100.77', 50101)) as c:
        response=c.post('/api/v1/auth/login',json={'email':'missing@example.test','password':'invalid'},headers=H)
        assert response.status_code==429
        assert int(response.headers['retry-after'])>0
    with TestClient(app,client=('198.51.100.78', 50102)) as c:
        post(c,'/auth/login',{'email':'missing@example.test','password':'invalid'},401)

def test_customer_management_and_tenant_reference(setup):
    a,f,o,root,order=setup
    product=get(a,root+'/records/products')[0]
    c=post(a,root+'/customers',{'name':'Fictional buyer','code':' cust-2 '},201)
    assert c['code']=='CUST-2'
    post(a,root+'/customers',{'name':'Duplicate','code':'CUST-2'},409)
    post(f,root+'/customers',{'name':'Blocked','code':'X'},403)
    created=post(a,root+'/orders',{'customer_id':c['id'],'product_id':product['id'],'quantity':5,'deadline_days':2})
    assert created['customer']=='Fictional buyer' and created['customer_id']==c['id']
    post(a,root+'/customers/'+c['id'],{'name':'Renamed buyer','code':'CUST-2','active':False})
    post(a,root+'/orders',{'customer_id':c['id'],'product_id':product['id'],'quantity':5,'deadline_days':2},409)
    other=post(o,'/organizations',{'name':'Other buyer org','budget_paise':0},201)
    other_root='/organizations/'+other['id']
    foreign_product=post(o,other_root+'/products',{'name':'Other product','sku':'OTHER'})
    post(o,other_root+'/orders',{'customer_id':c['id'],'product_id':foreign_product['id'],'quantity':5,'deadline_days':2},404)
    assert get(o,other_root+'/records/customers')==[]
    from sqlalchemy.exc import IntegrityError
    from app.db import Order
    with Session() as s:
        s.add(Order(org_id=other['id'],customer='Cross-tenant',customer_id=c['id'],product_id=foreign_product['id'],quantity=1,deadline_days=1))
        with pytest.raises(IntegrityError):
            s.flush()
        s.rollback()

def test_standalone_receipts_are_approved_and_bounded(setup):
    a,f,o,root,order=setup
    stock=get(a,root+'/records/inventory')[0];offer=get(a,root+'/records/offers')[0]
    def propose(key,action):return post(a,root+'/operations',{'request_key':key,'action':action},201)
    def decide(client,op,action,expected=200):return post(client,root+'/operations/'+op['id']+'/'+action,expected=expected)
    purchase=propose('standalone-purchase-1',{'kind':'PROCUREMENT_DRAFT','offer_id':offer['id'],'quantity':10})
    decide(a,purchase,'execute',409);decide(a,purchase,'approve',403);decide(f,purchase,'approve')
    assert decide(a,purchase,'execute')['status']=='EXECUTED'
    receipt=propose('standalone-receipt-1',{'kind':'STANDALONE_RECEIPT','purchase_operation_id':purchase['id'],'stock_id':stock['id'],'quantity':6})
    decide(a,receipt,'execute',409);decide(f,receipt,'approve')
    assert decide(a,receipt,'execute')['result']['remaining_units']==4
    assert decide(a,receipt,'execute')['status']=='EXECUTED'
    assert get(a,root+'/records/inventory')[0]['quantity']==126
    balance=get(a,root+'/standalone-purchases')[0]
    assert balance['status']=='PARTIALLY_RECEIVED' and balance['remaining_units']==4
    post(a,root+'/operations',{'request_key':'standalone-overreceipt','action':{'kind':'STANDALONE_RECEIPT','purchase_operation_id':purchase['id'],'stock_id':stock['id'],'quantity':5}},409)
    final=propose('standalone-receipt-2',{'kind':'STANDALONE_RECEIPT','purchase_operation_id':purchase['id'],'stock_id':stock['id'],'quantity':4})
    decide(f,final,'approve');decide(a,final,'execute')
    assert get(a,root+'/standalone-purchases')[0]['status']=='RECEIVED'
    assert get(a,root+'/records/inventory')[0]['quantity']==130

def test_revoked_approver_invalidates_plan(setup):
    a,f,o,root,order=setup
    p=post(a,root+'/plans',{'order_id':order});path=root+'/plans/'+p['id']
    assert post(f,path+'/approve')['status']=='APPROVED'
    member=get(f,'/auth/me')['id']
    post(a,root+'/members/'+member+'/role',{'role':'auditor'})
    assert post(a,path+'/execute')['plan']['status']=='STALE'
    assert get(a,root+'/records/purchases')==[]

def test_account_limit_across_peers():
    import uuid
    address=uuid.uuid4().hex+'@example.test'
    for i in range(12):
        with TestClient(app,client=(f'198.21.0.{i+1}',51000)) as c:
            post(c,'/auth/login',{'email':address,'password':'wrong'},401)
    with TestClient(app,client=('198.21.0.13',51000)) as c:
        response=c.post('/api/v1/auth/login',json={'email':address.upper(),'password':'wrong'},headers=H)
        assert response.status_code==429 and int(response.headers['retry-after'])>0

def test_oversized_auth_request_is_rejected():
    with TestClient(app) as c:
        r=c.post('/api/v1/auth/login',json={'email':'size@example.test','password':'x'*20000},headers=H)
        assert r.status_code==413

def test_integrated_procurement_and_transport(setup):
    a,f,o,root,order=setup
    post(a,root+'/transport-providers',{'name':'Local test carrier','capacity':200,'cost_paise':10000,'lead_days':1},201)
    r=post(a,root+'/integrated-planning',{'order_id':order,'objective':'cost'})
    assert r['status']=='FEASIBLE_CANDIDATE'
    candidate=r['candidates'][0]
    assert candidate['verified_feasible'] and candidate['arrival_days']==3
    assert candidate['total_cost_paise']==268010000
    assert candidate['purchases'][0]['supplier']=='Supplier B'
    offer=candidate['purchases'][0]['offer_id']
    # Exact demand: minimum 101 exceeds the recorded offer capacity of 100.
    invalid=post(a,root+'/integrated-planning',{'order_id':order,'minimum_order_units':{offer:101}})
    assert invalid['status']=='INFEASIBLE'
    assert get(a,root+'/records/purchases')==[]

def test_native_mcp_scope(setup,monkeypatch):
    a,f,o,root,order=setup
    credential=post(a,root+'/mcp-credentials',{'name':'Local MCP test','lifetime_minutes':10},201)
    monkeypatch.setenv('ENABLE_HOSTED_MCP','true')
    with TestClient(app) as client:
        headers={'Accept':'application/json, text/event-stream','Content-Type':'application/json','Authorization':'Bearer '+credential['token']}
        def rpc(method,params=None,id=1,auth=True):
            body={'jsonrpc':'2.0','id':id,'method':method}
            if params is not None:body['params']=params
            return client.post('/mcp/',json=body,headers=headers if auth else {k:v for k,v in headers.items() if k!='Authorization'})
        assert rpc('tools/list',auth=False).status_code==401
        init=rpc('initialize',{'protocolVersion':'2025-11-25','capabilities':{},'clientInfo':{'name':'local-regression','version':'1'}})
        assert init.status_code==200 and 'result' in init.json(),init.text
        headers['MCP-Protocol-Version']=init.json()['result']['protocolVersion']
        listed=rpc('tools/list').json()['result']['tools']
        names={x['name'] for x in listed}
        assert 'get_inventory' in names and 'execute_recovery_plan' not in names
        result=rpc('tools/call',{'name':'detect_stock_shortage','arguments':{'order_id':order}}).json()['result']
        assert not result.get('isError'),result
        import json
        evidence=result.get('structuredContent')
        if evidence is None:
            evidence=json.loads(result['content'][0]['text'])
        # The business service returns a trace envelope, not a naked quantity.
        if 'tool' not in evidence and isinstance(evidence.get('result'),dict):evidence=evidence['result']
        assert evidence['tool']=='detect_stock_shortage' and evidence['result']['shortage']==80 and evidence['trace_id'],evidence
        assert client.post('/mcp/',json={'jsonrpc':'2.0','id':2,'method':'tools/list'},headers={**headers,'Origin':'https://untrusted.example.test'}).status_code==403
        post(a,root+'/mcp-credentials/'+credential['credential']['id']+'/revoke')
        assert rpc('tools/list').status_code==401

MANDATORY_TOOLS=["get_inventory","check_stock_availability","detect_stock_shortage","calculate_reorder_level","reserve_inventory","transfer_inventory","release_inventory","search_suppliers","compare_supplier_quotes","evaluate_supplier_risk","check_supplier_capacity","create_purchase_order","submit_purchase_order","cancel_purchase_order","request_supplier_quotation","get_shipment_status","calculate_delivery_eta","optimize_delivery_route","compare_transport_options","create_shipment","reschedule_shipment","track_delivery","detect_disruption","analyze_root_cause","get_affected_orders","calculate_disruption_impact","generate_recovery_plans","create_disruption_ticket","optimize_procurement","optimize_inventory_allocation","optimize_warehouse_selection","optimize_supply_chain_plan","validate_constraints","rank_recovery_plans","create_simulation","simulate_supplier_failure","simulate_demand_surge","simulate_recovery_plan","compare_simulation_results","calculate_performance_metrics","calculate_procurement_cost","calculate_transportation_cost","calculate_penalty_cost","calculate_cost_savings","validate_budget","validate_business_policy","request_human_approval","execute_recovery_plan","send_notification","verify_execution"]
def test_original_mandatory_tool_names_and_read_contracts():
    from app.tools import REGISTRY
    from app.tool_contracts import OUTPUT_MODELS
    from app.action_gateway import ACTIONS
    assert len(MANDATORY_TOOLS)==50 and len(set(MANDATORY_TOOLS))==50
    assert set(MANDATORY_TOOLS)<=set(REGISTRY)|set(ACTIONS)
    assert set(REGISTRY)==set(OUTPUT_MODELS)

def test_cancel_outstanding_purchase_keeps_receipts(setup):
    a,f,o,root,order=setup
    stock=get(a,root+'/records/inventory')[0];offer=get(a,root+'/records/offers')[0]
    def propose(key,action):return post(a,root+'/operations',{'request_key':key,'action':action},201)
    def decide(client,op,action,expected=200):return post(client,root+'/operations/'+op['id']+'/'+action,expected=expected)
    purchase=propose('cancel-purchase-001',{'kind':'PROCUREMENT_DRAFT','offer_id':offer['id'],'quantity':10})
    decide(f,purchase,'approve');decide(a,purchase,'execute')
    receipt=propose('cancel-receipt-001',{'kind':'STANDALONE_RECEIPT','purchase_operation_id':purchase['id'],'stock_id':stock['id'],'quantity':4})
    decide(f,receipt,'approve');decide(a,receipt,'execute')
    cancel=propose('cancel-remainder-001',{'kind':'PURCHASE_CANCELLATION','purchase_operation_id':purchase['id'],'reason':'Order reduction'})
    decide(a,cancel,'approve',403);decide(a,cancel,'execute',409);decide(f,cancel,'approve')
    result=decide(a,cancel,'execute')['result']
    assert result['cancelled_units']==6 and result['released_budget_paise']==6*offer['price_paise']
    assert decide(a,cancel,'execute')['result']==result
    assert get(a,root+'/dashboard')['committed_paise']==4*offer['price_paise']
    assert get(a,root+'/records/inventory')[0]['quantity']==124
    balance=get(a,root+'/standalone-purchases')[0]
    assert balance['status']=='PARTIALLY_RECEIVED_CLOSED' and balance['remaining_units']==0 and balance['cancelled_units']==6
    post(a,root+'/operations',{'request_key':'receipt-after-cancel','action':{'kind':'STANDALONE_RECEIPT','purchase_operation_id':purchase['id'],'stock_id':stock['id'],'quantity':1}},409)

def test_monitoring_threshold_and_expiry(setup):
    from app.db import Plan,now
    a,f,o,root,order=setup
    product=get(a,root+'/records/products')[0]
    post(a,root+'/business-rules',{'product_id':product['id'],'daily_demand':50,'replenishment_days':3,'safety_stock':10,'penalty_paise_per_unit_day':0})
    row=get(a,root+'/replenishment')[0]
    assert row['reorder_level']==160 and row['replenishment_units']==40
    plan=post(a,root+'/plans',{'order_id':order})
    with Session.begin() as s:s.get(Plan,plan['id']).expires=now()-1
    result=post(a,root+'/monitoring/refresh')
    assert result['expired_plans']==1 and result['reorder_alerts']==1
    assert next(x for x in get(a,root+'/records/plans') if x['id']==plan['id'])['status']=='EXPIRED'
    count=len([n for n in get(a,root+'/notifications') if n['kind']=='INVENTORY_ALERT'])
    assert count==1
    assert post(a,root+'/monitoring/refresh')['expired_plans']==0
    assert len([n for n in get(a,root+'/notifications') if n['kind']=='INVENTORY_ALERT'])==count
    post(o,root+'/monitoring/refresh',expected=404)

def test_paged_record_search_sort_and_tenant_scope(setup):
    a,f,o,root,order=setup
    for name,sku in [('Alpha component','ZZ-ALPHA'),('Beta component','ZZ-BETA')]:
        post(a,root+'/products',{'name':name,'sku':sku})
    rows=get(a,root+'/records-page/products?q=component&sort=name&descending=true&limit=1')
    assert rows['total']==2 and rows['items'][0]['name']=='Beta component'
    rows=get(a,root+'/records-page/products?q=component&sort=name&descending=true&limit=1&offset=1')
    assert rows['items'][0]['name']=='Alpha component'
    warehouse=get(a,root+'/records/warehouses')[0]
    stocks=get(a,root+'/records-page/inventory?q='+warehouse['name'].replace(' ','%20'))
    assert stocks['total']>=1
    assert o.get('/api/v1'+root+'/records-page/products').status_code==404

def test_quotation_response_and_governed_selection(setup):
    a,f,o,root,order=setup
    offer=get(a,root+'/records/offers')[0]
    request=post(a,root+'/quote-requests',{'supplier_id':offer['supplier_id'],'product_id':offer['product_id'],'quantity':1,'deadline_days':3650,'request_key':'quote-response-test-001'},201)
    url=root+'/quote-requests/'+request['id']
    post(a,url+'/select',expected=409)
    post(o,url+'/response',{'offer_id':offer['id'],'reference':'Test quote'},404)
    recorded=post(a,url+'/response',{'offer_id':offer['id'],'reference':'Test recorded supplier quote'})
    assert recorded['request']['status']=='RESPONSE_RECORDED'
    selected=post(a,url+'/select')
    assert selected['operation']['status']=='AWAITING_APPROVAL'
    assert post(a,url+'/select')['replayed']
    assert get(a,root+'/dashboard')['committed_paise']==0
    op=root+'/operations/'+selected['operation']['id']
    post(a,op+'/execute',expected=409)
    post(f,op+'/approve');assert post(a,op+'/execute')['status']=='EXECUTED'
    assert get(a,root+'/dashboard')['committed_paise']==offer['price_paise']
    assert get(a,root+'/quotation-register')[0]['purchase_operation_id']==selected['operation']['id']

def test_workflow_backoff_and_bounded_retry(setup,monkeypatch):
    from app import workflow_jobs
    from app.db import AgentRun,WorkflowJob,now
    a,f,o,root,order=setup
    job_id=post(a,root+'/workflow-jobs/enqueue')['queued'][0]
    url=root+'/workflow-jobs/'+job_id
    original=workflow_jobs.resume_graph
    def fail(*args,**kwargs):raise RuntimeError('Transient test failure')
    monkeypatch.setattr(workflow_jobs,'resume_graph',fail)
    first=post(a,url+'/process')
    assert first['attempts']==1 and first['steps_completed']==0 and first['next_attempt_at']>now()
    assert post(a,url+'/process')['attempts']==1
    assert o.get('/api/v1'+url+'/progress').status_code==404
    for attempt in (2,3):
        with Session.begin() as s:
            job=s.get(WorkflowJob,job_id);run=s.get(AgentRun,job.run_id);run.result={**run.result,'next_attempt_at':0}
        assert post(a,url+'/process')['attempts']==attempt
    assert get(a,url+'/progress')['status']=='FAILED'
    monkeypatch.setattr(workflow_jobs,'resume_graph',original)
    assert post(a,url+'/retry')['status']=='QUEUED'
    for _ in range(first['steps_total']):p=post(a,url+'/process')
    assert p['status']=='COMPLETED' and p['steps_completed']==p['steps_total']
    assert p['manual_retries']==1 and p['external_commitments'] is False
    plan=post(a,root+'/agent-runs/'+p['run_id']+'/request-approval')
    assert plan['status']=='AWAITING_APPROVAL'
    assert get(a,root+'/dashboard')['committed_paise']==0

def test_document_index_management(setup,monkeypatch):
    from app import knowledge
    a,f,o,root,order=setup
    d=post(a,root+'/knowledge',{'title':'Local policy','content':'Quarantine damaged inventory before dispatch.'},201)
    assert get(a,root+'/knowledge/documents')[0]['chunk_count']==1
    assert post(a,root+'/knowledge/search',{'query':'damaged inventory'})['results'][0]['document_id']==d['id']
    url=root+'/knowledge/documents/'+d['id']
    post(o,url+'/reindex',{'offset':0},404)
    post(f,url+'/reindex',{'offset':0},403)
    monkeypatch.setattr(knowledge,'embed',lambda value:('local:test',[1.0]+[0.0]*767))
    assert post(a,url+'/reindex',{'offset':0})['indexed']==1
    assert get(a,root+'/knowledge/documents')[0]['indexed_chunks']==1
    post(a,url+'/remove',{'confirm':False},422)
    assert post(a,url+'/remove',{'confirm':True})['historical_workflow_evidence_retained']
    assert not post(a,root+'/knowledge/search',{'query':'damaged inventory'})['results']

def test_operational_csv_export(setup):
    a,f,o,root,order=setup
    result=a.get('/api/v1'+root+'/reports/summary.csv')
    assert result.status_code==200 and 'text/csv' in result.headers['content-type']
    assert 'Category,Metric,Value,Unit' in result.text and 'budget,budget,3000000.00,INR' in result.text
    assert o.get('/api/v1'+root+'/reports/summary.csv').status_code==404

def test_integrated_plan_approved_execution(setup):
    a,f,o,root,order=setup
    post(a,root+'/transport-providers',{'name':'Test integrated carrier','capacity':200,'cost_paise':10000,'lead_days':1},201)
    args={'order_id':order,'objective':'cost'}
    candidate=post(a,root+'/integrated-planning',args)['candidates'][0]
    p=post(a,root+'/integrated-plans',{**args,'carrier_id':candidate['carrier_id'],'expected_candidate':candidate})
    path=root+'/plans/'+p['id']
    post(a,path+'/execute',expected=409);post(a,path+'/approve',expected=403)
    assert post(f,path+'/approve')['status']=='APPROVED'
    result=post(a,path+'/execute')
    assert result['verification']['verified'] and result['verification']['schedule_id']
    assert post(a,path+'/execute')['replayed']
    assert get(a,root+'/dashboard')['committed_paise']==268010000
    assert len(get(a,root+'/records/shipment_schedules'))==1
    assert get(a,path+'/verify')['verified']

def test_network_and_historical_snapshot_scope(setup):
    a,f,o,root,order=setup
    before=get(a,root+'/digital-twin')
    assert {'supplier','product','warehouse','order'}<={n['kind'] for n in before['nodes']}
    old=post(a,root+'/twin-snapshots/'+order,expected=201)
    p=post(a,root+'/plans',{'order_id':order})
    post(f,root+'/plans/'+p['id']+'/approve');post(a,root+'/plans/'+p['id']+'/execute')
    after=get(a,root+'/digital-twin/'+order)
    assert any(n['kind']=='shipment' for n in after['nodes'])
    assert not any(n['kind']=='shipment' for n in get(a,root+'/twin-snapshots/'+old['id'])['graph']['nodes'])
    assert o.get('/api/v1'+root+'/digital-twin').status_code==404

def test_model_followup_and_localized_evidence(setup,monkeypatch):
    import json
    from app import agent_team
    a,f,o,root,order=setup
    monkeypatch.setenv('ENABLE_LOCAL_MODEL','true')
    monkeypatch.setenv('LOCAL_CHAT_MODEL','fixture-model')
    def fake_model(path,payload,timeout=8):
        system=payload['messages'][0]['content']
        data=json.loads(payload['messages'][1]['content'])
        if 'Manager Agent' in system:
            return {'choices':[{'message':{'content':json.dumps({'agents':['inventory']})}}]}
        if 'final SupplyMind AI Manager' in system:
            return {'choices':[{'message':{'content':json.dumps({'executive_summary':'Stock shortage checked.','recommended_actions':[],'major_risks':['Approval required.'],'approval_required':True})}}]}
        refs=[e['trace_id'] for e in data.get('evidence',[])]
        return {'choices':[{'message':{'content':json.dumps({'summary':'Checked stock.','findings':['Shortage recorded.'],'risks':[],'recommendations':[],'evidence_refs':refs[:1]})}}]}
    monkeypatch.setattr(agent_team,'model_request',fake_model)
    r=post(a,root+'/copilot',{'order_id':order,'message':'Analyze stock','workflow':'auto','locale':'mr'})
    assert r['status']=='COMPLETED' and r['result']['selection_mode']=='llm_manager'
    assert r['result']['selected_agents']==['inventory','validation']
    assert {'detect_stock_shortage','check_stock_availability'}.issubset(r['result']['selected_tools'])
    summary=r['result']['localized_summary']
    assert summary['language']=='mr' and not summary['fallback']
    assert any(fact['values'].get('shortage')==80 for fact in summary['facts'])
    assert get(a,root+'/records/purchases')==[]

def test_opt_in_approved_worker_resume(setup):
    from app.worker import resume_approved
    a,f,o,root,order=setup
    p=post(a,root+'/plans',{'order_id':order})
    oid=root.split('/')[-1];url=root+'/plans/'+p['id']
    with Session.begin() as s:assert not resume_approved(s,oid,p['id'])
    post(f,url+'/resume-policy',{'enabled':True},403)
    assert post(a,url+'/resume-policy',{'enabled':True})['proposal']['auto_resume']
    with Session.begin() as s:assert not resume_approved(s,oid,p['id'])
    post(f,url+'/approve')
    with Session.begin() as s:assert resume_approved(s,oid,p['id'])
    assert get(a,url+'/verify')['verified']
    with Session.begin() as s:assert not resume_approved(s,oid,p['id'])
    assert len(get(a,root+'/records/purchases'))==1

def test_email_tls_token_and_replay(setup,monkeypatch):
    from app import account_recovery
    import ssl
    a,f,o,root,order=setup
    sent=[]
    for key,value in {'ENABLE_ACCOUNT_EMAIL':'true','SMTP_HOST':'smtp.example.test','SMTP_PORT':'2525','SMTP_SECURITY':'starttls','SMTP_USER':'test','SMTP_PASSWORD':'fixture-only','SMTP_FROM':'service@example.test'}.items():monkeypatch.setenv(key,value)
    class Mail:
        def __init__(self,host,port,timeout):
            assert host=='smtp.example.test' and port==2525
            self.secure=False
        def __enter__(self):return self
        def __exit__(self,*args):pass
        def ehlo(self):pass
        def starttls(self,context):
            assert context.check_hostname and context.verify_mode==ssl.CERT_REQUIRED
            self.secure=True
        def login(self,*args):assert self.secure
        def send_message(self,message):
            assert self.secure
            sent.append(message.get_content())
            return {}
    monkeypatch.setattr(account_recovery.smtplib,'SMTP',Mail)
    response=post(a,'/auth/request-verification')
    assert response=={'status':'request_processed'} and len(sent)==1
    token=sent[0].split('\n\n')[1].strip()
    assert post(a,'/auth/verify-email',{'token':token})['status']=='email_verified'
    post(a,'/auth/verify-email',{'token':token},400)

def test_hosted_database_guard():
    import subprocess,sys
    env={**os.environ,'APP_ENV':'hosted_demo','DATABASE_URL':'sqlite:///:memory:'}
    result=subprocess.run([sys.executable,'-c','import app.db'],env=env,capture_output=True,text=True)
    assert result.returncode!=0 and 'explicitly configured PostgreSQL' in result.stderr

def test_existing_local_file_selection(tmp_path):
    from app.local_database import select_file
    root=tmp_path
    assert select_file(root)==root/'.local'/'supplymind.db'
    legacy=root/'supplymind.db';legacy.touch()
    assert select_file(root)==legacy
    current=root/'.local'/'supplymind.db';current.parent.mkdir();current.touch()
    with pytest.raises(RuntimeError,match='Two local database files'):
        select_file(root)
    assert select_file(root,'supplymind.db')==legacy
    assert select_file(root,'.local/supplymind.db')==current
    assert legacy.exists() and current.exists()

def test_existing_account_fresh_browser_session(setup):
    a,f,o,root,order=setup
    original=get(a,'/auth/me')
    post(a,'/auth/logout')
    with TestClient(app,client=('198.24.0.1',51000)) as fresh:
        post(fresh,'/auth/login',{'email':original['email'].upper(),'password':PW})
        assert get(fresh,'/auth/me')==original
        assert get(fresh,root+'/records/orders')[0]['id']==order
        post(fresh,'/auth/logout')
        assert fresh.get('/api/v1/auth/me').status_code==401

def test_existing_local_database_reused_after_restart(tmp_path):
    import subprocess,sys
    from app.local_database import sqlite_url
    database=tmp_path/'supplymind.db'
    env={**os.environ,'DATABASE_URL':sqlite_url(database),'APP_ENV':'development','RENDER':'false','PYTHONUTF8':'1'}
    create="""
from app.main import app
from app.db import engine
from fastapi.testclient import TestClient
with TestClient(app) as c:
    h={'X-SupplyMind-Request':'1'}
    a=c.post('/api/v1/auth/register',json={'name':'Existing account','email':'existing@example.test','password':'local-fixture-password-123'},headers=h)
    assert a.status_code==201,a.text
    o=c.post('/api/v1/organizations',json={'name':'Existing organization','budget_paise':10000,'demo':True},headers=h)
    assert o.status_code==201,o.text
engine.dispose()
"""
    first=subprocess.run([sys.executable,'-c',create],env=env,capture_output=True,text=True,timeout=60)
    assert first.returncode==0,first.stderr
    # The previous README created all tables without a version stamp.
    prepared=subprocess.run([sys.executable,'-m','app.local_database','--file',str(database)],env=env,capture_output=True,text=True,timeout=60)
    assert prepared.returncode==0,prepared.stderr
    assert prepared.stdout.strip()==sqlite_url(database)
    login="""
from app.main import app
from app.db import engine
from fastapi.testclient import TestClient
from sqlalchemy import inspect
assert 'alembic_version' not in inspect(engine).get_table_names()
with TestClient(app) as c:
    r=c.post('/api/v1/auth/login',json={'email':'existing@example.test','password':'local-fixture-password-123'},headers={'X-SupplyMind-Request':'1'})
    assert r.status_code==200,r.text
    me=c.get('/api/v1/auth/me').json()
    assert me['name']=='Existing account'
    assert [o['name'] for o in me['organizations']]==['Existing organization']
engine.dispose()
"""
    second=subprocess.run([sys.executable,'-c',login],env=env,capture_output=True,text=True,timeout=60)
    assert second.returncode==0,second.stderr

def test_hosted_database_transport_preserves_certificate_verification(monkeypatch):
    from app.database_transport import connect_options
    monkeypatch.delenv('PGSSLROOTCERT',raising=False)
    # Fixture URI only; never connect to this host.
    url='postgresql+psycopg://local-fixture@db.example.test/test?sslmode=require'
    expected_ca='/etc/ssl/certs/ca-certificates.crt' if Path('/etc/ssl/certs/ca-certificates.crt').is_file() else 'system'
    assert connect_options(url,True)=={'sslmode':'verify-full','sslrootcert':expected_ca,'connect_timeout':8}
    monkeypatch.setenv('PGSSLROOTCERT','/configured/ca.pem')
    assert connect_options(url,True)['sslrootcert']=='/configured/ca.pem'
    assert connect_options(url+'&sslrootcert=%2Fprovider%2Fca.pem',True)['sslrootcert']=='/provider/ca.pem'
    assert connect_options(url,False)=={}
    assert connect_options('sqlite:///:memory:',False)=={'check_same_thread':False}
    with pytest.raises(RuntimeError,match='requires PostgreSQL'):
        connect_options('sqlite:///:memory:',True)

def test_disruption_triage_and_resolution(setup):
    a,f,o,root,order=setup
    detected=post(a,root+'/disruptions/detect')['created']
    assert detected
    did=detected[0];url=root+'/disruptions/'+did+'/decision'
    actor=get(a,'/auth/me')['id']
    post(o,url,{'action':'assign','assignee_id':actor,'reason':'Review shortage'},404)
    post(f,url,{'action':'assign','assignee_id':actor,'reason':'Review shortage'},403)
    post(a,url,{'action':'assign','assignee_id':actor,'reason':'Review shortage'})
    assert post(a,url,{'action':'escalate','reason':'Capacity review required'})['decision']['escalated']
    assert next(d for d in get(a,root+'/disruption-register') if d['id']==did)['decision']['revision']==2
    post(a,url,{'action':'resolve','reason':'Not yet reconciled'},409)
    assert post(a,root+'/disruptions/detect')['created']==[]
    p=post(a,root+'/plans',{'order_id':order})
    post(f,root+'/plans/'+p['id']+'/approve');post(a,root+'/plans/'+p['id']+'/execute')
    assert next(d for d in get(a,root+'/disruption-register') if d['id']==did)['status']=='RECOVERY_PLANNED'

def test_queue_beyond_first_hundred_orders(setup):
    import uuid
    from app.db import Order
    a,f,o,root,order=setup
    oid=root.split('/')[-1]
    prefix=uuid.uuid4().hex[:16]
    with Session.begin() as s:
        source=s.get(Order,order)
        for i in range(101):
            s.add(Order(org_id=oid,customer=source.customer,customer_id=source.customer_id,product_id=source.product_id,quantity=1,deadline_days=3,id=f'{prefix}-{i:012d}'))
    queued=post(a,root+'/workflow-jobs/enqueue')['queued']
    assert len(queued)==1

def test_portfolio_shared_transport_and_atomic_execution(setup,monkeypatch):
    a,f,o,root,order=setup
    existing=get(a,root+'/records/orders')[0]
    other=post(a,root+'/orders',{'customer_id':existing['customer_id'],'product_id':existing['product_id'],'quantity':10,'deadline_days':existing['deadline_days']})
    ids=[order,other['id']]
    stock=get(a,root+'/records/inventory')[0]
    post(a,root+'/inventory',{'product_id':stock['product_id'],'warehouse_id':stock['warehouse_id'],'quantity':130})
    post(a,root+'/transport-providers',{'name':'Shared limited carrier','capacity':200,'cost_paise':10000,'lead_days':1},201)
    assert post(a,root+'/portfolio/integrated',{'order_ids':ids})['status']=='INFEASIBLE'
    post(a,root+'/transport-providers',{'name':'Second carrier','capacity':10,'cost_paise':5000,'lead_days':1},201)
    result=post(a,root+'/portfolio/integrated',{'order_ids':ids})
    assert result.get('plans'),result
    assert len(result['plans'])==2
    assert len({x['candidate']['carrier_id'] for x in result['plans']})==2
    req=post(a,root+'/portfolio/propose',{'order_ids':ids,'source_fingerprint':result['source_fingerprint'],'request_key':'portfolio-test-execute'},201)
    url=root+'/operations/'+req['id']
    post(a,url+'/execute',expected=409);post(a,url+'/approve',expected=403);post(f,url+'/approve')
    from app import portfolio
    from fastapi import HTTPException
    original=portfolio.execute
    calls=[]
    def fail_second(*args):
        calls.append(1)
        if len(calls)==2:raise HTTPException(409,'Simulated transactional failure')
        return original(*args)
    monkeypatch.setattr(portfolio,'execute',fail_second)
    post(a,url+'/execute',expected=409)
    assert get(a,root+'/records/purchases')==[] and get(a,root+'/records/plans')==[]
    assert get(a,root+'/dashboard')['committed_paise']==0
    monkeypatch.setattr(portfolio,'execute',original)
    execution=post(a,url+'/execute')
    assert execution['status']=='EXECUTED' and execution['result']['verified']
    assert len(execution['result']['plans'])==2
    assert post(a,url+'/execute')['result']==execution['result']
    assert get(a,root+'/dashboard')['committed_paise']==execution['result']['total_cost_paise']
    assert len(get(a,root+'/records/shipment_schedules'))==2

def test_persisted_minimum_order_policy_enforced(setup):
    a,f,o,root,order=setup
    offer=next(x for x in get(a,root+'/records/offers') if x['lead_days']==2)
    url=root+'/offers/'+offer['id']+'/minimum-order'
    post(f,url,{'minimum_order_units':100,'reason':'Test contract'},403)
    post(a,url,{'minimum_order_units':100,'reason':'Test contract'})
    assert next(x for x in get(a,root+'/offer-policies') if x['offer_id']==offer['id'])['minimum_order_units']==100
    result=post(a,root+'/plans',{'order_id':order})['proposal']
    assert result['solver_status']=='INFEASIBLE' # 100 units exceed remaining budget
    post(a,root+'/operations',{'request_key':'moq-small-purchase','action':{'kind':'PROCUREMENT_DRAFT','offer_id':offer['id'],'quantity':1}},409)
    post(a,url,{'minimum_order_units':80,'reason':'Revised contract'})
    plan=post(a,root+'/plans',{'order_id':order})
    assert plan['proposal']['solver_status']=='OPTIMAL'
    assert plan['proposal']['purchases'][0]['quantity']==80
    post(f,root+'/plans/'+plan['id']+'/approve')
    post(a,url,{'minimum_order_units':100,'reason':'Updated contract'})
    assert post(a,root+'/plans/'+plan['id']+'/execute')['plan']['status']=='STALE'

def test_runtime_diagnostics_and_grounded_recommendations(setup,monkeypatch):
    from app import local_model
    a,f,o,root,order=setup
    assert post(a,root+'/runtime/verify')['model']=='DISABLED'
    post(f,root+'/runtime/verify',expected=403)
    monkeypatch.setenv('ENABLE_LOCAL_MODEL','true')
    monkeypatch.setenv('LOCAL_EMBEDDING_MODEL','fixture-model')
    monkeypatch.setattr(local_model,'choose_tools',lambda *args,**kwargs:['get_inventory'])
    monkeypatch.setattr(local_model,'embedding',lambda *args:('local:fixture',[1.0]+[0.0]*767))
    assert post(a,root+'/runtime/verify')=={'model':'VERIFIED','embedding':'VERIFIED','external_calls':False}
    monkeypatch.setenv('ENABLE_LOCAL_MODEL','false')
    r=post(a,root+'/copilot',{'order_id':order,'message':'Review shortages','workflow':'recovery','locale':'ta'})
    summary=r['result']['localized_summary']
    assert summary['language']=='ta' and not summary['fallback']
    trace_ids={e['trace_id'] for e in r['result']['events']}
    assert summary['recommendations'] and all(x['trace_id'] in trace_ids for x in summary['recommendations'])
    assert summary['recommendation_language']=='ta'

def test_integrated_carrier_reschedule_compensation(setup):
    a,f,o,root,order=setup
    first=post(a,root+'/transport-providers',{'name':'Original carrier','capacity':200,'cost_paise':10000,'lead_days':1},201)
    args={'order_id':order,'objective':'cost'}
    candidate=post(a,root+'/integrated-planning',args)['candidates'][0]
    p=post(a,root+'/integrated-plans',{**args,'carrier_id':candidate['carrier_id'],'expected_candidate':candidate})
    path=root+'/plans/'+p['id']
    post(f,path+'/approve');r=post(a,path+'/execute')
    shipment=r['verification']['shipment_id']
    replacement=post(a,root+'/transport-providers',{'name':'Replacement carrier','capacity':200,'cost_paise':5000,'lead_days':1},201)
    body={'shipment_id':shipment,'provider_id':replacement['id'],'ready_days':2,'request_key':'replace-carrier-001'}
    req=post(a,root+'/shipment-schedule-requests',body,201)
    assert req['payload']['preview']['budget_delta_paise']==-5000
    url=root+'/shipment-schedule-requests/'+req['id']
    post(a,url+'/execute',expected=409);post(f,url+'/approve')
    res=post(a,url+'/execute')
    assert res['result']['budget_delta_paise']==-5000 and not res['result']['external_commitments']
    assert post(a,url+'/execute')['result']==res['result']
    assert get(a,root+'/dashboard')['committed_paise']==268005000
    assert get(a,path+'/verify')['verified']
    graph=get(a,root+'/digital-twin/'+order)
    assert any(n['id']==replacement['id'] for n in graph['nodes'])
    assert not any(n['id']==first['id'] for n in graph['nodes'])

def test_portfolio_scenario_isolated(setup):
    a,f,o,root,order=setup
    existing=get(a,root+'/records/orders')[0]
    other=post(a,root+'/orders',{'customer_id':existing['customer_id'],'product_id':existing['product_id'],'quantity':10,'deadline_days':3})
    stock=get(a,root+'/records/inventory')[0]
    post(a,root+'/inventory',{'product_id':stock['product_id'],'warehouse_id':stock['warehouse_id'],'quantity':130})
    carrier=post(a,root+'/transport-providers',{'name':'Scenario carrier','capacity':210,'cost_paise':10000,'lead_days':1},201)
    before=get(a,root+'/records/inventory')
    r=post(a,root+'/portfolio/simulate',{'order_ids':[order,other['id']],'disabled_carrier_id':carrier['id']})
    assert r['baseline']['full_solution_found'] and not r['scenario']['full_solution_found']
    assert r['cost_change_paise'] is None and r['isolated']
    assert 'source_fingerprint' not in r['scenario'] and 'source_fingerprint' not in r['baseline']
    assert get(a,root+'/records/inventory')==before and get(a,root+'/records/plans')==[]
    assert get(a,root+'/dashboard')['committed_paise']==0

def test_operational_pdf_export(setup):
    from pypdf import PdfReader
    from io import BytesIO
    a,f,o,root,order=setup
    result=a.get('/api/v1'+root+'/reports/summary.pdf')
    assert result.status_code==200 and result.headers['content-type']=='application/pdf'
    text=' '.join(p.extract_text() for p in PdfReader(BytesIO(result.content)).pages)
    assert 'Operational summary' in text and '3,000,000.00' in text
    assert o.get('/api/v1'+root+'/reports/summary.pdf').status_code==404

def test_record_scope_parity_for_private_and_governance_data(setup):
    a,f,o,root,order=setup
    post(a,root+'/workflow-jobs/enqueue')
    post(a,root+'/copilot',{'order_id':order,'message':'Review stock','workflow':'inventory','locale':'en'})
    for kind in ('workflow_jobs','domain_events','audit'):
        assert f.get('/api/v1'+root+'/records/'+kind).status_code==403
        assert f.get('/api/v1'+root+'/records-page/'+kind).status_code==403
        assert o.get('/api/v1'+root+'/records-page/'+kind).status_code==404
    assert get(f,root+'/records/agent_runs')==[]
    assert get(f,root+'/records-page/agent_runs')['total']==0
    assert get(a,root+'/records-page/agent_runs')['total']==2

def test_indic_lexical_evidence_preserves_marks(setup):
    from app.knowledge import tokens
    a,f,o,root,order=setup
    assert 'साठा' in tokens('साठा तपासा')
    doc=post(a,root+'/knowledge',{'title':'Marathi stock policy','content':'साठा तपासा आणि पुरवठा नोंदवा.'},201)
    r=post(a,root+'/knowledge/search',{'query':'साठा'})
    assert r['results'][0]['document_id']==doc['id']
    assert not r['candidate_scan_truncated']
    post(o,root+'/knowledge/search',{'query':'साठा'},404)


def test_native_graph_checkpoint_resume():
    from app.intelligence import resume_graph
    from app.graph_checkpoint import JobSaver
    import json
    selected=['detect_stock_shortage','check_stock_availability']
    snap={'order':{'quantity':5},'stock':[]}
    # Exercise actual native graph with a fresh saver instance per invocation.
    events,saved=resume_graph(selected,snap,'test-native')
    assert len(events)==1 and events[0]['tool']==selected[0]
    restored=json.loads(json.dumps(saved))
    final,finished=resume_graph(selected,snap,'test-native',restored,events)
    assert final[:1]==events and [e['tool'] for e in final]==selected
    assert finished['checkpoints']
    with pytest.raises(ValueError):JobSaver('test-native',restored).get_tuple({'configurable':{'thread_id':'other'}})


def test_on_demand_drain_preserves_scope_and_approval(setup):
    a,f,o,root,order=setup
    job_id=post(a,root+'/workflow-jobs/enqueue')['queued'][0]
    url=root+'/workflow-jobs/'+job_id
    post(o,url+'/drain',expected=404)
    post(f,url+'/drain',expected=403)
    first=post(a,url+'/drain')
    assert first['steps_completed']>0
    for _ in range(first['steps_total']):
        if first['status']=='COMPLETED':break
        first=post(a,url+'/drain')
    assert first['status']=='COMPLETED'
    assert first['steps_completed']==first['steps_total']
    assert post(a,url+'/drain')['run_id']==first['run_id']
    assert get(a,url+'/progress')['steps_completed']==first['steps_total']
    assert get(a,root+'/dashboard')['committed_paise']==0
    assert post(a,root+'/agent-runs/'+first['run_id']+'/request-approval')['status']=='AWAITING_APPROVAL'


def test_automatic_evidence_delegation_without_model(setup,monkeypatch):
    monkeypatch.setenv('ENABLE_LOCAL_MODEL','false')
    a,f,o,root,order=setup
    r=post(a,root+'/copilot',{'order_id':order,'message':'Analyze stock','workflow':'auto','locale':'en'})
    assert r['status']=='COMPLETED'
    result=r['result']
    assert result['mode']=='multi_agent_langgraph'
    assert result['selection_mode']=='keyword_router'
    assert result['selected_agents']==['inventory','validation']
    assert {'get_inventory','check_stock_availability','detect_stock_shortage'}.issubset(result['selected_tools'])
    assert 'validate_business_policy' in result['selected_tools']
    assert len(result['selected_tools'])==len(set(result['selected_tools']))
    traces={e['trace_id'] for e in result['events']}
    assert traces and result['trace_ids']==[e['trace_id'] for e in result['events']]
    assert result['external_commitments'] is False
    assert get(a,root+'/dashboard')['committed_paise']==0

def test_expanded_business_tool_evidence(setup):
    a,f,o,root,order=setup
    def invoke(name):
        return post(a,root+'/tools/execute',{'name':name,'arguments':{'order_id':order}})['result']
    capacity=invoke('check_supplier_capacity')
    assert capacity['eligible_capacity']==sum(x['capacity'] for x in capacity['eligible_offers'])
    impact=invoke('calculate_disruption_impact')
    assert impact['shortage']==80
    assert impact['recovery_procurement_cost_paise']==268000000
    assert impact['one_day_shortage_penalty_scenario_paise'] is None
    assert invoke('validate_constraints')['checks']=={'demand_fulfilled':True,'within_budget':True,'deadline_met':True}


def test_recovery_comparison_and_traceable_delegation(setup,monkeypatch):
    monkeypatch.setenv('ENABLE_LOCAL_MODEL','false')
    a,f,o,root,order=setup
    r=post(a,root+'/copilot',{'order_id':order,'message':'Compare recovery alternatives','workflow':'recovery'})
    assert r['status']=='COMPLETED'
    result=r['result']
    assert result['knowledge_retrieved_before_selection'] is True
    assert 'rank_recovery_plans' in result['selected_tools']
    assert 'validate_constraints' in result['selected_tools']
    traces={e['trace_id'] for e in result['events']}
    assert all(d['source_trace_id'] in traces for d in result['delegation_decisions'])
    assert get(a,root+'/dashboard')['committed_paise']==0
    assert post(a,root+'/agent-runs/'+r['id']+'/request-approval')['status']=='AWAITING_APPROVAL'
