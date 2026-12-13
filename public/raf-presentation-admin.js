/* Admin visual editor for two independent welcome banners and individual home sections. */
(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const API=()=>window.RAF_PRESENTATION;
  const fontFamily=id=>API().font(id).family.replace(/["\\]/g,'');
  const colorPairs=[['عاجي','#fff4dd'],['ذهبي','#e9b83c'],['حبر','#273e47'],['موف','#70485c'],['أخضر','#738874']];
  const safeColor=value=>/^#[0-9a-f]{6}$/i.test(value||'')?value:'#273e47';
  const safeText=value=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function fontOptions(select){
    const catalog=window.RAF_FONT_CATALOG;
    catalog?.fillSelect(select);
    for(const row of window.RAF_CUSTOM_FONTS?.list?.()||[]){
      if([...select.options].some(option=>option.value===row.family))continue;
      const option=document.createElement('option');option.value=row.family;option.textContent='مرفوع · '+row.name;select.append(option);
    }
  }
  function swatches(input){
    const wrapper=document.createElement('div');wrapper.className='raf-palette';wrapper.setAttribute('role','group');wrapper.setAttribute('aria-label','ألوان Gift Card');
    colorPairs.forEach(([name,color])=>{
      const button=document.createElement('button');button.type='button';button.title=name;button.setAttribute('aria-label',name);button.style.setProperty('--swatch',color);
      button.addEventListener('click',()=>{input.value=color;input.dispatchEvent(new Event('input',{bubbles:true}))});wrapper.append(button);
    });
    input.parentElement?.append(wrapper);
    function reflect(){[...wrapper.children].forEach(b=>b.setAttribute('aria-pressed',String(b.style.getPropertyValue('--swatch')===input.value)))}
    input.addEventListener('input',reflect);reflect();
  }
  function createBannerEditors(){
    const host=$('#rafPresentationBanners');if(!host)return;
    for(const [key,title] of [['admin','بانر لوحة الإدارة'],['customer','بانر تسجيل دخول العميل']]){
      const form=document.createElement('form');form.className='raf-presentation-banner-form';form.dataset.banner=key;
      form.innerHTML=`<h3>${title}</h3><div class="raf-form-group">
        <label class="raf-inline-checkbox"><input type="checkbox" name="enabled"> تشغيل البانر</label>
        <label>الجملة قبل الاسم<input name="leading" maxlength="150" placeholder="Welcome back,"></label>
        <label>جملة اختيارية بعد الاسم<input name="trailing" maxlength="150" placeholder="سعداء بعودتك"></label>
        <label>الشكل<select name="variant"><option value="ribbon">راية من الأعلى</option><option value="plane">طيارة</option><option value="balloon">منطاد</option><option value="paper">ورقة طائرة</option></select></label>
        <label>سرعة الحركة (ثواني)<input type="number" name="speed" min="1" max="30" step="0.5"></label>
        <label>مدة الظهور (ثواني)<input type="number" name="duration" min="2" max="60" step="1"></label>
        <label>الشفافية %<input name="opacity" type="range" min="15" max="100" step="5"><output data-opacity></output></label>
        <label>مكان الظهور<select name="position"><option value="top">أعلى الشاشة</option><option value="center">وسط الشاشة</option><option value="bottom">أسفل الشاشة</option></select></label>
        <label>لون البانر<input name="background" type="color"></label>
        <label>لون الخط<input name="textColor" type="color"></label>
        <label>الخط — نفس مكتبة Gift Card<select name="font"><option value="Tahoma">الخط الافتراضي</option></select></label>
      </div><div class="raf-preview-tile" aria-live="polite">معاينة الاسم</div>
      <div class="raf-actions"><button type="submit" class="apply-color">حفظ ${title}</button><button class="reset-color" type="button" data-preview>معاينة الحركة قبل الحفظ</button></div>
      <p class="raf-status" role="status"></p>`;
      if(key==='admin'){
        const target=document.createElement('label');target.className='raf-banner-staff-selector';target.textContent='البانر مخصص لمين؟ ';
        const select=document.createElement('select');select.id='rafBannerStaffTarget';select.name='staffTarget';target.append(select);
        form.querySelector('h3').insertAdjacentElement('afterend',target);
      }
      host.append(form);
      const controls=Object.fromEntries([...form.elements].filter(el=>el.name).map(el=>[el.name,el]));
      controls.font.id=key==='admin'?'rafBannerFontAdmin':'rafBannerFontCustomer';fontOptions(controls.font);window.RAF_FONT_PAIRS?.scan();swatches(controls.background);swatches(controls.textColor);
      const targetSelect=key==='admin'?form.querySelector('#rafBannerStaffTarget'):null;
      function staffDirectory(){
        try{const employees=JSON.parse(localStorage.getItem('el3rab-v2-employee-accounts')||'[]');return Array.isArray(employees)?employees:[]}catch(_){return []}
      }
      function fillStaffTargets(){
        if(!targetSelect)return;
        const chosen=targetSelect.value,auth=window.RAF_TEST_ADMIN_AUTH||{},mine=auth.employeeId;
        const accounts=staffDirectory().filter(item=>auth.role!=='employee'||item.id===mine);
        targetSelect.replaceChildren();
        if(auth.role!=='employee'){const opt=document.createElement('option');opt.value='owner';opt.textContent='المالك';targetSelect.append(opt)}
        accounts.forEach(employee=>{const opt=document.createElement('option');opt.value=employee.id;opt.textContent=employee.name||employee.username||'موظف';targetSelect.append(opt)});
        targetSelect.value=[...targetSelect.options].some(o=>o.value===chosen)?chosen:(auth.role==='employee'&&mine?mine:'owner');
      }
      fillStaffTargets();
      function loadTarget(){
        const data=API().load();
        const targetId=targetSelect?.value||'owner';
        const store=key==='admin'&&targetId!=='owner'?(data.staffBanners?.[targetId]||data.admin):data[key];
        for(const [name,input] of Object.entries(controls)){
          if(name==='staffTarget')continue;
          if(input.type==='checkbox')input.checked=Boolean(store[name]);else if(store[name]!=null)input.value=store[name];
        }
        window.RAF_FONT_PAIRS?.set(controls.font.id,{ar:store.fontAr||'raf-ar-2',en:store.fontEn||store.font||'raf-en-0'});
        window.RAF_FONT_PAIRS?.sync(controls.font.id);
      }
      loadTarget();
      targetSelect?.addEventListener('change',()=>{loadTarget();preview()});
      targetSelect?.addEventListener('focus',()=>{fillStaffTargets()});
      window.addEventListener('raf:employees-updated',()=>{const before=targetSelect?.value;fillStaffTargets();if(before!==targetSelect?.value){loadTarget();preview()}});
      function proposed(){
        const num=(name,min,max,fallback)=>Math.max(min,Math.min(max,Number(controls[name].value)||fallback));
        return {enabled:controls.enabled.checked,leading:controls.leading.value.trim(),trailing:controls.trailing.value.trim(),variant:controls.variant.value,position:controls.position.value,speed:num('speed',1,30,5),duration:num('duration',2,60,7),opacity:num('opacity',15,100,95),background:safeColor(controls.background.value),textColor:safeColor(controls.textColor.value),font:controls.font.value,fontAr:window.RAF_FONT_PAIRS?.get(controls.font.id).ar||controls.font.value,fontEn:window.RAF_FONT_PAIRS?.get(controls.font.id).en||controls.font.value};
      }
      function preview(){const cfg=proposed(),tile=form.querySelector('.raf-preview-tile'),name=key==='admin'?'اسم الموظف':'اسم العميل';tile.textContent=[cfg.leading,name,cfg.trailing].filter(Boolean).join(' ');tile.style.setProperty('--preview-bg',cfg.background);tile.style.setProperty('--preview-fg',cfg.textColor);tile.style.setProperty('--preview-font','"'+fontFamily((document.documentElement.lang==='en'?cfg.fontEn:cfg.fontAr)||cfg.font)+'",Tahoma,sans-serif');form.querySelector('[data-opacity]').textContent=cfg.opacity+'%'}
      form.addEventListener('input',preview);form.addEventListener('change',preview);preview();
      form.querySelector('[data-preview]').addEventListener('click',()=>API().showBanner(key,key==='admin'?(targetSelect?.selectedOptions[0]?.textContent||'المالك'):'اسم العميل',{...proposed(),enabled:true}));
      form.addEventListener('submit',event=>{
        event.preventDefault();const before=API().load(),targetId=targetSelect?.value||'owner';
        if(key==='admin'&&targetId!=='owner')before.staffBanners[targetId]=proposed();else before[key]=proposed();
        try{API().save(before);form.querySelector('.raf-status').textContent='تم حفظ بانر '+(targetSelect?.selectedOptions[0]?.textContent||title)+' بشكل مستقل.'}
        catch(_){form.querySelector('.raf-status').textContent='فشل الحفظ، تأكد من مساحة التخزين.'}
      });
    }
    window.addEventListener('raf-fonts-updated',()=>{
      host.querySelectorAll('select[name=font]').forEach(select=>{const previous=select.value;fontOptions(select);select.value=previous});
    });
  }
  function sectionTitles(){
    const known=new Map();
    try{
      const frame=$('#rafHomepagePreview'),doc=frame?.contentDocument;
      doc?.querySelectorAll('main > section[id]').forEach(node=>{if(node.dataset.section)known.set(node.id,node.dataset.section)});
    }catch(_){}
    let raw={};try{raw=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}')}catch(_){}
    const order=Array.isArray(raw?.settings?.sectionOrder)?raw.settings.sectionOrder:[];
    const custom=Array.isArray(raw?.settings?.customSections)?raw.settings.customSections:[];
    custom.forEach(section=>known.set(section.id,section.title||section.category||section.id));
    const all=['intro',...order,...known.keys()].filter((value,i,arr)=>value&&arr.indexOf(value)===i&&!['account','catalog','bookDetail','readerProfile'].includes(value));
    if(!all.length)return [['intro','الرئيسية']];
    return all.map(id=>[id,known.get(id)||(id==='intro'?'الرئيسية':id)]);
  }
  function createSectionEditor(){
    const form=$('#rafPresentationSectionForm');if(!form)return;
    const sectionId=$('#rafPresentationSectionId'),bg=$('#rafSectionBackground'),fg=$('#rafSectionText'),title=$('#rafSectionHeading'),card=$('#rafSectionCardBackground'),accent=$('#rafSectionAccent'),font=$('#rafSectionFont'),enabled=$('#rafSectionStyleEnabled'),music=$('#rafSectionMusicEnabled'),file=$('#rafSectionMusicFile'),feedback=$('#rafSectionStatus'),tile=$('#rafSectionVisualPreview');
    fontOptions(font);[bg,fg,title,card,accent].forEach(swatches);
    function refreshList(){
      const previous=sectionId.value;
      const entries=sectionTitles();sectionId.replaceChildren();
      entries.forEach(([id,label])=>{const option=document.createElement('option');option.value=id;option.textContent=label;sectionId.append(option)});
      if(entries.some(([id])=>id===previous))sectionId.value=previous;
      updateFromSaved();
    }
    let currentMusic='';
    function updateFromSaved(){
      const cfg=API().load().sections[sectionId.value]||{};
      enabled.checked=cfg.enabled!==false;
      bg.value=safeColor(cfg.background||'#fff3dc');fg.value=safeColor(cfg.textColor||'#273e47');title.value=safeColor(cfg.headingColor||fg.value);card.value=safeColor(cfg.cardBackground||'#ffffff');accent.value=safeColor(cfg.accentColor||'#637b6a');
      font.value=cfg.font&&[...font.options].some(o=>o.value===cfg.font)?cfg.font:'Tahoma';window.RAF_FONT_PAIRS?.set('rafSectionFont',{ar:cfg.fontAr||'raf-ar-2',en:cfg.fontEn||cfg.font||'raf-en-0'});
      music.checked=Boolean(cfg.musicEnabled);currentMusic=cfg.music||'';file.value='';feedback.textContent='';renderDraft();
    }
    function proposed(){return {enabled:enabled.checked,background:bg.value,textColor:fg.value,headingColor:title.value,cardBackground:card.value,accentColor:accent.value,font:font.value,fontAr:window.RAF_FONT_PAIRS?.get('rafSectionFont').ar||font.value,fontEn:window.RAF_FONT_PAIRS?.get('rafSectionFont').en||font.value,musicEnabled:music.checked,music:currentMusic}}
    function frameAPI(){try{return $('#rafHomepagePreview')?.contentWindow?.RAF_PRESENTATION}catch(_){return null}}
    function renderDraft(){
      const cfg=proposed();tile.style.setProperty('--preview-bg',cfg.background);tile.style.setProperty('--preview-fg',cfg.textColor);tile.style.setProperty('--preview-title',cfg.headingColor);tile.style.setProperty('--preview-font','"'+fontFamily((document.documentElement.lang==='en'?cfg.fontEn:cfg.fontAr)||cfg.font)+'",Tahoma,sans-serif');
      tile.querySelector('h3').textContent=sectionId.selectedOptions[0]?.textContent||'معاينة القسم';
    }
    function updatePreview(){
      renderDraft();
      const iframe=$('#rafHomepagePreview'),api=frameAPI();api?.setPreview({id:sectionId.value,style:proposed()});
      try{const actual=iframe?.contentDocument?.getElementById(sectionId.value);if(actual){actual.scrollIntoView({behavior:'instant',block:'center'});actual.setAttribute('data-raf-preview-selected','1');iframe.contentDocument.querySelectorAll('[data-raf-preview-selected]').forEach(node=>{if(node!==actual)node.removeAttribute('data-raf-preview-selected')})}}catch(_){/* Same-origin preview may not be ready yet. */}
      const status=$('#rafPreviewStatus');if(status&&api)status.textContent='معاينة حية للقسم '+(sectionId.selectedOptions[0]?.textContent||'')+' — التغييرات لم تُحفظ بعد.';
    }
    sectionId.addEventListener('change',()=>{frameAPI()?.setPreview(null);updateFromSaved()});
    form.addEventListener('input',event=>{if(event.target===sectionId)return;updatePreview()});
    form.addEventListener('change',event=>{if(event.target!==sectionId)updatePreview()});
    form.addEventListener('submit',async event=>{
      event.preventDefault();const id=sectionId.value,config=proposed();if(!id)return;
      const audioFile=file.files?.[0];
      if(audioFile){
        if(!audioFile.type.startsWith('audio/')||!audioFile.size||audioFile.size>16*1024*1024){feedback.textContent='اختار ملف صوت صالح بحد أقصى 16 ميجابايت.';return}
        if(!window.EL3RAB_MEDIA){feedback.textContent='رفع الموسيقى غير متاح في هذا المتصفح.';return}
        const key='raf-section-music-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
        try{await window.EL3RAB_MEDIA.put(key,audioFile);const stored=await window.EL3RAB_MEDIA.get(key);if(!stored||stored.size!==audioFile.size)throw Error('Media not persisted');config.music='media:'+key}
        catch(_){feedback.textContent='فشل حفظ الصوت؛ إعدادات القسم لم تتغير.';return}
      }
      const data=API().load();data.sections[id]=config;
      try{API().save(data);currentMusic=config.music;file.value='';frameAPI()?.setPreview(null);feedback.textContent='اتحفظ تخصيص «'+sectionId.selectedOptions[0].textContent+'» فقط. باقي الأقسام من غير تغيير.'}
      catch(_){feedback.textContent='فشل الحفظ؛ الإعدادات القديمة ما اتغيرتش.'}
    });
    $('#rafSectionPreviewReset').addEventListener('click',()=>{frameAPI()?.setPreview(null);updateFromSaved();feedback.textContent='اتلغت المعاينة غير المحفوظة.'});
    $('#rafSectionStyleReset').addEventListener('click',()=>{
      const data=API().load();delete data.sections[sectionId.value];
      try{API().save(data);frameAPI()?.setPreview(null);updateFromSaved();feedback.textContent='رجع القسم لشكل الموقع الأصلي.'}catch(_){feedback.textContent='تعذر استعادة الأصل.'}
    });
    const frame=$('#rafHomepagePreview');frame?.addEventListener('load',()=>{refreshList();frameAPI()?.setPreview(null)});
    refreshList();
    window.addEventListener('raf-fonts-updated',()=>{const previous=font.value;fontOptions(font);font.value=previous;renderDraft()});
    document.addEventListener('click',event=>{if(event.target.closest('[data-panel="homePanel"]'))setTimeout(refreshList,250)});
  }
  let started=false;
  function init(){if(started||document.body.classList.contains('admin-locked')||!API())return;started=true;createBannerEditors();createSectionEditor()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.addEventListener('raf:admin-authenticated',()=>setTimeout(init,100));
})();
