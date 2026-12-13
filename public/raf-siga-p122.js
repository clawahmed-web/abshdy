/* Patch 122: deterministic, local 3x3 Siga move helper; does not issue rewards. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_SIGA_P122=api;})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winner(board){for(const [a,b,c] of lines){if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a];}return '';}
function pick(board,placed,ai='O',human='X'){
 if(winner(board))return null;
 const free=board.map((v,i)=>v?-1:i).filter(i=>i>=0);
 const total=Number(placed?.[ai]||0),moves=[];
 if(total<3){for(const to of free)moves.push({from:-1,to});}
 else for(let from=0;from<9;from++)if(board[from]===ai)for(const to of free)moves.push({from,to});
 if(!moves.length)return null;
 const score=move=>{const b=board.slice();if(move.from>=0)b[move.from]='';b[move.to]=ai;
  if(winner(b)===ai)return 100;
  let value=(move.to===4?8:[0,2,6,8].includes(move.to)?3:1);
  for(const [a,c,d] of lines){const vals=[b[a],b[c],b[d]];if(vals.filter(v=>v===ai).length===2&&vals.includes(''))value+=12;}
  const hBoard=board.slice();if(move.from>=0)hBoard[move.from]='';
  if(total<3){hBoard[move.to]=human; if(winner(hBoard)===human)value+=40;}
  return value;
 };
 return moves.map((move,i)=>({move,i,score:score(move)})).sort((a,b)=>b.score-a.score||a.i-b.i)[0].move;
}
function move(state,owner,target){
 // Keep the selected piece and turn unchanged on invalid or selection-only clicks.
 if(!state||!['X','O'].includes(owner)||!Number.isInteger(target)||target<0||target>8)return false;
 if(!Array.isArray(state.cells)||state.cells.length!==9||!state.placed)return false;
 if(state.placed[owner]<3){
  if(state.cells[target])return false;
  state.cells[target]=owner;state.placed[owner]++;state.selected=-1;return true;
 }
 const from=Number(state.selected);
 if(!Number.isInteger(from)||from<0||from>=9||state.cells[from]!==owner){
  state.selected=state.cells[target]===owner?target:-1;return false;
 }
 if(state.cells[target]===owner){state.selected=target;return false;}
 if(state.cells[target])return false;
 state.cells[target]=owner;state.cells[from]='';state.selected=-1;return true;
}
return {winner,pick,move};
});
