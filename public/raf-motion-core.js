/* Ala Al Raf Patch 101 — motion path rules, safe validation, reusable in LIVE & TEST. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RAF_MOTION_CORE=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const KEY='el3rab-v2-motion-studio-v1';
// Preserve the existing LIVE configuration but isolate TEST on the same origin.
const storageKey=(isTest=false)=>isTest?KEY+':TEST':KEY;
const defaults=Object.freeze({enabled:true,searchEnabled:true,speed:70,jump:28,rope:true,searchMaxStops:5,character:'rafawy',tracks:[],scenesEnabled:true,sceneIds:{}});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,Number.isFinite(Number(n))?Number(n):a));
function cleanTrack(t){if(!t||typeof t!=='object')return null;
 const points=(Array.isArray(t.points)?t.points:[]).slice(0,150).map(p=>({x:clamp(p.x,0,1),y:clamp(p.y,0,1),action:['walk','run','jump','pause'].includes(p.action)?p.action:'walk'}));
 if(points.length<2)return null;
 return{id:String(t.id||'track').replace(/[^\w-]/g,'').slice(0,60),name:String(t.name||'مسار حركة').slice(0,90),page:String(t.page||'home').replace(/[^\w-]/g,'').slice(0,70),character:String(t.character||'rafawy').slice(0,80),autoPlay:t.autoPlay===true,trigger:String(t.trigger||'page').replace(/[^\w-]/g,'').slice(0,35),points};
}
function validate(config){const v=config&&typeof config==='object'?config:{};return{enabled:v.enabled!==false,searchEnabled:v.searchEnabled!==false,speed:clamp(v.speed??70,20,200),jump:clamp(v.jump??28,0,120),rope:v.rope!==false,searchMaxStops:Math.round(clamp(v.searchMaxStops??5,1,10)),character:String(v.character||'rafawy').slice(0,80),scenesEnabled:v.scenesEnabled!==false,sceneIds:v.sceneIds&&typeof v.sceneIds==='object'?Object.fromEntries(Object.entries(v.sceneIds).filter(([k])=>/^s\d{2}$/.test(k)).map(([k,val])=>[k,val!==false])):{},tracks:(Array.isArray(v.tracks)?v.tracks:[]).slice(0,80).map(cleanTrack).filter(Boolean)};}
function classify(total){return total<=0?'none':total===1?'single':total<=3?'few':total<=10?'several':'many';}
function searchStops(rects,viewport={width:1024,height:768},maxStops=5){const limit=Math.round(clamp(maxStops,1,10));const w=Math.max(100,Number(viewport.width)||1024),h=Math.max(100,Number(viewport.height)||768);
 const visible=(Array.isArray(rects)?rects:[]).map(r=>({left:Number(r.left),right:Number(r.right),top:Number(r.top),bottom:Number(r.bottom)})).filter(r=>Object.values(r).every(Number.isFinite)&&r.right>0&&r.left<w&&r.bottom>70&&r.top<h&&r.right>r.left&&r.bottom>r.top).map(r=>({left:Math.max(0,r.left),right:Math.min(w,r.right),top:Math.max(70,r.top),bottom:Math.min(h,r.bottom)})).filter(r=>r.right>r.left&&r.bottom>r.top);
 if(visible.length<=limit)return visible.map(r=>({x:clamp((r.left+r.right)/2,22,w-22),y:clamp(r.top+Math.min(14,Math.max(2,(r.bottom-r.top)/2)),70,h-25)}));
 const results=[];for(let i=0;i<limit;i++){const at=Math.min(visible.length-1,Math.floor(i*(visible.length-1)/Math.max(1,limit-1)));const r=visible[at];results.push({x:clamp((r.left+r.right)/2,22,w-22),y:clamp(r.top+Math.min(14,Math.max(2,(r.bottom-r.top)/2)),70,h-25)});}return results;
}
function interpolate(a,b,progress,action='walk',jump=28){const t=clamp(progress,0,1);const eased=t*t*(3-2*t);const x=Number(a.x)+(Number(b.x)-Number(a.x))*eased,y=Number(a.y)+(Number(b.y)-Number(a.y))*eased;return{x,y:y-(action==='jump'?Math.sin(t*Math.PI)*clamp(jump,0,120):action==='run'?Math.abs(Math.sin(t*Math.PI*4))*5:Math.abs(Math.sin(t*Math.PI*2))*2)};}

const SCENES=Object.freeze([
 Object.freeze({id:'s01',name:'مغامرة البحث التلقائي',trigger:'search',effect:'search',description:'ينزل رفاوي من أيقونة البحث وينتقل بين النتائج حسب عددها'}),
 Object.freeze({id:'s02',name:'توصيل الكتاب للسلة',trigger:'cart',effect:'carry',description:'يحمل صورة مصغرة من الكتاب إلى السلة'}),
 Object.freeze({id:'s03',name:'حضن المفضلة',trigger:'wishlist',effect:'heart',description:'يحتضن رفاوي الكتاب عند إضافته للمفضلة'}),
 Object.freeze({id:'s04',name:'فتح الكتاب',trigger:'book-open',effect:'book',description:'يفتح رفاوي علبة كتاب عند عرض تفاصيله'}),
 Object.freeze({id:'s05',name:'استكشاف السلسلة',trigger:'series',effect:'books',description:'يرتب رفاوي كتب السلسلة على الرف'}),
 Object.freeze({id:'s06',name:'دي جي المقتطف الصوتي',trigger:'audio',effect:'music',description:'يرتدي رفاوي سماعات عند تشغيل المقتطف'}),
 Object.freeze({id:'s07',name:'سحر عينة PDF',trigger:'pdf',effect:'book',description:'يقلب رفاوي ورق كتاب كأنه يتحول إلى ملف رقمي'}),
 Object.freeze({id:'s08',name:'مسطرة الاستيكر',trigger:'sticker-size',effect:'ruler',description:'يقيس رفاوي أبعاد الاستيكر عند تغيير المقاس'}),
 Object.freeze({id:'s09',name:'رسم تصميم الاستيكر',trigger:'sticker-design',effect:'paint',description:'يستخدم فرشاة عند حفظ التصميم'}),
 Object.freeze({id:'s10',name:'كنز رفاوي',trigger:'treasure',effect:'gift',description:'يقفز رفاوي عندما يعثر العميل على الجائزة'}),
 Object.freeze({id:'s11',name:'احتفال Gift Card',trigger:'gift',effect:'gift',description:'يحتفل رفاوي ببطاقة هدية جديدة'}),
 Object.freeze({id:'s12',name:'جمع النقاط',trigger:'points',effect:'star',description:'يجمع رفاوي نقاط العميل'}),
 Object.freeze({id:'s13',name:'ختم القسيمة',trigger:'voucher',effect:'voucher',description:'يختم رفاوي القسيمة المقبولة'}),
 Object.freeze({id:'s14',name:'ترحيب كارت المكتبة',trigger:'library-card',effect:'gift',description:'يسلم رفاوي كارت العضوية'}),
 Object.freeze({id:'s15',name:'استعارة كتاب',trigger:'rental',effect:'book',description:'يسحب رفاوي كتابًا من الرف'}),
 Object.freeze({id:'s16',name:'رحلة التوصيل',trigger:'shipping',effect:'box',description:'يرافق رفاوي شحنة الطلب'}),
 Object.freeze({id:'s17',name:'احتفال الطلب',trigger:'order',effect:'party',description:'يحتفل رفاوي بعد تسجيل الطلب'}),
 Object.freeze({id:'s18',name:'مساعدة السلة الفارغة',trigger:'empty-cart',effect:'cart',description:'يشير رفاوي إلى رفوف الكتب'}),
 Object.freeze({id:'s19',name:'موكب الكتب الجديدة',trigger:'new-arrivals',effect:'books',description:'يقدم رفاوي أغلفة الكتب الجديدة'}),
 Object.freeze({id:'s20',name:'ساعي الملاحظات',trigger:'note-publish',effect:'paper',description:'يحمل رفاوي الورقة إلى Note List'}),
 Object.freeze({id:'s21',name:'حبل حذف الكتاب',trigger:'book-delete',effect:'rope-trash',description:'يشد رفاوي غلافًا رمزيًا بحبل واحد ويرميه في سلة المحذوفات'}),
 Object.freeze({id:'s22',name:'قهوة بعد الطلب',trigger:'coffee',effect:'coffee',description:'يشرب رفاوي كوب قهوة صغيرًا بعد طلب القهوة'}),
 Object.freeze({id:'s23',name:'تسليم Gift Card للشخصية',trigger:'gift-order',effect:'gift-handoff',description:'يسلم رفاوي بطاقة هدية لشخصية افتراضية ثانية'}),
 Object.freeze({id:'s24',name:'دوامة الاستيكرات',trigger:'sticker-order',effect:'sticker-spin',description:'تدور عدة استيكرات حول رفاوي بعد طلب التصميم'}),
 Object.freeze({id:'s25',name:'مقايضة الكتب',trigger:'trade',effect:'trade',description:'يعطي رفاوي كتابًا لشخصية ثانية ويستلم منها كتابًا'}),
 Object.freeze({id:'s26',name:'كرمشة ورق النوتة',trigger:'note-trash',effect:'paper-crumple',description:'يمسك رفاوي ورقة النوتة ويكرمشها ويرميها في السلة'}),
 Object.freeze({id:'s27',name:'تقطيع ورق النوتة',trigger:'note-tear',effect:'paper-tear',description:'يمزق رفاوي ورقة النوتة إلى قطع صغيرة'}),
 Object.freeze({id:'s28',name:'تقليب ورق النوتة',trigger:'note-flip',effect:'paper-flip',description:'يقلب رفاوي صفحة النوتة بحركة ورقية'}),
 Object.freeze({id:'s29',name:'رفاوي يرجع الكتاب من السلة',trigger:'cart-undo',effect:'cart-return',description:'يسحب رفاوي نسخة رمزية بحبل من السلة ويرجعها لمكانها بعد التراجع عن الإضافة'})
]);
return{KEY,storageKey,defaults,SCENES,validate,cleanTrack,classify,searchStops,interpolate};
});
