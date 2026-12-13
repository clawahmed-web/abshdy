/* Batch 8: client-only additions. Everything is saved on the visitor's own device. No server or database writes. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function ls(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function sv(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var _prods=null;
function prods(){if(_prods)return _prods;var o={},n=0;try{var d=JSON.parse(localStorage.getItem('el3rab-v2-site-data'));(d.products||[]).forEach(function(p){o[p.id]=p;n++})}catch(e){}if(n)_prods=o;return o}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function cardInfo(card){var id=card.getAttribute('data-book');var p=prods()[id]||{};var img=$('.cover-photo',card);return {id:id,title:p.title||($('h3',card)||{}).textContent||'',author:p.author||($('.book-author',card)||{}).textContent||'',price:p.price,oldPrice:p.oldPrice,category:p.category||($('.book-category',card)||{}).textContent||'',stock:p.stockQuantity,unlimited:p.stockUnlimited,cover:img?img.getAttribute('src'):''}}
/* 4: recently viewed (device only) */
function recent(){return ls('raf_recent_b8',[])}
function addRecent(i){if(!i.id||!i.title)return;var r=recent().filter(function(x){return x.id!==i.id});r.unshift({id:i.id,title:i.title,cover:i.cover});sv('raf_recent_b8',r.slice(0,8))}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.book-card .book-open-link,.book-card .book-title-link');if(a){var c=a.closest('.book-card');if(c&&c.getAttribute('data-book'))addRecent(cardInfo(c))}
 if(e.target.closest&&e.target.closest('[data-add]')&&navigator.vibrate){try{navigator.vibrate(15)}catch(x){}} /* 162 */
},true);
function renderRecent(){var r=recent();var old=$('#rafRecentB8');if(!r.length){if(old)old.remove();return}
 var host=$('footer')||document.body;var box=old||document.createElement('section');box.id='rafRecentB8';box.className='raf-recent-b8';
 box.innerHTML='<h2>شوفتها مؤخرًا</h2><div class="raf-recent-row">'+r.map(function(x){return '<a href="/?page=bookDetail&book='+encodeURIComponent(x.id)+'"><img src="'+esc(x.cover)+'" alt="" loading="lazy" decoding="async"><span>'+esc(x.title)+'</span></a>'}).join('')+'</div><button type="button" data-clear-recent>مسح السجل</button>';
 if(!old)host.parentNode.insertBefore(box,host)}
document.addEventListener('click',function(e){if(e.target.matches&&e.target.matches('[data-clear-recent]')){sv('raf_recent_b8',[]);renderRecent()}});
/* 5: last copies badge, 19: available only toggle */
function decorate(){$$('.book-card[data-book]:not([data-b8])').forEach(function(c){c.setAttribute('data-b8','1');var i=cardInfo(c);var p=prods()[i.id];
 if(p&&!p.stockUnlimited&&typeof p.stockQuantity==='number'&&p.stockQuantity>0&&p.stockQuantity<=2){var b=document.createElement('span');b.className='raf-lastcopy-b8';b.textContent=p.stockQuantity===1?'آخر نسخة':'آخر نسختين';var cov=$('.book-cover',c);if(cov)cov.appendChild(b)}
 var info=$('.book-info',c);if(info&&!$('.raf-qp-b8',c)){var q=document.createElement('button');q.type='button';q.className='raf-qp-b8';q.setAttribute('data-qp','1');q.textContent='معاينة سريعة';info.appendChild(q)}});
 $$('#allBooksSort:not([data-b8])').forEach(function(s){s.setAttribute('data-b8','1');var l=document.createElement('label');l.className='raf-avail-b8';l.innerHTML='<input type="checkbox"> المتاح فقط';s.parentNode.insertBefore(l,s.nextSibling);l.firstChild.addEventListener('change',function(){document.documentElement.classList.toggle('raf-avail-only',this.checked)})});
 /* 163 numeric keyboards */
 $$('input[type=tel]:not([inputmode]),input[name*=phone i]:not([inputmode]),input[name*=code i]:not([inputmode]),input[name*=qty i]:not([inputmode])').forEach(function(i){i.setAttribute('inputmode','numeric')});
 /* 168 detail page title */
 var h=$('#bookDetailContent h1,#bookDetailContent h2');if(h&&h.textContent&&/page=bookDetail/.test(location.search)){var t=h.textContent.trim()+' — على الرف';if(document.title!==t)document.title=t}}
/* 8 quick preview + 7 compare + 160 share */
var cmp=ls('raf_cmp_b8',[]);
function dlg(html){var d=$('#rafDlgB8');if(!d){d=document.createElement('dialog');d.id='rafDlgB8';d.className='raf-dlg-b8';document.body.appendChild(d);d.addEventListener('click',function(e){if(e.target===d||e.target.matches('[data-x]'))d.close()})}
 d.innerHTML=html;if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','')}return d}
function money(n){return typeof n==='number'?n.toLocaleString('ar-EG')+' ج.م':''}
function preview(card){var i=cardInfo(card);var url=location.origin+'/books/'+encodeURIComponent(i.id)+'/'+encodeURIComponent(String(i.title).trim().replace(/\s+/g,'-').slice(0,100));
 var stockTxt=i.unlimited||i.stock==null?'متاح':(i.stock>0?'متاح ('+i.stock+')':'غير متاح حاليًا');
 dlg('<button class="x" data-x aria-label="إغلاق">×</button><div class="raf-qp-body"><img src="'+esc(i.cover)+'" alt=""><div><h3>'+esc(i.title)+'</h3><p>'+esc(i.author)+'</p><p>'+esc(i.category)+'</p><p><b>'+money(i.price)+'</b> '+(i.oldPrice&&i.oldPrice>i.price?'<s>'+money(i.oldPrice)+'</s>':'')+'</p><p>'+stockTxt+'</p><p class="raf-tags-b16">'+tagsFor(prods()[i.id]||{}).map(function(t){return '<span>'+esc(t)+'</span>'}).join('')+'</p></div></div><div class="raf-qp-actions"><a href="'+esc(url)+'">التفاصيل</a><button data-share="'+esc(url)+'" data-t="'+esc(i.title)+'">مشاركة</button><button data-cmp="'+esc(i.id)+'">قارن</button></div>')}
document.addEventListener('click',function(e){var t=e.target;if(!t.closest)return;
 var q=t.closest('[data-qp]');if(q){e.preventDefault();preview(q.closest('.book-card'));return}
 var s=t.closest('[data-share]');if(s){var u=s.getAttribute('data-share');if(navigator.share){navigator.share({title:s.getAttribute('data-t'),url:u}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(u);s.textContent='اتنسخ الرابط'}return}
 var c=t.closest('[data-cmp]');if(c){var id=c.getAttribute('data-cmp');if(cmp.indexOf(id)<0)cmp.push(id);cmp=cmp.slice(-2);sv('raf_cmp_b8',cmp);if(cmp.length<2){c.textContent='اتضاف. اختار كتاب تاني';return}showCmp();return}});
function showCmp(){var P=prods();var a=P[cmp[0]],b=P[cmp[1]];if(!a||!b)return;
 function row(l,x,y){return '<tr><th>'+l+'</th><td>'+esc(x)+'</td><td>'+esc(y)+'</td></tr>'}
 dlg('<button class="x" data-x aria-label="إغلاق">×</button><h3>مقارنة</h3><table class="raf-cmp-b8">'+row('',a.title,b.title)+row('المؤلف',a.author,b.author)+row('القسم',a.category,b.category)+row('النوع',a.type||'',b.type||'')+row('السعر',money(a.price),money(b.price))+row('متاح',a.stockUnlimited||a.stockQuantity==null?'نعم':a.stockQuantity>0?'نعم':'لا',b.stockUnlimited||b.stockQuantity==null?'نعم':b.stockQuantity>0?'نعم':'لا')+'</table><div class="raf-qp-actions"><button data-x>تمام</button><button data-cmp-reset>مسح المقارنة</button></div>')}
document.addEventListener('click',function(e){if(e.target.matches&&e.target.matches('[data-cmp-reset]')){cmp=[];sv('raf_cmp_b8',cmp);var d=$('#rafDlgB8');if(d)d.close()}});
/* 9 cover zoom on the detail page */
document.addEventListener('click',function(e){var im=e.target.closest&&e.target.closest('#bookDetailContent .book-detail-cover .cover-photo');if(!im)return;e.preventDefault();dlg('<button class="x" data-x aria-label="إغلاق">×</button><img class="raf-zoom-b8" src="'+esc(im.getAttribute('src'))+'" alt="'+esc(im.getAttribute('alt'))+'">')});
/* 185 text size control */
function setScale(v){document.documentElement.style.setProperty('--raf-font-b8',v+'%');document.documentElement.classList.toggle('raf-fs-b8',v!==100)}
var fs=ls('raf_fs_b8',100);setScale(fs);
function sizeCtl(){if($('#rafFsB8'))return;var f=$('footer');if(!f)return;var d=document.createElement('div');d.id='rafFsB8';d.className='raf-fs-ctl-b8';d.innerHTML='<span>حجم الخط</span><button type="button" data-fs="-10" aria-label="تصغير الخط">أ−</button><button type="button" data-fs="0" aria-label="الحجم الأصلي">أ</button><button type="button" data-fs="10" aria-label="تكبير الخط">أ+</button><button type="button" data-paper aria-pressed="false">ورق قديم</button>';f.appendChild(d)}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-fs]');if(!b)return;var d=+b.getAttribute('data-fs');fs=d===0?100:Math.max(80,Math.min(140,fs+d));sv('raf_fs_b8',fs);setScale(fs)});
function run(){decorate();renderRecent();sizeCtl()}
function fixTitle(){var h=$('#bookDetailContent h1,#bookDetailContent h2');if(h&&h.textContent&&/page=bookDetail/.test(location.search)){var t=h.textContent.trim()+' — على الرف';if(document.title!==t)document.title=t}}
var tt=document.querySelector('title');if(tt)new MutationObserver(fixTitle).observe(tt,{childList:true,characterData:true,subtree:true});
var t=null;new MutationObserver(function(){if(t)return;t=setTimeout(function(){t=null;run()},300)}).observe(document.body,{childList:true,subtree:true});
if(document.readyState!=='loading')run();else document.addEventListener('DOMContentLoaded',run);

/* ===== Batch 11 ===== */
function realBooks(){var P=prods();return Object.keys(P).map(function(k){return P[k]}).filter(function(p){return p&&p.price>0&&!/gift|بطاقة|sticker|استيكر/i.test((p.type||'')+(p.category||''))&&(p.stockUnlimited||p.stockQuantity==null||p.stockQuantity>0)})}
function card(p){return '<a href="/?page=bookDetail&book='+encodeURIComponent(p.id)+'"><span>'+esc(p.title)+'</span><small>'+esc(p.author||'')+' · '+money(p.price)+'</small></a>'}
/* 3 similar books on the detail page */
function similar(){var host=$('#bookDetailContent');if(!host||$('#rafSimB11')||!/page=bookDetail/.test(location.search))return;var id=new URLSearchParams(location.search).get('book');var P=prods(),cur=P[id];if(!cur)return;
 var list=realBooks().filter(function(p){return p.id!==id&&p.category===cur.category});list.sort(function(a,b){return (b.weeklySales||0)-(a.weeklySales||0)});list=list.slice(0,4);if(!list.length)return;
 var d=document.createElement('section');d.id='rafSimB11';d.className='raf-strip-b11';d.innerHTML='<h2>كتب شبه ده</h2><div class="raf-strip-row">'+list.map(card).join('')+'</div>';host.appendChild(d)}
/* 18 book of the day (same pick for everyone, changes daily) */
function dayBook(){if($('#rafDayB11')||/page=/.test(location.search))return;var anchor=$('#rafRecentB8')||$('footer');if(!anchor)return;var L=realBooks().sort(function(a,b){return a.id<b.id?-1:1});if(!L.length)return;var n=Math.floor(Date.now()/864e5);var p=L[n%L.length];
 var d=document.createElement('section');d.id='rafDayB11';d.className='raf-strip-b11';d.innerHTML='<h2>كتاب النهارده</h2><div class="raf-strip-row">'+card(p)+'</div>';anchor.parentNode.insertBefore(d,anchor)}
/* 20 series part number on covers */
function parts(){$$('.book-card[data-book]:not([data-p11])').forEach(function(c){c.setAttribute('data-p11','1');var p=prods()[c.getAttribute('data-book')];if(p&&p.seriesOrder&&!isNaN(+p.seriesOrder)){var cov=$('.book-cover',c);if(cov){var b=document.createElement('span');b.className='raf-part-b11';b.textContent='جزء '+p.seriesOrder;cov.appendChild(b)}}})}
/* 1 filter bar for the all-books shelf: category, max price, available only */
function filters(){var sel=$('#allBooksSort');if(!sel||$('#rafFltB11'))return;var sec=sel.closest('section')||sel.parentNode;var cats={};realBooks().forEach(function(p){if(p.category)cats[p.category]=1});
 var f=document.createElement('div');f.id='rafFltB11';f.className='raf-flt-b11';f.innerHTML='<label>القسم <select data-f="cat"><option value="">الكل</option>'+Object.keys(cats).sort().map(function(c){return '<option>'+esc(c)+'</option>'}).join('')+'</select></label><label>أقل من <input data-f="max" type="number" inputmode="numeric" min="0" placeholder="سعر"></label><button type="button" data-f="reset">مسح الفلاتر</button><output data-f="count" aria-live="polite"></output>';
 sel.parentNode.insertBefore(f,sel.nextSibling);
 function apply(){var cat=$('[data-f=cat]',f).value,max=+$('[data-f=max]',f).value||0,shown=0;$$('.book-card[data-book]',sec).forEach(function(c){var p=prods()[c.getAttribute('data-book')];if(!p){return}var ok=(!cat||p.category===cat)&&(!max||p.price<=max);c.classList.toggle('raf-flt-hide',!ok);if(ok)shown++});$('[data-f=count]',f).textContent=(cat||max)?shown+' كتاب':''}
 f.addEventListener('input',apply);f.addEventListener('change',apply);f.addEventListener('click',function(e){if(e.target.matches('[data-f=reset]')){$('[data-f=cat]',f).value='';$('[data-f=max]',f).value='';apply()}})}
var t2=null;new MutationObserver(function(){if(t2)return;t2=setTimeout(function(){t2=null;similar();dayBook();parts();filters()},400)}).observe(document.body,{childList:true,subtree:true});
setTimeout(function(){similar();dayBook();parts();filters()},600);

/* ===== Batch 12 ===== */
window.addEventListener('load',function(){var l=document.getElementById('rafLoadB12');if(l)l.remove()});
setTimeout(function(){var l=document.getElementById('rafLoadB12');if(l)l.remove()},6000);
/* 167 structured data for the book page */
function ld(){if(!/page=bookDetail/.test(location.search)||document.getElementById('rafLdB12'))return;var id=new URLSearchParams(location.search).get('book'),p=prods()[id];if(!p)return;
 var o={'@context':'https://schema.org','@type':'Book','name':p.title,'author':{'@type':'Person','name':p.author||''},'inLanguage':p.language||'ar','offers':{'@type':'Offer','price':p.price,'priceCurrency':'EGP','availability':(p.stockUnlimited||p.stockQuantity==null||p.stockQuantity>0)?'https://schema.org/InStock':'https://schema.org/OutOfStock','url':location.href}};
 var s=document.createElement('script');s.type='application/ld+json';s.id='rafLdB12';s.textContent=JSON.stringify(o);document.head.appendChild(s)}
setInterval(ld,1500);setTimeout(ld,800);

/* ===== Batch 14: 147 paper theme (optional, off by default, saved on the device) ===== */
function setPaper(on){document.documentElement.classList.toggle('raf-paper-b14',!!on);var b=$('[data-paper]');if(b)b.setAttribute('aria-pressed',on?'true':'false')}
setPaper(ls('raf_paper_b14',false));
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-paper]');if(!b)return;var on=!document.documentElement.classList.contains('raf-paper-b14');sv('raf_paper_b14',on);setPaper(on)});
setTimeout(function(){setPaper(ls('raf_paper_b14',false))},1200);

/* ===== Batch 15: 14 spelling-tolerant search (ة/ه, ى/ي, hamza forms). Rewrites the typed text to the catalog spelling only when the typed text matches nothing exactly. ===== */
function nz(t){return String(t).replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').toLowerCase()}
var busy=false;
document.addEventListener('input',function(e){var i=e.target;if(busy||!i||i.id!=='siteSearch')return;var q=String(i.value||'').trim();if(q.length<3)return;var P=prods(),list=Object.keys(P).map(function(k){return P[k]});
 var exact=list.some(function(p){return String(p.title||'').indexOf(q)>-1||String(p.author||'').indexOf(q)>-1});if(exact)return;
 var nq=nz(q);for(var k=0;k<list.length;k++){var f=list[k];var fields=[f.title,f.author];for(var j=0;j<fields.length;j++){var orig=String(fields[j]||'');var n=nz(orig);if(n.length!==orig.length)continue;var pos=n.indexOf(nq);if(pos>-1){busy=true;i.value=orig.substr(pos,q.length);busy=false;return}}}},true);

/* ===== Batch 16 ===== */
/* 17 tags derived only from real catalog fields (type, discount, price, sales) */
function tagsFor(p){var t=[];if(p.type)t.push(p.type);if(p.oldPrice&&p.price&&p.oldPrice>p.price)t.push('عليه خصم');if(p.price&&p.price<=100)t.push('اقتصادي');if((p.weeklySales||0)>=30)t.push('الأكثر مبيعًا');if(p.borrowDays||p.borrowPeriodDays||p.borrowFee)t.push('للاستعارة');return t}
/* 21 expected return date on borrowable books, if borrowed today */
function loanDates(){$$('.book-card[data-book]:not([data-l16])').forEach(function(c){c.setAttribute('data-l16','1');var p=prods()[c.getAttribute('data-book')];var d=p&&(p.borrowDays||p.borrowPeriodDays);if(!d||isNaN(+d))return;var dt=new Date(Date.now()+(+d)*864e5);var info=$('.book-info',c);if(!info)return;var l=document.createElement('small');l.className='raf-loan-b16';l.textContent='استعارة '+d+' يوم · لو استعرتها النهارده ترجعها '+dt.toLocaleDateString('ar-EG',{day:'numeric',month:'long'});info.appendChild(l)})}
var t3=null;new MutationObserver(function(){if(t3)return;t3=setTimeout(function(){t3=null;loanDates()},500)}).observe(document.body,{childList:true,subtree:true});setTimeout(loanDates,900);
})();
