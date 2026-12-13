"""Run with python tests/transfer.py after installing Playwright and Chromium."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,json,shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/'public')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    errors=[]
    def page():
        t=b.new_page(viewport={'width':360,'height':810})
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.set_default_timeout(4000)
        t.goto(url+'discover.html');return t
    a=page()
    def open_tool(t):
        t.evaluate("document.querySelector('raf-discovery').rafDesk.open(103)")
    def click(t,act):t.locator('#desk [data-do="'+act+'"]').first.click()
    def upload(raw):
        t.set_input_files('#desk [name=transferFile]',{'name':'desk.json','mimeType':'application/json','buffer':raw})
        click(t,'save')
    a.evaluate("""()=>{
      const book={id:'user-test',title:['العالم','World'],author:['كاتب','Writer'],desc:['',''],tags:['adventure']}
      localStorage['raf-desk-v1']=JSON.stringify({custom:[book],pageGoal:42,minGoal:15,pattern:[1,2,3,4,5,0,0],
        collections:[{id:'1',title:'abc',ids:['user-test','g46']},{id:'2',title:'def',ids:['g84']}],
        queue:['g46','user-test','g84','g46'],books:{
        'user-test':{total:90,page:33,memo:'first',bookmarks:[{id:'mark',page:9,text:'chapter'}],
          sessions:[{id:'s1',date:'2026-11-10',minutes:20,pages:11}]},
        g46:{due:'2027-03-14',page:3,total:80,memo:'original'},g84:{page:20,total:90,bookmarks:[{id:'m',page:15,text:'m'}]}}})
      localStorage['raf-discover-2026-v2']=JSON.stringify({shelf:{'user-test':2,g46:2,g84:2}})
    }""")
    a.reload();open_tool(a)
    with a.expect_download() as dl:click(a,'exportDesk')
    raw=dl.value.path().read_bytes()
    t=page()
    t.evaluate("""()=>{localStorage['raf-desk-v1']=JSON.stringify({pageGoal:20,queue:['g84'],collections:[{id:'abc',title:'abc',ids:['g46']}],books:{g46:{due:'2027-02-02',total:80,page:30,memo:'keep'},g84:{page:1,total:40,bookmarks:[{id:'old',page:1,text:'start'}]}}})}""")
    t.reload();open_tool(t)
    upload(b'{"version":2}')
    t.wait_for_function("document.querySelector('raf-discovery').shadowRoot.querySelector('#desk .notice').textContent.includes('ملف غير صالح')")
    assert not t.locator('[data-do=applyMerge]').count()
    bad=json.loads(raw);bad['desk']['books']['g46']['due']='2027-02-30'
    upload(json.dumps(bad).encode())
    t.wait_for_function("document.querySelector('raf-discovery').shadowRoot.querySelector('#desk .notice').textContent.includes('ملف غير صالح')")
    assert not t.locator('[data-do=applyMerge]').count()
    upload(raw);click(t,'cancelMerge')
    assert t.evaluate("!JSON.parse(localStorage['raf-desk-v1']).custom")
    upload(raw)
    t.wait_for_selector('[data-do=applyMerge]')
    assert t.evaluate("document.querySelector('raf-discovery').rafDesk.ui.scrollWidth<=360")
    assert t.locator('#mergeReview ol li').count()==3
    assert t.locator('#mergeReview ol li').last.inner_text()=='العالم'
    assert t.locator('[name=goal-pageGoal]').input_value()=='local'
    t.locator('[name=goal-due-g46]').select_option('file')
    click(t,'applyMerge')
    t.wait_for_function("JSON.parse(localStorage['raf-desk-v1']).custom?.length===1")
    t.reload()
    assert t.evaluate("""()=>{
        const s=JSON.parse(localStorage['raf-desk-v1']),x=s.books['user-test']
        return s.pageGoal===20 && s.minGoal===15 && s.pattern.join()==='1,2,3,4,5,0,0' &&
         s.books.g46.due==='2027-03-14' && s.collections.length===2 && s.collections[0].ids.join()==='g46,user-test' &&
         s.queue.join()==='g84,g46,user-test' && s.custom.length===1 && x.page===33 && x.memo==='first' && x.bookmarks.length===1 &&
         x.sessions.length===1 && s.books.g46.page===30 && s.books.g46.memo==='keep' &&
         s.books.g84.page===1 && s.books.g84.bookmarks[0].id==='old' && document.querySelector('raf-discovery').rafCore.shelf()['user-test']===2
    }""")
    open_tool(t);upload(raw)
    t.wait_for_function("document.querySelector('raf-discovery').shadowRoot.querySelector('#mergeReview').textContent.includes('لا توجد إضافات')")
    assert not t.locator('[data-do=applyMerge]').is_visible()
    edition=t.locator('[name=edition-g84]')
    edition.select_option('scale')
    assert t.locator('[data-do=applyMerge]').is_visible()
    edition.select_option('local')
    assert not t.locator('[data-do=applyMerge]').is_visible()
    t.locator('[name=goal-pageGoal]').select_option('file')
    edition.select_option('file');click(t,'applyMerge')
    t.reload()
    assert t.evaluate("""()=>{
      const x=JSON.parse(localStorage['raf-desk-v1']).books.g84
      return JSON.parse(localStorage['raf-desk-v1']).pageGoal===42 && x.total===90 && x.page===20 && x.bookmarks[0].id==='m' && x.editions[40].bookmarks[0].id==='old'
    }""")
    assert not errors,errors
    b.close()
server.shutdown()
print('Library transfer passed')
