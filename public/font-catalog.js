/* Patch 15 · Task 35 — offline-only font catalog.
 * Run INSTALL-LOCAL-FONTS-WINDOWS.cmd once to install into assets/fonts.
 * Arabic: 57 families, 42 bold styles and one Cairo medium style.
 * English: 100 distinct families. This page NEVER calls a font CDN.
 */
(() => {
  'use strict';
  const arabicNames = `Tajawal|Rubik|Cairo|IBM Plex Sans Arabic|Noto Nastaliq Urdu|Almarai|Readex Pro|Lateef|Baloo Bhaijaan 2|Vazirmatn|El Messiri|Noto Sans Arabic|Zain|Qahiri|Kufam|Noto Kufi Arabic|Amiri|Harmattan|Noto Naskh Arabic|Aref Ruqaa|Changa|Scheherazade New|Alexandria|Gulzar|Alkalami|Jomhuria|Lalezar|Mada|Handjet|Reem Kufi|Marhey|Lemonada|Beiruti|Aref Ruqaa Ink|Blaka|Alyamama|Fustat|Rakkas|Blaka Hollow|Blaka Ink|Markazi Text|Cairo Play|Ruwudu|Amiri Quran|Mirza|Alan Sans|Cascadia Code|Badeen Display|Katibeh|Playpen Sans Arabic|Oi|Reem Kufi Fun|Reem Kufi Ink|Estedad|Cascadia Mono|Vibes|Parastoo`.split('|');
  const englishNames = `Roboto|Open Sans|Lato|Montserrat|Poppins|Inter|Nunito|Source Sans 3|Oswald|Raleway|Ubuntu|Merriweather|Playfair Display|PT Sans|PT Serif|Noto Sans|Noto Serif|Work Sans|Fira Sans|Fira Code|IBM Plex Sans|IBM Plex Serif|Roboto Slab|Roboto Mono|Quicksand|Manrope|DM Sans|DM Serif Display|Libre Baskerville|Libre Franklin|Arimo|Cabin|Karla|Mulish|Rubik|Josefin Sans|Barlow|Barlow Condensed|Barlow Semi Condensed|Bitter|Anton|Archivo|Archivo Black|Arvo|Asap|Assistant|Bebas Neue|Cinzel|Cormorant Garamond|Crimson Text|Dancing Script|Dosis|EB Garamond|Exo 2|Figtree|Fraunces|Great Vibes|Hind|Inconsolata|Indie Flower|Jost|Kanit|Lemon|Lexend|Libre Caslon Text|Lilita One|Lobster|Lora|M PLUS 1p|Maven Pro|Merriweather Sans|Monda|Nanum Gothic|Noto Sans Display|Old Standard TT|Orbitron|Outfit|Oxygen|Pacifico|Passion One|Patrick Hand|Permanent Marker|Philosopher|Play|Plus Jakarta Sans|Poiret One|Prompt|Public Sans|Rajdhani|Red Hat Display|Red Hat Text|Righteous|Rokkitt|Saira|Sarabun|Satisfy|Signika|Slabo 27px|Space Grotesk|Space Mono|Spectral|Teko|Titillium Web|Tinos|Ubuntu Condensed|Unbounded|Varela Round|Vollkorn|Yanone Kaffeesatz|Zilla Slab`.split('|').slice(0,100);
  const arabic = arabicNames.map((family, i) => ({id: 'raf-ar-'+i, family, weight: 400, language: 'ar', label: family}));
  const singleWeightFamilies = new Set(['Qahiri','Gulzar','Alkalami','Jomhuria','Lalezar','Blaka','Rakkas','Blaka Hollow','Blaka Ink','Amiri Quran','Badeen Display','Katibeh','Oi','Reem Kufi Ink','Vibes']);
  const boldFamilies=arabicNames.filter(family=>!singleWeightFamilies.has(family));
  boldFamilies.forEach((family,i)=>arabic.push({id:'raf-ar-bold-'+i,family,weight:700,language:'ar',label:family+' — عريض (700)'}));
  arabic.push({id:'raf-ar-medium-cairo',family:'Cairo',weight:500,language:'ar',label:'Cairo — متوسط (500)'});
  const english = englishNames.map((family,i) => ({id:'raf-en-'+i, family, weight:400,language:'en',label:family}));
  const rows = [...arabic,...english], byId = new Map(rows.map(row=>[row.id,row]));
  const loading = new Map(), safeFamily = family => /^[-\w\s.+]+$/.test(String(family||'')) && String(family||'').length < 90;
  function resolve(id){return byId.get(String(id||'')) || null}
  function familyFont(family){return safeFamily(family)?'"'+family.replace(/"/g,'')+'"':'Arial'}
  function locallyAvailable(family){
    const names=window.RAF_LOCAL_FONT_MANIFEST?.families;
    return Array.isArray(names)&&names.includes(family);
  }
  function ensureFamily(family,weight=400){
    if(!safeFamily(family)||!rows.some(row=>row.family===family)||!locallyAvailable(family))return Promise.resolve(false);
    const key=family+':'+weight;
    if(loading.has(key))return loading.get(key);
    // local-fonts.css contains local @font-face sources only. Never fetch a CDN.
    const promise=document.fonts?.load
      ? document.fonts.load((Number(weight)||400)+' 16px '+familyFont(family),'على الرف 123 ABC').then(faces=>faces.length>0).catch(()=>false)
      : Promise.resolve(false);
    loading.set(key,promise);return promise;
  }
  function ensure(id){const row=resolve(id);return row?ensureFamily(row.family,row.weight):Promise.resolve(false)}
  function fillSelect(select){
    if(!select||select.dataset.rafFontCatalog==='1')return;
    select.dataset.rafFontCatalog='1';
    const prev=select.value;
    const labelArabic=document.createElement('optgroup');labelArabic.label='عربي — 57 عائلة + 43 نمط وزني';labelArabic.dataset.rafFontCatalog='ar';
    const labelEnglish=document.createElement('optgroup');labelEnglish.label='English — 100 font families';labelEnglish.dataset.rafFontCatalog='en';
    for(const row of arabic){const option=document.createElement('option');option.value=row.id;option.textContent=row.label;labelArabic.append(option)}
    for(const row of english){const option=document.createElement('option');option.value=row.id;option.textContent=row.label;labelEnglish.append(option)}
    select.append(labelArabic,labelEnglish);
    if(prev&&[...select.options].some(o=>o.value===prev))select.value=prev;
  }
  function renderPreview(select){
    if(!select||select.dataset.rafFontPreview==='1')return;
    select.dataset.rafFontPreview='1';
    const block=document.createElement('div');block.className='raf-font-catalog-preview';block.setAttribute('aria-live','polite');
    const sample=document.createElement('span');sample.className='raf-font-sample';
    const info=document.createElement('small');info.className='raf-font-catalog-info';
    block.append(sample,info);select.insertAdjacentElement('afterend',block);
    let latest=0;
    async function render(){
      const mark=++latest,row=resolve(select.value),family=row?.family||select.value;
      sample.textContent=row?.language==='en'?'The quick brown fox jumps over the lazy dog':'على الرف — رحلة جميلة بين صفحات الكتب';
      sample.style.fontFamily=familyFont(family)+', Tahoma, sans-serif';
      sample.style.fontWeight=String(row?.weight||400);
      if(row){info.textContent='جاري فتح الخط المحلي '+row.label+'…';const ok=await ensure(row.id);if(mark===latest)info.textContent=ok?row.label+' — مثبت محليًا':'الخط مش مثبت محليًا؛ شغّل INSTALL-LOCAL-FONTS-WINDOWS.cmd';}
      else info.textContent='معاينة الخط المحدد';
    }
    select.addEventListener('change',render);render();
  }
  function setup(){
    for(const id of ['siteHeadingFont','siteBodyFont','newSectionFont','rafGiftFontSelect']){
      const select=document.getElementById(id);if(!select)continue;
      fillSelect(select);if(id!=='newSectionFont'&&id!=='rafGiftFontSelect')renderPreview(select);
      // Local font faces are fetched only from this site; Gift Card has its own live preview.
      select.addEventListener('change',()=>{const row=resolve(select.value);if(row)ensure(row.id)});
    }
    const gift=document.getElementById('rafGiftFontSelect');if(gift){
      const note=document.createElement('small');note.className='raf-font-catalog-hint';
      note.textContent='100 اختيار عربي (57 عائلة + 43 نمط وزني) و100 عائلة إنجليزية. الخطوط محلية فقط؛ يلزم تشغيل مُثبّت الخطوط مرة واحدة قبل الاستخدام، وبعدها تشتغل من غير إنترنت.';
      gift.closest('label')?.insertAdjacentElement('afterend',note);
    }
  }
  window.RAF_FONT_CATALOG={arabic,english,rows,resolve,ensure,ensureFamily,familyFont,fillSelect,setup};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
