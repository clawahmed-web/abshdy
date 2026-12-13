/* Patch 201 — بند 06: القمر بمرحلته الحقيقية والخسوف، ولمعان النجوم.
   المرحلة بتتحسب من تاريخ فلكي مرجعي (قمر جديد 2000-01-06 18:14 UTC) على دورة 29.530588853 يوم.
   مواعيد الخسوف من كتالوج ناسا (GSFC) للخسوف القمري 2026–2028. */
(function(){
  'use strict';
  var RAD=Math.PI/180;
  function sinDeg(x){return Math.sin(x*RAD)}
  function norm360(x){return ((x%360)+360)%360}
  function julianDay(date){return date.getTime()/86400000+2440587.5}
  // Meeus (truncated): خط طول الشمس والقمر، والاستطالة بينهما -> نسبة الإضاءة والاتجاه.
  function sunLongitude(jd){
    var T=(jd-2451545)/36525;
    var L0=280.46646+36000.76983*T+0.0003032*T*T;
    var M=357.52911+35999.05029*T-0.0001537*T*T;
    var C=(1.914602-0.004817*T-0.000014*T*T)*sinDeg(M)+(0.019993-0.000101*T)*sinDeg(2*M)+0.000289*sinDeg(3*M);
    return norm360(L0+C);
  }
  function moonLongitude(jd){
    var T=(jd-2451545)/36525;
    var Lp=218.3164477+481267.88123421*T-0.0015786*T*T;
    var D=297.8501921+445267.1114034*T-0.0018819*T*T;
    var M=357.5291092+35999.0502909*T-0.0001536*T*T;
    var Mp=134.9633964+477198.8675055*T+0.0087414*T*T;
    var F=93.2720950+483202.0175233*T-0.0036539*T*T;
    return norm360(Lp+6.289*sinDeg(Mp)+1.274*sinDeg(2*D-Mp)+0.658*sinDeg(2*D)+0.214*sinDeg(2*Mp)-0.186*sinDeg(M)-0.114*sinDeg(2*F));
  }
  function phase(date){
    var jd=julianDay(date);
    var elongation=norm360(moonLongitude(jd)-sunLongitude(jd));
    var illumination=(1-Math.cos(elongation*RAD))/2;
    return {fraction:elongation/360,illumination:Math.max(0,Math.min(1,illumination)),waxing:elongation<180};
  }
  // كتالوج ناسا (GSFC) — لحظة ذروة الخسوف بتوقيت UT ونوعه ومدته بالساعات.
  var ECLIPSES=[
    {t:'2026-03-03T11:34:52Z',type:'total',hours:3.45},
    {t:'2026-08-28T04:14:04Z',type:'partial',hours:3.30},
    {t:'2027-02-20T23:14:06Z',type:'penumbral',hours:4.00},
    {t:'2027-07-18T16:04:09Z',type:'penumbral',hours:4.00},
    {t:'2027-08-17T07:14:59Z',type:'penumbral',hours:4.00},
    {t:'2028-01-12T04:14:13Z',type:'partial',hours:0.93},
    {t:'2028-07-06T18:20:57Z',type:'partial',hours:2.35},
    {t:'2028-12-31T16:53:15Z',type:'total',hours:3.48}
  ].map(function(e){return {time:Date.parse(e.t),type:e.type,hours:e.hours}});
  function eclipseNow(date){
    var now=date.getTime();
    for(var i=0;i<ECLIPSES.length;i++){
      var row=ECLIPSES[i],half=row.hours*3600000/2;
      if(now>=row.time-half&&now<=row.time+half)return row;
    }
    return null;
  }
  function apply(){
    var moon=document.querySelector('.weather-moon');
    if(!moon)return;
    var now=new Date();
    var p=phase(now);
    moon.style.setProperty('--moon-illum',p.illumination.toFixed(3));
    moon.style.setProperty('--moon-dir',p.waxing?'1':'-1');
    moon.setAttribute('data-moon-phase',p.illumination>0.97?'full':p.illumination<0.03?'new':p.waxing?'waxing':'waning');
    moon.setAttribute('title','القمر '+Math.round(p.illumination*100)+'% '+(p.waxing?'متزايد':'متناقص'));
    var eclipse=eclipseNow(now);
    if(eclipse){
      moon.classList.add('is-eclipse');
      moon.setAttribute('data-eclipse-type',eclipse.type);
      moon.setAttribute('title','خسوف قمري '+(eclipse.type==='total'?'كلي':eclipse.type==='partial'?'جزئي':'شبه ظل'));
    }else{
      moon.classList.remove('is-eclipse');
      moon.removeAttribute('data-eclipse-type');
    }
  }
  function twinkleLayer(){
    if(document.querySelector('.raf-twinkle-layer'))return;
    var layer=document.createElement('div');
    layer.className='raf-twinkle-layer';
    layer.setAttribute('aria-hidden','true');
    document.body.appendChild(layer);
  }
  function mount(){
    var start=function(){twinkleLayer();apply();setInterval(apply,600000)};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  }
  window.RAF_SKY={phase:phase,eclipseNow:eclipseNow,refresh:apply};
  mount();
})();
