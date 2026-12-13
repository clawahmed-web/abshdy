/* Patch 93: unread customer inbox status on the actual Account header icon. */
(()=>{'use strict';
  const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??fallback}catch(_){return fallback}};
  const noteKeys=['el3rab-v2-library-notices','el3rab-v2-membership-notices'];
  const readKey='el3rab-v2-message-read-cursors';
  const accountId=()=>localStorage.getItem('el3rab-v2-customer-session')||'';
  function counts(){const id=accountId();if(!id)return 0;let total=0;
    for(const key of noteKeys){const list=read(key,[]);if(Array.isArray(list))total+=list.filter(row=>row.accountId===id&&!row.read).length}
    const log=read('el3rab-v2-transaction-messages',{}),cursor=read(readKey,{});
    const current=read('el3rab-v2-customer-accounts',[]).find(row=>row&&row.id===id&&!row.blocked);
    const core=window.RAF_TRANSACTION_CHAT_CORE;
    const visible=new Set(current&&core?.threads?core.threads(read('el3rab-v2-service-requests',[]),read('el3rab-v2-orders',[]),current,false).map(row=>row.key):[]);
    for(const [thread,messages] of Object.entries(log||{})){
      if(!visible.has(thread))continue;
      if(!Array.isArray(messages))continue;
      // Messages are created by the existing transaction-inbox only for linked transactions.
      const seen=cursor[id]?.[thread]||'';
      total+=messages.filter(row=>row&&row.role==='admin'&&String(row.at||'')>seen).length;
    }
    return total + serverUnread;
  }
  let serverUnread = 0;
  async function pollUnread() {
    try {
      const r = await fetch('/api/b/chat/unread', { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) return;
      const j = await r.json();
      if (!j || !j.ok) return;
      serverUnread = Number(j.total) || 0;
      paint();
    } catch (_) {}
  }
  function paint(){const badge=document.getElementById('rafAccountUnreadBadge'),profile=document.querySelector('#accountHeaderWidget .profile-open');if(!badge)return;
    const count=counts();badge.hidden=count===0;badge.textContent='';badge.setAttribute('data-raf-count',count>99?'99+':String(count));if(profile)profile.setAttribute('aria-label',count?'حسابي — '+count+' إشعارات غير مقروءة':'حسابي');
  }
  function markSystemRead(){const id=accountId();if(!id)return;
    for(const key of noteKeys){const rows=read(key,[]);if(!Array.isArray(rows))continue;let changed=false;
      for(const row of rows){if(row.accountId===id&&!row.read){row.read=true;changed=true}}
      if(changed)try{localStorage.setItem(key,JSON.stringify(rows))}catch(_){}
    }
    paint();
  }
  function markThreadRead(key){const id=accountId();if(!id||!key)return;const account=read('el3rab-v2-customer-accounts',[]).find(row=>row?.id===id&&!row.blocked);const core=window.RAF_TRANSACTION_CHAT_CORE;const allowed=account&&core?.threads&&core.threads(read('el3rab-v2-service-requests',[]),read('el3rab-v2-orders',[]),account,false).some(row=>row.key===key);if(!allowed)return;
    const log=read('el3rab-v2-transaction-messages',{}),messages=Array.isArray(log[key])?log[key]:[],seen=messages.filter(row=>row.role==='admin').map(row=>row.at||'').sort().at(-1);if(!seen)return;
    const rows=read(readKey,{});rows[id]=rows[id]||{};rows[id][key]=seen;try{localStorage.setItem(readKey,JSON.stringify(rows))}catch(_){}paint();
  }
  window.RAF_ACCOUNT_BADGE={paint,markThreadRead,markSystemRead,counts};
  function ensurePaint(){const b=document.getElementById('rafAccountUnreadBadge');if(!b)return;const c=counts(),want=c?(c>99?'99+':String(c)):'';if((b.getAttribute('data-raf-count')||'')!==want)paint()}
  function style(){if(document.getElementById('rafBadgeCss'))return;const s=document.createElement('style');s.id='rafBadgeCss';s.textContent='#rafAccountUnreadBadge[data-raf-count]:not([hidden])::after{content:attr(data-raf-count)}';document.head.append(s)}
  const init=()=>{style();paint();pollUnread();setInterval(ensurePaint,700);setInterval(pollUnread,15000);document.addEventListener('click',event=>{
    if(event.target.closest('[data-account-view="inbox"]'))markSystemRead();
    const thread=event.target.closest('#rafTransactionInboxCustomer [data-thread]');if(thread){markThreadRead(thread.dataset.thread);setTimeout(pollUnread,900);}
  });
    window.addEventListener('storage',paint);window.addEventListener('focus',()=>{paint();pollUnread()});window.addEventListener('raf:membership-update',paint);window.addEventListener('raf:account-inbox-opened',()=>{markSystemRead()});setInterval(paint,3000);
  };if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
