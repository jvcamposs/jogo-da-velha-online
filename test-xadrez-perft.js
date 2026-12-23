const assert=require('node:assert/strict');const X=require('./xadrez');
const parse=f=>{const b=[];for(const ch of f){if(ch==='/')continue;if(/\d/.test(ch))for(let i=0;i<+ch;i++)b.push('');else b.push(ch);}return b;};
function st(fen,turn,castle,ep){return {board:parse(fen),turn,castle,ep,half:0,full:1};}
function perft(s,d){if(d===0)return 1;let n=0;for(const m of X.legal(s)){n+=perft(X.apply(s,m),d-1);}return n;}
const start=st('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',0,{K:1,Q:1,k:1,q:1},-1);
assert.deepEqual([1,2,3].map(d=>perft(start,d)),[20,400,8902]);console.log('Xadrez perft posição inicial OK (20/400/8902)');
const kiwi=st('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R',0,{K:1,Q:1,k:1,q:1},-1);
assert.deepEqual([1,2,3].map(d=>perft(kiwi,d)),[48,2039,97862]);console.log('Xadrez perft Kiwipete (roque/en passant) OK');
const pos3=st('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8',0,{},-1);
assert.deepEqual([1,2,3,4].map(d=>perft(pos3,d)),[14,191,2812,43238]);console.log('Xadrez perft final de torres OK');
const pos4=st('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1',0,{k:1,q:1},-1);
assert.deepEqual([1,2,3].map(d=>perft(pos4,d)),[6,264,9467]);console.log('Xadrez perft promoções OK');
