'use strict';
// Testes do Jogo da Paulista: HTTP, card no catálogo, sala multiplayer com 2 clientes
// WebSocket, modos de veículo (Só motos força moto; Só carros bloqueia moto),
// largada sincronizada com a mesma seed, inputs movendo os jogadores e pontuação.
const assert=require('assert');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function client(port){
 const ws=new WebSocket('ws://127.0.0.1:'+port+'/paulista-ws');
 const c={ws,msgs:[],waiters:[],
  send(o){ws.send(JSON.stringify(o));},
  waitFor(pred,timeout=9000){return new Promise((res,rej)=>{
   const found=c.msgs.find(pred);if(found)return res(found);
   const w={pred,res};c.waiters.push(w);
   setTimeout(()=>rej(new Error('timeout esperando mensagem')),timeout);});}};
 ws.onmessage=ev=>{const m=JSON.parse(ev.data);c.msgs.push(m);
  c.waiters=c.waiters.filter(w=>{if(w.pred(m)){w.res(m);return false;}return true;});};
 return new Promise((res,rej)=>{ws.onopen=()=>res(c);ws.onerror=rej;});
}
(async()=>{
 const {server}=require('./server');
 const srv=server().listen(0);const port=srv.address().port,base='http://127.0.0.1:'+port;
 try{
  const health=await (await fetch(base+'/health')).json();
  assert(health.ok,'health');
  const meta=await (await fetch(base+'/api/games')).json();
  assert(meta.find(m=>m.id==='pg-paulista'&&m.href==='/a/paulista.html'),'card pg-paulista no catálogo');
  assert(meta.find(m=>m.id==='pg-corrida'),'Neon Rush continua no catálogo');
  const page=await fetch(base+'/a/paulista.html');
  assert.equal(page.status,200,'/a/paulista.html 200');
  const html=await page.text();
  assert(html.includes('JOGO DA PAULISTA')&&html.includes('three-r160.js'),'página do jogo com Three.js local');
  assert(html.includes('id="wheel"')&&html.includes('id="gasBtn"')&&html.includes('id="brakeBtn"'),
   'controles mobile: volante + acelerar + freio/ré');
  assert(html.includes('-webkit-touch-callout:none')&&html.includes('-webkit-user-select:none')&&
   html.includes('contextmenu'),'sem menu Copiar do iOS ao segurar os controles');
  console.log('  ✔ HTTP: /health, card pg-paulista em /api/games, /a/paulista.html 200');

  // Sala Só motos: anfitrião pede hatch, servidor força moto
  const a=await client(port),b=await client(port);
  a.send({t:'create',name:'João',vehicle:'hatch',color:'#c93135',mode:'motos',traffic:'pesado',bots:0});
  const welcomeA=await a.waitFor(m=>m.t==='welcome');
  const lobbyA=await a.waitFor(m=>m.t==='lobby');
  assert.equal(lobbyA.mode,'motos');
  assert.equal(lobbyA.players[0].vehicle,'moto','Só motos deve forçar moto para o anfitrião');
  b.send({t:'join',code:welcomeA.code,name:'Amigo',vehicle:'esportivo',color:'#254bb9'});
  const lobbyB=await b.waitFor(m=>m.t==='lobby'&&m.players.length===2);
  assert(lobbyB.players.every(p=>p.vehicle==='moto'),'Só motos força moto para quem entra');
  console.log('  ✔ sala por código com 2 jogadores; modo Só motos força moto para todos');

  // Anfitrião muda para Só carros: moto vira hatch; depois volta para misto
  a.send({t:'config',mode:'carros',traffic:'travada',bots:2});
  const lobbyCarros=await a.waitFor(m=>m.t==='lobby'&&m.mode==='carros');
  assert(lobbyCarros.players.every(p=>p.vehicle!=='moto'),'Só carros bloqueia moto');
  a.send({t:'vehicle',vehicle:'moto',color:'#c93135'});
  const lobbyCarros2=await a.waitFor(m=>m.t==='lobby'&&m.mode==='carros'&&
   m.players.find(p=>p.id===welcomeA.id).vehicle==='hatch');
  assert(lobbyCarros2,'tentar moto em Só carros volta para hatch');
  a.send({t:'config',mode:'misto',traffic:'pesado',bots:2});
  await a.waitFor(m=>m.t==='lobby'&&m.mode==='misto');
  a.send({t:'vehicle',vehicle:'moto',color:'#c93135'});
  await a.waitFor(m=>m.t==='lobby'&&m.players.find(p=>p.id===welcomeA.id).vehicle==='moto');
  console.log('  ✔ modos Carros/Misto e troca de veículo no lobby');

  // Largada sincronizada: mesma seed para os dois, bots completam a sala
  a.send({t:'go'});
  const [startA,startB]=await Promise.all([a.waitFor(m=>m.t==='start'),b.waitFor(m=>m.t==='start')]);
  assert.equal(startA.seed,startB.seed,'mesma seed de trânsito para todos');
  assert.equal(startA.goAt,startB.goAt,'largada sincronizada');
  assert.equal(startA.players.length,4,'2 humanos + 2 bots');
  assert.equal(startA.total,1450);
  console.log('  ✔ largada sincronizada, mesma seed, bots na sala');

  // Inputs movem os jogadores no servidor; pontuação validada
  const waitGo=startA.goAt-Date.now();if(waitGo>0)await sleep(waitGo+150);
  const gas=setInterval(()=>{a.send({t:'input',gas:true});b.send({t:'input',gas:true,right:true});},200);
  const state=await a.waitFor(m=>m.t==='state'&&m.players.some(r=>r[0]===welcomeA.id&&r[2]>25&&r[3]>9),12000);
  const rowA=state.players.find(r=>r[0]===welcomeA.id);
  assert(rowA[2]>25,'progresso autoritativo avançou: '+rowA[2]);
  a.send({t:'event',type:'corridor'});
  const scored=await a.waitFor(m=>m.t==='scored'&&m.type==='corridor');
  assert(scored.points>=150,'corredor de moto pontua: '+scored.points);
  await sleep(800);
  a.send({t:'event',type:'crash'});
  const crash=await a.waitFor(m=>m.t==='scored'&&m.type==='crash');
  assert.equal(crash.points,-250,'batida de moto custa -250');
  // spam de evento é barrado pelo limite de frequência
  const before=a.msgs.filter(m=>m.t==='scored'&&m.type==='near').length;
  for(let i=0;i<8;i++)a.send({t:'event',type:'near'});
  await sleep(500);
  const nearCount=a.msgs.filter(m=>m.t==='scored'&&m.type==='near').length-before;
  assert(nearCount<=1,'limite de frequência de eventos (aceitos: '+nearCount+')');
  clearInterval(gas);
  console.log('  ✔ inputs movem no servidor; corredor +'+scored.points+', batida '+crash.points+', anti-spam ok');

  // Calçada: limite físico, sem multa parado, multa em movimento
  {
   const P=require('./paulista');
   const room=P._.newRoom();room.mode='motos';room.bots=0;
   const pl=P._.addPlayer(room,null,'Teste','moto','#c93135');
   P._.spawn(room);room.phase='race';room.goAt=Date.now()-1000;
   pl.x=12.7;pl.speed=0;pl.keys={right:true};pl.score=0;
   for(let i=0;i<60;i++)P._.step(room,0.05);
   assert(pl.x<=12.8,'limite físico antes da fachada: x='+pl.x);
   assert.equal(pl.score,0,'sem multa de calçada com veículo parado');
   pl.x=12.5;pl.speed=14;pl.keys={gas:true};
   for(let i=0;i<30;i++)P._.step(room,0.05);
   assert(pl.score<0,'multa de calçada em movimento: '+pl.score);
   console.log('  ✔ calçada: limite físico, parado sem multa, em movimento multa');
  }

  // Recolocar preso na ciclofaixa (playtest do João): sai para faixa válida e anda
  {
   const P=require('./paulista');
   const room=P._.newRoom();room.mode='carros';room.bots=0;
   const pl=P._.addPlayer(room,null,'João','hatch','#c93135');
   P._.spawn(room);room.phase='race';room.goAt=Date.now()-1000;
   pl.x=-12.8;pl.speed=0;pl.progress=300;pl.heading=.4;pl.keys={}; // preso na ciclofaixa
   const done=P._.resetPlayer(room,pl);
   assert(P.ROAD_LANES.includes(done.x),'recolocou em faixa de rolamento: x='+done.x);
   assert(Math.abs(done.x)<=9&&done.speed>0&&done.shieldMs>0,'faixa válida, velocidade segura e escudo');
   assert.equal(pl.heading,0,'alinhado ao sentido da via');
   assert.equal(P._.applyEvent(room,pl,'crash'),null,'escudo barra colisão imediata pós-reset');
   const prog0=pl.progress;pl.keys={gas:true,steer:0};
   for(let i=0;i<40;i++)P._.step(room,0.05);
   assert(pl.progress>prog0+5&&pl.speed>5,'consegue acelerar e sair depois do reset');
   // repetidas vezes, também da calçada/prédio
   pl.x=12.8;pl.speed=0;const done2=P._.resetPlayer(room,pl);
   assert(P.ROAD_LANES.includes(done2.x),'reset repetido da calçada: x='+done2.x);
   // direção analógica do volante + ré no botão de freio
   pl.x=0;pl.speed=10;pl.keys={gas:true,steer:1};
   for(let i=0;i<20;i++)P._.step(room,0.05);
   assert(pl.x>1.5,'volante analógico vira proporcional: x='+pl.x.toFixed(2));
   pl.speed=0;const progR=pl.progress;pl.keys={brake:true,steer:0};
   for(let i=0;i<40;i++)P._.step(room,0.05);
   assert(pl.speed<0&&pl.progress<progR,'freio parado engata a ré');
   console.log('  ✔ recolocar da ciclofaixa/calçada, escudo, volante analógico e ré');
  }

  // Solo contra bots
  const c=await client(port);
  c.send({t:'solo',name:'Solo',vehicle:'taxi',color:'#e9bb45',mode:'carros',traffic:'leve',bots:5});
  const startSolo=await c.waitFor(m=>m.t==='start');
  assert.equal(startSolo.players.length,6,'solo com 5 bots');
  assert(startSolo.players.every(p=>p.vehicle!=='moto'),'solo Só carros sem moto');
  c.send({t:'reset'});
  const resetDone=await c.waitFor(m=>m.t==='resetDone');
  assert([-9,-6,-3,0,3,6,9].includes(resetDone.x),'servidor confirma reset em faixa válida: x='+resetDone.x);
  console.log('  ✔ modo solo contra bots');

  a.ws.close();b.ws.close();c.ws.close();
  console.log('PAULISTA OK');
 }finally{srv.close();}
 process.exit(0);
})().catch(e=>{console.error('PAULISTA FALHOU:',e);process.exit(1);});
