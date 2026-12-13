/* 154: light 3D shelf feel with touch control, switched off automatically on weak devices
   and whenever the visitor asked for reduced motion. Only tilts; nothing moves or reloads. */
(function(){
  'use strict';
  var mq=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  function weakDevice(){
    var c=navigator.connection||{};
    if(c.saveData)return true;
    if(typeof navigator.deviceMemory==='number'&&navigator.deviceMemory<=2)return true;
    if(typeof navigator.hardwareConcurrency==='number'&&navigator.hardwareConcurrency<=4)return true;
    return false;
  }
  function flat(reason){
    document.documentElement.classList.add('raf-shelf-flat');
    document.documentElement.setAttribute('data-shelf3d','flat:'+reason);
  }
  function bind(grid){
    if(grid.dataset.rafShelf==='1')return;
    grid.dataset.rafShelf='1';
    grid.classList.add('raf-shelf-3d');
    var frame=null;
    function tilt(x){
      var r=grid.getBoundingClientRect();
      if(!r.width)return;
      var t=((x-r.left)/r.width-0.5)*8;
      if(frame)cancelAnimationFrame(frame);
      frame=requestAnimationFrame(function(){grid.style.setProperty('--raf-shelf-rot',t.toFixed(2)+'deg')});
    }
    grid.addEventListener('pointermove',function(e){
      if(e.pointerType==='mouse'&&e.buttons===0)return;
      tilt(e.clientX);
    },{passive:true});
    grid.addEventListener('pointerleave',function(){grid.style.setProperty('--raf-shelf-rot','0deg')},{passive:true});
    grid.addEventListener('touchstart',function(e){
      if(e.touches&&e.touches[0])tilt(e.touches[0].clientX);
    },{passive:true});
  }
  function run(){
    if(mq&&mq.matches){flat('reduced-motion');return;}
    if(weakDevice()){flat('weak-device');return;}
    document.documentElement.setAttribute('data-shelf3d','on');
    document.querySelectorAll('[id$="Grid"]').forEach(bind);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
  if(mq&&mq.addEventListener)mq.addEventListener('change',function(e){if(e.matches)flat('reduced-motion');});
  /* grids render after data loads, so re-check once the page settles */
  window.addEventListener('load',function(){setTimeout(run,2500)},{once:true});
})();
