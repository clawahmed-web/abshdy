/* على الرف · pure commerce rules. Shared by client and admin and tested in Node. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_COMMERCE_POLICY=api})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  const moneyNumber=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
  const int=x=>Math.max(0,Math.floor(moneyNumber(x)));
  function normalizeTiers(raw,legacyDaily=0){
    const input=Array.isArray(raw)&&raw.length?raw:[{days:0,amount:moneyNumber(legacyDaily)}];
    const tiers=input.slice(0,20).map(row=>({days:int(row.days),amount:moneyNumber(row.amount)})).filter(row=>row.days===0||row.days>0);
    return tiers.length?tiers:[{days:0,amount:moneyNumber(legacyDaily)}];
  }
  function lateFine(days,config={},quantity=1){
    let remaining=int(days),fee=0;
    if(!remaining)return 0;
    const tiers=normalizeTiers(config.lateFineTiers,config.dailyFine),byDay=(config.lateFineMode||'perDay')!=='perBlock';
    for(const tier of tiers){if(!remaining)break;const chunk=tier.days===0?remaining:Math.min(remaining,tier.days);fee+=byDay?chunk*tier.amount:tier.amount;remaining-=chunk}
    if(remaining){const last=tiers[tiers.length-1];fee+=byDay?remaining*last.amount:Math.ceil(remaining/Math.max(1,last.days))*last.amount}
    return Math.round(fee*Math.max(1,int(quantity))*100)/100;
  }
  function rentalSettlement(order,config={},at=Date.now()){
    const loan=(Array.isArray(order.items)?order.items:[]).filter(item=>item.type==='استعارة');
    let fine=0,deposit=0,lateDays=0;
    for(const item of loan){const q=Math.max(1,int(item.quantity)),days=Math.max(1,int(item.borrowPeriodDays||config.defaultDays||14)),start=order.deliveredAt,ms=Date.parse(item.dueAt||(start?new Date(Date.parse(start)+days*86400000).toISOString():''));const late=Number.isFinite(ms)?Math.max(0,Math.ceil((at-ms)/86400000)):0;deposit+=moneyNumber(item.price)*q;fine+=lateFine(late,config,q);lateDays=Math.max(lateDays,late)}
    deposit=Math.max(0,Math.round((deposit-moneyNumber(order.libraryCardDepositDiscount))*100)/100);fine=Math.round(fine*100)/100;
    return {deposit,fine,lateDays,refund:Math.max(0,Math.round((deposit-fine)*100)/100),debt:Math.max(0,Math.round((fine-deposit)*100)/100),note:'رسوم الاستعارة تُحصّل عند الطلب ولا تخصم مرة أخرى من التأمين'};
  }
  function shippingFor({subtotal=0,physicalQuantity=0,delivery='',settings={}}={}){
    const n=int(physicalQuantity),freeAt=moneyNumber(settings.freeThreshold??500),base=n===0||delivery==='استلام من المكتبة'||(freeAt>0&&subtotal>=freeAt)?0:Math.min(moneyNumber(settings.maxFee??60),n*moneyNumber(settings.basePerItem??15));
    const eligible=delivery==='أقرب محطة مترو'&&base>=moneyNumber(settings.metroMinFee??45);
    const metroDiscount=eligible?Math.min(base,moneyNumber(settings.metroDiscount??10)):0;
    return {baseShipping:base,metroDiscount,shipping:Math.max(0,base-metroDiscount)};
  }
  function usedCommission(price,config={}){const base=moneyNumber(price),kind=config.kind||'percent',value=moneyNumber(config.amount??10),commission=kind==='fixed'?value:Math.round(base*value)/100;return {askingPrice:base,commission:Math.round(commission*100)/100,feePayer:config.feePayer==='buyer'?'buyer':'seller',sellerNet:Math.max(0,Math.round((base-(config.feePayer==='buyer'?0:commission))*100)/100),buyerTotal:Math.round((base+(config.feePayer==='buyer'?commission:0))*100)/100}}
  function tradeEligible(points,settings={}){const minimum=moneyNumber(settings.minimumPoints??200),cost=moneyNumber(settings.pointsCost??100),balance=moneyNumber(points);return {eligible:balance>=minimum&&balance>=cost,minimum,cost}}
  function earnedPointsFor({items=[],totals={},settings={},giftBalanceBefore=0,bonusPoints=0}={}){
    const rate=moneyNumber(settings.pointsEarnRate??1),rentRate=moneyNumber(settings.rentalPointsEarnRate??0.5);
    const eligible=items.reduce((sum,item)=>{
      const q=Math.max(0,int(item.quantity||1)),type=String(item.type||'').toLowerCase();
      if((type.includes('gift card')||type.includes('بطاقة هدية'))&&!item.giftCardDetails&&!item.customRequest)return sum;
      const base=type==='استعارة'?moneyNumber(item.borrowFee)*q:moneyNumber(item.price)*q;
      return sum+(type==='استعارة'?base*rentRate:base*rate);
    },0);
    const subtotal=moneyNumber(totals.subtotal),gift=moneyNumber(totals.giftDiscount),voucher=moneyNumber(totals.voucherDiscount),point=moneyNumber(totals.pointDiscount),gap=moneyNumber(settings.giftCardFullPointsGap??300);
    // Owner's requested special case: an overfunded gift card may earn full-order points
    // only if its original balance exceeds the subtotal by the configurable threshold.
    const fullCardSurplusReward=gift>0&&subtotal>0&&gift>=subtotal&&moneyNumber(giftBalanceBefore)>=subtotal+gap;
    const paidEligible=Math.max(0,subtotal-gift-voucher-point-moneyNumber(totals.punchDiscount));
    const factor=subtotal>0?Math.min(1,paidEligible/subtotal):0;
    return{earnedPoints:Math.max(0,Math.floor((fullCardSurplusReward?eligible:eligible*factor)+moneyNumber(bonusPoints))),paidEligible,fullCardSurplusReward};
  }
  // Task 44: guests may purchase ordinary paper books; registered users are
  // required for borrowing, trading, selling used books, and PDF/audio orders.
  function requiresAccountForService(key){
    return ['borrow','trade','used'].includes(String(key||'').trim().toLowerCase());
  }
  function requiresAccountForProduct(product){
    const kind=String(product?.type||product?.category||'').trim().toLowerCase();
    return /pdf|e[- ]?book|epub|audio|audiobook|library card|digital|صوتي|رقمي|الكتروني|إلكتروني|استعارة|borrow|rental/.test(kind);
  }
  function cartRequiresAccount(items=[],lookup){
    return Array.isArray(items)&&items.some(item=>requiresAccountForProduct(typeof lookup==='function'?lookup(item.id):item));
  }
  return Object.freeze({normalizeTiers,lateFine,rentalSettlement,shippingFor,tradeEligible,usedCommission,earnedPointsFor,requiresAccountForService,requiresAccountForProduct,cartRequiresAccount});
});
