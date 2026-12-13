/* Site presentation controls — same local font catalog and palette as Gift Cards.
 * Separated from legacy siteData to prevent admin saves from overwriting draft controls.
 * Client-side single-origin demo; production needs authenticated server storage. */
(() => {
  'use strict';
  const KEY='el3rab-v2-presentation-controls';
  const BASE={enabled:true,leading:'Welcome back,',trailing:'',variant:'ribbon',speed:1,duration:7,opacity:95,position:'top',background:'#fff3dc',textColor:'#273e47',font:'raf-ar-2'};
  const DEFAULTS={admin:{...BASE,leading:'أهلًا بعودتك،',variant:'plane'},customer:{...BASE,leading:'Welcome back,'},sections:{},staffBanners:{}};
  const PALETTE={ivory:'#fff4dd',gold:'#e9b83c',ink:'#273e47',plum:'#70485c',sage:'#738874',custom:''};
  const safeColor=v=>/^#[a-f0-9]{6}$/i.test(String(v||''))?v:null;
  const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.min(max,Math.max(min,Number(n))):fallback;
  function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');return {admin:{...DEFAULTS.admin,...(s.admin||{})},customer:{...DEFAULTS.customer,...(s.customer||{})},sections:s.sections&&typeof s.sections==='object'?s.sections:{},staffBanners:s.staffBanners&&typeof s.staffBanners==='object'?s.staffBanners:{}}}catch(_){return JSON.parse(JSON.stringify(DEFAULTS))}}
  function save(data){const json=JSON.stringify(data);localStorage.setItem(KEY,json);if(localStorage.getItem(KEY)!==json)throw Error('Unable to save presentation settings');window.dispatchEvent(new CustomEvent('raf:presentation-change'));}
  function font(value){
    const row=window.RAF_FONT_CATALOG?.resolve(value);
    const custom=window.RAF_CUSTOM_FONTS?.list?.().find(f=>f.family===value);
    if(row)return {family:row.family,weight:row.weight||400};
    if(custom)return {family:custom.family,weight:400};
    if(['Tahoma','Arial','Georgia','Cairo'].includes(value))return {family:value,weight:400};
    return {family:'Tahoma',weight:400};
  }
  function bannerConfig(which,override){
    const stored=load(),employeeId=which==='admin'?window.RAF_TEST_ADMIN_AUTH?.employeeId:null;
    const personal=employeeId?stored.staffBanners?.[employeeId]:null;
    return {...(stored[which]||DEFAULTS[which]),...(personal||{}),...(override||{})};
  }
  let bannerTimer, bannerExitTimer;
  function showBanner(which,name,override){
    const cfg=bannerConfig(which,override);if(cfg.enabled===false)return;
    const leading=String(cfg.leading||'').trim(),trailing=String(cfg.trailing||'').trim();
    let banner=document.getElementById('rafPresentationBanner');
    if(!banner){banner=document.createElement('div');banner.id='rafPresentationBanner';banner.className='raf-presentation-banner';banner.setAttribute('role','status');banner.setAttribute('aria-live','polite');document.body.append(banner)}
    clearTimeout(bannerTimer);clearTimeout(bannerExitTimer);
    banner.replaceChildren();
    banner.dataset.audience=which==='admin'?'admin':'customer';
    banner.dataset.position=['top','center','bottom'].includes(cfg.position)?cfg.position:'top';
    banner.dataset.variant=['plane','balloon','paper','ribbon'].includes(cfg.variant)?cfg.variant:'ribbon';
    banner.style.setProperty('--raf-welcome-bg',safeColor(cfg.background)||BASE.background);
    banner.style.setProperty('--raf-welcome-fg',safeColor(cfg.textColor)||BASE.textColor);
    const activeLang=String(document.documentElement.lang||'ar').toLowerCase().startsWith('en')?'en':'ar';const chosen=font((activeLang==='en'?cfg.fontEn:cfg.fontAr)||cfg.font);banner.style.setProperty('--raf-welcome-font','"'+chosen.family.replace(/["\\]/g,'')+'",Tahoma,sans-serif');
    banner.style.setProperty('--raf-welcome-weight',String(chosen.weight));
    banner.style.setProperty('--raf-welcome-opacity',String(clamp(cfg.opacity,15,100,95)/100));
    banner.style.setProperty('--raf-welcome-speed',clamp(cfg.speed,1,30,5)+'s');
    const shape=document.createElement('span');shape.className='raf-presentation-shape';shape.setAttribute('aria-hidden','true');shape.textContent={plane:'✈',balloon:'🎈',paper:'✉',ribbon:'⚑'}[banner.dataset.variant];
    const text=document.createElement('strong');text.className='raf-presentation-text';text.textContent=[leading,String(name||'القارئ').trim(),trailing].filter(Boolean).join(' ');
    banner.append(shape,text);banner.hidden=false;banner.classList.remove('raf-presentation-visible','raf-presentation-leaving');void banner.offsetWidth;banner.classList.add('raf-presentation-visible');
    bannerTimer=setTimeout(()=>{banner.classList.remove('raf-presentation-visible');banner.classList.add('raf-presentation-leaving');bannerExitTimer=setTimeout(()=>{banner.hidden=true;banner.classList.remove('raf-presentation-leaving')},clamp(cfg.speed,1,30,5)*1000)},(clamp(cfg.duration,2,60,7)+clamp(cfg.speed,1,30,5))*1000);
  }
  function sectionNodes(){return [...document.querySelectorAll('main > section[id], main > .section-shell[id]')].filter(node=>node.id!=='account'&&node.id!=='readerProfile'&&node.id!=='bookDetail'&&node.id!=='catalog')}
  const activeVars=['--raf-sec-bg','--raf-sec-color','--raf-sec-heading','--raf-sec-font','--raf-sec-card','--raf-sec-accent'];
  function clearStyle(node){node.classList.remove('raf-presentation-section');activeVars.forEach(key=>node.style.removeProperty(key))}
  let musicObjectUrl=null, playingRef='', playingButton=null;
  const audio=new Audio();audio.preload='none';audio.addEventListener('ended',()=>{if(playingButton){playingButton.textContent='♫ تشغيل موسيقى القسم';playingButton=null}});
  function stopMusic(){audio.pause();audio.removeAttribute('src');audio.load();if(musicObjectUrl){URL.revokeObjectURL(musicObjectUrl);musicObjectUrl=null}playingRef='';if(playingButton){playingButton.textContent='♫ تشغيل موسيقى القسم';playingButton=null}}
  async function playMusic(button,ref){
    if(playingRef===ref&&!audio.paused){audio.pause();button.textContent='♫ تشغيل موسيقى القسم';return}
    stopMusic();if(!/^media:[\w-]+$/.test(ref))return;
    const blob=await window.EL3RAB_MEDIA?.get(ref.slice(6));
    if(!blob||!/^audio\//.test(blob.type||'')){button.textContent='الصوت غير متاح';return}
    musicObjectUrl=URL.createObjectURL(blob);audio.src=musicObjectUrl;playingRef=ref;playingButton=button;
    try{await audio.play();button.textContent='❚❚ إيقاف موسيقى القسم'}catch(_){button.textContent='اضغط لتشغيل الموسيقى'}
  }
  function decorateMusic(node,cfg){
    const old=node.querySelector(':scope > .raf-section-music-control');
    if(!cfg.musicEnabled||!/^media:[\w-]+$/.test(cfg.music||'')){old?.remove();return}
    let button=old;if(!button){button=document.createElement('button');button.type='button';button.className='raf-section-music-control';node.append(button)}
    if(button.dataset.ref!==cfg.music){button.dataset.ref=cfg.music;button.textContent='♫ تشغيل موسيقى القسم'}
    if(!button.dataset.bound){button.dataset.bound='1';button.addEventListener('click',()=>playMusic(button,button.dataset.ref))}
  }
  function applySections(preview){
    const settings=load().sections;
    for(const node of sectionNodes()){
      const config=preview&&preview.id===node.id?preview.style:settings[node.id];
      if(!config){clearStyle(node);decorateMusic(node,{});continue}
      if(config.enabled===false){clearStyle(node);decorateMusic(node,config);continue}
      const bg=safeColor(config.background),fg=safeColor(config.textColor),title=safeColor(config.headingColor),card=safeColor(config.cardBackground),accent=safeColor(config.accentColor);
      if(!bg&&!fg&&!title&&!card&&!accent&&!config.font){clearStyle(node);decorateMusic(node,config);continue}
      node.classList.add('raf-presentation-section');
      for(const [key,value] of [['--raf-sec-bg',bg],['--raf-sec-color',fg],['--raf-sec-heading',title],['--raf-sec-font',font((String(document.documentElement.lang||'ar').startsWith('en')?config.fontEn:config.fontAr)||config.font).family],['--raf-sec-card',card],['--raf-sec-accent',accent]]){
        if(value)node.style.setProperty(key,key==='--raf-sec-font'?'"'+value.replace(/["\\]/g,'')+'",Tahoma,sans-serif':value);else node.style.removeProperty(key)
      }
      decorateMusic(node,config);
    }
  }
  let pending=false,preview=null;
  function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;applySections(preview)})}
  function setPreview(value){preview=value;applySections(preview)}
  window.RAF_PRESENTATION={KEY,PALETTE,DEFAULTS,load,save,font,showBanner,applySections,setPreview,stopMusic};
  const init=()=>{
    schedule();const main=document.querySelector('main');if(main)new MutationObserver(()=>schedule()).observe(main,{childList:true,subtree:true});
    window.addEventListener('storage',event=>{if(event.key===KEY)schedule()});
    window.addEventListener('raf:presentation-change',schedule);window.addEventListener('pageshow',schedule);document.addEventListener('el3rab-language-change',schedule);
    window.addEventListener('pagehide',stopMusic);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
