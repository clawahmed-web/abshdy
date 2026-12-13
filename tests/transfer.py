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
    a.evaluate("""()=>{const e=F.exam
        e.start([{j:0,kind:'mc'},{j:1,kind:'num'}])
        e.session.questions[0].ans=D[0][7];e.finish()
        F.read('errors',{})['num-1']={c:1,note:'units'}
    }""")
    a.evaluate("""()=>{
        labId=0;setup();$('record').click()
        F.put('report-0',['Ohm','V','linear','ideal'])
        F.open(F.experiments[0].title)
        Array.from(F.panel.querySelectorAll('input[type=range]')).at(-1).value=137
    }""")
    a.get_by_text('قارن بهذه القراءة',exact=True).click()
    a.evaluate("localStorage.setItem('fasl-stage','[1,3]')")
    a.click('#openTransfer')
    with a.expect_download() as dl:a.click('#exportStudy')
    raw=dl.value.path().read_bytes()
    t=page()
    t.evaluate("""()=>{done[id(0)]=2;save();F.notes[0]='local';F.put('notes',F.notes)}""")
    t.evaluate("localStorage.setItem('fasl-stage','[2,3]')")
    t.click('#openTransfer')
    def upload(data):
        t.set_input_files('#importStudy',{'name':'data.json','mimeType':'application/json','buffer':data})
    upload(b'{}');t.get_by_text('تعذرت قراءة',exact=False).first.wait_for()
    assert not t.is_visible('#mergeStudy')
    invalid=json.loads(raw);invalid['readings']['61'][0]['marker']='201'
    upload(json.dumps(invalid).encode());t.wait_for_function("document.querySelector('#studyPreview').innerText.includes('تعذرت')")
    bad=json.loads(raw);bad['tests'][0]['questions'][0]['j']=-1
    upload(json.dumps(bad).encode());t.wait_for_function("document.querySelector('#studyPreview').innerText.includes('تعذرت')")
    upload(raw);t.wait_for_selector('#mergeStudy')
    assert '1 / 2' in t.inner_text('#studyPreview')
    t.get_by_text('إلغاء',exact=True).first.click()
    assert t.evaluate('done[id(0)]===2 && F.cards.all.length===0')
    upload(raw);t.click('#mergeStudy')
    assert t.evaluate("JSON.parse(localStorage.getItem('fasl-stage')).join(',')==='1,2,3'")
    assert t.evaluate('document.body.scrollWidth<=360')
    assert t.evaluate("F.exam.log.length===1 && F.exam.percent(F.exam.log[0])===50 && F.read('errors',{})['num-1'].note==='units'")
    assert t.evaluate("F.labbook.entries.length===1 && F.read('report-0',[])[2]==='linear'")
    t.reload()
    t.evaluate("F.open(F.experiments[0].title)")
    t.get_by_text('استرجاع الضبط',exact=True).click()
    assert t.evaluate("Array.from(F.panel.querySelectorAll('input[type=range]')).at(-1).value==='137'")
    assert t.evaluate("F.exam.log.length===1 && F.exam.unresolved()[0].j===1")
    assert t.evaluate("done[id(0)]===3 && F.notes[0]==='local' && F.notes[1]==='biology' && F.read('fav',{})[1] && F.cards.all.length===1")
    t.click('#openTransfer');upload(raw)
    t.get_by_text('لا توجد بيانات جديدة',exact=False).first.wait_for()
    assert not t.is_visible('#mergeStudy') and not errors,errors
    pick=t.locator('select[aria-label^="اختيار الملاحظة"]')
    pick.select_option('file');t.click('#mergeStudy')
    assert t.evaluate("F.notes[0]==='remote'")
    t.evaluate("F.notes[0]='local';F.put('notes',F.notes)")
    upload(raw);pick.select_option('both');t.click('#mergeStudy')
    t.reload()
    assert t.evaluate("F.notes[0].startsWith('local') && F.notes[0].endsWith('remote')")
    t.click('#openTransfer');upload(raw)
    t.get_by_text('لا توجد بيانات جديدة',exact=False).first.wait_for()
    assert not pick.count() and not errors,errors
    b.close()
server.shutdown()
print('Transfer passed')
