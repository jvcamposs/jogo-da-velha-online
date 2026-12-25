'use strict';
// Testes automáticos: regras (partidas simuladas com jogadores virtuais) + API HTTP + salas ao vivo (WebSocket).
const assert=require('assert');const {games,META}=require('./games-plus');
let fail=0;const ok=(m)=>console.log('  ✔ '+m),bad=(m,e)=>{fail++;console.log('  ✘ '+m+' -> '+(e&&e.stack||e));};
function sim(id,n,steps){const g=games[id];let s=g.create(n,Array.from({length:n},(_,i)=>'P'+(i+1)));let acts=0,fin=0,stuck=0;
 for(let k=0;k<steps;k++){if(g.tick)g.tick(s);for(let p=0;p<n;p++)g.view(s,p,{since:0,epoch:-1});let moved=false;
  if(typeof g.bot==='function')for(let p=0;p<n&&!moved;p++){const c=g.bot(s,p);if(!c)continue;for(const [a,args] of c){try{const d=structuredClone(s);g.actions[a](d,p,(args||[]).map(x=>x===undefined?null:x));s=d;acts++;moved=true;break;}catch(e){}}}
  if(!moved){let any=false;for(const a of ['next','rematch','draw']){if(!g.actions[a])continue;try{const d=structuredClone(s);g.actions[a](d,0,[]);s=d;any=true;if(a==='rematch'||(a==='next'&&id==='velha'))fin++;else if(a==='next')fin+=0.001;break;}catch(e){}}if(!any)stuck++;}
  if(g.over&&g.over(s))fin++;}
 return {acts,fin,stuck,s};}
const cfg={velha:[2],naval:[2],bingo:[2,6],ludo:[2,4],buraco:[4],sinuca:[2,3,10],stop:[3],tycoon:[2,4],truco:[2,4],poker:[2,6],uno:[2,5],domino:[2,4],xadrez:[2],dama:[2],detetive:[3,6]};
console.log('Regras:');
for(const [id,ns] of Object.entries(cfg))for(const n of ns){try{const r=sim(id,n,id==='xadrez'||id==='dama'?400:id==='sinuca'?250:1500);if(id!=='stop'){assert(r.acts>20,'poucas ações: '+r.acts);assert.equal(r.stuck,0,'partida travou');}ok(`${id} (${n}j): ${r.acts} ações, ${r.stuck} ciclos sem ação`);}catch(e){bad(`${id} (${n}j)`,e);}}
// Cubo Mágico: permutações, camadas do meio, solução dos bots e início flexível
try{const C=require('./cubo')._;const s0=C.solved();for(const f of 'UDRLFBMES'){let x=s0;for(let i=0;i<4;i++)x=C.turn(x,f);assert(C.isSolved(x),f+' x4');assert(C.isSolved(C.turn(C.turn(s0,f),f+"'")),f+"'");}
 let x=s0;for(let i=0;i<4;i++)for(const m of ['R',"L'","M'"])x=C.turn(x,m);assert(C.isSolved(x),'rotação x');
 let y=s0;for(let i=0;i<6;i++)for(const m of ['R','U',"R'","U'"])y=C.turn(y,m);assert(C.isSolved(y),'sexy move x6');
 const cg=games.cubo,st=cg.create(2,['a','b']);st.start=Date.now()-1;cg.tick(st);assert.equal(st.phase,'play');cg.actions.move(st,0,[st.sol.join(' ')]);assert(st.pl[0].done&&st.pl[0].time!=null);
 assert.throws(()=>cg.actions.move(st,1,['X']),/inválido/);assert.equal(C.progress(s0),100);
 assert.equal(META.cubo.variants.length,2);assert.equal(META.cubo.variants[0].players,1);assert(cg.flexStart);ok('cubo: 9 movimentos (inclui M E S), solução, solo e multiplayer no catálogo');}catch(e){bad('cubo',e);}
// Jogos de mesa adicionais (Lig 4, General, Reversi, Memória, 21): partidas completas com CPU
try{for(const [id,ns] of Object.entries({lig4:[2],general:[2,6],reversi:[2],memoria:[2,6],blackjack:[1,4,7]}))for(const n of ns){const g=games[id];let s=g.create(n,Array.from({length:n},(_,i)=>'P'+i)),acts=0,k=0,rounds=0;
  while(!(g.over&&g.over(s))&&k<20000){k++;g.tick&&g.tick(s);let moved=false;for(let p=0;p<n&&!moved;p++){const c=g.bot(s,p);if(!c)continue;for(const [a,args] of c){try{const d=structuredClone(s);g.actions[a](d,p,args);s=d;acts++;moved=true;break;}catch(e){}}}
   if(!moved){if(id==='lig4'&&s.phase==='end'){if(++rounds>=3)break;g.actions.next(s,0);continue;}if(id==='memoria'&&s.hideAt){s.hideAt=1;continue;}if(id==='blackjack'&&(s.phase==='result'||s.phase==='bet')){s.nextAt=1;s.betBy=1;continue;}if(id==='reversi'&&s.over)break;}
   for(let p=0;p<n;p++)JSON.stringify(g.view(s,p));}
  assert(acts>20,id+' poucas ações');assert(k<20000,id+' não terminou');}
 ok('lig4, general, reversi, memória e 21: partidas completas com CPU');}catch(e){bad('jogos-mesa',e);}
// Forca online: bots jogam 5 rodadas
try{const g=games.forca;let s=g.create(3,['a','b','c']);let k=0;while(s.phase!=='over'&&k<4000){k++;if(s.phase==='end'){g.actions.next(s);continue;}s.deadline=Date.now()+25000-2000;const c=g.bot(s,s.turn);for(const [a,ar] of c){try{g.actions[a](s,s.turn,ar);break;}catch(e){}}}assert.equal(s.phase,'over');assert.equal(s.round,5);ok('forca online: 5 rodadas com bots, vencedor '+s.winner);}catch(e){bad('forca online',e);}
// Avanço automático de mão
try{for(const id of ['truco','poker','uno','domino']){const g=games[id];assert(typeof g.tick==='function',id+' sem tick');}ok('truco, pôquer, UNO e dominó com próxima mão automática');}catch(e){bad('auto next',e);}
// Sinuca: modos
try{const g=games.sinuca;assert.equal(g.create(2).mode,'parimpar');assert.equal(g.create(3).mode,'bolavez');assert.equal(g.create(10).scores.length,10);ok('sinuca: 1×1 vermelhas × amarelas; 3 a 10 Bola da Vez');}catch(e){bad('sinuca modos',e);}
try{const g=games.stop;const s=g.create(3);s.letter='A';g.actions.submit(s,0,[['Ana','Aracaju','Anta','Anel','Arroz']]);g.actions.submit(s,1,[['Alice','Xyz','Arara','','Abacate']]);g.actions.submit(s,2,[['ana','Amapá','','','']]);assert.equal(s.phase,'review');const v=g.view(s,0);assert(v.detail&&v.roundPoints);g.actions.approve(s,0,[2,1]);g.actions.next(s,0);assert.equal(s.round,2);ok('stop: rodada, revisão e pontuação');}catch(e){bad('stop',e);}
try{const g=games.desenho;const s=g.create(3);g.actions.pick(s,s.drawer,[0]);g.actions.stroke(s,s.drawer,['a1','#111111',6,[[10,10],[200,300]]]);const gs=[0,1,2].filter(p=>p!==s.drawer);g.actions.guess(s,gs[0],['xx']);g.actions.guess(s,gs[0],[s.word]);g.actions.guess(s,gs[1],[s.word.toUpperCase()]);assert(g.tick(s));assert.equal(s.phase,'reveal');ok('desenho: escolha, traço, palpites e revelação');}catch(e){bad('desenho',e);}
try{const g=games.xadrez,s=g.create();const sq=x=>(8-Number(x[1]))*8+'abcdefgh'.indexOf(x[0]);[['e2','e4'],['e7','e5'],['f1','c4'],['b8','c6'],['d1','h5'],['g8','f6'],['h5','f7']].forEach(([a,b],i)=>g.actions.move(s,i%2,[sq(a),sq(b)]));assert.equal(s.result.reason,'Xeque-mate');ok('xadrez: xeque-mate');}catch(e){bad('xadrez mate',e);}
try{const g=games.dama,s=g.create();const v=g.view(s,0);assert(v.legal.length===7);ok('damas: 7 lances iniciais');}catch(e){bad('damas',e);}
(async()=>{console.log('Servidor:');const {server}=require('./server');const srv=server().listen(0);const port=srv.address().port,base='http://127.0.0.1:'+port;
 const post=async(r,b)=>{const x=await fetch(base+'/api/'+r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return [x.status,await x.json()];};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 try{const meta=await (await fetch(base+'/api/games')).json();for(const id of ['bruxas','pg-pinball','pg-pingpong','pg-slither','pg-tetris','pg-pacman','pg-cobrinha','pg-forca'])assert(meta.find(m=>m.id===id&&m.solo),id);assert(meta.find(m=>m.id==='cubo'&&m.variants&&m.variants.length===2));assert(meta.find(m=>m.id==='forca'&&!m.solo));ok(`/api/games: ${meta.length} itens (mesas, ao vivo, arcade e Noite das Bruxas)`);
  for(const f of ['/','/style.css','/core.js','/g-classic.js','/g-cards.js','/g-boards.js','/g-extra.js','/g-sinuca.js','/g-plus.js','/bruxas.html','/a/kit.js','/a/kit.css','/a/kit-music.css','/a/bruxas-fix.js','/a/pinball.html','/g-cubo.js','/g-mesa.js','/a/pingpong.html','/a/slither.html','/a/tetris.html','/a/pacman.html','/a/cobrinha.html','/a/forca.html']){const r=await fetch(base+f);assert.equal(r.status,200,f);}ok('arquivos estáticos e páginas /a/');
  assert((await (await fetch(base+'/bruxas.html')).text()).includes('bruxas-fix.js'));ok('Noite das Bruxas recebe o ajuste de celular');
  assert.equal((await fetch(base+'/server.js')).status,404);assert.equal((await fetch(base+'/a/..%2Fserver.js')).status,404);ok('código do servidor não é exposto');
  for(const m of meta.filter(m=>!m.solo)){const n=m.sizes?m.sizes.at(-1):Math.min(m.max,4);const [st,c]=await post('create',{game:m.id,players:n,bots:m.bots?n-1:0,name:'Teste'});assert.equal(st,200,m.id+': '+JSON.stringify(c));if(!m.bots){const [s2]=await post('join',{code:c.code,name:'Amigo'});assert.equal(s2,200);if(n>2)for(let i=2;i<n;i++)await post('join',{code:c.code,name:'A'+i});}const [s3,v]=await post('state',{code:c.code,token:c.token});assert.equal(s3,200);assert(v.ready,m.id+' não iniciou');}
  ok('salas criadas e iniciadas para todas as mesas');
  {const [,a]=await post('create',{game:'cubo',players:1,bots:0,name:'Solo'});const [e1,j1]=await post('join',{code:a.code,name:'Intruso'});assert.equal(e1,400);assert(/individual/.test(j1.error),j1.error);
   const [,h]=await post('create',{game:'cubo',players:4,bots:0,name:'Host'});const [e2,g]=await post('join',{code:h.code,name:'Convidado'});assert.equal(e2,200);
   const [e3,bad]=await post('start',{code:h.code,token:g.token});assert.equal(e3,400);const [e4]=await post('start',{code:h.code,token:h.token});assert.equal(e4,200);
   const [,v]=await post('state',{code:h.code,token:g.token});assert(v.ready&&v.players.length===2,'início antecipado deve fechar a sala com 2');const [e5,j5]=await post('join',{code:h.code,name:'Atrasado'});assert.equal(e5,400);assert(/já começou/.test(j5.error));
   const [,h2]=await post('create',{game:'cubo',players:3,bots:0,name:'Sozinho'});const [e6,j6]=await post('start',{code:h2.code,token:h2.token});assert.equal(e6,400);ok('cubo: sala solo fechada, multiplayer com início antecipado e mensagens claras');}
  const [s4,e]=await post('action',{code:'ZZZZZ',token:'x',action:'move',args:[]});assert.equal(s4,400);assert(e.error);ok('erros retornam 400 com mensagem');
  const cl=()=>new Promise(r=>{const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws');const c={msgs:[],last:{},send:o=>ws.send(JSON.stringify(o)),ws};ws.onmessage=e=>{const m=JSON.parse(e.data);c.msgs.push(m);c.last[m.t]=m;};ws.onopen=()=>r(c);});
  const a=await cl();a.send({t:'hello',game:'pingpong',name:'Ana'});await sleep(150);a.send({t:'bot'});await sleep(80);a.send({t:'start'});await sleep(1500);assert(a.msgs.filter(m=>m.t==='s').length>20);ok('ao vivo: Ping Pong contra CPU transmite o jogo');
  const b=await cl();b.send({t:'hello',game:'slither',code:'ARENA',name:'Bob'});await sleep(1500);assert(b.last.s&&b.last.s.me&&b.last.s.me.alive);ok('ao vivo: arena Serpentes.io');
  const t1=await cl(),t2=await cl();t1.send({t:'hello',game:'tetris',name:'T1'});await sleep(120);t2.send({t:'hello',game:'tetris',code:t1.last.welcome.code,name:'T2'});await sleep(120);t1.send({t:'start'});await sleep(120);t1.send({t:'in',k:'atk',n:2});await sleep(120);assert.equal(t2.last.g.n,2);t2.send({t:'in',k:'dead'});await sleep(120);assert.equal(t1.last.over.winner,t1.last.welcome.you);ok('ao vivo: Tetris Batalha (lixo e vencedor)');
  const p1=await cl(),p2=await cl();p1.send({t:'hello',game:'pinball',name:'P1'});await sleep(120);p2.send({t:'hello',game:'pinball',code:p1.last.welcome.code,name:'P2'});await sleep(120);p1.send({t:'opt',map:'vulcao'});await sleep(100);assert.equal(p2.last.room.opts.map,'vulcao');p1.send({t:'start'});await sleep(120);assert(p2.last.go);assert.equal(p2.last.go.map,'vulcao');p1.send({t:'in',k:'st',sc:500});await sleep(120);assert.equal(p2.last.opp.sc,500);ok('ao vivo: Pinball duelo');
  [a,b,t1,t2,p1,p2].forEach(c=>c.ws.close());}catch(e){bad('API',e);}
 srv.close();console.log(fail?`\n${fail} falha(s)`:'\nTodos os testes passaram');process.exit(fail?1:0);})();
