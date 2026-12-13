/* Patch 98: report structural menu entries from the actual TEST page.
 * TEST uses the SAME HTML/JS as LIVE; customer/order data remain isolated. */
(()=>{'use strict';
  if(!window.RAF_TEST_MODE || window.top===window)return;
  const source=()=>{
    let base='';
    try{base=sessionStorage.getItem('raf-test-parent-origin')||new URL(document.referrer).origin}catch(_){}
    return /^http:\/\/127\.0\.0\.1:\d+$/.test(base)?base:null;
  };
  let previous='';
  function report(){
    const target=source();if(!target)return;
    const admin=document.body?.classList.contains('admin-body');
    const nav=admin
      ? Array.from(document.querySelectorAll('.admin-nav [data-panel]'),n=>String(n.dataset.panel))
      : Array.from(document.querySelectorAll('a[href*="page="]'),n=>{
          try{return new URL(n.href,location.href).searchParams.get('page')||''}catch(_){return ''}
        }).filter(Boolean);
    const panels=admin?Array.from(document.querySelectorAll('.admin-panel[id]'),n=>n.id):[];
    const detail={rafTest:true,type:'menu-parity',kind:admin?'admin':'customer',nav:Array.from(new Set(nav)).sort(),panels:Array.from(new Set(panels)).sort()};
    const hash=JSON.stringify(detail);if(hash===previous)return;previous=hash;
    window.parent.postMessage(detail,target);
  }
  const start=()=>{
    report();
    const root=document.querySelector('.admin-nav')||document.querySelector('header');
    if(root && window.MutationObserver){
      let pending=false;
      new MutationObserver(()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;report()})}).observe(root,{childList:true,subtree:true});
    }
  };
  window.addEventListener('load',start,{once:true});
  window.addEventListener('raf:admin-authenticated',report);
  // Parent bootstrap may complete after the load event; provide a fresh report
  // without exposing account/session information.
  window.addEventListener('message',event=>{if(event.source===window.parent&&event.data?.rafTest&&event.data?.type==='bootstrap')report()});
})();
