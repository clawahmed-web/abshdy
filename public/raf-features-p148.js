/* 49 cart bargain request, 80 monthly challenge, 83 subscription request. Public side.
   All off until the owner enables them in admin. Nothing here touches prices, vouchers or points automatically:
   each action sends a request to the staff inbox, or (challenge progress) stays on the visitor's device. */
(function(){
  'use strict';
  var F=null,$=function(s){return document.querySelector(s)};
  function el(t,x,c){var e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e}
  function post(kind,ref,contact,note){
    return fetch('/api/b/req',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind:kind,ref:ref,contact:contact,note:note})}).then(function(r){return r.json()});
  }
  var CH='raf-challenge-p148';
  function month(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
  function chState(){try{var s=JSON.parse(localStorage.getItem(CH)||'{}');if(s.month!==month())s={month:month(),books:[]};return s}catch(_){return{month:month(),books:[]}}}
  function dialog(){
    var d=$('#rafFeaturesDialog');if(d)d.remove();
    d=document.createElement('dialog');d.id='rafFeaturesDialog';d.className='service-dialog';
    var c=el('div',null,'dialog-content');d.appendChild(c);
    var close=el('button','×','icon-button');close.type='button';close.setAttribute('aria-label','إغلاق');close.addEventListener('click',function(){d.close()});c.appendChild(close);
    if(F.challenge&&F.challenge.enabled&&F.challenge.books>0){
      var st=chState(),sec=el('section');sec.appendChild(el('h2','تحدي القراءة الشهري'));
      sec.appendChild(el('p','اقرأ '+F.challenge.books+' كتب الشهر ده'+(F.challenge.points>0?(' وخد '+F.challenge.points+' نقطة'):'')+'. تقدمك: '+st.books.length+'/'+F.challenge.books));
      var inp=el('input');inp.placeholder='اسم كتاب خلصته';inp.maxLength=80;var add=el('button','سجّل');add.type='button';
      var done=el('button','ابعت طلب النقط');done.type='button';done.hidden=st.books.length<F.challenge.books;
      var out=el('output');
      add.addEventListener('click',function(){var v=inp.value.trim();if(!v)return;var s=chState();if(s.books.length<F.challenge.books&&s.books.indexOf(v)<0)s.books.push(v);localStorage.setItem(CH,JSON.stringify(s));dialog();$('#rafFeaturesDialog').showModal()});
      done.addEventListener('click',function(){var s=chState();post('challenge','تحدي '+s.month,'',s.books.join('، ')).then(function(r){out.textContent=r.ok?'اتبعت للفريق. هيراجعوه.':'ما اتبعتش.'}).catch(function(){out.textContent='ما اتبعتش.'})});
      sec.appendChild(inp);sec.appendChild(add);sec.appendChild(done);sec.appendChild(out);
      st.books.forEach(function(b){sec.appendChild(el('p','✓ '+b))});c.appendChild(sec);
    }
    if(F.subscription&&F.subscription.enabled&&F.subscription.plans.length){
      var s2=el('section');s2.appendChild(el('h2','الاشتراكات الشهرية'));
      var phone=el('input');phone.type='tel';phone.placeholder='موبايلك 01xxxxxxxxx';phone.maxLength=11;
      var out2=el('output');
      F.subscription.plans.forEach(function(p){
        var b=el('button',p.name+' · '+p.borrows+' استعارة'+(p.price?(' · '+p.price+' ج.م'):''));b.type='button';
        b.addEventListener('click',function(){if(!/^01\d{9}$/.test(phone.value)){out2.textContent='اكتب رقم موبايل صحيح.';return}
          post('subscription',p.name,phone.value,p.borrows+' استعارة').then(function(r){out2.textContent=r.ok?'اتبعت طلبك. الفريق هيتواصل معاك.':'ما اتبعتش.'}).catch(function(){out2.textContent='ما اتبعتش.'})});
        s2.appendChild(b)});
      s2.appendChild(phone);s2.appendChild(out2);c.appendChild(s2);
    }
    document.body.appendChild(d);return d;
  }
  function cartBargain(){
    var drawer=$('#cartDrawer');if(!drawer||$('#rafCartBargain'))return;
    if(!(F.cartBargain&&F.cartBargain.enabled))return;
    var box=el('details');box.id='rafCartBargain';box.appendChild(el('summary','اعرض سعر على السلة كلها'));
    var price=el('input');price.type='number';price.min='1';price.placeholder='السعر اللي تقترحه (ج.م)';
    var phone=el('input');phone.type='tel';phone.maxLength=11;phone.placeholder='موبايلك 01xxxxxxxxx';
    var go=el('button','ابعت العرض');go.type='button';var out=el('output');
    go.addEventListener('click',function(){
      var cart=window.RAF_CART?window.RAF_CART.get():[];if(!cart.length){out.textContent='السلة فاضية.';return}
      if(!(Number(price.value)>0)||!/^01\d{9}$/.test(phone.value)){out.textContent='اكتب السعر ورقم موبايل صحيح.';return}
      var note='عرض '+price.value+' ج.م على '+cart.map(function(r){return (r.title||r.id)+' ×'+(r.quantity||1)}).join('، ');
      post('cart_bargain','سلة',phone.value,note.slice(0,500)).then(function(r){out.textContent=r.ok?'اتبعت. الفريق هيرد عليك.':'ما اتبعتش.'}).catch(function(){out.textContent='ما اتبعتش.'});
    });
    box.appendChild(price);box.appendChild(phone);box.appendChild(go);box.appendChild(out);
    var items=$('#cartItems');(items&&items.parentNode?items.parentNode:drawer).appendChild(box);
  }
  function link(){
    var any=(F.challenge&&F.challenge.enabled&&F.challenge.books>0)||(F.subscription&&F.subscription.enabled&&F.subscription.plans.length);
    if(!any||$('#rafFeaturesLink'))return;
    var f=document.querySelector('footer');if(!f)return;
    var b=el('button','الاشتراكات وتحدي القراءة','button button-soft');b.id='rafFeaturesLink';b.type='button';
    b.addEventListener('click',function(){dialog().showModal()});f.appendChild(b);
  }
  function start(){
    fetch('/api/b/features').then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.ok){F=d.features;link();cartBargain();document.addEventListener('raf:cart-change',cartBargain)}}).catch(function(){});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
