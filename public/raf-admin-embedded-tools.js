(function(){'use strict';
/* Adds the operations tools as a normal panel inside the existing admin screen.
   Nothing is shown until the real admin navigation is rendered and visible, so it
   can never race the login gate or open a panel the site did not authorize. */
const ID='rafToolsPanel',BTN='rafToolsButton',NAV='rafToolsNavItem';
function ready(){const nav=document.querySelector('.admin-nav');if(!nav)return false;if(!document.querySelector('.admin-panel'))return false;return !!nav.querySelector('[data-panel]')}
async function role(){try{const r=await fetch('/api/access/me',{credentials:'same-origin',cache:'no-store'});const d=await r.json();return d.role}catch{return null}}
function show(){const panel=document.getElementById(ID);if(!panel)return;document.querySelectorAll('.admin-panel').forEach(p=>{p.hidden=p.id!==ID;p.classList.toggle('active',p.id===ID)});document.querySelectorAll('.admin-nav-item').forEach(b=>b.classList.toggle('active',b.dataset.panel===ID));try{panel.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}}
function build(){
 if(document.getElementById(ID))return true;
 const panel=document.createElement('section');panel.className='admin-panel';panel.id=ID;panel.hidden=true;
 const head=document.createElement('div');head.className='admin-card-title';const h=document.createElement('h2');h.textContent='أدوات التشغيل وصندوق الطلبات';head.append(h);
 const note=document.createElement('p');note.className='form-note';note.textContent='الأدوات دي جوه لوحة الإدارة. البحث والمخزون وCSV والاستعارات والنسخة الاحتياطية في أداة واحدة، وصندوق طلبات الموقع في أداة تانية. أي حفظ فيها بيمشي بنفس صلاحيات وأوامر الموقع.';
 const actions=document.createElement('div');actions.className='form-actions';
 const frame=document.createElement('iframe');frame.title='أدوات التشغيل';frame.style.cssText='width:100%;border:0;min-height:620px;display:block;margin-top:12px';frame.loading='lazy';
 const open=tool=>{const src='/'+tool+'?embedded=1&v=embed1';if(frame.getAttribute('src')!==src)frame.setAttribute('src',src)};
 for(const [tool,label]of [['raf-operations','البحث والمخزون وCSV والاستعارات'],['raf-requests','صندوق طلبات الموقع']]){const b=document.createElement('button');b.type='button';b.className='apply-color';b.textContent=label;b.onclick=()=>open(tool);actions.append(b)}
 panel.append(head,note,actions,frame);
 const host=document.querySelector('.admin-content')||document.querySelector('.admin-panel')?.parentNode||document.querySelector('main');if(!host)return false;host.append(panel);
 const bar=document.querySelector('.admin-top-actions');
 if(bar&&!document.getElementById(BTN)){const b=document.createElement('button');b.type='button';b.id=BTN;b.className='raf-test-launch';b.textContent='⚒ أدوات التشغيل';b.setAttribute('aria-controls',ID);b.onclick=show;bar.prepend(b)}
 const nav=document.querySelector('.admin-nav');
 if(nav&&!document.getElementById(NAV)){const n=document.createElement('button');n.type='button';n.className='admin-nav-item';n.id=NAV;n.dataset.panel=ID;n.innerHTML='<span>⚒</span> أدوات التشغيل';n.onclick=show;nav.append(n);try{new MutationObserver(()=>{const v=document.querySelector('.admin-nav');if(v&&!document.getElementById(NAV))v.append(n)}).observe(nav,{childList:true})}catch(e){}}
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.kind!=='raf-embed-height')return;const h=Math.max(500,Math.min(16000,Number(e.data.height)||760));frame.style.height=h+'px'});
 const wanted=new URLSearchParams(location.search).get('tool');if(['raf-operations','raf-requests'].includes(wanted))open(wanted);else open('raf-operations');
 return true}
let timer=null,tries=0;
async function attempt(){if(++tries>120){clearInterval(timer);return}if(!ready())return;clearInterval(timer);const r=await role();if(r!=='owner')return;if(!build())return;
 const wanted=new URLSearchParams(location.search).get('tool');if(['raf-operations','raf-requests'].includes(wanted)){let stable=0;const settle=()=>{const panel=document.getElementById(ID);if(!panel)return;if(panel.hidden){stable=0;show();return}if(++stable>=3)clearInterval(t)};const t=setInterval(settle,500);settle();setTimeout(()=>clearInterval(t),20000)}}
timer=setInterval(attempt,500);attempt()})();
