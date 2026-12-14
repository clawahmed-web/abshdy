from pathlib import Path
import json,re,zipfile
root=Path(__file__).resolve().parent
proj=root.parent
dest=proj.parent
books=[s.split('|') for s in (root/'books.txt').read_text().splitlines()]
assert all(len(b)==8 for b in books)
css=(root/'theme.css').read_text()
js=(root/'main.js').read_text().replace("'<style>__CSS__</style><div id=\"app\"></div>'",json.dumps('<style>'+css+'</style><div id="app"></div>')).replace('__DATA__',json.dumps(books,ensure_ascii=False)).replace('__ART__',(root/'art.svg').read_text())
assert '</script' not in js.lower()
public=proj/'public'
(public/'raf-reader.js').write_text(js)
head='''<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>على الرف | اكتشف قراءتك القادمة</title><meta name="theme-color" content="#133e39"><style>body{margin:0;background:#e6ede9}body:has(raf-discovery[data-theme="dark"]){background:#0d1a1d}</style></head><body>'''
tail='<noscript>فعّل JavaScript لتجربة رف القراءة.</noscript></body></html>'
frag='<raf-discovery></raf-discovery><script src="/raf-reader.js?v=reader117" defer></script>'
standalone=head+'<raf-discovery data-standalone="1"></raf-discovery><script>'+js+'</script>'+tail
store_nav="<nav aria-label=\"التنقل بين المتجر ومفكرة القراءة\" style=\"display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:12px 20px;background:#133e39;color:#fff;font:600 15px system-ui,sans-serif\"><span>على الرف · مفكرة القراءة</span><a href=\"/\" style=\"color:#fff;text-decoration:underline;padding:6px 0\">العودة للموقع الكامل ←</a></nav>"
(public/'discover.html').write_text(head+store_nav+frag+tail)
(dest/'Alaraf-Reader.html').write_text(standalone)
with zipfile.ZipFile(dest/'Alaraf-Pages.zip','w',zipfile.ZIP_DEFLATED) as f:
 f.writestr('index.html',standalone)
 f.writestr('_headers','/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: microphone=(),camera=(),geolocation=()\n')
frag=frag.replace('<raf-discovery>', '<raf-discovery data-compact="1">')
index=public/'index.html'
def integrate(source):
 if '<raf-discovery' in source:return source.replace('<raf-discovery>', '<raf-discovery data-compact="1">')
 pos=source.find('</section>',source.index('id="intro"'))+10
 return source[:pos]+'\n    '+frag+source[pos:]
def storefront_entry(source):
 anchor="<a class=\"button button-soft\" href=\"/?page=raf-tools\">أدوات القارئ</a>"
 link="<a class=\"button button-soft\" href=\"/discover.html\" data-raf-reader-entry>مفكرة القراءة</a>"
 if 'data-raf-reader-entry' not in source and anchor in source:
  source=source.replace(anchor,anchor+link,1)
 return source.replace('/raf-reader.js?v=reader115','/raf-reader.js?v=reader117').replace('/raf-reader.js?v=reader116','/raf-reader.js?v=reader117')
index.write_text(storefront_entry(integrate(index.read_text())))
with zipfile.ZipFile(dest/'Alaraf-Update.zip','w',zipfile.ZIP_DEFLATED) as f:
 for name in ['index.html','discover.html','raf-reader.js']:f.write(public/name,'public/'+name)
 f.write(root/'INSTALL.md','INSTALL.md')
fragment='<raf-discovery data-compact="1"></raf-discovery><script>'+js+'</script>'
patch='''  /* RAF-READER-INLINE-1 */
  if (page === "index.html" && !html.includes("<raf-discovery")) {
    const rafHero = html.indexOf('id="intro"');
    const rafEnd = rafHero >= 0 ? html.indexOf("</section>", rafHero) : -1;
    const rafAt = rafEnd >= 0 ? rafEnd + 10 : html.lastIndexOf("</body>");
    if (rafAt >= 0) {
      html = html.slice(0, rafAt) + '''+json.dumps(fragment,ensure_ascii=False)+''' + html.slice(rafAt);
    }
  }
'''
template=(root/'merge-template.html').read_text()
(dest/'Alaraf-Merge.html').write_text(template.replace('__PATCH__',json.dumps(patch,ensure_ascii=False).replace('<',r'\u003c')))
