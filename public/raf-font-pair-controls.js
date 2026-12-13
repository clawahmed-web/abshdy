/* Task 43: paired Arabic / English font pickers; the legacy select remains as a compatible bridge. */
(()=>{
  'use strict';
  const elements = ['siteHeadingFont','siteBodyFont','newSectionFont','rafSectionFont','rafGiftFontSelect','rafBannerFontAdmin','rafBannerFontCustomer'];
  const state = new WeakMap();
  function language(){return String(document.documentElement.lang||'ar').toLowerCase().startsWith('en')?'en':'ar'}
  function catalog(){return window.RAF_FONT_CATALOG}
  function valid(value,lang){return catalog()?.resolve(value)?.language===lang}
  function initial(select,lang){
    const value=String(select.value||'');
    if(valid(value,lang))return value;
    if(lang==='ar'){if(value==='inherit')return 'inherit';if(/^ar[-:]|^raf-ar-/.test(value)){option(select,value,value);return value}return 'raf-ar-2'} // Cairo
    if(valid(value,'en'))return value;
    if(value==='inherit')return 'inherit';
    if(value&&!/^raf-ar-|^raf-en-/.test(value)&&value.length<90){option(select,value,value);return value}
    return 'raf-en-0'; // Roboto
  }
  function option(select,value,label){const node=document.createElement('option');node.value=value;node.textContent=label;select.append(node)}
  function makeChoices(select,lang){
    option(select,'inherit',lang==='ar'?'خط الموقع الافتراضي':'Site default');
    for(const item of catalog()?.[lang==='ar'?'arabic':'english']||[])option(select,item.id,item.label);
  }
  function sync(id){
    const original=typeof id==='string'?document.getElementById(id):id;
    const box=state.get(original);if(!box)return;
    const active=box[language()];
    if(active){original.value=active.value;if(original.value!==active.value){const family=catalog()?.resolve(active.value)?.family||active.value;option(original,active.value,family);original.value=active.value}}
  }
  function set(id,values={}){
    const original=typeof id==='string'?document.getElementById(id):id;
    if(!original)return;
    const box=state.get(original);if(!box)return;
    for(const lang of ['ar','en']){
      if(values[lang]==null)continue;
      let value=String(values[lang]||'inherit');
      if(![...box[lang].options].some(item=>item.value===value)){if(value.length<90&&/^[-\w .:]+$/.test(value))option(box[lang],value,value);else value=initial(original,lang)}
      box[lang].value=value;
    }
    sync(original);
  }
  function get(id){const original=typeof id==='string'?document.getElementById(id):id,box=state.get(original);return box?{ar:box.ar.value,en:box.en.value}:{ar:original?.value||'inherit',en:original?.value||'inherit'}}
  function scan(){
    for(const id of elements){
      const original=document.getElementById(id);
      if(!original||state.has(original)||!original.parentElement)continue;
      const parent=original.parentElement,host=document.createElement('span');host.className='raf-font-pair-control';
      const ar=document.createElement('select'),en=document.createElement('select');ar.setAttribute('aria-label','الخط العربي');en.setAttribute('aria-label','English font');
      makeChoices(ar,'ar');makeChoices(en,'en');
      const box={ar,en};state.set(original,box);
      for(const [lang,node,label] of [['ar',ar,'عربي'],['en',en,'English']]){
        const cell=document.createElement('span');cell.className='raf-font-pair-choice';const note=document.createElement('span');note.textContent=label;
        cell.append(note,node);host.append(cell);
        node.addEventListener('change',()=>{
          const row=catalog()?.resolve(node.value);if(row)catalog().ensure(row.id).catch(()=>{});
          sync(original);original.dispatchEvent(new Event('input',{bubbles:true}));original.dispatchEvent(new Event('change',{bubbles:true}));
        });
      }
      parent.insertBefore(host,original);
      original.classList.add('raf-font-pair-legacy');original.setAttribute('aria-hidden','true');original.tabIndex=-1;
      ar.value=initial(original,'ar');en.value=initial(original,'en');sync(original);
    }
  }
  window.RAF_FONT_PAIRS={get,set,scan,sync};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan,{once:true});else scan();
  window.addEventListener('raf-fonts-updated',scan);
  document.addEventListener('el3rab-language-change',()=>{for(const id of elements)sync(id)});
})();
