/* P143: the music player's add form is opened by one small round "+" button
   (add a song or video by link, or upload a file). Nothing else about the player changes. */
(() => {
  'use strict';
  if (document.querySelector('main.admin-layout') || /(^|\/)admin(\.html)?$/.test(location.pathname)) return;
  const style = document.createElement('style');
  style.textContent = `
#musicPanel details.raf-music-add{margin:6px 0}
#musicPanel details.raf-music-add>summary{list-style:none;width:34px;height:34px;border-radius:50%;background:#c8963e;color:#fff;font:700 22px/34px system-ui,sans-serif;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3);user-select:none}
#musicPanel details.raf-music-add>summary::-webkit-details-marker{display:none}
#musicPanel details.raf-music-add[open]>summary{background:#7a5617}
#musicPanel details.raf-music-add[open]>summary::before{content:"\\2212"}
#musicPanel details.raf-music-add:not([open])>summary::before{content:"+"}
#musicPanel details.raf-music-add>summary{font-size:0}
#musicPanel details.raf-music-add>summary::before{font:700 22px/34px system-ui,sans-serif}`;
  document.head.append(style);
  function apply() {
    const s = document.querySelector('#musicPanel details.raf-music-add>summary');
    if (!s || s.dataset.plus) return;
    s.dataset.plus = '1';
    s.textContent = '';
    s.setAttribute('aria-label', 'إضافة أغنية أو فيديو (رابط أو ملف)');
    s.title = 'إضافة أغنية أو فيديو';
  }
  const t = setInterval(apply, 400);
  setTimeout(() => clearInterval(t), 15000);
  apply();
})();
