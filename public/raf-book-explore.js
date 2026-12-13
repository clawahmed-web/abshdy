/* Patch 106: book-only comparison and negotiated bundle discount requests.
   Local LIVE draft; a separate cross-screen TEST-only server queue is available. Not a real voucher authority. */
(()=>{'use strict';
 const dataKey='el3rab-v2-site-data',requestKey='el3rab-v2-service-requests',sessionKey='el3rab-v2-customer-session';
 const testMode=!!window.RAF_TEST_MODE;
 const api=async(body=null,accountId='')=>{const options=body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'};const url='/__raf_test_bundle'+(accountId?'?accountId='+encodeURIComponent(accountId):'');const r=await fetch(url,options);const data=await r.json();if(!r.ok)throw Error(data.error||'تعذر الاتصال بسيرفر الاختبار');return data};
 const server=async(url,body)=>{const r=await fetch(url,body?{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{credentials:'include',cache:'no-store'});const j=await r.json().catch(()=>({}));if(!r.ok||j.ok===false)throw Error(j.error||('HTTP '+r.status));return j};
 const store=key=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch(_){return null}};
 const safeArray=x=>Array.isArray(x)?x:[];
 const books=()=>safeArray(store(dataKey)?.products).filter(b=>b&&b.id&&b.title&&['ورقي','PDF','استعارة','كتاب صوتي','مدرسي','Audio','Audiobook'].includes(b.type));
 const current=()=>{const id=localStorage.getItem(sessionKey);return safeArray(store('el3rab-v2-customer-accounts')).find(a=>a.id===id&&!a.blocked)||null};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=x=>Number(x||0).toLocaleString('en-US')+' ج.م';
 const home=document.getElementById('services');if(!home)return;
 const panel=document.createElement('section');panel.className='raf-book-explore';panel.id='rafBookExplore';panel.innerHTML='<h3>طلب خصم على مجموعة كتب</h3><p>اختار لحد 10 كتب من المكتبة وابعت الطلب للإدارة، وهي ترد بنسبة خصم. الطلب مش حجز للكتب.</p><div class="raf-explore-form"><label>قسم الكتب<select id="rafExploreCategory"><option value="">كل أقسام الكتب</option></select></label><label>ابحث واختار كتابًا<input id="rafExploreBookSearch" type="search" placeholder="اكتب اسم الكتاب أو اختار من القائمة" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="rafExploreBookList"></label></div><div id="rafExploreBookList" class="raf-explore-booklist" role="listbox" hidden></div><div id="rafExplorePicked" class="raf-explore-picked"></div><div class="raf-explore-actions"><button type="button" id="rafExploreRequest">اطلب خصمًا للمجموعة</button></div><div class="raf-explore-compare" id="rafExploreResult" aria-live="polite"></div><p class="raf-explore-status" id="rafExploreStatus" role="status"></p><div class="raf-explore-requests" id="rafExploreRequests"></div>';
 home.after(panel);
 // HOME ONLY: these dynamically added sections are not in app.js pageSections().
 // Keep visibility tied to the real route rather than relying on CSS selectors.
 function syncHomeOnly(){
   const route=document.body.dataset.page;
   const query=new URLSearchParams(location.search).get('page');
   // Before app.js initializes navigation, default to hidden rather than flash on other pages.
   const isHome=route==='home'||(!route&&(!query||query==='home'||query==='intro'));
   panel.hidden=!isHome;
   panel.classList.toggle('page-inactive',!isHome);
   if(isHome){panel.style.removeProperty('display')}
   else {panel.style.setProperty('display','none','important')}
 }
 syncHomeOnly();
 new MutationObserver(syncHomeOnly).observe(document.body,{attributes:true,attributeFilter:['data-page']});
 window.addEventListener('popstate',syncHomeOnly);
 window.addEventListener('pageshow',syncHomeOnly);

 const $=s=>panel.querySelector(s);let picked=[];
 const info=message=>$('#rafExploreStatus').textContent=message;
 function matches(){const all=books(),category=$('#rafExploreCategory').value,q=$('#rafExploreBookSearch').value.trim().toLowerCase();return all.filter(b=>(!category||b.category===category)&&(!q||String(b.title).toLowerCase().includes(q))).slice(0,60)}
 function renderList(){const list=$('#rafExploreBookList'),rows=matches();list.hidden=false;$('#rafExploreBookSearch').setAttribute('aria-expanded','true');list.innerHTML=rows.length?rows.map(b=>'<button type="button" role="option" data-explore-pick="'+esc(b.id)+'">'+esc(b.title)+' · '+money(b.price)+(picked.includes(b.id)?' · مضاف':'')+'</button>').join(''):'<p class="raf-explore-empty">لا توجد كتب مطابقة</p>'}
 function hideList(){const list=$('#rafExploreBookList');list.hidden=true;$('#rafExploreBookSearch').setAttribute('aria-expanded','false')}
 function categories(){const all=books(),old=$('#rafExploreCategory').value;$('#rafExploreCategory').innerHTML='<option value="">كل أقسام الكتب</option>'+[...new Set(all.map(b=>b.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')).map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');$('#rafExploreCategory').value=old;if($('#rafExploreBookList'))renderList()}
 function renderPicked(){$('#rafExplorePicked').innerHTML=picked.map(id=>{const b=books().find(x=>x.id===id);return b?'<button type="button" data-explore-remove="'+esc(id)+'" title="إزالة من المجموعة">× '+esc(b.title)+'</button>':''}).join('');}
 $('#rafExploreCategory').addEventListener('change',renderList);
 $('#rafExploreBookSearch').addEventListener('focus',renderList);
 $('#rafExploreBookSearch').addEventListener('input',renderList);
 $('#rafExploreBookSearch').addEventListener('keydown',e=>{if(e.key==='Escape')hideList()});
 $('#rafExploreBookList').addEventListener('click',e=>{const b=e.target.closest('[data-explore-pick]');if(!b)return;const id=b.dataset.explorePick;if(!id||!books().some(x=>x.id===id))return;if(picked.includes(id))return info('الكتاب موجود بالفعل في المجموعة.');if(picked.length>=10)return info('الحد الأقصى 10 كتب في طلب الخصم.');picked.push(id);renderPicked();$('#rafExploreBookSearch').value='';hideList();info('اتضاف الكتاب للمجموعة. اكتب اسم تاني أو اقفل القائمة.');});
 document.addEventListener('click',e=>{if(!panel.contains(e.target))hideList()});

  $('#rafExplorePicked').addEventListener('click',e=>{const id=e.target.closest('[data-explore-remove]')?.dataset.exploreRemove;if(!id)return;picked=picked.filter(x=>x!==id);renderPicked()});
  $('#rafExploreRequest').addEventListener('click',async()=>{const account=current();if(!account)return info('سجّل دخولك لحساب العميل الأول عشان يظهر لك رد الإدارة.');if(!picked.length)return info('اختار كتابًا واحدًا على الأقل.');const chosen=picked.map(id=>books().find(b=>b.id===id)).filter(Boolean);if(chosen.length!==picked.length)return info('بعض الكتب لم تعد متاحة في الكتالوج. حدّث المجموعة.');if(testMode){try{await api({action:'create',accountId:account.id,customer:account.displayName||account.username||'قارئ',bookIds:[...picked],titles:chosen.map(b=>b.title),subtotal:chosen.reduce((sum,b)=>sum+Number(b.price||0),0)});picked=[];renderPicked();$('#rafExploreResult').replaceChildren();info('اترسل الطلب لسيرفر TEST المشترك. الإدارة هتشوفه في شاشة TEST الأخرى تلقائيًا.');await renderRequests()}catch(e){info('لم يصل الطلب إلى إدارة TEST: '+e.message)}return}
 const titles=chosen.map(b=>b.title),subtotal=chosen.reduce((sum,b)=>sum+Number(b.price||0),0);
 try{
   const created=await server('/api/b/bundle',{action:'create',bookIds:[...picked],titles,subtotal,customer:account.displayName||account.username||'قارئ',phone:account.phone||''});
   const requestId=created.item?.id||'';
   if(requestId){try{await server('/api/b/chat/send',{threadKey:'bundle-'+requestId,kind:'discount-bundle',subject:titles.join('، '),ownerUsername:account.username||'',body:'طلب خصم خاص على: '+titles.join('، ')+'\nالإجمالي قبل الخصم: '+subtotal+' ج.م'})}catch(_){}}
   picked=[];renderPicked();$('#rafExploreResult').replaceChildren();
   info('تم إرسال الطلب للإدارة. هتشوف الرد هنا وفي الشات.');
   await renderRequests();
 }catch(e){info('لم يوصل الطلب للإدارة: '+e.message)}
});
 async function renderRequests(){const account=current(),list=$('#rafExploreRequests');if(!account){list.textContent='سجّل دخولك لمتابعة عروض الخصم الخاصة بك.';return}let rows=[];try{rows=(testMode?(await api(null,account.id)).items:(await server('/api/b/bundle')).items).slice(-20).reverse()}catch(_){list.textContent='تعذر الاتصال بالسيرفر؛ جرّب تحديث الصفحة.';return}list.innerHTML=rows.length?'<h4>طلبات الخصم الخاصة بك</h4>'+rows.map(r=>'<article class="raf-discount-admin-card"><strong>'+esc((r.details?.titles||[]).join('، '))+'</strong><p>الحالة: '+esc(r.status||'بانتظار المراجعة')+'</p>'+(r.status==='بانتظار موافقة العميل'&&Number(r.proposedPercent)>0?'<p>العرض المقترح: خصم '+Number(r.proposedPercent)+'% على الكتب المختارة</p><button type="button" data-discount-accept="'+esc(r.id)+'">أوافق وأستلم الكود</button><button type="button" data-discount-reject="'+esc(r.id)+'">أرفض العرض</button>':'')+(r.voucherCode?'<p>كود الخصم: <strong dir="ltr">'+esc(r.voucherCode)+'</strong></p>':'')+'<p class="raf-explore-chatlink"><a href="#rafTransactionInboxCustomer">نقاش الطلب مع الإدارة في الشات</a></p></article>').join(''):'<p>لا توجد طلبات خصم سابقة.</p>'}

 $('#rafExploreRequests').addEventListener('click',async e=>{const accept=e.target.closest('[data-discount-accept]'),reject=e.target.closest('[data-discount-reject]'),id=accept?.dataset.discountAccept||reject?.dataset.discountReject,account=current();if(!id||!account)return;if(testMode){try{const result=await api({action:reject?'reject':'accept',id,accountId:account.id});info(reject?'رفضت العرض في TEST.':'تم قبول عرض TEST فقط. الكود التجريبي غير صالح في LIVE: '+(result.request?.voucherCode||''));await renderRequests()}catch(err){info('فشل تحديث طلب TEST: '+err.message)}return}
 try{
   if(reject){await server('/api/b/bundle',{action:'reject',id});info('رفضت العرض.');await renderRequests();return}
   const res=await server('/api/b/bundle',{action:'accept',id});
   info('كودك '+res.code+' جاهز. هتتحدث الصفحة لتحميل خصم الكتب المختارة في السلة.');
   await renderRequests();
   setTimeout(()=>location.reload(),1500);
 }catch(err){info('فشل تحديث الطلب: '+err.message)}
 });

 window.addEventListener('storage',e=>{if(e.key===dataKey)categories();if([requestKey,sessionKey].includes(e.key))renderRequests()});
 if(testMode)setInterval(()=>{if(!document.hidden)renderRequests()},4000);
 document.addEventListener('click',e=>{const button=e.target.closest('[data-raf-explore-book]');if(!button)return;const id=button.dataset.rafExploreBook;if(!picked.includes(id)&&picked.length<10){picked.push(id);renderPicked()}panel.scrollIntoView({behavior:'smooth',block:'center'});});
 // An option to add directly to the bundle without hijacking existing product controls.
 const observer=new MutationObserver(()=>{document.querySelectorAll('.book-card[data-book]').forEach(card=>{if(card.querySelector('[data-raf-explore-book]'))return;const btn=document.createElement('button');btn.type='button';btn.className='raf-explore-add-btn';btn.dataset.rafExploreBook=card.dataset.book;btn.textContent='⊕ اطلب خصم';btn.setAttribute('aria-label','أضف هذا الكتاب لطلب الخصم');card.querySelector('.book-info')?.append(btn)})});
 observer.observe(document.getElementById('catalog')||document.body,{subtree:true,childList:true});
 categories();renderRequests();
})();
