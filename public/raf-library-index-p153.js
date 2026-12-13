/* على الرف · فهرس المكتبة الجانبي (p153a)
   درج من الجنب: القسم ← المؤلف ← الكتاب. مقفول افتراضيًا، وبيتفتح من لسان على حافة الشاشة. */
(function(root){
  'use strict';
  const doc=root.document;
  if(!doc)return;
  const env=root;

  function store(){
    const seed=env.__RAF_SEED__&&env.__RAF_SEED__['el3rab-v2-site-data'];
    if(seed&&Array.isArray(seed.products))return seed;
    try{
      const local=JSON.parse((env.localStorage&&env.localStorage.getItem('el3rab-v2-site-data'))||'null');
      if(local&&Array.isArray(local.products))return local;
    }catch(_){}
    return {products:[],commerce:{},settings:{}};
  }
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money=value=>{const n=Number(value);return (Number.isFinite(n)?Math.max(0,Math.round(n*100)/100):0).toLocaleString('en-US',{maximumFractionDigits:2})+' ج.م'};

  function currentBookId(){
    try{return new URL(root.location.href).searchParams.get('book')||''}catch(_){return ''}
  }
  function categoriesOf(data){
    const books=(data.products||[]).filter(book=>book&&book.title);
    const counts=new Map();
    for(const book of books){const name=String(book.category||'من المكتبة');counts.set(name,(counts.get(name)||0)+1)}
    const order=[];
    const declared=Array.isArray(data.categories)?data.categories:[];
    for(const name of declared){const key=String(name);if(counts.has(key)&&key!=='الكل'&&!order.includes(key))order.push(key)}
    const codes=Array.isArray(data.categoryCodes)?data.categoryCodes:[];
    for(const row of codes){const key=String(row&&row.name||'');if(counts.has(key)&&!order.includes(key))order.push(key)}
    for(const key of counts.keys())if(!order.includes(key))order.push(key);
    return order.map(name=>({name,count:counts.get(name)}));
  }
  function groupBooks(books){
    const groups=new Map();
    for(const book of books){
      const author=String(book.author||'مؤلف غير محدد').trim()||'مؤلف غير محدد';
      if(!groups.has(author))groups.set(author,[]);
      groups.get(author).push(book);
    }
    return [...groups.entries()]
      .sort((a,b)=>a[0].localeCompare(b[0],'ar'))
      .map(([author,rows])=>({author,books:rows.slice().sort((a,b)=>String(a.title).localeCompare(String(b.title),'ar'))}));
  }
  function booksByAuthor(data,category){
    const books=(data.products||[]).filter(book=>book&&book.title&&String(book.category||'من المكتبة')===category);
    return groupBooks(books);
  }
  // بحث الفهرس (بند 03): بيدوّر في عنوان الكتاب واسم المؤلف والقسم والنوع.
  function bookMatches(book,q){
    return [book.title,book.author,book.category,book.type].some(value=>String(value==null?'':value).toLowerCase().includes(q));
  }

  let panel=null,backdrop=null,toggle=null,listHost=null,select=null,search=null,lastFocus=null,optionRows=[];

  function build(){
    if(panel&&doc.body.contains(panel))return;
    const data=store();
    const cats=categoriesOf(data);
    const bookId=currentBookId();
    const current=(data.products||[]).find(book=>book&&book.id===bookId);
    toggle=doc.createElement('button');
    toggle.type='button';
    toggle.className='raf-index-tab';
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls','rafIndexPanel');
    toggle.innerHTML='<span class="raf-index-tab-icon" aria-hidden="true">☰</span><span class="raf-index-tab-text">الفهرس</span>';

    backdrop=doc.createElement('div');
    backdrop.className='raf-index-backdrop';
    backdrop.hidden=true;

    panel=doc.createElement('aside');
    panel.className='raf-index-panel';
    panel.id='rafIndexPanel';
    panel.setAttribute('aria-label','فهرس المكتبة');
    panel.setAttribute('role','dialog');
    panel.innerHTML=
      '<header class="raf-index-head">'
      +'<div><span class="raf-index-eyebrow">على الرف</span><h2>فهرس المكتبة</h2></div>'
      +'<button type="button" class="raf-index-close" data-index-close aria-label="إغلاق الفهرس">✕</button>'
      +'</header>'
      +'<div class="raf-index-body">'
      +'<label class="raf-index-label" for="rafIndexSearch">بحث في الفهرس</label>'
      +'<input class="raf-index-search" id="rafIndexSearch" type="search" data-index-search placeholder="اكتب اسم قسم أو كتاب أو مؤلف" autocomplete="off" aria-label="بحث في الأقسام والكتب">'
      +'<label class="raf-index-label" for="rafIndexCategory">القسم</label>'
      +'<select class="raf-index-select" id="rafIndexCategory" data-index-select>'
      +cats.map(cat=>'<option value="'+esc(cat.name)+'">'+esc(cat.name)+' ('+cat.count+')</option>').join('')
      +'</select>'
      +'<div class="raf-index-list" data-index-list></div>'
      +'</div>'
      +'<p class="raf-index-foot">اختار قسم، بعدين المؤلف، بعدين الكتاب.</p>';

    doc.body.append(backdrop,panel,toggle);

    listHost=panel.querySelector('[data-index-list]');
    select=panel.querySelector('[data-index-select]');
    search=panel.querySelector('[data-index-search]');
    optionRows=cats.map(cat=>({name:String(cat.name),count:cat.count}));
    if(current&&cats.some(cat=>cat.name===String(current.category)))select.value=String(current.category);
    renderList();
    if(search)search.addEventListener('input',renderList);
    select.addEventListener('change',()=>{if(search&&search.value)search.value='';renderList()});
    toggle.addEventListener('click',()=>{panel.classList.contains('is-open')?closeIndex():openIndex()});
    panel.querySelector('[data-index-close]').addEventListener('click',closeIndex);
    backdrop.addEventListener('click',closeIndex);
    listHost.addEventListener('click',event=>{
      const link=event.target.closest('[data-index-book]');
      if(link)closeIndex();
    });
    doc.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&panel.classList.contains('is-open')){event.preventDefault();closeIndex()}
    });
  }

  function fillOptions(rows){
    if(!select)return;
    const current=select.value;
    select.innerHTML=rows.map(row=>'<option value="'+esc(row.name)+'">'+esc(row.name)+' ('+row.count+')</option>').join('');
    if(rows.some(row=>row.name===current))select.value=current;
  }
  // لما فيه بحث: القايمة المنسدلة تتقلّص للأقسام اللي اسمها فيه، ولو مفيش قسم مطابق تبقى «كل الأقسام».
  function syncOptions(q){
    if(!select||!optionRows.length)return;
    if(!q){fillOptions(optionRows);return}
    const matched=optionRows.filter(row=>row.name.toLowerCase().includes(q));
    if(matched.length){fillOptions(matched);if(!matched.some(row=>row.name===select.value))select.value=matched[0].name;return}
    select.innerHTML='<option value="">كل الأقسام</option>';
    select.value='';
  }
  function renderList(){
    if(!listHost||!select)return;
    const data=store();
    const bookId=currentBookId();
    const q=search?String(search.value||'').trim().toLowerCase():'';
    syncOptions(q);
    const groups=q
      ?groupBooks((data.products||[]).filter(book=>book&&book.title&&bookMatches(book,q)))
      :booksByAuthor(data,select.value);
    if(!groups.length){listHost.innerHTML='<p class="raf-index-empty">'+(q?'مفيش نتائج للبحث ده.':'مفيش كتب في القسم ده.')+'</p>';return}
    listHost.innerHTML=groups.map((group,index)=>
      '<details class="raf-index-group"'+((q||index<4)?' open':'')+'>'
      +'<summary><span>'+esc(group.author)+'</span><small>'+group.books.length+' كتاب</small></summary>'
      +'<div class="raf-index-books">'
      +group.books.map(book=>{
        const isCurrent=String(book.id)===String(bookId);
        return '<a class="raf-index-book'+(isCurrent?' is-current':'')+'" href="/?page=bookDetail&book='+encodeURIComponent(book.id)+'" data-index-book="'+esc(book.id)+'"'+(isCurrent?' aria-current="page"':'')+'>'
          +'<b>'+esc(book.title)+'</b>'
          +'<small>'+esc(q?String(book.category||'من المكتبة')+' · '+(book.type||'كتاب'):(book.type||'كتاب'))+' · '+money(book.price)+'</small>'
          +'</a>';
      }).join('')
      +'</div></details>').join('');
  }

  // الصفحة ممكن تكون اتغيّرت بعد ما الدرج اتبني، فبنزامن القسم والكتاب الحالي كل مرة يفتح.
  function syncSelection(){
    const data=store();
    const id=currentBookId();
    const current=(data.products||[]).find(book=>book&&String(book.id)===String(id));
    if(!select||!current)return;
    const name=String(current.category||'');
    if([...select.options].some(option=>option.value===name))select.value=name;
  }
  function openIndex(){
    build();
    if(!panel||panel.classList.contains('is-open'))return;
    if(search)search.value='';
    syncSelection();
    renderList();
    lastFocus=doc.activeElement;
    backdrop.hidden=false;
    panel.classList.add('is-open');
    toggle.setAttribute('aria-expanded','true');
    doc.documentElement.classList.add('raf-index-open');
    const closeButton=panel.querySelector('[data-index-close]');
    if(closeButton)setTimeout(()=>closeButton.focus(),60);
  }
  function closeIndex(){
    if(!panel||!panel.classList.contains('is-open'))return;
    panel.classList.remove('is-open');
    toggle.setAttribute('aria-expanded','false');
    doc.documentElement.classList.remove('raf-index-open');
    setTimeout(()=>{backdrop.hidden=true},220);
    if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(_){}
  }

  function mount(){
    if(!doc.body)return;
    root.addEventListener('popstate',()=>{
      if(panel&&panel.classList.contains('is-open')){syncSelection();renderList()}
    });
    const start=()=>{build();renderList()};
    if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});
    else start();
  }
  env.RAF_LIBRARY_INDEX=Object.freeze({mount,open:openIndex,close:closeIndex,categoriesOf,booksByAuthor});
  mount();
})(typeof globalThis!=='undefined'?globalThis:this);
