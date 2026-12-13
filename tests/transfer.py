"""Run with python tests/transfer.py after installing Playwright and Chromium."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,json,shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    errors=[]
    def page():
        t=b.new_page(viewport={'width':360,'height':810})
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.set_default_timeout(4000)
        t.goto(url);return t
    a=page()
    a.evaluate("""()=>{done[id(0)]=1;save();F.notes[0]='remote';F.notes[1]='biology';F.read('fav',{})[1]=true;F.cards.create(0,'Q','A')}""")
    a.click('#openTransfer')
    with a.expect_download() as dl:a.click('#exportStudy')
    raw=dl.value.path().read_bytes()
    t=page()
    t.evaluate("""()=>{done[id(0)]=2;save();F.notes[0]='local';F.put('notes',F.notes)}""")
    t.click('#openTransfer')
    def upload(data):
        t.set_input_files('#importStudy',{'name':'data.json','mimeType':'application/json','buffer':data})
    upload(b'{}');t.get_by_text('تعذرت قراءة',exact=False).first.wait_for()
    assert not t.is_visible('#mergeStudy')
    upload(raw);t.wait_for_selector('#mergeStudy');t.get_by_text('إلغاء',exact=True).first.click()
    assert t.evaluate('done[id(0)]===2 && F.cards.all.length===0')
    upload(raw);t.click('#mergeStudy')
    assert t.evaluate('document.body.scrollWidth<=360')
    t.reload()
    assert t.evaluate("done[id(0)]===3 && F.notes[0]==='local' && F.notes[1]==='biology' && F.read('fav',{})[1] && F.cards.all.length===1")
    t.click('#openTransfer');upload(raw)
    t.get_by_text('لا توجد بيانات جديدة',exact=False).first.wait_for()
    assert not t.is_visible('#mergeStudy') and not errors,errors
    b.close()
server.shutdown()
print('Transfer passed')
