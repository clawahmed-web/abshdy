/* p173: searchable book picker for the service forms; free typing still works */
(()=>{'use strict';
const KEY='el3rab-v2-site-data',LIST='rafBookListP173',SEL='#serviceFields input[name="book"],#serviceFields input[name="wanted"],#serviceFields input[name="offered"]';
function titles(){try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');return (d.products||[]).map(p=>({t:String(p.title||'').trim(),a:String(p.author||'').trim(),c:String(p.category||'').trim()})).filter(x=>x.t)}catch(_){return []}}
function ensureList(){let dl=document.getElementById(LIST);const items=titles();
  if(!dl){dl=document.createElement('datalist');dl.id=LIST;dl.setAttribute('data-raf-book-list','1');document.body.append(dl)}
  if(dl.dataset.count!==String(items.length)){dl.replaceChildren(...items.slice(0,500).map(x=>{const o=document.createElement('option');o.value=x.t;o.label=[x.a,x.c].filter(Boolean).join(' \u00b7 ');return o}));dl.dataset.count=String(items.length)}
  return items.length}
function apply(){
  const d=document.getElementById('serviceDialog');if(!d)return;
  const fields=[...d.querySelectorAll(SEL)];if(!fields.length)return;
  const n=ensureList();
  for(const i of fields){if(i.getAttribute('list')===LIST)continue;i.setAttribute('list',LIST);i.setAttribute('autocomplete','off');if(!i.placeholder)i.placeholder='\u0627\u0643\u062a\u0628 \u0623\u0648 \u0627\u062e\u062a\u0627\u0631 \u0645\u0646 \u0643\u062a\u0628 \u0627\u0644\u0645\u0643\u062a\u0628\u0629 ('+n+' \u0643\u062a\u0627\u0628)';}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-service]'))setTimeout(apply,60)},true);
try{new MutationObserver(()=>{const d=document.getElementById('serviceDialog');if(d&&d.open)apply()}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']})}catch(_){}
if(document.readyState!=='loading')apply();else document.addEventListener('DOMContentLoaded',apply);
})();
