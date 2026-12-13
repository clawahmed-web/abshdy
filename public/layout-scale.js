/* Patch 7. Shared local visual sizing for storefront, administration and God Mode. */
(function(){
  'use strict';
  var KEY='raf-global-layout-v1';
  var DEFAULT={size:115,fill:98};
  var state=Object.assign({},DEFAULT);
  function bounded(value,min,max,fallback,step){
    var n=Number(value);
    return Number.isFinite(n)?Math.max(min,Math.min(max,Math.round(n/(step||1))*(step||1))):fallback;
  }
  function load(){
    try{
      var raw=JSON.parse(localStorage.getItem(KEY)||'null');
      if(raw&&typeof raw==='object'){
        state.size=bounded(raw.size,100,135,DEFAULT.size,5);
        state.fill=bounded(raw.fill,90,100,DEFAULT.fill,1);
      }
    }catch(_){ /* Storage can be disabled; styles remain functional. */ }
  }
  function apply(){
    var root=document.documentElement;
    root.style.setProperty('--raf-ui-scale',String(state.size/100));
    root.style.setProperty('--raf-content-width',String(state.fill)+'vw');
  }
  function renderControls(){
    var size=document.getElementById('rafGlobalUiSize');
    var width=document.getElementById('rafGlobalUiWidth');
    if(!size||!width)return;
    var sizeText=document.getElementById('rafGlobalUiSizeValue');
    var widthText=document.getElementById('rafGlobalUiWidthValue');
    var preview=document.getElementById('rafGlobalUiPreview');
    var status=document.getElementById('rafGlobalUiStatus');
    size.value=String(state.size);
    width.value=String(state.fill);
    function refresh(){
      if(sizeText)sizeText.textContent=String(state.size)+'%';
      if(widthText)widthText.textContent=String(state.fill)+'%';
      if(preview)preview.style.width=String(state.fill)+'%';
      if(status)status.textContent='معاينة مباشرة — إعدادات العرض نفسها تُستخدم في صفحات العميل والإدارة.';
      apply();
    }
    function persist(){
      try{localStorage.setItem(KEY,JSON.stringify(state));
        if(status)status.textContent='تم حفظ حجم الواجهة على هذا المتصفح.';
      }catch(_){if(status)status.textContent='المعاينة اتغيرت لكن المتصفح منع حفظ الإعدادات.';}
    }
    size.addEventListener('input',function(){state.size=bounded(size.value,100,135,DEFAULT.size,5);refresh()});
    width.addEventListener('input',function(){state.fill=bounded(width.value,90,100,DEFAULT.fill,1);refresh()});
    size.addEventListener('change',persist);
    width.addEventListener('change',persist);
    var restore=document.getElementById('rafGlobalUiRestore');
    if(restore)restore.addEventListener('click',function(){state=Object.assign({},DEFAULT);size.value=state.size;width.value=state.fill;refresh();persist()});
    refresh();
  }
  load();apply();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderControls,{once:true});
  else renderControls();
  window.addEventListener('storage',function(event){if(event.key===KEY){load();apply();renderValuesOnly()}});
  function renderValuesOnly(){
    var size=document.getElementById('rafGlobalUiSize'),width=document.getElementById('rafGlobalUiWidth');
    if(size)size.value=state.size;
    if(width)width.value=state.fill;
    var sz=document.getElementById('rafGlobalUiSizeValue'),wi=document.getElementById('rafGlobalUiWidthValue');
    if(sz)sz.textContent=state.size+'%';
    if(wi)wi.textContent=state.fill+'%';
    var preview=document.getElementById('rafGlobalUiPreview');if(preview)preview.style.width=state.fill+'%';
  }
})();
