/* P115: local-first upload previews and an indexed gallery of referenced media.
   Existing storage, upload, delete, LIVE/TEST and permissions are untouched. */
(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const trim=s=>String(s??'').slice(0,180);
 let tempUrls=new Set(),library=[],page=0,activeDialog=null,scanPending=false,currentScope='all';
 const validSource=s=>{
   s=String(s||'').trim();
   if(s.startsWith('media:'))return /^media:[a-z\d_:./-]{1,180}$/i.test(s);
   if(/^data:(?:image\/(?:png|jpeg|webp|gif|svg\+xml|avif)|audio\/[-\w+.]+|video\/[-\w+.]+|application\/pdf);base64,/i.test(s))return true;
   if(/^(?:https?:\/\/|\/(?!\/)|\.\/|assets\/)/i.test(s))return !/[\u0000-\u001f]/.test(s);
   if(s.startsWith('blob:'))return true;
   return false;
 };
 function typeFor(source,name='',hint=''){
   const test=(hint+' '+name+' '+source.slice(0,120)).toLowerCase();
   if(/(?:pdf|\.pdf|application\/pdf)/.test(test))return 'pdf';
   if(/(?:video|mp4|webm|mov|\.m4v)/.test(test))return 'video';
   if(/(?:audio|music|sound|podcast|mp3|m4a|wav|ogg|flac|opus)/.test(test))return 'audio';
   if(/(?:image|picture|cover|gallery|poster|avatar|photo|logo|mascot|quote|template|gift|sticker|png|jpeg|jpg|gif|webp|svg|\.avif|\.jfif)/.test(test))return 'image';
   return 'image';
 }
 function humanSize(n){if(!Number.isFinite(n))return'';return n>=1024*1024?(n/1048576).toFixed(1)+' MB':n>=1024?Math.ceil(n/1024)+' KB':n+' B'}
 function release(){for(const u of tempUrls)URL.revokeObjectURL(u);tempUrls.clear()}
 function objectUrl(blob){const u=URL.createObjectURL(blob);tempUrls.add(u);return u}
 async function resolved(src){
   if(!validSource(src))throw Error('مصدر الملف غير صالح');
   if(!src.startsWith('media:'))return {url:src};
   let blob=null;
   if(window.RAF_GAMES_115?.media){try{blob=await window.RAF_GAMES_115.media(src)}catch(_){}}
   if(!blob&&window.EL3RAB_MEDIA?.get){try{blob=await window.EL3RAB_MEDIA.get(src.slice(6))}catch(_){}}
   if(!(blob instanceof Blob))throw Error('الملف غير موجود على هذا الجهاز أو لم تتم مزامنته');
   return {url:objectUrl(blob),blob};
 }
 function create(tag,text,cls){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el}
 function addMedia(container,kind,url,title){
   const name=trim(title)||'معاينة الملف';
   if(kind==='image'){
     const img=create('img');img.alt=name;img.referrerPolicy='no-referrer';img.src=url;
     img.onerror=()=>{container.replaceChildren(create('p','الصورة غير متاحة أو رابطها لا يعمل','raf-peek-err'))};container.append(img);
   } else if(kind==='audio'||kind==='video'){
     const el=create(kind);el.controls=true;el.preload='metadata';el.src=url;container.append(el);
   } else if(kind==='pdf'){
     const frame=create('iframe');frame.title=name;frame.referrerPolicy='no-referrer';frame.src=url;container.append(frame);
   } else container.append(create('p','يمكن معاينة اسم الملف وحجمه فقط.'));
 }
 function viewer(){
   if($('rafMediaViewer'))return $('rafMediaViewer');
   const d=create('dialog',null,'raf-media-dialog');d.id='rafMediaViewer';
   const head=create('div',null,'raf-media-dialog-head'),title=create('h2','معاينة المرفوع');title.id='rafMediaViewerTitle';
   const close=create('button','إغلاق');close.type='button';close.onclick=()=>d.close();head.append(title,close);
   const body=create('div',null,'raf-media-viewer-body');body.id='rafMediaViewerBody';d.append(head,body);
   d.addEventListener('close',()=>{body.querySelectorAll('video,audio').forEach(x=>x.pause());body.replaceChildren();release()});
   document.body.append(d);return d;
 }
 async function show(source,kind,name,blob=null){
   const d=viewer();activeDialog='viewer';$('rafMediaViewerTitle').textContent=trim(name)||'معاينة المرفوع';
   const body=$('rafMediaViewerBody');body.replaceChildren(create('p','جاري فتح الملف…'));
   if(!d.open)d.showModal();
   try{
     let value;
     if(blob){value={url:objectUrl(blob),blob}}
     else value=await resolved(source);
     if(!d.open){release();return}
     const detected=value.blob?.type||'';
     const trueKind=detected.startsWith('image/')?'image':detected.startsWith('audio/')?'audio':detected.startsWith('video/')?'video':detected==='application/pdf'?'pdf':kind;
     body.replaceChildren();addMedia(body,trueKind,value.url,name);
     if(value.blob)body.append(create('small',humanSize(value.blob.size)));
   }catch(err){body.replaceChildren(create('p','تعذر عرض الملف: '+String(err.message||err),'raf-peek-err'))}
 }
 function insertPreviews(input){
   if(input.dataset.rafMediaPeekBound)return;
   input.dataset.rafMediaPeekBound='1';
   input.addEventListener('change',()=>{
     const old=input._rafPeekBox;if(old){old.remove();input._rafPeekBox=null}
     const files=Array.from(input.files||[]);if(!files.length)return;
     const box=create('div',null,'raf-upload-peek'),heading=create('strong','معاينة الملفات المختارة قبل الحفظ ('+files.length+')');
     const grid=create('div',null,'raf-upload-peek-grid');box.append(heading,grid);
     input.insertAdjacentElement('afterend',box);input._rafPeekBox=box;
     const selectedUrls=[];
     files.slice(0,15).forEach((file,index)=>{
       const item=create('div',null,'raf-upload-peek-item');item.append(create('span',trim(file.name)+' · '+humanSize(file.size)));
       let kind=file.type.startsWith('image/')?'image':file.type.startsWith('video/')?'video':file.type.startsWith('audio/')?'audio':/\.pdf$/i.test(file.name)?'pdf':'other';
       if(kind==='image'||kind==='video'){
         const thumb=create(kind);const url=URL.createObjectURL(file);selectedUrls.push(url);
         thumb.src=url;if(kind==='image'){thumb.alt=trim(file.name)}else{thumb.muted=true;thumb.preload='metadata';thumb.playsInline=true}
         item.append(thumb);
       }
       if(kind!=='other'){
         const button=create('button','عرض '+(kind==='audio'?'وتشغيل':'كامل'));button.type='button';button.addEventListener('click',()=>show('',kind,file.name,file));item.append(button);
       }else item.append(create('span','نوع الملف لا يدعم المعاينة البصرية؛ الاسم والحجم ظاهران.'));
       const clear=create('button','إزالة المرفق المختار','raf-upload-clear-one');
       clear.type='button';clear.setAttribute('aria-label','إزالة '+trim(file.name));
       clear.addEventListener('click',()=>{
         try{
           const dt=new DataTransfer();
           Array.from(input.files||[]).forEach((selected,i)=>{if(i!==index)dt.items.add(selected)});
           input.files=dt.files;
         }catch(_){input.value=''}
         input.dispatchEvent(new Event('change',{bubbles:true}));
       });
       item.append(clear);
       grid.append(item);
     });
     if(files.length>15)box.append(create('small','يتم عرض أول 15 ملفًا من الملفات المختارة.'));
     const cleanup=()=>{selectedUrls.forEach(u=>URL.revokeObjectURL(u));input.removeEventListener('change',cleanup);};input.addEventListener('change',cleanup,{once:true});
   });
 }
 // Inline controls to inspect saved sources in lists that formerly showed a filename only.
 function enhanceInline(host){
   // Only preview holders, never buttons created inside those holders.
   // Otherwise MutationObserver scans would recursively add nested thumbnails and buttons.
   const items=(host||document).querySelectorAll('.raf-peek-inline[data-raf-preview-source]');
   items.forEach(el=>{
     if(el.dataset.rafPreviewReady)return;
     el.dataset.rafPreviewReady='1';const src=el.dataset.rafPreviewSource||'',name=el.dataset.rafPreviewName||'ملف محفوظ',kind=el.dataset.rafPreviewKind||typeFor(src,name);
     const button=create('button','عرض','raf-peek-open');button.type='button';button.dataset.rafPreviewOpen='1';button.dataset.rafPreviewSource=src;button.dataset.rafPreviewKind=kind;button.dataset.rafPreviewName=name;
     el.append(button);
     if(kind==='image'){
       const thumb=create('img');thumb.alt='معاينة '+trim(name);thumb.loading='lazy';thumb.referrerPolicy='no-referrer';
       el.prepend(thumb);
       resolved(src).then(({url})=>{if(el.isConnected)thumb.src=url}).catch(()=>{thumb.remove();el.prepend(create('small','الصورة غير موجودة','raf-peek-err'))});
     }
   });
 }
 function pageIncludes(node){return !!node?.closest?.('.admin-panel')}
 function scan(){
   // A large administration screen may contain thousands of hidden controls.
   // Scan only the visible panel, and scan other panels on navigation.
   const panel=document.querySelector('.admin-panel.active:not([hidden])');
   if(!panel)return;
   panel.querySelectorAll('input[type=file]').forEach(insertPreviews);
   enhanceInline(panel);
 }
 function queueScan(){if(scanPending)return;scanPending=true;setTimeout(()=>{scanPending=false;scan()},180)}
 function looksLikeSource(v,key){
   if(typeof v!=='string'||!v||!validSource(v))return false;
   if(v.startsWith('media:')||v.startsWith('data:'))return true;
   return /(?:image|cover|banner|logo|picture|gallery|template|poster|avatar|mascot|icon|art|photo|pdf|audio|sound|video|music|source|track|qr|scene|sticker)/i.test(key)||/\.(?:png|jpe?g|webp|svg|gif|avif|mp3|mp4|m4a|wav|ogg|pdf)(?:[?#]|$)/i.test(v);
 }
 function category(path){
   const p=path.toLowerCase();
   if(/dailyquot|quote/.test(p))return 'اقتباسات';
   if(/gift|card|qr/.test(p))return 'كروت وQR';
   if(/sticker/.test(p))return 'استيكرز';
   if(/product|book|gallery/.test(p))return 'كتب ومنتجات';
   if(/rafawyjourney|journey/.test(p))return 'رحلة رفاوي الرئيسية';
   if(/game|stories|builder|treasure/.test(p))return 'الألعاب';
   if(/music|track|audio|podcast|sound/.test(p))return 'موسيقى وصوت';
   if(/hero|banner|slider|cover/.test(p))return 'بانرات وأغلفة';
   if(/staff|mascot|team|assistant|avatar/.test(p))return 'شخصيات وفريق';
   return 'صور وملفات أخرى';
 }
 function collectFrom(root,prefix,out){
   const seen=new Set(),unique=new Set(out.map(x=>x.source));let nodes=0;
   function walk(value,path,label,depth){
     if(nodes++>20000||depth>11||!value)return;
     if(typeof value==='string'){
       const key=String(path.split('.').at(-1)||'');
       if(!looksLikeSource(value,key)||unique.has(value))return;
       unique.add(value);out.push({source:value,name:trim(label||key||'مرفوع'),path,cat:category(path),kind:typeFor(value,key,path)});return;
     }
     if(typeof value!=='object'||seen.has(value))return;seen.add(value);
     if(Array.isArray(value)){value.slice(0,2000).forEach((v,i)=>walk(v,path+'.'+i,label,depth+1));return}
     const title=trim(value.titleAr||value.title||value.name||value.label||value.titleEn||label||'');
     for(const [k,v] of Object.entries(value)){
       if(/(?:password|secret|token|hash|payment|phone|email|customer|proof|account|credentials)/i.test(k))continue;
       if(typeof v==='string'&&v.length>1500000&&v.startsWith('data:image/'))continue; // Huge embedded payloads have their own direct form preview.
       walk(v,path+'.'+k,title,depth+1);
     }
   }
   walk(root,prefix,'',0);
 }
 // Never infer a Journey upload count from the site-wide media index.
 // Its only source of truth is the saved Journey stations, not the 500+ catalog/game assets.
 function journeyItems(){
   let stations=[];
   try{const site=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'null');stations=site?.settings?.rafawyJourneyEntries||[]}catch(_){}
   if(!Array.isArray(stations))return [];
   const result=[],seen=new Set();
   const fallback=value=>/^(?:\/?assets\/)?rafawy-mascot\.png(?:[?#].*)?$/i.test(String(value||'').trim());
   stations.forEach((station,index)=>{
     if(!station||typeof station!=='object')return;
     const label=trim(station.titleAr||station.titleEn||'محطة '+(index+1));
     [['image','image'],['media','media']].forEach(([field,hint])=>{
       const value=String(station[field]||'').trim();
       if(!value||fallback(value)||!validSource(value)||seen.has(value))return;
       seen.add(value);
       const kind=field==='image'?'image':String(station.mediaType||'').startsWith('video')?'video':'audio';
       const uploaded=/^(?:data:|media:)/i.test(value);
       result.push({source:value,name:label,path:'settings.rafawyJourneyEntries.'+index+'.'+field,
         cat:'رحلة رفاوي الرئيسية',kind,uploaded});
     });
   });
   return result;
 }
 async function items(){
   const out=[];try{const site=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'null');if(site){for(const k of ['products','settings','staff'])collectFrom(site[k],k,out)}}catch(_){}
   // Story/game assets are stored separately in a dedicated IndexedDB store.
   if(window.RAF_GAMES_115?.get){for(const k of ['stories','builder','treasure']){try{collectFrom(await window.RAF_GAMES_115.get(k),'games.'+k,out)}catch(_){}}}
   // A few standalone tracks are outside site-data, still local only.
   for(const k of ['el3rab-v2-tracks','el3rab-v2-staff-tracks']){try{collectFrom(JSON.parse(localStorage.getItem(k)||'null'),k,out)}catch(_){}}
   return out;
 }
 function gallery(){
   if($('rafMediaLibrary'))return $('rafMediaLibrary');
   const d=create('dialog',null,'raf-media-dialog');d.id='rafMediaLibrary';
   const head=create('div',null,'raf-media-dialog-head'),h=create('h2','مراجع وسائط الموقع — المعاينات'),close=create('button','إغلاق');close.type='button';close.onclick=()=>d.close();head.append(h,close);
   const tools=create('div',null,'raf-media-library-tools');const search=create('input');search.type='search';search.placeholder='ابحث باسم الملف أو مكانه';search.id='rafMediaLibrarySearch';search.setAttribute('aria-label','بحث في المرفوعات');
   const filter=create('select');filter.id='rafMediaLibraryCategory';filter.setAttribute('aria-label','نوع المرفوع');tools.append(search,filter);
   const status=create('div',null,'raf-media-library-status');status.id='rafMediaLibraryStatus';
   const grid=create('div',null,'raf-media-library-grid');grid.id='rafMediaLibraryGrid';
   const nav=create('div',null,'raf-media-library-actions');nav.id='rafMediaLibraryPager';d.append(head,tools,status,grid,nav);document.body.append(d);
   search.addEventListener('input',()=>{page=0;renderGallery()});filter.addEventListener('change',()=>{page=0;renderGallery()});
   return d;
 }
 function renderGallery(){
   const q=$('rafMediaLibrarySearch').value.toLowerCase().trim(),cat=$('rafMediaLibraryCategory').value;
   const found=library.filter(x=>(!cat||x.cat===cat)&&(!q||(x.name+' '+x.path+' '+x.cat).toLowerCase().includes(q)));
   const limit=24,start=page*limit;page=Math.min(page,Math.max(0,Math.ceil(found.length/limit)-1));
   const grid=$('rafMediaLibraryGrid'),pager=$('rafMediaLibraryPager');grid.replaceChildren();pager.replaceChildren();
   const mediaStatus=currentScope==='journey'
     ?'ملفات محطات الرحلة: '+library.length+' · الصور المرفوعة: '+library.filter(x=>x.uploaded&&x.kind==='image').length+' · روابط الصور: '+library.filter(x=>!x.uploaded&&x.kind==='image').length
     :'مراجع وسائط الموقع كله (كتب وألعاب وصور وغيرها): '+library.length+' — ليس عدد الصور المرفوعة في رحلة رفاوي';
   $('rafMediaLibraryStatus').textContent=mediaStatus+' · نتائج البحث: '+found.length+' — الملفات المحفوظة على جهاز آخر قد لا تكون متاحة هنا.';
   found.slice(page*limit,page*limit+limit).forEach(row=>{
     const card=create('article',null,'raf-media-library-card');const pic=create('div',null,'raf-media-library-picture');
     if(row.kind==='image'){
       const image=create('img');image.loading='lazy';image.alt=trim(row.name);pic.append(image);
       // Avoid keeping every large image in memory: load only the current page and revoke when gallery closes.
       resolved(row.source).then(({url})=>{if(pic.isConnected&&$('rafMediaLibrary')?.open)image.src=url}).catch(()=>{pic.textContent='ملف غير متاح'});
     }else pic.textContent=row.kind==='audio'?'♫ ملف صوتي':row.kind==='video'?'▶ فيديو':row.kind==='pdf'?'PDF':'ملف';
     const title=create('strong',row.name),kind=create('small',row.cat),button=create('button','معاينة');button.type='button';button.onclick=()=>show(row.source,row.kind,row.name);
     card.append(pic,title,kind,button);grid.append(card);
   });
   const prev=create('button','السابق'),next=create('button','التالي');prev.disabled=page===0;next.disabled=(page+1)*limit>=found.length;
   const msg=create('small',(page+1)+' / '+Math.max(1,Math.ceil(found.length/limit)));
   prev.onclick=()=>{page--;renderGallery()};next.onclick=()=>{page++;renderGallery()};pager.append(prev,msg,next);
 }
 async function openGallery(scope='all'){const d=gallery();release();page=0;currentScope=scope==='journey'?'journey':'all';
   d.querySelector('h2').textContent=currentScope==='journey'?'ملفات محطات رحلة رفاوي فقط':'مراجع وسائط الموقع كله — المعاينات';
   $('rafMediaLibrarySearch').value='';d.showModal();$('rafMediaLibraryStatus').textContent='جاري فحص المراجع…';
   library=currentScope==='journey'?journeyItems():await items();if(!d.open)return;
   const types=['',...new Set(library.map(x=>x.cat))];const sel=$('rafMediaLibraryCategory');sel.replaceChildren();types.forEach(t=>{const opt=create('option',t||'كل الأقسام');opt.value=t;sel.append(opt)});renderGallery();}
 function initialize(){
   $('rafJourneyShowUploads')?.addEventListener('click',()=>openGallery('journey'));
   const actions=document.querySelector('.admin-top-actions');if(actions&&!$('rafMediaLibraryLauncher')){
     const b=create('button','مكتبة المرفوعات','');b.id='rafMediaLibraryLauncher';b.type='button';b.onclick=()=>openGallery('all');actions.insertBefore(b,actions.firstChild);
   }
   document.addEventListener('click',e=>{
     const b=e.target.closest('[data-raf-preview-open]');if(b){e.preventDefault();show(b.dataset.rafPreviewSource,b.dataset.rafPreviewKind||'image',b.dataset.rafPreviewName);return}
     const image=e.target.closest('.admin-panel img,.admin-panel video');if(!image||image.closest('button,a')||image.closest('dialog'))return;
     const src=image.dataset.rafStockSource||image.getAttribute('src');if(!src||!validSource(src))return;
     if(image.closest('.raf-treasure-stage,.p115-stage,.raf-motion-stage'))return;
     show(src,image.tagName==='VIDEO'?'video':'image',image.alt||'معاينة الصورة');
   });
   document.addEventListener('change',e=>{if(e.target.matches('input[type=file]'))queueScan()});
   const relevantNode=node=>node.nodeType===1 && (
     node.matches?.('input[type=file],.raf-peek-inline[data-raf-preview-source]') ||
     node.querySelector?.('input[type=file],.raf-peek-inline[data-raf-preview-source]')
   );
   const observer=new MutationObserver(m=>{
     if(m.some(x=>Array.from(x.addedNodes).some(relevantNode)))queueScan();
   });
   observer.observe(document.querySelector('.admin-content')||document.body,{childList:true,subtree:true});
   document.querySelector('.admin-nav')?.addEventListener('click',queueScan);
   scan();
 }
 window.RAF_MEDIA_PREVIEW_115={typeFor,validSource,show,items,journeyItems};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
})();
