/* Patch 106 — Extend existing community-review section and book series with curated reader photos and future releases. */
(()=>{'use strict';const dataKey='el3rab-v2-site-data';const read=()=>{try{return JSON.parse(localStorage.getItem(dataKey)||'{}')}catch{return {}}};
 const media=window.EL3RAB_MEDIA;let urls=[];
 function safeImage(value){value=String(value||'');return /^https:\/\/[^\s]+$/i.test(value)||/^\/(?:assets|images)\/[^\s]+$/i.test(value)||/^media:[\w-]+$/i.test(value)?value:''}
 async function image(img,source){if(source.startsWith('media:')&&media){try{const blob=await media.get(source.slice(6));if(!img.isConnected||!blob||!/^image\/(png|jpeg|webp|gif)$/.test(blob.type))return;const url=URL.createObjectURL(blob);urls.push(url);img.src=url}catch{}}else img.src=source}
 function clearUrls(){for(const url of urls)URL.revokeObjectURL(url);urls=[]}
 function gallery(){const parent=document.getElementById('libraryReviews')||document.getElementById('libraryReviewList')?.closest('section');if(!parent)return;
  let host=document.getElementById('rafCommunityGallery');if(!host){host=document.createElement('section');host.id='rafCommunityGallery';host.className='raf-community-gallery';parent.append(host)}host.replaceChildren();clearUrls();
  const entries=read().settings?.communityShowcase||[];const approved=Array.isArray(entries)?entries.filter(x=>x?.approved&&x?.consent&&safeImage(x.image)).slice(-20).reverse():[];
  if(!approved.length){host.hidden=true;return}host.hidden=false;
  const title=document.createElement('h3');title.textContent='صور قراء على الرف';const caption=document.createElement('p');caption.textContent='صور منشورة بموافقة أصحابها، بعد مراجعة الإدارة.';host.append(title,caption);
  const grid=document.createElement('div');grid.className='raf-community-gallery-grid';for(const item of approved){const article=document.createElement('article'),img=document.createElement('img'),text=document.createElement('p');img.alt='صورة من قارئ المكتبة';img.loading='lazy';text.textContent=String(item.caption||'من مكتبة على الرف').slice(0,180);article.append(img,text);grid.append(article);image(img,safeImage(item.image))}host.append(grid);
 }
 function upcoming(){const parent=document.getElementById('series');if(!parent)return;let host=document.getElementById('rafUpcomingBooks');if(!host){host=document.createElement('section');host.className='raf-upcoming-books';host.id='rafUpcomingBooks';parent.append(host)}host.replaceChildren();
  const data=read(),entries=Array.isArray(data.settings?.upcomingReleases)?data.settings.upcomingReleases:[];
  const items=entries.filter(x=>x&&x.title&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,24);if(!items.length){host.hidden=true;return}host.hidden=false;
  const title=document.createElement('h3');title.textContent='إصدارات منتظرة';host.append(title);
  const grid=document.createElement('div');grid.className='raf-upcoming-list';for(const item of items){const row=document.createElement('article'),label=document.createElement('strong'),date=document.createElement('time'),small=document.createElement('p');label.textContent=String(item.title).slice(0,130);date.dateTime=item.date;date.textContent='الموعد المعلن: '+item.date;small.textContent=String(item.note||'موعد مبدئي قابل للتغيير من الإدارة').slice(0,180);row.append(label,date,small);
    if(item.productId&&Array.isArray(data.products)&&data.products.some(p=>p.id===item.productId)){const a=document.createElement('a');a.href='/?page=catalog&book='+encodeURIComponent(item.productId);a.textContent='شاهد الكتاب في الكتالوج';row.append(a)}grid.append(row)}host.append(grid);
 }
 function render(){gallery();upcoming()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
 window.addEventListener('storage',e=>{if(e.key===dataKey)render()});document.addEventListener('raf:site-data-updated',render);
})();
