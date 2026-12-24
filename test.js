// Simula partidas completas só com bots para cada jogo multiplayer.
const G=require('./games');let fail=0;
function run(id,n,limit=40000){const g=G[id];const names=[...Array(n)].map((_,k)=>'P'+k);const s=g.init(n,{},names);let steps=0,idle=0,rounds=0;
  while(!s.over&&steps<limit){steps++;let acted=false;
    for(let i=0;i<n&&!acted;i++){const a=g.bot(s,i);if(a){const e=g.act(s,i,a);if(e){console.log(`  ✗ ${id}: bot ${i} ação inválida`,JSON.stringify(a),e);fail++;return}acted=true}}
    for(let i=0;i<n;i++)g.view(s,i);
    if(g.tick)g.tick(s);
    if(!acted&&(id==='velha'||id==='lig4')&&s.roundOver){if(++rounds>=5){s.over='ok';break}g.act(s,0,{t:'again'})}
    if(!acted&&id==='stop'&&s.phase==='review')g.act(s,0,{t:'next'});
    if(acted)idle=0;else if(++idle>400){console.log(`  ✗ ${id} (${n}): travou`,s.phase||'',s.msg);fail++;return}}
  if(!s.over){console.log(`  ✗ ${id} (${n}): não terminou em ${limit} passos`);fail++;return}
  console.log(`  ✓ ${id} (${n} jog.) — ${steps} passos — ${s.over}`)}
const plan={velha:[2],naval:[2],truco:[2,4],poker:[2,6,10],uno:[2,5,10],domino:[2,3,4],xadrez:[2],damas:[2],ludo:[2,3,4],reversi:[2],sinuca:[2,4,10],stop:[2,10],bingo:[1,10],memoria:[2,6],lig4:[2],forca:[2,8],general:[2,6],magnata:[2,6],blackjack:[1,7]};
for(const[id,ns]of Object.entries(plan))for(const n of ns)for(let rep=0;rep<(process.argv[2]|0||1);rep++)run(id,n,id==='xadrez'?3000:60000);
// regras específicas
const P=require('./games/poker');const c=(r,s)=>({r,s});
const t1=P.best([c('A','♠'),c('K','♠'),c('Q','♠'),c('J','♠'),c('T','♠'),c('2','♥'),c('3','♦')]);if(t1[0]!==8){console.log('✗ royal');fail++}
const t2=P.best([c('A','♠'),c('2','♥'),c('3','♦'),c('4','♣'),c('5','♠'),c('9','♥'),c('K','♦')]);if(t2[0]!==4||t2[1]!==5){console.log('✗ wheel');fail++}
const X=require('./games/xadrez');const xs=X.init(2,{},['a','b']);if(X.legal(xs,'w').length!==20){console.log('✗ xadrez 20 lances');fail++}
for(const m of[[[6,5],[5,5]],[[1,4],[3,4]],[[6,6],[4,6]],[[0,3],[4,7]]])X.act(xs,xs.turn,{from:m[0],to:m[1]});if(!/mate/i.test(xs.over||'')){console.log('✗ mate do louco',xs.over);fail++}else console.log('  ✓ xadrez: mate do louco detectado');
console.log(fail?`FALHAS: ${fail}`:'TODOS OS TESTES PASSARAM');process.exit(fail?1:0);
