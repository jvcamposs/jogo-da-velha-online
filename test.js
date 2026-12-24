'use strict';
// Testes automáticos: regras (partidas simuladas com jogadores virtuais) + API HTTP.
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
// Sinuca: modos por número de jogadores
try{const g=games.sinuca;assert.equal(g.create(2).mode,'parimpar');assert.equal(g.create(3).mode,'bolavez');assert.equal(g.create(10).mode,'bolavez');assert.equal(g.create(10).scores.length,10);
 const s=g.create(4);const v=g.view(s,0);assert.equal(v.on,1);ok('sinuca: 1×1 Par ou Ímpar; 3 a 10 Bola da Vez');}catch(e){bad('sinuca modos',e);}
// Stop: bots esperam 20 s; forçamos envio
try{const g=games.stop;const s=g.create(3);s.letter='A';g.actions.submit(s,0,[['Ana','Aracaju','Anta','Anel','Arroz']]);g.actions.submit(s,1,[['Alice','Xyz','Arara','','Abacate']]);g.actions.submit(s,2,[['ana','Amapá','','','']]);assert.equal(s.phase,'review');const v=g.view(s,0);assert(v.detail&&v.roundPoints);g.actions.approve(s,0,[2,1]);g.actions.next(s,0);assert.equal(s.round,2);ok('stop: rodada, revisão e pontuação');}catch(e){bad('stop',e);}
// Desenho: sem bot
try{const g=games.desenho;const s=g.create(3);g.actions.pick(s,s.drawer,[0]);g.actions.stroke(s,s.drawer,['a1','#111111',6,[[10,10],[200,300]]]);const gs=[0,1,2].filter(p=>p!==s.drawer);g.actions.guess(s,gs[0],['xx']);g.actions.guess(s,gs[0],[s.word]);g.actions.guess(s,gs[1],[s.word.toUpperCase()]);assert(g.tick(s));assert.equal(s.phase,'reveal');const v=g.view(s,gs[0],{since:0,epoch:s.epoch});assert.equal(v.ops.length,1);ok('desenho: escolha, traço, palpites e revelação');}catch(e){bad('desenho',e);}
// Xadrez: mate do pastor
try{const g=games.xadrez,s=g.create();const sq=x=>(8-Number(x[1]))*8+'abcdefgh'.indexOf(x[0]);[['e2','e4'],['e7','e5'],['f1','c4'],['b8','c6'],['d1','h5'],['g8','f6'],['h5','f7']].forEach(([a,b],i)=>g.actions.move(s,i%2,[sq(a),sq(b)]));assert.equal(s.result.reason,'Xeque-mate');ok('xadrez: xeque-mate');}catch(e){bad('xadrez mate',e);}
// Damas: captura obrigatória
try{const g=games.dama,s=g.create();const v=g.view(s,0);assert(v.legal.length===7);ok('damas: 7 lances iniciais');}catch(e){bad('damas',e);}
// API HTTP
(async()=>{console.log('Servidor:');const {server}=require('./server');const srv=server().listen(0);const port=srv.address().port,base='http://127.0.0.1:'+port;
 const post=async(r,b)=>{const x=await fetch(base+'/api/'+r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return [x.status,await x.json()];};
 try{const meta=await (await fetch(base+'/api/games')).json();assert.equal(meta.length,22);for(const id of ['bruxas','pinball','pingpong','cobrinha','tetris','forca'])assert(meta.find(m=>m.id===id&&m.solo),id);ok('/api/games: 16 multiplayer + 5 arcades + Noite das Bruxas');
  for(const f of ['/','/style.css','/core.js','/g-classic.js','/g-cards.js','/g-boards.js','/g-extra.js','/g-sinuca.js','/bruxas.html','/pinball.html','/pingpong.html','/cobrinha.html','/tetris.html','/forca.html']){const r=await fetch(base+f);assert.equal(r.status,200,f);}ok('arquivos estáticos (incluindo as páginas de arcade)');
  assert.equal((await fetch(base+'/server.js')).status,404);ok('código do servidor não é exposto');
  for(const m of meta.filter(m=>!m.solo)){const n=m.sizes?m.sizes.at(-1):Math.min(m.max,4);const [st,c]=await post('create',{game:m.id,players:n,bots:m.bots?n-1:0,name:'Teste'});assert.equal(st,200,m.id+': '+JSON.stringify(c));if(!m.bots){const [s2]=await post('join',{code:c.code,name:'Amigo'});assert.equal(s2,200);if(n>2)for(let i=2;i<n;i++)await post('join',{code:c.code,name:'A'+i});}const [s3,v]=await post('state',{code:c.code,token:c.token});assert.equal(s3,200);assert(v.ready,m.id+' não iniciou');}
  ok('salas criadas e iniciadas para os 16 jogos');
  const [s5,c5]=await post('create',{game:'sinuca',players:10,bots:9,name:'Teste'});assert.equal(s5,200);const [,v5]=await post('state',{code:c5.code,token:c5.token});assert.equal(v5.players.length,10);assert.equal(v5.state.mode,'bolavez');ok('sinuca: sala com 10 jogadores');
  const [s4,e]=await post('action',{code:'ZZZZZ',token:'x',action:'move',args:[]});assert.equal(s4,400);assert(e.error);ok('erros retornam 400 com mensagem');}catch(e){bad('API',e);}
 srv.close();console.log(fail?`\n${fail} falha(s)`:'\nTodos os testes passaram');process.exit(fail?1:0);})();
