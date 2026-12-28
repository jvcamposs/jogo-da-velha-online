'use strict';
// MAISON STREET LEGENDS: WebSocket isolado em /corrida-ws; preserva /ws dos outros jogos.
const crypto=require('node:crypto');
const rooms=new Map(), peers=new Set();
const modes=['cidade','rodovia','gelo','terra','porto','serra'];
const colors=['#254bb9','#c93135','#efb833','#f5f5f5','#242b32','#27988c','#8e4cba','#d36b27','#656b78','#b6c5d2'];
const rnd=()=>crypto.randomBytes(4).readUInt32BE(0)/4294967296;
const names=['Raven','Kiro','Maya','Atlas','Sol','Vex','Iris','Cobra','Nero','Lux'];
const code=()=>Array.from({length:5},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(rnd()*32)]).join('');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function send(p,obj){if(!p||!p.open)return;const b=Buffer.from(JSON.stringify(obj));const h=b.length<126?Buffer.from([129,b.length]):Buffer.from([129,126,b.length>>8,b.length&255]);try{p.socket.write(Buffer.concat([h,b]));}catch(_){}}
function broadcast(r,m){for(const p of r.players)if(p.conn)send(p.conn,m);}
function roomState(r){return {t:'lobby',code:r.code,host:r.host,map:r.map,mode:r.mode,phase:r.phase,players:r.players.map(p=>({id:p.id,name:p.name,color:p.color,model:p.model,ready:p.ready,bot:p.bot,online:!!p.conn}))};}
function bots(r){let i=0;while(r.players.length<10){r.players.push({id:'b'+i,name:names[i],bot:true,model:i%6,color:colors[(i+2)%10],ready:true,conn:null});i++;}}
function spawn(r){r.phase='countdown';r.goAt=Date.now()+4200;r.results=[];r.players.forEach((p,i)=>{p.x=(i%2?2.4:-2.4);p.z=-(Math.floor(i/2)*8+10);p.v=0;p.heading=0;p.progress=0;p.nitro=1;p.cp=0;p.finished=false;p.finishTime=0;p.keys={};});broadcast(r,{t:'start',goAt:r.goAt,map:r.map,mode:r.mode,players:r.players.map(p=>({id:p.id,x:p.x,z:p.z,model:p.model,color:p.color,name:p.name}))});}
function makeRoom(){let c=code();while(rooms.has(c))c=code();const r={code:c,map:'cidade',mode:'sprint',phase:'lobby',host:null,players:[],goAt:0,results:[],updated:Date.now()};rooms.set(c,r);return r;}
function add(r,p,name){if(r.phase!=='lobby'||r.players.length>=10)throw Error('Sala cheia ou corrida iniciada');p.id=crypto.randomBytes(4).toString('hex');p.name=String(name||'Piloto').replace(/[<>]/g,'').slice(0,16);p.model=0;p.color=colors[r.players.length%colors.length];p.ready=false;p.bot=false;p.conn=null;r.players.push(p);if(!r.host)r.host=p.id;return p;}
function handle(conn,m){if(!m||typeof m!=='object')return;let r=conn.room,p=conn.player;
 if(m.t==='create'||m.t==='join'){try{r=m.t==='create'?makeRoom():rooms.get(String(m.code||'').toUpperCase());if(!r)throw Error('Sala não encontrada');p=add(r,{},m.name);p.conn=conn;conn.room=r;conn.player=p;send(conn,{t:'welcome',id:p.id,code:r.code});broadcast(r,roomState(r));}catch(e){send(conn,{t:'error',message:e.message});}return;}
 if(m.t==='solo'){r=makeRoom();p=add(r,{},m.name);p.conn=conn;conn.room=r;conn.player=p;r.map=m.map&&modes.includes(m.map)?m.map:'cidade';r.mode=m.mode==='circuito'?'circuito':'sprint';bots(r);send(conn,{t:'welcome',id:p.id,code:r.code});spawn(r);return;}
 if(!r||!p)return;r.updated=Date.now();
 if(m.t==='setup'&&r.phase==='lobby'){if(Number.isInteger(m.model)&&m.model>=0&&m.model<6)p.model=m.model;if(colors.includes(m.color))p.color=m.color;if(typeof m.ready==='boolean')p.ready=m.ready;if(r.host===p.id){if(modes.includes(m.map))r.map=m.map;if(['sprint','circuito'].includes(m.mode))r.mode=m.mode;}broadcast(r,roomState(r));if(r.players.length>1&&r.players.every(q=>q.ready))spawn(r);}
 if(m.t==='go'&&r.host===p.id&&r.phase==='lobby'){bots(r);spawn(r);}
 if(m.t==='input'&&r.phase==='race'&&!p.finished){p.keys={gas:!!m.gas,brake:!!m.brake,left:!!m.left,right:!!m.right,drift:!!m.drift,nitro:!!m.nitro};}
 if(m.t==='reset'&&r.phase==='race'){p.x=0;p.v=0;}
 if(m.t==='again'&&r.host===p.id&&r.phase==='results'){r.players=r.players.filter(q=>!q.bot);r.players.forEach(q=>q.ready=false);r.phase='lobby';broadcast(r,roomState(r));}
}
function step(r,dt){if(r.phase==='countdown'&&Date.now()>=r.goAt)r.phase='race';if(r.phase!=='race')return;
 const total=r.mode==='circuito'?3*1200:1600;
 for(const p of r.players){if(p.finished)continue;
  if(p.bot){p.keys={gas:true,left:false,right:false,drift:false,nitro:p.nitro>.5&&p.v>35};const target=2.8*Math.sin(p.progress/130+p.model);p.keys.left=p.x>target+.35;p.keys.right=p.x<target-.35;}
  const k=p.keys||{},acc=k.gas?30:0,dec=k.brake?52:0;let v=p.v;
  v=clamp(v+(acc-dec-3-v*.03+(k.nitro&&p.nitro>0?18:0))*dt,0,k.nitro?95:78);
  const steer=(k.right?1:0)-(k.left?1:0);p.x=clamp(p.x+steer*dt*(4+v*.07)*(k.drift?1.4:1),-9,9);p.heading=steer*.13;p.v=v;
  if(k.nitro&&p.nitro>0)p.nitro=clamp(p.nitro-dt*.25,0,1);else p.nitro=clamp(p.nitro+dt*(k.drift?.11:.025),0,1);
  p.progress+=v*dt;p.cp=Math.min(10,Math.floor(p.progress/(total/10)));
  if(p.progress>=total){p.progress=total;p.finished=true;p.finishTime=Date.now()-r.goAt;r.results.push(p);broadcast(r,{t:'finish',id:p.id,place:r.results.length,time:p.finishTime});}}
 const ranking=[...r.players].sort((a,b)=>a.finished&&b.finished?a.finishTime-b.finishTime:a.finished?-1:b.finished?1:b.progress-a.progress);
 broadcast(r,{t:'state',now:Date.now(),total,ranking:ranking.map(p=>p.id),cars:r.players.map(p=>[p.id,+p.x.toFixed(2),+p.progress.toFixed(2),+p.v.toFixed(2),+p.heading.toFixed(3),+p.nitro.toFixed(2),p.cp,p.finished?1:0])});
 if(r.players.every(p=>p.finished)||(r.results.length&&Date.now()-r.goAt>110000)){r.phase='results';broadcast(r,{t:'results',rows:ranking.map((p,i)=>({id:p.id,name:p.name,place:i+1,time:p.finishTime||null}))});}}
let timer;
function attach(srv){const old=srv.listeners('upgrade').slice();srv.removeAllListeners('upgrade');srv.on('upgrade',(req,socket,head)=>{
 if((req.url||'').split('?')[0]!=='/corrida-ws'){if(!old.length){socket.destroy();return;}for(const f of old)f.call(srv,req,socket,head);return;}
 const key=req.headers['sec-websocket-key'];if(!key)return socket.destroy();const hash=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+hash+'\r\n\r\n');
 const conn={socket,open:true,buf:Buffer.alloc(0),room:null,player:null};peers.add(conn);
 socket.on('data',d=>{conn.buf=Buffer.concat([conn.buf,d]);if(conn.buf.length>65536){socket.destroy();return;}while(conn.buf.length>=2){const b=conn.buf,op=b[0]&15;let len=b[1]&127,o=2;if(len===126){if(b.length<4)break;len=b.readUInt16BE(2);o=4;}else if(len===127){socket.destroy();return;}if(!(b[1]&128)){socket.destroy();return;}if(b.length<o+4+len)break;const mask=b.subarray(o,o+4),data=Buffer.from(b.subarray(o+4,o+4+len));for(let i=0;i<data.length;i++)data[i]^=mask[i%4];conn.buf=b.subarray(o+4+len);if(op===8){socket.end();return;}if(op===9){socket.write(Buffer.from([0x8a,0]));continue;}if(op!==1)continue;try{handle(conn,JSON.parse(data.toString()));}catch(_){}}});
 const close=()=>{if(!conn.open)return;conn.open=false;peers.delete(conn);if(conn.player){conn.player.conn=null;conn.player.bot=true;conn.player.keys={gas:true};if(conn.room&&conn.room.host===conn.player.id){const q=conn.room.players.find(p=>p.conn);if(q)conn.room.host=q.id;}if(conn.room&&conn.room.phase==='lobby')broadcast(conn.room,roomState(conn.room));}};socket.on('close',close);socket.on('error',close);
 });if(!timer){timer=setInterval(()=>{for(const [id,r] of rooms){step(r,.05);if(Date.now()-r.updated>3600000)rooms.delete(id);}},50);timer.unref();}return srv;}
module.exports={attach,rooms};
