/* Patch 105 — on-demand local performance and interface health diagnostics. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_SITE_HEALTH_CORE=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
function audit(document,performance,environment={}){
 const all=[...document.querySelectorAll('*')],ids=all.map(el=>el.id).filter(Boolean),seen=new Set(),duplicates=new Set();ids.forEach(id=>{if(seen.has(id))duplicates.add(id);seen.add(id)});
 const images=[...document.images],broken=images.filter(x=>x.complete&&x.naturalWidth===0).length,missingAlt=images.filter(x=>!x.hasAttribute('alt')).length;
 const buttons=[...document.querySelectorAll('button')],unnamedButtons=buttons.filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')&&!b.title).length;
 const nav=[...document.querySelectorAll('.admin-nav-item[data-panel]')],missingPanels=nav.filter(b=>!document.getElementById(b.dataset.panel)).length;
 const externalLinks=[...document.querySelectorAll('a[href^="http"]')],noRel=externalLinks.filter(a=>a.target==='_blank'&&!String(a.rel).includes('noopener')).length;
 const resources=performance?.getEntriesByType?.('resource')||[],navigation=performance?.getEntriesByType?.('navigation')||[];
 const totalTransferred=resources.reduce((sum,r)=>sum+(Number(r.transferSize)||0),0),navEntry=navigation[0];
 const storageBytes=Number(environment.storageBytes)||0;
 return {
  domNodes:all.length,imageCount:images.length,brokenImages:broken,missingAlt,
  buttonCount:buttons.length,unnamedButtons,duplicateIds:[...duplicates].slice(0,30),missingPanels,
  insecureExternalTargets:noRel,scriptCount:document.scripts.length,resourceCount:resources.length,
  transferKB:Math.round(totalTransferred/1024),pageLoadMs:navEntry?Math.round(navEntry.duration):null,
  domContentLoadedMs:navEntry?Math.round(navEntry.domContentLoadedEventEnd):null,
  storageKB:Math.round(storageBytes/1024),offline:Boolean(environment.offline),
  reducedMotion:Boolean(environment.reducedMotion),serviceWorker:Boolean(environment.serviceWorker),
  createdAt:new Date().toISOString()
 };}
function notices(a){const p=[];if(a.duplicateIds.length)p.push('معرّفات HTML مكررة: '+a.duplicateIds.join(', '));if(a.missingPanels)p.push('أزرار إدارة بدون صفحة مرتبطة: '+a.missingPanels);if(a.brokenImages)p.push('صور فشل تحميلها: '+a.brokenImages);if(a.unnamedButtons)p.push('أزرار بدون اسم واضح لقارئ الشاشة: '+a.unnamedButtons);if(a.missingAlt)p.push('صور بدون نص بديل: '+a.missingAlt);if(a.insecureExternalTargets)p.push('روابط خارجية تحتاج noopener: '+a.insecureExternalTargets);if(a.domNodes>10000)p.push('عدد عناصر الصفحة مرتفع؛ فكر في تقسيم القوائم الثقيلة');if(a.pageLoadMs>4000)p.push('التحميل الأولي بطيء في هذه الجلسة');return p}
return {audit,notices};
});
(()=>{'use strict';if(typeof window==='undefined'||!window.document?.getElementById('rafSiteHealthPanel'))return;const C=window.RAF_SITE_HEALTH_CORE,$=id=>document.getElementById(id),key=()=>{const a=window.RAF_TEST_ADMIN_AUTH||{};return 'raf-low-motion-v1:'+(window.RAF_TEST_MODE?'TEST:':'LIVE:')+(a.role==='employee'?'staff:'+String(a.employeeId||'unknown'):'owner')};
let latest=null;const lowMotion=()=>localStorage.getItem(key())==='1';
function applyLite(){document.documentElement.classList.toggle('raf-low-motion',lowMotion());$('rafSiteLite').checked=lowMotion()}
function check(){let storageBytes=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)||'',v=localStorage.getItem(k)||'';storageBytes+=(k.length+v.length)*2}}catch(_){};
 latest=C.audit(document,performance,{storageBytes,offline:!navigator.onLine,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,serviceWorker:!!navigator.serviceWorker?.controller});
 const entries=[['عناصر الصفحة',latest.domNodes],['صور الصفحة',latest.imageCount],['صور تالفة',latest.brokenImages],['صور بلا وصف',latest.missingAlt],['أزرار بلا اسم',latest.unnamedButtons],['معرفات مكررة',latest.duplicateIds.length],['أقسام إدارة ناقصة',latest.missingPanels],['روابط خارجية غير آمنة',latest.insecureExternalTargets],['ملفات JavaScript',latest.scriptCount],['موارد تم تحميلها',latest.resourceCount],['حجم موارد الشبكة التقديري',latest.transferKB+' KB'],['مدة التحميل',latest.pageLoadMs===null?'غير متاحة':latest.pageLoadMs+' ms'],['DOM Ready',latest.domContentLoadedMs===null?'غير متاحة':latest.domContentLoadedMs+' ms'],['حجم التخزين المحلي التقديري',latest.storageKB+' KB'],['الشبكة',latest.offline?'غير متصل':'متصل'],['Service Worker',latest.serviceWorker?'نشط':'غير نشط']];
 const target=$('rafSiteHealthRows');target.replaceChildren();for(const [name,value] of entries){const row=document.createElement('div');row.className='raf-health-metric';const keyNode=document.createElement('span');keyNode.textContent=name;const val=document.createElement('strong');val.textContent=String(value);row.append(keyNode,val);target.append(row)}
 const problems=C.notices(latest),box=$('rafSiteHealthNotices');box.replaceChildren();if(!problems.length){box.textContent='الفحوص المحددة لم تُظهر تنبيهات. ده مش بديل لاختبار الوظائف الفعلي.'}else for(const line of problems){const p=document.createElement('p');p.textContent=line;box.append(p)}
 $('rafSiteHealthStatus').textContent='آخر فحص: '+new Date(latest.createdAt).toLocaleString('ar-EG')+' · فحص قراءة فقط، بدون تغيير بيانات الموقع.';}
$('rafSiteRun').addEventListener('click',check);$('rafSiteLite').addEventListener('change',e=>{try{localStorage.setItem(key(),e.target.checked?'1':'0')}catch(_){}applyLite();$('rafSiteHealthStatus').textContent=e.target.checked?'تم تفعيل تقليل الحركات والمؤثرات الثقيلة.':'تم إعادة المؤثرات البصرية الأصلية.'});
$('rafSiteExport').addEventListener('click',()=>{if(!latest)check();const blob=new Blob([JSON.stringify({...latest,notices:C.notices(latest)},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ala-raf-site-health.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
applyLite();document.addEventListener('raf:admin-authenticated',()=>{applyLite();setTimeout(check,0)});
window.RAF_SITE_HEALTH={check};
})();
