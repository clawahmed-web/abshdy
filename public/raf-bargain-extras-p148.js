/* 46/47/51/52/100 bargain extras, admin side. Rules are saved by the owner only; defaults are all off.
   51 sound is a per-device switch, off by default. */
(function(){
  'use strict';
  var SOUND='raf-bargain-sound';var rules={autoAcceptMinPct:0,counterHours:0,quick:[]};
  function $(s,r){return (r||document).querySelector(s)}
  function api(m,b){return fetch('/api/bargain/rules',{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json()})}
  function beep(){try{var C=window.AudioContext||window.webkitAudioContext,c=new C(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=660;g.gain.value=0.04;o.connect(g);g.connect(c.destination);o.start();g.gain.exponentialRampToValueAtTime(0.0001,c.currentTime+0.35);o.stop(c.currentTime+0.4)}catch(_){}}
  function chips(){
    document.querySelectorAll('textarea[data-bargain-note]').forEach(function(t){
      if(!rules.quick.length||t.dataset.rafChips)return;t.dataset.rafChips='1';
      var row=document.createElement('div');row.className='raf-quick-chips';
      rules.quick.forEach(function(q){var b=document.createElement('button');b.type='button';b.textContent=q.length>28?q.slice(0,27)+'…':q;b.title=q;b.addEventListener('click',function(){t.value=q;t.focus()});row.appendChild(b)});
      t.insertAdjacentElement('afterend',row);
    });
  }
  function card(){
    var host=$('#rafBargainAdminCard');if(!host||$('#rafBargainRulesCard'))return;
    var d=document.createElement('details');d.id='rafBargainRulesCard';
    d.innerHTML='<summary>قواعد الفصال التلقائية (مقفولة افتراضيًا)</summary>'
     +'<label>قبول تلقائي لو العرض ≥ نسبة من السعر (٪، 0 = مقفول) <input type="number" min="0" max="100" id="rafBrgAuto"></label>'
     +'<label>مدة العرض التاني بالساعات (0 = بدون مدة) <input type="number" min="0" max="720" id="rafBrgHours"></label>'
     +'<label>ردود سريعة، كل رد في سطر <textarea rows="4" id="rafBrgQuick" maxlength="2400"></textarea></label>'
     +'<label><input type="checkbox" id="rafBrgSound"> صوت هادي عند طلب فصال جديد (على هذا الجهاز)</label>'
     +'<button type="button" id="rafBrgSave" class="apply-color">حفظ القواعد</button> <output id="rafBrgOut" role="status"></output>';
    host.insertAdjacentElement('afterbegin',d);
    $('#rafBrgSound').checked=localStorage.getItem(SOUND)==='1';
    $('#rafBrgSound').addEventListener('change',function(e){localStorage.setItem(SOUND,e.target.checked?'1':'0');if(e.target.checked)beep()});
    function fill(){$('#rafBrgAuto').value=rules.autoAcceptMinPct||0;$('#rafBrgHours').value=rules.counterHours||0;$('#rafBrgQuick').value=(rules.quick||[]).join('\n')}
    api('GET').then(function(r){if(r&&r.ok){rules=r.rules;fill();chips()}}).catch(function(){});
    $('#rafBrgSave').addEventListener('click',function(){
      var o=$('#rafBrgOut');o.textContent='جاري الحفظ...';
      api('POST',{autoAcceptMinPct:Number($('#rafBrgAuto').value)||0,counterHours:Number($('#rafBrgHours').value)||0,quick:$('#rafBrgQuick').value.split('\n')})
        .then(function(r){if(r&&r.ok){rules=r.rules;fill();o.textContent='اتحفظ.'}else o.textContent='ما اتحفظش (المالك فقط).'}).catch(function(){o.textContent='ما اتحفظش.'});
    });
  }
  var last=null;
  function watch(){
    var n=$('#rafBargainOpenCount');if(!n||n.dataset.rafW)return;n.dataset.rafW='1';
    last=parseInt(n.textContent,10)||0;
    new MutationObserver(function(){var v=parseInt(n.textContent,10)||0;if(v>last&&localStorage.getItem(SOUND)==='1')beep();last=v}).observe(n,{childList:true,characterData:true,subtree:true});
  }
  function tick(){card();watch();chips()}
  var t=0;var iv=setInterval(function(){tick();if(++t>40)clearInterval(iv)},1500);
  var l=$('#rafBargainAdminList');
  document.addEventListener('DOMContentLoaded',tick);
  setInterval(chips,10000);
})();
