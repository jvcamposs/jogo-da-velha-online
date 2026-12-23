'use strict';
const assert=require('node:assert/strict');const B=require('./buraco'),T=require('./tycoon'),L=require('./ludo'),S=require('./sinuca'),St=require('./stop'),Bi=require('./bingo');
const c=(suit,rank,i=0)=>({id:`t${i}-${suit}${rank}`,suit,rank});
// Buraco
let s=B.create();s.phase='play';s.hands[0]=[c('H',5)];B.discard(s,0,s.hands[0][0].id);assert.equal(s.deadTaken[0],true);assert.equal(s.hands[0].length,11);assert.equal(s.turn,1);
s=B.create();s.phase='play';s.deadTaken[0]=true;s.hands[0]=[c('S',9)];assert.throws(()=>B.discard(s,0,s.hands[0][0].id),/canastra/);
s.melds[0]=[[3,4,5,6,7,8,9].map((r,i)=>c('H',r,i))];B.discard(s,0,s.hands[0][0].id);assert.equal(s.finished,true);assert.equal(s.finisher,0);assert(s.score[0]>s.score[1]);
assert.deepEqual(B.runInfo([c('H',1),c('H',2),c('H',3)]),{clean:true,canastra:false});assert.deepEqual(B.runInfo([c('H',12),c('H',13),c('H',1)]),{clean:true,canastra:false});assert.deepEqual(B.runInfo([c('H',4),c('S',2),c('H',6)]),{clean:false,canastra:false});assert.equal(B.runInfo([c('H',4),c('S',2),c('C',2),c('H',7)]),null);assert.equal(B.runInfo([c('H',4),c('S',5),c('H',6)]),null);
s=B.create();s.phase='play';s.deadTaken[0]=true;s.hands[0]=[c('H',3),c('H',4),c('H',5),c('S',9)];assert.throws(()=>B.meld(s,0,s.hands[0].slice(0,3).map(x=>x.id)),/sem ter canastra|uma carta/);
console.log('OK Buraco: morto, batida, curingas, bloqueio sem canastra');
// Tycoon
let t=T.create(2);t.turn=0;T.roll(t,0,3,3);assert.equal(t.pending,6);T.decline(t,0);T.pass(t,0);T.pass(t,1);assert.equal(t.turn,0,'dados iguais repetem');
t=T.create(2);t.doubles=2;T.roll(t,0,3,3);assert.equal(t.pos[0],10);assert.equal(t.jail[0],3);assert.equal(t.turn,1);
t=T.create(2);t.board[1].owner=1;t.board[3].owner=1;assert.equal(T.rent(t,t.board[1]),12);t.cash[0]=5;t.board[39].owner=0;t.board[39].mortgaged=true;T.roll(t,0,0,1);assert.equal(t.active[0],false);assert.equal(t.winner,1);assert.equal(t.board[39].owner,1);
t=T.create(2);t.limit=2;t.round=2;t.cash=[500,900];t.turn=1;T.roll(t,1,2,1);assert.equal(t.pending,3);T.decline(t,1);T.pass(t,0);T.pass(t,1);assert.ok(t.winner===1&&t.byLimit,'limite de rodadas: vence o maior patrimônio');
console.log('OK Tycoon: dados iguais, Detenção, aluguel, falência, limite de rodadas');
// Ludo
let l=L.create(2);l.pieces[0][0]=2;l.pieces[1][0]=44;l.dice=3;L.move(l,0,0);assert.equal(l.pieces[1][0],-1);assert.equal(l.turn,0);
l=L.create(2);l.pieces[0][0]=5;l.pieces[1][0]=(8-13+52)%52;l.dice=3;L.move(l,0,0);assert.equal(l.pieces[0][0],8);assert.notEqual(l.pieces[1][0],-1,'casa segura não captura');
l=L.create(2);assert.deepEqual(L.roll(l,3),[]);assert.equal(l.turn,1);assert.deepEqual(L.roll(l,6),[0,1,2,3]);
console.log('OK Ludo: captura, casa segura, saída com 6');
// Sinuca
let q=S.create();q.shots=5;q.groups=['solid','stripe'];S.settleShot(q,{firstHit:8,pocketed:[8],railAfterContact:true});assert.equal(q.winner,1);
q=S.create();q.shots=5;let r=S.settleShot(q,{firstHit:3,pocketed:[0],scratch:true});assert.equal(r.foul,true);assert.equal(q.turn,1);assert.equal(q.ballInHand,true);
q=S.create();S.shoot(q,Math.atan2(q.balls[1].y-q.balls[0].y,q.balls[1].x-q.balls[0].x),1);let n=0;while(S.moving(q)&&n<3000){S.step(q);n++;}assert.ok(n<3000);const spread=q.balls.filter(b=>!b.pocketed).map(b=>b.x);assert.ok(Math.max(...spread)-Math.min(...spread)>.8,'o break espalha as bolas');
console.log('OK Sinuca: bola 8, falta, bola na mão e física do break');
// Stop e Bingo
let d=St.detail('C',[['Carlos','Campinas','Cavalo','Copo','Carne'],['Camila','Campinas','Cobra','Caneta','']]);let pt=St.points(d);assert.equal(pt.pts[0],45);assert.equal(pt.pts[1],35);assert.equal(St.normalize(' SÃO  PAULO '),'sao paulo');
for(let i=0;i<500;i++){const k=Bi.card();assert.equal(new Set(k.flat().filter(Boolean)).size,24);for(let rr=0;rr<5;rr++)for(let j=0;j<5;j++)if(k[rr][j])assert.ok(k[rr][j]>=j*15+1&&k[rr][j]<=(j+1)*15);}
console.log('OK Stop e Bingo: dicionário, acentos, cartelas por coluna');
