/* Patch 109 — one-way LIVE -> TEST public configuration mirror. Never sync customer records. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_LIVE_TEST_SYNC=api})(typeof window==='undefined'?null:window,function(){'use strict';
 const KEY='el3rab-v2-site-data';
 const PUBLIC_FIELDS=Object.freeze(['products','settings','series','bookSections','categories','sections','authors','team','services','magazine','reviews','libraryReviews','faqs','banners','heroSlides','pageDesign','homeSections']);
 const LOCAL_PRIVATE=/customer|account|orders|service-requests|transaction|payment|checkout|card|gift|voucher|wallet|secret|password|token|session|audit|analytics|finance|cost|tracking|address|phone|email|notification|message|inbox|credit|points|reward|seller|buyer|return|rental|trade/i;
 const mirrorKey=key=>key==='raf-visual-theme-composer-v1'||key==='raf-design-studio-p122'||/^raf-admin-control-builder-v2:LIVE:(?:owner|employee:[\w-]{1,64})$/.test(key)||key==='raf-glass-dock-config:LIVE';
 const targetKey=key=>key.startsWith('raf-admin-control-builder-v2:LIVE:')?key.replace(':LIVE:',':TEST:'):key==='raf-glass-dock-config:LIVE'?'raf-glass-dock-config:TEST':key;
 const isTestTeamKey=key=>/^raf-test-raf-(?:team-pinboard|team-note-copies|team-note-history|team-chat|public-bulletins)-p127$/.test(key);
 const sharedKey=key=>isTestTeamKey(key)||mirrorKey(key)||key==='raf-glass-dock-config:TEST'||/^raf-admin-control-builder-v2:TEST:(?:owner|employee:[\w-]{1,64})$/.test(key)||key==='raf-test-staff-published-notes-v1'||(/^el3rab-v2-/.test(key)&&!/(?:customer-session|account-phone|view-mode|owner-impersonation|admin-session|god-session|cart|session)/.test(key));
 const seedLiveKey=key=>mirrorKey(key)||(key===KEY)||(/^el3rab-v2-/.test(key)&&!LOCAL_PRIVATE.test(key));
 function safeParse(value){try{const data=typeof value==='string'?JSON.parse(value):value;return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}}
 function publicData(value){const src=safeParse(value),out={};for(const field of PUBLIC_FIELDS)if(Object.hasOwn(src,field))out[field]=src[field];return out}
 function mergePublic(testValue,liveValue){const test=safeParse(testValue),live=publicData(liveValue);return JSON.stringify({...test,...live});}
 function snapshotLive(getKeys,getValue){const out={};for(const key of getKeys){if(!seedLiveKey(key))continue;const v=getValue(key);if(typeof v!=='string')continue;const target=targetKey(key);out[target]=key===KEY?JSON.stringify(publicData(v)):v;}return out;}
 return Object.freeze({KEY,PUBLIC_FIELDS,mirrorKey,targetKey,sharedKey,seedLiveKey,publicData,mergePublic,snapshotLive});
});
