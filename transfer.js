// Portable study data. Only allow known lesson IDs and explicitly supported fields.
;(() => {
 const title='نقل المذاكرة بين الأجهزة'
 const ids=new Map(F.all.map(j=>[id(j),j]))
 const record=x=>!!x && typeof x==='object' && !Array.isArray(x)
 const text=x=>typeof x==='string' && x.length<=50000
 const invalid=()=>{throw Error('الملف غير متوافق أو بياناته غير سليمة. لم يتغير شيء.')}
 const fav=F.read('fav',{})
 function snapshot(){
  return {format:'fasl-study',version:1,date:new Date().toISOString(),
   lessons:F.all.map(j=>({id:id(j),done:done[id(j)]||0,note:F.notes[j]||'',star:!!fav[j]})),
   cards:F.cards.all.map(c=>({id:id(c.j),front:c.a,back:c.b}))}
 }
 function prepare(source){
  if(source?.format!=='fasl-study'||source.version!==1||!Array.isArray(source.lessons)||
   !Array.isArray(source.cards)||source.cards.length>10000||source.lessons.length>500)invalid()
  const next={done:{...done},notes:{...F.notes},fav:{...fav},cards:[...F.cards.all]}
  const faces=new Set(next.cards.map(c=>JSON.stringify([c.j,c.a])))
  const seen=new Set()
  let answers=0,notes=0,stars=0,cards=0,conflicts=0,skipped=0
  for(const x of source.lessons){
   if(!record(x)||!text(x.id)||!Number.isInteger(x.done)||x.done<0||x.done>3||
      !text(x.note)||typeof x.star!=='boolean'||seen.has(x.id))invalid()
   seen.add(x.id)
   if(!ids.has(x.id)){skipped++;continue}
   const j=ids.get(x.id),extra=x.done & ~(next.done[x.id]||0)
   if(extra){next.done[x.id]|=extra;answers+=(extra&1)+(extra>>1)}
   if(x.star&&!next.fav[j]){next.fav[j]=true;stars++}
   if(x.note.trim()){
    if(!next.notes[j]?.trim()){next.notes[j]=x.note;notes++}
    else if(next.notes[j]!==x.note)conflicts++
   }
  }
  for(const card of source.cards){
   if(!record(card)||!text(card.front)||!text(card.back)||!card.front.trim()||!card.back.trim()||!text(card.id))invalid()
   if(!ids.has(card.id)){skipped++;continue}
   const j=ids.get(card.id),face=JSON.stringify([j,card.front])
   if(faces.has(face)){skipped++;continue}
   faces.add(face);next.cards.push({j,a:card.front,b:card.back,created:Date.now()});cards++
  }
  return {next,changes:answers+notes+stars+cards,
   summary:'إجابات جديدة '+answers+' • ملاحظات '+notes+' • نجوم '+stars+' • بطاقات '+cards+
    '\nملاحظات محلية مختلفة هنحتفظ بها '+conflicts+' • عناصر مكررة أو غير معروفة '+skipped}
 }
 function commit(next){
  const updates={faslCourse:{i,wrong,done:next.done},'study2.notes':next.notes,'study2.fav':next.fav,'study2.myCards':next.cards}
  const previous=new Map()
  try{
   for(const [key,value] of Object.entries(updates)){
    const before=localStorage.getItem(key)
    localStorage.setItem(key,JSON.stringify(value));previous.set(key,before)
   }
  }catch{
   for(const [key,value] of [...previous].reverse()){
    if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)
   }
   throw Error('تعذر الحفظ. راجع مساحة الجهاز وإعدادات تخزين المتصفح.')
  }
  Object.assign(done,next.done);Object.assign(F.notes,next.notes);Object.assign(fav,next.fav)
  F.cards.all.splice(0,F.cards.all.length,...next.cards)
  save();F.ui.dispatchEvent(new Event('studymerged'))
 }
 F.tool(title,p=>{
  F.el('h2',p,title)
  F.el('p',p,'نزّل ملف JSON وانقله لجهازك الثاني. يشمل الإجابات المنجزة والملاحظات والنجوم ونصوص البطاقات. لا يشمل سجل الامتحانات أو مواعيد مراجعة البطاقات. احتفظ به في مكان خاص.')
  const exportBtn=F.btn(p,'تنزيل بيانات المذاكرة',()=>{
   const blob=new Blob([JSON.stringify(snapshot())],{type:'application/json'})
   if(blob.size>5000000){status.textContent='حجم النسخة أكبر من 5 ميجا. قلل حجم الملاحظات أو البطاقات.';return}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob)
   a.download='Fasl-'+new Date().toISOString().slice(0,10)+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
  exportBtn.id='exportStudy'
  const input=F.key(p,'file','اختار ملف المذاكرة من جهازك')
  input.accept='.json,application/json';input.id='importStudy'
  const status=F.el('p',p);status.setAttribute('role','status');status.id='studyPreview'
  let staged=null,revision=0
  const apply=F.btn(p,'دمج البيانات الجديدة',()=>{
   if(!staged)return
   try{
    const plan=prepare(staged)
    commit(plan.next);status.textContent='تم الدمج.\n'+plan.summary
    clear()
   }catch(e){status.textContent=e.message}
  })
  apply.id='mergeStudy'
  const cancel=F.btn(p,'إلغاء',()=>{clear();status.textContent='تم الإلغاء بدون تغيير.'})
  function clear(){revision++;staged=null;input.value='';apply.hidden=cancel.hidden=true}
  clear()
  input.onchange=async()=>{
   const file=input.files[0],ticket=++revision
   staged=null;apply.hidden=cancel.hidden=true;status.textContent=''
   if(!file)return
   try{
    if(file.size>5000000)invalid()
    const source=JSON.parse(await file.text())
    if(ticket!==revision)return
    const plan=prepare(source)
    status.textContent=(plan.changes?'معاينة قبل الدمج':'لا توجد بيانات جديدة')+'\n'+plan.summary
    if(plan.changes){staged=source;apply.hidden=cancel.hidden=false}
   }catch{if(ticket===revision)status.textContent='تعذرت قراءة الملف. اختار نسخة JSON صادرة من الفسل بحجم لا يتجاوز 5 ميجا.'}
  }
 },'نقل البيانات')
 F.btn(document.querySelector('header'),'نقل المذاكرة',()=>F.open(title)).id='openTransfer'
})()
