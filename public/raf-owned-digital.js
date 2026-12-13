/* Digital shelf readers. All files remain device-local in this build.
   A streaming server with purchase validation is required before LIVE sales. */
(()=>{'use strict';
const doc=document;
const pick=(node,selector)=>node.querySelector(selector);
const clean=n=>String(n==null?'':n);
const key=(account,book,type)=>'raf-reading-progress-v1:'+encodeURIComponent(account||'local')+':'+encodeURIComponent(book||'unknown')+':'+type;
function read(k){try{return JSON.parse(localStorage.getItem(k)||'{}')}catch(_){return {}}}
function write(k,obj){try{localStorage.setItem(k,JSON.stringify(obj))}catch(_){}}
const fmt=time=>{const seconds=Math.max(0,Math.floor(Number(time)||0));return [Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')};
function createUI(host,html){if(typeof host._rafDigitalCleanup==='function')host._rafDigitalCleanup();host.innerHTML=html;return host}
function mountAudio(host,{title,cover,bookId,account,chapters,resolve}){
  const entries=(chapters||[]).filter(row=>row&&row.source);
  if(!entries.length){host.textContent='الملف الصوتي الكامل غير متاح.';return}
  const storageKey=key(account,bookId,'audio');const position=read(storageKey);let selected=0,token=0,activeUrl='',saveClock=0;
  createUI(host,'<div class="raf-audio-library" dir="rtl"><div class="raf-audio-art"><img alt="غلاف الكتاب" class="raf-audio-cover"><div class="raf-audio-record" aria-hidden="true"><span class="raf-audio-record-label"></span></div></div><div class="raf-audio-panel"><strong class="raf-audio-title"></strong><label>الفصول <select data-raf-chapters aria-label="اختيار فصل الكتاب الصوتي"></select></label><div class="raf-audio-time"><span data-raf-current>00:00:00</span><input data-raf-seek type="range" min="0" max="1000" value="0" aria-label="تقديم الكتاب الصوتي"><span data-raf-duration>00:00:00</span></div><div class="raf-audio-actions"><button type="button" data-audio-prev aria-label="الفصل السابق">⇥ فصل</button><button type="button" data-audio-back aria-label="ترجيع">−</button><button type="button" data-audio-toggle aria-label="تشغيل">تشغيل</button><button type="button" data-audio-forward aria-label="تقديم">+</button><button type="button" data-audio-next aria-label="الفصل التالي">فصل ⇤</button></div><div class="raf-audio-options"><label>السرعة <select data-audio-speed aria-label="سرعة التشغيل"></select></label><label>التقديم أو التأخير <input data-audio-step type="number" min="1" max="300" step="1" value="10"> ثانية</label><button type="button" data-audio-resume>كمّل من آخر توقف</button></div><output data-audio-status role="status" aria-live="polite"></output><audio preload="metadata" controlslist="nodownload" disablepictureinpicture></audio></div></div>');
  pick(host,'.raf-audio-title').textContent=title||'كتاب صوتي';
  const image=pick(host,'.raf-audio-cover');if(cover)image.src=cover;else image.hidden=true;
  const select=pick(host,'[data-raf-chapters]'),audio=pick(host,'audio'),status=pick(host,'[data-audio-status]'),speed=pick(host,'[data-audio-speed]'),seek=pick(host,'[data-raf-seek]');
  entries.forEach((entry,i)=>{const option=doc.createElement('option');option.value=String(i);option.textContent=entry.title||'الفصل '+(i+1);select.append(option)});
  [0.25,0.5,0.75,1,1.25,1.5,2,2.5,3,4,5].forEach(value=>{const option=doc.createElement('option');option.value=String(value);option.textContent=value+'×';speed.append(option)});
  speed.value='1';
  function save(){write(storageKey,{chapter:selected,time:audio.currentTime||0,speed:Number(speed.value)||1,updated:Date.now()})}
  function update(){const total=Number.isFinite(audio.duration)?audio.duration:0;pick(host,'[data-raf-current]').textContent=fmt(audio.currentTime);pick(host,'[data-raf-duration]').textContent=fmt(total);seek.value=String(total?Math.round(audio.currentTime/total*1000):0);seek.disabled=!total;pick(host,'[data-audio-toggle]').textContent=audio.paused?'تشغيل':'إيقاف مؤقت';host.classList.toggle('raf-audio-playing',!audio.paused)}
  async function switchChapter(index,time=0,play=false){
    selected=Math.max(0,Math.min(entries.length-1,index));select.value=String(selected);const serial=++token;
    audio.pause();audio.removeAttribute('src');audio.load();status.textContent='جاري فتح '+(entries[selected].title||'الفصل')+'…';
    if(activeUrl.startsWith('blob:')){URL.revokeObjectURL(activeUrl);activeUrl=''}
    try{const url=await resolve(entries[selected].source);if(serial!==token){if(url.startsWith('blob:'))URL.revokeObjectURL(url);return}
      activeUrl=url;audio.src=url;audio.playbackRate=Number(speed.value)||1;
      audio.addEventListener('loadedmetadata',async function once(){audio.removeEventListener('loadedmetadata',once);if(serial!==token)return;try{audio.currentTime=Math.min(Math.max(0,time),Number.isFinite(audio.duration)?Math.max(0,audio.duration-0.1):time)}catch(_){}update();if(play){try{await audio.play()}catch(_){status.textContent='اضغط تشغيل للسماح بالصوت.'}}},{once:true});
      audio.load();status.textContent='';update();
    }catch(_){if(serial!==token)return;status.textContent='الفصل غير متاح على هذا الجهاز.';update()}
  }
  const step=()=>Math.max(1,Math.min(300,Number(pick(host,'[data-audio-step]').value)||10));
  pick(host,'[data-audio-toggle]').addEventListener('click',async()=>{if(audio.paused){try{await audio.play();status.textContent=''}catch(_){status.textContent='تعذر تشغيل الصوت.'}}else audio.pause()});
  pick(host,'[data-audio-prev]').addEventListener('click',()=>switchChapter(selected-1,0,!audio.paused));
  pick(host,'[data-audio-next]').addEventListener('click',()=>switchChapter(selected+1,0,!audio.paused));
  pick(host,'[data-audio-back]').addEventListener('click',()=>{audio.currentTime=Math.max(0,audio.currentTime-step());update()});
  pick(host,'[data-audio-forward]').addEventListener('click',()=>{audio.currentTime=Math.min(Number.isFinite(audio.duration)?audio.duration:Infinity,audio.currentTime+step());update()});
  pick(host,'[data-audio-resume]').addEventListener('click',()=>{const saved=read(storageKey);switchChapter(Math.max(0,Math.min(entries.length-1,Number(saved.chapter)||0)),Number(saved.time)||0,true)});
  select.addEventListener('change',()=>switchChapter(Number(select.value),0,!audio.paused));
  speed.addEventListener('change',()=>{audio.playbackRate=Number(speed.value)||1;save()});
  seek.addEventListener('input',()=>{if(Number.isFinite(audio.duration)&&audio.duration)audio.currentTime=audio.duration*Number(seek.value)/1000;update()});
  audio.addEventListener('timeupdate',()=>{update();if(Date.now()-saveClock>1500){saveClock=Date.now();save()}});
  audio.addEventListener('pause',()=>{save();update()});audio.addEventListener('play',update);audio.addEventListener('ended',()=>{save();if(selected<entries.length-1)switchChapter(selected+1,0,true);else update()});
  if(Number(position.speed)>=0.25&&Number(position.speed)<=5)speed.value=String(position.speed);
  const originalChapter=Number(position.chapter)||0;switchChapter(originalChapter,Number(position.time)||0,false);
  host._rafDigitalCleanup=()=>{token++;audio.pause();save();if(activeUrl.startsWith('blob:'))URL.revokeObjectURL(activeUrl)};
}
function mountPdf(host,{title,bookId,account,chapters,resolve}){
  const entries=(chapters||[]).filter(row=>row&&row.source);
  if(!entries.length){host.textContent='ملفات PDF غير متاحة.';return}
  const storageKey=key(account,bookId,'pdf'),saved=read(storageKey);
  // Keep the last-session checkpoint separate from progress updated as pages turn.
  // Otherwise clicking Resume simply reloads the page already on screen.
  let resumeCheckpoint={chapter:Number(saved.chapter)||0,page:Number(saved.page)||1};
  let chapter=0,token=0,activeUrl='';
  createUI(host,'<div class="raf-owned-pdf"><h3 data-pdf-title></h3><div class="raf-owned-pdf-tools"><label>الفصل <select data-pdf-chapter></select></label><button type="button" data-pdf-resume>كمّل من آخر صفحة</button><button type="button" data-pdf-mark>احفظ علامة الصفحة</button></div><div data-pdf-reader></div><output data-pdf-status aria-live="polite"></output></div>');
  pick(host,'[data-pdf-title]').textContent=title||'كتاب PDF';const select=pick(host,'[data-pdf-chapter]'),reader=pick(host,'[data-pdf-reader]'),status=pick(host,'[data-pdf-status]');
  // Books served as an optimised reading copy say so, and keep the untouched
  // original one click away (item: big scans must still open and still be downloadable).
  // Pages are drawn by the site itself (one image per page) whenever the book has
  // pre-rendered pages; the browser's PDF plugin is never needed.
  let pageMode={n:0};
  function mountPages(){
    const total=pageMode.n;
    let current=Math.max(1,Math.min(total,Number(read(storageKey)&&read(storageKey).page)||1));
    const wrap=doc.createElement('div');wrap.className='raf-owned-pages';
    wrap.style.cssText='display:flex;flex-direction:column;gap:8px';
    const bar=doc.createElement('div');bar.style.cssText='display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap';
    const prev=doc.createElement('button');prev.type='button';prev.className='button button-soft';prev.textContent='السابق ‹';
    const next=doc.createElement('button');next.type='button';next.className='button button-soft';next.textContent='› التالي';
    const lbl=doc.createElement('span');lbl.style.cssText='font-size:.85rem;color:#526658';
    const img=doc.createElement('img');img.alt='صفحة من '+String(title||'الكتاب');img.style.cssText='display:block;width:100%;max-width:820px;margin:0 auto;background:#fff;border:1px solid #e3dcc8;border-radius:8px';
    const draw=()=>{img.src='/api/p3/owned-digital/'+encodeURIComponent(bookId)+'?page='+current;lbl.textContent='صفحة '+current+' من '+total;prev.disabled=current<=1;next.disabled=current>=total;try{write(storageKey,{...read(storageKey),page:current,updated:Date.now()})}catch(_){}};
    prev.addEventListener('click',()=>{if(current>1){current--;draw()}});
    next.addEventListener('click',()=>{if(current<total){current++;draw()}});
    bar.append(next,lbl,prev);wrap.append(bar,img);reader.replaceChildren(wrap);draw();
    if(status)status.textContent='القراءة داخل رفّي؛ التنقل من الأزرار أو رقم الصفحة.';
  }
  if(bookId){
    fetch('/api/p3/books/'+encodeURIComponent(bookId)+'/reading-info',{credentials:'include'})
      .then(r=>r.ok?r.json():null)
      .then(info=>{
        if(info&&info.pages>0){pageMode={n:Number(info.pages)};mountPages();}
        if(!info||!info.optimized||!status||!status.isConnected)return;
        if(host.querySelector('.raf-reading-copy-note'))return;
        const note=doc.createElement('p');
        note.className='raf-reading-copy-note';
        note.style.cssText='margin:8px 0 0;font-size:.82rem;color:#526658';
        const a=doc.createElement('a');
        a.href=info.originalUrl;a.setAttribute('download','');a.textContent='نزّل النسخة الأصلية';
        a.style.cssText='color:#31574b;text-decoration:underline';
        note.append(doc.createTextNode('الكتاب ده بيتقرأ هنا على نسخة محسّنة للقراءة. '),a);
        status.after(note);
      })
      .catch(()=>{});
  }
  // The same live PDF reader can float without reloading or losing its page.
  const floatButton=doc.createElement('button');floatButton.type='button';floatButton.className='raf-pdf-float-open';floatButton.textContent='فتح القارئ في نافذة عائمة';pick(host,'.raf-owned-pdf-tools').append(floatButton);
  let floating=null,restoreButton=null,through=false;
  function restoreReader(){
    if(!floating)return;
    through=false;
    const page=floating.querySelector('.raf-owned-pdf');if(page)host.append(page);
    floating._rafReaderUnbind?.();floating.remove();floating=null;restoreButton?.remove();restoreButton=null;
  }
  function openFloating(){
    if(floating){floating.hidden=false;return}
    const page=host.querySelector('.raf-owned-pdf');if(!page)return;
    floating=doc.createElement('aside');floating.className='raf-floating-reader';floating.setAttribute('aria-label','قارئ PDF عائم');
    floating.innerHTML='<div class="raf-floating-reader-head"><strong>الكتاب الإلكتروني</strong><label>الشفافية <input type="range" min="40" max="100" value="100" data-rf-opacity></label><button type="button" data-rf-through>Click-through</button><button type="button" data-rf-close>إغلاق</button></div><div class="raf-floating-reader-content"></div>';
    floating.querySelector('.raf-floating-reader-content').append(page);
    doc.body.append(floating);
    restoreButton=doc.createElement('button');restoreButton.type='button';restoreButton.className='raf-floating-reader-restore';restoreButton.textContent='إيقاف Click-through';restoreButton.hidden=true;doc.body.append(restoreButton);
    const head=floating.querySelector('.raf-floating-reader-head');let drag=null;
    head.addEventListener('pointerdown',event=>{if(event.button!==0||event.target.closest('button,input,label'))return;const r=floating.getBoundingClientRect();drag={x:event.clientX-r.left,y:event.clientY-r.top,id:event.pointerId};head.setPointerCapture(event.pointerId)});
    head.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;floating.style.left=Math.max(5,Math.min(innerWidth-floating.offsetWidth-5,event.clientX-drag.x))+'px';floating.style.top=Math.max(5,Math.min(innerHeight-floating.offsetHeight-5,event.clientY-drag.y))+'px';floating.style.right='auto'});
    head.addEventListener('pointerup',()=>{drag=null});head.addEventListener('pointercancel',()=>{drag=null});
    floating.querySelector('[data-rf-close]').addEventListener('click',restoreReader);
    floating.querySelector('[data-rf-opacity]').addEventListener('input',event=>floating.style.opacity=(Number(event.target.value)||100)/100);
    const updateThrough=enabled=>{
      through=Boolean(enabled);
      floating.classList.toggle('raf-reader-click-through',through);
      restoreButton.hidden=!through;
      const toggle=floating.querySelector('[data-rf-through]');
      toggle.setAttribute('aria-pressed',String(through));
      toggle.textContent=through?'Click-through شغال':'Click-through تشغيل';
      // Once the floating reader stops receiving clicks, keep an independent
      // keyboard-focusable control outside it to restore interaction.
      if(through)restoreButton.focus({preventScroll:true});else toggle.focus({preventScroll:true});
    };
    floating.querySelector('[data-rf-through]').addEventListener('click',()=>updateThrough(!through));
    restoreButton.addEventListener('click',()=>updateThrough(false));
    const onEscape=event=>{if(event.key==='Escape'&&through){event.preventDefault();updateThrough(false)}};
    doc.addEventListener('keydown',onEscape);
    floating._rafReaderUnbind=()=>doc.removeEventListener('keydown',onEscape);
  }
  floatButton.addEventListener('click',openFloating);
  entries.forEach((entry,i)=>{const option=doc.createElement('option');option.value=String(i);option.textContent=entry.title||'الفصل '+(i+1);select.append(option)});
  async function show(index,initial=1){if(pageMode.n>0){mountPages();return}chapter=Math.max(0,Math.min(entries.length-1,index));select.value=String(chapter);const serial=++token;status.textContent='جاري فتح الكتاب…';
    if(activeUrl.startsWith('blob:'))URL.revokeObjectURL(activeUrl);activeUrl='';
    try{const url=await resolve(entries[chapter].source);if(serial!==token){if(url.startsWith('blob:'))URL.revokeObjectURL(url);return}activeUrl=url;
      const maxPages=Number(entries[chapter].pages)||0;
      if(window.RAF_FLIPBOOK?.mount){window.RAF_FLIPBOOK.mount(reader,{url,title:entries[chapter].title||title,full:true,pages:maxPages,initialPage:initial,onChange:page=>write(storageKey,{...read(storageKey),chapter,page,updated:Date.now()})});status.textContent='';}
      else {reader.replaceChildren();const frame=doc.createElement('iframe');frame.src=url+'#page='+initial;frame.title=title||'كتاب PDF';frame.className='purchased-pdf-frame';reader.append(frame);status.textContent='استخدم علامات الصفحات من قارئ PDF في المتصفح.'}
    }catch(_){status.textContent='تعذر فتح الفصل في هذا المتصفح.'}
  }
  select.addEventListener('change',()=>show(Number(select.value),1));
  pick(host,'[data-pdf-resume]').addEventListener('click',async()=>{
    const requestedChapter=Math.max(0,Math.min(entries.length-1,Number(resumeCheckpoint.chapter)||0));
    const requestedPage=Math.max(1,Number(resumeCheckpoint.page)||1);
    // The saved checkpoint is from the previous visit, not the current page-turn event.
    await show(requestedChapter,requestedPage);
    if(!status.textContent)status.textContent='استكملت القراءة من الصفحة '+requestedPage+'.';
  });
  pick(host,'[data-pdf-mark]').addEventListener('click',()=>{const saved=read(storageKey);write(storageKey,{...saved,chapter,bookmarkPage:reader.querySelector('[data-flip-page-num]')?.value?Number(reader.querySelector('[data-flip-page-num]').value):Number(saved.page)||1,bookmarkChapter:chapter,updated:Date.now()});status.textContent='اتحفظت علامة الصفحة على الجهاز ده؛ و«كمّل» بيرجع لآخر صفحة قرأتها.';});
  show(Number(saved.chapter)||0,Number(saved.page)||1);
  host._rafDigitalCleanup=()=>{token++;restoreReader();if(activeUrl.startsWith('blob:'))URL.revokeObjectURL(activeUrl)};
}
window.RAF_OWNED_DIGITAL={mountAudio,mountPdf};
})();
