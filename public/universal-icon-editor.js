/* Ala Al Raf: owner-selected icon overrides for any icon on the current page.
   Uses the existing local image store and doesn't replace button/link click handlers.
   Icons are selected visually in editor mode; changes appear immediately on the page. */
(() => {
  'use strict';
  const STORAGE = 'el3rab-v2-universal-icon-overrides';
  const isAdmin = /\/admin(?:\.html)?$/i.test(location.pathname);
  const url = new URL(location.href);
  const wantsEditor = url.searchParams.get('iconEditor') === '1';
  const canEdit = wantsEditor && sessionStorage.getItem('el3rab-v2-owner-authenticated') === '1';
  const overrides = () => { try { const o=JSON.parse(localStorage.getItem(STORAGE)||'{}');return o && typeof o==='object' && !Array.isArray(o)?o:{} }catch(_){return {};} };
  const temp = new Map();
  const urls = new Map();
  let pending=false, activeTarget=null, activeSelector='', originalPreview=null, candidateURL=null;
  let refreshGeneration=0;
  const escCss = s => CSS.escape(String(s));
  const label = s => String(s || '').slice(0, 160);
  const fileIsImage = file => file && /^(image\/(png|jpeg|webp|gif|svg\+xml))$/i.test(file.type) && file.size <= 8*1024*1024;
  // Stable selector with a local anchor; identical icons elsewhere stay independent.
  function selectorFor(element){
    const path=[];
    let node=element;
    while(node && node!==document.documentElement && path.length<14){
      if(node.id){path.unshift('#'+escCss(node.id));break;}
      const attr=['data-raf-icon','data-book-id','data-product-id','data-section-id','data-panel','data-action','data-category'].find(a=>node.hasAttribute(a)&&node.getAttribute(a));
      if(attr){path.unshift(node.tagName.toLowerCase()+'['+attr+'="'+String(node.getAttribute(attr)).replaceAll('\\','\\\\').replaceAll('"','\\"')+'"]');break;}
      const tag=node.tagName.toLowerCase();const parent=node.parentElement;
      if(!parent){path.unshift(tag);break;}
      const siblings=Array.from(parent.children).filter(el=>el.tagName===node.tagName);
      path.unshift(tag+(siblings.length>1?':nth-of-type('+(siblings.indexOf(node)+1)+')':''));
      node=parent;
    }
    return path.join(' > ');
  }
  const isSymbol = value => {
    const t=String(value||'').trim();
    return t.length>0 && t.length<=6 && /[\p{Extended_Pictographic}\p{Symbol}\p{Modifier_Symbol}↑↓←→×✦✧★☆✓✔✕♫♪☼⚙]/u.test(t);
  };
  const isIconClass = el => [...(el.classList||[])].some(c=>/(?:^|[-_])(icon|glyph|symbol|emoji|lucide|fa|material-icons)(?:$|[-_])/i.test(c));
  function generatedKind(el){
    if(!el || el.matches('img,svg,i'))return '';
    if(el.matches('input,textarea,select')){const css=getComputedStyle(el);return /url\(/.test(css.backgroundImage||'')?'background':'';}
    for(const side of ['before','after']){
      const css=getComputedStyle(el,'::'+side);const c=css.content;
      if(c && c!=='none' && c!=='normal' && c!=="''" && c!=='""'
          && (isIconClass(el)||isSymbol(c)||css.backgroundImage!=='none'))return side;
    }
    const css=getComputedStyle(el);
    if((css.maskImage && css.maskImage!=='none') || (css.webkitMaskImage && css.webkitMaskImage!=='none'))return 'mask';
    if(css.backgroundImage!=='none' && /url\(/.test(css.backgroundImage) && (isIconClass(el)||el.matches('button,[role="button"],.icon-button')||(el.getBoundingClientRect().width<=180&&el.getBoundingClientRect().height<=180)))return 'background';
    return '';
  }
  function isIconLike(el){
    if(!el || el.closest('#rafUniversalIconDialog,#rafUniversalEditorBar,#rafUniversalIconControls') || el.matches('.raf-universal-icon-image,[data-raf-universal-for]'))return false;
    if(el.matches('svg,i,.raf-ui-icon,[data-icon],[data-lucide],[class*="icon"],button.icon-button'))return true;
    if(el.matches('img')){const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&(r.width<=180&&r.height<=180||isIconClass(el));}
    if(el.matches('span,b,em,button,a,[role="button"]') && !el.querySelector('img,svg,i') && isSymbol(el.textContent))return true;
    if(el.matches('button,a,[role="button"]')&&el.querySelector('svg,i,img,.icon,[class*="icon"]'))return true;
    return Boolean(generatedKind(el));
  }
  function findTarget(origin){
    if(!origin || !origin.closest)return null;
    // Click on an SVG path or a nested icon gets the specific icon, not its button.
    for(let el=origin;el && el!==document.body;el=el.parentElement){
      if(el.matches('.raf-universal-icon-image'))return null;
      if(el.matches('svg,i,img,.raf-ui-icon,[data-icon],[data-lucide]') && isIconLike(el))return {element:el,kind:''};
      if(isIconLike(el) && !el.matches('button,a,[role="button"]'))return {element:el,kind:generatedKind(el)};
      if(el.matches('button,a,[role="button"]')){
        const inner=el.querySelector('svg,i,img,.raf-ui-icon,[data-icon],[data-lucide]');
        if(inner && isIconLike(inner))return {element:inner,kind:''};
        if(isIconLike(el))return {element:el,kind:generatedKind(el)};
      }
    }
    return null;
  }
  const selectorParts = value => {
    const match=String(value).match(/::(before|after|raf-mask|raf-background)$/);
    return {selector:match?value.slice(0,-match[0].length):value,kind:match?(match[1]==='raf-mask'?'mask':match[1]==='raf-background'?'background':match[1]):''};
  };
  const fullSelector = (element,kind) => selectorFor(element)+(kind?(kind==='mask'?'::raf-mask':kind==='background'?'::raf-background':'::'+kind):'');
  async function resolved(source){
    if(!source)return '';
    if(!source.startsWith('media:'))return source;
    if(urls.has(source))return urls.get(source);
    try{const media=window.EL3RAB_MEDIA;const blob=await media?.get(source.slice(6));if(!blob)return '';
      const objectURL=URL.createObjectURL(blob);urls.set(source,objectURL);return objectURL;
    }catch(_){return ''}
  }
  function restoreElement(el){
    if(el.matches('img') && Object.prototype.hasOwnProperty.call(el.dataset,'rafUniversalOriginalSrc')){
      el.setAttribute('src',el.dataset.rafUniversalOriginalSrc);delete el.dataset.rafUniversalOriginalSrc;
    }
    const original=el.dataset.rafUniversalStyle;
    if(original){
      try{for(const [key,[value,priority]] of Object.entries(JSON.parse(original))){
        if(value)el.style.setProperty(key,value,priority||'');else el.style.removeProperty(key);
      }}catch(_){/* Ignore malformed legacy stored style attributes. */}
      delete el.dataset.rafUniversalStyle;
    }
    if(el.dataset.rafUniversalHidden==='1'){
      el.style.removeProperty('display');delete el.dataset.rafUniversalHidden;
    }
    if(el.dataset.rafUniversalGlyph==='1'){
      el.style.removeProperty('font-size');el.style.removeProperty('color');delete el.dataset.rafUniversalGlyph;
    }
    el.classList.remove('raf-universal-pseudo-before','raf-universal-pseudo-after','raf-universal-mask');
    const adjacent=el.parentElement?.querySelector(':scope > img.raf-universal-icon-image[data-raf-for="'+(el.dataset.rafUniversalFor||'')+'"]');
    if(adjacent)adjacent.remove();
    el.querySelector?.(':scope > img.raf-universal-icon-image')?.remove();
    delete el.dataset.rafUniversalFor;delete el.dataset.rafUniversalApplied;delete el.dataset.rafUniversalSelector;
  }
  let unique=0;
  function applyOne(el,source,src,kind=''){
    if(!el.isConnected || !src)return;
    if(el.dataset.rafUniversalApplied===source && (el.matches('img')?el.src===src:true))return;
    if(el.dataset.rafUniversalApplied && el.dataset.rafUniversalApplied!==source && el.dataset.rafUniversalSelector){
      // Switching between two previews must restore the original before applying again.
      restoreElement(el);
    }
    if(el.matches('img') && !kind){
      if(!Object.prototype.hasOwnProperty.call(el.dataset,'rafUniversalOriginalSrc'))el.dataset.rafUniversalOriginalSrc=el.getAttribute('src')||'';
      if(el.src!==src)el.src=src;
      el.dataset.rafUniversalApplied=source;return;
    }
    function keepStyle(property,value,priority='important'){
      let saved={};try{saved=JSON.parse(el.dataset.rafUniversalStyle||'{}')}catch(_){/*empty*/}
      if(!Object.prototype.hasOwnProperty.call(saved,property))saved[property]=[el.style.getPropertyValue(property),el.style.getPropertyPriority(property)];
      el.dataset.rafUniversalStyle=JSON.stringify(saved);el.style.setProperty(property,value,priority);
    }
    if(kind==='background'||kind==='mask'){
      keepStyle('background-image','url("'+src.replaceAll('"','%22')+'")');
      keepStyle('background-size','contain');keepStyle('background-position','center');keepStyle('background-repeat','no-repeat');
      if(kind==='mask'){keepStyle('mask-image','none');keepStyle('-webkit-mask-image','none');}
    }else{
      let image;
      if(el.matches('svg,i,span,b,em') && !kind){
        if(!el.dataset.rafUniversalFor)el.dataset.rafUniversalFor='raf-custom-'+(++unique);
        image=Array.from(el.parentElement?.children||[]).find(c=>c.matches('img.raf-universal-icon-image') && c.dataset.rafFor===el.dataset.rafUniversalFor);
        if(!image){image=document.createElement('img');image.className='raf-universal-icon-image';image.dataset.rafFor=el.dataset.rafUniversalFor;image.alt='';image.setAttribute('aria-hidden','true');el.after(image);}
        keepStyle('display','none');el.dataset.rafUniversalHidden='1';
      }else{
        image=el.querySelector(':scope > img.raf-universal-icon-image');
        if(!image){image=document.createElement('img');image.className='raf-universal-icon-image';image.alt='';image.setAttribute('aria-hidden','true');if(kind==='after')el.append(image);else el.prepend(image);}
        if(kind==='before'||kind==='after')el.classList.add('raf-universal-pseudo-'+kind);
        if(kind==='mask'){el.classList.add('raf-universal-mask');keepStyle('mask-image','none');keepStyle('-webkit-mask-image','none');}
        if(!kind && !el.querySelector('svg,i,img:not(.raf-universal-icon-image)') && isSymbol(el.textContent)){
          keepStyle('font-size','0');el.dataset.rafUniversalGlyph='1';image.style.fontSize='18px';
        }
      }
      if(image.src!==src)image.src=src;
    }
    el.dataset.rafUniversalApplied=source;
  }
  async function refresh(){
    const generation=++refreshGeneration;
    const all=overrides();for(const [key,source] of temp.entries())all[key]=source;
    const active=new Set(Object.keys(all));
    document.querySelectorAll('[data-raf-universal-applied]').forEach(el=>{
      if(el.dataset.rafUniversalSelector && !active.has(el.dataset.rafUniversalSelector))restoreElement(el);
    });
    for(const [key,source] of Object.entries(all)){
      if(!source)continue;
      const {selector,kind}=selectorParts(key);let matches=[];
      try{matches=document.querySelectorAll(selector)}catch(_){continue}
      if(!matches.length)continue;
      const src=await resolved(source);if(generation!==refreshGeneration)return;if(!src)continue;
      matches.forEach(el=>{
        if(el.matches('.raf-universal-icon-image'))return;
        // Restore correctly even when the temporary preview gets canceled.
        if(el.dataset.rafUniversalSelector && el.dataset.rafUniversalSelector!==key)restoreElement(el);
        el.dataset.rafUniversalSelector=key;
        applyOne(el,source,src,kind);
      });
    }
  }
  function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh()})}
  function manage(){
    const host=document.querySelector('#iconsPanel');if(!host)return;
    const box=document.createElement('section');box.id='rafUniversalIconControls';box.className='admin-card';
    box.innerHTML='<h2>تغيير أي أيقونة في مكانها</h2><p>افتح الموقع في وضع اختيار الأيقونات، اضغط على الأيقونة المطلوبة، ارفع صورة بديلة وشاهد الأصلية والجديدة جنب بعض قبل الحفظ. التغيير يسري على أماكنها المطابقة فقط.</p><div class="manage-actions"><button type="button" id="rafChooseFrontIcon">اختيار أيقونة من واجهة الموقع</button><button type="button" id="rafChooseAdminIcon">اختيار أيقونة من الإدارة</button><button type="button" id="rafChooseGodIcon">اختيار أيقونة من God Mode</button></div><h3>الأيقونات المخصصة</h3><div id="rafUniversalIconList"></div>';
    // The owner edits any real site page directly inside the administration panel.
    // The iframe shares this origin's owner session but has no permission to edit LIVE orders.
    const live=document.createElement('section');live.className='raf-uicon-admin-live';
    live.innerHTML='<h3>معاينة وتغيير الأيقونات داخل لوحة الإدارة</h3><p>اختار الصفحة، واضغط على الأيقونة في المعاينة، وارفع الصورة. هتشوف الأصلية والجديدة في مكانها قبل ما تضغط «حفظ الأيقونة». استخدم زر «تصفح الموقع» للوصول للأقسام المخفية ثم ارجع «اختيار الأيقونة». الإلغاء يرجّع الشكل السابق.</p><div class="raf-uicon-preview-toolbar"><label for="rafUPageChoice">الصفحة<select id="rafUPageChoice"><option value="/">الرئيسية</option><option value="/?page=catalog">كل الكتب</option><option value="/?page=account">حساب العميل</option><option value="/?page=tradeBooks">المقايضة</option><option value="/?page=borrowBooks">الاستعارة</option><option value="/?page=usedBooks">الكتب المستعملة</option><option value="/admin.html">لوحة الإدارة</option><option value="/god-mode.html">God Mode</option></select></label><label for="rafUCustomPage">أي صفحة أخرى داخل الموقع<input id="rafUCustomPage" type="text" dir="ltr" placeholder="/path أو /?page=..." autocomplete="off"></label><button type="button" id="rafUOpenPreview">افتح المعاينة</button><button type="button" id="rafUClosePreview" hidden>اقفل المعاينة</button></div><p id="rafUIconPreviewStatus" role="status"></p><iframe id="rafUInlineFrame" title="الموقع في وضع تعديل الأيقونات" loading="lazy" hidden></iframe>';
    box.append(live);
    const pageChoice=live.querySelector('#rafUPageChoice'),frame=live.querySelector('#rafUInlineFrame');
    const status=live.querySelector('#rafUIconPreviewStatus'),custom=live.querySelector('#rafUCustomPage');
    const open=live.querySelector('#rafUOpenPreview'),close=live.querySelector('#rafUClosePreview');
    function showPreview(){
      if(sessionStorage.getItem('el3rab-v2-owner-authenticated')!=='1'){
        status.textContent='تعديل الأيقونات متاح بعد دخول المالك فقط.';return;
      }
      let chosen;
      try{chosen=new URL(custom.value.trim()||pageChoice.value,location.origin);
        if(chosen.origin!==location.origin || !/^https?:$/.test(chosen.protocol))throw Error('not local');
      }catch(_){status.textContent='اكتب مسار صفحة داخل الموقع نفسه، مش رابط خارجي.';return;}
      chosen.searchParams.set('iconEditor','1');
      chosen.searchParams.set('iconPreviewFrame','1');
      frame.src=chosen.pathname+chosen.search;
      frame.hidden=false;close.hidden=false;
      status.textContent='اضغط على الأيقونة داخل الصفحة ثم اختار الصورة وشوف المعاينة قبل الحفظ.';
    }
    open.addEventListener('click',showPreview);
    pageChoice.addEventListener('change',()=>{custom.value='';if(!frame.hidden)showPreview()});
    custom.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();showPreview();}});
    // Keep edit mode while navigating inside the preview to any other site page.
    frame.addEventListener('load',()=>{try{const current=new URL(frame.contentWindow.location.href);if(current.origin===location.origin && current.searchParams.get('iconEditor')!=='1'){current.searchParams.set('iconEditor','1');current.searchParams.set('iconPreviewFrame','1');frame.contentWindow.location.replace(current.toString());}else if(current.origin===location.origin){status.textContent='المعاينة جاهزة: اضغط أي أيقونة لتغييرها قبل الحفظ.';}}catch(_){status.textContent='الصفحة اللي اخترتها مش متاحة للمعاينة داخل الموقع.';}});
    close.addEventListener('click',()=>{frame.hidden=true;frame.removeAttribute('src');close.hidden=true;status.textContent='تم إغلاق المعاينة من غير تعديل أيقونات غير محفوظة.'});
    host.prepend(box);
    const list=box.querySelector('#rafUniversalIconList');
    function render(){const map=overrides();list.replaceChildren();for(const [selector,src] of Object.entries(map)){
      const row=document.createElement('div');row.className='raf-uicon-row';
      const code=document.createElement('code');code.textContent=selector;row.append(code);
      const preview=document.createElement('img');preview.alt='معاينة الأيقونة المخصصة';preview.className='raf-uicon-small';resolved(src).then(url=>{if(row.isConnected)preview.src=url||''});row.append(preview);
      const reset=document.createElement('button');reset.type='button';reset.textContent='استعادة الأصل';reset.addEventListener('click',()=>{const current=overrides();delete current[selector];localStorage.setItem(STORAGE,JSON.stringify(current));render();schedule()});row.append(reset);list.append(row)
    }if(!list.children.length)list.textContent='لم يتم استبدال أي أيقونة بعد.'}
    box.querySelector('#rafChooseFrontIcon').addEventListener('click',()=>{if(sessionStorage.getItem('el3rab-v2-owner-authenticated')!=='1')return;window.open('/?iconEditor=1','_blank')});
    box.querySelector('#rafChooseAdminIcon').addEventListener('click',()=>{if(sessionStorage.getItem('el3rab-v2-owner-authenticated')!=='1')return;const u=new URL(location.href);u.searchParams.set('iconEditor','1');location.href=u.toString()});
    box.querySelector('#rafChooseGodIcon').addEventListener('click',()=>{if(sessionStorage.getItem('el3rab-v2-owner-authenticated')!=='1')return;window.open('/god-mode.html?iconEditor=1','_blank')});
    window.addEventListener('storage',e=>{if(e.key===STORAGE)render()});render();
  }
  function startInspector(){
    const style=document.createElement('style');style.textContent=`
    .raf-universal-icon-image{width:1.4em;height:1.4em;object-fit:contain;vertical-align:middle;pointer-events:none}.raf-universal-pseudo-before::before{content:none!important;display:none!important}.raf-universal-pseudo-after::after{content:none!important;display:none!important}
    #rafUniversalEditorBar{position:fixed;z-index:2147483600;inset:auto 8px 8px auto;direction:rtl;padding:12px 16px;background:#241f1b;color:#fff;border:2px solid #d6ab54;border-radius:14px;box-shadow:0 4px 24px #0008;max-width:calc(100vw - 20px);font:15px/1.6 Arial}
    #rafUniversalEditorBar button{background:#d6ab54;border:0;border-radius:7px;padding:6px 12px;margin-right:9px;cursor:pointer}
    .raf-uicon-highlight{outline:3px dashed #eabd60!important;outline-offset:3px}
    #rafUniversalIconDialog{position:fixed;inset:0;margin:auto;max-width:min(560px,calc(100vw - 28px));max-height:calc(100vh - 28px);overflow:auto;padding:22px;border:2px solid #ab8543;border-radius:18px;box-shadow:0 18px 64px #0009;direction:rtl;background:#fffaf2;color:#242424}
    #rafUniversalIconDialog::backdrop{background:#0f131bc9}
    #rafUniversalIconDialog .raf-uicon-comparison{display:flex;gap:12px;justify-content:space-around;align-items:center;margin:12px 0}
    #rafUniversalIconDialog .raf-uicon-tile{min-width:0;flex:1;text-align:center;border:1px solid #bbac95;border-radius:9px;padding:12px;background:#fff;min-height:120px}
    #rafUniversalIconDialog .raf-uicon-tile img,#rafUniversalIconDialog .raf-uicon-tile svg{object-fit:contain;max-width:100%;width:72px;height:72px;display:inline-block}
    #rafUniversalIconDialog .raf-uicon-buttons{display:flex;gap:12px;flex-wrap:wrap;margin-top:16px}
    #rafUniversalIconDialog button{background:#3a2618;color:#fff;border:0;border-radius:8px;padding:10px 18px;cursor:pointer}
    #rafUniversalIconDialog button[disabled]{opacity:.6;cursor:default}
    #rafUniversalIconDialog small{overflow-wrap:anywhere}
    `;document.head.append(style);
    let selecting=true;
    const bar=document.createElement('div');bar.id='rafUniversalEditorBar';
    bar.innerHTML='<strong>محرر الأيقونات</strong> <span id="rafUSelectStatus">وضع الاختيار: اضغط على أيقونة لتعديلها</span> <button type="button" id="rafUSelectToggle">تصفح الموقع</button> <button type="button" id="rafUFinishEditing">إنهاء</button>';
    document.body.append(bar);
    const toggle=bar.querySelector('#rafUSelectToggle'),modeStatus=bar.querySelector('#rafUSelectStatus');
    toggle.addEventListener('click',()=>{selecting=!selecting;toggle.textContent=selecting?'تصفح الموقع':'اختيار الأيقونة';modeStatus.textContent=selecting?'وضع الاختيار: اضغط على أيقونة لتعديلها':'وضع التصفح: افتح القوائم والصفحات عادي؛ للعودة للتعديل اضغط اختيار الأيقونة.';});
    bar.querySelector('#rafUFinishEditing').addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.delete('iconEditor');u.searchParams.delete('iconPreviewFrame');location.href=u.toString()});
    const dialog=document.createElement('dialog');dialog.id='rafUniversalIconDialog';dialog.setAttribute('aria-label','معاينة وتغيير صورة الأيقونة');dialog.innerHTML='<h2>تغيير صورة الأيقونة</h2><small id="rafUniversalSelector"></small><div class="raf-uicon-comparison"><div class="raf-uicon-tile"><b>الأصلية</b><div id="rafUOriginal"></div></div><div class="raf-uicon-tile"><b>الجديدة — معاينة</b><div id="rafUNew"></div></div></div><label>صورة بديلة PNG / JPG / WebP / GIF / SVG أقل من 8MB<input id="rafUFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"></label><p id="rafUFeedback" role="status"></p><div class="raf-uicon-buttons"><button type="button" id="rafUSave" disabled>حفظ الأيقونة</button><button type="button" id="rafUReset">استعادة الأصل</button><button type="button" id="rafUCancel">إلغاء</button></div>';document.body.append(dialog);
    const pick=dialog.querySelector('#rafUFile'),newBox=dialog.querySelector('#rafUNew'),oldBox=dialog.querySelector('#rafUOriginal'),feedback=dialog.querySelector('#rafUFeedback'),save=dialog.querySelector('#rafUSave');
    function preview(container,url){container.replaceChildren();if(!url){container.textContent='لم تختر صورة بعد';return}const img=document.createElement('img');img.src=url;img.alt='معاينة';container.append(img)}
    function discard(){if(candidateURL){URL.revokeObjectURL(candidateURL);candidateURL=null}temp.delete(activeSelector);schedule();pick.value='';save.disabled=true;activeTarget?.classList.remove('raf-uicon-highlight')}
    dialog.querySelector('#rafUCancel').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{discard();activeTarget=null;activeSelector='' });
    dialog.querySelector('#rafUReset').addEventListener('click',()=>{const all=overrides();delete all[activeSelector];localStorage.setItem(STORAGE,JSON.stringify(all));dialog.close();schedule();feedback.textContent='رجعت الأيقونة الأصلية.'});
    pick.addEventListener('change',()=>{
      const file=pick.files?.[0];if(candidateURL){URL.revokeObjectURL(candidateURL);candidateURL=null}save.disabled=true;
      if(!fileIsImage(file)){feedback.textContent='اختار صورة PNG / JPG / WebP / GIF / SVG أقل من 8MB.';preview(newBox,'');temp.delete(activeSelector);schedule();return;}
      candidateURL=URL.createObjectURL(file);preview(newBox,candidateURL);temp.set(activeSelector,candidateURL);schedule();save.disabled=false;feedback.textContent='المعاينة ظهرت على الأيقونة. احفظ لتثبيت التغيير.';
    });
    save.addEventListener('click',async()=>{
      const file=pick.files?.[0];if(!fileIsImage(file)||!activeSelector)return;
      save.disabled=true;feedback.textContent='جاري الحفظ...';
      try{const media=window.EL3RAB_MEDIA;if(!media)throw Error('التخزين المحلي غير متاح');const key='universal-icon-'+Date.now()+'-'+Math.random().toString(36).slice(2);
        await media.put(key,file);const read=await media.get(key);if(!read||read.size!==file.size)throw Error('تعذر التأكد من حفظ الصورة');
        const all=overrides();all[activeSelector]='media:'+key;localStorage.setItem(STORAGE,JSON.stringify(all));temp.delete(activeSelector);dialog.close();schedule();
      }catch(error){feedback.textContent='فشل الحفظ: '+label(error.message);save.disabled=false}
    });
    document.addEventListener('click',event=>{
      if(!selecting||dialog.open||event.target.closest('#rafUniversalEditorBar,#rafUniversalIconDialog,#rafUniversalIconControls'))return;
      const found=findTarget(event.target);if(!found)return;
      const target=found.element;
      event.preventDefault();event.stopImmediatePropagation();activeTarget=target;activeSelector=fullSelector(target,found.kind);
      dialog.querySelector('#rafUniversalSelector').textContent='المكان: '+activeSelector;
      oldBox.replaceChildren();const clone=target.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll?.('[id]').forEach(x=>x.removeAttribute('id'));clone.style.maxWidth='84px';clone.style.maxHeight='84px';clone.style.display='inline-block';oldBox.append(clone);
      resolved(overrides()[activeSelector]).then(current=>preview(newBox,current));
      feedback.textContent='الصورة الجديدة هتظهر هنا وفي مكان الأيقونة قبل الحفظ.';dialog.showModal();
    },true);
  }
  function addStyles(){const style=document.createElement('style');style.textContent='.raf-universal-icon-image{width:1.4em;height:1.4em;object-fit:contain;vertical-align:middle;pointer-events:none}.raf-universal-pseudo-before::before{content:none!important;display:none!important}.raf-universal-pseudo-after::after{content:none!important;display:none!important}.raf-uicon-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0;padding:9px;border:1px solid #c8b997;border-radius:8px}.raf-uicon-row code{max-width:100%;overflow-wrap:anywhere}.raf-uicon-small{width:45px;height:45px;object-fit:contain}.raf-uicon-admin-live{padding:14px 0;margin-top:12px;border-top:1px solid #d8c9ad}.raf-uicon-admin-live p{line-height:1.7}.raf-uicon-preview-toolbar{display:flex;flex-wrap:wrap;align-items:end;gap:10px;margin:12px 0}.raf-uicon-preview-toolbar label{display:grid;gap:4px;min-width:min(280px,100%)}.raf-uicon-preview-toolbar select,.raf-uicon-preview-toolbar button{min-height:42px;padding:8px;border:1px solid #bda783;border-radius:9px;background:#fffdf7;color:#302b24;font:inherit}.raf-uicon-preview-toolbar button{cursor:pointer}#rafUInlineFrame{display:block;width:100%;min-height:72dvh;border:2px solid #bda783;border-radius:15px;background:#fff}#rafUInlineFrame[hidden]{display:none!important}';document.head.append(style)}
  function init(){
    addStyles();
    if(isAdmin && !url.searchParams.has('iconPreviewFrame'))manage();
    if(wantsEditor && canEdit)startInspector();
    // Icon overrides are optional. With no saved icons, watching the entire site
    // and scanning the DOM on each re-render wastes work, particularly in TEST.
    let observer=null;
    const ensureObserver=()=>{
      if(observer)return;
      observer=new MutationObserver(schedule);
      observer.observe(document.body,{childList:true,subtree:true});
    };
    const needActiveEditor=Boolean(wantsEditor && canEdit);
    if(needActiveEditor || Object.values(overrides()).some(Boolean)) {
      ensureObserver();
      schedule();
    }
    window.addEventListener('storage',e=>{
      if(e.key!==STORAGE)return;
      ensureObserver();
      schedule();
    });
    // Same-tab save/reset can add the first override without a storage event.
    window.RAF_ICON_EDITOR_REFRESH=()=>{ensureObserver();schedule()};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
