/* p178: hidden riddle notes (paper, coloured, foldable) + centred note card above the win screen
   p178: draws the note as soon as its anchor exists (retries), not only once at load */
(()=>{'use strict';
const CAMP='el3rab-v2-treasure-campaigns',DEMO='raf-hunt-demo-placement',SEEN='el3rab-v2-hunt-notes-seen';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(_){return d}};
const page=()=>document.body.dataset.page||'home';
let autoClick=false;
function spriteOf(id){return document.querySelector('[data-raf-hunt-sprite][data-treasure-found="'+CSS.escape(id)+'"]')}
function hideSprite(id){const sp=spriteOf(id);if(sp){sp.style.display='none';sp.setAttribute('aria-hidden','true')}}
function rows(){
  const demo=read(DEMO,null);
  if(demo&&demo.anchorId)return [Object.assign({id:'rafawi-demo',page:'home'},demo)];
  const out=[];
  for(const c of (read(CAMP,[])||[]).slice().reverse()){for(const m of (c.mascots||[]))out.push(m)}
  return out;
}
function noteFor(id){
  const demo=read(DEMO,null);
  if(id==='rafawi-demo')return demo&&demo.note?demo:null;
  const all=rows().filter(m=>m.id===id&&m.note);
  return all[0]||null;
}
function seen(){return read(SEEN,[])||[]}
function markSeen(id){const s=seen();if(!s.includes(id)){s.push(id);try{localStorage.setItem(SEEN,JSON.stringify(s))}catch(_){}}}
function style(){
  if(document.getElementById('rafHuntNoteStyle'))return;
  const st=document.createElement('style');st.id='rafHuntNoteStyle';
  st.textContent='#rafHuntNoteBackdrop{position:fixed;inset:0;background:#0b1a1acc;z-index:2147483000}'
  +'#rafHuntNoteCard{position:fixed;z-index:2147483001;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);max-height:min(80vh,560px);overflow:auto;background:#fffaf0;border:2px solid #d6b27d;border-radius:18px;box-shadow:0 30px 80px #00000066;padding:18px 20px;color:#2a261f;direction:rtl;box-sizing:border-box;font-family:inherit}'
  +'html[data-raf-note-open] #rafTreasureWin{display:none!important}'
  +'#rafTreasureWin button{background:#275b78!important;color:#fff!important;border:0!important;border-radius:10px;padding:9px 16px;font:inherit;cursor:pointer;min-height:38px}'
  +'#rafTreasureWin button:hover{filter:brightness(1.12)}'
  +'.raf-hunt-note-sprite{position:absolute;transform:translate(-50%,-50%) rotate(-6deg);border:0;padding:0;cursor:pointer;box-shadow:0 6px 14px #0000002e;display:block}'
  +'.raf-hunt-note-sprite.is-folded{box-shadow:0 6px 14px #00000033}'
  +'.raf-hunt-note-sprite::after{content:"";position:absolute;right:0;bottom:0;border-style:solid;border-width:0 0 12px 12px;border-color:transparent transparent #00000026 transparent}'
  +'@media(max-width:520px){#rafHuntNoteCard{width:94vw;padding:16px;max-height:76vh}}';
  document.head.append(st);
}
function paint(el,m){
  const base=m.color||'#f4e7c3',accent=m.color2||'#8a6a2f',mode=m.accent||'solid';
  el.style.width=Math.max(24,Math.min(160,Number(m.size)||54))+'px';
  el.style.height=Math.round(Math.max(24,Math.min(160,Number(m.size)||54))*1.25)+'px';
  el.style.opacity=String(Math.max(.08,Math.min(1,Number(m.opacity)||.5)));
  el.style.zIndex=String(Math.max(0,Math.min(40,Number(m.layer)||2)));
  el.style.borderRadius=(m.shape==='folded'?'2px 12px 2px 2px':'3px');
  if(mode==='edge'){el.style.background=base;el.style.border='3px solid '+accent}
  else if(mode==='stripe'){el.style.background='repeating-linear-gradient(180deg,'+accent+' 0 6px,'+base+' 6px 18px)'}
  else if(mode==='gradient'){el.style.background='linear-gradient(135deg,'+base+','+accent+')'}
  else{el.style.background=base;el.style.border='1px solid '+accent}
  if(m.shape==='folded'){el.style.clipPath='polygon(0 0,100% 0,100% 78%,78% 100%,0 100%)';el.classList.add('is-folded')}
}
function drawNotes(){
  const host=document.querySelectorAll('[data-raf-note-sprite]');host.forEach(n=>n.remove());
  const here=page(),done=seen();
  for(const m of rows()){
    if((m.kind||'character')!=='note')continue;
    if(!m.note)continue;
    if((m.page||'home')!==here)continue;
    if(done.includes(m.id))continue;
    const anchor=m.anchorId?document.getElementById(m.anchorId):null;
    if(!anchor)continue;
    if(getComputedStyle(anchor).position==='static')anchor.style.position='relative';
    const b=document.createElement('button');b.type='button';
    b.className='raf-hunt-note-sprite';b.dataset.rafNoteSprite='1';b.dataset.rafNoteId=m.id;
    b.setAttribute('aria-label','افتح النوت المخبّي');
    b.style.left=Math.min(97,Math.max(3,Number(m.x)||50))+'%';
    b.style.top=Math.min(97,Math.max(3,Number(m.y)||50))+'%';
    paint(b,m);
    b.onclick=()=>{markSeen(m.id);b.remove();const sp=spriteOf(m.id);if(sp){autoClick=true;try{sp.click()}catch(_){}autoClick=false}show(m)};
    anchor.append(b);hideSprite(m.id);
  }
}
function close(){
  document.getElementById('rafHuntNoteCard')?.remove();
  document.getElementById('rafHuntNoteBackdrop')?.remove();
  document.documentElement.removeAttribute('data-raf-note-open');
}
function show(note){
  style();close();
  const bd=document.createElement('div');bd.id='rafHuntNoteBackdrop';
  const card=document.createElement('div');card.id='rafHuntNoteCard';
  const h=document.createElement('strong');h.textContent='🔎 لقيت نوت مخبّي';
  h.style.cssText='display:block;font-size:18px;margin:0 0 10px;color:#5a2d1b';
  const p=document.createElement('p');p.textContent=note.note;
  p.style.cssText='margin:0 0 14px;font-size:16px;line-height:1.9;white-space:pre-wrap';
  const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
  if(note.notePage){const go=document.createElement('button');go.type='button';go.textContent='روح للقسم اللي بعده →';
    go.style.cssText='background:#275b78;color:#fff;border:0;border-radius:10px;padding:10px 16px;font:inherit;cursor:pointer;min-height:40px';
    go.onclick=()=>{close();location.assign('/?page='+encodeURIComponent(note.notePage))};row.append(go)}
  const ok=document.createElement('button');ok.type='button';ok.textContent='تمام';
  ok.style.cssText='background:#efe4d2;color:#3b2c20;border:0;border-radius:10px;padding:10px 18px;font:inherit;cursor:pointer;min-height:40px';
  ok.onclick=()=>{close();const w=document.getElementById('rafTreasureWin');if(w&&w.innerHTML.trim())w.hidden=false};
  row.append(ok);
  card.append(h,p,row);document.body.append(bd,card);
  document.documentElement.setAttribute('data-raf-note-open','1');
}
document.addEventListener('click',e=>{
  if(autoClick)return;
  const b=e.target.closest('[data-raf-hunt-sprite]');if(!b)return;
  const id=b.dataset.treasureFound;const found=noteFor(id);
  if(!found)return;
  markSeen(id);show(found);
},true);

function noteIds(){return rows().filter(m=>(m.kind||'character')==='note').map(m=>m.id)}
function hideNoteCharacters(){const ids=noteIds();if(!ids.length)return;for(const id of ids)hideSprite(id)}
function pending(){const here=page(),done=seen();return rows().some(m=>(m.kind||'character')==='note'&&m.note&&(m.page||'home')===here&&!done.includes(m.id))}
function tick(){hideNoteCharacters();if(pending()&&!document.querySelector('[data-raf-note-sprite]'))drawNotes()}
try{new MutationObserver(()=>{hideNoteCharacters()}).observe(document.body,{childList:true,subtree:true})}catch(_){}
style();
let tries=0;
function boot(){tick();if(++tries<40)setTimeout(boot,600)}
if(document.readyState!=='loading')boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(tick,1500);
window.addEventListener('popstate',()=>setTimeout(drawNotes,300));
})();
