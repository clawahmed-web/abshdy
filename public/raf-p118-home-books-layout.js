/* Patch 118 — customer-controlled row/card layout for the home bookshelf. */
(()=>{'use strict';
 const host=document.getElementById('allBooksShelfGrid'),controls=document.querySelector('.raf-home-books-layout');
 if(!host||!controls)return;
 const key='raf-home-books-layout-p118';
 const apply=(value,persist=false)=>{
  const mode=value==='rows'?'rows':'cards';
  host.classList.toggle('raf-home-books-rows',mode==='rows');
  controls.querySelectorAll('[data-home-books-layout]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.homeBooksLayout===mode)));
  if(persist)try{localStorage.setItem(key,mode)}catch(_){}
 };
 let initial='cards';try{initial=localStorage.getItem(key)||initial}catch(_){}
 apply(initial);
 controls.addEventListener('click',e=>{const button=e.target.closest('[data-home-books-layout]');if(button&&controls.contains(button))apply(button.dataset.homeBooksLayout,true)});
})();
