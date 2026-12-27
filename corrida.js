'use strict';
/* NEON RUSH · servidor de corrida do MAISON
   WebSocket próprio (sem dependências) em /corrida-ws, salas de até 10 pilotos,
   servidor autoritativo para largada, checkpoints, voltas e ranking.
   Uso no server.js:  live.attach(srv);require('./corrida').attach(srv); */
const crypto=require('node:crypto'),path=require('node:path');
const Core=require(path.join(__dirname,'a','corrida-pistas.js'));
const rooms=new Map();
const ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode=()=>{let c;do{c=Array.from({length:5},()=>ALPH[crypto.randomInt(ALPH.length)]).join('');}while(rooms.has(c));return c;};
const GUID='258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function frame(str){const data=Buffer.from(str);const n=data.length;let h;
 if(n<126){h=Buffer.alloc(2);h[1]=n;}else if(n<65536){h=Buffer.alloc(4);h[1]=126;h.writeUInt16BE(n,2);}else{h=Buffer.alloc(10);h[1]=127;h.writeBigUInt64BE(BigInt(n),2);}
 h[0]=0x81;return Buffer.concat([h,data]);}
function ctl(op,payload=Buffer.alloc(0)){const h=Buffer.from([0x80|op,payload.length]);return Buffer.concat([h,payload]);}

function accept(req,socket){
 const key=req.headers['sec-websocket-key'];if(!key){socket.destroy();return;}
 const acc=crypto.createHash('sha1').update(key+GUID).digest('base64');
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
 socket.setNoDelay(true);socket.setTimeout(0);
 const conn={socket,buf:Buffer.alloc(0),frag:null,alive:true,room:null,player:null,closed:false,count:0,win:Date.now(),last:Date.now()};
 conn.send=o=>{if(conn.closed||socket.destroyed)return;try{socket.write(frame(JSON.stringify(o)));}catch(e){}};
 socket.on('data',d=>{conn.last=Date.now();conn.buf=Buffer.concat([conn.buf,d]);if(conn.buf.length>1<<20)return close(conn);parse(conn);});
 socket.on('close',()=>close(conn));socket.on('error',()=>close(conn));
 conns.add(conn);}
const conns=new Set();
function parse(c){for(;;){const b=c.buf;if(b.length<2)return;const fin=b[0]&0x80,op=b[0]&0x0f,masked=b[1]&0x80;let len=b[1]&0x7f,o=2;
 if(len===126){if(b.length<4)return;len=b.readUInt16BE(2);o=4;}else if(len===127){if(b.length<10)return;const big=b.readBigUInt64BE(2);if(big>65536n)return close(c);len=Number(big);o=10;}
 if(!masked)return close(c);if(b.length<o+4+len)return;const mask=b.subarray(o,o+4);const data=Buffer.from(b.subarray(o+4,o+4+len));for(let i=0;i<data.length;i++)data[i]^=mask[i&3];
 c.buf=b.subarray(o+4+len);
 if(op===8){try{c.socket.write(ctl(8));}catch(e){}return close(c);}
 if(op===9){try{c.socket.write(ctl(10,data.subarray(0,125)));}catch(e){}continue;}
 if(op===10)continue;
 if(op===1||op===2){if(fin)onText(c,data.toString('utf8'));else c.frag=[data];continue;}
 if(op===0&&c.frag){c.frag.push(data);if(fin){const all=Buffer.concat(c.frag);c.frag=null;onText(c,all.toString('utf8'));}continue;}}}
function close(c){if(c.closed)return;c.closed=true;conns.delete(c);try{c.socket.destroy();}catch(e){}if(c.room&&c.player)c.room.disconnect(c.player);}

function onText(c,txt){const now=Date.now();if(now-c.win>1000){c.win=now;c.count=0;}if(++c.count>80)return;if(txt.length>4096)return;
 let m;try{m=JSON.parse(txt);}catch(e){return;}if(!m||typeof m!=='object')return;
 try{
  if(!c.player){
   if(m.t==='create'){if(rooms.size>=200)throw Error('Servidor cheio. Tente em instantes.');const code=newCode();const r=new Core.Room(code,{map:m.map,mode:m.mode,bots:m.bots!==false,token:()=>crypto.randomBytes(16).toString('hex')});rooms.set(code,r);c.room=r;c.player=r.add(m,c.send);return;}
   if(m.t==='join'||m.t==='resume'){const r=rooms.get(String(m.code||'').toUpperCase().trim());if(!r)throw Error('Sala não encontrada. Confira o código.');
    c.player=m.t==='join'?r.add(m,c.send):r.resume(String(m.token||''),c.send);c.room=r;return;}
   if(m.t==='ping'){c.send({t:'pong',c:m.c,srv:Date.now()});return;}
   return;}
  if(m.t==='leave'){const r=c.room,p=c.player;c.room=null;c.player=null;r.disconnect(p);r.players.delete(p.id);if(r.host===p.id){const nx=r.humans().find(q=>q.online);r.host=nx?nx.id:null;}r.lobby();return;}
  c.room.handle(c.player,m);
 }catch(e){c.send({t:'err',m:e.message||'Erro'});}}

let timer=null;
function loop(){for(const [code,r] of rooms){let empty=false;try{empty=r.tick();}catch(e){console.error('corrida tick',code,e.message);}
  if(empty){if(!r.idleSince)r.idleSince=Date.now();else if(Date.now()-r.idleSince>30000)rooms.delete(code);}else r.idleSince=null;}
 const now=Date.now();for(const c of conns){if(now-c.last>40000)close(c);else if(now-c.last>15000){try{c.socket.write(ctl(9));}catch(e){}}}}
function attach(srv){
 const prev=srv.listeners('upgrade').slice();srv.removeAllListeners('upgrade');
 srv.on('upgrade',(req,socket,head)=>{let p='';try{p=new URL(req.url,'http://x').pathname;}catch(e){}
  if(p==='/corrida-ws')return accept(req,socket);
  if(!prev.length)return socket.destroy();for(const l of prev)l.call(srv,req,socket,head);});
 if(!timer){timer=setInterval(loop,Core.TICK);timer.unref();}
 return srv;}
module.exports={attach,rooms,Core};
