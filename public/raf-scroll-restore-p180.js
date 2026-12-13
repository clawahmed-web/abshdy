/* Patch 180 — استعادة موضع السكرول بعد Refresh (بند 03)
   بيسجّل موضع السكرول لكل صفحة في نفس التاب، وبيرجّعه لما الصفحة تتعمل Refresh بس.
   التنقل العادي بين الصفحات ما بيتغيّرش. */
(function(){
  'use strict';
  var KEY='el3rab-v2-scroll-positions';
  var MAX=16;
  function pageKey(){
    try{
      var url=new URL(location.href);
      var params=[];
      url.searchParams.forEach(function(value,name){if(name!=='v')params.push(name+'='+value)});
      params.sort();
      return url.pathname+(params.length?'?'+params.join('&'):'');
    }catch(_){return location.pathname+location.search}
  }
  function read(){
    try{var raw=JSON.parse(sessionStorage.getItem(KEY)||'{}');return raw&&typeof raw==='object'?raw:{}}catch(_){return {}}
  }
  function write(map){try{sessionStorage.setItem(KEY,JSON.stringify(map))}catch(_){}}
  function remember(){
    var map=read();
    map[pageKey()]={y:Math.round(window.scrollY||0),at:Date.now()};
    var keys=Object.keys(map);
    if(keys.length>MAX){
      keys.sort(function(a,b){return (map[a]&&map[a].at||0)-(map[b]&&map[b].at||0)});
      keys.slice(0,keys.length-MAX).forEach(function(k){delete map[k]});
    }
    write(map);
  }
  var last=-1,timer=0;
  addEventListener('scroll',function(){
    var y=Math.round(window.scrollY||0);
    if(Math.abs(y-last)<4)return;
    last=y;clearTimeout(timer);timer=setTimeout(remember,200);
  },{passive:true});
  addEventListener('pagehide',remember);
  addEventListener('beforeunload',remember);

  var reload=false;
  try{var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];reload=!!nav&&nav.type==='reload'}catch(_){}
  if(!reload||location.hash)return;
  var record=read()[pageKey()];
  if(!record||!(record.y>0))return;
  try{history.scrollRestoration='manual'}catch(_){}
  var target=record.y,moved=false,done=false;
  addEventListener('wheel',function(){moved=true},{passive:true,once:true});
  addEventListener('touchmove',function(){moved=true},{passive:true,once:true});
  addEventListener('keydown',function(event){
    if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].indexOf(event.key)>=0)moved=true;
  });
  function attempt(){
    if(done||moved)return;
    var max=Math.max(0,(document.documentElement.scrollHeight||0)-innerHeight);
    var top=Math.min(target,max);
    window.scrollTo({top:top,behavior:'auto'});
    if(Math.abs((window.scrollY||0)-top)<4)done=true;
  }
  [0,120,320,700,1200,2000].forEach(function(ms){setTimeout(attempt,ms)});
})();
