'use strict';
// MAISON · Jogos de Rua: motor compartilhado dos 8 jogos derivados do Paulista.
// WebSocket em /rua-ws?game=<slug>, salas por código até 10, solo com bots,
// simulação autoritativa e regra central própria por jogo (entregas, captura,
// baliza, paradas de ônibus, radar, drift...). Preserva /ws, /corrida-ws e
// /paulista-ws encadeando os listeners de upgrade anteriores.
const crypto=require('node:crypto');

const MAXP=10;
const VEHICLES={
 hatch:{label:'Hatch',accel:14,top:38,steer:7,width:1.8,len:4.2},
 sedan:{label:'Sedan',accel:13,top:40,steer:6.2,width:1.85,len:4.7},
 suv:{label:'SUV',accel:12.5,top:39,steer:5.4,width:2,len:4.8},
 picape:{label:'Picape',accel:12,top:38,steer:5.2,width:2.05,len:5.3},
 esportivo:{label:'Esportivo',accel:19,top:52,steer:8,width:1.9,len:4.4},
 taxi:{label:'Táxi',accel:13.5,top:38,steer:6.5,width:1.85,len:4.6},
 moto:{label:'Moto',accel:20,top:48,steer:9.5,width:.8,len:2.1},
 van:{label:'Van de entregas',accel:11,top:36,steer:5.6,width:2.05,len:5.4},
 onibus:{label:'Ônibus',accel:8.5,top:31,steer:4.4,width:2.5,len:11},
 viatura:{label:'Viatura',accel:17,top:50,steer:7.6,width:1.9,len:4.7},
};
const COLORS=['#c93135','#254bb9','#e9bb45','#ededed','#262d39','#3b928c','#e07b39','#7a4fa3'];
const BOTNAMES=['Bia','Caio','Duda','Edu','Fê','Gil','Hugo','Iara','Joca','Kika'];
const ROAD_LANES=[-9,-6,-3,0,3,6,9];
const BAIRROS=['Centro','Vila Arens','Anhangabaú','Retiro','Jardim Paulista','Vila Progresso','Medeiros','Eloy Chaves'];
// total = extensão da pista (m); limit = relógio da partida (s)
const GAMES={
 'motoboy-express':{title:'Motoboy Express',total:1800,limit:240,vehicles:['moto'],traffic:'pesado',
  objective:'Pegue o pedido no ponto verde e entregue no ponto laranja antes do prazo. Corredor vale bônus; queda atrasa.'},
 'fuga-na-marginal':{title:'Fuga na Marginal',total:2200,limit:186,vehicles:['hatch','sedan','suv','esportivo','taxi'],traffic:'pesado',
  objective:'Um foge, os outros são viaturas. Cerque o fugitivo por 2 segundos para capturar. 3 rodadas, fugitivo troca a cada rodada.'},
 'rei-da-baliza':{title:'Rei da Baliza',total:900,limit:210,vehicles:['hatch','sedan','suv','picape','taxi'],traffic:'leve',
  objective:'Estacione na vaga marcada e pare dentro dela. Precisão e rapidez pontuam; encostar tira ponto e a torcida buzina.'},
 'entrega-em-jundiai':{title:'Entrega em Jundiaí',total:2000,limit:270,vehicles:['hatch','picape','van','moto'],traffic:'pesado',
  objective:'Entregue pelos bairros antes do cliente ligar de novo. Subida pesa, rua é estreita e o prazo aperta.'},
 'onibus-lotado':{title:'Ônibus Lotado',total:1600,limit:270,vehicles:['onibus'],traffic:'pesado',
  objective:'Pare em todos os pontos, abra a porta e cuide do conforto: freada e curva brusca derrubam passageiro e ponto.'},
 'blitz':{title:'Blitz',total:1800,limit:210,vehicles:['hatch','sedan','suv','esportivo','taxi','moto'],traffic:'pesado',
  objective:'Passe pelos radares abaixo de 60 km/h, desvie dos cones pelo portão certo e saia da blitz sem multa.'},
 'drift-na-serra':{title:'Drift na Serra',total:1800,limit:210,vehicles:['hatch','sedan','esportivo','taxi'],traffic:'leve',
  objective:'Derrape nas curvas da serra com o freio de mão (Espaço) e emende combos. Bater ou sair da pista quebra o combo.'},
 'corrida-de-onibus':{title:'Corrida de Ônibus',total:1800,limit:240,vehicles:['onibus'],traffic:'pesado',
  objective:'Chegue primeiro em cada ponto para pegar todos os passageiros esperando. Lotação e tempo viram pontos.'},
};
const EVENT_RULES={
 near:{points:100,minGap:900,cap:80,minSpeed:8},
 corridor:{points:150,minGap:900,cap:80,minSpeed:8},
 crash:{points:-150,minGap:700,cap:200,minSpeed:0},
 redlight:{points:-100,minGap:3000,cap:20,minSpeed:4},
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
const scored=(r,p,type,points,extra)=>{p.score+=points;
 if(p.conn)send(p.conn,{t:'scored',type,points,combo:p.combo||0,score:p.score,...(extra||{})});};

// ---------- alvos/objetivos por jogo (determinísticos, iguais p/ todos) ----------
function targetsFor(game){
 const T=[];
 if(game==='motoboy-express'||game==='entrega-em-jundiai'){
  const n=game==='motoboy-express'?4:4;
  for(let i=0;i<n;i++){
   T.push({kind:'pickup',prog:220+i*420,x:i%2?9:-9,label:game==='motoboy-express'?'🍔 Pegar pedido':'📦 Coletar encomenda'});
   T.push({kind:'dropoff',prog:430+i*420,x:i%2?-9:9,
    label:game==='motoboy-express'?'🏠 Entregar pedido':'🏠 Entregar em '+BAIRROS[i%BAIRROS.length]});
  }
 }else if(game==='rei-da-baliza'){
  for(let i=0;i<4;i++)T.push({kind:'bay',prog:170+i*200,x:9.8,label:'🅿️ Vaga '+(i+1)+' — pare dentro!'});
 }else if(game==='onibus-lotado'){
  for(let i=0;i<7;i++)T.push({kind:'stop',prog:200+i*200,x:9,label:'🚏 Ponto '+(i+1)+' — pare e abra a porta'});
 }else if(game==='corrida-de-onibus'){
  for(let i=0;i<6;i++)T.push({kind:'stop',prog:250+i*260,x:9,passengers:5+((i*7)%8),
   label:'🚏 Ponto '+(i+1)+' — chegue primeiro!'});
 }else if(game==='blitz'){
  for(let i=0;i<5;i++){
   T.push({kind:'gate',prog:180+i*340,x:[-6,0,6,-3,3][i],label:'🚧 Passe pelo portão de cones'});
   T.push({kind:'radar',prog:340+i*340,x:0,label:'📸 Radar 60 km/h à frente'});
  }
 }
 return T;
}
function objectiveOf(r,p){
 const g=GAMES[r.game];
 if(r.game==='fuga-na-marginal'){
  const fug=r.players.find(q=>q.role==='fugitivo');
  if(p.role==='fugitivo')return{text:'🏃 Você é o fugitivo! Sobreviva à rodada.',x:p.x,prog:Math.min(p.progress+220,g.total),kind:'escape'};
  return fug?{text:'🚓 Capture '+fug.name+' — fique colado por 2s!',x:fug.x,prog:fug.progress,kind:'chase'}
   :{text:'🚓 Capture o fugitivo!',x:0,prog:p.progress+100,kind:'chase'};
 }
 if(r.game==='drift-na-serra')
  return{text:'🌀 Derrape com Espaço nas curvas — combo x'+Math.max(1,p.combo||1),x:0,prog:Math.min(p.progress+160,g.total),kind:'drift'};
 const t=r.targets[p.targetIdx];
 if(!t)return{text:'🏁 Objetivos cumpridos — cruze a chegada!',x:0,prog:g.total,kind:'finish'};
 let text=t.label;
 if(r.game==='corrida-de-onibus'&&r.claimed[p.targetIdx]&&r.claimed[p.targetIdx]!==p.id)
  text='🚏 Ponto '+(p.targetIdx+1)+' já foi pego — corre pro próximo!';
 return{text,x:t.x,prog:t.prog,kind:t.kind};
}

function forceVehicle(r,vehicle){
 const allowed=GAMES[r.game].vehicles;
 return allowed.includes(vehicle)?vehicle:allowed[0];
}
const lobbyMsg=r=>({t:'lobby',code:r.code,host:r.host,game:r.game,traffic:r.traffic,bots:r.bots,
 players:r.players.map(p=>({id:p.id,name:p.name,vehicle:p.vehicle,color:p.color,ready:p.ready,bot:p.bot}))});

function newRoom(game,opts={}){
 const r={code:code(),game,phase:'lobby',host:null,players:[],updated:Date.now(),
  traffic:['leve','pesado','travada'].includes(opts.traffic)?opts.traffic:GAMES[game].traffic,
  bots:clamp(Number(opts.bots)||0,0,9),seed:0,goAt:0,results:null,
  targets:targetsFor(game),claimed:{},round:0,roundEndsAt:0,fugitiveIdx:0};
 rooms.set(r.code,r);return r;
}
function blankPlayer(r,conn,name,vehicle,color,bot){
 return{id:(bot?'b':'')+crypto.randomBytes(4).toString('hex'),name,bot:!!bot,conn,
  vehicle:forceVehicle(r,vehicle),color:cleanColor(color),ready:!!bot,role:null,
  x:0,progress:0,speed:0,heading:0,score:0,combo:0,comboAt:0,finished:false,finishTime:null,
  keys:{},events:{},sidewalkT:0,shieldUntil:0,skill:bot?.8+Math.random()*.25:1,
  phase:Math.random()*10,botEventAt:0,targetIdx:0,carrying:false,deadlineAt:0,dwell:0,
  comfort:100,passengers:0,deliveries:0,fines:0,captureT:0,prevSpeed:0,detail:''};
}
function addPlayer(r,conn,name,vehicle,color){
 if(r.phase!=='lobby')throw Error('A partida já começou. Peça uma nova sala ao anfitrião.');
 if(r.players.filter(p=>!p.bot).length>=MAXP)throw Error('Sala cheia (10 jogadores).');
 const p=blankPlayer(r,conn,cleanName(name),vehicle,color,false);
 r.players.push(p);if(!r.host)r.host=p.id;
 if(conn){conn.room=r;conn.player=p;send(conn,{t:'welcome',id:p.id,code:r.code});}
 return p;
}
function fillBots(r){
 const want=Math.min(MAXP,r.players.filter(p=>!p.bot).length+r.bots);
 let i=r.players.filter(p=>p.bot).length;
 const allowed=GAMES[r.game].vehicles;
 while(r.players.length<want){
  const p=blankPlayer(r,null,BOTNAMES[i%BOTNAMES.length]+' (CPU)',
   allowed[i%allowed.length],COLORS[(i+2)%COLORS.length],true);
  r.players.push(p);i++;
 }
}
function setupRound(r){
 // Fuga: papéis e posições da rodada; fugitivo gira entre os jogadores.
 const g=GAMES[r.game];
 r.players.forEach((p,i)=>{
  p.finished=false;p.finishTime=null;p.keys={};p.captureT=0;p.dwell=0;
  if(r.game==='fuga-na-marginal'){
   const isFug=i===(r.fugitiveIdx%r.players.length);
   p.role=isFug?'fugitivo':'viatura';
   p.vehicle=isFug?forceVehicle(r,p.baseVehicle||p.vehicle):'viatura';
   p.x=isFug?0:ROAD_LANES[i%ROAD_LANES.length];
   p.progress=isFug?140:-Math.floor(i/3)*10;
   p.speed=0;p.heading=0;
  }
 });
 r.roundEndsAt=Date.now()+62000;
 bc(r,{t:'round',round:r.round+1,totalRounds:3,
  fugitive:(r.players.find(p=>p.role==='fugitivo')||{}).name||''});
}
function spawn(r){
 fillBots(r);
 const g=GAMES[r.game];
 r.phase='countdown';r.goAt=Date.now()+4000;r.seed=crypto.randomInt(1,2**31);r.results=null;
 r.claimed={};r.round=0;r.fugitiveIdx=0;
 r.players.forEach((p,i)=>{
  p.baseVehicle=p.vehicle;
  p.x=(i%3-1)*3.4;p.progress=-Math.floor(i/3)*8;p.speed=0;p.heading=0;p.score=0;
  p.combo=0;p.comboAt=0;p.finished=false;p.finishTime=null;p.keys={};p.events={};
  p.sidewalkT=0;p.shieldUntil=0;p.targetIdx=0;p.carrying=false;p.dwell=0;
  p.comfort=100;p.passengers=0;p.deliveries=0;p.fines=0;p.captureT=0;p.role=null;p.detail='';
  p.deadlineAt=r.goAt+50000;
 });
 if(r.game==='fuga-na-marginal')setupRound(r);
 bc(r,{t:'start',game:r.game,title:g.title,goAt:r.goAt,seed:r.seed,traffic:r.traffic,
  total:g.total,limit:g.limit,objective:g.objective,
  players:r.players.map(p=>({id:p.id,name:p.name,vehicle:p.vehicle,color:p.color,bot:p.bot,
   role:p.role,x:p.x,progress:p.progress}))});
}
function ranking(r){return [...r.players].sort((a,b)=>b.score-a.score||b.progress-a.progress);}
function detailOf(r,p){
 if(r.game==='motoboy-express'||r.game==='entrega-em-jundiai')return p.deliveries+' entregas';
 if(r.game==='fuga-na-marginal')return p.role==='fugitivo'?'fugitivo da rodada':'viatura';
 if(r.game==='rei-da-baliza')return p.targetIdx+' vagas';
 if(r.game==='onibus-lotado')return p.passengers+' passageiros · conforto '+Math.round(p.comfort)+'%';
 if(r.game==='corrida-de-onibus')return p.passengers+' passageiros';
 if(r.game==='blitz')return p.fines+' multas';
 if(r.game==='drift-na-serra')return 'combo máx. x'+(p.maxCombo||1);
 return '';
}
function finishRoom(r){
 r.phase='results';
 r.results=ranking(r).map((p,i)=>({id:p.id,name:p.name,vehicle:p.vehicle,color:p.color,bot:p.bot,
  place:i+1,score:p.score,finished:p.finished,time:p.finishTime,detail:detailOf(r,p),
  progress:Math.round(Math.min(p.progress,GAMES[r.game].total))}));
 bc(r,{t:'results',rows:r.results});
}
function applyEvent(r,p,type){
 const rule=EVENT_RULES[type];if(!rule||p.finished||r.phase!=='race')return null;
 if(type==='crash'&&Date.now()<(p.shieldUntil||0))return null;
 const now=Date.now();const st=p.events[type]||(p.events[type]={n:0,last:0});
 if(st.n>=rule.cap||now-st.last<rule.minGap)return null;
 if(p.speed<rule.minSpeed||p.progress<10)return null;
 st.n++;st.last=now;
 let pts=rule.points;
 if(type==='crash'){
  if(p.vehicle==='moto')pts=-250;
  if(r.game==='rei-da-baliza')pts=-200;
  if(r.game==='onibus-lotado'||r.game==='corrida-de-onibus')p.comfort=Math.max(0,p.comfort-18);
  p.combo=0;p.speed*=0.35;
 }else if(type==='near'||type==='corridor'){
  if(type==='corridor'&&p.vehicle!=='moto')pts=100;
  if(r.game==='motoboy-express'&&type==='corridor')pts=200;
  p.combo=(now-p.comboAt<4000)?Math.min(p.combo+1,8):1;
  p.comboAt=now;pts=Math.round(pts*(1+(p.combo-1)*0.25));
 }else if(type==='redlight'){p.combo=0;}
 scored(r,p,type,pts);
 return{type,points:pts};
}
function resetPlayer(r,p,now=Date.now()){
 const occupied=lane=>r.players.some(q=>q!==p&&!q.finished&&
  Math.abs(q.progress-p.progress)<15&&Math.abs(q.x-lane)<2.3);
 const lane=[...ROAD_LANES].sort((a,b)=>
  (Math.abs(a-p.x)+(occupied(a)?100:0)+(Math.abs(a)===9?1.5:0))-
  (Math.abs(b-p.x)+(occupied(b)?100:0)+(Math.abs(b)===9?1.5:0)))[0];
 p.x=lane;p.heading=0;p.speed=5;p.sidewalkT=0;p.shieldUntil=now+2500;p.dwell=0;
 p.keys={...(p.keys||{}),left:false,right:false,steer:0,brake:false,hand:false};
 return{x:p.x,progress:p.progress,speed:p.speed,shieldMs:2500};
}

// ---------- regra central de cada jogo, validada no servidor ----------
function checkObjective(r,p,dt,now,elapsed){
 const g=GAMES[r.game];
 if(r.game==='drift-na-serra'){
  const steer=Number.isFinite(p.keys.steer)?p.keys.steer:((p.keys.right?1:0)-(p.keys.left?1:0));
  const drifting=p.speed>12&&Math.abs(steer)>.55&&(p.keys.hand||Math.abs(steer)>.85);
  if(drifting){
   p.combo=Math.min(8,(p.combo||1)+dt*.9);p.maxCombo=Math.max(p.maxCombo||1,Math.floor(p.combo));
   p.driftAcc=(p.driftAcc||0)+dt*26*p.combo;
   if(p.driftAcc>=50){const pts=Math.round(p.driftAcc);p.driftAcc=0;scored(r,p,'drift',pts);}
  }else if(Math.abs(p.x)>11.2&&p.speed>8){
   if(p.combo>1)scored(r,p,'offroad',-60);
   p.combo=1;p.driftAcc=0;
  }else p.combo=Math.max(1,(p.combo||1)-dt*.5);
  return;
 }
 if(r.game==='fuga-na-marginal')return; // captura tratada no step da sala
 const t=r.targets[p.targetIdx];
 if(!t)return;
 const dz=t.prog-p.progress,dx=Math.abs(t.x-p.x);
 if(t.kind==='pickup'||t.kind==='dropoff'){
  if(Math.abs(dz)<20&&dx<5&&Math.abs(p.speed)<15){
   if(t.kind==='pickup'){
    p.carrying=true;p.deadlineAt=now+48000;scored(r,p,'pickup',150);
   }else{
    const left=Math.max(0,(p.deadlineAt-now)/1000);
    p.carrying=false;p.deliveries++;
    scored(r,p,'delivery',400+Math.round(left*8));
   }
   p.targetIdx++;
  }else if(dz<-45){ // passou direto: volta o alvo para a frente, sem travar o jogo
   t.prog=p.progress+260;
   if(p.conn)send(p.conn,{t:'scored',type:'missed',points:0,combo:0,score:p.score});
  }
 }else if(t.kind==='bay'){
  const inside=Math.abs(dz)<8&&dx<1.9;
  if(inside&&Math.abs(p.speed)<.7){
   p.dwell+=dt;
   if(p.dwell>=1.2){
    const precision=Math.max(0,1-(Math.abs(dz)/8+dx/1.9)/2);
    const timeBonus=Math.max(0,Math.round((g.limit-elapsed)*1.2));
    scored(r,p,'parked',Math.round(350+450*precision)+Math.min(200,timeBonus));
    p.targetIdx++;p.dwell=0;
   }
  }else p.dwell=0;
  if(dz<-60)t.prog=p.progress+220;
 }else if(t.kind==='stop'&&r.game==='onibus-lotado'){
  const inside=Math.abs(dz)<16&&dx<3.6;
  if(inside&&Math.abs(p.speed)<.7){
   p.dwell+=dt;
   if(p.dwell>=3){
    const boarded=4+((p.targetIdx*5)%9);
    p.passengers+=boarded;
    scored(r,p,'boarded',Math.round(120+boarded*22+p.comfort*1.6));
    p.targetIdx++;p.dwell=0;
   }
  }else p.dwell=0;
  if(dz<-70)t.prog=p.progress+240;
 }else if(t.kind==='stop'&&r.game==='corrida-de-onibus'){
  if(r.claimed[p.targetIdx]&&r.claimed[p.targetIdx]!==p.id&&dz<30){p.targetIdx++;return;}
  const inside=Math.abs(dz)<18&&dx<4;
  if(inside&&Math.abs(p.speed)<9&&!r.claimed[p.targetIdx]){
   r.claimed[p.targetIdx]=p.id;
   p.passengers+=t.passengers;
   scored(r,p,'claimed',t.passengers*60+180);
   bc(r,{t:'claimed',stop:p.targetIdx+1,name:p.name,passengers:t.passengers});
   p.targetIdx++;
  }else if(dz<-70&&!r.claimed[p.targetIdx]){r.claimed[p.targetIdx]='ninguem';p.targetIdx++;}
 }else if(t.kind==='gate'){
  if(p.prevProg<t.prog&&p.progress>=t.prog){
   if(dx<2.4)scored(r,p,'gate',220);
   else{scored(r,p,'cone',-120);p.fines++;}
   p.targetIdx++;
  }
 }else if(t.kind==='radar'){
  if(p.prevProg<t.prog&&p.progress>=t.prog){
   const kmh=p.speed*3.6;
   if(kmh>63){scored(r,p,'radar',-300);p.fines++;}
   else if(kmh>28)scored(r,p,'radarok',180);
   else scored(r,p,'radarok',60);
   p.targetIdx++;
  }
 }
}
function stepFuga(r,dt,now){
 const fug=r.players.find(p=>p.role==='fugitivo');
 if(!fug)return;
 fug.score+=dt*9; // sobrevivência
 let captor=null;
 for(const p of r.players){
  if(p.role!=='viatura')continue;
  const dz=Math.abs(p.progress-fug.progress),dx=Math.abs(p.x-fug.x);
  if(dz<26&&dx<5)p.score+=dt*14; // pressão da perseguição
  if(dz<8&&dx<3.2){p.captureT+=dt;if(p.captureT>=2)captor=p;}
  else p.captureT=Math.max(0,p.captureT-dt*1.5);
 }
 const timeUp=now>=r.roundEndsAt;
 const escaped=fug.progress>=GAMES[r.game].total-40;
 if(captor||timeUp||escaped){
  if(captor){
   scored(r,captor,'capture',800);
   for(const p of r.players)if(p.role==='viatura'&&p!==captor)scored(r,p,'capturehelp',300);
   bc(r,{t:'roundEnd',text:'🚓 '+captor.name+' capturou '+fug.name+'!'});
  }else{
   scored(r,fug,'escaped',700);
   bc(r,{t:'roundEnd',text:'🏃 '+fug.name+' escapou da blitz da marginal!'});
  }
  r.round++;r.fugitiveIdx++;
  if(r.round>=3){finishRoom(r);return;}
  r.phase='countdown';r.goAt=now+3500;
  setupRound(r);
  bc(r,{t:'start',game:r.game,title:GAMES[r.game].title,goAt:r.goAt,seed:r.seed,traffic:r.traffic,
   total:GAMES[r.game].total,limit:GAMES[r.game].limit,objective:GAMES[r.game].objective,round:r.round+1,
   players:r.players.map(p=>({id:p.id,name:p.name,vehicle:p.vehicle,color:p.color,bot:p.bot,
    role:p.role,x:p.x,progress:p.progress}))});
 }
}

function handle(conn,m){
 let r=conn.room,p=conn.player;
 try{
  if(m.t==='solo'||m.t==='create'){
   r=newRoom(conn.game,m);p=addPlayer(r,conn,m.name,m.vehicle,m.color);
   if(m.t==='solo'){if(r.bots===0)r.bots=5;spawn(r);}else bc(r,lobbyMsg(r));
   return;
  }
  if(m.t==='join'){
   r=rooms.get(String(m.code||'').toUpperCase().trim());
   if(!r||r.game!==conn.game)throw Error('Sala não encontrada neste jogo. Confira o código.');
   p=addPlayer(r,conn,m.name,m.vehicle,m.color);bc(r,lobbyMsg(r));return;
  }
 }catch(e){send(conn,{t:'error',message:e.message});return;}
 if(!r||!p)return;r.updated=Date.now();
 const isHost=r.host===p.id;
 if(m.t==='config'&&isHost&&r.phase==='lobby'){
  if(['leve','pesado','travada'].includes(m.traffic))r.traffic=m.traffic;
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
 if(m.t==='event')applyEvent(r,p,String(m.type||''));
 if(m.t==='horn'&&r.phase==='race')bc(r,{t:'horn',id:p.id});
 if(m.t==='reset'&&(r.phase==='race'||r.phase==='countdown')&&!p.finished){
  const done=resetPlayer(r,p);send(conn,{t:'resetDone',...done});}
 if(m.t==='again'&&isHost&&r.phase==='results'){
  r.players=r.players.filter(q=>!q.bot&&q.conn);
  r.players.forEach(q=>{q.ready=false;q.vehicle=forceVehicle(r,q.baseVehicle||q.vehicle);});
  r.phase='lobby';bc(r,lobbyMsg(r));
 }
}
function botTarget(r,p){
 if(r.game==='fuga-na-marginal'){
  const fug=r.players.find(q=>q.role==='fugitivo');
  if(p.role==='viatura'&&fug)return{x:fug.x,prog:fug.progress+4,speed:34,stop:false};
  return{x:6.5*Math.sin(p.progress/150+p.phase),prog:p.progress+300,speed:36,stop:false};
 }
 if(r.game==='drift-na-serra')
  return{x:7*Math.sin(p.progress/120+p.phase),prog:p.progress+300,speed:27,stop:false,drift:true};
 const t=r.targets[p.targetIdx];
 if(t)return{x:t.x,prog:t.prog,speed:t.kind==='radar'?15:30,
  stop:['bay','stop','pickup','dropoff'].includes(t.kind)};
 return{x:0,prog:GAMES[r.game].total,speed:32,stop:false};
}
function stepBot(r,p,dt,now){
 const tg=botTarget(r,p);
 const dz=tg.prog-p.progress;
 let desired=tg.speed*p.skill;
 if(tg.stop)desired=Math.abs(dz)<7?0:clamp(dz*.42,-4,desired);
 if(r.game==='corrida-de-onibus')desired=clamp(Math.abs(dz)*.8,6,30);
 const gas=p.speed<desired-.5;
 const brake=p.speed>desired+1.2&&p.speed>0.7; // parado no objetivo: não engata ré
 p.keys={gas,brake,left:false,right:false,
  hand:!!tg.drift&&Math.abs(tg.x-p.x)>3.4&&p.speed>16,
  steer:clamp((tg.x-p.x)/3,-1,1)};
 if(now>p.botEventAt&&p.speed>10&&p.progress>30&&r.game!=='rei-da-baliza'){
  p.botEventAt=now+3000+Math.random()*5000;
  const roll=Math.random();
  applyEvent(r,p,roll<0.7?'near':roll<0.85?(p.vehicle==='moto'?'corridor':'near'):'crash');
 }
}
function step(r,dt){
 const now=Date.now(),g=GAMES[r.game];
 if(r.phase==='countdown'&&now>=r.goAt)r.phase='race';
 if(r.phase!=='race')return;
 const elapsed=(now-r.goAt)/1000;
 for(const p of r.players){
  if(p.finished)continue;
  if(p.bot)stepBot(r,p,dt,now);
  const v=VEHICLES[p.vehicle],k=p.keys||{};
  const top=v.top*(p.bot?p.skill:1);
  p.prevProg=p.progress;p.prevSpeed=p.speed;
  let a=-p.speed*0.045;
  if(k.gas)a+=v.accel*(1-Math.max(p.speed,0)/(top*1.15));
  if(k.brake)a-=p.speed>0.6?26:11;
  if(k.hand)a-=(r.game==='drift-na-serra'?6.5:14)*Math.sign(p.speed||1);
  if(r.game==='entrega-em-jundiai')a-=Math.sin(p.progress/260)*2.6; // subidas e descidas
  p.speed=clamp(p.speed+a*dt,-8,top);
  if(!k.gas&&!k.brake&&!k.hand){
   const dec=2.2*dt;p.speed=Math.abs(p.speed)<=dec?0:p.speed-Math.sign(p.speed)*dec;}
  const steer=Number.isFinite(k.steer)?clamp(k.steer,-1,1):((k.right?1:0)-(k.left?1:0));
  const absSpeed=Math.abs(p.speed);
  const agility=v.steer*(absSpeed<1?0.12:0.3+0.7*Math.min(1,absSpeed/18))*(k.hand?1.35:1);
  const xLimit=r.game==='entrega-em-jundiai'?11:12.8;
  p.x=clamp(p.x+steer*agility*dt*(p.speed<0?-1:1),-xLimit,xLimit);
  p.heading=steer*0.16*Math.min(1,absSpeed/15)*(p.speed<0?-1:1);
  // conforto do ônibus: freada/curva brusca derruba passageiro
  if(r.game==='onibus-lotado'||r.game==='corrida-de-onibus'){
   const jerk=Math.abs(p.speed-p.prevSpeed)/Math.max(dt,.001);
   if(jerk>17||(Math.abs(steer)>.8&&absSpeed>15)){
    p.comfort=Math.max(0,p.comfort-dt*16);
    if(r.game==='onibus-lotado'&&Math.random()<dt*.8)scored(r,p,'harsh',-45);
   }else p.comfort=Math.min(100,p.comfort+dt*1.4);
  }
  if(Math.abs(p.x)>11.2&&absSpeed>2&&r.game!=='rei-da-baliza'){
   p.speed*=1-0.55*dt;p.sidewalkT+=dt;
   if(p.sidewalkT>=1){p.sidewalkT=0;p.combo=0;scored(r,p,'sidewalk',-25);}
  }else p.sidewalkT=0;
  p.progress=Math.max(-30,p.progress+p.speed*dt);
  checkObjective(r,p,dt,now,elapsed);
  const doneObjectives=r.targets.length>0&&p.targetIdx>=r.targets.length;
  if(r.game!=='fuga-na-marginal'&&(p.progress>=g.total||doneObjectives)){
   if(p.progress>=g.total||r.game==='rei-da-baliza'||r.game==='onibus-lotado'){
    p.progress=Math.min(p.progress,g.total);p.finished=true;
    p.finishTime=Math.round(elapsed*10)/10;
    const bonus=300+Math.max(0,Math.round((g.limit-elapsed)*6));
    scored(r,p,'finish',bonus);
   }
  }
 }
 if(r.game==='fuga-na-marginal'){stepFuga(r,dt,now);if(r.phase==='results')return;}
 const rk=ranking(r);
 bc(r,{t:'state',elapsed:Math.round(elapsed*10)/10,
  timeLeft:Math.max(0,Math.round((g.limit-elapsed)*10)/10),
  round:r.game==='fuga-na-marginal'?r.round+1:undefined,
  roundLeft:r.game==='fuga-na-marginal'?Math.max(0,Math.round((r.roundEndsAt-now)/100)/10):undefined,
  ranking:rk.map(p=>p.id),
  objectives:Object.fromEntries(r.players.map(p=>[p.id,objectiveOf(r,p)])),
  players:r.players.map(p=>[p.id,+p.x.toFixed(2),+p.progress.toFixed(1),+p.speed.toFixed(1),
   +p.heading.toFixed(3),Math.round(p.score),p.finished?1:0,p.role||'',p.targetIdx,
   Math.round(p.comfort),p.passengers])});
 const hum=r.players.filter(p=>!p.bot);
 const allDone=r.players.every(p=>p.finished);
 const humansDone=hum.length>0&&hum.every(p=>p.finished);
 if(r.game!=='fuga-na-marginal'&&(allDone||elapsed>=g.limit||
   (humansDone&&elapsed>Math.max(...hum.map(p=>p.finishTime||0))+12)))
  finishRoom(r);
}
let timer=null;
function attach(srv){
 const old=srv.listeners('upgrade').slice();srv.removeAllListeners('upgrade');
 srv.on('upgrade',(req,socket,head)=>{
  const u=new URL(req.url||'/','http://x');
  if(u.pathname!=='/rua-ws'){
   if(!old.length)return socket.destroy();
   for(const f of old)f.call(srv,req,socket,head);
   return;
  }
  const game=u.searchParams.get('game');
  if(!GAMES[game])return socket.destroy();
  const key=req.headers['sec-websocket-key'];if(!key)return socket.destroy();
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');
  socket.setNoDelay(true);
  const conn={socket,open:true,buf:Buffer.alloc(0),room:null,player:null,game};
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
   for(const [c,r] of rooms){try{step(r,0.05);}catch(e){console.error('rua tick',c,e.message);}
    if(Date.now()-r.updated>3600e3&&r.phase!=='race')rooms.delete(c);}
  },50);
  timer.unref();
 }
 return srv;
}
module.exports={attach,rooms,VEHICLES,GAMES,ROAD_LANES,
 _:{newRoom,addPlayer,spawn,step,applyEvent,forceVehicle,ranking,resetPlayer,targetsFor,objectiveOf,setupRound}};
