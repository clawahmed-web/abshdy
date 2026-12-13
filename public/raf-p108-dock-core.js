/* Patch 108: five-slot floating glass dock. Shared, pure validation; no executable URLs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_GLASS_DOCK_CORE=api})(typeof window==='undefined'?null:window,function(){'use strict';
 const KEY='raf-glass-dock-config:';
 const SKINS=Object.freeze([{id:'glass',label:'رف زجاج شفاف'},{id:'transparent',label:'بدون خلفية (شفاف تمامًا)'},{id:'rope',label:'رف خشب متعلق بحبل'},{id:'iron',label:'رف حديد للكتب'},{id:'library',label:'رف مكتبة خشب'}]);
 const validSkin=x=>SKINS.some(item=>item.id===x)?x:'glass';
 const DEFAULT=[{name:'كل الكتب',icon:'▤',url:'/?page=catalog'},{name:'خدمات المكتبة',icon:'✧',url:'/?page=services'},{name:'السلاسل',icon:'◈',url:'/?page=series'},{name:'حسابي',icon:'♙',url:'/?page=account'},{name:'السلة',icon:'🛒',url:'#cart'}];
 const validLink=x=>{const s=String(x||'').trim();if(/^\/(?!\/)[^\s<>"']{0,300}$/.test(s)||/^#[\w-]{1,60}$/.test(s))return s;if(/^https:\/\/[\w.-]+(?::\d+)?(?:\/[\w\-./?%=&+#~]*)?$/.test(s)&&s.length<=350)return s;return ''};
 const validImage=x=>{const s=String(x||'').trim();return (/^\/(?!\/)[\w\-./%]+(?:\?[\w\-=&%]*)?$/.test(s)||/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s))&&s.length<250000?s:''};
 function normalize(raw){const s=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};const rawItems=Array.isArray(s.items)?s.items:DEFAULT;return {version:1,enabled:s.enabled!==false,shortcuts:s.shortcuts!==false,motion:s.motion!==false,skin:validSkin(s.skin),position:['bottom','top','left','right','custom'].includes(s.position)?s.position:'bottom',items:Array.from({length:5},(_,i)=>{const item=rawItems[i]||DEFAULT[i];return {enabled:item.enabled!==false,name:String(item.name||DEFAULT[i].name).trim().slice(0,35)||DEFAULT[i].name,icon:String(item.icon||DEFAULT[i].icon).slice(0,8),image:validImage(item.image),url:validLink(item.url)||DEFAULT[i].url}})}};
 return {KEY,DEFAULT,SKINS,validSkin,normalize,validLink,validImage};
});
