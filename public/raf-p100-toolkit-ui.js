/* Patch 100 UI for 100 additional real interactive tools. Zero external requests. */
(()=>{'use strict';
  const api=window.RAF_P100_TOOLS;if(!api)return;
  const text=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=value;return e};
  const readJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch(_){return fallback}};
  const groupNames={print:'الطباعة والاستيكرز',marketing:'التسويق والعضويات',publishing:'النشر وتجهيز الكتب',logistics:'التوصيل والمخازن',management:'إدارة الفريق'};
  function namespace(admin){if(admin)return'raf100-favorites:admin';const id=localStorage.getItem('el3rab-v2-customer-session')||'guest';return'raf100-favorites:reader:'+id}
  function build(host,admin){
    if(!host||host.dataset.ready==='1')return;
    host.dataset.ready='1';host.classList.add('raf99-hub');host.setAttribute('dir','rtl');
    let currentTool=null,currentGroup='all',query='',favoriteOnly=false;
    const allowed=admin?new Set(['marketing','logistics','management']):new Set(['print','publishing']);
    const tools=api.tools.filter(t=>allowed.has(t.group));
    const visibilityKey=(window.RAF_TEST_MODE?'raf-test-':'')+'raf-reader-tools-visibility-v1';
    const visibility=()=>readJSON(visibilityKey,{enabled:true,tools:{}});

    const key=namespace(admin);
    let favs=new Set(readJSON(key,[]));
    const heading=text('div','raf99-head','');
    const hdiv=document.createElement('div');hdiv.append(text('h2','',admin?'أدوات التشغيل الجديدة — Patch 100':'أدوات الاستيكر والنشر الجديدة'));
    hdiv.append(text('p','',admin?'60 أداة جديدة في التسويق والشحن وإدارة الفريق. حساباتها تقديرية ولا تغيّر الطلبات أو قيود الحسابات.':'40 أداة جديدة للطباعة والاستيكرز وتجهيز الكتب. كل الحسابات محلية ولا تؤكد طلبات.'));
    const search=document.createElement('input');search.className='raf99-search';search.type='search';search.placeholder='ابحث باسم الأداة أو رقمها…';search.setAttribute('aria-label','البحث داخل أدوات الموقع');
    heading.append(hdiv,search);
    const tabs=text('div','raf99-groups','');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','تصفية مجموعات الأدوات');
    const grid=text('div','raf99-grid','');grid.setAttribute('aria-live','polite');
    const active=text('section','raf99-tool','');active.hidden=true;active.setAttribute('aria-live','polite');
    const status=text('p','raf99-message','');status.setAttribute('role','status');
    host.append(heading,tabs,grid,active,status);
    function setStatus(s){status.textContent=s||''}
    function buttons(){tabs.replaceChildren();const list=[['all','كل الأدوات'],['fav','المفضلة'],...Array.from(allowed,g=>[g,groupNames[g]])];for(const [k,label] of list){const b=text('button','raf99-group',label);b.type='button';b.setAttribute('aria-pressed',k===currentGroup?'true':'false');b.addEventListener('click',()=>{currentGroup=k;favoriteOnly=k==='fav';buttons();renderList()});tabs.append(b)}}
    function renderList(){const flags=admin?{enabled:true,tools:{}}:visibility();const filtered=tools.filter(t=>(flags.enabled!==false&&flags.tools?.[t.id]!==false)&&(currentGroup==='all'||currentGroup==='fav'||t.group===currentGroup)&&(!favoriteOnly||favs.has(t.id))&&(!query||(`${t.id} ${t.title} ${groupNames[t.group]}`).toLowerCase().includes(query.toLowerCase())));
      grid.replaceChildren();if(!filtered.length){grid.append(text('p','raf99-empty','لا توجد أدوات مطابقة للبحث.'));return}
      for(const t of filtered){const b=text('button','raf99-card','');b.type='button';b.dataset.tool=t.id;b.append(text('small','raf99-id',t.id),text('strong','',t.title),text('small','',groupNames[t.group]+(favs.has(t.id)?' · ★':'')));b.addEventListener('click',()=>openTool(t));grid.append(b)}
    }
    function openTool(tool){currentTool=tool;active.hidden=false;active.replaceChildren();
      const row=text('div','raf99-tool-title','');const hd=text('h3','',tool.title);const mark=text('span','raf99-id',tool.id);row.append(hd,mark);active.append(row);
      const fgrid=text('div','raf99-fields','');const form=document.createElement('form');form.noValidate=true;
      // Choosing a REAL catalog book pre-fills meaningful price/stock inputs.
      // Book data stay on the same browser; no external lookup or write occurs.
      if(['print','publishing'].includes(tool.group)){
        const site=readJSON('el3rab-v2-site-data',{});const books=Array.isArray(site.products)?site.products:[];
        if(books.length){
          const picker=document.createElement('label');picker.className='raf99-product-picker';
          picker.append(text('span','','اختياري: استخدم بيانات كتاب موجود في المكتبة'));
          const select=document.createElement('select');select.setAttribute('aria-label','الاختيار من كتب المكتبة');
          const def=document.createElement('option');def.value='';def.textContent='اكتب القيم يدويًا';select.append(def);
          for(const book of books.filter(b=>b&&b.id).slice(0,2500)){
            const opt=document.createElement('option');opt.value=String(book.id);opt.textContent=String(book.title||book.titleAr||book.name||book.id).slice(0,90);select.append(opt);
          }
          select.addEventListener('change',()=>{
            const book=books.find(b=>String(b.id)===select.value);if(!book)return;
            const p=Number(book.salePrice??book.price??book.basePrice);
            const c=Number(book.purchaseCost??book.cost??book.buyPrice);
            const qty=Number(book.stockQuantity??book.stock);
            for(const field of tool.fields){const input=form.elements.namedItem(field.key);if(!input||field.type!=='number')continue;
              let value=null;if(['price','unit','new','paper'].includes(field.key)&&Number.isFinite(p))value=p;
              if(['cost','variable'].includes(field.key)&&Number.isFinite(c))value=c;
              if(['stock','current'].includes(field.key)&&Number.isFinite(qty))value=qty;
              if(value!==null&&value>=0)input.value=String(value);
            }
          });
          picker.append(select);active.append(picker);
        }
      }
      for(const f of tool.fields){const wrap=document.createElement('label');const label=text('span','',f.label);const field=document.createElement('input');field.name=f.key;field.type=f.type==='number'?'number':'text';if(f.type==='number'){field.step='any';field.min='0';field.inputMode='decimal'}field.value=String(f.default??'');field.autocomplete='off';field.required=true;wrap.append(label,field);fgrid.append(wrap)}
      const result=text('output','raf99-result','أدخل القيم ثم اضغط «احسب»');result.setAttribute('aria-live','polite');
      const actions=text('div','raf99-actions','');const calc=text('button','raf99-action','احسب');calc.type='submit';const copy=text('button','raf99-action alt','نسخ النتيجة');copy.type='button';const favorite=text('button','raf99-action alt',favs.has(tool.id)?'★ إزالة من المفضلة':'☆ أضف للمفضلة');favorite.type='button';const clear=text('button','raf99-action alt','القيم الافتراضية');clear.type='reset';
      actions.append(calc,copy,favorite,clear);form.append(fgrid,actions,result);active.append(form);
      form.addEventListener('submit',e=>{e.preventDefault();const values={};for(const f of tool.fields){const field=form.elements.namedItem(f.key);if(f.type==='number'&&(!field.value.trim()||!Number.isFinite(Number(field.value))||Number(field.value)<0)){result.textContent='راجع الحقول: يجب إدخال رقم غير سالب في كل حقل رقمي.';field.focus();return}values[f.key]=field.value}try{result.textContent=api.run(tool.id,values)}catch(error){result.textContent='تعذر إتمام العملية. راجع المدخلات.';console.error('RAF P100 calculation',error)}setStatus('تم الحساب محليًا، دون تعديل بيانات الموقع.')});
      copy.addEventListener('click',async()=>{const value=tool.title+'\n'+result.textContent;try{await navigator.clipboard.writeText(value);setStatus('تم نسخ النتيجة.')}catch(_){const tmp=document.createElement('textarea');tmp.value=value;document.body.append(tmp);tmp.select();document.execCommand('copy');tmp.remove();setStatus('تم نسخ النتيجة.')}});
      favorite.addEventListener('click',()=>{if(favs.has(tool.id))favs.delete(tool.id);else favs.add(tool.id);try{localStorage.setItem(key,JSON.stringify([...favs]))}catch(_){}favorite.textContent=favs.has(tool.id)?'★ إزالة من المفضلة':'☆ أضف للمفضلة';renderList()});
      clear.addEventListener('click',()=>{result.textContent='أدخل القيم ثم اضغط «احسب»';setStatus('')});
      active.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
      const first=fgrid.querySelector('input');first?.focus({preventScroll:true});
    }
    search.addEventListener('input',()=>{query=search.value.trim();renderList()});window.addEventListener('storage',event=>{if(event.key===visibilityKey&&!admin)renderList()});buttons();renderList();
  }
  function init(){build(document.getElementById('raf100ReaderHub'),false);build(document.getElementById('raf100OperationsHub'),true)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
