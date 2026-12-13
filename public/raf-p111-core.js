/* Patch 111 — additive public utilities. No customer/order data is ever sent to TEST/LIVE. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_P111=api})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
const clean=v=>String(v??'').trim();
const safeImage=v=>{const s=clean(v);return s.length<=1500000&&(/^\/(?!\/)[\w./%?#=&-]+$/.test(s)||/^https:\/\/[^\s<>"']{3,700}$/i.test(s)||/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(s))?s:null};
const normalizeGallery=p=>[...new Set([p?.coverImage,...(Array.isArray(p?.galleryImages)?p.galleryImages:[])].map(safeImage).filter(Boolean))].slice(0,6);
const expiryDays=(expires,now=Date.now())=>{const ms=Date.parse(expires);return Number.isFinite(ms)?Math.max(0,Math.ceil((ms-now)/86400000)):null};
const groupEditions=(products,selected)=>{if(!selected)return[];const work=clean(selected.workId).toLowerCase();const lang=clean(selected.language||'ar').toLowerCase();return (products||[]).filter(p=>(p.language||'ar').toLowerCase()===lang&&(work?clean(p.workId).toLowerCase()===work:clean(p.title).toLowerCase()===clean(selected.title).toLowerCase()&&clean(p.author).toLowerCase()===clean(selected.author).toLowerCase()));};
const boundList=(list,max=10)=>[...new Set((Array.isArray(list)?list:[]).map(clean).filter(Boolean))].slice(0,max);
const read=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key));return v??fallback}catch{return fallback}};
return Object.freeze({clean,safeImage,normalizeGallery,expiryDays,groupEditions,boundList,read});
});
