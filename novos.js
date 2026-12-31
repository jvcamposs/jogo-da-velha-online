'use strict';
// MAISON · Jogos novos (Cozinha Caótica, Defesa da Torre, Escape Room, Telefone
// Desenhado): WebSocket em /novos-ws, salas por código, solo com bots.
// Cada jogo é um módulo novos-<slug>.js com create/act/tick/bot/view/over;
// este arquivo cuida de salas, lobby, bots, tick e broadcast autoritativo.
const crypto=require('node:crypto');
const GAMES={
 'cozinha-caotica':require('./novos-cozinha'),
 'defesa-da-torre':require('./novos-torre'),
 'escape-room':require('./novos-escape'),
 'telefone-desenhado':require('./novos-telefone'),
 'fuga-do-museu':require('./novos-museu'),
 'construtor-de-pontes':require('./novos-pontes'),
};
const rooms=new Map();
const BOTNAMES=['Bia','Caio','Duda','Edu','Fê','Gil','Hugo','Iara','Joca','Kika'];
const code=()=>{let c;do{c=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('');}while(rooms.has(c));return c;};
const cleanName=n=>String(n||'Jogador').replace(/[<>&"']/g,'').trim().slice(0,16)||'Jogador';

function send(c,o){if(!c||!c.open)return;const b=Buffer.from(JSON.stringify(o));let h;
 if(b.length<126)h=Buffer.from([129,b.length]);
 else if(b.length<65536)h=Buffer.from([129,126,b.length>>8,b.length&255]);
 else{h=Buffer.alloc(10);h[0]=129;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2);}
 try{c.socket.write(Buffer.concat([h,b]));}catch(_){}}
const bc=(r,m)=>r.players.forEach(p=>p.conn&&send(p.conn,m));
const pubPlayers=r=>r.players.map(p=>({id:p.id,name:p.name,bot:!!p.bot,host:p.id===r.host}));
function lobbyMsg(r){const g=GAMES[r.game];return{t:'lobby',code:r.code,game:r.game,title:g.title,host:r.host,min:g.min,max:g.max,players:pubPlayers(r)};}
function stateMsg(r,p){const g=GAMES[r.game];return{t:'state',code:r.code,game:r.game,title:g.title,you:p.id,phase:r.phase,players:pubPlayers(r),state:g.view(r.state,p.id)};}
function broadcastState(r){r.players.forEach(p=>{if(p.conn)send(p.conn,stateMsg(r,p));});}

function newRoom(game,opts={}){
 const g=GAMES[game];if(!g)throw Error('Jogo indisponível');
 const r={code:code(),game,phase:'lobby',host:null,players:[],state:null,updated:Date.now(),botAt:0};
 rooms.set(r.code,r);return r;
}
function addPlayer(r,name,conn,bot=false){
 const g=GAMES[r.game];
 if(r.phase!=='lobby')throw Error('A partida já começou. Peça uma nova sala ao anfitrião.');
 if(r.players.length>=g.max)throw Error('Sala cheia');
 const p={id:r.players.length,name:bot?name:cleanName(name),bot,conn:conn||null};
 r.players.push(p);if(r.host===null&&!bot)r.host=p.id;
 if(conn){conn.room=r;conn.player=p;send(conn,{t:'welcome',id:p.id,code:r.code,game:r.game});}
 r.updated=Date.now();return p;
}
function fillBots(r,count){
 const g=GAMES[r.game];let added=0;
 for(let i=0;i<count&&r.players.length<g.max;i++){addPlayer(r,BOTNAMES[(r.players.length)%BOTNAMES.length],null,true);added++;}
 return added;
}
function start(r){
 const g=GAMES[r.game];
 if(r.phase==='playing')throw Error('A partida já começou');
 if(r.players.length<g.min)fillBots(r,g.min-r.players.length);
 r.state=g.create(r.players.map(p=>({name:p.name,bot:p.bot})));
 r.phase='playing';r.updated=Date.now();broadcastState(r);
}
function act(r,p,action,args){
 const g=GAMES[r.game];
 if(r.phase!=='playing')throw Error('A partida ainda não começou');
 if(!Array.isArray(args)||args.length>6)throw Error('Parâmetros inválidos');
 const draft=structuredClone(r.state);
 g.act(draft,p.id,action,args);
 r.state=draft;r.updated=Date.now();
 if(g.over(r.state))r.phase='over';
 broadcastState(r);
}
function step(r,dt){
 const g=GAMES[r.game];
 if(r.phase!=='playing')return;
 if(g.tick)g.tick(r.state,dt);
 // bots: no máximo uma ação por bot a cada ~700ms
 const now=Date.now();
 if(now-r.botAt>=700){r.botAt=now;
  for(const p of r.players){if(!p.bot)continue;let mv=null;try{mv=g.bot&&g.bot(r.state,p.id);}catch(e){}
   if(mv){try{const d=structuredClone(r.state);g.act(d,p.id,mv[0],mv[1]||[]);r.state=d;}catch(e){}}}}
 if(g.over(r.state))r.phase='over';
 broadcastState(r);
}
setInterval(()=>{const now=Date.now();for(const[c,r]of rooms){
 if(now-r.updated>6*3600e3&&r.phase!=='playing'){rooms.delete(c);continue;}
 try{step(r,0.2);}catch(e){console.error('novos tick',c,e.message);}}},200).unref();

function handle(conn,m){
 try{
  if(m.t==='create'){
   const r=newRoom(m.game);addPlayer(r,m.name,conn);
   const bots=Math.max(0,Math.min(9,Number(m.bots)||0));
   if(bots)fillBots(r,bots);
   if(m.solo){fillBots(r,Math.max(0,GAMES[r.game].min-r.players.length));start(r);}
   else bc(r,lobbyMsg(r));
  }else if(m.t==='join'){
   const r=rooms.get(String(m.code||'').toUpperCase());if(!r)throw Error('Sala não encontrada (pode ter expirado)');
   if(m.game&&r.game!==m.game)throw Error('Este código é de outro jogo');
   addPlayer(r,m.name,conn);bc(r,lobbyMsg(r));
  }else if(m.t==='bots'){
   const r=conn.room;if(!r||conn.player.id!==r.host)throw Error('Apenas o anfitrião adiciona virtuais');
   fillBots(r,Math.max(1,Number(m.count)||1));bc(r,lobbyMsg(r));
  }else if(m.t==='start'){
   const r=conn.room;if(!r||conn.player.id!==r.host)throw Error('Apenas o anfitrião inicia a partida');
   start(r);
  }else if(m.t==='again'){
   const r=conn.room;if(!r||conn.player.id!==r.host)throw Error('Apenas o anfitrião reinicia');
   r.phase='lobby';r.state=null;start(r);
  }else if(m.t==='act'){
   const r=conn.room;if(!r)throw Error('Entre em uma sala primeiro');
   act(r,conn.player,String(m.action||''),m.args||[]);
  }
 }catch(e){send(conn,{t:'error',message:e.message});}
}

function attach(srv){
 const old=srv.listeners('upgrade').slice();srv.removeAllListeners('upgrade');
 srv.on('upgrade',(req,socket,head)=>{
  const url=new URL(req.url,'http://x');
  if(url.pathname!=='/novos-ws'){for(const fn of old)fn(req,socket,head);return;}
  const key=req.headers['sec-websocket-key'];
  if(!key||String(req.headers.upgrade).toLowerCase()!=='websocket'){socket.destroy();return;}
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
  socket.setNoDelay(true);
  const conn={open:true,socket,room:null,player:null};
  let buf=Buffer.alloc(0),frag=[];
  socket.on('data',d=>{buf=Buffer.concat([buf,d]);if(buf.length>1<<20){socket.destroy();return;}
   for(;;){if(buf.length<2)return;const fin=buf[0]&0x80,op=buf[0]&15,masked=buf[1]&0x80;
    let len=buf[1]&127,off=2;
    if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);off=4;}
    else if(len===127){if(buf.length<10)return;len=Number(buf.readBigUInt64BE(2));off=10;}
    if(len>1<<19){socket.destroy();return;}
    const mo=off;if(masked)off+=4;if(buf.length<off+len)return;
    let pl=buf.subarray(off,off+len);
    if(masked){const mk=buf.subarray(mo,mo+4);pl=Buffer.from(pl);for(let i=0;i<pl.length;i++)pl[i]^=mk[i&3];}
    buf=buf.subarray(off+len);
    if(op===8){socket.destroy();return;}
    if(op===9){try{socket.write(Buffer.concat([Buffer.from([0x8a,pl.length]),pl.subarray(0,125)]));}catch(e){}continue;}
    if(op===10)continue;
    if(op===1||op===0){frag.push(pl);if(fin){const txt=Buffer.concat(frag).toString('utf8');frag=[];
     let msg;try{msg=JSON.parse(txt);}catch(e){continue;}handle(conn,msg);}}}});
  const end=()=>{conn.open=false;if(conn.player)conn.player.conn=null;};
  socket.on('close',end);socket.on('error',end);
  socket.setTimeout(300000,()=>socket.destroy());
 });
}
module.exports={attach,rooms,GAMES,_:{newRoom,addPlayer,fillBots,start,act,step}};
