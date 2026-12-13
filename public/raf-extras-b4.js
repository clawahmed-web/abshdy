(()=>{'use strict';
const isTyping=()=>{const a=document.activeElement;return a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)};
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!isTyping()){const s=document.getElementById('siteSearch');if(s&&s.tagName==='INPUT'&&s.offsetParent!==null){e.preventDefault();s.focus();s.select()}}
 else if(e.key==='Escape'){const a=document.activeElement;if(a&&a.id==='siteSearch')a.blur()}
});
let box=null,timer=0;
function show(text,ok){
 if(!box){box=document.createElement('div');box.id='rafNetToast';box.setAttribute('role','status');box.setAttribute('aria-live','polite');document.body.append(box)}
 box.textContent=text;box.dataset.ok=ok?'1':'0';box.dataset.show='1';clearTimeout(timer);timer=setTimeout(()=>{box.dataset.show='0'},ok?2500:6000);
}
addEventListener('offline',()=>show('انقطع الاتصال بالإنترنت. بعض الأجزاء مش هتشتغل لحد ما يرجع.',false));
addEventListener('online',()=>show('رجع الاتصال بالإنترنت.',true));
})();
