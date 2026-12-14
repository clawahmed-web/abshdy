const $=id=>document.getElementById(id)
const labs=[
['دائرة مغلقة • قانون أوم','جرّب تضاعف المقاومة عند ثبات جهد البطارية المثالية. راقب شدة التيار وقدرة الحمل.',['V',1,24,12],['Ω',1,40,6]],
['مجال سلك طويل في الهواء','النقطة في المركز تيار خارج الشاشة. حرّك نقطة القياس بعيدًا وشوف تأثير المسافة.',['A',1,20,5],['cm',1,20,10]],
['قانون فاراداي','يزداد الفيض خطيًا من الصفر إلى 20 mWb لكل لفة. غيّر مدة التغير وعدد اللفات.',['turns',1,100,50],['ms',10,500,100]],
['رنين RLC • توالٍ','R = 10 Ω، L = 100 mH، C = 100 µF. حرّك التردد قرب 50 Hz وراقب قمة التيار الفعّال.',['Hz',1,150,30],['V rms',1,20,10]],
['الخلية الكهروضوئية','غيّر لون الضوء وطاقة تحرير الإلكترون. تحت العتبة مفيش انبعاث.',['nm',300,750,450],['φ × 0.1 eV',10,50,20]],
['طيف الهيدروجين','السهم انتقال من مستوى أعلى إلى أقل. جرّب تثبيت المستوى النهائي عند 2 لاستكشاف سلسلة بالمر.',['n final',1,4,2],['Δn',1,4,1]],
['الإشغال المعكوس','نموذج مبسط لمستويين متساويي الانحلال. قارن عدد الذرات في الحالتين. وجود الانعكاس وحده لا يضمن التغلب على خسائر الرنان.',['upper',0,20,14],['lower',0,20,6]],
['دائرة منطقية','بدّل المدخلات بين صفر وواحد واكتشف جدول الحقيقة.',['A',0,1,1],['B',0,1,0]]]
labs.push(
['مقاومتان • توالٍ وتوازٍ','غيّر قيمتي المقاومتين. لاحظ أن المكافئ في التوازي أصغر من أصغرهما وأن المكافئ في التوالي أكبر من أكبرهما.',['R₁ Ω',1,30,6],['R₂ Ω',1,30,3]],
['الأميتر • مجزئ التيار','مقاومة الملف 90 أوم ومداه 1 مللي أمبير. غيّر معامل توسيع المدى والنسبة المستخدمة من التدريج.',['range ×',2,30,10],['% scale',0,100,75]],
['المحول المثالي','الابتدائي 100 لفة وتياره الفعال 2 أمبير. المقارنة لحمل مقاوم. غيّر عدد لفات الثانوي وراقب ثبات القدرة بين الطرفين.',['V primary',10,240,220],['N secondary',10,300,50]],
['جهد وتيار جيبيان','اللون الفيروزي للجهد والذهبي للتيار بقيم نسبية. الزاوية الموجبة تعني تأخر التيار. محور الزمن يمتد 40 مللي ثانية.',['frequency Hz',10,100,50],['phase °',-90,90,45]],
['طاقة الفوتون','موجة في الفراغ. قيم اللون توضيحية داخل النطاق المرئي فقط. احسب طاقة الفوتون الواحد والطاقة الإجمالية للحزمة.',['λ nm',380,750,620],['photons',1,30,5]],
['طيف الأشعة السينية','غيّر جهد التعجيل وتيار الأنبوبة. الرسم تخطيطي للطيف المستمر فقط. التيار يؤثر في شدة الإشعاع وجهد التعجيل يحرك الحد الأدنى للطول الموجي.',['kV',10,80,31],['mA',1,10,4]],
['التداخل • فرق الطور','موجتان لهما نفس التردد والسعة. غيّر فرق الطور لرؤية محصلتهما باللون الأبيض. المحصلة تهتز بسعة صفرية عند تعاكس الطور تمامًا.',['phase °',0,360,90],['amplitude',1,10,6]],
['مقوم نصف الموجة','دايود مثالي وحمل مقاوم. المنحنى العلوي لجهد المصدر والسفلي لجهد الحمل. في النصف السالب ينقطع التيار. النافذة 40 مللي ثانية.',['frequency Hz',10,100,50],['peak V',1,20,12]])
const secondary=['Series & parallel','Mixed circuits','Meters','Ammeter','Voltmeter','Ohmmeter','Transformer & motor','DC motor','RMS','Hot-wire meter','Reactance','Capacitance','Photon energy','Compton effect','Radiation pressure','Matter waves','X-rays','Laser properties','Holography','PN junction','Diode applications','Switching & signals']
let time=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function setup(){let [name,t,...args]=labs[labId];$('clear').click();$('pause').hidden=!ctx||[1,6,7,8,9,13].includes(labId);$('pause').textContent=paused?'تشغيل':'إيقاف';time=0;$('lab').textContent=name;$('tips').textContent=t;$('sliders').innerHTML=args.map(([u,m,x,v],j)=>'<label><span><bdi id=v'+j+'></bdi> '+u+'</span><input type=range min='+m+' max='+x+' value='+v+' id=r'+j+'></label>').join('');draw()}
$('reset').onclick=setup;$('sliders').oninput=draw
const ctx=(()=>{try{return $('cv').getContext('2d')}catch{return null}})(),mint='#64ebce',gold='#ffcb71',white='#c6def4'
function line(points,c=mint,w=4){if(!ctx)return;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(let p of points)ctx.lineTo(...p);ctx.stroke()}
function circle(x,y,r,c,fill=false){if(!ctx)return;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=3;ctx.fillStyle=ctx.strokeStyle=c;fill?ctx.fill():ctx.stroke()}
function txt(s,x,y,c=white){if(!ctx)return;ctx.fillStyle=c;ctx.font='25px monospace';ctx.textAlign='center';ctx.fillText(s,x,y)}
function draw(){let k=labId;let [a,b]=[0,1].map(j=>+($('v'+j).textContent=$('r'+j).value)),s,pi=Math.PI,f=x=>+x.toFixed(3)
if(ctx){ctx.fillStyle='#081421';ctx.fillRect(0,0,760,400);ctx.fillStyle='#324c66';ctx.beginPath();for(let x=20;x<760;x+=30)for(let y=20;y<400;y+=30){ctx.moveTo(x+1,y);ctx.arc(x,y,1,0,Math.PI*2)}ctx.fill()}
if(!k){line([[370,310],[135,310],[135,100],[295,100],...Array.from({length:9},(_,j)=>[310+j*18,j%2?78:122]),[470,100],[625,100],[625,310],[390,310]]);line([[370,273],[370,347]],gold);line([[390,290],[390,330]],gold);txt(b+' Ω',380,55);txt(a+' V',380,380);txt('←  I',250,280);txt('+',340,300);txt('−',420,300);circle(380,200,10+40*Math.min(1,a/b/5),gold,true);for(let j=0;j<5;j++){let v=(time*(30+55*Math.sqrt(a/b))+j*100)%500;circle(625-v*0.47,310,6,white,true);circle(370-v*0.47,310,6,white,true)}s='I = '+f(a/b)+' A   •   P = '+f(a*a/b)+' W'}
if(k==1){for(let r=35;r<=175;r+=35){circle(380,200,r,mint);txt('‹',380,207-r)}circle(380,200,10,gold,true);line([[380,200],[380+b*9,200]],gold);circle(380+b*9,200,6,white,true);txt('P',380+b*9,185);s='B = '+f(20*a/b)+' µT'}
if(k==2||k==3){line([[80,40],[80,330],[700,330]],white);let amp=h=>b/Math.hypot(10,2*pi*h*.1-1e4/(2*pi*h));if(k==2){line([[80,330],[80+b*1.2,70],[680,70]]);txt('20 mWb',155,50);txt(b+' ms',100+b*1.1,368);let progress=time*1000%(b*5)/(b*5);circle(80+b*1.2*progress,330-260*progress,9,gold,true);s='ε = '+f(-20*a/b)+' V'}else{line(Array.from({length:600},(_,j)=>[80+j,330-130*amp((j+1)/4)]));circle(80+a*4,330-130*amp(a),9,gold,true);txt('I (A)',120,40);txt('150 Hz',640,370);circle(80+(time*105%600),330-130*amp((time*105%600+.1)/4),6,mint,true);s='I = '+f(amp(a))+' A'}}
if(k==4){let E=1240/a;line(Array.from({length:450},(_,j)=>[90+j,190+25*Math.sin(j*48/a-time*6)]),'hsl('+Math.max(0,(720-a)*.68)+' 90% 65%)');line([[550,70],[550,330]],white,18);txt('E = '+f(E)+' eV',300,120);if(E>=b/10){txt('→ e⁻',640,185,gold);circle(574+(time*90)%160,215,8,gold,true)};s=E>=b/10?'Kmax ≈ '+f(E-b/10)+' eV':'No emission'}
if(k==5){for(let n=1;n<=8;n++){let y=385-42*n;line([[155,y],[645,y]],n==a||n==a+b?gold:mint);txt('n='+n,98,y+7)}txt('↓',380,380-42*a);line([[380,385-42*(a+b)],[380,374-42*a]],gold);circle(380,385-42*(a+b*(1-time%1)),6,white,true);s='λ ≈ '+f(1240/(13.6*(1/a**2-1/(a+b)**2)))+' nm'}
if(k==6){[a,b].forEach((v,j)=>{let y=115+j*175;line([[65,y],[695,y]]);for(let h=0;h<v;h++)circle(92+h*30,y-18,10,gold,true);txt(j?'Lower':'Upper',380,y+42)});s=a>b?'Population inversion':'No inversion'}
if(k==7){[a&b,a|b,1-(a&b),1-(a|b)].forEach((v,j)=>{let x=110+j*180;txt(['AND','OR','NAND','NOR'][j],x,100);circle(x,200,48,v?gold:'#374e64',true);txt(v,x,209,'#081421')});s='NOT A = '+(1-a)+'   •   NOT B = '+(1-b)}
if(k==8){txt('Series',375,47);line([[100,100],[660,100]]);line([[190,100],[320,100]],gold,22);line([[455,100],[585,100]],white,22);txt(a+' Ω',255,152);txt(b+' Ω',520,152);line([[100,265],[170,265],[170,220],[590,220],[590,310],[170,310],[170,265]]);line([[590,265],[660,265]]);line([[315,220],[445,220]],gold,22);line([[315,310],[445,310]],white,22);txt('Parallel',380,370);s='Rs = '+(a+b)+' Ω • Rp = '+f(a*b/(a+b))+' Ω'}
if(k==9){for(let n=0;n<=10;n++){let t=n*pi/10;line([[380-245*Math.cos(t),320-245*Math.sin(t)],[380-220*Math.cos(t),320-220*Math.sin(t)]]);if(n%2==0)txt(f(n*a/10),380-280*Math.cos(t),330-280*Math.sin(t))}line([[380,320],[380-213*Math.cos(b*pi/100),320-213*Math.sin(b*pi/100)]],gold,7);circle(380,320,14,white,true);txt('mA',380,366);s='Rs = '+f(90/(a-1))+' Ω • I = '+f(a*b/100)+' mA'}
if(k==10){line([[200,78],[560,78],[560,310],[200,310],[200,78]],'#45566a',48);for(let j=0;j<10;j++)line([[155,115+j*16],[245,102+j*16]],gold,9);for(let j=0;j<Math.ceil(b/10);j++)line([[515,115+j*1600/b],[605,102+j*1600/b]],mint,Math.min(9,900/b));txt('100',200,370);txt(b,560,370);txt('Φ',380,205);for(let j=0;j<9;j++)circle(252+32*j+22*Math.sin(time*5),78,5,mint,true);s='Vs = '+f(a*b/100)+' V • Is = '+f(200/b)+' A'}
function wave(y,fn,c){line([[50,y],[710,y]],'#375269',2);line(Array.from({length:661},(_,x)=>[50+x,y-fn(x/660)]),c)}
if(k==11||k==15){let fn=x=>Math.sin(pi*2*a*.04*x-time*3);if(k==11){wave(200,x=>120*fn(x),mint);wave(200,x=>120*Math.sin(pi*2*a*.04*x-time*3-b*pi/180),gold);s='T = '+f(1000/a)+' ms • Δt = '+f(1000*b/(360*a))+' ms'}else{wave(130,x=>4*b*fn(x),mint);wave(330,x=>Math.max(0,4*b*fn(x)),gold);s='Vavg = '+f(b/pi)+' V • Vrms = '+f(b/2)+' V'}txt('0',50,380);txt('40 ms',650,380)}
if(k==12){wave(195,x=>90*Math.sin(24000*x/a-time*5),'hsl('+Math.max(0,(720-a)*.74)+' 90% 65%)');txt('λ = '+a+' nm',370,67);s='E = '+f(1240/a)+' eV • ΣE = '+f(b*1240/a)+' eV'}
if(k==13){let m=1.24/a;line([[60,36],[60,325],[700,325]],white);line(Array.from({length:635},(_,x)=>{let rel=x/(m*3150);return [60+x,325-(rel>1?b*25*4*(rel-1)/rel**2:0)]}));circle(60+m*3150,325,9,gold,true);txt('λ (nm)',608,373);txt('I (rel.)',176,40);s='λmin = '+f(m)+' nm'}
if(k==14){let fn=(x,t)=>b*5*Math.sin(x*20-time*3+t);wave(77,x=>fn(x,0),mint);wave(179,x=>fn(x,a*pi/180),gold);wave(299,x=>fn(x,a*pi/180)+fn(x,0),white);s='A = '+f(Math.abs(2*b*Math.cos(a*pi/360)))}
if($('result').textContent!=s)$('result').textContent=s}
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'تشغيل':'إيقاف'}
setInterval(()=>{if(ctx&&!paused&&!$('pause').hidden&&!document.hidden){let r=$('cv').getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){time+=.05;draw()}}},50)

if(!ctx){const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='الرسم غير متاح في هذا المتصفح؛ يمكنك استخدام المؤشرات والنتائج الحسابية.';$('cv').hidden=true;$('cv').after(notice)}
