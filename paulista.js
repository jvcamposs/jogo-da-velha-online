'use strict';
// MAISON · Jogo da Paulista: WebSocket em /paulista-ws, salas por código até 10 jogadores.
// Simulação autoritativa no servidor (posição/progresso/velocidade a partir dos inputs
// e das stats do veículo). Eventos de pontuação do cliente são validados com limites
// de frequência, teto e sanidade. Vence quem pontua mais, não só quem chega primeiro.
// Preserva os outros listeners de upgrade (/ws do live.js e /corrida-ws do corrida.js).
const crypto=require('node:crypto');

const TOTAL=1450;            // metros até o trabalho (~1,45 km)
const LIMIT=210;             // segundos de relógio real (8h47 -> 9h00 na ficção)
const MAXP=10;
const VEHICLES={
 hatch:    {label:'Hatch',    accel:14,  top:38, steer:7.0, width:1.8,  len:4.2},
 sedan:    {label:'Sedan',    accel:13,  top:40, steer:6.2, width:1.85, len:4.7},
 suv:      {label:'SUV',      accel:12.5,top:39, steer:5.4, width:2.0,  len:4.8},
 picape:   {label:'Picape',   accel:12,  top:38, steer:5.2, width:2.05, len:5.3},
 esportivo:{label:'Esportivo',accel:19,  top:52, steer:8.0, width:1.9,  len:4.4},
 taxi:     {label:'Táxi',     accel:13.5,top:38, steer:6.5, width:1.85, len:4.6},
 moto:     {label:'Moto',     accel:20,  top:48, steer:9.5, width:0.8,  len:2.1},
};
const COLORS=['#c93135','#254bb9','#e9bb45','#ededed','#262d39','#3b928c','#e07b39','#7a4fa3'];
const BOTNAMES=['Bia','Caio','Duda','Edu','Fê','Gil','Hugo','Iara','Joca','Kika'];
const TRAFFIC=['leve','pesado','travada'];
const MODES=['carros','motos','misto'];
// Faixas de rolamento da avenida. Ciclofaixa fica em x≈-13, calçadas |x|>11,5:
// recolocar NUNCA pode mirar nesses x (era o bug do playtest: preso na ciclofaixa,
// o reset antigo escolhia a 'faixa' mais próxima sem validar/confirmar e sem tirar
// o carro de lá de forma perceptível).
const ROAD_LANES=[-9,-6,-3,0,3,6,9];
const EVENT_RULES={
 near:    {points:100, minGap:900,  cap:80, minSpeed:8},
 corridor:{points:150, minGap:900,  cap:80, minSpeed:8},
 crash:   {points:-150,minGap:700,  cap:200,minSpeed:0},
 redlight:{points:-100,minGap:3000, cap:20, minSpeed:4},
};
const rooms=new Map();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const code=()=>{let c;do{c=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('');}while(rooms.has(c));return c;};
const cleanName=n=>String(n||'Piloto').replace(/[<>&"']/g,'').trim().slice(0,16)||'Piloto';
const cleanColor=c=>COLORS.includes(c)?c:COLORS[0];

function send(c,o){if(!c||!c.open)return;const b=Buffer.from(JSON.stringify(o));let h;
 if(b.length<126)h=Buffer.from([129,b.length]);
 else if(b.length<65536)h=Buffer.from([129,126,b.length>>8,b.length&255]);
 else{h=Buffer.alloc(10);h[0]=129;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2);}
 try{c.socket.write(Buffer.concat([h,b]));}catch(_){}}
const bc=(r,m)=>r.players.forEach(p=>p.conn&&send(p.conn,m));

function forceVehicle(r,vehicle){
 if(r.mode==='motos')return 'moto';
 if(r.mode==='carros'&&vehicle==='moto')return 'hatch';
 return VEHICLES[vehicle]?vehicle:'hatch';
}
const lobbyMsg=r=>({t:'lobby',code:r.code,host:r.host,traffic:r.traffic,mode:r.mode,bots:r.bots,
 players:r.players.map(p=>({id:p.id,name:p.name,vehicle:p.vehicle,color:p.color,ready:p.ready,bot:p.bot}))});

function newRoom(opts={}){
 const r={code:code(),phase:'lobby',host:null,players:[],updated:Date.now(),
  traffic:TRAFFIC.includes(opts.traffic)?opts.traffic:'pesado',
  mode:MODES.includes(opts.mode)?opts.mode:'misto',
  bots:clamp(Number(opts.bots)||0,0,9),seed:0,goAt:0,results:null};
 rooms.set(r.code,r);return r;
}
function addPlayer(r,conn,name,vehicle,color){
 if(r.phase!=='lobby')throw Error('A partida já começou. Peça uma nova sala ao anfitrião.');
 if(r.players.filter(p=>!p.bot).length>=MAXP)throw Error('Sala cheia (10 jogadores).');
 const p={id:crypto.randomBytes(4).toString('hex'),name:cleanName(name),bot:false,conn,
  vehicle:forceVehicle(r,vehicle),color:cleanColor(color),ready:false,
  x:0,progress:0,speed:0,heading:0,score:0,combo:0,comboAt:0,finished:false,finishTime:null,
  keys:{},events:{},sidewalkT:0,skill:1,shieldUntil:0};
 r.players.push(p);if(!r.host)r.host=p.id;
 if(conn){conn.room=r;conn.player=p;send(conn,{t:'welcome',id:p.id,code:r.code});}
 return p;
}
function fillBots(r){
 const want=Math.min(MAXP,r.players.filter(p=>!p.bot).length+r.bots);
 let i=0;
 while(r.players.length<want){
  const pool=r.mode==='motos'?['moto']:r.mode==='carros'?['hatch','sedan','suv','picape','taxi','esportivo']
   :['hatch','sedan','suv','taxi','moto','picape','esportivo'];
  const p={id:'b'+i+'-'+crypto.randomBytes(2).toString('hex'),name:BOTNAMES[i%BOTNAMES.length]+' (CPU)',
   bot:true,conn:null,vehicle:pool[i%pool.length],color:COLORS[(i+2)%COLORS.length],ready:true,
   x:0,progress:0,speed:0,heading:0,score:0,combo:0,comboAt:0,finished:false,finishTime:null,
   keys:{},events:{},sidewalkT:0,shieldUntil:0,skill:.8+Math.random()*.25,phase:Math.random()*10,botEventAt:0};
  r.players.push(p);i++;
 }
}
function spawn(r){
 fillBots(r);
 r.phase='countdown';r.goAt=Date.now()+4000;r.seed=crypto.randomInt(1,2**31);r.results=null;
 r.players.forEach((p,i)=>{
  p.x=(i%3-1)*3.4;p.progress=-Math.floor(i/3)*8;p.speed=0;p.heading=0;p.score=0;
  p.combo=0;p.comboAt=0;p.finished=false;p.finishTime=null;p.keys={};p.events={};p.sidewalkT=0;p.shieldUntil=0;
 });
 bc(r,{t:'start',goAt:r.goAt,seed:r.seed,traffic:r.traffic,mode:r.mode,total:TOTAL,limit:LIMIT,
  players:r.players.map(p=>({id:p.id,name:p.name,vehicle:p.vehicle,color:p.color,bot:p.bot,x:p.x,progress:p.progress}))});
}
function ranking(r){
 return [...r.players].sort((a,b)=>b.score-a.score||b.progress-a.progress);
}
function finishRoom(r){
 r.phase='results';
 r.results=ranking(r).map((p,i)=>({id:p.id,name:p.name,vehicle:p.vehicle,color:p.color,bot:p.bot,
  place:i+1,score:p.score,finished:p.finished,time:p.finishTime,progress:Math.round(Math.min(p.progress,TOTAL))}));
 bc(r,{t:'results',rows:r.results});
}
function applyEvent(r,p,type){
 const rule=EVENT_RULES[type];if(!rule||p.finished||r.phase!=='race')return null;
 if(type==='crash'&&Date.now()<(p.shieldUntil||0))return null; // escudo pós-recolocar
 const now=Date.now();const st=p.events[type]||(p.events[type]={n:0,last:0});
 if(st.n>=rule.cap||now-st.last<rule.minGap)return null;
 if(p.speed<rule.minSpeed||p.progress<10)return null;
 st.n++;st.last=now;
 let pts=rule.points;
 if(type==='crash'){
  if(p.vehicle==='moto')pts=-250;
  p.combo=0;p.speed*=0.35;
 }else if(type==='near'||type==='corridor'){
  if(type==='corridor'&&p.vehicle!=='moto')pts=100;
  p.combo=(now-p.comboAt<4000)?Math.min(p.combo+1,8):1;
  p.comboAt=now;pts=Math.round(pts*(1+(p.combo-1)*0.25));
 }else if(type==='redlight'){p.combo=0;}
 p.score+=pts;
 return {type,points:pts,combo:p.combo,score:p.score};
}
function resetPlayer(r,p,now=Date.now()){
 // Teleporte autoritativo para o centro da faixa de rolamento válida mais próxima
 // e livre (sem outro jogador colado no mesmo trecho), alinhado à via, com
 // velocidade baixa segura e escudo breve contra colisão imediata.
 const occupied=lane=>r.players.some(q=>q!==p&&!q.finished&&
  Math.abs(q.progress-p.progress)<15&&Math.abs(q.x-lane)<2.3);
 const lane=[...ROAD_LANES].sort((a,b)=>
  (Math.abs(a-p.x)+(occupied(a)?100:0)+(Math.abs(a)===9?1.5:0))-
  (Math.abs(b-p.x)+(occupied(b)?100:0)+(Math.abs(b)===9?1.5:0)))[0];
 p.x=lane;p.heading=0;p.speed=5;p.sidewalkT=0;p.shieldUntil=now+2500;
 p.keys={...(p.keys||{}),left:false,right:false,steer:0,brake:false,hand:false};
 return {x:p.x,progress:p.progress,speed:p.speed,shieldMs:2500};
}
function handle(conn,m){
 let r=conn.room,p=conn.player;
 try{
  if(m.t==='solo'||m.t==='create'){
   r=newRoom(m);p=addPlayer(r,conn,m.name,m.vehicle,m.color);
   if(m.t==='solo'){if(r.bots===0)r.bots=5;spawn(r);}else bc(r,lobbyMsg(r));
   return;
  }
  if(m.t==='join'){
   r=rooms.get(String(m.code||'').toUpperCase().trim());
   if(!r)throw Error('Sala não encontrada. Confira o código.');
   p=addPlayer(r,conn,m.name,m.vehicle,m.color);bc(r,lobbyMsg(r));return;
  }
 }catch(e){send(conn,{t:'error',message:e.message});return;}
 if(!r||!p)return;r.updated=Date.now();
 const isHost=r.host===p.id;
 if(m.t==='config'&&isHost&&r.phase==='lobby'){
  if(TRAFFIC.includes(m.traffic))r.traffic=m.traffic;
  if(MODES.includes(m.mode)){r.mode=m.mode;r.players.forEach(q=>q.vehicle=forceVehicle(r,q.vehicle));}
  if(m.bots!==undefined)r.bots=clamp(Number(m.bots)||0,0,9);
  bc(r,lobbyMsg(r));
 }
 if(m.t==='vehicle'&&r.phase==='lobby'){
  p.vehicle=forceVehicle(r,m.vehicle);if(m.color)p.color=cleanColor(m.color);bc(r,lobbyMsg(r));
 }
 if(m.t==='ready'&&r.phase==='lobby'){
  p.ready=!!m.ready;bc(r,lobbyMsg(r));
  const hum=r.players.filter(q=>!q.bot);
  if(hum.length>1&&hum.every(q=>q.ready))spawn(r);
 }
 if(m.t==='go'&&isHost&&r.phase==='lobby')spawn(r);
 if(m.t==='input'&&!p.finished)
  p.keys={gas:!!m.gas,brake:!!m.brake,left:!!m.left,right:!!m.right,hand:!!m.hand,
   steer:Number.isFinite(m.steer)?clamp(m.steer,-1,1):undefined};
 if(m.t==='event'){
  const ev=applyEvent(r,p,String(m.type||''));
  if(ev)send(conn,{t:'scored',...ev});
 }
 if(m.t==='horn'&&r.phase==='race')bc(r,{t:'horn',id:p.id});
 if(m.t==='reset'&&(r.phase==='race'||r.phase==='countdown')&&!p.finished){
  const done=resetPlayer(r,p);
  send(conn,{t:'resetDone',...done});}
 if(m.t==='again'&&isHost&&r.phase==='results'){
  r.players=r.players.filter(q=>!q.bot&&q.conn);
  r.players.forEach(q=>q.ready=false);r.phase='lobby';bc(r,lobbyMsg(r));
 }
}
function stepBot(r,p,dt,now){
 const tx=6.5*Math.sin(p.progress/160+p.phase)+2.5*Math.sin(p.progress/47+p.phase*2);
 p.keys={gas:true,brake:false,left:false,right:false,hand:false,steer:clamp((tx-p.x)/3,-1,1)};
 if(now>p.botEventAt&&p.speed>10&&p.progress>30){
  p.botEventAt=now+2500+Math.random()*4500;
  const roll=Math.random();
  applyEvent(r,p,roll<0.62?'near':roll<0.8?(p.vehicle==='moto'?'corridor':'near'):roll<0.93?'crash':'redlight');
 }
}
function step(r,dt){
 const now=Date.now();
 if(r.phase==='countdown'&&now>=r.goAt)r.phase='race';
 if(r.phase!=='race')return;
 const elapsed=(now-r.goAt)/1000;
 for(const p of r.players){
  if(p.finished)continue;
  if(p.bot)stepBot(r,p,dt,now);
  const v=VEHICLES[p.vehicle],k=p.keys||{};
  const top=v.top*(p.bot?p.skill:1);
  let a=-p.speed*0.045;                            // arrasto aerodinâmico
  if(k.gas)a+=v.accel*(1-Math.max(p.speed,0)/(top*1.15));
  if(k.brake)a-=p.speed>0.6?26:11;                 // freia e, parado, engata a ré
  if(k.hand)a-=14*Math.sign(p.speed||1);
  p.speed=clamp(p.speed+a*dt,-8,top);              // ré até -8 m/s
  if(!k.gas&&!k.brake&&!k.hand){                   // resistência ao rolamento até parar
   const dec=2.2*dt;p.speed=Math.abs(p.speed)<=dec?0:p.speed-Math.sign(p.speed)*dec;}
  const steer=Number.isFinite(k.steer)?clamp(k.steer,-1,1):((k.right?1:0)-(k.left?1:0));
  const absSpeed=Math.abs(p.speed);
  const agility=v.steer*(absSpeed<1?0.12:0.3+0.7*Math.min(1,absSpeed/18))*(k.hand?1.35:1);
  p.x=clamp(p.x+steer*agility*dt*(p.speed<0?-1:1),-12.8,12.8); // limite físico antes das fachadas
  p.heading=steer*0.16*Math.min(1,absSpeed/15)*(p.speed<0?-1:1);
  if(Math.abs(p.x)>11.2&&absSpeed>2){              // calçada: multa só com veículo em movimento
   p.speed*=1-0.55*dt;p.sidewalkT+=dt;
   if(p.sidewalkT>=1){p.sidewalkT=0;p.score-=25;p.combo=0;
    if(p.conn)send(p.conn,{t:'scored',type:'sidewalk',points:-25,combo:0,score:p.score});}
  }else p.sidewalkT=0;
  p.progress=Math.max(-30,p.progress+p.speed*dt);
  if(p.progress>=TOTAL){
   p.progress=TOTAL;p.finished=true;p.finishTime=Math.round(elapsed*10)/10;
   const bonus=500+Math.max(0,Math.round((LIMIT-elapsed)*10));
   p.score+=bonus;
   if(p.conn)send(p.conn,{t:'scored',type:'finish',points:bonus,combo:p.combo,score:p.score});
  }
 }
 const rk=ranking(r);
 bc(r,{t:'state',elapsed:Math.round(elapsed*10)/10,timeLeft:Math.max(0,Math.round((LIMIT-elapsed)*10)/10),
  ranking:rk.map(p=>p.id),
  players:r.players.map(p=>[p.id,+p.x.toFixed(2),+p.progress.toFixed(1),+p.speed.toFixed(1),
   +p.heading.toFixed(3),p.score,p.finished?1:0])});
 const hum=r.players.filter(p=>!p.bot);
 const allDone=r.players.every(p=>p.finished);
 const humansDone=hum.length>0&&hum.every(p=>p.finished);
 if(allDone||elapsed>=LIMIT||(humansDone&&elapsed>Math.max(...hum.map(p=>p.finishTime||0))+12))
  finishRoom(r);
}
let timer=null;
function attach(srv){
 const old=srv.listeners('upgrade').slice();srv.removeAllListeners('upgrade');
 srv.on('upgrade',(req,socket,head)=>{
  if((req.url||'').split('?')[0]!=='/paulista-ws'){
   if(!old.length)return socket.destroy();
   for(const f of old)f.call(srv,req,socket,head);
   return;
  }
  const key=req.headers['sec-websocket-key'];if(!key)return socket.destroy();
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
  socket.setNoDelay(true);
  const conn={socket,open:true,buf:Buffer.alloc(0),room:null,player:null};
  socket.on('data',d=>{
   conn.buf=Buffer.concat([conn.buf,d]);
   if(conn.buf.length>65536)return socket.destroy();
   while(conn.buf.length>=2){
    const b=conn.buf,op=b[0]&15;let len=b[1]&127,o=2;
    if(len===126){if(b.length<4)break;len=b.readUInt16BE(2);o=4;}
    else if(len===127)return socket.destroy();
    if(b.length<o+4+len)break;
    const mask=b.subarray(o,o+4),data=Buffer.from(b.subarray(o+4,o+4+len));
    for(let i=0;i<data.length;i++)data[i]^=mask[i&3];
    conn.buf=b.subarray(o+4+len);
    if(op===8)return socket.end();
    if(op===9){try{socket.write(Buffer.from([0x8a,0]));}catch(_){}continue;}
    if(op!==1)continue;
    try{handle(conn,JSON.parse(data.toString()));}catch(_){}
   }
  });
  const close=()=>{
   if(!conn.open)return;conn.open=false;
   const p=conn.player,r=conn.room;if(!p||!r)return;p.conn=null;
   if(r.phase==='lobby'){
    r.players=r.players.filter(q=>q!==p);
    if(r.host===p.id)r.host=(r.players.find(q=>!q.bot)||{}).id||null;
    bc(r,lobbyMsg(r));
   }else if(!p.finished){p.bot=true;p.skill=0.85;p.phase=Math.random()*10;p.botEventAt=0;}
   if(!r.players.some(q=>q.conn))rooms.delete(r.code);
  };
  socket.on('close',close);socket.on('error',close);
 });
 if(!timer){
  timer=setInterval(()=>{
   for(const [c,r] of rooms){try{step(r,0.05);}catch(e){console.error('paulista tick',c,e.message);}
    if(Date.now()-r.updated>3600e3&&r.phase!=='race')rooms.delete(c);}
  },50);
  timer.unref();
 }
 return srv;
}
module.exports={attach,rooms,VEHICLES,TOTAL,LIMIT,ROAD_LANES,_:{newRoom,addPlayer,spawn,step,applyEvent,forceVehicle,ranking,resetPlayer}};
