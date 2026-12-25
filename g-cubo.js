(()=>{'use strict';
// Cubo Mágico (cliente): cubo 3D em CSS, giro de camadas ARRASTANDO (mouse e dedo), botões e teclado como alternativa.
const M=window.MAISON,{$,esc,COLORS,S,B,notice}=M;const name=i=>M.name(i);
/* ---------- modelo (idêntico ao servidor: cubo.js) ---------- */
const NRM=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];const ST=[];
for(let c=0;c<6;c++){const n=NRM[c],a=n.findIndex(v=>v);for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++){const p=[0,0,0];p[a]=n[a];const o=[0,1,2].filter(k=>k!==a);p[o[0]]=u;p[o[1]]=w;ST.push({p,n,c});}}
const key=(p,n)=>p.join()+'|'+n.join();const IDX=new Map(ST.map((s,i)=>[key(s.p,s.n),i]));
const MOVES={U:{a:1,l:1,r:1},D:{a:1,l:-1,r:-1},R:{a:0,l:1,r:1},L:{a:0,l:-1,r:-1},F:{a:2,l:1,r:1},B:{a:2,l:-1,r:-1},M:{a:0,l:0,r:-1},E:{a:1,l:0,r:-1},S:{a:2,l:0,r:1}};
function rot(v,a,sg){const k=[0,0,0];k[a]=sg;const cr=[k[1]*v[2]-k[2]*v[1],k[2]*v[0]-k[0]*v[2],k[0]*v[1]-k[1]*v[0]];const d=k[0]*v[0]+k[1]*v[1]+k[2]*v[2];return [0,1,2].map(i=>-cr[i]+k[i]*d);}
const PERM={};for(const m in MOVES){const {a,l,r}=MOVES[m];PERM[m]=ST.map((s,i)=>s.p[a]===l?IDX.get(key(rot(s.p,a,r),rot(s.n,a,r))):i);}
function turn(st,m){const q=m[1]==="'"?3:m[1]==='2'?2:1;let cur=st;for(let k=0;k<q;k++){const nx=cur.slice();PERM[m[0]].forEach((j,i)=>{nx[j]=cur[i];});cur=nx;}return cur;}
const COL=['#d1213a','#ff7a12','#f4f4ef','#ffd21f','#18a84a','#1d5fd6'];
/* ---------- som ---------- */
let AC=null;const ac=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(e){}return AC;};
function tone(f,d=.06,type='square',vol=.05,when=0){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+when;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02);}
const sfxOn=()=>!window.MaisonKit||window.MaisonKit.sfx();
const sClick=()=>{if(!sfxOn())return;tone(1900+Math.random()*500,.025,'square',.035);tone(420,.04,'triangle',.05);};
const sBeep=hi=>{if(sfxOn())tone(hi?1320:660,hi?.35:.12,'sine',.09);};
const sWin=()=>{if(sfxOn())[523,659,784,1046,1318].forEach((f,i)=>tone(f,.4,'triangle',.08,i*.09));};
const sLose=()=>{if(sfxOn())[392,330,262].forEach((f,i)=>tone(f,.35,'sawtooth',.04,i*.16));};
/* ---------- estado local ---------- */
const C=()=>S.cb||(S.cb={round:-1,cube:null,queue:[],flying:false,anim:false,animQ:[],vx:-26,vy:-36,timer:null,flush:null,lastN:null});
const fmt=ms=>{if(ms==null)return '—';const t=Math.max(0,ms)/1000;const m=Math.floor(t/60),s=t-m*60;return (m?m+':'+String(Math.floor(s)).padStart(2,'0'):Math.floor(s))+'.'+String(Math.floor((s%1)*100)).padStart(2,'0');};
const fmtS=ms=>{const t=Math.ceil(Math.max(0,ms)/1000);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
const FT=['rotateY(90deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(0deg)','rotateY(180deg)'];
const nIdx=n=>NRM.findIndex(x=>x[0]===n[0]&&x[1]===n[1]&&x[2]===n[2]);
let cubies=null;
const base=p=>`translate3d(calc(${p[0]} * var(--s)),calc(${-p[1]} * var(--s)),calc(${p[2]} * var(--s)))`;
function buildCube(){const host=$('cbCube');cubies=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){if(!x&&!y&&!z)continue;const el=document.createElement('div');el.className='cbq';el.dataset.p=[x,y,z].join();el.innerHTML=FT.map((t,i)=>`<i class="cbf" data-n="${i}" style="transform:${t} translateZ(calc(var(--s)/2))"></i>`).join('');el.style.transform=base([x,y,z]);host.appendChild(el);cubies.push({el,p:[x,y,z]});}}
function paint(){const c=C();if(!cubies||!c.cube)return;const map=new Map(cubies.map(q=>[q.p.join(),q]));cubies.forEach(q=>q.el.querySelectorAll('.cbf').forEach(f=>{f.style.background='';f.classList.remove('st');}));
 ST.forEach((s,i)=>{const q=map.get(s.p.join());const f=q.el.children[nIdx(s.n)];f.style.background=COL[c.cube[i]];f.classList.add('st');});}
function view(){const c=C(),sc=$('cbScene');if(sc)sc.style.transform=`rotateX(${c.vx}deg) rotateY(${c.vy}deg)`;}
function canPlay(){const v=S.v;if(!v||!v.state)return false;const s=v.state;return s.phase==='play'&&!s.me.done&&!s.me.gave;}
function doMove(m){if(!canPlay())return;const c=C();c.queue.push(m);c.animQ.push(m);runAnim();}
function runAnim(){const c=C();if(c.anim||!c.animQ.length||!cubies)return;const m=c.animQ.shift();c.anim=true;sClick();const {a,l,r}=MOVES[m[0]];const q=m[1]==="'"?-1:m[1]==='2'?2:1;const th=r*-90*q;
 const css=a===0?`rotateX(${-th}deg)`:a===1?`rotateY(${th}deg)`:`rotateZ(${-th}deg)`;const fast=c.animQ.length>1;const dur=fast?70:(q===2?190:140);
 const L=cubies.filter(x=>x.p[a]===l);L.forEach(x=>{x.el.style.transition=`transform ${dur}ms ease-out`;x.el.style.transform=css+' '+base(x.p);});
 setTimeout(()=>{c.cube=turn(c.cube,m);L.forEach(x=>{x.el.style.transition='none';x.el.style.transform=base(x.p);});paint();c.anim=false;checkLocal();runAnim();},dur+10);}
function checkLocal(){const c=C();let ok=true;for(let f=0;f<6&&ok;f++)for(let i=1;i<9;i++)if(c.cube[f*9+i]!==c.cube[f*9]){ok=false;break;}if(ok&&!c.solvedFx){c.solvedFx=true;const st=$('cbStage');st&&st.classList.add('win');}}
async function flush(){const c=C();if(c.flying||!c.queue.length||!S.code)return;const seq=c.queue.splice(0,100);c.flying=true;
 try{const r=await M.api('action',{code:S.code,token:S.token,action:'move',args:[seq.join(' ')]});c.sent=(c.sent||0)+seq.length;if(r.result&&r.result.done){sWin();M.toast('Resolvido em '+fmt(r.result.time)+'!');}}
 catch(e){M.toast(e.message);c.queue=[];c.animQ=[];c.resync=true;}finally{c.flying=false;}M.refresh(true);}
/* ---------- gesto: arrastar uma peça gira a camada dela ---------- */
// Projeta um vetor do espaço do cubo (y para cima) na tela, considerando a visão atual (rotateX(vx) rotateY(vy)).
function proj(e,vx,vy){const X=e[0],Y=-e[1],Z=e[2],r=Math.PI/180,cy=Math.cos(vy*r),sy=Math.sin(vy*r),cx=Math.cos(vx*r),sx=Math.sin(vx*r);const x1=X*cy+Z*sy,z1=-X*sy+Z*cy;return [x1,Y*cx-z1*sx];}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const LETTER=[['L','M','R'],['D','E','U'],['B','S','F']];
// p = posição da peça (-1..1) · nIdx = face tocada · (dx,dy) = arrasto em pixels de tela. Retorna o movimento (ex.: "R", "U'", "M").
function dragToMove(p,nIdx,dx,dy,vx,vy){const n=NRM[nIdx],an=n.findIndex(v=>v);let best=null;
 for(const t of [0,1,2]){if(t===an)continue;const e=[0,0,0];e[t]=1;const s=proj(e,vx,vy),len=Math.hypot(s[0],s[1]);if(len<1e-3)continue;const d=(dx*s[0]+dy*s[1])/len;if(!best||Math.abs(d)>Math.abs(best.d))best={t,d,len};}
 if(!best||best.len<.18)return null;const tv=[0,0,0];tv[best.t]=Math.sign(best.d)||1;const w=cross(n,tv),u=w.findIndex(v=>v),sigma=w[u];
 const letter=LETTER[u][p[u]+1];return letter+(sigma===-MOVES[letter].r?'':"'");}
function bindDrag(){const st=$('cbStage');let g=null;
 st.addEventListener('pointerdown',e=>{ac();const f=e.target.closest&&e.target.closest('.cbf.st');const c=C();
  g={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,mode:'view',done:false,el:null};
  if(f&&canPlay()){g.mode='layer';g.p=f.parentElement.dataset.p.split(',').map(Number);g.n=+f.dataset.n;g.el=f;f.classList.add('hl');}
  try{st.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();});
 st.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const c=C();
  if(g.mode==='layer'){if(g.done)return;const dx=e.clientX-g.x0,dy=e.clientY-g.y0;const thr=Math.max(18,st.clientWidth*.045);
   if(Math.hypot(dx,dy)>=thr){const m=dragToMove(g.p,g.n,dx,dy,c.vx,c.vy);g.done=true;if(g.el)g.el.classList.remove('hl');if(m)doMove(m);}return;}
  c.vy+=(e.clientX-g.x)*.5;c.vx=Math.max(-80,Math.min(80,c.vx-(e.clientY-g.y)*.5));g.x=e.clientX;g.y=e.clientY;view();});
 const up=e=>{if(!g||e.pointerId!==g.id)return;if(g.el)g.el.classList.remove('hl');g=null;};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);}
function onKey(e){if(!S.v||S.v.game!=='cubo'||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;const k=e.key.toUpperCase();
 if('UDRLFBMES'.includes(k)&&k.length===1){e.preventDefault();doMove(k+(e.shiftKey?"'":''));}
 else if(e.key.startsWith('Arrow')){e.preventDefault();const c=C();if(e.key==='ArrowLeft')c.vy-=15;if(e.key==='ArrowRight')c.vy+=15;if(e.key==='ArrowUp')c.vx=Math.max(-80,c.vx-12);if(e.key==='ArrowDown')c.vx=Math.min(80,c.vx+12);view();}}
const FN={U:'Cima',D:'Baixo',R:'Direita',L:'Esquerda',F:'Frente',B:'Trás',M:'Meio ↔',E:'Meio ↕',S:'Meio ⊙'};
function layout(solo){$('game').innerHTML=`<div class="cb-wrap">
 <div class="felt cb-left"><div class="cb-hud"><div><div class="eyebrow">Tempo restante</div><div id="cbClock" class="cb-clock">3:00</div></div><div style="text-align:right"><div class="eyebrow">Seu tempo</div><div id="cbMine" class="cb-clock sm">0.00</div><div class="muted small" id="cbMv">0 movimentos</div></div></div>
  <div id="cbStage" class="cb-stage" aria-label="Cubo 3D"><div id="cbCount" class="cb-count"></div><div class="cb-persp"><div id="cbScene" class="cb-scene"><div id="cbCube" class="cb-cube"></div></div></div></div>
  <div class="cb-hint"><b>Arraste uma peça</b> na direção que quer girar (cima, baixo, lado) · <b>arraste o fundo</b> para girar a visão</div>
  <details class="cb-more"><summary>Botões e atalhos</summary><div class="cb-pad">${'UDRLFBMES'.split('').map(f=>`<div class="cb-grp"><span>${FN[f]}</span><button type="button" data-cm="${f}">${f}</button><button type="button" data-cm="${f}'">${f}'</button><button type="button" data-cm="${f}2">${f}2</button></div>`).join('')}</div>
  <div class="muted small cb-tip">Teclado: <b>U D R L F B M E S</b> (Shift = anti-horário) · setas giram a visão.</div></details></div>
 <div class="cb-right"><div class="card"><div class="eyebrow">Embaralhamento · rodada <span id="cbRd"></span></div><div id="cbScr" class="cb-scr"></div><div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn ghost sm" id="cbGive">Desistir da rodada</button><button type="button" class="btn ghost sm" id="cbReset">Centralizar visão</button></div></div>
  ${solo?'':'<div class="card" style="margin-top:12px"><div class="eyebrow">Corrida ao vivo</div><div id="cbRank"></div></div>'}<div id="cbRes"></div></div></div>`;
 buildCube();bindDrag();view();
 $('game').querySelector('.cb-pad').addEventListener('click',e=>{const b=e.target.closest('[data-cm]');if(b){ac();doMove(b.dataset.cm);}});
 $('cbGive').onclick=()=>{if(confirm('Desistir desta rodada?'))M.act('giveup');};
 $('cbReset').onclick=()=>{const c=C();c.vx=-26;c.vy=-36;view();};}
function tickUI(){const v=S.v;if(!v||v.game!=='cubo'||!v.state||!$('cbClock'))return;const s=v.state,c=C(),el=Date.now()-c.at;
 const left=s.phase==='play'?s.left-el:s.phase==='prep'?s.limit:0;const ck=$('cbClock');ck.textContent=fmtS(left);ck.classList.toggle('warn',s.phase==='play'&&left<30000);
 const pre=s.toStart-el;const cd=$('cbCount');
 if(s.phase==='prep'){const n=Math.ceil(pre/1000);cd.textContent=n>0?n:'JÁ!';cd.style.display='flex';if(n!==c.lastN&&n>=0){c.lastN=n;if(n<=3)sBeep(n<=0);}}else if(s.phase==='play'&&c.lastN!==-9&&pre>-900){cd.textContent='JÁ!';cd.style.display='flex';if(c.lastN!==0){c.lastN=0;sBeep(true);}}else cd.style.display='none';
 if(s.phase==='play'&&c.lastN===0&&pre<=-900)c.lastN=-9;
 $('cbMine').textContent=s.me.done?fmt(s.me.time):s.phase==='play'?fmt(s.limit-left):'0.00';
 if(s.phase==='end'&&s.toNext!=null){const t=$('cbNext');if(t)t.textContent=Math.ceil(Math.max(0,s.toNext-el)/1000);}}
M.register('cubo',{tick:tickUI,leave(){const c=S.cb;if(c){clearInterval(c.timer);clearInterval(c.flush);}document.removeEventListener('keydown',onKey);S.cb=null;cubies=null;},
 render(v,s){const c=C();c.at=Date.now();const me=v.you,solo=v.n===1;
  if(!$('cbStage')){layout(solo);clearInterval(c.timer);clearInterval(c.flush);c.timer=setInterval(tickUI,100);c.flush=setInterval(flush,220);document.removeEventListener('keydown',onKey);document.addEventListener('keydown',onKey);c.round=-1;}
  if(c.round!==s.round){c.round=s.round;c.cube=s.cube.slice();c.queue=[];c.animQ=[];c.sent=s.me.moves;c.solvedFx=false;c.lastN=null;$('cbStage').classList.remove('win');paint();if(s.round>1)tone(880,.15,'sine',.06);}
  else if(c.resync||(!c.queue.length&&!c.flying&&!c.anim&&!c.animQ.length&&c.sent===s.me.moves&&s.cube.join()!==c.cube.join())){c.resync=false;c.cube=s.cube.slice();c.sent=s.me.moves;paint();}
  if(s.phase==='end'&&c.endFx!==s.round){c.endFx=s.round;if(!s.me.done)sLose();}
  $('cbRd').textContent=s.round;$('cbScr').innerHTML=s.scramble.split(' ').map(m=>`<span>${m}</span>`).join('');
  $('cbMv').textContent=(s.me.moves+c.queue.length)+' movimentos';$('cbGive').disabled=s.phase!=='play'||s.me.done||s.me.gave;
  if(!solo){const ord=s.others.map((o,i)=>({...o,i})).sort((a,b)=>(a.time??1e12)-(b.time??1e12)||b.prog-a.prog);
   $('cbRank').innerHTML=ord.map((o,k)=>`<div class="cb-row ${o.i===me?'me':''}"><span class="cb-pos">${k+1}º</span><span class="dot" style="background:${COLORS[o.i%12]}"></span><b>${name(o.i)}</b>${M.isBot(o.i)?' <span class="bot">virtual</span>':''}<span class="cb-st">${o.done?'✔ '+fmt(o.time):o.gave?'desistiu':o.prog+'%'}</span><div class="cb-bar"><i style="width:${o.prog}%;background:${o.done?'#58d68d':COLORS[o.i%12]}"></i></div><span class="muted small cb-meta">${o.moves} mov · ${s.scores[o.i]} pts · recorde ${fmt(s.best[o.i])}</span></div>`).join('');}
  if(s.phase==='end'&&s.results){const r=s.results;$('cbRes').innerHTML=`<div class="card cb-podium" style="margin-top:12px"><div class="eyebrow">Resultado da rodada ${s.round}</div>${r.map((o,k)=>`<div class="cb-row"><span class="cb-pos">${['🥇','🥈','🥉'][k]||k+1+'º'}</span><b>${name(o.i)}</b><span class="cb-st">${o.time!=null?fmt(o.time):o.prog+'% resolvido'}${solo?'':' · +'+o.pts}</span></div>`).join('')}<div class="muted small" style="margin-top:8px">${solo?`Recorde: <b>${fmt(s.best[0])}</b> · `:''}Próximo embaralhamento em <b id="cbNext"></b>s${v.you===0?` · ${B('Começar já','next',[],'btn sm')}`:''}</div></div>`;}else $('cbRes').innerHTML='';
  if(s.phase==='prep')notice(`<b>Prepare-se!</b> Rodada ${s.round} começa em instantes. Você terá <b>3 minutos</b> para resolver o cubo.`,true);
  else if(s.phase==='play')notice(s.me.done?`<b>Resolvido em ${fmt(s.me.time)}!</b> ${solo?'':'Aguardando os demais terminarem.'}`:s.me.gave?'Você desistiu. Aguardando a rodada terminar.':`<b>Resolva o cubo!</b> Deixe cada face de uma só cor antes do tempo acabar.`,!s.me.done&&!s.me.gave);
  else {const w=s.results&&s.results[0];notice(w&&w.time!=null?(solo?`<b>Tempo: ${fmt(w.time)}</b> com ${w.moves} movimentos.`:`<b>${name(w.i)}</b> venceu a rodada com ${fmt(w.time)}.`):'<b>Tempo esgotado!</b> Ninguém resolveu desta vez.',false);}
  tickUI();}});
window.__cubo={dragToMove,PERM,proj,ST,NRM};
})();
