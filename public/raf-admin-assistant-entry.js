/* رفاوي · مساعد الإدارة — item 70.
   A local guide that links every admin section: a search bar with a dropdown at
   the message spot, autocomplete from the first letters and from keywords, and
   navigation straight to the section. It only offers sections this signed-in
   account can actually open, so suggestions follow the account's permissions.
   No external AI, no data writes. */
(() => {
  'use strict';
  const bar = document.querySelector('.admin-top-actions');
  if (!bar || document.getElementById('rafAdminAssistantOpen')) return;

  // Keywords per panel: how an owner or an employee actually asks for a section.
  const KEYWORDS = {
    homePanel: 'الرئيسية البداية home',
    workspacePanel: 'لوحة إدارتي مساحة العمل workspace',
    errorCenterPanel: 'الأخطاء error center مشاكل',
    sectionsPanel: 'الأقسام والحركة السلايدر البانرات sections',
    booksPanel: 'الكتب الأسعار المنتجات الرفوف books',
    membershipsPanel: 'الاشتراكات الباقات الكروت العضويات memberships',
    passwordsPanel: 'كلمات المرور الباسورد passwords',
    staffPanel: 'الموظفين الحسابات الصلاحيات staff',
    toolkitPanel: 'أدوات الأعمال toolkit',
    reportsPanel: 'التقارير الأرباح المبيعات reports',
    animationStudioPanel: 'الأنيميشن الحركة animation studio',
    historyPanel: 'السجل التعديلات history',
    notesPanel: 'ملاحظات الفريق notes',
    gamesPanel: 'الألعاب النقاط الاستوديو بازل متاهة treasure games',
    loyaltyPanel: 'النقاط بطاقات الهدايا الولاء gift card loyalty',
    offersPanel: 'الخصومات العروض الكوبونات offers',
    musicPanelAdmin: 'الموسيقى الفيديو البودكاست music podcast video',
    ordersPanel: 'الطلبات الخدمات الأوردرات orders',
    contactsPanel: 'التواصل واتساب فيسبوك الرسائل contacts',
    iconsPanel: 'الأيقونات icons',
    themesPanel: 'الثيمات الخلفيات الألوان themes'
  };

  const EXTRA = [
    { id: 'gamesPanel', label: 'قواعد نقاط الألعاب والمكافآت', pane: 'rules', words: 'قواعد النقاط المكافآت مكافأة الفوز الحد اليومي' },
    { id: 'gamesPanel', label: 'ألعاب القراء وإعداداتها', pane: 'games', words: 'الألعاب الثمانية تفعيل لعبة ألعاب جديدة' },
    { id: 'gamesPanel', label: 'استوديو الألعاب', pane: 'studio', words: 'استوديو محرر الألعاب مشاهد معاينة' },
    { id: 'gamesPanel', label: 'اللعب المشترك والرهان', pane: 'online', words: 'أونلاين رهان مشترك' },
    { id: 'gamesPanel', label: 'Treasure Hunt', pane: 'treasure', words: 'كنز حملة جوائز treasure' }
  ];

  const panel = document.createElement('section');
  panel.id = 'rafAdminAssistantDialog';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'رفاوي مساعد الإدارة');
  panel.innerHTML = `
    <header><strong>رفاوي · مساعد الإدارة</strong><button type="button" data-close aria-label="إغلاق المساعد">×</button></header>
    <p class="raf-aa-note">دليل محلي لأقسام الإدارة. اكتب أول حروف القسم أو كلمة مفتاحية واختار من القائمة؛ الاقتراحات بتظهر الأقسام اللي حسابك يقدر يفتحها بس.</p>
    <div class="raf-aa-chat" data-chat role="log" aria-live="polite"></div>
    <form autocomplete="off">
      <div class="raf-aa-field">
        <input id="rafAaInput" type="text" role="combobox" aria-expanded="false" aria-controls="rafAaList" aria-autocomplete="list" placeholder="ابحث عن قسم أو إعداد…" required>
        <ul id="rafAaList" class="raf-aa-list" role="listbox" hidden></ul>
      </div>
      <button type="submit">إرسال</button>
    </form>`;
  document.body.append(panel);

  const style = document.createElement('style');
  style.textContent = `
  #rafAdminAssistantDialog{position:fixed;bottom:72px;left:12px;width:min(390px,calc(100vw - 24px));height:min(430px,68dvh);z-index:5000;background:#fffaf1;color:#264438;border:1px solid #baa987;border-radius:14px;padding:12px;box-sizing:border-box;box-shadow:0 8px 30px #0003;font:14px Tahoma,sans-serif;display:flex;flex-direction:column;gap:8px}
  #rafAdminAssistantDialog[hidden]{display:none}
  #rafAdminAssistantDialog header{display:flex;justify-content:space-between;align-items:center}
  #rafAdminAssistantDialog header button{border:1px solid #cdbb9e;background:#fff;border-radius:12px;color:#31574b;font:inherit;font-size:12px;padding:3px 9px;cursor:pointer}
  .raf-aa-note{margin:0;font-size:11px;line-height:1.7;color:#54606a}
  .raf-aa-chat{flex:1 1 auto;min-height:60px;overflow:auto;font-size:12px;line-height:1.7}
  .raf-aa-chat p{margin:0 0 6px}
  .raf-aa-chat button{border:1px solid #cdbb9e;background:#fff9ee;color:#31574b;border-radius:14px;font:inherit;font-size:11px;padding:4px 10px;margin:0 4px 4px 0;cursor:pointer}
  #rafAdminAssistantDialog form{display:flex;gap:6px;align-items:flex-start}
  .raf-aa-field{position:relative;flex:1 1 auto;min-width:0}
  #rafAaInput{width:100%;box-sizing:border-box;border:1px solid #cdbb9e;border-radius:10px;background:#fff;color:#264438;font:inherit;font-size:12px;padding:8px 10px}
  #rafAdminAssistantDialog form>button{border:1px solid #31574b;background:#31574b;color:#fff;border-radius:10px;font:inherit;font-size:12px;padding:8px 12px;cursor:pointer}
  .raf-aa-list{position:absolute;bottom:calc(100% + 4px);right:0;left:0;margin:0;padding:4px;list-style:none;background:#fffdf7;border:1px solid #cdbb9e;border-radius:12px;box-shadow:0 10px 26px #0002;max-height:210px;overflow:auto;z-index:5001}
  .raf-aa-list li{padding:7px 9px;border-radius:8px;font-size:12px;cursor:pointer}
  .raf-aa-list li[aria-selected="true"]{background:#31574b;color:#fff}
  .raf-aa-list li small{display:block;font-size:10px;opacity:.75}
  `;
  document.head.append(style);

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'rafAdminAssistantOpen';
  button.textContent = 'رفاوي · مساعد الإدارة';
  bar.append(button);

  const input = panel.querySelector('#rafAaInput');
  const list = panel.querySelector('#rafAaList');
  const chat = panel.querySelector('[data-chat]');
  const form = panel.querySelector('form');
  let items = [], active = -1;

  function sections() {
    const out = [];
    document.querySelectorAll('.admin-nav-item[data-panel]').forEach(nav => {
      const id = nav.dataset.panel;
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      if (nav.hidden || nav.disabled) return;
      if (nav.getAttribute('aria-disabled') === 'true') return;
      const label = (nav.textContent || '').replace(/\s+/g, ' ').trim();
      out.push({ id, label, sub: 'قسم إدارة', words: (KEYWORDS[id] || '') + ' ' + label, pane: null });
    });
    EXTRA.forEach(extra => {
      const target = document.getElementById(extra.id);
      if (!target) return;
      const nav = document.querySelector('.admin-nav-item[data-panel="' + extra.id + '"]');
      if (nav && (nav.hidden || nav.disabled)) return;
      out.push({ id: extra.id, label: extra.label, sub: 'داخل الألعاب', words: extra.words + ' ' + extra.label, pane: extra.pane });
    });
    return out;
  }

  function norm(value) {
    return String(value || '')
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\w\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function score(item, q) {
    if (!q) return 1;
    const words = norm(item.words);
    const label = norm(item.label);
    // The section's own name always outranks a keyword hit on another row.
    let labelScore = 0;
    if (label.startsWith(q)) labelScore = 3;
    else if (label.split(' ').some(w => w.startsWith(q))) labelScore = 2;
    else if (label.includes(q)) labelScore = 1;
    let wordScore = 0;
    if (words.split(' ').some(w => w.startsWith(q))) wordScore = 2;
    else if (words.includes(q)) wordScore = 1;
    const parts = q.split(' ').filter(Boolean);
    if (!labelScore && !wordScore && parts.length > 1 && parts.every(p => words.includes(p))) wordScore = 1;
    return labelScore * 1000 + wordScore * 10;
  }

  function render(query) {
    const q = norm(query);
    items = sections()
      .map(item => ({ item, s: score(item, q) }))
      .filter(row => row.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 6)
      .map(row => row.item);
    list.replaceChildren();
    if (!items.length) {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      active = -1;
      return;
    }
    items.forEach((item, index) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.dataset.index = String(index);
      li.innerHTML = '<span></span><small></small>';
      li.querySelector('span').textContent = item.label;
      li.querySelector('small').textContent = item.sub;
      li.addEventListener('mousedown', event => { event.preventDefault(); choose(index); });
      list.append(li);
    });
    active = -1;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function highlight(index) {
    active = index;
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === index)));
  }

  function say(text) {
    const p = document.createElement('p');
    p.textContent = text;
    chat.append(p);
    chat.scrollTop = chat.scrollHeight;
  }

  function choose(index) {
    const item = items[index];
    if (!item) return;
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.value = '';
    const nav = document.querySelector('.admin-nav-item[data-panel="' + item.id + '"]');
    if (nav) nav.click();
    if (item.pane && window.RAF_GAMES_ADMIN_P169) {
      window.RAF_GAMES_ADMIN_P169.show(item.pane);
    }
    say('فتحت: ' + item.label);
    setTimeout(() => {
      const target = document.getElementById(item.id);
      if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 120);
  }

  input.addEventListener('input', () => render(input.value));
  input.addEventListener('focus', () => render(input.value));
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      if (list.hidden) render(input.value);
      if (!items.length) return;
      event.preventDefault();
      highlight(Math.min(items.length - 1, active + 1));
    } else if (event.key === 'ArrowUp') {
      if (list.hidden || !items.length) return;
      event.preventDefault();
      highlight(Math.max(0, active - 1));
    } else if (event.key === 'Enter') {
      if (!list.hidden && active >= 0) {
        event.preventDefault();
        choose(active);
      }
    } else if (event.key === 'Escape') {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
    }
  });
  input.addEventListener('blur', () => setTimeout(() => { list.hidden = true; }, 120));

  form.addEventListener('submit', event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    render(value);
    if (items.length) {
      choose(0);
      return;
    }
    say('مفيش قسم بالاسم ده. جرّب كلمة زي: الكتب، الطلبات، الألعاب، النقاط، الثيمات، الموظفين.');
  });

  panel.querySelector('[data-close]').addEventListener('click', () => { panel.hidden = true; });
  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      if (!chat.children.length) say('اكتب أول حروف القسم أو كلمة مفتاحية واختار من اللي يظهر.');
      render(input.value);
      input.focus();
    }
  });

  window.RAF_ADMIN_ASSISTANT_P170 = { open: () => button.click(), choose, render };
})();
