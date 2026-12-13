/* Patch121 — real Bookmark inventory editor; shares the existing admin save state. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const form = $('rafBookmarkProductForm');
  if (!form) return;
  const els = {
    id: $('rafBmEditId'), name: $('rafBmName'), price: $('rafBmPrice'),
    stock: $('rafBmStock'), unlimited: $('rafBmUnlimited'), file: $('rafBmImage'),
    preview: $('rafBmPreview'), status: $('rafBmStatus'), list: $('rafBmProducts'),
    save: $('rafBmSave'), cancel: $('rafBmCancel'), remove: $('rafBmRemoveImage')
  };
  if (Object.values(els).some(value => !value)) return;
  const media = () => window.EL3RAB_MEDIA;
  const productStore = () => window.RAF_BOOKMARK_PRODUCT_ADMIN;
  let removedImage = false;
  let busy = false;
  let previewUrl = '';
  let listUrls = [];
  const types = new Set(['image/png','image/jpeg','image/webp','image/avif']);
  const escapeText = value => String(value ?? '');
  function inform(value, error = false) {
    els.status.textContent = value;
    els.status.dataset.error = error ? 'true' : 'false';
  }
  function revokePreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
  }
  function previewBlob(blob) {
    revokePreview();
    els.preview.replaceChildren();
    if (!blob) { els.preview.textContent = 'لا توجد صورة للمعاينة.'; return; }
    previewUrl = URL.createObjectURL(blob);
    const img = document.createElement('img');
    img.src = previewUrl;
    img.alt = 'معاينة البوكمارك قبل الحفظ';
    img.style.cssText = 'width:min(180px,100%);max-height:200px;object-fit:contain;border-radius:10px;display:block;';
    els.preview.append(img);
  }
  async function showSource(source) {
    if (!source) return previewBlob(null);
    try {
      const blob = source.startsWith('media:') ? await media()?.get(source.slice(6)) : null;
      if (blob) return previewBlob(blob);
      if (!/^https?:\/\//.test(source) && !source.startsWith('/')) return previewBlob(null);
      revokePreview(); els.preview.replaceChildren();
      const img = document.createElement('img'); img.src = source;
      img.alt = 'معاينة البوكمارك';
      img.style.cssText = 'width:min(180px,100%);max-height:200px;object-fit:contain;border-radius:10px;display:block;';
      img.addEventListener('error', () => { els.preview.textContent = 'تعذر تحميل الصورة المحفوظة.'; }, {once:true});
      els.preview.append(img);
    } catch (_) {previewBlob(null)}
  }
  function selected() {return productStore()?.list() || []}
  function existing() {return selected().find(row => row.id === els.id.value) || null}
  function reset() {
    form.reset();
    els.id.value = '';
    els.stock.value = '1';
    els.stock.disabled = false; els.stock.required = true;
    els.file.required = true;
    els.cancel.hidden = true; els.remove.hidden = true;
    removedImage = false; previewBlob(null);
    inform(''); els.save.textContent = 'حفظ البوكمارك';
  }
  function switchStock() {
    els.stock.disabled = els.unlimited.checked;
    els.stock.required = !els.unlimited.checked;
    if (els.unlimited.checked) els.stock.value = '';
    else if (!els.stock.value) els.stock.value = '1';
  }
  function validFile(file) {
    return !!file && types.has(file.type) && file.size > 0 && file.size <= 8*1024*1024;
  }
  async function compressedImage(file) {
    if (!validFile(file)) throw new Error('اختار صورة PNG أو JPG أو WebP أو AVIF أقل من 8 ميجابايت.');
    // Reduce gallery payload where the browser can safely decode; don't lose AVIF
    // or other supported originals if image decoding is unavailable.
    if (file.size <= 200*1024 || !('createImageBitmap' in window)) return file;
    try {
      const bitmap = await createImageBitmap(file);
      const ratio = Math.min(1, 1600/Math.max(bitmap.width,bitmap.height));
      if (ratio === 1 && file.size < 550*1024) {bitmap.close?.();return file;}
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width*ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height*ratio));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close?.();
      const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/webp',0.88));
      return blob?.size && blob.size < file.size ? blob : file;
    } catch (_) {return file}
  }
  async function render() {
    listUrls.forEach(url => URL.revokeObjectURL(url));listUrls=[];
    els.list.replaceChildren();
    const products = selected();
    if (!products.length) {els.list.textContent='لسه مفيش بوكماركات جاهزة للبيع.';return}
    for (const product of products) {
      const row = document.createElement('article');
      row.className = 'manage-item raf-bookmark-admin-item';
      row.style.cssText = 'display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0;padding:8px;';
      const img = document.createElement('img');
      img.alt = 'صورة '+escapeText(product.title);
      img.style.cssText='width:65px;height:86px;object-fit:contain;';
      const source=String(product.coverImage||'');
      if (source.startsWith('media:')&&media()?.get) {
        media().get(source.slice(6)).then(blob=>{
          if (!blob||!row.isConnected)return;
          const url=URL.createObjectURL(blob);listUrls.push(url);img.src=url;
        }).catch(()=>{});
      } else if (/^(https?:\/\/|\/)/.test(source)) img.src=source;
      const details=document.createElement('span');
      details.textContent = `${escapeText(product.title)} · ${Number(product.price||0)} ج.م · ${product.stockQuantity == null ? 'غير محدود' : `${Number(product.stockQuantity)} في المخزون`}`;
      details.style.flex='1';
      const edit=document.createElement('button');edit.type='button';edit.textContent='تعديل';
      edit.dataset.bookmarkEdit=product.id;
      const del=document.createElement('button');del.type='button';del.textContent='حذف';
      del.dataset.bookmarkRemove=product.id;
      row.append(img,details,edit,del);els.list.append(row);
    }
  }
  els.file.addEventListener('change',()=>{
    const file = els.file.files?.[0];
    if (!file) {showSource(removedImage ? '' : existing()?.coverImage||'');return}
    if (!validFile(file)) {inform('الصورة غير مدعومة أو أكبر من 8 ميجابايت.',true);els.file.value='';return}
    removedImage=false;previewBlob(file);inform('');
  });
  els.unlimited.addEventListener('change',switchStock);
  els.remove.addEventListener('click',()=>{
    // Remove from draft; stored blob isn't deleted until the edit is saved.
    removedImage=true;els.file.value='';previewBlob(null);inform('صورة البوكمارك هتتشال عند حفظ التعديل.');
  });
  els.cancel.addEventListener('click',reset);
  els.list.addEventListener('click',event=>{
    const button=event.target.closest('[data-bookmark-edit],[data-bookmark-remove]');
    if (!button || busy)return;
    const id=button.dataset.bookmarkEdit||button.dataset.bookmarkRemove;
    const product=selected().find(item=>item.id===id);
    if (!product) {inform('المنتج لم يعد موجودًا في المخزون.',true);return}
    if (button.dataset.bookmarkRemove) {
      if (!window.confirm('حذف البوكمارك «'+product.title+'» من المنتجات؟'))return;
      if (!productStore()?.remove(id))return inform('فشل حذف المنتج. لم يتم فقدان البيانات.',true);
      if (els.id.value === id)reset();render();return;
    }
    els.id.value=id;els.name.value=product.title||'';
    els.price.value=String(Number(product.price)||0);
    els.unlimited.checked=product.stockQuantity==null;
    els.stock.value=product.stockQuantity==null?'':String(product.stockQuantity);
    switchStock();els.file.value='';els.file.required=false;
    els.cancel.hidden=false;els.remove.hidden=false;
    els.save.textContent='حفظ تعديل البوكمارك';removedImage=false;
    showSource(String(product.coverImage||''));
    inform('أنت بتعدل بوكمارك موجودًا.');
    form.scrollIntoView?.({behavior:'auto',block:'start'});
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;
    const name=els.name.value.trim(),price=Number(els.price.value),unlimited=els.unlimited.checked;
    const stock=Number(els.stock.value);
    const prior=existing(),file=els.file.files?.[0];
    if (!name||!Number.isFinite(price)||price<0||price>100000||(!unlimited&&(!Number.isInteger(stock)||stock<0)))
      return inform('راجع الاسم والسعر والمخزون.',true);
    if (file&&!validFile(file))return inform('اختار صورة مدعومة أقل من 8 ميجابايت.',true);
    if (!file&&!prior?.coverImage)return inform('اختار صورة البوكمارك أولًا.',true);
    busy=true;els.save.disabled=true;let storedKey='';
    try {
      const store=productStore();if (!store?.save)throw Error('بيانات الإدارة لم تُحمّل بالكامل.');
      let coverImage=removedImage?'':prior?.coverImage||'';
      if (file) {
        if (!media()?.put||!media()?.get)throw Error('تخزين الصور غير متاح.');
        const blob=await compressedImage(file);
        storedKey='bookmark-product-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
        await media().put(storedKey,blob);
        const verify=await media().get(storedKey);
        if (!verify||verify.size!==blob.size)throw Error('تعذر التحقق من حفظ الصورة.');
        coverImage='media:'+storedKey;
      }
      if (!coverImage)throw Error('لا يمكن حفظ منتج للبيع من غير صورة.');
      const id=prior?.id||'bookmark-product-'+Date.now()+'-'+Math.random().toString(36).slice(2,6);
      const product={...(prior||{}),id,sku:prior?.sku||'BM-'+Date.now().toString().slice(-9),
        title:name,author:'على الرف',category:'Book Mark',type:'Book Mark',
        language:'ar',price,stockQuantity:unlimited?null:stock,stockUnlimited:unlimited,
        coverImage,coverTone:'cream',description:prior?.description||'فاصل كتاب جاهز للبيع'};
      if (!store.save(product))throw Error('فشل حفظ بيانات البوكمارك في المنتجات.');
      // Do not delete old media automatically: another record may reference it.
      reset();await render();inform('اتحفظ البوكمارك في المنتجات والمخزون.');
    } catch(error) {
      if (storedKey) try{await media()?.remove?.(storedKey)}catch(_){}
      inform(error.message||'تعذر الحفظ، جرّب مرة تانية.',true);
    } finally{busy=false;els.save.disabled=false}
  });
  window.addEventListener('raf:bookmark-products-changed',render);
  window.addEventListener('raf:admin-authenticated',render);
  render();
})();
