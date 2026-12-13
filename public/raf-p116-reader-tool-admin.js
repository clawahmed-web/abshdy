/* Visibility for every reader-facing P99/P100 tool; no customer or financial data included. */
(()=>{'use strict';
const panel=document.getElementById('toolkitPanel');
if(!panel||!window.RAF_P99_TOOLS||!window.RAF_P100_TOOLS)return;
const key=(window.RAF_TEST_MODE?'raf-test-':'')+'raf-reader-tools-visibility-v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(key)||'null')||{enabled:true,tools:{}}}catch(_){return{enabled:true,tools:{}}}};
const all=[...window.RAF_P99_TOOLS.tools.filter(x=>['shopping','reading'].includes(x.group)),...window.RAF_P100_TOOLS.tools.filter(x=>['print','publishing'].includes(x.group))];
const container=document.createElement('details');container.className='admin-card raf-tool-visibility-config';
container.innerHTML='<summary>إظهار وإخفاء أدوات القارئ — التحكم في كل أداة من الـ80</summary><p>الإعداد محفوظ محليًا على نفس الموقع. إخفاء أداة يمنع ظهورها للزائر، ولا يمس منطقها ولا مفضلاته.</p><label class="check-row"><input id="raf116AllReaderTools" type="checkbox"> إظهار استوديو أدوات القارئ بالكامل</label><label>بحث عن أداة<input type="search" id="raf116ToolFilter" placeholder="الاسم أو رقم الأداة"></label><div id="raf116Tools" class="raf-tool-visibility-list"></div><p id="raf116ToolResult" role="status"></p>';
panel.append(container);
const $=id=>container.querySelector('#'+id);
const allToggle=$('raf116AllReaderTools'),list=$('raf116Tools'),search=$('raf116ToolFilter');
const emit=()=>{window.dispatchEvent(new StorageEvent('storage',{key,newValue:localStorage.getItem(key)}));$('raf116ToolResult').textContent='اتحفظت إعدادات ظهور أدوات القارئ على هذا المتصفح.'};
function persist(change){const v=load();change(v);try{const json=JSON.stringify(v);localStorage.setItem(key,json);if(localStorage.getItem(key)!==json)throw Error('storage failed');emit()}catch(_){$('raf116ToolResult').textContent='فشل الحفظ — راجع مساحة التخزين.'}}
function render(){const v=load();allToggle.checked=v.enabled!==false;list.replaceChildren();const query=search.value.trim().toLowerCase();for(const item of all){if(query&&!`${item.id} ${item.title}`.toLowerCase().includes(query))continue;const row=document.createElement('label');row.className='raf-tool-toggle-row';const cb=document.createElement('input');cb.type='checkbox';cb.checked=v.tools?.[item.id]!==false;cb.dataset.tool=item.id;const name=document.createElement('span');name.textContent=item.id+' — '+item.title;row.append(cb,name);list.append(row)}}
allToggle.addEventListener('change',()=>persist(v=>{v.enabled=allToggle.checked}));
search.addEventListener('input',render);
list.addEventListener('change',event=>{const target=event.target;if(!target.matches('input[data-tool]'))return;persist(v=>{v.tools={...(v.tools||{}),[target.dataset.tool]:target.checked}})});
render();
})();
