/* Task 52: generate safe linked paper/PDF/audio editions from one book editor. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_LINKED_EDITIONS=api})(typeof globalThis==='undefined'?null:globalThis,function(){
  'use strict';
  const editions=[['paper','ورقي'],['pdf','PDF'],['audio','كتاب صوتي']];
  const codeSuffix=type=>type==='PDF'?'PDF':type==='كتاب صوتي'?'AUDIO':['ورقي','مدرسي'].includes(type)?'PRINT':'';
  const stripSuffix=value=>String(value||'').trim().replace(/-(?:PRINT|PDF|AUDIO)$/i,'');
  const nonnegative=value=>Math.max(0,Number(value)||0);
  function upsert(products,primary,rawPrices={},skuFor=()=>'',stamp=Date.now()){
    if(!primary||!String(primary.id||'').trim())throw Error('Primary book ID required');
    const requested=editions.filter(([key])=>rawPrices[key]!==''&&rawPrices[key]!=null&&Number.isFinite(Number(rawPrices[key]))&&Number(rawPrices[key])>=0);
    const next=(Array.isArray(products)?products:[]).map(book=>({...book}));
    const workId=primary.workId||((requested.some(([,type])=>type!==primary.type))?'work-'+primary.id:'');
    let base={...primary,...(workId?{workId}:{})};
    // Task 48: one work code, distinct suffixes for each edition. Reuse the
    // established work code on subsequent edits; never allocate one per format.
    const workSku=stripSuffix(base.workSku||base.sku)||stripSuffix(skuFor(base.category,base.title,base.id));
    if(workSku && codeSuffix(base.type))base={...base,workSku,sku:workSku+'-'+codeSuffix(base.type)};
    const mainPrice=requested.find(([,type])=>type===base.type);
    if(mainPrice && !(Number(base.oldPrice)>Number(base.price)))base.price=nonnegative(rawPrices[mainPrice[0]]);
    const original=next.findIndex(item=>item.id===base.id);
    if(original>=0)next[original]=base;else next.unshift(base);
    const created=[]; const updated=[];
    for(const [key,type] of requested){
      if(type===base.type)continue;
      let i=next.findIndex(item=>item.id!==base.id&&item.workId===workId&&item.type===type);
      if(i>=0){const existing=next[i];next[i]={...existing,workSku,sku:workSku+'-'+codeSuffix(type),price:nonnegative(rawPrices[key]),title:base.title,author:base.author,publisher:base.publisher||'',category:base.category,bookSectionId:base.bookSectionId,language:base.language,series:base.series,seriesEffect:base.seriesEffect,coverImage:base.coverImage||existing.coverImage,fullPdfSource:base.fullPdfSource||existing.fullPdfSource,fullAudioSource:base.fullAudioSource||existing.fullAudioSource,pdfChapters:base.pdfChapters||existing.pdfChapters||[],audioChapters:base.audioChapters||existing.audioChapters||[],pdfPageCount:base.pdfPageCount||existing.pdfPageCount||0,pdfSampleSource:base.pdfSampleSource||existing.pdfSampleSource,audioSampleSource:base.audioSampleSource||existing.audioSampleSource,audioSampleStartSeconds:base.audioSampleStartSeconds??existing.audioSampleStartSeconds,audioSampleEndSeconds:base.audioSampleEndSeconds??existing.audioSampleEndSeconds,pdfSampleStartPage:base.pdfSampleStartPage??existing.pdfSampleStartPage,pdfSampleEndPage:base.pdfSampleEndPage??existing.pdfSampleEndPage};updated.push(next[i].id);continue;}
      const id=base.id+'-'+key;
      if(next.some(item=>item.id===id))throw Error('Conflicting edition ID '+id);
      const sibling={...base,id,workSku,sku:workSku+'-'+codeSuffix(type),type,price:nonnegative(rawPrices[key]),oldPrice:0,stockUnlimited:true,stockQuantity:null,weeklySales:0,createdAt:new Date(stamp).toISOString()};
      next.push(sibling);created.push(id);
    }
    const relevant=new Set([base.id,...next.filter(book=>workId&&book.workId===workId).map(book=>book.id)]);
    const assigned=new Set();
    for(const product of next.filter(book=>relevant.has(book.id))){
      if(!product.sku)continue;
      if(assigned.has(product.sku)||next.some(other=>!relevant.has(other.id)&&other.sku===product.sku))throw Error('Conflicting book edition code '+product.sku);
      assigned.add(product.sku);
    }
    return {products:next,primary:base,created,updated};
  }
  return Object.freeze({upsert});
});
