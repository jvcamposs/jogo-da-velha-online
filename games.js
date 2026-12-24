'use strict';
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const bingo=require('./bingo'),buraco=require('./buraco'),ludo=require('./ludo'),sinuca=require('./sinuca'),stop=require('./stop'),tycoon=require('./tycoon');
const int=(v,m='Parâmetro inválido')=>{const n=Number(v);if(!Number.isInteger(n))throw Error(m);return n;};
const STOPL='ABCDEFGIJLMOPRSTUV';const pickL=prev=>{let l;do{l=STOPL[rnd(STOPL.length)];}while(l===prev);return l;};
const games={};
games.bingo={title:'Bingo',min:2,max:30,create:n=>({...bingo.game(n),n}),turn:()=>null,over:s=>s.winner!==null,
 view:(s,p)=>({drawn:s.drawn,card:s.cards[p],marks:s.marks[p],winner:s.winner,n:s.n}),
 actions:{draw(s,p){if(p!==0)throw Error('Apenas o anfitrião sorteia');if(s.winner!==null)throw Error('Partida encerrada');return bingo.draw(s);},mark(s,p,[v]){if(s.winner!==null)throw Error('Partida encerrada');return bingo.mark(s,p,int(v));},claim(s,p){if(s.winner!==null)throw Error('Partida encerrada');if(!bingo.winner(s,p))throw Error('Ainda não há linha, coluna ou diagonal completa marcada');},
  rematch(s,p){if(p!==0)throw Error('Apenas o anfitrião inicia nova partida');if(s.winner===null)throw Error('A partida ainda não terminou');Object.assign(s,{...bingo.game(s.n),n:s.n});}},
 bot(s,p){if(s.winner!==null)return null;const m=new Set(s.marks[p]);const pend=s.drawn.filter(v=>s.cards[p].flat().includes(v)&&!m.has(v));if(pend.length)return [['mark',[pend[0]]]];if(bingo.hasLine(s,p))return [['claim',[]]];return null;}};
games.buraco={title:'Buraco',min:4,max:4,create:()=>buraco.create(),turn:s=>s.finished?null:s.turn,over:s=>s.finished,
 view:(s,p)=>({hand:s.hands[p],counts:s.hands.map(h=>h.length),stock:s.stock.length,dead:s.dead.map(d=>d.length),discard:s.discard,melds:s.melds,deadTaken:s.deadTaken,turn:s.turn,phase:s.phase,finished:s.finished,finisher:s.finisher,score:s.score,last:s.last}),
 actions:{draw:(s,p,[f])=>buraco.draw(s,p,f==='discard'?'discard':'stock'),meld:(s,p,[ids])=>buraco.meld(s,p,ids),extend:(s,p,[i,ids])=>buraco.extend(s,p,int(i),ids),discard:(s,p,[id])=>buraco.discard(s,p,String(id)),rematch(s){if(!s.finished)throw Error('A partida ainda não terminou');Object.assign(s,buraco.create());}},
 bot(s,p){if(s.finished||s.turn!==p)return null;if(s.phase==='draw')return [['draw',['stock']],['draw',['discard']]];const hand=s.hands[p],t=p%2,out=[];
  s.melds[t].forEach((m,i)=>hand.forEach(c=>{if(buraco.runInfo([...m,c]))out.push(['extend',[i,[c.id]]]);}));
  for(const suit of 'CDHS'){const cs=hand.filter(c=>c.suit===suit).sort((a,b)=>a.rank-b.rank);let run=[];const flush=()=>{if(run.length>=3)out.push(['meld',[run.map(c=>c.id)]]);run=[];};for(const c of cs){if(run.length&&c.rank===run.at(-1).rank+1)run.push(c);else{flush();run=[c];}}flush();}
  const o2=c=>s.melds[t].some(m=>buraco.runInfo([...m,c]));const util=c=>{let u=0;for(const o of hand)if(o!==c&&o.suit===c.suit){const d=Math.abs(o.rank-c.rank);if(d===1)u+=3;else if(d===2)u+=1;}if(o2(c))u+=5;if(c.rank===2)u+=4;return u;};
  [...hand].sort((a,b)=>util(a)-util(b)).forEach(c=>out.push(['discard',[c.id]]));return out;}};
games.ludo={title:'Ludo',min:2,max:4,create:n=>ludo.create(n),turn:s=>s.winner!==null?null:s.turn,over:s=>s.winner!==null,
 view:(s,p)=>({...s,legal:s.dice!==null&&s.turn===p?ludo.legal(s,p,s.dice):[]}),
 actions:{roll(s,p){if(p!==s.turn)throw Error('Não é sua vez');return ludo.roll(s);},move:(s,p,[k])=>ludo.move(s,p,int(k)),rematch(s){if(s.winner===null)throw Error('A partida ainda não terminou');Object.assign(s,ludo.create(s.pieces.length));}},
 bot(s,p){if(s.winner!==null||s.turn!==p)return null;if(s.dice===null)return [['roll',[]]];const o=ludo.legal(s,p,s.dice);const sc=k=>{const pos=s.pieces[p][k],nx=pos===-1?0:pos+s.dice;let v=nx;if(nx===ludo.FINISH)v+=100;if(pos===-1)v+=40;if(nx<ludo.TRACK&&!ludo.SAFE.has(ludo.abs(p,nx))){for(let e=0;e<s.pieces.length;e++)if(e!==p)for(const ep of s.pieces[e])if(ep>=0&&ep<ludo.TRACK&&ludo.abs(e,ep)===ludo.abs(p,nx))v+=80;}if(ludo.SAFE.has(ludo.abs(p,nx)))v+=8;return v+Math.random();};return o.sort((a,b)=>sc(b)-sc(a)).map(k=>['move',[k]]);}};
games.tycoon={title:'Tycoon',min:2,max:6,create:n=>tycoon.create(n),turn:s=>s.winner!==null?null:s.auction?null:s.turn,over:s=>s.winner!==null,
 view:(s,p)=>({...s,rents:s.board.map(t=>tycoon.rent(s,t)),worth:s.cash.map((_,i)=>Math.round(tycoon.worth(s,i)))}),
 actions:{roll:(s,p)=>tycoon.roll(s,p),bail:(s,p)=>tycoon.bail(s,p),buy:(s,p)=>tycoon.buy(s,p),decline:(s,p)=>tycoon.decline(s,p),bid:(s,p,[v])=>tycoon.bid(s,p,v),pass:(s,p)=>tycoon.pass(s,p),build:(s,p,[id])=>tycoon.build(s,p,int(id)),sell:(s,p,[id])=>tycoon.sell(s,p,int(id)),mortgage:(s,p,[id])=>tycoon.mortgage(s,p,int(id)),redeem:(s,p,[id])=>tycoon.redeem(s,p,int(id)),offer:(s,p,[to,id,price])=>tycoon.offer(s,p,to,id,price),accept:(s,p,[n])=>tycoon.answer(s,p,n,true),reject:(s,p,[n])=>tycoon.answer(s,p,n,false),rematch(s){if(s.winner===null)throw Error('A partida ainda não terminou');Object.assign(s,tycoon.create(s.cash.length));}},
 bot(s,p){if(s.winner!==null||!s.active[p])return null;const out=[];for(const o of s.offers)if(o.to===p){const t=s.board[o.id];out.push([o.price<=t.price*.9&&s.cash[p]>o.price+200?'accept':'reject',[o.n]]);}
  if(s.auction){const a=s.auction;if(!a.passed.includes(p)&&a.leader!==p){const t=s.board[a.tile],mx=Math.min(s.cash[p]-100,t.price*1.05);out.push(a.high+10<=mx?['bid',[a.high+10]]:['pass',[]]);}return out.length?out:null;}
  if(s.turn!==p)return out.length?out:null;
  if(s.pending!==null){const t=s.board[s.pending];out.push([s.cash[p]>=t.price+120?'buy':'decline',[]],['decline',[]]);return out;}
  if(s.jail[p]&&s.cash[p]>400)out.push(['bail',[]]);if(s.cash[p]>650)for(const t of s.board)if(t.owner===p&&t.type==='prop')out.push(['build',[t.id]]);for(const t of s.board)if(t.owner===p&&t.mortgaged&&s.cash[p]>t.price)out.push(['redeem',[t.id]]);out.push(['roll',[]]);return out;}};
games.sinuca={title:'Sinuca 8-Ball',min:2,max:2,create:()=>sinuca.create(),turn:s=>s.winner!==null?null:s.turn,over:s=>s.winner!==null,
 view:s=>({balls:s.balls.map(b=>({id:b.id,x:b.x,y:b.y,pocketed:b.pocketed})),turn:s.turn,groups:s.groups,winner:s.winner,ballInHand:s.ballInHand||s.balls[0].pocketed,last:s.last,lastShot:s.lastShot||null,W:sinuca.W,H:sinuca.H,R:sinuca.R}),
 actions:{shoot(s,p,[angle,power]){if(p!==s.turn)throw Error('Não é sua vez');angle=Number(angle);power=Math.max(.05,Math.min(1,Number(power)));if(!Number.isFinite(angle))throw Error('Ângulo inválido');sinuca.shoot(s,angle,power);s.ballInHand=false;
   const frames=[];const snap=()=>frames.push(s.balls.map(b=>b.pocketed?0:[Math.round(b.x*1000),Math.round(b.y*1000)]));snap();let n=0;while(sinuca.moving(s)&&n<120*25){sinuca.step(s);n++;if(n%4===0)snap();}s.balls.forEach(b=>{b.vx=b.vy=0;});snap();const r=sinuca.finishShot(s);s.lastShot={id:(s.lastShot?s.lastShot.id:0)+1,by:p,frames};return r;},
  place(s,p,[x,y]){if(p!==s.turn)throw Error('Não é sua vez');sinuca.placeCue(s,Number(x),Number(y));},rematch(s){if(s.winner===null)throw Error('A partida ainda não terminou');const id=s.lastShot?s.lastShot.id:0;Object.assign(s,sinuca.create(),{lastShot:{id:id+1,by:0,frames:[]}});}},
 bot(s,p){if(s.winner!==null||s.turn!==p)return null;const c=s.balls[0];if(c.pocketed||s.ballInHand)return [['place',[.55,.63]],['place',[.5,.4]],['place',[.6,.9]],['place',[.4,.3]],['place',[.7,.5]]];const g=s.groups[p];const left=s.balls.filter(b=>b.id&&!b.pocketed);const mine=left.filter(b=>b.id!==8&&(g===null||sinuca.type(b.id)===g));const tg=mine.length?mine:left.filter(b=>b.id===8);if(!tg.length)return null;tg.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));const t=tg[0],out=[];for(let i=0;i<4;i++)out.push(['shoot',[Math.atan2(t.y-c.y,t.x-c.x)+(Math.random()-.5)*.07,.45+Math.random()*.45]]);return out;}};
games.stop={title:'Stop',min:2,max:12,create:n=>({n,letter:pickL(),round:1,phase:'answering',answers:Array(n).fill(null),deadline:null,t0:Date.now(),detail:null,scores:Array(n).fill(0),history:[]}),turn:()=>null,over:()=>false,
 tick(s){if(s.phase==='answering'&&s.deadline&&Date.now()>s.deadline+4000){close(s);return true;}return false;},
 view(s,p){const v={letter:s.letter,round:s.round,phase:s.phase,categories:stop.CATEGORIES,submitted:s.answers.map(a=>a!==null),mine:s.answers[p],remaining:s.deadline?Math.max(0,s.deadline-Date.now()):null,scores:s.scores,history:s.history.slice(-5)};if(s.phase==='review'){const pts=stop.points(s.detail);v.detail=s.detail;v.roundPoints=pts.pts;v.per=pts.per;}return v;},
 actions:{submit(s,p,[ans]){if(s.phase!=='answering')throw Error('A rodada está em revisão');if(s.answers[p]!==null)throw Error('Você já enviou');if(!Array.isArray(ans)||ans.length!==5)throw Error('Envie as 5 categorias');s.answers[p]=ans.map(x=>String(x||'').slice(0,40));if(!s.deadline)s.deadline=Date.now()+15000;if(s.answers.every(a=>a!==null))close(s);},
  approve(s,p,[i,j]){review(s,p,i,j,'approved');},reject(s,p,[i,j]){review(s,p,i,j,'rejected');},
  next(s,p){if(p!==0)throw Error('Apenas o anfitrião avança a rodada');if(s.phase!=='review')throw Error('A rodada ainda não terminou');const det=s.detail.map(r=>r.map(e=>e.status==='pending'?{...e,status:'rejected'}:e));const pts=stop.points(det).pts;pts.forEach((v,i)=>s.scores[i]+=v);s.history.push({round:s.round,letter:s.letter,points:pts});Object.assign(s,{letter:pickL(s.letter),round:s.round+1,phase:'answering',answers:Array(s.n).fill(null),deadline:null,t0:Date.now(),detail:null});}},
 bot(s,p){if(s.phase!=='answering'||s.answers[p]!==null)return null;if(!s.deadline&&Date.now()-s.t0<20000+(p*3700)%15000)return null;const L=stop.normalize(s.letter);const ans=stop.CATEGORIES.map(c=>{const pool=stop.dictionaries[c].filter(w=>stop.normalize(w).startsWith(L));return pool.length&&Math.random()<.85?pool[rnd(pool.length)]:'';});return [['submit',[ans]]];}};
function close(s){s.detail=stop.detail(s.letter,s.answers);s.phase='review';s.deadline=null;}
function review(s,p,i,j,st){if(p!==0)throw Error('Apenas o anfitrião valida respostas');if(s.phase!=='review')throw Error('Nada para validar');const e=s.detail[int(i)]&&s.detail[int(i)][int(j)];if(!e||!['pending','approved','rejected'].includes(e.status))throw Error('Resposta não validável');e.status=st;}
for(const k of ['cubo','velha','naval','truco','poker','uno','domino','xadrez','dama','detetive','desenho'])games[k]=require('./'+k);
const META={
 truco:{cat:'Cartas',ic:'♣',desc:'Truco Paulista: vira, manilhas, truco/seis/nove/doze e mão de 11. 1×1 ou 2×2.',def:4},
 poker:{cat:'Cartas',ic:'♠',desc:'Texas Hold\'em com 1.000 fichas, blinds, all-in e potes laterais.',def:6},
 uno:{cat:'Cartas',ic:'U',desc:'Cartas especiais, grito de UNO, acusação e placar até 500 pontos.',def:4},
 buraco:{cat:'Cartas',ic:'♥',desc:'Duplas, dois baralhos, morto, canastras limpas e sujas e batida.'},
 xadrez:{cat:'Tabuleiro',ic:'♞',desc:'Regras completas: roque, en passant, promoção, xeque-mate e empates.'},
 dama:{cat:'Tabuleiro',ic:'⛀',desc:'Damas brasileiras: captura obrigatória pela maioria, damas voadoras.'},
 ludo:{cat:'Tabuleiro',ic:'⚄',desc:'Casas seguras, capturas, jogada extra e chegada exata.',def:4},
 tycoon:{cat:'Tabuleiro',ic:'$',desc:'Imóveis, construções, leilões, hipotecas, Detenção e negociações.',def:4},
 domino:{cat:'Tabuleiro',ic:'▥',desc:'Duplo-seis com batida, jogo trancado e pontuação até 100.',def:4},
 velha:{cat:'Tabuleiro',ic:'✕',desc:'O clássico, com placar de rodadas.'},
 cubo:{cat:'Estratégia',ic:'▦',desc:'Cubo 3D com giros animados. Sala individual ou corrida de até 10 jogadores: mesmo embaralhamento, 3 minutos para resolver.',def:1},
 naval:{cat:'Estratégia',ic:'⚓',desc:'Mapa 10×10, 7 navios, radar e frota reposicionável antes do início.'},
 detetive:{cat:'Estratégia',ic:'?',desc:'Dedução: cartas, sugestões, refutações e acusação final.',def:4},
 stop:{cat:'Festa',ic:'✎',desc:'Letra sorteada, 5 categorias, contagem regressiva e revisão.',def:4},
 bingo:{cat:'Festa',ic:'B',desc:'Cartelas de 25 números, sorteio e conferência de linhas.',def:4},
 desenho:{cat:'Festa',ic:'✐',desc:'Desenho ao vivo, dicas, chat e pontuação por velocidade.',def:4},
 sinuca:{cat:'Esporte',ic:'8',desc:'Física de bolas, mira e força, faltas, bola na mão e bola 8.'}};
for(const k of Object.keys(META)){const g=games[k];Object.assign(META[k],{id:k,title:g.title,min:g.min,max:g.max,bots:typeof g.bot==='function',sizes:g.sizes||null});}
// Jogo individual (página própria, fichas virtuais locais)
META.bruxas={id:'bruxas',cat:'Cassino',ic:'🎃',title:'Noite das Bruxas',desc:'Caça-níquel com 25 linhas, 3 acumulados, roleta e 3 minijogos de bônus. 1.000 fichas virtuais. Individual.',solo:true,href:'/bruxas.html',min:1,max:1,bots:false,sizes:null};
META.pinball={id:'pinball',cat:'Arcade',ic:'◉',title:'Pinball',desc:'Três mesas — Meia-Noite, Vulcão e Galáxia Neon — com bumpers, alvos, multiplicador, multibola, sons e música. Individual.',solo:true,href:'/pinball.html',min:1,max:1,bots:false,sizes:null};
module.exports={games,META};
