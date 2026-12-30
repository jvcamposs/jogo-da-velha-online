/* NEON RUSH · núcleo compartilhado (cliente + servidor)
   Pistas, tráfego determinístico, bots e regras da sala (servidor autoritativo).
   No navegador: window.CorridaCore · No Node: require('./a/corrida-pistas.js') */
(function(root,factory){const m=factory();if(typeof module!=='undefined'&&module.exports)module.exports=m;else root.CorridaCore=m;})(typeof self!=='undefined'?self:this,function(){
'use strict';
const MAX=10, CP=6, SPACING=3, TICK=50;

/* ---------- carros (originais) ---------- */
const MODELS=[
 {id:0,nome:'Kaze R',estilo:'JDM cupê',top:74,acc:24,grip:1.00,nitro:1.0},
 {id:1,nome:'Brutus V8',estilo:'Muscle',top:79,acc:21,grip:.92,nitro:1.1},
 {id:2,nome:'Faísca GT',estilo:'Superesportivo',top:82,acc:23,grip:.96,nitro:.95},
 {id:3,nome:'Ronin Hatch',estilo:'Hot hatch',top:69,acc:27,grip:1.10,nitro:1.0},
 {id:4,nome:'Tempest X',estilo:'Wide-body',top:77,acc:23,grip:1.05,nitro:1.0},
 {id:5,nome:'Jaguarundi',estilo:'Pickup de rua',top:71,acc:22,grip:1.00,nitro:1.15}];
const COLORS=['#ff2bd6','#00e5ff','#ffd400','#7c4dff','#ff3b3b','#39ff88','#ff8a00','#f4f4f8','#1e6bff','#151520'];
const COLOR_NAMES=['Magenta','Ciano','Amarelo','Roxo','Vermelho','Verde neon','Laranja','Branco','Azul','Preto'];

/* ---------- mapas ---------- */
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const G=k=>k*1;
// polilinha com cantos arredondados (cidade/porto)
function cornered(poly,r){const out=[];const n=poly.length;for(let i=0;i<n;i++){const p=poly[(i-1+n)%n],c=poly[i],q=poly[(i+1)%n];
 const a=[p[0]-c[0],p[1]-c[1]],b=[q[0]-c[0],q[1]-c[1]];const la=Math.hypot(...a),lb=Math.hypot(...b);const ra=Math.min(r,la*.45),rb=Math.min(r,lb*.45);
 out.push([c[0]+a[0]/la*ra,0,c[1]+a[1]/la*ra]);out.push([c[0]+(a[0]/la+b[0]/lb)*r*.29,0,c[1]+(a[1]/la+b[1]/lb)*r*.29]);out.push([c[0]+b[0]/lb*rb,0,c[1]+b[1]/lb*rb]);}return out;}
function polar(n,fr,fy){const out=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2;const r=fr(t);out.push([Math.cos(t)*r,fy?fy(t):0,Math.sin(t)*r]);}return out;}
const MAPS=[
 {id:'centro',nome:'Centro Neon',tipo:'Rua · chuva',ic:'🌃',desc:'Avenidas molhadas, prédios iluminados e tráfego nas duas mãos. Curvas de 90° para drift.',
  width:15,shoulder:2.2,grip:.95,botGrip:.95,lanes:[[-3.6,1],[3.6,-1]],traffic:16,tv:[10,16],
  ctrl:()=>cornered([[0,0],[0,480],[240,480],[240,240],[480,240],[480,600],[720,600],[720,-120],[360,-120],[360,0]].map(p=>[(p[0]-360)*.72,(p[1]-240)*.72]),24)},
 {id:'rodovia',nome:'Rodovia Aurora',tipo:'Rodovia · alta velocidade',ic:'🛣️',desc:'Quatro faixas, retas enormes e caminhões. Pé embaixo e nitro no talo.',
  width:26,shoulder:3,grip:1,botGrip:1,lanes:[[-10,1],[-3.6,1],[3.6,-1],[10,-1]],traffic:26,tv:[20,30],
  ctrl:()=>polar(22,t=>600+105*Math.cos(3*t)+45*Math.sin(2*t),t=>4*Math.sin(2*t))},
 {id:'gelo',nome:'Lago Congelado',tipo:'Gelo · neve',ic:'❄️',desc:'Pista de gelo sobre um lago, aurora no céu. Pouca aderência: tudo é drift.',
  width:20,shoulder:9,grip:.38,botGrip:.42,lanes:[[-4.5,1],[4.5,-1]],traffic:5,tv:[7,11],
  ctrl:()=>polar(20,t=>.8*(330+95*Math.sin(3*t)+40*Math.cos(5*t+1)))},
 {id:'terra',nome:'Cânion Poeira',tipo:'Terra · deserto',ic:'🏜️',desc:'Estrada de terra entre rochas e cactos, com lombadas e muita poeira.',
  width:16,shoulder:7,grip:.62,botGrip:.66,lanes:[[-3.5,1],[3.5,-1]],traffic:4,tv:[9,13],
  ctrl:()=>polar(22,t=>320+105*Math.sin(2*t+1)+55*Math.sin(5*t),t=>7*Math.sin(4*t)+3*Math.sin(9*t))},
 {id:'porto',nome:'Porto Neon',tipo:'Docas · neblina',ic:'⚓',desc:'Corredores de contêineres, guindastes e chicanes apertadas no cais.',
  width:16,shoulder:2,grip:.93,botGrip:.93,lanes:[[-3.8,1],[3.8,-1]],traffic:10,tv:[8,13],
  ctrl:()=>cornered([[0,0],[0,500],[200,500],[200,300],[400,300],[400,620],[700,620],[700,0],[520,0],[520,-160],[160,-160],[160,0]].map(p=>[(p[0]-350)*.75,(p[1]-230)*.75]),22)},
 {id:'serra',nome:'Serra das Curvas',tipo:'Montanha · subidas',ic:'⛰️',desc:'Estrada estreita na serra, sobe e desce entre pinheiros. Precisão total.',
  width:13,shoulder:3,grip:.97,botGrip:.97,lanes:[[-3.2,1],[3.2,-1]],traffic:6,tv:[11,16],
  ctrl:()=>polar(26,t=>.78*(420+150*Math.sin(3*t)+70*Math.sin(7*t+2)),t=>18*Math.sin(2*t)+7*Math.sin(5*t+1))}];
const mapById=id=>MAPS.find(m=>m.id===id)||MAPS[0];

function catmull(cp){const n=cp.length,out=[];const dist=(a,b)=>Math.pow(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1e-3,.5);
 for(let i=0;i<n;i++){const P0=cp[(i-1+n)%n],P1=cp[i],P2=cp[(i+1)%n],P3=cp[(i+2)%n];const t0=0,t1=t0+dist(P0,P1),t2=t1+dist(P1,P2),t3=t2+dist(P2,P3);
  const seg=Math.hypot(P2[0]-P1[0],P2[2]-P1[2]);const st=Math.max(4,Math.ceil(seg));
  for(let s=0;s<st;s++){const t=t1+(t2-t1)*s/st;const L=(A,B,ta,tb)=>A.map((v,k)=>(tb-t)/(tb-ta)*v+(t-ta)/(tb-ta)*B[k]);
   const A1=L(P0,P1,t0,t1),A2=L(P1,P2,t1,t2),A3=L(P2,P3,t2,t3),B1=L(A1,A2,t0,t2),B2=L(A2,A3,t1,t3);out.push(L(B1,B2,t1,t2));}}return out;}

const cache={};
function buildTrack(id){if(cache[id])return cache[id];const M=mapById(id);const d=catmull(M.ctrl());
 const cum=[0];for(let i=1;i<=d.length;i++){const a=d[i-1],b=d[i%d.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[2]-a[2]));}
 const L0=cum[d.length];const n=Math.round(L0/SPACING);const sp=L0/n;
 const x=new Float32Array(n),y=new Float32Array(n),z=new Float32Array(n),tx=new Float32Array(n),tz=new Float32Array(n),k=new Float32Array(n),c=new Float32Array(n+1);
 let j=0;for(let i=0;i<n;i++){const s=i*sp;while(cum[j+1]<s)j++;const a=d[j],b=d[(j+1)%d.length];const f=(s-cum[j])/((cum[j+1]-cum[j])||1);x[i]=a[0]+(b[0]-a[0])*f;y[i]=a[1]+(b[1]-a[1])*f;z[i]=a[2]+(b[2]-a[2])*f;}
 for(let i=0;i<n;i++){const a=(i-1+n)%n,b=(i+1)%n;const dx=x[b]-x[a],dz=z[b]-z[a],l=Math.hypot(dx,dz)||1;tx[i]=dx/l;tz[i]=dz/l;c[i]=i*sp;}c[n]=n*sp;
 for(let i=0;i<n;i++){const a=(i-3+n)%n,b=(i+3)%n;let da=Math.atan2(tx[b],tz[b])-Math.atan2(tx[a],tz[a]);while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;k[i]=da/(6*sp);}
 let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;for(let i=0;i<n;i++){minx=Math.min(minx,x[i]);maxx=Math.max(maxx,x[i]);minz=Math.min(minz,z[i]);maxz=Math.max(maxz,z[i]);}
 const T={id:M.id,map:M,n,sp,L:n*sp,x,y,z,tx,tz,k,cum:c,width:M.width,half:M.width/2,wall:M.width/2+M.shoulder,grip:M.grip,box:[minx,maxx,minz,maxz]};
 T.traffic=makeTraffic(T);return cache[id]=T;}
const mod=(a,L)=>((a%L)+L)%L;
function at(T,along,lat){along=mod(along,T.L);const f=along/T.sp;const i=Math.floor(f)%T.n,j=(i+1)%T.n,u=f-Math.floor(f);
 const txv=T.tx[i]+(T.tx[j]-T.tx[i])*u,tzv=T.tz[i]+(T.tz[j]-T.tz[i])*u,l=Math.hypot(txv,tzv)||1;const tX=txv/l,tZ=tzv/l;lat=lat||0;
 return {i,x:T.x[i]+(T.x[j]-T.x[i])*u+tZ*lat,y:T.y[i]+(T.y[j]-T.y[i])*u,z:T.z[i]+(T.z[j]-T.z[i])*u-tX*lat,tx:tX,tz:tZ,h:Math.atan2(tX,tZ),slope:(T.y[j]-T.y[i])/T.sp};}
// posição mais próxima na pista; lat>0 = lado esquerdo do sentido de corrida
function locate(T,px,pz,hint,win){let best=-1,bd=1e18;const n=T.n;
 if(hint==null||hint<0){for(let i=0;i<n;i+=2){const d=(T.x[i]-px)**2+(T.z[i]-pz)**2;if(d<bd){bd=d;best=i;}}hint=best;win=4;}
 for(let o=-win;o<=win;o++){const i=(hint+o+n)%n;const d=(T.x[i]-px)**2+(T.z[i]-pz)**2;if(d<bd){bd=d;best=i;}}
 const i=best;const dx=px-T.x[i],dz=pz-T.z[i];let a=dx*T.tx[i]+dz*T.tz[i];const lat=dx*T.tz[i]-dz*T.tx[i];
 const along=mod(T.cum[i]+a,T.L);const j=a>=0?(i+1)%n:(i-1+n)%n;const u=Math.min(1,Math.abs(a)/T.sp);
 return {i,along,lat,y:T.y[i]+(T.y[j]-T.y[i])*u,d:Math.sqrt(bd)};}

/* ---------- tráfego civil determinístico (mesmo resultado no servidor e em todos os clientes) ---------- */
const TTYPES=['sedan','taxi','van','sedan','hatch','caminhao','onibus'];
function makeTraffic(T){const M=T.map,r=rng(M.id.length*977+T.n);const list=[];if(!M.traffic)return list;
 for(let i=0;i<M.traffic;i++){const lane=M.lanes[i%M.lanes.length];let type;if(M.id==='rodovia')type=r()<.35?'caminhao':r()<.5?'sedan':'van';else if(M.id==='porto')type=r()<.6?'caminhao':'van';else if(M.id==='centro')type=r()<.25?'taxi':r()<.12?'onibus':r()<.5?'sedan':'hatch';else type=r()<.5?'sedan':'van';
  const len=type==='caminhao'?11:type==='onibus'?11:type==='van'?5.2:4.4;
  list.push({i,lat:lane[0],dir:lane[1],v:M.tv[0]+r()*(M.tv[1]-M.tv[0]),s0:(i+.5)/M.traffic*T.L+r()*30,type,len,col:Math.floor(r()*8)});}return list;}
function trafficAt(T,c,t){const along=mod(c.s0+c.dir*c.v*t,T.L);const p=at(T,along,c.lat);return {along,x:p.x,y:p.y,z:p.z,h:c.dir>0?p.h:p.h+Math.PI,tx:p.tx*c.dir,tz:p.tz*c.dir};}

/* ---------- sala (regras, bots, validação) ---------- */
const BOTS=['Vulto','Sombra','Turbo','Faísca','Raio','Cometa','Fantasma','Lince','Corvo','Nêmesis','Zênite'];
const clean=n=>String(n||'').replace(/[<>&"'`]/g,'').trim().slice(0,16)||'Piloto';
const tok=()=>Array.from({length:24},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random()*32)]).join('');
class Room{
 constructor(code,o={}){this.code=code;this.map=mapById(o.map).id;this.mode=o.mode==='sprint'?'sprint':'circuito';this.botsOn=o.bots!==false;this.now=o.now||(()=>Date.now());this.tokenFn=o.token||tok;
  this.phase='lobby';this.players=new Map();this.nextId=1;this.host=null;this.race=null;this.lastTick=this.now();this.idleSince=null;this.solo=!!o.solo;}
 laps(){return this.mode==='sprint'?1:3;}
 humans(){return [...this.players.values()];}
 add(o,send){if(this.phase==='countdown'||this.phase==='race')throw Error('Corrida em andamento. Entre de novo em instantes.');
  if(this.humans().length>=MAX)throw Error('Sala cheia (10 pilotos)');
  const used=new Set(this.humans().map(p=>p.color));let color=Number.isInteger(o.color)&&o.color>=0&&o.color<COLORS.length?o.color:0;if(used.has(color))for(let i=0;i<COLORS.length;i++)if(!used.has(i)){color=i;break;}
  const p={id:this.nextId++,token:this.tokenFn(),name:clean(o.name),color,model:Number.isInteger(o.model)&&MODELS[o.model]?o.model:0,ready:false,online:true,send,offAt:0};
  this.players.set(p.id,p);if(!this.host||!this.players.has(this.host))this.host=p.id;
  p.send({t:'hello',id:p.id,token:p.token,code:this.code,srv:this.now()});this.lobby();return p;}
 resume(token,send){const p=this.humans().find(q=>q.token===token);if(!p)throw Error('Sessão expirada');p.send=send;p.online=true;p.offAt=0;
  p.send({t:'hello',id:p.id,token:p.token,code:this.code,srv:this.now()});
  if(this.race&&(this.phase==='race'||this.phase==='countdown')){p.send(this.goMsg());const e=this.race.ents.find(e=>e.id===p.id);
   if(e&&!e.fin){e.ctrl='human';e.lastT=this.now();p.send({t:'take',x:e.x,y:e.y,z:e.z,h:e.h,v:e.v,P:e.P,cps:e.cps,n:e.n});}}
  else if(this.phase==='results')p.send(this.resMsg());else this.lobby();return p;}
 disconnect(p){if(!p)return;p.online=false;p.offAt=this.now();p.send=()=>{};if(this.race){const e=this.race.ents.find(e=>e.id===p.id);if(e&&!e.fin)this.toBot(e);}this.lobby();}
 broadcast(m){for(const p of this.players.values())if(p.online)try{p.send(m);}catch(e){}}
 lobby(){if(this.phase!=='lobby'&&this.phase!=='results')return;this.broadcast({t:'lobby',code:this.code,host:this.host,map:this.map,mode:this.mode,bots:this.botsOn,phase:this.phase,
  players:this.humans().map(p=>({id:p.id,name:p.name,color:p.color,model:p.model,ready:p.ready,online:p.online}))});}
 handle(p,m){if(!m||typeof m!=='object')return;const isHost=p.id===this.host;
  switch(m.t){
  case 'ping':p.send({t:'pong',c:m.c,srv:this.now()});return;
  case 'set':if(this.phase==='race'||this.phase==='countdown')return;
   if(Number.isInteger(m.model)&&MODELS[m.model])p.model=m.model;
   if(Number.isInteger(m.color)&&m.color>=0&&m.color<COLORS.length&&!this.humans().some(q=>q!==p&&q.color===m.color))p.color=m.color;
   if(typeof m.ready==='boolean')p.ready=m.ready;this.lobby();this.autoStart();return;
  case 'cfg':if(!isHost||this.phase!=='lobby')return;if(m.map&&MAPS.some(x=>x.id===m.map))this.map=m.map;if(m.mode==='sprint'||m.mode==='circuito')this.mode=m.mode;if(typeof m.bots==='boolean')this.botsOn=m.bots;this.lobby();return;
  case 'start':if(!isHost||this.phase!=='lobby')return;this.start();return;
  case 'again':if(!isHost||this.phase!=='results')return;this.phase='lobby';this.race=null;for(const q of this.players.values())q.ready=false;this.lobby();if(this.solo)this.start();return;
  case 'st':this.report(p,m);return;}}
 autoStart(){if(this.phase!=='lobby')return;const on=this.humans().filter(p=>p.online);if(on.length&&on.every(p=>p.ready))this.start();}
 goMsg(){const r=this.race;return {t:'go',map:this.map,mode:this.mode,laps:r.laps,goAt:r.goAt,srv:this.now(),ents:r.ents.map(e=>({id:e.id,name:e.name,color:e.color,model:e.model,human:e.human,P:e.P0,lat:e.lat0}))};}
 start(){const T=buildTrack(this.map);const hs=this.humans().filter(p=>p.online);if(!hs.length)return;
  const ents=hs.map(p=>({id:p.id,name:p.name,color:p.color,model:p.model,human:true,ctrl:'human'}));
  if(this.botsOn){const used=new Set(ents.map(e=>e.color));let b=0;while(ents.length<MAX){let c=Math.floor(Math.random()*COLORS.length);for(let k=0;k<COLORS.length&&used.has(c);k++)c=(c+1)%COLORS.length;used.add(c);
   ents.push({id:1000+b,name:BOTS[b%BOTS.length],color:c,model:Math.floor(Math.random()*MODELS.length),human:false,ctrl:'bot'});b++;}}
  for(let i=ents.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ents[i],ents[j]]=[ents[j],ents[i]];}
  const laneW=Math.min(T.half*.45,3.4);
  ents.forEach((e,i)=>{e.P0=-(7+Math.floor(i/2)*8);e.lat0=(i%2?1:-1)*laneW;e.P=e.P0;e.lat=e.lat0;e.v=0;e.n=.35;e.cps=0;e.fin=null;e.place=0;
   const q=at(T,e.P,e.lat);e.x=q.x;e.y=q.y;e.z=q.z;e.h=q.h;e.along=mod(e.P,T.L);e.idx=q.i;e.lastT=0;e.skill=.9+Math.random()*.09;e.latT=e.lat;e.latAt=0;e.nitroing=false;});
  this.race={T,laps:this.laps(),ents,goAt:this.now()+4200,finCount:0,firstFin:0,allDoneAt:0,snapN:0};this.phase='countdown';
  for(const p of this.players.values())p.ready=false;this.broadcast(this.goMsg());}
 toBot(e){e.ctrl='bot';e.latT=Math.max(-this.race.T.half+2,Math.min(this.race.T.half-2,e.lat));}
 report(p,m){const r=this.race;if(!r||this.phase!=='race')return;const e=r.ents.find(e=>e.id===p.id);if(!e||e.fin||e.ctrl!=='human')return;
  const T=r.T,now=this.now();const x=+m.x,z=+m.z;if(!Number.isFinite(x)||!Number.isFinite(z))return;
  const dt=Math.max(.04,(now-(e.lastT||now))/1000);const loc=locate(T,x,z,e.idx,45);
  const jump=Math.hypot(x-e.x,z-e.z);let dA=loc.along-e.along;if(dA>T.L/2)dA-=T.L;if(dA<-T.L/2)dA+=T.L;
  const okReset=m.r&&Math.abs(dA)<8&&Math.abs(loc.lat)<T.half;
  if(!okReset&&(jump>120*dt+8||Math.abs(loc.lat)>T.wall+3||Math.abs(dA)>120*dt+8)){e.bad=(e.bad||0)+1;p.send({t:'fix',x:e.x,y:e.y,z:e.z,h:e.h,P:e.P});e.lastT=now;return;}
  e.P+=dA;e.along=loc.along;e.idx=loc.i;e.lat=loc.lat;e.x=x;e.z=z;e.y=Number.isFinite(+m.y)?+m.y:loc.y;e.h=+m.h||0;e.v=Math.max(-30,Math.min(130,+m.v||0));e.n=Math.max(0,Math.min(1,+m.n||0));e.lastT=now;
  this.advance(e,p);}
 advance(e,p){const r=this.race,L=r.T.L,len=L/CP,total=r.laps*CP;
  while(e.cps<total&&e.P>=(e.cps+1)*len){e.cps++;if(p&&p.online)p.send({t:'cp',cps:e.cps});}
  if(e.cps>=total&&!e.fin){e.fin=this.now()-r.goAt;e.place=++r.finCount;if(!r.firstFin)r.firstFin=this.now();if(p&&p.online)p.send({t:'fin',place:e.place,time:e.fin});}}
 botStep(e,dt,t){const r=this.race,T=r.T,M=T.map,spec=MODELS[e.model];
  const best=Math.max(...r.ents.filter(x=>x.human).map(x=>x.P),-1e9);
  let top=spec.top*e.skill;if(best>-1e9){if(e.P>best+160)top*=.9;else if(e.P<best-220)top*=1.07;}
  e.n=Math.min(1,e.n+dt*.045);
  let tgt=top;const aLat=9.8*2.3*M.botGrip;const i0=Math.floor(mod(e.P,L_(T))/T.sp);let maxk=0;
  for(let j=1;j<=60;j+=2){const k=Math.abs(T.k[(i0+j)%T.n]);maxk=Math.max(maxk,k);const vc=Math.sqrt(aLat/Math.max(k,1e-4));const d=j*T.sp;tgt=Math.min(tgt,Math.sqrt(vc*vc+2*24*d));}
  const kNow=Math.abs(T.k[i0%T.n]);tgt=Math.min(tgt,Math.sqrt(aLat/Math.max(kNow,1e-4)));
  e.nitroing=e.n>.25&&maxk<.004&&e.v>30;if(e.nitroing){tgt+=14;e.n-=dt*.3;}
  if(e.v<tgt)e.v+=spec.acc*(e.nitroing?1.5:1)*Math.max(.15,1-e.v/(tgt+18))*dt;else e.v=Math.max(tgt,e.v-30*dt);
  if(t>e.latAt){e.latAt=t+2+Math.random()*3;e.latT=(Math.random()*2-1)*(T.half-2.2);}
  for(const c of T.traffic){const q=trafficAt(T,c,t);let d=q.along-mod(e.P,T.L);if(d<-T.L/2)d+=T.L;if(d>0&&d<45&&Math.abs(c.lat-e.latT)<3.4){e.latT=c.lat>0?c.lat-5.5:c.lat+5.5;e.latT=Math.max(-T.half+1.6,Math.min(T.half-1.6,e.latT));}}
  const dl=e.latT-e.lat;e.lat+=Math.sign(dl)*Math.min(Math.abs(dl),5*dt);
  e.P+=e.v*dt;const q=at(T,e.P,e.lat);e.x=q.x;e.y=q.y;e.z=q.z;e.h=q.h-Math.sign(dl)*Math.min(.12,Math.abs(dl)*.05);e.along=mod(e.P,T.L);e.idx=q.i;this.advance(e,null);}
 tick(){const now=this.now(),dt=Math.min(.12,(now-this.lastTick)/1000);this.lastTick=now;
  for(const p of [...this.players.values()])if(!p.online&&now-p.offAt>(this.race&&this.phase!=='results'?120000:15000)){this.players.delete(p.id);if(this.host===p.id){const nx=this.humans().find(q=>q.online)||this.humans()[0];this.host=nx?nx.id:null;}this.lobby();}
  if(this.host&&this.players.get(this.host)&&!this.players.get(this.host).online){const nx=this.humans().find(q=>q.online);if(nx&&now-this.players.get(this.host).offAt>8000){this.host=nx.id;this.lobby();}}
  const r=this.race;
  if(this.phase==='countdown'&&now>=r.goAt){this.phase='race';for(const e of r.ents)e.lastT=now;}
  if(this.phase==='race'){const t=(now-r.goAt)/1000;for(const e of r.ents)if(e.ctrl==='bot'&&!e.fin)this.botStep(e,dt,t);
   const humansIn=r.ents.filter(e=>e.human&&e.ctrl==='human');const allDone=humansIn.length>0&&humansIn.every(e=>e.fin);
   if(allDone&&!r.allDoneAt)r.allDoneAt=now;
   const cap=r.laps*r.T.L/22*1000+60000;
   if((r.allDoneAt&&now-r.allDoneAt>2500)||(r.firstFin&&now-r.firstFin>45000)||now-r.goAt>cap||!this.humans().some(p=>p.online))this.finish();
   else this.snap(now);}
  return this.humans().length===0;}
 rank(){const r=this.race;return [...r.ents].sort((a,b)=>(a.fin&&b.fin)?a.fin-b.fin:a.fin?-1:b.fin?1:b.P-a.P);}
 snap(now){const r=this.race;const R=a=>Math.round(a*10)/10;
  this.broadcast({t:'s',srv:now,rank:this.rank().map(e=>e.id),c:r.ents.map(e=>[e.id,R(e.x),R(e.y),R(e.z),Math.round(e.h*100)/100,R(e.v),Math.round(e.n*100)/100,R(e.P),e.fin?1:0,e.ctrl==='bot'?1:0,e.cps])});}
 resMsg(){return {t:'res',list:this.res,laps:this.race?this.race.laps:3,map:this.map};}
 finish(){const r=this.race;this.res=this.rank().map((e,i)=>({id:e.id,name:e.name,color:e.color,model:e.model,human:e.human,place:i+1,time:e.fin,P:Math.round(e.P)}));
  this.phase='results';this.broadcast(this.resMsg());this.lobby();}
}

/* ---------- largada / longitudinal (compartilhado p/ teste de regressao) ---------- */
// Durante a contagem (canDrive=false) NENHUM pedal vale: segurar acelerador so
// faz barulho/fumaca, e o freio NAO pode virar re (bug: carro andava pra tras
// no comeco da corrida porque o freio automatico da contagem caia no ramo de re).
function driveInputs(canDrive,fin,inp){if(fin)return{thr:.55,brk:0,hb:false,ni:false};
 if(!canDrive)return{thr:0,brk:0,hb:false,ni:false};
 return{thr:inp.thr||0,brk:inp.brk||0,hb:!!inp.hb,ni:!!inp.ni};}
function longStep(vf,dt,o){const thr=o.thr||0,brk=o.brk||0;
 if(thr>0){if(vf<-1)vf+=34*dt*thr;else vf+=o.acc*(o.ni?1.55:1)*thr*Math.max(.08,1-vf/o.top)*dt;}
 if(brk>0){if(vf>1)vf-=40*brk*dt;else vf=Math.max(-15,vf-11*brk*dt);}
 if(!thr&&!brk)vf-=Math.sign(vf)*Math.min(Math.abs(vf),(1.6+.0006*vf*vf)*dt);
 return vf;}

function L_(T){return T.L;}
return {MAX,CP,TICK,MODELS,COLORS,COLOR_NAMES,MAPS,mapById,buildTrack,at,locate,mod,trafficAt,Room,rng,clean,driveInputs,longStep};
});
