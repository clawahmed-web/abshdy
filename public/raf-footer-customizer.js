(() => {
  "use strict";
  const footer=document.getElementById("siteMap"),section=footer?.querySelector(".footer-map"),links=section?.querySelector("div");if(!footer||!section||!links)return;
  const originalHtml=links.innerHTML,heading=section.querySelector("strong"),originalHeading=heading?.textContent;
  const read=()=>{try{return JSON.parse(localStorage.getItem("el3rab-v2-site-data")||"{}").settings?.footerNavigation||null}catch(_){return null}};
  const english=()=>String(document.documentElement.lang||"ar").toLowerCase().startsWith("en");
  function render(){
    const settings=read();if(!settings||!Array.isArray(settings.links)){links.innerHTML=originalHtml;if(heading)heading.textContent=originalHeading;footer.style.removeProperty("--raf-footer-scale");return}
    const scale=Math.max(1,Math.min(1.7,Number(settings.fontScale||125)/100));footer.style.setProperty("--raf-footer-scale",String(scale));
    if(heading)heading.textContent=(english()?settings.titleEn:settings.titleAr)||originalHeading;
    links.replaceChildren();
    for(const row of settings.links){if(row.enabled===false||!/^[-_A-Za-z0-9]+$/.test(row.id||""))continue;const a=document.createElement("a");a.href="/?page="+encodeURIComponent(row.id);a.textContent=(english()?row.titleEn:row.titleAr)||row.titleAr||row.id;links.append(a)}
  }
  window.addEventListener("storage",e=>{if(e.key==="el3rab-v2-site-data")render()});
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
