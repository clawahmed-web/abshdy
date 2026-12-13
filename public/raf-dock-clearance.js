/* على الرف — bottom clearance for the floating shortcut dock (6 Dec 2026)
 * The dock is fixed over the page, so the last rows of the footer (map links,
 * font-size controls, copyright) used to slide underneath it. This adds an
 * invisible spacer at the end of the document, exactly as tall as the dock, so
 * nothing ever sits under it at the bottom of the page. It only runs while the
 * dock is anchored to the bottom; top/left/right/custom placements are left
 * alone. Presentation only: it never touches dock content or settings.
 */
(() => {
  "use strict";
  const SPACER_ID = "rafDockClearance";
  // The dock floats 10px above the bottom edge, so its top edge sits about
  // (height + 62)px up from the bottom; the spacer has to reach past that top
  // edge or the last footer row still slides under the icons.
  const GAP = 70;

  function bottomDock() {
    const dock = document.getElementById("rafGlassDock");
    if (!dock) return null;
    const position = dock.dataset.position || "bottom";
    return position === "bottom" ? dock : null;
  }

  function apply() {
    const dock = bottomDock();
    let spacer = document.getElementById(SPACER_ID);
    if (!dock) {
      if (spacer) spacer.remove();
      return;
    }
    const height = Math.ceil(dock.getBoundingClientRect().height);
    if (!height) return;
    if (!spacer) {
      spacer = document.createElement("div");
      spacer.id = SPACER_ID;
      spacer.setAttribute("aria-hidden", "true");
      spacer.style.cssText = "height:0;margin:0;padding:0;border:0;pointer-events:none";
      document.body.appendChild(spacer);
    }
    spacer.style.height = height + GAP + "px";
  }

  function watch() {
    apply();
    const dock = document.getElementById("rafGlassDock");
    if (dock && dock.dataset.rafClearanceWatch !== "1") {
      dock.dataset.rafClearanceWatch = "1";
      new MutationObserver(apply).observe(dock, {
        attributes: true,
        attributeFilter: ["data-position", "style", "class", "hidden"],
        childList: true,
        subtree: true
      });
    }
  }

  window.addEventListener("resize", apply);
  document.addEventListener("raf:glass-dock-changed", apply);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch, { once: true });
  else watch();
  window.addEventListener("load", watch, { once: true });
  setTimeout(watch, 1200);
  setTimeout(watch, 3200);
})();
