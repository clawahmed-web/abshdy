(() => {
  "use strict";
  const dataKey="el3rab-v2-site-data", root=document.getElementById("services"), grid=root?.querySelector(".service-grid");
  if(!root||!grid)return;
  const original=Array.from(grid.children);
  function settings(){try{const data=JSON.parse(localStorage.getItem(dataKey)||"{}");return Array.isArray(data?.settings?.serviceCards)?data.settings.serviceCards:[]}catch(_){return[]}}
  function english(){return document.documentElement.lang.toLowerCase().startsWith("en")}
  const label=(card,field)=>english()?card[field+"En"]||card[field+"Ar"]||"":card[field+"Ar"]||card[field+"En"]||"";
  // Reuse the original service-card DOM, including its button, icon, type scale,
  // glow and responsive rules. Never invent a separate markup for custom cards.
  function makeCard(card){
    if(!card||!/^[-_a-zA-Z0-9]+$/.test(card.target||""))return null;
    const allowedStyles={borrow:"service-borrow",trade:"service-trade",used:"service-used",return:"service-return"};
    const style=allowedStyles[card.style]||"service-borrow";
    const template=original.find(node=>node.classList.contains(style)&&node.querySelector(':scope > button')) || original[0];
    if(!template)return null;
    const art=template.cloneNode(true);
    art.classList.add('raf-service-custom'); // Hook for assigning uploaded artwork only, not a separate visual style.
    // Keep the same original color/shape unless the owner requested a custom glow.
    if(/^#[\da-fA-F]{6}$/.test(card.color||""))art.style.setProperty('--service-glow',card.color);
    const icon=art.querySelector(':scope > .service-icon');
    const icons=["↗","⇄","♧","↩","✦","☕","★","♥","▣"];
    if(icon)icon.textContent=icons.includes(card.icon)?card.icon:"↗";
    const caption=art.querySelector(':scope > small');
    const title=art.querySelector(':scope > h3');
    const description=art.querySelector(':scope > p');
    if(caption)caption.textContent=label(card,'caption');
    if(title)title.textContent=label(card,'name');
    if(description)description.textContent=label(card,'description');
    // An uploaded image occupies the same mascot position as original cards.
    // The existing mascot renderer resolves local media: keys and fallbacks.
    if(card.image && (/^https:\/\//i.test(card.image)||/^\/(?:assets\/|images\/)/.test(card.image)||card.image.startsWith('media:'))){
      art.dataset.customServiceImage=card.image;
    }
    const button=art.querySelector(':scope > button');
    if(button){
      // Semantic hook only; there is deliberately no separate CSS for this class.
      button.classList.add('raf-service-link');
      // This is a custom destination, not the old borrow/trade/used dialog.
      button.removeAttribute('data-service');
      const text=(english()?(card.linkLabelEn||card.linkLabelAr||'Explore'):(card.linkLabelAr||card.linkLabelEn||'اعرف التفاصيل')).replace(/[←→]\s*$/g,'').trim();
      const arrow=document.createElement('span');arrow.textContent=english()?'→':'←';
      button.replaceChildren(document.createTextNode(text+' '),arrow);
      const allowedCustom=/^\/(?!\/)[^\s]*$/.test(card.customUrl||'')||/^https:\/\/[^\s]+$/i.test(card.customUrl||'');
      const destination=allowedCustom?card.customUrl:'/?page='+encodeURIComponent(card.target);
      button.addEventListener('click',()=>{
        if(/^https:\/\//i.test(destination))window.open(destination,'_blank','noopener,noreferrer');
        else window.location.assign(destination);
      });
    }
    return art;
  }
  // No carousel or hidden pages: all original and new services are visible together.
  // Each new card is a clone of the ORIGINAL HTML service-card, not a separate template.
  let lastSignature="";
  function render(){
    const signature=JSON.stringify([settings(),english()]);
    if(signature===lastSignature)return;
    lastSignature=signature;
    const oldScroll=grid.scrollLeft;
    const custom=settings().map(makeCard).filter(Boolean);
    grid.replaceChildren(...original,...custom);
    grid.scrollLeft=oldScroll;
    grid.querySelectorAll('.service-card').forEach(card=>{card.hidden=false;card.removeAttribute('aria-hidden')});
  }
  window.addEventListener("storage",event=>{if(event.key===dataKey)render()});
  window.addEventListener("raf:library-stock-updated",render);
  document.addEventListener("raf:service-cards-changed",render);
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
