'use strict';
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const RANKS=['4','5','6','7','Q','J','K','A','2','3'],SUITS=['D','S','H','C'];
const NEXT={1:3,3:6,6:9,9:12};
const int=v=>{const n=Number(v);if(!Number.isInteger(n))throw Error('Parâmetro inválido');return n;};
const team=(s,p)=>s.n===4?p%2:p;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const power=(s,c)=>c.r===s.manilha?100+SUITS.indexOf(c.s):RANKS.indexOf(c.r);
function deal(s){const d=[];for(const x of SUITS)for(const r of RANKS)d.push({r,s:x});shuffle(d);s.dealer=(s.dealer+1)%s.n;s.hands=Array.from({length:s.n},()=>d.splice(0,3));s.vira=d.pop();s.manilha=RANKS[(RANKS.indexOf(s.vira.r)+1)%10];s.table=[];s.lastTrick=null;s.tricks=[];s.value=1;s.req=null;s.lastRaise=null;s.lead=(s.dealer+1)%s.n;s.maoTeam=team(s,s.lead);s.turn=s.lead;s.handNo++;s.handWinner=null;
 const a=s.score[0]===11,b=s.score[1]===11;s.iron=a&&b;s.elevenTeam=a&&!b?0:b&&!a?1:null;s.phase=s.elevenTeam!==null?'eleven':'play';
 s.log=[s.iron?'Mão de ferro: ambas as equipes com 11 pontos. As cartas são jogadas sem ver.':s.elevenTeam!==null?`Mão de 11: a Equipe ${s.elevenTeam+1} decide se joga (vale 3) ou corre (adversário ganha 1).`:`Mão ${s.handNo}. Vira: ${s.vira.r}. Manilha: ${s.manilha}.`];}
function endHand(s,w,why){s.score[w]+=s.value;s.handWinner=w;s.phase='end';s.req=null;s.log.push(`Equipe ${w+1} ganhou ${s.value} ponto${s.value>1?'s':''}${why?' ('+why+')':''}.`);if(s.score[w]>=12){s.phase='over';s.winner=w;s.log.push(`Equipe ${w+1} venceu a partida!`);}}
function decide(s){const t=s.tricks.map(x=>x.team);let w=null;if(t.length>=2){const [a,b,c]=t;if(a!==-1){if(b===a||b===-1)w=a;else if(t.length===3)w=c===-1?a:c;}else{if(b!==-1)w=b;else if(t.length===3)w=c!==-1?c:s.maoTeam;}}return w;}
function resolve(s){const pw=s.table.map(x=>power(s,x.card)),mx=Math.max(...pw);const tops=s.table.filter((_,i)=>pw[i]===mx);const ts=new Set(tops.map(x=>team(s,x.p)));const w=ts.size>1?-1:team(s,tops[0].p);const pl=w>=0?tops[0].p:-1;s.tricks.push({team:w,player:pl,cards:s.table});s.lastTrick={cards:s.table,team:w,player:pl};s.table=[];const r=decide(s);if(r!==null){endHand(s,r,'melhor de três');return;}if(w>=0)s.lead=pl;s.turn=s.lead;}
const strength=(s,hand)=>hand.length?hand.reduce((a,c)=>a+(c.r===s.manilha?1+SUITS.indexOf(c.s)*.02:[0,.04,.1,.2,.3,.4,.5,.65,.75,.85][RANKS.indexOf(c.r)]),0)/hand.length:0;
module.exports={title:'Truco Paulista',min:2,max:4,sizes:[2,4],team,
 create(n){if(n!==2&&n!==4)throw Error('Truco é jogado em 2 (1×1) ou 4 jogadores (2×2)');const s={n,score:[0,0],dealer:n-1,handNo:0,winner:null,log:[]};deal(s);return s;},
 turn:s=>s.phase==='play'&&!s.req?s.turn:null,over:s=>s.phase==='over',
 view(s,p){const blind=s.iron&&s.phase==='play';const partner=s.n===4&&s.phase==='eleven'&&team(s,p)===s.elevenTeam?(p+2)%4:null;const raiseOk=s.phase==='play'&&!s.req&&!s.iron&&s.elevenTeam===null&&s.value<12&&s.lastRaise!==team(s,p);
  return {n:s.n,you:p,team:team(s,p),hand:blind?s.hands[p].map(()=>null):s.hands[p],partnerHand:partner!==null?s.hands[partner]:null,counts:s.hands.map(h=>h.length),table:s.table,lastTrick:s.lastTrick,vira:s.vira,manilha:s.manilha,score:s.score,value:s.value,req:s.req,phase:s.phase,turn:s.turn,iron:s.iron,elevenTeam:s.elevenTeam,tricks:s.tricks.map(t=>t.team),handWinner:s.handWinner,lead:s.lead,canRaise:raiseOk,nextValue:NEXT[s.value]||null,log:s.log.slice(-6),winner:s.winner,handNo:s.handNo,dealer:s.dealer};},
 actions:{
  play(s,p,[i]){i=int(i);if(s.phase!=='play')throw Error('Aguarde a decisão da mão');if(s.req)throw Error('Há um pedido de aumento pendente');if(p!==s.turn)throw Error('Não é sua vez');const h=s.hands[p];if(i<0||i>=h.length)throw Error('Carta inválida');s.table.push({p,card:h.splice(i,1)[0]});if(s.table.length<s.n)s.turn=(s.turn+1)%s.n;else resolve(s);},
  truco(s,p){if(s.phase!=='play'||s.req)throw Error('Pedido indisponível agora');if(s.iron||s.elevenTeam!==null)throw Error('Não se pede aumento na mão de 11 / mão de ferro');if(s.value>=12)throw Error('A mão já vale 12');if(s.lastRaise===team(s,p))throw Error('Sua equipe fez o último aumento: aguarde');s.req={by:team(s,p),from:p,to:NEXT[s.value]};s.log.push(`Equipe ${s.req.by+1} pediu ${s.req.to===3?'TRUCO':s.req.to===6?'SEIS':s.req.to===9?'NOVE':'DOZE'}!`);},
  accept(s,p){if(!s.req||team(s,p)===s.req.by)throw Error('Só a equipe adversária responde');s.value=s.req.to;s.lastRaise=s.req.by;s.log.push(`Equipe ${team(s,p)+1} aceitou. A mão vale ${s.value}.`);s.req=null;},
  run(s,p){if(!s.req||team(s,p)===s.req.by)throw Error('Só a equipe adversária responde');const by=s.req.by;s.log.push(`Equipe ${team(s,p)+1} correu.`);endHand(s,by,'adversário correu');},
  raise(s,p){if(!s.req||team(s,p)===s.req.by)throw Error('Só a equipe adversária responde');if(s.req.to>=12)throw Error('Não há aumento maior que 12');s.value=s.req.to;s.lastRaise=s.req.by;s.req={by:team(s,p),from:p,to:NEXT[s.value]};s.log.push(`Equipe ${s.req.by+1} aumentou para ${s.req.to}!`);},
  play11(s,p){if(s.phase!=='eleven'||team(s,p)!==s.elevenTeam)throw Error('Decisão indisponível');s.value=3;s.phase='play';s.log.push(`Equipe ${s.elevenTeam+1} vai jogar a mão de 11 (vale 3).`);},
  run11(s,p){if(s.phase!=='eleven'||team(s,p)!==s.elevenTeam)throw Error('Decisão indisponível');s.value=1;s.log.push(`Equipe ${s.elevenTeam+1} correu da mão de 11.`);endHand(s,1-s.elevenTeam,'correu da mão de 11');},
  next(s){if(s.phase!=='end')throw Error('A mão ainda não terminou');deal(s);},
  rematch(s){if(s.phase!=='over')throw Error('A partida ainda não terminou');s.score=[0,0];s.winner=null;s.handNo=0;deal(s);}},
 bot(s,p){const my=s.hands[p],t=team(s,p),st=strength(s,my);const first=q=>{for(let i=0;i<s.n;i++)if(team(s,i)===q)return i;};
  if(s.phase==='eleven'){if(t!==s.elevenTeam||p!==first(t))return null;const all=s.n===4?[...my,...s.hands[(p+2)%4]]:my;return [[strength(s,all)>.38?'play11':'run11',[]]];}
  if(s.req){if(t===s.req.by||p!==first(t))return null;const need=s.req.to>=9?.6:.42;if(s.req.to<12&&st>.72&&Math.random()<.35)return [['raise',[]],['accept',[]]];return [[st+Math.random()*.15>need?'accept':'run',[]]];}
  if(s.phase!=='play'||s.turn!==p||!my.length)return null;
  const order=my.map((c,i)=>({i,pw:power(s,c)})).sort((a,b)=>a.pw-b.pw);const out=[];
  if(s.value<12&&!s.iron&&s.elevenTeam===null&&s.lastRaise!==t&&st>.62&&Math.random()<.3)out.push(['truco',[]]);
  let pick;if(s.table.length){const best=Math.max(...s.table.map(x=>power(s,x.card)));const bestTeam=team(s,s.table.find(x=>power(s,x.card)===best).p);if(bestTeam===t)pick=order[0];else{pick=order.find(o=>o.pw>best)||order[0];}}else pick=s.tricks.length&&s.tricks.at(-1).team===t?order[0]:order.at(-1);
  out.push(['play',[pick.i]]);for(const o of order)out.push(['play',[o.i]]);return out;}};
