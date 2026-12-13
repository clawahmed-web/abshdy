(function(){'use strict';
/* 153: one short gift-box opening beat. Lighter on phones, skipped entirely when
   the device asks for reduced motion, and never blocks the page. */
var COLORS=['#e8c477','#f5e7c6','#9dc2a6','#c8963e','#d8e3f2'];
function light(){return window.matchMedia&&window.matchMedia('(max-width:600px)').matches}
function reduced(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches}
function play(){
  if(reduced()||document.querySelector('.raf-gift-open'))return false;
  var small=light(),count=small?8:16,dur=small?900:1400;
  var wrap=document.createElement('div');
  wrap.className='raf-gift-open';
  wrap.setAttribute('aria-hidden','true');
  var box=document.createElement('div');box.className='raf-gift-box';
  box.innerHTML='<div class="raf-gift-body"><div class="raf-gift-ribbon"></div></div><div class="raf-gift-lid"><div class="raf-gift-ribbon"></div></div>';
  wrap.appendChild(box);
  for(var i=0;i<count;i++){
    var c=document.createElement('i');
    c.className='raf-gift-confetti';
    var a=(Math.PI*2*i)/count, dist=small?70:120;
    c.style.background=COLORS[i%COLORS.length];
    c.style.setProperty('--dx',Math.round(Math.cos(a)*dist)+'px');
    c.style.setProperty('--dy',Math.round(Math.sin(a)*dist-40)+'px');
    c.style.setProperty('--rot',Math.round(180+Math.random()*360)+'deg');
    c.style.setProperty('--dur',(dur/1000).toFixed(2)+'s');
    c.style.animationDelay=Math.round(Math.random()*120)+'ms';
    box.appendChild(c);
  }
  document.body.appendChild(wrap);
  requestAnimationFrame(function(){wrap.classList.add('is-on')});
  setTimeout(function(){wrap.classList.remove('is-on');setTimeout(function(){wrap.remove()},220)},dur);
  return true;
}
window.rafGiftOpen=play;
document.addEventListener('change',function(ev){
  var t=ev.target;
  if(t&&t.id==='rafP112GiftWrap'&&t.checked)play();
},true);
})();
