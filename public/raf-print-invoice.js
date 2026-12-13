(function(){'use strict';
/* When an invoice is printed (the invoice view adds body.printing) show only the
   invoice: hide the site chrome and the rest of the account page, and force dark
   text on white paper so the printed copy stays readable. Restored after printing. */
let saved=null;
function keep(el){
 if(!el||el.nodeType!==1)return;
 if(!saved.has(el))saved.set(el,el.getAttribute('style')||'');
}
function hideEl(el){keep(el);el.style.setProperty('display','none','important')}
function hide(){
 if(!document.body.classList.contains('printing'))return;
 saved=new Map();
 ['header','nav','footer','aside','.account-sections','.raf-steps','.site-header','.no-print','[data-server-screen]','.raf-account-menu']
  .forEach(s=>document.querySelectorAll(s).forEach(hideEl));
 const inv=document.getElementById('rafServerView');
 if(inv){
  document.querySelectorAll('main > *').forEach(el=>{if(!el.contains(inv))hideEl(el)});
  let n=inv;
  while(n&&n.parentElement&&n.parentElement!==document.body){
   Array.prototype.forEach.call(n.parentElement.children,c=>{if(c!==n)hideEl(c)});
   n=n.parentElement;
  }
  document.querySelectorAll('body *').forEach(el=>{
   if(el.tagName==='SCRIPT'||el.tagName==='STYLE')return;
   keep(el);el.style.setProperty('color','#111','important');
  });
  document.querySelectorAll('main,main *').forEach(el=>{keep(el);el.style.setProperty('background','#fff','important')});
  keep(document.body);document.body.style.setProperty('background','#fff','important');
 }
}
function restore(){if(!saved)return;saved.forEach((st,el)=>{if(st)el.setAttribute('style',st);else el.removeAttribute('style')});saved=null}
window.addEventListener('beforeprint',hide);
window.addEventListener('afterprint',restore);
})();
