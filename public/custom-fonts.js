(() => {
  "use strict";
  const key="el3rab-v2-custom-fonts";
  const loaded=new Map();
  const media=window.EL3RAB_MEDIA;
  const safeName=text=>String(text||'Custom font').replace(/[<>"'\\]/g,'').slice(0,70);
  function list(){try{const entries=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(entries)?entries.filter(x=>x&&/^raf-font-[a-z0-9-]+$/.test(x.family)):[]}catch(_){return[]}}
  function metadataWrite(rows){localStorage.setItem(key,JSON.stringify(rows))}
  async function apply(row){
    if(loaded.has(row.family))return;
    if(!media)throw new Error('Local font storage is unavailable');
    const blob=await media.get('font:'+row.family);
    if(!blob)throw new Error('Font file was not saved');
    const bytes=await blob.arrayBuffer();
    const face=new FontFace(row.family,bytes,{style:'normal',weight:'100 900'});
    await face.load();document.fonts.add(face);loaded.set(row.family,face);
  }
  function fileLooksLikeFont(bytes){
    const view=new DataView(bytes),signature=view.byteLength>=4?view.getUint32(0):0;
    return [0x00010000,0x4f54544f,0x774f4646,0x774f4632,0x74727565].includes(signature);
  }
  async function upload(file,language){
    if(!file||file.size>12*1024*1024||file.size<100)throw new Error('ارفع ملف خط TTF أو OTF أو WOFF أو WOFF2 بحجم أقل من 12MB');
    const ext=file.name.split('.').pop().toLowerCase();if(!['ttf','otf','woff','woff2'].includes(ext))throw new Error('امتداد الخط غير مدعوم');
    const buffer=await file.arrayBuffer();if(!fileLooksLikeFont(buffer))throw new Error('ملف الخط غير صالح');
    if(!media)throw new Error('التخزين المحلي غير متاح');
    const id='raf-font-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6);
    const row={family:id,name:safeName(file.name.replace(/\.(ttf|otf|woff2?)$/i,'')),language:language==='en'?'en':'ar',size:file.size};
    const face=new FontFace(id,buffer,{style:'normal',weight:'100 900'});await face.load();
    await media.put('font:'+id,file);const stored=await media.get('font:'+id);
    if(!stored||stored.size!==file.size)throw new Error('فشل التحقق من حفظ الخط');
    try{metadataWrite([...list(),row])}catch(error){await media.remove('font:'+id).catch(()=>{});throw error}
    document.fonts.add(face);loaded.set(id,face);
    window.dispatchEvent(new CustomEvent('raf-fonts-updated'));return row;
  }
  async function remove(id){
    const rows=list();if(!rows.some(row=>row.family===id))return;
    await media?.remove('font:'+id);
    metadataWrite(rows.filter(row=>row.family!==id));
    const face=loaded.get(id);if(face){document.fonts.delete(face);loaded.delete(id)}
    window.dispatchEvent(new CustomEvent('raf-fonts-updated'));
  }
  async function loadAll(){
    const rows=list(),active=new Set(rows.map(row=>row.family));
    for(const [family,face] of loaded){if(!active.has(family)){document.fonts.delete(face);loaded.delete(family)}}
    const results=await Promise.allSettled(rows.map(apply));
    return{rows,failed:rows.filter((_,i)=>results[i].status==='rejected')};
  }
  // Admin and customer pages share the same site origin, but live in separate tabs.
  // Storage events update an already-open Gift Card designer when a font changes.
  window.addEventListener('storage',event=>{
    if(event.key!==key)return;
    loadAll().catch(()=>{}).finally(()=>window.dispatchEvent(new CustomEvent('raf-fonts-updated')));
  });
  window.RAF_CUSTOM_FONTS={list,upload,remove,loadAll,apply};
  document.addEventListener('DOMContentLoaded',()=>{loadAll().catch(()=>{})},{once:true});
})();
