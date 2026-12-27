'use strict';
// Testes do Midnight Rush: sala, limite de 10, virtuais, validação de checkpoints, chegada e resultado.
// Uso: node test-corrida.js  (sobe um servidor HTTP temporário com o módulo corrida.js)
const http=require('http'),assert=require('assert');const corrida=require('./corrida');const {CELL}=corrida._;
const srv=http.createServer((q,r)=>{r.end('ok');});
srv.on('upgrade',(req,s)=>{if(req.url!=='/ws')s.destroy();else{s.end();}}); // imita o /ws existente do MAISON
corrida.attach(srv);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function client(port){const ws=new WebSocket('ws://127.0.0.1:'+port+'/corrida-ws');const c={ws,msgs:[],last:{},send:m=>ws.send(JSON.stringify(m)),wait:async(t,ms=5000)=>{const t0=Date.now();while(Date.now()-t0<ms){const i=c.msgs.findIndex(m=>m.t===t);if(i>=0)return c.msgs.splice(i,1)[0];await sleep(20);}throw Error('timeout '+t);}};
 ws.onmessage=e=>{const m=JSON.parse(e.data);c.last[m.t]=m;if(m.t!=='s')c.msgs.push(m);};return new Promise(r=>ws.onopen=()=>r(c));}
let fail=0;const ok=m=>console.log('  ✔ '+m),bad=(m,e)=>{fail++;console.log('  ✘ '+m+' -> '+(e&&e.stack||e));};
srv.listen(0,async()=>{const port=srv.address().port;console.log('Midnight Rush:');
 try{
  const a=await client(port);a.send({t:'hello',name:'Ana'});const wa=await a.wait('welcome');assert(/^[A-Z0-9]{5}$/.test(wa.code));
  for(let i=0;i<8;i++)a.send({t:'bot'});await sleep(150);
  const b=await client(port);b.send({t:'hello',name:'Beto',code:wa.code});await b.wait('welcome');
  a.send({t:'bot'});await sleep(150);assert.equal(a.last.room.players.length,10);
  const c=await client(port);c.send({t:'hello',name:'Cris',code:wa.code});const e=await c.wait('err');assert(/cheia/.test(e.m));ok('sala com 10 pilotos (2 humanos + 8 virtuais) e 11º recusado');
  b.send({t:'start'});await sleep(150);assert.equal(a.last.room.phase,'lobby');ok('só o anfitrião larga');
  b.send({t:'car',car:'muscle',color:'#e8293b'});await sleep(100);assert.equal(a.last.room.players.find(p=>p.name==='Beto').car,'muscle');ok('escolha de carro e cor sincronizada');
  a.send({t:'start'});const go=await b.wait('go');assert.equal(go.grid.length,10);assert(go.route.cps.length===7);ok('largada: grade com 10 carros e rota de 7 checkpoints');
  const r=go.route;const me=go.grid.find(g=>g.id===b.last.welcome?.you)||go.grid.find(g=>!g.id.startsWith('b')&&g.id!==a.last.welcome.you);
  await sleep(go.startAt-go.serverNow+100);
  // checkpoint longe demais é recusado
  b.send({t:'st',x:me.x,z:me.z,yaw:0,v:0});await sleep(80);b.send({t:'cp',i:0});const no=await b.wait('cpno');assert.equal(no.i,0);ok('checkpoint fora do lugar é recusado pelo servidor');
  // teletransporte é ignorado
  const [cx,cz]=[r.cps[0][0]*CELL,r.cps[0][1]*CELL];b.send({t:'st',x:cx,z:cz,yaw:0,v:50});await sleep(80);b.send({t:'cp',i:0});await sleep(150);assert(!b.msgs.some(m=>m.t==='cpok'),'teleporte não deveria valer');ok('teletransporte ignorado');
  // dirigir de forma plausível pelos checkpoints
  let x=me.x,z=me.z;const drive=async(tx,tz)=>{while(Math.hypot(tx-x,tz-z)>1){const d=Math.hypot(tx-x,tz-z),s=Math.min(d,5);x+=(tx-x)/d*s;z+=(tz-z)/d*s;b.send({t:'st',x,z,yaw:0,v:60});await sleep(55);}};
  let cur=r.start;await drive(cur[0]*CELL,cur[1]*CELL);
  for(let i=0;i<r.cps.length;i++){const cp=r.cps[i];await drive(cp[0]*CELL,cur[1]*CELL);await drive(cp[0]*CELL,cp[1]*CELL);cur=cp;b.send({t:'cp',i});const k=await b.wait('cpok');assert.equal(k.i,i+1);}
  const fin=await b.wait('fin',3000);assert(fin.time>0);ok('humano completa 7 checkpoints e recebe a chegada ('+fin.pos+'º)');
  const over=await a.wait('over',70000);assert.equal(over.results.length,10);assert(over.results.filter(p=>p.time!=null).length>=2);ok('corrida termina com resultado de 10 pilotos ('+over.results.filter(p=>p.time!=null).length+' completaram)');
  a.send({t:'lobby'});await sleep(120);assert.equal(b.last.room.phase,'lobby');a.send({t:'mode',mode:'circuito'});await sleep(80);a.send({t:'start'});const go2=await b.wait('go');assert.equal(go2.route.laps,2);assert.deepEqual(go2.route.cps.at(-1),go2.route.start);ok('revanche em modo circuito (2 voltas)');
  for(const k of [a,b,c])k.ws.close();
 }catch(e){bad('fluxo',e);}
 console.log(fail?fail+' falha(s)':'Todos os testes da corrida passaram');srv.close();process.exit(fail?1:0);});
