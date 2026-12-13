(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_PROMOTION_SCOPE=api;
})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const text=value=>String(value??'').trim();
 const lower=value=>text(value).toLocaleLowerCase();
 const departments=[
  ['books','كتب ورقية','Printed books'],['pdfBooks','كتب PDF','PDF books'],['audioBooks','كتب صوتية','Audiobooks'],
  ['borrowBooks','الاستعارة','Borrowing'],['tradeBooks','المقايضة','Book exchange'],['usedBooks','المستعمل','Used books'],
  ['studyBooks','كتب دراسية','Study books'],['stickers','استيكرز','Stickers'],['bookmarks','بوكمارك','Bookmarks'],
  ['coffee','القهوة','Coffee'],['giftCards','بطاقات هدايا','Gift cards'],['other','منتجات أخرى','Other products']
 ].map(([id,ar,en])=>({id,ar,en}));
 const includes=(v,terms)=>terms.some(term=>v.includes(term));
 function departmentOf(product){
  const type=lower(product.type),category=lower(product.category);
  if(includes(type,['pdf','رقمي','ebook','e-book']))return 'pdfBooks';
  if(includes(type,['صوتي','audio','audiobook']))return 'audioBooks';
  if(includes(type,['استعارة','borrow','rental']))return 'borrowBooks';
  if(includes(type,['مقايضة','تبادل','trade','swap','exchange']))return 'tradeBooks';
  if(includes(type,['مستعمل','used','second hand','second-hand']))return 'usedBooks';
  if(includes(type,['دراسة','مدرسي','دراسي','study']))return 'studyBooks';
  if(includes(type,['sticker','استيكر'])||includes(category,['sticker','استيكر']))return 'stickers';
  if(includes(type,['bookmark','book mark','فاصل كتاب','فواصل'])||includes(category,['bookmark','book mark','فواصل']))return 'bookmarks';
  if(includes(type,['coffee','قهوة'])||includes(category,['coffee','قهوة']))return 'coffee';
  if(includes(type,['gift card','giftcard','بطاقة هدية'])||includes(category,['gift card','بطاقة هدية']))return 'giftCards';
  if(includes(type,['ورقي','print','book','كتاب']))return 'books';
  if(!type&&product.workId)return 'books';
  return 'other';
 }
 // Preserve the pre-P48 main-section interpretation for existing saved offer scopes.
 function mainSection(product){
  if(text(product.mainSection))return text(product.mainSection);
  if(text(product.mainSectionId))return text(product.mainSectionId);
  return ['books','pdfBooks','audioBooks','borrowBooks','tradeBooks','usedBooks','studyBooks'].includes(departmentOf(product))?'الكتب':text(product.type)||'غير مصنف';
 }
 function categoryPath(product){
  const path=product.categoryPath||product.categoryHierarchy||product.categoriesPath;
  return Array.isArray(path)?path.map(text).filter(Boolean):[];
 }
 function section1(product){return text(categoryPath(product)[0]||product.section1||product.category||'');}
 function section2(product){return text(categoryPath(product)[1]||product.section2||product.subcategory||product.subCategory||'');}
 function section3(product){return text(categoryPath(product)[2]||product.section3||product.subcategory2||product.subCategory2||'');}
 function tags(product){return Array.isArray(product.tags)?product.tags.map(text).filter(Boolean):text(product.tags||product.keywords).split(/[,،;]/).map(text).filter(Boolean);}
 function values(product,field){
  switch(field){
   case 'department':return [departmentOf(product)];
   case 'type':return [text(product.type)];
   case 'main':return [mainSection(product)];
   case 'sub1':return [section1(product)];
   case 'sub2':return [section2(product)];
   case 'sub3':return [section3(product)];
   case 'author':return [text(product.author)];
   case 'series':return [text(product.series)];
   case 'title':return [text(product.title)];
   case 'tag':return tags(product);
   case 'sku':return [text(product.sku).toUpperCase()];
   case 'product':return [text(product.id)];
  }return [];
 }
 function tokens(value){
  const list=Array.isArray(value)?value:String(value||'').split(/[\n\r,،;]+/);
  return [...new Set(list.map(text).filter(Boolean))];
 }
 function matchOne(product,field,expected){
  const desired=tokens(expected).map(v=>field==='sku'?v.toUpperCase():lower(v));
  if(!desired.length)return true;
  return values(product,field).some(v=>desired.includes(field==='sku'?v.toUpperCase():lower(v)));
 }
 function number(product,field){
  if(field==='price'){
   const p=product.priceAfterOffer??product.salePrice??product.discountedPrice??product.price;
   return Number(p);
  }
  return Number(product.salesCount??product.totalSales??product.soldQuantity??product.weeklySales??0);
 }
 function validBoundary(raw){return raw!==''&&raw!==null&&raw!==undefined&&Number.isFinite(Number(raw));}
 function dateOf(product){
  const d=String(product.createdAt||product.addedAt||product.publishedAt||'').slice(0,10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d)?d:'';
 }
 function groupMatches(product,group){
  const filter=group||{};
  for(const field of ['department','type','main','sub1','sub2','sub3','author','series','title','tag']){
   if(tokens(filter[field]).length&&!matchOne(product,field,filter[field]))return false;
  }
  if(tokens(filter.includeSkus).length&&!matchOne(product,'sku',filter.includeSkus))return false;
  if(tokens(filter.excludeSkus).length&&matchOne(product,'sku',filter.excludeSkus))return false;
  if(validBoundary(filter.priceMin)&&!(number(product,'price')>=Number(filter.priceMin)))return false;
  if(validBoundary(filter.priceMax)&&!(number(product,'price')<=Number(filter.priceMax)))return false;
  if(validBoundary(filter.soldMin)&&!(number(product,'sales')>=Number(filter.soldMin)))return false;
  if(validBoundary(filter.soldMax)&&!(number(product,'sales')<=Number(filter.soldMax)))return false;
  if(text(filter.dateFrom)&&(!dateOf(product)||dateOf(product)<filter.dateFrom))return false;
  if(text(filter.dateTo)&&(!dateOf(product)||dateOf(product)>filter.dateTo))return false;
  return true;
 }
 function matches(product,scope){return (Array.isArray(scope?.groups)?scope.groups:[]).some(group=>groupMatches(product,group));}
 function options(products,field,filter={}){
  if(field==='department')return [...departments.map(dep=>dep.id),...new Set((products||[]).map(p=>departmentOf(p)).filter(id=>!departments.some(dep=>dep.id===id)))];
  const fields=['department','type','main','sub1','sub2','sub3','author','series','title','tag'];
  const rows=(products||[]).filter(p=>fields.every(key=>!filter[key]||values(p,key).some(v=>lower(v)===lower(filter[key]))));
  return [...new Set(rows.flatMap(p=>values(p,field)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
 }
 return {matches,groupMatches,options,departments,departmentOf,mainSection,section1,section2,section3,tokens,values};
});
