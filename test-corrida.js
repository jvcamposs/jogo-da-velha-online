'use strict';
// Testes do NEON RUSH: node test-corrida.js
const assert=require('node:assert');const http=require('node:http');
const Core=require('./a/corrida-pistas.js');const corrida=require('./corrida');
let ok=0;const t=(n,f)=>{f();ok++;console.log('✓',n);};
// relógio controlado
let NOW=1e6;const now=()=>NOW;
function mk(){const r=new Core.Room('TESTE',{map:'centro',now});return r;}
const inbox=()=>{const a=[];const f=m=>a.push(m);f.a=a;f.last=t=>[...a].reverse().find(m=>m.t===t);return f;};
t('pistas geradas e válidas',()=>{for(const m of Core.MAPS.filter(m=>!m.open)){const T=Core.buildTrack(m.id);assert(T.n>300&&T.L>1500,m.id);const q=Core.at(T,100,2);const l=Core.locate(T,q.x,q.z,-1);assert(Math.abs(l.along-100)<1.5&&Math.abs(l.lat-2)<.5,m.id);}});
t('tráfego determinístico',()=>{const T=Core.buildTrack('rodovia');const a=Core.trafficAt(T,T.traffic[3],12.5),b=Core.trafficAt(T,T.traffic[3],12.5);assert.deepStrictEqual(a,b);});
t('sala: entrada, cores únicas, limite 10',()=>{const r=mk();const ps=[];for(let i=0;i<10;i++)ps.push(r.add({name:'P'+i,color:0},inbox()));assert.equal(new Set(ps.map(p=>p.color)).size,10);assert.throws(()=>r.add({name:'X'},inbox()),/cheia/);});
t('largada com bots completando 10 e corrida até o fim',()=>{const r=mk();const a=inbox(),b=inbox();const pa=r.add({name:'Ana'},a),pb=r.add({name:'Beto'},b);
 r.handle(pb,{t:'start'});assert.equal(r.phase,'lobby','não-host não inicia');
 r.handle(pa,{t:'set',ready:true});assert.equal(r.phase,'lobby');r.handle(pb,{t:'set',ready:true});assert.equal(r.phase,'countdown');
 const go=a.last('go');assert.equal(go.ents.length,10);assert.equal(go.ents.filter(e=>!e.human).length,8);
 NOW+=4300;r.tick();assert.equal(r.phase,'race');
 const T=r.race.T;const ea=r.race.ents.find(e=>e.id===pa.id);let P=ea.P;
 // Ana dirige pela linha central a 60 m/s; Beto fica parado
 let guard=0;while(r.phase==='race'&&guard++<20000){NOW+=50;P+=3;const q=Core.at(T,P,0);if(!ea.fin)r.handle(pa,{t:'st',x:q.x,y:q.y,z:q.z,h:q.h,v:60,n:.5});r.tick();}
 assert(a.last('fin'),'Ana terminou');assert.equal(a.a.filter(m=>m.t==='cp').length,3*Core.CP);
 const res=a.last('res');assert(res&&res.list.length===10);assert.equal(res.list.find(x=>x.id===pa.id).place,1);assert.equal(r.phase,'results');
 r.handle(pa,{t:'again'});assert.equal(r.phase,'lobby');});
t('anti-trapaça: teletransporte rejeitado, R (reposicionar) aceito',()=>{const r=mk();const a=inbox();const pa=r.add({name:'Ana'},a);r.handle(pa,{t:'start'});NOW+=4300;r.tick();
 const e=r.race.ents.find(e=>e.id===pa.id);const T=r.race.T;const far=Core.at(T,900,0);NOW+=50;r.handle(pa,{t:'st',x:far.x,y:0,z:far.z,h:0,v:50});
 assert(a.last('fix'),'recebeu correção');assert(e.P<0);const q=Core.at(T,e.P,0);NOW+=50;r.handle(pa,{t:'st',x:q.x,z:q.z,y:q.y,h:q.h,v:0,r:1});assert(Math.abs(e.lat)<.5);});
t('queda: vira bot e retoma com o mesmo token',()=>{const r=mk();const a=inbox(),b=inbox();const pa=r.add({name:'Ana'},a);r.add({name:'Beto'},b);r.handle(pa,{t:'start'});NOW+=4300;r.tick();
 const e=r.race.ents.find(e=>e.id===pa.id);r.disconnect(pa);assert.equal(e.ctrl,'bot');for(let i=0;i<40;i++){NOW+=50;r.tick();}assert(e.P>-5,'bot assumiu e andou');
 const a2=inbox();r.resume(pa.token,a2);assert.equal(e.ctrl,'human');assert(a2.last('go')&&a2.last('take'));});

t('regressao: carro nao anda pra tras no comeco (contagem regressiva)',()=>{
 // reproduz o bug: freio automatico na contagem caia no ramo de re do longStep
 for(const inp of [{thr:0,brk:0},{thr:1,brk:0},{thr:0,brk:1},{thr:1,brk:1,hb:true,ni:true}]){
  const di=Core.driveInputs(false,false,inp);assert.deepStrictEqual(di,{thr:0,brk:0,hb:false,ni:false});
  let vf=0,dist=0;for(let i=0;i<252;i++){vf=Core.longStep(vf,1/60,{...di,acc:24,top:74});dist+=vf/60;}
  assert.equal(vf,0);assert.equal(dist,0,'sem deslocamento na contagem');}
 // depois do GO: acelerador anda pra frente; freio parado da re (intencional)
 let vf=0;const go=Core.driveInputs(true,false,{thr:1,brk:0});
 for(let i=0;i<120;i++)vf=Core.longStep(vf,1/60,{...go,acc:24,top:74});assert(vf>15,'largada pra frente, vf='+vf);
 vf=0;const rev=Core.driveInputs(true,false,{thr:0,brk:1});
 for(let i=0;i<60;i++)vf=Core.longStep(vf,1/60,{...rev,acc:24,top:74});assert(vf<-5,'re intencional continua existindo');
 // sala: ninguem se move durante a contagem
 const r=mk();const a=inbox();const pa=r.add({name:'Ana'},a);r.handle(pa,{t:'start'});assert.equal(r.phase,'countdown');
 const P0=r.race.ents.map(e=>e.P);for(let i=0;i<60;i++){NOW+=50;r.tick();}
 assert.deepStrictEqual(r.race.ents.map(e=>e.P),P0,'grid parado na contagem');});


t('cidade aberta: grade, checkpoints, bots navegam e terminam',()=>{
 const T=Core.buildTrack('cidade');assert(T.open&&T.buildings.length>80&&T.colliders.length>80);
 assert(Core.streetDist(0,0)<0&&Core.streetDist(60,60)>20,'rua vs quarteirao');
 assert(Core.cityRoute(0,330,240,-360).length>=5,'rota BFS');
 let NOW2=NOW;const r=new Core.Room('CID',{map:'cidade',mode:'sprint',now:()=>NOW2});
 const a=inbox();const pa=r.add({name:'Ana'},a);r.handle(pa,{t:'start'});
 const go=a.last('go');assert(go.open&&go.totalCp===6&&go.ents.length===10);
 NOW2+=4300;r.tick();assert.equal(r.phase,'race');
 // Ana teletransporta: rejeitado; dirige ate cada checkpoint em linha reta valida
 const ea=r.race.ents.find(e=>e.id===pa.id);NOW2+=50;r.handle(pa,{t:'st',x:300,z:-300,y:0,h:0,v:50});assert(a.last('fix'),'teleporte rejeitado na cidade');
 let guard=0;while(r.phase==='race'&&guard++<30000){NOW2+=50;
  if(!ea.fin){const cp=Core.CITY.cps[Math.min(ea.cps,5)];const dx=cp[0]-ea.x,dz=cp[1]-ea.z,d=Math.hypot(dx,dz)||1;
   const step=Math.min(3,d);r.handle(pa,{t:'st',x:ea.x+dx/d*step,z:ea.z+dz/d*step,y:0,h:Math.atan2(dx,dz),v:60,n:.5});}
  r.tick();}
 assert(a.last('fin'),'Ana terminou a cidade');assert.equal(a.a.filter(m=>m.t==='cp').length,6);
 const bots=r.race.ents.filter(e=>!e.human);assert(bots.every(e=>e.cps>=3),'bots avancaram: '+bots.map(e=>e.cps));
 assert.equal(r.phase,'results');});

// WebSocket real
(async()=>{const srv=http.createServer((q,s)=>s.end('ok'));let other=0;srv.on('upgrade',(q,s)=>{other++;s.destroy();});corrida.attach(srv);await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
 const open=()=>new Promise((res,rej)=>{const w=new WebSocket('ws://127.0.0.1:'+port+'/corrida-ws');w.msgs=[];w.onmessage=e=>w.msgs.push(JSON.parse(e.data));w.onopen=()=>res(w);w.onerror=rej;});
 const wait=(w,tp,ms=6000)=>new Promise((res,rej)=>{const t0=Date.now();const iv=setInterval(()=>{const m=w.msgs.find(m=>m.t===tp);if(m){clearInterval(iv);res(m);}else if(Date.now()-t0>ms){clearInterval(iv);rej(Error('sem '+tp));}},20);});
 const a=await open();a.send(JSON.stringify({t:'create',name:'Ana',map:'gelo',mode:'sprint'}));const h=await wait(a,'hello');
 const b=await open();b.send(JSON.stringify({t:'join',code:h.code.toLowerCase(),name:'Beto'}));await wait(b,'hello');
 a.send(JSON.stringify({t:'start'}));const go=await wait(b,'go');assert.equal(go.map,'gelo');assert.equal(go.ents.length,10);
 const s=await wait(a,'s',8000);assert.equal(s.c.length,10);
 // outro caminho continua indo para os listeners antigos
 await new Promise(r=>{const w=new WebSocket('ws://127.0.0.1:'+port+'/ws');w.onerror=w.onclose=()=>r();});assert.equal(other,1);
 ok++;console.log('✓ WebSocket /corrida-ws ponta a ponta e /ws preservado');a.close();b.close();srv.close();console.log(`\n${ok} testes OK`);process.exit(0);
})().catch(e=>{console.error('✗',e);process.exit(1);});
