(()=>{'use strict';
// Sinuca MAISON (cliente): taco por clique/Espaço (segurar = força; puxar para trás = força), vermelhas × amarelas no 1×1
const M=window.MAISON,{$,esc,COLORS,S,notice,toast}=M;const act=(...a)=>M.act(...a);const name=i=>M.name(i);
const KT=()=>window.MaisonKit;const tone=(...a)=>KT()&&KT().tone(...a),noise=(...a)=>KT()&&KT().noise(...a),seq=(...a)=>KT()&&KT().seq(...a);
const sfx={cue:p=>{noise(.05,.25+p*.5,3200,1.2);tone(140,.09,'sine',.25*p+.1,70);},clack:v=>{v=Math.max(.04,Math.min(.6,v));noise(.035,v,4200,2.5);tone(2100,.04,'sine',v*.35,1500);},
 rail:v=>{v=Math.max(.03,Math.min(.35,v));tone(95,.12,'sine',v,60);},pocket:()=>{tone(110,.28,'sine',.35,55);noise(.25,.25,900,1.5,.05);},
 foul:()=>{tone(220,.22,'sawtooth',.09,150);tone(165,.3,'sawtooth',.08,110,.18);},turn:()=>{tone(880,.08,'triangle',.12);tone(1320,.12,'triangle',.1,null,.08);},win:()=>seq([523,659,784,1047],.13,'triangle',.16),
 charge:p=>tone(200+p*500,.03,'square',.025)};
const BC={1:'#f2c230',2:'#2456b8',3:'#d23b2f',4:'#6b3fa0',5:'#ef7d22',6:'#1f8a4c',7:'#7a2530',8:'#111'};const K=360,OX=50,OY=48,CW=1015,CH=554;
const RED='#c62a22',YEL='#f4c21b';
const look=(id,mode)=>{if(id===0)return {c:'#fbfbf3',stripe:false};if(mode==='parimpar')return id===15?{c:'#121212',stripe:false}:{c:id%2?RED:YEL,stripe:false};return id<=8?{c:BC[id],stripe:false}:{c:BC[id-8],stripe:true};};
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function dia(g,x,y){g.beginPath();g.moveTo(x,y-5);g.lineTo(x+4,y);g.lineTo(x,y+5);g.lineTo(x-4,y);g.closePath();g.fill();}
S.aim=S.aim||0;S.power=S.power||.55;
let bgCache=null;
function background(s){if(bgCache)return bgCache;const cv=document.createElement('canvas');cv.width=CW;cv.height=CH;const g=cv.getContext('2d');const W=s.W*K,H=s.H*K;
 const wood=g.createLinearGradient(0,0,0,CH);wood.addColorStop(0,'#6a3a1c');wood.addColorStop(.5,'#4a2712');wood.addColorStop(1,'#2e170a');g.fillStyle=wood;rr(g,4,4,CW-8,CH-8,30);g.fill();g.strokeStyle='#c9a26a';g.lineWidth=2;rr(g,10,10,CW-20,CH-20,26);g.stroke();
 g.fillStyle='#1f6b46';rr(g,OX-16,OY-16,W+32,H+32,12);g.fill();const fg=g.createRadialGradient(OX+W/2,OY+H/2,40,OX+W/2,OY+H/2,W*.68);fg.addColorStop(0,'#2f9363');fg.addColorStop(1,'#185c3b');g.fillStyle=fg;g.fillRect(OX,OY,W,H);
 g.fillStyle='#ecdcb0';for(let i=1;i<8;i++){if(i===4)continue;dia(g,OX+W*i/8,OY-31);dia(g,OX+W*i/8,OY+H+31);}for(let i=1;i<4;i++){dia(g,OX-31,OY+H*i/4);dia(g,OX+W+31,OY+H*i/4);}
 g.strokeStyle='#ffffff2e';g.lineWidth=1.5;g.beginPath();g.moveTo(OX+W*.25,OY);g.lineTo(OX+W*.25,OY+H);g.stroke();g.beginPath();g.arc(OX+W*.25,OY+H/2,H*.18,Math.PI/2,Math.PI*1.5);g.stroke();
 [[0,0],[s.W/2,0],[s.W,0],[0,s.H],[s.W/2,s.H],[s.W,s.H]].forEach(([x,y])=>{const px=OX+x*K,py=OY+y*K;g.beginPath();g.arc(px,py,.068*K,0,7);g.fillStyle='#b8925a';g.fill();g.beginPath();g.arc(px,py,.058*K,0,7);g.fillStyle='#050505';g.fill();});
 g.font='600 15px Georgia,serif';g.fillStyle='#d4b06a99';g.textAlign='center';g.fillText('M A I S O N',CW/2,CH-14);bgCache=cv;return cv;}
function ballAt(g,b,x,y,r,glow,mode){g.beginPath();g.ellipse(x+3,y+4,r,r*.9,0,0,7);g.fillStyle='#0007';g.fill();
 if(glow){g.save();g.shadowColor='#ffd86b';g.shadowBlur=18;g.beginPath();g.arc(x,y,r+3,0,7);g.strokeStyle='#ffd86b';g.lineWidth=2.5;g.stroke();g.restore();}
 const L=look(b.id,mode);g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();if(L.stripe){g.fillStyle='#fbfbf3';g.fillRect(x-r,y-r,2*r,2*r);g.fillStyle=L.c;g.fillRect(x-r,y-r*.55,2*r,r*1.1);}else{g.fillStyle=L.c;g.fillRect(x-r,y-r,2*r,2*r);}
 if(b.id){g.beginPath();g.arc(x,y,r*.5,0,7);g.fillStyle='#fff';g.fill();g.fillStyle='#111';g.font=`bold ${Math.round(r*.72)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(b.id,x,y+1);}
 const sh=g.createRadialGradient(x-r*.4,y-r*.45,1,x,y,r);sh.addColorStop(0,'#ffffffb0');sh.addColorStop(.35,'#ffffff10');sh.addColorStop(1,'#00000060');g.fillStyle=sh;g.fillRect(x-r,y-r,2*r,2*r);g.restore();}
function targetsFor(s,p){const left=s.balls.filter(b=>b.id&&!b.pocketed);if(s.mode==='bolavez')return new Set([s.on]);const g=s.groups[p];if(g===null)return new Set(left.filter(b=>b.id!==15).map(b=>b.id));const mine=left.filter(b=>b.id!==15&&(b.id%2?'odd':'even')===g);return new Set(mine.length?mine.map(b=>b.id):[15]);}
const myTurn=s=>s&&S.v&&s.turn===S.v.you&&s.winner===null&&!S.anim;
function drawTable(cv,s,frame){const g=cv.getContext('2d');g.clearRect(0,0,CW,CH);g.drawImage(background(s),0,0);const W=s.W*K,H=s.H*K;
 const balls=s.balls.map((b,i)=>frame?(frame[i]?{id:b.id,x:frame[i][0]/1000,y:frame[i][1]/1000,pocketed:false}:{id:b.id,pocketed:true}):b);const me=S.v.you,my=myTurn(s),cue=balls[0];
 const r=s.R*K,tg=!frame&&s.winner===null?targetsFor(s,s.turn):new Set();
 if(my&&!frame&&!cue.pocketed&&!s.ballInHand){const x=OX+cue.x*K,y=OY+cue.y*K,dx=Math.cos(S.aim),dy=Math.sin(S.aim);
  let best=null;for(const b of balls){if(!b.id||b.pocketed)continue;const fx=b.x-cue.x,fy=b.y-cue.y,t=fx*dx+fy*dy;if(t<=0)continue;const d2=fx*fx+fy*fy-t*t,R2=4*s.R*s.R;if(d2>R2)continue;const tt=t-Math.sqrt(R2-d2);if(!best||tt<best.t)best={t:tt,b};}
  const L=best?best.t*K:Math.max(W,H)*1.2;g.save();g.beginPath();g.rect(OX,OY,W,H);g.clip();g.setLineDash([7,7]);g.strokeStyle='#ffffffb0';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx*L,y+dy*L);g.stroke();g.setLineDash([]);
  if(best){const gx=x+dx*L,gy=y+dy*L;g.beginPath();g.arc(gx,gy,r,0,7);g.strokeStyle='#ffffffcc';g.lineWidth=1.5;g.stroke();const bx=OX+best.b.x*K,by=OY+best.b.y*K,nx=bx-gx,ny=by-gy,nd=Math.hypot(nx,ny)||1;g.strokeStyle=tg.has(best.b.id)?'#8ff0b0':'#ff8f7f';g.lineWidth=2;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+nx/nd*90,by+ny/nd*90);g.stroke();}
  g.restore();const pw=C.charging?C.power:S.power;const back=14+pw*110;const cg=g.createLinearGradient(x-dx*back,y-dy*back,x-dx*(back+380),y-dy*(back+380));cg.addColorStop(0,'#f3e6c4');cg.addColorStop(.04,'#2b6fb0');cg.addColorStop(.07,'#e7cf98');cg.addColorStop(.7,'#a8743c');cg.addColorStop(1,'#3a2010');
  g.strokeStyle=cg;g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(x-dx*back,y-dy*back);g.lineTo(x-dx*(back+380),y-dy*(back+380));g.stroke();g.lineCap='butt';
  if(C.charging){g.fillStyle='#000a';rr(g,x-40,y+22,80,10,5);g.fill();g.fillStyle=pw>.8?'#e8574a':pw>.5?'#e1c07c':'#4fae78';rr(g,x-40,y+22,80*pw,10,5);g.fill();}}
 balls.forEach(b=>{if(b.pocketed)return;ballAt(g,b,OX+b.x*K,OY+b.y*K,r,!frame&&tg.has(b.id)&&s.mode==='bolavez',s.mode);});
 if(s.ballInHand&&s.turn===me&&!frame&&s.winner===null){g.fillStyle='#000a';rr(g,CW/2-220,OY+H/2-86,440,40,20);g.fill();g.fillStyle='#ffe9a8';g.font='bold 17px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Bola na mão · toque na mesa para posicionar a branca',CW/2,OY+H/2-66);}
 const bar=$('pwbar');if(bar)bar.style.width=Math.round((C.charging?C.power:S.power)*100)+'%';const pwI=$('pw');if(pwI&&C.charging)pwI.value=Math.round(C.power*100);}
function animate(cv,s,shot){const frames=shot.frames;S.anim=true;let i=0;const R2=(2*s.R*1000*1.06)**2;sfx.cue(shot.power||.6);
 const stepFn=()=>{const f=frames[i],pf=frames[i-1];drawTable(cv,s,f);
  if(pf){let cl=0;for(let a=0;a<f.length;a++){if(pf[a]&&!f[a])sfx.pocket();if(!f[a]||!pf[a])continue;for(let b=a+1;b<f.length&&cl<3;b++){if(!f[b]||!pf[b])continue;const d=(f[a][0]-f[b][0])**2+(f[a][1]-f[b][1])**2,pd=(pf[a][0]-pf[b][0])**2+(pf[a][1]-pf[b][1])**2;if(d<R2&&pd>=R2){sfx.clack((Math.hypot(f[a][0]-pf[a][0],f[a][1]-pf[a][1])+Math.hypot(f[b][0]-pf[b][0],f[b][1]-pf[b][1]))/90);cl++;}}
    const pv=frames[i-2]&&frames[i-2][a];if(pv){const vx=f[a][0]-pf[a][0],vy=f[a][1]-pf[a][1],ox=pf[a][0]-pv[0],oy=pf[a][1]-pv[1];if((Math.sign(vx)!==Math.sign(ox)&&Math.abs(ox)>4&&(f[a][0]<60||f[a][0]>s.W*1000-60))||(Math.sign(vy)!==Math.sign(oy)&&Math.abs(oy)>4&&(f[a][1]<60||f[a][1]>s.H*1000-60)))sfx.rail(Math.hypot(ox,oy)/120);}}}
  i++;if(i<frames.length&&S.anim)setTimeout(()=>requestAnimationFrame(stepFn),33);else{S.anim=false;const ns=S.sv||s;drawTable(cv,ns,null);const l=ns.last;if(l&&l.foul)sfx.foul();if(ns.winner!==null)sfx.win();else if(ns.turn===S.v.you)sfx.turn();}};stepFn();}
const miniBall=(id,mode)=>{const L=look(id,mode);return `<span class="sn-ball" style="--c:${L.c}" data-s="${L.stripe?1:0}">${id||''}</span>`;};
/* ---------- taco: segurar clique/Espaço ---------- */
const C={charging:false,pending:false,power:.05,t0:0,sx:0,sy:0,src:null,timer:null,dragged:false};
function canCue(){const s=S.sv;return s&&S.v&&S.v.game==='sinuca'&&myTurn(s)&&!s.ballInHand&&!s.balls[0].pocketed;}
function startCharge(src){C.charging=true;C.pending=false;C.src=src;C.t0=performance.now();C.power=.05;C.dragged=false;tick();}
function tick(){if(!C.charging)return;if(!C.dragged){const t=(performance.now()-C.t0)/1000;C.power=Math.min(1,.05+t/1.4);}const cv=$('sc');if(cv&&S.sv)drawTable(cv,S.sv,null);if(Math.random()<.25)sfx.charge(C.power);requestAnimationFrame(tick);}
function release(){if(!C.charging)return;C.charging=false;const p=Math.max(.05,Math.min(1,C.power));S.power=p;if(!canCue())return;act('shoot',S.aim,p);}
function cancel(){C.charging=false;C.pending=false;clearTimeout(C.timer);const cv=$('sc');if(cv&&S.sv)drawTable(cv,S.sv,null);}
addEventListener('keydown',e=>{if(e.target&&['INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='range')return;if(!canCue())return;
 if(e.key===' '){e.preventDefault();if(!e.repeat&&!C.charging){C.spaceAt=performance.now();startCharge('key');}}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();S.aim+=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?Math.PI/90:Math.PI/720);const cv=$('sc');if(cv)drawTable(cv,S.sv,null);}
 else if(e.key==='Escape'&&C.charging)cancel();});
addEventListener('keyup',e=>{if(e.key!==' '||C.src!=='key'||!C.charging)return;e.preventDefault();if(performance.now()-C.spaceAt<160){C.charging=false;if(canCue())act('shoot',S.aim,S.power);}else release();});
M.register('sinuca',{render(v,s){const me=v.you,my=s.turn===me&&s.winner===null;const l=s.last,pi=s.mode==='parimpar';
 const GN={odd:'Vermelhas (ímpares)',even:'Amarelas (pares)'};
 let info;if(!l)info=pi?'Saída: mesa aberta. A primeira bola encaçapada define quem fica com as vermelhas ou as amarelas.':'Saída: acerte primeiro a bola 1.';
 else{const pk=l.pocketed&&l.pocketed.length?' · encaçapou '+l.pocketed.join(', '):'';info=`${name(l.by)}: ${l.foul?'<b style="color:#ff9b8f">falta</b> – '+esc(l.reason)+(pi?'':' ('+l.pts+' pts)'):(l.keeps?'encaçapou e continua'+(pi?'':' (+'+l.pts+' pts)'):'sem bola, passa a vez')}${l.note?' · '+esc(l.note):''}${l.foul?'':pk}`;}
 if(s.winner!==null)notice(`<b>${name(s.winner)}</b> venceu a partida! ${l&&l.reason?'('+esc(l.reason)+')':''}`,false);
 else notice(my?(s.ballInHand?'<b>Bola na mão:</b> toque na mesa para posicionar a branca.':'<b>Sua vez:</b> mire com o mouse/dedo, <b>segure o clique ou o Espaço</b> e solte para tacar (puxar para trás também dá força).')+' · '+info:`Vez de <b>${name(s.turn)}</b> · ${info}`,my);
 const players=Array.from({length:s.n},(_,i)=>{const gr=s.groups[i];const sub=pi?(gr?`<span class="sn-sw" style="background:${gr==='odd'?RED:YEL}"></span>${GN[gr]} · faltam ${s.left[gr]}${s.left[gr]===0?' → bola 15':''}`:'grupo indefinido'):`<b class="sn-pts">${s.scores[i]}</b> pts`;
  return `<div class="sn-p ${s.turn===i&&s.winner===null?'on':''} ${s.winner===i?'win':''}"><span class="dot" style="background:${COLORS[i%12]}"></span><div><div class="sn-n">${name(i)}${i===me?' <span class="muted small">(você)</span>':''}</div><div class="small muted">${sub}</div></div></div>`;}).join('');
 const pocketedIds=s.balls.filter(b=>b.id&&b.pocketed).map(b=>b.id);
 const head=pi?`<div class="sn-mode"><div class="eyebrow">1×1 · Vermelhas × Amarelas</div><div class="row ctr" style="gap:6px;margin:6px 0">${miniBall(1,'parimpar')}${miniBall(2,'parimpar')}${miniBall(15,'parimpar')}</div><div class="small muted">Vermelhas = ímpares (1–13) · amarelas = pares (2–14). Encaçape todas as suas e depois a <b>15 preta</b>. Encaçapar a 15 antes da hora perde.</div></div>`
  :`<div class="sn-mode"><div class="eyebrow">Bola da vez</div><div class="row ctr">${s.on?miniBall(s.on,'bolavez'):''}<div class="small muted">Acerte primeiro a menor bola da mesa. Bola encaçapada vale o seu número; falta tira pontos (mín. 4). Vence quem somar mais.</div></div></div>`;
 const key=[s.lastShot?s.lastShot.id:0,s.turn,s.winner,s.ballInHand,my].join('|');
 if(S.snKey!==key||!$('sc')){S.snKey=key;cancel();
 $('game').innerHTML=`${s.winner!==null?`<div class="win">🏆 ${name(s.winner)} venceu a Sinuca${pi?'':' com '+s.scores[s.winner]+' pontos'}<div style="margin-top:10px">${M.B('Nova partida','rematch',[],'btn big')}</div></div>`:''}
 <style>.sn-wrap{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:14px;align-items:start}.sn-side{display:flex;flex-direction:column;gap:10px}.sn-p{display:flex;gap:9px;align-items:center;padding:8px 10px;border-radius:12px;background:#0b2a1f88;border:1px solid #ffffff14}.sn-p.on{border-color:#d4b06a;box-shadow:0 0 0 2px #d4b06a44;background:#2a2a1466}.sn-p.win{background:#4b3b12}.sn-n{font-weight:600}.sn-pts{color:#f0d79c;font-size:15px}.sn-sw{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:middle;border:1px solid #fff8}.sn-mode{background:#0b2a1f88;border:1px solid #d4b06a55;border-radius:12px;padding:10px}.sn-ball{width:30px;height:30px;min-width:30px;border-radius:50%;display:inline-grid;place-items:center;font:700 12px sans-serif;color:#111;background:radial-gradient(circle at 35% 30%,#fff8 0 12%,transparent 30%),radial-gradient(circle,#fff 0 34%,var(--c) 36%);box-shadow:inset -3px -4px 6px #0006,0 2px 4px #0008}.sn-ball[data-s="1"]{background:radial-gradient(circle at 35% 30%,#fff8 0 12%,transparent 30%),radial-gradient(circle,#fff 0 34%,transparent 36%),linear-gradient(#fbfbf3 0 22%,var(--c) 22% 78%,#fbfbf3 78%)}.sn-rack{display:flex;flex-wrap:wrap;gap:4px;min-height:30px}.sn-ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}.sn-pw{position:relative;width:160px;height:12px;border-radius:8px;background:#081a13;border:1px solid #3e6555;overflow:hidden}.sn-pw i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#4fae78,#e1c07c,#c4473b)}#sc{cursor:crosshair;user-select:none;-webkit-user-select:none}@media (max-width:860px){.sn-wrap{grid-template-columns:1fr}}</style>
 <div class="sn-wrap"><div><div class="felt" style="padding:6px;border-color:#3b2414"><canvas id="sc" width="${CW}" height="${CH}" aria-label="Mesa de sinuca"></canvas></div>
 <div class="card sn-ctl" style="margin-top:10px">${my&&!s.ballInHand?`<div class="row ctr"><button type="button" class="btn ghost sm" id="aimL" aria-label="Girar mira à esquerda">◀</button><button type="button" class="btn ghost sm" id="aimR" aria-label="Girar mira à direita">▶</button><label class="field">Força <input id="pw" type="range" min="5" max="100" value="${Math.round(S.power*100)}"></label><div class="sn-pw" aria-hidden="true"><i id="pwbar"></i></div></div><span class="muted small">Segure na mesa ou <kbd>Espaço</kbd> e solte · toque rápido no Espaço usa a força da barra</span>`:`<span class="muted">${s.winner!==null?'Partida encerrada.':my?'Posicione a branca tocando na mesa.':'Aguarde sua vez · acompanhe a tacada ao vivo.'}</span>`}</div></div>
 <div class="sn-side">${head}<div class="card" style="padding:12px"><div class="eyebrow" style="margin-bottom:6px">Jogadores · ${s.n}</div><div class="sn-side" style="gap:6px">${players}</div></div><div class="card" style="padding:12px"><div class="eyebrow" style="margin-bottom:6px">Encaçapadas</div><div class="sn-rack">${pocketedIds.length?pocketedIds.map(id=>miniBall(id,s.mode)).join(''):'<span class="muted small">Nenhuma ainda</span>'}</div></div></div></div>`;}
 const cv=$('sc');S.sv=s;if(S.shotSeen==null)S.shotSeen=s.lastShot?s.lastShot.id:0;
 if(s.lastShot&&s.lastShot.id!==S.shotSeen){S.shotSeen=s.lastShot.id;if(s.lastShot.frames.length>1)animate(cv,s,s.lastShot);else drawTable(cv,s,null);}else if(!S.anim)drawTable(cv,s,null);
 if(!my){cv.onpointermove=cv.onpointerdown=cv.onpointerup=cv.onpointercancel=null;return;}
 const toCanvas=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*CW/r.width,(e.clientY-r.top)*CH/r.height];};const toWorld=e=>{const [x,y]=toCanvas(e);return [(x-OX)/K,(y-OY)/K];};
 const aimAt=e=>{const [x,y]=toWorld(e),c=s.balls[0];if(c.pocketed)return;S.aim=Math.atan2(y-c.y,x-c.x);};
 cv.onpointermove=e=>{if(S.anim||s.ballInHand)return;if(C.charging&&C.src==='ptr'){const [x,y]=toCanvas(e);const pull=-((x-C.sx)*Math.cos(S.aim)+(y-C.sy)*Math.sin(S.aim));if(pull>10){C.dragged=true;C.power=Math.max(.05,Math.min(1,pull/260));}return;}
  if(C.pending){const [x,y]=toCanvas(e);if(Math.hypot(x-C.sx,y-C.sy)>14){clearTimeout(C.timer);C.pending=false;C.aimDrag=true;}}
  if(e.pointerType==='mouse'||C.aimDrag||e.buttons){aimAt(e);drawTable(cv,s,null);}};
 cv.onpointerdown=e=>{if(S.anim)return;KT()&&KT().wake();if(s.ballInHand){const [x,y]=toWorld(e);act('place',x,y);return;}cv.setPointerCapture(e.pointerId);const [x,y]=toCanvas(e);C.sx=x;C.sy=y;C.aimDrag=false;
  if(e.pointerType!=='mouse'){aimAt(e);drawTable(cv,s,null);}C.pending=true;clearTimeout(C.timer);C.timer=setTimeout(()=>{if(C.pending&&canCue())startCharge('ptr');},e.pointerType==='mouse'?120:260);};
 cv.onpointerup=()=>{clearTimeout(C.timer);C.pending=false;C.aimDrag=false;if(C.charging&&C.src==='ptr')release();};cv.onpointercancel=()=>cancel();
 if(!$('pw'))return;$('pw').oninput=e=>{S.power=Number(e.target.value)/100;drawTable(cv,s,null);};
 $('aimL').onclick=()=>{S.aim-=Math.PI/360;drawTable(cv,s,null);};$('aimR').onclick=()=>{S.aim+=Math.PI/360;drawTable(cv,s,null);};},
 leave(){S.shotSeen=null;S.anim=false;S.snKey=null;cancel();}});
})();
