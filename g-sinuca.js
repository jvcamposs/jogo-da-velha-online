(()=>{'use strict';
// Sinuca MAISON (cliente): 2 jogadores Par ou Ímpar · 3 a 10 Bola da Vez · sons sintetizados
const M=window.MAISON,{$,esc,COLORS,S,notice,toast}=M;const act=(...a)=>M.act(...a);const name=i=>M.name(i);
/* ---------- som ---------- */
const SND={ctx:null,on:(()=>{try{return localStorage.getItem('maison-som')!=='0';}catch(e){return true;}})()};
const ac=()=>{if(!SND.on)return null;if(!SND.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;SND.ctx=new C();}if(SND.ctx.state==='suspended')SND.ctx.resume();return SND.ctx;};
function tone(f,d,type='sine',v=.2,f2=null,delay=0){const c=ac();if(!c)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.05);}
function noise(d,v=.2,freq=2000,q=1,delay=0){const c=ac();if(!c)return;const t=c.currentTime+delay,len=Math.max(1,Math.floor(c.sampleRate*d)),buf=c.createBuffer(1,len,c.sampleRate),data=buf.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);const src=c.createBufferSource(),bp=c.createBiquadFilter(),g=c.createGain();src.buffer=buf;bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=q;g.gain.value=v;src.connect(bp).connect(g).connect(c.destination);src.start(t);}
const sfx={cue:p=>{noise(.05,.25+p*.5,3200,1.2);tone(140,.09,'sine',.25*p+.1,70);},
 clack:v=>{v=Math.max(.04,Math.min(.6,v));noise(.035,v,4200,2.5);tone(2100,.04,'sine',v*.35,1500);},
 rail:v=>{v=Math.max(.03,Math.min(.35,v));tone(95,.12,'sine',v,60);noise(.06,v*.5,500,.8);},
 pocket:()=>{tone(110,.28,'sine',.35,55);noise(.25,.25,900,1.5,.05);noise(.12,.15,1600,2,.18);},
 foul:()=>{tone(220,.22,'sawtooth',.09,150);tone(165,.3,'sawtooth',.08,110,.18);},
 turn:()=>{tone(880,.08,'triangle',.12);tone(1320,.12,'triangle',.1,null,.08);},
 win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.35,'triangle',.16,null,i*.13))};
/* ---------- mesa ---------- */
const BC={1:'#f2c230',2:'#2456b8',3:'#d23b2f',4:'#6b3fa0',5:'#ef7d22',6:'#1f8a4c',7:'#7a2530',8:'#111'};const K=360,OX=50,OY=48,CW=1015,CH=554;
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function dia(g,x,y){g.beginPath();g.moveTo(x,y-5);g.lineTo(x+4,y);g.lineTo(x,y+5);g.lineTo(x-4,y);g.closePath();g.fill();}
S.aim=S.aim||0;S.power=S.power||.6;
let bgCache=null;
function background(s){if(bgCache&&bgCache.W===s.W)return bgCache.cv;const cv=document.createElement('canvas');cv.width=CW;cv.height=CH;const g=cv.getContext('2d');const W=s.W*K,H=s.H*K;
 const wood=g.createLinearGradient(0,0,0,CH);wood.addColorStop(0,'#6a3a1c');wood.addColorStop(.5,'#4a2712');wood.addColorStop(1,'#2e170a');g.fillStyle=wood;rr(g,4,4,CW-8,CH-8,30);g.fill();
 g.strokeStyle='#c9a26a';g.lineWidth=2;rr(g,10,10,CW-20,CH-20,26);g.stroke();
 for(let i=0;i<40;i++){g.strokeStyle=`rgba(0,0,0,${.05+Math.random()*.06})`;g.lineWidth=1;g.beginPath();const y=8+Math.random()*(CH-16);g.moveTo(10,y);g.bezierCurveTo(CW*.3,y+Math.random()*6-3,CW*.7,y+Math.random()*6-3,CW-10,y);g.stroke();}
 g.fillStyle='#1f6b46';rr(g,OX-16,OY-16,W+32,H+32,12);g.fill();
 const fg=g.createRadialGradient(OX+W/2,OY+H/2,40,OX+W/2,OY+H/2,W*.68);fg.addColorStop(0,'#2f9363');fg.addColorStop(1,'#185c3b');g.fillStyle=fg;g.fillRect(OX,OY,W,H);
 for(let i=0;i<2600;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.025})`;g.fillRect(OX+Math.random()*W,OY+Math.random()*H,1,1);}
 g.fillStyle='#ecdcb0';for(let i=1;i<8;i++){if(i===4)continue;dia(g,OX+W*i/8,OY-31);dia(g,OX+W*i/8,OY+H+31);}for(let i=1;i<4;i++){dia(g,OX-31,OY+H*i/4);dia(g,OX+W+31,OY+H*i/4);}
 g.strokeStyle='#ffffff2e';g.lineWidth=1.5;g.beginPath();g.moveTo(OX+W*.25,OY);g.lineTo(OX+W*.25,OY+H);g.stroke();g.beginPath();g.arc(OX+W*.25,OY+H/2,H*.18,Math.PI/2,Math.PI*1.5);g.stroke();
 g.fillStyle='#ffffff55';g.beginPath();g.arc(OX+W*.72,OY+H/2,2.5,0,7);g.fill();
 [[0,0],[s.W/2,0],[s.W,0],[0,s.H],[s.W/2,s.H],[s.W,s.H]].forEach(([x,y])=>{const px=OX+x*K,py=OY+y*K;g.beginPath();g.arc(px,py,.068*K,0,7);g.fillStyle='#b8925a';g.fill();g.beginPath();g.arc(px,py,.058*K,0,7);const pg=g.createRadialGradient(px,py,2,px,py,.058*K);pg.addColorStop(0,'#000');pg.addColorStop(1,'#1a1a1a');g.fillStyle=pg;g.fill();});
 g.font='600 15px Georgia,serif';g.fillStyle='#d4b06a99';g.textAlign='center';g.fillText('M A I S O N',CW/2,CH-14);
 bgCache={W:s.W,cv};return cv;}
function ballAt(g,b,x,y,r,glow){g.beginPath();g.ellipse(x+3,y+4,r,r*.9,0,0,7);g.fillStyle='#0007';g.fill();
 if(glow){g.save();g.shadowColor='#ffd86b';g.shadowBlur=18;g.beginPath();g.arc(x,y,r+3,0,7);g.strokeStyle='#ffd86b';g.lineWidth=2.5;g.stroke();g.restore();}
 g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();
 if(b.id===0){g.fillStyle='#fbfbf3';g.fillRect(x-r,y-r,2*r,2*r);g.fillStyle='#c0392b';g.beginPath();g.arc(x+r*.25,y-r*.15,r*.14,0,7);g.fill();}
 else if(b.id<=8){g.fillStyle=BC[b.id];g.fillRect(x-r,y-r,2*r,2*r);}else{g.fillStyle='#fbfbf3';g.fillRect(x-r,y-r,2*r,2*r);g.fillStyle=BC[b.id-8];g.fillRect(x-r,y-r*.55,2*r,r*1.1);}
 if(b.id){g.beginPath();g.arc(x,y,r*.5,0,7);g.fillStyle='#fff';g.fill();g.fillStyle='#111';g.font=`bold ${Math.round(r*.72)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(b.id,x,y+1);}
 const sh=g.createRadialGradient(x-r*.4,y-r*.45,1,x,y,r);sh.addColorStop(0,'#ffffffb0');sh.addColorStop(.35,'#ffffff10');sh.addColorStop(1,'#00000060');g.fillStyle=sh;g.fillRect(x-r,y-r,2*r,2*r);g.restore();}
function targetsFor(s,p){const left=s.balls.filter(b=>b.id&&!b.pocketed);if(s.mode==='bolavez')return new Set([s.on]);const g=s.groups[p];if(g===null)return new Set(left.filter(b=>b.id!==15).map(b=>b.id));const mine=left.filter(b=>b.id!==15&&(b.id%2?'odd':'even')===g);return new Set(mine.length?mine.map(b=>b.id):[15]);}
function drawTable(cv,s,frame){const g=cv.getContext('2d');g.clearRect(0,0,CW,CH);g.drawImage(background(s),0,0);const W=s.W*K,H=s.H*K;
 const balls=s.balls.map((b,i)=>frame?(frame[i]?{id:b.id,x:frame[i][0]/1000,y:frame[i][1]/1000,pocketed:false}:{id:b.id,pocketed:true}):b);const me=S.v.you,my=s.turn===me&&s.winner===null&&!S.anim,cue=balls[0];
 const r=s.R*K,tg=!frame&&s.winner===null?targetsFor(s,s.turn):new Set();
 if(my&&!frame&&!cue.pocketed&&!s.ballInHand){const x=OX+cue.x*K,y=OY+cue.y*K,dx=Math.cos(S.aim),dy=Math.sin(S.aim);
  let best=null;for(const b of balls){if(!b.id||b.pocketed)continue;const fx=b.x-cue.x,fy=b.y-cue.y,t=fx*dx+fy*dy;if(t<=0)continue;const d2=fx*fx+fy*fy-t*t,R2=4*s.R*s.R;if(d2>R2)continue;const tt=t-Math.sqrt(R2-d2);if(!best||tt<best.t)best={t:tt,b};}
  const L=best?best.t*K:Math.max(W,H)*1.2;g.save();g.beginPath();g.rect(OX,OY,W,H);g.clip();g.setLineDash([7,7]);g.strokeStyle='#ffffffb0';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx*L,y+dy*L);g.stroke();g.setLineDash([]);
  if(best){const gx=x+dx*L,gy=y+dy*L;g.beginPath();g.arc(gx,gy,r,0,7);g.strokeStyle='#ffffffcc';g.lineWidth=1.5;g.stroke();const bx=OX+best.b.x*K,by=OY+best.b.y*K,nx=bx-gx,ny=by-gy,nd=Math.hypot(nx,ny)||1;g.strokeStyle=tg.has(best.b.id)?'#8ff0b0':'#ff8f7f';g.lineWidth=2;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+nx/nd*90,by+ny/nd*90);g.stroke();}
  g.restore();const back=16+S.power*70;const cg=g.createLinearGradient(x-dx*back,y-dy*back,x-dx*(back+380),y-dy*(back+380));cg.addColorStop(0,'#f3e6c4');cg.addColorStop(.04,'#2b6fb0');cg.addColorStop(.07,'#e7cf98');cg.addColorStop(.7,'#a8743c');cg.addColorStop(1,'#3a2010');g.strokeStyle=cg;g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(x-dx*back,y-dy*back);g.lineTo(x-dx*(back+380),y-dy*(back+380));g.stroke();g.lineCap='butt';}
 balls.forEach(b=>{if(b.pocketed)return;ballAt(g,b,OX+b.x*K,OY+b.y*K,r,!frame&&tg.has(b.id)&&s.mode==='bolavez');});
 if(s.ballInHand&&s.turn===me&&!frame&&s.winner===null){g.fillStyle='#000a';rr(g,CW/2-220,OY+H/2-86,440,40,20);g.fill();g.fillStyle='#ffe9a8';g.font='bold 17px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Bola na mão · toque na mesa para posicionar a branca',CW/2,OY+H/2-66);}
 const bar=$('pwbar');if(bar)bar.style.width=Math.round(S.power*100)+'%';}
function animate(cv,s,shot){const frames=shot.frames;S.anim=true;let i=0;const R2=(2*s.R*1000*1.06)**2;sfx.cue(shot.power||.6);
 const stepFn=()=>{const f=frames[i],pf=frames[i-1];drawTable(cv,s,f);
  if(pf){let clacks=0;for(let a=0;a<f.length;a++){if(pf[a]&&!f[a]&&a>0){sfx.pocket();}if(pf[a]&&!f[a]&&a===0)sfx.pocket();if(!f[a]||!pf[a])continue;
    for(let b=a+1;b<f.length&&clacks<3;b++){if(!f[b]||!pf[b])continue;const d=(f[a][0]-f[b][0])**2+(f[a][1]-f[b][1])**2,pd=(pf[a][0]-pf[b][0])**2+(pf[a][1]-pf[b][1])**2;if(d<R2&&pd>=R2){const v=Math.hypot(f[a][0]-pf[a][0],f[a][1]-pf[a][1])+Math.hypot(f[b][0]-pf[b][0],f[b][1]-pf[b][1]);sfx.clack(v/90);clacks++;}}
    const vx=f[a][0]-pf[a][0],vy=f[a][1]-pf[a][1],pv=frames[i-2]&&frames[i-2][a];if(pv){const ox=pf[a][0]-pv[0],oy=pf[a][1]-pv[1];if((Math.sign(vx)!==Math.sign(ox)&&Math.abs(ox)>4&&(f[a][0]<60||f[a][0]>s.W*1000-60))||(Math.sign(vy)!==Math.sign(oy)&&Math.abs(oy)>4&&(f[a][1]<60||f[a][1]>s.H*1000-60)))sfx.rail(Math.hypot(ox,oy)/120);}}}
  i++;if(i<frames.length&&S.anim)setTimeout(()=>requestAnimationFrame(stepFn),33);else{S.anim=false;const ns=S.sv||s;drawTable(cv,ns,null);const l=ns.last;if(l&&l.foul)sfx.foul();if(ns.winner!==null)sfx.win();else if(ns.turn===S.v.you)sfx.turn();}};stepFn();}
const miniBall=id=>`<span class="sn-ball" style="--c:${id===0?'#fbfbf3':BC[id>8?id-8:id]}" data-s="${id>8?1:0}">${id||''}</span>`;
M.register('sinuca',{render(v,s){const me=v.you,my=s.turn===me&&s.winner===null;const l=s.last,pi=s.mode==='parimpar';
 const GN={odd:'Ímpares',even:'Pares'};const left=gr=>s.left[gr];
 let info;if(!l)info=pi?'Saída: mesa aberta. A primeira bola encaçapada após a saída define Pares ou Ímpares.':'Saída: acerte primeiro a bola 1.';
 else{const pk=l.pocketed&&l.pocketed.length?' · encaçapou '+l.pocketed.join(', '):'';info=`${name(l.by)}: ${l.foul?'<b style="color:#ff9b8f">falta</b> – '+esc(l.reason)+(pi?'':' ('+l.pts+' pts)'):(l.keeps?'encaçapou e continua'+(pi?'':' (+'+l.pts+' pts)'):'sem bola, passa a vez')}${l.note?' · '+esc(l.note):''}${l.foul?'':pk}`;}
 if(s.winner!==null)notice(`<b>${name(s.winner)}</b> venceu a partida! ${l&&l.reason?'('+esc(l.reason)+')':''}`,false);
 else notice(my?(s.ballInHand?'<b>Bola na mão:</b> toque na mesa para posicionar a branca.':'<b>Sua vez:</b> mire na mesa, ajuste a força e clique em Tacar.')+' · '+info:`Vez de <b>${name(s.turn)}</b> · ${info}`,my);
 const players=Array.from({length:s.n},(_,i)=>{const gr=s.groups[i];const sub=pi?(gr?`${GN[gr]} · faltam ${left(gr)}${left(gr)===0?' → bola 15':''}`:'grupo indefinido'):`<b class="sn-pts">${s.scores[i]}</b> pts`;
  return `<div class="sn-p ${s.turn===i&&s.winner===null?'on':''} ${s.winner===i?'win':''}"><span class="dot" style="background:${COLORS[i%12]}"></span><div><div class="sn-n">${name(i)}${i===me?' <span class="muted small">(você)</span>':''}</div><div class="small muted">${sub}</div></div></div>`;}).join('');
 const pocketedIds=s.balls.filter(b=>b.id&&b.pocketed).map(b=>b.id);
 const head=pi?`<div class="sn-mode"><div class="eyebrow">Modo</div><b>Par ou Ímpar</b><div class="small muted">Encaçape seu grupo (1–13 ímpares · 2–14 pares) e depois a bola 15. Encaçapar a 15 antes da hora perde.</div></div>`
  :`<div class="sn-mode"><div class="eyebrow">Bola da vez</div><div class="row ctr">${s.on?miniBall(s.on):''}<div class="small muted">Acerte primeiro a menor bola da mesa. Bolas encaçapadas valem o seu número; falta tira pontos (mín. 4). Vence quem somar mais.</div></div></div>`;
 const key=[s.lastShot?s.lastShot.id:0,s.turn,s.winner,s.ballInHand,my].join('|');
 if(S.snKey!==key||!$('sc')){S.snKey=key;
 $('game').innerHTML=`${s.winner!==null?`<div class="win">🏆 ${name(s.winner)} venceu a Sinuca${pi?'':' com '+s.scores[s.winner]+' pontos'}<div style="margin-top:10px">${M.B('Nova partida','rematch',[],'btn big')}</div></div>`:''}
 <style>.sn-wrap{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:14px;align-items:start}.sn-side{display:flex;flex-direction:column;gap:10px}.sn-p{display:flex;gap:9px;align-items:center;padding:8px 10px;border-radius:12px;background:#0b2a1f88;border:1px solid #ffffff14}.sn-p.on{border-color:#d4b06a;box-shadow:0 0 0 2px #d4b06a44;background:#2a2a1466}.sn-p.win{background:#4b3b12}.sn-n{font-weight:600}.sn-pts{color:#f0d79c;font-size:15px}.sn-mode{background:#0b2a1f88;border:1px solid #d4b06a55;border-radius:12px;padding:10px}.sn-ball{width:30px;height:30px;min-width:30px;border-radius:50%;display:inline-grid;place-items:center;font:700 12px sans-serif;color:#111;background:radial-gradient(circle at 35% 30%,#fff8 0 12%,transparent 30%),radial-gradient(circle,#fff 0 34%,var(--c) 36%);box-shadow:inset -3px -4px 6px #0006,0 2px 4px #0008}.sn-ball[data-s="1"]{background:radial-gradient(circle at 35% 30%,#fff8 0 12%,transparent 30%),radial-gradient(circle,#fff 0 34%,transparent 36%),linear-gradient(#fbfbf3 0 22%,var(--c) 22% 78%,#fbfbf3 78%)}.sn-rack{display:flex;flex-wrap:wrap;gap:4px;min-height:30px}.sn-ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}.sn-pw{position:relative;width:180px;height:12px;border-radius:8px;background:#081a13;border:1px solid #3e6555;overflow:hidden}.sn-pw i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#4fae78,#e1c07c,#c4473b)}@media (max-width:860px){.sn-wrap{grid-template-columns:1fr}}</style>
 <div class="sn-wrap"><div><div class="felt" style="padding:8px;border-color:#3b2414"><canvas id="sc" width="${CW}" height="${CH}" aria-label="Mesa de sinuca"></canvas></div>
 <div class="card sn-ctl" style="margin-top:12px">${my&&!s.ballInHand?`<div class="row ctr"><button type="button" class="btn ghost sm" id="aimL" aria-label="Girar mira à esquerda">◀</button><button type="button" class="btn ghost sm" id="aimR" aria-label="Girar mira à direita">▶</button><label class="field">Força <input id="pw" type="range" min="5" max="100" value="${Math.round(S.power*100)}"></label><div class="sn-pw" aria-hidden="true"><i id="pwbar"></i></div></div><button type="button" class="btn big" id="shootBtn">Tacar</button>`:`<span class="muted">${s.winner!==null?'Partida encerrada.':my?'Posicione a branca tocando na mesa.':'Aguarde sua vez · acompanhe a tacada ao vivo.'}</span>`}<button type="button" class="btn ghost sm" id="sndBtn" aria-label="Som">${SND.on?'🔊 Som':'🔇 Mudo'}</button></div></div>
 <div class="sn-side">${head}<div class="card" style="padding:12px"><div class="eyebrow" style="margin-bottom:6px">Jogadores · ${s.n}</div><div class="sn-side" style="gap:6px">${players}</div></div><div class="card" style="padding:12px"><div class="eyebrow" style="margin-bottom:6px">Encaçapadas</div><div class="sn-rack">${pocketedIds.length?pocketedIds.map(miniBall).join(''):'<span class="muted small">Nenhuma ainda</span>'}</div></div></div></div>`;}
 const cv=$('sc');S.sv=s;if(S.shotSeen==null)S.shotSeen=s.lastShot?s.lastShot.id:0;
 if(s.lastShot&&s.lastShot.id!==S.shotSeen){S.shotSeen=s.lastShot.id;if(s.lastShot.frames.length>1)animate(cv,s,s.lastShot);else drawTable(cv,s,null);}else if(!S.anim)drawTable(cv,s,null);
 $('sndBtn').onclick=()=>{SND.on=!SND.on;try{localStorage.setItem('maison-som',SND.on?'1':'0');}catch(e){}$('sndBtn').textContent=SND.on?'🔊 Som':'🔇 Mudo';if(SND.on)sfx.turn();};
 if(!my){cv.onpointermove=cv.onpointerdown=null;return;}
 const toWorld=e=>{const r=cv.getBoundingClientRect();return [((e.clientX-r.left)*CW/r.width-OX)/K,((e.clientY-r.top)*CH/r.height-OY)/K];};
 cv.onpointermove=e=>{if(S.anim||s.ballInHand)return;if(e.pointerType!=='mouse'&&!e.buttons)return;const [x,y]=toWorld(e),c=s.balls[0];if(c.pocketed)return;S.aim=Math.atan2(y-c.y,x-c.x);drawTable(cv,s,null);};
 cv.onpointerdown=e=>{if(S.anim)return;ac();const [x,y]=toWorld(e);if(s.ballInHand){act('place',x,y);return;}const c=s.balls[0];S.aim=Math.atan2(y-c.y,x-c.x);drawTable(cv,s,null);};
 if(!$('pw'))return;
 $('pw').oninput=e=>{S.power=Number(e.target.value)/100;drawTable(cv,s,null);};$('aimL').onclick=()=>{S.aim-=Math.PI/360;drawTable(cv,s,null);};$('aimR').onclick=()=>{S.aim+=Math.PI/360;drawTable(cv,s,null);};
 $('shootBtn').onclick=()=>{ac();if(s.balls[0].pocketed)return toast('Posicione a branca tocando na mesa');act('shoot',S.aim,S.power);};},
 leave(){S.shotSeen=null;S.anim=false;S.snKey=null;}});
})();
