/* 148 admin control. Loads the saved season setting into the card; saves only when the owner presses save. */
(function(){
  'use strict';
  var $=function(i){return document.getElementById(i)};
  if(!$('rafSeasonCard'))return;
  function get(k,key){return (k||[]).filter(function(s){return s.key===key})[0]||{}}
  function fill(s){
    $('rafSeasonEnabled').checked=s.enabled===true;$('rafSeasonManual').value=s.manual||'';
    var r=get(s.seasons,'ramadan'),w=get(s.seasons,'winter');
    $('rafSeasonRamadanFrom').value=r.from||'';$('rafSeasonRamadanTo').value=r.to||'';
    $('rafSeasonWelcomeRamadan').value=(s.welcome||{}).ramadan||'';$('rafSeasonWelcomeWinter').value=(s.welcome||{}).winter||'';
    $('rafSeasonWinterFrom').value=w.from||'';$('rafSeasonWinterTo').value=w.to||'';
  }
  fetch('/api/b/season').then(function(r){return r.json()}).then(function(d){if(d&&d.season)fill(d.season)}).catch(function(){});
  $('rafSeasonSave').addEventListener('click',function(){
    var out=$('rafSeasonStatus');out.textContent='جاري الحفظ...';
    var body={welcome:{ramadan:$('rafSeasonWelcomeRamadan').value,winter:$('rafSeasonWelcomeWinter').value},enabled:$('rafSeasonEnabled').checked,manual:$('rafSeasonManual').value,seasons:[
      {key:'ramadan',from:$('rafSeasonRamadanFrom').value,to:$('rafSeasonRamadanTo').value},
      {key:'winter',from:$('rafSeasonWinterFrom').value,to:$('rafSeasonWinterTo').value}]};
    fetch('/api/b/season',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){return r.json().then(function(d){return[r.status,d]})})
      .then(function(x){if(x[1]&&x[1].ok){fill(x[1].season);out.textContent='اتحفظ. التغيير يظهر للزوار خلال نصف دقيقة.'}else out.textContent=x[0]===401?'لازم تسجل دخول المالك.':'ما اتحفظش.'})
      .catch(function(){out.textContent='ما اتحفظش.'});
  });
})();
