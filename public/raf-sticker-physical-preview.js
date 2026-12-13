(function(root){'use strict';
 const CARD_CM=8.56,BASE_PX_PER_CM=96/2.54,KEY='raf-sticker-screen-scale-v100';
 const weak=new WeakMap();
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 function computePixels(cm,scale){return Math.round(cm*BASE_PX_PER_CM*clamp(scale,.45,2.75));}
 function parseScale(){try{const v=Number(localStorage.getItem(KEY));return v>0?clamp(v,.45,2.75):1}catch(_){return 1}}
 function saveScale(s){try{localStorage.setItem(KEY,String(s))}catch(_){/* Private browser; still works for current page. */}}
 function create(host){
   host.innerHTML='<div class="raf-sticker-physical-controls" dir="rtl"><strong>عاين مقاس الاستيكر بالحجم الحقيقي بعد معايرة الشاشة</strong><label for="rafStickerScreenScale">اضبط طول البطاقة المرجعية لحد ما يساوي كارت بنكي حقيقي (8.56 سم): <output id="rafStickerScalePercent">100%</output></label><input type="range" id="rafStickerScreenScale" min="45" max="275" step="1" value="100" aria-label="معايرة حجم العرض الحقيقي"/><div class="raf-sticker-physical-card" aria-label="بطاقة مرجعية رأسية بطول 8.56 سم"><span>بطاقة مرجعية<br/>8.56 سم طول</span></div><button type="button" id="rafStickerResetCalibration">إعادة ضبط المعايرة</button><p class="raf-sticker-calibration-warning">قبل المعايرة الحجم تقريبي، لأن أحجام بكسل الشاشة تختلف بين الأجهزة. بعد المطابقة تقدر تقيس 1:1 بالمسطرة. الاستيكر الكبير قد يحتاج تمرير أفقي على الموبايل.</p></div><div class="raf-sticker-physical-scroll" role="region" tabindex="0" aria-label="معاينة الاستيكر بالمقاس المحدد، مرر أفقيًا إذا لزم"><div class="raf-sticker-physical-stage"><div class="raf-sticker-physical-demo"><img src="assets/rafawy-mascot.png" alt="شكل توضيحي للاستكر" loading="lazy"></div></div></div><p class="raf-sticker-physical-readout" aria-live="polite"></p>';
   const item={host,scale:parseScale(),cm:4,price:10,objectUrl:null,art:host.querySelector('img')};
   host.querySelector('#rafStickerScreenScale').value=String(Math.round(item.scale*100));
   host.querySelector('#rafStickerScreenScale').addEventListener('input',e=>{item.scale=clamp(Number(e.target.value)/100,.45,2.75);saveScale(item.scale);paint(item)});
   host.querySelector('#rafStickerResetCalibration').addEventListener('click',()=>{item.scale=1;saveScale(1);host.querySelector('#rafStickerScreenScale').value='100';paint(item)});
   weak.set(host,item);return item;
 }
 function paint(item){const px=computePixels(item.cm,item.scale);
   item.host.querySelector('.raf-sticker-physical-demo').style.width=px+'px';item.host.querySelector('.raf-sticker-physical-demo').style.height=px+'px';
   item.host.querySelector('.raf-sticker-physical-card').style.width=computePixels(5.398,item.scale)+'px';
   item.host.querySelector('.raf-sticker-physical-card').style.height=computePixels(CARD_CM,item.scale)+'px';
   item.host.querySelector('#rafStickerScalePercent').textContent=Math.round(item.scale*100)+'%';
   item.host.querySelector('.raf-sticker-physical-readout').textContent=item.cm+' × '+item.cm+' سم • '+item.price+' جنيه للقطعة • '+px+' بكسل على جهازك بعد المعايرة';
 }
 function show(host,size){if(!host||!size)return;const item=weak.get(host)||create(host);
   item.cm=Number(size.widthCm)||4;item.price=Number(size.unitPrice)||0;paint(item);
 }
 function showArtwork(host,file){const item=host&&(weak.get(host)||create(host));if(!item)return;
   if(item.objectUrl){URL.revokeObjectURL(item.objectUrl);item.objectUrl=null}
   if(file&&file.type.startsWith('image/')&&file.type!=='image/svg+xml'&&file.size<12*1024*1024){item.objectUrl=URL.createObjectURL(file);item.art.src=item.objectUrl;item.art.alt='معاينة التصميم المرفوع';}
   else {item.art.src='assets/rafawy-mascot.png';item.art.alt='شكل توضيحي لمقاس الاستيكر'}
 }
 root.RAF_STICKER_PHYSICAL_PREVIEW={show,showArtwork,computePixels,CARD_CM,BASE_PX_PER_CM};
 if(typeof module==='object'&&module.exports)module.exports=root.RAF_STICKER_PHYSICAL_PREVIEW;
})(typeof window!=='undefined'?window:globalThis);
