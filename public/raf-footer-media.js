/* Patch 94: footer media editor. Explicitly local preview; nothing uploaded to a remote server. */
(()=>{'use strict';
  const KEY='el3rab-v2-footer-media';
  const read=()=>{try{const rows=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(rows)?rows.filter(row=>row&&row.id):[]}catch(_){return[]}};
  const save=rows=>{localStorage.setItem(KEY,JSON.stringify(rows));window.dispatchEvent(new CustomEvent('raf:footer-media-update'))};
  const allowedUrl=value=>{try{const url=new URL(value,location.href);return ['http:','https:'].includes(url.protocol)?url.href:''}catch(_){return''}};
  const isEnglish=()=>String(document.documentElement.lang||'ar').startsWith('en');
  const status=(msg,error)=>{const host=document.getElementById('rafFooterMediaStatus');if(host){host.textContent=msg;host.dataset.error=String(!!error)}};
  let currentUrls=[];
  async function resolveMedia(row){
    if(row.sourceType==='file'&&/^media:/.test(row.source||'')){
      const blob=await window.EL3RAB_MEDIA?.get?.(row.source.slice(6));
      if(blob instanceof Blob){const url=URL.createObjectURL(blob);currentUrls.push(url);return url}
      return '';
    }
    return allowedUrl(row.source||'');
  }
  let renderVersion=0;
  async function renderPublic(){
    const footer=document.getElementById('siteMap'),main=footer?.querySelector('.footer-main');if(!main)return;
    const revision=++renderVersion;const previous=main.querySelector('.raf-footer-media');previous?.remove();
    for(const url of currentUrls)URL.revokeObjectURL(url);currentUrls=[];
    const rows=read().filter(row=>row.enabled!==false&&row.source);if(!rows.length)return;
    const host=document.createElement('section');host.className='raf-footer-media';host.setAttribute('aria-label','وسائط الفوتر');
    for(const row of rows){
      const src=await resolveMedia(row);if(revision!==renderVersion){return}if(!src)continue;
      const figure=document.createElement('figure');figure.className='raf-footer-media-item';
      let element;
      if(row.kind==='video'){
        element=document.createElement('video');element.controls=true;element.preload='metadata';element.playsInline=true;element.loop=row.loop!==false;element.autoplay=row.autoplay===true;element.muted=row.autoplay===true;
      }else{element=document.createElement('img');element.loading='lazy';element.alt=(isEnglish()?row.titleEn:row.titleAr)||row.titleAr||'صورة من المكتبة'}
      element.src=src;figure.append(element);
      const caption=(isEnglish()?row.titleEn:row.titleAr)||row.titleAr||row.titleEn;
      if(caption){const text=document.createElement('figcaption');text.textContent=caption;figure.append(text)}host.append(figure);
    }
    if(host.children.length)main.append(host);
  }
  function adminList(){const host=document.getElementById('rafFooterMediaList');if(!host)return;host.replaceChildren();
    read().forEach((row,i)=>{
      const holder=document.createElement('div');holder.className='raf-footer-media-row';
      const title=document.createElement('strong');title.textContent=(row.titleAr||row.titleEn||'بدون عنوان')+' · '+(row.kind==='video'?'فيديو':'صورة')+' · '+(row.source?'متاح':'مسودة بلا وسائط')+(row.enabled?'':' · مخفي');holder.append(title);
      for(const [label,action] of [['تعديل','edit'],['أعلى','up'],['أسفل','down'],['إظهار/إخفاء','toggle'],['حذف','remove']]){
        const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.action=action;b.dataset.id=row.id;
        if((action==='up'&&i===0)||(action==='down'&&i===read().length-1))b.disabled=true;holder.append(b);
      }host.append(holder);
    });
  }
  function reset(form){form.reset();form.elements.editingId.value=''}
  function initAdmin(){const form=document.getElementById('rafFooterMediaForm'),host=document.getElementById('rafFooterMediaList');if(!form)return;
    form.addEventListener('submit',async event=>{event.preventDefault();const values=new FormData(form),kind=values.get('kind')==='video'?'video':'image';
      const url=String(values.get('sourceUrl')||'').trim(),file=values.get('mediaFile');const id=String(values.get('editingId')||'')||'footer-media-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
      let source='',sourceType='';const old=read().find(row=>row.id===id);if(old){source=old.source;sourceType=old.sourceType}
      if(url){source=allowedUrl(url);if(!source){status('الرابط غير صالح. استخدم رابط HTTP أو HTTPS، أو اترك الخانة فارغة.',true);return}sourceType='url'}
      if(file&&file.size){
        const accept=kind==='image'?['image/png','image/jpeg','image/webp','image/gif']:['video/mp4','video/webm'];
        if(!accept.includes(file.type)||file.size>15*1024*1024){status('نوع الملف غير مدعوم أو حجمه أكثر من 15 ميجابايت.',true);return}
        if(!window.EL3RAB_MEDIA?.put){status('حفظ الملفات في المتصفح غير متاح.',true);return}
        const mediaId='footer-media-'+id+'-'+Date.now();
        try{await window.EL3RAB_MEDIA.put(mediaId,file);const saved=await window.EL3RAB_MEDIA.get(mediaId);if(!saved||saved.size!==file.size)throw Error('not persisted');source='media:'+mediaId;sourceType='file'}
        catch(_){status('فشل حفظ الملف. جرب ملفًا أصغر أو مساحة متصفح أكبر.',true);return}
      }
      const row={id,titleAr:String(values.get('titleAr')||'').trim().slice(0,100),titleEn:String(values.get('titleEn')||'').trim().slice(0,100),kind,source,sourceType,enabled:values.has('enabled'),loop:values.has('loop'),autoplay:values.has('autoplay')};
      const entries=read(),pos=entries.findIndex(entry=>entry.id===id);if(pos<0)entries.push(row);else entries[pos]=row;
      try{save(entries);reset(form);status('تم حفظ عنصر الفوتر'+(source?'':' كمسودة، ولن يظهر قبل إضافة صورة أو فيديو')+'.',false);adminList()}
      catch(_){status('تعذر حفظ العنصر. تحقق من مساحة التخزين.',true)}
    });
    document.getElementById('rafFooterMediaReset')?.addEventListener('click',()=>{reset(form);status('تم مسح حقول التحرير دون تغيير العناصر المحفوظة.',false)});
    host?.addEventListener('click',event=>{const btn=event.target.closest('button[data-action][data-id]');if(!btn)return;
      const rows=read(),index=rows.findIndex(row=>row.id===btn.dataset.id);if(index<0)return;const action=btn.dataset.action;
      if(action==='edit'){
        const row=rows[index];form.elements.editingId.value=row.id;form.elements.titleAr.value=row.titleAr||'';form.elements.titleEn.value=row.titleEn||'';form.elements.kind.value=row.kind||'image';form.elements.sourceUrl.value=row.sourceType==='url'?row.source:'';form.elements.enabled.checked=row.enabled!==false;form.elements.loop.checked=row.loop!==false;form.elements.autoplay.checked=row.autoplay===true;form.elements.mediaFile.value='';form.scrollIntoView({block:'nearest',behavior:'smooth'});status('تعديل العنصر. اترك اختيار الملف فارغًا للاحتفاظ بالملف السابق.',false);return;
      }
      if(action==='remove')rows.splice(index,1);
      if(action==='toggle')rows[index].enabled=rows[index].enabled===false;
      if(action==='up'&&index>0)[rows[index-1],rows[index]]=[rows[index],rows[index-1]];
      if(action==='down'&&index<rows.length-1)[rows[index+1],rows[index]]=[rows[index],rows[index+1]];
      try{save(rows);adminList();status('تم حفظ تعديل عناصر الفوتر.',false)}catch(_){status('تعذر حفظ التعديل.',true)}
    });adminList();
  }
  function init(){initAdmin();renderPublic();window.addEventListener('storage',event=>{if(event.key===KEY){adminList();renderPublic()}});window.addEventListener('raf:footer-media-update',renderPublic);document.addEventListener('el3rab-language-change',renderPublic)}
  window.RAF_FOOTER_MEDIA={read,renderPublic,allowedUrl};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
