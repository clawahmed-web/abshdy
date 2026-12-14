const  split=x=>x.trim().split('\n').map(s=>s.split('|')),extras=split([extend,extend2,extend3].join('\n')),base=split(rows)
const D=[...base,...split([more,more2,more3].join('\n'))].map(r=>{
 let m=extras.find(x=>x[0]==r[1])||extras.find(x=>x[0]==r[0])
 let p={'Inductance':64,'Motional emf':70,'Generator':71,'Photoelectric effect':123,'Compton effect':126,'Matter waves':130,'Laser applications':162,'PN junction':181,'LC oscillations':110}[r[1]]
 if(p)r[0]=p
 if(r[1]=='Coils')r[2]='المجال عند مركز الملف الدائري'
 if(r[1]=='Meters')r[2]='الجلفانومتر وأجهزة القياس'
 if(r[1]=='Inductance')r[2]='الحث المتبادل'
 if(r[1]=='Transformer & motor')r[2]='المحول الكهربائي'
 if(r[1]=='Laser applications')r[2]='ليزر الهيليوم والنيون'
 return r.concat(m.slice(1))
}).sort((a,b)=>a[0]-b[0])
const group=i=>[31,60,97,118,136,150,172,220].findIndex(n=>+D[i][0]<n),arCh=['التيار وقانون أوم','المغناطيسية وأجهزة القياس','الحث الكهرومغناطيسي','التيار المتردد','ازدواجية الموجة والجسيم','الأطياف الذرية','الليزر','الإلكترونيات الحديثة']
// Course storage may contain an incomplete or older snapshot. Keep valid fields independently.
function restoreCourseState(storage,lessons,original){
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 const read=key=>{try{return JSON.parse(storage[key]||'null')}catch{return null}}
 const index=v=>{const n=typeof v==='string'&&/^\d+$/.test(v)?Number(v):v;return Number.isSafeInteger(n)&&n>=0?n:0}
 const state={done:{},wrong:{},i:0},data=read('faslCourse')
 if(record(data)){
  // A valid container can still hold corrupt values. Only restore known lesson IDs
  // and valid progress bits, so rendering cannot invoke malformed value coercions.
  for(const lesson of lessons){
   const key=lesson[1]
   if(record(data.done)&&Object.hasOwn(data.done,key)){
    const v=data.done[key],bits=typeof v==='string'&&/^[0-3]$/.test(v)?Number(v):v
    if(Number.isInteger(bits)&&bits>=0&&bits<=3)state.done[key]=bits
   }
   if(record(data.wrong)&&Object.hasOwn(data.wrong,key)){
    const v=data.wrong[key]
    if(v===1||v===true||v==='1')state.wrong[key]=1
   }
  }
  state.i=index(data.i)
 }else{
  const old=read('faslDone')
  if(record(old))for(const key of Object.keys(old)){const n=Number(key);if(/^\d+$/.test(key)&&Number.isSafeInteger(n)&&original[n])state.done[original[n][1]]=1}
  let saved=0;try{saved=index(storage.faslIndex||0)}catch{}
  const match=lessons.findIndex(r=>r[1]===original[saved]?.[1])
  if(match>=0)state.i=match
 }
 if(!lessons[state.i])state.i=0
 return state
}
let done={},i=0,k=0,wrong={},labId=0,online=false
try{({done,wrong,i}=restoreCourseState(localStorage,D,base))}catch{}
const id=j=>D[j][1],score=j=>(done[id(j)]&1)+((done[id(j)]&2)>>1)
function save(){let n=D.reduce((s,r,j)=>s+score(j),0);$('count').textContent='التقدم في المنهج  ·  '+n+' / '+(D.length*2)+' سؤال';$('bar').value=n/(D.length*2);$('mark').textContent='الفصل '+(k+1)+' / 8   •   درس '+(i+1)+' / '+D.length
 try{localStorage.faslCourse=JSON.stringify({i,done,wrong})}catch{}
 $('type').textContent=score(i)==2?'✓ أنهيت السؤالين':score(i)?'سؤال واحد متبقٍ':'شرح وتدريب'
 if($('directory').open) directory()
}
function directory(){let term=$('lookup').value.trim().toLowerCase();$('list').replaceChildren();D.forEach((r,j)=>{if(!r.slice(1,5).join(' ').toLowerCase().includes(term))return
 let b=document.createElement('button');b.className=i==j?'on':'';b.textContent=(j+1)+' · '+r[2]+(score(j)==2?' ✓':'');let e=document.createElement('small');e.textContent=r[1]+'  ·  '+score(j)+'/2';e.dir='ltr';b.append(e);b.onclick=()=>{$('directory').open=false;show(j);window.scrollTo(0,0)};$('list').append(b)})
 if(!$('list').children.length)$('list').textContent='جرّب كلمة أقصر.'
}
$('home').onclick=()=>{$('directory').open=!$('directory').open;if($('directory').open)$('lookup').focus()};$('directory').ontoggle=directory;$('lookup').oninput=directory
function page(n){n=Math.min(219,Math.max(1,Math.round(n)||1));$('pg').value=n;if(!online&&$('pages').open)$('book').src='pages/'+n+'.jpg';$('reader').scrollTo(0,0)}
$('pages').ontoggle=()=>page($('pg').value)
$('minus').onclick=()=>page(+$('pg').value-1);$('plus').onclick=()=>page(+$('pg').value+1);$('pg').onchange=e=>page(e.target.value);$('zoom').onclick=()=>{let z=$('book').style.width=='190%';$('book').style.width=z?'100%':'190%';$('zoom').textContent=z?'تكبير':'تصغير'}
$('openBook').onclick=$('textbook').onclick=()=>{if(online){window.open('https://drive.google.com/file/d/18grY2RJh23qIe3mbMXXwdNSDaMewG3na/view','_blank','noopener');return}
 $('pages').open=true;page(D[i][0]);$('pages').scrollIntoView()}
$('return').onclick=()=>window.scrollTo(0,0)
$('go').onclick=()=>$('stage').scrollIntoView()
chapters.forEach((c,j)=>$('ch').add(new Option((j+1)+' • '+c,j)))
$('ch').onchange=e=>show(D.findIndex((_,j)=>group(j)==e.target.value));$('lesson').onchange=e=>show(+e.target.value);$('prev').onclick=()=>show(i-1);$('next').onclick=()=>show(i+1)
$('continue').onclick=()=>{show((i+1)%D.length);window.scrollTo(0,0)}
function show(j){i=j;k=group(i);theatreLink();save();$('ch').value=k;$('lesson').length=0;D.forEach((r,m)=>{if(group(m)==k)$('lesson').add(new Option(r[2],m))});$('lesson').value=i;$('prev').disabled=!i;$('next').disabled=i==D.length-1
 $('chapterTitle').textContent=arCh[k];$('continue').textContent=i===D.length-1?'العودة للبداية':'الدرس التالي ←'
 let r=D[i];page(r[0]);$('textbook').textContent='الكتاب • ص '+r[0]+(online?' أونلاين':'');['en','titleAr','explain','law','example','question'].forEach((s,j)=>$(s).textContent=r[j+1]);['depth','problem','reason','solve'].forEach((s,j)=>$(s).textContent=r[[10,11,13,14][j]])
 $('choices').replaceChildren();$('why').textContent='';$('number').value='';$('feedback').textContent='';$('work').open=false;$('bonus').hidden=true
 for(let a of Math.random()<.5?[7,8]:[8,7]){let b=document.createElement('button');b.textContent=r[a];b.onclick=()=>{if(a==7){done[id(i)]|=1;delete wrong[id(i)]}else wrong[id(i)]=1;save();$('why').textContent=(a==7?'صح ✓  ':'راجع اختيارك. ')+r[9]};$('choices').append(b)}
 $('examInfo').textContent='تمارين الكتاب للفصل من صفحة '+[26,55,90,115,133,148,170,195][k]+'، والمراجعة العامة بداية من صفحة 196. الاختبار الشامل يختار سؤالًا من كل فصل.';$('examBlock').hidden=true
 if(window.speechSynthesis) speechSynthesis.cancel();$('speaker').textContent='استمع للشرح'
 labId=k+(secondary.includes(r[1])?8:0);setup()
}
$('try').onsubmit=e=>{e.preventDefault();let val=$('number').value.trim().replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n)).replace(/[٫,]/g,'.'),x=Number(val),a=+D[i][12],ok=val&&Number.isFinite(x)&&Math.abs(x-a)<=Math.abs(a)*.001
 if(ok){done[id(i)]|=2;save();$('work').open=true}$('feedback').textContent=ok?'ممتاز ✓ راجع خطواتك مع الحل.':'جرّب تاني. '+D[i][13]}
$('speaker').onclick=()=>{if(!window.speechSynthesis){$('speaker').textContent='الصوت غير متاح';return}if(speechSynthesis.speaking){speechSynthesis.cancel();$('speaker').textContent='استمع للشرح';return}let u=new SpeechSynthesisUtterance([D[i][2],D[i][3],D[i][10],D[i][5]].join('. '));u.lang='ar-EG';u.onend=()=>$('speaker').textContent='استمع للشرح';u.onerror=e=>{if(e.error!='canceled'&&e.error!='interrupted')$('speaker').textContent='تعذّر تشغيل الصوت'};speechSynthesis.speak(u);$('speaker').textContent='توقف'}
let test=[],num=0,hits=0
function runTest(){let r=D[test[num]];$('testN').textContent=(num+1)+' / '+test.length;$('testQ').textContent=r[6];$('testA').replaceChildren();$('testNext').hidden=true;$('testWhy').textContent=''
 for(let a of Math.random()<.5?[7,8]:[8,7]){let b=document.createElement('button');b.textContent=r[a];b.onclick=()=>{for(let c of $('testA').children)c.disabled=true;if(a==7){hits++;done[r[1]]|=1;delete wrong[r[1]]}else wrong[r[1]]=1;save();$('testWhy').textContent=(a==7?'صح ✓ ':'الإجابة الصحيحة • '+r[7]+' — ')+r[9];$('testNext').hidden=false};$('testA').append(b)}}
$('testNext').onclick=()=>{if(++num<test.length)runTest();else{$('testN').textContent='نتيجتك '+hits+' / '+test.length;$('testQ').textContent='';$('testA').replaceChildren();$('testNext').hidden=true;$('testWhy').textContent=hits==test.length?'أحسنت!':'راجع المفاهيم باستخدام تدريب الأخطاء.'}}
const pick=L=>L[Math.floor(Math.random()*L.length)]
function startTest(m){let z=D.map((_,j)=>j);test=m?z.filter(j=>wrong[id(j)]):chapters.map((_,n)=>pick(z.filter(j=>group(j)==n)));num=hits=0;$('examBlock').hidden=!test.length;if(test.length)runTest();else $('examInfo').textContent='لا توجد اختيارات خاطئة غير مصححة حاليًا.'}
$('exam').onclick=()=>startTest(false);$('mistakes').onclick=()=>startTest(true)
$('again').onclick=()=>{let j=pick(D.map((_,j)=>j).filter(j=>group(j)==k&&j!=i));$('bonus').hidden=false;$('extra').textContent=D[j][11];$('extraSol').textContent=D[j][14];$('bonus').querySelector('details').open=false}
$('swap').onclick=()=>{labId=(labId+8)%16;setup()}
$('clear').onclick=()=>{$('measurements').replaceChildren();$('clear').hidden=true}
$('record').onclick=()=>{let el=document.createElement('p');el.style.cssText='font:14px/1.6 monospace;color:#a4d8ce';el.textContent=[...$('sliders').querySelectorAll('span')].map(x=>x.textContent).join(' | ')+' → '+$('result').textContent;$('measurements').prepend(el);$('clear').hidden=false}
if(online){$('pages').hidden=true;$('openBook').textContent='الكتاب أونلاين'}
show(i)

// Deep link to the chapter and preserve the lesson when coming back.
function theatreLink(){ $('theatre').href='theatre/index.html?chapter='+k+'&lesson='+(i+1) }
theatreLink()
