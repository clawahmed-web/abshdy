/* Transaction-linked message inbox: trade, swap discussion, and borrowing.
   Saved locally; in TEST the existing bridge mirrors storage to the other pane. */
(() => {
  'use strict';
  const core = window.RAF_TRANSACTION_CHAT_CORE;
  if (!core) return;
  const admin = /\/(?:admin|god-mode)(?:\.html)?$/.test(location.pathname);
  const host = document.getElementById(admin ? 'rafTransactionInboxAdmin' : 'rafTransactionInboxCustomer');
  if (!host) return;
  const apiCache = {}; let loadedFor = '';
  let serverThreads = {};
  const KIND_LABEL = { 'discount-bundle': 'طلب خصم خاص', trade: 'عرض مقايضة', 'trade-interest': 'مناقشة مقايضة', borrow: 'طلب استعارة', service: 'محادثة' };
  async function apiThreads() {
    try {
      const r = await fetch('/api/b/chat/threads', { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.ok ? (j.threads || []) : null;
    } catch (_) { return null }
  }
  function mergeServerThreads(entries) {
    Object.values(serverThreads).forEach(t => {
      if (entries.some(e => e.key === t.key)) return;
      entries.push({ key: t.key, kind: KIND_LABEL[t.kind] || 'محادثة', subject: t.subject || 'محادثة', status: 'على السيرفر', record: {}, createdAt: t.updatedAt || '' });
    });
    return entries;
  }
  async function pollServer() {
    const list = await apiThreads();
    if (list) {
      serverThreads = {};
      list.forEach(t => { serverThreads[t.key] = t });
      lastState = ''; render(true);
      if (selected && hostVisible()) { const rows = await apiThread(selected); if (rows) { apiCache[selected] = rows; lastState = ''; render(true) } }
    }
  }

  async function apiThread(key) {
    try {
      const r = await fetch('/api/b/chat/thread?key=' + encodeURIComponent(key), { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      if (!j || !j.ok) return null;
      return (j.messages || []).map(m => ({ id: m.id, senderId: m.role === 'admin' ? 'admin' : 'customer', senderName: m.senderName, role: m.role, body: m.body, at: m.createdAt }));
    } catch (_) { return null }
  }
  async function apiSend(key, body, name, meta) {
    try {
      const r = await fetch('/api/b/chat/send', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ threadKey: key, body, senderName: name, kind: meta && meta.kind, subject: meta && meta.subject, ownerUsername: meta && meta.ownerUsername }) });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.ok ? j.message : null;
    } catch (_) { return null }
  }
  const messagesKey = 'el3rab-v2-transaction-messages';
  const requestKey = 'el3rab-v2-service-requests';
  const orderKey = 'el3rab-v2-orders';
  const accountKey = 'el3rab-v2-customer-accounts';
  const sessionKey = 'el3rab-v2-customer-session';
  let selected = '', lastState = '';
  const read = (key, fallback) => {try {return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback} catch (_) {return fallback}};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const hostVisible = () => !!host && !!host.offsetParent;
  function viewer() {
    if (admin) {
      const gate=document.getElementById('adminAuthGate');
      return gate && !gate.hidden ? null : {id:'staff',username:'admin',displayName:'الإدارة'};
    }
    const id = localStorage.getItem(sessionKey);
    if (!id) return null;
    const accounts = read(accountKey, []);
    return (Array.isArray(accounts) ? accounts : []).find(a => a.id === id && !a.blocked) || null;
  }
  function state() {
    const account = viewer();
    const entries = admin && !account ? [] : mergeServerThreads(core.threads(read(requestKey, []),read(orderKey, []),account,admin));
    const log = read(messagesKey, {});
    entries.sort((a,b) => {
      const latest = x => (Array.isArray(log[x.key]) && log[x.key].length ? log[x.key].at(-1).at : x.createdAt);
      return String(latest(b)).localeCompare(String(latest(a)));
    });
    return {account,entries,log};
  }
  function render(force=false) {
    const data = state();
    const sig = JSON.stringify({account:data.account?.id,entries:data.entries.map(x=>[x.key,x.kind,x.subject,x.status]),log:data.log,selected,vis:hostVisible()});
    if (!force && sig === lastState) return;
    lastState = sig;
    if (!data.account) {host.innerHTML='<h3>محادثات المقايضة والاستعارة</h3><p>سجّل الدخول '+(admin?'للإدارة':'بحسابك')+' لعرض المناقشات والرد عليها.</p>';return}
    if (!data.entries.length) {host.innerHTML='<h3>محادثات المقايضة والاستعارة</h3><p>لما تنشئ طلب استعارة أو عرض مقايضة أو تستقبل طلب مبادلة، هتظهر محادثته هنا.</p>';return}
    if (!data.entries.some(x => x.key === selected)) selected=data.entries[0].key;
    const active=data.entries.find(x => x.key === selected);
    const messages=apiCache[selected] || (Array.isArray(data.log[selected]) ? data.log[selected] : []);
    const list=data.entries.map(item => '<button type="button" class="raf-thread-item '+(item.key===selected?'is-active':'')+'" data-thread="'+esc(item.key)+'" aria-pressed="'+String(item.key===selected)+'"><strong>'+esc(item.kind)+' · '+esc(item.subject)+'</strong><small>'+esc(item.status)+' · '+(((apiCache[item.key]||[]).length)||(Array.isArray(data.log[item.key]) ? data.log[item.key].length : 0))+' رسالة</small></button>').join('');
    const body=messages.length ? messages.map(msg=>'<article class="raf-thread-message '+(msg.role==='admin'?'is-admin':'')+'"><strong>'+esc(msg.senderName || (msg.role === 'admin' ? 'الإدارة' : 'قارئ'))+'</strong><time>'+esc(msg.at ? new Date(msg.at).toLocaleString('ar-EG-u-nu-latn') : '')+'</time><p dir="auto">'+esc(msg.body)+'</p></article>').join('') : '<p class="raf-thread-empty">لسه مفيش رسائل؛ ابعت أول رسالة بخصوص الطلب.</p>';
    host.innerHTML='<div class="raf-thread-heading"><h3>محادثات المقايضة والاستعارة</h3><small>'+ (window.RAF_TEST_MODE?'وضع TEST · الرسائل تجريبية ومعزولة':'الرسائل محفوظة على السيرفر وتظهر في كل الأجهزة')+'</small></div><div class="raf-thread-layout"><div class="raf-thread-list" role="group" aria-label="الطلبات والمحادثات">'+list+'</div><section class="raf-thread-chat" aria-label="رسائل الطلب"><header><strong>'+esc(active.kind)+' · '+esc(active.subject)+'</strong><small>رقم المرجع: '+esc(active.key.includes(':')?active.key.split(':').slice(1).join(':'):active.key.replace(/^bundle-/,''))+'</small></header><div class="raf-thread-history" role="log" aria-live="polite">'+body+'</div><form class="raf-thread-form"><label>رسالة لل'+(admin?'عميل':'طرف الآخر / الإدارة')+'<textarea name="body" rows="2" maxlength="1000" required placeholder="اكتب تفاصيل المقايضة أو موعد التسليم أو استفسار الاستعارة"></textarea></label><button type="submit">إرسال</button><p class="raf-thread-feedback" role="status" aria-live="polite"></p></form></section></div>';
    try{window.RAF_SWAP_OFFER_BAR&&window.RAF_SWAP_OFFER_BAR(host,selected)}catch(_){}
    const history=host.querySelector('.raf-thread-history');if(history)history.scrollTop=history.scrollHeight;
    if (selected && loadedFor !== selected && hostVisible()) {
      loadedFor = selected;
      apiThread(selected).then(rows => { if (rows && selected === loadedFor) { apiCache[selected] = rows; lastState = ''; render(true) } });
    }
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('[data-thread]');if(!button)return;
    selected=button.dataset.thread;render(true);
  });
  host.addEventListener('submit',event=>{
    const form=event.target.closest('.raf-thread-form');if(!form)return;event.preventDefault();
    const body=String(new FormData(form).get('body')||'').trim().slice(0,1000);
    const data=state(),entry=data.entries.find(x=>x.key===selected);
    if (!entry || !body || (!admin && !data.account)) return;
    const message={id:'chat-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),senderId:admin?'admin':data.account.id,senderName:admin?'الإدارة':String(data.account.displayName||data.account.username||'قارئ'),role:admin?'admin':'customer',body,at:new Date().toISOString()};
    apiSend(selected, body, message.senderName, { kind: entry && ((entry.record && entry.record.serviceKey) || (entry.key.indexOf('order:') === 0 ? 'borrow' : undefined)), subject: entry && entry.subject, ownerUsername: entry && (entry.record && entry.record.username) }).then(saved => {
      if (!saved) return;
      const rows = (apiCache[selected] || []).concat([{ id: saved.id, senderId: message.senderId, senderName: saved.senderName, role: saved.role, body: saved.body, at: saved.createdAt }]);
      apiCache[selected] = rows; lastState = ''; render(true);
    });
    try {
      // Re-read immediately before writing to reduce lost updates from other panes.
      const latest=read(messagesKey,{});
      const updated=core.append(latest,selected,message);
      localStorage.setItem(messagesKey,JSON.stringify(updated));
      render(true);
    } catch (_) {const feedback=host.querySelector('.raf-thread-feedback');if(feedback) feedback.textContent='تعذر حفظ الرسالة محليًا. راجع مساحة التخزين.'}
  });
  window.addEventListener('storage',event=>{
    if ([messagesKey,requestKey,orderKey,accountKey,sessionKey].includes(event.key)){lastState='';render(true)}
  });
  window.addEventListener('focus',()=>render());
  setInterval(()=>render(),1300);
  setInterval(pollServer,10000);
  setTimeout(pollServer,1200); // Detect account switches and dynamic orders without disturbing an open form.
  render(true);
})();
