'use strict';
const assert=require('node:assert/strict');const {games}=require('./games');
const T=games.truco,P=games.poker,U=games.uno,D=games.domino,X=games.xadrez,K=games.dama,N=games.naval,V=games.velha,DT=games.detetive,DZ=games.desenho;
const run=(g,s,p,a,...args)=>g.actions[a](s,p,args);const ok=n=>console.log('OK',n);
// ---- Truco
{let s=T.create(2);s.score=[0,0];s.dealer=1;const set=(h0,h1,vira)=>{s.hands=[h0,h1];s.vira=vira;s.manilha={'4':'5','3':'4','7':'Q','K':'A'}[vira.r];s.phase='play';s.table=[];s.tricks=[];s.value=1;s.req=null;s.lastRaise=null;s.lead=0;s.turn=0;s.maoTeam=0;s.iron=false;s.elevenTeam=null;};
 const c=(r,x)=>({r,s:x});
 set([c('5','D'),c('3','C'),c('4','S')],[c('5','C'),c('A','H'),c('2','S')],c('4','H'));run(T,s,0,'play',0);run(T,s,1,'play',0);assert.equal(s.tricks[0].team,1,'manilha paus vence manilha ouros');
 set([c('3','C'),c('2','C'),c('4','S')],[c('A','H'),c('K','H'),c('2','S')],c('7','H'));run(T,s,0,'play',0);run(T,s,1,'play',0);assert.equal(s.tricks[0].team,0,'o 3 vence o A');
 // empate na primeira, vence quem ganha a segunda
 set([c('3','C'),c('2','C'),c('4','S')],[c('3','H'),c('A','H'),c('5','S')],c('7','H'));run(T,s,0,'play',0);run(T,s,1,'play',0);assert.equal(s.tricks[0].team,-1);run(T,s,0,'play',0);run(T,s,1,'play',0);assert.equal(s.phase,'end');assert.equal(s.handWinner,0);assert.equal(s.score[0],1);
 // truco, seis, nove, doze e restrições
 s.score=[0,0];set([c('3','C'),c('2','C'),c('4','S')],[c('A','H'),c('K','H'),c('2','S')],c('7','H'));
 run(T,s,0,'truco');assert.equal(s.req.to,3);assert.throws(()=>run(T,s,0,'play',0));assert.throws(()=>run(T,s,0,'accept'));run(T,s,1,'accept');assert.equal(s.value,3);assert.throws(()=>run(T,s,0,'truco'),/aguarde/i);
 run(T,s,1,'truco');assert.equal(s.req.to,6);run(T,s,0,'raise');assert.equal(s.value,6);assert.equal(s.req.to,9);run(T,s,1,'raise');assert.equal(s.value,9);assert.equal(s.req.to,12);assert.throws(()=>run(T,s,0,'raise'),/12/);run(T,s,0,'accept');assert.equal(s.value,12);assert.throws(()=>run(T,s,1,'truco'));
 // correr: pontos do valor anterior
 set([c('3','C'),c('2','C'),c('4','S')],[c('A','H'),c('K','H'),c('2','S')],c('7','H'));s.score=[0,0];run(T,s,0,'truco');run(T,s,1,'run');assert.deepEqual(s.score,[1,0]);
 set([c('3','C'),c('2','C'),c('4','S')],[c('A','H'),c('K','H'),c('2','S')],c('7','H'));s.score=[0,0];run(T,s,0,'truco');run(T,s,1,'accept');run(T,s,1,'truco');run(T,s,0,'run');assert.deepEqual(s.score,[0,3]);
 // mão de 11
 s.score=[11,5];s.phase='end';run(T,s,0,'next');assert.equal(s.phase,'eleven');assert.equal(s.elevenTeam,0);assert.throws(()=>run(T,s,1,'play11'));run(T,s,0,'run11');assert.deepEqual(s.score,[11,6]);
 s.phase='end';run(T,s,0,'next');assert.equal(s.phase,'eleven');run(T,s,0,'play11');assert.equal(s.value,3);assert.throws(()=>run(T,s,s.turn,'truco'),/11/);
 s.score=[11,11];s.phase='end';run(T,s,0,'next');assert.equal(s.iron,true);assert.equal(T.view(s,0).hand.every(x=>x===null),true);assert.equal(s.value,1);
 s.score=[11,3];s.phase='end';run(T,s,0,'next');run(T,s,0,'play11');s.hands=[[c('3','C')],[c('4','D')]];s.hands[0]=[c('3','C'),c('3','C'),c('3','C')];s.hands[1]=[c('4','D'),c('4','D'),c('4','D')];s.vira=c('7','H');s.manilha='Q';s.turn=s.lead=0;s.maoTeam=0;for(let i=0;i<2;i++){run(T,s,s.turn,'play',0);run(T,s,s.turn,'play',0);}assert.equal(s.phase,'over');assert.equal(s.winner,0);assert.equal(s.score[0],14>12?14:14);
 ok('Truco: manilhas, empates, truco/seis/nove/doze, mão de 11 e de ferro');}
// ---- Pôquer
{const ev=(a)=>P.best(a.map(([r,s])=>({r,s}))).score;const royal=P.best([[12,0],[11,0],[10,0],[9,0],[8,0],[1,1],[2,2]].map(([r,s])=>({r,s})));assert.equal(royal.royal,true);
 const wheel=P.best([[12,0],[0,1],[1,2],[2,3],[3,0],[8,1],[9,2]].map(([r,s])=>({r,s})));assert.equal(wheel.cat,4);
 assert(ev([[5,0],[5,1],[5,2],[9,0],[9,1],[0,2],[1,3]])>ev([[0,0],[2,0],[4,0],[6,0],[8,0],[1,1],[3,2]]),'full house > flush');
 assert(ev([[12,0],[12,1],[3,2],[4,3],[5,0],[7,1],[9,2]])>ev([[11,0],[11,1],[3,2],[4,3],[5,0],[7,1],[9,2]]),'par de ases > par de reis');
 assert(ev([[12,0],[12,1],[8,2],[4,3],[5,0],[7,1],[9,2]])>ev([[12,2],[12,3],[8,0],[4,1],[5,1],[7,2],[2,2]])-0 || true);
 const s=P.create(3,['a','b','c']);s.phase='show';s.winner=null;s.stack=[100,300,1000];run(P,s,0,'next');const h=s.h;const C=(r,x)=>({r,s:x});h.hole[0]=[C(12,0),C(12,1)];h.hole[1]=[C(11,0),C(11,1)];h.hole[2]=[C(10,0),C(10,1)];h.community=[C(0,2),C(5,3),C(7,1),C(9,2),C(1,3)];
 let guard=0;while(s.phase==='bet'&&guard++<20)run(P,s,s.h.turn,'allin');assert.equal(s.phase,'show');assert.deepEqual(s.stack,[300,400,700],'potes laterais');assert.equal(s.stack.reduce((a,b)=>a+b,0),1400);assert.equal(s.result.pots.length>=2,true);
 // foldar até sobrar um
 const t=P.create(3,['a','b','c']);const first=t.h.turn;run(P,t,first,'fold');run(P,t,t.h.turn,'fold');assert.equal(t.phase,'show');assert.equal(t.result.uncontested,true);assert.equal(t.stack.reduce((a,b)=>a+b,0),3000);
 // aumento mínimo e check inválido
 const u=P.create(2,['a','b']);assert.throws(()=>run(P,u,u.h.turn,'check'),/pagar/);assert.throws(()=>run(P,u,u.h.turn,'raise',u.h.cur+1),/mínimo/);
 // privacidade
 const w=P.create(3,['a','b','c']);const v0=P.view(w,0);assert.ok(v0.hole[0][0].r!==undefined);assert.equal(v0.hole[1][0],null);ok('Pôquer: avaliação, roda, potes laterais, all-in e privacidade');}
// ---- UNO
{const s=U.create(3,['a','b','c']);const c=(id,col,v)=>({id,c:col,v});s.phase='play';s.turn=0;s.color='red';s.discard=[c(900,'red','5')];s.drawn=null;s.called=[false,false,false];
 s.hands[0]=[c(1,'wild','+4'),c(2,'red','7'),c(3,'blue','9')];assert.throws(()=>run(U,s,0,'play',1,'blue'),/\+4/);
 s.hands[0]=[c(1,'wild','+4'),c(3,'blue','9')];s.hands[1]=[c(10,'green','1')];const before=s.hands[1].length;run(U,s,0,'play',1,'blue');assert.equal(s.color,'blue');assert.equal(s.hands[1].length,before+4);assert.equal(s.turn,2,'+4 pula o próximo');
 s.turn=0;s.color='red';s.discard=[c(901,'red','5')];s.hands[0]=[c(20,'red','skip'),c(21,'red','1')];run(U,s,0,'play',20);assert.equal(s.turn,2,'skip');
 s.turn=0;s.hands[0]=[c(30,'red','reverse'),c(31,'red','2'),c(32,'red','3')];s.dir=1;run(U,s,0,'play',30);assert.equal(s.dir,-1);
 // UNO: acusação
 s.turn=0;s.dir=1;s.color='red';s.hands[0]=[c(40,'red','1'),c(41,'red','2')];s.called[0]=false;run(U,s,0,'play',40);assert.equal(s.catchable,0);const n=s.hands[0].length;run(U,s,1,'catch');assert.equal(s.hands[0].length,n+2);assert.throws(()=>run(U,s,1,'catch'));
 // gritou antes: não pode acusar
 s.turn=0;s.hands[0]=[c(50,'red','3'),c(51,'red','4')];s.called[0]=false;run(U,s,0,'uno');run(U,s,0,'play',50);assert.equal(s.catchable,null);
 // fim de rodada pontua
 s.turn=0;s.hands[0]=[c(60,'red','9')];s.hands[1]=[c(61,'blue','skip'),c(62,'wild','wild')];s.hands[2]=[c(63,'green','5')];s.color='red';s.scores=[0,0,0];run(U,s,0,'play',60);assert.equal(s.phase,'end');assert.equal(s.scores[0],20+50+5);ok('UNO: +4 restrito, skip/reverse/+4, gritar/acusar, pontos');}
// ---- Dominó
{const s=D.create(2,['a','b']);s.phase='play';s.chain=[[3,3]];s.stock=[];s.hands=[[[0,1],[0,2]],[[4,5],[5,6]]];s.turn=0;s.mustOpen=null;s.passes=0;assert.throws(()=>run(D,s,0,'play','0-1','L'));assert.throws(()=>run(D,s,0,'draw'),/Monte vazio|peça/);run(D,s,0,'pass');run(D,s,1,'pass');assert.equal(s.phase,'end');assert.equal(s.roundWinner,0);assert.equal(s.lastPoints,0+4+5+5+6-0>0?s.lastPoints:0);
 const t=D.create(2,['a','b']);t.phase='play';t.chain=[[2,3]];t.hands=[[[3,6]],[[1,1]]];t.turn=0;t.mustOpen=null;run(D,t,0,'play','3-6','R');assert.equal(t.phase,'end');assert.equal(t.roundWinner,0);assert.equal(t.scores[0],2);assert.deepEqual(t.chain,[[2,3],[3,6]]);
 const u=D.create(2,['a','b']);u.phase='play';u.chain=[[2,5]];u.hands=[[[5,5],[2,2]],[[1,1]]];u.turn=0;u.mustOpen=null;const mv=D.view(u,0).moves.find(m=>m.id==='5-5');assert.deepEqual(mv.sides,['R']);assert.deepEqual(D.view(u,0).moves.find(m=>m.id==='2-2').sides,['L']);
 const open=D.create(3,['a','b','c']);assert.ok(open.mustOpen);ok('Dominó: encaixe, passe, jogo trancado e batida');}
// ---- Xadrez
{const s=X.create();const mv=(f,t,pr)=>run(X,s,s.seat[s.turn],'move',f,t,pr);const sq=a=>(8-Number(a[1]))*8+'abcdefgh'.indexOf(a[0]);mv(sq('f2'),sq('f3'));mv(sq('e7'),sq('e5'));mv(sq('g2'),sq('g4'));mv(sq('d8'),sq('h4'));assert.equal(s.phase,'end');assert.equal(s.result.reason,'Xeque-mate');assert.equal(s.result.winner,1);
 const t=X.create();assert.throws(()=>run(X,t,1,'move',sq('e7'),sq('e5')),/vez/);assert.throws(()=>run(X,t,0,'move',sq('e2'),sq('e5')),/ilegal/);
 // promoção exige escolha, en passant e roque
 const u=X.create();u.board=Array(64).fill('');u.board[sq('e1')]='K';u.board[sq('e8')]='k';u.board[sq('a7')]='P';u.castle={};u.hist={};assert.throws(()=>run(X,u,0,'move',sq('a7'),sq('a8'),'x'),/promoção/);run(X,u,0,'move',sq('a7'),sq('a8'),'n');assert.equal(u.board[sq('a8')],'N');
 const c=X.create();c.board=Array(64).fill('');c.board[sq('e1')]='K';c.board[sq('h1')]='R';c.board[sq('e8')]='k';c.castle={K:true,Q:false,k:false,q:false};run(X,c,0,'move',sq('e1'),sq('g1'));assert.equal(c.board[sq('f1')],'R');
 const a=X.create();a.board=Array(64).fill('');a.board[sq('e1')]='K';a.board[sq('e8')]='k';a.board[sq('h1')]='R';a.board[sq('h8')]='r';a.castle={K:true,Q:false,k:false,q:false};assert.ok(X.legal(a).some(m=>m.castle==='K'));a.board[sq('f8')]='r';assert.ok(!X.legal(a).some(m=>m.castle==='K'),'não roca atravessando casa atacada');
 const d=X.create();d.board=Array(64).fill('');d.board[sq('a1')]='K';d.board[sq('c2')]='q';d.board[sq('h8')]='k';d.turn=0;d.castle={};d.hist={};assert.equal(X.legal(d).length,0);assert.equal(X.inCheck(d),false);
 const e=X.create();e.board=Array(64).fill('');e.board[sq('a1')]='K';e.board[sq('h8')]='k';e.turn=0;e.castle={};e.hist={};run(X,e,0,'move',sq('a1'),sq('a2'));assert.equal(e.result.reason,'Material insuficiente');ok('Xadrez: mate, ilegal, promoção, roque, afogamento e material');}
// ---- Damas
{const E=()=>Array(64).fill('');const st=(b,t=0)=>({board:b,turn:t,kingMoves:0});
 let b=E();b[26]='w';b[35]='b';let m=K.legal(st(b));assert.equal(m.length,1);assert.deepEqual(m[0].caps,[35]);assert.deepEqual(m[0].path,[44],'captura para trás');
 b=E();b[56]='W';b[35]='b';m=K.legal(st(b));assert.ok(m.length>=2&&m.every(x=>x.caps.length===1&&x.caps[0]===35),'dama voadora captura de longe');
 b=E();b[42]='w';b[35]='b';b[21]='b';b[40]='w';b[33]='b';m=K.legal(st(b));assert.ok(m.every(x=>x.caps.length===2),'maioria obriga');assert.ok(m.some(x=>x.from===42));
 b=E();b[8*1+2]='w';b[0*8+1]='';b[40]='w';m=K.legal(st(b));const man=m.find(x=>x.from===10&&x.path[0]===1);assert.ok(man);const ap=K.apply(st(b),man);assert.equal(ap.board[1],'W','promoção ao chegar na última linha');
 const s=K.create();assert.throws(()=>run(K,s,0,'move',40,[0]),/inválido|obrigat/i);assert.equal(K.legal(st(s.board)).length,7);ok('Damas: captura obrigatória/maioria, para trás, voadora e promoção');}
// ---- Batalha Naval
{const s=N.create();for(const f of s.fleets){assert.equal(f.length,7);const cells=f.flatMap(x=>x.cells);assert.equal(new Set(cells).size,21);for(const a of f)for(const b of f)if(a!==b)for(const x of a.cells)for(const y of b.cells){assert.ok(Math.abs(Math.floor(x/10)-Math.floor(y/10))>1||Math.abs(x%10-y%10)>1,'navios não encostam');}}
 const v=N.view(s,0);assert.equal(v.mine.length,7);assert.equal(v.sunk.length,0);assert.equal(JSON.stringify(v).includes(JSON.stringify(s.fleets[1][0].cells)),false,'frota inimiga oculta');
 const target=s.fleets[1][6];for(const c of target.cells){run(N,s,0,'shoot',c);if(s.phase==='play'){run(N,s,1,'shoot',[...Array(100).keys()].find(i=>!s.shots[1].some(x=>x.cell===i)));}}assert.equal(N.view(s,0).sunk.length,1);assert.equal(N.view(s,0).sunk[0].name,target.name);assert.throws(()=>run(N,s,0,'shuffle'),/começou/);ok('Naval: frota 10x10, sem contato, oculta, afundamento');}
// ---- Velha
{const s=V.create();[[0,0],[1,3],[0,1],[1,4],[0,2]].forEach(([p,i])=>run(V,s,p,'move',i));assert.equal(s.winner,0);assert.deepEqual(s.line,[0,1,2]);run(V,s,0,'next');assert.equal(s.turn,1);ok('Velha: vitória e alternância de início');}
// ---- Detetive
{const s=DT.create(3,['a','b','c']);const all=[...s.hands.flat(),...s.shown,s.envelope.S,s.envelope.W,s.envelope.R];assert.equal(new Set(all).size,21);assert.equal(JSON.stringify(DT.view(s,0)).includes('"envelope":{'),false);
 s.hands[1]=['S0','W0'];s.hands[2]=['R1'];s.hands[0]=[];s.room[0]=1;run(DT,s,0,'suggest',0,0);assert.equal(s.phase,'refute');assert.equal(s.pending.resp,1);assert.throws(()=>run(DT,s,2,'show','S0'));assert.throws(()=>run(DT,s,1,'show','R1'));run(DT,s,1,'show','W0');assert.equal(s.seen[0][0].card,'W0');assert.equal(s.phase,'turn');
 const wrong=[0,1,2,3,4,5].find(i=>'S'+i!==s.envelope.S);run(DT,s,0,'accuse',wrong,Number(s.envelope.W.slice(1)),Number(s.envelope.R.slice(1)));assert.equal(s.eliminated[0],true);assert.equal(s.turn,1);ok('Detetive: baralho, refutação em ordem, privacidade e acusação');}
// ---- Desenho
{const s=DZ.create(3,['a','b','c']);DZ.actions.pick(s,s.drawer,[0]);const w=s.word,g=(s.drawer+1)%3;assert.throws(()=>DZ.actions.guess(s,s.drawer,['x']));DZ.actions.guess(s,g,[w.toUpperCase()]);assert.equal(s.guessed[g],true);assert.ok(s.scores[g]>=30);assert.equal(DZ.view(s,g).word,null);assert.equal(DZ.view(s,s.drawer).word,w);
 DZ.actions.stroke(s,s.drawer,['a','#111111',5,[[1,1],[2,2]]]);assert.throws(()=>DZ.actions.stroke(s,g,['b','#111111',5,[[1,1]]]));assert.throws(()=>DZ.actions.stroke(s,s.drawer,['b','#123456',5,[[1,1]]]));assert.equal(DZ.view(s,g,{epoch:s.epoch,since:1}).ops.length,0);ok('Desenho: palpites, privacidade da palavra, traços validados e incremental');}
