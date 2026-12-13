/* Patch 114.3 - Search settings from the existing admin sidebar.
   This is navigation only: it does not read input values, mutate settings,
   bypass employee permissions, or replace the owner's menu layout. */
(()=>{
  'use strict';
  function init(){
    const input=document.getElementById('rafAdminSettingsSearch');
    const results=document.getElementById('rafAdminSearchResults');
    const status=document.getElementById('rafAdminSearchStatus');
    const nav=document.querySelector('.admin-sidebar .admin-nav');
    if(!input||!results||!status||!nav||input.dataset.rafSearchBound==='1')return;
    input.dataset.rafSearchBound='1';
    let matches=[],active=-1,refreshTimer;
    const normalize=(value)=>String(value||'').toLocaleLowerCase().normalize('NFKC')
      .replace(/[\u064b-\u065f\u0670\u0640]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
      .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const cleanText=(node)=>{
      if(!node)return '';
      if(node.matches?.('input,textarea,select'))return String(node.getAttribute('placeholder')||node.getAttribute('aria-label')||'').trim().slice(0,90);
      const clone=node.cloneNode(true);
      clone.querySelectorAll('input,textarea,select,option,script,style,svg,button,.nav-count').forEach(child=>child.remove());
      return String(clone.textContent||node.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim().slice(0,110);
    };
    function permittedButtons(){
      return Array.from(nav.querySelectorAll('.admin-nav-item[data-panel]'))
        .filter(btn=>!btn.hidden && btn.getAttribute('aria-hidden')!=='true' && document.getElementById(btn.dataset.panel)?.classList.contains('admin-panel'));
    }
    function buildIndex(){
      const indexed=[],seen=new Set();
      function add(item){
        const k=item.panelId+'|'+item.kind+'|'+normalize(item.label);
        if(!item.label||seen.has(k))return;
        seen.add(k);indexed.push(item);
      }
      for(const btn of permittedButtons()){
        const panelId=btn.dataset.panel,panel=document.getElementById(panelId);
        const panelLabel=cleanText(btn)||panelId;
        add({panelId,panelLabel,label:panelLabel,target:panel,kind:'panel',button:btn});
        if(!panel)continue;
        for(const node of panel.querySelectorAll('h1,h2,h3,h4,legend,summary,label,input[placeholder],textarea[placeholder],select[aria-label],[role="heading"]')){
          // Do not reveal hidden/conditional settings or any saved form values.
          const hiddenParent=node.closest('[hidden]');
          if(hiddenParent&&hiddenParent!==panel)continue;
          const label=cleanText(node);
          if(label.length<3||label.length>105||/^(حفظ|حذف|إلغاء|تعديل|Save|Delete)$/i.test(label))continue;
          add({panelId,panelLabel,label,target:node,kind:/^(H[1-4]|LEGEND|SUMMARY)$/.test(node.tagName)?'heading':'setting',button:btn});
        }
      }
      return indexed;
    }
    function render(){
      const query=normalize(input.value);
      results.replaceChildren();active=-1;matches=[];
      input.setAttribute('aria-expanded',String(Boolean(query)));
      if(!query){results.hidden=true;status.textContent='';return;}
      const terms=query.split(/\s+/).filter(Boolean);
      const choices=buildIndex().map(entry=>{
        const value=normalize(entry.label),section=normalize(entry.panelLabel);
        if(!terms.every(term=>value.includes(term)||section.includes(term)))return null;
        const score=(value===query?120:0)+(value.startsWith(query)?45:0)+(value.includes(query)?25:0)
          +(entry.kind==='setting'?18:entry.kind==='heading'?15:8)
          +(section.includes(query)?8:0)-Math.min(value.length,120)/45;
        return {...entry,score};
      }).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,18);
      matches=choices;results.hidden=false;
      if(!matches.length){status.textContent='مفيش إعدادات مطابقة للبحث.';return;}
      const fragment=document.createDocumentFragment();
      matches.forEach((entry,i)=>{
        const button=document.createElement('button');button.type='button';button.className='raf-admin-search-result';
        button.setAttribute('role','option');button.setAttribute('aria-selected','false');button.dataset.resultIndex=String(i);
        const label=document.createElement('span');label.textContent=entry.label;
        const category=document.createElement('small');category.textContent=entry.kind==='panel'?'فتح القسم':'في '+entry.panelLabel;
        button.append(label,category);fragment.appendChild(button);
      });
      results.appendChild(fragment);status.textContent=matches.length+' نتيجة. اضغط على الإعداد للانتقال إليه.';
    }
    function close(){input.value='';matches=[];active=-1;results.replaceChildren();results.hidden=true;input.setAttribute('aria-expanded','false');status.textContent='';}
    function navigate(entry){
      // Trigger the original navigation handler: it owns authorization and menu expansion.
      if(!entry||entry.button.hidden||!entry.button.isConnected){render();return;}
      const destination=document.getElementById(entry.panelId);
      if(!destination)return;
      entry.button.click();
      if(destination.hidden||!destination.classList.contains('active')){status.textContent='مش عندك صلاحية لفتح الإعداد ده.';return;}
      close();
      const focusTarget=()=>{
        const target=entry.target?.isConnected?entry.target:destination;
        let parent=target.parentElement;
        while(parent&&parent!==destination){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement;}
        const hiddenParent=target.closest('[hidden]');
        if(hiddenParent&&hiddenParent!==destination)return;
        document.querySelectorAll('.raf-admin-search-hit').forEach(el=>el.classList.remove('raf-admin-search-hit'));
        target.classList.add('raf-admin-search-hit');
        target.scrollIntoView?.({behavior:'smooth',block:'center',inline:'nearest'});
        window.setTimeout(()=>target.classList.remove('raf-admin-search-hit'),2800);
      };
      window.setTimeout(focusTarget,80);
    }
    input.addEventListener('input',()=>{clearTimeout(refreshTimer);refreshTimer=window.setTimeout(render,90)});
    input.addEventListener('search',render);
    input.addEventListener('keydown',event=>{
      if(event.key==='Escape'){close();return;}
      if(!matches.length)return;
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        event.preventDefault();active=(active+(event.key==='ArrowDown'?1:-1)+matches.length)%matches.length;
        Array.from(results.querySelectorAll('[data-result-index]')).forEach((el,i)=>{
          el.classList.toggle('raf-admin-search-selected',i===active);
          el.setAttribute('aria-selected',String(i===active));
          if(i===active)el.scrollIntoView?.({block:'nearest'});
        });
      }else if(event.key==='Enter'){event.preventDefault();navigate(matches[Math.max(active,0)]);}
    });
    results.addEventListener('click',event=>{
      const chosen=event.target.closest('[data-result-index]');
      if(chosen&&results.contains(chosen))navigate(matches[Number(chosen.dataset.resultIndex)]);
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!results.hidden&&document.activeElement!==input)close();
    });
    // Leave the owner's customized sidebar and existing form values untouched.
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
