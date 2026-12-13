/* Ala Al Raf — item 69: one admin section for the game studio and games 09–20.
   The general points/rewards rules stay in exactly one place (the existing
   #gamesSettingsForm fields). Each game gets its own inner sub-section; the
   sub-section edits nothing itself, it opens that game in the studio so the
   same settings are never duplicated in two forms. */
(() => {
  'use strict';
  const PANEL = () => document.getElementById('gamesPanel');
  const FORM = () => document.getElementById('gamesSettingsForm');
  const STUDIO = () => document.getElementById('rafGameStudioP114');
  let built = false;

  const PLANNED = [
    ['puzzle09', '09 — بازل غلاف الكتاب'],
    ['differences10', '10 — اكتشف الاختلافات'],
    ['typing11', '11 — سباق الكتابة'],
    ['letters12', '12 — صيد الحروف'],
    ['story15', '15 — ترتيب أحداث القصة'],
    ['maze16', '16 — متاهة المكتبة'],
    ['builder17', '17 — بنّاء المكتبة'],
    ['adventure18', '18 — صانع مغامرات رفاوي'],
    ['treasure20', '20 — كنز الأرفف']
  ];

  const STYLE = `
  .raf-games-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
  .raf-games-tabs button{border:1px solid #cdbb9e;border-radius:20px;background:#fff9ee;color:#31574b;font:inherit;font-size:12px;padding:7px 13px;cursor:pointer}
  .raf-games-tabs button[aria-selected="true"]{background:#31574b;color:#fff;border-color:#31574b}
  .raf-games-pane[hidden]{display:none}
  .raf-game-card{border:1px solid #d9cdb8;border-radius:14px;background:#fffdf7;padding:12px 14px;margin:0 0 10px}
  .raf-game-card h3{margin:0 0 4px;font-size:15px;color:#264438}
  .raf-game-card p{margin:0 0 8px;font-size:11px;line-height:1.7;color:#54606a}
  .raf-game-card dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:0 0 9px;font-size:11px;color:#54606a}
  .raf-game-card dt{color:#8a6a2f}
  .raf-game-card dd{margin:0}
  .raf-game-card button{border:1px solid #31574b;border-radius:18px;background:#fff;color:#31574b;font:inherit;font-size:11px;padding:6px 12px;cursor:pointer}
  .raf-games-note{margin:0 0 12px;font-size:11px;line-height:1.8;color:#54606a}
  `;

  function savedPerGame() {
    try {
      const data = JSON.parse(localStorage.getItem('el3rab-v2-site-data') || '{}');
      const per = data?.settings?.games?.perGame;
      return per && typeof per === 'object' ? per : {};
    } catch (_) { return {}; }
  }

  function summary(id) {
    const entry = savedPerGame()[id] || {};
    const rows = [];
    rows.push(['الحالة', 'لعبة مخططة — مش ظاهرة للزوار لحد ما محركها يجهز']);
    rows.push(['وقت الجولة', entry.timeLimit ? entry.timeLimit + ' ثانية' : 'بلا حد']);
    rows.push(['نقاط اللعبة', entry.points === null || entry.points === undefined || entry.points === '' ? 'زي القاعدة العامة' : entry.points]);
    rows.push(['الصعوبة', entry.difficulty === 'easy' ? 'سهلة' : entry.difficulty === 'hard' ? 'صعبة' : 'متوسطة']);
    rows.push(['الحركة', entry.motion === false ? 'مقفولة' : 'شغالة']);
    rows.push(['الصوت', entry.sound ? 'شغال' : 'مقفول']);
    rows.push(['مشاهد', (entry.scenes && entry.scenes.length) ? entry.scenes.length + ' مشهد' : 'لسه مفيش مشاهد']);
    return rows;
  }

  function card(id, label) {
    const box = document.createElement('div');
    box.className = 'raf-game-card';
    box.dataset.game = id;
    const h = document.createElement('h3');
    h.textContent = label;
    const p = document.createElement('p');
    p.textContent = 'قسم اللعبة ده جوه إدارة الألعاب: إعداداته وقواعده ظاهرة هنا، وتعديلها من مكان واحد في الاستوديو.';
    const dl = document.createElement('dl');
    summary(id).forEach(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = String(v);
      dl.append(dt, dd);
    });
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'افتح إعداداتها في الاستوديو';
    b.addEventListener('click', () => { show('studio'); pickGame(id); });
    box.append(h, p, dl, b);
    return box;
  }

  function show(name) {
    const panel = PANEL();
    if (!panel) return;
    panel.querySelectorAll('.raf-games-tabs button').forEach(btn => {
      btn.setAttribute('aria-selected', String(btn.dataset.pane === name));
    });
    panel.querySelectorAll('.raf-games-pane').forEach(pane => {
      pane.hidden = pane.dataset.pane !== name;
    });
    try { localStorage.setItem('raf-games-admin-tab', name); } catch (_) {}
  }

  function pickGame(id) {
    const select = document.getElementById('rgGameSelect');
    if (!select) return;
    select.value = id;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function pane(name) {
    const el = document.createElement('div');
    el.className = 'raf-games-pane';
    el.dataset.pane = name;
    return el;
  }

  function build() {
    const panel = PANEL(), form = FORM(), studio = STUDIO();
    if (built || !panel || !form || !studio || !studio.children.length) return;
    built = true;

    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.append(style);

    const tabs = document.createElement('div');
    tabs.className = 'raf-games-tabs';
    tabs.setAttribute('role', 'tablist');

    const rulesPane = pane('rules');
    const gamesPane = pane('games');
    const studioPane = pane('studio');
    const onlinePane = pane('online');
    const treasurePane = pane('treasure');

    // Split the existing form into panes without copying a single field.
    const kids = [...form.children];
    let target = rulesPane;
    kids.forEach(node => {
      if (node.id === 'rafGameStudioP114') { target = studioPane; }
      else if (node.id === 'gameAdminChecks' || (node.classList && node.classList.contains('admin-card-title') && /الألعاب الثمانية/.test(node.textContent))) { target = gamesPane; }
      else if (node.classList && node.classList.contains('admin-card-title') && /بعد تجهيز الخادم/.test(node.textContent)) { target = onlinePane; }
      else if (node.classList && node.classList.contains('form-actions')) { target = null; }
      if (target) target.append(node);
    });

    const treasure = panel.querySelector('.raf-treasure-admin');
    if (treasure) treasurePane.append(treasure);

    // Games pane: the eight live toggles stay in one grid, then a sub-section per new game.
    const newTitle = document.createElement('div');
    newTitle.className = 'admin-card-title full-span';
    newTitle.innerHTML = '<div><span class="eyebrow"><i></i> أقسام داخلية</span><h2>الألعاب الجديدة 09–20</h2><p>كل لعبة ليها قسمها هنا: إعداداتها وقواعدها، والتعديل من الاستوديو عشان مفيش نسختين من نفس القاعدة.</p></div>';
    gamesPane.append(newTitle);
    PLANNED.forEach(([id, label]) => gamesPane.append(card(id, label)));

    const note = document.createElement('p');
    note.className = 'raf-games-note';
    note.textContent = 'قواعد النقاط والمكافآت والحدود اليومية موجودة مرة واحدة في تبويب «قواعد النقاط والمكافآت»، وبتنطبق على كل الألعاب.';

    form.prepend(rulesPane, gamesPane, studioPane, onlinePane);
    form.prepend(note);
    if (treasurePane.children.length) form.after(treasurePane);

    const panes = [
      ['rules', 'قواعد النقاط والمكافآت'],
      ['games', 'الألعاب وإعداداتها'],
      ['studio', 'استوديو الألعاب'],
      ['online', 'اللعب المشترك والرهان']
    ];
    if (treasurePane.children.length) panes.push(['treasure', 'Treasure Hunt']);

    panes.forEach(([name, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.pane = name;
      b.textContent = label;
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => show(name));
      tabs.append(b);
    });

    panel.querySelector('.admin-section-heading').after(tabs);
    // The submit button lives outside the panes so it is reachable from every tab.
    const actions = form.querySelector('.form-actions');
    if (actions) form.append(actions);

    let start = 'rules';
    try { start = localStorage.getItem('raf-games-admin-tab') || 'rules'; } catch (_) {}
    if (!panes.some(([n]) => n === start)) start = 'rules';
    show(start);
  }

  function boot() {
    let tries = 0;
    const tick = () => {
      tries++;
      build();
      if (!built && tries < 20) setTimeout(tick, 400);
    };
    if (document.readyState === 'complete') tick();
    else window.addEventListener('load', tick, { once: true });
  }

  boot();
  window.RAF_GAMES_ADMIN_P169 = { build, show };
})();
