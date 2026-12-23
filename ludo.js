'use strict';
const crypto=require('crypto');
const TRACK=51,FINISH=56;const SAFE=new Set([0,8,13,21,26,34,39,47]);const abs=(p,r)=>(r+p*13)%52;
function create(n){if(!Number.isInteger(n)||n<2||n>4)throw Error('Ludo aceita 2 a 4 jogadores');return {pieces:Array.from({length:n},()=>[-1,-1,-1,-1]),turn:0,dice:null,winner:null,history:[],last:null};}
function legal(s,p,die){if(s.winner!==null)return [];if(p!==s.turn)throw Error('Não é sua vez');if(!Number.isInteger(die)||die<1||die>6)throw Error('Dado inválido');return s.pieces[p].map((pos,i)=>({i,pos})).filter(({pos})=>pos===-1?die===6:pos<FINISH&&pos+die<=FINISH).map(({i})=>i);}
const nextTurn=s=>{s.turn=(s.turn+1)%s.pieces.length;};
function roll(s,die=crypto.randomInt(1,7)){if(s.winner!==null)throw Error('Partida encerrada');if(s.dice!==null)throw Error('Mova uma peça antes de lançar de novo');s.dice=die;const o=legal(s,s.turn,die);s.last={player:s.turn,die,skipped:!o.length};if(!o.length){s.dice=null;nextTurn(s);}return o;}
function move(s,p,piece){if(s.winner!==null)throw Error('Partida encerrada');if(s.dice===null)throw Error('Lance o dado');const o=legal(s,p,s.dice);if(!o.includes(piece))throw Error('Movimento inválido para essa peça');const die=s.dice,pos=s.pieces[p][piece],next=pos===-1?0:pos+die;s.pieces[p][piece]=next;const cap=[];if(next<TRACK&&!SAFE.has(abs(p,next))){for(let e=0;e<s.pieces.length;e++){if(e===p)continue;for(let k=0;k<4;k++){const ep=s.pieces[e][k];if(ep>=0&&ep<TRACK&&abs(e,ep)===abs(p,next)){s.pieces[e][k]=-1;cap.push([e,k]);}}}}
 s.history.push({player:p,piece,die,next,capture:cap});if(s.history.length>40)s.history.shift();s.dice=null;s.last={player:p,die,piece,capture:cap.length,finished:next===FINISH};
 if(s.pieces[p].every(x=>x===FINISH))s.winner=p;else if(die!==6&&!cap.length&&next!==FINISH)nextTurn(s);return {next,capture:cap};}
module.exports={create,legal,roll,move,TRACK,FINISH,SAFE,abs};
