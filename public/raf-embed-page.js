(function(){'use strict';
/* When an admin page is opened inside the admin tools panel (?embedded=1) it drops
   its own page header and background and reports its height to the parent, so it
   reads as part of the admin screen instead of a separate page. Standalone use of
   the same page is unchanged. */
if(!new URLSearchParams(location.search).has('embedded'))return;
const style=document.createElement('style');
style.textContent='body{background:transparent!important}body>header{display:none!important}main{max-width:none!important;padding:0!important;margin:0!important}article{margin:10px 0}';
document.head.append(style);
function theme(){try{const p=parent.getComputedStyle(parent.document.body);document.body.style.fontFamily=p.fontFamily;document.body.style.color=p.color}catch(e){}}
theme();
let last=0;
function resize(){const main=document.querySelector('main');const h=Math.ceil((main&&main.getBoundingClientRect().height)||document.body.scrollHeight)+24;if(h!==last){last=h;try{parent.postMessage({kind:'raf-embed-height',height:h},location.origin)}catch(e){}}}
try{new ResizeObserver(resize).observe(document.body)}catch(e){}
setTimeout(resize,600);setTimeout(resize,1600);window.addEventListener('load',resize);
})();
