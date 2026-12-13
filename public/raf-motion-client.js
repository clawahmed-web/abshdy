/* Motion Studio + adaptive search escape; uses existing mascot art, no sprite sheet. */
(()=>{'use strict';
const core=window.RAF_MOTION_CORE;if(!core)return;
const $=s=>document.querySelector(s);let config,rafId=0,searchTimer=0,finishTimer=0,animationSerial=0,lastSignature='';
function read(){try{return core.validate(JSON.parse(localStorage.getItem(core.storageKey(window.RAF_TEST_MODE))||'{}'))}catch(_){return core.validate({})}}
config=read();
document.addEventListener('raf:phone-scroll-start',cancelSearch);
const reduce=()=>document.documentElement.classList.contains('raf-phone-scrolling')||matchMedia('(prefers-reduced-motion: reduce)').matches||document.visibilityState==='hidden';
const layer=document.createElement('div');layer.id='rafMotionLayer';layer.className='raf-motion-layer';layer.setAttribute('aria-hidden','true');
const tether=document.createElementNS('http://www.w3.org/2000/svg','svg');tether.setAttribute('viewBox','0 0 100 100');tether.setAttribute('preserveAspectRatio','none');tether.classList.add('raf-motion-rope');
const cord=document.createElementNS('http://www.w3.org/2000/svg','path');cord.setAttribute('fill','none');cord.setAttribute('stroke','#9b6743');cord.setAttribute('stroke-width','2.5');cord.setAttribute('stroke-linecap','round');tether.appendChild(cord);
const actor=document.createElement('img');actor.className='raf-motion-character';actor.src='/assets/rafawy-mascot.png';actor.alt='';layer.append(tether,actor);
function layerInit(){if(!layer.isConnected)document.body.append(layer)}
function avatarImage(){const src=$('.site-header .search-box .raf-search-image')?.getAttribute('src');return src&&src.startsWith('/')?src:'/assets/rafawy-mascot.png';}
function anchor(){const img=$('.site-header .search-box .raf-search-image')||$('.site-header .search-box');if(!img)return{x:40,y:50};const r=img.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};}
function render(pos,start,rope){actor.style.transform=`translate3d(${Math.round(pos.x-23)}px,${Math.round(pos.y-23)}px,0)`;tether.style.display=rope?'block':'none';if(rope){tether.setAttribute('viewBox',`0 0 ${innerWidth} ${innerHeight}`);cord.setAttribute('d',`M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${((start.x+pos.x)/2).toFixed(1)} ${(Math.max(start.y,pos.y)+12).toFixed(1)} ${pos.x.toFixed(1)} ${pos.y.toFixed(1)}`)}}
function cancel(){animationSerial++;cancelAnimationFrame(rafId);clearTimeout(finishTimer);layer.classList.remove('raf-motion-visible');rafId=0;finishTimer=0;}
function cancelSearch(){clearTimeout(searchTimer);searchTimer=0;cancel();}
function animate(stops,{src,rope=false,speed=config.speed,jump=config.jump,actions=[],onFinish}={}){
 cancel();if(!config.enabled||reduce()||!Array.isArray(stops)||stops.length<2)return;
 const serial=animationSerial;
 layerInit();actor.src=src||'/assets/rafawy-mascot.png';const start=stops[0];layer.classList.add('raf-motion-visible');render(start,start,rope);let leg=0,last=0;
 function frame(now){if(serial!==animationSerial)return;if(!layer.isConnected||reduce()||!config.enabled){cancel();return}if(!last)last=now;const a=stops[leg],b=stops[leg+1];if(!b){layer.classList.remove('raf-motion-visible');onFinish?.();return}
 const action=actions[leg+1]||'jump';const distance=Math.hypot(b.x-a.x,b.y-a.y);const duration=action==='pause'?700:Math.max(220,Math.min(2700,distance/Math.max(20,speed)*1000*(action==='run'?.6:1)));
 const p=Math.min(1,(now-last)/duration);render(core.interpolate(a,b,p,action,jump),start,rope);
 if(p>=1){leg++;last=now;if(leg>=stops.length-1){finishTimer=setTimeout(()=>{if(serial!==animationSerial)return;layer.classList.remove('raf-motion-visible');finishTimer=0;onFinish?.()},380);return}}
 rafId=requestAnimationFrame(frame)}rafId=requestAnimationFrame(frame);
}
function nodes(){return Array.from(document.querySelectorAll('#catalogGrid .book-card')).filter(el=>el.getBoundingClientRect().width>2)}
function searchFlight(){const inp=$('#siteSearch');if(!inp||!inp.value.trim()){lastSignature='';cancelSearch();return}config=read();if(!config.searchEnabled||!config.enabled||!config.scenesEnabled||config.sceneIds.s01===false||reduce()){cancel();return}
 const resultNodes=nodes(),signature=inp.value.trim().toLowerCase()+'|'+resultNodes.map(el=>el.dataset.book||el.textContent.slice(0,50)).join(';')+'|'+resultNodes.slice(0,8).map(el=>Math.round(el.getBoundingClientRect().top/80)).join(',')+'|'+innerWidth; if(lastSignature===signature)return;lastSignature=signature;const stops=core.searchStops(resultNodes.map(el=>el.getBoundingClientRect()),{width:innerWidth,height:innerHeight},config.searchMaxStops);
 const here=anchor(),kind=core.classify(resultNodes.length);const target=stops.length?stops:(kind==='none'?[{x:Math.max(45,Math.min(innerWidth-45,here.x+60)),y:Math.min(innerHeight-70,here.y+100)}]:[]);
 if(!target.length)return;const path=[here,...target,here];actor.dataset.resultCount=String(resultNodes.length);actor.dataset.searchState=kind;
 animate(path,{src:avatarImage(),rope:config.rope,actions:path.map((_,i)=>i?'jump':'walk')});
}
function scheduleSearch(){if(matchMedia('(max-width:640px)').matches){cancelSearch();return}clearTimeout(searchTimer);searchTimer=setTimeout(()=>{searchTimer=0;requestAnimationFrame(()=>requestAnimationFrame(searchFlight))},190)}
function trackFlight(){if(!config.enabled||reduce()||new URLSearchParams(location.search).has('motion-preview'))return;const page=new URLSearchParams(location.search).get('page')||'home',track=config.tracks.find(t=>t.page===page&&t.autoPlay&&t.trigger==='page');if(!track)return;
 const pts=track.points.map(p=>({x:p.x*innerWidth,y:p.y*innerHeight})),characters=virtualCharacters(),name=track.character;const picture=name==='rafawy'?'/assets/rafawy-mascot.png':characters.find(v=>v.id===name)?.image||'/assets/rafawy-mascot.png';
 animate(pts,{src:picture,rope:false,actions:track.points.map(p=>p.action)});
}
function virtualCharacters(){try{return JSON.parse(localStorage.getItem('el3rab-v2-virtual-mascots')||'[]')}catch(_){return[]}}
function start(){if(new URLSearchParams(location.search).has('motion-preview'))return;layerInit();const search=$('#siteSearch'),button=$('.site-header .search-box');
 if(button&&!matchMedia('(max-width:640px)').matches&&!button.querySelector('.raf-search-image')){const picture=document.createElement('img');picture.className='raf-search-image';picture.src='/assets/rafawy-mascot.png';picture.alt='';picture.title='رفاوي — البحث';button.insertBefore(picture,button.firstChild);button.classList.add('raf-search-with-mascot');}
 
 if(button&&search){button.addEventListener('click',event=>{if(event.target!==search){search.focus();button.classList.add('open')}});search.addEventListener('input',()=>{scheduleSearch()});search.addEventListener('search',scheduleSearch);
 search.addEventListener('blur',()=>{if(!search.value.trim()){button.classList.remove('open');cancelSearch()}});
 const observerTarget=$('#catalogGrid');if(observerTarget){const obs=new MutationObserver(()=>{if(search.value.trim())scheduleSearch()});obs.observe(observerTarget,{childList:true});}
 }
 document.addEventListener('raf:motion-preview',event=>{const path=event.detail?.points||[];if(path.length>=2)animate(path.map(p=>({x:p.x*innerWidth,y:p.y*innerHeight})),{actions:path.map(p=>p.action)})});
 window.addEventListener('resize',()=>{cancel();if(search?.value.trim())scheduleSearch()}, {passive:true});
 window.addEventListener('scroll',()=>{if(search?.value.trim())scheduleSearch()}, {passive:true});
 document.addEventListener('visibilitychange',()=>{if(reduce())cancelSearch()});
 document.addEventListener('raf:motion-event',e=>{const trigger=e.detail?.trigger||({'s02':'cart','s22':'cart','s23':'gift-order','s24':'sticker-order','s25':'trade'}[e.detail?.id]);if(!trigger)return;config=read();const page=new URLSearchParams(location.search).get('page')||'home';const match=config.tracks.find(t=>t.autoPlay&&t.trigger===trigger&&(t.page===page||t.page==='home'));if(!match)return;const people=virtualCharacters(),photo=match.character==='rafawy'?'/assets/rafawy-mascot.png':people.find(x=>x.id===match.character)?.image||'/assets/rafawy-mascot.png';animate(match.points.map(p=>({x:p.x*innerWidth,y:p.y*innerHeight})),{src:photo,actions:match.points.map(p=>p.action)});});
 window.addEventListener('storage',e=>{if(e.key===core.storageKey(window.RAF_TEST_MODE)){config=read();lastSignature='';cancelSearch();}});
 window.addEventListener('raf:motion-config-changed',()=>{config=read();lastSignature='';cancel()});
 if(search?.value.trim())scheduleSearch();else setTimeout(trackFlight,1000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 window.RAF_MOTION_CLIENT={cancel,searchFlight,trackFlight};
})();
