/* 149: journey player interactivity: scene entrance animation, shake when a crack is added, keys 1-9 pick a choice. */
(function(){
  'use strict';
  var $=function(i){return document.getElementById(i)};
  var scene=$('scene'),text=document.querySelector('.p115-story-text'),title=$('sceneTitle'),cracks=$('crackCount');
  if(!scene||!text||!title)return;
  function replay(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
  new MutationObserver(function(){replay(scene,'rj-enter');replay(text,'rj-enter')}).observe(title,{childList:true,characterData:true,subtree:true});
  if(cracks){var last=cracks.textContent;new MutationObserver(function(){if(cracks.textContent!==last){last=cracks.textContent;replay(scene,'rj-shake')}}).observe(cracks,{childList:true,characterData:true,subtree:true})}
  var hint=document.createElement('p');hint.className='rj-hint';hint.textContent='تقدر تختار بالأرقام من الكيبورد (1، 2، 3...).';
  var ch=$('choices');if(ch&&ch.parentNode)ch.parentNode.insertBefore(hint,ch.nextSibling);
  document.addEventListener('keydown',function(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;var t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;
    var n=parseInt(e.key,10);if(!n||!ch)return;var b=ch.querySelectorAll('button')[n-1];if(b)b.click();
  });
  replay(scene,'rj-enter');replay(text,'rj-enter');
})();
