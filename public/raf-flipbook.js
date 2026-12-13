/* Patch 107: page-by-page PDF sample, with paper-turn controls. Uses the browser's
   native PDF renderer as a fallback when no locally bundled PDF.js is present.
   A sample PDF has already been clipped to the allowed range before upload. */
(()=>{'use strict';
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function mount(host,{url,pages=1,title='معاينة الكتاب',full=false,initialPage=1,onChange=null}){
   const knownCount=full?Math.max(0,Math.trunc(Number(pages)||0)):clamp(Math.trunc(Number(pages)||1),1,30);
   const count=knownCount||10000;
   // Session-only bookmark for samples; paid/full-book positions are maintained by
   // the owned-library reader, which passes initialPage and onChange.
   const sampleKey=full?'':'raf-p109-sample-last:'+Array.from(String(title)+'|'+String(url).replace(/blob:[^#]*/,'blob')).reduce((h,c)=>((h*33)^c.charCodeAt(0))>>>0,5381).toString(36);
   let savedSample=0;
   if(sampleKey){try{savedSample=clamp(Math.trunc(Number(sessionStorage.getItem(sampleKey))||0),0,knownCount)}catch(_){}}
   const area=document.createElement('div');area.className='raf-flipbook';area.setAttribute('dir','rtl');area.setAttribute('role','region');area.setAttribute('aria-label','تقليب صفحات '+title);
   area.innerHTML='<div class="raf-flip-toolbar"><button type="button" data-flip="prev" aria-label="الصفحة السابقة">السابق ‹</button><output aria-live="polite" data-flip-page></output><label class="raf-flip-goto">صفحة <input type="number" data-flip-page-num min="1" value="1" aria-label="انتقل إلى صفحة"></label><button type="button" data-flip="next" aria-label="الصفحة التالية">› التالي</button><label>تكبير <input type="range" data-flip-zoom min="80" max="150" value="100" step="10" aria-label="حجم صفحة PDF"></label><a data-flip-original target="_blank" rel="noopener noreferrer" download="sample.pdf">فتح عينة PDF الأصلية</a></div><div class="raf-flip-spread" data-flip-spread><div class="raf-flip-paper"><iframe title="عينة PDF — الصفحة الحالية" loading="lazy" referrerpolicy="no-referrer"></iframe><span class="raf-flip-turn" aria-hidden="true"></span></div></div><p class="raf-flip-hint">اسحب يمينًا أو يسارًا، أو استخدم الأسهم لتقليب الصفحات. تُعرض صفحات العينة المسموحة فقط.</p>';
   let frame=area.querySelector('iframe');const demoPages=/^\/assets\/demo-catalog\/reading-sample\.pdf$/.test(url);if(demoPages){const image=document.createElement('img');image.alt='صفحة من عينة القراءة التجريبية';image.style.cssText='display:block;width:100%;height:100%;object-fit:contain;background:white';frame.replaceWith(image);frame=image;}const spread=area.querySelector('[data-flip-spread]'),output=area.querySelector('[data-flip-page]');let page=clamp(Math.trunc(Number(initialPage)>1?Number(initialPage):(savedSample||1)),1,count),zoom=100,touchX=null;
   const originalLink=area.querySelector('[data-flip-original]');
   if(full){
     originalLink?.remove();
     area.querySelector('.raf-flip-hint').textContent='القراءة داخل رف المشتريات؛ التنقل من أزرار التقليب أو رقم الصفحة. يتذكر الموقع آخر صفحة على هذا المتصفح.';
   }else if(originalLink){
     originalLink.href=url;
   }
   const bookmark=document.createElement('button');bookmark.type='button';bookmark.className='raf-flip-bookmark';bookmark.textContent=sampleKey?'علامة آخر صفحة':'آخر موضع قراءة';bookmark.title='العودة إلى آخر صفحة محفوظة';
   if(sampleKey){area.querySelector('.raf-flip-toolbar').append(bookmark);bookmark.addEventListener('click',()=>{if(savedSample>0){page=clamp(savedSample,1,count);render()}})}
   function render(direction=0){output.textContent='صفحة '+page+(knownCount?' من '+knownCount:'');area.querySelector('[data-flip-page-num]').value=String(page);if(sampleKey){savedSample=page;try{sessionStorage.setItem(sampleKey,String(page))}catch(_){}}if(typeof onChange==='function')onChange(page);area.querySelector('[data-flip="prev"]').disabled=page===1;area.querySelector('[data-flip="next"]').disabled=page===count;
     frame.src=demoPages?'/assets/demo-catalog/reading-page-'+page+'.webp':url.replace(/#.*$/,'')+'#page='+page+'&zoom=page-fit&toolbar=0&navpanes=0';
     spread.style.setProperty('--raf-book-zoom',zoom/100);
     const paper=area.querySelector('.raf-flip-paper');paper.classList.remove('turn-forward','turn-back');if(direction){void paper.offsetWidth;paper.classList.add(direction>0?'turn-forward':'turn-back');}
   }
   const turn=d=>{const next=clamp(page+d,1,count);if(next!==page){page=next;render(d)}};
   area.querySelector('[data-flip="prev"]').addEventListener('click',()=>turn(-1));area.querySelector('[data-flip="next"]').addEventListener('click',()=>turn(1));area.querySelector('[data-flip-zoom]').addEventListener('input',e=>{zoom=Number(e.target.value)||100;render()});
   area.querySelector('[data-flip-page-num]').max=knownCount?String(knownCount):'10000';
   area.querySelector('[data-flip-page-num]').addEventListener('change',e=>{const target=clamp(Math.trunc(Number(e.target.value)||1),1,count);if(target!==page){const dir=target>page?1:-1;page=target;render(dir)}else render()});
   spread.addEventListener('touchstart',e=>{touchX=e.touches[0]?.clientX??null},{passive:true});spread.addEventListener('touchend',e=>{if(touchX===null)return;const delta=(e.changedTouches[0]?.clientX??touchX)-touchX;touchX=null;if(Math.abs(delta)>45)turn(delta>0?-1:1)},{passive:true});
   area.tabIndex=0;area.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.key)){e.preventDefault();turn(['ArrowLeft','PageDown'].includes(e.key)?1:-1)}});
   host.replaceChildren(area);render();return area;
 }
 window.RAF_FLIPBOOK={mount};
})();
