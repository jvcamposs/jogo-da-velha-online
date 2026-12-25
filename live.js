'use strict';
// Salas em tempo real (WebSocket): Ping Pong, Tetris Batalha, Pinball Duelo e Serpentes.io
const crypto=require('crypto');const {attach}=require('./ws');
const ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';const rooms=new Map();
const clean=n=>String(n||'').replace(/[<>&"']/g,'').trim().slice(0,16)||'Jogador';
const newCode=()=>{let c;do{c=Array.from({length:5},()=>ALPH[crypto.randomInt(ALPH.length)]).join('');}while(rooms.has(c));return c;};
const COLORS=['#e8574a','#7fd0e8','#f2c230','#7be26b','#c9a6ff','#ff9ec4','#ef8a2c','#59e0d6','#f4ecdc','#3a78c2','#e84393','#2ecc71','#ffd86b','#9b59d6','#1abc9c','#ff7b6b'];
const BOTN=['Bia','Caio','Duda','Edu','Fê','Gil','Hugo','Iara','Joca','Kika','Léo','Malu','Nina','Otto'];
function bcast(r,o){const s=JSON.stringify(o);for(const p of r.players)if(p.ws&&p.ws.open&&(p.ws.buffered()<256*1024))p.ws.send(s);}
function roomMsg(r){return {t:'room',code:r.code,game:r.game,phase:r.phase,host:r.host,opts:r.opts||{},min:r.G.min,max:r.G.max,players:r.players.map(p=>({id:p.id,name:p.name,bot:!!p.bot,online:p.bot||!!(p.ws&&p.ws.open),color:p.color}))};}
const sync=r=>bcast(r,roomMsg(r));
/* ======================= PING PONG ======================= */
const PP={W:960,H:540,TX:60,TY:50,TW:840,TH:440,PH:96,PW:14};
const pingpong={min:2,max:2,bots:true,
 start(r){r.g={pad:[{y:PP.H/2,ty:PP.H/2,vy:0},{y:PP.H/2,ty:PP.H/2,vy:0}],ball:{x:0,y:0,vx:0,vy:0,spin:0},sc:[0,0],sv:0,ph:'serve',t:1.2,ev:[],win:null};},
 input(r,p,m){const g=r.g;if(!g)return;const i=r.players.indexOf(p);if(i>1||i<0)return;if(Number.isFinite(m.y))g.pad[i].ty=Math.max(PP.TY,Math.min(PP.TY+PP.TH,m.y));},
 tick(r,dt){const g=r.g;if(!g||g.ph==='over')return;const B=g.ball;
  g.pad.forEach((pd,i)=>{const pl=r.players[i];if(pl&&pl.bot){if(B.vx*(i?1:-1)>0){let x=B.x,y=B.y,vx=B.vx,vy=B.vy,n=0;const goal=i?PP.TX+PP.TW-30:PP.TX+30;while((i?x<goal:x>goal)&&n<500){x+=vx/120;y+=vy/120;if(y<PP.TY+8||y>PP.TY+PP.TH-8)vy=-vy;n++;}pd.ty=y+(pl.err||0);}else{pd.ty=PP.H/2;pl.err=(Math.random()-.5)*40;}}
   const old=pd.y,d=pd.ty-pd.y,mx=(pl&&pl.bot?520:1300)*dt;pd.y+=Math.sign(d)*Math.min(Math.abs(d),mx);pd.y=Math.max(PP.TY+PP.PH/2,Math.min(PP.TY+PP.TH-PP.PH/2,pd.y));pd.vy=(pd.y-old)/dt;});
  if(g.ph==='serve'){B.x=g.sv?PP.TX+PP.TW-44:PP.TX+44;B.y=g.pad[g.sv].y;B.vx=B.vy=0;g.t-=dt;if(g.t<=0){const dir=g.sv?-1:1,a=(Math.random()-.5)*.6;B.vx=Math.cos(a)*470*dir;B.vy=Math.sin(a)*470;B.spin=0;g.ph='play';g.ev.push('serve');}return;}
  for(let k=0;k<4;k++){const h=dt/4;B.vy+=B.spin*Math.abs(B.vx)*h;B.spin*=Math.pow(.6,h);B.x+=B.vx*h;B.y+=B.vy*h;
   if(B.y<PP.TY+9){B.y=PP.TY+9;B.vy=Math.abs(B.vy);g.ev.push('wall');}if(B.y>PP.TY+PP.TH-9){B.y=PP.TY+PP.TH-9;B.vy=-Math.abs(B.vy);g.ev.push('wall');}
   for(const i of [0,1]){const px=i?PP.TX+PP.TW-24:PP.TX+24,pd=g.pad[i];if((i===0&&B.vx<0&&B.x-9<=px+PP.PW/2&&B.x>px-PP.PW)||(i===1&&B.vx>0&&B.x+9>=px-PP.PW/2&&B.x<px+PP.PW)){if(Math.abs(B.y-pd.y)<=PP.PH/2+9){const off=(B.y-pd.y)/(PP.PH/2),sp=Math.min(1250,Math.hypot(B.vx,B.vy)*1.055+12),dir=i?-1:1;B.vx=Math.cos(off)*sp*dir;B.vy=Math.sin(off)*sp+pd.vy*.18;B.spin=-pd.vy*.0008*dir;B.x=px+dir*(PP.PW/2+9);g.ev.push('hit'+i);}}}
   if(B.x<PP.TX-30||B.x>PP.TX+PP.TW+30){const w=B.x<PP.TX?1:0;g.sc[w]++;g.ev.push('pt'+w);const [a,b]=g.sc;if((a>=11||b>=11)&&Math.abs(a-b)>=2){g.ph='over';g.win=w;r.phase='over';g.ev.push('win');sync(r);}else{const t=a+b;g.sv=t>=20?t%2:Math.floor(t/2)%2;g.ph='serve';g.t=1;}break;}}},
 snap(r){const g=r.g;const o={t:'s',b:[Math.round(g.ball.x),Math.round(g.ball.y),Math.round(g.ball.vx),Math.round(g.ball.vy)],p:g.pad.map(p=>Math.round(p.y)),sc:g.sc,ph:g.ph,sv:g.sv,win:g.win,ev:g.ev};g.ev=[];return o;},every:1};
/* ======================= TETRIS BATALHA ======================= */
const tetris={min:2,max:6,bots:false,
 start(r){const seed=crypto.randomInt(1e9);r.g={seed,st:{},alive:new Set(r.players.map(p=>p.id)),order:[],t0:Date.now()+3000};for(const p of r.players)r.g.st[p.id]={b:'',sc:0,ln:0,dead:false,pend:0,ko:0};bcast(r,{t:'go',seed,in:3000});},
 input(r,p,m){const g=r.g;if(!g||r.phase!=='play')return;const st=g.st[p.id];if(!st||st.dead)return;
  if(m.k==='board'){st.b=String(m.b||'').slice(0,200);st.sc=Number(m.sc)||0;st.ln=Number(m.ln)||0;st.pend=Number(m.pend)||0;g.dirty=true;}
  else if(m.k==='atk'){const n=Math.max(0,Math.min(10,Math.floor(Number(m.n)||0)));if(!n)return;const opp=r.players.filter(q=>q!==p&&!g.st[q.id].dead);if(!opp.length)return;
   p.tgt=((p.tgt||0)+1)%opp.length;const tg=opp[p.tgt];if(tg.ws)tg.ws.send({t:'g',n,from:p.id});bcast(r,{t:'atk',from:p.id,to:tg.id,n});}
  else if(m.k==='dead'){st.dead=true;g.alive.delete(p.id);g.order.unshift(p.id);g.dirty=true;bcast(r,{t:'ko',id:p.id});tetris.check(r);}},
 check(r){const g=r.g;if(g.alive.size<=1&&r.phase==='play'){const w=[...g.alive][0];if(w!==undefined)g.order.unshift(w);r.phase='over';g.winner=w===undefined?null:w;bcast(r,{t:'over',winner:g.winner,order:g.order});sync(r);}},
 leave(r,p){const g=r.g;if(g&&r.phase==='play'&&g.st[p.id]&&!g.st[p.id].dead){g.st[p.id].dead=true;g.alive.delete(p.id);g.order.unshift(p.id);tetris.check(r);}},
 tick(r){},snap(r){const g=r.g;if(!g.dirty&&(r.n=(r.n||0)+1)%15)return null;g.dirty=false;return {t:'s',st:g.st};},every:2};
/* ======================= PINBALL DUELO ======================= */
const pinball={min:2,max:2,bots:false,
 start(r){const now=Date.now(),DUR=Number(process.env.MAISON_PIN_MS)||180000;r.g={startAt:now+3500,endAt:now+3500+DUR,st:{}};for(const p of r.players)r.g.st[p.id]={sc:0};bcast(r,{t:'go',in:3500,dur:DUR,map:String((r.opts||{}).map||'meia')});},
 input(r,p,m){const g=r.g;if(!g||r.phase!=='play')return;if(m.k==='st'){const st=g.st[p.id]||(g.st[p.id]={});st.sc=Math.max(0,Math.floor(Number(m.sc)||0));const o={t:'opp',id:p.id,sc:st.sc,bx:m.bx,by:m.by,f:m.f,l:m.l,mu:m.mu,bf:m.bf,dr:m.dr,bl:Array.isArray(m.bl)?m.bl.slice(0,3):undefined};for(const q of r.players)if(q!==p&&q.ws)q.ws.send(o);}},
 tick(r){const g=r.g;if(r.phase==='play'&&Date.now()>=g.endAt+800){r.phase='over';let best=-1,w=null,tie=false;for(const p of r.players){const s=(g.st[p.id]||{}).sc||0;if(s>best){best=s;w=p.id;tie=false;}else if(s===best)tie=true;}g.winner=tie?null:w;bcast(r,{t:'over',winner:g.winner,scores:Object.fromEntries(r.players.map(p=>[p.id,(g.st[p.id]||{}).sc||0]))});sync(r);}},
 snap(){return null;},every:30};
/* ======================= SERPENTES.IO ======================= */
const AR=2600,SEG=9,FOODN=700;
const sl={min:1,max:16,bots:true,open:true,
 start(r){r.g={snakes:new Map(),food:[],fid:0,t:0};for(let i=0;i<FOODN;i++)slFood(r.g);for(const p of r.players)slSpawn(r,p);},
 join(r,p){if(r.g)slSpawn(r,p);},
 input(r,p,m){const s=r.g&&r.g.snakes.get(p.id);if(m.k==='spawn'){if(!s||!s.alive)slSpawn(r,p);return;}if(!s||!s.alive)return;if(Number.isFinite(m.a))s.ta=m.a;s.boost=!!m.b;},
 leave(r,p){const s=r.g&&r.g.snakes.get(p.id);if(s){if(s.alive)slKill(r.g,s);r.g.snakes.delete(p.id);}},
 tick(r,dt){const g=r.g;g.t+=dt;
  const hum=r.players.filter(p=>!p.bot).length,want=Math.max(0,Math.min(r.G.max,Math.max(7,hum+4))-r.players.length);if(want>0&&r.players.length<r.G.max&&(g.t%1<dt)){const b=addBot(r);slSpawn(r,b);}
  for(const p of r.players)if(p.bot){const s=g.snakes.get(p.id);if(!s||!s.alive){if(!p.respawn)p.respawn=g.t+3;if(g.t>p.respawn){p.respawn=0;slSpawn(r,p);}}else slBot(g,s);}
  const grid=new Map(),key=(x,y)=>((x/120)|0)+','+((y/120)|0);
  for(const s of g.snakes.values())if(s.alive)for(let i=3;i<s.pts.length;i+=1){const q=s.pts[i];const k=key(q[0],q[1]);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(s,q);}
  for(const s of g.snakes.values()){if(!s.alive)continue;let d=s.ta-s.a;d=Math.atan2(Math.sin(d),Math.cos(d));const tr=(4.2-Math.min(2.2,s.mass/250))*dt;s.a+=Math.max(-tr,Math.min(tr,d));
   const boosting=s.boost&&s.mass>14;const v=boosting?330:165;if(boosting){s.bt+=dt;if(s.bt>.12){s.bt=0;s.mass-=1;const t=s.pts[s.pts.length-1];g.food.push({id:++g.fid,x:t[0],y:t[1],v:1,c:s.color});}}
   const h=s.pts[0];const nx=h[0]+Math.cos(s.a)*v*dt,ny=h[1]+Math.sin(s.a)*v*dt;s.hx=nx;s.hy=ny;
   const last=s.pts[1]||h;if(Math.hypot(nx-last[0],ny-last[1])>=SEG){s.pts.unshift([nx,ny]);}else s.pts[0]=[nx,ny];
   const segs=Math.min(420,Math.floor(10+s.mass*.55));while(s.pts.length>segs)s.pts.pop();s.r=7+Math.min(16,Math.sqrt(s.mass)*.55);}
  for(const s of g.snakes.values()){if(!s.alive)continue;const [x,y]=s.pts[0];if(Math.hypot(x,y)>AR-s.r){slKill(g,s,null);continue;}
   let dead=false;for(let ox=-1;ox<=1&&!dead;ox++)for(let oy=-1;oy<=1&&!dead;oy++){const a=grid.get((((x/120)|0)+ox)+','+(((y/120)|0)+oy));if(!a)continue;for(let i=0;i<a.length;i+=2){const o=a[i];if(o===s)continue;const q=a[i+1];if(Math.hypot(q[0]-x,q[1]-y)<s.r*.8+o.r*.8){dead=true;slKill(g,s,o);break;}}}}
  for(const s of g.snakes.values()){if(!s.alive)continue;const [x,y]=s.pts[0],rr=s.r+14;for(let i=g.food.length-1;i>=0;i--){const f=g.food[i];if(Math.abs(f.x-x)<rr&&Math.abs(f.y-y)<rr&&Math.hypot(f.x-x,f.y-y)<rr){s.mass+=f.v;g.food.splice(i,1);s.ate=(s.ate||0)+1;}}}
  while(g.food.length<FOODN)slFood(g);if(g.food.length>FOODN*2.2)g.food.splice(0,g.food.length-FOODN*2.2);},
 snapFor(r,p){const g=r.g,me=g.snakes.get(p.id);const cx=me&&me.alive?me.pts[0][0]:(p.lx||0),cy=me&&me.alive?me.pts[0][1]:(p.ly||0);if(me&&me.alive){p.lx=cx;p.ly=cy;}const VR=1500+(me?me.r*30:0);
  const sn=[];for(const s of g.snakes.values()){if(!s.alive)continue;const [hx,hy]=s.pts[0];if(Math.hypot(hx-cx,hy-cy)>VR+s.pts.length*SEG)continue;const pts=[];for(let i=0;i<s.pts.length;i+=2){pts.push(Math.round(s.pts[i][0]),Math.round(s.pts[i][1]));}sn.push({id:s.id,n:s.name,c:s.color,r:Math.round(s.r*10)/10,m:s.mass,a:Math.round(s.a*100)/100,b:s.boost&&s.mass>14?1:0,p:pts});}
  const fd=[];for(const f of g.food)if(Math.abs(f.x-cx)<VR&&Math.abs(f.y-cy)<VR)fd.push(f.id,Math.round(f.x),Math.round(f.y),f.v,f.c);
  const o={t:'s',me:me?{alive:me.alive,m:me.mass,k:me.kills,by:me.by||null}:null,sn,fd,ar:AR};
  if((r.n||0)%15===0){o.lb=[...g.snakes.values()].filter(s=>s.alive).sort((a,b)=>b.mass-a.mass).slice(0,10).map(s=>[s.name,s.mass,s.id]);o.mm=[...g.snakes.values()].filter(s=>s.alive).map(s=>[Math.round(s.pts[0][0]),Math.round(s.pts[0][1]),s.id===p.id?1:0]);}
  return o;},every:2};
const FCOL=['#ff7b6b','#ffd86b','#7be26b','#7fd0e8','#c9a6ff','#ff9ec4','#ef8a2c','#59e0d6'];
function slFood(g){const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*(AR-40);g.food.push({id:++g.fid,x:Math.cos(a)*d,y:Math.sin(a)*d,v:1+(Math.random()<.12?2:0),c:FCOL[crypto.randomInt(FCOL.length)]});}
function slSpawn(r,p){const g=r.g;let x,y,t=0;do{const a=Math.random()*Math.PI*2,d=Math.random()*(AR*.75);x=Math.cos(a)*d;y=Math.sin(a)*d;t++;}while(t<30&&[...g.snakes.values()].some(s=>s.alive&&Math.hypot(s.pts[0][0]-x,s.pts[0][1]-y)<400));
 const a=Math.atan2(-y,-x);const s={id:p.id,name:p.name,color:p.color,pts:[],a,ta:a,boost:false,bt:0,mass:10,r:9,alive:true,kills:0,by:null};for(let i=0;i<10;i++)s.pts.push([x-Math.cos(a)*i*SEG,y-Math.sin(a)*i*SEG]);g.snakes.set(p.id,s);}
function slKill(g,s,by){s.alive=false;s.by=by?by.name:'a borda';if(by)by.kills++;const n=Math.max(4,Math.floor(s.mass*.7));const step=Math.max(1,Math.floor(s.pts.length/n));let left=Math.floor(s.mass*.7);for(let i=0;i<s.pts.length&&left>0;i+=step){const v=Math.min(left,Math.max(1,Math.round(s.mass/n)));left-=v;g.food.push({id:++g.fid,x:s.pts[i][0]+(Math.random()-.5)*14,y:s.pts[i][1]+(Math.random()-.5)*14,v:Math.min(6,v),c:s.color});}}
function slBot(g,s){const [x,y]=s.pts[0];if(Math.hypot(x,y)>AR-300){s.ta=Math.atan2(-y,-x);s.boost=false;return;}
 let best=null,bd=420;for(const f of g.food){const d=Math.abs(f.x-x)+Math.abs(f.y-y);if(d<bd){bd=d;best=f;}}
 let danger=null;for(const o of g.snakes.values()){if(o===s||!o.alive)continue;for(let i=0;i<o.pts.length;i+=3){const q=o.pts[i];const dx=q[0]-x,dy=q[1]-y,d=Math.hypot(dx,dy);if(d<110){const ang=Math.atan2(dy,dx);let rel=ang-s.a;rel=Math.atan2(Math.sin(rel),Math.cos(rel));if(Math.abs(rel)<1.2){danger=rel;break;}}}if(danger!==null)break;}
 if(danger!==null){s.ta=s.a-Math.sign(danger||1)*1.4;s.boost=Math.random()<.2;}else if(best){s.ta=Math.atan2(best.y-y,best.x-x)+(Math.random()-.5)*.2;s.boost=false;}else s.ta+= (Math.random()-.5)*.4;}
function addBot(r){const used=new Set(r.players.map(p=>p.name));const nm=BOTN.find(n=>!used.has(n))||'CPU'+r.players.length;const b={id:'b'+crypto.randomBytes(4).toString('hex'),name:nm,bot:true,color:COLORS[r.players.length%COLORS.length]};r.players.push(b);return b;}
const GAMES={pingpong,tetris,pinball,slither:sl};
/* ======================= salas ======================= */
function createRoom(game,code){const G=GAMES[game];const r={code:code||newCode(),game,G,players:[],phase:G.open?'play':'lobby',host:null,touched:Date.now(),n:0};rooms.set(r.code,r);if(G.open)G.start(r);return r;}
function onConn(ws){let me=null,room=null;
 ws.onmessage=m=>{if(!m||typeof m!=='object')return;
  if(m.t==='ping'){ws.send({t:'pong'});return;}
  if(m.t==='hello'){const G=GAMES[m.game];if(!G)return ws.send({t:'err',m:'Jogo indisponível'});let r;
   if(m.code){r=rooms.get(String(m.code).toUpperCase());if(!r&&m.game==='slither'&&String(m.code).toUpperCase()==='ARENA')r=createRoom('slither','ARENA');if(!r)return ws.send({t:'err',m:'Sala não encontrada (pode ter expirado)'});if(r.game!==m.game)return ws.send({t:'err',m:'Este código é de outro jogo'});}
   else r=createRoom(m.game);
   let p=m.token&&r.players.find(x=>x.token===m.token);
   if(p){if(p.ws&&p.ws!==ws)p.ws.close();p.ws=ws;}
   else{if(r.players.filter(x=>!x.bot).length>=r.G.max)return ws.send({t:'err',m:'Sala cheia'});if(r.phase!=='lobby'&&!r.G.open)return ws.send({t:'err',m:'A partida já começou'});
    if(r.players.length>=r.G.max){const bi=r.players.findIndex(x=>x.bot);if(bi>=0){const b=r.players[bi];if(r.G.leave)r.G.leave(r,b);r.players.splice(bi,1);}}
    p={id:'p'+crypto.randomBytes(4).toString('hex'),token:crypto.randomBytes(12).toString('hex'),name:clean(m.name),ws,color:COLORS[r.players.length%COLORS.length]};r.players.push(p);if(!r.host)r.host=p.id;if(r.G.join)r.G.join(r,p);}
   me=p;room=r;r.touched=Date.now();ws.send({t:'welcome',code:r.code,token:p.token,you:p.id});sync(r);return;}
  if(!me||!room)return;room.touched=Date.now();const r=room;
  if(m.t==='opt'){if(me.id===r.host&&r.phase!=='play'&&r.game==='pinball'&&/^[a-z]{3,12}$/.test(String(m.map||''))){r.opts=Object.assign(r.opts||{},{map:m.map});sync(r);}return;}
  if(m.t==='bot'){if(me.id!==r.host||r.phase!=='lobby'||!r.G.bots)return;if(r.players.length>=r.G.max)return ws.send({t:'err',m:'Sala cheia'});addBot(r);sync(r);return;}
  if(m.t==='kick'){if(me.id!==r.host||r.phase!=='lobby')return;r.players=r.players.filter(x=>!(x.bot&&x.id===m.id));sync(r);return;}
  if(m.t==='start'||m.t==='again'){if(me.id!==r.host)return ws.send({t:'err',m:'Só o anfitrião inicia'});if(r.phase==='play'&&!r.G.open)return;
   r.players=r.players.filter(x=>x.bot||(x.ws&&x.ws.open));if(r.players.length<r.G.min)return ws.send({t:'err',m:`Precisa de pelo menos ${r.G.min} jogadores`});r.phase='play';r.G.start(r);sync(r);return;}
  if(m.t==='in'&&r.phase==='play')r.G.input(r,me,m);};
 ws.onclose=()=>{if(room&&me){if(me.ws===ws){me.ws=null;if(room.phase==='lobby'||room.G.open){room.players=room.players.filter(x=>x!==me);if(room.G.leave)room.G.leave(room,me);if(room.host===me.id){const h=room.players.find(x=>!x.bot);room.host=h?h.id:null;}}else if(room.G.leave&&room.game!=='pinball')room.G.leave(room,me);sync(room);}}};}
let last=Date.now();
setInterval(()=>{const now=Date.now(),dt=Math.min(.05,(now-last)/1000);last=now;for(const [c,r] of rooms){
 const humans=r.players.filter(p=>!p.bot&&p.ws&&p.ws.open).length;if(!humans&&now-r.touched>(r.G.open?20000:10*60e3)){rooms.delete(c);continue;}if(humans)r.touched=now;
 if(r.phase!=='play'||!r.g)continue;try{r.G.tick(r,dt);r.n++;if(r.G.snapFor){if(r.n%r.G.every===0)for(const p of r.players)if(p.ws&&p.ws.open&&p.ws.buffered()<512*1024)p.ws.send(r.G.snapFor(r,p));}else if(r.n%r.G.every===0){const s=r.G.snap(r);if(s)bcast(r,s);}}catch(e){console.error('live',c,e.stack);}}},33).unref();
module.exports={attach:server=>attach(server,'/ws',onConn),rooms,GAMES};
