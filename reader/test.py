import sys
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
from pathlib import Path
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(Path(__file__).resolve().parent.parent.parent),**kw)
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_port)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for size in [320,390,1344]:
  t=b.new_page(viewport={'width':size,'height':820})
  t.set_default_timeout(3000)
  err=[]
  t.on('pageerror',lambda e:err.append(str(e)[:120]))
  t.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
  t.goto(url+'/Alaraf-Reader.html')
  assert t.locator('article').count()==6
  assert t.evaluate('document.body.scrollWidth<=innerWidth')
  assert t.locator('#app').evaluate('a=>a.scrollWidth<=a.clientWidth')
  t.locator('#next').click()
  assert t.locator('article').count()==12
  t.locator('#query').fill('غموض قصير بدون رعب')
  t.locator('#query').press('Enter')
  assert t.locator('h3').first.inner_text()=='مغامرات شيرلوك هولمز'
  assert 'دراكولا' not in t.locator('h3').all_inner_texts()
  t.locator('button[data-act=save]').first.click()
  t.locator('button[data-tab=saved]').click()
  assert t.locator('article').count()==1
  t.locator('button[data-act=finish]').click()
  assert t.locator('progress').get_attribute('value')=='1'
  t.locator('#night').click()
  t.locator('#lang').click()
  t.reload()
  assert t.locator('#app').get_attribute('dir')=='ltr'
  assert t.locator('#app').get_attribute('class')=='dark'
  t.locator('button[data-tab=saved]').click()
  assert t.locator('progress').get_attribute('value')=='1'
  t.locator('button[data-act=similar]').first.click()
  assert t.locator('article').count()>0
  t.locator('#clear').click()
  t.locator('#query').fill('short mystery without horror')
  t.locator('#query').press('Enter')
  assert 'Sherlock Holmes' in t.locator('h3').first.inner_text()
  t.locator('#query').fill('xyzzzzz');t.locator('#query').press('Enter')
  t.locator('#again').click()
  t.locator('[data-mood="science"]').click()
  assert t.locator('article').count()>=3
  t.locator('#surprise').click()
  assert not err,err
  if size==390:t.screenshot(path='/tmp/raf-mobile.png')
  print('standalone',size,'OK')
  t.add_init_script("""window.__RAF_SEED__={'el3rab-v2-site-data':{products:[{id:'123',title:'مغامرة <img> تجسس',author:'اسم',category:'غموض',type:'ورقي'},{id:'demo-123',title:'demo',type:'ورقي'}]}}""")
  t.goto(url+'/alaraf-public-source/public/discover.html')
  t.route('**/raf-reader.js*',lambda r:r.fulfill(path=str(Path(__file__).parent.parent/'public/raf-reader.js'),content_type='application/javascript'))
  t.reload()
  t.locator('[data-tab=shop]').click()
  assert t.locator('article').count()==1 and t.locator('article img').count()==0
  assert t.locator('article a').first.get_attribute('href')=='/?page=bookDetail&book=123'
  print('catalog',size,'OK')
  t.close()
 b.close()
srv.shutdown()
