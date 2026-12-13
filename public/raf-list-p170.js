/* على الرف — دفعة بنود القايمة (84، 65، 76) — معاينة فقط.
 * 84: ثلاث كتب تجريبية في الصفقة الأسبوعية لحد ما الإدارة تختار كتبها.
 * 65: عداد البحث — السحب يحرك المكان فقط ولا يغيّر الحجم، والعد مستمر.
 * 76: بانر الترحيب بالشخصية المختارة: من طرف الشاشة للمنتصف، وقفة ثانيتين، ثم للطرف الآخر.
 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readSite = () => { try { return JSON.parse(localStorage.getItem('el3rab-v2-site-data') || '{}'); } catch (_) { return {}; } };
  const money = v => (Number(v) || 0).toLocaleString('ar-EG', { maximumFractionDigits: 2 }) + ' ج.م';

  /* ===== 84 — الصفقة الأسبوعية: ثلاث كتب تجريبية ===== */
  function weeklyDemo() {
    const grid = $('#weeklyDealGrid');
    if (!grid || !grid.querySelector('.weekly-deal-slot')) return;
    if (grid.dataset.p170Demo === '1') return;
    const host = grid.closest('section') || grid.parentElement;
    if (!host) return;
    const site = readSite();
    const products = (site.products || []).filter(p => p && p.title && !p.cartOnly && p.coverImage);
    const paper = products.filter(p => String(p.type || '') === 'ورقي');
    const picks = (paper.length >= 3 ? paper : products).slice(0, 3);
    if (!picks.length) return;
    grid.dataset.p170Demo = '1';
    let demo = document.getElementById('weeklyDealDemoGrid');
    if (!demo) {
      demo = document.createElement('div');
      demo.id = 'weeklyDealDemoGrid';
      demo.className = 'weekly-deal-demo-grid';
      grid.insertAdjacentElement('afterend', demo);
    }
    grid.hidden = true;
    grid.style.setProperty('display','none','important');
    demo.innerHTML = picks.map(p => {
      const price = Number(p.price) || 0;
      const href = '/?page=bookDetail&book=' + encodeURIComponent(p.id);
      return '<article class="book-card" data-book="' + esc(p.id) + '">'
        + '<a class="book-open-link" href="' + href + '" aria-label="افتح تفاصيل ' + esc(p.title) + '"><div class="book-cover cover-' + esc(p.coverTone || 'blue') + '"><img class="cover-photo" src="' + esc(p.coverImage) + '" alt="غلاف ' + esc(p.title) + '" loading="lazy"></div></a>'
        + '<span class="book-badge">عرض الأسبوع · تجريبي</span>'
        + '<div class="book-info"><span class="book-category">' + esc(p.category || '') + '</span>'
        + '<h3><a class="book-title-link" href="' + href + '">' + esc(p.title) + '</a></h3>'
        + '<span class="book-author">' + esc(p.author || '') + '</span>'
        + '<div class="book-buy-row"><span class="book-price" data-price-for="' + esc(p.id) + '"><span data-price-value>' + money(price) + '</span></span>'
        + '<button type="button" class="add-button" data-add="' + esc(p.id) + '" aria-label="أضف ' + esc(p.title) + ' للسلة"><span aria-hidden="true">🛒</span></button></div></div></article>';
    }).join('');
  }
  function watchWeekly() {
    const grid = $('#weeklyDealGrid');
    if (!grid) return;
    weeklyDemo();
    new MutationObserver(() => {
      const demo = document.getElementById('weeklyDealDemoGrid');
      if (grid.querySelector('.weekly-deal-slot')) {
        if (demo && !demo.hidden) return;
        grid.dataset.p170Demo = '0';
        weeklyDemo();
      } else if (demo) {
        demo.remove();
        grid.hidden = false;
        grid.style.display = '';
        grid.dataset.p170Demo = '0';
      }
    }).observe(grid, { childList: true });
  }

  /* ===== 65 — عداد البحث: السحب لا يغيّر الحجم ===== */
  // السبب: العداد position:fixed وبيه bottom من الـCSS؛ لما السحب يحط top من غير bottom:auto
  // المتصفح بيمدّ الصندوق بين top و bottom فيتضاعف الطول. الحل: bottom:auto مع أي top محفوظ.
  function lockClockBox() {
    const clock = document.getElementById('rafTreasureClock');
    if (!clock) return;
    if (clock.style.top && clock.style.bottom !== 'auto') clock.style.bottom = 'auto';
  }
  setInterval(lockClockBox, 600);
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#rafTreasureDrag')) lockClockBox(); }, true);

  /* ===== 76 — بانر الترحيب بالشخصية المختارة ===== */
  function characterImage() {
    try {
      const core = window.RAF_MOTION_CORE;
      const cfg = core && core.validate ? core.validate(JSON.parse(localStorage.getItem(core.storageKey(window.RAF_TEST_MODE)) || '{}')) : {};
      const list = JSON.parse(localStorage.getItem('el3rab-v2-virtual-mascots') || '[]');
      const chosen = list.find(c => c.id === cfg.character && typeof c.image === 'string');
      if (chosen) return chosen.image;
      const first = list.find(c => typeof c.image === 'string' && /^(data:image\/|\/assets\/)/.test(c.image));
      if (first) return first.image;
    } catch (_) { }
    return '/assets/rafawy-mascot.png';
  }
  const TOTAL_MS = 4600; // 1.2s دخول + 2.2s وقفة في المنتصف + 1.2s خروج
  function installWelcome() {
    const P = window.RAF_PRESENTATION;
    if (!P || typeof P.showBanner !== 'function' || P.__p170Welcome) return;
    P.__p170Welcome = true;
    const original = P.showBanner.bind(P);
    P.showBanner = function (which, name, override) {
      if (which !== 'customer') return original(which, name, override);
      try {
        const stored = P.load ? P.load() : {};
        const cfg = Object.assign({}, (P.DEFAULTS && P.DEFAULTS.customer) || {}, stored.customer || {}, override || {});
        if (cfg.enabled === false) return;
        const factory = String((P.DEFAULTS && P.DEFAULTS.customer && P.DEFAULTS.customer.leading) || '').trim();
        let lead = String(cfg.leading || '').trim();
        const arabic = !String(document.documentElement.lang || 'ar').toLowerCase().startsWith('en');
        if (arabic && (!lead || lead === factory || /^welcome back/i.test(lead))) lead = 'أهلًا بعودتك،';
        const trail = String(cfg.trailing || '').trim();
        let banner = document.getElementById('rafPresentationBanner');
        if (!banner) {
          banner = document.createElement('div');
          banner.id = 'rafPresentationBanner';
          banner.className = 'raf-presentation-banner';
          banner.setAttribute('role', 'status');
          banner.setAttribute('aria-live', 'polite');
          document.body.append(banner);
        }
        clearTimeout(banner.__p170Timer);
        banner.hidden = false;
        banner.dataset.audience = 'customer';
        banner.dataset.position = ['top', 'center', 'bottom'].includes(cfg.position) ? cfg.position : 'center';
        banner.dataset.variant = ['plane', 'balloon', 'paper', 'ribbon'].includes(cfg.variant) ? cfg.variant : 'plane';
        const bg = /^#[a-f0-9]{6}$/i.test(cfg.background || '') ? cfg.background : '#fff3dc';
        const fg = /^#[a-f0-9]{6}$/i.test(cfg.textColor || '') ? cfg.textColor : '#273e47';
        const opacity = Math.min(1, Math.max(0.15, (Number(cfg.opacity) || 95) / 100));
        banner.style.setProperty('--raf-welcome-bg', bg);
        banner.style.setProperty('--raf-welcome-fg', fg);
        banner.style.setProperty('--raf-welcome-opacity', String(opacity));
        if (P.font) {
          const chosen = P.font(cfg.font);
          if (chosen && chosen.family) banner.style.setProperty('--raf-welcome-font', '"' + String(chosen.family).replace(/["\\]/g, '') + '",Tahoma,sans-serif');
          if (chosen && chosen.weight) banner.style.setProperty('--raf-welcome-weight', String(chosen.weight));
        }
        const head = document.querySelector('.site-header');
        const headBottom = head ? Math.max(0, head.getBoundingClientRect().bottom) : 84;
        const wantTop = banner.dataset.position === 'center' ? Math.round(window.innerHeight * 0.42) : Math.round(headBottom + 14);
        banner.style.setProperty('top', wantTop + 'px', 'important');
        const text = [lead, String(name || 'القارئ').trim(), trail].filter(Boolean).join(' ');
        banner.innerHTML = '<img class="raf-welcome-char" src="' + esc(characterImage()) + '" alt=""><span class="raf-presentation-text">' + esc(text) + '</span>';
        banner.classList.remove('raf-presentation-visible', 'raf-presentation-leaving', 'raf-welcome-travel');
        void banner.offsetWidth;
        banner.classList.add('raf-welcome-travel');
        banner.__p170Timer = setTimeout(() => {
          banner.classList.remove('raf-welcome-travel');
          banner.hidden = true;
        }, TOTAL_MS);
      } catch (error) {
        console.warn('p170 welcome:', error);
        try { original(which, name, override); } catch (_) { }
      }
    };
  }


  /* ===== 13 — الكتب الدراسية: سنة → مادة → كتب ===== */
  function cardHtml(p, badge) {
    const price = Number(p.price) || 0;
    const href = '/?page=bookDetail&book=' + encodeURIComponent(p.id);
    return '<article class="book-card" data-book="' + esc(p.id) + '">'
      + '<a class="book-open-link" href="' + href + '" aria-label="افتح تفاصيل ' + esc(p.title) + '"><div class="book-cover cover-' + esc(p.coverTone || 'blue') + '"><img class="cover-photo" src="' + esc(p.coverImage || '') + '" alt="غلاف ' + esc(p.title) + '" loading="lazy"></div></a>'
      + (badge ? '<span class="book-badge">' + esc(badge) + '</span>' : '')
      + '<div class="book-info"><span class="book-category">' + esc(p.category || '') + '</span>'
      + '<h3><a class="book-title-link" href="' + href + '">' + esc(p.title) + '</a></h3>'
      + '<span class="book-author">' + esc(p.author || '') + '</span>'
      + '<div class="book-buy-row"><span class="book-price" data-price-for="' + esc(p.id) + '"><span data-price-value>' + money(price) + '</span></span>'
      + '<button type="button" class="add-button" data-add="' + esc(p.id) + '" aria-label="أضف ' + esc(p.title) + ' للسلة"><span aria-hidden="true">🛒</span></button></div></div></article>';
  }
  const STUDY_YEARS = ['الصف الأول الثانوي', 'الصف الثاني الثانوي', 'الصف الثالث الثانوي'];
  const STUDY_SUBJECTS = ['رياضيات', 'علوم', 'لغة عربية', 'لغة إنجليزية'];
  function studyBooks() {
    const section = document.getElementById('studyBooks');
    if (!section || section.dataset.p170Study === '1') return;
    const original = section.querySelector('#studyBooksGrid') || section.querySelector('.book-grid');
    if (!original) return;
    const site = readSite();
    // بند 13: الصفوف والمواد بقت من إعدادات الموقع (studyCatalog) وربط الكتاب من نموذج الكتاب،
    // مش توزيع تلقائي. لو مفيش صفوف متعرّفة، القسم يفضل زي ما هو.
    const catalog = site.settings && site.settings.studyCatalog;
    const grades = ((catalog && catalog.grades) || []).filter(g => g && g.name && g.visible !== false);
    const products = (site.products || []).filter(p => p && p.title && /مدرس/.test(String(p.type || '')));
    if (!products.length || !grades.length) return;
    const gradeById = new Map(grades.map(g => [String(g.id), g]));
    const rows = products.filter(p => p.studyGrade && gradeById.has(String(p.studyGrade))).map(p => {
      const grade = gradeById.get(String(p.studyGrade));
      const subjects = (grade.subjects || []).filter(s => s && s.name && s.visible !== false);
      const subject = subjects.find(s => String(s.id) === String(p.studySubject || ''));
      return { product: p, gradeId: String(grade.id), year: grade.name, subject: subject ? subject.name : 'بدون مادة' };
    });
    if (!rows.length) return;
    const years = grades.filter(g => rows.some(r => r.gradeId === String(g.id))).map(g => g.name);
    const host = document.createElement('div');
    host.className = 'raf-study-browser';
    host.innerHTML = '<div class="raf-study-step" data-step="year"><strong>السنة الدراسية</strong><div class="raf-study-chips"></div></div>'
      + '<div class="raf-study-step" data-step="subject" hidden><strong>المادة</strong><div class="raf-study-chips"></div></div>'
      + '<div class="raf-study-result"></div>';
    original.insertAdjacentElement('beforebegin', host);
    original.hidden = true;
    original.style.setProperty('display', 'none', 'important');
    section.dataset.p170Study = '1';
    const yearBox = host.querySelector('[data-step=year] .raf-study-chips');
    const subjBox = host.querySelector('[data-step=subject] .raf-study-chips');
    const result = host.querySelector('.raf-study-result');
    const chip = (label, active) => '<button type="button" class="raf-study-chip' + (active ? ' is-on' : '') + '">' + esc(label) + '</button>';
    function renderYears(active) { yearBox.innerHTML = years.map(y => chip(y, y === active)).join(''); }
    function renderSubjects(year, active) {
      const subs = [...new Set(rows.filter(r => r.year === year).map(r => r.subject))];
      subjBox.innerHTML = subs.map(s => chip(s, s === active)).join('');
      host.querySelector('[data-step=subject]').hidden = false;
      return subs;
    }
    function renderBooks(year, subject) {
      const list = rows.filter(r => r.year === year && r.subject === subject).map(r => r.product);
      result.innerHTML = list.length
        ? '<div class="weekly-deal-demo-grid">' + list.map(p => cardHtml(p, '')).join('') + '</div>'
        : '<p class="raf-empty-category">مفيش كتب في المادة دي لسه.</p>';
    }
    let currentYear = '', currentSubject = '';
    renderYears('');
    host.addEventListener('click', e => {
      const b = e.target.closest('.raf-study-chip');
      if (!b) return;
      const step = b.closest('[data-step]').dataset.step;
      if (step === 'year') {
        currentYear = b.textContent.trim(); currentSubject = '';
        renderYears(currentYear);
        const subs = renderSubjects(currentYear, '');
        result.innerHTML = '';
        if (subs.length === 1) { currentSubject = subs[0]; renderSubjects(currentYear, currentSubject); renderBooks(currentYear, currentSubject); }
      } else {
        currentSubject = b.textContent.trim();
        renderSubjects(currentYear, currentSubject);
        renderBooks(currentYear, currentSubject);
      }
    });
  }

  function boot() {
    watchWeekly();
    studyBooks();
    installWelcome();
    // البانر ممكن يظهر بعد التحميل (زيارة/دخول)، فنثبّت الالتفاف أول ما الوحدة تكون جاهزة.
    let tries = 0;
    const t = setInterval(() => { installWelcome(); if (++tries > 20 || (window.RAF_PRESENTATION && window.RAF_PRESENTATION.__p170Welcome)) clearInterval(t); }, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
