/* على الرف — Unified, reusable mascot and button icon presentation.
 * Section images can be changed from Admin > Sections without editing code.
 * Custom uploads are stored in IndexedDB by the existing media-store.js.
 */
(() => {
  'use strict';
  const picture = number => '/assets/section-mascots/' + number + '.png';
  // Patch 5: use the exact supplied illustrations across their existing shelf/service IDs.
  // A section picture is a visual mascot, not a new book category or a substitute for its logo.
  // These reference art assets are full scenes, not transparent cutout icons.
  const defaultSectionArt = Object.freeze({
    'genre-arabic-novels': picture(425891),
    'genre-translated': picture(425893),
    'genre-horror': picture(425894),
    'genre-crime': picture(425896),
    'genre-mystery': picture(425896),
    'genre-fantasy': picture(425897),
    'genre-poetry': picture(425900),
    'genre-scifi': picture(425901),
    'genre-historical': picture(425902),
    'genre-children': picture(425903),
    'genre-young-adult': picture(425904),
    'genre-comics': picture(425906),
    'genre-manga': picture(425907),
    'genre-satire': picture(425908),
    'genre-self-help': picture(425909),
    usedBooks: picture(425910),
    audioBooks: picture(425911),
    series: picture(425912),
    mood: picture(425913),
    bestsellers: picture(425914),
    'genre-new-releases': picture(425915),
    borrowBooks: picture(425916),
    tradeBooks: picture(425917),
    trackOrder: picture(425919),
    'weekly-deal': picture(425923),
    giftCards: picture(425924),
    authors: picture(425926),
    team: picture(425927),
    libraryReviews: picture(425928),
    readerRequests: picture(425929),
    bookClub: picture(425930),
    faq: picture(425931),
    podcast: picture(425932),
    magazine: picture(425933),
    games: picture(425934),
  });
  // Categories stored in Arabic have ONE canonical shelf ID. English is display only.
  const categoryToSection = Object.freeze({
    'رومانسي':'genre-romantic',Romance:'genre-romantic','رومانسية':'genre-romantic',
    'فانتازيا':'genre-fantasy',Fantasy:'genre-fantasy',
    'غموض':'genre-mystery',Mystery:'genre-mystery',
    'جريمة':'genre-crime',Crime:'genre-crime','جريمة وغموض':'genre-crime',
    'رعب':'genre-horror',Horror:'genre-horror',
    'ساخر':'genre-satire',Satire:'genre-satire','أدب ساخر':'genre-satire',
    'رواية عربية':'genre-arabic-novels','روايات عربية':'genre-arabic-novels','Arabic Novels':'genre-arabic-novels',
    'أدب مترجم':'genre-translated','Foreign Literature':'genre-translated',
    'شعر وفكر':'genre-poetry','شعر':'genre-poetry',Poetry:'genre-poetry',
    'خيال علمي':'genre-scifi','Science Fiction':'genre-scifi',
    'روايات تاريخية':'genre-historical','Historical Novels':'genre-historical',
    'أطفال':'genre-children','أدب أطفال':'genre-children',"Children's Literature":'genre-children',
    'أدب اليافعين':'genre-young-adult','Young Adult Literature':'genre-young-adult',
    'كومكس':'genre-comics',Comics:'genre-comics',
    'مانجا':'genre-manga',Manga:'genre-manga',
    'تنمية ذاتية':'genre-self-help','Self-Development':'genre-self-help',
    'جديد الإصدارات':'genre-new-releases','New Releases':'genre-new-releases'
  });
  const iconFiles = Object.freeze({
    assistant:'01_AI_Assistant.png',music:'02_Music_Player.png',
    facebook:'03_Facebook.png',instagram:'04_Instagram.png',
    tiktok:'05_TikTok.png',whatsapp:'06_WhatsApp.png',
    menu:'07_Main_Menu.png',search:'08_Search.png',
    cart:'09_Shopping_Cart.png',account:'10_My_Account.png',
    favorite:'11_Favorites.png',deal:'12_Weekly_Deal.png',
    bestseller:'13_Bestsellers.png',track:'14_Track_Order.png',
    mood:'15_Books_By_Mood.png'
  });
  const objectUrls = new Map();
  window.addEventListener('raf-icons-updated',()=>requestAnimationFrame(update));
  function siteSettings(){try{return JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}').settings||{}}catch(_){return {}}}
  function artForSection(id, settings) {
    const override=settings.sectionMascots&&settings.sectionMascots[id];
    if(override)return override;
    const custom=(settings.customSections||[]).find(item=>item.id===id);
    return custom&&custom.mascotImage || defaultSectionArt[id] || '';
  }
  function categoryImage(category, settings) {
    const custom=(settings.customSections||[]).find(item=>item.isBookGenre&&(item.category===category||item.title===category||item.titleEn===category));
    return artForSection(custom&&custom.id||categoryToSection[category],settings);
  }
  async function setImageSource(img, source) {
    if(!source||img.dataset.assetSource===source)return;
    img.dataset.assetSource=source;
    if(source.startsWith('media:')) {
      try {
        const key=source.slice(6);
        let url=objectUrls.get(key);
        if(!url){const blob=await window.EL3RAB_MEDIA?.get(key);if(!blob)return;url=URL.createObjectURL(blob);objectUrls.set(key,url)}
        if(img.isConnected&&img.dataset.assetSource===source)img.src=url;
      }catch(e){img.removeAttribute('src')}
    }else if(source.startsWith('/')||source.startsWith('data:image/')||/^https:\/\//i.test(source)){
      img.src=source;
    }
  }
  function mascot(host,src,kind,description){
    if(!host)return;
    let wrap=host.querySelector(':scope > .raf-mascot');
    if(!src){if(wrap)wrap.remove();return;}
    if(!wrap){wrap=document.createElement('span');wrap.className='raf-mascot raf-mascot--'+kind;wrap.setAttribute('aria-hidden','true');const img=document.createElement('img');img.className='raf-mascot-image';img.alt='';img.decoding='async';img.loading='lazy';wrap.appendChild(img);
      if(kind==='heading'){
        const heading=host.querySelector(':scope > h2, :scope > h3');
        if(heading)heading.insertAdjacentElement('afterend',wrap);else host.append(wrap);
      }else host.prepend(wrap)}
    setImageSource(wrap.firstElementChild,src);
    if(description)wrap.title=description;
  }
  function icon(selector,key,mode='replace'){
    const fallback=iconFiles[key];if(!fallback)return;
    const source=siteSettings().iconOverrides?.[key]||'/assets/ui-icons/'+fallback;
    document.querySelectorAll(selector).forEach(element=>{
      const old=element.querySelector(':scope > img.raf-ui-icon');
      if(element.dataset.rafIcon===key&&old&&old.dataset.assetSource===source)return;
      if(old)old.remove();
      // Preserve the original button/link, click handler, and accessible name.
      const picture=document.createElement('img');picture.className='raf-ui-icon raf-ui-icon--'+key;picture.alt='';picture.setAttribute('aria-hidden','true');picture.decoding='async';
      if(mode==='replace')element.replaceChildren(picture);else element.prepend(picture);
      setImageSource(picture,source);
      element.dataset.rafIcon=key;
    });
  }
  function positionCardControls(){
    document.querySelectorAll('.book-card').forEach(card=>{
      let controls=card.querySelector(':scope > .raf-card-controls');
      if(!controls){controls=document.createElement('div');controls.className='raf-card-controls';card.prepend(controls)}
      const favorite=card.querySelector('.reading-list-toggle'),cart=card.querySelector('.add-button');
      if(favorite&&favorite.parentNode!==controls)controls.appendChild(favorite);
      if(cart&&cart.parentNode!==controls)controls.appendChild(cart);
      if(!controls.children.length)controls.remove();
    });
  }
  function applyIcons(){
    // All header/account/cart instances, including the floating contact menu.
    icon('.brand-orbit-action[href*="page=account"] > span','account');
    icon('#brandOrbitCart > span','cart');
    // The management shortcut uses the supplied staff mascot; preserve the original link and its click behavior.
    const management=document.querySelector('#brandOrbitManagement');
    if(management&&!management.querySelector('.raf-staff-orbit-icon')){
      const child=management.querySelector(':scope > span');
      if(child){child.textContent='';child.classList.add('raf-staff-orbit-icon');}
    }
    icon('.profile-open > span','account');
    icon('#cartOpen > span:first-child','cart');
    icon('#menuToggle','menu');
    icon('.search-box > span','search');
    icon('.social-menu-item[data-social="whatsapp"] > b','whatsapp');
    icon('.social-menu-item[data-social="facebook"] > b','facebook');
    icon('.social-menu-item[data-social="instagram"] > b','instagram');
    icon('.social-menu-item[data-social="tiktok"] > b','tiktok');
    icon('#assistantIconMark','assistant');
    icon('.social-menu-item.quick-cart > b','cart');
    icon('.social-menu-item.quick-profile > b','account');
    icon('#musicToggle','music','prepend');
    icon('#podcastToggle > span','music');
    icon('.add-button > span','cart');
    // Section-specific navigation icons follow the same UI style.
    icon('.weekly-deal-badge','deal','prepend');
    // The main navigation uses owner-selected picture icons; avoid stacking mascot icons on those links.
    icon('.hero-actions a[href*="page=mood"]','mood','prepend');
    icon('.order-track-form button[type="submit"]','track','prepend');
    icon('.reading-list-toggle','favorite','replace');
  }
  function applyMasctots(settings){
    document.querySelectorAll('main section[data-section]').forEach(section=>{
      const source=artForSection(section.id,settings),heading=section.querySelector(':scope > .section-heading, :scope > .mood-intro');
      if(source&&heading&&!heading.querySelector('.romance-mascot')){const copy=heading.querySelector(':scope > div:first-of-type')||heading;mascot(copy,source,'heading',section.dataset.section||'')}
    });
    // Keep the weekly discount badge immediately below its own mascot, not at the far end of the heading.
    const weeklyCopy=document.querySelector('#weekly-deal .section-heading > div');
    const weeklyBadge=document.querySelector('#weekly-deal .weekly-deal-badge');
    if(weeklyCopy&&weeklyBadge&&weeklyBadge.parentNode!==weeklyCopy)weeklyCopy.appendChild(weeklyBadge);
    // Dynamic category navigation and book cards also get the category's mascot.
    document.querySelectorAll('#homeCategoryNav a').forEach(link=>{
      const route=new URL(link.href,location.href).searchParams;
      // Custom book shelves link by their page ID, whereas classic genre chips link by category.
      const page=route.get('page'),category=route.get('category');
      const art=(page==='genre-comics'&&!((settings.sectionMascots||{})['genre-comics'])?picture(425905):'')||(page&&artForSection(page,settings))||(category&&categoryImage(category,settings));
      if(art&&!link.querySelector('.romance-mascot'))mascot(link,art,'chip');
    });
    document.querySelectorAll('.category-chip[data-category]').forEach(chip=>{
      const name=chip.dataset.category,art=categoryImage(name,settings);
      if(art&&!chip.querySelector('.romance-mascot,.raf-book-ribbon-icon'))mascot(chip,art,'catalog');
    });
    document.querySelectorAll('.book-card .book-category').forEach(el=>{
      const category=Array.from(el.childNodes).filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('').trim();
      const art=categoryImage(category,settings);
      if(art&&!el.querySelector('.romance-mascot'))mascot(el,art,'book');
    });
    document.querySelectorAll('#siteMapNodes .site-map-shelf[data-map-target]').forEach(link=>{
      const page=link.dataset.mapTarget,sectionId=link.dataset.mapSection||'',category=link.dataset.mapCategory||'',plank=link.querySelector(':scope > .shelf-plank');
      const art=(sectionId&&artForSection(sectionId,settings))||(page==='genre-romantic'?'/assets/sections/romance-panel.svg':artForSection(page,settings))||(category&&categoryImage(category,settings));
      // Display the mascot *instead of* the generic glyph; never remove the clickable link or its name.
      if(art&&plank){if(plank.firstChild?.nodeType===Node.TEXT_NODE)plank.firstChild.textContent='';mascot(plank,art,'map');}
    });
    // Additional supplied service scenes are used only in their matching interfaces.
    const serviceArt=[
      ['#services .service-borrow',425916],
      ['#services .service-trade',425917],
      ['#services .service-used',425910],
      ['#services .service-return',425918],
      ['#rentalRecommendationForm',425922],
      ['#readerRequestForm',425925]
    ];
    serviceArt.forEach(([selector,number])=>{
      // Generated service cards use the very same original mascot renderer.
      document.querySelectorAll(selector).forEach(host=>{
        mascot(host,host.dataset.customServiceImage||picture(number),'service');
      });
    });
    const cartHead=document.querySelector('#cartDrawer .panel-head > div:first-child');
    if(cartHead)mascot(cartHead,picture(425920),'tiny');
    // A small *illustration* inside the site-map dialogue; its original clickable logo stays unchanged.
    const siteMapHeader=document.querySelector('#siteMapDialog .site-map-dialog-head > div:first-child');
    if(siteMapHeader)mascot(siteMapHeader,picture(425921),'dialog');
  }
  function update(){const settings=siteSettings();applyMasctots(settings);positionCardControls();applyIcons()}
  let scheduled=false;
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;update()})}
  function init(){
    const searchHotkey=document.querySelector('.search-box kbd');
    if(searchHotkey)searchHotkey.remove(); // The stray key legend wasn't an input control.
    new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
    window.addEventListener('storage',event=>{if(!event.key||event.key==='el3rab-v2-site-data')schedule()});
    window.addEventListener('el3rab-language-change',schedule);
    schedule();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
