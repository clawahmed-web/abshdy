/* Patch 106: reveal an available mystery book, no purchase or inventory reservation. */
(()=>{'use strict';const host=document.getElementById('mood')||document.getElementById('services');if(!host)return;
 const wrapper=document.createElement('section');wrapper.id='rafMysteryBook';wrapper.className='raf-book-explore';wrapper.innerHTML='<h3>صندوق الكتاب المفاجأة</h3><p>اختار نوع الكتب والميزانية، ونكشف لك كتابًا عشوائيًا موجودًا بالفعل في الكتالوج. الاختيار مش طلب شراء ولا حجز.</p><div class="raf-explore-form"><label>النوع<select id="rafMysteryCategory"><option value="">أي نوع</option></select></label><label>أعلى ميزانية (جنيه)<input id="rafMysteryBudget" type="number" min="1" max="100000" value="300"></label><button type="button" id="rafMysteryReveal">افتح الصندوق</button></div><div id="rafMysteryResult" aria-live="polite"></div>';host.after(wrapper);
 // HOME ONLY: these dynamically added sections are not in app.js pageSections().
 // Keep visibility tied to the real route rather than relying on CSS selectors.
 function syncHomeOnly(){
   const route=document.body.dataset.page;
   const query=new URLSearchParams(location.search).get('page');
   // Before app.js initializes navigation, default to hidden rather than flash on other pages.
   const isHome=route==='home'||(!route&&(!query||query==='home'||query==='intro'));
   wrapper.hidden=!isHome;
   wrapper.classList.toggle('page-inactive',!isHome);
   if(isHome){wrapper.style.removeProperty('display')}
   else {wrapper.style.setProperty('display','none','important')}
 }
 syncHomeOnly();
 new MutationObserver(syncHomeOnly).observe(document.body,{attributes:true,attributeFilter:['data-page']});
 window.addEventListener('popstate',syncHomeOnly);
 window.addEventListener('pageshow',syncHomeOnly);

 const $=s=>wrapper.querySelector(s),dataKey='el3rab-v2-site-data',escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const products=()=>{try{return JSON.parse(localStorage.getItem(dataKey)||'{}').products||[]}catch(_){return[]}};
 function choices(){const all=products().filter(x=>x&&x.id&&x.title&&['ورقي','مدرسي','PDF','كتاب صوتي'].includes(x.type)&&!(x.stockQuantity!=null&&Number(x.stockQuantity)<=0)),categories=[...new Set(all.map(b=>b.category).filter(Boolean))];const old=$('#rafMysteryCategory').value;$('#rafMysteryCategory').innerHTML='<option value="">أي نوع</option>'+categories.map(c=>'<option value="'+escape(c)+'">'+escape(c)+'</option>').join('');$('#rafMysteryCategory').value=old;return all;}
 $('#rafMysteryReveal').addEventListener('click',()=>{const allowed=choices(),category=$('#rafMysteryCategory').value,budget=Number($('#rafMysteryBudget').value);if(!Number.isFinite(budget)||budget<=0){$('#rafMysteryResult').textContent='أدخل ميزانية صحيحة.';return}const matches=allowed.filter(x=>(!category||x.category===category)&&Number(x.price)>=0&&Number(x.price)<=budget);if(!matches.length){$('#rafMysteryResult').textContent='مش موجود كتاب مطابق للميزانية والنوع حاليًا.';return}const chosen=matches[Math.floor(Math.random()*matches.length)];$('#rafMysteryResult').innerHTML='<div class="raf-mystery-reveal"><strong>لقينا لك: '+escape(chosen.title)+'</strong><p>'+escape(chosen.author||'')+' · '+Number(chosen.price).toLocaleString('en-US')+' ج.م</p><a href="/?page=bookDetail&book='+encodeURIComponent(chosen.id)+'">شوف تفاصيل الكتاب قبل ما تقرر</a></div>'});
 choices();window.addEventListener('storage',e=>{if(e.key===dataKey)choices()});
})();
