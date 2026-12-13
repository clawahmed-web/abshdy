/* على الرف — preview seed: سلسلة «هاري بوتر» (النسخة العربية، نهضة مصر)
 * Item 12-ب: the series page needs a real series with real books instead of
 * empty racks. The books here are the seven Arabic volumes, in reading order.
 * Only bibliographic facts are seeded. Prices are deliberately left at zero:
 * the shop's prices must come from the admin, so the card shows a placeholder
 * label instead of a made-up number. Preview only; nothing is published.
 */
(() => {
  "use strict";
  const SERIES = "هاري بوتر";
  const BOOKS = [
    ["هاري بوتر وحجر الفيلسوف", 1],
    ["هاري بوتر وحجرة الأسرار", 2],
    ["هاري بوتر وسجين أزكابان", 3],
    ["هاري بوتر وكأس النار", 4],
    ["هاري بوتر وجماعة العنقاء", 5],
    ["هاري بوتر والأمير الهجين", 6],
    ["هاري بوتر ومقدسات الموت", 7]
  ];
  const KEY = "el3rab-v2-site-data";
  const PRICE_NOTE = "السعر من الإدارة";

  function products() {
    return BOOKS.map((row, index) => ({
      id: "hp-" + row[1],
      title: row[0],
      author: "ج. ك. رولينج",
      publisher: "نهضة مصر",
      category: "فانتازيا",
      type: "ورقي",
      language: "ar",
      price: 0,
      stockQuantity: 0,
      series: SERIES,
      seriesOrder: row[1],
      description: ""
    }));
  }

  function merge() {
    let data;
    try { data = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_) { return false; }
    if (!data || typeof data !== "object") return false;
    const list = Array.isArray(data.products) ? data.products : (data.products = []);
    let added = 0;
    for (const book of products()) {
      if (!list.some(item => item && item.id === book.id)) { list.push(book); added++; }
    }
    data.settings = data.settings || {};
    const catalog = Array.isArray(data.settings.seriesCatalog) ? data.settings.seriesCatalog : (data.settings.seriesCatalog = []);
    const config = { name: SERIES, titleEn: "Harry Potter", effect: "sparkle", orderMode: "reading", layout: "grid", rafSeed: 1 };
    const existing = catalog.find(item => item && item.name === SERIES);
    if (!existing) { catalog.push(config); added++; }
    else if (existing.rafSeed === 1 && existing.layout !== config.layout) { Object.assign(existing, config); added++; }
    if (!added) return false;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) { return false; }
    return true;
  }

  function labelPrices() {
    const ids = new Set(BOOKS.map(row => "hp-" + row[1]));
    document.querySelectorAll("[data-price-for]").forEach(node => {
      if (!ids.has(node.getAttribute("data-price-for"))) return;
      if (node.dataset.rafSeedPrice === "1") return;
      node.dataset.rafSeedPrice = "1";
      const value = node.querySelector("[data-price-value]");
      if (value) value.textContent = PRICE_NOTE;
      node.querySelectorAll("del").forEach(strike => strike.remove());
    });
  }

  function boot() {
    merge();
    labelPrices();
    const grid = document.getElementById("seriesGrid");
    if (grid) new MutationObserver(labelPrices).observe(grid, { childList: true, subtree: true });
  }

  boot();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  window.addEventListener("load", boot, { once: true });
  setTimeout(boot, 2500);
})();
