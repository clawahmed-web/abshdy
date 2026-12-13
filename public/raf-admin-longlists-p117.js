/* Patch 117 — search + internal scroll for admin lists exceeding 10 rows.
   No data mutation, no pagination of underlying records, no hiding entire panels. */
(()=>{
  'use strict';
  const MAX_VISIBLE=10;
  const registry=new WeakMap();
  const candidates='.admin-panel .manage-list, .admin-panel table, .admin-panel [role="table"], .admin-panel [data-raf-list], .admin-panel [id$="List"], .admin-panel [id$="Rows"], .admin-panel [id$="Grid"], .admin-panel [id$="Table"], .admin-panel [id$="Items"], .admin-panel [id$="Entries"], .admin-panel [id$="Results"]';
  let queued=false;
  const normalize=s=>String(s||'').toLocaleLowerCase().normalize('NFD').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
  const isTable=host=>host.matches('table,[role="table"]');
  const rows=host=>{
    if(host.matches('table'))return Array.from(host.tBodies).flatMap(t=>Array.from(t.rows));
    if(host.matches('[role="table"]'))return Array.from(host.querySelectorAll('[role="rowgroup"] > [role="row"], [role="row"]')).filter(row=>!row.closest('[role="columnheader"]'));
    const direct=Array.from(host.children).filter(child=>child.matches('.manage-row, .admin-row, li, .raf-list-item, [role="row"], [data-row]'));
    if(direct.length>0)return direct;
    // Some admin lists use simple div entries without a conventional row class.
    const children=Array.from(host.children).filter(child=>!child.matches('.manage-empty, .raf-save-warning, .form-help, p, button, input'));
    return children.length>MAX_VISIBLE?children:[];
  };
  function filter(host){
    const state=registry.get(host);if(!state)return;
    const items=rows(host),query=normalize(state.input.value);
    let found=0;
    for(const item of items){const match=!query||normalize(item.textContent).includes(query);item.classList.toggle('raf-longlist-filtered',!match);if(match)found++;}
    state.count.textContent=found+' من '+items.length+' عنصر';
    state.empty.hidden=!query||found>0;
    if(state.container){state.container.classList.toggle('raf-longlist-body',!isTable(host));}
    // Search applies to the entire data set. The scrollbar stays within this list.
    // Keep ten matching items in the initial viewport when there is enough screen space.
    const visible=items.filter(item=>!item.classList.contains('raf-longlist-filtered')).slice(0,MAX_VISIBLE);
    const scroller=state.container||host;
    if(visible.length){
      const rowsHeight=visible.reduce((sum,item)=>sum+item.getBoundingClientRect().height,0);
      const header=isTable(host)?Array.from(host.querySelectorAll('thead tr')).reduce((sum,item)=>sum+item.getBoundingClientRect().height,0):0;
      // Only fixed-height list rows are trusted; variable viewport still clips via CSS.
      if(rowsHeight>0)scroller.style.setProperty('--raf-longlist-ten-height',Math.ceil(rowsHeight+header+4)+'px');
    }
  }
  function dispose(host){const state=registry.get(host);if(!state)return;
    state.toolbar.remove();
    if(state.container && state.container.contains(host))state.container.replaceWith(host);
    host.classList.remove('raf-longlist-body');
    host.style.removeProperty('--raf-longlist-ten-height');
    for(const item of rows(host))item.classList.remove('raf-longlist-filtered');
    registry.delete(host);
  }
  function enhance(host){
    if(host.closest('[hidden], [aria-hidden="true"]')?.matches('.admin-panel')){
      // Hidden panels are still indexed so their searches appear when visited.
    }
    if(host.closest('.raf-longlist-scroll') && !registry.has(host))return;
    const items=rows(host),state=registry.get(host);
    if(items.length<=MAX_VISIBLE){if(state)dispose(host);return;}
    if(state){filter(host);return;}
    const toolbar=document.createElement('div');toolbar.className='raf-longlist-tools';
    const label=document.createElement('label');label.textContent='بحث في القائمة';
    const input=document.createElement('input');input.type='search';input.autocomplete='off';input.placeholder='اكتب اسمًا أو رقمًا للبحث...';input.setAttribute('aria-label','بحث في هذه القائمة');
    label.append(input);const count=document.createElement('output');count.className='raf-longlist-count';count.setAttribute('aria-live','polite');
    toolbar.append(label,count);
    const empty=document.createElement('p');empty.className='raf-longlist-no-match';empty.textContent='لا توجد نتائج مطابقة.';empty.hidden=true;toolbar.append(empty);
    let container=null;
    if(isTable(host)){
      container=document.createElement('div');container.className='raf-longlist-scroll';
      host.parentNode.insertBefore(toolbar,host);
      host.parentNode.insertBefore(container,host);
      container.appendChild(host);
    }else{
      host.parentNode.insertBefore(toolbar,host);
      host.classList.add('raf-longlist-body');
    }
    registry.set(host,{input,count,empty,toolbar,container});
    input.addEventListener('input',()=>filter(host));
    filter(host);
  }
  function scan(){
    // Heavy hidden panels can have hundreds of rows: inspect the visible panel
    // only. Opening another panel invokes schedule() below.
    const active=document.querySelector('.admin-panel.active:not([hidden])');
    if(!active)return;
    active.querySelectorAll(candidates.replaceAll('.admin-panel ', '')).forEach(host=>{
      if(host.isConnected)enhance(host);
    });
  }
  let scanTimer=null;
  function schedule(){
    if(queued)return;queued=true;
    // Debounce bursts of rendering rather than scanning all tables every frame.
    scanTimer=setTimeout(()=>{queued=false;scanTimer=null;scan()},120);
  }
  function start(){scan();
    document.querySelector('.admin-nav')?.addEventListener('click',schedule);
    const root=document.querySelector('.admin-content');if(!root)return;
    const observer=new MutationObserver(mutations=>{
      if(!mutations.some(m=>m.type==='childList'&&Array.from(m.addedNodes).some(n=>n.nodeType===1&&!(n.classList?.contains('raf-longlist-tools')||n.classList?.contains('raf-longlist-scroll')))||m.type==='childList'&&Array.from(m.removedNodes).some(n=>n.nodeType===1&&!n.classList?.contains('raf-longlist-tools'))))return;
      schedule();
    });
    observer.observe(root,{childList:true,subtree:true});
    document.addEventListener('raf:site-data-updated',schedule);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
