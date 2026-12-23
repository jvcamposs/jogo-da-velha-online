'use strict';
const crypto=require('crypto');const rand=n=>crypto.randomInt(n);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function card(){const cols=Array.from({length:5},(_,c)=>shuffle(Array.from({length:15},(_,i)=>c*15+i+1)).slice(0,5));const rows=Array.from({length:5},(_,r)=>cols.map(c=>c[r]));rows[2][2]=0;return rows;}
function game(n){if(!Number.isInteger(n)||n<1||n>100)throw Error('Participantes inválidos');return {cards:Array.from({length:n},card),drawn:[],marks:Array.from({length:n},()=>[]),winner:null};}
function draw(g){const left=Array.from({length:75},(_,i)=>i+1).filter(v=>!g.drawn.includes(v));if(!left.length)throw Error('Sorteio encerrado');const v=left[rand(left.length)];g.drawn.push(v);return v;}
function mark(g,p,v){if(!Number.isInteger(p)||p<0||p>=g.cards.length)throw Error('Jogador inválido');if(v===0)return true;if(!g.drawn.includes(v)||!g.cards[p].flat().includes(v))throw Error('Número inválido ou não sorteado');if(!g.marks[p].includes(v))g.marks[p].push(v);return true;}
function hasLine(g,p){const c=g.cards[p],m=new Set([...g.marks[p],0]);const lines=[...c,...Array.from({length:5},(_,j)=>c.map(r=>r[j])),[0,1,2,3,4].map(i=>c[i][i]),[0,1,2,3,4].map(i=>c[i][4-i])];return lines.some(l=>l.every(v=>m.has(v)));}
function winner(g,p){if(hasLine(g,p)){g.winner=p;return true;}return false;}
module.exports={card,game,draw,mark,winner,hasLine};
