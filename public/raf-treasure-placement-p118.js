/* Patch 118: visual Trigger Hunt placement. Same-origin live-layout preview, draft only.
   Never issues customer vouchers or starts a real game while editing. */
(()=>{'use strict';
 const form=document.getElementById('treasureCampaignForm');if(!form)return;
 const $=s=>document.querySelector(s),core=window.RAF_TREASURE_CORE;
 const data=new Map();try{const saved=JSON.parse(localStorage.getItem('raf-hunt-demo-placement'));if(saved)data.set('rafawi-demo',saved)}catch{};let activeId='',zoom=1,previewUrl='',marker=null;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const section=document.createElement('section');section.id='rafHuntPlacement';section.className='raf-p118-hunt-placement';
 section.innerHTML=`<h3>Trigger Hunt — محرر إخفاء الشخصيات على الموقع الحقيقي</h3>
 <p>اختر الشخصية وصفحة عرضها. اضغط على مكان إخفائها داخل المعاينة؛ الموضع سيتحرك مع القسم عند التمرير والتكبير. هذه معاينة من ملفات الموقع الحالية وليست نسخة خارجية.</p><ol class="raf-p118-steps"><li>اختار الشخصية من قائمة «الشخصية».</li><li>اضغط «فتح الصفحة للتموضع».</li><li>دوس جوه المعاينة على المكان اللي عايز تخبي فيه الشخصية.</li><li>اضغط «أظهر مكان الشخصية الحالي» للتأكد إن المكان اتسجل صح، وبعدها احفظ الحملة من الفورم فوق.</li></ol>
 <div class="raf-p118-hunt-controls"><label>الشخصية<select id="rafHuntCharacter"><option value="">اختر شخصية محددة</option></select></label>
 <label>حجم الشخصية (px)<input id="rafHuntSize" type="number" min="16" max="140" value="42"></label>
 <label>الشفافية (%)<input id="rafHuntOpacity" type="range" min="10" max="100" value="48"></label>
 <label>درجة اللون<input id="rafHuntHue" type="range" min="-180" max="180" value="0"></label>
 <label>الطبقة (مين يظهر فوق مين)<input id="rafHuntLayer" type="number" min="0" max="40" value="2"></label><p class="raf-p118-layer-hint">الطبقة = مين يظهر فوق مين: <b>1</b> = ورا المحتوى (مخبية جوّه الصفحة)، <b>2</b> = الوسط (الافتراضي)، <b>3</b> = فوق المحتوى (باينة أكتر). أي رقم أكبر يظهر فوق الأصغر.</p>
 <button type="button" id="rafHuntPreviewGo">فتح الصفحة للتموضع</button><button type="button" id="rafHuntShowPlace">أظهر مكان الشخصية الحالي</button>
 <button type="button" id="rafHuntZoomOut">− تصغير</button><output id="rafHuntZoom">100%</output><button type="button" id="rafHuntZoomIn">+ تكبير</button>
 <button type="button" id="rafHuntTestPlay">بدء لعبة اختبارية (بدون جوائز)</button></div>
 <p id="rafHuntPlacementStatus" role="status" aria-live="polite">اختر شخصية من القائمة، ثم افتح الصفحة واضغط موضع إخفائها.</p>
 <div class="raf-p118-hunt-preview-wrap"><div class="raf-p118-hunt-preview-zoom" id="rafHuntPreviewZoom"><iframe id="rafHuntPreview" loading="lazy" title="معاينة الموقع لاختيار مواضع شخصيات Trigger Hunt" referrerpolicy="same-origin"></iframe></div></div>
 <label class="raf-p118-note-label">لغز / نوت المكان<textarea id="rafHuntNote" rows="2" maxlength="300" placeholder="اكتب اللغز اللي يظهر للزائر في المكان ده"></textarea></label> <label class="raf-p118-note-label">النوت تودّي على صفحة (اختياري)<select id="rafHuntNotePage"><option value="">بدون — آخر نوت هو اللي يكمّل الفوز</option><option value="home">الرئيسية</option><option value="catalog">الكتب</option><option value="services">الخدمات</option><option value="borrowBooks">الاستعارة</option><option value="giftCards">Gift Card</option><option value="games">الألعاب</option><option value="stickers">الاستيكرز</option><option value="series">السلاسل</option></select></label> <label class="raf-p118-note-label">نوع العنصر المخبّي<select id="rafHuntKind"><option value="character">شخصية</option><option value="note">نوت (لغز)</option></select></label><label class="raf-p118-note-label">شكل النوت<select id="rafHuntShape"><option value="flat">ورقة مفرودة</option><option value="folded">ورقة مطوية</option></select></label><label class="raf-p118-note-label">تلوين النوت<select id="rafHuntAccent"><option value="solid">لون واحد</option><option value="edge">حواف بلون تاني</option><option value="stripe">شريط بلون تاني</option><option value="gradient">تدرّج</option></select></label><div class="raf-p118-colors"><label>اللون الأساسي<input type="color" id="rafHuntColor" value="#f4e7c3"></label><label>اللون التاني<input type="color" id="rafHuntColor2" value="#8a6a2f"></label></div><div id="rafHuntPlacementsSummary" class="raf-p118-hunt-summary"></div>`;
 form.insertAdjacentElement('afterend',section);if(!document.getElementById('rafP118Hints')){const st=document.createElement('style');st.id='rafP118Hints';st.textContent='.raf-p118-steps{margin:6px 0 10px;padding-inline-start:20px;font-size:13px;line-height:1.75}.raf-p118-steps li{margin-bottom:2px}.raf-p118-layer-hint{margin:4px 0 10px;font-size:12px;line-height:1.7;background:#fbf5ea;border:1px solid #e2d7c3;border-radius:8px;padding:6px 10px}.raf-p118-layer-hint b{background:#5a2d1b;color:#fff8ec;border-radius:6px;padding:0 5px;margin:0 2px}.raf-p118-note-label{display:block;margin:6px 0;font-size:13px}.raf-p118-note-label textarea,.raf-p118-note-label select{display:block;width:100%;margin-top:4px;border:1px solid #d8cdbb;border-radius:8px;padding:6px 8px;font:inherit;background:#fffdf8;color:#2a261f}.raf-p118-colors{display:flex;gap:10px;margin:6px 0}.raf-p118-colors label{display:flex;align-items:center;gap:6px;font-size:13px}.raf-p118-colors input{width:46px;height:30px;border:1px solid #d8cdbb;border-radius:6px;background:#fff}.raf-p118-note-chip{display:inline-block;margin:2px 4px 2px 0;background:#fbefd0;border:1px solid #e0cfa6;border-radius:999px;padding:2px 8px;font-size:12px}';document.head.append(st)}
 const demoButton=document.createElement('button');demoButton.type='button';demoButton.textContent='اختبار رفاوي · يبدأ بعد 10 ثوانٍ · بلا جوائز';section.prepend(demoButton);demoButton.onclick=()=>window.open('/?page=home&rafHuntDemo=1&run='+Date.now(),'_blank','noopener');
 const chooser=$('#rafHuntCharacter'),frame=$('#rafHuntPreview'),status=$('#rafHuntPlacementStatus');
 function say(msg){status.textContent=msg}
 function choices(){const chosen=[...form.querySelectorAll('[data-treasure-mascot]:checked')].map(el=>el.value),all=core?.read(core.K.virtual)||[];const old=chooser.value;
   chooser.innerHTML='<option value="">اختر شخصية محددة</option><option value="rafawi-demo">رفاوي · شخصية اختبار بلا جوائز</option>'+all.filter(x=>chosen.includes(x.id)).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
   chooser.value=old==='rafawi-demo'||chosen.includes(old)?old:(chosen[0]||'rafawi-demo');activeId=chooser.value;loadInputs();drawSummary();
 }
 function pageFor(id){if(id==='rafawi-demo')return 'home';const entry=form.querySelector('[data-page="'+CSS.escape(id)+'"]');return entry?.value||'home'}
 function urlFor(page){return '/?page='+encodeURIComponent(page)+'&rafPlacementPreview=1'}
 function openPage(){if(!activeId){say('حدد شخصية من قائمة الشخصيات أولًا');return}
  const page=pageFor(activeId);previewUrl=urlFor(page);frame.loading='eager';frame.src=previewUrl;try{const wrap=$('.raf-p118-hunt-preview-wrap');if(wrap&&wrap.scrollIntoView)wrap.scrollIntoView({behavior:'smooth',block:'center'})}catch(_){}say('افتح الصفحة وحرّك المعاينة، ثم اضغط على موضع إخفاء '+chooser.selectedOptions[0]?.textContent);
 }
 function applyZoom(){const host=$('#rafHuntPreviewZoom');host.style.transform='scale('+zoom+')';host.style.transformOrigin='top right';host.style.width=(100/zoom)+'%';host.style.height=(530/zoom)+'px';$('#rafHuntZoom').textContent=Math.round(zoom*100)+'%'}
 function loadInputs(){const row=data.get(activeId)||{};$('#rafHuntSize').value=String(row.size||42);$('#rafHuntOpacity').value=String(Math.round((row.opacity??.48)*100));$('#rafHuntHue').value=String(row.hue||0);$('#rafHuntLayer').value=String(row.layer||2);$('#rafHuntNote').value=String(row.note||'');$('#rafHuntNotePage').value=String(row.notePage||'');$('#rafHuntKind').value=String(row.kind||'character');$('#rafHuntShape').value=String(row.shape||'flat');$('#rafHuntAccent').value=String(row.accent||'solid');$('#rafHuntColor').value=String(row.color||'#f4e7c3');$('#rafHuntColor2').value=String(row.color2||'#8a6a2f')}
 function settings(){return{size:Math.max(16,Math.min(140,Number($('#rafHuntSize').value)||42)),opacity:Math.max(.1,Math.min(1,Number($('#rafHuntOpacity').value)/100||.48)),hue:Math.max(-180,Math.min(180,Number($('#rafHuntHue').value)||0)),layer:Math.max(0,Math.min(40,Number($('#rafHuntLayer').value)||2)),note:String($('#rafHuntNote')?.value||'').slice(0,300),notePage:$('#rafHuntNotePage')?.value||'',kind:$('#rafHuntKind')?.value||'character',shape:$('#rafHuntShape')?.value||'flat',accent:$('#rafHuntAccent')?.value||'solid',color:$('#rafHuntColor')?.value||'#f4e7c3',color2:$('#rafHuntColor2')?.value||'#8a6a2f'}}
 function drawSummary(){const all=core?.read(core.K.virtual)||[];const items=[...data.entries()].filter(([id])=>id==='rafawi-demo'||form.querySelector('[data-treasure-mascot][value="'+CSS.escape(id)+'"]:checked'));
  $('#rafHuntPlacementsSummary').innerHTML=items.map(([id,entry])=>'<span>✓ '+esc(id==='rafawi-demo'?'رفاوي · اختبار':all.find(x=>x.id===id)?.name||id)+' · '+esc(entry.page)+' / '+esc(entry.anchorId)+' · '+Math.round(entry.x)+'% × '+Math.round(entry.y)+'%</span>').join('')||'<small>لم تُحدّد أماكن الشخصيات بعد.</small>';
  $('#rafHuntPlacementsSummary').insertAdjacentHTML('afterbegin',items.filter(([,e])=>e.note).map(([id,e])=>'<span class="raf-p118-note-chip">🔎 '+esc(id==='rafawi-demo'?'رفاوي':all.find(x=>x.id===id)?.name||id)+' · '+esc(e.kind==='note'?'نوت '+(e.shape==='folded'?'مطوية':'مفرودة'):'شخصية')+' · لغز'+(e.notePage?' → '+esc(e.notePage):'')+'</span>').join(''));
 }
 function mark(){const doc=frame.contentDocument,entry=data.get(activeId);if(!doc||!entry||pageFor(activeId)!==entry.page)return;
  doc.querySelectorAll('[data-raf-p118-hunt-editor-marker]').forEach(n=>n.remove());
  const anchor=doc.getElementById(entry.anchorId);if(!anchor)return;
  const element=doc.createElement('span');element.dataset.rafP118HuntEditorMarker='1';element.className='raf-p118-hunt-editor-marker';
  Object.assign(element.style,{position:'absolute',left:entry.x+'%',top:entry.y+'%',width:entry.size+'px',height:entry.size+'px',border:'2px dashed #e33265',borderRadius:'50%',background:'#fbef6688',opacity:String(entry.opacity),zIndex:'9999',pointerEvents:'none',transform:'translate(-50%,-50%)'});
  if(doc.defaultView.getComputedStyle(anchor).position==='static')anchor.style.position='relative';anchor.append(element);
 }
 function recordPoint(event){if(!activeId)return;const target=event.target;if(!target?.closest)return;
  const anchor=target.closest('section[id], article[id], div[id], main[id], nav[id], header[id], aside[id]');
  if(!anchor||!anchor.id||anchor.closest('[hidden]')){say('اضغط داخل عنصر ظاهر له موضع ثابت في الصفحة؛ جرّب عنوان القسم أو غلافه');return}
  const rect=anchor.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const x=Math.min(99,Math.max(1,((event.clientX-rect.left)/rect.width)*100)),y=Math.min(99,Math.max(1,((event.clientY-rect.top)/rect.height)*100));
  const entry={...settings(),anchorId:anchor.id,page:pageFor(activeId),x:Number(x.toFixed(2)),y:Number(y.toFixed(2))};
  data.set(activeId,entry);if(activeId==='rafawi-demo')localStorage.setItem('raf-hunt-demo-placement',JSON.stringify(entry));mark();drawSummary();say('تم تحديد موضع '+chooser.selectedOptions[0]?.textContent+' داخل '+anchor.id+(activeId==='rafawi-demo'?'. موضع الاختبار محفوظ محليًا في هذا المتصفح فقط.':'. احفظ الحملة من أعلى لاعتماد مواضعها.'));
 }
 function attachPreview(){try{const doc=frame.contentDocument;if(!doc)return;doc.addEventListener('click',event=>{if(!activeId)return;event.preventDefault();event.stopPropagation();recordPoint(event)},true);mark()}catch(_){say('المعاينة لا تسمح بالتعديل هنا. شغّل الإدارة والموقع على نفس localhost.')}}
 chooser.addEventListener('change',()=>{activeId=chooser.value;loadInputs();const e0=data.get(activeId);if(e0&&e0.anchorId)say('مكان «'+(chooser.selectedOptions[0]?.textContent||'')+'» المحفوظ: '+e0.page+' · '+e0.anchorId+' · الطبقة '+e0.layer);if(frame.src&&frame.src.includes('rafPlacementPreview')){if(!frame.src.includes('page='+encodeURIComponent(pageFor(activeId))))openPage();else mark()}});
 form.addEventListener('change',event=>{if(event.target.matches('[data-treasure-mascot]'))choices();if(event.target.matches('[data-page]')&&event.target.dataset.page===activeId){data.delete(activeId);openPage();drawSummary()}},true);
 for(const id of ['rafHuntSize','rafHuntOpacity','rafHuntHue','rafHuntLayer','rafHuntNote','rafHuntNotePage'])$('#'+id).addEventListener('input',()=>{if(!activeId)return;const entry=data.get(activeId);if(entry){Object.assign(entry,settings());if(activeId==='rafawi-demo')localStorage.setItem('raf-hunt-demo-placement',JSON.stringify(entry));mark();drawSummary()}});
 function showPlace(){const entry=data.get(activeId);const name=chooser.selectedOptions[0]?.textContent||activeId;
  if(!activeId){say('اختار الشخصية الأول');return}
  if(!entry||!entry.anchorId){say('الشخصية دي لسه مالهاش مكان محفوظ. اختار مكانها الأول من المعاينة.');return}
  const go=()=>{const doc=frame.contentDocument;if(!doc){say('المعاينة لسه بتفتح… جرّب تاني بعد ثانية');return}
   const anchor=doc.getElementById(entry.anchorId);if(!anchor){say('القسم «'+entry.anchorId+'» مش موجود في الصفحة '+entry.page);return}
   doc.querySelectorAll('[data-raf-p118-showplace]').forEach(n=>n.remove());
   anchor.scrollIntoView({behavior:'smooth',block:'center'});
   if(doc.defaultView.getComputedStyle(anchor).position==='static')anchor.style.position='relative';
   const box=doc.createElement('div');box.dataset.rafP118Showplace='1';
   Object.assign(box.style,{position:'absolute',left:entry.x+'%',top:entry.y+'%',width:'78px',height:'78px',border:'4px solid #e33265',borderRadius:'16px',boxShadow:'0 0 0 6px rgba(227,50,101,.25)',background:'rgba(251,239,102,.35)',zIndex:'99999',pointerEvents:'none',transform:'translate(-50%,-50%)'});
   const tag=doc.createElement('div');tag.textContent='الشخصية: '+name+' · الطبقة '+entry.layer;
   Object.assign(tag.style,{position:'absolute',bottom:'100%',left:'50%',transform:'translateX(-50%)',whiteSpace:'nowrap',background:'#5a2d1b',color:'#fff8ec',font:'700 12px/1.4 system-ui',padding:'4px 10px',borderRadius:'999px',marginBottom:'8px'});
   box.append(tag);anchor.append(box);setTimeout(()=>box.remove(),6000);
   say('الشخصية «'+name+'» مخبية في قسم '+entry.anchorId+' · صفحة '+entry.page+' · الطبقة '+entry.layer+' (يعني '+(entry.layer<=1?'ورا المحتوى':entry.layer>=3?'فوق المحتوى':'الوسط')+')')};
  const page=pageFor(activeId);
  if(!frame.src||!frame.src.includes('page='+encodeURIComponent(page))){openPage();setTimeout(go,1600)}else go()}
 $('#rafHuntPreviewGo').onclick=openPage;$('#rafHuntShowPlace').onclick=showPlace;
 $('#rafHuntZoomIn').onclick=()=>{zoom=Math.min(2.5,zoom+.25);applyZoom()};$('#rafHuntZoomOut').onclick=()=>{zoom=Math.max(.5,zoom-.25);applyZoom()};applyZoom();
 $('#rafHuntTestPlay').onclick=()=>{if(activeId==='rafawi-demo'){demoButton.click();return}const campaign=core?.read(core.K.campaigns)?.at(-1);if(!campaign){say('احفظ حملة أولًا لتجربتها');return}window.open('/?page=home&rafTriggerHuntTest=1&campaignId='+encodeURIComponent(campaign.id)+'&testRun='+Date.now(),'_blank','noopener')};
 frame.addEventListener('load',attachPreview);
 window.RAF_TRIGGER_HUNT_PLACEMENT={get:id=>data.get(id)||null,all:()=>Object.fromEntries(data)};
 // Admin mascot list renders dynamically after module load.
 const observer=new MutationObserver(()=>{const candidates=form.querySelectorAll('[data-treasure-mascot]');if(candidates.length&&!chooser.options.length||candidates.length&&chooser.options.length===1)choices()});
 observer.observe($('#treasureMascotChoices')||form,{childList:true});setTimeout(choices,200);
})();
