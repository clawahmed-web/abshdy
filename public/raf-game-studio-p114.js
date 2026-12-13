/* Ala Al Raf Patch 114 - owner-first game studio. Additive to legacy controls.
 * Built games: safe self-contained miniature previews (no rewards / login writes).
 * New games: configuration drafts only until actual engines ship.
 * The existing admin.js remains the owner of saveSiteData and shared game rules.
 */
(() => {
  'use strict';
  const LEGACY=[
    ['tictactoe','تيك تاك تو','✕ ◯'],['snake','الثعبان','🐍'],['ludo','لودو','🎲'],
    ['siga','سيجا','♟'],['memory','الذاكرة','🃏'],['merge2048','2048','2048'],
    ['wordScramble','ترتيب الكلمات','أ ب'],['connect4','أربعة على خط','🔴 🟡']
  ];
  const PLANNED=[
    ['puzzle09','09 — بازل غلاف الكتاب','🧩'],['differences10','10 — اكتشف الاختلافات','🔎'],
    ['typing11','11 — سباق الكتابة','⌨️'],['letters12','12 — صيد الحروف','🔡'],
    ['story15','15 — ترتيب أحداث القصة','📜'],['maze16','16 — متاهة المكتبة','🗝️'],
    ['builder17','17 — بنّاء المكتبة','🏠'],['adventure18','18 — صانع مغامرات رفاوي','📖'],
    ['treasure20','20 — كنز الأرفف','🗝️']
  ];
  const CATALOG=[...LEGACY,...PLANNED];
  const IDS=new Set(LEGACY.map(row=>row[0]));
  const $=s=>document.querySelector(s);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=(v,min,max,fallback)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):fallback};
  let settings={},gameId='tictactoe',demo=null,interval=null,notice='',sceneIndex=0,editingSceneIndex=null;
  const isLegacy=id=>IDS.has(id);
  const getEntry=id=>CATALOG.find(row=>row[0]===id)||CATALOG[0];
  const state=id=>settings[id]||(settings[id]={timeLimit:0,points:null,difficulty:'normal',motion:true,sound:false,scenes:[]});
  const readSaved=()=>{try{const data=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}');const cfg=data?.settings?.games?.perGame;return cfg&&typeof cfg==='object'&&!Array.isArray(cfg)?structuredCloneSafe(cfg):{}}catch{return{}}};
  const structuredCloneSafe=value=>JSON.parse(JSON.stringify(value));
  const html=(selector,value)=>{const e=$(selector);if(e)e.innerHTML=value};
  const stop=()=>{if(interval)clearInterval(interval);interval=null;};
  const setNote=message=>{notice=message;const e=$('#rgStudioNote');if(e)e.textContent=message};
  const flags=()=>{
    const el=$('#gameAdminChecks');if(el)el.hidden=true;
    const item=el?.querySelector('[data-game-allowed="'+gameId+'"]');
    const active=$('#rgEnabled');if(active){active.disabled=!isLegacy(gameId);active.checked=item?item.checked:false;}
    const status=$('#rgAvailability');if(status)status.textContent=isLegacy(gameId)?'لعبة تعمل حاليًا':'لعبة مخططة · لا تظهر للزوار';
  };
  const saveControls=()=>{
    const curr=state(gameId);
    const pointsInput=$('#rgPoints');curr.points=pointsInput&&pointsInput.value.trim()!==''?num(pointsInput.value,0,100,null):null;
    curr.timeLimit=num($('#rgTime')?.value,0,3600,0);
    curr.difficulty=$('#rgDifficulty')?.value||'normal';
    curr.motion=!!$('#rgMotion')?.checked;curr.sound=!!$('#rgSound')?.checked;
    const source=$('#gameAdminChecks [data-game-allowed="'+gameId+'"]');if(source&&$('#rgEnabled'))source.checked=$('#rgEnabled').checked;
  };
  const resetPreview=()=>{stop();demo=null;paintPreview();};
  const selectGame=id=>{
    if(!CATALOG.some(row=>row[0]===id))return;
    if($('#rgGameSelect'))saveControls();
    gameId=id;stop();demo=null;sceneIndex=0;editingSceneIndex=null;
    const v=state(id),row=getEntry(id);
    $('#rgGameSelect').value=id;
    $('#rgGameImage').src='assets/game-thumbnails/'+id+'.png';
    $('#rgGameImage').alt='رسم توضيحي للعبة '+row[1];
    $('#rgGameName').textContent=row[1];
    $('#rgTime').value=v.timeLimit??0;
    $('#rgPoints').value=v.points??'';
    $('#rgDifficulty').value=v.difficulty||'normal';
    $('#rgMotion').checked=v.motion!==false;$('#rgSound').checked=!!v.sound;
    flags();paintPreview();renderScenes();
    const main=$('#rgInfo');
    if(main)main.textContent=isLegacy(id)?'لعبة موجودة في المشروع. المعاينة المصغرة مستقلة عن حساب العميل ولا تمنح نقاطًا.':'اللعبة مقترحة ولم يتم بناء محركها بعد. إعداداتها محفوظة كمسودة ولا تفعّلها للزوار.';
  };
  const previewStatus=message=>{const n=$('#rgPreviewStatus');if(n)n.textContent=message};
  const board=(cells,columns,render)=>'<div class="rg-board" style="grid-template-columns:repeat('+columns+',minmax(0,1fr))">'+cells.map(render).join('')+'</div>';
  const beginDemo=()=>{
    stop();
    if(!isLegacy(gameId))return;
    if(gameId==='tictactoe'||gameId==='siga')demo={cells:Array(9).fill(''),turn:'X',finished:false};
    if(gameId==='connect4')demo={cells:Array(42).fill(''),turn:'R',finished:false};
    if(gameId==='memory')demo={cards:[0,0,1,1,2,2,3,3].sort(()=>Math.random()-.5),opened:[],found:[],moves:0,locked:false};
    if(gameId==='ludo')demo={pos:[0,0],turn:0,dice:0,finished:false};
    if(gameId==='merge2048'){demo={cells:Array(16).fill(0),moves:0};spawn();spawn();}
    if(gameId==='wordScramble'){const words=['مكتبة','رواية','قراءة','قصيدة','كتاب'];const word=words[Math.floor(Math.random()*words.length)];demo={word,shown:[...word].sort(()=>Math.random()-.5).join(''),tries:0};if(demo.shown===word)demo.shown=[...word].reverse().join('');}
    if(gameId==='snake'){
      demo={parts:[{x:3,y:4},{x:2,y:4}],dir:{x:1,y:0},food:{x:6,y:4},score:0,finished:false};
      interval=setInterval(snakeTick,550);
    }
    paintPreview();
  };
  function spawn(){const empty=demo.cells.map((v,i)=>v?-1:i).filter(x=>x>=0);if(empty.length)demo.cells[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<.85?2:4}
  function tttWinner(cells){for(const [a,b,c] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])if(cells[a]&&cells[a]===cells[b]&&cells[b]===cells[c])return cells[a];return''}
  function c4Win(cells,x,y,v){for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){let count=1;for(const sign of [-1,1]){let nx=x+dx*sign,ny=y+dy*sign;while(nx>=0&&nx<7&&ny>=0&&ny<6&&cells[ny*7+nx]===v){count++;nx+=dx*sign;ny+=dy*sign}}if(count>=4)return true}return false}
  function snakeTick(){if(gameId!=='snake'||!demo||demo.finished){stop();return}const s=demo,head={x:s.parts[0].x+s.dir.x,y:s.parts[0].y+s.dir.y};if(head.x<0||head.x>=8||head.y<0||head.y>=8||s.parts.some(p=>p.x===head.x&&p.y===head.y)){s.finished=true;stop();paintPreview();return}s.parts.unshift(head);if(head.x===s.food.x&&head.y===s.food.y){s.score++;let candidates=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(!s.parts.some(p=>p.x===x&&p.y===y))candidates.push({x,y});if(candidates.length)s.food=candidates[Math.floor(Math.random()*candidates.length)];else{s.finished=true;stop()}}else s.parts.pop();paintPreview()}
  function move2048(direction){if(!demo)return;const old=demo.cells.join(',');for(let i=0;i<4;i++){const indexes=[0,1,2,3].map(t=>direction==='left'?i*4+t:direction==='right'?i*4+3-t:direction==='up'?t*4+i:(3-t)*4+i);let vals=indexes.map(j=>demo.cells[j]).filter(Boolean);for(let j=0;j<vals.length-1;j++)if(vals[j]===vals[j+1]){vals[j]*=2;vals.splice(j+1,1)}indexes.forEach((p,j)=>demo.cells[p]=vals[j]||0)}if(demo.cells.join(',')!==old){spawn();demo.moves++}paintPreview()}
  function paintPreview(){
    const out=$('#rgPreviewBoard');if(!out)return;
    if(!isLegacy(gameId)){
      stop();
      out.innerHTML='<div class="rg-future">هذه اللعبة لسه قيد التصميم، ومش هنظهر تجربة لعب شكلية أو ندي نقاط قبل اكتمال محركها. اختر لعبة من الثمانية القديمة لتجربة فعلية مصغرة. لعبة 18 لها محرر مشاهد ومسودة أسفل الإعدادات.</div>';
      previewStatus('معاينة غير متاحة حتى اكتمال اللعبة');$('#rgDemoRestart').hidden=true;return;
    }
    $('#rgDemoRestart').hidden=false;
    if(!demo){out.innerHTML='<div class="rg-future">اضغط «ابدأ التجربة» لتلعب نسخة مصغرة وآمنة، بدون نقاط عضوية أو تغيير نتائج العملاء.</div>';previewStatus('التجربة مستقلة عن حسابات الزوار');$('#rgDemoRestart').textContent='ابدأ التجربة';return;}
    $('#rgDemoRestart').textContent='إعادة التجربة';
    if(gameId==='tictactoe'||gameId==='siga'){
      out.innerHTML=board(demo.cells,3,(v,i)=>'<button type="button" data-rg-cell="'+i+'" '+(v||demo.finished?'disabled':'')+'>'+esc(v||'·')+'</button>');
      previewStatus(demo.finished?'انتهى الدور أو اكتمل الصف':'الدور: '+demo.turn+' · اضغط مربعًا');return;
    }
    if(gameId==='connect4'){
      const cells=demo.cells.map((v,i)=>'<button type="button" data-rg-column="'+(i%7)+'" class="rg-c4" data-piece="'+v+'" aria-label="العمود '+(i%7+1)+'"></button>');
      out.innerHTML=board(cells,7,v=>v);previewStatus(demo.finished?'تم تحديد الفائز':'الدور: '+(demo.turn==='R'?'الأحمر':'الأصفر'));return;
    }
    if(gameId==='memory'){
      out.innerHTML=board(demo.cards,4,(v,i)=>'<button type="button" data-rg-memory="'+i+'" '+(demo.found.includes(i)?'disabled':'')+'>'+(demo.opened.includes(i)||demo.found.includes(i)?['📚','⭐','📖','🌙'][v]:'؟')+'</button>');
      previewStatus('الأزواج: '+demo.found.length/2+' / 4 · المحاولات: '+demo.moves);return;
    }
    if(gameId==='ludo'){
      out.innerHTML='<div class="rg-progress"><span>🔴 '+demo.pos[0]+'/20</span><span>🟡 '+demo.pos[1]+'/20</span><button type="button" data-rg-roll>ارمِ النرد 🎲</button></div>';
      previewStatus('الدور: '+(demo.turn+1)+' · آخر نرد: '+(demo.dice||'—')+(demo.finished?' · انتهت الجولة':''));return;
    }
    if(gameId==='merge2048'){
      out.innerHTML=board(demo.cells,4,(v,i)=>'<button type="button" disabled class="rg-tile" aria-label="خلية '+(i+1)+'">'+(v||'')+'</button>')+'<div class="rg-progress" style="margin-top:10px"><button type="button" data-rg-direction="up">↑</button><button type="button" data-rg-direction="left">←</button><button type="button" data-rg-direction="down">↓</button><button type="button" data-rg-direction="right">→</button></div>';
      previewStatus('الحركات: '+demo.moves);return;
    }
    if(gameId==='wordScramble'){
      out.innerHTML='<div class="rg-progress"><strong style="font-size:24px;letter-spacing:5px">'+esc(demo.shown)+'</strong></div><div class="rg-progress" style="margin-top:11px"><input style="width:150px" type="text" id="rgWordInput" placeholder="اكتب الكلمة"><button type="button" data-rg-word>تحقق</button></div>';
      previewStatus('رتب الحروف · المحاولات '+demo.tries);return;
    }
    if(gameId==='snake'){
      let cells=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)cells.push({x,y});
      out.innerHTML=board(cells,8,(p,i)=>'<button type="button" disabled style="min-height:17px;aspect-ratio:1;border-radius:3px;font-size:10px;padding:0;background:'+(demo.parts.some(b=>b.x===p.x&&b.y===p.y)?'#377f62':(demo.food.x===p.x&&demo.food.y===p.y)?'#d1604b':'#e5d7ba')+'">'+(demo.food.x===p.x&&demo.food.y===p.y?'●':'')+'</button>')+'<div class="rg-progress" style="margin-top:9px"><button type="button" data-rg-snake="up">↑</button><button type="button" data-rg-snake="left">←</button><button type="button" data-rg-snake="down">↓</button><button type="button" data-rg-snake="right">→</button></div>';
      previewStatus(demo.finished?'انتهت الجولة · النتيجة '+demo.score:'اجمع الطعام · النتيجة '+demo.score);return;
    }
  }
  function handleDemo(event){
    if(!demo||!isLegacy(gameId))return;
    const cell=event.target.closest('[data-rg-cell]');
    if(cell){const n=Number(cell.dataset.rgCell);if(demo.cells[n]||demo.finished)return;demo.cells[n]=demo.turn;const winner=tttWinner(demo.cells);if(winner||demo.cells.every(Boolean)){demo.finished=true;paintPreview();previewStatus(winner?'فاز '+winner:'تعادل')}else{demo.turn=demo.turn==='X'?'O':'X';paintPreview()}return;}
    const col=event.target.closest('[data-rg-column]');
    if(col&&!demo.finished){const c=Number(col.dataset.rgColumn);for(let y=5;y>=0;y--)if(!demo.cells[y*7+c]){demo.cells[y*7+c]=demo.turn;const winner=c4Win(demo.cells,c,y,demo.turn);if(winner)demo.finished=true;else demo.turn=demo.turn==='R'?'Y':'R';paintPreview();if(winner)previewStatus('فاز اللاعب '+demo.turn);return}return;}
    const memory=event.target.closest('[data-rg-memory]');
    if(memory){const i=Number(memory.dataset.rgMemory);if(demo.locked||demo.found.includes(i)||demo.opened.includes(i))return;demo.opened.push(i);paintPreview();if(demo.opened.length===2){demo.moves++;demo.locked=true;const [a,b]=demo.opened;if(demo.cards[a]===demo.cards[b]){demo.found.push(a,b);demo.opened=[];demo.locked=false;paintPreview()}else setTimeout(()=>{if(gameId==='memory'&&demo){demo.opened=[];demo.locked=false;paintPreview()}},700)}return;}
    if(event.target.closest('[data-rg-roll]')&&!demo.finished){const n=1+Math.floor(Math.random()*6),who=demo.turn;demo.dice=n;demo.pos[who]=Math.min(20,demo.pos[who]+n);if(demo.pos[who]>=20)demo.finished=true;else demo.turn=1-who;paintPreview();return;}
    if(event.target.closest('[data-rg-word]')){const input=$('#rgWordInput');demo.tries++;const correct=input&&input.value.trim()===demo.word;paintPreview();if(correct)previewStatus('إجابة صحيحة! الكلمة: '+demo.word);else previewStatus('إجابة غير صحيحة، جرّب مجددًا');return;}
    const move=event.target.closest('[data-rg-direction]');if(move){move2048(move.dataset.rgDirection);return;}
    const snake=event.target.closest('[data-rg-snake]');if(snake){const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}},dir=dirs[snake.dataset.rgSnake];if(dir&&!(dir.x===-demo.dir.x&&dir.y===-demo.dir.y))demo.dir=dir;}
  }
  async function shrinkImage(file){
    if(!file||!file.type.startsWith('image/')||file.size>8*1024*1024)throw Error('اختار صورة حتى 8MB');
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=url;await img.decode();const ratio=Math.min(1,680/img.width,440/img.height);
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      let data=canvas.toDataURL('image/webp',.7);
      if(data.length>210000)data=canvas.toDataURL('image/jpeg',.46);
      if(data.length>250000)throw Error('الصورة كبيرة بعد الضغط؛ استخدم صورة أصغر');
      return data;
    }finally{URL.revokeObjectURL(url)}
  }
  function renderScenes(){
    const editor=$('#rgSceneEditor');if(!editor)return;
    editor.hidden=gameId!=='adventure18';if(editor.hidden)return;
    const scenes=Array.isArray(state(gameId).scenes)?state(gameId).scenes:[];
    const insertion=$('#rgSceneInsert');if(insertion){const prev=insertion.value;insertion.innerHTML='<option value="end">بعد آخر مشهد</option>'+scenes.map((scene,i)=>'<option value="'+i+'">قبل المشهد '+(i+1)+' — '+esc(scene.title)+'</option>').join('');if([...insertion.options].some(option=>option.value===prev))insertion.value=prev;}
    const host=$('#rgSceneList');host.innerHTML=scenes.map((scene,i)=>'<div class="rg-scene-row"><img src="'+esc(scene.image||'assets/rafawy-mascot.png')+'" alt="مشهد '+(i+1)+'"><div><strong>'+(i+1)+'. '+esc(scene.title||'مشهد جديد')+'</strong><small>'+esc(String(scene.text||'').slice(0,120))+'</small></div><div class="rg-actions"><button type="button" data-rg-scene="edit" data-rg-index="'+i+'">تعديل</button><button type="button" data-rg-scene="up" data-rg-index="'+i+'" aria-label="تحريك لأعلى">↑</button><button type="button" data-rg-scene="down" data-rg-index="'+i+'" aria-label="تحريك لأسفل">↓</button><button type="button" data-rg-scene="remove" data-rg-index="'+i+'">حذف</button></div></div>').join('')||'<p class="rg-note">لسه مفيش مشاهد. اضغط «إضافة مشهد» وسيتم إضافته لنهاية الفصل. تقدر تغيّر ترتيبه أو تحذفه لاحقًا.</p>';
  }
  const showStatus=message=>{const el=$('#rgSceneStatus');if(el)el.textContent=message};
  async function addScene(){
    const title=$('#rgSceneTitle').value.trim(),text=$('#rgSceneText').value.trim();
    if(!title||!text){showStatus('اكتب عنوان المشهد والحوار أو الحدث الأول.');return}
    if(state('adventure18').scenes?.length>=35){showStatus('وصلت للحد المحلي (35 مشهدًا).');return}
    const file=$('#rgSceneImage').files[0];let image='';
    try{if(file)image=await shrinkImage(file)}catch(e){showStatus(e.message);return}
    const scenes=state('adventure18').scenes||(state('adventure18').scenes=[]),existing=Number.isInteger(editingSceneIndex)?scenes[editingSceneIndex]:null;
    const rawUrl=$('#rgSceneImageUrl').value.trim();
    if(!image&&rawUrl){if(!(/^(?:assets\/|\/assets\/|data:image\/|https:\/\/)/i.test(rawUrl))){showStatus('استخدم مسار صورة من assets/ أو رابط HTTPS مباشرًا.');return;}image=rawUrl;}
    const entry={id:existing?.id||'scene-'+Date.now()+'-'+scenes.length,title,text,image:image||existing?.image||'',effect:$('#rgSceneEffect').value};
    const oldScenes=scenes.map(item=>({...item}));
    if(existing)scenes[editingSceneIndex]=entry;else {const pos=$('#rgSceneInsert').value==='end'?scenes.length:num($('#rgSceneInsert').value,0,scenes.length,scenes.length);scenes.splice(pos,0,entry)}
    if(JSON.stringify(scenes).length>850000){scenes.splice(0,scenes.length,...oldScenes);showStatus('مساحة صور القصة كبيرة على التخزين المحلي. استخدم صورًا موجودة في assets/ أو خفّض حجم الصور، ولا تحذف النسخة القديمة.');return}
    editingSceneIndex=null;$('#rgSceneAdd').textContent='إضافة مشهد للمسودة';$('#rgSceneTitle').value='';$('#rgSceneText').value='';$('#rgSceneImage').value='';$('#rgSceneImageUrl').value='';
    renderScenes();showStatus('اتحفظ التعديل في المسودة. اضغط حفظ إعدادات الألعاب لتثبيته في بيانات الموقع.');
  }
  function editScene(event){
    const btn=event.target.closest('[data-rg-scene]');if(!btn)return;
    const scenes=state('adventure18').scenes||[];const i=Number(btn.dataset.rgIndex),a=btn.dataset.rgScene;
    if(!scenes[i])return;
    if(a==='edit'){editingSceneIndex=i;$('#rgSceneTitle').value=scenes[i].title||'';$('#rgSceneText').value=scenes[i].text||'';$('#rgSceneEffect').value=scenes[i].effect||'fade';$('#rgSceneImageUrl').value=/^https:\/\//i.test(scenes[i].image||'')||/^assets\//.test(scenes[i].image||'')?scenes[i].image:'';$('#rgSceneAdd').textContent='تحديث المشهد';showStatus('عدّل النص أو اختر صورة جديدة، ثم اضغط تحديث المشهد.');return}
    if(a==='remove'){scenes.splice(i,1);editingSceneIndex=null;$('#rgSceneAdd').textContent='إضافة مشهد للمسودة';}
    else{const target=i+(a==='up'?-1:1);if(target<0||target>=scenes.length)return;[scenes[i],scenes[target]]=[scenes[target],scenes[i]]}
    renderScenes();showStatus('اتغيّر ترتيب المشاهد في المسودة، احفظ إعدادات الألعاب لتثبيت التعديل.');
  }
  const setup=()=>{
    const host=$('#rafGameStudioP114'),legacy=$('#gameAdminChecks');if(!host||!legacy||!legacy.querySelector('[data-game-allowed]'))return false;
    if(host.dataset.ready)return true;host.dataset.ready='1';settings=readSaved();
    host.innerHTML=`
      <div class="rg-head"><h2>استوديو إدارة الألعاب</h2><span class="rg-pill">التحكم القديم + تنظيم جديد</span></div>
      <p class="rg-note">اختار اللعبة لتظهر صورتها وإعداداتها ومعاينتها. تفعيل الألعاب القديمة ونقاطها الأساسية محفوظ كما كان. أي لعبة جديدة غير مكتملة تبقى مسودة فقط.</p>
      <div class="rg-cols">
        <div class="rg-selector">
          <label>اختيار اللعبة <select id="rgGameSelect" aria-label="اختر لعبة">${CATALOG.map(([id,name],i)=>'<option value="'+id+'">'+esc(name)+(i<8||id==='builder17'?' · متاحة':' · قيد التطوير')+'</option>').join('')}</select></label>
          <div class="rg-visual"><img id="rgGameImage" alt="صورة اللعبة" style="max-width:100%;max-height:200px;width:100%;object-fit:contain;border-radius:10px"><small id="rgGameName"></small></div>
          <p id="rgInfo" class="rg-note"></p>
        </div>
        <div class="rg-settings">
          <div class="rg-wide"><strong>الإعدادات الخاصة باللعبة</strong> <span class="rg-pill" id="rgAvailability"></span></div>
          <label class="rg-wide rg-checkline"><input type="checkbox" id="rgEnabled"> إظهار اللعبة للزوار (المتاحة فقط)</label>
          <label>وقت الجولة (ثانية) <input type="number" id="rgTime" min="0" max="3600" step="15" value="0"></label>
          <label>نقاط الفوز الخاصة <input type="number" id="rgPoints" min="0" max="100" placeholder="استخدم العامة"></label>
          <label>المستوى الافتراضي <select id="rgDifficulty"><option value="easy">سهل</option><option value="normal">متوسط</option><option value="hard">صعب</option></select></label>
          <div><label class="rg-checkline"><input type="checkbox" id="rgMotion" checked> السماح بالحركات</label><label class="rg-checkline"><input type="checkbox" id="rgSound"> السماح بالصوت</label></div>
          <p class="rg-note rg-wide">الوقت والنقاط الخاصة متصلان بقواعد الألعاب القديمة عند حفظ الإعدادات. مستوى الصعوبة والصوت والحركات إعدادات تصميمية للألعاب الجديدة وليست تغييرًا تلقائيًا لكل محرك قديم.</p>
          <p class="rg-note rg-wide" id="rgStudioNote" aria-live="polite"></p>
        </div>
      </div>
      <div class="rg-demo" aria-label="تجربة آمنة للعبة المختارة">
        <div class="rg-demo-title"><strong>معاينة المالك المصغرة</strong><button type="button" id="rgDemoRestart" class="rg-neutral">ابدأ التجربة</button></div>
        <div id="rgPreviewBoard"></div><div class="rg-status" id="rgPreviewStatus" role="status"></div>
      </div>
      <div class="rg-story" id="rgSceneEditor" hidden>
        <h3>صانع مغامرات رفاوي — محرر المشاهد والمسودة</h3><p class="rg-note">أضف صورة وخطوة جديدة في أي وقت، وغيّر ترتيب المشاهد. هذه مسودة قديمة؛ محرر الفروع وتجربة اللاعب متاحان أسفلها للاختبار المحلي. الصور تحفظ مضغوطة مع إعدادات الموقع على نفس الجهاز.</p>
        <div class="rg-input-group"><label>عنوان المشهد<input id="rgSceneTitle" maxlength="90" placeholder="الممر السري"></label><label>حركة المشهد<select id="rgSceneEffect"><option value="fade">ظهور تدريجي</option><option value="pan">تحريك الخلفية</option><option value="zoom">تكبير بطيء</option><option value="slide">دخول جانبي</option></select></label></div>
        <label>الحوار أو الحدث<textarea id="rgSceneText" rows="3" maxlength="2500" placeholder="رفاوي فتح الباب فظهر ..."></textarea></label>
        <label>صورة المشهد (اختياري) <input id="rgSceneImage" type="file" accept="image/png,image/jpeg,image/webp"></label>
        <div class="rg-input-group"><label>أو مسار صورة الموقع / رابط HTTPS<input id="rgSceneImageUrl" placeholder="assets/scenes/chapter1.webp"></label><label>موضع إضافة المشهد<select id="rgSceneInsert"><option value="end">بعد آخر مشهد</option></select></label></div>
        <div class="rg-actions"><button type="button" id="rgSceneAdd">إضافة مشهد للمسودة</button><button type="button" class="rg-neutral" id="rgScenePreview">استعراض تسلسل المشاهد</button></div>
        <p class="rg-note" id="rgSceneStatus" role="status"></p><div id="rgSceneList" class="rg-scenes"></div>
        <div id="rgSceneSlide" hidden class="rg-demo" aria-live="polite"></div>
      </div>
    `;
    $('#rgGameSelect').addEventListener('change',e=>selectGame(e.target.value));
    $('#rgDemoRestart').addEventListener('click',beginDemo);
    $('#rgPreviewBoard').addEventListener('click',handleDemo);
    $('#rgSceneAdd').addEventListener('click',addScene);
    $('#rgSceneList').addEventListener('click',editScene);
    $('#rgScenePreview').addEventListener('click',()=>{
      const scenes=state('adventure18').scenes||[];if(!scenes.length){showStatus('أضف مشهدًا أولًا.');return}
      const s=scenes[sceneIndex%scenes.length],slide=$('#rgSceneSlide');
      slide.hidden=false;slide.innerHTML='<div class="rg-progress">'+(s.image?'<img src="'+esc(s.image)+'" alt="صورة مشهد" style="max-width:240px;max-height:150px;object-fit:cover;border-radius:10px">':'')+'<div><strong>'+esc(s.title)+'</strong><p>'+esc(s.text)+'</p><small>حركة: '+esc(s.effect)+'</small></div></div>';
      sceneIndex++;
    });
    $('#rgEnabled').addEventListener('change',()=>{const old=legacy.querySelector('[data-game-allowed="'+gameId+'"]');if(old)old.checked=$('#rgEnabled').checked;});
    ['#rgTime','#rgPoints','#rgDifficulty','#rgMotion','#rgSound'].forEach(s=>$(s).addEventListener('change',saveControls));
    selectGame('tictactoe');return true;
  };
  window.RAF_GAME_STUDIO_P114={snapshot:()=>{if($('#rgGameSelect'))saveControls();return structuredCloneSafe(settings)},catalog:CATALOG.map(row=>row.slice(0,2)),legacyCount:LEGACY.length};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{if(!setup()){const target=$('#gameAdminChecks');if(target){const observer=new MutationObserver(()=>{if(setup())observer.disconnect()});observer.observe(target,{childList:true})}}},{once:true});
  else if(!setup()){const target=$('#gameAdminChecks');if(target){const observer=new MutationObserver(()=>{if(setup())observer.disconnect()});observer.observe(target,{childList:true})}}
})();
