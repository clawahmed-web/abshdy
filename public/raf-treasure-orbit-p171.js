/* p171 — الشخصيات اللي اتلقت في Treasure Hunt تفضل تلف حوالين عداد الوقت
   - كل الشخصيات المكتشفة على مسار واحد حوالين صندوق العداد (مقاسه ما بيتغيرش)
   - مسافات متساوية بينهم فمفيش تراكب
   - الدوران يقف لما الكل يتلقى أو الوقت يخلص أو العداد يتخفي
   - مفيش أي لمس للعداد نفسه ولا لحالته
*/
(function () {
  if (window.__rafTreasureOrbit) return;
  window.__rafTreasureOrbit = 1;

  var chars = [];        // {el, src}
  var ring = null;
  var angle = 0;         // راديان
  var last = 0;
  var raf = 0;
  var stopped = false;
  var SPEED = 0.00055;   // ~19 ثانية للفة الكاملة
  var GAP = 48;          // المسافة بين حدود العداد والمسار

  function ensureRing() {
    if (ring && document.body.contains(ring)) return ring;
    ring = document.createElement('div');
    ring.id = 'rafTreasureOrbit';
    document.body.appendChild(ring);
    return ring;
  }

  function clockEl() {
    return document.getElementById('rafTreasureClock');
  }

  function counts() {
    var el = document.getElementById('rafTreasureFound');
    var m = (el && el.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
    return m ? { found: +m[1], total: +m[2] } : { found: chars.length, total: 0 };
  }

  function isDone() {
    var c = clockEl();
    if (!c || c.hidden) return true;
    if (c.classList.contains('is-expired')) return true;
    var k = counts();
    return k.total > 0 && k.found >= k.total;
  }

  function paint() {
    var c = clockEl();
    var r = ensureRing();
    if (!c || c.hidden || !chars.length) { r.style.display = 'none'; return; }
    var b = c.getBoundingClientRect();
    if (!b.width) { r.style.display = 'none'; return; }
    r.style.display = 'block';
    r.style.left = (b.left + b.width / 2) + 'px';
    r.style.top = (b.top + b.height / 2) + 'px';
    var radius = Math.max(b.width, b.height) / 2 + GAP;
    var n = chars.length;
    for (var i = 0; i < n; i++) {
      var a = angle + (Math.PI * 2 * i) / n;
      chars[i].el.style.transform = 'translate(-50%,-50%) translate(' +
        (Math.cos(a) * radius).toFixed(1) + 'px,' + (Math.sin(a) * radius).toFixed(1) + 'px)';
    }
  }

  function tick(ts) {
    var dt = last ? Math.min(80, ts - last) : 16;
    last = ts;
    if (!stopped && isDone()) { stopped = true; ring && ring.classList.add('is-stopped'); }
    if (!stopped) angle += dt * SPEED;
    paint();
    raf = requestAnimationFrame(tick);
  }

  function add(info) {
    if (!info || !info.src) return;
    for (var i = 0; i < chars.length; i++) if (chars[i].src === info.src) return;
    var el = document.createElement('img');
    el.className = 'raf-treasure-orbit-char';
    el.src = info.src;
    el.alt = info.alt || '';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;left:0;top:0;width:46px;height:46px;max-width:none;max-height:none;object-fit:contain;border-radius:50%;background:#fffdf6;padding:2px;box-shadow:0 4px 10px rgba(0,0,0,.28);will-change:transform;pointer-events:none';
    ensureRing().appendChild(el);
    chars.push({ el: el, src: info.src });
    stopped = false;
    if (ring) ring.classList.remove('is-stopped');
    if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
  }

  /* نقرأ بيانات الشخصية قبل ما كود اللعبة يشيلها من الصفحة */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-raf-hunt-sprite]') : null;
    if (!b) return;
    var img = b.querySelector('img');
    if (!img) return;
    var info = { src: img.src, alt: img.alt };
    setTimeout(function () { add(info); }, 40);
  }, true);

  window.addEventListener('resize', paint);
  setInterval(function () { if (chars.length) { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } } }, 1500);
})();
