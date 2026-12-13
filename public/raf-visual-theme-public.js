/* Patch 107 public theme playback; same-origin configuration, no user data. */
(()=>{'use strict';const key='raf-visual-theme-composer-v1';const color=s=>/^#[a-f0-9]{6}$/i.test(s)?s:null;
 function apply(){let state=null;try{state=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}if(state?.version!==1)return;
  const transform=(element,raw)=>{if(!raw||!element)return;const css=element.style;for(const [name,value] of [['--raf-theme-card',color(raw.color)],['--raf-theme-text',color(raw.text)],['--raf-theme-accent',color(raw.accent)],['--raf-theme-radius',Number.isFinite(Number(raw.radius))?Math.max(0,Math.min(32,Number(raw.radius)))+'px':null],['--raf-theme-spacing',Number.isFinite(Number(raw.spacing))?Math.max(6,Math.min(32,Number(raw.spacing)))+'px':null]])if(value)css.setProperty(name,value);if(['cards','compact','magazine'].includes(raw.layout))element.dataset.rafVisualLayout=raw.layout;if(['classic','modern','serif'].includes(raw.font))element.dataset.rafVisualFont=raw.font;};
  transform(document.body,state.global);
  for(const element of document.querySelectorAll('.section-block[id]')){const setting=state.sections?.[element.id];if(setting)transform(element,setting);}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();window.addEventListener('storage',e=>{if(e.key===key)apply()});document.addEventListener('raf:visual-theme-changed',apply);
})();
