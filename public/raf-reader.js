(()=>{
'use strict';
const host=document.querySelector('raf-discovery');
if(!host||host.shadowRoot)return;
const root=host.attachShadow({mode:'open'});
root.innerHTML="<style>:host{display:block;isolation:isolate;max-width:1200px;width:94%;margin:28px auto;line-height:1.6;color-scheme:light;font:16px/1.6 system-ui,Tahoma,sans-serif;letter-spacing:normal;text-align:start;--ink:#172e33;--paper:#fbf9f2;--jade:#156654;--muted:#596763;--line:#dce1d9;--coral:#f6ba77;--tile:white}\n*{box-sizing:border-box}#app{background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:26px;overflow:hidden}#app.dark{--paper:#15272b;--ink:#fcf1d9;--jade:#79e3bf;--muted:#bed1ca;--tile:#20363b;--line:#385451;color-scheme:dark}\nbutton,input,select,a{font:inherit;color:inherit}button,a{touch-action:manipulation;cursor:pointer;text-decoration:none}button,select,a.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 15px;min-height:43px;border-radius:30px;border:1px solid var(--line);color:var(--ink);background:var(--tile);font-size:14px;font-weight:650;transition:transform .18s,border-color .18s}\nbutton:hover,a:hover,select:hover{border-color:var(--jade);transform:translateY(-1px)}button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #de833c;outline-offset:2px}button[aria-pressed=true],button.action,a.action{background:var(--jade);color:var(--paper);border-color:var(--jade)}button.action:disabled{opacity:.6;cursor:default}\nh1,h2,h3,p{margin:0}p{line-height:1.8}p,small{color:var(--muted)}small{font-size:13px}header,.row,nav,.actions,.tags,.coverRow,.titlebar,form,footer{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.row,header,.titlebar,footer{justify-content:space-between}.actions{gap:7px}header,footer{padding:15px 3.6%}header b{font-size:20px}.logo{font-size:25px;color:var(--jade)}.hero{padding:32px 3.6%;background:#133e39;color:#fff8e9;display:grid;grid-template-columns:1.65fr 1fr;align-items:center;gap:4%;position:relative;overflow:hidden}.hero p{color:#c9ded6;max-width:54ch;margin:10px 0 20px}.hero small{color:var(--coral);font-weight:700}.hero h1{font:700 clamp(28px,4vw,45px)/1.36 Georgia,'Times New Roman',serif;margin-top:10px;letter-spacing:-.5px}.hero svg{width:100%;max-height:250px;align-self:center;justify-self:center}\nform{border-radius:30px;background:white;padding:5px;gap:6px;flex-wrap:nowrap;max-width:590px}input{background:transparent;color:#162b29;border:0;padding:0 12px;width:100%;min-width:0;outline-offset:-2px;font-size:16px}form button{background:var(--coral);border-color:var(--coral);color:#292310;white-space:nowrap}\nmain{padding:23px 3.6%}nav{gap:8px;border-bottom:1px solid var(--line);padding-bottom:16px}nav button{border:0;background:none}nav button:last-child{margin-inline-start:auto}.tags{gap:7px;margin:20px 0}.tags button{padding:6px 13px;min-height:38px;font-size:14px}.titlebar{margin:23px 0 18px}h2{font-size:23px;line-height:1.5}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}article{display:flex;flex-direction:column;gap:13px;border:1px solid var(--line);border-radius:18px;padding:18px;background:var(--tile);min-width:0;overflow-wrap:anywhere}article p{font-size:15px;flex:1}.coverRow{flex-wrap:nowrap;gap:17px}.coverRow>div:last-child{flex:1;min-width:0}h3{font-size:19px;line-height:1.45;margin:5px 0}.cover{width:79px;height:111px;flex:none;box-shadow:3px 5px 8px #132e2421;border-radius:3px 7px 7px 3px;overflow:hidden}.cover svg{display:block;width:100%;height:100%}.tag,.badge{color:var(--jade);font-size:13px;font-weight:700}.badge{border:1px solid var(--line);border-radius:8px;padding:3px 8px;display:inline-block}.meta{border-top:1px dashed var(--line);padding-top:11px}.more{text-align:center;margin:20px auto 0}.empty{grid-column:1/-1;text-align:center;padding:40px 4px}.empty p{margin:10px 0}.row button,article button,article a.btn{font-size:13px;padding:7px 11px}.shelf{color:var(--jade)}.read{margin:0 0 10px;display:grid;gap:9px;grid-template-columns:1fr 1fr}.read button{min-width:0}progress{width:100%;height:8px;accent-color:var(--jade)}.note{padding:14px;border:1px dashed var(--line);border-radius:13px;margin-top:18px}.note summary{font-weight:700;cursor:pointer}.note p{margin-top:8px;font-size:14px}footer{border-top:1px solid var(--line)}footer a{color:var(--jade);font-weight:700}\n@media(max-width:980px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hero{grid-template-columns:1.7fr 1fr}}\n@media(max-width:700px){:host{margin:12px auto;width:96%}header{padding:11px 4%}header b{font-size:17px}.hero{display:block;padding:22px 5%}.hero svg{display:none}.hero h1{max-width:100%}.hero p{font-size:15px;margin:5px 0 14px}main{padding:15px 4%}.grid{grid-template-columns:1fr}.tags{flex-wrap:nowrap;overflow:auto;padding-bottom:9px;margin:14px 0}.tags button{white-space:nowrap}nav{gap:5px}nav button,header button{font-size:13px;padding:7px 10px}nav button:last-child{margin-inline-start:0}input{padding:0 8px}form button{padding:8px 11px}.titlebar{margin-top:14px}h2{font-size:20px}article{padding:15px}footer{padding:14px}header .actions{gap:5px}.coverRow{gap:14px}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n.invite{background:#133e39;color:#fff8e9;display:flex;justify-content:space-between;align-items:center;padding:16px 4%;gap:8px;flex-wrap:wrap}.invite small{color:#c9ded6}.invite b{font-size:20px}.invite button{background:var(--coral);color:#1c312c;border-color:#fbc780}\n\n#resumeShelf{margin:12px 0 22px}\n.resumeRow{padding:12px 0;border-bottom:1px solid #85989168;overflow-wrap:anywhere}\n.resumeRow strong,.resumeRow small{display:block}\n.resumeRow progress{display:block;width:100%;height:9px;margin:9px 0}\n.resumeRow button{margin-block:8px 0;margin-inline-end:5px}\n</style><div id=\"app\"></div>";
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
const picks=[["46", "ترنيمة عيد الميلاد", "A Christmas Carol", "تشارلز ديكنز", "Charles Dickens", "warm fantasy short", "في ليلة واحدة يواجه سكروج ثلاث صور للزمن. راقب كيف يغيّر مقعد فارغ على المائدة معنى المال في عينيه.", "Three visits in one night unsettle a miser. Watch how an empty seat at dinner changes what money means to Scrooge."], ["1661", "مغامرات شيرلوك هولمز", "The Adventures of Sherlock Holmes", "آرثر كونان دويل", "Arthur Conan Doyle", "crime short", "اثنتا عشرة قضية مستقلة يرويها واتسون. ابدأ بفضيحة في بوهيميا، واسأل نفسك ما الذي أغفله المحقق نفسه.", "Watson narrates twelve separate cases. Start with A Scandal in Bohemia and see what the detective himself misses."], ["1342", "كبرياء وتحامل", "Pride and Prejudice", "جين أوستن", "Jane Austen", "love fun long", "قراءة ساخرة للزواج والطبقة والسمعة. لاحظ كم يتغير رأيك في دارسي عندما تعيد إليزابيث قراءة رسالة واحدة.", "Marriage, class and reputation collide. Notice how a single letter changes Elizabeth’s judgement of Darcy, and perhaps your own."], ["103", "حول العالم في ثمانين يومًا", "Around the World in Eighty Days", "جول فيرن", "Jules Verne", "adventure fun", "رحلة بدأت برهان يتوقف نجاحه على قطار وباخرة وحساب دقيق للوقت. ارسم خط السير وتابع أين تتغير الأولويات.", "A wager rests on trains, ships and exact timing. Trace the route and notice when winning starts to matter less than helping someone."], ["84", "فرانكنشتاين", "Frankenstein", "ماري شيلي", "Mary Shelley", "dark deep science", "عالِم يهرب من نتيجة تجربته، ومخلوق يبحث عمّن ينصت إليه. قارن رواية كل منهما للحظة اللقاء.", "A scientist flees his experiment. His creation wants someone to listen. Compare their accounts of the moment they meet."], ["113", "الحديقة السرية", "The Secret Garden", "فرانسيس هودجسون برنيت", "Frances Hodgson Burnett", "warm adventure", "مفتاح صغير يقود ماري لحديقة مهجورة. تابع نموّ الصداقة مع تغيّر الفصول وعودة الحياة للنباتات.", "A small key leads Mary to an abandoned garden. Track new friendships alongside the changing seasons."], ["11", "أليس في بلاد العجائب", "Alice’s Adventures in Wonderland", "لويس كارول", "Lewis Carroll", "fantasy fun short", "وراء الأرنب الأبيض عالم تتبدل فيه الأحجام والقواعد. اختر حوارًا وحاول معرفة متى بدأ المنطق ينقلب على نفسه.", "Follow the White Rabbit into a world of shifting sizes and rules. Try to spot the exact moment a conversation turns logic inside out."], ["1184", "الكونت دي مونت كريستو", "The Count of Monte Cristo", "ألكسندر دوما", "Alexandre Dumas", "adventure crime long", "سجين يفقد أعوامًا من عمره ثم يحصل على فرصة للانتقام. دوّن الأسماء المستعارة حتى تتضح شبكة المصالح.", "After years in prison, a sailor gets a chance at revenge. Keep a list of aliases to untangle the alliances."], ["345", "دراكولا", "Dracula", "برام ستوكر", "Bram Stoker", "dark crime long", "يوميات ورسائل وتقارير تبني صورة الخطر قطعة قطعة. من أول شخص أدرك أن الوقائع المتفرقة مرتبطة؟", "Letters, diaries and reports build a portrait of danger one piece at a time. Who first sees the connection?"], ["1260", "جين إير", "Jane Eyre", "شارلوت برونتي", "Charlotte Brontë", "love dark long", "تبحث جين عن بيت يحفظ لها استقلالها. لاحظ الأبواب المغلقة والأسئلة التي يتجنب أهل القصر الإجابة عنها.", "Jane wants a home where she can keep her independence. Notice the locked doors and questions the household avoids."], ["120", "جزيرة الكنز", "Treasure Island", "روبرت لويس ستيفنسون", "Robert Louis Stevenson", "adventure crime", "خريطة تصل إلى فتى يعمل في نُزُل، وتبدأ رحلة بحرية. تتبع لحظات الثقة والشك بين جيم وسيلفر.", "A map arrives at an inn and sends a boy to sea. Follow the shifting trust between Jim and Silver."], ["35", "آلة الزمن", "The Time Machine", "هربرت جورج ويلز", "H. G. Wells", "science deep short", "يعود مسافر من المستقبل بحكاية عن عالم منقسم. اختبر تفسيره الأول لما يراه كلما ظهر دليل جديد.", "A traveller returns from a divided future. Test his first explanation of what he saw against each new clue."], ["74", "مغامرات توم سوير", "The Adventures of Tom Sawyer", "مارك توين", "Mark Twain", "fun adventure", "توم يحول طلاء سياج إلى امتياز يتنافس عليه أصحابه. راقب متى يتحول اللعب إلى مأزق حقيقي.", "Tom turns the chore of painting a fence into a coveted privilege. Watch where the games become real trouble."], ["2542", "بيت الدمية", "A Doll’s House", "هنريك إبسن", "Henrik Ibsen", "deep short", "سر مالي قديم يضع حياة نورا المنزلية تحت الاختبار. نص مسرحي يمكنكم توزيع أدواره وقراءته معًا.", "An old financial secret unsettles Nora’s household. This play lends itself to a group reading with assigned parts."], ["55", "ساحر أوز العجيب", "The Wonderful Wizard of Oz", "ليمان فرانك بوم", "L. Frank Baum", "fantasy adventure warm", "تسير دوروثي في طريق أصفر مع أصدقاء لكل منهم أمنية. دوّن المواقف التي يكشف فيها كل واحد ما يملكه فعلًا.", "Dorothy follows a yellow road with friends who each have a wish. Spot the moments that reveal what they already have."], ["215", "نداء البرية", "The Call of the Wild", "جاك لندن", "Jack London", "adventure short", "يُنتزع الكلب باك من حياته المريحة إلى برد الشمال. قصة بقاء فيها مشاهد قاسية، تقترب من العالم بحواس الحيوان.", "Buck is taken from comfort into the frozen north. A sometimes brutal survival story told close to an animal’s senses."], ["514", "نساء صغيرات", "Little Women", "لويزا ماي ألكوت", "Louisa May Alcott", "warm love long", "أربع شقيقات يواجهن قلة المال باختيارات متباينة. قارن أحلام كل منهن بما تقرر التضحية به.", "Four sisters meet financial hardship with different choices. Compare each ambition with what its owner is willing to give up."], ["174", "صورة دوريان جراي", "The Picture of Dorian Gray", "أوسكار وايلد", "Oscar Wilde", "dark deep fantasy", "صورة تتغير وصاحبها يحتفظ بشبابه. راقب كيف تشكل العبارات الذكية التي يسمعها دوريان قراراته.", "A portrait changes while its owner stays young. Listen for the clever phrases that start to govern Dorian’s choices."], ["2852", "كلب آل باسكرفيل", "The Hound of the Baskervilles", "آرثر كونان دويل", "Arthur Conan Doyle", "crime dark", "أسطورة عائلية تلاحق وريثًا وسط المستنقعات. اجمع مع واتسون الأدلة التي يمكن التحقق منها بعيدًا عن الشائعات.", "A family legend follows an heir across the moor. Join Watson in separating verifiable evidence from rumour."], ["36", "حرب العوالم", "The War of the Worlds", "هربرت جورج ويلز", "H. G. Wells", "science adventure dark", "تسقط أسطوانة غامضة قرب لندن. تأمل الفرق بين ما يراه الشهود وما تنشره الصحف أثناء الغزو.", "A mysterious cylinder lands near London. Compare eyewitness accounts with what the newspapers report during the invasion."], ["1524", "هاملت", "Hamlet", "وليام شكسبير", "William Shakespeare", "deep dark", "أمير يسمع من شبح أبيه اتهامًا خطيرًا. راقب كيف يستخدم عرضًا مسرحيًا لاختبار رواية الشبح.", "A prince hears a grave accusation from his father’s ghost. Watch him use a play to test the story."], ["158", "إيما", "Emma", "جين أوستن", "Jane Austen", "love fun long", "تحاول إيما ترتيب زيجات المحيطين بها. رصد أخطائها في قراءة مشاعر الآخرين جزء من متعة الرواية.", "Emma tries to arrange marriages for the people around her. Half the fun is catching her misread their feelings."], ["1952", "ورق الحائط الأصفر", "The Yellow Wallpaper", "شارلوت بيركنز جيلمان", "Charlotte Perkins Gilman", "dark short deep", "تكتب امرأة يومياتها سرًا أثناء فترة عزلة مفروضة. تتبع التحولات في وصف النقوش على الحائط.", "A woman secretly keeps a diary during enforced isolation. Watch how her description of a pattern on the wall changes."], ["16", "بيتر بان", "Peter Pan", "جيمس ماثيو باري", "J. M. Barrie", "fantasy warm adventure", "يصل صبي لا يريد أن يكبر إلى غرفة أطفال. ماذا تعني العودة إلى البيت لكل طفل بعد زيارة أرض الأحلام؟", "A boy who refuses to grow up visits a nursery. After Neverland, what does going home mean to each child?"]].map(([id,ar,en,author,writer,ts,desc,summary])=>({id:'g'+id,url:'https://www.gutenberg.org/ebooks/'+id,title:[ar,en],author:[author,writer],desc:[desc,summary],tags:ts.split(' ')}));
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
let db=[], personalSource=()=>[];
function personalCatalog(){
 return personalSource().filter(x=>typeof x?.id==='string'&&x.id.startsWith('user-')&&x.title?.[0]).map(x=>{
  const pair=v=>[String(v?.[0]||''),String(v?.[1]||v?.[0]||'')];
  const title=pair(x.title),author=pair(x.author),desc=pair(x.desc);
  const tags=Array.isArray(x.tags)?x.tags.filter(k=>Object.hasOwn(vocab,k)):[];
  return {id:x.id,personal:true,title,author,desc,tags:tags.length?tags:tagsFor([...title,...desc].join(' '))};
 });
}
function syncPersonal(source){
 personalSource=source;
 const typed=$('query')?.value;
 refresh();render();
 if(typed!==undefined&&$('query'))$('query').value=typed;
}
function refresh(){
 db=[...catalog(),...picks,...personalCatalog()];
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
 if(tab==='shop'&&!b.shop||tab==='saved'&&!shelf[b.id]||tab==='free'&&(b.shop||b.personal)||tab==='personal'&&!b.personal||mood&&!b.tags.includes(mood)||b.id===ref||b.tags.some(t=>neg.has(t)))continue;
 const tagHits=b.tags.filter(t=>matched.includes(t)),direct=terms.filter(w=>b.tokens.has(w));
 const exact=q&&norm([...b.title,...b.author].join(' ')).includes(q);
 if(!exact&&(terms.length||matched.length)&&!direct.length&&!tagHits.length)continue;
 let similarity=0;for(const [w,x] of b.vector)similarity+=x*(profile.get(w)||0);
 const related=seed.flatMap(other=>other.tags).find(t=>b.tags.includes(t));
 if(sample&&!related&&similarity<.045)continue;
 const preference=tagHits[0]||mood||related;
 const reason=b.personal?tr('كتاب شخصي · محفوظ على الجهاز','Personal · on this device'):exact?tr('مطابق للعنوان أو المؤلف','Title or author match'):preference?(related&&!mood&&!tagHits.length?tr('ذوق مشترك · ','Shared theme · '):tr('اختيارك · ','Your pick · '))+vocab[preference][+eng]:direct.length?tr('في وصف الكتاب','Keyword match'):b.shop?tr('من كتالوج المتجر','From the store'):tr('من اختيارات المحرر','Editor’s selection');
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
 return '<article data-id="'+id+'"><div class="coverRow">'+cover(b)+'<div><span class="tag">'+esc(reason)+'</span><h3 dir="auto">'+esc(b.title[language])+'</h3><small dir="auto">'+esc(b.author[language])+'</small></div></div><p dir="auto">'+esc(b.desc[language]||b.cat||'')+'</p><small>'+esc(b.tags.map(t=>vocab[t][language]).join(' · ')||b.cat)+'</small><div class="meta">'+(saved?'<div class="read"><button data-act="start" aria-pressed="'+(saved===2)+'">'+tr('باقرأه','Reading')+'</button><button data-act="finish" aria-pressed="'+(saved===3)+'">'+tr('خلصته ✓','Finished ✓')+'</button></div>':'')+'<div class="actions">'+(b.personal?'<button data-act="editPersonal">'+tr('تعديل بياناتي','Edit book')+'</button>':'<a class="btn action" href="'+esc(b.url)+'" '+(b.shop?'':'target="_blank" rel="noopener noreferrer"')+'>'+(b.shop?tr('تفاصيل المتجر','Store details'):tr('اقرأ بالإنجليزي ↗','Read in English ↗'))+'</a>')+'<button data-act="save" aria-pressed="'+!!saved+'">'+(saved?tr('إزالة','Remove'):tr('＋ رفّي','＋ Save'))+'</button><button data-act="similar">'+tr('شبهه','Similar')+'</button></div></div></article>'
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
 <form id="ask"><input id="query" aria-label="${tr('البحث عن كتاب','Find a book')}" type="search" maxlength="120" value="${esc(query)}" placeholder="${tr('مثلاً غموض قصير بدون رعب','Short mystery without horror')}"><button>${tr('رشّح لي','Find books')}</button></form></div><svg viewBox="0 0 420 270" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<circle cx="209" cy="133" r="126" fill="#1d5149"/><circle cx="209" cy="133" r="109" stroke="#367466" stroke-dasharray="3 7"/>
<path d="M51 104Q188-30 368 105M65 179Q197 280 368 180" stroke="#8ab3a0" stroke-dasharray="3 9"/>
<g fill="#fcce8f"><path id="star" d="M70 37Q70 58 86 58Q70 58 70 79Q70 58 54 58Q70 58 70 37"/><use href="#star" x="260" y="14"/><use href="#star" x="315" y="114"/><use href="#star" x="-26" y="97"/></g>
<circle cx="247" cy="65" r="41" fill="#f4b373"/><circle cx="264" cy="53" r="34" fill="#1d5149"/>
<path d="M49 156Q117 147 210 203Q303 147 371 156L371 213Q305 206 210 247Q115 206 49 213Z" fill="#ec9262"/>
<path d="M62 139Q125 127 210 187Q295 127 358 139L358 203Q300 190 210 237Q120 190 62 203Z" fill="#f3cc8e"/>
<path d="M75 106Q154 104 210 174Q266 104 345 106L345 189Q282 177 210 231Q138 177 75 189Z" fill="#fff3d5"/>
<path d="M210 174V231M91 130Q139 133 188 174M91 148Q139 151 188 192M328 130Q280 133 231 174M328 148Q280 151 231 192" stroke="#ce9c5f" stroke-width="3"/>
<path d="M286 122L305 115V216L295 203L286 214Z" fill="#bf5642"/>
<path d="M174 113Q149 94 145 56Q181 64 174 113M179 126Q177 86 203 78Q211 108 179 126" fill="#84c4aa"/>
</svg>
</div>
 <main><section id="resumeShelf" aria-label="${tr('تابع القراءة','Continue reading')}"></section><nav>${[['all',tr('اكتشف','Explore')],['free',tr('مكتبة مجانية','Free reads')],...(db.some(b=>b.personal)?[['personal',tr('كتبي الشخصية','Personal books')]]:[]),...(db.some(b=>b.shop)?[['shop',tr('المتجر','Store')]]:[]),['saved',tr('رفّي','My shelf')+' ('+saved.length+')']].map(([id,name])=>'<button data-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+name+'</button>').join('')}<button id="surprise">✦ ${tr('فاجئني','Surprise me')}</button></nav>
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
function resumeShelf(){
 const desk=host.rafDesk,slot=$('resumeShelf')
 if(!desk||!slot)return
 const today=desk.now()
 const entries=db.map(book=>({book,r:desk.entry(book.id)}))
  .filter(({book,r})=>shelf[book.id]===2 && !r.finished && !desk.hidden?.has(book.id)
     && !(r.pause?.until>today) && +r.page>0 && +r.total>+r.page)
  .sort((a,b)=>(a.r.due||'9999').localeCompare(b.r.due||'9999')||
    String(b.r.lastProgress||'').localeCompare(String(a.r.lastProgress||''))||a.book.id.localeCompare(b.book.id))
 slot.hidden=!entries.length
 slot.replaceChildren()
 if(!entries.length)return
 const heading=document.createElement('h2')
 heading.textContent=tr('كمّل من مكانك','Continue reading')
 slot.append(heading)
 for(const {book,r} of entries.slice(0,3)){
  const left=r.total-r.page
  const pace=desk.lib?.pace(book.id)
  const info=[tr('ابدأ من صفحة ','Start on page ')+(+r.page+1),tr('المتبقي ','Pages left ')+left]
  if(pace>0&&Number.isFinite(pace))info.push(tr('حوالي ','About ')+Math.ceil(left/pace)+tr(' دقيقة حسب جلساتك',' min at your pace'))
  if(r.due){
   const gap=desk.days(today,r.due)
   if(gap<0)info.push(tr('فات الموعد','Overdue'))
   else if(gap===0)info.push(tr('الموعد النهارده','Due today'))
   else info.push(Math.ceil(left/(gap+1))+tr(' صفحة يوميًا حتى ',' pages/day through ')+r.due)
  }
  const row=document.createElement('div')
  row.className='resumeRow'
  row.innerHTML='<strong dir="auto">'+esc(book.title[+eng])+'</strong><progress max="'+Number(r.total)+'" value="'+Number(r.page)+'" aria-label="'+esc(book.title[+eng])+'"></progress><small>'+esc(info.join(' · '))+'</small>'
  for(const [n,label] of [[3,tr('تحديث الصفحة','Update page')],[11,tr('تسجيل جلسة','Log session')],[24,tr('موعد الانتهاء','Set deadline')]]){
   const btn=document.createElement('button')
   btn.type='button';btn.textContent=label;btn.onclick=ev=>{ev.stopPropagation();desk.open(n,book.id)}
   row.append(btn)
  }
  slot.append(row)
 }
 if(entries.length>3){
  const show=document.createElement('button')
  show.textContent=tr('عرض كل الكتب الجاري قراءتها','All books in progress')
  show.onclick=ev=>{ev.stopPropagation();reset();tab='saved';chosen=tools.findIndex(x=>x[1]==='Reading now');if(chosen<0)chosen=0;render();go()}
  slot.append(show)
 }
}
function display(){
 resumeShelf()
 const matches=applyTools(score()),sample=db.find(b=>b.id===ref);
 $('heading').textContent=sample?tr('كتب شبه ','Similar to ')+sample.title[+eng]:tab==='personal'?tr('كتبي الشخصية','Personal books'):tab==='saved'?tr('رفّي','My shelf'):query?tr('نتائج البحث','Your matches'):shuffle?tr('جرّب حاجة جديدة','Try something different'):tr('مختاراتك','Your picks');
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
 if(id&&b.dataset.act==='editPersonal'){host.rafDesk.open(53,id);return}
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
host.rafCore={resumeShelf,syncPersonal,books:()=>db.filter(b=>!b.personal),shelf:()=>shelf,commit:()=>{save();render()},search:q=>{reset();query=q;render();go()},tr,vocab};
render();
new MutationObserver(()=>{eng=document.documentElement.lang==='en';render()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();

// 002  يوميات الكتاب
;(()=>{
const host=document.querySelector('raf-discovery'),root=host?.shadowRoot;
if(!root||host.rafDesk)return;
const app=root.getElementById('app'),core=host.rafCore||{},key='raf-desk-v1',read=()=>{try{const data=JSON.parse(localStorage.getItem(key));return data&&data.books?data:null}catch{return null}};
let state=read()||{books:{}},selected=state.selected||'',active=2,notice='',temporary=false;
const mods=[],t=(a,b)=>app.lang==='en'?b:a,e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),stamp=()=>new Date().toISOString(),day=d=>{d=new Date(d??Date.now());return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)},now=()=>day(),days=(x,y)=>Math.round((Date.parse(y)-Date.parse(x))/86400000),pct=(x,y)=>y?Math.min(100,Math.max(0,Math.round(100*x/y))):0,fmt=x=>Number(x||0).toLocaleString(app.lang,{maximumFractionDigits:1}),sum=arr=>arr.reduce((a,b)=>a+Number(b||0),0),words=x=>String(x||'').trim().split(/\s+/).filter(Boolean),unique=a=>[...new Set(a)],id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const fallback=()=>Array.from(app.querySelectorAll('article[data-id]'),el=>({id:el.dataset.id,title:[el.querySelector('h3').textContent],author:[el.querySelector('small')?.textContent||''],tags:[],desc:[el.querySelector('p')?.textContent||''],url:el.querySelector('a').href}));
const publishPersonal=()=>core.syncPersonal?.(()=>state.custom||[]);
if(state.custom?.length)publishPersonal();
const all=()=>[...(core.books?.()||fallback()),...(state.custom||[])],find=k=>all().find(x=>x.id===k),book=()=>find(selected),name=(x,p='title')=>{if(typeof x==='string')x=find(x);return (Array.isArray(x?.[p])?x[p][+(app.lang==='en')]||x[p][0]:x?.[p])||''},entry=k=>state.books[k]||{},notes=()=>Object.entries(state.books),rows=()=>all().map(x=>[x,entry(x.id)]),lines=x=>String(x||'').split(/[,،\n]/).map(x=>x.trim()).filter(Boolean);
const opt=(v,l,sel)=>'<option value="'+e(v)+'"'+(String(v)===String(sel)?' selected':'')+'>'+e(l)+'</option>',select=(key,label,vs,val)=>'<label>'+e(label)+'<select name="'+key+'">'+vs.map(a=>opt(...(Array.isArray(a)?a:[a,a]),val)).join('')+'</select></label>',field=(key,label,val='',type='text',extra='')=>'<label>'+e(label)+'<input name="'+key+'" type="'+type+'" value="'+e(val)+'" '+extra+'></label>',area=(key,label,val='',max=6000)=>'<label>'+e(label)+'<textarea name="'+key+'" rows="4" maxlength="'+max+'">'+e(val)+'</textarea></label>',num=(key,l,v,min=0,max=100000)=>field(key,l,v,'number','min="'+min+'" max="'+max+'" step="1" required'),date=(key,l,v=now(),extra='')=>field(key,l,v,'date',extra+' required'),btn=(l,a='save',v='')=>'<button type="button" data-do="'+e(a)+'" data-val="'+e(v)+'">'+e(l)+'</button>',items=(xs,empty=t('لا توجد بيانات بعد.','Nothing here yet.'))=>xs.length?'<ul>'+xs.map(x=>'<li>'+x+'</li>').join('')+'</ul>':block(empty),block=x=>'<p dir="auto">'+e(x)+'</p>',bar=(v,m)=>'<progress value="'+pct(v,m)+'" max="100"></progress> '+pct(v,m)+'%',links=arr=>items(arr.map(k=>btn(name(k)||k,'pick',k))),download=(n,data,mime='text/plain;charset=utf-8')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
const css=document.createElement('style');css.textContent=`
#desk [hidden]{display:none!important}
#desk{width:min(720px,95vw);max-height:90dvh;margin:auto;padding:0;border:1px solid #7d988d;border-radius:20px;background:#faf9f3;color:#163731;line-height:1.65;font-family:system-ui,sans-serif;overflow:auto;overscroll-behavior:contain}#desk.night{background:#162d2b;color:#e8f0dc;color-scheme:dark}#desk::backdrop{background:#061e20ac}#desk .dock{position:sticky;top:0;z-index:1;background:inherit;display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #9cad9b66;gap:8px}#desk .content{padding:14px 18px 25px;overflow-wrap:anywhere}#desk .pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}#desk label{display:block;font-size:15px;font-weight:600;margin:6px 0 10px;min-width:0}#desk :is(input,select,textarea){display:block;border-radius:10px;border:1px solid #90a59c;color:inherit;background:transparent;padding:9px 11px;width:100%;max-width:100%;font:inherit;font-size:16px;font-weight:400;min-width:0}#desk option{background:Canvas;color:CanvasText}#desk button{background:#166450;color:#fff;border-color:transparent;font-size:14px;padding:7px 12px;margin:3px;max-width:98%;white-space:normal;overflow-wrap:anywhere}#desk button:hover{background:#104637}#desk button[data-do=pick]{background:#e1ede5;color:#194137}#desk button[data-do=close]{margin:0}#desk h2{margin:10px 0}#desk p,#desk small{color:inherit;white-space:pre-line}#desk ul{list-style:none;margin:10px 0;padding:0}#desk li{padding:10px 0;border-top:1px solid #8ba39566}#desk progress{width:75%}#desk .notice{font-weight:bold;color:inherit}#desk [data-pane]{display:block;background:transparent;border:0;padding:0}#desk main{padding:0}#desk a{text-decoration:underline;color:inherit}#desk select{appearance:auto}#desk .pin{background:#e3efe4;color:#133e39}#app .reader-open{border-color:#558e78}
@media(max-width:520px){#desk .pair{grid-template-columns:1fr}#desk .content{padding:10px 13px}#desk label{margin:4px 0}}
`;root.append(css);
const ui=document.createElement('dialog');ui.id='desk';ui.setAttribute('aria-label',t('مفكرة القراءة','Reading desk'));root.append(ui);
const query=s=>ui.querySelector(s),form=()=>query('[data-pane]'),value=k=>form()?.elements.namedItem(k)?.value||'';
const groups=[['مفكرتي','Notebook'],['رفوفي','Shelves'],['خطة القراءة','Planning'],['الاكتشاف','Discover'],['الأدوات','Tools']];
function save(){try{localStorage.setItem(key,JSON.stringify(state));temporary=false}catch{temporary=true}}
function announce(msg){notice=msg;const live=query('.notice');if(live)live.textContent=msg}
function close(){ui.close()}
function go(n,k){if(k&&find(k))selected=k;active=Number(n);notice='';render();ui.scrollTop=0}
function render(){
 const mod=mods.find(m=>m.n===active)||mods[0],books=all();if(!find(selected))selected=books[0]?.id||'';
 ui.dir=app.dir;ui.lang=app.lang;ui.className=app.classList.contains('dark')?'night':'';
 if(!mod||!selected)return;
 const pane=mod.html(state,entry(selected),selected);
 ui.innerHTML='<div class="dock"><b>'+t('مفكرة القراءة','Reading desk')+'</b>'+btn(t('إغلاق','Close'),'close')+'</div><div class="content">'+select('book',t('الكتاب','Book'),books.map(x=>[x.id,name(x)]),selected)+'<div class="pair">'+select('group',t('القسم','Section'),groups.flatMap((g,i)=>mods.some(m=>m.g===i)?[[i,t(...g)]]:[]),mod.g)+select('feature',t('الأداة','Tool'),mods.filter(m=>m.g===mod.g).map(m=>[m.n,t(...m.label)]),mod.n)+'</div><h2>'+e(t(...mod.label))+'</h2><div class="notice" role="status">'+e(temporary?t('التخزين غير متاح. البيانات في الذاكرة فقط.','Storage unavailable. Changes are temporary.'):notice)+'</div><form data-pane>'+pane+'</form></div>';
 form().onsubmit=ev=>{ev.preventDefault();form().querySelector('button')?.click()};
}
ui.addEventListener('change',ev=>{const x=ev.target;if(form()?.contains(x))return;if(x.name==='book')go(active,x.value);if(x.name==='group')go(mods.find(m=>m.g===+x.value).n);if(x.name==='feature')go(+x.value)});
ui.addEventListener('click',async ev=>{
 const el=ev.target.closest('[data-do]');if(!el)return;const {do:a,val:v}=el.dataset;
 if(a==='close')return close();if(a==='pick')return go(2,v);if(a==='goto')return go(+v);
 if(a==='save'&&!form().reportValidity())return;
 const m=mods.find(m=>m.n===active),b=state.books[selected]??={};notice='';
 try{const res=await m.action(a,state,b,selected,v);if(res===false||a==="cancelMerge"){if(a==="cancelMerge")render();return}state.selected=selected;save();if([52,53,54,103].includes(active))publishPersonal();else core.resumeShelf?.();if(!notice)notice=t('تم التحديث','Updated');render()}catch(err){announce(err.message)}
});
const add=(n,g,label,html,action)=>mods.push({n,g,label,html,action});
const R=host.rafDesk={t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read,add,mods,open:(n=2,k)=>{go(n,k);if(!ui.open)ui.showModal()}};
function attach(){
 for(const slot of app.querySelectorAll('nav,article .actions')){
 if(slot.querySelector('.reader-open'))continue;
 const b=document.createElement('button');b.type='button';b.className='reader-open';b.textContent=slot.closest('article')?t('دوّن','Journal'):t('مفكرة القراءة','Reading desk');slot.append(b)
 }
}
app.addEventListener('click',ev=>{const b=ev.target.closest('.reader-open');if(!b)return;ev.stopImmediatePropagation();ev.preventDefault();R.open(2,b.closest('article')?.dataset.id)},true);
new MutationObserver(attach).observe(app,{childList:true,subtree:true});attach();
add(2,0,['يوميات الكتاب','Reading journal'],(s,b)=>area('memo',t('ملاحظات خاصة على الجهاز','Private notes on this device'),b.memo)+btn(t('حفظ الملاحظة','Save note'))+items(notes().filter(([,x])=>x.memo).map(([k,x])=>btn(name(k)||k,'pick',k)+block(x.memo.slice(0,150)))),(a,s,b)=>{b.memo=value('memo').trim();b.edited=stamp()});
})();


// 003  تقدّم الصفحات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const lib=R.lib={
 sessions:(k='')=>notes().flatMap(([j,x])=>k&&k!==j?[]:(x.sessions||[]).map(r=>({...r,k:j}))).sort((x,y)=>y.date.localeCompare(x.date)),
 rem:b=>Math.max(0,(b.total||0)-(b.page||0)),
 shift:(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),
 dayTotal:(d,field='pages')=>sum(lib.sessions().filter(x=>x.date===d).map(x=>x[field])),
 pace:k=>{const l=lib.sessions(k);return sum(l.map(r=>r.pages))/(sum(l.map(r=>r.minutes))||1)},
 check:(v,a,b)=>{if(!v)throw Error(t(a,b));return v},
 req:k=>lib.check(value(k).trim(),'أكمل البيانات أولاً.','Please fill in this field.'),
 choose:(l='')=>btn(l||t('حفظ','Save')),
 collection:(s,id)=>s.collections?.find(c=>c.id===id),
 booksBy:ids=>ids.filter(k=>find(k)).map(k=>[k,entry(k)]),
 plan:(b)=>b.total?bar(b.page||0,b.total)+' '+block((b.page||0)+' / '+b.total):block(t('سجّل عدد الصفحات في أداة تقدّم الصفحات.','Enter the page count in Page progress.')),
 meter:(n,d)=>block(n+' / '+d)+bar(n,d)
};
const {plan,choose,check}=lib;

R.add(3,0,['تقدّم الصفحات','Page progress'],(s,b,k)=>{
return plan(b)+num('pos',t('آخر صفحة قرأتها بالكامل','Last completed page'),b.page||0)+num('max',t('صفحات الكتاب','Total pages'),b.total||'',1)+choose()+items(notes().filter(([,x])=>x.total).map(([i,x])=>btn(name(i)||i,'pick',i)+bar(x.page||0,x.total)))
},(a,s,b,k,v)=>{
const p=+value('pos'),m=+value('max');check(p<=m,'الصفحة أكبر من عدد الصفحات','Page exceeds total');b.total=m;b.page=p;b.lastProgress=stamp();if(p>0)b.started||=now();if(p===m)b.finished||=now();else delete b.finished;
if(core.shelf&&core.commit){const shelf=core.shelf();if(p>0)shelf[k]=p===m?3:2;else if(shelf[k])shelf[k]=1;core.commit()}
});
})(document.querySelector('raf-discovery')?.rafDesk);


// 004  علامات الصفحة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(4,0,['علامات الصفحة','Page bookmarks'],(s,b,k)=>{
const old=Object.entries(b.editions||{}).map(([total,x])=>'<details><summary>'+t('طبعة سابقة','Previous edition')+' • '+x.page+' / '+total+'</summary>'+x.bookmarks.map(m=>block(m.page+' • '+m.text)).join('')+'</details>').join('')
return old+num('mark',t('رقم الصفحة','Page'),b.page||1,1,b.total||100000)+field('label',t('سبب الرجوع','Why return here?'),'','text','maxlength="240" required')+choose()+items([...(b.bookmarks||[])].sort((x,y)=>x.page-y.page).map(x=>block(x.page+' • '+x.text)+btn(t('إزالة','Remove'),'del',x.id)))
},(a,s,b,k,v)=>{if(a==='del')b.bookmarks=b.bookmarks.filter(x=>x.id!==v);else(b.bookmarks??=[]).push({id:id(),page:+value('mark'),text:req('label')})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 005  تدوينات مؤرخة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(5,0,['تدوينات مؤرخة','Dated reflections'],(s,b,k)=>{
return date('when',t('التاريخ','Date'),now(),'max="'+now()+'"')+area('body',t('فكرة من جلسة اليوم','What stayed with you?'))+choose()+items([...(b.journal||[])].sort((a,b)=>b.date.localeCompare(a.date)).map(j=>block(j.date+' • '+j.text)+btn(t('إزالة','Remove'),'del',j.id)))
},(a,s,b,k,v)=>{if(a==='del')b.journal=b.journal.filter(x=>x.id!==v);else(b.journal??=[]).unshift({id:id(),date:value('when'),text:req('body')})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 006  بداية القراءة ونهايتها
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(6,0,['بداية القراءة ونهايتها','Reading timeline'],(s,b,k)=>{
const end=b.finished||now();return date('start',t('بدأت في','Started on'),b.started||now(),'max="'+now()+'"')+field('end',t('انتهيت في • اختياري','Finished on • optional'),b.finished,'date','max="'+now()+'"')+choose()+(b.started?block(t('أيام من البداية حتى ','Calendar days through ')+end+' • '+(days(b.started,end)+1)):'')+items(notes().filter(([,x])=>x.finished).sort((x,y)=>y[1].finished.localeCompare(x[1].finished)).map(([i,x])=>btn(name(i)||i,'pick',i)+e(x.finished)))
},(a,s,b,k,v)=>{const start=value('start'),end=value('end');check(!end||end>=start,'تاريخ النهاية يسبق البداية','End date is before the start');b.started=start;b.finished=end});
})(document.querySelector('raf-discovery')?.rafDesk);


// 007  التقييم ومراجعتي للكتاب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(7,0,['التقييم ومراجعتي للكتاب','Ratings and reviews'],(s,b,k)=>{
return select('stars',t('تقييمي','My rating'),[[0,t('بدون تقييم','Unrated')],...[1,2,3,4,5].map(v=>[v,'★'.repeat(v)])],b.rating||0)+area('review',t('مراجعتي','My review'),b.review)+choose()+items(notes().filter(([,x])=>x.rating||x.review).sort((x,y)=>(y[1].rating||0)-(x[1].rating||0)).map(([i,x])=>btn(name(i)||i,'pick',i)+'★'.repeat(x.rating||0)+block(x.review||'')))
},(a,s,b,k,v)=>{b.rating=+value('stars');b.review=value('review').trim()});
})(document.querySelector('raf-discovery')?.rafDesk);


// 008  تصنيف شخصي بالوسوم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(8,1,['تصنيف شخصي بالوسوم','Personal tags'],(s,b,k)=>{
const tags=unique(notes().flatMap(([,x])=>x.tags||[]));return field('tags',t('افصل الوسوم بفواصل','Comma-separated tags'),(b.tags||[]).join(', '),'text','maxlength="450"')+choose()+items(tags.map(tag=>btn('+ '+tag,'tag',tag)+' × '+notes().filter(([,x])=>x.tags?.includes(tag)).length))
},(a,s,b,k,v)=>{b.tags=unique([...lines(value('tags')),...(a==='tag'?[v]:[])])});
})(document.querySelector('raf-discovery')?.rafDesk);


// 009  بحث داخل مفكرتي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(9,0,['بحث داخل مفكرتي','Search personal writing'],(s,b,k)=>{
const q=(s.noteQuery||'').toLowerCase();return field('text',t('كلمة في ملاحظة أو مراجعة أو علامة','Search notes, reviews and bookmarks'),s.noteQuery)+btn(t('ابحث','Search'))+items(notes().flatMap(([i,x])=>[x.memo,x.review,...(x.bookmarks||[]).map(r=>r.text),...(x.journal||[]).map(r=>r.text)].filter(txt=>txt&&txt.toLowerCase().includes(q)).map(txt=>btn(name(i)||i,'pick',i)+block(txt))))
},(a,s,b,k,v)=>{s.noteQuery=value('text').trim()});
})(document.querySelector('raf-discovery')?.rafDesk);


// 010  دفتر الاقتباسات والمواضع
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(10,0,['دفتر الاقتباسات والمواضع','Quotation notebook'],(s,b,k)=>{
return area('quote',t('اقتباس من نسختك','Quote from your copy'),' ',800)+field('source',t('صفحة أو فصل','Page or chapter'),'','text','required maxlength="120"')+choose()+items(notes().flatMap(([i,x])=>(x.quotes||[]).map(r=>btn(name(i)||i,'pick',i)+block(r.ref+' • '+r.text)+(i===k?btn(t('إزالة','Remove'),'del',r.id):''))))
},(a,s,b,k,v)=>{if(a==='del')b.quotes=b.quotes.filter(x=>x.id!==v);else(b.quotes??=[]).unshift({id:id(),ref:req('source'),text:req('quote')})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 011  تسجيل جلسات القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(11,2,['تسجيل جلسات القراءة','Reading session log'],(s,b,k)=>{
return block(t('السجل مستقل عن آخر صفحة عشان تقدر تسجّل إعادة القراءة.','Logging a session leaves your page marker unchanged, including for rereads.'))+date('when',t('اليوم','Day'),now(),'max="'+now()+'"')+num('minutes',t('مدة الجلسة بالدقائق','Minutes'),20,1,1440)+num('pages',t('قرأت كام صفحة؟','Pages read'),10)+choose()+items(sessions(k).map(r=>block(r.date+' • '+r.minutes+t(' د • ',' min • ')+r.pages+t(' ص',' pp'))+btn(t('إزالة','Remove'),'del',r.id)))
},(a,s,b,k,v)=>{if(a==='del')b.sessions=b.sessions.filter(r=>r.id!==v);else(b.sessions??=[]).push({id:id(),date:value('when'),minutes:+value('minutes'),pages:+value('pages')})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 012  ساعة القراءة مع إيقاف مؤقت
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

const elapsed=x=>Math.max(0,(x.seconds||0)+(x.from?Math.floor((Date.now()-x.from)/1000):0));
setInterval(()=>{if(!ui.open)return;const el=query('[data-watch]');if(el)el.textContent=elapsed(entry(query('[name=book]').value).timer||{})},1000)

R.add(12,2,['ساعة القراءة مع إيقاف مؤقت','Reading stopwatch'],(s,b,k)=>{
const timer=b.timer||{},seconds=elapsed(timer);return '<output data-watch>'+seconds+'</output>'+e(t(' ثانية',' seconds'))+block(t('يُحسب الزمن حتى لو أغلقت الصفحة. تُقرّب الجلسة لأقرب دقيقة بحد أدنى دقيقة.','Time runs even when this page closes. Logs round to the nearest minute, minimum one.'))+btn(timer.from?t('إيقاف مؤقت','Pause'):t('تشغيل','Start'),'toggle')+num('pages',t('صفحات الجلسة','Session pages'),0)+choose(t('إنهاء وحفظ الجلسة','Finish and log'))+btn(t('تصفير','Reset'),'reset')
},(a,s,b,k,v)=>{
const timer=b.timer??={};let seconds=elapsed(timer);
if(a==='toggle'){if(timer.from){timer.seconds=seconds;delete timer.from}else timer.from=Date.now()}
if(a==='save'){check(seconds>=1&&seconds<=86400,'سجّل مدة بين ثانية ويوم','Log between one second and one day');(b.sessions??=[]).push({id:id(),date:now(),minutes:Math.max(1,Math.round(seconds/60)),pages:+value('pages')});delete b.timer}
if(a==='reset')delete b.timer
});
})(document.querySelector('raf-discovery')?.rafDesk);


// 013  جلسة تركيز واستراحة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

function timer(f){if(!f)return '';let sec=Math.floor((Date.now()-f.from)/1000),left=f.read*60-sec,active=left>0;if(!active)left+=f.pause*60;if(left<=0)return t('انتهت الدورة','Cycle complete');return (active?t('قراءة','Read'):t('استراحة','Rest'))+' '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')}
setInterval(()=>{if(!ui.open)return;const p=query('[data-cycle]');if(p)p.textContent=timer(entry(query('[name=book]').value).focus)},1000)

R.add(13,2,['جلسة تركيز واستراحة','Focus and break cycles'],(s,b,k)=>{
return num('focus',t('قراءة بالدقائق','Reading minutes'),b.focus?.read||25,1,180)+num('pause',t('استراحة بالدقائق','Break minutes'),b.focus?.pause||5,1,60)+choose(t('ابدأ دورة','Start cycle'))+btn(t('إيقاف','Stop'),'stop')+'<p data-cycle role="timer">'+e(timer(b.focus))+'</p>'
},(a,s,b,k,v)=>{if(a==='stop')delete b.focus;else b.focus={from:Date.now(),read:+value('focus'),pause:+value('pause')}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 014  نشاط آخر أسبوع
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(14,2,['نشاط آخر أسبوع','Seven-day activity'],(s,b,k)=>{
const metric=s.weekUnit||'pages',vals=Array.from({length:7},(_,j)=>shift(now(),j-6)).map(d=>[d,dayTotal(d,metric)]);return select('unit',t('المقياس','Metric'),[['pages',t('صفحات','Pages')],['minutes',t('دقائق','Minutes')]],metric)+choose(t('تطبيق','Apply'))+block(t('الإجمالي • ','Total • ')+sum(vals.map(x=>x[1])))+items(vals.map(([d,n])=>block(d+' • '+n)+bar(n,Math.max(1,...vals.map(x=>x[1])))))+block(t('النسب مقارنة بأعلى يوم.','Bars compare each day to your most active day.'))
},(a,s,b,k,v)=>{s.weekUnit=value('unit')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 015  تقويم القراءة الشهري
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(15,2,['تقويم القراءة الشهري','Monthly reading calendar'],(s,b,k)=>{
const mo=s.month||now().slice(0,7),start=mo+'-01',n=new Date(Date.UTC(+mo.slice(0,4),+mo.slice(5),0)).getUTCDate(),offset=new Date(start).getUTCDay();
return field('mo',t('الشهر','Month'),mo,'month','required min="1900-01" max="2200-12"')+choose(t('عرض','View'))+block(t('الأحد أول الأسبوع. اختر يومًا لمعرفة ما قرأته.','Sunday first. Choose a day for its reading log.'))+'<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));direction:ltr">'+Array.from({length:offset},()=>'<span></span>').join('')+Array.from({length:n},(_,j)=>{let d=shift(start,j);return '<button type="button" data-do="day" data-val="'+d+'" style="padding:5px 0;margin:2px;border:1px solid #719280;background:'+(dayTotal(d,'minutes')?'#166450;color:white':'transparent;color:inherit')+'">'+(j+1)+'</button>'}).join('')+'</div>'+(s.pickedDay?block(s.pickedDay)+items(sessions().filter(r=>r.date===s.pickedDay).map(r=>btn(name(r.k)||r.k,'pick',r.k)+block(r.minutes+t(' دقيقة',' min')))):'')
},(a,s,b,k,v)=>{if(a==='day')s.pickedDay=v;else{check(/^(19[0-9]{2}|20[0-9]{2}|21[0-9]{2}|2200)-(0[1-9]|1[0-2])$/.test(value('mo')),'اختر شهرًا صحيحًا','Select a valid month');s.month=value('mo');delete s.pickedDay}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 016  سلسلة أيام القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(16,2,['سلسلة أيام القراءة','Reading streaks'],(s,b,k)=>{
const dates=unique(sessions().map(r=>r.date)).sort();let run=0,best=0,end='',prior='';for(let d of dates){run=prior&&days(prior,d)===1?run+1:1;prior=d;if(run>best){best=run;end=d}}
return block(t('أيام قراءة متتالية حتى اليوم • ','Streak through today • ')+(prior===now()?run:0))+block(t('أطول سلسلة • ','Best streak • ')+best+(end?' ('+shift(end,1-best)+' → '+end+')':''))+block(t('إجمالي أيام القراءة • ','Active days • ')+dates.length)
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 017  سرعة القراءة والوقت المتبقي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(17,2,['سرعة القراءة والوقت المتبقي','Reading speed and time left'],(s,b,k)=>{
const rate=pace(k);if(!rate)return block(t('سجّل جلسة بعدد صفحات موجب أولًا.','Log a session with pages read first.'))+btn(t('تسجيل جلسة','Log session'),'goto',11)
return block(fmt(rate*60)+t(' صفحة في الساعة',' pages per hour'))+plan(b)+(b.total?block(t('وقت متبقٍ تقريبي بالدقائق • ','Estimated minutes remaining • ')+Math.ceil(rem(b)/rate)):'')
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 018  مقارنة سرعة كتابين
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(18,2,['مقارنة سرعة كتابين','Compare two reading speeds'],(s,b,k)=>{
const pair=s.against===k?null:s.against;return select('pair',t('الكتاب المقارن','Compare against'),all().filter(x=>x.id!==k).map(x=>[x.id,name(x)]),pair)+choose(t('مقارنة','Compare'))+(find(pair)?items([k,pair].map(j=>block(name(j)+' • '+(pace(j)?fmt(pace(j)*60)+t(' صفحة في الساعة',' pages/hour'):t('سجّل صفحات أولًا','Log pages first')))+bar(pace(j),Math.max(pace(k),pace(pair))))):'')
},(a,s,b,k,v)=>{s.against=value('pair')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 019  كتب متوقفة تحتاج متابعة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(19,1,['كتب متوقفة تحتاج متابعة','Stalled reading'],(s,b,k)=>{
const cutoff=s.sleepDays||7;return num('cutoff',t('غياب بالأيام','Days without a session'),cutoff,1,3650)+choose(t('اعرض','Find'))+items(notes().filter(([j,x])=>!x.finished&&(x.page||x.started||x.sessions?.length)).flatMap(([j,x])=>{let last=sessions(j)[0]?.date||x.started;return !last||days(last,now())>=cutoff?[btn(name(j)||j,'pick',j)+block(last||t('بلا تاريخ','Undated'))]:[]}))
},(a,s,b,k,v)=>{s.sleepDays=+value('cutoff')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 020  ملخص سنة القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(20,2,['ملخص سنة القراءة','Year in books'],(s,b,k)=>{
const y=String(s.year||now().slice(0,4)),annual=sessions().filter(x=>x.date.startsWith(y)),books=notes().filter(([,x])=>x.finished?.startsWith(y));return num('year',t('السنة','Year'),y,1900,2200)+choose(t('اعرض السنة','View year'))+block(t('صفحات • ','Pages • ')+sum(annual.map(r=>r.pages))+' / '+t('ساعات • ','Hours • ')+fmt(sum(annual.map(r=>r.minutes))/60))+block(t('كتب أنهيتها • ','Books finished • ')+books.length)+links(books.map(r=>r[0]))
},(a,s,b,k,v)=>{s.year=+value('year')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 021  هدف الصفحات اليومي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(21,2,['هدف الصفحات اليومي','Daily page goal'],(s,b,k)=>{
const n=dayTotal(now()),target=s.pageGoal||20;return num('goal',t('صفحات في اليوم','Pages per day'),target,1,10000)+choose()+meter(n,target)+block(n>=target?t('حققت هدف اليوم','Goal reached'):t('متبقي • ','Pages to go • ')+(target-n))
},(a,s,b,k,v)=>{s.pageGoal=+value('goal')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 022  هدف وقت القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(22,2,['هدف وقت القراءة','Daily reading minutes'],(s,b,k)=>{
const target=s.minGoal||30,n=dayTotal(now(),'minutes');return num('goal',t('الدقائق اليومية','Minutes per day'),target,1,1440)+choose()+meter(n,target)+block(t('جلسات 15 دقيقة متبقية • ','15-minute slots to go • ')+Math.max(0,Math.ceil((target-n)/15)))
},(a,s,b,k,v)=>{s.minGoal=+value('goal')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 023  تحدي إنهاء الكتب الشهري
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(23,2,['تحدي إنهاء الكتب الشهري','Monthly book challenge'],(s,b,k)=>{
const n=notes().filter(([,x])=>x.finished?.startsWith(now().slice(0,7))),target=s.finishGoal||2;return num('goal',t('كتب في الشهر','Books per month'),target,1,999)+choose()+meter(n.length,target)+links(n.map(([i])=>i))
},(a,s,b,k,v)=>{s.finishGoal=+value('goal')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 024  موعد إنهاء الكتاب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(24,2,['موعد إنهاء الكتاب','Book deadline'],(s,b,k)=>{
let left=b.due?days(now(),b.due)+1:0;return date('due',t('آخر يوم للقراءة','Last reading day'),b.due||shift(now(),14))+choose()+btn(t('إلغاء الموعد','Clear deadline'),'del')+plan(b)+(b.total&&b.due?block(!rem(b)?t('مكتمل','Completed'):left<=0?t('الموعد فات. اختَر موعدًا جديدًا.','Past due. Pick another date.'):t('صفحات يوميًا بدءًا من اليوم • ','Daily pages starting today • ')+Math.ceil(rem(b)/left)):'')
},(a,s,b,k,v)=>{if(a==='del')delete b.due;else b.due=value('due')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 025  جدول أيام الأسبوع
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(25,2,['جدول أيام الأسبوع','Weekly reading schedule'],(s,b,k)=>{
const daysAr=t('الأحد,الاثنين,الثلاثاء,الأربعاء,الخميس,الجمعة,السبت','Sun,Mon,Tue,Wed,Thu,Fri,Sat').split(','),pattern=s.pattern||[15,15,15,15,15,30,30];return block(t('اختر دقائق القراءة لكل يوم. الصفر يوم راحة.','Set minutes per day. Zero means rest.'))+'<div class="pair">'+daysAr.map((d,j)=>num('d'+j,d,pattern[j],0,1440)).join('')+'</div>'+choose()+block(t('وقت الأسبوع بالدقائق • ','Weekly minutes • ')+sum(pattern))+block(t('بالسرعة المسجّلة لهذا الكتاب • ','At this book’s pace • ')+Math.floor(sum(pattern)*pace(k))+t(' صفحة',' pages'))
},(a,s,b,k,v)=>{s.pattern=Array.from({length:7},(_,j)=>+value('d'+j))});
})(document.querySelector('raf-discovery')?.rafDesk);


// 026  ماذا أقرأ في وقتي المتاح؟
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(26,2,['ماذا أقرأ في وقتي المتاح؟','What fits my time slot?'],(s,b,k)=>{
let mins=s.slot||30;return num('slot',t('وقت الفراغ بالدقائق','Free minutes'),mins,1,1440)+choose(t('احسب','Calculate'))+items(notes().filter(([j,x])=>pace(j)>0&&rem(x)>0).sort(([j,x],[h,y])=>rem(x)/pace(j)-rem(y)/pace(h)).map(([j,x])=>btn(name(j)||j,'pick',j)+block(t('حتى الصفحة ','Up to page ')+Math.min(x.total,(x.page||0)+Math.floor(mins*pace(j)))+(rem(x)<=mins*pace(j)?t(' • ينتهي',' • finish'):''))),t('سجّل الصفحات والجلسات للكتب الحالية.','Log pages and sessions for current books.'))
},(a,s,b,k,v)=>{s.slot=+value('slot')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 027  توقّع يوم الانتهاء
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(27,2,['توقّع يوم الانتهاء','Forecast completion'],(s,b,k)=>{
if(!b.total)return plan(b);if(!rem(b))return block(t('مكتمل','Completed'));const weekly=s.pattern||Array(7).fill(s.minGoal||30),rate=pace(k);if(!rate||!sum(weekly))return block(t('سجّل سرعتك وحدد وقتًا أسبوعيًا.','Log reading speed and set weekly time.'));let target=rem(b)/rate,n=Math.max(0,Math.ceil(target/sum(weekly))-1);target-=n*sum(weekly);let j=0;for(;j<7;j++)if((target-=weekly[(new Date().getDay()+j)%7])<=0)break;return block(t('الموعد المتوقع إن بدأت اليوم • ','Estimated finish starting today • ')+(n>5000?t('أكثر من 5000 أسبوع','Over 5000 weeks'):shift(now(),n*7+j)))+block(t('دقائق الأسبوع • ','Weekly minutes • ')+sum(weekly))
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 028  تقسيم الصفحات على جلسات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(28,2,['تقسيم الصفحات على جلسات','Split pages into sessions'],(s,b,k)=>{
let n=b.chunkCount||5;return num('n',t('عدد الجلسات','Sessions'),n,1,100)+choose(t('قسّم','Split'))+plan(b)+items(Array.from({length:Math.min(n,rem(b))},(_,j)=>{let start=Math.floor(j*rem(b)/n)+1,end=Math.floor((j+1)*rem(b)/n);if(n>rem(b))start=end=j+1;return block(t('الجلسة ','Session ')+(j+1)+' • '+((b.page||0)+start)+' – '+((b.page||0)+end))}))
},(a,s,b,k,v)=>{b.chunkCount=+value('n')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 029  توزيع القراءة حتى موعد التسليم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(29,2,['توزيع القراءة حتى موعد التسليم','Deadline itinerary'],(s,b,k)=>{
if(!b.due)return btn(t('حدّد موعدًا أولًا','Set a deadline'),'goto',24);if(!b.total)return plan(b);if(!rem(b))return block(t('مكتمل','Done'));let n=days(now(),b.due)+1;if(n<1||n>366)return block(t('حدّد موعدًا من اليوم وحتى سنة.','Choose a deadline within one year.'));const pattern=s.pattern||Array(7).fill(1),weights=Array.from({length:n},(_,j)=>pattern[(new Date().getDay()+j)%7]);if(!sum(weights))return block(t('أضف يوم قراءة قبل الموعد.','Add a reading day before the deadline.'));let current=0,prev=b.page||0;return items(weights.flatMap((w,j)=>{current+=w;let end=(b.page||0)+Math.floor(current*rem(b)/sum(weights));if(prev===end)return [];let text=shift(now(),j)+' • '+(prev+1)+' – '+end;prev=end;return [block(text)]}))
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 030  خطوات متابعة الكتاب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(30,0,['خطوات متابعة الكتاب','Book checklist'],(s,b,k)=>{
let tasks=b.tasks||[];return field('task',t('الخطوة التالية','Next step'),'','text','required maxlength="240"')+choose(t('أضف','Add'))+meter(tasks.filter(r=>r.done).length,tasks.length)+items(tasks.map(r=>btn((r.done?'☑ ':'☐ ')+r.text,'toggle',r.id)+btn(t('حذف','Delete'),'del',r.id)))
},(a,s,b,k,v)=>{if(a==='del')b.tasks=b.tasks.filter(r=>r.id!==v);else if(a==='toggle'){let r=b.tasks.find(r=>r.id===v);r.done=!r.done}else(b.tasks??=[]).push({id:id(),text:req('task'),done:false})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 031  محطات الإنجاز
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(31,2,['محطات الإنجاز','Progress milestones'],(s,b,k)=>{
if(!b.total)return plan(b);return num('n',t('تقسيم الكتاب إلى أجزاء','Split book into parts'),b.parts||4,2,20)+choose()+items(unique(Array.from({length:b.parts||4},(_,j)=>Math.ceil(b.total*(j+1)/(b.parts||4)))).map(mark=>block(t('صفحة ','Page ')+mark+' • '+(b.page>=mark?'✓':(mark-(b.page||0))+t(' متبقية',' left')))))
},(a,s,b,k,v)=>{b.parts=+value('n')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 032  مراجعة انتظام الأهداف
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(32,2,['مراجعة انتظام الأهداف','Goal consistency'],(s,b,k)=>{
const n=s.audit||14,windowDays=Array.from({length:n},(_,j)=>shift(now(),-j)),hits=windowDays.filter(d=>dayTotal(d)>=(s.pageGoal||20)&&dayTotal(d,'minutes')>=(s.minGoal||30));return num('n',t('عدد الأيام حتى اليوم','Days through today'),n,1,90)+choose()+block(t('أيام تجاوزت أو بلغت هدفي الوقت والصفحات معًا','Days meeting both current goals'))+meter(hits.length,n)+items(windowDays.filter(d=>!hits.includes(d)).map(d=>block(d+' • '+t('العجز ','Gap ')+Math.max(0,(s.pageGoal||20)-dayTotal(d))+t(' ص، ',' pp, ')+Math.max(0,(s.minGoal||30)-dayTotal(d,'minutes'))+t(' د',' min'))))
},(a,s,b,k,v)=>{s.audit=+value('n')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 033  مجموعات الكتب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(33,1,['مجموعات الكتب','Book collections'],(s,b,k)=>{
return field('new',t('اسم مجموعة جديدة','New collection name'),'','text','required maxlength="80"')+choose(t('أنشئ وضُمّ الكتاب','Create with current book'))+items((s.collections||[]).map(c=>block(c.title+' • '+c.ids.length)+btn(c.ids.includes(k)?t('انزع الكتاب','Remove book'):t('ضم الكتاب','Add book'),'toggle',c.id)+(!c.ids.length?btn(t('حذف المجموعة الفارغة','Delete empty collection'),'del',c.id):'')+links(c.ids)))
},(a,s,b,k,v)=>{
if(a==='save'){let title=req('new');check(!s.collections?.some(x=>x.title===title),'الاسم موجود','Name in use');(s.collections??=[]).push({id:id(),title,ids:[k]})}
if(a==='toggle'){let c=collection(s,v);c.ids=c.ids.includes(k)?c.ids.filter(i=>i!==k):[...c.ids,k]}
if(a==='del')s.collections=s.collections.filter(x=>x.id!==v||x.ids.length)
});
})(document.querySelector('raf-discovery')?.rafDesk);


// 034  دمج مجموعتين دون تكرار
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(34,1,['دمج مجموعتين دون تكرار','Merge unique books'],(s,b,k)=>{
const c=(s.collections||[]).map(r=>[r.id,r.title]);return c.length<2?btn(t('أنشئ مجموعتين أولًا','Create two collections first'),'goto',33):select('first',t('الأولى','First'),c,c[0][0])+select('second',t('الثانية','Second'),c,c[1][0])+field('merged',t('اسم النسخة المدمجة','New name'),'','text','required maxlength="80"')+choose(t('احتفظ بالأصلين وأنشئ نسخة مدمجة','Keep originals and create merged copy'))+block(s.merged||'')
},(a,s,b,k,v)=>{
let c=collection(s,value('first')),d=collection(s,value('second')),title=req('merged');check(c!==d&&!s.collections.some(c=>c.title===title),'اختر مجموعتين مختلفتين واسمًا جديدًا','Choose different collections and a new name');let ids=unique([...c.ids,...d.ids]);s.collections.push({id:id(),title,ids});s.merged=title+' • '+ids.length+t(' كتابًا • عدد التكرارات المستبعدة ',' books • duplicates avoided ')+(c.ids.length+d.ids.length-ids.length)
});
})(document.querySelector('raf-discovery')?.rafDesk);


// 035  التداخل بين المجموعات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(35,1,['التداخل بين المجموعات','Collection overlaps'],(s,b,k)=>{
const cc=s.collections||[];return items(cc.flatMap((c,j)=>cc.slice(j+1).map(d=>{const keys=c.ids.filter(i=>d.ids.includes(i));return block(c.title+' ∩ '+d.title+' • '+keys.length)+bar(keys.length,unique([...c.ids,...d.ids]).length)+(keys.length?links(keys):'')})),t('أنشئ مجموعتين للمقارنة.','Create two collections first.'))+block(t('النسبة هي عدد الكتب المشتركة مقسومًا على مجموع الكتب دون تكرار.','Overlap equals shared titles divided by distinct titles.'))
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 036  إنجاز كل مجموعة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(36,1,['إنجاز كل مجموعة','Progress by collection'],(s,b,k)=>{
return items((s.collections||[]).map(c=>{const bs=booksBy(c.ids),finished=bs.filter(([j,x])=>x.finished||core.shelf?.()[j]===3).length;return block(c.title+' • '+t('مكتمل','finished'))+meter(finished,bs.length)+block(t('الصفحات المسجّلة • ','Recorded pages • '))+meter(sum(bs.map(([,x])=>x.page)),sum(bs.map(([,x])=>x.total)))}))
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 037  بحث يجمع عدة وسوم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(37,1,['بحث يجمع عدة وسوم','Combine personal tags'],(s,b,k)=>{
const q=lines(s.tagsQuery||''),mode=s.tagsMode||'all';return block(unique(notes().flatMap(([,x])=>x.tags||[])).join(' • '))+field('query',t('الوسوم مفصولة بفواصل','Tags, separated by commas'),s.tagsQuery)+select('mode',t('الشرط','Match'),[['all',t('كلها','All')],['any',t('أي منها','Any')],['none',t('استبعاد الكل','None')]],mode)+choose(t('بحث','Search'))+(q.length?links(all().filter(x=>{let n=q.filter(tag=>entry(x.id).tags?.includes(tag)).length;return mode==='all'?n===q.length:mode==='any'?n>0:n===0}).map(x=>x.id)):'')
},(a,s,b,k,v)=>{s.tagsQuery=req('query');s.tagsMode=value('mode')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 038  طابور القراءة وترتيبه
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(38,1,['طابور القراءة وترتيبه','Reorder my reading queue'],(s,b,k)=>{
const q=(s.queue||[]).filter(find);return (!q.includes(k)?btn(t('أضف الكتاب المختار','Queue this book'),'add'):'')+items(q.map((j,n)=>block((n+1)+' • '+name(j))+(n?btn(t('تقديم','Move up'),'up',j):'')+(n+1<q.length?btn(t('تأخير','Move down'),'down',j):'')+btn(t('حذف','Remove'),'del',j)))
},(a,s,b,k,v)=>{const q=s.queue=(s.queue||[]).filter(find);if(a==='add'&&!q.includes(k))q.push(k);if(a==='del')s.queue=q.filter(j=>j!==v);if(['up','down'].includes(a)){let i=q.indexOf(v),j=i+(a==='up'?-1:1);if(q[j])[q[i],q[j]]=[q[j],q[i]]}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 039  مصفوفة الأولويات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(39,1,['مصفوفة الأولويات','Reading priorities'],(s,b,k)=>{
const scale=[t('بلا أولوية','Unassigned'),t('عادية','Normal'),t('مهمة','Important'),t('عاجلة','Urgent')];return select('priority',t('الأولوية','Priority'),scale.map((l,j)=>[j,l]),b.priority||0)+choose()+items([3,2,1].map(n=>block(scale[n])+links(notes().filter(([j,x])=>x.priority===n&&!x.finished&&core.shelf?.()[j]!==3).map(([j])=>j))))
},(a,s,b,k,v)=>{b.priority=+value('priority')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 040  دليل موقع النسخة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(40,1,['دليل موقع النسخة','Locate a copy'],(s,b,k)=>{
const places=unique(notes().map(([,x])=>x.place).filter(Boolean)).sort();return field('place',t('اسم المكتبة أو المسار الرقمي','Bookcase or digital folder'),b.place,'text','maxlength="120"')+field('spot',t('الرف أو اسم الملف','Shelf or filename'),b.spot,'text','maxlength="120"')+choose()+items(places.map(place=>block(place)+items(notes().filter(([,x])=>x.place===place).map(([i,x])=>btn(name(i)||i,'pick',i)+e(x.spot)))))
},(a,s,b,k,v)=>{b.place=value('place').trim();b.spot=value('spot').trim()});
})(document.querySelector('raf-discovery')?.rafDesk);


// 041  جرد المكتبة حسب المكان
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(41,1,['جرد المكتبة حسب المكان','Inventory check by location'],(s,b,k)=>{
const shelf=notes().filter(([,x])=>x.place&&(!b.place||x.place===b.place));return block(b.place||t('كل المواقع','All locations'))+meter(shelf.filter(([,x])=>x.checked===now()).length,shelf.length)+items(shelf.map(([j,x])=>block(name(j)+' • '+x.place+' / '+x.spot)+btn(x.checked===now()?t('✓ موجود اليوم','✓ Found today'):t('تأكيد وجوده','Mark as found'),'toggle',j)+block(x.checked||'')),t('سجّل مكان النسخة أولًا','Record copy locations first'))
},(a,s,b,k,v)=>{let x=entry(v);if(x.checked===now())delete x.checked;else x.checked=now()});
})(document.querySelector('raf-discovery')?.rafDesk);


// 042  تفضيلات نوع النسخة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(42,1,['تفضيلات نوع النسخة','Reading formats'],(s,b,k)=>{
const kinds=[['',t('غير محدد','Unassigned')],['paper',t('ورقي','Print')],['audio',t('صوتي','Audio')],['digital',t('إلكتروني','E-book')]];return select('kind',t('نوع نسختي','My format'),kinds,b.format||'')+choose()+items(kinds.slice(1).map(([kind,label])=>{const books=notes().filter(([,x])=>x.format===kind);return block(label+' • '+books.length+t(' كتاب • دقائق مسجلة ',' books • minutes logged ')+sum(books.flatMap(([i])=>sessions(i).map(r=>r.minutes))))+links(books.map(([i])=>i))}))
},(a,s,b,k,v)=>{b.format=value('kind')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 043  سجل شراء نسخي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(43,1,['سجل شراء نسخي','Purchase log'],(s,b,k)=>{
return date('on',t('التاريخ','Date'),now(),'max="'+now()+'"')+field('price',t('التكلفة بالجنيه المصري','Cost in EGP'),'','number','required min="0" max="999999" step=".01"')+field('shop',t('اسم البائع','Vendor'),'','text','maxlength="120"')+choose(t('تسجيل شراء سابق','Record past purchase'))+items((b.purchases||[]).map(r=>block(r.date+' • '+r.price+' EGP • '+r.shop)+btn(t('حذف','Delete'),'del',r.id)))
},(a,s,b,k,v)=>{if(a==='del')b.purchases=b.purchases.filter(r=>r.id!==v);else(b.purchases??=[]).unshift({id:id(),date:value('on'),shop:value('shop').trim(),price:+value('price')})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 044  ميزانية شراء الكتب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(44,1,['ميزانية شراء الكتب','Monthly book budget'],(s,b,k)=>{
const spending=notes().flatMap(([j,x])=>(x.purchases||[]).filter(r=>r.date.startsWith(now().slice(0,7))).map(r=>({...r,j}))),used=sum(spending.map(r=>Math.round(r.price*100)))/100,limit=s.budget||500;return num('cap',t('ميزانية الشهر بالجنيه','Monthly limit in EGP'),limit,1,1000000)+choose()+meter(used,limit)+block((used>limit?t('تجاوز • ','Overspent • '):t('متبقي • ','Remaining • '))+Math.abs(limit-used).toFixed(2)+' EGP')+items(spending.map(r=>btn(name(r.j)||r.j,'pick',r.j)+e(r.price)+' EGP'))
},(a,s,b,k,v)=>{s.budget=+value('cap')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 045  تكلفة ساعة القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(45,1,['تكلفة ساعة القراءة','Cost per reading hour'],(s,b,k)=>{
const stats=notes().flatMap(([j,x])=>{let mins=sum(sessions(j).map(r=>r.minutes));if(!mins||!x.purchases?.length)return [];return [[j,sum(x.purchases.map(r=>r.price))*60/mins]]});return block(t('من تكلفة كل النسخ ووقت القراءة المسجّل.','Uses all recorded copies and logged reading time.'))+items(stats.sort((x,y)=>x[1]-y[1]).map(([j,cost])=>btn(name(j)||j,'pick',j)+block(cost.toFixed(2)+' EGP / h')),t('سجّل تكلفة الشراء ووقت القراءة.','Record both purchases and reading time.'))
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 046  سجل إعادة القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(46,0,['سجل إعادة القراءة','Reread log'],(s,b,k)=>{
return date('when',t('تاريخ إعادة القراءة','Reread date'),now(),'max="'+now()+'"')+area('change',t('ما الذي لاحظته هذه المرّة؟','What changed for you this time?'))+choose()+block(t('عدد مرات الإعادة • ','Rereads • ')+(b.rereads?.length||0))+items([...(b.rereads||[])].sort((x,y)=>y.when.localeCompare(x.when)).map(r=>block(r.when+' • '+r.text)+btn(t('إزالة','Remove'),'del',r.id)))
},(a,s,b,k,v)=>{if(a==='del')b.rereads=b.rereads.filter(r=>r.id!==v);else(b.rereads??=[]).push({id:id(),when:value('when'),text:req('change')})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 047  تأجيل القراءة والتذكير الداخلي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(47,1,['تأجيل القراءة والتذكير الداخلي','Pause and revisit'],(s,b,k)=>{
return field('reason',t('سبب التوقف','Reason for pausing'),b.pause?.reason,'text','required maxlength="250"')+date('until',t('الرجوع في','Revisit on'),b.pause?.until||shift(now(),7))+choose(t('تأجيل','Pause'))+items(notes().filter(([,x])=>x.pause).sort((a,b)=>a[1].pause.until.localeCompare(b[1].pause.until)).map(([j,x])=>btn(name(j)||j,'pick',j)+block(x.pause.reason+' • '+x.pause.until+(x.pause.until<=now()?t(' • حان الموعد',' • due'):''))+btn(t('استئناف','Resume'),'resume',j)))
},(a,s,b,k,v)=>{if(a==='resume')delete entry(v).pause;else b.pause={reason:req('reason'),until:value('until')}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 048  المراجعة الدورية للعلامات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(48,0,['المراجعة الدورية للعلامات','Bookmark review queue'],(s,b,k)=>{
const pending=notes().flatMap(([j,x])=>(x.bookmarks||[]).filter(r=>!r.again||r.again<=now()).map(r=>({...r,j})));return block(t('علامات جاهزة للمراجعة • ','Ready for review • ')+pending.length)+items(pending.map(r=>btn(name(r.j)||r.j,'pick',r.j)+block(r.page+' • '+r.text)+btn(t('راجع غدًا','Tomorrow'),'soon',r.id)+btn(t('مراجعة بعد أسبوع','In one week'),'later',r.id)))
},(a,s,b,k,v)=>{const mark=notes().flatMap(([,x])=>x.bookmarks||[]).find(r=>r.id===v);if(mark)mark.again=shift(now(),a==='soon'?1:7)});
})(document.querySelector('raf-discovery')?.rafDesk);


// 049  تقسيم الوقت بين الكتب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(49,2,['تقسيم الوقت بين الكتب','Split time across books'],(s,b,k)=>{
const active=notes().filter(([j,x])=>!x.finished&&!x.pause&&core.shelf?.()[j]!==3&&(core.shelf?.()[j]===2||x.started||x.page)),mins=s.split||60,total=sum(active.map(([,x])=>x.priority||1));let n=0;return num('minutes',t('دقائق متاحة','Available minutes'),mins,1,1440)+choose(t('وزّع الوقت','Allocate'))+block(t('التوزيع موزون بالأولوية للكتب الحالية.','Weighted by priority across active books.'))+items(active.map(([j,x])=>{let was=Math.floor(mins*n/total);n+=x.priority||1;return btn(name(j)||j,'pick',j)+block(Math.floor(mins*n/total)-was+t(' دقيقة',' min'))}))
},(a,s,b,k,v)=>{s.split=+value('minutes')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 050  كشف جلسات بين تاريخين
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(50,2,['كشف جلسات بين تاريخين','Reading date range report'],(s,b,k)=>{
const from=s.range?.from||shift(now(),-29),to=s.range?.to||now(),list=sessions().filter(r=>r.date>=from&&r.date<=to);return date('begin',t('من','From'),from)+date('end',t('إلى','To'),to)+choose(t('احسب','Calculate'))+block(list.length+t(' جلسة • ',' sessions • ')+sum(list.map(r=>r.pages))+t(' صفحة • ',' pages • ')+sum(list.map(r=>r.minutes))+t(' دقيقة',' min'))+items(unique(list.map(r=>r.k)).map(j=>btn(name(j)||j,'pick',j)+block(sum(list.filter(r=>r.k===j).map(r=>r.minutes))+t(' دقيقة',' min'))))
},(a,s,b,k,v)=>{check(value('begin')<=value('end'),'راجع ترتيب التاريخين','Start must precede end');s.range={from:value('begin'),to:value('end')}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 051  لوحة قراءة اليوم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;

const {sessions,rem,shift,dayTotal,pace,check,req,choose,collection,booksBy,plan,meter}=R.lib;

R.add(51,2,['لوحة قراءة اليوم','Today dashboard'],(s,b,k)=>{
const due=notes().filter(([,x])=>x.due&&!x.finished&&x.due<=now()),resume=notes().filter(([,x])=>x.pause?.until<=now()),queue=(s.queue||[]).filter(j=>find(j)&&!entry(j).finished&&!entry(j).pause&&core.shelf?.()[j]!==3);return block(now()+t(' • الصفحات',' • Pages'))+meter(dayTotal(now()),s.pageGoal||20)+block(t('الدقائق','Minutes'))+meter(dayTotal(now(),'minutes'),s.minGoal||30)+btn(t('جلسة جديدة','Log session'),'goto',11)+btn(t('مؤقت','Timer'),'goto',12)+block(t('موعدها اليوم أو فات','Due today or overdue'))+links(due.map(x=>x[0]))+block(t('مؤجّل حان موعده','Ready to resume'))+links(resume.map(x=>x[0]))+block(t('التالي في الطابور','Next in queue'))+links(queue.slice(0,3))
},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 052  إضافة كتاب شخصي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(52,3,['إضافة كتاب شخصي','Add a personal book'],(s,b,k)=>{return field('ttl',t('عنوان الكتاب','Book title'),'','text','maxlength="180" required')+field('auth',t('المؤلف','Author'),'','text','maxlength="120"')+select('genre',t('التصنيف','Genre'),[['',t('أخرى','Other')],...tags()])+btn(t('إضافة لمفكرتي','Add to my desk'))+links((s.custom||[]).map(x=>x.id))},(a,s,b,k,v)=>{const title=need('ttl'),author=value('auth').trim();if(all().some(x=>norm(name(x))===norm(title)&&norm(name(x,'author'))===norm(author)))throw Error(t('الكتاب موجود بالفعل','Book already present'));(s.custom??=[]).push({id:'user-'+id(),title:[title,title],author:[author,author],desc:['',''],tags:lines(value('genre'))})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 053  تحرير بيانات الكتاب بلغتين
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(53,3,['تحرير بيانات الكتاب بلغتين','Bilingual book editor'],(s,b,k)=>{return (s.custom||[]).some(x=>x.id===k)?[0,1].map(j=>field('title'+j,t('العنوان','Title')+(j?' EN':' AR'),book().title[j])+field('writer'+j,t('المؤلف','Author')+(j?' EN':' AR'),book().author[j])+area('syn'+j,t('نبذة','Summary')+(j?' EN':' AR'),book().desc[j],600)).join('')+btn(t('حفظ النسختين','Save both languages')):block(t('اختر كتابًا أضفته شخصيًا أو أضف واحدًا.','Select your own book or add one.'))+btn(t('إضافة','Add'),'goto',52)},(a,s,b,k,v)=>{const x=book();x.title=[need('title0'),need('title1')];x.author=[value('writer0'),value('writer1')];x.desc=[value('syn0'),value('syn1')]});
})(document.querySelector('raf-discovery')?.rafDesk);


// 054  استيراد قائمة كتب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(54,3,['استيراد قائمة كتب','Paste a book list'],(s,b,k)=>{return area('paste',t('سطر لكل كتاب، عنوان | مؤلف، لحد 100 كتاب','One title | author per line, up to 100 books'),'',18000)+btn(t('إضافة وتخطي المكرر','Add and skip duplicates'))+links((s.custom||[]).slice(-5).map(x=>x.id))},(a,s,b,k,v)=>{let count=0;for(const line of need('paste').split(/\r?\n/).slice(0,100)){let [title,writer='']=line.split('|').map(x=>x.trim());if(!title||all().some(x=>norm(name(x))===norm(title)&&norm(name(x,'author'))===norm(writer)))continue;(s.custom??=[]).push({id:'user-'+id(),title:[title,title],author:[writer,writer],desc:['',''],tags:[]});count++}announce(t('عدد العناوين الجديدة ','New titles ')+count)});
})(document.querySelector('raf-discovery')?.rafDesk);


// 055  فحص الرقم الدولي وتحديد الطبعة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(55,3,['فحص الرقم الدولي وتحديد الطبعة','ISBN validator and edition log'],(s,b,k)=>{return field('isbn','ISBN-10 / ISBN-13',b.isbn)+field('pub',t('الناشر والطبعة','Publisher and edition'),b.pub)+btn(t('تحقق واحفظ','Validate and save'))+items(rows().filter(([x,y])=>y.isbn).map(([x,y])=>btn(name(x),'pick',x.id)+block(y.isbn+' • '+y.pub)))},(a,s,b,k,v)=>{const z=need('isbn').replace(/[\s-]/g,'').toUpperCase(),ok=/^97[89]\d{10}$/.test(z)?sum([...z].map((x,i)=>+x*(i%2?3:1)))%10===0:/^\d{9}[\dX]$/.test(z)&&sum([...z].map((x,i)=>(10-i)*(x==='X'?10:+x)))%11===0;if(!ok)throw Error(t('رقم غير صحيح','Invalid checksum'));const other=rows().find(([x,y])=>x.id!==k&&y.isbn===z);if(other)throw Error(t('موجود على ','Already used by ')+name(other[0]));b.isbn=z;b.pub=value('pub')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 056  ترتيب الأجزاء في سلسلة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(56,3,['ترتيب الأجزاء في سلسلة','Series navigator'],(s,b,k)=>{return field('series',t('السلسلة','Series'),b.series)+num('part',t('رقم الجزء','Volume'),b.part||1,1,999)+btn(t('ربط بالسلسلة','Link to series'))+(b.series?btn(t('فصل الجزء','Unlink'),'unlink')+items(rows().filter(([x,y])=>norm(y.series)===norm(b.series)).sort((a,b)=>a[1].part-b[1].part).map(([x,y])=>e(y.part)+' • '+btn(name(x),'pick',x.id)+(done(x)?' ✓':''))):'')},(a,s,b,k,v)=>{if(a==='unlink'){delete b.series;delete b.part}else{b.series=need('series');b.part=+value('part')}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 057  دفتر الإعارة والاسترجاع
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(57,3,['دفتر الإعارة والاسترجاع','Lending register'],(s,b,k)=>{return field('who',t('الاسم المستعار للمستعير','Borrower nickname'),b.loan?.who)+date('until',t('موعد الاسترجاع','Return by'),b.loan?.until||plus(now(),14))+btn(t('تسجيل الإعارة','Record loan'))+items(rows().filter(([x,y])=>y.loan).sort((u,v)=>u[1].loan.until.localeCompare(v[1].loan.until)).map(([x,y])=>btn(name(x),'pick',x.id)+block(y.loan.who+' • '+y.loan.until+(y.loan.until<now()?t(' • متأخر',' • Overdue'):''))+btn(t('استلمته','Returned'),'returned',x.id)))},(a,s,b,k,v)=>{if(a==='returned')delete s.books[v].loan;else b.loan={who:need('who'),until:value('until')}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 058  مقارنة كتابين
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(58,3,['مقارنة كتابين','Compare two books'],(s,b,k)=>{return select('other',t('قارن بالكتاب','Compare against'),pickList().filter(x=>x[0]!==k),s.compared)+btn(t('قارن','Compare'))+((y)=>y&&y.id!==k?block(t('الموضوعات المشتركة • ','Shared themes • ')+book().tags.filter(u=>y.tags.includes(u)).map(tag).join('، '))+'<div class="pair">'+[book(),y].map(x=>'<div><b>'+e(name(x))+'</b>'+block(name(x,'author'))+block(x.tags.map(tag).join(' • '))+block(name(x,'desc'))+block((entry(x.id).total||'?')+t(' صفحة',' pages'))+'</div>').join('')+'</div>':'')(find(s.compared))},(a,s,b,k,v)=>{s.compared=need('other')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 059  بصمة الذوق حسب التقييم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const profile=()=>tags().map(([t])=>{let r=rows().filter(([x,y])=>x.tags.includes(t)&&y.rating);return [t,{n:r.length,avg:sum(r.map(([x,y])=>y.rating))/r.length}]}).filter(x=>x[1].n).sort((a,b)=>b[1].avg-a[1].avg)
R.add(59,3,['بصمة الذوق حسب التقييم','Taste profile'],(s,b,k)=>{return items(profile().map(([x,y])=>block(tag(x)+' • '+fmt(y.avg)+' / 5 • '+y.n+t(' تقييمات',' ratings'))+bar(y.avg,5)),t('قيّم كتابًا واحدًا على الأقل له تصنيف.','Rate at least one tagged book.'))},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 060  ترشيحات مبنية على إعجابك
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const best=x=>all().filter(y=>entry(y.id).rating>=4&&(y.tags.some(z=>x.tags.includes(z))||name(y,'author')&&name(y,'author')===name(x,'author')))
R.add(60,3,['ترشيحات مبنية على إعجابك','Ratings-based picks'],(s,b,k)=>{return items(all().filter(x=>!done(x)&&!entry(x.id).rating).map(x=>[x,best(x)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length).slice(0,8).map(([x,y])=>btn(name(x),'pick',x.id)+block(t('يشبه ما أحببت في ','Similar to favourites such as ')+y.slice(0,3).map(z=>name(z)).join(' • '))),t('قيّم كتبًا بأربع نجوم أو أكثر للحصول على اقتراحات مشابهة.','Rate books 4 or 5 stars to see related picks.'))},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 061  خارج منطقة الراحة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const seenTags=()=>new Set(all().filter(done).flatMap(x=>x.tags));
R.add(61,3,['خارج منطقة الراحة','Beyond your favourites'],(s,b,k)=>{return block(t('موضوعات لم تظهر في قراءاتك المكتملة','Genres outside your completed books'))+items(all().filter(x=>!done(x)).map(x=>[x,x.tags.filter(y=>!seenTags().has(y))]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length).slice(0,8).map(([x,u])=>btn(name(x),'pick',x.id)+block(u.map(tag).join(' • '))))},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 062  اختيار يناسب وقتك
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const mins=(y,s)=>Math.ceil(60*(y.total-(y.page||0))/s.fit.rate)
R.add(62,3,['اختيار يناسب وقتك','Fit a time budget'],(s,b,k)=>{return num('mins',t('الدقائق المتاحة','Minutes available'),s.fit?.mins||60,1,10000)+num('rate',t('سرعتك بالصفحات في الساعة','Pages per hour'),s.fit?.rate||25,1,1000)+btn(t('ماذا أستطيع إنهاءه؟','What can I finish?'))+(s.fit?items(rows().filter(([x,y])=>!done(x)&&y.total>Number(y.page||0)&&mins(y,s)<=s.fit.mins).map(([x,y])=>btn(name(x),'pick',x.id)+block(mins(y,s)+t(' دقيقة',' min'))),t('لا يوجد كتاب يناسب المدة وله عدد صفحات مسجّل.','No book with a recorded page count fits this time.')):'')},(a,s,b,k,v)=>{s.fit={mins:+value('mins'),rate:+value('rate')}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 063  ترشيح مشترك لشخصين
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(63,3,['ترشيح مشترك لشخصين','Two-reader match'],(s,b,k)=>{return select('a',t('ذوقك','Your genre'),tags(),s.duo?.[0])+select('b',t('ذوق صديقك','Friend’s genre'),tags(),s.duo?.[1])+btn(t('ابحث عن التقاطع','Find matches'))+(s.duo?links(all().filter(x=>s.duo.every(y=>x.tags.includes(y))).map(x=>x.id)):'')},(a,s,b,k,v)=>{s.duo=[value('a'),value('b')]});
})(document.querySelector('raf-discovery')?.rafDesk);


// 064  استبعاد دائم من الاقتراحات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();R.hidden=new Set(read()?.hidden||[]);if(R.hidden.size)core.commit?.()
R.add(64,3,['استبعاد دائم من الاقتراحات','Hide unwanted books'],(s,b,k)=>{return block(t('يُخفي الكتاب من قوائم الترشيح الرئيسية حتى تعيده.','Hide this book from the main recommendations until restored.'))+btn(t('استبعاد الكتاب','Hide book'))+items((s.hidden||[]).map(x=>btn(name(x)||x,'pick',x)+btn(t('إعادة','Restore'),'restore',x)))},(a,s,b,k,v)=>{s.hidden=a==='restore'?(s.hidden||[]).filter(x=>x!==v):unique([...(s.hidden||[]),k]);R.hidden=new Set(s.hidden);core.commit?.()});
})(document.querySelector('raf-discovery')?.rafDesk);


// 065  خارطة المؤلفين
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(65,3,['خارطة المؤلفين','Author explorer'],(s,b,k)=>{return select('writer',t('الكاتب','Writer'),uniq(all().map(x=>name(x,'author'))).sort(),s.writer||name(k,'author'))+btn(t('عرض الأعمال','Show works'))+items(all().filter(x=>name(x,'author')===(s.writer||name(k,'author'))).map(x=>btn(name(x),'pick',x.id)+block(x.tags.map(tag).join(' • '))+(done(x)?' ✓':'')))},(a,s,b,k,v)=>{s.writer=need('writer')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 066  تحدي مؤلف جديد كل يوم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();function daily(){let pool=all().filter(x=>name(x,'author')&&!all().some(y=>done(y)&&name(y,'author')===name(x,'author')));return pool[Math.floor(Date.parse(now())/86400000)%pool.length]}
R.add(66,3,['تحدي مؤلف جديد كل يوم','Daily new author'],(s,b,k)=>{return ((y)=>y?btn(name(y),'pick',y.id)+block(name(y,'author'))+block(name(y,'desc'))+block(now()):block(t('جرّبت كل المؤلفين المتاحين.','No new authors left.')))(daily())},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 067  أولوية حسب تاريخ الإرجاع
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const slack=(y,s)=>days(now(),y.due)+1-Math.ceil(Math.max(0,y.total-(y.page||0))/(s.dueSpeed||20))
R.add(67,3,['أولوية حسب تاريخ الإرجاع','Return date triage'],(s,b,k)=>{return num('pace',t('عدد صفحاتك يوميًا','Pages per day'),s.dueSpeed||20,1,10000)+btn(t('رتّب حسب ضغط الموعد','Rank by deadline pressure'))+items(rows().filter(([x,y])=>y.due&&!done(x)&&y.total).sort((a,b)=>slack(a[1],s)-slack(b[1],s)).map(([x,y])=>btn(name(x),'pick',x.id)+block(y.due+' • '+(slack(y,s)<0?t('عجز بالأيام ','Days short '):t('هامش أيام ','Spare days '))+Math.abs(slack(y,s)))),t('سجّل عدد الصفحات وموعد إرجاع الكتاب.','Set a total and due date first.'))},(a,s,b,k,v)=>{s.dueSpeed=+value('pace')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 068  أعضاء نادي القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(68,4,['أعضاء نادي القراءة','Club roster'],(s,b,k)=>{return block(t('قائمة محلية. أضف أسماء مستعارة دون بيانات اتصال.','Local list. Use nicknames without contact information.'))+field('nick',t('اسم مستعار','Nickname'),'','text','required maxlength="60"')+btn(t('إضافة عضو','Add member'))+items((s.members||[]).map(x=>e(x)+D(x)))},(a,s,b,k,v)=>{s.members=a==='remove'?s.members.filter(x=>x!==v):uniq([...(s.members||[]),need('nick')])});
})(document.querySelector('raf-discovery')?.rafDesk);


// 069  ترشيحات النادي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(69,4,['ترشيحات النادي','Club nominations'],(s,b,k)=>{return btn(t('أضف الكتاب للتصويت','Nominate this book'))+items((s.nominees||[]).map(x=>btn(name(x),'pick',x)+D(x)))},(a,s,b,k,v)=>{s.nominees=a==='remove'?s.nominees.filter(x=>x!==v):uniq([...(s.nominees||[]),k]);if(a==='remove')s.ballots=(s.ballots||[]).filter(x=>x.title!==v)});
})(document.querySelector('raf-discovery')?.rafDesk);


// 070  تصويت الأعضاء وفرز النتائج
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(70,4,['تصويت الأعضاء وفرز النتائج','One vote per member'],(s,b,k)=>{return s.members?.length&&s.nominees?.length?select('who',t('العضو','Member'),s.members)+select('id',t('الاختيار','Choice'),s.nominees.map(x=>[x,name(x)]))+btn(t('تسجيل أو تغيير الصوت','Cast or change vote'))+items(s.nominees.map(x=>[x,(s.ballots||[]).filter(z=>z.title===x&&s.members.includes(z.who)).length]).sort((x,y)=>y[1]-x[1]).map(([x,n])=>btn(name(x),'pick',x)+block(n+t(' أصوات',' votes'))+bar(n,s.members.length))):btn(t('أضف أعضاء','Roster'),'goto',68)+btn(t('أضف عناوين','Nominate'),'goto',69)},(a,s,b,k,v)=>{s.ballots=[...(s.ballots||[]).filter(x=>x.who!==value('who')),{who:need('who'),title:need('id')}]});
})(document.querySelector('raf-discovery')?.rafDesk);


// 071  روزنامة لقاءات النادي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(71,4,['روزنامة لقاءات النادي','Club meetings'],(s,b,k)=>{return date('when',t('يوم اللقاء','Date'))+field('hour',t('الساعة المحلية','Local time'),'18:00','time','required')+field('topic',t('عنوان اللقاء','Topic'),name(k))+btn(t('حجز موعد في المفكرة','Add to planner'))+items((b.meets||[]).map(x=>block(x.when+' • '+x.hour+' • '+x.topic)+D(x.id)))},(a,s,b,k,v)=>{b.meets=a==='remove'?drop(b.meets,v):[...(b.meets||[]),{id:id(),when:need('when'),hour:need('hour'),topic:need('topic')}].sort((x,y)=>(x.when+x.hour).localeCompare(y.when+y.hour))});
})(document.querySelector('raf-discovery')?.rafDesk);


// 072  تنزيل دعوة تقويم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(72,4,['تنزيل دعوة تقويم','Calendar invitation'],(s,b,k)=>{return b.meets?.length?select('meet',t('اللقاء','Meeting'),b.meets.map(x=>[x.id,x.when+' '+x.hour+' '+x.topic]))+num('duration',t('مدة اللقاء بالدقائق','Duration in minutes'),60,5,720)+btn(t('تنزيل ملف تقويم محلي','Download .ics')):btn(t('جدولة لقاء','Schedule meeting'),'goto',71)},(a,s,b,k,v)=>{const m=b.meets.find(x=>x.id===need('meet')),clean=x=>x.replace(/[\r\n;,\\]/g,' ');download('meeting.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Alaraf//Reading Desk//EN','BEGIN:VEVENT','UID:'+m.id+'@alaraf.local','DTSTAMP:'+stamp().replace(/[-:]/g,'').replace(/\.\d+/,'') ,'DTSTART:'+m.when.replaceAll('-','')+'T'+m.hour.replace(':','')+'00','DURATION:PT'+value('duration')+'M','SUMMARY:'+clean(m.topic+' - '+name(k)),'END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 073  تقسيم الفصول على اللقاءات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(73,4,['تقسيم الفصول على اللقاءات','Reading checkpoints'],(s,b,k)=>{return num('length',t('الصفحات','Total pages'),b.total||300,1,100000)+num('sessions',t('عدد اللقاءات','Meetings'),b.meets?.length||4,1,100)+btn(t('توزيع الصفحات','Split pages'))+items((b.stages||[]).map((x,i)=>block((b.meets?.[i]?.when||'#'+(i+1))+' • '+x)))},(a,s,b,k,v)=>{let n=+value('length'),m=Math.min(n,+value('sessions'));b.stages=Array.from({length:m},(_,i)=>(1+Math.floor(i*n/m))+' – '+Math.floor((i+1)*n/m))});
})(document.querySelector('raf-discovery')?.rafDesk);


// 074  تدوير أدوار النقاش
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const roles=()=>[t('تيسير','Facilitate'),t('تدوين','Record'),t('تلخيص','Summarize'),t('طرح أسئلة','Question'),t('جمع الشواهد','Find evidence')]
R.add(74,4,['تدوير أدوار النقاش','Discussion role rotation'],(s,b,k)=>{return s.members?.length?num('round',t('رقم اللقاء','Meeting number'),b.round||1,1,999)+btn(t('توزيع الأدوار','Assign roles'))+items(s.members.map((x,i)=>block(x+' • '+roles()[(i+(b.round||1)-1)%s.members.length%roles().length]))):btn(t('سجل الأعضاء','Roster'),'goto',68)},(a,s,b,k,v)=>{b.round=+value('round')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 075  صندوق أسئلة النقاش
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(75,4,['صندوق أسئلة النقاش','Discussion queue'],(s,b,k)=>{return area('q',t('سؤال للقاء','Discussion question'))+btn(t('إضافة سؤال','Queue question'))+items((b.discussion||[]).map(x=>block(x.q)+btn(x.done?t('إعادة فتح','Reopen'):t('تمت المناقشة','Discussed'),'toggle',x.id)+D(x.id)))},(a,s,b,k,v)=>{let list=b.discussion??=[];if(a==='remove')b.discussion=drop(list,v);else if(a==='toggle'){let x=list.find(u=>u.id===v);x.done=!x.done}else list.push({q:need('q'),id:id()})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 076  وقت الكلام بالتساوي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const clock=(i,s,b)=>{let sec=Math.floor((b.talk||30)*60*i/s.members.length);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
R.add(76,4,['وقت الكلام بالتساوي','Equal speaking slots'],(s,b,k)=>{return s.members?.length?num('mins',t('الوقت الإجمالي بالدقائق','Total minutes'),b.talk||30,1,240)+btn(t('حساب الأدوار','Time slots'))+items(s.members.map((x,i)=>block(x+' • '+clock(i,s,b)+' – '+clock(i+1,s,b)))):btn(t('الأعضاء','Roster'),'goto',68)},(a,s,b,k,v)=>{b.talk=+value('mins')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 077  تسجيل حضور لقاء
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(77,4,['تسجيل حضور لقاء','Attendance sheet'],(s,b,k)=>{return b.meets?.length&&s.members?.length?select('meet',t('الموعد','Meeting'),b.meets.map(x=>[x.id,x.when+' '+x.topic]))+select('who',t('العضو','Member'),s.members)+btn(t('تبديل الحضور','Toggle attendance'))+items(b.meets.map(x=>block(x.when+' • '+x.topic)+block((x.attended||[]).join('، '))+bar((x.attended||[]).filter(n=>s.members.includes(n)).length,s.members.length))):btn(t('الأعضاء','Roster'),'goto',68)+btn(t('المواعيد','Meetings'),'goto',71)},(a,s,b,k,v)=>{let x=b.meets.find(z=>z.id===value('meet')),who=need('who'),ids=x.attended??=[];x.attended=ids.includes(who)?ids.filter(z=>z!==who):[...ids,who]});
})(document.querySelector('raf-discovery')?.rafDesk);


// 078  قرارات ومهام النادي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(78,4,['قرارات ومهام النادي','Action items'],(s,b,k)=>{return field('task',t('التكليف','Task'))+field('owner',t('المسؤول','Owner'))+date('limit',t('الموعد','Deadline'))+btn(t('تسجيل قرار','Add item'))+items((b.actions||[]).map(x=>block(x.task+' • '+x.owner+' • '+x.limit+(x.done?' ✓':x.limit<now()?' ⚠':''))+btn(t('تبديل الإنجاز','Toggle done'),'toggle',x.id)+D(x.id)))},(a,s,b,k,v)=>{if(a==='remove')b.actions=drop(b.actions,v);else if(a==='toggle'){let y=b.actions.find(x=>x.id===v);y.done=!y.done}else (b.actions??=[]).push({id:id(),task:need('task'),owner:need('owner'),limit:need('limit')})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 079  تقرير النادي القابل للمشاركة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const report=(b,k)=>[name(k),...(b.meets||[]).map(x=>x.when+' '+x.hour+' • '+x.topic),...(b.discussion||[]).filter(x=>!x.done).map(x=>'? '+x.q),...(b.actions||[]).map(x=>(x.done?'✓ ':'□ ')+x.task+' • '+x.owner+' • '+x.limit)].join('\n')
R.add(79,4,['تقرير النادي القابل للمشاركة','Club report'],(s,b,k)=>{return block(report(b,k))+btn(t('تنزيل التقرير دون ملاحظاتي الشخصية','Download without personal notes'))},(a,s,b,k,v)=>{download('club.txt',report(b,k))});
})(document.querySelector('raf-discovery')?.rafDesk);


// 080  إنشاء بطاقات الاستذكار
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(80,4,['إنشاء بطاقات الاستذكار','Create study cards'],(s,b,k)=>{return field('q',t('السؤال','Question'))+area('ans',t('الإجابة','Answer'))+btn(t('إضافة بطاقة','Add card'))+items((b.cards||[]).map(x=>block(x.q)+e(x.ans)+D(x.id)))},(a,s,b,k,v)=>{if(a==='remove')b.cards=drop(b.cards,v);else (b.cards??=[]).push({id:id(),q:need('q'),ans:need('ans'),due:now(),level:0})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 081  مراجعة متباعدة بالاسترجاع
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(81,4,['مراجعة متباعدة بالاسترجاع','Spaced recall'],(s,b,k)=>{return ((x)=>x?block(x.q)+'<details><summary>'+t('كشف الإجابة','Reveal answer')+'</summary>'+block(x.ans)+btn(t('نسيتها','Again'),'again',x.id)+btn(t('تذكرتها','Remembered'),'ok',x.id)+'</details>':block(t('لا توجد بطاقات مستحقة الآن.','No cards due.'))+btn(t('إنشاء بطاقة','Create card'),'goto',80))((b.cards||[]).find(x=>x.due<=now()))},(a,s,b,k,v)=>{let x=b.cards.find(y=>y.id===v);x.level=a==='again'?0:Math.min(6,x.level+1);x.due=plus(now(),[0,1,3,7,14,30,60][x.level]);x.attempts=(x.attempts||0)+1;x.errors=(x.errors||0)+Number(a==='again');b.cards=[...drop(b.cards,v),x]});
})(document.querySelector('raf-discovery')?.rafDesk);


// 082  جدول المراجعات لكل الكتب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(82,4,['جدول المراجعات لكل الكتب','Review forecast'],(s,b,k)=>{return items(rows().filter(([x,y])=>y.cards?.length).map(([x,y])=>btn(name(x),'pick',x.id)+block(t('اليوم والمتأخر ','Due now ')+y.cards.filter(z=>z.due<=now()).length+t(' • خلال الأسبوع القادم ',' • Next seven days ')+y.cards.filter(z=>z.due>now()&&z.due<=plus(now(),7)).length)+block(t('موعد أقرب بطاقة ','Next due ')+y.cards.map(z=>z.due).sort()[0])))},(a,s,b,k,v)=>{});
})(document.querySelector('raf-discovery')?.rafDesk);


// 083  اختبار الكتابة والتصحيح
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const cur=b=>b.cards[(b.tested||0)%b.cards.length]
R.add(83,4,['اختبار الكتابة والتصحيح','Typed recall quiz'],(s,b,k)=>{return b.cards?.length?block(cur(b).q)+field('attempt',t('الإجابة من الذاكرة','Recall the answer'))+btn(t('تصحيح والانتقال','Check and continue'))+bar(b.correct||0,b.tested||0)+block((b.correct||0)+' / '+(b.tested||0)):btn(t('أضف بطاقة','Create card'),'goto',80)},(a,s,b,k,v)=>{const x=cur(b),ok=norm(need('attempt'))===norm(x.ans);b.tested=(b.tested||0)+1;b.correct=(b.correct||0)+Number(ok);announce(ok?t('إجابة صحيحة','Correct'):t('النص الصحيح • ','Exact answer • ')+x.ans)});
})(document.querySelector('raf-discovery')?.rafDesk);


// 084  بطاقات تحتاج لدعم
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(84,4,['بطاقات تحتاج لدعم','Trouble spots'],(s,b,k)=>{return items(rows().flatMap(([x,y])=>(y.cards||[]).filter(z=>z.errors>0).map(z=>[x,z])).sort((x,y)=>y[1].errors/y[1].attempts-x[1].errors/x[1].attempts).map(([x,z])=>btn(name(x),'pick',x.id)+block(z.q)+block(t('نسبة التعثر ','Miss rate ')+pct(z.errors,z.attempts)+'%')+btn(t('جدولة لليوم','Schedule today'),'reschedule',z.id)))},(a,s,b,k,v)=>{for(const [,y] of notes()){let x=y.cards?.find(z=>z.id===v);if(x)x.due=now()}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 085  قاموس المفردات الشخصي
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(85,4,['قاموس المفردات الشخصي','Personal glossary'],(s,b,k)=>{return field('word',t('المصطلح','Term'))+field('meaning',t('المعنى','Meaning'))+field('ctx',t('مثال من الكتاب','Usage example'))+btn(t('إضافة أو تنقيح','Save or update'))+items((b.lex||[]).map(x=>block(x.word+' — '+x.meaning)+e(x.ctx)+D(x.id)))},(a,s,b,k,v)=>{if(a==='remove')b.lex=drop(b.lex,v);else{let x={id:id(),word:need('word'),meaning:need('meaning'),ctx:value('ctx')};b.lex=[...(b.lex||[]).filter(y=>norm(y.word)!==norm(x.word)),x].sort((u,v)=>u.word.localeCompare(v.word))}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 086  تحويل القاموس لبطاقات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(86,4,['تحويل القاموس لبطاقات','Glossary to flashcards'],(s,b,k)=>{return block((b.lex?.length||0)+t(' مفردات جاهزة للمراجعة',' terms available'))+select('dir',t('الاتجاه','Direction'),[['f',t('المصطلح ثم المعنى','Term to meaning')],['r',t('المعنى ثم المصطلح','Meaning to term')]])+btn(t('إضافة البطاقات الجديدة فقط','Add new cards only'))+btn(t('ابدأ المراجعة','Review'),'goto',81)},(a,s,b,k,v)=>{const rev=value('dir')==='r',lst=b.cards??=[];let count=0;for(const x of b.lex||[]){let q=rev?x.meaning:x.word,ans=rev?x.word:x.meaning;if(!lst.some(y=>y.q===q&&y.ans===ans)){lst.push({id:id(),q,ans,due:now(),level:0});count++}}announce(t('تمت إضافة ','Added ')+count)});
})(document.querySelector('raf-discovery')?.rafDesk);


// 087  إخفاء كلمات النص للمراجعة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(87,4,['إخفاء كلمات النص للمراجعة','Cloze practice'],(s,b,k)=>{return area('passage',t('مقطع للاختبار','Passage'),b.cloze?.text)+field('word',t('الكلمة المخفية','Hidden word'),b.cloze?.word)+btn(t('صنع تمرين','Create exercise'))+(b.cloze?block(b.cloze.text.replaceAll(b.cloze.word,'_____'))+btn(t('حفظ في البطاقات','Make card'),'card'):'')},(a,s,b,k,v)=>{if(a==='card'){let x=b.cloze;(b.cards??=[]).push({id:id(),q:x.text.replaceAll(x.word,'_____'),ans:x.word,due:now(),level:0})}else{let word=need('word'),text=need('passage');if(!text.includes(word))throw Error(t('الكلمة غير موجودة في المقطع','Word not found'));b.cloze={word,text}}});
})(document.querySelector('raf-discovery')?.rafDesk);


// 088  ملخصات الفصول
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(88,4,['ملخصات الفصول','Chapter abstracts'],(s,b,k)=>{return field('chapter',t('اسم الفصل أو رقمه','Chapter'))+area('summary',t('ملخصك بكلماتك','In your own words'))+btn(t('حفظ الفصل','Save chapter'))+items((b.abstracts||[]).map(x=>block(x.title+' • '+words(x.text).length+t(' كلمة',' words'))+block(x.text)+D(x.id)))},(a,s,b,k,v)=>{if(a==='remove')b.abstracts=drop(b.abstracts,v);else(b.abstracts??=[]).push({title:need('chapter'),text:need('summary'),id:id()})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 089  سجل الشخصيات وعلاقاتها
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(89,4,['سجل الشخصيات وعلاقاتها','Character connections'],(s,b,k)=>{return field('person',t('الشخصية','Character'))+field('link',t('العلاقة','Connection'))+field('other',t('الشخصية الأخرى','Other character'))+btn(t('إضافة رابط','Connect'))+items((b.edges||[]).map(x=>block(x.p+' ← '+x.rel+' → '+x.q)+D(x.id)))+block(t('الأكثر اتصالًا • ','Most links • ')+uniq((b.edges||[]).flatMap(x=>[x.p,x.q])).map(y=>[y,b.edges.filter(x=>x.p===y||x.q===y).length]).sort((x,y)=>y[1]-x[1]).slice(0,3).map(x=>x.join(' × ')).join(' • '))},(a,s,b,k,v)=>{if(a==='remove')b.edges=drop(b.edges,v);else(b.edges??=[]).push({p:need('person'),rel:need('link'),q:need('other'),id:id()})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 090  الخط الزمني للأحداث
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(90,4,['الخط الزمني للأحداث','Story timeline'],(s,b,k)=>{return num('order',t('ترتيب الحدث في الزمن','Chronological order'),1,1)+num('page',t('صفحة ظهوره','First page'),1,1)+field('event',t('الحدث','Event'))+btn(t('إضافة','Add'))+btn(t('تبديل الزمن وترتيب السرد','Toggle timeline vs narration'),'swap')+block(b.byPage?t('حسب الصفحة','Page order'):t('حسب الزمن','Chronological'))+items([...(b.timeline||[])].sort((x,y)=>b.byPage?x.page-y.page:x.order-y.order).map(x=>block(x.order+' • '+x.event+' • p.'+x.page)+D(x.id)))},(a,s,b,k,v)=>{if(a==='remove')b.timeline=drop(b.timeline,v);else if(a==='swap')b.byPage=!b.byPage;else(b.timeline??=[]).push({order:+value('order'),page:+value('page'),event:need('event'),id:id()})});
})(document.querySelector('raf-discovery')?.rafDesk);


// 091  اختبار توقعات القصة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(91,4,['اختبار توقعات القصة','Prediction tracker'],(s,b,k)=>{return field('expect',t('توقع قبل متابعة القراءة','Prediction before reading on'))+btn(t('تسجيل توقع','Predict'))+items((b.pred||[]).map(x=>block(x.date+' • '+x.q)+(x.result?block(x.result==='hit'?t('تحقق','Correct'):t('لم يتحقق','Missed')):btn(t('تحقق','Correct'),'hit',x.id)+btn(t('لم يتحقق','Missed'),'miss',x.id))+D(x.id)))+bar((b.pred||[]).filter(x=>x.result==='hit').length,(b.pred||[]).filter(x=>x.result).length)},(a,s,b,k,v)=>{if(a==='remove')b.pred=drop(b.pred,v);else if(a==='save')(b.pred??=[]).push({date:now(),q:need('expect'),id:id()});else b.pred.find(x=>x.id===v).result=a});
})(document.querySelector('raf-discovery')?.rafDesk);


// 092  تصدير بطاقات للمراجعة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(92,4,['تصدير بطاقات للمراجعة','Export study cards'],(s,b,k)=>{return block(t('ملف TSV للسؤال والإجابة واسم الكتاب، مناسب للاستيراد في تطبيقات البطاقات.','Tab-separated question, answer and title for flashcard apps.'))+btn(t('تصدير البطاقات','Export cards'))},(a,s,b,k,v)=>{const clean=x=>String(x).replace(/[\t\n\r]/g,' ').replace(/^([=+@-])/,"'$1");const data=rows().flatMap(([x,y])=>(y.cards||[]).map(z=>[z.q,z.ans,name(x)].map(clean).join('\t')));if(!data.length)throw Error(t('لا توجد بطاقات','No cards'));download('cards.tsv',data.join('\n'),'text/tab-separated-values')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 093  استيراد بطاقات نصية
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(93,4,['استيراد بطاقات نصية','Import study cards'],(s,b,k)=>{return area('data',t('كل سطر سؤال | إجابة أو حقلان بفاصل تبويب','One question | answer per line, or tab-separated'),'',30000)+btn(t('استيراد لكتابك الحالي','Import into this book'))},(a,s,b,k,v)=>{const lst=b.cards??=[];let count=0;for(const line of need('data').split(/\r?\n/).slice(0,300)){let [q,ans]=line.split(/[|\t]/).map(x=>x.trim());if(q&&ans&&!lst.some(x=>x.q===q&&x.ans===ans)){lst.push({q,ans,id:id(),level:0,due:now()});count++}}announce(t('بطاقات جديدة ','New cards ')+count)});
})(document.querySelector('raf-discovery')?.rafDesk);


// 094  تصدير سجل الجلسات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(94,4,['تصدير سجل الجلسات','Session spreadsheet'],(s,b,k)=>{return block(t('صفحات ودقائق كل جلسة في ملف CSV.','Download session pages and minutes as CSV.'))+btn(t('تنزيل الجدول','Download spreadsheet'))},(a,s,b,k,v)=>{const cell=x=>'"'+String(x??'').replace(/^(\s*[+=@-])/,"'$1").replaceAll('"','""')+'"';const data=rows().flatMap(([x,y])=>(y.sessions||[]).map(z=>[name(x),z.date,z.minutes,z.pages].map(cell).join(',')));if(!data.length)throw Error(t('لا توجد جلسات','No sessions'));download('sessions.csv','\uFEFFtitle,date,minutes,pages\r\n'+data.join('\r\n'),'text/csv')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 095  تجميع مذكرة كتاب
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const bundle=(k,b)=>[name(k),name(k,'author'),b.memo,b.review,...(b.abstracts||[]).map(x=>x.title+'\n'+x.text),...(b.lex||[]).map(x=>x.word+' — '+x.meaning+'\n'+x.ctx),...(b.cards||[]).map(x=>x.q+'\n'+x.ans)].filter(Boolean).join('\n\n')
R.add(95,4,['تجميع مذكرة كتاب','Build a study booklet'],(s,b,k)=>{return block(bundle(k,b))+btn(t('تحميل المذكرة','Download booklet'))},(a,s,b,k,v)=>{download('notebook.txt',bundle(k,b))});
})(document.querySelector('raf-discovery')?.rafDesk);


// 096  نسخة احتياطية من المفكرة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(96,4,['نسخة احتياطية من المفكرة','Private desk backup'],(s,b,k)=>{return block(t('يتضمّن الملف الملاحظات والأسماء المستعارة. احتفظ به بشكل خاص.','Includes notes and nicknames. Store privately.'))+btn(t('تنزيل نسخة JSON','Download JSON'))},(a,s,b,k,v)=>{download('desk-'+now()+'.json',JSON.stringify({version:1,created:stamp(),desk:s,shelf:core.shelf?.()},null,2),'application/json')});
})(document.querySelector('raf-discovery')?.rafDesk);


// 097  استعادة الملاحظات والبطاقات
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();
R.add(97,4,['استعادة الملاحظات والبطاقات','Recover notes and flashcards'],(s,b,k)=>{return block(t('يضيف البطاقات غير المتكررة ويملأ الملاحظات الفارغة للكتب المتطابقة فقط. لا يستبدل التقدم.','Restores missing notes and unique cards for matching books. Existing progress stays intact.'))+'<input type="file" name="file" accept=".json,application/json" required>'+btn(t('استعادة من نسخة محلية','Recover from file'))},(a,s,b,k,v)=>{const file=query('[name=file]').files[0];if(!file||file.size>5000000)throw Error(t('حجم غير مناسب','Invalid file size'));file.text().then(text=>{const raw=JSON.parse(text);if(raw.version!==1||!raw.desk?.books)throw Error();let cnt=0;for(const x of all()){let src=raw.desk.books[x.id];if(!src||typeof src!=='object')continue;let dest=s.books[x.id]??={};if(!dest.memo&&typeof src.memo==='string'&&src.memo){dest.memo=src.memo.slice(0,6000);cnt++}if(Array.isArray(src.cards))for(const z of src.cards){if(typeof z?.q!=='string'||typeof z.ans!=='string'||!z.q||!z.ans)continue;const cards=dest.cards??=[];if(!cards.some(y=>y.q===z.q&&y.ans===z.ans)){cards.push({q:z.q.slice(0,6000),ans:z.ans.slice(0,6000),level:0,due:now(),id:id()});cnt++}}}save();render();announce(t('تمت الاستعادة • ','Recovered • ')+cnt)}).catch(()=>announce(t('ملف غير صالح','Invalid file')));return false});
})(document.querySelector('raf-discovery')?.rafDesk);


// 098  إعدادات راحة القراءة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();const style=document.createElement('style');root.append(style);function apply(v){style.textContent=v?'#desk p,#app article p{font-size:'+Number(v.size)+'px!important;line-height:'+Number(v.spacing)+'%!important;text-align:'+(v.align==='center'?'center':'start')+'!important}':''}apply(read()?.view)
R.add(98,4,['إعدادات راحة القراءة','Reading comfort'],(s,b,k)=>{return num('size',t('حجم خط النص','Body font size'),s.view?.size||17,14,30)+num('spacing',t('ارتفاع السطر بالمئة','Line height %'),s.view?.spacing||165,120,240)+select('border',t('ضبط المحاذاة','Alignment'),[['start',t('البداية','Start')],['center',t('المنتصف','Centered')]],s.view?.align)+btn(t('تطبيق','Apply'))+btn(t('الإعداد الافتراضي','Default'),'reset')},(a,s,b,k,v)=>{s.view=a==='reset'?null:{size:+value('size'),spacing:+value('spacing'),align:value('border')};apply(s.view)});
})(document.querySelector('raf-discovery')?.rafDesk);


// 099  اختصارات أدوات المفكرة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();R.pinset=read()?.pins||[];new MutationObserver(()=>{let slot=query('.content');if(!slot||query('.pinbar')||!R.pinset.length)return;let d=document.createElement('div');d.className='pinbar';d.innerHTML=R.pinset.map(n=>R.mods.find(m=>m.n===n)).filter(Boolean).map(m=>btn(t(...m.label),'goto',m.n)).join('');slot.prepend(d)}).observe(ui,{childList:true})
R.add(99,4,['اختصارات أدوات المفكرة','Desk shortcuts'],(s,b,k)=>{return select('tool',t('أداة مفضلة','Favourite tool'),R.mods.filter(m=>m.n!==99).map(m=>[m.n,t(...m.label)]))+btn(t('تثبيت اختصار','Pin tool'))+items((s.pins||[]).map(n=>btn(t(...R.mods.find(m=>m.n===n).label),'goto',n)+D(n)))},(a,s,b,k,v)=>{s.pins=a==='remove'?s.pins.filter(n=>n!==+v):unique([...(s.pins||[]),+value('tool')]).slice(-6);R.pinset=s.pins});
})(document.querySelector('raf-discovery')?.rafDesk);


// 100  البحث في وظائف المفكرة
;((R)=>{if(!R)return;
const {t,e,field,area,num,date,opt,select,btn,items,block,book,name,find,all,entry,notes,lines,now,day,days,pct,bar,fmt,links,download,announce,go,value,unique,id,stamp,sum,words,rows,save,render,core,close,query,form,root,ui,read}=R;
const need=(key)=>{let v=value(key).trim();if(!v)throw Error(t('أكمل الحقول المطلوبة','Complete the required fields'));return v},pickList=()=>all().map(x=>[x.id,name(x)]),drop=(arr,k)=>arr.filter(x=>x.id!==k),D=(v)=>btn(t('إزالة','Remove'),'remove',v),tag=x=>core.vocab?.[x]?t(...core.vocab[x]):x,tags=()=>Object.keys(core.vocab||{}).map(x=>[x,tag(x)]),done=x=>entry(x.id).finished||core.shelf?.()[x.id]===3,choose=arr=>arr[Math.floor(Math.random()*arr.length)],plus=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),uniq=xs=>unique(xs.filter(Boolean)),norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim();new MutationObserver(()=>{let h=query('.dock');if(!h||h.querySelector('[data-do=goto]'))return;h.insertAdjacentHTML('beforeend',btn(t('بحث الأدوات','Find tools'),'goto',100))}).observe(ui,{childList:true})
R.add(100,4,['البحث في وظائف المفكرة','Search desk tools'],(s,b,k)=>{return field('needle',t('ابحث باسم الأداة بالعربية أو الإنجليزية','Search tools in Arabic or English'),s.fn||'')+btn(t('بحث','Search'))+items(R.mods.filter(m=>m.n!==100&&norm(m.label.join(' ')).includes(norm(s.fn))).map(m=>btn(t(...m.label),'goto',m.n)))},(a,s,b,k,v)=>{s.fn=value('needle').trim()});
})(document.querySelector('raf-discovery')?.rafDesk);


;document.querySelector('raf-discovery')?.rafCore?.resumeShelf();

// 103 • Import only library fields from the private desk's v1 backup.
;((R)=>{
 if(!R)return
 const {t,core,btn,block,query,announce,all,stamp,download,now}=R
 const isRecord=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const check=x=>{if(!x)throw Error(t('ملف غير صالح. اختَر نسخة المفكرة الأصلية.','Invalid file. Select the original desk backup.'))}
 const string=(x,n)=>{check(typeof x==='string'&&x.length<=n);return x}
 const integer=(x,min,max)=>{check(Number.isInteger(x)&&x>=min&&x<=max);return x}
 const dated=x=>{check(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x);return x}
 const safeId=x=>{check(typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!Object.hasOwn(Object.prototype,x));return x}
 const pair=(xs,n)=>{check(Array.isArray(xs)&&xs.length===2);return xs.map(x=>string(x,n))}
 const signature=x=>JSON.stringify([x.title[0],x.author[0]].map(s=>s.trim().toLowerCase()))
 function merge(raw,s,choices=new Map()){
  const options=[]
  const choice=(key,label,entries,initial="local")=>{
   options.push({key,label,entries,initial})
   return choices.get(key)||initial
  }
  check(raw?.version===1&&isRecord(raw.desk?.books)&&isRecord(raw.shelf))
  const desk=structuredClone(s),shelf={...core.shelf()},ids=new Map(),titles=new Map()
  for(const x of all()){ids.set(x.id,x.id);if(x.id.startsWith('user-'))titles.set(signature(x),x.id)}
  const count={books:0,shelf:0,progress:0,notes:0,sessions:0,bookmarks:0,groups:0,links:0,queued:0,goals:0,cards:0,archives:0,archiveMarks:0,cardReviews:0,terms:0,abstracts:0,quotes:0,ratings:0,bookReviews:0}
  let skipped=0
  const cardIds=new Set(Object.values(desk.books).flatMap(b=>(b.cards||[]).map(c=>c.id)))
  const custom=raw.desk.custom??[]
  check(Array.isArray(custom))
  const seen=new Set()
  for(const item of custom){
   check(isRecord(item))
   const id=safeId(item.id)
   check(id.startsWith('user-')&&!seen.has(id));seen.add(id)
   const x={id,title:pair(item.title,180),author:pair(item.author,120),desc:pair(item.desc,600)}
   check(x.title[0].trim()&&Array.isArray(item.tags))
   x.tags=item.tags.filter(tag=>typeof tag==='string'&&Object.hasOwn(core.vocab,tag))
   const same=titles.get(signature(x))
   if(ids.has(id))continue
   if(same){ids.set(id,same);continue}
   ids.set(id,id);titles.set(signature(x),id);(desk.custom??=[]).push(x);count.books++
  }
  function goal(obj,key,value,label,code=key){
   const old=obj[key]
   if(JSON.stringify(old)===JSON.stringify(value))return
   const fmt=x=>Array.isArray(x)?x.join(' · '):x??t('غير محدد','Not set')
   const mode=choice('goal-'+code,label,[
    ['local',t('الجهاز','Device')+' • '+fmt(old)],
    ['file',t('الملف','File')+' • '+fmt(value)]
   ],old==null?'file':'local')
   if(mode==='file'){obj[key]=value;count.goals++}
  }
  const {pageGoal,minGoal,pattern}=raw.desk
  if(pageGoal!=null)goal(desk,'pageGoal',integer(pageGoal,1,10000),t('صفحات في اليوم','Pages per day'))
  if(minGoal!=null)goal(desk,'minGoal',integer(minGoal,1,1440),t('دقائق في اليوم','Minutes per day'))
  if(pattern!=null){
   check(Array.isArray(pattern)&&pattern.length===7)
   goal(desk,'pattern',pattern.map(v=>integer(v,0,1440)),t('دقائق الأسبوع من الأحد للسبت','Daily minutes from Sun to Sat'))
  }
  const catalog=new Map([...all(),...desk.custom||[]].map(x=>[x.id,R.name(x)]))
  const keys=new Set([...Object.keys(raw.desk.books),...Object.keys(raw.shelf)])
  for(const src of keys){
   const id=ids.get(src)
   if(!id){skipped++;continue}
   const from=raw.desk.books[src]??{}
   check(isRecord(from))
   const dest=desk.books[id]??={}
   const level=integer(raw.shelf[src]??0,0,3)
   if(from.due)goal(dest,'due',dated(from.due),t('موعد الانتهاء • ','Deadline • ')+catalog.get(id),'due-'+src)
   if(from.memo){
    const text=string(from.memo,6000)
    if(!dest.memo?.trim()){dest.memo=text;count.notes++}
    else if(dest.memo!==text){
     const separator='\n\n•••\n\n'
     if(!dest.memo.split(separator).includes(text)){
      const combined=dest.memo+separator+text
      const choicesList=[
       ['local',t('الجهاز','Device')+' • '+dest.memo],
       ['file',t('الملف','File')+' • '+text]
      ]
      if(combined.length<=6000)choicesList.push(['both',t('اجمع النصين','Combine both notes')])
      const mode=choice('memo-'+src,t('الملاحظات • ','Notes • ')+catalog.get(id),choicesList)
      if(mode==='file'){dest.memo=text;count.notes++}
      else if(mode==='both'&&combined.length<=6000){dest.memo=combined;count.notes++}
      else skipped++
     }
    }
   }
   const incomingCards=from.cards??[]
   check(Array.isArray(incomingCards)&&incomingCards.length<=10000)
   const existingCards=dest.cards??[]
   const cardKeys=new Map(existingCards.map(c=>[JSON.stringify([c.q,c.ans]),c]))
   const seenCards=new Set()
   for(const [index,row] of incomingCards.entries()){
    check(isRecord(row))
    let cid=safeId(row.id)
    const q=string(row.q,6000),ans=string(row.ans,6000)
    check(q.trim()&&ans.trim())
    const level=integer(row.level??0,0,6),due=row.due==null?now():dated(row.due)
    const attempts=integer(row.attempts??0,0,10000000),errors=integer(row.errors??0,0,attempts)
    const key=JSON.stringify([q,ans])
    if(seenCards.has(key)){skipped++;continue}
    seenCards.add(key)
    if(cardKeys.has(key)){
     const local=cardKeys.get(key)
     const remote={level,due,attempts,errors}
     const hasReview=['level','due','attempts','errors'].some(k=>Object.hasOwn(row,k))
     const old={level:local.level??0,due:local.due??now(),attempts:local.attempts??0,errors:local.errors??0}
     if(hasReview&&JSON.stringify(old)!==JSON.stringify(remote)){
      const label=x=>t('مستوى ','Level ')+x.level+' · '+x.due+t(' · محاولات ',' · Attempts ')+x.attempts+t(' · أخطاء ',' · Errors ')+x.errors
      const mode=choice('card-review-'+src+'-'+index,t('مراجعة بطاقة • ','Card review • ')+catalog.get(id)+' · '+q.slice(0,100),[
       ['local',t('الجهاز','Device')+' • '+label(old)],
       ['file',t('الملف','File')+' • '+label(remote)]
      ])
      if(mode==='file'){Object.assign(local,remote);count.cardReviews++}
      else skipped++
     }else skipped++
     continue
    }
    if(cardIds.has(cid)){
     let n=1
     const prefix=cid.slice(0,86)
     do{cid=prefix+'-copy-'+n++}while(cardIds.has(cid))
    }
    const card={id:cid,q,ans,level,due,attempts,errors}
    ;(dest.cards??=[]).push(card)
    cardKeys.set(key,card);cardIds.add(cid);count.cards++
   }
   const glossary=from.lex??[]
   check(Array.isArray(glossary)&&glossary.length<=10000)
   const normalizeWord=x=>x.toLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0300-\u036fـ]/g,'').replace(/[أإآ]/g,'ا').trim()
   const localTerms=dest.lex??[]
   const termKeys=new Map(localTerms.map(x=>[normalizeWord(x.word),x]))
   const termIds=new Set(localTerms.map(x=>x.id))
   const seenTerms=new Set()
   for(const [index,row] of glossary.entries()){
    check(isRecord(row))
    let tid=safeId(row.id)
    const word=string(row.word,6000).trim(),meaning=string(row.meaning,6000).trim(),ctx=string(row.ctx??'',6000)
    const key=normalizeWord(word)
    check(key&&meaning)
    if(seenTerms.has(key)){skipped++;continue}
    seenTerms.add(key)
    const existing=termKeys.get(key)
    if(existing){
     if(existing.meaning===meaning&&(existing.ctx??'')===ctx){skipped++;continue}
     const label=x=>x.meaning+(x.ctx?' · '+x.ctx:'')
     const mode=choice('glossary-'+src+'-'+index,t('مصطلح • ','Term • ')+word.slice(0,100),[
      ['local',t('الجهاز','Device')+' • '+label(existing)],
      ['file',t('الملف','File')+' • '+label({meaning,ctx})]
     ])
     if(mode==='file'){Object.assign(existing,{word,meaning,ctx});count.terms++}
     else skipped++
    }else{
     if(termIds.has(tid)){
      let n=1
      const prefix=tid.slice(0,86)
      do{tid=prefix+'-copy-'+n++}while(termIds.has(tid))
     }
     const term={id:tid,word,meaning,ctx}
     ;(dest.lex??=[]).push(term);termIds.add(tid);termKeys.set(key,term);count.terms++
    }
   }
   if(dest.lex&&glossary.length)dest.lex.sort((a,b)=>a.word.localeCompare(b.word))
   const incomingAbstracts=from.abstracts??[]
   check(Array.isArray(incomingAbstracts)&&incomingAbstracts.length<=10000)
   const abstracts=dest.abstracts??[]
   const abstractKey=x=>JSON.stringify([x.title.trim(),x.text.trim()])
   const knownAbstracts=new Set(abstracts.map(abstractKey))
   const abstractIds=new Set(abstracts.map(x=>x.id))
   for(const row of incomingAbstracts){
    check(isRecord(row))
    let aid=safeId(row.id)
    const title=string(row.title,6000).trim(),text=string(row.text,6000).trim()
    check(title&&text)
    const key=abstractKey({title,text})
    if(knownAbstracts.has(key)){skipped++;continue}
    if(abstractIds.has(aid)){
     let n=1
     const prefix=aid.slice(0,86)
     do{aid=prefix+'-copy-'+n++}while(abstractIds.has(aid))
    }
    const summary={id:aid,title,text}
    ;(dest.abstracts??=[]).push(summary);knownAbstracts.add(key);abstractIds.add(aid);count.abstracts++
   }
   const incomingQuotes=from.quotes??[]
   check(Array.isArray(incomingQuotes)&&incomingQuotes.length<=10000)
   const quotes=dest.quotes??[]
   const quoteKey=x=>JSON.stringify([x.ref.trim(),x.text.trim()])
   const knownQuotes=new Set(quotes.map(quoteKey))
   const quoteIds=new Set(quotes.map(x=>x.id))
   for(const row of incomingQuotes){
    check(isRecord(row))
    let qid=safeId(row.id)
    const ref=string(row.ref,6000).trim(),text=string(row.text,6000).trim()
    check(ref&&text)
    const key=quoteKey({ref,text})
    if(knownQuotes.has(key)){skipped++;continue}
    if(quoteIds.has(qid)){
     let n=1
     const prefix=qid.slice(0,86)
     do{qid=prefix+'-copy-'+n++}while(quoteIds.has(qid))
    }
    const quote={id:qid,ref,text}
    ;(dest.quotes??=[]).push(quote);knownQuotes.add(key);quoteIds.add(qid);count.quotes++
   }
   if(from.rating!=null){
    const rating=integer(from.rating,0,5)
    if(dest.rating!==rating){
     const mode=dest.rating==null?'file':choice('rating-'+src,t('تقييم الكتاب • ','Book rating • ')+catalog.get(id),[
      ['local',t('الجهاز','Device')+' • '+dest.rating+' / 5'],
      ['file',t('الملف','File')+' • '+rating+' / 5']
     ])
     if(mode==='file'){dest.rating=rating;count.ratings++}
     else skipped++
    }
   }
   if(from.review!=null){
    const review=string(from.review,6000)
    if(review.trim()&&review!==dest.review){
     const local=dest.review??''
     const mode=!local.trim()?'file':choice('book-review-'+src,t('مراجعة الكتاب • ','Book review • ')+catalog.get(id),[
      ['local',t('الجهاز','Device')+' • '+local],
      ['file',t('الملف','File')+' • '+review]
     ])
     if(mode==='file'){dest.review=review;count.bookReviews++}
     else skipped++
    }
   }
   let switched=false
   const mismatch=!!(from.total&&dest.total&&dest.total!==from.total)
   if(from.total!=null){
    const total=integer(from.total,1,100000),page=integer(from.page??0,0,total)
    if(mismatch){
     const converted=Math.round((dest.page||0)*total/dest.total)
     const mode=choice('edition-'+src,t('الطبعة • ','Edition • ')+catalog.get(id),[
      ['local',t('الجهاز','Device')+' • '+(dest.page||0)+' / '+dest.total],
      ['file',t('الملف','File')+' • '+page+' / '+total],
      ['scale',t('نفس النسبة تقريبًا','Approx. same %')+' • '+converted+' / '+total]
     ])
     if(mode==='local')skipped++
     else{
      const saved=dest.editions??={}
      saved[dest.total]={page:dest.page||0,bookmarks:dest.bookmarks||[]}
      dest.bookmarks=saved[total]?.bookmarks||[]
      delete saved[total]
      dest.total=total;dest.page=mode==='scale'?converted:page;dest.lastProgress=stamp()
      if(dest.page===total)dest.finished=from.finished?dated(from.finished):now()
      else delete dest.finished
      if(dest.page>0&&!dest.started)dest.started=from.started?dated(from.started):now()
      shelf[id]=dest.page===total?3:dest.page?2:1
      count.progress++;switched=true
     }
    }
    else if(!dest.total||page>(dest.page||0)){
     dest.total=total;dest.page=page;dest.lastProgress=stamp()
     if(page===total&&from.finished)dest.finished=dated(from.finished)
     if(from.started&&!dest.started)dest.started=dated(from.started)
     count.progress++
    }
   }
   if(!mismatch&&level>(shelf[id]||0)){shelf[id]=level;count.shelf++}
   for(const type of ['sessions','bookmarks']){
    const entries=from[type]??[]
    check(Array.isArray(entries))
    if(type==='bookmarks'&&mismatch&&!switched){
     const total=integer(from.total,1,100000),page=integer(from.page??0,0,total)
     const prior=dest.editions?.[total],merged=[...(prior?.bookmarks||[])],known=new Set(merged.map(m=>m.id))
     let added=0
     for(const row of entries){
      check(isRecord(row))
      const mark={id:safeId(row.id),page:integer(row.page,1,total),text:string(row.text,240)}
      if(known.has(mark.id))continue
      known.add(mark.id);merged.push(mark);added++
     }
     if(from.finished)dated(from.finished)
     if(from.started)dated(from.started)
     const best=Math.max(prior?.page||0,page)
     if(!prior||prior.page!==best||added){
      ;(dest.editions??={})[total]={page:best,bookmarks:merged}
      count.archives++;count.archiveMarks+=added
     }
     continue
    }
    const known=new Set((dest[type]||[]).map(x=>x.id))
    for(const row of entries){
     check(isRecord(row))
     const rid=safeId(row.id)
     // Validate even a duplicate before deciding whether it should be skipped.
     const entry=type==='sessions'
      ?{id:rid,date:dated(row.date),minutes:integer(row.minutes,1,1440),pages:integer(row.pages,0,100000)}
      :{id:rid,page:integer(row.page,1,from.total??100000),text:string(row.text,240)}
     if(known.has(rid))continue
     if(type==='bookmarks'&&dest.total&&entry.page>dest.total){skipped++;continue}
     ;(dest[type]??=[]).push(entry);known.add(rid);count[type]++
    }
   }
   const archives=from.editions??{}
   check(isRecord(archives)&&Object.keys(archives).length<=1000)
   for(const [size,archive] of Object.entries(archives)){
    check(/^[1-9]\d{0,5}$/.test(size))
    const total=integer(Number(size),1,100000)
    check(isRecord(archive))
    const page=integer(archive.page,0,total)
    check(Array.isArray(archive.bookmarks)&&archive.bookmarks.length<=10000)
    const marks=archive.bookmarks.map(row=>{
     check(isRecord(row))
     return {id:safeId(row.id),page:integer(row.page,1,total),text:string(row.text,240)}
    })
    const active=dest.total===total
    const prior=active?{page:dest.page||0,bookmarks:dest.bookmarks||[]}:dest.editions?.[size]
    const merged=[...(prior?.bookmarks||[])]
    const known=new Set(merged.map(m=>m.id))
    let added=0
    for(const mark of marks){
     if(known.has(mark.id))continue
     known.add(mark.id);merged.push(mark);added++
    }
    if(active){
     if(added)dest.bookmarks=merged
    }else{
     const best=Math.max(prior?.page||0,page)
     if(!prior||best!==prior.page||added){
      ;(dest.editions??={})[size]={page:best,bookmarks:merged}
      count.archives++
     }
    }
    count.archiveMarks+=added
   }
  }
  const collections=raw.desk.collections??[],queue=raw.desk.queue??[]
  check(Array.isArray(collections)&&Array.isArray(queue))
  const mapped=(target,incoming)=>{
   const prior=new Set(target)
   let added=0
   for(const key of incoming){
    const id=ids.get(safeId(key))
    if(!id){skipped++;continue}
    if(!prior.has(id)){prior.add(id);target.push(id);added++}
   }
   return added
  }
  const byName=new Map((desk.collections||[]).map(c=>[c.title.trim(),c]))
  for(const c of collections){
   check(isRecord(c)&&Array.isArray(c.ids))
   const title=string(c.title,80).trim()
   check(title)
   let group=byName.get(title)
   if(!group){
    group={id:R.id(),title,ids:[]}
    byName.set(title,group);(desk.collections??=[]).push(group);count.groups++
   }
   count.links+=mapped(group.ids,c.ids)
  }
  count.queued=mapped(desk.queue??=[],queue)
  const order=queue.length?desk.queue.map(k=>catalog.get(k)||k):[]
  return {desk,shelf,count,skipped,order,options,changed:Object.values(count).some(Boolean)}
 }
 function summary({count:c,skipped}){
  return t('كتب شخصية '+c.books+' · الرف '+c.shelf+' · تقدّم '+c.progress+' · ملاحظات '+c.notes+' · جلسات '+c.sessions+' · علامات '+c.bookmarks+' · مجموعات '+c.groups+' · كتب بالمجموعات '+c.links+' · بالطابور '+c.queued+' · أهداف ومواعيد '+c.goals+' · بطاقات '+c.cards+' · طبعات مؤرشفة '+c.archives+' · علامات أرشيف '+c.archiveMarks+' · سجلات مراجعة '+c.cardReviews+' · مفردات '+c.terms+' · ملخصات فصول '+c.abstracts+' · اقتباسات '+c.quotes+' · تقييمات '+c.ratings+' · مراجعات كتب '+c.bookReviews+' · تخطّي '+skipped,
   'Personal books '+c.books+' · Shelf '+c.shelf+' · Progress '+c.progress+' · Notes '+c.notes+' · Sessions '+c.sessions+' · Bookmarks '+c.bookmarks+' · Groups '+c.groups+' · Memberships '+c.links+' · Queued '+c.queued+' · Goals and deadlines '+c.goals+' · Cards '+c.cards+' · Archived editions '+c.archives+' · Archive bookmarks '+c.archiveMarks+' · Review records '+c.cardReviews+' · Glossary terms '+c.terms+' · Chapter summaries '+c.abstracts+' · Quotes '+c.quotes+' · Ratings '+c.ratings+' · Book reviews '+c.bookReviews+' · Skipped '+skipped)
 }
 function persist(plan,s){
  const a='raf-desk-v1',b='raf-discover-2026-v2'
  const original=localStorage.getItem(a),prefs=JSON.parse(localStorage.getItem(b)||'{}')
  try{
   localStorage.setItem(a,JSON.stringify(plan.desk))
   try{localStorage.setItem(b,JSON.stringify({...prefs,shelf:plan.shelf}))}
   catch(err){if(original===null)localStorage.removeItem(a);else localStorage.setItem(a,original);throw err}
  }catch{throw Error(t('تعذر حفظ المكتبة. تحقق من المساحة.','Unable to save the library. Check storage space.'))}
  Object.assign(s,plan.desk);Object.assign(core.shelf(),plan.shelf)
 }
 let pending=null
 R.add(103,4,['نقل مكتبتي','Transfer my library'],()=>{
  pending=null
  return block(t('انقل نسخة المفكرة بين جهازين. الدمج يحتفظ بالملاحظات المحلية افتراضيًا؛ راجع النصين عند الاختلاف. ويحتفظ بالتقدم الأعلى. عند اختلاف الطبعات اختَر الطبعة وصفحة الاستكمال. نجمع المجموعات بنفس الاسم ونضيف الكتب في آخر الطابور. راجع الأهداف والمواعيد. تُنقل البطاقات الجديدة ومواعيدها مع إمكانية اختيار سجل المراجعة للبطاقات المطابقة. يُدمج أرشيف الطبعات، وتُحفظ علامات الطبعة المستوردة عند اختيار الطبعة المحلية، دون تغيير صفحة الطبعة النشطة. تُنقل المفردات والملخصات والاقتباسات وتقييمات الكتب ومراجعاتها مع معاينة التعارضات.','Move your desk backup between devices. Local notes win by default; compare conflicting notes. Higher progress wins. Choose the edition and resume point when lengths differ. Collections with matching names are merged. New queue entries are appended. Review goals and deadlines. New flashcards and schedules are included; matching cards offer a choice of review record. Edition archives merge, preserving incoming edition bookmarks when the local edition is kept, without changing the active page. Glossary terms, chapter summaries, quotes, ratings and book reviews transfer with conflict choices.'))+
    block(t('الملف يتضمن بيانات خاصة وغير مشفر.','The file contains private, unencrypted data.'))+
    btn(t('تنزيل نسخة المفكرة','Download desk backup'),'exportDesk')+
    '<input aria-label="'+t('ملف المفكرة','Desk backup')+'" name="transferFile" type="file" accept=".json,application/json" required>'+
    btn(t('معاينة الدمج','Preview merge'))+'<div id="mergeReview" role="status"></div>'
 },async(a,s)=>{
  if(a==='exportDesk'){
   download('desk-'+now()+'.json',JSON.stringify({version:1,created:stamp(),desk:s,shelf:core.shelf()}),'application/json');return false
  }
  if(a==='cancelMerge'){pending=null;announce(t('تم الإلغاء بدون تغيير','Cancelled without changes'));return}
  const picker=query('[name=transferFile]')
  if(a==='applyMerge'){
   check(pending&&pending.file===picker.files[0])
   const plan=merge(pending.raw,s,pending.choices);persist(plan,s);pending=null
   announce(t('تم الدمج • ','Merged • ')+summary(plan));return
  }
  const file=picker.files[0],review=query('#mergeReview')
  review.replaceChildren();pending=null
  picker.onchange=()=>{review.replaceChildren();pending=null}
  check(file&&file.size<=5000000)
  const raw=await file.text().then(x=>JSON.parse(x)).catch(()=>check(false))
  if(!picker.isConnected||picker.files[0]!==file)return false
  const choices=new Map(),plan=merge(raw,s,choices)
  const details=document.createElement('p')
  review.append(details)
  const describe=plan=>details.textContent=(plan.changed?t('المعاينة • ','Preview • '):t('لا توجد إضافات جديدة • ','No new data • '))+summary(plan)
  describe(plan)
  if(plan.order.length){
   const label=document.createElement('b'),list=document.createElement('ol')
   label.textContent=t('ترتيب الطابور بعد الدمج','Queue after merge')
   for(const name of plan.order){
    const li=document.createElement('li');li.textContent=name;list.append(li)
   }
   review.append(document.createElement('br'),label,list)
  }
  if(plan.options.length){
   if(plan.options.some(x=>x.key.startsWith('edition-')))review.insertAdjacentHTML('beforeend',block(t('عند تغيير الطبعة نحتفظ بالعلامات السابقة في أرشيف علامات الصفحة. تحويل النسبة تقديري.','Switching editions archives earlier bookmarks in Page bookmarks. Percentage conversions are estimates.')))
   for(const opt of plan.options){
    review.insertAdjacentHTML('beforeend',R.select(opt.key,opt.label,opt.entries,opt.initial))
    if(opt.key==='goal-pattern')review.lastElementChild.querySelector('select').dir='ltr'
    review.lastElementChild.querySelector('select').onchange=ev=>{
     choices.set(opt.key,ev.target.value)
     const updated=merge(raw,s,choices)
     describe(updated)
     query('[data-do=applyMerge]').hidden=!updated.changed
    }
   }
  }
  if(plan.changed||plan.options.length){
   pending={file,raw,choices}
   review.insertAdjacentHTML('beforeend',btn(t('تأكيد الدمج','Confirm merge'),'applyMerge')+btn(t('إلغاء','Cancel'),'cancelMerge'))
   query('[data-do=applyMerge]').hidden=!plan.changed
  }
  return false
 })
})(document.querySelector('raf-discovery')?.rafDesk)
