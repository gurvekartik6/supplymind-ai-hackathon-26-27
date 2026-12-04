"""Browser regression test of both UI implementations against disposable local data.

Run after npm install and SUPPLYMIND_BACKEND_URL=http://127.0.0.1:8765 npm run build
in frontend/. No hosted credentials or database are used.
"""
import os,sys,subprocess,tempfile,time,urllib.request,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
BACKEND='http://127.0.0.1:8765'
FRONTEND='http://127.0.0.1:8766'

def ready(url,proc):
    for _ in range(160):
        if proc.poll() is not None:raise RuntimeError('Server exited before readiness')
        try:
            with urllib.request.urlopen(url,timeout=1) as response:
                if response.status==200:return
        except Exception:time.sleep(.25)
    raise RuntimeError('Server readiness timed out')

def nav(page,label):
    page.locator('nav[aria-label="Main navigation"] button').filter(has_text=re.compile(re.escape(label)+'$')).click()
def tab(page,label):
    page.locator('[aria-label="Section pages"]').get_by_role('button',name=label,exact=True).click()
def fill_form(page,button,fields):
    form=page.locator('form').filter(has=page.get_by_role('button',name=button,exact=True)).first
    for label,value in fields.items():form.get_by_label(label,exact=True).fill(value)
    form.get_by_role('button',name=button,exact=True).click()
def wait_ui(page):
    expect(page.locator('body')).not_to_have_attribute('aria-busy','true',timeout=20000)
    expect(page.locator('.loading-panel')).to_have_count(0,timeout=20000)
def browser_flow(browser,url,tag):
    context=browser.new_context(viewport={'width':1440,'height':900})
    page=context.new_page();errors=[];http_errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('response',lambda response:http_errors.append((response.status,response.url)) if '/api/v1/' in response.url and response.status>=400 and '/auth/me' not in response.url else None)
    page.goto(url,wait_until='networkidle')
    expect(page.get_by_text('Workspace 0.3.1',exact=False)).to_be_visible()
    # Use local, fictitious accounts and business records only.
    page.locator('summary').filter(has_text=re.compile('^(Create an account|Register)$')).click()
    form=page.locator('form').filter(has=page.get_by_role('button',name='Register',exact=True)).first
    form.get_by_label('Name',exact=True).fill('Local reviewer '+tag)
    form.get_by_label('Email',exact=True).fill(tag+'@example.test')
    form.locator('input[type=password]').fill('local-test-password-12345')
    form.get_by_role('button',name='Register',exact=True).click()
    expect(page.get_by_role('heading',name='Set up your workspace')).to_be_visible(timeout=20000)
    page.get_by_text('Create an organization',exact=True).click()
    fill_form(page,'Create organization',{'Name':'Local operations '+tag,'Budget (₹)' if tag=='render' else 'Budget ₹':'500000'})
    expect(page.locator('nav[aria-label="Main navigation"] button')).to_have_count(8,timeout=20000)
    wait_ui(page)
    expect(page.get_by_text('Open orders',exact=True)).to_be_visible()
    assert not page.get_by_role('button',name=re.compile('Load .* (example|dataset)',re.I)).count()
    nav(page,'Inventory');wait_ui(page);tab(page,'Warehouses');wait_ui(page)
    expect(page.get_by_role('heading',name='Warehouse directory')).to_be_visible()
    fill_form(page,'Create warehouse',{'Warehouse name':'North distribution center'})
    expect(page.get_by_role('heading',name='North distribution center')).to_be_visible(timeout=20000)
    page.get_by_text('Edit warehouse',exact=True).click()
    fill_form(page,'Save changes',{'Warehouse name':'North logistics center'})
    expect(page.get_by_role('heading',name='North logistics center')).to_be_visible(timeout=20000)
    wait_ui(page)
    tab(page,'Product catalog');wait_ui(page)
    fill_form(page,'Add product' if tag=='render' else 'Create product',{'Name' if tag=='render' else 'Product name':'Test component','SKU':'LOCAL-001'})
    expect(page.get_by_role('cell',name='Test component',exact=True)).to_be_visible(timeout=20000)
    wait_ui(page)
    tab(page,'Stock overview');wait_ui(page)
    stock=page.locator('form').filter(has=page.get_by_role('button',name='Record stock' if tag=='render' else 'Save stock',exact=True)).first
    stock.locator('[name="product_id"]').select_option(label='Test component')
    stock.locator('[name="warehouse_id"]').select_option(label='North logistics center')
    stock.locator('[name="quantity"]').fill('120')
    stock.get_by_role('button',name='Record stock' if tag=='render' else 'Save stock',exact=True).click()
    expect(page.get_by_role('cell',name='120',exact=True)).to_be_visible(timeout=20000)
    wait_ui(page);tab(page,'Warehouses');wait_ui(page)
    expect(page.get_by_text('1 product lines · 120 available · 0 reserved',exact=True)).to_be_visible()
    # Visit every exposed contextual page, checking navigation and API errors.
    visited=[]
    for group in ('Overview','Orders','Inventory','Procurement','Logistics','Planning','Approvals','Settings'):
        nav(page,group);wait_ui(page)
        tabs=page.locator('[aria-label="Section pages"] button')
        names=tabs.all_text_contents()
        for name in names:
            tab(page,name.strip());wait_ui(page)
            expect(page.get_by_role('heading',level=1)).to_have_text(name.strip(),timeout=15000)
            visited.append(name.strip())
    page.set_viewport_size({'width':390,'height':844})
    nav(page,'Inventory');wait_ui(page);tab(page,'Warehouses');wait_ui(page)
    expect(page.get_by_role('heading',name='Warehouse directory')).to_be_visible()
    for selector in ('nav[aria-label="Main navigation"]','[aria-label="Section pages"]','h1:visible'):
        box=page.locator(selector).first.bounding_box()
        assert box and box['x']>=-3 and box['x']+box['width']<=393, f'Mobile element exceeds viewport: {selector}'
    assert not errors,errors
    assert not http_errors,http_errors
    print(f'{tag}: PASS — registration, organization, 8 groups, warehouse create/edit, stock, {len(visited)} contextual pages, mobile layout',flush=True)
    context.close()

def main():
    with tempfile.TemporaryDirectory() as tmp:
        env={**os.environ,'APP_ENV':'test','DATABASE_URL':'sqlite:///'+str(Path(tmp)/'ui.db'),'SUPPLYMIND_BACKEND_URL':BACKEND,'RENDER':'false'}
        with open(Path(tmp)/'backend.log','w+') as backlog,open(Path(tmp)/'frontend.log','w+') as frontlog:
            backend=subprocess.Popen([sys.executable,'-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8765'],cwd=ROOT,env=env,stdout=backlog,stderr=backlog)
            frontend=None
            try:
                ready(BACKEND+'/api/v1/health/ready',backend)
                frontend=subprocess.Popen(['npm','run','start','--','--hostname','127.0.0.1','--port','8766'],cwd=ROOT/'frontend',env=env,stdout=frontlog,stderr=frontlog)
                ready(FRONTEND,frontend)
                with sync_playwright() as p:
                    browser=p.chromium.launch()
                    browser_flow(browser,BACKEND,'render')
                    browser_flow(browser,FRONTEND,'next')
                    browser.close()
            except Exception:
                for log in (backlog,frontlog):
                    log.flush();log.seek(0);print(log.read()[-7000:])
                raise
            finally:
                for proc in (frontend,backend):
                    if proc:proc.terminate();proc.wait(timeout=15)
if __name__=='__main__':main()
