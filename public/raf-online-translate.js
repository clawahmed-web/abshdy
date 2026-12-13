/* Translate only public storefront content. Requests go to MyMemory; the operator may edit results.
   Offline / service failures never delete Arabic originals or previously saved translations. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_ONLINE_TRANSLATE=api})(typeof globalThis==='undefined'?null:globalThis,function(root){
  'use strict';const PREFIX='raf-translation-cache-v1:';
  function chunks(text,max=160){const words=String(text||'').split(/(\s+)/);let lines=[],line='';for(const word of words){if((line+word).length>max&&line){lines.push(line.trim());line=''}if(word.length>max){for(let i=0;i<word.length;i+=max){if(line.trim())lines.push(line.trim());line='';lines.push(word.slice(i,i+max))}}else line+=word}if(line.trim())lines.push(line.trim());return lines}
  async function translate(text,source='ar',target='en',options={}){
    const input=String(text||'').trim();if(!input)return '';if(input.length>700)throw Error('النص طويل جدًا للترجمة التلقائية؛ قسّمه إلى أجزاء');
    if(!/^([a-z]{2})$/.test(source)||!/^([a-z]{2})$/.test(target))throw Error('لغة غير مدعومة');
    const key=PREFIX+source+':'+target+':'+encodeURIComponent(input),store=options.storage===undefined?root?.localStorage:options.storage;
    try{const saved=store?.getItem(key);if(saved)return saved}catch(_){}
    const fetcher=options.fetch||root?.fetch;if(typeof fetcher!=='function')throw Error('خدمة الترجمة غير متاحة');
    const pieces=[];for(const piece of chunks(input)){
      const endpoint='https://api.mymemory.translated.net/get?q='+encodeURIComponent(piece)+'&langpair='+source+'%7C'+target+'&mt=1';
      const controller=typeof AbortController==='function'?new AbortController():null;
      const timer=controller?setTimeout(()=>controller.abort(),6500):null;
      try{const response=await fetcher(endpoint,{headers:{Accept:'application/json'},signal:controller?.signal});if(!response.ok)throw Error('HTTP '+response.status);
        const data=await response.json();if(Number(data.responseStatus||200)>=400||!data.responseData?.translatedText)throw Error('الخدمة لم ترجع ترجمة');
        pieces.push(String(data.responseData.translatedText).trim());
      }finally{if(timer)clearTimeout(timer)}
    }
    const output=pieces.join(' ').trim();if(!output)throw Error('الترجمة فارغة');
    try{store?.setItem(key,output)}catch(_){}return output;
  }
  async function fillPairs(pairs,options={}){
    const work=(pairs||[]).filter(([ar,en])=>ar?.value.trim()&&en&&!en.value.trim());
    const results=await Promise.all(work.map(async([ar,en])=>{const original=ar.value.trim();try{const translation=await translate(original,'ar','en',options);if(!en.value.trim()&&ar.value.trim()===original){en.value=translation;en.dispatchEvent?.(new Event('input',{bubbles:true}));return {status:'translated'}}return {status:'skipped'}}catch(error){return {status:'failed',error:String(error.message||error)}}}));
    return {translated:results.filter(r=>r.status==='translated').length,failed:results.filter(r=>r.status==='failed').length,errors:results.filter(r=>r.status==='failed').map(r=>r.error)}
  }
  return Object.freeze({translate,fillPairs,chunks});
});
