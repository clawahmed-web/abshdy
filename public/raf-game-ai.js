(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_GAME_AI=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 function winner(cells){for(const l of lines){const token=cells[l[0]];if(token&&l.every(i=>cells[i]===token))return token;}return '';}
 function ticTacToeMove(board,ai='O',human='X'){
   if(winner(board)||board.every(Boolean))return -1;
   const recur=(cells,turn,depth)=>{const w=winner(cells);if(w)return {value:w===ai?10-depth:depth-10,index:-1};if(cells.every(Boolean))return {value:0,index:-1};
     const moves=[];for(const i of [4,0,2,6,8,1,3,5,7])if(!cells[i]){cells[i]=turn;const score=recur(cells,turn===ai?human:ai,depth+1).value;cells[i]='';moves.push({index:i,value:score});}
     moves.sort((a,b)=>turn===ai?b.value-a.value:a.value-b.value);return moves[0];};
   return recur([...board],ai,0).index;
 }
 function fourWinner(board){for(let row=0;row<6;row++)for(let col=0;col<7;col++){const token=board[row*7+col];if(!token)continue;for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){let win=true;for(let d=1;d<4;d++){const x=col+dx*d,y=row+dy*d;if(x<0||x>6||y<0||y>5||board[y*7+x]!==token){win=false;break}}if(win)return token;}}return '';}
 function availableColumns(board){return [3,2,4,1,5,0,6].filter(c=>!board[c]);}
 function drop(board,column,token){const next=[...board];for(let y=5;y>=0;y--){const i=y*7+column;if(!next[i]){next[i]=token;return next;}}return null;}
 function score(board,ai,human){let total=0;for(let row=0;row<6;row++)for(let col=0;col<7;col++){for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){const x=col+dx*3,y=row+dy*3;if(x<0||x>=7||y<0||y>=6)continue;const group=[0,1,2,3].map(i=>board[(row+dy*i)*7+(col+dx*i)]);const a=group.filter(v=>v===ai).length,h=group.filter(v=>v===human).length;
   if(a&&h)continue;if(a)total+=[0,1,10,100,100000][a];if(h)total-=[0,1,11,110,100000][h];
 } }return total;}
 function connectFourMove(board,ai='Y',human='R',depth=4){
   if(fourWinner(board))return -1;
   const columns=availableColumns(board);if(!columns.length)return -1;
   for(const col of columns)if(fourWinner(drop(board,col,ai))===ai)return col;
   for(const col of columns)if(fourWinner(drop(board,col,human))===human)return col;
   function search(cells,turn,left,alpha,beta){const win=fourWinner(cells);if(win)return win===ai?100000+left:-100000-left;
     const cols=availableColumns(cells);if(!left||!cols.length)return score(cells,ai,human);
     let best=turn===ai?-Infinity:Infinity;
     for(const col of cols){const val=search(drop(cells,col,turn),turn===ai?human:ai,left-1,alpha,beta);if(turn===ai){best=Math.max(best,val);alpha=Math.max(alpha,best);}else{best=Math.min(best,val);beta=Math.min(beta,best);}if(beta<=alpha)break;}return best;
   }
   let best=columns[0],bestScore=-Infinity;
   for(const col of columns){const value=search(drop(board,col,ai),human,depth-1,-Infinity,Infinity);if(value>bestScore){bestScore=value;best=col;}}
   return best;
 }
 return {ticTacToeMove,connectFourMove,winner,fourWinner};
});
