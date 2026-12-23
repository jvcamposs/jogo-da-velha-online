'use strict';
const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const win=b=>{for(const l of L)if(b[l[0]]!==''&&b[l[0]]===b[l[1]]&&b[l[1]]===b[l[2]])return l;return null;};
function mm(b,t,me){const w=win(b);if(w)return b[w[0]]===me?10:-10;if(b.every(Boolean))return 0;let best=t===me?-99:99;for(let i=0;i<9;i++)if(!b[i]){b[i]=t;const v=mm(b,t==='X'?'O':'X',me);b[i]='';best=t===me?Math.max(best,v):Math.min(best,v);}return best;}
const int=v=>{const n=Number(v);if(!Number.isInteger(n))throw Error('Parâmetro inválido');return n;};
module.exports={title:'Jogo da Velha',min:2,max:2,
 create(){return {board:Array(9).fill(''),turn:0,winner:null,line:null,draw:false,scores:[0,0],draws:0,round:1,starter:0,phase:'play'};},
 turn:s=>s.phase==='play'?s.turn:null,over:()=>false,view:s=>s,
 actions:{
  move(s,p,[i]){i=int(i);if(s.phase!=='play')throw Error('Rodada encerrada');if(p!==s.turn)throw Error('Não é sua vez');if(i<0||i>8||s.board[i])throw Error('Casa inválida');s.board[i]=p?'O':'X';const w=win(s.board);if(w){s.line=w;s.winner=p;s.scores[p]++;s.phase='end';}else if(s.board.every(Boolean)){s.draw=true;s.draws++;s.phase='end';}else s.turn=1-p;},
  next(s){if(s.phase!=='end')throw Error('A rodada ainda não terminou');s.board=Array(9).fill('');s.line=null;s.winner=null;s.draw=false;s.round++;s.starter=1-s.starter;s.turn=s.starter;s.phase='play';}},
 bot(s,p){if(s.phase!=='play'||s.turn!==p)return null;const me=p?'O':'X',opp=p?'X':'O',free=[];for(let i=0;i<9;i++)if(!s.board[i])free.push(i);if(Math.random()<.2)return [['move',[free[Math.floor(Math.random()*free.length)]]]];let best=-99,pick=[];for(const i of free){s.board[i]=me;const v=mm(s.board,opp,me);s.board[i]='';if(v>best){best=v;pick=[i];}else if(v===best)pick.push(i);}return [['move',[pick[Math.floor(Math.random()*pick.length)]]]];}};
