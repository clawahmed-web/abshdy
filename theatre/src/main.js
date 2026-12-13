import {data} from './scenes.js'
import {theatre} from './world.js'
const $=id=>document.getElementById(id)
const url=new URLSearchParams(location.search)
let n=Math.max(0,Math.min(7,parseInt(url.get('chapter'),10)||0)),part=0,current,inputs=[],complete=new Set()
try{complete=new Set(JSON.parse(localStorage.getItem('fasl-stage')||'[]').filter(x=>Number.isInteger(x)&&x>=0&&x<8))}catch{}
const speech=window.speechSynthesis
const number=v=>Math.abs(v)<1e-10?'0':String(+v.toPrecision(5))
let stage
try{stage=theatre($('view'),j=>{inputs[j].value=1-Number(inputs[j].value);read()})}
catch{
 $('view').querySelector('canvas')?.remove()
 for(const id of ['angle','lamp','play'])$(id).hidden=true
 $('fallback').hidden=false;$('badge').textContent='2D'
 $('tip').textContent='عرض بياني بديل لأن الرسوم ثلاثية الأبعاد غير متاحة. الأعمدة تعرض القيم، والنتيجة المحسوبة تحت الرسم.'
}
function read(){
 const [a,b]=inputs.map(el=>Number(el.value))
 inputs.forEach((r,j)=>r.previousElementSibling.textContent=r.value+' '+current[3+j][1])
 const v=current[14](a,b)
 $('reading').textContent=n===7?'S = '+v[0]+'    C = '+v[2]:
   v[0]===null?v[1]:number(v[0])+' '+v[1]+(v.length===4?'   •   '+number(v[2])+' '+v[3]:'')
 if(stage)stage.adjust(a,b,v)
 else $('fallback').innerHTML='<b>'+current[1]+'</b>'+inputs.map((x,j)=>'<p>'+current[j+3][0]+' <bdi>'+x.value+' '+current[j+3][1]+'</bdi><br><progress style="width:100%" max="'+x.max+'" value="'+x.value+'"></progress></p>').join('')
 if(part===1){
  const ok=current[11](a,b)
  $('advance').disabled=!ok
  $('feedback').textContent=ok?'وصلت للقيمة المطلوبة ✓ افتح التفسير.':current[12]
 }
}
function reset(){
 inputs.forEach((r,j)=>r.value=current[j+3][4]);read()
}
function progress(){
 $('progress').textContent=complete.size+' / 8 مشاهد مكتملة'
 data.forEach((x,j)=>$('chapter').options[j].textContent=(j+1)+' • '+x[0]+(complete.has(j)?' ✓':''))
}
function scene(){
 speech?.cancel();part=0;current=data[n];$('chapter').value=n
 $('title').textContent=current[1];$('formula').textContent=current[2]
 $('controls').replaceChildren()
 inputs=current.slice(3,5).map(([name,unit,min,max,value,step=1],i)=>{
  const l=document.createElement('label'),r=document.createElement('input')
  l.textContent=name;l.append(document.createElement('b'),r);$('controls').append(l)
  Object.assign(r,{type:'range',min,max,step,value,id:'axis'+i})
  r.setAttribute('aria-label',name);r.oninput=read;return r
 })
 stage?.prepare(n);render();progress()
}
function render(){
 speech?.cancel()
 $('answers').replaceChildren();$('feedback').textContent=''
 $('step').textContent=['١ • توقّع','٢ • جرّب','٣ • فسّر'][part]
 document.querySelectorAll('.steps i').forEach((el,j)=>el.classList.toggle('active',j<=part))
 $('headline').textContent=current[5]
 $('advance').hidden=part===0;$('advance').disabled=false
 if(part===0){
  $('story').textContent=current[6]+' '+current[7]
  current[8].forEach((s,j)=>{
   const btn=document.createElement('button');btn.textContent=s
   btn.onclick=()=>{
    if(j===current[9]){
     part=1;reset();render()
     $('feedback').textContent='توقّع صحيح ✓ '+$('feedback').textContent
     $('controls').scrollIntoView({block:'nearest'})
    }else{$('feedback').textContent='جرّب تغيير القيم وراقب النتيجة، ثم اختَر مرة تانية.'}
   };$('answers').append(btn)
  })
 }else if(part===1){
  $('story').textContent=current[10];$('advance').textContent='تفسير النتيجة'
 }else{
  $('story').textContent=current[13];$('advance').textContent=n===7?'العودة للمشهد الأول':'المشهد التالي'
  complete.add(n);try{localStorage.setItem('fasl-stage',JSON.stringify([...complete]))}catch{}
  progress()
 }
 read()
}
$('advance').onclick=()=>{
 if(part===1){if(!current[11](...inputs.map(x=>+x.value)))return;part=2;render()}
 else{n=(n+1)%8;scene();$('view').scrollIntoView({block:'nearest'})}
}
data.forEach((x,j)=>$('chapter').add(new Option(x[0],j)))
$('chapter').onchange=e=>{n=+e.target.value;scene()}
$('restart').onclick=scene;$('reset').onclick=reset
$('big').onclick=()=>$('big').textContent=document.body.classList.toggle('wide')?'العرض العادي':'تكبير العرض'
if(stage){
 const play=()=>$('play').textContent=stage.running?'إيقاف الحركة':'تشغيل الحركة'
 $('play').onclick=()=>{stage.toggle();play()};play()
 $('lamp').onclick=()=>stage.light();$('angle').onclick=()=>stage.angle()
}
if(!speech)$('voice').hidden=true
$('voice').onclick=()=>{
 if(speech.speaking){speech.cancel();return}
 const u=new SpeechSynthesisUtterance($('story').textContent)
 u.lang='ar-EG';u.rate=.92
 u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))$('voice').textContent='الصوت غير متاح'}
 speech.speak(u)
}
const lesson=Number(url.get('lesson'))
if(Number.isInteger(lesson)&&lesson>0&&lesson<=55)$('return').href='../index.html#lesson-'+lesson
addEventListener('pagehide',()=>speech?.cancel());scene()
