/* على الرف · حاسبة رفاوي (p152c)
   حاسبة بسيطة: أرقام وعمليات، وزرارين بس — واحد يضيف التوصيل وواحد يضيف الخصم.
   قيم التوصيل والخصم بتتقرا من بيانات المتجر الشغالة، ومفيش أي تغيير في أي إعداد. */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.RAF_ORDER_CALC=api;
  if(root&&root.document)api.mount();
})(typeof globalThis!=='undefined'?globalThis:null,function(root){
  'use strict';
  const env=root||{};
  const num=value=>{const n=Number(value);return Number.isFinite(n)?Math.max(0,n):0};
  const round2=value=>Math.max(0,Math.round((num(value)+Number.EPSILON)*100)/100);
  const fmt=value=>round2(value).toLocaleString('en-US',{maximumFractionDigits:2})+' ج.م';
  const dayKey=now=>new Date(now||Date.now()).toISOString().slice(0,10);

  function store(){
    const seed=env.__RAF_SEED__&&env.__RAF_SEED__['el3rab-v2-site-data'];
    if(seed&&Array.isArray(seed.products))return seed;
    try{
      const local=JSON.parse((env.localStorage&&env.localStorage.getItem('el3rab-v2-site-data'))||'null');
      if(local&&Array.isArray(local.products))return local;
    }catch(_){}
    return {products:[],commerce:{},settings:{}};
  }
  function dealActive(deal,day){
    if(!deal||deal.active===false)return false;
    if(deal.start&&day<deal.start)return false;
    if(deal.end&&day>deal.end)return false;
    return true;
  }
  function dealTargetLabel(deal,data){
    const scope=deal.scope||'all';
    if(scope==='all')return 'كل الكتب';
    if(scope==='category')return 'قسم '+String(deal.target||'');
    if(scope==='book'){const book=(data.products||[]).find(row=>row.id===deal.target);return book?'كتاب '+book.title:'كتاب محدد'}
    if(scope==='skus')return Math.max(0,Math.floor(num((deal.skus||[]).length)))+' كود كتاب';
    return '';
  }
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  // كل الخصومات الشغالة دلوقتي، بنفس قواعد المتجر: النطاق والتاريخ والقيمة.
  function activeDiscounts(data,day){
    const list=[];
    const weekly=(data.settings&&data.settings.weeklyDeal)||{};
    const weeklyIds=Array.isArray(weekly.bookIds)?weekly.bookIds.filter(Boolean):[];
    if(weeklyIds.length&&num(weekly.percent)>0)list.push({id:'weekly',name:'الصفقة الأسبوعية',type:'percent',value:Math.min(100,num(weekly.percent)),scope:'weekly',rule:'خصم '+num(weekly.percent)+'% على '+weeklyIds.length+' كتاب مختار'});
    for(const deal of ((data.commerce&&data.commerce.discounts)||[])){
      if(!dealActive(deal,day))continue;
      const type=deal.valueType==='amount'?'amount':'percent';
      const value=type==='amount'?num(deal.amount):Math.min(100,num(deal.percent));
      if(value<=0)continue;
      const rule='خصم '+(type==='amount'?fmt(value):value+'%')+' على '+dealTargetLabel(deal,data)+(deal.end?' · لحد '+deal.end:'');
      list.push({id:String(deal.id||deal.name||('deal'+list.length)),name:String(deal.name||'خصم'),type,value,scope:deal.scope||'all',rule});
    }
    return list;
  }
  // الخصم بيتحسب على المبلغ اللي في الشاشة زي أي قطعة في السلة: نسبة، أو مبلغ ثابت.
  function discountCut(row,amount){
    const base=num(amount);
    if(!row||base<=0)return 0;
    return round2(row.type==='amount'?Math.min(base,row.value):base*Math.min(100,row.value)/100);
  }
  // الزرار بياخد أقوى خصم شغال على كل الكتب؛ لو مفيش، أقوى خصم شغال بأي شكل وبيتسمى باسمه.
  function bestDiscount(data,day){
    const list=activeDiscounts(data,day);
    if(!list.length)return null;
    const toAmount=row=>row.type==='amount'?row.value:0;
    const rank=row=>row.type==='amount'?row.value:row.value/100;
    const global=list.filter(row=>row.scope==='all');
    const pool=global.length?global:list;
    return pool.slice().sort((a,b)=>(b.type==='amount'?toAmount(b):rank(b))-(a.type==='amount'?toAmount(a):rank(a)))[0];
  }
  function discountFor(data,amount,day){
    const best=bestDiscount(data,day);
    if(!best)return {amount:0,label:'',name:''};
    const base=num(amount);
    const cut=best.type==='amount'?Math.min(base,best.value):base*Math.min(100,best.value)/100;
    return {amount:round2(cut),label:best.name,name:best.name};
  }
  function deliveryFee(data,amount){
    const settings=(data.settings&&data.settings.delivery)||{};
    const freeAt=num(settings.freeThreshold!=null?settings.freeThreshold:500);
    const perItem=num(settings.basePerItem!=null?settings.basePerItem:15);
    const maxFee=num(settings.maxFee!=null?settings.maxFee:60);
    if(freeAt>0&&num(amount)>=freeAt)return {fee:0,free:true,perItem,maxFee,freeAt};
    return {fee:round2(Math.min(maxFee,perItem)),free:false,perItem,maxFee,freeAt};
  }

  /* ---------- حسابات الآلة ---------- */
  function createState(){return {entry:'0',value:0,pending:null,op:null,fresh:true,note:'',noteKind:'',discountId:''}}
  function currentValue(state){return Number(state.entry)||0}
  function apply(a,b,op){
    if(op==='+')return a+b;
    if(op==='−')return a-b;
    if(op==='×')return a*b;
    if(op==='÷')return b?a/b:0;
    return b;
  }
  function settle(state){
    if(state.op!==null&&state.pending!==null)return apply(state.pending,currentValue(state),state.op);
    return currentValue(state);
  }
  function pushDigit(state,digit){
    if(state.fresh||state.entry==='0'){state.entry=String(digit);state.fresh=false}
    else if(state.entry.replace(/[^0-9]/g,'').length<12)state.entry+=String(digit);
    state.value=currentValue(state);
    return state;
  }
  function pushDot(state){
    if(state.fresh){state.entry='0.';state.fresh=false}
    else if(!state.entry.includes('.'))state.entry+='.';
    state.value=currentValue(state);
    return state;
  }
  function pushOp(state,op){
    const value=settle(state);
    state.value=round2(value);
    state.pending=state.value;
    state.op=op;
    state.entry=String(state.value);
    state.fresh=true;
    return state;
  }
  function equals(state){
    const result=settle(state);
    state.value=round2(result);
    state.entry=String(state.value);
    state.pending=null;
    state.op=null;
    state.fresh=true;
    return state;
  }
  function clearAll(state){state.entry='0';state.value=0;state.pending=null;state.op=null;state.fresh=true;return state}
  function backspace(state){
    if(state.fresh)return state;
    state.entry=state.entry.length>1?state.entry.slice(0,-1):'0';
    state.value=currentValue(state);
    return state;
  }

  /* ---------- الواجهة ---------- */
  function mount(){
    const doc=env.document;
    if(!doc)return;
    const start=()=>{
      if(!doc.body)return;
      buildDialog();
      hookButtons();
      const observer=new MutationObserver(hookButtons);
      observer.observe(doc.body,{childList:true,subtree:true});
      setTimeout(()=>observer.disconnect(),20000);
    };
    if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});
    else start();
  }
  let dialog=null,state=createState();
  const KEYPAD=[['C','⌫','÷','×'],['7','8','9','−'],['4','5','6','+'],['1','2','3','='],['0','.']];
  function buildDialog(){
    const doc=env.document;
    if(dialog&&doc.body.contains(dialog))return dialog;
    dialog=doc.createElement('dialog');
    dialog.className='raf-calc-dialog';
    dialog.id='rafCalcDialog';
    dialog.setAttribute('aria-label','حاسبة رفاوي');
    dialog.innerHTML=`
      <div class="raf-calc-sheet">
      <button type="button" class="raf-calc-close" data-calc-close aria-label="رجوع">×</button>
      <output class="raf-calc-screen" data-calc-screen aria-live="polite">
        <b data-calc-value>0</b>
        <span class="raf-calc-note" data-calc-note></span>
      </output>
      <div class="raf-calc-actions">
        <button type="button" class="raf-calc-action" data-calc-delivery><b aria-hidden="true">🛵</b><span>ضيف التوصيل</span><small data-calc-delivery-hint></small></button>
        <button type="button" class="raf-calc-action" data-calc-discount aria-expanded="false" aria-controls="rafCalcDiscountMenu"><b aria-hidden="true">🎁</b><span>ضيف الخصم</span><small data-calc-discount-hint></small></button>
      </div>
      <div class="raf-calc-discount-menu" id="rafCalcDiscountMenu" data-calc-discount-menu role="group" aria-label="الخصومات الشغالة" hidden></div>
      <div class="raf-calc-pad" data-calc-pad>
        ${KEYPAD.map(row=>row.map(key=>'<button type="button" data-calc-key="'+key+'" class="'+(/[0-9.]/.test(key)?'is-digit':key==='='?'is-equal':'is-op')+(key==='C'||key==='⌫'?' is-soft':'')+(key==='0'?' is-wide':'')+'">'+key+'</button>').join('')).join('')}
      </div>
      </div>`;
    doc.body.append(dialog);
    dialog.addEventListener('click',event=>{if(event.target===dialog)close()});
    dialog.querySelector('[data-calc-close]').addEventListener('click',close);
    dialog.querySelector('[data-calc-pad]').addEventListener('click',event=>{
      const button=event.target.closest('[data-calc-key]');
      if(!button)return;
      pressKey(button.dataset.calcKey);
    });
    dialog.querySelector('[data-calc-delivery]').addEventListener('click',applyDelivery);
    dialog.querySelector('[data-calc-discount]').addEventListener('click',applyDiscount);
    dialog.querySelector('[data-calc-discount-menu]').addEventListener('click',event=>{
      const row=event.target.closest('[data-calc-discount-id]');
      if(row)applyDiscountRow(row.dataset.calcDiscountId);
    });
    dialog.addEventListener('keydown',event=>{
      const map={'Enter':'=','=':'=','+':'+','-':'−','*':'×','/':'÷','.':'.','Backspace':'⌫','Escape':null,'Delete':'C'};
      if(/^[0-9]$/.test(event.key)){event.preventDefault();pressKey(event.key);return}
      if(event.key in map&&map[event.key]){event.preventDefault();pressKey(map[event.key])}
    });
    return dialog;
  }
  function pressKey(key){
    if(key==='C'){clearAll(state);state.discountId=''}
    else if(key==='⌫')backspace(state);
    else if(key==='=')equals(state);
    else if(['+','−','×','÷'].includes(key)){pushOp(state,key);state.note='';state.noteKind=''}
    else if(key==='.')pushDot(state);
    else if(/^[0-9]$/.test(key))pushDigit(state,key);
    draw();
  }
  function setNote(text,kind){state.note=text;state.noteKind=kind||''}
  function applyDelivery(){
    const data=store();
    const info=deliveryFee(data,currentValue(state));
    if(info.free){
      setNote('التوصيل مجاني فوق '+fmt(info.freeAt),'free');
    }else if(state.noteKind==='delivery'){
      setNote('التوصيل اتضاف خلاص ('+fmt(info.fee)+')','delivery');
    }else{
      const next=round2(currentValue(state)+info.fee);
      state.value=next;state.entry=String(next);state.pending=null;state.op=null;state.fresh=true;
      setNote('+ توصيل '+fmt(info.fee),'delivery');
    }
    draw();
  }
  // الزرار بيفتح لستة بكل الخصومات الشغالة؛ تختار واحد فيتطبق على المبلغ.
  function applyDiscount(){
    const list=activeDiscounts(store());
    const menu=dialog.querySelector('[data-calc-discount-menu]');
    const button=dialog.querySelector('[data-calc-discount]');
    if(!menu)return;
    if(!list.length){
      menu.hidden=true;
      button.setAttribute('aria-expanded','false');
      setNote('مفيش خصومات شغالة على المتجر دلوقتي','empty');
      draw();return;
    }
    renderDiscountMenu(list);
    menu.hidden=!menu.hidden;
    button.setAttribute('aria-expanded',menu.hidden?'false':'true');
    draw();
  }
  function renderDiscountMenu(list){
    const menu=dialog.querySelector('[data-calc-discount-menu]');
    if(!menu)return;
    const base=currentValue(state);
    menu.innerHTML=list.map(row=>{
      const cut=discountCut(row,base);
      const applied=state.discountId&&state.discountId===row.id;
      return '<button type="button" class="raf-calc-discount-row'+(applied?' is-applied':'')+'" data-calc-discount-id="'+esc(row.id)+'" aria-pressed="'+(applied?'true':'false')+'">'
        +'<span class="raf-calc-discount-main"><b>'+esc(row.name)+'</b><small>'+esc(row.rule)+'</small></span>'
        +'<span class="raf-calc-discount-cut">'+(base>0?'− '+fmt(cut):'—')+'</span></button>';
    }).join('');
  }
  function applyDiscountRow(id){
    const row=activeDiscounts(store()).find(item=>item.id===String(id));
    const menu=dialog.querySelector('[data-calc-discount-menu]');
    const button=dialog.querySelector('[data-calc-discount]');
    if(!row)return;
    const base=currentValue(state);
    if(base<=0){setNote('اكتب المبلغ الأول وبعدين اختار الخصم','empty');draw();return}
    const cut=discountCut(row,base);
    if(!cut){setNote('الخصم ده مش بيتطبق على المبلغ ده','empty');draw();return}
    const next=round2(Math.max(0,base-cut));
    state.value=next;state.entry=String(next);state.pending=null;state.op=null;state.fresh=true;state.discountId=row.id;
    setNote('− خصم '+row.name+' '+fmt(cut),'discount');
    if(menu)menu.hidden=true;
    if(button)button.setAttribute('aria-expanded','false');
    draw();
  }
  function draw(){
    if(!dialog)return;
    const value=dialog.querySelector('[data-calc-value]');
    value.textContent=round2(currentValue(state)).toLocaleString('en-US',{maximumFractionDigits:2});
    const note=dialog.querySelector('[data-calc-note]');
    note.textContent=state.note||'';
    note.dataset.kind=state.noteKind||'';
    const data=store();
    const delivery=dialog.querySelector('[data-calc-delivery-hint]');
    const deliveryInfo=deliveryFee(data,currentValue(state));
    delivery.textContent=deliveryInfo.free?'مجاني فوق '+fmt(deliveryInfo.freeAt):fmt(deliveryInfo.fee)+' للكتاب';
    const active=activeDiscounts(data);
    dialog.querySelector('[data-calc-discount-hint]').textContent=active.length
      ?(active.length===1?active[0].name:active.length+' خصومات شغالة')
      :'مفيش خصم شغال دلوقتي';
    dialog.querySelector('[data-calc-discount]').dataset.empty=active.length?'':'1';
    const menu=dialog.querySelector('[data-calc-discount-menu]');
    if(menu&&!menu.hidden)renderDiscountMenu(active);
  }
  function open(){
    buildDialog();
    state=createState();
    draw();
    if(!dialog.open)dialog.showModal();
  }
  function close(){if(dialog&&dialog.open)dialog.close()}
  function hookButtons(){
    const doc=env.document;
    if(!doc)return;
    const hubNav=doc.querySelector('.raf-phone-hub nav');
    if(hubNav&&!hubNav.querySelector('[data-raf-calc-open]')){
      const button=doc.createElement('button');
      button.type='button';
      button.dataset.rafCalcOpen='1';
      button.textContent='🧮 حاسبة رفاوي';
      button.addEventListener('click',()=>{
        hubNav.hidden=true;
        const toggle=doc.querySelector('.raf-phone-hub>button');
        if(toggle)toggle.setAttribute('aria-expanded','false');
        open();
      });
      hubNav.insertBefore(button,hubNav.firstChild);
    }
    const menu=doc.getElementById('socialHubMenu');
    if(menu&&!menu.querySelector('[data-raf-calc-open]')){
      const button=doc.createElement('button');
      button.type='button';
      button.className='social-menu-item raf-calc-open';
      button.dataset.rafCalcOpen='1';
      button.setAttribute('aria-label','حاسبة رفاوي');
      button.title='حاسبة رفاوي';
      button.innerHTML='<b aria-hidden="true">🧮</b><span class="social-label">الحاسبة</span>';
      button.addEventListener('click',()=>{
        menu.hidden=true;
        const toggle=doc.getElementById('socialHubToggle');
        if(toggle){toggle.setAttribute('aria-expanded','false');toggle.textContent='✦'}
        open();
      });
      const closeButton=doc.getElementById('socialHubClose');
      menu.insertBefore(button,closeButton||null);
    }
  }
  return Object.freeze({store,activeDiscounts,bestDiscount,discountFor,discountCut,deliveryFee,createState,pushDigit,pushDot,pushOp,equals,clearAll,backspace,mount,open,close});
});
