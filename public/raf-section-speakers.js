/* Task 105: same speaker component for built-in and custom sections. */
(()=>{'use strict';const siteKey='el3rab-v2-site-data',virtualKey='el3rab-v2-virtual-mascots';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')||fallback}catch(_){return fallback}};
const fontNames=new Set(['Cairo','Amiri','Tahoma','Arial','inherit']);const validHex=v=>/^#[a-f0-9]{6}$/i.test(String(v||''));
let scheduled=false;
function mount(){scheduled=false;const data=read(siteKey,{}),config=data.settings?.sectionSpeakers||{},virtual=read(virtualKey,[]),en=document.documentElement.lang==='en'||document.body.dataset.language==='en';
 // A speaker belongs to exactly one configured section. Remove old copies from
 // sections no longer assigned to a speaker (without altering stored profiles).
 for(const speaker of document.querySelectorAll('.raf-section-speaker')){
   const section=speaker.parentElement;
   const setting=section?.tagName?.toLowerCase()==='section'?config[section.id]:null;
   const mascot=setting?.enabled===true?virtual.find(row=>row.id===setting.mascotId):null;
   if(!setting?.enabled||!mascot?.image||!section?.id||speaker.dataset.rafSpeakerSection&&speaker.dataset.rafSpeakerSection!==section.id||section.querySelector(':scope > .raf-section-speaker')!==speaker)speaker.remove();
 }
 for(const [id,setting] of Object.entries(config)){
   const node=document.getElementById(id);if(!node||node.tagName.toLowerCase()!=='section')continue;
   let speaker=node.querySelector(':scope > .raf-section-speaker');
   if(setting?.enabled!==true){speaker?.remove();continue}
   const mascot=virtual.find(row=>row.id===setting.mascotId);if(!mascot?.image){speaker?.remove();continue}
   if(!speaker){speaker=document.createElement('div');speaker.className='raf-section-speaker';const img=document.createElement('img'),bubble=document.createElement('div');bubble.className='raf-section-speech-bubble';speaker.append(img,bubble);node.append(speaker)}
   speaker.dataset.rafSpeakerSection=id;speaker.dataset.side=setting.side==='left'?'left':'right';speaker.querySelector('img').src=mascot.image;speaker.querySelector('img').alt=mascot.name||'شخصية افتراضية';speaker.querySelector('.raf-section-speech-bubble').textContent=(en?setting.textEn:setting.textAr)||setting.textAr||setting.textEn||'';
   speaker.style.setProperty('--speaker-bg',validHex(setting.bg)?setting.bg:'#fff1cf');speaker.style.setProperty('--speaker-color',validHex(setting.color)?setting.color:'#242424');speaker.style.setProperty('--speaker-font',fontNames.has(setting.font)?setting.font:'inherit');speaker.style.setProperty('--speaker-size',Math.min(24,Math.max(12,Number(setting.size)||16))+'px');
 }
}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(mount)}
window.addEventListener('storage',e=>{if([siteKey,virtualKey].includes(e.key))schedule()});window.addEventListener('raf:virtual-mascots-updated',schedule);document.addEventListener('el3rab-language-change',schedule);
document.addEventListener('DOMContentLoaded',()=>{const main=document.querySelector('main');if(main)new MutationObserver(records=>{if(records.some(r=>Array.from(r.addedNodes||[]).some(n=>n.nodeType===1&&(!n.classList?.contains('raf-section-speaker')))))schedule()}).observe(main,{childList:true,subtree:true});schedule()});
})();