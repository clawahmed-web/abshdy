/* Patch 115 - local-only game limits by confirmed (local ledger) membership plan.
   The record is not trustworthy for real benefits: server enforcement required. */
(function(root){'use strict';
 const plansKey='el3rab-v2-membership-plans',activeKey='el3rab-v2-active-subscriptions';
 const parse=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')||fallback}catch(_){return fallback}};
 const numberOr=(value,fallback,max=100000)=>value===null||value===undefined||value===''?fallback:(Number.isFinite(Number(value))?Math.min(max,Math.max(0,Math.floor(Number(value)))):fallback);
 const day=()=>new Date().toLocaleDateString('en-CA');
 function resolve(accountId,games={}){
   const result={dailyPointCap:numberOr(games.dailyPointCap,0,500),dailyPlayLimit:numberOr(games.dailyPlayLimit,0,10000),dailyPerGameLimit:numberOr(games.dailyPerGameLimit,0,10000),planName:''};
   if(!accountId)return result;
   const card=root.RAF_LIBRARY_PROGRAM?.cardFor?.(accountId);
   if(!card||!root.RAF_LIBRARY_PROGRAM?.isValid?.(card))return result;
   const active=parse(activeKey,[]),plans=parse(plansKey,[]),now=Date.now();
   const matching=(Array.isArray(active)?active:[]).filter(x=>x?.accountId===accountId&&x.status==='active'&&Date.parse(x.expiresAt)>now);
   // Multiple active subscriptions: choose the most recently started valid one.
   matching.sort((a,b)=>Date.parse(b.startedAt||0)-Date.parse(a.startedAt||0));
   for(const sub of matching){const plan=(Array.isArray(plans)?plans:[]).find(p=>p.id===sub.planId);if(!plan)continue;
     result.dailyPointCap=numberOr(plan.gamesDailyPointCap,result.dailyPointCap,5000);
     result.dailyPlayLimit=numberOr(plan.gamesDailyPlayLimit,result.dailyPlayLimit,10000);
     result.dailyPerGameLimit=numberOr(plan.gamesPerGameDailyLimit,result.dailyPerGameLimit,10000);
     result.planName=plan.nameAr||sub.planName||'';break;
   }
   return result;
 }
 const counter=(id,date=day())=>'el3rab-v2-game-attempts:'+id+':'+date;
 function stats(accountId,gameId,config){const ent=resolve(accountId,config);const saved=parse(counter(accountId),{total:0,perGame:{}});
   return {...ent,usedTotal:Number(saved.total)||0,usedGame:Number(saved.perGame?.[gameId])||0};
 }
 function start(accountId,gameId,config){if(!accountId)return{allowed:true,guest:true};const s=stats(accountId,gameId,config);
   if(s.dailyPlayLimit&&s.usedTotal>=s.dailyPlayLimit)return{allowed:false,reason:'وصلت للحد اليومي للجولات حسب باقتك: '+s.dailyPlayLimit};
   if(s.dailyPerGameLimit&&s.usedGame>=s.dailyPerGameLimit)return{allowed:false,reason:'وصلت للحد اليومي للعبة دي: '+s.dailyPerGameLimit};
   try{const k=counter(accountId),rec=parse(k,{total:0,perGame:{}});rec.total=(Number(rec.total)||0)+1;rec.perGame=rec.perGame||{};rec.perGame[gameId]=(Number(rec.perGame[gameId])||0)+1;localStorage.setItem(k,JSON.stringify(rec));return{allowed:true,...stats(accountId,gameId,config)}}
   catch(_){return{allowed:false,reason:'تعذر حفظ عداد الجولات. لم تبدأ اللعبة.'}}
 }
 root.RAF_GAME_TIER_P115={resolve,stats,start};
})(window);
