(function(){'use strict';
/* Order confirmation: a "send the order on WhatsApp" button. The number comes from
   the site's own admin setting (settings.social.whatsapp); nothing is hardcoded and
   no message is sent from here, it only opens WhatsApp with the text prefilled. */
const dlg=document.getElementById('orderConfirmDialog');if(!dlg)return;
const body=document.getElementById('orderConfirmContent');if(!body)return;
function setting(){try{const raw=localStorage.getItem('el3rab-v2-site-data');if(!raw)return '';const d=JSON.parse(raw);return String(d&&d.settings&&d.settings.social&&d.settings.social.whatsapp||'').replace(/\D/g,'')}catch(e){return ''}}
function text(){
 const num=(document.getElementById('orderConfirmContent')?.innerText||'').trim();
 const name=(document.getElementById('checkoutName')||{}).value||'';
 const phone=(document.getElementById('checkoutPhone')||{}).value||'';
 const total=(document.getElementById('checkoutTotal')||{}).textContent||'';
 const lines=['طلب من على الرف'];
 if(num)lines.push(num);
 if(name)lines.push('الاسم: '+name);
 if(phone)lines.push('التليفون: '+phone);
 if(total)lines.push('الإجمالي: '+total);
 return lines.join('\n');
}
function add(){
 if(body.querySelector('[data-raf-order-wa]'))return;
 const n=setting();
 const b=document.createElement('a');
 b.dataset.rafOrderWa='1';b.className='button button-primary';b.style.cssText='display:inline-block;margin-top:12px;text-decoration:none';
 if(!n){b.textContent='واتساب المكتبة (يتضاف من الإدارة)';b.href='#';b.setAttribute('aria-disabled','true');b.onclick=e=>e.preventDefault();}
 else{b.textContent='أرسل الطلب على واتساب';b.href='https://wa.me/'+n+'?text='+encodeURIComponent(text());b.target='_blank';b.rel='noopener'}
 body.append(b);
}
new MutationObserver(add).observe(body,{childList:true,subtree:true});
new MutationObserver(add).observe(dlg,{attributes:true,attributeFilter:['open']});
add();
})();
