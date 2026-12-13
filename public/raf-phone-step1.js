/* Mobile browsing corrections. Existing action handlers and desktop layout stay intact. */
(()=>{'use strict';
const css=document.createElement('link');css.rel='stylesheet';css.href='/raf-phone-step1.css?v=10';document.head.append(css);
function setup(){

 const ribbon=document.getElementById('homeCategoryNav');if(!ribbon)return;
 const box=document.createElement('div');box.id='rafPhoneCategories';box.className='section-shell';box.hidden=true;
 const list=document.createElement('div');list.className='raf-phone-category-list';box.append(list);ribbon.insertAdjacentElement('afterend',box);
 let toggle=null;
 function refresh(){
  const buttons=[...ribbon.querySelectorAll('.raf-book-ribbon-chips>button')];
  if(!buttons.length)return;
  const arrows=[...ribbon.querySelectorAll('[data-book-ribbon-step]')];arrows.forEach((b,i)=>{b.classList.toggle('raf-phone-replaced-arrow',i===arrows.length-1)});
  if(!toggle?.isConnected){toggle=document.createElement('button');toggle.type='button';toggle.className='raf-phone-category-toggle';toggle.textContent='⌄';toggle.setAttribute('aria-label','عرض كل أقسام الكتب');toggle.setAttribute('aria-expanded',String(!box.hidden));toggle.onclick=()=>{box.hidden=!box.hidden;toggle.textContent=box.hidden?'⌄':'⌃';toggle.setAttribute('aria-expanded',String(!box.hidden))};ribbon.append(toggle)}
  const stamp=buttons.map(b=>b.innerHTML).join('|');if(stamp===list.dataset.stamp)return;list.dataset.stamp=stamp;
  list.replaceChildren(...buttons.map(b=>{const button=document.createElement('button');button.type='button';const image=b.querySelector('img');if(image){const img=image.cloneNode();img.alt='';img.loading='lazy';button.append(img)}const title=document.createElement('span');title.textContent=b.textContent.trim();button.append(title);button.onclick=()=>{b.click();box.hidden=true;toggle.textContent='⌄';toggle.setAttribute('aria-expanded','false')};return button}));
 }
 refresh();new MutationObserver(refresh).observe(ribbon,{childList:true,subtree:true});
 let replaying=false;
 ribbon.addEventListener('click',event=>{const chip=event.target.closest('[data-home-book-genre]');if(!chip||!matchMedia('(max-width:640px)').matches||replaying||matchMedia('(prefers-reduced-motion:reduce)').matches)return;event.preventDefault();event.stopImmediatePropagation();chip.classList.add('raf-category-tap');setTimeout(()=>{chip.classList.remove('raf-category-tap');replaying=true;chip.click();replaying=false},600)},true);
 const actions=[['.raf-cn-save-product','▤'],['.raf-explore-add-btn','⇄'],['.raf-p109-share','↗'],['.raf-p111-book-actions button:first-child','▣'],['.raf-p111-book-actions button:last-child','⤢'],['.raf-wish-quick-add','♧']];
 function compact(){document.querySelectorAll('.book-card[data-book]').forEach(card=>{
  const info=card.querySelector('.book-info');if(!info)return;card.classList.add('raf-phone-compact-card');
  if(!card.querySelector('.raf-phone-book-expand')){const b=document.createElement('button');b.type='button';b.className='raf-phone-book-expand';b.textContent='خيارات الكتاب ⌄';b.setAttribute('aria-expanded','false');b.onclick=()=>{const expanded=card.classList.toggle('raf-phone-expanded');b.setAttribute('aria-expanded',String(expanded));b.textContent=expanded?'إخفاء الخيارات ⌃':'خيارات الكتاب ⌄'};info.append(b)}
  for(const [selector,icon]of actions)card.querySelectorAll(selector).forEach(b=>{if(b.dataset.phoneIcon)return;b.dataset.phoneIcon=icon;b.dataset.phoneLabel=b.getAttribute('aria-label')||b.textContent.trim();b.setAttribute('title',b.dataset.phoneLabel)});
 })}
 document.querySelectorAll('.book-grid,.recommendation-grid').forEach(grid=>grid.classList.add('raf-phone-two-books'));compact();let scheduled=false;new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;document.querySelectorAll('.book-grid,.recommendation-grid').forEach(grid=>grid.classList.add('raf-phone-two-books'));compact()})}).observe(document.getElementById('home'),{childList:true,subtree:true});
 const tip=document.createElement('div');tip.id='rafPhoneActionTip';tip.setAttribute('role','status');tip.hidden=true;document.body.append(tip);let timer;
 document.addEventListener('click',e=>{const b=e.target.closest('[data-phone-icon]');if(!b)return;const now=Date.now();if(Number(b.dataset.phoneTapUntil||0)>now)return;e.preventDefault();e.stopImmediatePropagation();b.dataset.phoneTapUntil=String(now+4000);tip.textContent=b.dataset.phoneLabel+' · اضغط مرة ثانية للتنفيذ';tip.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{tip.hidden=true},3500)},true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
