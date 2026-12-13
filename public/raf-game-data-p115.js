/* Patch 115: local-first draft content store and procedural preview assets.
   No claim of server sync, published entitlement, or 500 recorded audio files. */
(function(root){'use strict';
 const DB_NAME='raf-game-authoring-p115',STORE='entries';let connect;
 function db(){if(!connect)connect=new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});return connect}
 async function transaction(mode,key,value){const database=await db();return new Promise((resolve,reject)=>{const tx=database.transaction(STORE,mode),store=tx.objectStore(STORE),request=mode==='readonly'?store.get(key):store.put(value,key);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);tx.onerror=()=>reject(tx.error)})}
 const get=async key=>{const value=await transaction('readonly',key);if(key==='stories'&&(!Array.isArray(value)||!value.length)&&root.RAF_JOURNEY_STARTER)return[structuredClone(root.RAF_JOURNEY_STARTER)];return value},set=(key,value)=>transaction('readwrite',key,value);
 const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
 async function putMedia(file){if(!file||!(file.type.startsWith('image/')||file.type.startsWith('audio/'))||file.size>10*1024*1024)throw Error('الصورة أو الصوت لازم يكون أقل من 10MB');const key='media:'+uid();await set(key,file);return key}
 const media=async ref=>ref?.startsWith('media:')?await get(ref):null;
 const mediaUrl=async ref=>{if(!ref)return'';if(!ref.startsWith('media:'))return ref;const blob=await media(ref);return blob?URL.createObjectURL(blob):''};
 const ACTIONS=['دخول عميل','خروج عميل','تحرك للرف','تحرك للكونتر','طلب كتاب','اختيار كتاب','تسليم كتاب','إرجاع كتاب','ترتيب رف','إضافة رف','نقل رف','توسيع غرفة','تنظيف ركن','تغيير ديكور','فتح صندوق','إغلاق باب','تشغيل إضاءة','عرض حوار','فحص مخزون','استلام شحنة','وضع سعر','تحضير هدية','انتظار عميل','إعلان مكافأة','احتفال'];
 const PLACES=['المدخل','الكونتر','رف الروايات','رف الأطفال','رف العلوم','رف التاريخ','رف الفانتازيا','رف الرعب','رف الشعر','رف المراجع','ركن الصوتيات','ركن PDF','ركن المستعمل','ركن الاستعارة','ركن الهدايا','غرفة الكتب النادرة','غرفة القراءة','المخزن','نافذة العرض','ركن الشخصيات'];
 const EVENTS=ACTIONS.flatMap((action,a)=>PLACES.map((place,p)=>({id:'event-'+String(a*20+p+1).padStart(3,'0'),name:action+' — '+place,action,place,defaultSeconds:5+((a+p)%6)*5,defaultPoints:5+((a+p)%8)*5})));
 // Procedural audio presets, generated on demand; NOT recordings of environmental sounds.
 const SOUND_FAMILIES=['جرس','نقر','مكافأة','مفاجأة','نجاح','خطأ','فتح','إغلاق','خطوات','ريح','نبضة','سحر','معدن','خشب','زر','تلميح','ارتطام','موسيقى قصيرة','انتقال','تصفيق رمزي'];
 const SOUNDS=SOUND_FAMILIES.flatMap((name,i)=>Array.from({length:25},(_,j)=>({id:'sfx-'+String(i*25+j+1).padStart(3,'0'),name:name+' — تنويعة '+(j+1),family:i,variant:j})));
 let context=null;
 function playSound(id,volume=.15){const row=SOUNDS.find(x=>x.id===id);if(!row)return;try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;context=context||new Audio();context.resume();const t=context.currentTime,d=.08+(row.variant%8)*.047,osc=context.createOscillator(),gain=context.createGain(),base=135+row.family*33+row.variant*9;osc.type=['sine','triangle','square','sawtooth'][row.family%4];osc.frequency.setValueAtTime(base,t);osc.frequency.exponentialRampToValueAtTime(Math.max(30,base*(row.family%2?.58:1.45)),t+d);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.001,volume*.12),t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+d);osc.connect(gain).connect(context.destination);osc.start(t);osc.stop(t+d+.01)}catch(e){}}
 const awardDemo=(game,points)=>{const account=localStorage.getItem('el3rab-v2-customer-session');if(!account||!Number.isFinite(Number(points))||points<=0)return 0;
  try{const cfg=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}').settings?.games||{},tier=root.RAF_GAME_TIER_P115?.resolve(account,cfg)||cfg,day=new Date().toISOString().slice(0,10),daily='el3rab-v2-game-points:'+account+':'+day,used=Number(localStorage.getItem(daily))||0,cap=Math.max(0,Number(tier.dailyPointCap)||0),earned=Math.min(Math.floor(points),Math.max(0,cap-used));
  if(!earned)return 0;const key='raf-p115-game-demo-points:'+account;localStorage.setItem(key,String(Math.max(0,Number(localStorage.getItem(key))||0)+earned));localStorage.setItem(daily,String(used+earned));return earned}catch{return 0}};
 root.RAF_GAMES_115={get,set,putMedia,media,mediaUrl,uid,EVENTS,SOUNDS,playSound,awardDemo};
})(window);
