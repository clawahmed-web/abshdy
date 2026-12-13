/* على الرف — السلة جوّه الزر العائم (6 ديسمبر 2026)
   The glass dock was the only way to the cart. It is hidden now, so the ✦ menu
   carries a cart item that clicks the very same #cart entry the dock used. */
(() => {
  "use strict";
  const LABEL = "🛒 السلة";
  const nav = () => document.querySelector(".raf-phone-hub nav");

  function openCart() {
    const link = document.querySelector('#rafGlassDock a[href="#cart"]') || document.querySelector('a[href="#cart"]');
    if (link) { link.click(); return; }
    location.hash = "cart";
  }

  function add() {
    const box = nav();
    if (!box || box.querySelector("[data-raf-hub-cart]")) return;
    const item = document.createElement("button");
    item.type = "button";
    item.setAttribute("data-raf-hub-cart", "");
    item.textContent = LABEL;
    item.addEventListener("click", () => {
      openCart();
      box.hidden = true;
      const toggle = document.querySelector(".raf-phone-hub > button");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    });
    box.append(item);
  }

  [0, 400, 1200, 2500].forEach((delay) => setTimeout(add, delay));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add, { once: true });
})();
