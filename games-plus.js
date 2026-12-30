'use strict';
// Extensões do MAISON sem alterar games.js:
// - Sinuca 2 a 10 jogadores · Forca online · avanço automático de rodada · catálogo de Arcade/Ao vivo
const {games,META}=require('./games');
const sp=require('./sinuca-pro');
/* ---------- avanço automático de mão/rodada ---------- */
const AUTO={truco:{when:s=>s.phase==='end',ms:3500},poker:{when:s=>s.phase==='show'&&s.winner===null,ms:5500},uno:{when:s=>s.phase==='end',ms:5000},domino:{when:s=>s.phase==='end',ms:5000}};
for(const [id,cfg] of Object.entries(AUTO)){const g=games[id];if(!g||!g.actions||!g.actions.next)continue;const orig=g.tick;const origView=g.view;
 g.tick=s=>{let ch=orig?orig(s):false;if(cfg.when(s)){if(!s._autoAt){s._autoAt=Date.now()+cfg.ms;ch=true;}else if(Date.now()>=s._autoAt){delete s._autoAt;try{g.actions.next(s,0,[]);}catch(e){}ch=true;}}else if(s._autoAt)delete s._autoAt;return ch;};
 g.view=(s,p,o)=>{const v=origView(s,p,o);if(v&&typeof v==='object'&&s._autoAt)v.autoNext=Math.max(0,s._autoAt-Date.now());return v;};}
/* ---------- Sinuca ---------- */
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
 desc:'Física real. Segure clique ou Espaço para puxar o taco. 1×1: vermelhas × amarelas (bola 15 decide). 3 a 10: Bola da Vez.'});
/* ---------- Forca online ---------- */
games.forca=require('./forcaon');
META.forca={id:'forca',cat:'Festa',ic:'✎',title:'Forca online',desc:'2 a 8 jogadores em turnos: letra certa pontua e mantém a vez; chute a palavra para ganhar bônus. 5 rodadas.',min:2,max:8,def:4,bots:true,sizes:null};
/* ---------- Lig 4 · General · Reversi · Memória · 21 (jogos-mesa.js) ---------- */
const mesa=require('./jogos-mesa');Object.assign(games,mesa.games);for(const [k,m] of Object.entries(mesa.META))META[k]={...m,title:mesa.games[k].title};
/* ---------- Cubo Mágico: Solo e Multiplayer (duas entradas no menu) ---------- */
games.cubo=require('./cubo');
META.cubo={id:'cubo',cat:'Estratégia',ic:'▦',title:'Cubo Mágico',desc:'Cubo 3D: arraste as peças para girar as camadas. 3 minutos para resolver.',min:1,max:10,bots:true,sizes:null,def:1,flexStart:true,
 variants:[
  {key:'solo',title:'Cubo Mágico · Solo',tag:'Individual · 1 jogador',desc:'Resolva o cubo sozinho em até 3 minutos e bata o seu recorde. Não precisa de convidados.',players:1,bots:false,btn:'Jogar solo'},
  {key:'multi',title:'Cubo Mágico · Multiplayer',tag:'Online · 2 a 10 jogadores',desc:'Crie uma sala, envie o código e comecem juntos: todos recebem o mesmo embaralhamento. O anfitrião pode iniciar antes de encher.',min:2,max:10,def:4,bots:true,btn:'Criar sala multiplayer'}]};
/* ---------- Arcade e Ao vivo (páginas próprias em /a/) ---------- */
const page=(id,cat,ic,title,desc,tag)=>({id:'pg-'+id,cat,ic,title,desc,solo:true,href:'/a/'+id+'.html',tag,min:1,max:1,bots:false,sizes:null});
Object.assign(META,{
 'pg-slither':page('slither','Ao vivo','◉','Serpentes.io','Arena online no estilo slither: coma orbes, acelere e faça os outros baterem em você. Até 16 jogadores + CPUs.','online · até 16'),
 'pg-tetris':page('tetris','Ao vivo','▦','Tetris Batalha','Solo ou batalha online até 6: linhas limpas viram lixo na tela dos adversários. Último de pé vence.','solo · online até 6'),
 'pg-pinball':page('pinball','Ao vivo','☾','Pinball','Três mesas — Meia-Noite, Vulcão e Galáxia Neon. Jogue solo ou em duelo ao vivo de 3 minutos, com as duas mesas na tela.','solo · duelo online'),
 'pg-pingpong':page('pingpong','Ao vivo','🏓','Ping Pong','Online 1×1 em tempo real, contra a CPU (3 níveis) ou 2 jogadores no mesmo aparelho.','online · CPU · local'),
 'pg-pacman':page('pacman','Arcade','ᗧ','Come-Come','Labirinto clássico: pastilhas, 4 fantasmas com personalidades, energizadores, frutas e fases.','1 jogador'),
 'pg-cobrinha':page('cobrinha','Arcade','🐍','Cobrinha','Maçã dourada, gemas bônus, obstáculos por fase e velocidade crescente.','1 jogador'),
 'pg-forca':page('forca','Arcade','✎','Forca (solo/dupla)','Mais de 180 palavras em 8 categorias e modo dupla no mesmo aparelho. Para jogar online, use a Forca online.','solo · dupla local'),
 'pg-corrida':page('corrida','Ao vivo','🏁','Neon Rush','Racha de rua arcade 3D: 6 mapas (cidade, rodovia, gelo, terra, porto e serra), nitro, drift e tráfego. Até 10 pilotos online ou solo contra bots.','online · até 10 · solo'),
 'pg-paulista':page('paulista','Ao vivo','🚦','Jogo da Paulista','Trânsito paulistano 3D: chegue ao trabalho antes das 9h pontuando com quase-batidas e corredor. Escolha hatch, sedan, SUV, picape, esportivo, táxi ou moto; modos só carros, só motos ou misto. Sala multiplayer por código até 10 jogadores ou solo contra bots — vence quem pontua mais.','online · até 10 · solo'),
 'pg-motoboy-express':page('motoboy-express','Ao vivo','🏍️','Motoboy Express','Todos de moto entregando pedidos na avenida: pegue no ponto verde, entregue no laranja antes do prazo. Corredor vale bônus, queda atrasa. Sala multiplayer por código até 10 ou solo contra bots — vence quem pontua mais.','online · até 10 · solo'),
 'pg-fuga-na-marginal':page('fuga-na-marginal','Ao vivo','🚓','Fuga na Marginal','Um foge de carro pela marginal e os outros são viaturas tentando cercar e capturar ficando colados por 2 segundos. 3 rodadas curtas com troca de fugitivo. Sala multiplayer por código até 10 ou solo contra bots.','online · até 10 · solo'),
 'pg-rei-da-baliza':page('rei-da-baliza','Ao vivo','🅿️','Rei da Baliza','Estacione nas 4 vagas apertadas no meio do trânsito e pare dentro da vaga: precisão e rapidez pontuam, encostar tira ponto e a torcida buzina. Sala multiplayer por código até 10 ou solo contra bots.','online · até 10 · solo'),
 'pg-entrega-em-jundiai':page('entrega-em-jundiai','Ao vivo','📦','Entrega em Jundiaí','Entregas pelos bairros de Jundiaí: colete e entregue antes do cliente ligar de novo, com subida, rua estreita e prazo apertado. Hatch, picape, van ou moto. Sala multiplayer por código até 10 ou solo contra bots.','online · até 10 · solo'),
 'pg-onibus-lotado':page('onibus-lotado','Ao vivo','🚌','Ônibus Lotado','Dirija o ônibus parando em todos os pontos para embarcar. Freada e curva brusca derrubam passageiro e conforto; horário e conforto pontuam. Sala multiplayer por código até 10 ou solo contra bots.','online · até 10 · solo'),
 'pg-blitz':page('blitz','Ao vivo','🚧','Blitz','Desvie dos cones pelo portão certo e passe pelos radares abaixo de 60 km/h: velocidade ganha tempo, mas multa custa caro. Sala multiplayer por código até 10 ou solo contra bots — saia sem multa e pontue mais.','online · até 10 · solo'),
 'pg-drift-na-serra':page('drift-na-serra','Ao vivo','🌀','Drift na Serra','Curvas de serra verde pontuando derrapagem controlada com freio de mão e combos. Bater ou sair da pista quebra o combo. Sala multiplayer por código até 10 ou solo contra bots.','online · até 10 · solo'),
 'pg-corrida-de-onibus':page('corrida-de-onibus','Ao vivo','🚏','Corrida de Ônibus','Ônibus disputando passageiros: chegue primeiro em cada ponto para pegar todos os que estão esperando. Lotação e tempo viram pontos. Sala multiplayer por código até 10 ou solo contra bots.','online · até 10 · solo')});
if(META.bruxas)META.bruxas.tag='individual';
module.exports={games,META};
