'use strict';
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const NAMES=['Carta alta','Par','Dois pares','Trinca','Sequência','Flush','Full house','Quadra','Straight flush'];
const int=v=>{const n=Number(v);if(!Number.isInteger(n))throw Error('Valor inválido');return n;};
function eval5(c){const r=c.map(x=>x.r).sort((a,b)=>b-a),fl=c.every(x=>x.s===c[0].s),cnt={};r.forEach(v=>cnt[v]=(cnt[v]||0)+1);const g=Object.entries(cnt).map(([v,n])=>[+v,n]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);let st=0;const u=[...new Set(r)];if(u.length===5){if(u[0]-u[4]===4)st=u[0];else if(u[0]===12&&u[1]===3&&u[4]===0)st=3;}
 let cat,k;if(fl&&st){cat=8;k=[st];}else if(g[0][1]===4){cat=7;k=[g[0][0],g[1][0]];}else if(g[0][1]===3&&g[1][1]===2){cat=6;k=[g[0][0],g[1][0]];}else if(fl){cat=5;k=r;}else if(st){cat=4;k=[st];}else if(g[0][1]===3){cat=3;k=g.map(x=>x[0]);}else if(g[0][1]===2&&g[1][1]===2){cat=2;k=g.map(x=>x[0]);}else if(g[0][1]===2){cat=1;k=g.map(x=>x[0]);}else{cat=0;k=r;}
 return [cat,...k];}
const num=a=>{let n=0;for(let i=0;i<6;i++)n=n*15+(a[i]||0);return n;};
function best(cards){let b=-1,arr=null;const n=cards.length;if(n<5)return {score:-1,cat:-1};const idx=[];(function pick(st,left,cur){if(!left){const a=eval5(cur.map(i=>cards[i])),v=num(a);if(v>b){b=v;arr=a;}return;}for(let i=st;i<=n-left;i++)pick(i+1,left-1,[...cur,i]);})(0,5,[]);return {score:b,cat:arr[0],royal:arr[0]===8&&arr[1]===12};}
const handName=b=>b.royal?'Royal flush':NAMES[b.cat];
function deck(){const d=[];for(let r=0;r<13;r++)for(let s=0;s<4;s++)d.push({r,s});for(let i=d.length-1;i>0;i--){const j=rnd(i+1);[d[i],d[j]]=[d[j],d[i]];}return d;}
const log=(s,m)=>{s.log.push(m);if(s.log.length>30)s.log.shift();};const nm=(s,p)=>s.names&&s.names[p]||`Jogador ${p+1}`;
function nextFrom(s,p,f){for(let k=1;k<=s.n;k++){const q=(p+k)%s.n;if(f(q))return q;}return -1;}
function startHand(s){const alive=s.stack.map((v,i)=>v>0?i:-1).filter(i=>i>=0);if(alive.length<2){s.winner=alive[0]??0;s.phase='show';return;}
 s.handNo++;s.button=s.button<0?alive[0]:nextFrom(s,s.button,q=>s.stack[q]>0);const d=deck();const h={hole:Array(s.n).fill(null),community:[],bets:Array(s.n).fill(0),contrib:Array(s.n).fill(0),folded:s.stack.map(v=>v<=0),allin:Array(s.n).fill(false),acted:Array(s.n).fill(false),cur:0,minRaise:s.bb,street:0,turn:-1};
 alive.forEach(i=>{h.hole[i]=[d.pop(),d.pop()];});h.community=[d.pop(),d.pop(),d.pop(),d.pop(),d.pop()];s.h=h;s.result=null;s.phase='bet';
 const inHand=q=>!h.folded[q];const sbp=alive.length===2?s.button:nextFrom(s,s.button,inHand),bbp=nextFrom(s,sbp,inHand);s.sbp=sbp;s.bbp=bbp;
 const post=(p,a)=>{const x=Math.min(a,s.stack[p]);s.stack[p]-=x;h.bets[p]+=x;h.contrib[p]+=x;if(!s.stack[p])h.allin[p]=true;};post(sbp,s.sb);post(bbp,s.bb);h.cur=Math.max(h.bets[sbp],h.bets[bbp]);
 log(s,`Mão ${s.handNo}: ${nm(s,s.button)} é o dealer. Blinds ${s.sb}/${s.bb}.`);
 const first=nextFrom(s,bbp,q=>inHand(q)&&!h.allin[q]);h.turn=first;if(alive.filter(q=>!h.allin[q]).length<=1&&h.bets.every((b,i)=>h.folded[i]||h.allin[i]||b>=h.cur))advance(s);}
function advance(s){const h=s.h;for(;;){const live=h.folded.map((f,i)=>f?-1:i).filter(i=>i>=0);if(live.length===1)return award(s,live[0]);const can=live.filter(i=>!h.allin[i]);
  if(h.street===3&&roundDone(s)||h.street>3)return showdown(s);if(!roundDone(s))return;h.street++;if(h.street>3)return showdown(s);h.bets.fill(0);h.cur=0;h.minRaise=s.bb;h.acted.fill(false);
  if(h.street===1)log(s,'Flop.');else if(h.street===2)log(s,'Turn.');else log(s,'River.');
  if(can.length<=1)continue;h.turn=nextFrom(s,s.button,q=>!h.folded[q]&&!h.allin[q]);return;}}
function roundDone(s){const h=s.h;const live=h.folded.map((f,i)=>f?-1:i).filter(i=>i>=0),can=live.filter(i=>!h.allin[i]);if(can.length===0)return true;if(can.length===1)return h.bets[can[0]]>=h.cur&&(h.acted[can[0]]||live.length>can.length||true)&&(h.bets[can[0]]>=Math.max(...live.map(i=>h.bets[i])));return can.every(i=>h.acted[i]&&h.bets[i]===h.cur);}
function award(s,w){const h=s.h,tot=h.contrib.reduce((a,b)=>a+b,0);s.stack[w]+=tot;const gains={};gains[w]=tot;s.result={uncontested:true,gains,pots:[{amount:tot,winners:[w]}],shown:[],hands:{}};log(s,`${nm(s,w)} ganhou ${tot} (todos desistiram).`);finish(s);}
function showdown(s){const h=s.h,live=h.folded.map((f,i)=>f?-1:i).filter(i=>i>=0);const sc={},hands={};live.forEach(i=>{const b=best([...h.hole[i],...h.community]);sc[i]=b.score;hands[i]=handName(b);});
 const levels=[...new Set(h.contrib.filter(x=>x>0))].sort((a,b)=>a-b);let prev=0;const gains={},pots=[];let last=null;for(const lv of levels){const amount=h.contrib.reduce((a,c)=>a+Math.max(0,Math.min(c,lv)-prev),0);prev=lv;const el=live.filter(i=>h.contrib[i]>=lv);if(!el.length){if(last)last.amount+=amount;continue;}const top=Math.max(...el.map(i=>sc[i]));const ws=el.filter(i=>sc[i]===top);const share=Math.floor(amount/ws.length);let rem=amount-share*ws.length;const ordered=[...ws].sort((a,b)=>((a-s.button+s.n-1)%s.n)-((b-s.button+s.n-1)%s.n));ordered.forEach(w=>{const g=share+(rem>0?1:0);if(rem>0)rem--;gains[w]=(gains[w]||0)+g;s.stack[w]+=g;});last={amount,winners:ws};pots.push(last);}
 s.result={uncontested:false,gains,pots,shown:live,hands};Object.keys(gains).forEach(w=>log(s,`${nm(s,Number(w))} ganhou ${gains[w]} com ${hands[w]}.`));finish(s);}
function finish(s){s.phase='show';const alive=s.stack.map((v,i)=>v>0?i:-1).filter(i=>i>=0);if(alive.length<2){s.winner=alive[0]??0;log(s,`${nm(s,s.winner)} ficou com todas as fichas!`);}}
function act(s,p,type,to){if(s.phase!=='bet')throw Error('Não há mão em andamento');const h=s.h;if(p!==h.turn)throw Error('Não é sua vez');const need=h.cur-h.bets[p];
 const put=a=>{s.stack[p]-=a;h.bets[p]+=a;h.contrib[p]+=a;if(!s.stack[p])h.allin[p]=true;};
 if(type==='fold'){h.folded[p]=true;log(s,`${nm(s,p)} desistiu.`);}
 else if(type==='check'){if(need>0)throw Error('Há aposta a pagar: pague ou desista');h.acted[p]=true;log(s,`${nm(s,p)} passou.`);}
 else if(type==='call'){if(need<=0)throw Error('Nada a pagar: use passar');put(Math.min(need,s.stack[p]));h.acted[p]=true;log(s,`${nm(s,p)} pagou ${Math.min(need,h.bets[p])}.`);}
 else if(type==='raise'||type==='allin'){const maxTo=h.bets[p]+s.stack[p];let t=type==='allin'?maxTo:int(to);if(t>maxTo)throw Error('Você não tem fichas suficientes');if(t<=h.cur){if(t===maxTo&&type==='allin'){}else throw Error('O aumento precisa superar a aposta atual (ou use pagar)');}const minTo=h.cur+h.minRaise;if(t<minTo&&t!==maxTo)throw Error(`Aumento mínimo: ${minTo}`);const by=t-h.cur;put(t-h.bets[p]);if(h.bets[p]>h.cur){if(by>=h.minRaise)h.minRaise=by;h.cur=h.bets[p];h.acted.fill(false);}h.acted[p]=true;log(s,`${nm(s,p)} ${s.stack[p]===0?'foi ALL-IN com':'aumentou para'} ${h.bets[p]}.`);}
 else throw Error('Ação inválida');
 const live=h.folded.map((f,i)=>f?-1:i).filter(i=>i>=0);if(live.length===1)return award(s,live[0]);
 if(!roundDone(s)){h.turn=nextFrom(s,p,q=>!h.folded[q]&&!h.allin[q]);return;}advance(s);}
const ph=c=>c.r;
function preflop(h){const [a,b]=h.slice().sort((x,y)=>y.r-x.r);let v=(a.r+b.r)/24*.55;if(a.r===b.r)v=.5+a.r/12*.45;if(a.s===b.s)v+=.06;if(a.r-b.r===1)v+=.05;if(a.r>=10&&b.r>=10)v+=.1;return Math.min(1,v);}
module.exports={title:'Pôquer Texas Hold\'em',min:2,max:10,best,eval5,
 create(n,names){if(!Number.isInteger(n)||n<2||n>10)throw Error('2 a 10 jogadores');const s={n,stack:Array(n).fill(1000),sb:10,bb:20,button:-1,handNo:0,phase:'bet',h:null,result:null,winner:null,log:[],names:names||null,sbp:-1,bbp:-1};startHand(s);return s;},
 setNames(s,names){s.names=names;},
 turn:s=>s.phase==='bet'?s.h.turn:null,over:s=>s.winner!==null,
 view(s,p){const h=s.h;const shown=s.result?s.result.shown:[];const hole=h.hole.map((c,i)=>i===p||shown.includes(i)?c:(c?[null,null]:null));const vis=[0,3,4,5][Math.min(h.street,3)];const comm=s.phase==='show'&&s.result&&!s.result.uncontested?h.community:h.community.slice(0,s.phase==='bet'?vis:s.result&&!s.result.uncontested?5:vis);
  const mine=h.hole[p]&&comm.length>=3?handName(best([...h.hole[p],...comm])):null;const need=h.cur-h.bets[p];
  return {n:s.n,you:p,stack:s.stack,bets:h.bets,folded:h.folded,allin:h.allin,cur:h.cur,minRaise:h.minRaise,pot:s.phase==='bet'?h.contrib.reduce((a,b)=>a+b,0):0,community:comm,hole,street:h.street,turn:s.phase==='bet'?h.turn:null,button:s.button,sb:s.sbp,bb:s.bbp,toCall:Math.max(0,need),minTo:h.cur+h.minRaise,maxTo:h.bets[p]+s.stack[p],phase:s.phase,result:s.result,winner:s.winner,handNo:s.handNo,log:s.log.slice(-10),myHand:mine,blinds:[s.sb,s.bb],inHand:h.hole.map(x=>!!x)};},
 actions:{fold:(s,p)=>act(s,p,'fold'),check:(s,p)=>act(s,p,'check'),call:(s,p)=>act(s,p,'call'),raise:(s,p,[to])=>act(s,p,'raise',to),allin:(s,p)=>act(s,p,'allin'),
  next(s){if(s.phase!=='show')throw Error('A mão ainda não terminou');if(s.winner!==null)throw Error('Fim de jogo: use Nova partida');startHand(s);},
  rematch(s){if(s.winner===null)throw Error('A partida ainda não terminou');s.stack=Array(s.n).fill(1000);s.winner=null;s.button=-1;s.handNo=0;startHand(s);}},
 bot(s,p){if(s.phase!=='bet'||s.h.turn!==p)return null;const h=s.h,need=Math.max(0,h.cur-h.bets[p]),pot=h.contrib.reduce((a,b)=>a+b,0),hole=h.hole[p];let st;if(h.street===0)st=preflop(hole);else{const vis=h.community.slice(0,[0,3,4,5][h.street]);const b=best([...hole,...vis]);st=[.18,.42,.62,.74,.8,.84,.9,.97,1][b.cat];if(b.cat===1){const pr=Math.max(...hole.map(c=>c.r));st+=pr>=10?.08:0;}if(b.cat===0)st+=Math.max(...hole.map(c=>c.r))/80;}st=Math.min(1,st+(Math.random()-.5)*.14);
  const out=[];const minTo=h.cur+h.minRaise,maxTo=h.bets[p]+s.stack[p];const odds=need/(pot+need||1);
  const raiseTo=()=>{let t=Math.max(minTo,Math.round((h.cur+pot*(.4+Math.random()*.5))/10)*10);if(t>=maxTo*.6)return ['allin',[]];return ['raise',[Math.min(t,maxTo)]];};
  if(need===0){if(st>.68&&maxTo>minTo)out.push(raiseTo());else if(st<.25&&Math.random()<.08&&maxTo>minTo)out.push(['raise',[minTo]]);out.push(['check',[]]);}
  else{if(st>.82&&maxTo>minTo)out.push(raiseTo());if(st>odds+.08||need<=s.bb&&st>.3||need>=s.stack[p]&&st>.62)out.push(['call',[]]);out.push(['fold',[]]);out.push(['call',[]]);}
  return out;}};
