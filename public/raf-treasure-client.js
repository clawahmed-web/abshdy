/* Complete local TEST hunt flow. Cross-device prizes require server validation. */
(()=>{'use strict';const $=s=>document.querySelector(s),core=window.RAF_TREASURE_CORE;if(!core||!$('#treasureHomeSection')||new URLSearchParams(location.search).has('rafPlacementPreview'))return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;', '>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q=new URLSearchParams(location.search),demo=q.get('rafHuntDemo')==='1',trialMode=demo||q.get('rafTriggerHuntTest')==='1';const demoKey='raf-hunt-demo:'+String(q.get('run')||'default'),trialKey=demoKey+':progress';let demoStart=Number(sessionStorage.getItem(demoKey));if(demo&&!demoStart){demoStart=Date.now()+10000;sessionStorage.setItem(demoKey,String(demoStart))}
let trial=null;try{trial=JSON.parse(sessionStorage.getItem(trialKey)||'null')}catch{}const saveTrial=()=>sessionStorage.setItem(trialKey,JSON.stringify(trial));const mascots=()=>demo?[{id:'rafawi-demo',name:'رفاوي',image:'/assets/rafawy-mascot.png'}]:core.read(core.K.virtual),session=()=>trialMode?'raf-test-only':localStorage.getItem('el3rab-v2-customer-session'),format=ms=>{const seconds=Math.max(0,Math.floor(ms/1000)),h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;return(h?h+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')};
const home=$('#treasureHomeSection');let selected=null,oldMarkup='',oldKey='',flashAt=0,dragging=false,positionRestores=[];
const float=document.createElement('aside');float.id='rafTreasureClock';float.className='raf-treasure-clock';float.hidden=true;float.innerHTML='<div id="rafTreasureDrag" class="raf-treasure-clock-handle" role="button" tabindex="0" title="اسحب المؤقت لأي مكان">⠿ <span>وقت البحث</span></div><strong id="rafTreasureRemaining">15:00</strong><small id="rafTreasureElapsed">الستوب ووتش: 00:00</small><small id="rafTreasureFound"></small><div class="raf-treasure-clock-size"><button type="button" data-raf-clock-size="-1" aria-label="تصغير المؤقت">−</button><span>حجم المؤقت</span><button type="button" data-raf-clock-size="1" aria-label="تكبير المؤقت">+</button></div>';document.body.appendChild(float);
const sprites=document.createElement('div');sprites.id='rafTreasureSprites';document.body.appendChild(sprites);
const win=document.createElement('div');win.id='rafTreasureWin';win.className='raf-treasure-win';win.hidden=true;document.body.appendChild(win);
const pos=core.read('el3rab-v2-treasure-clock-position',null);if(pos&&typeof pos.x==='number'){float.style.left=pos.x+'px';float.style.top=pos.y+'px';float.style.right='auto';}
const initialClockSize=core.read('el3rab-v2-treasure-clock-width',175);float.style.width=Math.max(120,Math.min(320,Number(initialClockSize)||175))+'px';
function chosen(){if(demo)return{id:'rafawi-demo',name:'اختبار البحث عن رفاوي · بلا جوائز',enabled:true,showHome:true,startsAt:new Date(demoStart).toISOString(),endsAt:new Date(demoStart+3600000).toISOString(),count:1,attemptMinutes:2,bonusSeconds:10,maxWinners:999,mascots:[{id:'rafawi-demo',page:'home',anchorId:'intro',x:80,y:65,size:50,opacity:.6,layer:10,...core.read('raf-hunt-demo-placement',{})}]};const rows=core.read(core.K.campaigns);if(trialMode){const original=rows.find(c=>c.id===q.get('campaignId'))||rows[rows.length-1];if(!original)return null;return{...original,enabled:true,showHome:true,startsAt:new Date(Date.now()-86400000).toISOString(),endsAt:new Date(Date.now()+86400000).toISOString(),maxWinners:Number.MAX_SAFE_INTEGER}}return rows.filter(c=>c.enabled&&c.showHome!==false).sort((a,b)=>String(b.id).localeCompare(String(a.id)))[0]||null}
function trialStatus(c){if(!trial)return{status:Date.now()<Date.parse(c.startsAt)?'upcoming':'active',attempt:null,found:0,remainingMs:0,elapsedMs:0};const elapsed=Date.now()-trial.startedAt,deadline=c.attemptMinutes*60000+trial.found.length*c.bonusSeconds*1000,status=trial.completedAt?'won':elapsed>deadline?'lost':'playing';return{status,attempt:{found:[...trial.found],startedAt:new Date(trial.startedAt).toISOString()},found:trial.found.length,remainingMs:Math.max(0,deadline-elapsed),elapsedMs:Math.max(0,elapsed)}}

function getStatus(c){if(trialMode)return trialStatus(c);const id=session();return id?core.getState(c,id):{status:core.availability(c),attempt:null,found:0}}
function notify(msg){let el=$('#rafTreasureToast');if(!el){el=document.createElement('div');el.id='rafTreasureToast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=msg;el.hidden=false;clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.hidden=true,4000)}
function renderHome(c,state){const status=state.status,upcoming=status==='upcoming',playing=status==='playing',won=status==='won',lost=status==='lost',campaignStatus=core.availability(c),found=state.found||0;
const label=upcoming?'تبدأ الحملة بعد '+format(Date.parse(c.startsAt)-Date.now()):campaignStatus==='ended'?'انتهت الحملة':campaignStatus==='full'?'اكتمل عدد الفائزين':playing?'البحث شغال':won?'تم جمع الكنز':lost?'انتهت المحاولة':'الحملة متاحة';
const markup='<div class="raf-treasure-card '+(upcoming?'is-locked':'')+'"><div><span class="eyebrow">Treasure Hunt</span><h2>'+esc(c.name)+'</h2><p>اعثر على '+c.count+' شخصية داخل الوقت المحدد. '+(trialMode?'تجربة بلا جوائز.':'الجوائز المحلية ليست مكافآت حقيقية.')+'</p><strong id="rafTreasureCampaignStatus">'+esc(label)+'</strong><p>تم جمع '+found+' من '+c.count+' · '+c.attemptMinutes+' دقيقة للمحاولة</p><small>'+(trialMode?'لا نقاط أو جوائز حقيقية في الاختبار':'عدد الفائزين: '+core.read(core.K.claims).filter(x=>x.campaignId===c.id).length+' / '+c.maxWinners)+'</small></div><button type="button" class="button button-primary" id="rafTreasureStart" '+((upcoming||playing||won||lost||campaignStatus!=='active')?'disabled':'')+'>ابدأ البحث عن الكنز</button>'+((won&&!trialMode)?'<button type="button" class="button button-soft" id="rafTreasureClaim">استلام الجائزة مجانًا</button>':'')+'</div>';
if(markup!==oldMarkup){home.innerHTML=markup;oldMarkup=markup}home.hidden=(document.body.dataset.page||'home')!=='home';
if(upcoming){const n=$('#rafTreasureCampaignStatus');if(n)n.textContent='تبدأ الحملة بعد '+format(Date.parse(c.startsAt)-Date.now())}
}
function showWin(c,state){const claimRow=trialMode?null:core.read(core.K.claims).find(x=>x.campaignId===c.id&&x.accountId===session());const claimed=!!claimRow;win.hidden=false;win.innerHTML='<div class="raf-treasure-confetti" aria-hidden="true">✦ ✧ ✦ ✧ ✦</div><h2>مبروك! اكتمل البحث عن الكنز</h2><p>وقت الإنجاز '+format(state.elapsedMs)+' · '+state.found+' شخصيات</p>'+(trialMode?'<p>وضع اختبار إداري — لا يصدر جوائز ولا يُخصم مخزون.</p>':claimed?'<p>الجائزة مرتبطة بحسابك.</p><code id="rafTreasurePrizeCode">'+esc(claimRow.prizeCode)+'</code><button type="button" id="rafTreasureCopyPrize">نسخ الكود</button>':'<button type="button" id="rafTreasureWinClaim">استلام الجائزة مجانًا</button>')+'<button type="button" id="rafTreasureDismiss">إغلاق</button>'}
function clearSprites(){
 document.querySelectorAll('[data-raf-hunt-sprite]').forEach(node=>node.remove());
 positionRestores.forEach(([node,old])=>{if(node.isConnected)node.style.position=old});positionRestores=[];
 sprites.replaceChildren();
}
function resolveAnchor(item,page){
 const specified=String(item.anchorId||'').trim();
 if(specified&&/^[\w\-:.]{1,100}$/.test(specified)){
   const el=document.getElementById(specified);
   if(el&&!el.closest('[hidden]')&&!el.closest('#rafTreasureSprites'))return el;
 }
 // Legacy x/y positions now attach to the real page section, not the viewport.
 const known={home:'#intro',catalog:'#catalog',services:'#services',borrowBooks:'#borrowBooks',giftCards:'#giftCards',games:'#games',stickers:'#stickers',series:'#series'};
 return document.querySelector(known[page]||('#'+CSS.escape(page)))||document.querySelector('#home');
}
function drawSprites(c,state){
 const isPlaying=state.status==='playing',page=document.body.dataset.page||'home',found=state.attempt?.found||[];
 const id=isPlaying?c.id+'|'+page+'|'+found.join(','):'';
 if(oldKey===id&&(!isPlaying||document.querySelector('[data-raf-hunt-sprite]')))return;
 oldKey=id;clearSprites();
 if(!isPlaying)return;
 const entries=mascots(),items=c.mascots.filter(m=>m.page===page&&!found.includes(m.id));
 for(const m of items){
   const item=entries.find(x=>x.id===m.id),anchor=resolveAnchor(m,page);
   if(!item||!anchor)continue;
   if(getComputedStyle(anchor).position==='static'){positionRestores.push([anchor,anchor.style.position]);anchor.style.position='relative'}
   const button=document.createElement('button'),img=document.createElement('img');
   button.type='button';button.className='raf-treasure-hidden';button.dataset.treasureFound=m.id;button.dataset.rafHuntSprite='1';
   button.title='وجدت شخصية!';button.setAttribute('aria-label','اجمع الشخصية '+item.name);
   button.style.left=Math.min(99,Math.max(1,Number(m.x)||15))+'%';
   button.style.top=Math.min(99,Math.max(1,Number(m.y)||45))+'%';
   button.style.opacity=String(Math.max(.1,Math.min(1,Number(m.opacity??.48))));
   button.style.width=Math.max(16,Math.min(140,Number(m.size)||42))+'px';
   button.style.height=button.style.width;
   button.style.zIndex=String(Math.max(0,Math.min(40,Number(m.layer)||2)));
   img.src=item.image;img.alt=item.name;img.style.filter='hue-rotate('+Math.max(-180,Math.min(180,Number(m.hue)||0))+'deg)';
   button.append(img);anchor.append(button);
 }
}
function render(){const c=chosen();if(demo&&c&&!trial&&Date.now()>=Date.parse(c.startsAt)){selected=c;start();return}if(!c){home.hidden=true;float.hidden=true;clearSprites();win.hidden=true;return}selected=c;const state=getStatus(c);if(!trialMode&&state.status==='lost'&&state.attempt)core.failExpired(c,session());renderHome(c,state);float.hidden=state.status!=='playing';
if(!float.hidden){$('#rafTreasureRemaining').textContent=format(state.remainingMs);$('#rafTreasureElapsed').textContent='الستوب ووتش: '+format(state.elapsedMs);$('#rafTreasureFound').textContent=state.found+'/'+c.count+' شخصيات';float.classList.toggle('is-expired',state.status==='lost')}
drawSprites(c,state);
if(state.status==='won'&&!trialMode&&core.read(core.K.claims).some(x=>x.campaignId===c.id&&x.accountId===session()))win.hidden=true;
}
function start(){const c=selected;if(!c)return;try{if(trialMode){if(Date.now()<Date.parse(c.startsAt))return;trial={startedAt:Date.now(),found:[],completedAt:null};saveTrial();oldKey='';render();const intro=document.createElement('div');intro.id='rafTreasureIntro';const img=document.createElement('img');img.src='/assets/rafawy-mascot.png';img.alt='رفاوي يستعد للاختباء';intro.append(img);document.body.append(intro);intro.classList.add('raf-hunt-stretch-spin');setTimeout(()=>intro.remove(),2200);return}if(!session()){const dialog=$('#authDialog');if(dialog)dialog.showModal();else notify('سجّل الدخول أولًا');return}core.start(c,session());render()}catch(error){notify(error.message)}}
function collect(id){const c=selected;if(!c)return;try{if(trialMode){if(!trial||trialStatus(c).status!=='playing'||trial.found.includes(id)||!c.mascots.some(m=>m.id===id))return;trial.found.push(id);if(trial.found.length===c.count)trial.completedAt=Date.now();saveTrial();oldKey='';const state=trialStatus(c);render();if(state.status==='won')showWin(c,state);return}const before=getStatus(c),state=core.find(c,session(),id);const avatar=document.querySelector('[data-raf-hunt-sprite][data-treasure-found="'+CSS.escape(id)+'"]');avatar?.classList.add('is-collected');float.classList.add('bonus-flash');setTimeout(()=>float.classList.remove('bonus-flash'),1100);notify('وجدت شخصية! +'+c.bonusSeconds+' ثوانٍ');oldKey='';render();if(state.status==='won')showWin(c,state)}catch(error){notify(error.message)}}
function claim(){const c=selected;if(!c)return;if(trialMode){notify('هذه لعبة اختبارية؛ لا تُمنح جوائز.');return}try{const result=core.claim(c,session());notify('تم استلام الجائزة إلكترونيًا في حسابك: '+result.prizeCode);win.hidden=false;showWin(c,getStatus(c))}catch(error){notify(error.message)}}
home.addEventListener('click',e=>{if(e.target.closest('#rafTreasureStart'))start();if(e.target.closest('#rafTreasureClaim'))claim()});document.addEventListener('click',e=>{const b=e.target.closest('[data-raf-hunt-sprite][data-treasure-found]');if(b)collect(b.dataset.treasureFound)});win.addEventListener('click',e=>{if(e.target.closest('#rafTreasureDismiss'))win.hidden=true;if(e.target.closest('#rafTreasureWinClaim'))claim();if(e.target.closest('#rafTreasureCopyPrize')){const code=$('#rafTreasurePrizeCode')?.textContent||'';if(code&&navigator.clipboard?.writeText)navigator.clipboard.writeText(code).then(()=>notify('تم نسخ الكود')).catch(()=>notify('تعذر النسخ التلقائي؛ انسخ الكود يدويًا'))}});
float.addEventListener('click',e=>{const b=e.target.closest('[data-raf-clock-size]');if(!b)return;const width=Math.max(120,Math.min(320,float.getBoundingClientRect().width+Number(b.dataset.rafClockSize)*15));float.style.width=width+'px';core.write('el3rab-v2-treasure-clock-width',width)});
let dx=0,dy=0;$('#rafTreasureDrag').addEventListener('pointerdown',e=>{dragging=true;dx=e.clientX-float.getBoundingClientRect().left;dy=e.clientY-float.getBoundingClientRect().top;float.setPointerCapture?.(e.pointerId);e.preventDefault()});float.addEventListener('pointermove',e=>{if(!dragging)return;float.style.left=Math.max(0,Math.min(window.innerWidth-float.offsetWidth,e.clientX-dx))+'px';float.style.top=Math.max(0,Math.min(window.innerHeight-float.offsetHeight,e.clientY-dy))+'px';float.style.right='auto'});float.addEventListener('pointerup',()=>{dragging=false;core.write('el3rab-v2-treasure-clock-position',{x:float.offsetLeft,y:float.offsetTop})});
window.addEventListener('storage',render);window.addEventListener('popstate',render);setInterval(render,1000);render();
})();
