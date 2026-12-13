from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':360,'height':760},accept_downloads=True)
 errors=[];requests=[]
 t.on('pageerror',lambda e:errors.append(str(e)[:90]))
 t.on('request',lambda r:requests.append(r.url[:65]))
 t.set_content((base.parent/'Alaraf-Merge.html').read_text())
 t.set_default_timeout(4500)
 t.locator('input').set_input_files(str(base/'worker.js'))
 with t.expect_download() as dl:t.locator('#download').click()
 d=dl.value
 assert d.suggested_filename=='worker-with-reader.js'
 with tempfile.TemporaryDirectory() as td:
  path=Path(td)/d.suggested_filename;d.save_as(path)
  assert path.read_text().count('/* RAF-READER-INLINE-1 */')==1
  t.locator('input').set_input_files(str(path))
  t.locator('#feedback.error').wait_for()
  assert t.locator('#done').is_hidden()
 t.locator('summary').first.click()
 t.locator('#source').fill('not valid')
 t.locator('#paste').click()
 assert t.locator('#done').is_hidden()
 assert not errors,errors
 assert not requests,requests
 print('Local browser import and download, error handling and zero network requests OK')
 b.close()
