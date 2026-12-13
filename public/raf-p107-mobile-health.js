/* Patch 114.4: resilient, local-only mobile overflow diagnostics.
   Error Center content can be rebuilt; never assume status/results nodes still exist. */
(()=>{
  'use strict';
  const hostId='errorCenterPanel';
  const template='<h2>Mobile Fit Check — فحص توافق شاشة الموبايل</h2>'+
    '<p>افتح الصفحة من جهاز الموبايل واضغط الفحص لتحديد العناصر التي تتجاوز عرض الشاشة. لا يرسل التقرير إلى الإنترنت.</p>'+
    '<button type="button" id="rafMobileAudit">افحص عرض الصفحة الحالية</button> '+
    '<button type="button" id="rafMobileDownload">حفظ تقرير JSON</button>'+
    '<p role="status" id="rafMobileAuditStatus"></p>'+
    '<div id="rafMobileAuditResults" class="raf-health-notices"></div>';
  let root=document.getElementById('rafMobileHealth');
  if(!root){root=document.createElement('section');root.className='admin-card';root.id='rafMobileHealth';root.innerHTML=template;}
  let result=null;
  const $=id=>root.querySelector('#'+id);
  function ensureUI(){
    const host=document.getElementById(hostId);
    if(!host)return false;
    if(!root.isConnected||!host.contains(root))host.append(root);
    if(!$('rafMobileAudit')||!$('rafMobileDownload')||!$('rafMobileAuditStatus')||!$('rafMobileAuditResults')){
      root.innerHTML=template;
    }
    return true;
  }
  if(!ensureUI())return;
  const nodeName=el=>el.id?'#'+el.id:el.classList?.length?
    el.tagName.toLowerCase()+'.'+[...el.classList].slice(0,2).join('.'):
    el.tagName.toLowerCase();
  function check(){
    if(!ensureUI())return null;
    const viewport=document.documentElement.clientWidth||innerWidth,offenders=[];
    for(const el of document.querySelectorAll('body *')){
      if(!el.isConnected||el.closest('[hidden]')||el===document.body)continue;
      const style=getComputedStyle(el);
      if(style.display==='none'||style.position==='fixed'||style.position==='absolute')continue;
      const rect=el.getBoundingClientRect();if(!rect.width||!rect.height)continue;
      if(rect.left< -8||rect.right>viewport+8){
        offenders.push({element:nodeName(el),left:Math.round(rect.left),right:Math.round(rect.right),excess:Math.ceil(Math.max(-rect.left,rect.right-viewport))});
        if(offenders.length>=35)break;
      }
    }
    result={at:new Date().toISOString(),viewport,documentWidth:document.documentElement.scrollWidth,offenders};
    const status=$('rafMobileAuditStatus'),list=$('rafMobileAuditResults');
    // Admin panels can be dynamically reconstructed during a scan.
    if(!status||!list)return result;
    status.textContent='عرض الشاشة '+viewport+'px · عرض الصفحة '+result.documentWidth+'px · العناصر المتجاوزة '+offenders.length+(offenders.length===35?' (أول 35)':'');
    list.replaceChildren();
    if(!offenders.length){list.textContent='ما ظهرش خروج أفقي للعناصر المرئية في هذه الشاشة.';return result;}
    offenders.forEach(x=>{const item=document.createElement('p');item.textContent=x.element+' — تجاوز '+x.excess+'px';list.append(item)});
    return result;
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||!root.contains(button))return;
    if(button.id==='rafMobileAudit'){check();return;}
    if(button.id!=='rafMobileDownload')return;
    const report=result||check();if(!report)return;
    const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='ala-raf-mobile-fit-report.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  // When Error Center rebuilds its children, restore the diagnostic card and controls.
  if(typeof MutationObserver!=='undefined'){
    const observer=new MutationObserver(()=>{if(!root.isConnected)ensureUI()});
    observer.observe(document.getElementById(hostId),{childList:true});
  }
  // Restore when navigating back to Error Center if the panel has been replaced.
  document.addEventListener('click',event=>{
    if(event.target.closest('[data-panel="'+hostId+'"]'))queueMicrotask(ensureUI);
  },true);
})();
