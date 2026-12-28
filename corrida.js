'use strict';
// MAISON Asphalt Legends: WebSocket em /corrida-ws; preserva os outros listeners (ex.: /ws).
const crypto=require('node:crypto');
const rooms=new Map();
const MAPS=['cidade','rodovia','gelo','terra','porto','serra'];
const COLORS=['#254bb9','#c93135','#e9bb45','#ededed','#262d39','#3b928c'];
const NAMES=['Raven','Kiro','Maya','Atlas','Sol','Vex','Iris','Cobra','Nero','Lux'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const code=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('');
function send(c,o){if(!c||!c.open)return;const b=Buffer.from(JSON.stringify(o));let h;if(b.length<126)h=Buffer.from([129,b.length]);else if(b.length<65536)h=Buffer.from([129,126,b.length>>8,b.length&255]);else{h=Buffer.alloc(10);h[0]=129;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2);}try{c.socket.write(Buffer.concat([h,b]));}catch(_){}}
const bc=(r,m)=>r.players.forEach(p=>p.conn&&send(p.conn,m));
const lobby=r=>({t:'lobby',code:r.code,host:r.host,map:r.map,mode:r.mode,players:r.players.map(p=>({id:p.id,name:p.name,model:p.model,color:p.color,ready:p.ready,bot:p.bot}))});
function fill(r){let i=0;while(r.players.length<10){r.players.push({id:'b'+i,name:NAMES[i%10],bot:true,model:i%6,color:COLORS[(i+1)%6],ready:true,conn:null});i++;}}
function spawn(r){r.phase='countdown';r.goAt=Date.now()+4000;r.results=[];r.total=r.mode==='circuito'?3600:1600;
 r.players.forEach((p,i)=>{p.x=i%2?3:-3;p.progress=-Math.floor(i/2)*9;p.v=0;p.heading=0;p.nitro=1;p.finished=false;p.finishTime=0;p.keys={};p.skill=.85+Math.random()*.2;});
 bc(r,{t:'start',goAt:r.goAt,map:r.map,mode:r.mode,total:r.total,players:r.players.map(p=>({id:p.id,name:p.name,model:p.model,color:p.color,x:p.x,progress:p.progress}))});}
function newRoom(){let c=code();while(rooms.has(c))c=code();const r={code:c,map:'cidade',mode:'sprint',phase:'lobby',host:null,players:[],updated:Date.now()};rooms.set(c,r);return r;}
function addP(r,conn,name){if(r.phase!=='lobby'||r.players.filter(p=>!p.bot).length>=10)throw Error('Sala cheia ou corrida em andamento');const p={id:crypto.randomBytes(4).toString('hex'),name:String(name||'Piloto').replace(/[<>]/g,'').slice(0,16)||'Piloto',model:0,color:COLORS[r.players.length%6],ready:false,bot:false,conn};r.players.push(p);if(!r.host)r.host=p.id;conn.room=r;conn.player=p;send(conn,{t:'welcome',id:p.id,code:r.code});return p;}
function handle(conn,m){let r=conn.room,p=conn.player;
 try{
 if(m.t==='solo'){r=newRoom();p=addP(r,conn,m.name);if(MAPS.includes(m.map))r.map=m.map;r.mode=m.mode==='circuito'?'circuito':'sprint';if(Number.isInteger(m.model))p.model=clamp(m.model,0,5);fill(r);spawn(r);return;}
 if(m.t==='create'){r=newRoom();p=addP(r,conn,m.name);if(MAPS.includes(m.map))r.map=m.map;r.mode=m.mode==='circuito'?'circuito':'sprint';if(Number.isInteger(m.model))p.model=clamp(m.model,0,5);bc(r,lobby(r));return;}
 if(m.t==='join'){r=rooms.get(String(m.code||'').toUpperCase());if(!r)throw Error('Sala não encontrada');p=addP(r,conn,m.name);if(Number.isInteger(m.model))p.model=clamp(m.model,0,5);bc(r,lobby(r));return;}
 }catch(e){send(conn,{t:'error',message:e.message});return;}
 if(!r||!p)return;r.updated=Date.now();
 if(m.t==='ready'&&r.phase==='lobby'){p.ready=!!m.ready;bc(r,lobby(r));const hum=r.players.filter(q=>!q.bot);if(hum.length>1&&hum.every(q=>q.ready)){fill(r);spawn(r);}}
 if(m.t==='go'&&r.host===p.id&&r.phase==='lobby'){fill(r);spawn(r);}
 if(m.t==='input'&&!p.finished)p.keys={gas:!!m.gas,brake:!!m.brake,left:!!m.left,right:!!m.right,drift:!!m.drift,nitro:!!m.nitro};
 if(m.t==='reset'&&r.phase==='race'){p.x=0;p.v=Math.min(p.v,20);}
 if(m.t==='again'&&r.host===p.id&&r.phase==='results'){r.players=r.players.filter(q=>!q.bot&&q.conn);r.players.forEach(q=>q.ready=false);r.phase='lobby';bc(r,lobby(r));}
}
function step(r,dt){if(r.phase==='countdown'&&Date.now()>=r.goAt)r.phase='race';if(r.phase!=='race')return;
 for(const p of r.players){if(p.finished)continue;
  if(p.bot){const tx=3.5*Math.sin(p.progress/140+p.model);p.keys={gas:true,left:p.x>tx+.4,right:p.x<tx-.4,nitro:p.nitro>.6&&p.v>30};}
  const k=p.keys||{},top=(k.nitro&&p.nitro>0?92:74)*(p.bot?p.skill:1);
  p.v=clamp(p.v+((k.gas?28:0)-(k.brake?55:0)-4-p.v*.02+(k.nitro&&p.nitro>0?20:0))*dt,0,top);
  const st=(k.right?1:0)-(k.left?1:0);p.x=clamp(p.x+st*dt*(5+p.v*.08)*(k.drift?1.4:1),-10,10);p.heading=-st*.14;
  if(Math.abs(p.x)>=10)p.v*=.97;
  p.nitro=k.nitro&&p.nitro>0?clamp(p.nitro-dt*.28,0,1):clamp(p.nitro+dt*(k.drift&&p.v>20?.15:.03),0,1);
  p.progress+=p.v*dt; // sempre para a frente: largada não volta
  if(p.progress>=r.total){p.finished=true;p.finishTime=Date.now()-r.goAt;r.results.push(p);}}
 const rk=[...r.players].sort((a,b)=>a.finished&&b.finished?a.finishTime-b.finishTime:a.finished?-1:b.finished?1:b.progress-a.progress);
 bc(r,{t:'state',ranking:rk.map(p=>p.id),cars:r.players.map(p=>[p.id,+p.x.toFixed(2),+p.progress.toFixed(2),+p.v.toFixed(2),p.heading,+p.nitro.toFixed(2)])});
 const hum=r.players.filter(p=>!p.bot);
 if(r.players.every(p=>p.finished)||(hum.length&&hum.every(p=>p.finished)&&Date.now()-r.results[r.results.length-1].finishTime-r.goAt>8000)||Date.now()-r.goAt>240000){
  r.phase='results';bc(r,{t:'results',rows:rk.map((p,i)=>({id:p.id,name:p.name,place:i+1,time:p.finished?p.finishTime:null}))});}}
let timer;
function attach(srv){const old=srv.listeners('upgrade').slice();srv.removeAllListeners('upgrade');
 srv.on('upgrade',(req,socket,head)=>{
  if((req.url||'').split('?')[0]!=='/corrida-ws'){if(!old.length)return socket.destroy();for(const f of old)f.call(srv,req,socket,head);return;}
  const key=req.headers['sec-websocket-key'];if(!key)return socket.destroy();
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
  const conn={socket,open:true,buf:Buffer.alloc(0),room:null,player:null};
  socket.on('data',d=>{conn.buf=Buffer.concat([conn.buf,d]);if(conn.buf.length>65536)return socket.destroy();
   while(conn.buf.length>=2){const b=conn.buf,op=b[0]&15;let len=b[1]&127,o=2;if(len===126){if(b.length<4)break;len=b.readUInt16BE(2);o=4;}else if(len===127)return socket.destroy();
    if(b.length<o+4+len)break;const mask=b.subarray(o,o+4),data=Buffer.from(b.subarray(o+4,o+4+len));for(let i=0;i<data.length;i++)data[i]^=mask[i&3];conn.buf=b.subarray(o+4+len);
    if(op===8)return socket.end();if(op===9){socket.write(Buffer.from([0x8a,0]));continue;}if(op!==1)continue;
    try{handle(conn,JSON.parse(data.toString()));}catch(_){}}});
  const close=()=>{if(!conn.open)return;conn.open=false;const p=conn.player,r=conn.room;if(!p||!r)return;p.conn=null;
   if(r.phase==='lobby'){r.players=r.players.filter(q=>q!==p);if(r.host===p.id)r.host=(r.players.find(q=>!q.bot)||{}).id||null;bc(r,lobby(r));}else{p.bot=true;p.skill=.9;}
   if(!r.players.some(q=>q.conn))rooms.delete(r.code);};
  socket.on('close',close);socket.on('error',close);});
 if(!timer){timer=setInterval(()=>{for(const [c,r] of rooms){step(r,.05);if(Date.now()-r.updated>3600e3)rooms.delete(c);}},50);timer.unref();}
 return srv;}
module.exports={attach,rooms};
