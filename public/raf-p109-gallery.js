/* Patch 109 — swipe actual alternative photos uploaded for each book.
 * Never invent a missing image. A single-cover product stays unchanged. */
(()=>{'use strict';const siteKey='el3rab-v2-site-data';
 const safeImage=value=>{const src=String(value||'').trim();if(src.length>1500000)return null;if(/^\/(?!\/)[\w./%?#=&-]+$/.test(src))return src;if(/^https:\/\/[^\s<>"']{3,700}$/i.test(src))return src;if(/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(src))return src;return null};
 let products=new Map(),dataRaw=null;
 function refresh(){const raw=localStorage.getItem(siteKey);if(raw===dataRaw)return;dataRaw=raw;try{const data=JSON.parse(raw||'{}');products=new Map((Array.isArray(data.products)?data.products:[]).map(p=>[String(p.id),p]))}catch{products=new Map()}}
 const visited=new WeakSet(),states=new WeakMap(),tracked=new Set();
 function cleanup(card){const state=states.get(card);if(state?.resize)state.resize.disconnect();tracked.delete(card);states.delete(card);visited.delete(card)}
 function enhance(){refresh();for(const old of tracked)if(!old.isConnected)cleanup(old);for(const card of document.querySelectorAll('article.book-card[data-book]')){if(visited.has(card))continue;visited.add(card);const product=products.get(String(card.dataset.book));if(!product)continue;
    const sources=[product.coverImage,...(Array.isArray(product.galleryImages)?product.galleryImages:[])].map(safeImage).filter(Boolean),photos=[...new Set(sources)];if(photos.length<2)continue;
    const link=card.querySelector('a.book-open-link'),cover=link?.querySelector('.book-cover');if(!cover)continue;
    let img=cover.querySelector('img.cover-photo');if(!img){img=document.createElement('img');img.className='cover-photo';img.alt='';img.loading='lazy';cover.prepend(img)}
    const controls=document.createElement('div');controls.className='raf-p109-gallery-controls';controls.innerHTML='<button type="button" data-gallery-dir="-1" aria-label="الصورة السابقة">‹</button><output aria-live="polite"></output><button type="button" data-gallery-dir="1" aria-label="الصورة التالية">›</button>';
    link.after(controls);card.classList.add('raf-p109-has-gallery');const state={photos,index:0,lastSwipe:0,resize:null};states.set(card,state);tracked.add(card);
    const position=()=>{if(!card.isConnected)return;const a=card.getBoundingClientRect(),b=cover.getBoundingClientRect();controls.style.top=Math.max(26,b.top-a.top+b.height/2-20)+'px';};
    requestAnimationFrame(position);if(window.ResizeObserver){state.resize=new ResizeObserver(position);state.resize.observe(cover);}
    const paint=()=>{img.src=photos[state.index];img.alt=String(product.galleryAltText?.[photos[state.index]]||'الصورة '+(state.index+1)+' من '+photos.length+' للكتاب '+String(product.title||''));controls.querySelector('output').textContent=(state.index+1)+'/'+photos.length;};
    controls.addEventListener('click',event=>{const button=event.target.closest('[data-gallery-dir]');if(!button)return;event.preventDefault();event.stopPropagation();state.index=(state.index+Number(button.dataset.galleryDir)+photos.length)%photos.length;paint()});
    let start=null;link.addEventListener('touchstart',event=>{const t=event.touches[0];start=t?{x:t.clientX,y:t.clientY}:null},{passive:true});
    link.addEventListener('touchend',event=>{if(!start)return;const t=event.changedTouches[0];if(!t)return;const dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){state.index=(state.index+(dx<0?1:-1)+photos.length)%photos.length;state.lastSwipe=Date.now();paint()}},{passive:true});
    link.addEventListener('click',event=>{if(Date.now()-state.lastSwipe<550){event.preventDefault();event.stopImmediatePropagation()}},true);
    paint();
 }}
 const observer=new MutationObserver(()=>requestAnimationFrame(enhance));const main=document.querySelector('main');if(main)observer.observe(main,{childList:true,subtree:true});
 window.addEventListener('storage',event=>{if(event.key===siteKey){dataRaw=null;refresh();document.querySelectorAll('article.book-card[data-book]').forEach(card=>{const s=states.get(card);if(s){card.querySelector('.raf-p109-gallery-controls')?.remove();cleanup(card)}});enhance()}});
 if(typeof BroadcastChannel==='function'){const channel=new BroadcastChannel('el3rab-v2-sync');channel.addEventListener('message',event=>{if(event.data?.type==='site-data'){dataRaw=null;refresh();for(const card of tracked){card.querySelector('.raf-p109-gallery-controls')?.remove();cleanup(card)}enhance()}})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhance,{once:true});else enhance();
})();
