/* 148: seasonal theme, admin-controlled. Disabled by default: with enabled:false nothing on the page changes.
   No dates are invented here - the owner (or admin) sets from/to per season, or switches manually. */
(function(){
  'use strict';
  var CONFIG={
    enabled:false,            /* master switch: owner turns this on when he wants seasons */
    manual:'',                /* 'ramadan' | 'winter' | '' - wins over the dates when set */
    seasons:[
      {key:'ramadan', from:'', to:''},   /* YYYY-MM-DD, owner fills when he knows the dates */
      {key:'winter',  from:'', to:''}
    ]
  };
  function todayKey(){
    var d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function active(){
    if(!CONFIG.enabled)return '';
    if(CONFIG.manual)return CONFIG.manual;
    var t=todayKey();
    for(var i=0;i<CONFIG.seasons.length;i++){
      var s=CONFIG.seasons[i];
      if(s.from&&s.to&&t>=s.from&&t<=s.to)return s.key;
    }
    return '';
  }
  function apply(){
    var key=active();
    if(key)document.body.setAttribute('data-season',key);
    else document.body.removeAttribute('data-season');
    return key;
  }
  window.RAF_SEASONS={
    config:CONFIG,
    refresh:apply,
    set:function(key){CONFIG.manual=key||'';return apply();},
    enable:function(on){CONFIG.enabled=!!on;return apply();}
  };
  function welcome(){
    var key=active(),t=key&&CONFIG.welcome&&CONFIG.welcome[key];
    if(!t)return;
    try{if(sessionStorage.getItem('raf-welcome-'+key))return;sessionStorage.setItem('raf-welcome-'+key,'1')}catch(_){}
    if(document.getElementById('rafSeasonWelcome'))return;
    var b=document.createElement('div');b.id='rafSeasonWelcome';b.setAttribute('role','status');
    var img=document.createElement('img');img.src='/assets/rafawy-mascot.png';img.alt='';
    var p=document.createElement('p');p.textContent=t;
    var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','إغلاق');x.textContent='×';
    x.addEventListener('click',function(){b.remove()});
    b.appendChild(img);b.appendChild(p);b.appendChild(x);document.body.appendChild(b);
    setTimeout(function(){if(b.parentNode)b.remove()},14000);
  }
  function load(){
    fetch('/api/b/season').then(function(r){return r.ok?r.json():null}).then(function(d){
      if(d&&d.ok&&d.season){CONFIG.enabled=d.season.enabled===true;CONFIG.manual=d.season.manual||'';if(Array.isArray(d.season.seasons))CONFIG.seasons=d.season.seasons;CONFIG.welcome=d.season.welcome||{};apply();welcome();}
    }).catch(function(){});
  }
  function start(){apply();load();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
