(()=>{
'use strict';
const host=document.querySelector('raf-discovery');
if(!host||host.shadowRoot)return;
const root=host.attachShadow({mode:'open'});
root.innerHTML='<style>__CSS__</style><div id="app"></div>';
let expanded=!host.dataset.compact;
const app=root.getElementById('app'),$=id=>root.getElementById(id);
const vocab={
warm:['دفء وعائلة','Comfort','هادئ هدوء دافئ دافي دفء عائلة عائلي عائله مريح امل طيبه صداقة اصدقاء warm family comfort gentle cozy cosy hope friends heartwarming'],
crime:['غموض وتحقيق','Mystery','جريمه غموض غامض تحقيق تشويق مشوق الغاز لغز بوليسي بوليسية محقق جرائم جريمة crime suspense mystery thriller detective'],
adventure:['مغامرة','Adventure','رحلات سفر رحله رحلة مغامره مغامرات مغامرة حماس مشوق بحر جزيرة جزيره adventures adventure travel journey sea island'],
love:['رومانسية','Romance','حب عاطفي رومانسيه رومانسي رومانسية زواج علاقات love romance romantic marriage'],
fantasy:['فانتازيا','Fantasy','خيال فانتازيا سحر سحري خيالي عجيب خياليه fantasy magic magical wonder fairy'],
short:['قراءة قصيرة','Short reads','خفيف خفيفه قصير قصيره قصيرة قصص سريعه وقت سريع يوم واحد جلسة short quick novella stories'],
fun:['فكاهة','Humour','ضحك يضحك مضحك فكاهي كوميدي ساخر ساخره سخريه فكاهه fun funny comedy humor humour satire'],
deep:['تأمل','Thoughtful','عميق تفكير فلسفه فلسفي فلسفية وجودي تامل تأمل نفسية نفسي مجتمع اجتماعي انساني deep reflective thoughtful philosophical philosophy society'],
dark:['أجواء مظلمة','Dark','مخيف رعب مظلم قاتم مرعب اشباح سوداوي حزين horror scary gothic dark gloomy spooky'],
science:['خيال علمي','Science fiction','علمي علمية علوم فضاء زمن مستقبل علمي science scifi sci-fi future time space'],
long:['قراءة طويلة','Long reads','طويل طويله طويلة مطوله ضخم ملحمي ملحمة long epic saga']
};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0670ـ\u0300-\u036f]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words=s=>norm(s).split(' ').filter(Boolean).map(x=>x.replace(/^ال(?=.{3})/,''));
const tagsFor=s=>{const w=new Set(words(s));return Object.keys(vocab).filter(t=>words(vocab[t].join(' ')).some(x=>w.has(x)))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='raf-discover-2026-v2',site='el3rab-v2-site-data';
function load(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
let state=load(key);if(!state||typeof state!=='object')state={};
let shelf=state.shelf&&typeof state.shelf==='object'?state.shelf:{},eng=state.eng??document.documentElement.lang==='en',dark=!!state.dark,stored=true,tab='all',query='',mood='',offset=6,ref='',shuffle=0;
function save(){try{localStorage.setItem(key,JSON.stringify({shelf,eng,dark}));stored=true}catch{stored=false}}
const tr=(a,b)=>eng?b:a;
const picks=__DATA__.map(([id,ar,en,author,writer,ts,desc,summary])=>({id:'g'+id,url:'https://www.gutenberg.org/ebooks/'+id,title:[ar,en],author:[author,writer],desc:[desc,summary],tags:ts.split(' ')}));
function catalog(){
 let db=window.__RAF_SEED__?.[site]??load(site);
 if(typeof db==='string'){try{db=JSON.parse(db)}catch{return []}}
 if(!Array.isArray(db?.products))return [];
 const out=new Map();
 for(const p of db.products){
 if(!p?.id||!p.title||p.cartOnly||p.hidden||p.deleted||p.published===false||p.active===false||/^demo[-_]/i.test(p.id)||/تجريبي|نموذج وهمي|\bdemo\b/i.test(p.title+' '+p.description)||!/(ورقي|صوتي|استعارة|pdf|paper|audio|ebook)/i.test(p.type))continue;
 const id='s'+p.id,desc=String(p.description||'').slice(0,220),author=String(p.author||''),title=String(p.title),cat=String(p.category||'');
 out.set(id,{id,url:'/?page=bookDetail&book='+encodeURIComponent(p.id),shop:true,title:[title,p.titleEn||title],author:[author,p.authorEn||author],desc:[desc,p.descriptionEn||desc],tags:tagsFor(cat+' '+title+' '+desc),cat});
 }
 return Array.from(out.values())
}
let db=[];
function refresh(){
 db=[...catalog(),...picks];
 const freq=new Map();
 for(const b of db){
 b.text=norm([...b.title,...b.author,b.cat||'',...b.desc].join(' '));
 b.tokens=new Set(words(b.text));
 for(const w of b.tokens)freq.set(w,(freq.get(w)||0)+1)
 }
 for(const b of db){
 b.vector=new Map([...b.tokens].map(w=>[w,Math.log((db.length+1)/(freq.get(w)+1))]));
 for(const t of b.tags)b.vector.set('#'+t,4);
 const mag=Math.hypot(...b.vector.values())||1;
 b.vector.forEach((v,t)=>b.vector.set(t,v/mag))
 }
}
refresh();
function score(){
 const sample=db.find(b=>b.id===ref),liked=db.filter(b=>shelf[b.id]);
 const seed=sample?[sample]:liked;
 const profile=new Map();
 for(const b of seed)for(const [w,x] of b.vector)profile.set(w,(profile.get(w)||0)+x/seed.length);
 let q=norm(query),matched=tagsFor(q),terms=words(q).filter(w=>w.length>1&&!['عايز','عايزه','ابغي','كتاب','روايه','ممكن','عن','في','لي','رشحلي','انصحني','book','books','read','to','the','want','with','some','and','me','for'].includes(w));
 const neg=new Set();for(const m of q.matchAll(/(?:بدون|بلا|من غير|مش|no|without|not)\s+(\S+)/g)){tagsFor(m[1]).forEach(t=>neg.add(t));terms=terms.filter(w=>w!==words(m[1])[0])}
 matched=matched.filter(t=>!neg.has(t));terms=terms.filter(t=>!['بدون','بلا','من','غير','مش','no','without','not'].includes(t));
 const results=[];
 for(const [pos,b] of db.entries()){
 if(tab==='shop'&&!b.shop||tab==='saved'&&!shelf[b.id]||tab==='free'&&b.shop||mood&&!b.tags.includes(mood)||b.id===ref||b.tags.some(t=>neg.has(t)))continue;
 const tagHits=b.tags.filter(t=>matched.includes(t)),direct=terms.filter(w=>b.tokens.has(w));
 const exact=q&&norm([...b.title,...b.author].join(' ')).includes(q);
 if(!exact&&(terms.length||matched.length)&&!direct.length&&!tagHits.length)continue;
 let similarity=0;for(const [w,x] of b.vector)similarity+=x*(profile.get(w)||0);
 const related=seed.flatMap(other=>other.tags).find(t=>b.tags.includes(t));
 if(sample&&!related&&similarity<.045)continue;
 const preference=tagHits[0]||mood||related;
 const reason=exact?tr('مطابق للعنوان أو المؤلف','Title or author match'):preference?(related&&!mood&&!tagHits.length?tr('ذوق مشترك · ','Shared theme · '):tr('اختيارك · ','Your pick · '))+vocab[preference][+eng]:direct.length?tr('في وصف الكتاب','Keyword match'):b.shop?tr('من كتالوج المتجر','From the store'):tr('من اختيارات المحرر','Editor’s selection');
 const rank=(exact?30:0)+tagHits.length*10+direct.length*3+similarity*7+(b.shop?1.2:0)+(shuffle?Math.sin((pos+1)*shuffle)*2:0)-(tab!=='saved'&&!q&&!mood&&shelf[b.id]?9:0);
 results.push({b,rank,reason});
 }
 return results.sort((a,b)=>b.rank-a.rank)
}
function cover(b){
 const n=Array.from(b.id).reduce((n,c)=>(31*n+c.codePointAt(0))>>>0,9),palette=[['#274b66','#fbc77e'],['#752d38','#efba8f'],['#205c4e','#f5cf81'],['#474171','#dfc2fa'],['#ac552e','#ffe6a8'],['#204e59','#bce4d1']][n%6];
 const [ink,c]=palette;
 return '<div class="cover"><svg viewBox="0 0 80 112" aria-hidden="true"><rect width="80" height="112" fill="'+ink+'"/><path d="M0 0H7V112H0Z" fill="#0003"/><rect x="10" y="5" width="65" height="102" rx="2" fill="none" stroke="'+c+'" stroke-width=".8"/><g transform="translate(42 54)" stroke="'+c+'" fill="none">'+Array.from({length:10},(_,i)=>'<ellipse rx="'+(6+n%10)+'" ry="'+(23+n%6)+'" transform="rotate('+(18*i)+')"/>').join('')+'<circle r="5" fill="'+c+'"/></g><path d="M25 15H59M31 19H53M25 93H59M31 97H53" stroke="'+c+'"/></svg></div>'
}
function card({b,reason}){
 const id=esc(b.id),language=+eng,saved=shelf[b.id]||0;
 return '<article data-id="'+id+'"><div class="coverRow">'+cover(b)+'<div><span class="tag">'+esc(reason)+'</span><h3 dir="auto">'+esc(b.title[language])+'</h3><small dir="auto">'+esc(b.author[language])+'</small></div></div><p dir="auto">'+esc(b.desc[language]||b.cat||'')+'</p><small>'+esc(b.tags.map(t=>vocab[t][language]).join(' · ')||b.cat)+'</small><div class="meta">'+(saved?'<div class="read"><button data-act="start" aria-pressed="'+(saved===2)+'">'+tr('باقرأه','Reading')+'</button><button data-act="finish" aria-pressed="'+(saved===3)+'">'+tr('خلصته ✓','Finished ✓')+'</button></div>':'')+'<div class="actions"><a class="btn action" href="'+esc(b.url)+'" '+(b.shop?'':'target="_blank" rel="noopener noreferrer"')+'>'+(b.shop?tr('تفاصيل المتجر','Store details'):tr('اقرأ بالإنجليزي ↗','Read in English ↗'))+'</a><button data-act="save" aria-pressed="'+!!saved+'">'+(saved?tr('إزالة','Remove'):tr('＋ رفّي','＋ Save'))+'</button><button data-act="similar">'+tr('شبهه','Similar')+'</button></div></div></article>'
}
let chosen=0;
const authorCount=b=>db.reduce((n,z)=>n+Number(z.author[+eng]===b.author[+eng]),0);
const tools=[['الترتيب المقترح','Recommended','sort',()=>0],["ترتيب حسب عنوان الكتاب","Title A–Z","sort",(a,b)=>a.b.title[+eng].localeCompare(b.b.title[+eng],eng?'en':'ar')],
["أسماء الكتّاب","Author A–Z","sort",(x,y)=>x.b.author[+eng].localeCompare(y.b.author[+eng],eng?'en':'ar')],
["اللي بقرأه حاليًا","Reading now","filter",b=>shelf[b.id]===2],
["المكتمل فقط","Completed","filter",b=>shelf[b.id]===3],
["قائمة الانتظار","To read","filter",b=>shelf[b.id]===1],
["اكتشاف خارج رفّي","Not on my shelf","filter",b=>!shelf[b.id]],
["استبعاد المكتمل","Hide completed","filter",b=>shelf[b.id]!==3],
["عناوين لها نبذة","With a synopsis","filter",b=>!!b.desc[+eng]?.trim()],
["الأكثر تنوعًا في التصنيفات","Most varied themes","sort",(x,y)=>y.b.tags.length-x.b.tags.length],
["الكتب المجانية أولًا","Free reads first","sort",(x,y)=>Number(!!x.b.shop)-Number(!!y.b.shop)],
["استبعاد العائلة","Exclude family","filter",b=>!b.tags.includes("warm")],
["استبعاد الجريمة","Exclude crime","filter",b=>!b.tags.includes("crime")],
["استبعاد المغامرات","Exclude adventure","filter",b=>!b.tags.includes("adventure")],
["استبعاد الرومانسية","Exclude romance","filter",b=>!b.tags.includes("love")],
["استبعاد الفانتازيا","Exclude fantasy","filter",b=>!b.tags.includes("fantasy")],
["استبعاد القصير","Exclude short books","filter",b=>!b.tags.includes("short")],
["استبعاد الفكاهة","Exclude humour","filter",b=>!b.tags.includes("fun")],
["استبعاد التأمل","Exclude reflective works","filter",b=>!b.tags.includes("deep")],
["استبعاد الأجواء المظلمة","Exclude dark books","filter",b=>!b.tags.includes("dark")],
["استبعاد الخيال العلمي","Exclude sci-fi","filter",b=>!b.tags.includes("science")],
["استبعاد الكتب الطويلة","Exclude long books","filter",b=>!b.tags.includes("long")],
["كتاب له رابط قراءة","Reading links","filter",b=>!b.shop&&!!b.url],
["الأعمال القصيرة أولًا","Short works first","sort",(x,y)=>Number(y.b.tags.includes('short'))-Number(x.b.tags.includes('short'))],
["الأعمال الطويلة أولًا","Long reads first","sort",(x,y)=>Number(y.b.tags.includes('long'))-Number(x.b.tags.includes('long'))],
["عدد الكتب لنفس الكاتب","Most represented authors","sort",(x,y)=>db.filter(z=>z.author[+eng]===y.b.author[+eng]).length-db.filter(z=>z.author[+eng]===x.b.author[+eng]).length],
["لغة العنوان العربية","Arabic titles","filter",b=>/[ء-ي]/.test(b.title[0])],
["نبذات باللغتين","Bilingual summaries","filter",b=>b.desc[0]&&b.desc[1]&&b.desc[0]!==b.desc[1]],
["كتّاب لم أقرأ لهم","Authors new to me","filter",b=>!db.some(z=>shelf[z.id]===3&&z.author[+eng]===b.author[+eng])]];
function applyTools(list){
 if(tab!=='saved')list=list.filter(({b})=>!host.rafDesk?.hidden?.has(b.id));
 const [ar,en,kind,action]=tools[chosen]
 return kind==='sort'?list.sort(action):list.filter(({b})=>action(b))
}
function render(){
 app.lang=eng?'en':'ar';app.dir=eng?'ltr':'rtl';host.dataset.theme=dark?"dark":"light";app.className=dark?'dark':'';
 if(!expanded){
 app.innerHTML='<div class="invite"><div><b>'+tr('محتار تقرأ إيه؟','Need a reading idea?')+'</b><br><small>'+tr('ترشيحات شخصية ومكتبة مجانية','Personal picks and free books')+'</small></div><button id="expand">'+tr('رشّح لي كتاب ←','Find a book →')+'</button></div>';
 return
 }
 const saved=db.filter(b=>shelf[b.id]),finished=saved.filter(b=>shelf[b.id]===3).length;
 app.innerHTML=`<header>${host.dataset.compact?'<button id="collapse">'+tr('إغلاق','Close')+' ×</button>':''}<b><span class="logo">❧</span> ${tr('على الرف','Ala Raf')}</b><div class="actions"><button id="night" aria-pressed="${dark}">${dark?tr('☀ نهاري','☀ Light'):tr('☾ ليلي','☾ Dark')}</button><button id="lang">${eng?'العربية':'English'}</button></div></header>
 <div class="hero"><div><small>${tr('رفّ القراءة الشخصي','YOUR READING SHELF')}</small><h1>${tr('نقرأ إيه النهارده؟','What will you read today?')}</h1><p>${tr('اكتب نوع الحكاية اللي نفسك فيها أو اختار مزاجك. كل كتاب تحفظه بيخلّي الترشيحات أقرب لذوقك.','Describe a story or choose a mood. Save books to personalise your next recommendations.')}</p>
 <form id="ask"><input id="query" aria-label="${tr('البحث عن كتاب','Find a book')}" type="search" maxlength="120" value="${esc(query)}" placeholder="${tr('مثلاً غموض قصير بدون رعب','Short mystery without horror')}"><button>${tr('رشّح لي','Find books')}</button></form></div>__ART__</div>
 <main><nav>${[['all',tr('اكتشف','Explore')],['free',tr('مكتبة مجانية','Free reads')],...(db.some(b=>b.shop)?[['shop',tr('المتجر','Store')]]:[]),['saved',tr('رفّي','My shelf')+' ('+saved.length+')']].map(([id,name])=>'<button data-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+name+'</button>').join('')}<button id="surprise">✦ ${tr('فاجئني','Surprise me')}</button></nav>
 <div class="tags">${[['',tr('الكل','All')],...Object.entries(vocab).map(([id,a])=>[id,a[+eng]])].map(([id,title])=>'<button data-mood="'+id+'" aria-pressed="'+(id===mood)+'">'+title+'</button>').join('')}</div>
 ${tab==='saved'&&saved.length?'<small>'+tr('أنهيت '+finished+' من '+saved.length+' كتب',finished+' of '+saved.length+' books finished')+'</small><progress value="'+finished+'" max="'+saved.length+'"></progress>':''}
 <label style="display:block;margin:15px 0">${tr('أدوات الاختيار','Reading tools')} <select style="padding:10px;max-width:100%;border-radius:12px;font:inherit" id="tools">${tools.map((t,j)=>'<option value="'+j+'" '+(chosen===j?'selected':'')+'>'+esc(t[+eng])+'</option>').join('')}</select></label><div class="titlebar" id="results"  tabindex="-1"><div aria-live="polite"><h2 id="heading"></h2><small id="count"></small></div><button id="clear">${tr('ابدأ من جديد','Reset filters')}</button></div><div class="grid" id="cards"></div><div class="more" id="more"></div>
 <details class="note"><summary>${tr('إزاي بنختار الكتب؟','How are picks ranked?')}</summary><p>${tr('بنقارن كلمات طلبك وتصنيفات الكتب ومحتويات رفّك على نفس الجهاز. لو عايز تستبعد نوع، اكتب «بدون رعب» مثلًا. زر «شبهه» بيقارن بكتاب واحد. الكتب المجانية اختيارات مستقلة بالإنجليزية من مشروع غوتنبرغ، ولها أغلفة رمزية. راجع حقوق القراءة في بلدك.','Ranking uses local keyword and genre similarity to your query and shelf. Try “without horror” to exclude a genre. Similar compares a single book. Free picks are independent English selections on Project Gutenberg with illustrative covers. Check copyright rules in your country.')}</p></details>
 </main><footer><small>${stored?tr('رفّك محفوظ على المتصفح ده بس.','Your shelf is saved in this browser only.'):tr('الحفظ الدائم غير متاح هنا.','Persistent storage unavailable here.')}</small><a href="${host.dataset.standalone?'https://alaraf-full.clawahmed.workers.dev/':'/?page=catalog'}">${tr('تصفّح المتجر ←','Visit the store →')}</a></footer>`;
 $('tools').onchange=e=>{chosen=+e.target.value;offset=6;display()};
 $('ask').onsubmit=e=>{e.preventDefault();query=$('query').value.trim();ref='';shuffle=0;offset=6;display();go()};
 $('query').onsearch=()=>{if(!$('query').value){query='';display()}};
 display()
}
function display(){
 const matches=applyTools(score()),sample=db.find(b=>b.id===ref);
 $('heading').textContent=sample?tr('كتب شبه ','Similar to ')+sample.title[+eng]:tab==='saved'?tr('رفّي','My shelf'):query?tr('نتائج البحث','Your matches'):shuffle?tr('جرّب حاجة جديدة','Try something different'):tr('مختاراتك','Your picks');
 $('count').textContent=tr('عدد النتائج ','Results ')+matches.length;
 $('cards').innerHTML=matches.slice(0,offset).map(card).join('')||'<div class="empty"><p>'+ (tab==='saved'&&!db.some(b=>shelf[b.id])?tr('رفّك فاضي. اختار كتاب واضغط «＋ رفّي».','Your shelf is empty. Use ＋ Save on any book.'):tr('ملقيناش نتيجة. جرّب اسم الكاتب أو قلّل الفلاتر.','No match. Try an author or fewer filters.'))+'</p><button id="again">'+tr('كل الكتب','All books')+'</button></div>';
 $('more').innerHTML=matches.length>offset?'<button id="next">'+tr('كتب أكتر','Show more')+'</button>':''
}
function go(){ $('results').focus({preventScroll:true});$('results').scrollIntoView({block:'nearest'}) }
function reset(){chosen=0;mood=query=ref='';tab='all';offset=6;shuffle=0}
app.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.closest('form'))return;
 let move=false,keep=false;
 const id=b.closest('article')?.dataset.id;
 if(b.id==='expand'||b.id==='collapse'){expanded=!expanded;refresh();render();if(!expanded)$('expand').focus();return}
 if(b.id==='lang'){eng=!eng;save()}
 else if(b.id==='night'){dark=!dark;save()}
 else if(b.id==='clear'||b.id==='again'){reset()}
 else if(b.id==='next'){offset+=6;display();return}
 else if(b.id==='surprise'){reset();shuffle=1+Math.random()*100;move=true}
 else if(b.dataset.tab){reset();tab=b.dataset.tab;refresh()}
 else if(b.dataset.mood!==undefined){mood=b.dataset.mood;offset=6;ref='';shuffle=0}
 else if(id&&b.dataset.act==='similar'){reset();ref=id;move=true}
 else if(id){if(b.dataset.act==='save'){if(shelf[id])delete shelf[id];else shelf[id]=1}else{const level=b.dataset.act==='start'?2:3;shelf[id]=shelf[id]===level?1:level}
 save();keep=true}
 // Preserve unsubmitted search text across theme or language changes.
 const typed=$('query').value;
 const oldPos=keep?b.getBoundingClientRect().top:0;
 render();
 if(b.id==='lang'||b.id==='night')$('query').value=typed;
 if(keep){const found=Array.from(root.querySelectorAll('article')).find(a=>a.dataset.id===id)?.querySelector('[data-act="'+b.dataset.act+'"]');if(found){found.focus({preventScroll:true});window.scrollBy(0,found.getBoundingClientRect().top-oldPos)}}
 if(move)go()
});
host.rafCore={books:()=>db,shelf:()=>shelf,commit:()=>{save();render()},search:q=>{reset();query=q;render();go()},tr,vocab};
render();
new MutationObserver(()=>{eng=document.documentElement.lang==='en';render()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
