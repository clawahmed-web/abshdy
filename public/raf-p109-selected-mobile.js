/* Patch 109 — only mobile ideas explicitly approved by the owner.
 * LIVE and TEST use the same feature code, with browser-scoped customer preferences.
 * Existing cart, categories, reader, and dock remain the source of truth. */
(()=>{'use strict';
 const C=window.RAF_P109_MOBILE_CORE;if(!C)return;
 const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
 const small=()=>matchMedia('(max-width: 720px)').matches;
 const safeGet=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const safeSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const make=(tag,attrs={},text='')=>{const el=document.createElement(tag);Object.entries(attrs).forEach(([key,value])=>key==='class'?el.className=value:el.setAttribute(key,value));if(text)el.textContent=text;return el};
 const query=$('#siteSearch'),grid=$('#catalogGrid'),categories=$('#categoryRow');if(!query||!grid||!categories)return;
 // Owner rejected full-screen search: keep the original inline search field
 // and actual catalog result elements available to Rafawy Search Escape.
 // No new modal, duplicate result grid, or focus interception is created.
 // Selected 05: bottom filter sheet. Original category controls remain the only stateful filters.
 const filterButton=make('button',{type:'button',class:'raf-p109-filter-open','aria-controls':'rafP109FilterDialog'},'☷ تصفية الأقسام');categories.before(filterButton);
 const filterDialog=make('dialog',{id:'rafP109FilterDialog',class:'raf-p109-filter-dialog','aria-label':'تصفية الكتب'});
 filterDialog.innerHTML='<div class="raf-p109-filter-head"><strong>تصفية الأقسام</strong><button type="button" data-close-filter aria-label="إغلاق">×</button></div><div id="rafP109FilterChoices" class="raf-p109-filter-choices"></div><button type="button" data-close-filter class="raf-p109-filter-done">عرض الكتب</button>';
 document.body.append(filterDialog);
 function showFilters(){const choices=filterDialog.querySelector('#rafP109FilterChoices');choices.replaceChildren();const options=categories.querySelectorAll('[data-category]');options.forEach(button=>{const b=make('button',{type:'button',class:'raf-p109-filter-option'},button.textContent.trim());b.setAttribute('aria-pressed',button.getAttribute('aria-pressed')||String(button.classList.contains('active')||button.classList.contains('is-active')));b.addEventListener('click',()=>{button.click();filterDialog.close();$('#catalog')?.scrollIntoView({block:'start',behavior:'auto'})});choices.append(b)});if(!options.length)choices.textContent='الفلاتر هتظهر بعد تحميل الكتالوج.';filterDialog.showModal()}
 filterButton.addEventListener('click',showFilters);filterDialog.addEventListener('click',e=>{if(e.target.closest('[data-close-filter]')||e.target===filterDialog)filterDialog.close()});
 // Selected 11: one/two book cards, independent per browser. No duplicate book cards.
 const switcher=make('div',{id:'rafP109LayoutSwitch',class:'raf-p109-layout-switch','role':'group','aria-label':'عدد الكتب في الصف'});switcher.append(make('span',{},'العرض:'));
 for(const [value,label] of [['one','كتاب'],['two','كتابين']]){const button=make('button',{type:'button','data-p109-layout':value,'aria-pressed':'false'},label);switcher.append(button)}
 const heading=$('#catalog .section-heading');heading?.append(switcher);
 function setLayout(value){const next=C.validLayout(value);grid.dataset.mobileColumns=next;switcher.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.p109Layout===next)));safeSet(C.LAYOUT_KEY,next)}
 setLayout(C.validLayout(safeGet(C.LAYOUT_KEY)));
 switcher.addEventListener('click',e=>{const button=e.target.closest('[data-p109-layout]');if(button)setLayout(button.dataset.p109Layout)});
 // Selected 08: button to top without replacing the existing next/previous section controls.
 const top=make('button',{id:'rafP109BackTop',class:'raf-p109-back-top',type:'button','aria-label':'العودة لأعلى الصفحة',title:'العودة لأعلى'},'↑');top.hidden=true;document.body.append(top);
 top.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
 let ticking=false;function trackScroll(){if(ticking)return;ticking=true;requestAnimationFrame(()=>{top.hidden=scrollY<500;ticking=false})}addEventListener('scroll',trackScroll,{passive:true});addEventListener('resize',trackScroll,{passive:true});trackScroll();
 // Selected 09: restore catalog scroll after visiting an individual book, not for every route.
 document.addEventListener('click',e=>{const link=e.target.closest('#catalogGrid a[href*="page=bookDetail"],#catalogGrid a[href*="page=book"]');if(!link||!C.safeLink(link.getAttribute('href')))return;const path=location.pathname+location.search;if(!path.includes('page=catalog'))return;try{sessionStorage.setItem(C.RETURN_KEY,JSON.stringify({path,y:scrollY,at:Date.now()}))}catch{}},true);
 addEventListener('popstate',()=>{let record=null;try{record=C.safeReturn(JSON.parse(sessionStorage.getItem(C.RETURN_KEY)||'null'))}catch{}if(record&&location.pathname+location.search===record.path){requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:record.y,behavior:'auto'})))}});
 // Selected 15: undo cart addition, not an irreversible reset of the entire cart.
 const undo=make('div',{id:'rafP109Undo',class:'raf-p109-undo','role':'status','aria-live':'polite'});undo.hidden=true;document.body.append(undo);let undoTimer=0,undoId='';
 document.addEventListener('raf:cart-updated',e=>{const detail=e.detail||{};if(!(detail.delta>0)||detail.undo)return;undoId=String(detail.id||'');if(!undoId)return;clearTimeout(undoTimer);undo.replaceChildren(make('span',{},'اتضافت نسخة للسلة'),make('button',{type:'button','data-undo-cart':undoId},'تراجع ↶'));undo.hidden=false;undoTimer=setTimeout(()=>{undo.hidden=true;undoId=''},5000)});
 undo.addEventListener('click',e=>{const button=e.target.closest('[data-undo-cart]');if(!button)return;const id=undoId;clearTimeout(undoTimer);undo.hidden=true;undoId='';window.RAF_CART_UNDO?.(id)});
 // Selected 20: share the book link, always a real internal product link.
 document.addEventListener('click',async e=>{const button=e.target.closest('[data-p109-share]');if(!button)return;const url=C.safeLink(button.dataset.p109Share);if(!url)return;const absolute=new URL(url,location.origin).href;
   try{if(navigator.share)await navigator.share({title:button.dataset.p109Title||'كتاب من على الرف',url:absolute});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(absolute);button.textContent='اتنسخ الرابط ✓';setTimeout(()=>button.textContent='مشاركة الكتاب',1700)}else{const a=make('a',{href:url},'فتح رابط الكتاب');button.after(a)}}catch(err){if(err?.name!=='AbortError')button.title='تعذر مشاركة الرابط على هذا الجهاز'}});
 const processed=new WeakSet();function enhanceCards(){for(const card of $$('.book-card[data-book]')){if(processed.has(card))continue;processed.add(card);const url=card.querySelector('a.book-title-link')?.getAttribute('href');const title=card.querySelector('h3')?.textContent.trim();if(!C.safeLink(url))continue;const share=make('button',{type:'button',class:'raf-p109-share','data-p109-share':url,'data-p109-title':title||'كتاب من على الرف','aria-label':'مشاركة رابط '+(title||'الكتاب')},'مشاركة الكتاب');card.querySelector('.book-info')?.append(share)}
   const imgs=$$('#catalogGrid .cover-photo');imgs.forEach((img,i)=>{img.loading=i<2?'eager':'lazy';if(i<2)img.fetchPriority='high';else img.fetchPriority='low';img.decoding='async'});
 }
 const cardWatcher=new MutationObserver(()=>requestAnimationFrame(enhanceCards));cardWatcher.observe(grid,{childList:true,subtree:false});enhanceCards();
 // Selected 22: dark reading SURROUNDINGS (native PDF page itself is browser-controlled).
 function enhanceFlipbooks(){for(const book of $$('.raf-flipbook')){if(book.querySelector('.raf-p109-night-toggle'))continue;const toolbar=book.querySelector('.raf-flip-toolbar');if(!toolbar)continue;const night=make('button',{type:'button',class:'raf-p109-night-toggle','aria-pressed':'false'},'ليلي');toolbar.append(night);night.addEventListener('click',()=>{const on=book.classList.toggle('raf-p109-night');night.setAttribute('aria-pressed',String(on));night.textContent=on?'نهاري':'ليلي'})}}
 const flipWatcher=new MutationObserver(()=>requestAnimationFrame(enhanceFlipbooks));flipWatcher.observe(document.body,{childList:true,subtree:true});enhanceFlipbooks();
 // Selected 48: respect reduced-motion everywhere we control effects, without disabling features.
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('raf-p109-reduce-motion');
 document.addEventListener('visibilitychange',()=>{if(document.hidden){undo.hidden=true;clearTimeout(undoTimer)}});
 window.RAF_P109_MOBILE={showFilters,setLayout,enhanceCards};
})();
