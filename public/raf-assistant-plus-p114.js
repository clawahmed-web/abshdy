/* 107/110/112/114: Rafawi additions that sit on top of the existing assistant without editing it.
   Nothing here talks to a server. Feedback and settings stay on the visitor's device.
   110 stays hidden until a staff WhatsApp number is set; 112 changes nothing until greetings are set. */
(function(){
  'use strict';
  var CONFIG={
    staffWhatsApp:'',           /* 110: digits with country code, e.g. 20XXXXXXXXXX. Empty = button hidden */
    seasonGreetings:{ramadan:'',winter:''}   /* 112: greeting per season; empty = unchanged */
  };
  var FB='raf-assistant-feedback';
  function $(s,r){return (r||document).querySelector(s)}
  function readFb(){try{return JSON.parse(localStorage.getItem(FB)||'{}')||{}}catch(_){return {}}}
  function hash(t){var h=0;for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return String(h)}
  function decorate(){
    var chat=$('#assistantChat');if(!chat)return;
    var fb=readFb();
    chat.querySelectorAll('.assistant-message.from-assistant').forEach(function(m){
      if(m.querySelector('.raf-fb'))return;
      var p=m.querySelector('p');if(!p)return;
      var key=hash(p.textContent||'');
      var bar=document.createElement('div');bar.className='raf-fb';
      [['up','👍','مفيد'],['down','👎','مش مفيد']].forEach(function(b){
        var btn=document.createElement('button');btn.type='button';btn.dataset.v=b[0];btn.setAttribute('aria-label',b[2]);btn.textContent=b[1];
        if(fb[key]===b[0])btn.setAttribute('aria-pressed','true');
        btn.addEventListener('click',function(){
          var s=readFb();s[key]=b[0];try{localStorage.setItem(FB,JSON.stringify(s))}catch(_){}
          bar.querySelectorAll('button').forEach(function(x){x.removeAttribute('aria-pressed')});btn.setAttribute('aria-pressed','true');
        });
        bar.appendChild(btn);
      });
      m.appendChild(bar);
    });
  }
  function summary(){
    var msgs=[].slice.call(document.querySelectorAll('#assistantChat .assistant-message')).slice(-6);
    return msgs.map(function(m){var w=m.querySelector('span'),p=m.querySelector('p');return (w?w.textContent:'')+': '+(p?p.textContent:'')}).join('\n');
  }
  function staffButton(){
    var form=$('#assistantForm');if(!form)return;
    var ex=$('#rafStaffBtn');
    if(!CONFIG.staffWhatsApp){if(ex)ex.remove();return;}
    if(ex)return;
    var a=document.createElement('button');a.type='button';a.id='rafStaffBtn';a.className='button';a.textContent='كلم موظف';
    a.addEventListener('click',function(){
      var text='طلب كلام مع موظف من رفاوي. ملخص المحادثة:\n'+summary();
      window.open('https://wa.me/'+CONFIG.staffWhatsApp+'?text='+encodeURIComponent(text),'_blank','noopener');
    });
    form.insertAdjacentElement('beforebegin',a);
  }
  function greeting(){
    var s=document.body.getAttribute('data-season'),g=s&&CONFIG.seasonGreetings[s];
    var el=$('#assistantGreeting');if(el&&g)el.textContent=g;
  }
  function products(){try{var d=JSON.parse(localStorage.getItem('el3rab-v2-site-data')||'{}');return Array.isArray(d.products)?d.products:[]}catch(_){return []}}
  function recommender(){
    var host=$('.assistant-quick-prompts');if(!host||$('#rafRec3'))return;
    var b=document.createElement('button');b.type='button';b.id='rafRec3';b.textContent='ترشيح في 3 أسئلة';
    b.addEventListener('click',function(){openRec(host)});host.appendChild(b);
  }
  function openRec(host){
    var ps=products().filter(function(p){return p&&p.title&&p.category&&p.type!=='Gift Card'});
    var cats=[],langs=[];ps.forEach(function(p){if(cats.indexOf(p.category)<0)cats.push(p.category);var l=p.language||'ar';if(langs.indexOf(l)<0)langs.push(l)});
    var box=$('#rafRecBox');if(box)box.remove();
    box=document.createElement('div');box.id='rafRecBox';
    function sel(label,opts){var l=document.createElement('label');l.textContent=label+' ';var s=document.createElement('select');var o0=document.createElement('option');o0.value='';o0.textContent='أي اختيار';s.appendChild(o0);opts.forEach(function(o){var x=document.createElement('option');x.value=o;x.textContent=o;s.appendChild(x)});l.appendChild(s);box.appendChild(l);return s}
    var sGenre=sel('النوع',cats),sLang=sel('اللغة',langs),sMood=sel('المزاج',Object.keys(CONFIG.moods||{}));
    var out=document.createElement('div');out.className='raf-rec-out';
    var go=document.createElement('button');go.type='button';go.textContent='رشّح لي';
    go.addEventListener('click',function(){
      var moodCats=(CONFIG.moods&&CONFIG.moods[sMood.value])||null;
      var r=ps.filter(function(p){return (!sGenre.value||p.category===sGenre.value)&&(!sLang.value||(p.language||'ar')===sLang.value)&&(!moodCats||moodCats.indexOf(p.category)>=0)}).slice(0,3);
      out.textContent=r.length?r.map(function(p){return '• '+p.title}).join('\n'):'مفيش كتاب مطابق دلوقتي. جرّب اختيار تاني.';
      out.style.whiteSpace='pre-line';
    });
    box.appendChild(go);box.appendChild(out);host.insertAdjacentElement('afterend',box);
  }
  CONFIG.moods={};   /* mood name -> list of categories. Empty until Ahmed defines moods; the mood field then only lists what he sets. */

  /* 113 FAQ answers + 111 dialect by question language.
     CONFIG.faq stays empty until Ahmed gives the real shipping/borrowing answers; nothing is invented here.
     Each entry: {keys:['شحن','shipping'], eg:'...', fusha:'...', en:'...'} */
  CONFIG.faq=[];
  function dialectOf(t){
    if(/[A-Za-z]{3,}/.test(t)&&!/[\u0600-\u06FF]/.test(t))return 'en';
    return /(ازاي|إزاي|عايز|عاوز|فين|ايه|إيه|دلوقتي|مش |كده|ليه|امتى|إمتى|عشان)/.test(t)?'eg':'fusha';
  }
  function say(role,text){
    var chat=$('#assistantChat');if(!chat)return;
    var d=document.createElement('div');d.className='assistant-message '+(role==='user'?'from-user':'from-assistant');
    var sp=document.createElement('span');sp.textContent=role==='user'?'أنت':'رفاوي';
    var p=document.createElement('p');p.setAttribute('dir','auto');p.textContent=text;
    d.appendChild(sp);d.appendChild(p);chat.appendChild(d);chat.scrollTop=chat.scrollHeight;
  }
  function faqHook(){
    var form=$('#assistantForm');if(!form||form.dataset.rafFaq)return;form.dataset.rafFaq='1';
    form.addEventListener('submit',function(ev){
      var inp=$('#assistantInput');if(!inp||!CONFIG.faq.length)return;
      var q=(inp.value||'').trim(),low=q.toLowerCase();if(!q)return;
      var hit=CONFIG.faq.filter(function(f){return (f.keys||[]).some(function(k){return k&&low.indexOf(String(k).toLowerCase())>=0})})[0];
      if(!hit)return;
      var d=dialectOf(q),ans=hit[d]||hit.fusha||hit.eg||hit.en;if(!ans)return;
      ev.preventDefault();ev.stopImmediatePropagation();
      say('user',q);say('assistant',ans);inp.value='';
    },true);
  }

  /* 108 order tracking by number, only for a logged-in customer (same session as the account page). */
  function orderHook(){
    var form=$('#assistantForm');if(!form||form.dataset.rafOrd)return;form.dataset.rafOrd='1';
    form.addEventListener('submit',function(ev){
      var inp=$('#assistantInput');if(!inp)return;var m=/ER-\d{5,12}/i.exec(inp.value||'');if(!m)return;
      ev.preventDefault();ev.stopImmediatePropagation();var q=inp.value.trim();inp.value='';say('user',q);
      fetch('/api/b/account/order-status?number='+encodeURIComponent(m[0].toUpperCase()),{credentials:'same-origin'}).then(function(r){return r.json().then(function(d){return[r.status,d]})}).then(function(x){
        if(x[0]===401)return say('assistant','سجّل دخولك الأول من حسابك وبعدين اسألني عن طلبك.');
        if(x[1]&&x[1].ok){var o=x[1].order;return say('assistant','الطلب '+o.number+': الحالة '+o.status+(o.createdAt?(' · اتسجل '+String(o.createdAt).slice(0,10)):'')+'\n'+o.items.map(function(i){return '• '+i.title+' × '+i.quantity}).join('\n'))}
        say('assistant','مالقيتش طلب بالرقم ده في حسابك.');
      }).catch(function(){say('assistant','حصلت مشكلة. حاول تاني.')});
    },true);
  }
  function all(){decorate();staffButton();greeting();recommender();faqHook();orderHook()}
  function start(){
    var chat=$('#assistantChat');if(!chat){return}
    new MutationObserver(function(){decorate()}).observe(chat,{childList:true});
    var panel=$('#assistantPanel');if(panel)new MutationObserver(all).observe(panel,{attributes:true,attributeFilter:['hidden']});
    all();
  }
  window.RAF_ASSISTANT_PLUS={config:CONFIG,refresh:all,dialectOf:dialectOf};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
