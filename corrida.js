'use strict';
// MAISON · Midnight Rush — corrida online PvP (até 10 corredores, humanos + virtuais).
// Módulo autônomo: WebSocket próprio em /corrida-ws (sem dependências). Integração: require('./corrida').attach(httpServer).
const crypto=require('crypto');
/* ---------------- mapa (idêntico ao cliente) ---------------- */
const N=7,CELL=72,ROAD=16,MAXP=10,TICK=1000/15;
const nodePos=(i,j)=>[i*CELL,j*CELL];
const rnd=n=>crypto.randomInt(n);
/* ---------------- WebSocket mínimo (RFC 6455) ---------------- */
function wsAccept(req,socket){const key=req.headers['sec-websocket-key'];if(!key){socket.destroy();return null;}
 const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');socket.setNoDelay(true);
 const ws={socket,open:true,onmsg:null,onclose:null,buf:Buffer.alloc(0),
  send(obj){if(!this.open)return;const p=Buffer.from(typeof obj==='string'?obj:JSON.stringify(obj));let h;if(p.length<126)h=Buffer.from([0x81,p.length]);else if(p.length<65536){h=Buffer.alloc(4);h[0]=0x81;h[1]=126;h.writeUInt16BE(p.length,2);}else{h=Buffer.alloc(10);h[0]=0x81;h[1]=127;h.writeBigUInt64BE(BigInt(p.length),2);}try{socket.write(Buffer.concat([h,p]));}catch(e){}},
  close(){if(!this.open)return;this.open=false;try{socket.end(Buffer.from([0x88,0]));}catch(e){}if(this.onclose)this.onclose();}};
 socket.on('data',d=>{ws.buf=Buffer.concat([ws.buf,d]);if(ws.buf.length>1<<20)return ws.close();
  for(;;){const b=ws.buf;if(b.length<2)return;const op=b[0]&15,masked=b[1]&128;let len=b[1]&127,o=2;if(len===126){if(b.length<4)return;len=b.readUInt16BE(2);o=4;}else if(len===127){if(b.length<10)return;len=Number(b.readBigUInt64BE(2));o=10;}
   if(len>65536)return ws.close();const mo=o;if(masked)o+=4;if(b.length<o+len)return;let p=b.subarray(o,o+len);if(masked){const m=b.subarray(mo,mo+4);p=Buffer.from(p);for(let i=0;i<p.length;i++)p[i]^=m[i&3];}ws.buf=b.subarray(o+len);
   if(op===8)return ws.close();if(op===9){try{socket.write(Buffer.concat([Buffer.from([0x8a,p.length]),p]));}catch(e){}continue;}
   if(op===1&&ws.onmsg){let m;try{m=JSON.parse(p.toString('utf8'));}catch(e){continue;}try{ws.onmsg(m);}catch(e){console.error('corrida msg',e.message);}}}});
 const end=()=>{if(ws.open){ws.open=false;if(ws.onclose)ws.onclose();}};socket.on('close',end);socket.on('error',end);return ws;}
/* ---------------- rotas ---------------- */
const manhattan=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
function makeRoute(mode){const pts=[];let cur=[1+rnd(N-1),1+rnd(N-1)];const start=cur.slice();const count=mode==='circuito'?5:7;
 while(pts.length<count){const c=[rnd(N+1),rnd(N+1)];const prev=pts.length?pts[pts.length-1]:start;if(manhattan(c,prev)<3||pts.some(p=>p[0]===c[0]&&p[1]===c[1]))continue;if(mode==='circuito'&&pts.length===count-1&&manhattan(c,start)<2)continue;pts.push(c);}
 if(mode==='circuito')pts.push(start.slice());
 // direção de largada: alinhar a grade atrás da largada, no eixo do 1º trecho
 const f=pts[0];let ax=f[0]!==start[0]?0:1;let dir=Math.sign((ax?f[1]-start[1]:f[0]-start[0]))||1;
 if((ax?start[1]:start[0])-dir<0||(ax?start[1]:start[0])-dir>N){ax=1-ax;dir=1;} // garante espaço atrás
 return {start,cps:pts,ax,dir,laps:mode==='circuito'?2:1,mode};}
// caminho por ruas (interseções) entre dois nós
function pathNodes(a,b){const out=[];let [x,y]=a;const xf=rnd(2)===0;const stepX=()=>{while(x!==b[0]){x+=Math.sign(b[0]-x);out.push([x,y]);}};const stepY=()=>{while(y!==b[1]){y+=Math.sign(b[1]-y);out.push([x,y]);}};if(xf){stepX();stepY();}else{stepY();stepX();}return out;}
function gridSlot(route,k){const [sx,sy]=nodePos(...route.start);const row=Math.floor(k/2),lane=k%2?3.4:-3.4;const back=12+row*8;
 if(route.ax===0)return {x:sx-route.dir*back,z:sy+lane*route.dir,yaw:route.dir>0?-Math.PI/2:Math.PI/2};return {x:sx-lane*route.dir,z:sy-route.dir*back,yaw:route.dir>0?Math.PI:0};}
/* ---------------- salas ---------------- */
const rooms=new Map();const ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode=()=>{let c;do{c=Array.from({length:5},()=>ALPH[rnd(ALPH.length)]).join('');}while(rooms.has(c));return c;};
const BOTN=['Kaito','Vex','Luna','Dante','Rina','Bruno','Yuki','Nova','Rex','Sasha','Tito','Mila'];
const CARS=['kaiju','vortex','muscle','rally','phantom','coupe'];
const COLORS=['#ffbf1f','#e8293b','#1ec8ff','#a25cff','#2fe39a','#ff6a1a','#f4f4f4','#ff3ea5','#1d3fd6','#9aa3ad'];
const clean=s=>String(s||'').replace(/[<>&"']/g,'').trim().slice(0,16)||'Piloto';
function roomMsg(r){return {t:'room',code:r.code,phase:r.phase,host:r.host,mode:r.mode,players:r.players.map(p=>({id:p.id,name:p.name,bot:!!p.bot,car:p.car,color:p.color,online:p.bot||!!(p.ws&&p.ws.open)}))};}
const bcast=(r,m)=>{const s=JSON.stringify(m);for(const p of r.players)if(p.ws&&p.ws.open)p.ws.send(s);};
const sync=r=>bcast(r,roomMsg(r));
function addBot(r){const used=new Set(r.players.map(p=>p.name));const name=BOTN.find(n=>!used.has(n))||'Bot'+rnd(99);const p={id:'b'+crypto.randomBytes(3).toString('hex'),name,bot:true,car:CARS[rnd(CARS.length)],color:COLORS[rnd(COLORS.length)],skill:.82+Math.random()*.2};r.players.push(p);return p;}
function startRace(r){r.route=makeRoute(r.mode);r.phase='count';const now=Date.now();r.startAt=now+4000;r.finishAt=0;r.results=[];
 r.players.forEach((p,k)=>{const g=gridSlot(r.route,k);Object.assign(p,{x:g.x,z:g.z,yaw:g.yaw,v:0,cp:0,lap:1,done:false,time:null,last:now,warn:0,grid:g});
  if(p.bot)buildBotPath(r,p,k);});
 bcast(r,{t:'go',route:r.route,startAt:r.startAt,serverNow:now,grid:r.players.map(p=>({id:p.id,...p.grid}))});sync(r);}
function buildBotPath(r,p,k){const rt=r.route;const lane=(k%2?2.6:-2.6);const pts=[[p.x,p.z]];let cur=rt.start;const marks=[];
 pts.push(nodePos(...cur));for(let lap=0;lap<rt.laps;lap++)for(const cp of rt.cps){for(const n of pathNodes(cur,cp))pts.push(nodePos(...n));cur=cp;marks.push(pts.length-1);}
 // deslocamento lateral de faixa
 const off=pts.map((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz)||1;return [q[0]-dz/L*lane*.0,q[1]+dx/L*lane*.0];});
 const cum=[0];for(let i=1;i<off.length;i++)cum.push(cum[i-1]+Math.hypot(off[i][0]-off[i-1][0],off[i][1]-off[i-1][1]));
 p.path={pts:off,cum,marks:marks.map(m=>cum[m]),lane,s:0,v:0};}
function botStep(r,p,dt){const P=p.path;if(!P||p.done)return;const vmax=(44+rnd(3))*p.skill,acc=11*p.skill,turnV=15+6*p.skill;
 // próxima curva
 let i=1;while(i<P.cum.length&&P.cum[i]<=P.s)i++;let dCorner=1e9;for(let k=i;k<P.pts.length-1;k++){const a=P.pts[k-1],b=P.pts[k],c=P.pts[k+1];const d1=[b[0]-a[0],b[1]-a[1]],d2=[c[0]-b[0],c[1]-b[1]];if(Math.abs(d1[0]*d2[1]-d1[1]*d2[0])>1){dCorner=P.cum[k]-P.s;break;}if(P.cum[k]-P.s>300)break;}
 const target=Math.min(vmax,Math.sqrt(turnV*turnV+2*16*Math.max(0,dCorner-6)));P.v+=Math.max(-24*dt,Math.min(acc*dt,target-P.v));P.s+=P.v*dt;
 if(P.s>=P.cum[P.cum.length-1]){P.s=P.cum[P.cum.length-1];}
 i=1;while(i<P.cum.length-1&&P.cum[i]<P.s)i++;const a=P.pts[i-1],b=P.pts[i];const seg=P.cum[i]-P.cum[i-1]||1,t=(P.s-P.cum[i-1])/seg;const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;
 p.x=a[0]+dx*t-dz/L*P.lane;p.z=a[1]+dz*t+dx/L*P.lane;const yaw=Math.atan2(-dx,-dz);let dy=yaw-p.yaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;p.yaw+=dy*Math.min(1,dt*7);p.v=P.v;
 while(p.cp<P.marks.length&&P.s>=P.marks[p.cp]-.5){passCp(r,p);}}
function passCp(r,p){const total=r.route.cps.length*r.route.laps;p.cp++;p.lap=Math.min(r.route.laps,1+Math.floor(p.cp/r.route.cps.length));
 if(p.cp>=total&&!p.done){p.done=true;p.time=Date.now()-r.startAt;r.results.push({id:p.id,name:p.name,time:p.time});if(!r.finishAt)r.finishAt=Date.now()+45000;bcast(r,{t:'fin',id:p.id,name:p.name,time:p.time,pos:r.results.length});}}
function rank(r){const rt=r.route;return r.players.map(p=>{let d=0;if(!p.done&&rt){const k=p.cp%rt.cps.length;const c=nodePos(...rt.cps[k]);d=Math.hypot(p.x-c[0],p.z-c[1]);}return {p,key:p.done?-1e9+p.time:-(p.cp*1e5)+d};}).sort((a,b)=>a.key-b.key).map(o=>o.p.id);}
function endRace(r){r.phase='results';const order=rank(r);bcast(r,{t:'over',results:order.map(id=>{const p=r.players.find(q=>q.id===id);return {id,name:p.name,time:p.time,cp:p.cp,bot:!!p.bot};})});sync(r);}
setInterval(()=>{const now=Date.now();for(const [code,r] of rooms){
  if(!r.players.some(p=>!p.bot&&p.ws&&p.ws.open)&&now-r.touched>120000){rooms.delete(code);continue;}
  if(r.phase==='count'&&now>=r.startAt){r.phase='race';sync(r);}
  if(r.phase==='race'){const dt=TICK/1000;for(const p of r.players)if(p.bot)botStep(r,p,dt);
   if(r.players.every(p=>p.done||(!p.bot&&!(p.ws&&p.ws.open)))||(r.finishAt&&now>r.finishAt)||now-r.startAt>8*60000)endRace(r);}
  if(r.phase==='race'||r.phase==='count'){const order=rank(r);bcast(r,{t:'s',now,cars:r.players.map(p=>[p.id,Math.round(p.x*10)/10,Math.round(p.z*10)/10,Math.round(p.yaw*100)/100,Math.round((p.v||0)*10)/10,p.cp,p.done?1:0,p.nitro?1:0]),order});}
 }},TICK).unref();
function handle(ws){let room=null,me=null;
 ws.onmsg=m=>{
  if(m.t==='hello'){const name=clean(m.name);let r;
   if(m.code){r=rooms.get(String(m.code).toUpperCase());if(!r)return ws.send({t:'err',m:'Sala não encontrada'});
    me=m.token&&r.players.find(p=>p.token===m.token);if(me){me.ws=ws;}else{if(r.players.length>=MAXP)return ws.send({t:'err',m:'Sala cheia (máx. 10)'});if(r.phase!=='lobby')return ws.send({t:'err',m:'A corrida já começou. Aguarde o fim ou peça nova sala.'});
     me={id:'p'+crypto.randomBytes(3).toString('hex'),token:crypto.randomBytes(12).toString('hex'),name,ws,car:CARS[r.players.length%CARS.length],color:COLORS[r.players.length%COLORS.length]};r.players.push(me);}}
   else{r={code:newCode(),players:[],phase:'lobby',mode:'ordenada',host:null,touched:Date.now()};rooms.set(r.code,r);me={id:'p'+crypto.randomBytes(3).toString('hex'),token:crypto.randomBytes(12).toString('hex'),name,ws,car:'kaiju',color:'#ffbf1f'};r.players.push(me);r.host=me.id;}
   room=r;r.touched=Date.now();ws.send({t:'welcome',you:me.id,token:me.token,code:r.code});sync(r);
   if(r.phase!=='lobby'&&r.route)ws.send({t:'go',route:r.route,startAt:r.startAt,serverNow:Date.now(),grid:r.players.map(p=>({id:p.id,...(p.grid||{x:0,z:0,yaw:0})})),rejoin:{x:me.x,z:me.z,yaw:me.yaw,cp:me.cp}});return;}
  if(!room||!me)return;const r=room;r.touched=Date.now();
  if(m.t==='car'&&r.phase==='lobby'){if(CARS.includes(m.car))me.car=m.car;if(/^#[0-9a-f]{6}$/i.test(m.color||''))me.color=m.color;sync(r);return;}
  if(m.t==='mode'&&me.id===r.host&&r.phase==='lobby'){if(['ordenada','circuito'].includes(m.mode))r.mode=m.mode;sync(r);return;}
  if(m.t==='bot'&&me.id===r.host&&r.phase==='lobby'){if(r.players.length<MAXP){addBot(r);sync(r);}return;}
  if(m.t==='kick'&&me.id===r.host&&r.phase==='lobby'){r.players=r.players.filter(p=>p.id!==m.id||p.id===me.id);sync(r);return;}
  if(m.t==='start'&&me.id===r.host&&(r.phase==='lobby'||r.phase==='results')){startRace(r);return;}
  if(m.t==='lobby'&&me.id===r.host&&r.phase==='results'){r.phase='lobby';sync(r);return;}
  if(m.t==='st'&&r.phase==='race'&&!me.done){const now=Date.now(),dt=Math.max(.02,(now-me.last)/1000);const x=+m.x,z=+m.z;if(!isFinite(x)||!isFinite(z))return;
   const jump=Math.hypot(x-me.x,z-me.z);if(jump>95*dt+25){me.warn++;return;} // teleporte/velocidade impossível: ignora
   me.x=x;me.z=z;me.yaw=+m.yaw||0;me.v=Math.min(95,Math.abs(+m.v||0));me.nitro=!!m.n;me.last=now;return;}
  if(m.t==='cp'&&r.phase==='race'&&!me.done){const rt=r.route,k=me.cp%rt.cps.length;if(+m.i!==me.cp)return;const c=nodePos(...rt.cps[k]);if(Math.hypot(me.x-c[0],me.z-c[1])>26)return ws.send({t:'cpno',i:me.cp});passCp(r,me);ws.send({t:'cpok',i:me.cp});return;}
  if(m.t==='ping'){ws.send({t:'pong',c:m.c,s:Date.now()});return;}
 };
 ws.onclose=()=>{if(!room||!me)return;const r=room;if(r.phase==='lobby'){r.players=r.players.filter(p=>p!==me);if(r.host===me.id){const h=r.players.find(p=>!p.bot);r.host=h?h.id:null;}if(!r.players.some(p=>!p.bot))rooms.delete(r.code);else sync(r);}else{if(r.host===me.id){const h=r.players.find(p=>!p.bot&&p.ws&&p.ws.open);if(h)r.host=h.id;}sync(r);}};}
// Encaixa no servidor HTTP do MAISON sem atrapalhar o WebSocket existente (/ws).
function attach(srv){const install=()=>{const old=srv.listeners('upgrade');srv.removeAllListeners('upgrade');
  srv.on('upgrade',(req,socket,head)=>{const u=(req.url||'').split('?')[0];if(u==='/corrida-ws'){const ws=wsAccept(req,socket);if(ws)handle(ws);return;}if(!old.length){socket.destroy();return;}for(const f of old)f.call(srv,req,socket,head);});};
 install();setImmediate(()=>{const l=srv.listeners('upgrade');if(l.length>1){srv.removeAllListeners('upgrade');const first=l[0];const rest=l.slice(1);srv.on('upgrade',(req,socket,head)=>{const u=(req.url||'').split('?')[0];if(u==='/corrida-ws')return first.call(srv,req,socket,head);for(const f of rest)f.call(srv,req,socket,head);});}});
 return srv;}
module.exports={attach,rooms,_:{makeRoute,pathNodes,gridSlot,N,CELL,ROAD}};
