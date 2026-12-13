from pathlib import Path
from playwright.sync_api import sync_playwright
import threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(Path(__file__).resolve().parent.parent/'public'),**kw)
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_port)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for size in [390,1344]:
  t=b.new_page(viewport={'width':size,'height':820},is_mobile=size==390)
  errs=[];missing=set()
  t.on('pageerror',lambda e:errs.append(str(e)[:120]))
  t.on('response',lambda r:missing.add(r.url[len(url):].split('?')[0]) if r.status==404 else None)
  t.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
  t.goto(url+'/',wait_until='domcontentloaded')
  t.wait_for_timeout(2000)
  assert t.locator('raf-discovery').bounding_box()['height']<230
  t.locator('raf-discovery #expand').click(force=True)
  assert t.locator('raf-discovery article').count()==6
  print('width',size,'widget',t.locator('raf-discovery').bounding_box(),'errors',errs[:3],'missing',sorted(missing)[:22])
  t.close()
 b.close()
srv.shutdown()
