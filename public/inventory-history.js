/* Local inventory snapshots for subsequent period comparisons. Browser-only, non-transactional. */
(()=>{'use strict';
  const storageKey='el3rab-v2-inventory-snapshots';
  function read(){try{const list=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(list)?list:[]}catch(_){return[]}}
  function stock(product){if(product.stockQuantity==null||product.stockQuantity==='')return null;const n=Number(product.stockQuantity);return Number.isFinite(n)?n:null}
  function record(products,at){
    const list=read(),last=new Map();for(const row of list)last.set(String(row.id),row);
    const stamp=at||new Date().toISOString();let changed=0;
    for(const product of products||[]){
      if(!product||!product.id)continue;
      const id=String(product.id),quantity=stock(product),prev=last.get(id);
      if(prev&&prev.quantity===quantity&&prev.sku===String(product.sku||''))continue;
      const next={id,sku:String(product.sku||''),title:String(product.title||''),category:String(product.category||''),language:String(product.language||'ar'),quantity,at:stamp};list.push(next);last.set(id,next);changed++;
    }
    if(changed){try{localStorage.setItem(storageKey,JSON.stringify(list.slice(-20000)))}catch(error){console.warn('Inventory snapshot could not be saved',error)}}
    return changed;
  }
  function at(history,id,before){let found=null;const timestamp=Number(before);for(const row of history){if(String(row.id)!==String(id))continue;const time=Date.parse(row.at);if(time<=timestamp&&(!found||Date.parse(found.at)<time))found=row}return found?found.quantity:undefined}
  window.RAF_INVENTORY_HISTORY={read,record,at,storageKey};
})();
