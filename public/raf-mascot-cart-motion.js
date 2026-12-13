/* على الرف — mascot add-to-cart motion (new, 2026-12-06)
 * Rafawy pops out of the book card the customer just added, hops across the
 * screen in a curve, and lands on the cart button, which bounces and pops the
 * counter. Presentation only: it never touches cart data or prices.
 */
(() => {
  "use strict";
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastCardRect = null;

  const STYLE_ID = "raf-cart-motion-style";
  const CSS = `
  .raf-cart-mascot{position:fixed;left:0;top:0;width:64px;height:64px;object-fit:contain;pointer-events:none;z-index:2147483000;filter:drop-shadow(0 8px 14px rgba(0,0,0,.35));will-change:transform,opacity}
  .raf-cart-spark{position:fixed;left:0;top:0;font-size:26px;font-weight:700;line-height:1;color:#b8791f;text-shadow:0 0 9px rgba(255,255,255,.95),0 0 3px rgba(255,255,255,.9),0 1px 3px rgba(0,0,0,.35);pointer-events:none;z-index:2147483000;will-change:transform,opacity}
  @keyframes rafCartBounce{0%{transform:translateY(0) scale(1)}30%{transform:translateY(-7px) scale(1.12)}60%{transform:translateY(2px) scale(.96)}100%{transform:translateY(0) scale(1)}}
  @keyframes rafCountPop{0%{transform:scale(1)}45%{transform:scale(1.55)}100%{transform:scale(1)}}
  .raf-cart-bounce{animation:rafCartBounce .52s cubic-bezier(.34,1.56,.64,1) both}
  .raf-count-pop{animation:rafCountPop .48s cubic-bezier(.34,1.56,.64,1) both}
  `;

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function mascotSource() {
    const avatar = document.getElementById("mascotAvatar");
    const src = (avatar && (avatar.currentSrc || avatar.src)) || "";
    return src || "/assets/section-mascots/425891.png";
  }

  function counterValue() {
    const counter = document.getElementById("cartCount");
    return Number((counter && counter.textContent) || 0);
  }

  function rememberCard(event) {
    const button = event.target.closest("[data-add],[data-chat-add],.raf-plus-btn,[data-card-add]") ||
      event.target.closest('button[aria-label*="أضف"][aria-label*="السلة"],button[aria-label*="أضف الكتاب"]');
    if (!button) return;
    const card = button.closest("[data-book],.book-card,article,.raf-book-card,.product-card") || button;
    lastCardRect = card.getBoundingClientRect();
    const before = counterValue();
    // The cart re-renders its own counter, so confirm the add by reading the
    // live value after the click instead of watching a node that gets replaced.
    setTimeout(() => {
      if (counterValue() > before) flyToCart();
      else lastCardRect = null;
    }, 180);
  }

  function sparkles(x, y) {
    const glyphs = ["★", "✦", "★", "✧", "★", "✦", "★"];
    glyphs.forEach((glyph, index) => {
      const spark = document.createElement("span");
      spark.className = "raf-cart-spark";
      spark.textContent = glyph;
      document.body.appendChild(spark);
      const angle = (-Math.PI / 2) + (index - 3) * 0.42;
      const distance = 42 + (index % 3) * 26;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const from = "translate(" + (x - 13) + "px," + (y - 13) + "px)";
      spark.style.transform = from;
      spark.animate(
        [
          { transform: from + " scale(.5)", opacity: 1 },
          { transform: "translate(" + (x - 13 + dx * .55) + "px," + (y - 13 + dy * .55) + "px) scale(1.15)", opacity: 1, offset: .5 },
          { transform: "translate(" + (x - 13 + dx) + "px," + (y - 13 + dy) + "px) scale(.9)", opacity: 0 }
        ],
        { duration: 780, easing: "cubic-bezier(.22,.61,.36,1)", delay: index * 28 }
      ).finished.then(() => spark.remove(), () => spark.remove());
    });
  }

  function landOnCart(cart) {
    cart.classList.remove("raf-cart-bounce");
    void cart.offsetWidth;
    cart.classList.add("raf-cart-bounce");
    const counter = document.getElementById("cartCount");
    if (counter) {
      counter.classList.remove("raf-count-pop");
      void counter.offsetWidth;
      counter.classList.add("raf-count-pop");
    }
    const box = cart.getBoundingClientRect();
    sparkles(box.left + box.width / 2, box.top + box.height / 2);
  }

  // Admin switch: the dock settings panel (Admin > الرف الزجاجي) can turn this
  // motion off for everyone; a site-data flag does the same if it is ever set
  // from the main settings screen.
  function motionAllowed() {
    try {
      const env = window.RAF_TEST_MODE ? "TEST" : "LIVE";
      const raw = localStorage.getItem("raf-glass-dock-config:" + env) || localStorage.getItem("raf-glass-dock-config:LIVE");
      if (raw) {
        const config = JSON.parse(raw);
        if (config && config.motion === false) return false;
      }
    } catch (_) {}
    try {
      const site = JSON.parse(localStorage.getItem("el3rab-v2-site-data") || "{}");
      if (site && site.settings && site.settings.rafMascotMotion === false) return false;
    } catch (_) {}
    return true;
  }

  function cartTarget() {
    const candidates = [document.getElementById("cartOpen"), ...document.querySelectorAll('.raf-gd-icon[aria-label="السلة"],[data-cart-open],[data-open-cart]')];
    let fallback = null;
    for (const node of candidates) {
      if (!node) continue;
      const box = node.getBoundingClientRect();
      if (box.width && box.height) return node;
      fallback = fallback || node;
    }
    return fallback;
  }

  async function flyToCart() {
    if (REDUCED || !lastCardRect || !motionAllowed()) return;
    const cart = cartTarget();
    if (!cart) return;
    ensureStyle();
    const card = lastCardRect;
    lastCardRect = null;
    const target = cart.getBoundingClientRect();
    if (!target.width) return;

    const mascot = document.createElement("img");
    mascot.className = "raf-cart-mascot";
    mascot.alt = "";
    mascot.decoding = "async";
    mascot.src = mascotSource();
    document.body.appendChild(mascot);

    const size = 64;
    const startX = card.left + card.width / 2 - size / 2;
    const startY = card.top + Math.min(24, card.height / 3) - size / 2;
    const endX = target.left + target.width / 2 - size / 2;
    const endY = target.top + target.height / 2 - size / 2;

    // 1) pop out of the book card, waving once.
    try {
      await mascot.animate(
        [
          { transform: "translate(" + startX + "px," + (startY + 26) + "px) scale(.2) rotate(-8deg)", opacity: 0 },
          { transform: "translate(" + startX + "px," + (startY - 10) + "px) scale(1.12) rotate(6deg)", opacity: 1, offset: .55 },
          { transform: "translate(" + startX + "px," + startY + "px) scale(1) rotate(0deg)", opacity: 1 }
        ],
        { duration: 320, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "forwards" }
      ).finished;
    } catch (_) {}

    // 2) arc across the screen in two hops, shrinking as it lands.
    const steps = 22;
    const frames = [];
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      const eased = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = startX + (endX - startX) * eased;
      const baseY = startY + (endY - startY) * eased;
      const hop = Math.abs(Math.sin(Math.PI * 2 * t)) * (52 * (1 - t * .55));
      const y = baseY - hop;
      const scale = 1 - t * .45;
      const tilt = Math.sin(Math.PI * 2 * t) * 10;
      frames.push({
        transform: "translate(" + x + "px," + y + "px) scale(" + scale.toFixed(3) + ") rotate(" + tilt.toFixed(2) + "deg)",
        opacity: t > .88 ? 0.15 : 1
      });
    }
    try {
      await mascot.animate(frames, { duration: 880, easing: "linear", fill: "forwards" }).finished;
    } catch (_) {}
    mascot.remove();
    landOnCart(cart);
  }

  document.addEventListener("click", rememberCard, true);
})();
