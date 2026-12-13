/* 172: short section intros for the home page.
   DRAFT copy written for the preview: neutral wording only, no prices, discounts, promises or claims.
   Every line lives in the INTROS map below, so any line can be reworded in one place. */
(function(){
  'use strict';
  var INTROS=[
    ['خدمات المكتبة','كل خدمات المكتبة في مكان واحد: اختار الخدمة اللي تناسبك واتابع التفاصيل من هنا.'],
    ['السلاسل','سلاسل الكتب مرتبة جنب بعض، عشان تقدر تكمّل القراءة بالترتيب.'],
    ['المؤلفون','اتعرّف على المؤلفين اللي كتبهم على رفوف المكتبة.'],
    ['كل الكتب','كل الكتب المتاحة، وفلتر اللي يناسبك من الأقسام.'],
    ['مجموعة مختارة','مجموعة من رفوف المكتبة بتتغير، اختار منها اللي يعجبك.'],
    ['خريطة الموقع','كل أقسام الموقع في صفحة واحدة، توصل منها لأي حاجة.'],
    ['بودكاست المكتبة','حلقات مستقلة، والمشغّل بيكمّل وانت بتتنقل بين صفحات المكتبة.'],
    ['رفاوي','رفاوي مساعد المكتبة: اسأله عن كتاب، أو راجع سلتك معاه.'],
    ['اسمع على مزاجك','المشغّل بيفضل شغّال وانت بتتنقل بين صفحات المكتبة.'],
    ['الثيم والطقس','غيّر شكل الصفحة والجو اللي يريحك.']
  ];
  function norm(s){return String(s||'').replace(/\s+/g,' ').trim()}
  function run(){
    if(document.body.dataset.page&&document.body.dataset.page!=='home')return;
    var heads=document.querySelectorAll('main h2, h2');
    INTROS.forEach(function(pair){
      for(var i=0;i<heads.length;i++){
        var h=heads[i];
        if(norm(h.textContent)!==norm(pair[0]))continue;
        var host=h.parentElement;
        if(!host||host.querySelector(':scope > .raf-section-intro'))break;
        var p=document.createElement('p');
        p.className='raf-section-intro';
        p.textContent=pair[1];
        h.insertAdjacentElement('afterend',p);
        break;
      }
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
