(()=>{'use strict';const API=window.RAF_GAMES_115,$=s=>document.querySelector(s);let levels=[],level=null,found=new Set(),remaining=0,score=0,clock=null,zoom=1,urls=[];
 const clean=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[]};const media=async ref=>{const url=await API.mediaUrl(ref);if(url?.startsWith('blob:'))urls.push(url);return url};
 const status=txt=>$('#status').textContent=txt;
 const show=()=>{$('#count').textContent=`${found.size}/${level?.items.length||0}`;$('#score').textContent='النقاط: '+score;$('#time').textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');$('#lookFor').textContent='ابحث عن: '+(level?.items||[]).filter(it=>!found.has(it.id)).map(it=>it.label).join('، ')};
 const stop=()=>{clearInterval(clock);clock=null};
 async function play(){stop();clean();level=levels[Number($('#levels').value)];if(!level){status('لا توجد مرحلة مرفوعة من لوحة الإدارة');return}if(!level.background){status('المشهد ليس له صورة خلفية');return}
 found=new Set();remaining=level.time||0;score=0;const stage=$('#stage');stage.innerHTML='';const wrap=document.createElement('div');wrap.className='p115-treasure-art';const background=document.createElement('img');background.alt=level.name;background.src=await media(level.background);wrap.append(background);stage.append(wrap);
 for(const item of level.items){const b=document.createElement('button');b.type='button';b.title='';b.setAttribute('aria-label','منطقة عنصر مخفي');b.style.left=item.x+'%';b.style.top=item.y+'%';b.style.width=item.size+'%';b.style.aspectRatio='1';b.style.transform=`translate(-50%,-50%) rotate(${item.rotation||0}deg)`;
 if(item.type==='overlay'&&item.asset){const img=document.createElement('img');img.src=await media(item.asset);img.alt='';img.style.filter=`hue-rotate(${item.hue||0}deg)`;b.append(img)};
 b.onclick=()=>{if(found.has(item.id)||remaining<=0&&level.time>0)return;found.add(item.id);score+=Number(level.points)||0;b.dataset.found='true';b.disabled=true;status('لقيت: '+item.label);show();if(found.size===level.items.length){stop();API.awardDemo?.('treasure20',score);status('مبروك! اكتشفت كل العناصر. هذه نقاط تجريبية فقط.')}};wrap.append(b)};
 if(level.time>0){clock=setInterval(()=>{remaining--;show();if(remaining<=0){stop();wrap.querySelectorAll('button').forEach(b=>b.disabled=true);status('انتهى الوقت، جرّب مرة تانية')}},1000)};
 show();status('اضغط على أماكن العناصر. لا توجد حدود مرئية أثناء اللعب.');}
 async function load(){try{levels=await API.get('treasure')||[];$('#levels').innerHTML=levels.map((x,i)=>`<option value="${i}">${x.name.replace(/[<>]/g,'')}</option>`).join('');if(levels.length)play();else status('أضف مستوى من لوحة إدارة الألعاب أولًا')}catch(err){status(err.message)}}
 $('#play').onclick=play;$('#zoomIn').onclick=()=>{zoom=Math.min(3,zoom+.25);$('.p115-treasure-art')?.style.setProperty('transform',`scale(${zoom})`)};$('#zoomOut').onclick=()=>{zoom=Math.max(1,zoom-.25);$('.p115-treasure-art')?.style.setProperty('transform',`scale(${zoom})`)};
 load();
})();
