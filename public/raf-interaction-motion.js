/* Patch 94: opt-in site motion and configurable section-jump arrows. */
(()=>{'use strict';
 const KEY='el3rab-v2-visitor-motion-settings';
 const defaults={hover:true,loop:false,railSide:'right',railBottom:16,smooth:true};
 const read=()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');return {...defaults,...(s&&typeof s==='object'&&!Array.isArray(s)?s:{})}}catch(_){return {...defaults}}};
 function apply(){const data=read(),root=document.documentElement,rail=document.querySelector('.scroll-rail');root.classList.toggle('raf-disable-hover',data.hover===false);root.classList.toggle('raf-enable-loop',data.loop===true);root.style.setProperty('--raf-rail-bottom',Math.max(0,Math.min(200,Number(data.railBottom)||0))+'px');if(rail){rail.dataset.side=data.railSide==='left'?'left':'right';rail.dataset.motion=data.smooth===false?'instant':'smooth';}}
 function renderAdmin(){const form=document.getElementById('rafMotionControlForm');if(!form)return;const v=read();form.elements.hover.checked=v.hover!==false;form.elements.loop.checked=v.loop===true;form.elements.railSide.value=v.railSide==='left'?'left':'right';form.elements.railBottom.value=String(v.railBottom);form.elements.smooth.checked=v.smooth!==false}
 function init(){apply();renderAdmin();const form=document.getElementById('rafMotionControlForm');form?.addEventListener('submit',event=>{event.preventDefault();const d={hover:form.elements.hover.checked,loop:form.elements.loop.checked,railSide:form.elements.railSide.value==='left'?'left':'right',railBottom:Math.max(0,Math.min(200,Number(form.elements.railBottom.value)||0)),smooth:form.elements.smooth.checked};const status=document.getElementById('rafMotionStatus');try{localStorage.setItem(KEY,JSON.stringify(d));apply();if(status)status.textContent='تم حفظ الحركات ومكان أسهم التنقل.'}catch(_){if(status)status.textContent='تعذر حفظ الإعدادات.'}});
 window.addEventListener('storage',event=>{if(event.key===KEY){apply();renderAdmin()}});
 }
 window.RAF_INTERACTION_MOTION={read,apply};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
