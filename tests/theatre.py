from pathlib import Path
from playwright.sync_api import sync_playwright
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,shutil
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for fallback in [False,True]:
  t=b.new_page(viewport={'width':360,'height':800})
  t.set_default_timeout(6000)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  if fallback:t.add_init_script("const get=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:get.call(this,type,...args)}")
  t.goto(url);t.select_option('#ch','4');t.click('#theatre')
  print(t.url,errors,flush=True)
  assert t.locator('#chapter').input_value()=='4'
  assert t.locator('canvas').count()==int(not fallback)
  if not fallback:
   t.click('#angle');t.click('#lamp');t.click('#play');t.click('#restart')
   t.select_option('#chapter','0');t.wait_for_timeout(400);t.screenshot(path='/tmp/theatre360.png')
  for j,(right,a,c) in enumerate([(0,12,6),(1,10,8),(0,60,60),(1,50,10),(0,400,2),(1,2,1),(1,180,3),(0,1,1)]):
   result=t.evaluate("""([j,r,a,c])=>{
     const q=s=>document.querySelector(s),ch=q('#chapter')
     ch.value=j;ch.dispatchEvent(new Event('change'))
     q('#answers').children[1-r].click()
     if(!q('#advance').hidden)throw Error('wrong answer advanced')
     q('#answers').children[r].click()
     if(!q('#advance').disabled)throw Error('skip')
     q('#axis0').value=a;q('#axis1').value=c;q('#axis1').dispatchEvent(new Event('input'))
     q('#advance').click()
     return [q('#step').textContent,q('#reading').textContent,document.body.scrollWidth]
   }""",[j,right,a,c])
   print(j,result,flush=True)
   assert 'فسّر' in result[0] and result[2]<=360
  assert not errors,errors
  t.reload();assert t.locator('#progress').inner_text().startswith('8 / 8')
  if not fallback:
   t.set_viewport_size({'width':1280,'height':800});t.wait_for_timeout(400);t.screenshot(path='/tmp/theatre1280.png')
  t.click('#return');assert 'lesson-' in t.url
  t.close()
 b.close()
server.shutdown()
