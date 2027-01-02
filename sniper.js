'use strict';
/* MAISON · Sniper PvP: WebSocket em /sniper-ws, salas por código 2–8 jogadores.
   Servidor autoritativo: posição lateral/agachar validados, tiro resolvido por
   raycast contra esferas de cabeça/corpo (headshot = eliminação), munição,
   recarga, respawn, bots de telhado, fim ao atingir a meta de eliminações escolhida (5/10/15/20/30) ou 3 minutos.
   Preserva os outros listeners de upgrade (live/corrida/paulista/novos). */
const crypto=require('node:crypto');

const MAXP=8, MATCH_MS=180000, MAG=5, SHOT_CD=1150, RELOAD_MS=2200, RESPAWN_MS=3500;
const KILL_TARGETS=[5,10,15,20,30];
const normKillTarget=v=>KILL_TARGETS.includes(Number(v))?Number(v):10;
/* Telhados ao redor da praça: [ângulo°, raio, altura do telhado]. O cliente
   usa a MESMA tabela (copiada em a/sniper-pvp.html) para montar a cidade. */
/* alturas quase iguais (25–26,5) p/ todo mundo se ver — pedido do João 01/01 */
const SPOTS=[[0,58,25],[45,58,26],[90,58,25.5],[135,58,26.5],[180,58,25],[225,58,26],[270,58,25.5],[315,58,26.5]];
const COLORS=['#e8b13c','#3c8ee8','#e84c3c','#3ce88a','#b45ce8','#e87ab4','#5ce0e8','#e8e3d8'];
const BOTNAMES=['Falcão','Lince','Corvo','Raposa','Lobo','Águia','Jaguar','Condor'];
/* equipes: 0=BOPE (farda preta), 1=Nóias (camisas de time). Lajes por lado,
   todas no mesmo nível; respawn alterna dentro do lado da equipe. */
const SIDE_SPOTS=[[0,1,2,3],[4,5,6,7]];
const SIDE_NAMES=['BOPE','Nóias'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rooms=new Map();
const code=()=>{let c;do{c=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('');}while(rooms.has(c));return c;};
const cleanName=n=>String(n||'Atirador').replace(/[<>&"']/g,'').trim().slice(0,16)||'Atirador';

function spotPos(i){const[a,r,h]=SPOTS[i%SPOTS.length],t=a*Math.PI/180;return{x:Math.cos(t)*(r-5.5),z:Math.sin(t)*(r-5.5),h,tx:-Math.sin(t),tz:Math.cos(t),rx:Math.cos(t),rz:Math.sin(t)};}
/* laje jogável em coordenadas locais: u=lateral (tangente), v=frente (rumo ao centro) */
const LAJE={u:9.3,vMin:-7.3,vMax:6.4};
const COLLIDERS=[{x:-7.6,z:-5.6,r:1.7},{x:7.8,z:-5.8,r:1.1},{x:8.6,z:4.5,r:.6},{x:6.8,z:-6.4,r:.5}];
const PUX={x0:-7.8,x1:-3.0,z0:-7.1,z1:-3.3};
function collide(p){p.u=clamp(p.u,-LAJE.u,LAJE.u);p.v=clamp(p.v,LAJE.vMin,LAJE.vMax);
 for(const c of COLLIDERS){const dx=p.u-c.x,dz=p.v-c.z,d=Math.hypot(dx,dz);
  if(d<c.r&&d>0.001){p.u=c.x+dx/d*c.r;p.v=c.z+dz/d*c.r;}}
 if(p.u>PUX.x0&&p.u<PUX.x1&&p.v>PUX.z0&&p.v<PUX.z1){
  const dl=p.u-PUX.x0,dr=PUX.x1-p.u,db=p.v-PUX.z0,df=PUX.z1-p.v,m=Math.min(dl,dr,db,df);
  if(m===dl)p.u=PUX.x0;else if(m===dr)p.u=PUX.x1;else if(m===db)p.v=PUX.z0;else p.v=PUX.z1;}
 p.u=clamp(p.u,-LAJE.u,LAJE.u);p.v=clamp(p.v,LAJE.vMin,LAJE.vMax);}
function playerPos(p){const s=spotPos(p.spot);return{x:s.x+s.tx*p.u-s.rx*p.v,y:s.h,z:s.z+s.tz*p.u-s.rz*p.v};}
function eyePos(p){const q=playerPos(p);return{x:q.x,y:q.y+(p.crouch?1.18:1.66),z:q.z};}
function spheres(p){const q=playerPos(p);return[
 {c:{x:q.x,y:q.y+(p.crouch?1.28:1.64),z:q.z},r:.30,head:true},
 {c:{x:q.x,y:q.y+(p.crouch?.72:1.02),z:q.z},r:p.crouch?.52:.48,head:false}];}
function raySphere(o,d,s){const ox=s.c.x-o.x,oy=s.c.y-o.y,oz=s.c.z-o.z;
 const t=ox*d.x+oy*d.y+oz*d.z;if(t<2)return null;
 const d2=ox*ox+oy*oy+oz*oz-t*t;if(d2>s.r*s.r)return null;
 return t-Math.sqrt(s.r*s.r-d2);}

function send(c,o){if(!c||!c.open)return;const b=Buffer.from(JSON.stringify(o));let h;
 if(b.length<126)h=Buffer.from([129,b.length]);
 else if(b.length<65536)h=Buffer.from([129,126,b.length>>8,b.length&255]);
 else{h=Buffer.alloc(10);h[0]=129;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2);}
 try{c.socket.write(Buffer.concat([h,b]));}catch(_){}}
const bc=(r,m)=>r.players.forEach(p=>p.conn&&send(p.conn,m));
const pub=p=>({id:p.id,name:p.name,color:p.color,bot:p.bot,spot:p.spot,side:p.side,shirt:p.shirt});
const lobbyMsg=r=>({t:'lobby',code:r.code,host:r.host,bots:r.bots,mode:r.mode,killTarget:r.killTarget,players:r.players.map(p=>({...pub(p),ready:p.ready}))});
const normMode=m=>m==='ffa'?'ffa':'teams';
const isAlly=(r,a,b)=>r.mode==='teams'&&a.side===b.side;

function newRoom(opts={}){const r={code:code(),phase:'lobby',host:null,players:[],updated:Date.now(),
 mode:normMode(opts.mode),killTarget:normKillTarget(opts.killTarget),
 bots:clamp(Number(opts.bots)||0,0,7),endsAt:0,results:null,teamKills:[0,0]};rooms.set(r.code,r);return r;}
function assignLook(r,p){ /* visual por modo: equipes BOPE/Nóias; FFA camisa de time variada */
 if(r.mode==='ffa'){p.side=-1;
  const used=new Set(r.players.filter(q=>q!==p).map(q=>q.shirt));
  do{p.shirt=Math.floor(Math.random()*9);}while(used.has(p.shirt)&&used.size<9);}
 else{p.side=pickSide(r,p.sidePref===0||p.sidePref===1?p.sidePref:null);
  p.shirt=p.side===1?Math.floor(Math.random()*9):-1;}}
function setMode(r,mode){r.mode=normMode(mode);
 /* reatribui lados/camisas de quem já está no lobby, equilibrando equipes */
 const humans=r.players.filter(p=>!p.bot);
 humans.forEach(p=>{p.side=-2;}); /* não contar no equilíbrio enquanto reatribui */
 humans.forEach(p=>assignLook(r,p));}
const sideCount=(r,side)=>r.players.filter(p=>p.side===side).length;
function pickSide(r,pref){ /* escolha do jogador, salvo desequilíbrio grande */
 if(pref===0||pref===1){
  if(sideCount(r,pref)<=sideCount(r,1-pref)+1)return pref;
  return 1-pref;}
 return sideCount(r,0)<=sideCount(r,1)?0:1;}
function addPlayer(r,conn,name,color,sidePref){
 if(r.phase!=='lobby')throw Error('A partida já começou. Peça uma nova sala ao anfitrião.');
 if(r.players.filter(p=>!p.bot).length>=MAXP)throw Error('Sala cheia (8 atiradores).');
 const p={id:crypto.randomBytes(4).toString('hex'),name:cleanName(name),bot:false,conn,
  side:-2,shirt:-1,sidePref:sidePref===0||sidePref===1?sidePref:null,
  color:COLORS.includes(color)?color:COLORS[r.players.length%COLORS.length],ready:false,
  spot:0,u:0,v:1,crouch:false,yaw:0,pitch:0,hp:100,alive:true,ammo:MAG,kills:0,deaths:0,
  lastShot:0,reloadUntil:0,respawnAt:0,botNext:0,botAimAt:0};
 r.players.push(p);assignLook(r,p);if(!r.host)r.host=p.id;
 if(conn){conn.room=r;conn.player=p;send(conn,{t:'welcome',id:p.id,code:r.code});}
 return p;}
function fillBots(r){const want=Math.min(MAXP,r.players.filter(p=>!p.bot).length+r.bots);let i=0;
 while(r.players.length<want){
  const p={id:'b'+i+'-'+crypto.randomBytes(2).toString('hex'),
  name:BOTNAMES[i%BOTNAMES.length]+' (CPU)',bot:true,conn:null,side:-2,shirt:-1,sidePref:null,
  color:COLORS[(i+3)%COLORS.length],ready:true,
  spot:0,u:0,v:1,crouch:false,yaw:0,pitch:0,hp:100,alive:true,ammo:MAG,kills:0,deaths:0,
  lastShot:0,reloadUntil:0,respawnAt:0,botNext:0,botAimAt:0,skill:.75+Math.random()*.45};
  r.players.push(p);assignLook(r,p);i++;}} /* bots equilibram equipes / variam camisa no FFA */
function spawn(r){fillBots(r);r.phase='playing';r.endsAt=Date.now()+MATCH_MS;r.results=null;
 r.teamKills=[0,0];
 const sideOrder=[0,1].map(side=>SIDE_SPOTS[side].slice().sort(()=>Math.random()-.5));
 const sideIdx=[0,0];
 const ffaOrder=[0,1,2,3,4,5,6,7].sort(()=>Math.random()-.5);let ffaIdx=0;
 r.players.forEach(p=>{p.spot=r.mode==='ffa'?ffaOrder[ffaIdx++%8]
   :sideOrder[p.side][sideIdx[p.side]++%SIDE_SPOTS[p.side].length];p.u=(Math.random()*10-5);p.v=1+Math.random()*2;p.crouch=false;p.lastMoveAt=Date.now();
  const q=playerPos(p);p.yaw=Math.atan2(-q.x,-q.z);p.pitch=0;p.hp=100;p.alive=true;p.ammo=MAG;
  p.kills=0;p.deaths=0;p.lastShot=0;p.reloadUntil=0;p.respawnAt=0;
  p.botNext=Date.now()+2500+Math.random()*3000;p.botAimAt=0;});
 bc(r,{t:'start',mode:r.mode,endsAt:r.endsAt,killTarget:r.killTarget,teamKills:r.teamKills,players:r.players.map(pub)});}
function pickSpot(r,p){ /* alterna spawn: lado da equipe ou qualquer laje no FFA; nunca a mesma, evita ocupada */
 const pool=r.mode==='ffa'?[0,1,2,3,4,5,6,7]:SIDE_SPOTS[p.side];
 const occupied=new Set(r.players.filter(q=>q!==p&&q.alive).map(q=>q.spot));
 let cand=pool.filter(i=>i!==p.spot&&!occupied.has(i));
 if(!cand.length)cand=pool.filter(i=>i!==p.spot);
 return cand[Math.floor(Math.random()*cand.length)];}
function ranking(r){return[...r.players].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);}
function finishRoom(r){r.phase='results';
 const winner=r.mode==='ffa'?-2
  :(r.teamKills[0]===r.teamKills[1]?-1:(r.teamKills[0]>r.teamKills[1]?0:1));
 const top=ranking(r)[0];
 r.results=ranking(r).map((p,i)=>({...pub(p),place:i+1,kills:p.kills,deaths:p.deaths}));
 bc(r,{t:'results',mode:r.mode,killTarget:r.killTarget,rows:r.results,teamKills:r.teamKills,winner,
  winnerId:top?top.id:null,winnerName:top?top.name:null});}

function shoot(r,p,yaw,pitch){
 const now=Date.now();
 if(r.phase!=='playing'||!p.alive)return;
 if(now-p.lastShot<SHOT_CD||now<p.reloadUntil)return;
 if(p.ammo<=0){if(p.conn)send(p.conn,{t:'empty'});return;}
 p.lastShot=now;p.ammo--;p.yaw=yaw;p.pitch=pitch;
 const o=eyePos(p);
 const d={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)};
 let best=null;
 for(const q of r.players){if(q===p||!q.alive||isAlly(r,p,q))continue; /* equipes: sem fogo amigo; FFA: todos alvos */
  for(const s of spheres(q)){const t=raySphere(o,d,s);
   if(t!==null&&(!best||t<best.t))best={t,q,head:s.head};}}
 const dist=best?best.t:260;
 const to=[+(o.x+d.x*dist).toFixed(1),+(o.y+d.y*dist).toFixed(1),+(o.z+d.z*dist).toFixed(1)];
 let kill=false;
 if(best){const dmg=best.head?100:70;best.q.hp-=dmg;
  if(best.q.hp<=0){kill=true;best.q.alive=false;best.q.hp=0;best.q.deaths++;p.kills++;
   if(r.mode==='teams')r.teamKills[p.side]++;best.q.respawnAt=now+RESPAWN_MS;}}
 bc(r,{t:'shot',from:[+o.x.toFixed(1),+o.y.toFixed(1),+o.z.toFixed(1)],to,
  shooter:p.id,target:best?best.q.id:null,head:!!(best&&best.head),kill,
  ammo:p.ammo});
 if(r.mode==='teams'?r.teamKills[p.side]>=r.killTarget:p.kills>=r.killTarget)finishRoom(r);}
function reload(p){const now=Date.now();
 if(!p.alive||p.ammo>=MAG||now<p.reloadUntil)return;
 p.reloadUntil=now+RELOAD_MS;if(p.conn)send(p.conn,{t:'reloading',ms:RELOAD_MS});}

function botThink(r,p,now){
 if(!p.alive)return;
 if(now>=p.botAimAt){p.botAimAt=now+900+Math.random()*1400;
  if(Math.random()<.7){p.tu=clamp((Math.random()*16-8),-8.5,8.5);p.tv=clamp(Math.random()*10-3,-6.5,6);}
  if(Math.random()<.4)p.crouch=!p.crouch;}
 if(p.tu!==undefined){const du=p.tu-p.u,dv=p.tv-p.v,d=Math.hypot(du,dv);
  if(d>.15){const sp=Math.min(d,2.6*.1);p.u+=du/d*sp;p.v+=dv/d*sp;collide(p);}}
 const targets=r.players.filter(q=>q!==p&&q.alive&&!isAlly(r,p,q));if(!targets.length)return;
 const q=targets[Math.floor(Math.random()*targets.length)];
 const o=eyePos(p),s=spheres(q)[Math.random()<.35?0:1];
 const dx=s.c.x-o.x,dy=s.c.y-o.y,dz=s.c.z-o.z,dist=Math.hypot(dx,dy,dz);
 p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.asin(clamp(dy/dist,-1,1));
 if(now<p.botNext||now<p.reloadUntil)return;
 if(p.ammo<=0){reload(p);p.botNext=now+RELOAD_MS+600;return;}
 /* erro angular: alvo agachado/movendo é mais difícil; skill do bot reduz */
 const err=(0.011+dist*0.00012+(q.crouch?0.006:0))/p.skill;
 const ey=p.yaw+(Math.random()+Math.random()-1)*err*2.2;
 const ep=p.pitch+(Math.random()+Math.random()-1)*err*2.2;
 shoot(r,p,ey,ep);
 p.botNext=now+2400+Math.random()*2600/p.skill;}

function step(r){
 const now=Date.now();r.updated=now;
 if(r.phase!=='playing')return;
 for(const p of r.players){
  if(p.reloadUntil&&now>=p.reloadUntil){p.reloadUntil=0;p.ammo=MAG;
   if(p.conn)send(p.conn,{t:'reloaded',ammo:MAG});}
  if(!p.alive&&p.respawnAt&&now>=p.respawnAt){p.alive=true;p.hp=100;p.ammo=MAG;
   p.spot=pickSpot(r,p); /* renasce em laje diferente da anterior */
   p.u=Math.random()*10-5;p.v=1+Math.random()*2;p.crouch=false;p.lastMoveAt=now;
   p.tu=p.u;p.tv=p.v;
   const q=playerPos(p);p.yaw=Math.atan2(-q.x,-q.z);p.pitch=0;
   if(p.conn)send(p.conn,{t:'respawn',ammo:MAG,spot:p.spot});}
  if(p.bot)botThink(r,p,now);}
 bc(r,{t:'state',mode:r.mode,killTarget:r.killTarget,timeLeft:Math.max(0,Math.round((r.endsAt-now)/1000)),teamKills:r.teamKills,
  players:r.players.map(p=>[p.id,+p.u.toFixed(2),+p.v.toFixed(2),p.crouch?1:0,p.alive?1:0,p.hp,
   p.kills,p.deaths,+p.yaw.toFixed(3),+p.pitch.toFixed(3),p.spot])});
 if(now>=r.endsAt)finishRoom(r);}

function handle(conn,m){
 try{
  if(m.t==='create'){const r=newRoom(m);addPlayer(r,conn,m.name,m.color,m.side);bc(r,lobbyMsg(r));}
  else if(m.t==='join'){const r=rooms.get(String(m.code||'').toUpperCase());
   if(!r)throw Error('Sala não encontrada (confira o código).');
   addPlayer(r,conn,m.name,m.color,m.side);bc(r,lobbyMsg(r));}
  else{const r=conn.room,p=conn.player;if(!r||!p)return;
   if(m.t==='ready'){p.ready=!!m.ready;bc(r,lobbyMsg(r));}
   else if(m.t==='bots'&&p.id===r.host&&r.phase==='lobby'){r.bots=clamp(Number(m.bots)||0,0,7);bc(r,lobbyMsg(r));}
   else if(m.t==='mode'&&p.id===r.host&&r.phase==='lobby'){setMode(r,m.mode);bc(r,lobbyMsg(r));}
   else if(m.t==='killTarget'&&p.id===r.host&&r.phase==='lobby'){r.killTarget=normKillTarget(m.killTarget);bc(r,lobbyMsg(r));}
   else if(m.t==='start'&&p.id===r.host&&r.phase!=='playing'){
    if(r.players.filter(q=>!q.bot).length+r.bots<2)throw Error('Adicione bots ou convide alguém.');
    spawn(r);}
   else if(m.t==='move'&&r.phase==='playing'&&p.alive){
    const now=Date.now(),dt=Math.min(.25,(now-(p.lastMoveAt||now))/1000);p.lastMoveAt=now;
    let du=clamp(Number(m.u)||0,-LAJE.u,LAJE.u)-p.u;
    let dv=clamp(Number(m.v),LAJE.vMin,LAJE.vMax)-p.v;
    if(!Number.isFinite(dv))dv=0;
    const maxD=dt*5.6+.2,d=Math.hypot(du,dv); /* anti-teleporte: teto de velocidade */
    if(d>maxD){du*=maxD/d;dv*=maxD/d;}
    p.u+=du;p.v+=dv;collide(p);
    p.crouch=!!m.crouch;
    if(Number.isFinite(m.yaw))p.yaw=m.yaw;
    if(Number.isFinite(m.pitch))p.pitch=clamp(m.pitch,-1.2,1.2);}
   else if(m.t==='shoot')shoot(r,p,Number(m.yaw)||0,clamp(Number(m.pitch)||0,-1.2,1.2));
   else if(m.t==='reload')reload(p);}
 }catch(e){send(conn,{t:'error',error:e.message});}}

let timer=null;
function attach(srv){
 const old=srv.listeners('upgrade').slice();srv.removeAllListeners('upgrade');
 srv.on('upgrade',(req,socket,head)=>{
  if((req.url||'').split('?')[0]!=='/sniper-ws'){
   if(!old.length)return socket.destroy();
   for(const f of old)f.call(srv,req,socket,head);
   return;}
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
   }});
  const close=()=>{if(!conn.open)return;conn.open=false;
   const p=conn.player,r=conn.room;if(!p||!r)return;p.conn=null;
   if(r.phase==='lobby'){r.players=r.players.filter(q=>q!==p);
    if(r.host===p.id)r.host=(r.players.find(q=>!q.bot)||{}).id||null;
    bc(r,lobbyMsg(r));}
   else if(p.alive){p.bot=true;p.skill=.85;p.botNext=Date.now()+3000;}
   if(!r.players.some(q=>q.conn))rooms.delete(r.code);};
  socket.on('close',close);socket.on('error',close);});
 if(!timer){timer=setInterval(()=>{for(const[c,r]of rooms){
   try{step(r);}catch(e){console.error('sniper tick',c,e.message);}
   if(Date.now()-r.updated>3600e3&&r.phase!=='playing')rooms.delete(c);}},100);
  timer.unref();}
 return srv;}
module.exports={attach,rooms,SPOTS,KILL_TARGETS,_:{newRoom,addPlayer,spawn,shoot,step,spotPos,playerPos,eyePos,pickSpot,setMode,normKillTarget}};
