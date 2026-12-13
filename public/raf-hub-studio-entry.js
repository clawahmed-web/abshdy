/* على الرف — عناصر الأدمن جوّه الزر العائم (6 ديسمبر 2026)
   Ahmed: «استوديو التصميم» و«مولّد QR» يظهروا لما اليوزر يكون من الإدارة بس.
   The decision comes from the server: GET /api/access/me reads the staff session
   cookies (raf_admin / raf_employee) and answers {role:"owner"|"employee"|...}.
   For anyone else the two items are never created (QR is also removed from the
   DOM), so a visitor cannot reveal them by flipping CSS or the hidden attribute.
   Fail closed: if the check errors, nothing staff-only is rendered.
 */
(() => {
  "use strict";

  const STAFF_ROLES = new Set(["owner", "employee"]);
  const STUDIO_LABEL = "🎨 استوديو التصميم";

  const nav = () => document.querySelector(".raf-phone-hub nav");
  const isQrItem = (button) => (button.textContent || "").includes("QR");

  let qrStash = null;

  function removeQrItem() {
    const box = nav();
    if (!box) return;
    [...box.querySelectorAll("button")].filter(isQrItem).forEach((button) => {
      qrStash = button; // kept so a staff session can get it back after a blip
      button.remove();
    });
  }

  function revealQrItem() {
    const box = nav();
    if (!box) return;
    const present = [...box.querySelectorAll("button")].filter(isQrItem);
    if (present.length) {
      present.forEach((button) => { button.hidden = false; });
      return;
    }
    if (qrStash) {
      qrStash.hidden = false;
      box.append(qrStash);
      qrStash = null;
    }
  }

  function addStudioItem() {
    const box = nav();
    if (!box || box.querySelector("[data-raf-hub-studio]")) return;
    const studio = document.getElementById("rafStudioEntry");
    if (!studio) return;
    const item = document.createElement("button");
    item.type = "button";
    item.setAttribute("data-raf-hub-studio", "");
    item.textContent = STUDIO_LABEL;
    item.addEventListener("click", () => {
      studio.click();
      box.hidden = true;
      const toggle = document.querySelector(".raf-phone-hub > button");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    });
    box.append(item);
  }

  function removeStudioItem() {
    const box = nav();
    if (!box) return;
    [...box.querySelectorAll("[data-raf-hub-studio]")].forEach((item) => item.remove());
  }

  let staff = null;

  async function isStaff() {
    if (staff !== null) return staff;
    try {
      const response = await fetch("/api/access/me", { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) return (staff = false);
      const who = await response.json();
      staff = Boolean(who && STAFF_ROLES.has(String(who.role || "")));
    } catch (_) {
      staff = false;
    }
    return staff;
  }

  async function sync() {
    if (!nav()) return;
    if (await isStaff()) {
      revealQrItem();
      addStudioItem();
    } else {
      removeQrItem();
      removeStudioItem();
    }
  }

  // Small hook so the staff/visitor decision can be re-run and inspected (used
  // by the QA checks; it does not change what the menu shows on its own).
  window.RAF_HUB_STAFF = {
    sync: sync,
    state: () => staff,
    reset: () => { staff = null; return sync(); }
  };

  // The hub and its QR item are built by raf-phone-hub.js, so re-check while the
  // page settles instead of assuming a single fixed moment.
  [0, 500, 1500, 3000, 5000].forEach((delay) => setTimeout(sync, delay));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync, { once: true });
  const observer = new MutationObserver(() => {
    if (!nav() || staff !== null) return;
    sync();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 8000);
})();
