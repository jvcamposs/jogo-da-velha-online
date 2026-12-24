'use strict';
// Extensão do catálogo: Sinuca para até 10 jogadores + jogos de Arcade (páginas próprias).
// Mantém games.js intacto: apenas substitui a definição da sinuca e acrescenta itens ao lobby.
const {games,META}=require('./games');
const sp=require('./sinuca-pro');
const BIH=[[.55,.63],[.5,.4],[.6,.9],[.4,.3],[.7,.5],[.3,.8],[.45,1.0]];
games.sinuca={title:'Sinuca',min:2,max:10,create:n=>sp.create(n),turn:s=>s.winner!==null?null:s.turn,over:s=>s.winner!==null,
 view:s=>({n:s.n,mode:s.mode,balls:s.balls.map(b=>({id:b.id,x:b.x,y:b.y,pocketed:b.pocketed})),turn:s.turn,groups:s.groups,scores:s.scores,on:sp.ballOn(s),
  left:{odd:sp.remaining(s,'odd'),even:sp.remaining(s,'even'),final:sp.remaining(s,'final')},winner:s.winner,ballInHand:s.ballInHand||s.balls[0].pocketed,last:s.last,lastShot:s.lastShot||null,W:sp.W,H:sp.H,R:sp.R}),
 actions:{
  shoot(s,p,[angle,power]){if(p!==s.turn)throw Error('Não é sua vez');angle=Number(angle);power=Math.max(.05,Math.min(1,Number(power)));if(!Number.isFinite(angle))throw Error('Ângulo inválido');
   sp.shoot(s,angle,power);const frames=[];const snap=()=>frames.push(s.balls.map(b=>b.pocketed?0:[Math.round(b.x*1000),Math.round(b.y*1000)]));snap();let k=0;
   while(sp.moving(s)&&k<120*25){sp.step(s);k++;if(k%4===0)snap();}s.balls.forEach(b=>{b.vx=b.vy=0;});snap();const r=sp.finishShot(s);s.lastShot={id:(s.lastShot?s.lastShot.id:0)+1,by:p,power,frames};return r;},
  place(s,p,[x,y]){if(p!==s.turn)throw Error('Não é sua vez');if(s.winner!==null)throw Error('Partida encerrada');sp.placeCue(s,Number(x),Number(y));},
  rematch(s){if(s.winner===null)throw Error('A partida ainda não terminou');const id=s.lastShot?s.lastShot.id:0;Object.assign(s,sp.create(s.n),{lastShot:{id:id+1,by:0,frames:[]}});}},
 bot(s,p){if(s.winner!==null||s.turn!==p)return null;const c=s.balls[0];if(c.pocketed||s.ballInHand)return BIH.map(a=>['place',a]);
  const left=s.balls.filter(b=>b.id&&!b.pocketed);let tg;
  if(s.mode==='bolavez'){const on=sp.ballOn(s);tg=left.filter(b=>b.id===on);}
  else{const g=s.groups[p];const mine=left.filter(b=>b.id!==15&&(g===null||sp.type(b.id)===g));tg=mine.length?mine:left.filter(b=>b.id===15);}
  if(!tg.length)return null;const opts=[];
  for(const t of tg)for(const [px,py] of sp.pockets){const dx=px-t.x,dy=py-t.y,d=Math.hypot(dx,dy)||1;const gx=t.x-dx/d*2*sp.R,gy=t.y-dy/d*2*sp.R;const ax=gx-c.x,ay=gy-c.y,ad=Math.hypot(ax,ay)||1;
   const cut=Math.acos(Math.max(-1,Math.min(1,(ax*dx+ay*dy)/(ad*d))));if(cut>1.25)continue;opts.push({ang:Math.atan2(ay,ax),score:cut*2+ad*.4+d*.3,dist:ad+d});}
  opts.sort((a,b)=>a.score-b.score);const out=[];
  for(const o of opts.slice(0,2))for(let i=0;i<2;i++)out.push(['shoot',[o.ang+(Math.random()-.5)*.035,Math.min(1,.3+o.dist*.22+Math.random()*.15)]]);
  const t=tg.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];for(let i=0;i<3;i++)out.push(['shoot',[Math.atan2(t.y-c.y,t.x-c.x)+(Math.random()-.5)*.07,.45+Math.random()*.45]]);return out;}};
Object.assign(META.sinuca,{title:'Sinuca',min:2,max:10,def:2,bots:true,sizes:null,
 desc:'Física real, mira e força. 1×1: Par ou Ímpar (bola 15 decide). 3 a 10 jogadores: Bola da Vez com placar por pontos.'});
const solo=(id,ic,title,desc)=>({id,cat:'Arcade',ic,title,desc,solo:true,href:'/'+id+'.html',min:1,max:1,bots:false,sizes:null});
Object.assign(META,{
 pinball:solo('pinball','☾','Pinball Meia-Noite','Flippers, bumpers, estilingues, rollovers com multiplicador até 5×, ball save e recorde.'),
 pingpong:solo('pingpong','🏓','Ping Pong','Contra a CPU (3 níveis) ou 2 jogadores no mesmo aparelho. Efeito na bola, partida até 11.'),
 cobrinha:solo('cobrinha','🐍','Cobrinha','Maçã dourada, gemas bônus, obstáculos por fase e velocidade crescente.'),
 tetris:solo('tetris','▦','Tetris','Peça fantasma, reserva, 3 próximas, níveis, combos e rotação com chutes de parede.'),
 forca:solo('forca','✎','Forca','Mais de 200 palavras em 8 categorias, sequência de vitórias e modo dupla com palavra secreta.')});
module.exports={games,META};
