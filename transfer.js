// Portable study data. Only allow known lesson IDs and explicitly supported fields.
;(() => {
 const title='نقل المذاكرة بين الأجهزة'
 const ids=new Map(F.all.map(j=>[id(j),j]))
 const record=x=>!!x && typeof x==='object' && !Array.isArray(x)
 const text=x=>typeof x==='string' && x.length<=50000
 const invalid=()=>{throw Error('الملف غير متوافق أو بياناته غير سليمة. لم يتغير شيء.')}
 const fav=F.read('fav',{})
 const E=F.exam,causes=F.read('errors',{})
 const validTime=v=>Number.isSafeInteger(v)&&v>0&&v<=8640000000000000
 const testKey=s=>JSON.stringify([s.time,s.end,s.questions.map(E.token)])
 function exams(source,next){
  const incoming=source.tests??[],errors=source.errors??{}
  if(!Array.isArray(incoming)||incoming.length>50||!record(errors))invalid()
  next.tests=E.log.slice();next.errors={...causes}
  const seen=new Set(next.tests.map(testKey))
  let added=0,diagnosed=0,full=0
  const verified=incoming.map(s=>{
   if(!record(s)||!validTime(s.time)||!validTime(s.end)||s.end<s.time||
      !Array.isArray(s.questions)||!s.questions.length||s.questions.length>110)invalid()
   const questions=s.questions.map(x=>{
    if(!record(x)||!Number.isInteger(x.j)||!D[x.j]||!['mc','num'].includes(x.kind)||
       !text(x.ans??''))invalid()
    const {j,kind,ans=''}=x,order=[D[j][7],D[j][8]]
    if(kind==='mc'&&ans&&!order.includes(ans))invalid()
    return {j,kind,ans,order,ok:!!E.format[kind].correct(D[j],ans),
     flag:x.flag===true,cert:[1,2,3].includes(+x.cert)?+x.cert:0}
   })
   const {mins=0,kind=0}=s.config??{}
   if(!Number.isInteger(mins)||mins<0||mins>180||![0,1,2].includes(kind))invalid()
   return {time:s.time,end:s.end,questions,at:0,config:{mins,kind}}
  }).sort((a,b)=>b.end-a.end)
  for(const s of verified){
   const key=testKey(s)
   if(seen.has(key))continue
   seen.add(key)
   if(next.tests.length>=50){full++;continue}
   next.tests.push(s);added++
  }
  next.tests.sort((a,b)=>b.end-a.end)
  for(const [key,x] of Object.entries(errors)){
   if(!/^(mc|num)-\d+$/.test(key)||!D[+key.split('-')[1]]||!record(x)||
      ![0,1,2,3,4].includes(x.c)||!text(x.note))invalid()
   if(!next.errors[key]){next.errors[key]={c:x.c,note:x.note};diagnosed++}
  }
  const scores=(log,k)=>{
   const qs=log.flatMap(s=>s.questions).filter(x=>group(x.j)===k)
   return qs.length?qs.filter(x=>x.ok).length+' / '+qs.length:'—'
  }
  let summary='\nمحاولات جديدة '+added+' • تشخيصات '+diagnosed+' • تخطّي لاكتمال السجل '+full
  if(added){
   summary+='\nإجابات صحيحة من الإجمالي قبل الدمج وبعده'
   arCh.forEach((name,k)=>{
    const before=scores(E.log,k),after=scores(next.tests,k)
    if(before!==after)summary+='\n'+name+'   '+before+' ← '+after
   })
  }
  return {changes:added+diagnosed,summary}
 }
 function labExport(){
  const reports={},readings={}
  labs.forEach((_,j)=>{
   const fields=F.read('report-'+j,[])
   if(fields.length)reports[j]=fields
  })
  F.experiments.forEach(({n})=>{
   const rows=F.read('labReadings-'+n,[])
   if(rows.length)readings[n]=rows
  })
  return {measurements:F.labbook.entries,reports,readings}
 }
 function validRange(value,[,min,max,,step=1]){
  const steps=(value-min)/step
  return Number.isFinite(value)&&value>=min&&value<=max&&Math.abs(steps-Math.round(steps))<1e-6
 }
 function laboratory(source,next){
  const {measurements=[],reports={},readings={}}=source
  if(!Array.isArray(measurements)||measurements.length>200||!record(reports)||!record(readings))invalid()
  const rows=next.labBook=F.labbook.entries.slice()
  const identity=x=>JSON.stringify([x.lab,x.when,x.values])
  const seen=new Set(rows.map(identity))
  let added=0,fields=0,points=0,skipped=0
  for(const x of measurements){
   if(!record(x)||!Number.isInteger(x.lab)||!labs[x.lab]||!validTime(x.when)||!text(x.result)||
    !Array.isArray(x.values)||x.values.length!==2||!x.values.every((v,j)=>validRange(v,labs[x.lab][j+2])))invalid()
   if(seen.has(identity(x)))continue
   if(rows.length>=200){skipped++;continue}
   rows.push({lab:x.lab,when:x.when,values:x.values,result:x.result});seen.add(identity(x));added++
  }
  rows.sort((a,b)=>b.when-a.when)
  for(const [j,values] of Object.entries(reports)){
   if(!/^\d+$/.test(j)||!labs[j]||!Array.isArray(values)||values.length!==4||!values.every(text))invalid()
   const key='report-'+j,old=F.read(key,[])
   next[key]=values.map((v,i)=>{
    if(old[i]?.trim()){if(v.trim()&&old[i]!==v)skipped++;return old[i]}
    if(v.trim())fields++
    return v
   })
  }
  for(const [n,list] of Object.entries(readings)){
   const exp=F.experiments.find(x=>String(x.n)===n)
   if(!exp||!Array.isArray(list)||list.length>30)invalid()
   const key='labReadings-'+n,merged=next[key]=F.read(key,[]).slice()
   const point=x=>JSON.stringify([x.values.map(Number),+x.marker])
   const known=new Set(merged.map(point))
   for(const x of list){
    if(!record(x)||!text(x.result)||!text(x.settings)||!text(x.marker)||!/^\d+$/.test(x.marker)||+x.marker>200||
     !Array.isArray(x.values)||x.values.length!==exp.fields.length||
     !x.values.every((v,i)=>text(v)&&v.trim()&&validRange(+v,exp.fields[i])))invalid()
    if(known.has(point(x)))continue
    if(merged.length>=30){skipped++;continue}
    known.add(point(x))
    merged.push({values:x.values.map(v=>String(+v)),marker:String(+x.marker),result:x.result,settings:x.settings});points++
   }
  }
  return {changes:added+fields+points,summary:'\nقياسات '+added+' • خانات تقرير جديدة '+fields+
   ' • قراءات استقصاء '+points+' • تخطّي لامتلاء السجل أو تعارض التقرير '+skipped}
 }
 function stageProgress(){
  try{
   const stored=JSON.parse(localStorage.getItem('fasl-stage')||'[]')
   return Array.isArray(stored)?[...new Set(stored.filter(x=>Number.isInteger(x)&&x>=0&&x<8))].sort((a,b)=>a-b):[]
  }catch{return []}
 }
 function mergeStage(source,next){
  if(!Object.hasOwn(source,'stage'))return {changes:0,summary:''}
  const incoming=source.stage
  if(!Array.isArray(incoming)||incoming.length>8||!incoming.every(x=>Number.isInteger(x)&&x>=0&&x<8))invalid()
  const local=stageProgress()
  next.stage=[...new Set([...local,...incoming])].sort((a,b)=>a-b)
  const added=next.stage.length-local.length
  return {changes:added,summary:'\nمشاهد مسرح جديدة '+added+' • إجمالي '+next.stage.length+' / 8'}
 }
 function reviewState(card){
  const schedule={}
  for(const key of ['box','due','tries','misses','created']){
   if(!Object.hasOwn(card,key))continue
   const val=card[key]
   if(key==='box'){if(!Number.isInteger(val)||val<0||val>5)invalid()}
   else if(key==='due'||key==='created'){if(!validTime(val))invalid()}
   else if(!Number.isSafeInteger(val)||val<0||val>10000000)invalid()
   schedule[key]=val
  }
  if(schedule.misses!==undefined&&schedule.tries!==undefined&&schedule.misses>schedule.tries)invalid()
  return schedule
 }
 const reviewKeys=['box','due','tries','misses']
 function scheduleText(x){
  const date=validTime(x.due)?new Date(x.due).toISOString().slice(0,10):'غير محدد'
  return 'المستوى '+(x.box??0)+' • موعد '+date+' • محاولات '+(x.tries??0)+' • أخطاء '+(x.misses??0)
 }
 function taskSnapshot(){
  return F.read('tasks',[]).filter(x=>F.all.includes(x.j)&&typeof x.text==='string'&&x.text.trim()).map(x=>({id:id(x.j),text:x.text,checked:x.checked===true}))
 }
 function mergeTasks(source,next){
  if(!Object.hasOwn(source,'studyTasks'))return {changes:0,summary:''}
  const incoming=source.studyTasks
  if(!Array.isArray(incoming)||incoming.length>10000)invalid()
  const tasks=F.read('tasks',[]).map(x=>({...x}))
  const key=x=>JSON.stringify([x.j,x.text.trim()])
  const known=new Map(tasks.map(x=>[key(x),x]))
  let added=0,completed=0,skipped=0
  for(const x of incoming){
   if(!record(x)||!text(x.id)||!text(x.text)||!x.text.trim()||typeof x.checked!=='boolean')invalid()
   if(!ids.has(x.id)){skipped++;continue}
   const task={j:ids.get(x.id),text:x.text.trim(),checked:x.checked}
   const k=key(task),old=known.get(k)
   if(old){
    if(task.checked&&!old.checked){old.checked=true;completed++}
    continue
   }
   if(tasks.length>=10000){skipped++;continue}
   known.set(k,task);tasks.push(task);added++
  }
  if(added||completed)next.studyTasks=tasks
  return {changes:added+completed,summary:'\nمهام جديدة '+added+' • مهام أُنجزت '+completed+' • تخطّي '+skipped}
 }
 function confidenceSnapshot(){
  const saved=F.read('confidence',{})
  return F.all.filter(j=>[0,1,2].includes(saved[j])).map(j=>({id:id(j),value:saved[j]}))
 }
 function mergeConfidence(source,next){
  if(!Object.hasOwn(source,'studyConfidence'))return {changes:0,summary:''}
  const incoming=source.studyConfidence
  if(!Array.isArray(incoming)||incoming.length>500)invalid()
  const confidence={...F.read('confidence',{})}
  const seen=new Set()
  let added=0,conflicts=0,skipped=0
  for(const x of incoming){
   if(!record(x)||!text(x.id)||![0,1,2].includes(x.value)||seen.has(x.id))invalid()
   seen.add(x.id)
   if(!ids.has(x.id)){skipped++;continue}
   const j=ids.get(x.id)
   if(Object.hasOwn(confidence,j)){
    if(confidence[j]!==x.value)conflicts++
   }else{confidence[j]=x.value;added++}
  }
  if(added)next.studyConfidence=confidence
  return {changes:added,summary:'\nتقديرات ثقة جديدة '+added+' • محلية مختلفة '+conflicts+' • غير معروفة '+skipped}
 }
 function validInterval(x){
  return record(x)&&Number.isInteger(x.days)&&x.days>=1&&x.days<=60&&typeof x.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&Number.isFinite(Date.parse(x.day))&&new Date(x.day).toISOString().slice(0,10)===x.day
 }
 function intervalSnapshot(){
  const saved=F.read('intervals',{})
  return F.all.filter(j=>validInterval(saved[j])).map(j=>({id:id(j),days:saved[j].days,day:saved[j].day}))
 }
 function mergeIntervals(source,next,choices,review){
  if(!Object.hasOwn(source,'studyIntervals'))return {changes:0,summary:''}
  const incoming=source.studyIntervals
  if(!Array.isArray(incoming)||incoming.length>500)invalid()
  const intervals={...F.read('intervals',{})},seen=new Set()
  let changed=0,conflicts=0,skipped=0
  const label=x=>x.day+' • '+x.days+' يوم'
  for(const x of incoming){
   if(!validInterval(x)||!text(x.id)||seen.has(x.id))invalid()
   seen.add(x.id)
   if(!ids.has(x.id)){skipped++;continue}
   const j=ids.get(x.id),old=intervals[j],remote={days:x.days,day:x.day}
   if(validInterval(old)){
    if(old.days===remote.days&&old.day===remote.day)continue
    const key='interval:'+x.id
    review.push({j,key,local:label(old),incoming:label(remote),kind:'interval'})
    if(choices.get(key)!=='file'){conflicts++;continue}
   }
   intervals[j]=remote;changed++
  }
  if(changed)next.studyIntervals=intervals
  return {changes:changed,summary:'\nمواعيد مراجعة الدروس '+changed+' • اختلافات محفوظة '+conflicts+' • غير معروفة '+skipped}
 }
 function validPosition(x){return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1}
 function positionSnapshot(){
  const saved=F.read('positions',{})
  return F.all.filter(j=>validPosition(saved[j])).map(j=>({id:id(j),position:saved[j]}))
 }
 function mergePositions(source,next,choices,review){
  if(!Object.hasOwn(source,'studyPositions'))return {changes:0,summary:''}
  const incoming=source.studyPositions
  if(!Array.isArray(incoming)||incoming.length>500)invalid()
  const positions={...F.read('positions',{})},seen=new Set()
  let changed=0,conflicts=0,skipped=0
  for(const x of incoming){
   if(!record(x)||!text(x.id)||!validPosition(x.position)||seen.has(x.id))invalid()
   seen.add(x.id)
   if(!ids.has(x.id)){skipped++;continue}
   const j=ids.get(x.id),old=positions[j]
   if(validPosition(old)){
    if(old===x.position)continue
    const key='position:'+x.id
    review.push({j,key,local:(old*100).toFixed(1)+'%',incoming:(x.position*100).toFixed(1)+'%',kind:'position'})
    if(choices.get(key)!=='file'){conflicts++;continue}
   }
   positions[j]=x.position;changed++
  }
  if(changed)next.studyPositions=positions
  return {changes:changed,summary:'\nعلامات قراءة الدروس '+changed+' • اختلافات محفوظة '+conflicts+' • غير معروفة '+skipped}
 }
 const settingDefs={
  examDate:{label:'موعد الامتحان',valid:v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v},
  goal:{label:'هدف الأسئلة اليومي',valid:v=>Number.isInteger(v)&&v>=1&&v<=110}
 }
 function settingSnapshot(){
  const out={}
  for(const [key,def] of Object.entries(settingDefs)){
   try{
    const value=JSON.parse(localStorage.getItem('study2.'+key)??'null')
    if(def.valid(value))out[key]=value
   }catch{}
  }
  return out
 }
 function mergeSettings(source,next,choices,review){
  if(!Object.hasOwn(source,'studySettings'))return {changes:0,summary:''}
  const incoming=source.studySettings
  if(!record(incoming))invalid()
  const local=settingSnapshot(),settings={}
  let changes=0,conflicts=0
  for(const [key,def] of Object.entries(settingDefs)){
   if(!Object.hasOwn(incoming,key))continue
   const value=incoming[key]
   if(!def.valid(value))invalid()
   if(Object.hasOwn(local,key)){
    if(local[key]===value)continue
    const choice='setting:'+key
    review.push({j:null,key:choice,local:String(local[key]),incoming:String(value),kind:'setting',question:def.label})
    if(choices.get(choice)!=='file'){conflicts++;continue}
   }
   settings[key]=value;changes++
  }
  if(changes)next.studySettings=settings
  return {changes,summary:'\nإعدادات خطة المذاكرة '+changes+' • اختلافات محفوظة '+conflicts}
 }
 function snapshot(){
  return {format:'fasl-study',tests:E.log,errors:causes,version:1,...labExport(),stage:stageProgress(),studyTasks:taskSnapshot(),studyConfidence:confidenceSnapshot(),studyIntervals:intervalSnapshot(),studyPositions:positionSnapshot(),studySettings:settingSnapshot(),date:new Date().toISOString(),
   lessons:F.all.map(j=>({id:id(j),done:done[id(j)]||0,note:F.notes[j]||'',star:!!fav[j]})),
   cards:F.cards.all.map(c=>({id:id(c.j),front:c.a,back:c.b,...Object.fromEntries(['box','due','tries','misses','created'].filter(k=>c[k]!==undefined).map(k=>[k,c[k]]))}))}
 }
 const divider='\n\n•••\n\n'
 function prepare(source,choices=new Map()){
  const review=[]
  if(source?.format!=='fasl-study'||source.version!==1||!Array.isArray(source.lessons)||
   !Array.isArray(source.cards)||source.cards.length>10000||source.lessons.length>500)invalid()
  const next={done:{...done},notes:{...F.notes},fav:{...fav},cards:F.cards.all.map(c=>({...c}))}
  const faces=new Map(next.cards.map(c=>[JSON.stringify([c.j,c.a]),c]))
  const seen=new Set()
  let answers=0,notes=0,stars=0,cards=0,schedules=0,conflicts=0,skipped=0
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
    else if(next.notes[j]!==x.note&&!next.notes[j].split(divider).includes(x.note)){
     const local=next.notes[j],mode=choices.get(j)
     review.push({j,local,incoming:x.note})
     if(mode==='file'||mode==='both'){
      next.notes[j]=mode==='file'?x.note:local+divider+x.note
      if(!text(next.notes[j]))invalid()
      notes++
     }else conflicts++
    }
   }
  }
  const incomingFaces=new Set()
  for(const card of source.cards){
   if(!record(card)||!text(card.front)||!text(card.back)||!card.front.trim()||!card.back.trim()||!text(card.id))invalid()
   const schedule=reviewState(card)
   if(!ids.has(card.id)){skipped++;continue}
   const j=ids.get(card.id),face=JSON.stringify([j,card.front]),existing=faces.get(face)
   if(incomingFaces.has(face)){skipped++;continue}
   incomingFaces.add(face)
   if(existing){
    const keys=reviewKeys
    if(existing.b!==card.back){
     const key='card:'+face
     review.push({j,key,question:card.front,local:existing.b,incoming:card.back,kind:'card'})
     if(choices.get(key)==='file'){
      existing.b=card.back
      for(const k of keys)delete existing[k]
      Object.assign(existing,schedule)
      cards++
     }else skipped++
     continue
    }
    const remoteHas=keys.some(k=>Object.hasOwn(schedule,k))
    const localHas=keys.some(k=>Object.hasOwn(existing,k))
    if(remoteHas&&!localHas){
     for(const k of keys)if(Object.hasOwn(schedule,k))existing[k]=schedule[k]
     schedules++
    }else if(remoteHas&&keys.some(k=>existing[k]!==schedule[k])){
     const key='schedule:'+face
     review.push({j,key,question:card.front,local:scheduleText(existing),incoming:scheduleText(schedule),kind:'schedule'})
     if(choices.get(key)==='file'){
      for(const k of keys){
       if(Object.hasOwn(schedule,k))existing[k]=schedule[k]
       else delete existing[k]
      }
      schedules++
     }else skipped++
    }else skipped++
    continue
   }
   const added={j,a:card.front,b:card.back,created:Date.now(),...schedule}
   faces.set(face,added);next.cards.push(added);cards++
  }
  const exam=exams(source,next)
  const lab=laboratory(source,next.lab={})
  const stage=mergeStage(source,next)
  const tasks=mergeTasks(source,next)
  const confidence=mergeConfidence(source,next)
  const intervals=mergeIntervals(source,next,choices,review)
  const positions=mergePositions(source,next,choices,review)
  const settings=mergeSettings(source,next,choices,review)
  return {next,review,changes:answers+notes+stars+cards+schedules+exam.changes+lab.changes+stage.changes+tasks.changes+confidence.changes+intervals.changes+positions.changes+settings.changes,
   summary:'إجابات جديدة '+answers+' • ملاحظات '+notes+' • نجوم '+stars+' • بطاقات '+cards+' • مواعيد مراجعة مستعادة '+schedules+
    '\nملاحظات محلية مختلفة هنحتفظ بها '+conflicts+' • عناصر مكررة أو غير معروفة '+skipped+exam.summary+lab.summary+stage.summary+tasks.summary+confidence.summary+intervals.summary+positions.summary+settings.summary}
 }
 function commit(next){
  const updates={'study2.tests':next.tests,'study2.errors':next.errors,faslCourse:{i,wrong,done:next.done},'study2.notes':next.notes,'study2.fav':next.fav,'study2.myCards':next.cards}
  for(const [key,list] of Object.entries(next.lab))updates['study2.'+key]=list
  if(Object.hasOwn(next,'stage'))updates['fasl-stage']=next.stage
  if(Object.hasOwn(next,'studyTasks'))updates['study2.tasks']=next.studyTasks
  if(Object.hasOwn(next,'studyConfidence'))updates['study2.confidence']=next.studyConfidence
  if(Object.hasOwn(next,'studyIntervals'))updates['study2.intervals']=next.studyIntervals
  if(Object.hasOwn(next,'studyPositions'))updates['study2.positions']=next.studyPositions
  for(const [key,value] of Object.entries(next.studySettings??{}))updates['study2.'+key]=value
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
  for(const [key,list] of Object.entries(next.lab)){
   const current=F.read(key,[]);current.splice(0,current.length,...list)
  }
  if(Object.hasOwn(next,'studyTasks')){
   const current=F.read('tasks',[]);current.splice(0,current.length,...next.studyTasks)
  }
  if(Object.hasOwn(next,'studyConfidence'))Object.assign(F.read('confidence',{}),next.studyConfidence)
  if(Object.hasOwn(next,'studyIntervals'))Object.assign(F.read('intervals',{}),next.studyIntervals)
  if(Object.hasOwn(next,'studyPositions'))Object.assign(F.read('positions',{}),next.studyPositions)
  for(const [key,value] of Object.entries(next.studySettings??{}))F.remember(key,value)
  E.log.splice(0,E.log.length,...next.tests);Object.assign(causes,next.errors)
  Object.assign(done,next.done);Object.assign(F.notes,next.notes);Object.assign(fav,next.fav)
  F.cards.all.splice(0,F.cards.all.length,...next.cards)
  save();F.ui.dispatchEvent(new Event('studymerged'))
 }
 F.tool(title,p=>{
  F.el('h2',p,title)
  F.el('p',p,'نزّل ملف JSON وانقله لجهازك الثاني. يشمل الإجابات المنجزة والملاحظات والنجوم ونصوص البطاقات وسجل الامتحانات وتشخيص الأخطاء وقراءات المعمل وتقاريره. نحتفظ بخانات التقرير المكتوبة على الجهاز. نحتفظ بمحاولات الجهاز ونضيف الأحدث حتى 50 محاولة. يشمل المشاهد المكتملة ومواعيد مراجعة البطاقات ومهام هذا الأسبوع. المهام المنجزة تظل منجزة عند الدمج. ننقل تقديرات الثقة للدروس غير المقدّرة محليًا ومواعيد مراجعة الدروس وعلامات مواضع القراءة وإعدادات خطة المذاكرة مع اختيار السجل عند الاختلاف. عند اختلاف إجابة البطاقة يمكنك اختيار إجابة الملف وسجل مراجعتها؛ وإلا نحتفظ بالبطاقة المحلية. عند تطابق الإجابة واختلاف مواعيد المراجعة يمكنك اختيار السجل دون تغيير الإجابة. عند تكرار السؤال نفسه للدرس نفسه داخل الملف، نستخدم أول بطاقة صالحة ونوضح عدد العناصر المتخطاة. احتفظ به في مكان خاص.')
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
  const review=F.el('div',p),choices=new Map()
  function compare(list){
   for(const {j,local,incoming,key=j,question,kind} of list){
    F.el('h3',review,kind==='setting'?question:D[j][2])
    if(kind==='card'||kind==='schedule')F.el('p',review,(kind==='card'?'تعارض إجابة البطاقة: ':'تعارض مواعيد مراجعة البطاقة: ')+question).dir='auto'
    if(kind==='interval')F.el('p',review,'تعارض موعد المراجعة المتباعدة للدرس')
    if(kind==='position')F.el('p',review,'تعارض موضع القراءة في الدرس')
    if(kind==='setting')F.el('p',review,'تعارض إعدادات خطة المذاكرة')
    const pair=F.el('div',review)
    pair.style.cssText='display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))'
    for(const [label,note] of [['على الجهاز',local],['في الملف',incoming]]){
     const box=F.el('div',pair)
     box.style.cssText='min-width:0;border:1px solid #386071;padding:10px;border-radius:12px'
     F.el('b',box,label);F.el('p',box,note).dir='auto'
    }
    const pick=F.el('select',review)
    pick.setAttribute('aria-label',(kind==='card'?'اختيار إجابة البطاقة • '+question:kind==='schedule'?'اختيار سجل مراجعة البطاقة • '+question:kind==='interval'?'اختيار موعد مراجعة الدرس':kind==='position'?'اختيار موضع القراءة':kind==='setting'?'اختيار إعداد المذاكرة':'اختيار الملاحظة')+' • '+(kind==='setting'?question:D[j][2]))
    pick.add(new Option(kind==='card'?'احتفظ بإجابة الجهاز':kind==='schedule'?'احتفظ بسجل مراجعة الجهاز':kind==='interval'?'احتفظ بموعد الجهاز':kind==='position'?'احتفظ بموضع الجهاز':kind==='setting'?'احتفظ بإعداد الجهاز':'احتفظ بملاحظة الجهاز','local'))
    pick.add(new Option(kind==='card'?'استخدم إجابة الملف وسجل مراجعتها':kind==='schedule'?'استخدم سجل مراجعة الملف':kind==='interval'?'استخدم موعد الملف':kind==='position'?'استخدم موضع الملف':kind==='setting'?'استخدم إعداد الملف':'استخدم ملاحظة الملف','file'))
    const both=new Option('اجمع الملاحظتين','both')
    if(local.length+incoming.length+divider.length>50000){
     both.disabled=true;both.textContent='الجمع يتجاوز الحد المسموح'
    }
    if(!['card','schedule','interval','position','setting'].includes(kind))pick.add(both)
    pick.onchange=()=>{
     choices.set(key,pick.value)
     const plan=prepare(staged,choices)
     status.textContent=(plan.changes?'معاينة قبل الدمج':'لا توجد بيانات جديدة')+'\n'+plan.summary
     apply.hidden=!plan.changes
    }
   }
  }
  let staged=null,revision=0
  const apply=F.btn(p,'دمج البيانات الجديدة',()=>{
   if(!staged)return
   try{
    const plan=prepare(staged,choices)
    commit(plan.next);status.textContent='تم الدمج.\n'+plan.summary
    clear()
   }catch(e){status.textContent=e.message}
  })
  apply.id='mergeStudy'
  const cancel=F.btn(p,'إلغاء',()=>{clear();status.textContent='تم الإلغاء بدون تغيير.'})
  function clear(){review.replaceChildren();choices.clear();revision++;staged=null;input.value='';apply.hidden=cancel.hidden=true}
  clear()
  input.onchange=async()=>{
   const file=input.files[0],ticket=++revision
   review.replaceChildren();choices.clear();staged=null;apply.hidden=cancel.hidden=true;status.textContent=''
   if(!file)return
   try{
    if(file.size>5000000)invalid()
    const source=JSON.parse(await file.text())
    if(ticket!==revision)return
    const plan=prepare(source)
    status.textContent=(plan.changes?'معاينة قبل الدمج':'لا توجد بيانات جديدة')+'\n'+plan.summary
    if(plan.changes||plan.review.length){
     staged=source;apply.hidden=!plan.changes;cancel.hidden=false;compare(plan.review)
    }
   }catch{if(ticket===revision)status.textContent='تعذرت قراءة الملف. اختار نسخة JSON صادرة من الفسل بحجم لا يتجاوز 5 ميجا.'}
  }
 },'نقل البيانات')
 F.btn(document.querySelector('header'),'نقل المذاكرة',()=>F.open(title)).id='openTransfer'
})()
