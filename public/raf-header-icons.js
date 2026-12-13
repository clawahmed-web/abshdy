(()=>{
  'use strict';
  const routes={
    bestsellers:'13_Bestsellers.png',mood:'15_Books_By_Mood.png',services:'07_Main_Menu.png',
    tradeBooks:'11_Favorites.png',readerRequests:'07_Main_Menu.png',trackOrder:'14_Track_Order.png',
    series:'07_Main_Menu.png',account:'10_My_Account.png',catalog:'07_Main_Menu.png'
  };
  const activeUrls=new Map();
  const readConfig=()=>{try{return JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}').settings?.headerNavigation||{}}catch(_){return {}}};
  const allowedRoute = value => /^[-_a-zA-Z0-9]{1,100}$/.test(String(value||''));
  const navId = link => link.dataset.rafNavId || (link.dataset.rafNavId=new URL(link.href,location.href).searchParams.get('page')||'home');
  function decorate(){
    const nav=document.querySelector('.site-header .desktop-nav');if(!nav)return;
    const config=readConfig(),custom=(Array.isArray(config.customLinks)?config.customLinks:[]).filter(item=>/^custom-nav-[a-z0-9-]+$/.test(item.id)&&allowedRoute(config.destinations?.[item.id]||'home'));
    const valid=new Set(custom.map(item=>item.id));
    nav.querySelectorAll('a[data-raf-nav-custom]').forEach(link=>{if(!valid.has(link.dataset.rafNavCustom)){const img=link.querySelector('img');if(activeUrls.has(img)){URL.revokeObjectURL(activeUrls.get(img));activeUrls.delete(img)}link.remove()}});
    const english=document.documentElement.lang.toLowerCase().startsWith('en');
    for(const item of custom){
      let link=[...nav.querySelectorAll('a[data-raf-nav-custom]')].find(node=>node.dataset.rafNavCustom===item.id);
      if(!link){link=document.createElement('a');link.dataset.rafNavCustom=item.id;link.dataset.rafNavId=item.id;nav.append(link)}
      const name=english?(item.labelEn||item.labelAr):(item.labelAr||item.labelEn);
      link.setAttribute('aria-label',name||'أيقونة');if(!link.classList.contains('raf-header-nav-link'))link.textContent=name||'أيقونة';else link.querySelector('.raf-header-nav-label').textContent=name||'أيقونة';
    }
    const mobile=document.querySelector('#navLinks');if(mobile){mobile.querySelectorAll('a[data-raf-custom-menu]').forEach(link=>link.remove());for(const item of custom){const link=document.createElement('a');link.dataset.rafCustomMenu=item.id;link.href='/?page='+encodeURIComponent(config.destinations[item.id]);link.textContent=english?(item.labelEn||item.labelAr):(item.labelAr||item.labelEn);mobile.append(link)}}
    const links=[...nav.querySelectorAll('a[href],a[data-raf-nav-custom]')];
    const rank=new Map((Array.isArray(config.order)?config.order:[]).map((id,index)=>[id,index]));
    if(rank.size)links.sort((a,b)=>{const ar=navId(a),br=navId(b);return (rank.get(ar)??1000)-(rank.get(br)??1000)}).forEach(link=>nav.append(link));
    // Apply visibility AFTER ordering, otherwise the old rendering order wins.
    // Keep the complete list in the responsive menu that the storefront already provides.
    const hidden=new Set(Array.isArray(config.hidden)?config.hidden:[]);
    const maxVisible=Math.max(1,Math.min(12,Number(config.maxVisible)||6));
    let shown=0;
    for(const link of links){
      const route=navId(link);
      const visible=!hidden.has(route)&&shown<maxVisible;
      link.hidden=!visible;
      if(visible)shown++;
    }
    for(const link of links){
      const route=navId(link);
      // Keep the icon identity stable; a new destination must not change its
      // image, order, visibility or the next admin update's lookup key.
      const destination=String(config.destinations?.[route]||route);
      if(allowedRoute(destination)){
        const href='/?page='+encodeURIComponent(destination);
        if(link.getAttribute('href')!==href)link.setAttribute('href',href);
      }
      const defaultIcon=routes[route]||'07_Main_Menu.png';
      if(!link.classList.contains('raf-header-nav-link')){
        const content=link.textContent.trim();link.replaceChildren();
        const img=document.createElement('img');img.className='raf-header-nav-img';img.alt='';img.setAttribute('aria-hidden','true');img.width=36;img.height=36;img.decoding='async';
        const label=document.createElement('span');label.className='raf-header-nav-label';label.textContent=content;
        link.append(img,label);link.classList.add('raf-header-nav-link');
      }
      const img=link.querySelector('img.raf-header-nav-img');if(!img)continue;
      if(!img.dataset.errorBound){
        img.dataset.errorBound='1';
        img.addEventListener('error',()=>{const fallback='/assets/ui-icons/'+(routes[route]||'07_Main_Menu.png');if(!img.src.endsWith(fallback))img.src=fallback;});
      }
      const source=String(config.icons?.[route]||'/assets/ui-icons/'+defaultIcon);
      if(img.dataset.source===source)continue;img.dataset.source=source;
      if(source.startsWith('media:')){
        if(!window.EL3RAB_MEDIA?.get){img.src='/assets/ui-icons/'+defaultIcon;continue}
        window.EL3RAB_MEDIA.get(source.slice(6)).then(blob=>{
          if(!blob||!img.isConnected||img.dataset.source!==source)return;
          if(activeUrls.has(img))URL.revokeObjectURL(activeUrls.get(img));
          const url=URL.createObjectURL(blob);activeUrls.set(img,url);img.src=url;
        }).catch(()=>{img.src='/assets/ui-icons/'+defaultIcon});
      }else{if(activeUrls.has(img)){URL.revokeObjectURL(activeUrls.get(img));activeUrls.delete(img)}img.src=source}
    }
  }
  const search=document.querySelector('.site-header .search-box');
  if(search&&!search.querySelector('.raf-search-image')){const glyph=search.querySelector(':scope > span');if(glyph){const img=document.createElement('img');img.className='raf-search-image';img.src='/assets/ui-icons/08_Search.png';img.alt='';img.setAttribute('aria-hidden','true');glyph.replaceWith(img)}}
  const start=()=>{decorate();window.RAF_HEADER_NAV={render:decorate};};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  window.addEventListener('storage',event=>{if(event.key==='el3rab-v2-site-data')decorate()});
  document.addEventListener('el3rab-language-change',decorate);
  window.addEventListener('pagehide',()=>{for(const url of activeUrls.values())URL.revokeObjectURL(url);activeUrls.clear()});
})();
