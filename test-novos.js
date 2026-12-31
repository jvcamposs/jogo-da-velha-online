'use strict';
// Testes dos jogos novos: Cozinha Caótica, Defesa da Torre, Escape Room,
// Telefone Desenhado + HTTP (cards, páginas novas 200, removidas 404).
const assert=require('node:assert');
const novos=require('./novos');
const {GAMES,_}=novos;

function room(game,bots){
 const r=_.newRoom(game);_.addPlayer(r,'Teste',null);
 if(bots)_.fillBots(r,bots);
 _.start(r);return r;
}
function sim(r,seconds){
 const steps=Math.round(seconds/0.2);
 for(let i=0;i<steps&&r.phase==='playing';i++){r.botAt=0;_.step(r,0.2);}
}

// --- Cozinha Caótica: bots ajudantes servem pratos e a partida termina
{
 const r=room('cozinha-caotica',2);
 assert.strictEqual(r.players.length,3);
 sim(r,200);
 assert.strictEqual(r.phase,'over','cozinha deveria terminar em ~3min');
 const v=GAMES['cozinha-caotica'].view(r.state,0);
 assert.ok(v.served>0,'bots deveriam servir pratos, serviram '+v.served);
 assert.ok(v.score>0);
 console.log('cozinha ok: servidos',v.served,'pontos',v.score);
}
// --- Defesa da Torre: construir, chamar onda, abates e moedas
{
 const r=room('defesa-da-torre',0);
 const g=GAMES['defesa-da-torre'];
 let v=g.view(r.state,0);
 assert.ok(v.eu.moedas>0&&v.eu.vidas>0);
 // acha células livres fora do caminho para construir
 const blocked=new Set((v.grade.bloqueadas||[]).map(c=>c[0]+','+c[1]));
 const path=new Set((v.grade.caminho||[]).map(c=>c[0]+','+c[1]));
 let built=0;
 for(let y=0;y<8&&built<3;y++)for(let x=0;x<12&&built<3;x++){
  if(path.has(x+','+y)||blocked.has(x+','+y))continue;
  try{_.act(r,r.players[0],'build',[x,y,built===2?'gelo':'flecha']);built++;}catch(e){}
 }
 assert.ok(built>=2,'deveria construir torres, construiu '+built);
 _.act(r,r.players[0],'wave',[]);
 sim(r,120);
 v=g.view(r.state,0);
 assert.ok(v.onda>=2||r.phase==='over','onda deveria avançar, onda '+v.onda);
 console.log('torre ok: onda',v.onda,'vidas',v.eu.vidas,'abates',v.eu.abates,'pontos',v.eu.pontos);
}
// --- Escape Room: examinar, dica, código errado recusado, sem vazar segredo
{
 const r=room('escape-room',0);
 const g=GAMES['escape-room'];
 let v=g.view(r.state,0);
 assert.ok(v.objects&&v.objects.length>=8,'sala com objetos');
 const before=JSON.stringify(v);
 _.act(r,r.players[0],'examine',['quadro']);
 _.act(r,r.players[0],'hint',[]);
 v=g.view(r.state,0);
 assert.ok(v.hintsLeft<3,'dica deveria consumir');
 try{_.act(r,r.players[0],'code',['cofre','0000']);}catch(e){/* formato/erro ok */}
 v=g.view(r.state,0);
 assert.ok(!v.won,'código errado não pode vencer');
 assert.ok(!/segredo|answer|solution/i.test(JSON.stringify(v)),'view não vaza segredo');
 console.log('escape ok: etapa',v.stage.n,'dicas restantes',v.hintsLeft);
}
// --- Telefone Desenhado: frase -> desenho -> frase -> revelação -> voto
{
 const r=room('telefone-desenhado',3);
 const g=GAMES['telefone-desenhado'];
 assert.strictEqual(r.players.length,4);
 let guard=0;
 while(r.phase==='playing'&&guard++<3000){
  const v=g.view(r.state,0);
  if(v.phase==='reveal'){try{_.act(r,r.players[0],'vote',[1]);}catch(e){}}
  else if(v.kind==='draw'){
   try{_.act(r,r.players[0],'draw',[[{c:'#222222',w:0.01,pts:[[0.2,0.2],[0.8,0.8]]}]]);}catch(e){}
  }else{
   try{_.act(r,r.players[0],'phrase',['Um gato de chapéu']);}catch(e){}
  }
  r.botAt=0;_.step(r,0.2);
  // acelera relógios de rodada/votação
  if(r.state&&typeof r.state.timeLeft==='number')r.state.timeLeft=Math.min(r.state.timeLeft,0.2);
  if(r.state&&typeof r.state.timer==='number')r.state.timer=Math.min(r.state.timer,0.2);
 }
 assert.strictEqual(r.phase,'over','telefone deveria terminar, fase '+r.phase);
 const v=g.view(r.state,0);
 assert.ok(JSON.stringify(v).length>100);
 console.log('telefone ok: terminou com revelação/votação');
}

// --- Fuga do Museu: bots parceiros roubam as 5 e escapam; laser dispara alarme
{
 const r=room('fuga-do-museu',2);
 const g=GAMES['fuga-do-museu'];
 // humano fica parado na entrada; bots fazem o serviço
 sim(r,200);
 const v=g.view(r.state,0);
 assert.strictEqual(v.stolen,5,'bots deveriam roubar as 5, roubaram '+v.stolen);
 assert.ok(v.thieves[1].escaped&&v.thieves[2].escaped,'bots deveriam escapar');
 // laser: atravessar correndo dispara alarme
 const r2=room('fuga-do-museu',0);
 const t=r2.state.thieves[0]; t.x=12.8; t.y=5.6;
 _.act(r2,r2.players[0],'input',[0,1,true,false,false]);
 sim(r2,2);
 assert.ok(r2.state.alarm>0||r2.state.log.some(m=>/Laser/.test(m)),'laser deveria disparar alarme');
 console.log('museu ok: 5 relíquias, bots escaparam, laser alarma');
}
// --- Construtor de Pontes: exemplo vence nas 5 fases, ponte fraca quebra
{
 const r=room('construtor-de-pontes',0);
 const g=GAMES['construtor-de-pontes'];
 for(let lv=0;lv<5;lv++){
  _.act(r,r.players[0],'level',[lv]);
  _.act(r,r.players[0],'exemplo',[]);
  const v=g.view(r.state,0);
  assert.ok(v.custo<=v.budget,'exemplo fase '+(lv+1)+' estourou orçamento: '+v.custo+'/'+v.budget);
  _.act(r,r.players[0],'test',[]);
  assert.ok(r.state.lastTest.win,'exemplo fase '+(lv+1)+' deveria atravessar');
  assert.ok(r.state.lastTest.frames.length>50,'teste deveria gerar quadros');
  _.act(r,r.players[0],'edit',[]);
 }
 // só pista reta de madeira: quebra/cai
 _.act(r,r.players[0],'level',[0]);
 for(let x=0;x<18;x+=3)_.act(r,r.players[0],'beam',[x,10,x+3,10,'madeira']);
 _.act(r,r.players[0],'test',[]);
 assert.ok(!r.state.lastTest.win,'ponte fraca não deveria atravessar');
 assert.ok(r.state.lastTest.broken>0,'ponte fraca deveria quebrar peças');
 console.log('pontes ok: exemplo vence 5 fases, ponte fraca quebra');
}

// --- HTTP: health, cards, páginas novas 200, removidas 404
(async()=>{
 const {server}=require('./server');
 const srv=server();await new Promise(res=>srv.listen(0,'127.0.0.1',res));
 const base='http://127.0.0.1:'+srv.address().port;
 try{
  const health=await (await fetch(base+'/health')).json();
  assert.strictEqual(health.ok,true);
  assert.strictEqual(health.games,39,'catálogo deveria ter 39 jogos, tem '+health.games);
  const games=await (await fetch(base+'/api/games')).json();
  const titles=games.map(g=>g.title);
  for(const t of ['Cozinha Caótica','Defesa da Torre','Escape Room','Telefone Desenhado','Jogo da Paulista','Fuga do Museu','Construtor de Pontes'])
   assert.ok(titles.includes(t),'card faltando: '+t);
  for(const t of ['Motoboy Express','Fuga na Marginal','Rei da Baliza','Entrega em Jundiaí','Ônibus Lotado','Blitz','Drift na Serra','Corrida de Ônibus'])
   assert.ok(!titles.includes(t),'card removido ainda presente: '+t);
  for(const p of ['cozinha-caotica','defesa-da-torre','escape-room','telefone-desenhado','fuga-do-museu','construtor-de-pontes','novos','paulista']){
   const res=await fetch(base+'/a/'+p+'.html');
   assert.strictEqual(res.status,200,'página nova deveria responder 200: '+p);
  }
  for(const p of ['motoboy-express','fuga-na-marginal','rei-da-baliza','entrega-em-jundiai','onibus-lotado','blitz','drift-na-serra','corrida-de-onibus','rua']){
   const res=await fetch(base+'/a/'+p+'.html');
   assert.strictEqual(res.status,404,'página removida deveria ser 404: '+p+' veio '+res.status);
  }
  console.log('http ok: health games',health.games,'cards e páginas conferem');
  console.log('TODOS OS TESTES DOS JOGOS NOVOS PASSARAM');
 }finally{srv.close();}
})().catch(e=>{console.error(e);process.exit(1);});
