/* Classic, turn-based Ludo: four tokens per color, 52 outer squares, 6 home-run squares. */
(function(root,factory){const api=factory();if(root)root.RAF_LUDO_CLASSIC_P124=api;if(typeof module==='object'&&module.exports)module.exports=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const colors=['red','green','yellow','blue'];
const names=['الأحمر','الأخضر','الأصفر','الأزرق'];
const outer=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
const start=[0,13,26,39];
const safe=new Set([0,8,13,21,26,34,39,47]);
const lane=[
 [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
 [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
 [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
 [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
];
const home=[
 [[2,2],[2,3],[3,2],[3,3]],
 [[2,11],[2,12],[3,11],[3,12]],
 [[11,11],[11,12],[12,11],[12,12]],
 [[11,2],[11,3],[12,2],[12,3]]
];
function create(n=4){n=Number(n)===2?2:4;return {players:n,active:n===2?[0,2]:[0,1,2,3],turn:0,dice:0,pending:false,tokens:Array.from({length:4},()=>Array(4).fill(-1)),winner:null,lastRoll:0,notice:'ارمِ النرد، وحرّك واحدة من قطعك الأربع.'};}
function cellAt(p,t){if(t<0)return null;if(t<=51)return outer[(start[p]+t)%52];return lane[p][t-52]||null;}
function validMoves(g,p=g.turn){if(!g.pending||!g.dice||g.winner!==null)return[];return g.tokens[p].map((v,i)=>v<0?(g.dice===6?i:null):v===57||v+g.dice>57?null:i).filter(i=>i!==null);}
function next(g){const idx=g.active.indexOf(g.turn);g.turn=g.active[(idx+1)%g.active.length];g.pending=false;g.dice=0;}
function roll(g,dice){if(!g||g.winner!==null||g.pending)return {ok:false,message:'اختار قطعة لتحريكها أولًا.'};const n=Number(dice);if(!Number.isInteger(n)||n<1||n>6)return {ok:false,message:'رمية غير صحيحة.'};g.dice=n;g.lastRoll=n;g.pending=true;
 const choices=validMoves(g);if(!choices.length){const p=g.turn;g.notice='اللاعب '+names[p]+' رمى '+n+'، ولا توجد حركة متاحة.';next(g);return {ok:true,skipped:true,message:g.notice};}
 g.notice='اللاعب '+names[g.turn]+' رمى '+n+'؛ اختار واحدة من القطع المضيئة.';return {ok:true,choices,message:g.notice};}
function move(g,i){const p=g.turn;const n=Number(i);if(!Number.isInteger(n)||!validMoves(g).includes(n))return {ok:false,message:'اختار قطعة من قطعك يمكنها التحرك.'};const previous=g.tokens[p][n];const now=previous<0?0:previous+g.dice;g.tokens[p][n]=now;let captured=0;
 if(now<=51){const dest=(start[p]+now)%52;if(!safe.has(dest))for(let q=0;q<4;q++){if(q===p)continue;g.tokens[q]=g.tokens[q].map(v=>{if(v>=0&&v<=51&&(start[q]+v)%52===dest){captured++;return -1}return v;});}}
 const rolledSix=g.dice===6;const message='اللاعب '+names[p]+(previous<0?' أخرج قطعة من البيت.':' حرّك قطعة '+g.dice+' خطوات.')+(captured?' وأرجع '+captured+' قطعة منافسة للبيت.':'')+(now===57?' القطعة وصلت لبيت النهاية.':'');g.pending=false;g.dice=0;
 if(g.tokens[p].every(v=>v===57)){g.winner=p;g.notice='مبروك! اللاعب '+names[p]+' وصل بكل القطع الأربع إلى بيت النهاية.';return {ok:true,win:true,message:g.notice};}
 if(!rolledSix&&!captured)next(g);
 g.notice=message+(rolledSix||captured?' لك رمية إضافية.':'');return {ok:true,win:false,captured,extra:rolledSix||captured,message:g.notice};}
return {colors,names,outer,start,safe,lane,home,create,cellAt,validMoves,roll,move};
});
