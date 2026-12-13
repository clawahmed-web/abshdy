/* Patch 107: server-backed approval queue for customer-negotiated book bundles.
   The request, the admin's offer and the reader's acceptance all live on the server,
   so any admin on any device sees the same queue. TEST keeps its own isolated store. */
(()=>{'use strict';const panel=document.getElementById('offersPanel');if(!panel)return;
 const key='el3rab-v2-service-requests',read=()=>{try{const x=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(x)?x:[]}catch(_){return[]}};
 const testMode=!!window.RAF_TEST_MODE;
 const api=async(body=null)=>{const r=await fetch('/__raf_test_bundle',body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});const result=await r.json();if(!r.ok)throw Error(result.error||'فشل اتصال TEST');return result};
 const server=async(body=null)=>{const r=await fetch('/api/b/bundle',body?{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{credentials:'include',cache:'no-store'});const j=await r.json().catch(()=>({}));if(!r.ok||j.ok===false)throw Error(j.error||('HTTP '+r.status));return j};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const root=document.createElement('section');root.id='rafDiscountBundleAdmin';root.className='raf-discount-admin-card';root.innerHTML='<h2>طلبات خصومات المجموعات من العملاء</h2><p>العميل يحدد الكتب ثم يطلب خصمًا. الإدارة تقترح نسبة أو ترفض. لا يصدر الكود إلا لما العميل يقبل العرض. كل كوبون مقيد بالحساب والكتب المختارة، مرة واحدة. الطلب والعرض محفوظان على السيرفر ويظهران لكل الإدارة على أي جهاز، والنقاش في صندوق الوارد.</p><div id="rafDiscountBundleRows"></div><p id="rafDiscountBundleStatus" role="status"></p>';
 panel.append(root);const list=root.querySelector('#rafDiscountBundleRows'),status=root.querySelector('#rafDiscountBundleStatus');
 async function render(){let entries=[];try{entries=(testMode?(await api()).items:((await server()).items||[])).filter(x=>x&&x.id).slice().reverse()}catch(e){status.textContent='خطأ الاتصال بالسيرفر: '+e.message;return}
 list.innerHTML=entries.length?entries.map(r=>'<article class="raf-discount-admin-card" data-bundle-request="'+esc(r.id)+'"><strong>'+esc(r.customer||'قارئ')+'</strong> — <small>'+esc(new Date(r.createdAt||Date.now()).toLocaleString('ar-EG'))+'</small><p>الكتب: '+esc((r.details?.titles||[]).join('، '))+'</p><p>السعر المسجل وقت الطلب: '+Number(r.details?.subtotal||0).toLocaleString('en-US')+' جنيه · الحالة: '+esc(r.status)+'</p>'+(r.status==='بانتظار مراجعة الإدارة'?'<label>نسبة الخصم المقترحة <input type="number" min="1" max="70" value="10" aria-label="نسبة الخصم المقترحة">%</label><button type="button" data-discount-propose="'+esc(r.id)+'">إرسال عرض للعميل</button><button type="button" data-discount-decline="'+esc(r.id)+'">رفض الطلب</button>':'')+(r.voucherCode?'<small>كود العميل: '+esc(r.voucherCode)+'</small>':'')+'</article>').join(''):'<p>لا توجد طلبات خصم حاليًا.</p>'}
 root.addEventListener('click',async e=>{const approve=e.target.closest('[data-discount-propose]'),decline=e.target.closest('[data-discount-decline]'),id=approve?.dataset.discountPropose||decline?.dataset.discountDecline;if(!id)return;let percent=0;if(approve){percent=Number(approve.closest('article')?.querySelector('input')?.value);if(!Number.isFinite(percent)||percent<1||percent>70){status.textContent='النسبة لازم تكون بين 1% و70%.';return}}
  try{
    if(testMode){
      await api({action:approve?'propose':'decline',id,percent});
      status.textContent=approve?'العرض اتبعت للعميل في TEST المشترك.':'اترفض الطلب في TEST.';
    }else{
      await server({action:approve?'propose':'decline',id,percent});
      status.textContent=approve?'العرض اتبعت للعميل على السيرفر — هتشوفه على أي جهاز.':'اتسجل رفض الطلب على السيرفر.';
    }
    await render();
  }catch(err){status.textContent='فشل الحفظ/الإرسال: '+err.message}});
 window.addEventListener('storage',e=>{if(e.key===key&&testMode)render()});
 setInterval(()=>{if(!document.hidden)render()},8000);
 render();
})();
