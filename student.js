
// 002  دفتر الطالب وحفظ الملاحظات لكل درس
// 002  دفتر الطالب وحفظ الملاحظات لكل درس
const F=(()=>{
const el=(t,p,s='',cls='')=>{let a=document.createElement(t);a.textContent=s;if(p)p.append(a);if(cls)a.className=cls;return a}
const btn=(p,s,f)=>{let a=el('button',p,s);a.type='button';a.onclick=f;return a}
const data={},read=(key,fallback)=>{if(key in data)return data[key];try{return data[key]=JSON.parse(localStorage.getItem('study2.'+key)??'null')??fallback}catch{return data[key]=fallback}}
const put=(key,v)=>{data[key]=v;try{localStorage.setItem('study2.'+key,JSON.stringify(v))}catch{warn.textContent='حفظ المتصفح غير متاح. ستبقى التغييرات في الجلسة الحالية فقط.'}}
const ui=el('details'),summary=el('summary',ui,'حقيبة الطالب'),warn=el('small',ui),finder=el('select',ui),panel=el('div',ui);ui.id='studybox';finder.setAttribute('aria-label','أداة المذاكرة');$('directory').after(ui)
el('style',document.head,`#studybox {border-color:#2b6764}#studybox select{width:100%;margin:6px 0;flex:auto}#studybox textarea,#studybox input{font:inherit;background:#091623;color:#eef6ff;border:1px solid #42586f;border-radius:10px;padding:8px;max-width:100%;box-sizing:border-box}#studybox textarea{width:100%;min-height:7em}#studybox button{margin:4px;overflow-wrap:anywhere}#studybox textarea,#studybox p{white-space:pre-wrap;overflow-wrap:anywhere}#studybox label{direction:inherit;flex-wrap:wrap}#studybox input[type=number]{width:135px}#studybox .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#studybox canvas{background:#081827}#studybox hr{border:1px solid #253f55}#studybox table{width:100%;text-align:center;font-size:15px;border-collapse:collapse}#studybox td,#studybox th{border:1px solid #345466;padding:4px;overflow-wrap:anywhere}#studybox .list{max-height:52vh;overflow:auto}#studybox option{background:#10283c}#studybox input{cursor:text}`)
let tools={},effects=[],clean=()=>{}
function paint(){clean();panel.replaceChildren();let n=tools[finder.value];clean=n?.fn(panel)||(()=>{})}
function tool(name,fn,group='خطتي'){let g=[...finder.children].find(t=>t.label==group);if(!g){g=el('optgroup',finder);g.label=group}g.append(new Option(name,name));tools[name]={fn,group}}
let paintedOnOpen=false
function open(name){finder.value=name;if(!ui.open)paintedOnOpen=true;ui.open=true;paint();ui.scrollIntoView({block:'start'})}
finder.onchange=paint;ui.ontoggle=()=>{if(!ui.open)clean();else if(!paintedOnOpen)paint();paintedOnOpen=false}
let original=show;show=j=>{let prev=i;original(j);effects.forEach(f=>f(j,prev));if(ui.open)paint()}
const all=D.map((_,j)=>j),jump=j=>{show(j);ui.open=false;$('lecture').scrollIntoView()},key=(p,t,l,v='')=>{let wrap=el('label',p,l);let a=el('input',wrap);a.type=t;a.value=v;return a}
const list=(p,arr,fmt=j=>D[j][2])=>{let l=el('div',p,'','list');if(!arr.length)el('p',l,'القائمة فارغة حاليًا.');for(let j of arr)btn(l,fmt(j),()=>jump(j));return l}
const area=(p,l,v='')=>{let a=el('textarea',p);a.value=v;a.placeholder=l;a.setAttribute('aria-label',l);return a}
const notes=read('notes',{})
tool('دفتر ملاحظاتي',p=>{el('h2',p,D[i][2]);let a=area(p,'اكتب ملاحظتك، الحفظ تلقائي',notes[i]||''),msg=el('small',p);a.oninput=()=>{notes[i]=a.value;put('notes',notes);msg.textContent='تم التحديث • '+a.value.length+' حرف'};list(p,all.filter(j=>notes[j]?.trim()&&j!=i))})
btn($('lecture').querySelector('.flex'),'ملاحظاتي',()=>open('دفتر ملاحظاتي'))
return {el,btn,read,put,remember:(key,value)=>{data[key]=value},tool,open,ui,tools,effects,paint,all,jump,key,list,area,notes,panel,finder}
})();


// 003  النجوم وقائمة دروس الرجوع السريع
// 003  النجوم وقائمة دروس الرجوع السريع
;(()=>{
const fav=F.read('fav',{}),b=F.btn($('lecture').querySelector('.flex'),'☆',()=>{fav[i]=!fav[i];F.put('fav',fav);update();if(F.ui.open)F.paint()})
function update(){b.textContent=fav[i]?'★ محفوظ':'☆ احفظ';b.ariaPressed=String(!!fav[i])}update();F.effects.push(update);F.ui.addEventListener('studymerged',update)
F.tool('دروسي المحفوظة',p=>{F.el('p',p,'استخدم النجمة عند اسم الدرس لإضافته أو إزالته.');F.list(p,F.all.filter(j=>fav[j]))})
})();


// 004  سجل آخر الدروس مع توقيت الزيارة
// 004  سجل آخر الدروس مع توقيت الزيارة
;(()=>{
let hist=F.read('recent',[])
function visit(j){hist=[[j,Date.now()],...hist.filter(e=>e[0]!=j)].slice(0,25);F.put('recent',hist)}
visit(i);F.effects.push(visit)
F.tool('زياراتي الأخيرة',p=>{F.list(p,hist.map(a=>a[0]),j=>D[j][2]+'  ·  '+new Date(hist.find(t=>t[0]==j)[1]).toLocaleString('ar-EG'));F.btn(p,'مسح سجل الزيارة',()=>{hist=[];F.put('recent',hist);F.paint()})})
})();


// 005  جدول إنجاز الفصول والفجوات
// 005  جدول إنجاز الفصول والفجوات
;(()=>{
F.table=(p,headers,rows)=>{let d=F.el('div',p);d.style.overflowX='auto';let t=F.el('table',d);for(let [j,row] of [headers,...rows].entries()){let tr=F.el('tr',t);row.forEach(c=>F.el(j?'td':'th',tr,c))}return t}
F.tool('نقاط القوة والفجوات',p=>{let rows=arCh.map((name,c)=>{let a=F.all.filter(j=>group(j)==c),n=bit=>a.filter(j=>done[id(j)]&bit).length;return [name,n(1)+' / '+a.length,n(2)+' / '+a.length,Math.round((n(1)+n(2))*50/a.length)+'%']});F.table(p,['الفصل','الفهم','الحساب','الإنجاز'],rows);let next=F.all.find(j=>score(j)<2);if(next!=null)F.btn(p,'متابعة أول درس ناقص',()=>F.jump(next))})
})();


// 006  خطة مذاكرة محسوبة إلى موعد الامتحان
// 006  خطة مذاكرة محسوبة إلى موعد الامتحان
;(()=>{
F.day=d=>{let a=new Date(d);return [a.getFullYear(),String(a.getMonth()+1).padStart(2,'0'),String(a.getDate()).padStart(2,'0')].join('-')}
F.tool('جدول حتى الامتحان',p=>{let a=F.key(p,'date','موعد الامتحان',F.read('examDate',F.day(Date.now()+14*86400000))),out=F.el('div',p)
function run(){out.replaceChildren();let now=Date.parse(F.day(Date.now())),days=(Date.parse(a.value)-now)/86400000;if(!(days>0)){out.textContent='اختر يومًا قادمًا.';return}F.put('examDate',a.value);let pending=F.all.filter(j=>score(j)<2);if(!pending.length){out.textContent='أنهيت المنهج. راجع الأخطاء.';return}let n=Math.ceil(pending.length/days);F.el('p',out,'المتبقي '+pending.length+' درسًا • بحد أقصى '+n+' في اليوم');for(let z=0;z<Math.min(days,pending.length);z++){let stamp=new Date(now+86400000*z).toISOString().slice(0,10);F.el('small',out,stamp);F.list(out,pending.slice(Math.floor(z*pending.length/Math.min(days,pending.length)),Math.floor((z+1)*pending.length/Math.min(days,pending.length))))}}a.onchange=run;run()})
})();


// 007  مؤقت تركيز مستمر ينجو من إعادة التحميل
// 007  مؤقت تركيز مستمر ينجو من إعادة التحميل
;(()=>{
let timer=F.read('timer',{}),pill=F.btn(document.querySelector('header'),'مؤقت',()=>F.open('وقت التركيز'))
function tick(){if(!timer.end){pill.textContent='مؤقت';return}let s=Math.max(0,Math.ceil((timer.end-Date.now())/1000));pill.textContent=s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'انتهى الوقت ✓'}tick();setInterval(tick,1000)
F.tool('وقت التركيز',p=>{let n=F.key(p,'number','مدة الجلسة بالدقائق',25);n.min=1;n.max=180;F.el('p',p,'العد التنازلي يظهر في رأس الصفحة حتى لو انتقلت لدرس آخر.');F.btn(p,'ابدأ من جديد',()=>{if(!n.reportValidity()||!n.value)return;timer={end:Date.now()+n.value*60000};F.put('timer',timer);tick()});F.btn(p,'إنهاء',()=>{timer={};F.put('timer',timer);tick()})})
})();


// 008  عداد وقت التعلّم الفعلي لكل درس
// 008  عداد وقت التعلّم الفعلي لكل درس
;(()=>{
const clock=F.read('clock',{})
let last=Date.now(),active=last
for(let e of ['pointerdown','keydown','scroll','input'])window.addEventListener(e,()=>active=Date.now(),{passive:true})
setInterval(()=>{let now=Date.now();if(!document.hidden&&now-active<120000&&now-last<10000){clock[i]=(clock[i]||0)+now-last;F.put('clock',clock)}last=now},5000)
F.tool('أين ذهب وقتي؟',p=>{F.el('p',p,'تقدير وقت التفاعل. يتوقف عند إخفاء الصفحة أو الخمول لدقيقتين.');let secs=j=>Math.round((clock[j]||0)/1000);F.el('h2',p,'الإجمالي '+Math.floor(F.all.reduce((n,j)=>n+secs(j),0)/60)+' دقيقة');F.list(p,F.all.filter(j=>secs(j)).sort((a,b)=>secs(b)-secs(a)),j=>D[j][2]+' · '+secs(j)+' ثانية')})
})();


// 009  بطاقات تقدير الثقة قبل المراجعة
// 009  بطاقات تقدير الثقة قبل المراجعة
;(()=>{
let confidence=F.read('confidence',{})
F.tool('مستوى ثقتي',p=>{F.el('h2',p,D[i][2]);['لسه بتعلم','محتاج أتدرب','أقدر أشرحها'].forEach((s,j)=>{let b=F.btn(p,s,()=>{confidence[i]=j;F.put('confidence',confidence);F.paint()});b.classList.toggle('on',confidence[i]===j)});F.el('p',p,'دروس تحتاج مراجعة مرتبة حسب الثقة');F.list(p,F.all.filter(j=>confidence[j]<2).sort((x,y)=>confidence[x]-confidence[y]))})
})();


// 010  بحث موحد في الشرح والأمثلة والملاحظات
// 010  بحث موحد في الشرح والأمثلة والملاحظات
;(()=>{
F.norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u064b-\u065fـ]/g,'').replace(/ى/g,'ي')
F.tool('بحث داخل المحتوى',p=>{let q=F.key(p,'search','كلمة أو أكثر'),box=F.el('div',p);q.oninput=()=>{box.replaceChildren();let terms=F.norm(q.value.trim()).split(/\s+/);if(!q.value.trim())return;let hits=F.all.map(j=>{let chunks=[...D[j].slice(1,7),D[j][10],D[j][11],F.notes[j]||''];return [j,chunks.find(s=>terms.every(t=>F.norm(s).includes(t)))]}).filter(a=>a[1]);F.el('small',box,hits.length+' نتيجة');for(let [j,s] of hits){let start=Math.max(0,F.norm(s).indexOf(terms[0])-36);F.btn(box,D[j][2]+' · '+s.slice(start,start+110),()=>F.jump(j))}}})
})();


// 011  قائمة مهام قابلة للربط بالدروس
// 011  قائمة مهام قابلة للربط بالدروس
;(()=>{
let tasks=F.read('tasks',[])
F.tool('مهام هذا الأسبوع',p=>{const a=F.key(p,'text','مهمة في '+D[i][2]);F.btn(p,'أضف',()=>{if(a.value.trim()){tasks.push({j:i,text:a.value.trim(),checked:false});flush()}});function flush(){F.put('tasks',tasks);F.paint()}
tasks.forEach((t,n)=>{let r=F.el('div',p,'','row'),c=F.key(r,'checkbox',t.text);c.checked=t.checked;c.onchange=()=>{t.checked=c.checked;flush()};F.btn(r,D[t.j][2],()=>F.jump(t.j));F.btn(r,'حذف',()=>{tasks.splice(n,1);flush()})})})
})();


// 012  مقارنات بين درسين في جدول واحد
// 012  مقارنات بين درسين في جدول واحد
;(()=>{
F.choose=(p,l,options,ix=0)=>{let a=F.el('label',p,l),q=F.el('select',a);options.forEach((x,j)=>q.add(new Option(x,j)));q.selectedIndex=ix;return q}
F.tool('قارن مفهومين',p=>{let q=F.choose(p,'قارن '+D[i][2]+' مع',D.map(r=>r[2]),(i+1)%D.length),box=F.el('div',p);function run(){box.replaceChildren();let r=D[q.value];F.table(box,['','الحالي','المقارنة'],[1,2,4,3,5,0].map((x,y)=>[['English','الاسم','العلاقة','الشرح','مثال','الصفحة'][y],D[i][x],r[x]]))}q.onchange=run;run()})
})();


// 013  تجميع وتصدير دفتر المذاكرة الشخصي
// 013  تجميع وتصدير دفتر المذاكرة الشخصي
;(()=>{
F.download=(name,content,type='text/plain;charset=utf-8')=>{let a=F.el('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
F.tool('تصدير كراسة ملاحظاتي',p=>{let t=F.all.filter(j=>F.notes[j]?.trim()).map(j=>[D[j][2]+' • ص '+D[j][0],D[j][4],F.notes[j]].join('\n')).join('\n\n');if(!t){F.el('p',p,'احفظ ملاحظة أولًا.');return}F.btn(p,'تنزيل نص UTF-8',()=>F.download('Fasl-notes.txt','\uFEFF'+t));F.el('p',p,t)})
})();


// 014  أولويات المذاكرة بناء على التقدم والثقة والأخطاء
// 014  أولويات المذاكرة بناء على التقدم والثقة والأخطاء
;(()=>{
F.tool('ماذا أدرس الآن؟',p=>{let c=F.read('confidence',{}),need=j=>(wrong[id(j)]?8:0)+2-score(j)+(c[j]===0?4:c[j]===1?2:0);F.el('p',p,'الأولوية للأخطاء غير المصححة ثم انخفاض الثقة ثم الأسئلة المتبقية.');F.list(p,F.all.filter(need).sort((x,y)=>need(y)-need(x)).slice(0,5),j=>D[j][2]+' · '+(wrong[id(j)]?'خطأ سابق':c[j]<2?'تدريب إضافي':(2-score(j))+' متبقٍ'))})
})();


// 015  مخطط مراجعة متباعدة بمواعيد حسب الاسترجاع
// 015  مخطط مراجعة متباعدة بمواعيد حسب الاسترجاع
;(()=>{
let due=F.read('intervals',{})
F.tool('المراجعة المتباعدة',p=>{F.el('h2',p,D[i][2]);F.el('p',p,'كيف كان استرجاع الدرس من الذاكرة؟');let interval=due[i]?.days||1;for(let [s,d] of [['صعب',1],['جيد',Math.min(interval*2,30)],['سهل',Math.min(interval*4,60)]])F.btn(p,s+' • '+d+' يوم',()=>{due[i]={days:d,day:F.day(Date.now()+d*86400000)};F.put('intervals',due);F.paint()});F.el('p',p,'المواعيد الأقرب أولًا');F.list(p,F.all.filter(j=>due[j]).sort((a,b)=>due[a].day.localeCompare(due[b].day)),j=>D[j][2]+' • '+(due[j].day<=F.day(Date.now())?'مستحق الآن':due[j].day))})
})();


// 016  استئناف آخر موضع قراءة داخل الدرس
// 016  استئناف آخر موضع قراءة داخل الدرس
;(()=>{
let marks=F.read('positions',{})
F.tool('علامة القراءة',p=>{F.el('p',p,'اضغط زر تحديد الموضع أسفل الشاشة أثناء القراءة. تحفظ العلامة نسبة التقدم داخل الشرح.');for(let j of F.all.filter(j=>marks[j]!=null))F.btn(p,D[j][2]+' · '+Math.round(marks[j]*100)+'%',()=>{show(j);F.ui.open=false;requestAnimationFrame(()=>scrollTo(0,$('lecture').getBoundingClientRect().top+scrollY+marks[j]*$('lecture').offsetHeight))});F.btn(p,'ابدأ تحديد الموضع',()=>{F.ui.open=false;let a=F.btn(document.body,'حفظ موضع القراءة',()=>{marks[i]=Math.max(0,Math.min(1,-$('lecture').getBoundingClientRect().top/$('lecture').offsetHeight));F.put('positions',marks);a.remove()});a.style='position:fixed;bottom:10px;left:10px;z-index:10'})})
})();


// 017  ربط الدرس بعنوان قابل للمشاركة وتتبّع أزرار الرجوع
// 017  ربط الدرس بعنوان قابل للمشاركة وتتبّع أزرار الرجوع
;(()=>{
function hash(){let n=Number(location.hash.match(/^#lesson-(\d+)$/)?.[1])-1;if(Number.isInteger(n)&&D[n]&&i!=n)F.jump(n)}
window.addEventListener('hashchange',hash);F.effects.push(j=>{if(location.hash.startsWith('#lesson-')&&location.hash!=='#lesson-'+(j+1))location.hash='lesson-'+(j+1)})
F.tool('عنوان الدرس',p=>{let href=location.href.split('#')[0]+'#lesson-'+(i+1);F.el('p',p,'العنوان المحلي يعمل عند وجود الملفات في نفس المسار.');let a=F.key(p,'text','عنوان مباشر',href);a.readOnly=true;a.dir='ltr';F.btn(p,'تحديد للنسخ',()=>a.select());F.btn(p,'فعّل التنقل بالروابط',()=>location.hash='lesson-'+(i+1))});hash()
})();


// 018  هدف يومي وتتبع عدد الأسئلة المنجزة لأول مرة
// 018  هدف يومي وتتبع عدد الأسئلة المنجزة لأول مرة
;(()=>{
const tally=F.read('daily',{});let known=F.all.map(score),orig=save
save=()=>{orig();let cur=F.all.map(score),delta=cur.reduce((s,x,j)=>s+Math.max(x-known[j],0),0);if(delta){let d=F.day(Date.now());tally[d]=(tally[d]||0)+delta;F.put('daily',tally)}known=cur}
F.tool('هدفي اليومي',p=>{let goal=F.key(p,'number','أسئلة جديدة يوميًا',F.read('goal',4));goal.min=1;goal.max=110;goal.onchange=()=>{if(goal.value&&goal.reportValidity()){F.put('goal',+goal.value);F.paint()}};let v=tally[F.day(Date.now())]||0;F.el('p',p,v+' من '+goal.value+' سؤال جديد');F.el('progress',p).value=Math.min(1,v/+goal.value);F.table(p,['اليوم','أسئلة أنهيتها'],Object.entries(tally).slice(-7))})
})();


// 019  تصفية الدروس حسب نوع التدريب المتبقي
// 019  تصفية الدروس حسب نوع التدريب المتبقي
;(()=>{
F.tool('تصفية مسار التدريب',p=>{let c=F.choose(p,'الفصل',['الكل',...arCh]),t=F.choose(p,'المطلوب',['لم أبدأ','ناقص الفهم','ناقص الحساب','مكتمل']),out=F.el('div',p);function run(){out.replaceChildren();F.list(out,F.all.filter(j=>(!+c.value||group(j)==+c.value-1)&&[!score(j),!(done[id(j)]&1),!(done[id(j)]&2),score(j)==2][t.value]))}c.onchange=t.onchange=run;run()})
})();


// 020  خريطة مفردات ثنائية اللغة مع اختبار إخفاء المعاني
// 020  خريطة مفردات ثنائية اللغة مع اختبار إخفاء المعاني
;(()=>{
F.tool('قاموس عربي وإنجليزي',p=>{let q=F.key(p,'search','مصطلح'),b=F.key(p,'checkbox','اخفِ الترجمة للتدريب'),out=F.el('div',p);function run(){out.replaceChildren();for(let j of F.all.filter(j=>F.norm(id(j)+' '+D[j][2]).includes(F.norm(q.value))).sort((a,b)=>id(a).localeCompare(id(b)))){let row=F.el('div',out,'','row');F.btn(row,id(j),()=>F.jump(j));let l=F.btn(row,b.checked?'اكشف':D[j][2],()=>l.textContent=D[j][2])}}q.oninput=b.onchange=run;run()})
})();


// 021  امتحان فصول من اختياري
// 021  امتحان فصول من اختياري
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F

const E=F.exam={setup:[],buttons:[],responses:[],results:[],submitted:[],update(){},log:read('tests',[]),
 shuffle(a){let v=[...a];for(let j=v.length-1;j>0;j--){let h=Math.floor(Math.random()*(j+1));[v[j],v[h]]=[v[h],v[j]]}return v},
 questions:bank=>bank.map(j=>({j,kind:'mc'})),
 format:{mc:{q:r=>r[6],solution:r=>r[7],why:r=>r[9],correct:(r,x)=>x===r[7],input(p,r,item,change){for(let value of item.order){const b=btn(p,value,()=>{change(value);paint()});b.classList.toggle('on',item.ans===value)}}}},
 item(q){return {...q,order:E.shuffle([D[q.j][7],D[q.j][8]])}},
 start(bank,config={}){if(!bank.length)return;E.session={questions:bank.map(E.item),at:0,time:Date.now(),config};E.update();open('ورقة الامتحان')},
 finish(){const s=E.session;if(!s||s.end)return;s.end=Date.now()
 for(const x of s.questions){x.ok=!!E.format[x.kind].correct(D[x.j],x.ans);if(x.ok){done[id(x.j)]|=x.kind==='mc'?1:2;if(x.kind==='mc')delete wrong[id(x.j)]}else if(x.kind==='mc'&&x.ans)wrong[id(x.j)]=1}
 save();E.log.unshift(s);E.log.splice(50);put('tests',E.log);E.update();E.submitted.forEach(f=>f(s));paint()},
 total:s=>s.questions.filter(x=>x.ok).length,percent:s=>Math.round(E.total(s)*100/s.questions.length),
 summary(p,s){el('h2',p,'نتيجتك '+E.total(s)+' / '+s.questions.length+' • '+E.percent(s)+'%')
 el('p',p,'متروك بدون إجابة • '+s.questions.filter(x=>!x.ans).length)
 for(let f of E.results)f(p,s)
 for(const x of s.questions){let d=el('details',p),r=D[x.j],cfg=E.format[x.kind];el('summary',d,(x.ok?'✓ ':'✗ ')+r[2]);el('p',d,cfg.q(r));el('p',d,'إجابتك • '+(x.ans||'—'));el('p',d,'النموذج • '+cfg.solution(r));el('p',d,cfg.why(r));btn(d,'راجع الشرح',()=>jump(x.j))}},
 history(p,cb){if(!E.log.length){el('p',p,'سلّم امتحانًا من مركز الاختبارات أولًا.');return}
 let q=choose(p,'اختر المحاولة',E.log.map((s,n)=>(n+1)+' • '+new Date(s.end).toLocaleString('ar-EG')+' • '+E.percent(s)+'%')),box=el('div',p);q.onchange=()=>{box.replaceChildren();cb(box,E.log[q.value])};q.onchange()}
}
tool('ورقة الامتحان',p=>{
 const s=E.session
 if(!s){btn(p,'إنشاء امتحان',()=>open('امتحان فصول من اختياري'));return}
 if(s.end){E.summary(p,s);return}
 const n=s.at,qs=s.questions,x=qs[n],r=D[x.j],q=E.format[x.kind]
 el('small',p,(n+1)+' / '+qs.length+' • '+arCh[group(x.j)])
 el('h2',p,q.q(r)).dir='auto'
 q.input(p,r,x,a=>{x.ans=a;E.update()})
 for(let f of E.responses)f(p,s,x)
 const nav=el('div',p)
 btn(nav,'السابق',()=>{s.at--;E.update();paint()}).disabled=n===0
 btn(nav,'التالي',()=>{s.at++;E.update();paint()}).disabled=n===qs.length-1
 for(let f of E.buttons)f(p,s,x)
 btn(p,'تسليم وتصحيح',()=>E.finish())
 if(E.tick)return E.tick(p,s)
},'مركز الاختبارات')

tool('امتحان فصول من اختياري',p=>{

const chapters=arCh.map((x,z)=>{let c=key(p,'checkbox',x);c.checked=z===k;return c})
let size=key(p,'number','عدد الأسئلة بحد أقصى',8);size.min=1;size.max=110;size.required=true
const options=E.setup.map(f=>f(p))
btn(p,'ابدأ الامتحان',()=>{
 if(!size.reportValidity())return
 let bank=all.filter(j=>chapters[group(j)].checked)
 if(!bank.length){hint.textContent='اختر فصلًا واحدًا على الأقل';return}
 let config={};for(let f of options)if(f(config)===false)return
 E.start(E.shuffle(E.questions(bank,config)).slice(0,+size.value),config)
})
const hint=el('small',p)

},'مركز الاختبارات')
})();


// 022  تدريب حسابي على فصل
// 022  تدريب حسابي على فصل
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F

const E=F.exam
E.value=v=>Number(String(v).trim().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[٫,]/g,'.'))
E.format.num={q:r=>r[11],solution:r=>r[12],why:r=>r[14],correct:(r,x)=>!!x&&Number.isFinite(E.value(x))&&Math.abs(E.value(x)-Number(r[12]))<=Math.abs(Number(r[12]))*.001,input(p,r,x,change){let a=key(p,'text','أدخل الرقم فقط بالوحدة المطلوبة',x.ans||'');a.dir='ltr';a.oninput=()=>change(a.value.trim())}}
E.questions=(bank,c)=>bank.flatMap(j=>(c.kind===2?['mc','num']:[c.kind===1?'num':'mc']).map(kind=>({j,kind})))
E.setup.push(p=>{let a=choose(p,'نوع الأسئلة',['اختيار','حسابي','مزيج']);return cfg=>cfg.kind=+a.value})

tool('تدريب حسابي على فصل',p=>{

const chapter=choose(p,'الفصل',arCh,k)
btn(p,'اختبرني في مسائل الفصل',()=>E.start(E.shuffle(all.filter(j=>group(j)==chapter.value)).map(j=>({j,kind:'num'}))))

},'مركز الاختبارات')
})();


// 023  محاكاة بزمن محدد
// 023  محاكاة بزمن محدد
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F

const E=F.exam
E.setup.push(p=>{const a=key(p,'number','دقائق الامتحان • 0 بدون حد',0);a.min=0;a.max=180;a.required=true;return cfg=>{if(!a.reportValidity())return false;cfg.mins=+a.value}})
E.tick=(p,s)=>{if(!s.config.mins)return;const t=el('h2',p);p.prepend(t);function tick(){let left=Math.ceil((s.time+s.config.mins*60000-Date.now())/1000);if(left<=0){if(E.session===s)E.finish();return}t.textContent='متبقي '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')}let h=setInterval(tick,500);setTimeout(()=>{if(t.isConnected)tick()},0);return ()=>clearInterval(h)}
const before=E.update;E.update=()=>{before();const s=E.session;if(!s?.end&&s?.config.mins&&!s.deadline){s.deadline=s.time+s.config.mins*60000;setTimeout(()=>{if(s===E.session&&!s.end){if(F.finder.value==='ورقة الامتحان')E.finish();else{E.finish()}}},Math.max(0,s.deadline-Date.now()))}}

tool('محاكاة بزمن محدد',p=>{

let timer=key(p,'number','الدقائق',10);timer.min=1;timer.max=180;timer.required=true
el('p',p,'اختبار من 8 أسئلة بواقع سؤال من كل فصل. يستمر الوقت عند التنقل بين الأدوات.')
btn(p,'ابدأ العد التنازلي',()=>{if(timer.reportValidity())E.start(E.shuffle(arCh.map((_,c)=>({j:pick(all.filter(j=>group(j)===c)),kind:Math.random()>.5?'mc':'num'}))),{mins:+timer.value})})

},'مركز الاختبارات')
})();


// 024  خريطة الأسئلة المؤجلة
// 024  خريطة الأسئلة المؤجلة
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam
E.buttons.push((p,s,x)=>{btn(p,x.flag?'إلغاء التأجيل':'★ أجّل المراجعة',()=>{x.flag=!x.flag;E.update();paint()});btn(p,'خريطة الورقة',()=>open('خريطة الأسئلة المؤجلة'))})

tool('خريطة الأسئلة المؤجلة',p=>{

const s=E.session
if(!s||s.end){el('p',p,'تحتاج امتحانًا جاريًا.');return}
const filter=choose(p,'اعرض',['كل الأسئلة','المؤجل','بدون إجابة','تمت إجابته']),box=el('div',p)
filter.onchange=()=>{box.replaceChildren();s.questions.forEach((x,z)=>{if(![true,x.flag,!x.ans,x.ans][filter.value])return;btn(box,(z+1)+' • '+D[x.j][2]+(x.flag?' ★':'')+(x.ans?' ✓':''),()=>{s.at=z;E.update();open('ورقة الامتحان')})});if(!box.children.length)el('p',box,'لا أسئلة مطابقة.')}
filter.onchange();btn(p,'العودة للورقة',()=>open('ورقة الامتحان'))

},'مركز الاختبارات')
})();


// 025  حفظ واستئناف ورقة الامتحان
// 025  حفظ واستئناف ورقة الامتحان
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F

const E=F.exam,prior=E.update,oldStart=E.start
E.update=()=>{prior();put('running',E.session.end?null:E.session)}
E.start=(q,s)=>{if(E.session&&!E.session.end&&!confirm('بدء ورقة جديدة سيفقدك إجابات الورقة الحالية. متابعة؟'))return;oldStart(q,s)}
const saved=read('running',null);if(saved?.questions?.length){E.session=saved;delete E.session.deadline;E.update()}

tool('حفظ واستئناف ورقة الامتحان',p=>{

const s=E.session;if(!s||s.end){el('p',p,'تُحفظ ورقتك تلقائيًا أثناء الحل.');btn(p,'أنشئ امتحانًا',()=>open('امتحان فصول من اختياري'));return}
el('p',p,'منذ '+new Date(s.time).toLocaleString('ar-EG')+' • '+s.questions.filter(x=>x.ans).length+' إجابات محفوظة')
btn(p,'استئناف السؤال '+(s.at+1),()=>open('ورقة الامتحان'))
btn(p,'انتقل لأول سؤال متروك',()=>{const n=s.questions.findIndex(x=>!x.ans);if(n>=0)s.at=n;open('ورقة الامتحان')})

},'مركز الاختبارات')
})();


// 026  أرشيف الأوراق وإعادة المحاولة
// 026  أرشيف الأوراق وإعادة المحاولة
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam
tool('أرشيف الأوراق وإعادة المحاولة',p=>{
E.history(p,(box,s)=>{btn(box,'أعد نفس الأسئلة دون إجابات',()=>E.start(s.questions.map(({j,kind})=>({j,kind})),s.config));E.summary(box,s)})
},'مركز الاختبارات')
})();


// 027  تحليل الدرجة حسب الفصل
// 027  تحليل الدرجة حسب الفصل
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam
tool('تحليل الدرجة حسب الفصل',p=>{
E.history(p,(box,s)=>{let stats=arCh.map((title,c)=>{let subset=s.questions.filter(x=>group(x.j)===c);return [title,subset.filter(x=>x.ok).length,subset.length,subset.filter(x=>!x.ans).length]}).filter(r=>r[2]);table(box,['الفصل','صح','الكل','متروك'],stats);let c=stats.sort((a,b)=>a[1]/a[2]-b[1]/b[2])[0];if(c[1]<c[2]){el('p',box,'ابدأ المراجعة بفصل '+c[0]);list(box,all.filter(j=>arCh[group(j)]===c[0]))}})
},'مركز الاختبارات')
})();


// 028  تدريب الأخطاء التي لم تُصحّح
// 028  تدريب الأخطاء التي لم تُصحّح
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam
E.token=x=>x.kind+'-'+x.j
E.unresolved=()=>{let a=new Map();for(let s of [...E.log].reverse())for(let x of s.questions){if(x.ok)a.delete(E.token(x));else a.set(E.token(x),{j:x.j,kind:x.kind})}return [...a.values()]}
tool('تدريب الأخطاء التي لم تُصحّح',p=>{

let pool=E.unresolved()
if(!pool.length){el('p',p,'لا توجد أخطاء معلقة في آخر 50 محاولة.');return}
el('p',p,'آخر إجابة لكل سؤال هي التي تحدّد احتياجك لإعادته.')
btn(p,'أعد اختبار '+pool.length+' أسئلة',()=>E.start(E.shuffle(pool)))
for(let x of pool)btn(p,D[x.j][2]+' • '+(x.kind==='mc'?'فهم':'حساب'),()=>jump(x.j))

},'مركز الاختبارات')
})();


// 029  تشخيص سبب الخطأ وخطوة علاجه
// 029  تشخيص سبب الخطأ وخطوة علاجه
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam,causes=read('errors',{})
tool('تشخيص سبب الخطأ وخطوة علاجه',p=>{

const pool=E.unresolved()
if(!pool.length){el('p',p,'لا توجد أخطاء معلقة.');return}
const q=choose(p,'السؤال',pool.map(x=>E.format[x.kind].q(D[x.j]))),box=el('div',p)
q.onchange=()=>{box.replaceChildren();const x=pool[q.value],k=E.token(x),old=causes[k]||{}
 const z=choose(box,'السبب',['فهم المفهوم','تحويل الوحدات','تطبيق القانون','إشارة أو حساب','نقص الوقت'],old.c||0),text=area(box,'اكتب خطوتك لتجنب تكرار الخطأ',old.note||'')
 const hint=el('p',box);z.onchange=()=>hint.textContent=['اكتب التفسير بأسلوبك أولًا.','حوّل كل المقادير للنظام الدولي.','دوّن المجهول ورتّب المعادلة قبل التعويض.','راجع الإشارات وقدّر رتبة الناتج.','ضع علامة تأجيل وعُد للسؤال في الجولة الثانية.'][z.value];z.onchange()
 btn(box,'حفظ التشخيص',()=>{causes[k]={c:+z.value,note:text.value};put('errors',causes);hint.textContent='تم الحفظ'})
};q.onchange()

},'مركز الاختبارات')
})();


// 030  رسم تطور نتائج المحاولات
// 030  رسم تطور نتائج المحاولات
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam
tool('رسم تطور نتائج المحاولات',p=>{

const logs=E.log.slice(0,12).reverse()
if(!logs.length){el('p',p,'سلّم امتحانًا لعرض خط التطور.');return}
el('p',p,'من الأقدم للأحدث. الصعوبة تختلف بين الأوراق.')
for(let s of logs){const row=el('div',p,'','row');el('small',row,day(s.end));el('progress',row).value=E.percent(s)/100;el('strong',row,E.percent(s)+'%')}
let n=Math.min(3,logs.length),last=logs.slice(-n)
el('p',p,'متوسط آخر '+n+' محاولات • '+Math.round(last.reduce((a,s)=>a+E.percent(s),0)/n)+'%')

},'مركز الاختبارات')
})();


// 031  مقارنة الفهم بالحل العددي
// 031  مقارنة الفهم بالحل العددي
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('مقارنة الفهم بالحل العددي',p=>{

const stats=arCh.map((c,z)=>{let qs=E.log.flatMap(a=>a.questions).filter(x=>group(x.j)===z)
return [c,...['mc','num'].map(k=>{let a=qs.filter(x=>x.kind===k);return a.length?Math.round(100*a.filter(x=>x.ok).length/a.length)+'%':'—'})]})
table(p,['الفصل','فهم','مسائل'],stats)
el('p',p,'النسب تشمل كل المحاولات المسجلة. الشرطة تعني أنك لم تحل هذا النوع بعد.')

},'مركز الاختبارات')
})();


// 032  قياس الثقة مقابل الدقة
// 032  قياس الثقة مقابل الدقة
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;E.responses.push((p,s,x)=>{const c=choose(p,'ثقتك في الإجابة',['لم أحدد','منخفضة','متوسطة','مرتفعة'],+(x.cert||0));c.onchange=()=>{x.cert=c.value||null;E.update()}})
tool('قياس الثقة مقابل الدقة',p=>{

let tested=E.log.flatMap(a=>a.questions).filter(x=>x.cert)
el('p',p,'سجّل ثقتك قبل تسليم الإجابة في ورقة الامتحان، ثم قارن توقعاتك بالنتيجة.')
table(p,['الثقة','عدد الإجابات','الدقة'],['منخفضة','متوسطة','مرتفعة'].map((s,z)=>{let q=tested.filter(x=>+x.cert===z+1);return [s,q.length,q.length?Math.round(100*q.filter(x=>x.ok).length/q.length)+'%':'—']}))
el('p',p,'أخطاء رغم الثقة المرتفعة')
list(p,[...new Set(tested.filter(x=>+x.cert===3&&!x.ok).map(x=>x.j))])

},'مركز الاختبارات')
})();


// 033  ورقة طباعة مع مفتاح منفصل
// 033  ورقة طباعة مع مفتاح منفصل
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('ورقة طباعة مع مفتاح منفصل',p=>{

let q=choose(p,'الفصل',arCh,k)
function sheet(answers){return all.filter(j=>group(j)==q.value).map((j,z)=>[String(z+1)+'. '+D[j][2],...(answers?[D[j][7],D[j][9],D[j][14]]:[D[j][6],...E.shuffle([D[j][7],D[j][8]]),D[j][11],'_____________________'])].join('\n')).join('\n\n')}
btn(p,'تنزيل أسئلة الفصل',()=>download('questions.txt','\uFEFF'+sheet(false)))
btn(p,'تنزيل مفتاح التصحيح',()=>download('key.txt','\uFEFF'+sheet(true)))

},'مركز الاختبارات')
})();


// 034  تصدير الدرجات بصيغة CSV
// 034  تصدير الدرجات بصيغة CSV
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('تصدير الدرجات بصيغة CSV',p=>{

el('p',p,'تقرير تفصيلي لكل سؤال يتضمن الفصل والتاريخ ونوع السؤال والدرجة.')
const detail=E.log.flatMap(s=>s.questions.map((x,n)=>[day(s.end),s.time,n+1,arCh[group(x.j)],id(x.j),x.kind,+x.ok,x.ans?1:0,x.cert||0]))
btn(p,'حفظ '+detail.length+' صفًا',()=>download('scores.csv','\uFEFF'+[['date','testId','question','chapter','lesson','type','score','attempted','confidence'],...detail].map(a=>a.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')).disabled=!detail.length

},'مركز الاختبارات')
})();


// 035  تقدير الزمن المطلوب لكل سؤال
// 035  تقدير الزمن المطلوب لكل سؤال
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('تقدير الزمن المطلوب لكل سؤال',p=>{

let duration=key(p,'number','مدة الامتحان بالدقائق',60),mc=key(p,'number','عدد أسئلة الفهم',15),num=key(p,'number','عدد المسائل',10),reserve=key(p,'number','دقائق المراجعة',10),factor=key(p,'number','وزن وقت المسألة مقابل الفهم',2),result=el('div',p)
function run(){const [d,a,b,r,w]=[duration,mc,num,reserve,factor].map(x=>x.valueAsNumber),unit=(d-r)*60/(a+b*w)
result.replaceChildren()
if(![d,a,b,r,w].every(Number.isFinite)||!(r>=0&&a>=0&&b>=0&&w>0&&d>r&&a+b>0&&Number.isInteger(a)&&Number.isInteger(b))){result.textContent='راجع الأعداد وزمن المراجعة';return}
table(result,['الفئة','ثوانٍ لكل سؤال','إجمالي الدقائق'],[['فهم',Math.floor(unit),(unit*a/60).toFixed(1)],['مسائل',Math.floor(unit*w),(unit*w*b/60).toFixed(1)]])}
p.oninput=run;run();return ()=>p.oninput=null

},'مركز الاختبارات')
})();


// 036  مراجعة مبنية على تكرار الخطأ
// 036  مراجعة مبنية على تكرار الخطأ
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('مراجعة مبنية على تكرار الخطأ',p=>{

let stat=new Map()
E.log.flatMap(x=>x.questions).forEach(x=>{let key=E.token(x),row=stat.get(key)||{j:x.j,kind:x.kind,errors:0,n:0};row.n++;row.errors+=x.ok?0:1;stat.set(key,row)})
let q=[...stat.values()].filter(x=>x.errors>=2).sort((x,y)=>y.errors-x.errors)
if(!q.length){el('p',p,'يعرض التدريب الأسئلة التي تعثّرت فيها مرتين على الأقل.');return}
table(p,['الدرس','الفئة','أخطاء/محاولات'],q.map(x=>[D[x.j][2],x.kind==='num'?'حساب':'فهم',x.errors+'/'+x.n]))
btn(p,'إعادة تدريب الأكثر تكرارًا',()=>E.start(q.slice(0,10).map(({j,kind})=>({j,kind}))))

},'مركز الاختبارات')
})();


// 037  اختبار متوازن للوقت المتاح
// 037  اختبار متوازن للوقت المتاح
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('اختبار متوازن للوقت المتاح',p=>{

const budget=key(p,'number','الدقائق المتاحة',12);budget.min=2;budget.max=165;budget.required=true
const box=el('div',p);let form
function run(){box.replaceChildren();if(!budget.checkValidity())return;let left=+budget.value
const jobs=arCh.map((_,z)=>E.shuffle(all.filter(j=>group(j)===z)).flatMap(j=>[{j,kind:'mc'},{j,kind:'num'}]))
form=[];for(let t=0;left>=1&&t<24;t++)for(let c of E.shuffle(jobs)){if(c[t]&&left>=(t%2)+1){form.push(c[t]);left-=(t%2)+1}}
el('p',box,form.length+' سؤال في '+new Set(form.map(x=>group(x.j))).size+' فصول. دقيقة للفهم ودقيقتان للمسألة.')
btn(box,'ابدأ',()=>E.start(form,{mins:+budget.value}))}budget.oninput=run;run()

},'مركز الاختبارات')
})();


// 038  جولة إنقاذ الأسئلة المتروكة
// 038  جولة إنقاذ الأسئلة المتروكة
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('جولة إنقاذ الأسئلة المتروكة',p=>{

E.history(p,(box,s)=>{let missed=s.questions.filter(x=>!x.ans)
if(!missed.length){el('p',box,'كل الأسئلة لها إجابات.');return}
el('p',box,'الأسئلة غير المجاب عنها فقط • '+missed.length)
btn(box,'حل دون حد زمني',()=>E.start(missed.map(({j,kind})=>({j,kind}))))
})

},'مركز الاختبارات')
})();


// 039  بنك أسئلة بمفتاح من إعداد الطالب
// 039  بنك أسئلة بمفتاح من إعداد الطالب
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('بنك أسئلة بمفتاح من إعداد الطالب',p=>{

let pool=read('myQuestions',[]),q=area(p,'نص السؤال'),a=area(p,'الإجابة الصحيحة'),d=area(p,'اختيار بديل'),why=area(p,'سبب الإجابة')
let msg=el('small',p)
btn(p,'حفظ في بنك هذا الدرس',()=>{
 let values=[q,a,d,why].map(x=>x.value.trim());if(values.some(v=>!v)||values[1]===values[2]){msg.textContent='أكمل البيانات واجعل الاختيارين مختلفين.';return}
 pool.push([i,...values]);put('myQuestions',pool);paint()
})
for(let [z,[j,title,correct,alt,reason]] of pool.entries()){
 const r=el('details',p);el('summary',r,D[j][2]+' • '+title)
 for(let x of E.shuffle([correct,alt]))btn(r,x,()=>msg2.textContent=(x===correct?'صحيح • ':'راجع • ')+reason)
 let msg2=el('p',r)
 btn(r,'حذف السؤال',()=>{if(confirm('حذف هذا السؤال؟')){pool.splice(z,1);put('myQuestions',pool);paint()}})
}

},'مركز الاختبارات')
})();


// 040  تحدي تحويل البادئات العلمية
// 040  تحدي تحويل البادئات العلمية
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const E=F.exam;
tool('تحدي تحويل البادئات العلمية',p=>{

const prefixes=[['n',-9],['µ',-6],['m',-3],['',0],['k',3],['M',6],['G',9]],box=el('div',p)
let streak=0
function round(){box.replaceChildren()
let [[x,u],[y,v]]=E.shuffle(prefixes),a=1+Math.floor(Math.random()*90),unit=pick(['A','V','F','Ω','Hz']),expected=a*10**(u-v)
el('p',box,'إجابات صحيحة متواصلة • '+streak)
el('code',box,a+' '+x+unit+' = ? '+y+unit)
let answer=key(box,'text','النتيجة، يقبل 2e-3 مثلًا'),feedback=el('p',box)
const b=btn(box,'صحّح',()=>{if(!answer.value.trim())return;const ok=Math.abs(E.value(answer.value)-expected)<expected*1e-6;streak=ok?streak+1:0;feedback.textContent=(ok?'صحيح ✓ ':'راجع البادئتين. ')+'اضرب في 10 أس ('+(u-v)+') للحصول على '+Number(expected.toPrecision(6));b.disabled=true;btn(box,'تحدّي جديد',round)})
}round()

},'مركز الاختبارات')
})();


// 041  أنشئ بطاقات للدرس
// 041  أنشئ بطاقات للدرس
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards={all:read('myCards',[]),save:()=>put('myCards',C.all),create(j,a,b){a=a.trim();b=b.trim();if(!a||!b||C.all.some(x=>x.j===j&&x.a===a))return false;C.all.push({j,a,b,created:Date.now()});C.save();return true}}
tool('أنشئ بطاقات للدرس',p=>{

const deck=C.all.filter(x=>x.j===i)
el('h2',p,D[i][2]);let front=area(p,'وجه البطاقة'),back=area(p,'الإجابة'),status=el('p',p)
btn(p,'أضف البطاقة',()=>{if(!C.create(i,front.value,back.value)){status.textContent='أدخل نصين وتأكد أن السؤال جديد.';return}paint()})
el('p',p,deck.length+' بطاقة لهذا الدرس')
for(let x of deck){let details=el('details',p);el('summary',details,x.a);el('p',details,x.b)
btn(details,'تعديل',()=>{details.replaceChildren();const a=area(details,'السؤال',x.a),b=area(details,'الجواب',x.b);btn(details,'حفظ',()=>{if(!a.value.trim()||!b.value.trim())return;x.a=a.value.trim();x.b=b.value.trim();C.save();paint()})})
btn(details,'حذف',()=>{if(confirm('حذف البطاقة؟')){C.all.splice(C.all.indexOf(x),1);C.save();paint()}})}

},'بطاقات الاسترجاع')
})();


// 042  أنشئ حزمة من المنهج
// 042  أنشئ حزمة من المنهج
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;
tool('أنشئ حزمة من المنهج',p=>{

let chapter=choose(p,'الفصل',[...arCh,'المنهج كله'],k),type=choose(p,'محتوى البطاقة',['قانون الدرس','مصطلحات','السؤال وتفسيره','المسألة وطريقة حلها'])
btn(p,'أنشئ البطاقات',()=>{let count=0
for(let j of all.filter(z=>+chapter.value===8||group(z)==chapter.value)){let r=D[j],v=[['قانون '+r[2],r[4]],[r[1],r[2]],[r[6],r[7]+' • '+r[9]],[r[11],r[14]]][type.value]
if(C.create(j,...v))count++}
msg.textContent='تمت إضافة '+count+' بطاقة مع تجاهل المكرر.'})
const msg=el('p',p)

},'بطاقات الاسترجاع')
})();


// 043  جلسة استرجاع مع إعادة الصعب
// 043  جلسة استرجاع مع إعادة الصعب
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;C.rating=[]
C.study=(p,cards,reverse=false)=>{let seen=0,wrong=0
 function next(){p.replaceChildren()
 if(!cards.length){el('p',p,seen?'أنهيت الجلسة بعد '+seen+' محاولات، أعدت '+wrong+' بطاقات.':'لا بطاقات مطابقة. أضف بطاقات أولًا.');btn(p,'عودة',paint);return}
 const x=cards.shift();el('small',p,D[x.j][2]+' • متبقي '+(cards.length+1));el('h2',p,reverse?x.b:x.a).dir='auto'
 const reveal=btn(p,'كشف الجواب',()=>{reveal.remove();el('p',p,reverse?x.a:x.b).dir='auto'
 for(let [pass,label] of [[true,'تذكرت'],[false,'أعدها في النهاية']])btn(p,label,()=>{seen++;x.tries=(x.tries||0)+1;if(!pass){wrong++;x.misses=(x.misses||0)+1;cards.push(x)}
 C.rating.forEach(f=>f(x,pass));C.save();next()})})
 }next()
}
tool('جلسة استرجاع مع إعادة الصعب',p=>{

const chapter=choose(p,'المجموعة',['كل البطاقات',...arCh])
btn(p,'ابدأ',()=>C.study(p,F.exam.shuffle(C.all.filter(x=>!+chapter.value||group(x.j)===+chapter.value-1))))

},'بطاقات الاسترجاع')
})();


// 044  صناديق لايتنر للمراجعة
// 044  صناديق لايتنر للمراجعة
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;C.rating.push((x,pass)=>{x.box=pass?Math.min(5,(x.box||0)+1):0;x.due=pass?Date.now()+86400000*[0,1,3,7,14,30][x.box]:Date.now()})
tool('صناديق لايتنر للمراجعة',p=>{

const due=C.all.filter(x=>!x.due||x.due<=Date.now())
el('p',p,'تذكّر الإجابة ينقل البطاقة إلى موعد أبعد، والخطأ يعيدها إلى البداية. تُراجع البطاقة الجديدة اليوم.')
table(p,['الموعد بعد النجاح','بطاقات منتظرة'],[1,3,7,14,30].map((n,z)=>[n+' يوم',C.all.filter(x=>x.box===z+1&&x.due>Date.now()).length]))
btn(p,'راجع المستحق الآن • '+due.length,()=>C.study(p,F.exam.shuffle(due))).disabled=!due.length

},'بطاقات الاسترجاع')
})();


// 045  إنشاء بطاقات من الملاحظات
// 045  إنشاء بطاقات من الملاحظات
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;
tool('إنشاء بطاقات من الملاحظات',p=>{

const note=F.notes[i]||'',a=area(p,'حدّد الجزء المطلوب إخفاؤه',note)
const msg=el('p',p,'حدّد كلمة أو عبارة من نص الملاحظة.')
btn(p,'إخفاء المحدد وصنع بطاقة',()=>{const u=a.selectionStart,v=a.selectionEnd
if(u===v||!a.value.slice(u,v).trim()){msg.textContent='حدّد الإجابة أولًا.';return}
msg.textContent=C.create(i,a.value.slice(0,u)+' […] '+a.value.slice(v),a.value.slice(u,v))?'أضيفت البطاقة':'البطاقة موجودة بالفعل'})

},'بطاقات الاسترجاع')
})();


// 046  مراجعة عكسية للجواب
// 046  مراجعة عكسية للجواب
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;
tool('مراجعة عكسية للجواب',p=>{

el('p',p,'سترى الوجه الخلفي. حاول استرجاع السؤال أو المصطلح.')
const count=key(p,'number','الحد الأعلى للبطاقات',10);count.min=1;count.required=true
btn(p,'ابدأ بالعكس',()=>{if(count.reportValidity())C.study(p,F.exam.shuffle(C.all).slice(0,+count.value),true)})

},'بطاقات الاسترجاع')
})();


// 047  لعبة وصل الأزواج
// 047  لعبة وصل الأزواج
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;
tool('لعبة وصل الأزواج',p=>{

let pairs=[],left,right
for(let x of F.exam.shuffle(C.all))if(pairs.length<5&&!pairs.some(q=>q.a===x.a||q.b===x.b))pairs.push(x)
if(pairs.length<2){el('p',p,'أضف بطاقتين مختلفتين أو أكثر.');return}
el('p',p,'اختر من الجانبين حتى تصل كل سؤال بإجابته.')
let area=el('div',p);area.style.cssText='display:grid;grid-template-columns:1fr 1fr'
let score=0,tries=0,msg=el('p',p),selected=[]
for(let side of ['a','b']){let column=el('div',area);column.style.minWidth=0
for(let pair of F.exam.shuffle(pairs)){const b=btn(column,pair[side],()=>{selected[side]?.b.classList.remove('on');selected[side]={pair,b};b.classList.add('on')
if(selected.a&&selected.b){let ok=selected.a.pair===selected.b.pair;tries++;if(ok)score++
for(let s of ['a','b']){selected[s].b.disabled=ok;selected[s].b.classList.remove('on')}selected=[]
msg.textContent=(ok?'صحيح':'جرّب من جديد')+' • '+score+' / '+pairs.length+' • '+tries+' محاولة'}});b.style.maxWidth='95%'}}
btn(p,'اخلط من جديد',paint)

},'بطاقات الاسترجاع')
})();


// 048  إحصاءات أداء البطاقات
// 048  إحصاءات أداء البطاقات
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;
tool('إحصاءات أداء البطاقات',p=>{

const visited=C.all.filter(x=>x.tries)
el('p',p,'راجعت '+visited.length+' من '+C.all.length+' بطاقات، الأصعب أولًا.')
const rank=visited.sort((a,b)=>(b.misses||0)/b.tries-(a.misses||0)/a.tries)
table(p,['الوجه','المحاولات','التعثر'],rank.map(x=>[x.a.slice(0,45),x.tries,(100*(x.misses||0)/x.tries).toFixed(1)+'%']))
btn(p,'تدريب أكثر خمس بطاقات تعثرًا',()=>C.study(p,rank.filter(x=>x.misses).slice(0,5))).disabled=!rank.some(x=>x.misses)

},'بطاقات الاسترجاع')
})();


// 049  نقل حزم البطاقات بين الأجهزة
// 049  نقل حزم البطاقات بين الأجهزة
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;
tool('نقل حزم البطاقات بين الأجهزة',p=>{

btn(p,'تنزيل البطاقات دون نتائج الإجابات',()=>download('deck.json',JSON.stringify(C.all.map(({j,a,b})=>({j,a,b}))), 'application/json'))
const input=key(p,'file','استيراد حزمة JSON');input.accept='.json'
const msg=el('p',p)
input.onchange=async()=>{try{let f=input.files[0];if(!f||f.size>1e6)throw 0
let batch=JSON.parse(await f.text());if(!Array.isArray(batch)||batch.length>500||!batch.every(x=>all.includes(x.j)&&[x.a,x.b].every(v=>typeof v==='string'&&v.trim()&&v.length<=5000)))throw 0
let n=batch.reduce((a,x)=>a+Number(C.create(x.j,x.a,x.b)),0);msg.textContent='دمجنا '+n+' بطاقة جديدة.'}catch{msg.textContent='ملف غير صالح أو أكبر من 1 ميجابايت. الحد 500 بطاقة.'}}

},'بطاقات الاسترجاع')
})();


// 050  توليد بطاقات من أخطائي
// 050  توليد بطاقات من أخطائي
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const C=F.cards;
tool('توليد بطاقات من أخطائي',p=>{

const pool=F.exam.unresolved()
el('p',p,'حوّل الأخطاء غير المصححة إلى أسئلة بإجابات مشروحة.')
const check=pool.map(x=>{const b=key(p,'checkbox',F.exam.format[x.kind].q(D[x.j]));b.checked=true;return b})
btn(p,'أنشئ البطاقات المحددة',()=>{let n=0;pool.forEach((x,z)=>{const cfg=F.exam.format[x.kind],r=D[x.j];if(check[z].checked&&C.create(x.j,cfg.q(r),cfg.solution(r)+' • '+cfg.why(r)))n++});msg.textContent='بطاقات جديدة • '+n}).disabled=!pool.length
const msg=el('p',p)

},'بطاقات الاسترجاع')
})();


// 051  سجل دائم للقياسات
// 051  سجل دائم للقياسات
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook={entries:read('labBook',[]),save:()=>put('labBook',L.entries),label:x=>labs[x.lab][0]+' • '+x.values.map((v,j)=>labs[x.lab][j+2][0]+' '+v).join(' / ')}
L.snapshot=()=>({lab:labId,when:Date.now(),values:[+$('r0').value,+$('r1').value],result:$('result').textContent})
$('record').addEventListener('click',()=>{L.entries.unshift(L.snapshot());L.entries.splice(200);L.save()})

tool('سجل دائم للقياسات',p=>{

el('p',p,'زر تسجيل القياس في المعمل يحفظ آخر 200 قراءة من التجارب الست عشرة.')
btn(p,'سجّل الإعداد الحالي',()=>{$('record').click();paint()})
const filter=choose(p,'التجربة',['كل التجارب',...labs.map(x=>x[0])])
const box=el('div',p)
filter.onchange=()=>{box.replaceChildren();for(let x of L.entries.filter(x=>!+filter.value||x.lab===+filter.value-1)){
 const d=el('details',box);el('summary',d,L.label(x));el('p',d,x.result)
 el('small',d,new Date(x.when).toLocaleString('ar-EG'))
 btn(d,'حذف القراءة',()=>{L.entries.splice(L.entries.indexOf(x),1);L.save();filter.onchange()})
}}
filter.onchange()

},'كراسة المعمل')
})();


// 052  إعادة بناء تجربة محفوظة
// 052  إعادة بناء تجربة محفوظة
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;
tool('إعادة بناء تجربة محفوظة',p=>{

if(!L.entries.length){el('p',p,'سجّل قراءة أولًا.');return}
const q=choose(p,'أعد الإعدادات',L.entries.map(L.label))
btn(p,'تشغيل بنفس القيم',()=>{const x=L.entries[q.value];labId=x.lab;setup();x.values.forEach((v,z)=>$('r'+z).value=v);draw();$('stage').scrollIntoView()})

},'كراسة المعمل')
})();


// 053  المقارنة بين قياسين
// 053  المقارنة بين قياسين
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;
tool('المقارنة بين قياسين',p=>{

const entries=L.entries,types=labs.map((_,j)=>j).filter(j=>entries.filter(x=>x.lab===j).length>=2)
if(!types.length){el('p',p,'تحتاج قراءتين لنفس المعمل.');return}
const q=choose(p,'المعمل',types.map(j=>labs[j][0])),box=el('div',p)
q.onchange=()=>{box.replaceChildren();let z=types[q.value],rows=entries.filter(x=>x.lab===z),options=rows.map(L.label)
let a=choose(box,'الأولى',options,1),b=choose(box,'الثانية',options),out=el('div',box)
a.onchange=b.onchange=()=>{out.replaceChildren();let x=rows[a.value],y=rows[b.value]
table(out,['المتغير','الأول','الثاني','التغير'],[0,1].map(j=>[labs[z][j+2][0],x.values[j],y.values[j],y.values[j]-x.values[j]]))
el('p',out,x.result+' → '+y.result).dir='ltr'
el('p',out,['نفس الإعدادات.','غيّرت عاملًا واحدًا فلا تخلط أثره بعامل آخر.','غيّرت العاملين. ثبّت أحدهما لدراسة الآخر.'][x.values.filter((v,j)=>v!==y.values[j]).length])};a.onchange()};q.onchange()

},'كراسة المعمل')
})();


// 054  تقرير تجربة بفرضية واستنتاج
// 054  تقرير تجربة بفرضية واستنتاج
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;
tool('تقرير تجربة بفرضية واستنتاج',p=>{

if(!L.entries.length){el('p',p,'سجّل قراءة للبدء.');return}
const types=[...new Set(L.entries.map(x=>x.lab))],q=choose(p,'التجربة',types.map(j=>labs[j][0])),box=el('div',p)
q.onchange=()=>{box.replaceChildren();const j=types[q.value],key='report-'+j,old=read(key,[]),fields=['الفرضية','ما غيّرته وما ثبّتّه','الاستنتاج','حدود النموذج'].map((s,z)=>area(box,s,old[z]||''));box.oninput=()=>put(key,fields.map(a=>a.value))
btn(box,'تنزيل التقرير',()=>download('lab-report.txt','\uFEFF'+[labs[j][0],labs[j][1],...fields.map(x=>x.placeholder+'\n'+x.value),...L.entries.filter(x=>x.lab===j).map(x=>L.label(x)+' → '+x.result)].join('\n\n')))
};q.onchange()

},'كراسة المعمل')
})();


// 055  رسم منحنى القياسات العملية
// 055  رسم منحنى القياسات العملية
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;L.overlays=[]
L.data=()=>{let lines=read('series',{raw:''}).raw.trim().split(/\n/).filter(x=>x.trim());if(lines.length>500)return []
let rows=lines.map(x=>x.trim().split(/[\s,،]+/).map(F.exam.value));return rows.every(a=>a.length===2&&a.every(Number.isFinite))?rows:[]}
tool('رسم منحنى القياسات العملية',p=>{

const meta=read('series',{x:'I (A)',y:'V (V)',raw:'1 3\n2 6\n3 9'})
const x=key(p,'text','اسم المحور الأفقي',meta.x),y=key(p,'text','اسم المحور الرأسي',meta.y),a=area(p,'كل سطر زوج x y',meta.raw);a.dir='ltr'
const out=el('div',p)
function run(){let v={x:x.value,y:y.value,raw:a.value};put('series',v);out.replaceChildren()
let data=L.data()
if(data.length<2){el('p',out,'اكتب سطرين على الأقل، في كل سطر رقمان بينهما مسافة. الحد 500 نقطة.');return}
const canvas=el('canvas',out);canvas.width=700;canvas.height=360;canvas.style.width='100%'
const c=canvas.getContext('2d'),xs=data.map(a=>a[0]),ys=data.map(a=>a[1]),xl=Math.min(...xs),xh=Math.max(...xs),yl=Math.min(...ys),yh=Math.max(...ys)
const xp=x=>85+550*(xh===xl?.5:(x-xl)/(xh-xl)),yp=y=>290-245*(yh===yl?.5:(y-yl)/(yh-yl))
c.strokeStyle='#6eacc5';c.lineWidth=2;c.beginPath();c.moveTo(80,30);c.lineTo(80,300);c.lineTo(650,300);c.stroke();c.fillStyle='#ffcd67'
for(let [x,y] of data){c.beginPath();c.arc(xp(x),yp(y),6,0,2*Math.PI);c.fill()}
c.fillStyle='white';c.font='18px sans-serif';c.textAlign='center';c.fillText(v.x,350,336);c.fillText(v.y,90,23)
for(let i of new Set([xl,xh]))c.fillText(i,xp(i),320)
for(let i of new Set([yl,yh]))c.fillText(i,42,yp(i),68)
for(let f of L.overlays)f(c,data,xp,yp)
}
x.oninput=y.oninput=a.oninput=run;run()

},'كراسة المعمل')
})();


// 056  خط أفضل توافق والميل
// 056  خط أفضل توافق والميل
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;L.fit=data=>{let n=data.length;if(n<2)return null
let x=data.reduce((s,v)=>s+v[0],0)/n,y=data.reduce((s,v)=>s+v[1],0)/n
let xx=0,yy=0,xy=0;for(let [a,b] of data){xx+=(a-x)**2;yy+=(b-y)**2;xy+=(a-x)*(b-y)}if(!xx)return null
return {m:xy/xx,b:y-xy*x/xx,r:yy?xy**2/(xx*yy):null}}
L.overlays.push((c,data,xp,yp)=>{const f=L.fit(data);if(!f)return;let vals=data.map(x=>x[0]);c.strokeStyle='#61eccc';c.beginPath();for(let x of [Math.min(...vals),Math.max(...vals)])c.lineTo(xp(x),yp(x*f.m+f.b));c.stroke()})
tool('خط أفضل توافق والميل',p=>{

const f=L.fit(L.data())
if(!f){el('p',p,'أدخل قياسات لها قيم أفقية مختلفة في أداة الرسم.');btn(p,'القياسات',()=>open('رسم منحنى القياسات العملية'));return}
el('code',p,'y = '+Number(f.m.toPrecision(6))+'x '+(f.b<0?'−':'+')+' '+Number(Math.abs(f.b).toPrecision(6)))
el('p',p,'معامل التحديد R² • '+(f.r===null?'غير معرّف للقيم الثابتة':f.r.toFixed(4)))
btn(p,'اعرض المستقيم فوق البيانات',()=>open('رسم منحنى القياسات العملية'))
const x=key(p,'number','توقع عند x',0),out=el('output',p);x.oninput=()=>out.textContent=x.value?'y ≈ '+Number((f.m*x.valueAsNumber+f.b).toPrecision(6)):'—';x.oninput()

},'كراسة المعمل')
})();


// 057  دقة تكرار القياس
// 057  دقة تكرار القياس
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;
tool('دقة تكرار القياس',p=>{

const a=area(p,'قيم القياس مفصولة بمسافة','2.0 2.1 1.9 2.0'),out=el('div',p)
a.oninput=()=>{out.replaceChildren();const series=a.value.trim().split(/\s+/).map(F.exam.value),n=series.length;if(n<2||n>1000||!series.every(Number.isFinite)){el('p',out,'أدخل بين 2 و1000 قراءة.');return}
const mean=series.reduce((s,x)=>s+x,0)/n,sd=Math.sqrt(series.reduce((s,x)=>s+(x-mean)**2,0)/(n-1))
table(out,['عدد القراءات','المتوسط','الانحراف المعياري للعينة','الخطأ المعياري للمتوسط'],[[n,...[mean,sd,sd/Math.sqrt(n)].map(v=>Number(v.toPrecision(5)))]])};a.oninput()

},'كراسة المعمل')
})();


// 058  تحليل خطأ القياس وحدود القبول
// 058  تحليل خطأ القياس وحدود القبول
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;
tool('تحليل خطأ القياس وحدود القبول',p=>{

const m=key(p,'number','القياس',9.9),r=key(p,'number','القيمة المرجعية',10),lim=key(p,'number','حد القبول بالمئة',2),out=el('p',p)
function run(){let [a,b,c]=[m,r,lim].map(x=>x.valueAsNumber);if(![a,b,c].every(Number.isFinite)||c<0){out.textContent='راجع القيم';return}
let e=Math.abs(a-b),pct=e*100/Math.abs(b)
out.textContent='الخطأ المطلق '+Number(e.toPrecision(5))+(b?' • النسبي '+Number(pct.toPrecision(5))+'% • '+(pct<=c+1e-10?'ضمن الحد':'خارج الحد'):' • الخطأ النسبي غير معرّف عند مرجع صفري')}
m.oninput=r.oninput=lim.oninput=run;run()

},'كراسة المعمل')
})();


// 059  التقاط لقطة المعمل مع إعداداتها
// 059  التقاط لقطة المعمل مع إعداداتها
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;
tool('التقاط لقطة المعمل مع إعداداتها',p=>{

el('p',p,'يُضاف اسم التجربة والإعدادات والنتيجة لصورة المعمل الحالية.')
btn(p,'تنزيل PNG',()=>{const x=L.snapshot(),src=$('cv'),c=el('canvas');c.width=src.width;c.height=src.height+150;let g=c.getContext('2d');g.fillStyle='#091723';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0);g.textAlign='center';g.font='21px sans-serif';g.fillStyle='white';g.fillText(L.label(x),c.width/2,c.height+45,c.width-40);g.fillStyle='#ffd093';g.direction='ltr';g.fillText(x.result,c.width/2,c.height+100,c.width-40)
const a=el('a');a.download='lab-'+labId+'.png';a.href=c.toDataURL();a.click()})

},'كراسة المعمل')
})();


// 060  نقل قياسات الدائرة إلى الرسم البياني
// 060  نقل قياسات الدائرة إلى الرسم البياني
;(()=>{
const {el,btn,read,put,tool,open,all,jump,key,list,area,choose,table,paint,day,download}=F
const L=F.labbook;
tool('نقل قياسات الدائرة إلى الرسم البياني',p=>{

const readings=L.entries.filter(x=>x.lab===0),groups=[...new Set(readings.map(x=>x.values[1]))]
el('p',p,'لدراسة قانون أوم سجّل في تجربة الدائرة المغلقة قراءتين عند جهدين مختلفين وبنفس المقاومة. في رسم الجهد مقابل التيار يمثّل الميل المقاومة.')
btn(p,'انتقل لتجربة الدائرة',()=>{labId=0;setup();$('stage').scrollIntoView()})
for(let r of groups){const set=readings.filter(x=>x.values[1]===r),xs=[...new Set(set.map(x=>x.values[0]))]
btn(p,'ارسم عند '+r+' Ω • '+xs.length+' قراءات',()=>{if(read('series',null)&&!confirm('استبدال نقاط الرسم الحالية بقراءات الدائرة؟'))return
put('series',{x:'I (A)',y:'V (V)',raw:xs.sort((a,b)=>a-b).map(v=>[v/r,v].join(' ')).join('\n')});open('رسم منحنى القياسات العملية')}).disabled=xs.length<2}

},'كراسة المعمل')
})();


// 061  مطابقة الحمل بالمصدر
F.experiments=[];
;F.labSeries=(n,title,objective,fields,model)=>{
 F.experiments.push({n,title,objective,fields,chapter:Math.floor((n-61)/5)})
 const groups=['الكهرباء','المغناطيسية','الحث','المتردد','الازدواجية','الأطياف','الليزر','الإلكترونيات']
 F.tool(title,p=>{
  const {el,btn}=F
  const fmt=x=>Math.abs(x)<1e-12?'0':Number(x.toPrecision(4)).toString()
  el('h2',p,title);el('p',p,objective)
  const knobs=fields.map(([s,min,max,v,step=1])=>{
    let lab=el('label',p),title=el('span',lab,s),val=el('bdi',lab),r=el('input',lab)
    Object.assign(r,{type:'range',min,max,step,value:v});r.dir='ltr';r.style.width='100%';r.setAttribute('aria-label',s)
    r.oninput=draw;return [r,val]
  })
  const chart=el('canvas',p);chart.dir='ltr';chart.width=760;chart.height=410;chart.setAttribute("role","img");chart.style.cssText='width:100%;height:auto;display:block;cursor:crosshair;touch-action:pan-y'
  const colors=['#5ce1c3','#ffbe66','#cc9bff','#a3c2ff']
  const legend=el('div',p,'','row'),marker=el('input',p)
  Object.assign(marker,{type:'range',min:0,max:200,value:100});marker.dir='ltr';marker.style.width='100%';marker.oninput=draw
  chart.onpointerdown=ev=>{const b=chart.getBoundingClientRect();if(!b.width)return;marker.value=(760*(ev.clientX-b.left)/b.width-109)/621*200;draw()}
  const point=el('output',p);point.dir='ltr';point.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:1rem'
  const notes=el('p',p),actions=el('div',p,'','row'),log=el('div',p,'','list')
  const key='labReadings-'+n
  const saved=F.read(key,[])
  let history=Array.isArray(saved)?saved:[]
  const status=el('small',p)
  status.setAttribute('role','status')
  function showReadings(){
   log.replaceChildren()
   for(const item of history){
    const entry=el('div',log)
    el('small',entry,item.settings)
    el('p',entry,item.result).dir='ltr'
    btn(entry,'استرجاع الضبط',()=>{
     knobs.forEach(([r],j)=>r.value=item.values[j]);marker.value=item.marker;draw()
     status.textContent='تم استرجاع القيم وموضع المؤشر'
    })
    btn(entry,'حذف',()=>{history=history.filter(x=>x!==item);F.put(key,history);showReadings()})
   }
   status.textContent=history.length?'القراءات المحفوظة على الجهاز • '+history.length+' / 30':''
  }
  btn(actions,'قارن بهذه القراءة',()=>{
   if(history.length>=30){status.textContent='احذف قراءة قبل إضافة أخرى. الحد 30 لكل تجربة.';return}
   history.unshift({values:knobs.map(([r])=>r.value),marker:marker.value,settings:knobs.map(([r],j)=>fields[j][0]+' = '+r.value).join(' • '),result:point.textContent})
   F.put(key,history);showReadings()
  })
  btn(actions,'إرجاع القيم',()=>{knobs.forEach(([r],j)=>r.value=fields[j][3]);marker.value=100;draw()})
  btn(actions,'العودة لتجارب الفصل',()=>{F.ui.open=false;$('chapterLabs').open=true;$('chapterLabs').scrollIntoView()})
  showReadings()
  function draw(){
   const args=knobs.map(([r,v])=>{v.textContent=r.value;return +r.value})
   const {x,y,lo=0,hi,curves,msg}=model(...args)
   const a=chart.getContext('2d'),L=109,W=621,T=48,H=295
   let raw=curves.map(([s,f])=>Array.from({length:601},(_,i)=>f(lo+i*(hi-lo)/600)))
   let low=Math.min(0,...raw.flat()),high=Math.max(0,...raw.flat());if(high===low)high=1
   const ypx=v=>T+H-H*(v-low)/(high-low)
   a.fillStyle='#081827';a.fillRect(0,0,760,410);a.font='21px sans-serif'
   function line(x1,y1,x2,y2,color='#34485a'){a.beginPath();a.lineWidth=1.5;a.moveTo(x1,y1);a.lineTo(x2,y2);a.strokeStyle=color;a.stroke()}
   a.fillStyle='#d8ebff';a.textAlign='left';a.fillText(y,L,29);a.textAlign='right';a.fillText(x,L+W,402)
   for(let i=0;i<=4;i++){
    const xx=L+W*i/4,yy=T+H*i/4
    line(L,yy,L+W,yy);line(xx,T,xx,T+H)
    a.textAlign='right';a.fillText(fmt(high+(low-high)*i/4),L-8,yy+7,L-12)
    a.textAlign='center';a.fillText(fmt(lo+(hi-lo)*i/4),xx,371,95)
   }
   line(L,ypx(0),L+W,ypx(0),'#778da3')
   legend.replaceChildren()
   let u=marker.value/200,probe=lo+(hi-lo)*u,px=L+W*u
   line(px,T,px,T+H,'white');let txt=[x+' = '+fmt(probe)]
   curves.forEach(([name,f],j)=>{
    const c=colors[j];el('bdi',legend,'● '+name).style.color=c
    a.strokeStyle=c;a.lineWidth=4;a.beginPath()
    raw[j].forEach((v,i)=>a.lineTo(L+W*i/600,ypx(v)));a.stroke()
    const sample=f(probe);a.beginPath();a.arc(px,ypx(sample),6,0,2*Math.PI);a.fillStyle=c;a.fill()
    txt.push(name+' = '+fmt(sample))
   })
   chart.setAttribute('aria-label',y+' / '+x);marker.setAttribute('aria-label',x)
   notes.textContent=msg;point.textContent=txt.join('   •   ')
  }
  draw()
 },'استقصاء • '+groups[Math.floor((n-61)/5)])
}
;F.labSeries(61,"مطابقة الحمل بالمصدر",
"حدّد بالمؤشر قيمة الحمل التي تعطي أعلى قدرة خارجية، وقارنها بنقطة أقل فقد داخلي.",
[["القوة الدافعة V",2,24,12],["المقاومة الداخلية Ω",1,10,3]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const sq=u=>(a/(u+b))**2;
 return {x:"R (Ω)",y:"P (W)",lo:0,hi:5*b,curves:[["Load",u=>u*sq(u)],["Loss",u=>b*sq(u)]],
 msg:`تبلغ قدرة الحمل ${fmt(a*a/(4*b))} واط عندما R = ${b} Ω. عندها يتساوى الفقد مع قدرة الحمل، والكفاءة 50%. زيادة المقاومة بعدها ترفع الكفاءة وتقلل القدرة.`}
})


// 062  شدّ سلك مع ثبات الحجم
;F.labSeries(62,"شدّ سلك مع ثبات الحجم",
"قارن سلكًا مطوّلًا بالسحب بسلك أطول له نفس مساحة المقطع الأصلية. المحور الأفقي نسبة الطول الجديد للأصلي.",
[["الطول الأصلي m",1,10,2],["المساحة الأصلية mm²",0.1,2,0.5,0.1],["المقاومية nΩ·m",10,100,17]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const r=c*a/b/1000;
 return {x:"L / L0",y:"R (Ω)",lo:1,hi:5,curves:[["Drawn",u=>r*u*u],["Same area",u=>r*u]],
 msg:`المقاومة الأصلية ${fmt(r)} أوم. عند سحب السلك لضعف طوله ينصف المقطع فتصير المقاومة أربعة أمثالها، بينما مضاعفة طول سلك بنفس المقطع تضاعف المقاومة فقط.`}
})


// 063  جسر قياس المقاومة المجهولة
;F.labSeries(63,"جسر قياس المقاومة المجهولة",
"اضبط المقاومة المتغيرة من المؤشر حتى يتساوى جهدا النقطتين الوسطيتين. الجسر مكوّن من فرعين متوازيين على مصدر 10 فولت وفولتميتر مثالي بين النقطتين.",
[["أعلى اليسار Ω",10,100,50],["أسفل اليسار Ω",10,100,40],["أعلى اليمين Ω",10,100,75]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const l=10*b/(a+b),r=u=>10*u/(u+c);
 return {x:"Bottom right (Ω)",y:"Voltage (V)",lo:0,hi:2*b*c/a,curves:[["Left",u=>l],["Right",u=>r(u)],["Difference",u=>l-r(u)]],
 msg:`شرط الاتزان هو تساوي نسب المقاومات، فتكون المقاومة المتغيرة ${fmt(b*c/a)} أوم. تغيير إشارة الفرق يعني عبور نقطة الاتزان.`}
})


// 064  تقسيم الجهد تحت الحمل
;F.labSeries(64,"تقسيم الجهد تحت الحمل",
"توقع أثر توصيل جهاز على التوازي مع المقاومة السفلية لمقسم جهد. جرّب مضاعفة مقاومة الجهاز من المحور الأفقي.",
[["المصدر V",1,24,12],["المقاومة العلوية kΩ",1,20,10],["السفلية kΩ",1,20,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const q=u=>u*c/(u+c);
 return {x:"Load (kΩ)",y:"Output (V)",lo:0,hi:20*c,curves:[["Open circuit",u=>a*c/(b+c)],["Loaded",u=>a*q(u)/(b+q(u))]],
 msg:`جهد الخرج بلا جهاز ${fmt(a*c/(b+c))} فولت. كلما زادت مقاومة الجهاز قل تأثيره لأن تيار الفرع الإضافي يصغر.`}
})


// 065  توصيل خلايا متطابقة
;F.labSeries(65,"توصيل خلايا متطابقة",
"ابن مجموعات متماثلة من الخلايا. قارن جهدًا أعلى بمقاومة داخلية أقل عبر تغيير الحمل. كل فرع يحتوي خلايا على التوالي.",
[["عدد الخلايا في الفرع",1,6,3],["عدد الفروع المتوازية",1,6,2],["مقاومة الخلية Ω",0.2,2,1,0.2]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const n=a*b;
 return {x:"Load (Ω)",y:"I (A)",lo:0.1,hi:20,curves:[["Mixed",u=>1.5*a/(u+a*c/b)],["All series",u=>1.5*n/(u+n*c)],["All parallel",u=>1.5/(u+c/n)]],
 msg:`المجموع ${n} خلايا، كل منها 1.5 فولت. تكوينك يكافئ مصدرًا قوته ${fmt(1.5*a)} فولت ومقاومته ${fmt(a*c/b)} أوم. لاحظ تقاطع التوالي والتوازي عند حمل يساوي مقاومة الخلية، إن كان عددها أكبر من واحد.`}
})


// 066  تعيين نقطة انعدام المجال
;F.labSeries(66,"تعيين نقطة انعدام المجال",
"حرك المؤشر بين سلكين طويلين، اتجاه التيار الموجب خارج الشاشة. اعكس تيار السلك الثاني ولاحظ أين يمكن أن ينعدم المجال.",
[["تيار اليسار A",1,10,4],["تيار اليمين A",-10,10,4],["المسافة cm",10,50,30]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const p=u=>20*a/u,q=u=>-20*b/(c-u);
 return {x:"Position (cm)",y:"B signed (µT)",lo:1,hi:c-1,curves:[["Left",u=>p(u)],["Right",u=>q(u)],["Total",u=>p(u)+q(u)]],
 msg:`${b>0?'المحصلة تنعدم على بعد '+fmt(a*c/(a+b))+' سم من اليسار.':b===0?'السلك الأيمن بلا تيار.':a===-b?'التياران متعاكسان ومتساويان فلا نقطة انعدام على مسافة محدودة.':'الإلغاء خارج الفترة ناحية التيار الأصغر مقدارًا، عند إحداثي '+fmt(a*c/(a+b))+' سم.'} الإشارة الموجبة لأعلى.`}
})


// 067  رسم مجال على محور ملف دائري
;F.labSeries(67,"رسم مجال على محور ملف دائري",
"قارن ملفين متحدي المركز ومختلفي نصف القطر، كل منحنى يمثل ملفًا يعمل منفردًا. أين يتفوق الملف الأكبر بعيدًا عن المركز؟",
[["نصف القطر الأول cm",1,10,3],["الثاني cm",1,10,7],["أمبير × لفة",10,300,100,10]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const g=(r,u)=>.02*pi*c*r*r/(r*r+u*u)**1.5;
 return {x:"Axis position (cm)",y:"B (mT)",lo:-20,hi:20,curves:[["Coil A",u=>g(a,u)],["Coil B",u=>g(b,u)]],
 msg:`عند المركز كثافتا المجال ${fmt(g(a,0))} و${fmt(g(b,0))} مللي تسلا. بعيدًا على المحور يعتمد المجال على مساحة الملف أيضًا. هذا امتداد لقانون المركز في الهواء.`}
})


// 068  تحليل ازدواج محرك بفرشتين
;F.labSeries(68,"تحليل ازدواج محرك بفرشتين",
"قارن الدوران بتيار ثابت مع محرك يقلب التيار كل نصف دورة. زاوية الصفر بين المجال والعمود على الملف في البداية.",
[["اللفات",10,100,50,10],["التيار A",1,10,2],["المجال mT",10,500,200,10]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const m=a*b*c*1e-5,t=u=>m*sin(pi*u/180);
 return {x:"Mechanical angle (°)",y:"Torque (N·m)",lo:0,hi:720,curves:[["Fixed current",u=>t(u)],["Commutated",u=>abs(t(u))]],
 msg:`المساحة 100 سم². متوسط العزم لتيار ثابت يساوي صفرًا على دورة كاملة، ومع عاكس مثالي يبلغ ${fmt(2*m/pi)} نيوتن متر. يظهر انعدام لحظي للعزم عند كل نصف دورة.`}
})


// 069  خطأ توصيل الأميتر
;F.labSeries(69,"خطأ توصيل الأميتر",
"قارن التيار الحقيقي مع قراءة جهازين مختلفين في مقاومتهما الداخلية. عند أي مقاومة خارجية يقل خطأ الجهاز الأول عن 5%؟",
[["مصدر مثالي V",1,12,6],["مقاومة الأميتر الأول Ω",0.1,2,0.5,0.1],["الثاني Ω",0.1,2,1,0.1]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 
 return {x:"Load (Ω)",y:"Current (A)",lo:1,hi:40,curves:[["Ideal",u=>a/u],["Meter A",u=>a/(u+b)],["Meter B",u=>a/(u+c)]],
 msg:`الخطأ النسبي يساوي مقاومة الجهاز مقسومة على مجموعها مع الحمل. يلزم حمل أكبر من ${fmt(19*b)} أوم للجهاز الأول و${fmt(19*c)} أوم للثاني.`}
})


// 070  معايرة تدريج الأوميتر
;F.labSeries(70,"معايرة تدريج الأوميتر",
"اختبر تأثير هبوط جهد البطارية دون إعادة ضبط الصفر. المحور الرأسي نسبة انحراف المؤشر من أقصى انحراف.",
[["مقاومة الجهاز kΩ",1,20,5],["البطارية المتبقية %",40,100,75,5]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 
 return {x:"Unknown (kΩ)",y:"Scale (%)",lo:0,hi:5*a,curves:[["Original",u=>100*a/(a+u)],["Weak",u=>b*a/(a+u)],["Recalibrated",u=>b*a/(a*b/100+u)]],
 msg:`المنحنى الثالث يفترض إمكانية تخفيض مقاومة الجهاز إلى ${fmt(a*b/100)} كيلو أوم لإرجاع الصفر. يعود الانحراف الكامل عند قصر الطرفين لكن نقطة نصف التدريج تتحرك مع المقاومة الداخلية.`}
})


// 071  مرور مغناطيس عبر ملف
;F.labSeries(71,"مرور مغناطيس عبر ملف",
"حرك المؤشر مع الزمن. يمر المغناطيس في مركز الملف عند صفر الزمن. أين ينقلب اتجاه الجهد؟",
[["عدد اللفات",10,200,100,10],["زمن العبور المميز ms",20,100,50,5],["فيض القمة لكل لفة mWb",1,10,4]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const v=(u,w)=>a*c*u*exp(-.5*(u/w)**2)/(w*w);
 return {x:"Time (ms)",y:"Induced emf (V)",lo:-300,hi:300,curves:[["Original",u=>v(u,b)],["Twice speed",u=>v(u,b/2)]],
 msg:`نموذج فيض جرسي. يصل الفيض لأقصاه في المركز بينما ينعدم معدل تغيره. أكبر جهد مقداره ${fmt(a*c/b*exp(-.5))} فولت، ومضاعفة السرعة تضاعفه وتقلل زمن النبضة.`}
})


// 072  التقاطعات في مولد جيبي
;F.labSeries(72,"التقاطعات في مولد جيبي",
"اعرض الفيض والجهد مقسومين على قمتيهما. تحدد زاوية البدء أول نقطة على كل منحنى. ابحث عن لحظات تغيّر إشارة الجهد.",
[["دورة في الدقيقة",600,3000,1500,300],["الزاوية الابتدائية °",0,180,0,15],["عدد اللفات",50,300,100,10]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const w=2*pi*a/60,z=u=>w*u/1000+b*pi/180;
 return {x:"Time (ms)",y:"Normalized",lo:0,hi:120000/a,curves:[["Flux",u=>cos(z(u))],["Voltage",u=>sin(z(u))]],
 msg:`القمة لكل لفة 2 مللي ويبر. قمة الجهد ${fmt(.002*w*c)} فولت. يعرض الرسم دورتين مع زوج واحد من الأقطاب. الجهد أقصى مقدارًا عند صفر الفيض.`}
})


// 073  نمو التيار واضمحلاله في ملف
;F.labSeries(73,"نمو التيار واضمحلاله في ملف",
"قارن غلق دائرة ملف ومقاومة بوصل الملف المشحون بمقاومة مماثلة بلا مصدر. عيّن نسبة التيار المتبقي بعد ثابت زمني واحد.",
[["الجهد V",1,24,12],["المحاثة mH",10,200,100,10],["مقاومة الحلقة Ω",1,40,10]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const tau=b/c,e=u=>exp(-u/tau);
 return {x:"Time (ms)",y:"Current (A)",lo:0,hi:5*b/c,curves:[["Growth",u=>a/c*(1-e(u))],["Decay",u=>a/c*e(u)]],
 msg:`الثابت الزمني ${fmt(tau)} مللي ثانية. عنده يصل النمو إلى 63.2% من التيار النهائي، وينخفض تيار التفريغ إلى 36.8%. لا يتغير تيار الملف لحظيًا.`}
})


// 074  اختبار كفاءة نقل الكهرباء
;F.labSeries(74,"اختبار كفاءة نقل الكهرباء",
"ثبّت قدرة الإرسال وغيّر جهد النقل على المحور الأفقي. قارن خطين مقاومين، مع محولات مثالية وحمل مقاوم.",
[["قدرة الإرسال kW",10,100,50,5],["مقاومة الخط الأول Ω",1,20,8],["الثاني Ω",1,20,15]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const eff=(r,u)=>100*(1-r*a/(1000*u*u));
 return {x:"Sending voltage (kV)",y:"Efficiency (%)",lo:1.5,hi:12,curves:[["Line A",u=>eff(b,u)],["Line B",u=>eff(c,u)]],
 msg:`عند مضاعفة جهد الإرسال ينخفض الفقد الحراري للربع. لتحقيق كفاءة 99% في الخط الأول تحتاج جهدًا لا يقل عن ${fmt(sqrt(b*a/10))} كيلو فولت.`}
})


// 075  فرملة قضيب بالحث
;F.labSeries(75,"فرملة قضيب بالحث",
"قضيب على قضيبين موصلين أفقيين داخل مجال منتظم عمودي. حرّكه بسرعة ابتدائية ثم اتركه. قارن حلقة مغلقة وأخرى مفتوحة بإهمال الاحتكاك والحث الذاتي.",
[["المجال T",0.1,1,0.5,0.1],["مقاومة الحلقة Ω",1,10,2],["كتلة القضيب g",5,50,20,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const tau=.001*c*b/(a*.5)**2;
 return {x:"Time (s)",y:"Speed (m/s)",lo:0,hi:5*tau,curves:[["Closed",u=>5*exp(-u/tau)],["Open",u=>5]],
 msg:`طول القضيب نصف متر. تتناسب قوة الكبح مع السرعة. بعد ${fmt(tau)} ثانية تهبط السرعة في الحلقة المغلقة إلى نحو 1.84 م/ث. الدائرة المفتوحة لا تحمل تيار كبح.`}
})


// 076  انتقائية دائرة الرنين
;F.labSeries(76,"انتقائية دائرة الرنين",
"قارن منحنيي القدرة النسبية لدائرتين متواليتين لهما نفس الملف والمكثف. حدّد عرض المجال الذي تتجاوز فيه القدرة نصف قيمتها القصوى.",
[["التردد المركزي Hz",100,500,200,20],["مقاومة أولى Ω",5,60,15,5],["مقاومة ثانية Ω",5,60,40,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const t=(f,r)=>1/(1+(.2*pi*(f-a*a/f)/r)**2);
 return {x:"Frequency (Hz)",y:"Power / Peak",lo:0.4*a,hi:1.6*a,curves:[["Circuit A",u=>t(u,b)],["Circuit B",u=>t(u,c)],["Half power",u=>.5]],
 msg:`المحاثة 0.1 هنري، والسعة المضبوطة ${fmt(1e7/(2*pi*a)**2)} ميكروفاراد. عرض نطاق نصف القدرة يساوي R/(2πL)، أي ${fmt(b/(.2*pi))} و${fmt(c/(.2*pi))} هرتز.`}
})


// 077  تبادل الطاقة بين ملف ومكثف
;F.labSeries(77,"تبادل الطاقة بين ملف ومكثف",
"تتبّع أول لحظة تتساوى فيها طاقتا المجالين، ثم تحقق أن مجموعهما لا يتغير. الدائرة مثالية والمكثف مشحون لحظة البدء.",
[["المحاثة mH",1,40,10],["السعة µF",1,100,40],["جهد البداية V",2,24,12]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const T=2*pi*sqrt(.001*a*b),E=.0005*b*c*c;
 return {x:"Time (ms)",y:"Energy (mJ)",lo:0,hi:T,curves:[["Electric",u=>E*cos(2*pi*u/T)**2],["Magnetic",u=>E*sin(2*pi*u/T)**2],["Total",u=>E]],
 msg:`دورة الشحنة ${fmt(T)} مللي ثانية. يحدث التساوي لأول مرة عند ثُمن الدورة. تردد انتقال الطاقة يساوي ضعف تردد الشحنة.`}
})


// 078  القدرة اللحظية في حمل متردد
;F.labSeries(78,"القدرة اللحظية في حمل متردد",
"متى يعيد الحمل طاقة إلى المصدر؟ غيّر زاوية تأخّر التيار وراقب أجزاء منحنى القدرة تحت الصفر. الزمن يمتد لدورتين عند 50 هرتز.",
[["الجهد الفعال V",10,220,100,10],["التيار الفعال A",1,10,2],["تأخر التيار °",-90,90,60,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const z=u=>pi*u/10,x=c*pi/180;
 return {x:"Time (ms)",y:"Power (W)",lo:0,hi:40,curves:[["Instant",u=>2*a*b*sin(z(u))*sin(z(u)-x)],["Average",u=>a*b*cos(x)]],
 msg:`القدرة الظاهرية ${fmt(a*b)} فولت أمبير، والمتوسطة ${fmt(a*b*cos(x))} واط. عند فرق طور ربع دورة تتعادل الطاقة المرسلة والمسترجعة على دورة.`}
})


// 079  تسخين الموجات غير الجيبية
;F.labSeries(79,"تسخين الموجات غير الجيبية",
"قارن التسخين في مقاومة ثابتة لموجة جيبية وأخرى مربعة وثالثة مثلثة لها نفس القمة. ماذا تعني المساحة تحت المنحنى؟",
[["قمة التيار A",1,10,4],["المقاومة Ω",1,20,5]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const peak=a*a*b;
 return {x:"Cycle fraction",y:"Heating (W)",lo:0,hi:1,curves:[["Sine",u=>peak*sin(2*pi*u)**2],["Square",u=>peak],["Triangle",u=>peak*(2/pi*Math.asin(sin(2*pi*u)))**2]],
 msg:`المساحة النسبية تمثل متوسط القدرة خلال دورة. المتوسطات بالترتيب ${fmt(peak/2)} و${fmt(peak)} و${fmt(peak/3)} واط. القسمة على جذر اثنين تخص الجيبية هنا.`}
})


// 080  شحن مكثف عبر مقاومة
;F.labSeries(80,"شحن مكثف عبر مقاومة",
"قارن جهد المكثف بهبوط الجهد على المقاومة من لحظة التوصيل. اختر زمنًا مطلوبًا لبلوغ نسبة معينة وتحقق بالمؤشر.",
[["المقاومة kΩ",1,20,5],["السعة µF",10,200,100,10],["النسبة المستهدفة %",10,99,90]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const t=a*b;
 return {x:"Time (ms)",y:"Voltage (V)",lo:0,hi:5*a*b,curves:[["Capacitor",u=>12*(1-exp(-u/t))],["Resistor",u=>12*exp(-u/t)],["Target",u=>12*c/100]],
 msg:`المصدر 12 فولت والمكثف فارغ في البداية. يظل مجموع الجهدين 12 فولت. زمن بلوغ الهدف ${fmt(-t*log(1-c/100))} مللي ثانية.`}
})


// 081  إشعاع جسمين أسودين
;F.labSeries(81,"إشعاع جسمين أسودين",
"حرّك المؤشر نحو قمة كل منحنى. هل يتحرك موضع القمة ويزداد ارتفاعها مع الحرارة؟ النموذج يستخدم قانون بلانك لكل وحدة طول موجي.",
[["حرارة الجسم الأول K",2500,7500,4500,100],["الثاني K",2500,7500,6000,100]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const m=max(a,b),f=(l,T)=>(1000/l)**5/Math.expm1(14387769/(l*T)),p=f(2897772/m,m);
 return {x:"Wavelength (nm)",y:"Relative spectral radiance",lo:150,hi:2300,curves:[["Body A",u=>f(u,a)/p],["Body B",u=>f(u,b)/p]],
 msg:`المنحنيان مقسومان على قمة الجسم الأسخن. قانون فين يتوقع قمتين عند ${fmt(2897772/a)} و${fmt(2897772/b)} نانومتر. مساحة الطيف الكلي تتناسب مع القوة الرابعة للحرارة المطلقة.`}
})


// 082  مقارنة مهبطين كهروضوئيين
;F.labSeries(82,"مقارنة مهبطين كهروضوئيين",
"ارسم جهد الإيقاف بدلالة تردد الإشعاع. اكتشف معنى موازاة الخطين بعد بدء الانبعاث لكل مهبط.",
[["دالة الشغل الأولى eV",1,5,2,0.1],["الثانية eV",1,5,3.5,0.1]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const h=.004135667696;
 return {x:"Frequency (THz)",y:"Stopping voltage (V)",lo:0,hi:1800,curves:[["Metal A",u=>max(0,h*u-a)],["Metal B",u=>max(0,h*u-b)]],
 msg:`العتبتان ${fmt(a/h)} و${fmt(b/h)} تيراهرتز. الجزء الصفري دون العتبة يدل على غياب الانبعاث، فلا يُقاس فيه جهد إيقاف. الميل فوق العتبة يعطي h/e بعد تحويل التردد للهرتز.`}
})


// 083  توزيع طاقة تشتت كومبتون
;F.labSeries(83,"توزيع طاقة تشتت كومبتون",
"غيّر طاقة فوتون يصطدم بإلكترون ساكن وابحث عن أكبر طاقة ارتداد ممكنة. قارنها بالتصادم الأمامي.",
[["طاقة الفوتون keV",10,1000,300,10]],(a)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const g=u=>a/(1+a/511*(1-cos(u*pi/180)));
 return {x:"Scattering angle (°)",y:"Energy (keV)",lo:0,hi:180,curves:[["Photon",u=>g(u)],["Recoil kinetic",u=>a-g(u)],["Total",u=>a]],
 msg:`عند التشتت للخلف يكتسب الإلكترون طاقة حركة ${fmt(a-g(180))} كيلو إلكترون فولت. لا ينقص الفوتون طاقة عند زاوية صفر. مجموع الطاقتين يساوي طاقة الفوتون الأصلية.`}
})


// 084  حيود إلكترونات على شق مفرد
;F.labSeries(84,"حيود إلكترونات على شق مفرد",
"قارن أثر جهد التعجيل وعرض الشق على اتساع القمة المركزية في المجال البعيد. استخدم أول نقطة انعدام على أحد الجانبين.",
[["جهد أول V",50,500,100,10],["جهد ثان V",50,500,400,10],["عرض الشق nm",1,10,3]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const d=(u,v)=>pi*c*sin(u*pi/180)*sqrt(v)/1.22643,f=(u,v)=>u===0?1:(sin(d(u,v))/d(u,v))**2;
 return {x:"Angle (°)",y:"Relative intensity",lo:-12,hi:12,curves:[["Beam A",u=>f(u,a)],["Beam B",u=>f(u,b)]],
 msg:`عند الجهد الأول الطول الموجي ${fmt(1.22643/sqrt(a))} نانومتر، وأول انعدام قرب ${fmt(Math.asin(1.22643/(sqrt(a)*c))*180/pi)} درجة. نفترض إلكترونات غير نسبية.`}
})


// 085  ضغط الضوء وميزان الزخم
;F.labSeries(85,"ضغط الضوء وميزان الزخم",
"غيّر انعكاسية سطح معتم عند سقوط عمودي وقدرة ثابتة. استكشف أثر تصغير البقعة مع ثبات القدرة على القوة والضغط.",
[["القدرة mW",1,50,10],["مساحة البقعة mm²",1,20,4]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const base=1e9*a/(b*299792458);
 return {x:"Reflectance (%)",y:"Pressure (µPa)",lo:0,hi:100,curves:[["Absorbed",u=>base*(1-u/100)],["Reflected",u=>base*2*u/100],["Total",u=>base*(1+u/100)]],
 msg:`المساهمة المنعكسة محسوبة مع انقلاب اتجاه الفوتونات. القوة الكلية عند الانعكاس التام ${fmt(2*a*1e9/299792458)} بيكونيوتن بصرف النظر عن المساحة.`}
})


// 086  تقارب سلاسل الهيدروجين
;F.labSeries(86,"تقارب سلاسل الهيدروجين",
"اختر مستوى الوصول ثم زد مستوى البداية. استكشف كيف تتزاحم الخطوط قرب حد التأين. المستوى العلوي يقرّب لأقرب عدد صحيح.",
[["مستوى الوصول",1,4,2]],(a)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const q=1239.842/13.6;
 return {x:"Initial n",y:"Wavelength (nm)",lo:a+1,hi:a+20,curves:[["Lines",u=>q/(1/a**2-1/round(u)**2)],["Limit",u=>q*a*a]],
 msg:`حد السلسلة ${fmt(q*a*a)} نانومتر. كل خطوة تمثل انتقالًا مسموحًا منفصلًا. لا توجد أطوال موجية بين الدرجات تخص هذه السلسلة.`}
})


// 087  تمييز خطوط الامتصاص والانبعاث
;F.labSeries(87,"تمييز خطوط الامتصاص والانبعاث",
"تخيّل ضوءًا أبيض يعبر هيدروجين باردًا في المستوى الثاني. قارن مواضع الانخفاضات مع خطوط غاز مضيء، وغيّر القدرة على الفصل.",
[["عرض الجهاز التقريبي nm",1,12,3],["عمق الامتصاص %",10,90,70,5]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const L=[656.3,486.1,434,410.2,397,388.9],f=u=>max(...L.map(l=>exp(-.5*((u-l)/a)**2)));
 return {x:"Wavelength (nm)",y:"Relative intensity",lo:380,hi:700,curves:[["Emission",u=>f(u)],["Transmission",u=>1-b/100*f(u)]],
 msg:`ستة خطوط بالمر بارتفاعات توضيحية. تمثل قيمة العرض الانحراف المعياري لاستجابة الجهاز. توسيع الاستجابة يطمس الفواصل الصغيرة ولا يغيّر طاقات الانتقال الذرية.`}
})


// 088  مقارنة الذرات أحادية الإلكترون
;F.labSeries(88,"مقارنة الذرات أحادية الإلكترون",
"تتبّع طاقة الربط بدءًا من الحالة الأرضية لأيون له إلكترون واحد، وقارنها بذرة الهيدروجين. اختر مستوى أقرب عدد صحيح.",
[["العدد الذري Z",2,6,2]],(a)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 
 return {x:"Principal n",y:"Binding energy (eV)",lo:1,hi:10,curves:[["Hydrogen",u=>13.6/round(u)**2],["Ion",u=>13.6*a*a/round(u)**2]],
 msg:`في تقريب بور تزيد طاقة الربط بمعامل ${a*a} عند نفس المستوى. لا ينطبق هذا التمثيل على الذرات متعددة الإلكترونات.`}
})


// 089  حد القطع في طيف الأشعة السينية
;F.labSeries(89,"حد القطع في طيف الأشعة السينية",
"قارن طيفين مستمرين عند تيار ثابت. اختر عتبة إثارة غلاف مادة الهدف وحدد أي الجهدين قادر على إثارة غلافها الداخلي.",
[["جهد أول kV",10,90,25,5],["جهد ثان kV",10,90,50,5],["عتبة الغلاف keV",15,75,30,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const f=(u,v)=>max(0,v-u)+((v>c)?35*exp(-.5*((u-.8*c)/.8)**2):0);
 return {x:"Photon energy (keV)",y:"Relative spectral energy",lo:0,hi:100,curves:[["Tube A",u=>f(u,a)],["Tube B",u=>f(u,b)]],
 msg:`نموذج مبسط للطيف مع خط افتراضي عند 80% من عتبة الغلاف، لا يظهر إلا فوق العتبة. حدّا الطاقة ${a} و${b} كيلو إلكترون فولت. طاقة الخط المميز ثابتة للمادة نفسها.`}
})


// 090  المطياف وشبكة الحيود
;F.labSeries(90,"المطياف وشبكة الحيود",
"استكشف مواضع خطوط الهيدروجين الثلاثة الأولى في الرتبة المختارة. قارن انفصال الزوايا عند زيادة كثافة الخطوط.",
[["خطوط الشبكة لكل mm",100,700,500,50],["الرتبة",1,2,1]],(a,b)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const angle=l=>180/pi*Math.asin(l*a*b/1e6),f=(u,l)=>exp(-.5*((u-angle(l))/.45)**2);
 return {x:"Angle (°)",y:"Relative intensity",lo:0,hi:80,curves:[["Red",u=>f(u,656.3)],["Blue green",u=>f(u,486.1)],["Violet",u=>f(u,434)]],
 msg:`السقوط عمودي، لكل خط قمة ذات عرض توضيحي. عند كثافة الشبكة المختارة يقع الأحمر قرب ${fmt(angle(656.3))}° والبنفسجي قرب ${fmt(angle(434))}°. الزوايا تحقق d sin θ = mλ.`}
})


// 091  الرنان والتضخيم في الليزر
;F.labSeries(91,"الرنان والتضخيم في الليزر",
"تتبع شدة نبضة بعد رحلات متتالية بين مرآتين. ابحث عن أقل كسب يعادل الخسائر. كل خطوة دورة كاملة قبل تشبع الوسط.",
[["كسب الدورة %",0,40,20],["انعكاس مرآة الخروج %",60,99,90],["خسائر أخرى %",0,20,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const r=b/100*(1-c/100),g=(1+a/100)*r;
 return {x:"Round trips",y:"Relative intensity",lo:0,hi:20,curves:[["In cavity",u=>g**round(u)],["Initial",u=>1]],
 msg:`نعامل المرآة الأخرى كعاكس مثالي. الكسب اللازم لتعويض الفقد ${fmt(100*(1/r-1))}%. المضاعف الصافي ${fmt(g)}. النمو في هذا النموذج الأولي لا يستمر بلا حدود في ليزر حقيقي.`}
})


// 092  عرض شعاع ليزر غاوسي
;F.labSeries(92,"عرض شعاع ليزر غاوسي",
"قارن حزمتين مختلفتين في نصف قطر الخصر. هل يظل الشعاع الأضيق عند المنبع أضيق عند كل المسافات؟",
[["الخصر الأول mm",0.1,2,0.3,0.1],["الخصر الثاني mm",0.1,2,0.9,0.1],["الطول الموجي nm",400,700,630,10]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const z=w=>1000*pi*w*w/c,f=(w,u)=>w*hypot(1,u/z(w));
 return {x:"Distance (m)",y:"Radius (mm)",lo:0,hi:20,curves:[["Beam A",u=>f(a,u)],["Beam B",u=>f(b,u)]],
 msg:`مسافتا رايلي ${fmt(z(a))} و${fmt(z(b))} متر. عند تلك المسافة يتضاعف المقطع. في نموذج الحزمة المثالية في الهواء يزداد التباعد كلما صغر الخصر عند ثبات الطول الموجي.`}
})


// 093  وضوح أهداب التسجيل الهولوجرافي
;F.labSeries(93,"وضوح أهداب التسجيل الهولوجرافي",
"امزج ضوء الجسم بالشعاع المرجعي وقارن الضوء المترابط جزئيًا بحالة غير مترابطة. كيف تتغير رؤية الأهداب عند رفع شدة المرجع؟",
[["شدة الجسم",1,10,4],["شدة المرجع",1,20,4],["درجة الترابط %",0,100,100,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const m=2*sqrt(a*b)*c/100;
 return {x:"Phase (°)",y:"Intensity",lo:0,hi:720,curves:[["Interference",u=>a+b+m*cos(pi*u/180)],["Incoherent",u=>a+b]],
 msg:`وضوح الأهداب يساوي ${fmt(100*m/(a+b))}%. المحور يمثل اختلاف الطور مع المكان. يفترض النموذج تطابق الاستقطاب، وتتعاظم الرؤية عند تساوي الشدتين.`}
})


// 094  اختيار الأنماط داخل الرنان
;F.labSeries(94,"اختيار الأنماط داخل الرنان",
"استكشف المسافة بين ترددين متجاورين يتوافقان مع الطول البصري للرنان. راقب عدد القمم داخل نطاق الكسب المركزي.",
[["طول التجويف cm",10,60,30,5],["معامل الانكسار",1,2,1,0.1],["نصف عرض الكسب MHz",250,1800,1000,50]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const d=14989.6229/(a*b),g=u=>exp(-log(2)*(u/c)**2);
 return {x:"Frequency offset (MHz)",y:"Normalized gain",lo:-2000,hi:2000,curves:[["Gain",u=>g(u)],["Modes",u=>g(u)*exp(-.5*((u-d*round(u/d))/15)**2)]],
 msg:`تباعد الأنماط ${fmt(d)} ميجاهرتز. إذا طابق المركز أحد الأنماط فعدد الأنماط في عرض نصف القيمة ${2*floor(c/d)+1}. عرض كل قمة توضيحي ولا يضمن الرسم بدء الليزر.`}
})


// 095  قياس بُعد عاكس بالنبضات
;F.labSeries(95,"قياس بُعد عاكس بالنبضات",
"اعثر على زمن وصول الصدى بالمؤشر بعد إرسال نبضة في وسط متجانس. غيّر معامل الانكسار وقارن استنتاج البعد بإهماله.",
[["المسافة m",5,80,40],["معامل الانكسار",1,1.6,1,0.05],["عرض النبضة ns",2,15,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const dt=2*a*b/.299792458,g=u=>exp(-.5*(u/c)**2);
 return {x:"Time (ns)",y:"Relative detector signal",lo:-40,hi:920,curves:[["Sent",u=>g(u)],["Echo",u=>.65*g(u-dt)]],
 msg:`زمن الرحلة ذهابًا وإيابًا ${fmt(dt)} نانوثانية. لو استُخدمت سرعة الضوء في الفراغ لاستنتجنا مسافة ${fmt(a*b)} متر. أهملنا تأخر الأجهزة والتشتت.`}
})


// 096  موازنة حوامل الشحنة
;F.labSeries(96,"موازنة حوامل الشحنة",
"انتقل من تطعيم قابل إلى تطعيم مانح بتمرير المؤشر عبر الصفر. افحص ما إذا كان حاصل ضرب التركيزين ثابتًا عند الاتزان الحراري.",
[["التركيز الذاتي بوحدات 10¹⁰ لكل سم³",1,10,2]],(a)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const n=u=>(hypot(u,2*a)+u)/2;
 return {x:"Net donors (10¹⁰/cm³)",y:"Density (10¹⁰/cm³)",lo:-20,hi:20,curves:[["Electrons",u=>n(u)],["Holes",u=>a*a/n(u)],["Intrinsic",u=>a]],
 msg:`الإحداثي الأفقي فرق تركيزي المانحات والمستقبلات المتأينة. عند صفر الفرق يتساوى التركيزان. حاصل ضربهما ${a*a} × 10²⁰ سم⁻⁶. يفترض النموذج التأين الكامل.`}
})


// 097  محدد إشارة بوصلة ثنائية
;F.labSeries(97,"محدد إشارة بوصلة ثنائية",
"قارن الموجة الأصلية بخرج محدّد موجب ومحدد سالب، لكل منهما دايود ومصدر انحياز ومقاومة تحد التيار. غيّر العتبة حتى يختفي القص.",
[["جهد القمة V",1,15,8],["انحياز V",0,10,3],["هبوط الدايود V",0,1,0.7,0.1]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const f=u=>a*sin(pi*u/10);
 return {x:"Time (ms)",y:"Voltage (V)",lo:0,hi:40,curves:[["Source",u=>f(u)],["Upper limiter",u=>min(f(u),b+c)],["Lower limiter",u=>max(f(u),-b-c)]],
 msg:`المصدر بتردد 50 هرتز. في نموذج هبوط الدايود الثابت، يبدأ القص عند مقدار ${fmt(b+c)} فولت. ${a>b+c?'جزء من الموجة يتجاوز العتبة.':'القمة لا تتجاوز العتبة.'}`}
})


// 098  مرشح تنعيم بعد قنطرة تقويم
;F.labSeries(98,"مرشح تنعيم بعد قنطرة تقويم",
"قارن الجهد المقوم بجهد الحمل بعد إضافة مكثف. القنطرة مثالية والتردد 50 هرتز. تأمل الفاصل بين قمتين متتاليتين.",
[["قمة المصدر V",2,20,12],["حمل kΩ",0.2,4,1,0.2],["سعة µF",5,100,20,5]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const f=u=>a*abs(cos(pi*u/10)),v=[a];for(let i=1;i<=600;i++)v.push(max(f(i/15),v[i-1]*exp(-1/(15*b*c))));
 return {x:"Time (ms)",y:"Output (V)",lo:0,hi:40,curves:[["Rectified",u=>f(u)],["Smoothed",u=>v[round(u*15)]]],
 msg:`بدأ التسجيل من القمة. يتفرغ المكثف عبر الحمل بينما تكون الوصلة غير موصلة. التموج التقريبي من قمة إلى قاع ${fmt(a-min(...v))} فولت. ثابت الزمن ${fmt(b*c)} مللي ثانية.`}
})


// 099  خط حمل ترانزستور كمفتاح
;F.labSeries(99,"خط حمل ترانزستور كمفتاح",
"حدّد تيار القاعدة اللازم للاقتراب من التشبع. قارن خرج الترانزستور بمقدار الهبوط على مقاومة المجمع. الباعث مؤرض.",
[["جهد التغذية V",3,15,9],["مقاومة المجمع kΩ",1,10,3],["كسب التيار",40,200,100,10]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const limit=1000*(a-.2)/(b*c),r=u=>min(a-.2,b*c*u/1000);
 return {x:"Base current (µA)",y:"Voltage (V)",lo:0,hi:2*limit,curves:[["Collector",u=>a-r(u)],["Resistor",u=>r(u)]],
 msg:`نهمل تيار التسرب ونفترض جهد تشبع 0.2 فولت. حد تيار القاعدة في هذا التقريب ${fmt(limit)} ميكروأمبير. زيادة تيار القاعدة فوق الحد لا تخفض جهد المجمع أكثر.`}
})


// 100  تتبّع توقيت جامع ثنائي
;F.labSeries(100,"تتبّع توقيت جامع ثنائي",
"تتبّع خرج نصف جامع رقمي عند تغير المدخلين ببطء. عدّل إزاحة الإشارة الثانية لتوليد الحالات الأربع. جرّب جمع 1 و1.",
[["نصف دورة A بالنبضات",1,6,2],["نصف دورة B بالنبضات",1,6,4],["إزاحة B",0,6,0]],(a,b,c)=>{
 const {abs,sqrt,cos,sin,exp,log,PI:pi,hypot,max,min,round,floor,atan,atan2}=Math,fmt=x=>Number(x.toPrecision(4));
 const A=u=>floor(u/a)%2,B=u=>floor((u+c)/b)%2;
 return {x:"Clock ticks",y:"Logic level + offset",lo:0,hi:24,curves:[["A + 6",u=>6+A(u)],["B + 4",u=>4+B(u)],["Sum + 2",u=>2+(A(u)^B(u))],["Carry",u=>A(u)&B(u)]],
 msg:`طُبّقت إزاحات رأسية للفصل البصري. اطرح الإزاحة من كل قراءة. المجموع هو XOR والحمل هو AND. تحقّق من A + B = Sum + 2 × Carry. نفترض بوابات مثالية بلا تأخير.`}
})


// 101 • Search and pin study tools without resetting the active session.
;(()=>{
 const {finder,ui,tools,el,btn,read,put}=F
 const panel=el('div',null,'','quick-tools')
 finder.before(panel)
 const names=Object.keys(tools)
 const normalize=x=>String(x).normalize('NFD').toLowerCase().replace(/[\u064b-\u065f\u0670ـ]/g,'').replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim()
 const keys=names.map(name=>normalize(name+' '+tools[name].group))
 const saved=read('pinnedTools',[])
 const pins=new Set((Array.isArray(saved)?saved:[]).filter(name=>names.includes(name)))
 const form=el('form',panel),search=el('input',form)
 search.type='search';search.placeholder='ابحث في '+names.length+' أداة بالاسم أو المجموعة';search.setAttribute('aria-label','بحث الأدوات')
 const results=el('div',panel,'','list')
 const message=el('small',panel);message.setAttribute('aria-live','polite')
 const pin=btn(panel,'',()=>{
  const name=finder.value
  if(pins.has(name))pins.delete(name);else pins.add(name)
  put('pinnedTools',[...pins]);update()
 })
 const links=el('div',panel,'','pinned')
 el('style',document.head,'.quick-tools input[type=search]{width:100%;cursor:text}.quick-tools .list{max-height:36vh}.quick-tools .list button{display:block;width:calc(100% - 8px);text-align:start}.quick-tools .pinned button{font-size:.93rem;color:#ffce7e}.quick-tools button[aria-pressed=true]{border-color:#ffce7e}.quick-tools small{display:block}')
 function choose(name){
  search.value='';filter()
  if(finder.value!==name)F.open(name)
  update();finder.focus()
 }
 function update(){
  const selected=pins.has(finder.value)
  pin.textContent=selected?'★ إلغاء تثبيت الأداة الحالية':'☆ تثبيت الأداة الحالية'
  pin.setAttribute('aria-pressed',String(selected))
  links.replaceChildren()
  for(const name of pins)btn(links,'★ '+name,()=>choose(name))
 }
 function filter(){
  results.replaceChildren()
  const q=normalize(search.value)
  if(!q){message.textContent='';return}
  const terms=q.split(/\s+/)
  const matches=names.filter((_,n)=>terms.every(w=>keys[n].includes(w)))
  message.textContent=matches.length?'عدد النتائج '+matches.length:'مفيش أداة مطابقة. جرّب كلمة أقصر.'
  for(const name of matches)btn(results,name+' · '+tools[name].group,()=>choose(name))
 }
 form.onsubmit=e=>{e.preventDefault();results.querySelector('button')?.click()}
 search.oninput=filter
 finder.addEventListener('change',update)
 ui.addEventListener('toggle',update)
 new MutationObserver(update).observe(F.panel,{childList:true})
 update()
})()

// 102 • Launch the current chapter’s investigations from the lesson.
;(()=>{
 const labs=F.el('details',$('stage'));labs.id='chapterLabs'
 const head=F.el('summary',labs), links=F.el('div',labs)
 function update(){
  links.replaceChildren()
  const current=F.experiments.filter(x=>x.chapter===k)
  head.textContent='تجارب استقصائية • '+arCh[k]+' ('+current.length+')'
  for(const x of current){
   const row=F.el('div',links)
   F.btn(row,x.title,()=>F.open(x.title))
   F.el('p',row,x.objective)
  }
 }
 F.effects.push(update);update()
})()
