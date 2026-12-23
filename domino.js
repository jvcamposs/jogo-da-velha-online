'use strict';
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const pips=t=>t[0]+t[1];const id=t=>`${t[0]}-${t[1]}`;
const log=(s,m)=>{s.log.push(m);if(s.log.length>20)s.log.shift();};const nm=(s,p)=>s.names&&s.names[p]||`Jogador ${p+1}`;
const ends=s=>s.chain.length?[s.chain[0][0],s.chain.at(-1)[1]]:null;
function moves(s,p){const hand=s.hands[p];if(!s.chain.length)return hand.filter(t=>!s.mustOpen||id(t)===s.mustOpen).map(t=>({id:id(t),sides:['L']}));const [l,r]=ends(s);return hand.map(t=>({id:id(t),sides:[...(t[0]===l||t[1]===l?['L']:[]),...(t[0]===r||t[1]===r?['R']:[])]})).filter(m=>m.sides.length);}
function startRound(s){const all=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)all.push([a,b]);shuffle(all);s.hands=Array.from({length:s.n},()=>all.splice(0,7));s.stock=all;s.chain=[];s.passes=0;s.phase='play';s.roundWinner=null;s.round++;s.last=null;
 if(s.starter===null){let best=-1,who=0,tile=null;s.hands.forEach((h,i)=>h.forEach(t=>{const v=t[0]===t[1]?100+t[0]:pips(t);if(v>best){best=v;who=i;tile=t;}}));s.turn=who;s.mustOpen=id(tile);}else{s.turn=s.starter;s.mustOpen=null;}
 log(s,`Rodada ${s.round}. ${nm(s,s.turn)} começa${s.mustOpen?' com '+s.mustOpen:''}.`);}
function endRound(s,w,blocked){let sum=s.hands.reduce((a,h,i)=>a+(i===w?0:h.reduce((x,t)=>x+pips(t),0)),0);s.phase='end';s.roundWinner=w;s.lastPoints=0;s.blocked=blocked;if(w===null){log(s,'Jogo trancado com empate: ninguém pontua.');s.starter=null;return;}s.scores[w]+=sum;s.lastPoints=sum;s.starter=w;log(s,`${nm(s,w)} ${blocked?'venceu o jogo trancado':'bateu'} e ganhou ${sum} pontos.`);if(s.scores[w]>=s.target){s.phase='over';s.winner=w;log(s,`${nm(s,w)} venceu a partida!`);}}
module.exports={title:'Dominó',min:2,max:4,
 create(n,names){if(!Number.isInteger(n)||n<2||n>4)throw Error('2 a 4 jogadores');const s={n,scores:Array(n).fill(0),round:0,starter:null,target:100,winner:null,log:[],names:names||null,last:null};startRound(s);return s;},
 setNames(s,names){s.names=names;},
 turn:s=>s.phase==='play'?s.turn:null,over:s=>s.phase==='over',
 view(s,p){const mv=s.phase==='play'&&s.turn===p?moves(s,p):[];const canDraw=s.phase==='play'&&s.turn===p&&s.n===2&&!mv.length&&s.stock.length>0;const canPass=s.phase==='play'&&s.turn===p&&!mv.length&&!canDraw;
  return {n:s.n,you:p,hand:s.hands[p],counts:s.hands.map(h=>h.length),chain:s.chain,ends:ends(s),stock:s.stock.length,drawable:s.n===2,moves:mv,canDraw,canPass,turn:s.turn,scores:s.scores,round:s.round,phase:s.phase,roundWinner:s.roundWinner,lastPoints:s.lastPoints||0,blocked:!!s.blocked,winner:s.winner,last:s.last,log:s.log.slice(-8),target:s.target,mustOpen:s.mustOpen,revealed:s.phase!=='play'?s.hands:null};},
 actions:{
  play(s,p,[tid,side]){if(s.phase!=='play')throw Error('Rodada encerrada');if(p!==s.turn)throw Error('Não é sua vez');const m=moves(s,p).find(x=>x.id===tid);if(!m)throw Error(s.chain.length?'Essa peça não encaixa':`Comece com a peça ${s.mustOpen}`);const hand=s.hands[p],i=hand.findIndex(t=>id(t)===tid);const t=hand[i];let sd=side;if(!m.sides.includes(sd)){if(m.sides.length===1&&!side)sd=m.sides[0];else throw Error('Escolha uma ponta válida');}
   if(!s.chain.length)s.chain.push([t[0],t[1]]);else if(sd==='L'){const l=s.chain[0][0];s.chain.unshift(t[1]===l?[t[0],t[1]]:[t[1],t[0]]);}else{const r=s.chain.at(-1)[1];s.chain.push(t[0]===r?[t[0],t[1]]:[t[1],t[0]]);}
   hand.splice(i,1);s.passes=0;s.mustOpen=null;s.last={p,tile:tid,side:sd};log(s,`${nm(s,p)} jogou ${tid}.`);if(!hand.length)return endRound(s,p,false);s.turn=(s.turn+1)%s.n;},
  draw(s,p){if(s.phase!=='play'||p!==s.turn)throw Error('Não é sua vez');if(s.n!==2)throw Error('Neste modo não se compra do monte');if(moves(s,p).length)throw Error('Você tem peça para jogar');if(!s.stock.length)throw Error('Monte vazio: passe a vez');s.hands[p].push(s.stock.pop());log(s,`${nm(s,p)} comprou do monte.`);},
  pass(s,p){if(s.phase!=='play'||p!==s.turn)throw Error('Não é sua vez');if(moves(s,p).length)throw Error('Você tem peça para jogar');if(s.n===2&&s.stock.length)throw Error('Compre do monte antes de passar');s.passes++;log(s,`${nm(s,p)} passou.`);if(s.passes>=s.n){const sums=s.hands.map(h=>h.reduce((a,t)=>a+pips(t),0)),mn=Math.min(...sums),ws=sums.map((v,i)=>v===mn?i:-1).filter(i=>i>=0);return endRound(s,ws.length===1?ws[0]:null,true);}s.turn=(s.turn+1)%s.n;},
  next(s){if(s.phase!=='end')throw Error('A rodada ainda não terminou');startRound(s);},
  rematch(s){if(s.phase!=='over')throw Error('A partida ainda não terminou');s.scores=Array(s.n).fill(0);s.round=0;s.starter=null;s.winner=null;startRound(s);}},
 bot(s,p){if(s.phase!=='play'||s.turn!==p)return null;const mv=moves(s,p);if(!mv.length){return s.n===2&&s.stock.length?[['draw',[]]]:[['pass',[]]];}
  const val=m=>{const t=s.hands[p].find(x=>id(x)===m.id);return (t[0]===t[1]?5:0)+pips(t)*.5+Math.random();};mv.sort((a,b)=>val(b)-val(a));const out=[];for(const m of mv)for(const sd of m.sides)out.push(['play',[m.id,sd]]);return out;}};
