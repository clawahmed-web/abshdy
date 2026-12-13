/* Patch 101: red NEW badges with accessible explanation, dismissed per local identity. */
(()=>{'use strict';const items=[
 {selector:'.admin-nav-item[data-panel="workspacePanel"]',id:'personal-workspace-p105',desc:'صفحة إدارة شخصية تبدأ فاضية؛ أضف اختصارات وملاحظات وروابط ورتبها واحفظ التصميم'},
 {selector:'.admin-nav-item[data-panel="errorCenterPanel"]',id:'error-center-p105',desc:'تقرير أخطاء حقيقية مع الملف والسطر والوقت، وفلاتر وتصدير وفحص الأداء وتقليل المؤثرات'},
 {selector:'#rafFinancialCenter .admin-card-title',id:'finance-cost-gross',desc:'رفع تكلفة البضاعة والمصاريف، مقارنة صافي المبيعات والتكلفة، وعرض الربح التقديري دون احتساب Gift Loss مرتين'},
 {selector:'.admin-nav-item[data-panel="animationStudioPanel"]',id:'animation-studio',desc:'ارسم مسارات الشخصيات وتتحكم في الحركة التلقائية ومعاينة 28 سيناريو'},
 {selector:'.admin-nav-item[data-panel="historyPanel"]',id:'admin-history',desc:'شوف التغييرات المحفوظة، وابحث وفلتر بالتاريخ والمستخدم ونوع التعديل'},
 {selector:'.admin-nav-item[data-panel="toolkitPanel"]',id:'p100-tools',desc:'100 أداة جديدة للتصميم والتشغيل والاستيكرز'},
 {selector:'#raf99ReaderHubSection',id:'reader-tools',desc:'أدوات للقارئ لتخطيط القراءة ومقارنة الكتب'},
 {selector:'#stickers .section-heading',id:'sticker-live',desc:'استيكرز بمقاسات مربعة ومعاينة 1:1 بعد معايرة الشاشة'},
 {selector:'.site-header .search-box',id:'rafawy-search',desc:'رفاوي ينزل من البحث ويتنقل تلقائيًا بين نتائجك'}
 ];
 function identity(){const auth=window.RAF_TEST_ADMIN_AUTH||{};if(auth.role==='employee')return 'staff:'+auth.employeeId;const customer=localStorage.getItem('el3rab-v2-customer-session');return document.querySelector('.admin-sidebar')?'owner':customer?'customer:'+customer:'visitor'}
 function key(id){return 'raf-new-seen-v1:'+(window.RAF_TEST_MODE?'TEST:':'LIVE:')+identity()+':'+id}
 function add(item){const node=document.querySelector(item.selector);if(!node)return;const existing=node.querySelector('[data-raf-new="'+item.id+'"]');if(localStorage.getItem(key(item.id))==='1'){existing?.remove();return}if(existing)return;
 const b=document.createElement('span');b.className='raf-new-badge';b.dataset.rafNew=item.id;b.setAttribute('role','button');b.tabIndex=0;b.textContent='NEW';b.setAttribute('aria-label','جديد: '+item.desc+'، اضغط لإخفاء العلامة');b.title=item.desc;
 const close=e=>{e.preventDefault();e.stopPropagation();try{localStorage.setItem(key(item.id),'1')}catch(_){}b.remove()};b.addEventListener('click',close);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){close(e)}});node.append(b)
 }
 function render(){items.forEach(add)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
 document.addEventListener('raf:admin-authenticated',render);window.addEventListener('raf:customer-updated',render);
})();
