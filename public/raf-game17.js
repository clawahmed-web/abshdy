(function(){
  'use strict';
  /* Library builder: a small shop game. Stock shelves, serve walking customers before the timer ends,
     chain sales for combos, reach each day's coin goal, buy upgrades. Coins and score are game-only, no membership points. */
  var GENRES=[{n:'رواية',c:'#a8452f'},{n:'شعر',c:'#7a4a8a'},{n:'علوم',c:'#2f6f8a'},{n:'أطفال',c:'#b0782a'},{n:'تاريخ',c:'#5b7a2f'}];
  var FACES=['🧑','👩','👴','👧','🧔','👩‍🎓','🧑‍🏫','👨‍🎤'],SHIRTS=['#4a7fb5','#b5524a','#4aa07a','#a07a4a','#7a4aa0','#c9a45c'];
  var PRICE=10,SLOTS=5,DAYS=10,SPEED_BASE=12;
  var $=function(i){return document.getElementById(i)};
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var st={day:1,wallet:0,score:0,up:{shelves:0,clock:0,decor:0,helper:0},walletAtDayStart:0,scoreAtDayStart:0};
  var books=[],shelves=[],sel=null,phase='menu',dayCoins=0,goal=0,time=0,combo=0,lastSale=0,front=null,queue=[],timers=[],arrivals=0,restockT=0,busy=false;
  /* p57: drag & drop + wrong-book penalty */
  var WRONG_PENALTY=20,drag=null,ghost=null,suppressClick=false;
  var pref={sfx:load('g17-sfx','1')==='1',music:false};
  /* p194: every number the game uses lives in V. Defaults below, overridden by the values the
     admin saves on the server (GET /api/b/game-values, section builder17). */
  var V_DEF={g:{price:10,comboStep:0.5,comboMax:4,patBonus:5,scorePerCoin:10,wrongPenalty:20,wrongCoins:5,patience:12,decorPatience:2,restockEvery:7,clockUp:8,rushFactor:2,rushMult:2,rarePrice:40,shipmentSize:3,preBonus:20,star2:1.25,star3:1.6,
    costShelf1:50,costShelf2:90,costClock1:40,costClock2:70,costClock3:100,costDecor1:60,costDecor2:100,costHelper:120},
    stages:[
    {goal:40,time:60,rushPct:0,rarePct:0,damaged:0,shipmentAt:0,preArrange:0,reward:15},
    {goal:70,time:60,rushPct:0,rarePct:0,damaged:0,shipmentAt:0,preArrange:0,reward:20},
    {goal:100,time:58,rushPct:15,rarePct:0,damaged:1,shipmentAt:0,preArrange:0,reward:25},
    {goal:130,time:56,rushPct:20,rarePct:10,damaged:1,shipmentAt:30,preArrange:1,reward:30},
    {goal:160,time:54,rushPct:25,rarePct:10,damaged:2,shipmentAt:30,preArrange:0,reward:40},
    {goal:200,time:52,rushPct:30,rarePct:15,damaged:2,shipmentAt:28,preArrange:1,reward:45},
    {goal:240,time:50,rushPct:35,rarePct:15,damaged:3,shipmentAt:28,preArrange:0,reward:50},
    {goal:290,time:48,rushPct:40,rarePct:20,damaged:3,shipmentAt:26,preArrange:1,reward:60},
    {goal:340,time:46,rushPct:45,rarePct:20,damaged:3,shipmentAt:26,preArrange:0,reward:70},
    {goal:400,time:44,rushPct:50,rarePct:25,damaged:4,shipmentAt:24,preArrange:1,reward:100}]};
  var V=JSON.parse(JSON.stringify(V_DEF));
  function applyValues(j){
    var src=j&&j.builder17;if(!src)return;
    var n=function(v,d){v=Number(v);return isFinite(v)&&v>=0?v:d};
    Object.keys(V_DEF.g).forEach(function(k){V.g[k]=n(src.g&&src.g[k],V_DEF.g[k])});
    if(Array.isArray(src.stages)&&src.stages.length){
      V.stages=src.stages.slice(0,30).map(function(r,i){var d=V_DEF.stages[Math.min(i,V_DEF.stages.length-1)];var o={};Object.keys(d).forEach(function(k){o[k]=n(r&&r[k],d[k])});return o});
    }
    PRICE=V.g.price;WRONG_PENALTY=V.g.wrongPenalty;DAYS=V.stages.length;SPEED_BASE=V.g.patience;
    UPS.forEach(function(u){var g=V.g;u.cost=u.k==='shelves'?[g.costShelf1,g.costShelf2]:u.k==='clock'?[g.costClock1,g.costClock2,g.costClock3]:u.k==='decor'?[g.costDecor1,g.costDecor2]:[g.costHelper];if(u.k==='clock')u.d='+'+g.clockUp+' ثواني كل مرحلة'});
  }
  function loadValues(cb){try{fetch('/api/b/game-values',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){applyValues(j);if(cb)cb()}).catch(function(){if(cb)cb()})}catch(_){if(cb)cb()}}
  var stage=V.stages[0],shipDone=false,pre=null;
  function tip(id,title,text,after){
    if(load('g17-tip-'+id,'')==='1'){if(after)after();return}
    save('g17-tip-'+id,'1');
    overlay(function(c){c.appendChild(el('div','💡','big'));c.appendChild(el('h2',title));c.appendChild(el('p',text));c.appendChild(btn('فهمت',function(){hideOverlay();if(after)after()}))});
  }
  function load(k,d){try{return localStorage.getItem(k)||d}catch(_){return d}}function save(k,v){try{localStorage.setItem(k,v)}catch(_){}}
  function rnd(n){return Math.floor(Math.random()*n)}
  function shelfCount(){return 3+st.up.shelves}
  /* ---- sound (synthesized, no files) ---- */
  var ac=null,musicTimer=0,step=0;
  function ctx(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(_){}}if(ac&&ac.state==='suspended')ac.resume();return ac}
  function tone(f,d,type,vol,when){var a=ctx();if(!a)return;var t=a.currentTime+(when||0),o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||0.15,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+0.02)}
  function sfx(k){
    if(!pref.sfx)return;
    if(k==='click')tone(520,.06,'square',.06);
    else if(k==='place'){tone(220,.09,'triangle',.18);tone(330,.08,'triangle',.1,.05)}
    else if(k==='sell'){tone(880,.1,'sine',.18);tone(1320,.16,'sine',.16,.08)}
    else if(k==='combo'){[660,880,1100,1320].forEach(function(f,i){tone(f,.12,'sine',.14,i*.06)})}
    else if(k==='wrong'){tone(150,.22,'sawtooth',.12)}
    else if(k==='angry'){tone(200,.15,'square',.08);tone(140,.25,'square',.08,.12)}
    else if(k==='win'){[523,659,784,1047].forEach(function(f,i){tone(f,.22,'triangle',.18,i*.14)})}
    else if(k==='lose'){[392,330,262,196].forEach(function(f,i){tone(f,.28,'triangle',.16,i*.18)})}
    else if(k==='buy'){tone(700,.08,'square',.1);tone(1000,.12,'square',.1,.08)}
    else if(k==='tick')tone(900,.04,'square',.05);
  }
  var MEL=[262,330,392,330,294,349,440,349,262,330,392,523,440,392,330,294];
  function musicOn(on){pref.music=on;$('g17Music').setAttribute('aria-pressed',on?'true':'false');clearInterval(musicTimer);if(on){ctx();musicTimer=setInterval(function(){var f=MEL[step++%MEL.length];tone(f,.32,'triangle',.05);if(step%4===1)tone(f/2,.5,'sine',.05)},320)}}
  /* ---- helpers ---- */
  function say(t){$('g17RafSay').textContent=t}
  function mood(m){$('g17RafMood').textContent=m}
  function react(cls){var r=$('g17RafBox');r.classList.remove('cheer','oops');void r.offsetWidth;r.classList.add(cls)}
  function msg(t){$('g17Msg').textContent=t||''}
  function fly(text,el){var r=el.getBoundingClientRect(),f=document.createElement('div');f.className='g17-fly';f.textContent=text;f.style.left=(r.left+r.width/2-14)+'px';f.style.top=r.top+'px';document.body.appendChild(f);setTimeout(function(){f.remove()},1000)}
  function later(fn,ms){var id=setTimeout(fn,ms);timers.push(id);return id}
  function clearTimers(){timers.forEach(clearTimeout);timers=[];clearInterval(tick)}
  function hud(){
    $('g17Day').textContent=st.day+'/'+DAYS;$('g17Coins').textContent='🪙 '+st.wallet;$('g17Score').textContent=st.score;
    $('g17GoalTxt').textContent=dayCoins+' / '+goal;$('g17GoalBar').style.width=Math.min(100,goal?dayCoins/goal*100:0)+'%';
    var t=$('g17Time');t.textContent=phase==='sell'?Math.max(0,Math.ceil(time))+'ث':'--';t.classList.toggle('low',phase==='sell'&&time<=10);
    $('g17Combo').textContent='x'+Math.max(1,combo);
    $('g17Lamp').hidden=st.up.decor<1;$('g17Plant').hidden=st.up.decor<1;$('g17Plant2').hidden=st.up.decor<2;$('g17Helper').hidden=!st.up.helper;
  }
  /* ---- day flow ---- */
  function startDay(){
    clearTimers();phase='stock';sel=null;front=null;queue=[];busy=false;combo=0;dayCoins=0;arrivals=0;
    $('g17Lane').textContent='';
    stage=V.stages[Math.min(st.day,V.stages.length)-1];goal=stage.goal;time=stage.time+V.g.clockUp*st.up.clock;shipDone=false;pre=null;
    st.walletAtDayStart=st.wallet;st.scoreAtDayStart=st.score;
    shelves=[];for(var s=0;s<shelfCount();s++)shelves.push([]);
    var count=Math.min(shelfCount()*SLOTS-2,10+st.day*2+st.up.shelves*2);books=[];
    for(var i=0;i<count;i++)books.push({id:i,g:GENRES[rnd(GENRES.length)],at:-1,fresh:false});
    if(stage.rarePct>0){var nr=Math.max(1,Math.round(count*stage.rarePct/100));for(var r=0;r<nr&&r<books.length;r++)books[r].rare=true}
    for(var d=0;d<stage.damaged;d++)books.push({id:count+d,g:GENRES[rnd(GENRES.length)],at:-1,fresh:false,dmg:true});
    if(stage.preArrange){pre={shelf:rnd(shelfCount()),g:GENRES[rnd(GENRES.length)]}}
    $('g17Open').hidden=false;$('g17Auto').hidden=false;$('g17Open').disabled=true;
    msg('المرحلة '+st.day+': هدفك '+goal+' عملة في '+time+' ثانية. رتّب الكتب على الرفوف الأول.'+(pre?' طلب خاص: رتّب رف '+(pre.shelf+1)+' كله كتب '+pre.g.n+' (3 كتب على الأقل) قبل ما تفتح عشان مكافأة '+V.g.preBonus+' عملة.':''));say('يلا نرتّب المكتبة!');mood('🙂');
    render();hud();hideOverlay();
    var tips=[];
    if(stage.damaged)tips.push(['dmg','كتاب تالف 🩹','في كتب تالفة وسط الكتب. مبتتباعش. اضغط عليها عشان تترمي.']);
    if(stage.rarePct)tips.push(['rare','كتاب نادر ⭐','الكتب اللي عليها ⭐ نادرة وسعرها كبير ('+V.g.rarePrice+' عملة). زبون بيطلب "كتاب نادر" مش بيرضى بغير كتاب ⭐. خلّي كتاب نادر عندك.']);
    if(stage.rushPct)tips.push(['rush','زبون مستعجل ⚡','الزبون اللي عليه ⚡ صبره بيخلص أسرع '+V.g.rushFactor+' مرة، بس بيدفع '+V.g.rushMult+' أضعاف. اخدمه الأول.']);
    if(stage.shipmentAt)tips.push(['ship','شحنة جديدة 📦','في وسط المرحلة بتوصل شحنة كتب مرة واحدة. حطها على الرفوف بسرعة.']);
    if(pre)tips.push(['pre','طلب رف خاص 🗂️','قبل ما تفتح، رتّب رف معيّن على نوع واحد. لو عملتها بتاخد مكافأة عملات.']);
    (function next(){var t=tips.shift();if(t)tip(t[0],t[1],t[2],next)})();
  }
  function placeBook(b,i){shelves[i].push(b);b.at=i;b.fresh=true;sfx('place')}
  function autoArrange(){
    books.filter(function(b){return b.at<0}).forEach(function(b){
      var t=shelves.map(function(s,i){return i}).filter(function(i){return shelves[i].length<SLOTS}).sort(function(a,c){return shelves[a].length-shelves[c].length})[0];
      if(t!==undefined)placeBook(b,t)});
    sel=null;render();checkReady();
  }
  function checkReady(){
    var all=books.every(function(b){return b.at>=0});
    if(phase==='stock'){$('g17Open').disabled=!all;if(all)say('كله جاهز! اضغط "افتح المكتبة".')}
  }
  function openShop(){
    if(phase!=='stock')return;ctx();sfx('click');phase='sell';$('g17Open').hidden=true;$('g17Auto').hidden=true;
    msg('المكتبة اتفتحت! اخدم الزباين بسرعة.');say('أهلاً بالزباين!');
    if(pre){var sh=shelves[pre.shelf]||[];if(sh.length>=3&&sh.every(function(b){return b.g===pre.g})){st.wallet+=V.g.preBonus;msg('رف '+(pre.shelf+1)+' متظبط زي الطلب! +'+V.g.preBonus+' 🪙');fly('+'+V.g.preBonus+' 🪙',$('g17Shelves'))}else msg('رف '+(pre.shelf+1)+' ما اتظبطش على '+pre.g.n+'. مفيش مكافأة المرة دي.');}
    tickStart();restockT=0;spawn();later(spawn,1500);
    render();hud();
  }
  var tick=0,last=0;
  function tickStart(){last=Date.now();tick=setInterval(loop,100)}
  function loop(){
    var now=Date.now(),dt=(now-last)/1000;last=now;if(phase!=='sell')return;
    var prevSec=Math.ceil(time);time-=dt;if(time<=10&&Math.ceil(time)!==prevSec&&time>0)sfx('tick');
    if(front&&!busy){front.pat-=100/(SPEED_BASE+V.g.decorPatience*st.up.decor)*dt*(front.rush?V.g.rushFactor:1);setPat(front);moodOf(front);
      if(front.pat<=0){angry(front)}}
    restockT+=dt;if(restockT>=V.g.restockEvery){restockT=0;restock()}
    if(stage.shipmentAt>0&&!shipDone&&time<=stage.shipmentAt){shipDone=true;shipment()}
    if(combo&&now-lastSale>5000){combo=0}
    hud();
    if(time<=0)endDay('time');
  }
  function shipment(){
    var free=0;shelves.forEach(function(s){free+=SLOTS-s.length});var tray=books.filter(function(b){return b.at<0}).length;
    var n=Math.min(V.g.shipmentSize,Math.max(0,free-tray));if(n<=0)return;
    for(var i=0;i<n;i++)books.push({id:books.length+rnd(1000),g:GENRES[rnd(GENRES.length)],at:-1,fresh:true});
    sfx('place');say('وصلت شحنة 📦 '+n+' كتب جديدة!');msg('شحنة جديدة وصلت. حطها على الرفوف.');render();
  }
  function restock(){
    var free=0;shelves.forEach(function(s){free+=SLOTS-s.length});var tray=books.filter(function(b){return b.at<0}).length;
    if(free-tray<=0||tray>=4)return;
    books.push({id:books.length+rnd(1000),g:GENRES[rnd(GENRES.length)],at:-1,fresh:true});say('وصلت شحنة كتب جديدة!');render();
  }
  /* ---- customers ---- */
  var SLOT_X=[30,46,58];
  function stockGenres(){var o={};shelves.forEach(function(s){s.forEach(function(b){o[b.g.n]=b.g})});return Object.keys(o).map(function(k){return o[k]})}
  function spawn(){
    if(phase!=='sell')return;if(queue.length+(front?1:0)>=3)return;
    var gs=stockGenres();if(!gs.length){return}
    var c={g:gs[rnd(gs.length)],face:FACES[rnd(FACES.length)],pat:100,el:null};
    c.rush=Math.random()*100<stage.rushPct;
    var hasRare=false;shelves.forEach(function(s){s.forEach(function(b){if(b.rare)hasRare=true})});
    c.rare=hasRare&&Math.random()*100<stage.rarePct;
    var e=document.createElement('div');e.className='g17-c';e.style.left='110%';
    var b=document.createElement('div');b.className='b';b.style.background=SHIRTS[rnd(SHIRTS.length)];
    var f=document.createElement('div');f.className='f';f.textContent=c.face;
    var la=document.createElement('i');la.className='l a';var lb=document.createElement('i');lb.className='l b2';
    var bub=document.createElement('div');bub.className='bub';bub.textContent='';
    var pat=document.createElement('div');pat.className='pat';pat.appendChild(document.createElement('i'));
    b.appendChild(la);b.appendChild(lb);e.appendChild(bub);e.appendChild(f);e.appendChild(b);e.appendChild(pat);
    $('g17Lane').appendChild(e);c.el=e;c.face0=c.face;
    if(!front)advanceTo(c,0);else{queue.push(c);advanceTo(c,queue.length)}
    arrivals++;
  }
  function advanceTo(c,slot){
    var e=c.el;e.classList.toggle('q',slot>0);e.classList.add('walking');void e.offsetWidth;e.style.left=SLOT_X[slot]+'%';
    if(slot===0){front=c;busy=true;e.querySelector('.bub').textContent=(c.rush?'⚡ ':'')+(c.rare?'عايز كتاب نادر ⭐':'عايز كتاب '+c.g.n);if(c.rush)e.classList.add('rush');later(function(){e.classList.remove('walking');busy=false;render();say(c.rare?'زبون عايز كتاب نادر ⭐.':'زبون '+(c.rush?'مستعجل ':'')+'عايز '+c.g.n+'.');},reduce?50:900)}
    else later(function(){e.classList.remove('walking')},reduce?50:900);
  }
  function setPat(c){var i=c.el.querySelector('.pat i');i.style.width=Math.max(0,c.pat)+'%';i.style.background=c.pat>50?'#5b9a3f':c.pat>25?'#d9a02e':'#c0452f'}
  function moodOf(c){var f=c.pat>60?c.face0:c.pat>30?'😐':'😠';var fe=c.el.querySelector('.f');if(fe.textContent!==f&&c.pat>0)fe.textContent=f}
  function leave(c,happy){
    var e=c.el;e.classList.add('walking');e.style.left='115%';
    later(function(){e.remove()},reduce?50:1000);
  }
  function nextInLine(){
    front=null;
    if(queue.length){var c=queue.shift();queue.forEach(function(q,i){advanceTo(q,i+1)});advanceTo(c,0)}
    later(spawn,1200+rnd(1500));
    render();
  }
  function angry(c){
    busy=true;sfx('angry');c.el.querySelector('.f').textContent='😤';c.el.querySelector('.bub').textContent='زهقت!';mood('😟');say('فاتنا زبون!');react('oops');
    combo=0;leave(c,false);later(function(){mood('🙂');nextInLine()},500);
  }
  /* ---- interaction ---- */
  function onShelfBook(b,i,el){
    if(phase==='stock'){var items=shelves[i];items.splice(items.indexOf(b),1);b.at=-1;sel=null;sfx('click');$('g17Open').disabled=true;render();return}
    if(phase!=='sell'||!front||busy)return;
    if(front.rare?b.rare:b.g===front.g)sell(b,i,el);else wrong(el);
  }
  /* p57: a wrong book ends the customer's visit on the spot and costs points. */
  function wrong(el){
    if(!front||busy)return;
    busy=true;var c=front;sfx('wrong');combo=0;
    var loss=Math.min(WRONG_PENALTY,Math.max(0,st.score));
    st.score-=loss;if(st.wallet>0)st.wallet=Math.max(0,st.wallet-V.g.wrongCoins);
    msg(loss?('كتاب غلط! الزبون مشي وخسرت '+loss+' نقطة.'):'كتاب غلط! الزبون مشي.');
    say('ده مش اللي طلبه. الزبون مشي.');mood('😟');react('oops');
    if(el)el.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:260});
    if(loss)fly('-'+loss+' نقطة',el||c.el);
    c.el.querySelector('.f').textContent='😤';c.el.querySelector('.bub').textContent='مش ده!';
    leave(c,false);hud();
    later(function(){mood('🙂');nextInLine()},600);
  }
  function sell(b,i,el){
    busy=true;var c=front,now=Date.now();
    combo=(now-lastSale<5000&&lastSale)?Math.min(combo+1,V.g.comboMax):1;lastSale=now;
    var bonus=c.pat>60?V.g.patBonus:0,base=c.rare?V.g.rarePrice:PRICE,reward=base*(1+(combo-1)*V.g.comboStep)+bonus;if(c.rush)reward*=V.g.rushMult;reward=Math.round(reward);
    dayCoins+=reward;st.wallet+=reward;st.score+=reward*V.g.scorePerCoin;
    sfx(combo>1?'combo':'sell');el.classList.add('sold');fly('+'+reward+' 🪙'+(combo>1?' x'+combo:''),el);
    c.el.querySelector('.f').textContent='😍';c.el.querySelector('.bub').textContent='شكراً!';mood('😍');
    say(combo>1?'كومبو x'+combo+'! ممتاز!':'تمام! بعنا كتاب '+b.g.n+'.');react('cheer');
    var cb=$('g17Combo').parentNode;cb.classList.add('pop');setTimeout(function(){cb.classList.remove('pop')},250);
    hud();
    later(function(){var items=shelves[i];var k=items.indexOf(b);if(k>=0)items.splice(k,1);leave(c,true);mood('🙂');nextInLine();checkEnd()},500);
  }
  function checkEnd(){
    if(phase!=='sell')return;
    if(dayCoins>=goal){endDay('goal');return}
    var stock=0;shelves.forEach(function(s){stock+=s.length});var tray=books.filter(function(b){return b.at<0}).length;
    if(!stock&&!tray)endDay('stock');
  }
  /* ---- p57 drag & drop: works with mouse and touch (pointer events) ---- */
  function shelfIndexOf(b){return b.at}
  function removeFromShelf(b){if(b.at<0)return;var items=shelves[b.at];var k=items.indexOf(b);if(k>=0)items.splice(k,1);b.at=-1}
  function startDrag(ev,b,el){
    if(b.dmg)return;
    if(phase!=='stock'&&phase!=='sell')return;
    if(ev.button!==undefined&&ev.button!==0)return;
    drag={b:b,el:el,x0:ev.clientX,y0:ev.clientY,active:false};
    document.addEventListener('pointermove',onDragMove);
    document.addEventListener('pointerup',onDragEnd,{once:true});
    document.addEventListener('pointercancel',onDragEnd,{once:true});
  }
  function onDragMove(ev){
    if(!drag)return;
    if(!drag.active){
      if(Math.abs(ev.clientX-drag.x0)+Math.abs(ev.clientY-drag.y0)<8)return;
      drag.active=true;
      ghost=drag.el.cloneNode(true);ghost.classList.add('g17-ghost');document.body.appendChild(ghost);
      document.body.classList.add('g17-dragging');
    }
    ghost.style.left=(ev.clientX-20)+'px';ghost.style.top=(ev.clientY-34)+'px';
    Array.prototype.forEach.call(document.querySelectorAll('.dropok'),function(x){x.classList.remove('dropok')});
    var hit=dropTargetAt(ev.clientX,ev.clientY);
    if(hit&&dropAllowed(drag.b,hit))hit.classList.add('dropok');
  }
  /* the customer box wins over whatever overlaps it (mascot, counter) */
  function dropTargetAt(x,y){
    if(phase==='sell'&&front&&front.el){
      var r=front.el.getBoundingClientRect();
      if(x>=r.left-14&&x<=r.right+14&&y>=r.top-34&&y<=r.bottom+14)return front.el;
    }
    var t=document.elementFromPoint(x,y);
    return t&&t.closest('.g17-shelf,.g17-tray,.g17-c');
  }
  function dropAllowed(b,hit){
    if(hit.classList.contains('g17-shelf'))return phase==='stock'?true:true;
    if(hit.classList.contains('g17-tray'))return phase==='stock'&&b.at>=0;
    if(hit.classList.contains('g17-c'))return phase==='sell'&&!!front&&hit===front.el&&b.at>=0;
    return false;
  }
  function onDragEnd(ev){
    document.removeEventListener('pointermove',onDragMove);
    if(!drag)return;
    var moved=drag.active,b=drag.b,srcEl=drag.el;
    if(ghost){ghost.remove();ghost=null}
    document.body.classList.remove('g17-dragging');
    Array.prototype.forEach.call(document.querySelectorAll('.dropok'),function(x){x.classList.remove('dropok')});
    drag=null;
    if(!moved)return;
    suppressClick=true;setTimeout(function(){suppressClick=false},350);
    var t=dropTargetAt(ev.clientX,ev.clientY);
    var shelf=t&&t.closest('.g17-shelf'),tray=t&&t.closest('.g17-tray'),cust=t&&t.closest('.g17-c');
    if(shelf){dropOnShelf(b,Number(shelf.dataset.i),srcEl);return}
    if(tray&&phase==='stock'&&b.at>=0){removeFromShelf(b);sfx('click');render();checkReady();return}
    if(cust&&phase==='sell'&&front&&cust===front.el&&b.at>=0){giveToCustomer(b,srcEl)}
  }
  function dropOnShelf(b,i,srcEl){
    if(i===undefined||isNaN(i))return;
    if(phase==='sell'){if(b.at>=0&&!busy&&front){if(b.g===front.g)sell(b,i,srcEl);else wrong(srcEl)}return}
    if(phase!=='stock')return;
    if(shelves[i].indexOf(b)>=0)return;
    if(shelves[i].length>=SLOTS){msg('الرف ده مليان.');return}
    removeFromShelf(b);placeBook(b,i);msg('');sel=null;render();checkReady();
  }
  function giveToCustomer(b,srcEl){
    if(!front||busy)return;
    if(b.g===front.g)sell(b,b.at,srcEl);else wrong(srcEl);
  }
  /* ---- rendering ---- */
  function bookEl(b){
    var e=document.createElement('button');e.type='button';e.className='g17-book';
    e.style.background=b.dmg?'#8a8a86':b.g.c;e.style.height=(46+(b.id%3)*7)+'px';e.textContent=b.dmg?'🩹 تالف':(b.rare?'⭐ ':'')+b.g.n;if(b.dmg)e.classList.add('dmg');if(b.rare)e.classList.add('rare');e.setAttribute('aria-label',b.dmg?'كتاب تالف — اضغط عشان يترمي':(b.rare?'كتاب نادر ':'كتاب ')+b.g.n+' — اسحبه لرف أو للزبون');
    e.draggable=false;e.addEventListener('pointerdown',function(ev){startDrag(ev,b,e)});
    if(sel===b)e.classList.add('sel');if(b.fresh){e.classList.add('drop');b.fresh=false}
    if(phase==='sell'&&front&&!busy&&st.up.helper&&b.g===front.g)e.classList.add('glow');
    return e;
  }
  function render(){
    var sh=$('g17Shelves'),tr=$('g17Tray');sh.textContent='';tr.textContent='';
    shelves.forEach(function(items,i){
      var d=document.createElement('div');d.className='g17-shelf'+((phase==='stock'||phase==='sell')&&sel&&items.length<SLOTS?' target':'');d.dataset.i=String(i);
      var sm=document.createElement('small');sm.textContent='رف '+(i+1)+' ('+items.length+'/'+SLOTS+')';d.appendChild(sm);
      var row=document.createElement('div');row.className='g17-row';
      items.forEach(function(b){var e=bookEl(b);e.addEventListener('click',function(ev){ev.stopPropagation();if(suppressClick){suppressClick=false;return}onShelfBook(b,i,e)});row.appendChild(e)});
      d.appendChild(row);
      d.addEventListener('click',function(){
        if(!sel||(phase!=='stock'&&phase!=='sell'))return;
        if(items.length>=SLOTS){msg('الرف ده مليان.');return}
        var b=sel;sel=null;placeBook(b,i);msg('');render();checkReady();
      });
      sh.appendChild(d);
    });
    books.filter(function(b){return b.at<0}).forEach(function(b){var e=bookEl(b);e.addEventListener('click',function(){if(suppressClick){suppressClick=false;return}if(phase!=='stock'&&phase!=='sell')return;if(b.dmg){discard(b);return}sfx('click');sel=sel===b?null:b;render()});tr.appendChild(e)});
    if(!books.some(function(b){return b.at<0}))tr.textContent='';
  }
  function discard(b){var k=books.indexOf(b);if(k>=0)books.splice(k,1);sel=null;sfx('click');msg('الكتاب التالف اترمى. مبيتباعش.');say('كتاب تالف اترمى 🩹');render();checkReady()}
  /* ---- overlays ---- */
  function overlay(build){var c=$('g17Card');c.textContent='';build(c);$('g17Overlay').hidden=false;var f=c.querySelector('button');if(f)f.focus()}
  function hideOverlay(){$('g17Overlay').hidden=true}
  function el(tag,txt,cls){var e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e}
  function btn(txt,fn){var b=el('button',txt);b.type='button';b.addEventListener('click',function(){sfx('click');fn()});return b}
  function menu(){
    phase='menu';clearTimers();var best=load('g17-best','0');
    overlay(function(c){c.appendChild(el('div','📚','big'));c.appendChild(el('h2','بنّاء المكتبة'));
      c.appendChild(el('p','رتّب كتبك على الرفوف، اخدم الزباين قبل ما يزهقوا، اجمع عملات كومبو، وطوّر مكتبتك. '+DAYS+' مراحل، وكل مرحلة أصعب من اللي قبلها وليها هدف ومكافأة في الآخر.'));
      c.appendChild(el('p','أفضل نتيجة: '+best));
      c.appendChild(btn('ابدأ اللعب ▶',function(){ctx();loadValues();st={day:1,wallet:0,score:0,up:{shelves:0,clock:0,decor:0,helper:0},walletAtDayStart:0,scoreAtDayStart:0};startDay()}))});
  }
  function endDay(why){
    if(phase!=='sell')return;phase='end';clearTimers();busy=true;
    var won=dayCoins>=goal;
    if(won){sfx('win');react('cheer');mood('🥳')}else{sfx('lose');mood('😞')}
    var stars=won?(dayCoins>=goal*V.g.star3?3:dayCoins>=goal*V.g.star2?2:1):0;
    var rewardCoins=won?stage.reward:0;if(rewardCoins)st.wallet+=rewardCoins;
    later(function(){
      if(won&&st.day>=DAYS){finish();return}
      overlay(function(c){
        c.appendChild(el('div',won?'🎉':'😢','big'));c.appendChild(el('h2',won?'نجحت في المرحلة '+st.day+'!':(why==='stock'?'خلصت الكتب':'الوقت خلص')));
        c.appendChild(el('div','★'.repeat(stars)+'☆'.repeat(3-stars),'g17-stars'));
        c.appendChild(el('p','جمعت '+dayCoins+' من '+goal+' عملة. النقاط: '+st.score));
        if(rewardCoins)c.appendChild(el('p','🎁 مكافأة المرحلة: +'+rewardCoins+' 🪙'));
        if(won){c.appendChild(btn('المتجر والتطويرات ←',shop))}
        else{c.appendChild(btn('جرّب المرحلة تاني ↻',function(){st.wallet=st.walletAtDayStart;st.score=st.scoreAtDayStart;startDay()}));c.appendChild(el('span',' '));c.appendChild(btn('ابدأ من الأول',menu))}
      });
    },900);
  }
  var UPS=[
    {k:'shelves',i:'🗄️',t:'رف إضافي',d:'مكان لكتب أكتر',max:2,cost:[50,90]},
    {k:'clock',i:'⏱️',t:'وقت أطول',d:'+8 ثواني كل يوم',max:3,cost:[40,70,100]},
    {k:'decor',i:'🪴',t:'ديكور المكتبة',d:'الزباين بيصبروا أكتر',max:2,cost:[60,100]},
    {k:'helper',i:'🤖',t:'مساعد رفاوي',d:'بيلمّع الكتاب المطلوب',max:1,cost:[120]}
  ];
  function shop(){
    overlay(function(c){
      c.appendChild(el('h2','🛒 المتجر'));c.appendChild(el('p','عملاتك: 🪙 '+st.wallet));
      UPS.forEach(function(u){
        var lv=st.up[u.k],row=el('div',undefined,'g17-up');row.appendChild(el('span',u.i,'i'));
        var d=el('div');d.appendChild(el('b',u.t+' ('+lv+'/'+u.max+')'));d.appendChild(el('small',u.d));row.appendChild(d);
        var cost=u.cost[lv],b;
        if(lv>=u.max){b=el('button','تمام');b.disabled=true}
        else{b=btn('🪙 '+cost,function(){if(st.wallet<cost){msg('عملاتك مش كفاية.');sfx('wrong');return}st.wallet-=cost;st.up[u.k]++;sfx('buy');shop()});if(st.wallet<cost)b.disabled=true}
        row.appendChild(b);c.appendChild(row);
      });
      c.appendChild(btn('المرحلة '+(st.day+1)+' ←',function(){st.day++;startDay()}));
    });
  }
  function finish(){
    var best=Number(load('g17-best','0'));if(st.score>best){best=st.score;save('g17-best',String(best))}
    overlay(function(c){
      c.appendChild(el('div','🏆','big'));c.appendChild(el('h2','مكتبتك بقت نجمة!'));
      c.appendChild(el('p','خلصت الـ'+DAYS+' مراحل. نقاطك: '+st.score+' · أفضل نتيجة: '+best));
      c.appendChild(btn('العب من الأول ↻',menu));
    });
  }
  /* ---- wire up ---- */
  window.__G17=function(){return {phase:phase,busy:busy,front:front?front.g.n:null,dayCoins:dayCoins,score:st.score,time:Math.round(time)}};
  $('g17Open').addEventListener('click',openShop);
  $('g17Auto').addEventListener('click',function(){ctx();sfx('click');autoArrange()});
  var wideBtn=$('g17Wide');
  function setWide(on){document.body.classList.toggle('g17-wide',on);if(wideBtn)wideBtn.setAttribute('aria-pressed',on?'true':'false');save('g17-wide',on?'1':'0')}
  if(wideBtn)wideBtn.addEventListener('click',function(){sfx('click');setWide(!document.body.classList.contains('g17-wide'))});
  setWide(load('g17-wide','0')==='1');
  $('g17Sfx').addEventListener('click',function(){pref.sfx=!pref.sfx;save('g17-sfx',pref.sfx?'1':'0');this.setAttribute('aria-pressed',pref.sfx?'true':'false');this.textContent=pref.sfx?'🔊':'🔇';if(pref.sfx)sfx('click')});
  $('g17Music').addEventListener('click',function(){musicOn(!pref.music)});
  $('g17Sfx').setAttribute('aria-pressed',pref.sfx?'true':'false');$('g17Sfx').textContent=pref.sfx?'🔊':'🔇';
  shelves=[[],[],[]];loadValues(function(){render();hud();menu()});
})();
