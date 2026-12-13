/* 142: prefetch a book page when the pointer rests on a book link (desktop pointers only, once per link, skipped on data saver). */
(function(){'use strict';var c=navigator.connection||{};if(c.saveData)return;var done={};
document.addEventListener('pointerover',function(e){if(e.pointerType!=='mouse')return;var a=e.target.closest&&e.target.closest('a[href^="/books/"]');if(!a||done[a.href])return;
var t=setTimeout(function(){done[a.href]=1;var l=document.createElement('link');l.rel='prefetch';l.href=a.href;document.head.appendChild(l)},150);
a.addEventListener('pointerout',function(){clearTimeout(t)},{once:true});},{passive:true});})();
