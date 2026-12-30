'use strict';
// Testes dos 8 Jogos de Rua: HTTP/cards/páginas, solo com bots via WebSocket em
// cada jogo, sala multiplayer por código e a regra central de cada um validada
// no servidor (entrega, captura, baliza, parada, radar, drift, passageiros).
const assert=require('assert');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SLUGS=['motoboy-express','fuga-na-marginal','rei-da-baliza','entrega-em-jundiai',
 'onibus-lotado','blitz','drift-na-serra','corrida-de-onibus'];
function client(port,game){
 const ws=new WebSocket('ws://127.0.0.1:'+port+'/rua-ws?game='+game);
 const c={ws,msgs:[],waiters:[],
  send(o){ws.send(JSON.stringify(o));},
  waitFor(pred,timeout=9000){return new Promise((res,rej)=>{
   const found=c.msgs.find(pred);if(found)return res(found);
   const w={pred,res};c.waiters.push(w);
   setTimeout(()=>rej(new Error('timeout esperando mensagem em '+game)),timeout);});}};
 ws.onmessage=ev=>{const m=JSON.parse(ev.data);c.msgs.push(m);
  c.waiters=c.waiters.filter(w=>{if(w.pred(m)){w.res(m);return false;}return true;});};
 return new Promise((res,rej)=>{ws.onopen=()=>res(c);ws.onerror=rej;});
}
function makeRoom(R,game,vehicle){
 const room=R._.newRoom(game,{bots:0});
 const p=R._.addPlayer(room,null,'Teste',vehicle,'#c93135');
 R._.spawn(room);room.phase='race';room.goAt=Date.now()-1000;
 return{room,p};
}
(async()=>{
 const {server}=require('./server');
 const srv=server().listen(0);const port=srv.address().port,base='http://127.0.0.1:'+port;
 try{
  const health=await (await fetch(base+'/health')).json();
  assert(health.ok,'health');
  const meta=await (await fetch(base+'/api/games')).json();
  for(const slug of SLUGS){
   assert(meta.find(m=>m.id==='pg-'+slug&&m.href==='/a/'+slug+'.html'),'card pg-'+slug);
   const page=await fetch(base+'/a/'+slug+'.html');
   assert.equal(page.status,200,'/a/'+slug+'.html 200');
   assert((await page.text()).includes('jogo='+slug),'página própria aponta para '+slug);
  }
  assert(meta.find(m=>m.id==='pg-paulista'),'Paulista continua no catálogo');
  const rua=await (await fetch(base+'/a/rua.html?jogo=blitz')).text();
  assert(rua.includes('id="wheel"')&&rua.includes('id="gasBtn"')&&rua.includes('id="brakeBtn"'),
   'controles mobile: volante + acelerar + freio/ré');
  assert(rua.includes('-webkit-touch-callout:none')&&rua.includes('contextmenu'),
   'sem menu Copiar do iOS');
  assert(rua.includes('three-r160.js'),'Three.js local');
  console.log('  ✔ HTTP: 8 cards em /api/games, 8 páginas 200, cliente com volante/pedais/anti-Copiar');

  // Solo com bots via WebSocket em cada um dos 8
  for(const slug of SLUGS){
   const c=await client(port,slug);
   c.send({t:'solo',name:'Solo',vehicle:'hatch',color:'#c93135',bots:3});
   const start=await c.waitFor(m=>m.t==='start');
   assert.equal(start.game,slug,'start do jogo certo: '+slug);
   assert.equal(start.players.length,4,'solo com 3 bots em '+slug);
   assert(start.objective&&start.total>0&&start.limit>0,'objetivo/total/limite em '+slug);
   const allowed=require('./jogos-rua').GAMES[slug].vehicles;
   assert(start.players.every(p=>allowed.includes(p.vehicle)||p.vehicle==='viatura'),
    'veículos permitidos em '+slug);
   c.send({t:'reset'});
   const done=await c.waitFor(m=>m.t==='resetDone');
   assert([-9,-6,-3,0,3,6,9].includes(done.x),'recolocar em faixa válida em '+slug);
   c.ws.close();
  }
  console.log('  ✔ solo com bots + recolocar nos 8 jogos via WebSocket');

  // Sala multiplayer por código (Motoboy) com largada sincronizada
  {
   const a=await client(port,'motoboy-express'),b=await client(port,'motoboy-express');
   a.send({t:'create',name:'João',vehicle:'moto',color:'#c93135',bots:2});
   const welcome=await a.waitFor(m=>m.t==='welcome');
   b.send({t:'join',code:welcome.code,name:'Amigo',vehicle:'moto',color:'#254bb9'});
   await b.waitFor(m=>m.t==='lobby'&&m.players.length===2);
   a.send({t:'go'});
   const [sa,sb]=await Promise.all([a.waitFor(m=>m.t==='start'),b.waitFor(m=>m.t==='start')]);
   assert.equal(sa.seed,sb.seed,'mesma seed para todos');
   assert.equal(sa.players.length,4,'2 humanos + 2 bots');
   a.ws.close();b.ws.close();
   console.log('  ✔ sala multiplayer por código com largada sincronizada');
  }

  const R=require('./jogos-rua');

  // 1. Motoboy Express: coletar e entregar pontua
  {
   const{room,p}=makeRoom(R,'motoboy-express','moto');
   let t=room.targets[0];p.x=t.x;p.progress=t.prog;p.speed=5;p.keys={brake:true};
   R._.step(room,.05);
   assert(p.carrying&&p.targetIdx===1&&p.score>=150,'coletou pedido: '+p.score);
   t=room.targets[1];p.x=t.x;p.progress=t.prog;p.speed=5;
   R._.step(room,.05);
   assert(!p.carrying&&p.deliveries===1&&p.score>600,'entregou com bônus de prazo: '+p.score);
   console.log('  ✔ Motoboy Express: coleta + entrega com bônus');
  }
  // 2. Fuga na Marginal: viatura colada captura; rodada troca o fugitivo
  {
   const room=R._.newRoom('fuga-na-marginal',{bots:3});
   const p=R._.addPlayer(room,null,'João','esportivo','#c93135');
   R._.spawn(room);room.phase='race';room.goAt=Date.now()-1000;
   assert.equal(p.role,'fugitivo','primeiro jogador começa fugitivo');
   const cop=room.players.find(q=>q.role==='viatura');
   assert(cop&&cop.vehicle==='viatura','bots são viaturas');
   for(let i=0;i<70&&room.round===0;i++){
    cop.x=p.x;cop.progress=p.progress+3;cop.speed=p.speed;p.speed=10;cop.keys={gas:true};
    R._.step(room,.05);
   }
   assert.equal(room.round,1,'captura encerrou a rodada');
   assert(cop.score>=800,'capturador pontuou: '+Math.round(cop.score));
   const fug2=room.players.find(q=>q.role==='fugitivo');
   assert(fug2&&fug2!==p,'fugitivo trocou na rodada 2');
   console.log('  ✔ Fuga na Marginal: captura por cerco e troca de fugitivo');
  }
  // 3. Rei da Baliza: parar dentro da vaga pontua precisão
  {
   const{room,p}=makeRoom(R,'rei-da-baliza','hatch');
   const t=room.targets[0];p.x=t.x;p.progress=t.prog;p.speed=0;p.keys={};
   for(let i=0;i<40;i++)R._.step(room,.05);
   assert.equal(p.targetIdx,1,'vaga cumprida');
   assert(p.score>700,'precisão pontuou: '+p.score);
   console.log('  ✔ Rei da Baliza: baliza parada na vaga pontua');
  }
  // 4. Entrega em Jundiaí: coleta/entrega + rua estreita
  {
   const{room,p}=makeRoom(R,'entrega-em-jundiai','van');
   let t=room.targets[0];p.x=t.x;p.progress=t.prog;p.speed=5;p.keys={brake:true};
   R._.step(room,.05);assert(p.carrying,'coletou encomenda');
   t=room.targets[1];p.x=t.x;p.progress=t.prog;p.speed=5;
   R._.step(room,.05);
   assert.equal(p.deliveries,1,'entregou no bairro');
   p.x=12.8;p.speed=20;p.keys={gas:true,right:true};
   for(let i=0;i<20;i++)R._.step(room,.05);
   assert(p.x<=11,'rua estreita limita x: '+p.x);
   console.log('  ✔ Entrega em Jundiaí: entrega por bairro e rua estreita');
  }
  // 5. Ônibus Lotado: parada embarca; freada brusca derruba conforto/ponto
  {
   const{room,p}=makeRoom(R,'onibus-lotado','onibus');
   const t=room.targets[0];p.x=t.x;p.progress=t.prog;p.speed=0;p.keys={};
   for(let i=0;i<80;i++)R._.step(room,.05);
   assert.equal(p.targetIdx,1,'parada cumprida');
   assert(p.passengers>0&&p.score>150,'embarcou passageiros: '+p.passengers);
   p.progress=600;p.speed=28;p.keys={brake:true};const comfort0=p.comfort;
   for(let i=0;i<30;i++)R._.step(room,.05);
   assert(p.comfort<comfort0,'freada brusca derruba conforto: '+Math.round(p.comfort));
   console.log('  ✔ Ônibus Lotado: embarque no ponto e conforto');
  }
  // 6. Blitz: portão limpo pontua, radar rápido multa, radar limpo pontua
  {
   const{room,p}=makeRoom(R,'blitz','hatch');
   let t=room.targets[0]; // portão
   p.x=t.x;p.progress=t.prog-2;p.speed=20;p.keys={gas:true};
   R._.step(room,.2);
   assert(p.score>=220,'portão de cones limpo: '+p.score);
   t=room.targets[1]; // radar rápido = multa
   p.progress=t.prog-2;p.speed=30;p.keys={gas:true};
   R._.step(room,.2);
   assert.equal(p.fines,1,'radar rápido multa');
   t=room.targets[2]; // próximo portão, passa fora = cone
   p.x=t.x+6;p.progress=t.prog-2;p.speed=20;
   R._.step(room,.2);
   assert.equal(p.fines,2,'fora do portão derruba cone');
   t=room.targets[3]; // radar devagar = limpo
   const score0=p.score;p.progress=t.prog-2;p.speed=15;p.keys={};
   R._.step(room,.2);
   assert(p.score>score0,'radar abaixo de 60 pontua');
   console.log('  ✔ Blitz: portão, cone, radar multa e radar limpo');
  }
  // 7. Drift na Serra: derrapagem pontua e combo cresce
  {
   const{room,p}=makeRoom(R,'drift-na-serra','esportivo');
   p.x=0;p.progress=300;p.speed=26;p.keys={gas:true,hand:true,steer:1};
   for(let i=0;i<80;i++){p.speed=Math.max(p.speed,24);p.keys.steer=p.x>5?-1:p.x<-5?1:p.keys.steer;R._.step(room,.05);}
   assert(p.score>100,'drift pontuou: '+Math.round(p.score));
   assert((p.maxCombo||1)>=2,'combo cresceu: x'+p.maxCombo);
   console.log('  ✔ Drift na Serra: derrapagem pontua com combo');
  }
  // 8. Corrida de Ônibus: primeiro pega os passageiros, segundo pula o ponto
  {
   const room=R._.newRoom('corrida-de-onibus',{bots:1});
   const p=R._.addPlayer(room,null,'João','onibus','#c93135');
   R._.spawn(room);room.phase='race';room.goAt=Date.now()-1000;
   const bot=room.players.find(q=>q.bot);
   const t=room.targets[0];
   p.x=t.x;p.progress=t.prog;p.speed=5;p.keys={brake:true};
   bot.progress=t.prog-120;bot.speed=0;
   R._.step(room,.05);
   assert.equal(p.passengers,t.passengers,'primeiro pegou os passageiros');
   assert(p.score>=t.passengers*60,'lotação pontuou: '+p.score);
   bot.targetIdx=0;bot.x=t.x;bot.progress=t.prog-10;bot.speed=5;
   R._.step(room,.05);
   assert.equal(bot.targetIdx,1,'segundo pula o ponto já pego');
   assert.equal(bot.passengers,0,'segundo não pegou ninguém');
   console.log('  ✔ Corrida de Ônibus: ponto disputado e passageiros');
  }
  // Fim/pódio: todos terminam -> resultados ordenados por pontos
  {
   const{room,p}=makeRoom(R,'motoboy-express','moto');
   p.score=999;p.progress=R.GAMES['motoboy-express'].total;p.speed=20;p.keys={gas:true};
   R._.step(room,.05);
   assert.equal(room.phase,'results','partida encerra com pódio');
   assert.equal(room.results[0].id,p.id,'vencedor por pontos no topo');
   assert(room.results[0].detail.includes('entregas'),'detalhe do pódio');
   console.log('  ✔ fim de partida com pódio por pontos');
  }
  console.log('JOGOS DE RUA OK');
 }finally{srv.close();}
 process.exit(0);
})().catch(e=>{console.error('JOGOS DE RUA FALHOU:',e);process.exit(1);});
