/* Patch 101 — actual non-blocking scene choreography, no sprite-sheet dependency. */
(()=>{'use strict';
const core=window.RAF_MOTION_CORE;if(!core)return;
const read=()=>{try{return core.validate(JSON.parse(localStorage.getItem(core.storageKey(window.RAF_TEST_MODE))||'{}'))}catch(_){return core.validate({})}};
const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.visibilityState==='hidden';
let stage=null,busy=false,token=0;
const catalog=new Map(core.SCENES.map(x=>[x.id,x]));
const symbols={coffee:'☕',gift:'🎁',book:'📖',books:'📚',cart:'🛒',heart:'♥',music:'♫',ruler:'📏',paint:'🖌',star:'✦',voucher:'▤',box:'📦',party:'✴',paper:'▤','rope-trash':'📕','gift-handoff':'🎁','sticker-spin':'◈',trade:'📘','paper-crumple':'▧','paper-tear':'▤','paper-flip':'▤','cart-return':'📖'};
function actorSource(){const config=read();try{const names=JSON.parse(localStorage.getItem('el3rab-v2-virtual-mascots')||'[]');const choice=names.find(c=>c.id===config.character&&typeof c.image==='string');if(choice)return choice.image;}catch(_){}return '/assets/rafawy-mascot.png'}
function otherActor(){try{const people=JSON.parse(localStorage.getItem('el3rab-v2-virtual-mascots')||'[]');const first=people.find(x=>typeof x.image==='string'&&(x.image.startsWith('data:image/')||x.image.startsWith('/assets/')));if(first)return first.image}catch(_){}return '/assets/section-mascots/425891.png'}
function createStage(){if(stage?.isConnected)return stage;stage=document.createElement('div');stage.className='raf-scene-overlay';stage.setAttribute('aria-hidden','true');const raf=document.createElement('img');raf.className='raf-scene-main';raf.alt='';const friend=document.createElement('img');friend.className='raf-scene-friend';friend.alt='';const prop=document.createElement('div');prop.className='raf-scene-prop';const extra=document.createElement('div');extra.className='raf-scene-extra';const rope=document.createElement('div');rope.className='raf-scene-string';stage.append(raf,friend,prop,extra,rope);document.body.append(stage);return stage}
function getRect(target){const el=typeof target==='string'?document.querySelector(target):target;if(el?.getBoundingClientRect){const r=el.getBoundingClientRect();if(r.width&&r.height)return{x:r.left+r.width/2,y:r.top+r.height/2}}return{x:Math.max(90,innerWidth*.48),y:Math.max(120,innerHeight*.38)}}
function effectPosition(effect,target){const pos=getRect(target),x=Math.min(innerWidth-85,Math.max(82,pos.x)),y=Math.min(innerHeight-110,Math.max(88,pos.y));return{x,y}}
function finish(local){if(token!==local)return;stage?.classList.remove('playing');busy=false;}
function play(id,target){const item=catalog.get(id),config=read();if(!item||!config.enabled||!config.scenesEnabled||config.sceneIds[id]===false||reduce())return false;
 if(busy){token++;stage?.getAnimations?.({subtree:true}).forEach(a=>a.cancel());}
 const local=++token;busy=true;const view=createStage(),main=view.querySelector('.raf-scene-main'),friend=view.querySelector('.raf-scene-friend'),prop=view.querySelector('.raf-scene-prop'),extra=view.querySelector('.raf-scene-extra'),rope=view.querySelector('.raf-scene-string');const pos=effectPosition(item.effect,target);view.dataset.effect=item.effect;view.classList.add('playing');
 main.src=actorSource();friend.src=otherActor();friend.hidden=!['gift-handoff','trade'].includes(item.effect);prop.textContent=symbols[item.effect]||'✦';extra.replaceChildren();extra.textContent='';rope.hidden=!['rope-trash','cart-return'].includes(item.effect);
 const originX=Math.max(8,Math.min(innerWidth-80,pos.x-125)),originY=Math.max(30,Math.min(innerHeight-100,pos.y-100));
 main.style.left=originX+'px';main.style.top=originY+'px';prop.style.left=pos.x+'px';prop.style.top=pos.y+'px';friend.style.left=Math.min(innerWidth-76,pos.x+98)+'px';friend.style.top=(pos.y-36)+'px';rope.style.left=(originX+52)+'px';rope.style.top=(originY+35)+'px';
 const duration=Math.round(2550*70/config.speed);
 const a=(el,frames,opts={})=>el.animate(frames,{duration,fill:'both',easing:'ease-in-out',...opts});
 const normal=[{transform:'translate(0,28px) scale(.85)',opacity:0},{transform:'translate(60px,-12px) scale(1)',opacity:1,offset:.25},{transform:'translate(90px,-26px) scale(1.02)',offset:.65},{transform:'translate(125px,-12px) scale(.9)',opacity:1,offset:.85},{transform:'translate(145px,-42px) scale(.8)',opacity:0}];
 a(main,normal);
 a(prop,[{transform:'translate(-40px,0) scale(.6)',opacity:0},{transform:'translate(-5px,-30px) rotate(-14deg) scale(1)',opacity:1,offset:.28},{transform:'translate(35px,-48px) rotate(12deg)',offset:.68},{transform:'translate(72px,-40px) scale(.2) rotate(50deg)',opacity:0}]);
 if(item.effect==='coffee'){
  prop.textContent='☕';a(prop,[{transform:'scale(.8)',opacity:0},{transform:'translate(-15px,-14px) scale(1)',opacity:1,offset:.3},{transform:'translate(-22px,-33px) rotate(-22deg)',offset:.58},{transform:'translate(-20px,0px)',opacity:1,offset:.82},{opacity:0}]);
 }
 if(item.effect==='gift-handoff'||item.effect==='trade'){
  friend.hidden=false;a(friend,[{transform:'translate(60px,5px)',opacity:0},{transform:'translate(0,0)',opacity:1,offset:.25},{transform:'translate(-12px,-8px)',opacity:1,offset:.7},{transform:'translate(15px,10px)',opacity:0}]);
  if(item.effect==='trade'){prop.textContent='📕';extra.textContent='📗';extra.style.left=(pos.x+82)+'px';extra.style.top=(pos.y-6)+'px';a(extra,[{opacity:0,transform:'translate(0,5px)'},{opacity:1,transform:'translate(-50px,-40px)',offset:.58},{opacity:0,transform:'translate(-125px,-4px)'}]);}
 }
 if(item.effect==='sticker-spin'){
  prop.textContent='⭐';for(let i=0;i<5;i++){const st=document.createElement('span');st.className='raf-scene-sticker';st.textContent=['♥','★','◆','✿','✦'][i];st.style.left=pos.x+'px';st.style.top=pos.y+'px';extra.append(st);a(st,[{transform:`rotate(${i*72}deg) translateX(7px) scale(.3)`,opacity:0},{transform:`rotate(${i*72+240}deg) translateX(65px) scale(1.4)`,opacity:1,offset:.5},{transform:`rotate(${i*72+600}deg) translateX(15px) scale(.1)`,opacity:0}],{duration:duration*.9});}
 }
 if(item.effect==='cart-return'){
  prop.textContent='📖';extra.textContent='🛒';extra.style.left=Math.max(5,pos.x-52)+'px';extra.style.top=(pos.y+5)+'px';rope.hidden=false;rope.style.width='120px';a(rope,[{transform:'scaleX(.2)',opacity:0},{transform:'rotate(-8deg) scaleX(1)',opacity:1,offset:.4},{transform:'rotate(8deg) scaleX(.8)',opacity:1,offset:.7},{opacity:0}]);a(prop,[{transform:'translate(0,0) scale(.3)',opacity:0},{transform:'translate(-10px,-20px) scale(1)',opacity:1,offset:.28},{transform:'translate(-65px,-25px) rotate(-15deg)',opacity:1,offset:.64},{transform:'translate(-155px,-10px) rotate(-30deg) scale(.65)',opacity:0}]);
 }
 if(item.effect==='rope-trash'){
  prop.textContent='📕';extra.textContent='🗑️';extra.style.left=(Math.min(innerWidth-75,pos.x+124))+'px';extra.style.top=(pos.y+35)+'px';rope.hidden=false;rope.style.width='135px';a(rope,[{transform:'rotate(0deg) scaleX(.1)',opacity:0},{transform:'rotate(-7deg) scaleX(1)',opacity:1,offset:.35},{transform:'rotate(13deg) scaleX(.9)',offset:.7},{opacity:0}]);a(prop,[{transform:'translate(70px,-5px)',opacity:1},{transform:'translate(5px,-28px) rotate(-25deg)',offset:.35},{transform:'translate(45px,-28px) rotate(18deg)',offset:.65},{transform:'translate(122px,45px) rotate(180deg) scale(.1)',opacity:0}]);
 }
 if(item.effect.startsWith('paper-')){
  prop.textContent='▤';if(item.effect==='paper-crumple'){
   extra.textContent='🗑️';extra.style.left=Math.min(innerWidth-70,pos.x+112)+'px';extra.style.top=pos.y+'px';a(prop,[{transform:'scale(1) rotate(0)'},{transform:'scale(.4) rotate(170deg) skew(25deg)',offset:.52},{transform:'translate(120px,48px) scale(.04) rotate(420deg)',opacity:0}]);
  }else if(item.effect==='paper-tear'){prop.textContent='▤';for(let i=0;i<7;i++){const piece=document.createElement('span');piece.className='raf-paper-piece';piece.textContent='▦';piece.style.left=pos.x+'px';piece.style.top=pos.y+'px';extra.append(piece);a(piece,[{transform:'scale(0)',opacity:0},{transform:'scale(.6)',opacity:1,offset:.48},{transform:`translate(${(i-3)*19}px,${35+(i%3)*23}px) rotate(${i*31}deg) scale(.3)`,opacity:0}]);}a(prop,[{transform:'scale(1)'},{transform:'scale(.85) rotate(-15deg)',offset:.4},{transform:'scale(0)',opacity:0}]);
  }else{a(prop,[{transform:'perspective(260px) rotateY(0)',opacity:1},{transform:'perspective(260px) rotateY(-160deg)',opacity:1,offset:.66},{transform:'perspective(260px) rotateY(-180deg)',opacity:0}]);}
 }
 setTimeout(()=>finish(local),duration+160);return true;
}
function trigger(triggerId,target){const scenes=core.SCENES.filter(s=>s.trigger===triggerId);for(const scene of scenes){if(play(scene.id,target))return true}return false}
function init(){document.addEventListener('raf:motion-event',e=>{if(e.detail?.id)play(e.detail.id,e.detail.target||e.target);else if(e.detail?.trigger)trigger(e.detail.trigger,e.detail.target||e.target)});
 document.addEventListener('raf:note-action',e=>{const m={flip:'note-flip',crumple:'note-trash',tear:'note-tear',publish:'note-publish'};if(m[e.detail?.action])trigger(m[e.detail.action],e.detail.target||document.getElementById('rafNotesOpen'))});
 document.addEventListener('click',e=>{const el=e.target.closest('[data-preview-scene]');if(el)play(el.dataset.previewScene,el)});
 document.addEventListener('visibilitychange',()=>{if(reduce()){token++;stage?.getAnimations?.({subtree:true}).forEach(a=>a.cancel());stage?.classList.remove('playing');busy=false}});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.RAF_MOTION_SCENES={play,trigger,catalog:core.SCENES};
})();
