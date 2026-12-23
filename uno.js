'use strict';
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const COLORS=['red','yellow','green','blue'];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
function build(){const d=[];let id=0;for(const c of COLORS){d.push({id:id++,c,v:'0'});for(let n=1;n<=9;n++)for(let k=0;k<2;k++)d.push({id:id++,c,v:String(n)});for(const v of ['skip','reverse','+2'])for(let k=0;k<2;k++)d.push({id:id++,c,v});}for(let k=0;k<4;k++){d.push({id:id++,c:'wild',v:'wild'});d.push({id:id++,c:'wild',v:'+4'});}return shuffle(d);}
const pts=c=>/^\d$/.test(c.v)?Number(c.v):['skip','reverse','+2'].includes(c.v)?20:50;
const log=(s,m)=>{s.log.push(m);if(s.log.length>25)s.log.shift();};const nm=(s,p)=>s.names&&s.names[p]||`Jogador ${p+1}`;
function startRound(s){const d=build();s.hands=Array.from({length:s.n},()=>d.splice(0,7));let k=d.findIndex(c=>/^\d$/.test(c.v));const top=d.splice(k,1)[0];s.deck=d;s.discard=[top];s.color=top.c;s.dir=1;s.drawn=null;s.called=Array(s.n).fill(false);s.catchable=null;s.dealer=(s.dealer+1)%s.n;s.turn=(s.dealer+1)%s.n;s.phase='play';s.roundWinner=null;s.round++;log(s,`Rodada ${s.round}. Carta inicial: ${top.c} ${top.v}.`);}
const top=s=>s.discard.at(-1);
function playable(s,c,hand){if(c.c==='wild'){if(c.v==='+4')return !hand.some(x=>x.c===s.color);return true;}return c.c===s.color||c.v===top(s).v;}
function drawCard(s){if(!s.deck.length&&s.discard.length>1){const t=s.discard.pop();s.deck=shuffle(s.discard);s.discard=[t];}return s.deck.pop()||null;}
const adv=(s,k=1)=>{s.turn=((s.turn+s.dir*k)%s.n+s.n)%s.n;};
function giveCards(s,p,k){for(let i=0;i<k;i++){const c=drawCard(s);if(c)s.hands[p].push(c);}s.called[p]=false;}
function endRound(s,w){let sum=0;s.hands.forEach((h,i)=>{if(i!==w)sum+=h.reduce((a,c)=>a+pts(c),0);});s.scores[w]+=sum;s.roundWinner=w;s.phase='end';s.lastPoints=sum;log(s,`${nm(s,w)} venceu a rodada e ganhou ${sum} pontos.`);if(s.scores[w]>=s.target){s.phase='over';s.winner=w;log(s,`${nm(s,w)} venceu a partida!`);}}
module.exports={title:'UNO',min:2,max:8,
 create(n,names){if(!Number.isInteger(n)||n<2||n>8)throw Error('2 a 8 jogadores');const s={n,scores:Array(n).fill(0),round:0,dealer:n-1,target:500,winner:null,log:[],names:names||null};startRound(s);return s;},
 setNames(s,names){s.names=names;},
 turn:s=>s.phase==='play'?s.turn:null,over:s=>s.phase==='over',
 view(s,p){const hand=s.hands[p];const mine=s.turn===p&&s.phase==='play';const ok=mine?(s.drawn!==null?hand.filter(c=>c.id===s.drawn&&playable(s,c,hand)).map(c=>c.id):hand.filter(c=>playable(s,c,hand)).map(c=>c.id)):[];
  return {n:s.n,you:p,hand,counts:s.hands.map(h=>h.length),top:top(s),color:s.color,turn:s.turn,dir:s.dir,drawn:mine?s.drawn:null,playable:ok,called:s.called,catchable:s.catchable,scores:s.scores,round:s.round,phase:s.phase,roundWinner:s.roundWinner,lastPoints:s.lastPoints||0,winner:s.winner,deck:s.deck.length,log:s.log.slice(-8),target:s.target,
   revealed:s.phase!=='play'?s.hands:null};},
 actions:{
  play(s,p,[id,color]){if(s.phase!=='play')throw Error('Rodada encerrada');if(p!==s.turn)throw Error('Não é sua vez');const hand=s.hands[p],i=hand.findIndex(c=>c.id===Number(id));if(i<0)throw Error('Carta inexistente');const c=hand[i];if(s.drawn!==null&&c.id!==s.drawn)throw Error('Depois de comprar, só dá para jogar a carta comprada (ou passar)');if(!playable(s,c,hand))throw Error(c.v==='+4'?'O +4 só pode ser jogado sem carta da cor atual':'A carta não combina com a cor ou o valor');
   let col=c.c;if(c.c==='wild'){if(!COLORS.includes(color))throw Error('Escolha uma cor');col=color;}hand.splice(i,1);s.discard.push(c);s.color=col;s.drawn=null;s.catchable=null;log(s,`${nm(s,p)} jogou ${c.c==='wild'?'':c.c+' '}${c.v}${c.c==='wild'?' ('+col+')':''}.`);
   if(!hand.length){endRound(s,p);return;}if(hand.length===1&&!s.called[p])s.catchable=p;
   if(c.v==='skip'){adv(s,2);}else if(c.v==='reverse'){s.dir*=-1;adv(s,s.n===2?2:1);}else if(c.v==='+2'||c.v==='+4'){adv(s,1);giveCards(s,s.turn,c.v==='+2'?2:4);log(s,`${nm(s,s.turn)} comprou ${c.v==='+2'?2:4} e perdeu a vez.`);adv(s,1);}else adv(s,1);},
  draw(s,p){if(s.phase!=='play')throw Error('Rodada encerrada');if(p!==s.turn)throw Error('Não é sua vez');if(s.drawn!==null)throw Error('Você já comprou: jogue a carta ou passe');s.catchable=null;const c=drawCard(s);if(!c){log(s,'Sem cartas para comprar.');adv(s);return;}s.hands[p].push(c);s.called[p]=false;log(s,`${nm(s,p)} comprou uma carta.`);if(playable(s,c,s.hands[p]))s.drawn=c.id;else adv(s);},
  pass(s,p){if(p!==s.turn||s.drawn===null)throw Error('Só é possível passar depois de comprar');s.drawn=null;s.catchable=null;adv(s);},
  uno(s,p){if(s.hands[p].length>2)throw Error('Só dá para gritar UNO com 2 cartas ou menos');s.called[p]=true;if(s.catchable===p)s.catchable=null;log(s,`${nm(s,p)} gritou UNO!`);},
  catch(s,p){const v=s.catchable;if(v===null||v===p||s.called[v])throw Error('Ninguém para acusar');giveCards(s,v,2);s.catchable=null;log(s,`${nm(s,p)} pegou ${nm(s,v)} sem gritar UNO: +2 cartas!`);},
  next(s){if(s.phase!=='end')throw Error('A rodada ainda não terminou');startRound(s);},
  rematch(s){if(s.phase!=='over')throw Error('A partida ainda não terminou');s.scores=Array(s.n).fill(0);s.round=0;s.winner=null;startRound(s);}},
 bot(s,p){const hand=s.hands[p],out=[];if(s.phase!=='play')return null;
  if(s.catchable!==null&&s.catchable!==p&&!s.called[s.catchable]&&Math.random()<.45)out.push(['catch',[]]);
  if(s.turn!==p)return out.length?out:null;
  if(hand.length<=2&&!s.called[p])out.push(['uno',[]]);
  const cnt={};hand.forEach(c=>{if(c.c!=='wild')cnt[c.c]=(cnt[c.c]||0)+1;});const bestColor=()=>Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0]?.[0]||COLORS[rnd(4)];
  const cand=hand.filter(c=>(s.drawn===null||c.id===s.drawn)&&playable(s,c,hand));
  if(cand.length){const next=(s.turn+s.dir+s.n)%s.n,pressure=s.hands[next].length<=2;const score=c=>(c.c==='wild'?(hand.length>3?-5:1):0)+(['skip','reverse','+2'].includes(c.v)?(pressure?6:1):0)+(c.c!=='wild'?(cnt[c.c]||0)*.5:0)+(/^\d$/.test(c.v)?Number(c.v)*.1:0)+(c.v==='+4'?(pressure?4:-3):0);cand.sort((a,b)=>score(b)-score(a));for(const c of cand)out.push(['play',[c.id,c.c==='wild'?bestColor():undefined]]);return out;}
  if(s.drawn!==null)out.push(['pass',[]]);else out.push(['draw',[]]);return out;}};
