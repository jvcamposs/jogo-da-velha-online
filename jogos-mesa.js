'use strict';
// Jogos de mesa adicionais, no formato do framework do MAISON (create/view/actions/bot/tick):
//   Lig 4 · General · Reversi · Memória · 21 (Blackjack)
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const int=(v,m='Parâmetro inválido')=>{const n=Number(v);if(!Number.isInteger(n))throw Error(m);return n;};
const nm=(s,p)=>s.names&&s.names[p]||`Jogador ${p+1}`;
const log=(s,m,max=20)=>{s.log.push(m);if(s.log.length>max)s.log.shift();};
const games={},META={};

/* ================= LIG 4 ================= */
const R4=6,C4=7;
function c4win(b,r,c,v){for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){const cells=[[r,c]];for(const sg of [1,-1]){let x=r+dr*sg,y=c+dc*sg;while(x>=0&&x<R4&&y>=0&&y<C4&&b[x*C4+y]===v){cells.push([x,y]);x+=dr*sg;y+=dc*sg;}}if(cells.length>=4)return cells.map(([x,y])=>x*C4+y);}return null;}
const c4drop=(b,c)=>{for(let r=R4-1;r>=0;r--)if(b[r*C4+c]===null)return r;return -1;};
function c4score(b,v){let sc=0;const lines=[];for(let r=0;r<R4;r++)for(let c=0;c<C4;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){const w=[];for(let k=0;k<4;k++){const x=r+dr*k,y=c+dc*k;if(x<0||x>=R4||y<0||y>=C4){w.length=0;break;}w.push(b[x*C4+y]);}if(w.length===4)lines.push(w);}
 for(const w of lines){const m=w.filter(x=>x===v).length,o=w.filter(x=>x===1-v).length,e=w.filter(x=>x===null).length;if(m===3&&e===1)sc+=6;else if(m===2&&e===2)sc+=2;if(o===3&&e===1)sc-=8;}for(let r=0;r<R4;r++)if(b[r*C4+3]===v)sc+=3;return sc;}
function c4mini(b,v,depth,turn){const moves=[3,2,4,1,5,0,6].filter(c=>c4drop(b,c)>=0);if(!moves.length)return [0,null];let best=turn===v?-1e9:1e9,bm=moves[0];
 for(const c of moves){const r=c4drop(b,c);b[r*C4+c]=turn;let val;if(c4win(b,r,c,turn))val=turn===v?1e6+depth:-1e6-depth;else if(depth===0)val=c4score(b,v);else val=c4mini(b,v,depth-1,1-turn)[0];b[r*C4+c]=null;if(turn===v?val>best:val<best){best=val;bm=c;}}return [best,bm];}
games.lig4={title:'Lig 4',min:2,max:2,
 create(){return {board:Array(R4*C4).fill(null),turn:0,starter:0,winner:null,line:null,draw:false,scores:[0,0],round:1,phase:'play',last:null};},
 turn:s=>s.phase==='play'?s.turn:null,over:()=>false,view:s=>s,
 actions:{drop(s,p,[c]){c=int(c);if(s.phase!=='play')throw Error('Rodada encerrada');if(p!==s.turn)throw Error('Não é sua vez');if(c<0||c>=C4)throw Error('Coluna inválida');const r=c4drop(s.board,c);if(r<0)throw Error('Coluna cheia');s.board[r*C4+c]=p;s.last=r*C4+c;const w=c4win(s.board,r,c,p);if(w){s.winner=p;s.line=w;s.scores[p]++;s.phase='end';}else if(s.board.every(x=>x!==null)){s.draw=true;s.phase='end';}else s.turn=1-p;},
  next(s){if(s.phase!=='end')throw Error('A rodada ainda não terminou');Object.assign(s,{board:Array(R4*C4).fill(null),winner:null,line:null,draw:false,round:s.round+1,starter:1-s.starter,phase:'play',last:null});s.turn=s.starter;}},
 bot(s,p){if(s.phase!=='play'||s.turn!==p)return null;const [,c]=c4mini(s.board.slice(),p,4,p);const all=[3,2,4,1,5,0,6].filter(x=>c4drop(s.board,x)>=0);return [['drop',[Math.random()<.08?all[rnd(all.length)]:c]],...all.map(x=>['drop',[x]])];}};
META.lig4={id:'lig4',cat:'Tabuleiro',ic:'●',title:'Lig 4',desc:'Solte as fichas e alinhe 4 na horizontal, vertical ou diagonal. Revanche com troca de quem começa.',min:2,max:2,bots:true,sizes:null};

/* ================= GENERAL (dados) ================= */
const GCAT=['1','2','3','4','5','6','Sequência','Full','Quadra','General'];
function gScore(d,cat,first){const cnt=[0,0,0,0,0,0,0];d.forEach(x=>cnt[x]++);const c=cnt.slice(1).sort((a,b)=>b-a);const bonus=first?5:0;const srt=[...d].sort().join('');
 if(cat<6)return cnt[cat+1]*(cat+1);if(cat===6)return (srt==='12345'||srt==='23456'||srt==='13456')?20+bonus:0;if(cat===7)return c[0]===3&&c[1]===2?30+bonus:0;if(cat===8)return c[0]>=4?40+bonus:0;if(cat===9)return c[0]===5?(first?100:50):0;return 0;}
function gNext(s){s.dice=[0,0,0,0,0];s.held=[false,false,false,false,false];s.rolls=0;s.turn=(s.turn+1)%s.n;
 if(s.card.every(c=>c.every(x=>x!==null))){s.phase='over';const tot=s.card.map(c=>c.reduce((a,b)=>a+b,0));const mx=Math.max(...tot);s.winner=tot.indexOf(mx);log(s,`${nm(s,s.winner)} venceu com ${mx} pontos!`);}}
games.general={title:'General',min:2,max:6,
 create(n,names){return {n,names:names||null,card:Array.from({length:n},()=>Array(10).fill(null)),dice:[0,0,0,0,0],held:[false,false,false,false,false],rolls:0,turn:0,phase:'play',winner:null,log:[]};},setNames(s,nn){s.names=nn;},
 turn:s=>s.phase==='play'?s.turn:null,over:s=>s.phase==='over',
 view(s){return {...s,cats:GCAT,preview:s.rolls?GCAT.map((_,i)=>gScore(s.dice,i,s.rolls===1)):null,totals:s.card.map(c=>c.reduce((a,b)=>a+(b||0),0))};},
 actions:{roll(s,p){if(s.phase!=='play'||p!==s.turn)throw Error('Não é sua vez');if(s.rolls>=3)throw Error('Você já jogou 3 vezes: marque uma categoria');s.dice=s.dice.map((d,i)=>s.held[i]&&s.rolls?d:1+rnd(6));s.rolls++;},
  hold(s,p,[i]){i=int(i);if(p!==s.turn||!s.rolls)throw Error('Jogue os dados primeiro');if(i<0||i>4)throw Error('Dado inválido');if(s.rolls>=3)throw Error('Sem jogadas restantes');s.held[i]=!s.held[i];},
  score(s,p,[c]){c=int(c);if(s.phase!=='play'||p!==s.turn)throw Error('Não é sua vez');if(!s.rolls)throw Error('Jogue os dados primeiro');if(c<0||c>9||s.card[p][c]!==null)throw Error('Categoria indisponível');const v=gScore(s.dice,c,s.rolls===1);s.card[p][c]=v;log(s,`${nm(s,p)} marcou ${v} em ${GCAT[c]}${v===0?' (riscou)':''}.`);gNext(s);},
  rematch(s){if(s.phase!=='over')throw Error('A partida ainda não terminou');Object.assign(s,games.general.create(s.n,s.names));}},
 bot(s,p){if(s.phase!=='play'||s.turn!==p)return null;const free=s.card[p].map((v,i)=>v===null?i:-1).filter(i=>i>=0);
  if(s.rolls===0)return [['roll',[]]];const best=()=>{let b=free[0],bv=-1;for(const c of free){let v=gScore(s.dice,c,s.rolls===1);if(c<6)v-=(c+1)*2.2;if(v>bv){bv=v;b=c;}}return [b,bv];};const [bc,bv]=best();
  if(s.rolls>=3||bv>=25)return [['score',[bc]]];const cnt={};s.dice.forEach(d=>cnt[d]=(cnt[d]||0)+1);const top=Number(Object.entries(cnt).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0][0]);const want=s.dice.map(d=>d===top);const out=[];
  for(let i=0;i<5;i++)if(want[i]!==s.held[i])out.push(['hold',[i]]);if(out.length)return [out[0]];return [['roll',[]],['score',[bc]]];}};
META.general={id:'general',cat:'Festa',ic:'⚅',title:'General',desc:'Dados: 3 lances por vez, segure os que quiser e preencha 10 categorias (sequência, full, quadra e general).',min:2,max:6,def:3,bots:true,sizes:null};

/* ================= REVERSI ================= */
const in8=(r,c)=>r>=0&&r<8&&c>=0&&c<8;const DR=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function rvFlips(b,r,c,p){if(b[r][c]!=null)return [];const out=[];for(const [x,y] of DR){const l=[];let rr=r+x,cc=c+y;while(in8(rr,cc)&&b[rr][cc]===1-p){l.push([rr,cc]);rr+=x;cc+=y;}if(l.length&&in8(rr,cc)&&b[rr][cc]===p)out.push(...l);}return out;}
function rvMoves(b,p){const m=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(rvFlips(b,r,c,p).length)m.push([r,c]);return m;}
const rvCnt=(b,p)=>b.flat().filter(x=>x===p).length;
games.reversi={title:'Reversi',min:2,max:2,
 create(n,names){const b=Array.from({length:8},()=>Array(8).fill(null));b[3][3]=b[4][4]=1;b[3][4]=b[4][3]=0;return {names:names||['Preto','Branco'],b,turn:0,over:null,last:null,msg:'Pretas começam.'};},setNames(s,nn){s.names=nn;},
 turn:s=>s.over?null:s.turn,over:s=>!!s.over,
 view(s,p){return {...s,me:p,moves:s.turn===p&&!s.over?rvMoves(s.b,p):[],count:[rvCnt(s.b,0),rvCnt(s.b,1)]};},
 actions:{play(s,p,[r,c]){r=int(r);c=int(c);if(s.over)throw Error('Partida encerrada');if(p!==s.turn)throw Error('Não é sua vez');if(!in8(r,c))throw Error('Casa inválida');const f=rvFlips(s.b,r,c,p);if(!f.length)throw Error('Jogada inválida: precisa virar peças do adversário');
   s.b[r][c]=p;f.forEach(([x,y])=>s.b[x][y]=p);s.last=[r,c];
   if(rvMoves(s.b,1-p).length){s.turn=1-p;s.msg=`Vez de ${nm(s,1-p)}.`;}else if(rvMoves(s.b,p).length)s.msg=`${nm(s,1-p)} não tem jogada; ${nm(s,p)} joga de novo.`;else{const a=rvCnt(s.b,0),b=rvCnt(s.b,1);s.over=a===b?`Empate ${a}×${b}!`:`${nm(s,a>b?0:1)} venceu ${Math.max(a,b)}×${Math.min(a,b)}!`;}},
  rematch(s){if(!s.over)throw Error('A partida ainda não terminou');Object.assign(s,games.reversi.create(2,s.names));}},
 bot(s,p){if(s.over||s.turn!==p)return null;const m=rvMoves(s.b,p);if(!m.length)return null;const corner=m.find(([r,c])=>(r===0||r===7)&&(c===0||c===7));let b=corner;if(!b){let bs=-1;for(const x of m){const v=rvFlips(s.b,x[0],x[1],p).length+Math.random();if(v>bs){bs=v;b=x;}}}return [['play',[b[0],b[1]]]];}};
META.reversi={id:'reversi',cat:'Tabuleiro',ic:'◐',title:'Reversi',desc:'Cerque as peças do adversário para virá-las. Cantos valem ouro.',min:2,max:2,bots:true,sizes:null};

/* ================= MEMÓRIA ================= */
const EMO=['🎩','🍷','🎻','💎','🕰️','🗝️','🎲','🃏','🏆','🌹','🦚','🥂','🎭','🪙','🕯️','📜','⚜️','🐎'];
games.memoria={title:'Memória',min:2,max:6,
 create(n,names){const cards=shuffle([...EMO,...EMO]).map(e=>({e,up:false,owner:null}));return {n,names:names||null,cards,turn:0,flip:[],score:Array(n).fill(0),seen:{},hideAt:0,over:null,msg:'Quem achar mais pares vence.'};},setNames(s,nn){s.names=nn;},
 turn:s=>s.over?null:s.turn,over:s=>!!s.over,
 view(s,p){return {names:s.names,n:s.n,turn:s.turn,score:s.score,over:s.over,msg:s.msg,me:p,hiding:s.hideAt>Date.now(),cards:s.cards.map(c=>({e:c.up||c.owner!=null?c.e:null,up:c.up,owner:c.owner}))};},
 tick(s){if(s.hideAt&&Date.now()>=s.hideAt){s.flip.forEach(k=>s.cards[k].up=false);s.flip=[];s.hideAt=0;s.turn=(s.turn+1)%s.n;s.msg=`Vez de ${nm(s,s.turn)}.`;return true;}return false;},
 actions:{flip(s,p,[k]){k=int(k);if(s.over)throw Error('Fim de jogo');if(p!==s.turn)throw Error('Não é sua vez');if(s.hideAt)throw Error('Aguarde as cartas virarem');const c=s.cards[k];if(!c||c.up||c.owner!=null)throw Error('Carta inválida');
   c.up=true;s.flip.push(k);s.seen[k]=c.e;
   if(s.flip.length===2){const [x,y]=s.flip;if(s.cards[x].e===s.cards[y].e){s.cards[x].owner=s.cards[y].owner=p;s.cards[x].up=s.cards[y].up=false;s.flip=[];s.score[p]++;s.msg=`${nm(s,p)} achou um par!`;
     if(s.cards.every(q=>q.owner!=null)){const m=Math.max(...s.score),w=s.score.map((v,j)=>v===m?nm(s,j):null).filter(Boolean);s.over=w.length>1?`Empate: ${w.join(' e ')}`:`${w[0]} venceu com ${m} pares!`;}}
    else{s.hideAt=Date.now()+2200;s.msg='Não formou par.';}}},
  rematch(s){if(!s.over)throw Error('A partida ainda não terminou');Object.assign(s,games.memoria.create(s.n,s.names));}},
 bot(s,p){if(s.over||s.turn!==p||s.hideAt)return null;const avail=s.cards.map((c,k)=>!c.up&&c.owner==null?k:-1).filter(k=>k>=0);const mem=Math.random()<.7;
  if(s.flip.length===1){const e=s.cards[s.flip[0]].e;const m=mem?avail.find(k=>k!==s.flip[0]&&s.seen[k]===e):undefined;return [['flip',[m!=null?m:avail[rnd(avail.length)]]]];}
  if(mem){const by={};for(const k of avail)if(s.seen[k])(by[s.seen[k]]=by[s.seen[k]]||[]).push(k);const pr=Object.values(by).find(l=>l.length>=2);if(pr)return [['flip',[pr[0]]]];}
  const un=avail.filter(k=>!s.seen[k]);const pool=un.length?un:avail;return [['flip',[pool[rnd(pool.length)]]]];}};
META.memoria={id:'memoria',cat:'Festa',ic:'🧠',title:'Memória',desc:'18 pares de símbolos. Acertou o par, joga de novo. Vence quem juntar mais pares.',min:2,max:6,def:3,bots:true,sizes:null};

/* ================= 21 (BLACKJACK) ================= */
const RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],SU=['♠','♥','♦','♣'];
const bjShoe=()=>{const d=[];for(let k=0;k<4;k++)for(const r of RK)for(const x of SU)d.push({r,s:x});return shuffle(d);};
function bjVal(h){let t=0,a=0;for(const c of h){if(c.r==='A'){a++;t+=11;}else t+=['J','Q','K'].includes(c.r)?10:+c.r;}while(t>21&&a){t-=10;a--;}return t;}
const bjBJ=h=>h.length===2&&bjVal(h)===21;
function bjDraw(s){if(s.shoe.length<20)s.shoe=bjShoe();return s.shoe.pop();}
function bjRound(s){s.round++;s.phase='bet';s.bets=s.chips.map(c=>c>=10?0:null);s.hands=s.chips.map(()=>[]);s.dealer=[];s.res=null;s.done=s.chips.map(c=>c<10);s.turn=-1;s.betBy=Date.now()+30000;s.nextAt=0;s.msg=`Rodada ${s.round}/${s.maxR}: façam suas apostas.`;}
function bjNext(s,from){for(let j=from;j<s.n;j++)if(s.bets[j]&&!s.done[j]){s.turn=j;return;}bjDealer(s);}
function bjDealer(s){s.turn=-1;while(bjVal(s.dealer)<17)s.dealer.push(bjDraw(s));const d=bjVal(s.dealer);s.res=[];
 for(let j=0;j<s.n;j++){if(!s.bets[j]){s.res.push(null);continue;}const v=bjVal(s.hands[j]),b=s.bets[j];let w=0,t;
  if(v>21){t='Estourou';}else if(bjBJ(s.hands[j])&&!bjBJ(s.dealer)){t='Blackjack!';w=b+Math.floor(b*1.5);}else if(d>21||v>d){t='Venceu';w=2*b;}else if(v===d){t='Empate';w=b;}else{t='Perdeu';}
  s.chips[j]+=w;s.res.push({t,net:w-b});}
 s.phase='result';s.nextAt=Date.now()+8000;s.msg=`Banca fez ${d>21?'estouro ('+d+')':d}.`;}
function bjDeal(s){s.phase='play';for(let j=0;j<s.n;j++)if(s.bets[j])s.hands[j]=[bjDraw(s),bjDraw(s)];s.dealer=[bjDraw(s),bjDraw(s)];for(let j=0;j<s.n;j++)if(s.bets[j]&&bjBJ(s.hands[j]))s.done[j]=true;s.msg='Cartas na mesa!';bjNext(s,0);}
games.blackjack={title:'21 (Blackjack)',min:1,max:7,
 create(n,names){const s={n,names:names||null,chips:Array(n).fill(500),shoe:bjShoe(),round:0,maxR:10,over:null};bjRound(s);return s;},setNames(s,nn){s.names=nn;},
 turn:s=>s.phase==='play'&&s.turn>=0?s.turn:null,over:s=>!!s.over,
 view(s,p){const v={...s};delete v.shoe;v.me=p;if(s.phase==='play')v.dealer=[s.dealer[0],null];v.vals=s.hands.map(bjVal);v.dval=s.phase==='play'?null:bjVal(s.dealer);v.betLeft=s.phase==='bet'?Math.max(0,s.betBy-Date.now()):0;return v;},
 tick(s){const now=Date.now();if(s.over)return false;
  if(s.phase==='bet'&&now>s.betBy){for(let j=0;j<s.n;j++)if(s.bets[j]===0){s.bets[j]=Math.min(10,s.chips[j]);s.chips[j]-=s.bets[j];}bjDeal(s);return true;}
  if(s.phase==='result'&&now>=s.nextAt){if(s.round>=s.maxR||s.chips.every(c=>c<10)){const m=Math.max(...s.chips);s.over=`${nm(s,s.chips.indexOf(m))} venceu com ${m} fichas!`;s.phase='end';}else bjRound(s);return true;}return false;},
 actions:{bet(s,p,[amount]){if(s.over)throw Error('Fim de jogo');if(s.phase!=='bet')throw Error('Apostas encerradas');if(s.bets[p]===null)throw Error('Sem fichas suficientes');if(s.bets[p])throw Error('Aposta já feita');const b=Math.floor(Number(amount));if(!(b>=10&&b<=s.chips[p]))throw Error('Aposta entre 10 e '+s.chips[p]);
   s.bets[p]=b;s.chips[p]-=b;if(s.bets.every(x=>x===null||x>0))bjDeal(s);},
  hit(s,p){if(s.phase!=='play'||s.turn!==p)throw Error('Não é sua vez');const h=s.hands[p];h.push(bjDraw(s));if(bjVal(h)>=21){s.done[p]=true;bjNext(s,p+1);}},
  stand(s,p){if(s.phase!=='play'||s.turn!==p)throw Error('Não é sua vez');s.done[p]=true;bjNext(s,p+1);},
  double(s,p){if(s.phase!=='play'||s.turn!==p)throw Error('Não é sua vez');const h=s.hands[p];if(h.length!==2)throw Error('Só com 2 cartas');if(s.chips[p]<s.bets[p])throw Error('Fichas insuficientes');s.chips[p]-=s.bets[p];s.bets[p]*=2;h.push(bjDraw(s));s.done[p]=true;bjNext(s,p+1);},
  rematch(s){if(!s.over)throw Error('A partida ainda não terminou');Object.assign(s,games.blackjack.create(s.n,s.names));}},
 bot(s,p){if(s.over)return null;if(s.phase==='bet')return s.bets[p]===0?[['bet',[Math.min(s.chips[p],Math.max(10,Math.round(s.chips[p]*.1/10)*10))]]]:null;
  if(s.phase!=='play'||s.turn!==p)return null;const v=bjVal(s.hands[p]),up=bjVal([s.dealer[0]]);
  if(s.hands[p].length===2&&(v===10||v===11)&&up<10&&s.chips[p]>=s.bets[p])return [['double',[]],['hit',[]]];return [[v<12||(v<17&&up>=7)?'hit':'stand',[]]];}};
META.blackjack={id:'blackjack',cat:'Cartas',ic:'♦',title:'21 (Blackjack)',desc:'Contra a banca, de 1 a 7 jogadores. 500 fichas, 10 rodadas. Blackjack paga 3:2, dá para dobrar.',min:1,max:7,def:3,bots:true,sizes:null};

module.exports={games,META,_:{gScore,rvMoves,bjVal}};
