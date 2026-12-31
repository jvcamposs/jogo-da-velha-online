/* NEON RUSH · cliente (Three.js r160 local, sem CDN) */
(()=>{'use strict';
const C=window.CorridaCore,T3=window.THREE;
if(!C||!T3){document.body.innerHTML='<p style="padding:30px;font-family:sans-serif;color:#fff">O jogo não carregou inteiro (conexão?). Recarregue a página.</p><p style="padding:0 30px"><a style="color:#e8c66a" href="/a/corrida.html">↻ Recarregar</a> · <a style="color:#e8c66a" href="/">← Voltar ao Clube</a></p>';return;}
const $=s=>document.querySelector(s);
const isTouch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0);
const store={get(k,d){try{const v=localStorage.getItem('neonrush_'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('neonrush_'+k,JSON.stringify(v));}catch(e){}}};
const prefs={name:store.get('name',''),model:store.get('model',0)|0,color:store.get('color',0)|0,map:store.get('map','centro'),mode:store.get('mode','circuito'),music:store.get('music',true),musicVol:Math.min(1,Math.max(0,store.get('musicVol',.35))),cam:0,quality:store.get('quality','auto'),tune:C.cleanTune(store.get('tune',null))};
if(!C.MODELS[prefs.model])prefs.model=0;if(prefs.color<0||prefs.color>=C.COLORS.length)prefs.color=0;if(!C.MAPS.some(m=>m.id===prefs.map))prefs.map='centro';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
const fmt=ms=>{if(ms==null||!isFinite(ms))return '—';ms=Math.max(0,ms);const m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60,x=Math.floor(ms%1000);return m+':'+String(s).padStart(2,'0')+'.'+String(x).padStart(3,'0');};
let toastT=0;function toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,2800);}

/* ======================= ÁUDIO (100% gerado) ======================= */
const Snd={ctx:null,
 init(){if(this.ctx)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();
  this.master=c.createGain();this.master.gain.value=.75;const comp=c.createDynamicsCompressor();this.master.connect(comp);comp.connect(c.destination);
  const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=nb;
  const eg=c.createGain();eg.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=800;lp.Q.value=3;
  const o1=c.createOscillator();o1.type='sawtooth';const o2=c.createOscillator();o2.type='square';const g2=c.createGain();g2.gain.value=.4;
  const o3=c.createOscillator();o3.type='sawtooth';const g3=c.createGain();g3.gain.value=.25;
  o1.connect(lp);o2.connect(g2);g2.connect(lp);o3.connect(g3);g3.connect(lp);lp.connect(eg);eg.connect(this.master);o1.start();o2.start();o3.start();this.eng={eg,lp,o1,o2,o3};
  const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=nb;s.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(this.master);s.start();return {g,fl};};
  this.sq=loop('bandpass',1700,7);this.ni=loop('bandpass',900,.6);this.wi=loop('lowpass',420,.4);this.gr=loop('lowpass',300,.8);
  },
 resume(){this.init();if(this.ctx&&this.ctx.state!=='running')this.ctx.resume();this.startMusic();},
 to(p,v,tc=.06){if(this.ctx)p.setTargetAtTime(v,this.ctx.currentTime,tc);},
 engine(rpm,thr,on){if(!this.ctx)return;const f=38+rpm*160;this.to(this.eng.o1.frequency,f,.025);this.to(this.eng.o2.frequency,f*.5,.025);this.to(this.eng.o3.frequency,f*1.006,.025);
  this.to(this.eng.lp.frequency,380+rpm*1500+thr*900,.05);this.to(this.eng.eg.gain,on?(.05+thr*.06+rpm*.02):0,.08);},
 loops(sq,ni,wi,gr){if(!this.ctx)return;this.to(this.sq.g.gain,sq*.16);this.to(this.ni.g.gain,ni*.22);this.to(this.wi.g.gain,wi*.12,.2);this.to(this.gr.g.gain,gr*.2);this.to(this.ni.fl.frequency,700+ni*900);},
 blip(f,d,type='sine',v=.25,f2){if(!this.ctx)return;const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+d+.02);},
 noise(d,f,v,type='lowpass',dest){if(!this.ctx)return;const c=this.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=this.nb;s.playbackRate.value=.7+Math.random()*.6;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=c.createGain();
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(dest||this.master);s.start(t,Math.random());s.stop(t+d+.05);},
 hit(k){k=clamp(k,0,1);this.noise(.25+k*.2,900+k*1200,.2+k*.5);this.blip(120,.25,'sine',.25+k*.4,40);},
 whoosh(){this.noise(.45,1400,.35,'bandpass');this.blip(500,.3,'sine',.06,1400);},
 cp(){this.blip(880,.12,'square',.08);setTimeout(()=>this.blip(1320,.18,'square',.08),90);},
 beep(go){this.blip(go?1046:523,go?.6:.25,'square',.12);},
 /* playlist: 40s de cada musica, ordem aleatoria sem repetir ate tocar todas; faixa baixada sob demanda */
 tracks:[{id:'going-crazy',title:'Going Crazy (Instr)'},{id:'loading-theme-4',title:'Loading Theme 4'},{id:'loading-theme-2',title:'Loading Theme 2'},{id:'get-your-shine-on',title:'Get Your Shine On'}],
 bag:[],blobCache:{},cur:null,curTrack:null,lastId:null,musTimer:0,switching:false,musLoading:false,
 refillBag(){const ids=this.tracks.map(t=>t.id);for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
  if(ids.length>1&&ids[ids.length-1]===this.lastId)[ids[0],ids[ids.length-1]]=[ids[ids.length-1],ids[0]];this.bag=ids;},
 nextTrack(){if(!this.bag.length)this.refillBag();const id=this.bag.pop();return this.tracks.find(t=>t.id===id);},
 peekTrack(){if(!this.bag.length)this.refillBag();const id=this.bag[this.bag.length-1];return this.tracks.find(t=>t.id===id);},
 loadTrack(track,cb){if(this.blobCache[track.id]){cb(this.blobCache[track.id]);return;}
  const done=()=>{try{const b64=(window.NEON_RUSH_TRACK_B64||{})[track.id]||'';if(!b64)throw new Error('sem dados');
    const bin=atob(b64),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));this.blobCache[track.id]=url;
    delete window.NEON_RUSH_TRACK_B64[track.id];cb(url);}catch(e){cb(null);}};
  if((window.NEON_RUSH_TRACK_B64||{})[track.id])done();
  else{const sc=document.createElement('script');sc.src='/a/musica-'+track.id+'.js';sc.onload=done;sc.onerror=()=>cb(null);document.head.appendChild(sc);}},
 fadeTo(a,factor,ms,done){if(!a)return;const from=a._fade==null?1:a._fade,t0=performance.now();
  const step=()=>{const t=ms?Math.min(1,(performance.now()-t0)/ms):1;a._fade=from+(factor-from)*t;a.volume=prefs.musicVol*a._fade;
   if(t<1)a._fadeT=setTimeout(step,50);else if(done)done();};clearTimeout(a._fadeT);step();},
 playTrack(track,fadeMs,fails){this.musLoading=true;this.loadTrack(track,url=>{this.musLoading=false;
   if(!prefs.music){this.switching=false;return;}
   if(!url){if((fails||0)<this.tracks.length)this.playTrack(this.nextTrack(),fadeMs,(fails||0)+1);return;}
   const old=this.cur,a=new Audio(url);a._fade=0;a.volume=0;this.cur=a;this.curTrack=track;this.lastId=track.id;this.switching=false;
   const hb=$('#hMus'),mb=$('#mMus');if(hb)hb.title='🎵 '+track.title;if(mb)mb.title='Tocando: '+track.title;
   a.addEventListener('ended',()=>{if(this.cur===a&&prefs.music&&!this.switching)this.switchTrack();});
   const p=a.play();if(p&&p.catch)p.catch(()=>{});
   this.fadeTo(a,1,fadeMs==null?1200:fadeMs);
   if(old&&old!==a){this.fading=old;this.fadeTo(old,0,1600,()=>{old.pause();old.removeAttribute('src');if(this.fading===old)this.fading=null;});}
   this.watchTrack();});},
 watchTrack(){clearInterval(this.musTimer);let prefetched=false;
  this.musTimer=setInterval(()=>{const a=this.cur;if(!a||!prefs.music||a.paused)return;
   if(!isFinite(a.duration)||!a.duration)return;const left=a.duration-a.currentTime;
   if(left<12&&!prefetched){prefetched=true;this.loadTrack(this.peekTrack(),()=>{});} // baixa so a proxima, perto do fim
   if(left<=1.6&&!this.switching)this.switchTrack();},250);},
 switchTrack(){if(this.switching||this.musLoading)return;this.switching=true;this.playTrack(this.nextTrack(),1600);},
 startMusic(){if(!prefs.music||this.musLoading)return;
  if(this.cur){if(this.cur.paused){const p=this.cur.play();if(p&&p.catch)p.catch(()=>{});this.watchTrack();}return;}
  this.playTrack(this.nextTrack(),1200);},
 music(){}, // fundo e a playlist em rotacao (startMusic), sem sequenciador
 setMusic(on){prefs.music=on;store.set('music',on);
  if(on)this.startMusic();else{clearInterval(this.musTimer);if(this.cur){clearTimeout(this.cur._fadeT);this.cur.pause();}if(this.fading){clearTimeout(this.fading._fadeT);this.fading.pause();this.fading=null;}}
  syncMusUI();
const tuneEls={paint:$('#tPaint'),decal:$('#tDecal'),wheels:$('#tWheels'),wing:$('#tWing'),glow:$('#tGlow')};
for(const k in tuneEls){const el=tuneEls[k];if(!el)continue;el.value=String(prefs.tune[k]);
 el.onchange=()=>{prefs.tune[k]=+el.value;store.set('tune',prefs.tune);show3.key='';renderMenu();
  if(S.net&&S.screen==='lobby')S.net.send({t:'set',tune:prefs.tune});};}},
 setVolume(v){prefs.musicVol=clamp(v,0,1);store.set('musicVol',prefs.musicVol);
  if(this.cur)this.cur.volume=prefs.musicVol*(this.cur._fade==null?1:this.cur._fade);
  if(prefs.musicVol>0&&!prefs.music)this.setMusic(true);syncMusUI();
const tuneEls={paint:$('#tPaint'),decal:$('#tDecal'),wheels:$('#tWheels'),wing:$('#tWing'),glow:$('#tGlow')};
for(const k in tuneEls){const el=tuneEls[k];if(!el)continue;el.value=String(prefs.tune[k]);
 el.onchange=()=>{prefs.tune[k]=+el.value;store.set('tune',prefs.tune);show3.key='';renderMenu();
  if(S.net&&S.screen==='lobby')S.net.send({t:'set',tune:prefs.tune});};}}};

function syncMusUI(){const on=prefs.music;const hb=$('#hMus');if(hb){hb.textContent=on?'🎵':'🔇';hb.setAttribute('aria-label',on?'Desligar música':'Ligar música');}
 const mb=$('#mMus');if(mb)mb.textContent=on?'🎵 Música':'🔇 Música';const mv=$('#mVol');if(mv&&document.activeElement!==mv)mv.value=Math.round(prefs.musicVol*100);}
// autoplay: a musica so comeca apos a primeira interacao (politica do navegador)
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>Snd.resume(),{passive:true}));

/* ======================= RENDERER ======================= */
const canvas=$('#gl');
let renderer;try{renderer=new T3.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:'high-performance'});}catch(e){document.body.innerHTML='<p style="padding:30px;font-family:sans-serif;color:#fff">Seu navegador não liberou WebGL. Ative a aceleração de hardware e recarregue.</p><p style="padding:0 30px"><a style="color:#e8c66a" href="/">← Voltar ao Clube</a></p>';return;}
renderer.toneMapping=T3.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;renderer.outputColorSpace=T3.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T3.PCFSoftShadowMap;
renderer.setClearColor(0x220a38,1); // nunca preto puro: se a cena falhar, sobra o roxo da cidade
/* tela preta silenciosa nunca mais: overlay de erro visivel + recuperacao de contexto */
let glLost=false,frameErrs=0;
function glOverlay(msg,showBtn){let o=$('#glErr');if(!o){o=document.createElement('div');o.id='glErr';
  o.style.cssText='position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:rgba(8,4,20,.92);color:#f2eefc;font-family:system-ui,sans-serif;text-align:center;padding:24px';
  o.innerHTML='<div style="font-size:44px">🏎️</div><div id="glErrMsg" style="max-width:420px;line-height:1.45"></div><button id="glErrBtn" type="button" style="padding:12px 22px;border-radius:12px;border:0;font-weight:800;background:linear-gradient(135deg,#ff2bd6,#8a2bff);color:#fff">Recarregar o jogo</button>';
  document.body.appendChild(o);o.querySelector('#glErrBtn').onclick=()=>location.reload();}
 o.querySelector('#glErrMsg').textContent=msg;o.querySelector('#glErrBtn').style.display=showBtn?'':'none';o.style.display='flex';}
function glOverlayHide(){const o=$('#glErr');if(o)o.style.display='none';}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();glLost=true;
 glOverlay('O navegador pausou os gráficos 3D (memória da GPU). Tentando recuperar… se não voltar em alguns segundos, recarregue — o jogo volta em qualidade baixa pra não repetir.',true);});
canvas.addEventListener('webglcontextrestored',()=>{glLost=false;frameErrs=0;
 // volta leve: sem sombras e pixel ratio 1, pra nao perder o contexto de novo
 prefs.quality='baixa';store.set('quality','baixa');Q=quality();PR=MAXPR();renderer.setPixelRatio(PR);
 renderer.shadowMap.enabled=false;if(world){scene.remove(world.grp);disposeTree(world.grp);if(world.env)world.env.dispose();world=null;}
 show3.key='';if(show3.car){scene.remove(show3.car);show3.car=null;}
 resize();if(S.screen==='race'&&S.race){buildWorld(S.race.map);world.setGate(C.mod((S.race.cps+1)*S.race.T.L/C.CP,S.race.T.L),S.race.cps+1===S.race.totalCp);}
 else renderMenu();
 glOverlayHide();toast('Gráficos recuperados em qualidade baixa');});
/* qualidade grafica (mesmo pacote do Paulista): auto/alta/media/baixa */
function quality(){const sel=prefs.quality||'auto';const name=sel==='auto'?(isTouch?'media':'alta'):sel;
 const table={alta:{name,pixel:1.8,shadow:2048,weather:1,puddles:90,halos:true,cones:true,particles:1},
  media:{name,pixel:1.35,shadow:1024,weather:.65,puddles:55,halos:true,cones:true,particles:.7},
  baixa:{name,pixel:1,shadow:0,weather:.35,puddles:24,halos:false,cones:false,particles:.4}};
 return table[name]||table.media;}
let Q=quality();
const MAXPR=()=>Math.min(devicePixelRatio||1,Q.pixel);let PR=MAXPR();renderer.setPixelRatio(PR);
const scene=new T3.Scene();const camera=new T3.PerspectiveCamera(68,1,.3,3000);scene.add(camera);
const fxC=$('#fx'),fx=fxC.getContext('2d');
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fxC.width=Math.ceil(w/2);fxC.height=Math.ceil(h/2);}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,60));
if(window.visualViewport)visualViewport.addEventListener('resize',resize);resize();
const pmrem=new T3.PMREMGenerator(renderer);

/* ---------- texturas por código ---------- */
function ctex(w,h,draw,repeat){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;
 if(repeat){t.wrapS=repeat[0]?T3.RepeatWrapping:T3.ClampToEdgeWrapping;t.wrapT=repeat[1]?T3.RepeatWrapping:T3.ClampToEdgeWrapping;}t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
const noiseFill=(g,w,h,base,amt,n)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=Math.random();g.fillStyle=v<.5?`rgba(0,0,0,${amt*Math.random()})`:`rgba(255,255,255,${amt*.5*Math.random()})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);}};
const GLOW=ctex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
const SOFT=ctex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);});
function roadTex(kind){return ctex(256,512,(g,w,h)=>{
 const line=(u,col,wd,dash)=>{g.fillStyle=col;if(!dash)g.fillRect(u*w-wd/2,0,wd,h);else for(let y=0;y<h;y+=h/2)g.fillRect(u*w-wd/2,y,wd,h/4);};
 if(kind==='ice'){const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#cfe3f2');gr.addColorStop(.15,'#7fb0d4');gr.addColorStop(.5,'#5d93bf');gr.addColorStop(.85,'#7fb0d4');gr.addColorStop(1,'#cfe3f2');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.5)';for(let i=0;i<26;i++){g.lineWidth=Math.random()*1.5;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<5;k++){x+=(Math.random()-.5)*60;y+=(Math.random()-.5)*60;g.lineTo(x,y);}g.stroke();}
  g.fillStyle='rgba(20,40,70,.25)';g.fillRect(.3*w-8,0,16,h);g.fillRect(.7*w-8,0,16,h);line(.5,'rgba(255,80,120,.55)',4,true);return;}
 if(kind==='dirt'){noiseFill(g,w,h,'#7b4a2a',.35,9000);g.fillStyle='rgba(40,20,8,.35)';g.fillRect(.25*w-14,0,28,h);g.fillRect(.75*w-14,0,28,h);
  for(let i=0;i<80;i++){g.fillStyle=`rgba(${150+Math.random()*60|0},${100+Math.random()*40|0},70,.6)`;g.beginPath();g.arc(Math.random()*w,Math.random()*h,1+Math.random()*3,0,7);g.fill();}
  const e=g.createLinearGradient(0,0,w,0);e.addColorStop(0,'rgba(60,30,10,.7)');e.addColorStop(.08,'rgba(0,0,0,0)');e.addColorStop(.92,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(60,30,10,.7)');g.fillStyle=e;g.fillRect(0,0,w,h);return;}
 const base={city:'#1c1d24',highway:'#24252c',port:'#2e3138',mountain:'#202127'}[kind]||'#222';noiseFill(g,w,h,base,.5,7000);
 if(kind==='port'){g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=128)g.fillRect(0,y,w,3);g.fillRect(w/2-1,0,2,h);line(.04,'#e8b400',6);line(.96,'#e8b400',6);line(.5,'#e8b400',5,true);return;}
 for(let i=0;i<10;i++){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(Math.random()*w,Math.random()*h,20+Math.random()*60,10+Math.random()*50);}
 line(.03,'#e8e8f0',5);line(.97,'#e8e8f0',5);
 if(kind==='highway'){line(.25,'#e8e8f0',4,true);line(.75,'#e8e8f0',4,true);line(.493,'#f2c200',4);line(.507,'#f2c200',4);}
 else{line(.49,'#f2c200',4);line(.51,'#f2c200',4);}},[0,1]);}
function wallTex(kind){return ctex(256,64,(g,w,h)=>{
 if(kind==='guard'){g.fillStyle='#1a1c22';g.fillRect(0,0,w,h);const gr=g.createLinearGradient(0,14,0,42);gr.addColorStop(0,'#c8ccd6');gr.addColorStop(.5,'#6d7280');gr.addColorStop(1,'#a5aab6');g.fillStyle=gr;g.fillRect(0,14,w,28);g.fillStyle='#3a3d46';for(let x=8;x<w;x+=64)g.fillRect(x,0,8,h);g.fillStyle='#ff3030';for(let x=36;x<w;x+=64)g.fillRect(x,24,6,8);return;}
 if(kind==='snow'){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#9fb8d6');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(120,150,200,.4)';for(let i=0;i<40;i++)g.fillRect(Math.random()*w,Math.random()*h,8,2);g.fillStyle='#2bd6ff';g.fillRect(0,4,w,3);return;}
 if(kind==='fence'){g.fillStyle='#2a1a10';g.fillRect(0,0,w,h);g.fillStyle='#6a4426';for(let y=8;y<h;y+=18)g.fillRect(0,y,w,9);g.fillStyle='#3a2414';for(let x=0;x<w;x+=42)g.fillRect(x,0,8,h);g.fillStyle='#ff8a30';g.fillRect(0,2,w,3);return;}
 if(kind==='jersey'){for(let x=-64;x<w;x+=32){g.fillStyle='#f2c200';g.beginPath();g.moveTo(x,0);g.lineTo(x+16,0);g.lineTo(x+48,h);g.lineTo(x+32,h);g.fill();g.fillStyle='#14141a';g.beginPath();g.moveTo(x+16,0);g.lineTo(x+32,0);g.lineTo(x+64,h);g.lineTo(x+48,h);g.fill();}return;}
 noiseFill(g,w,h,'#2c2c36',.4,1500);g.fillStyle='#ff2bd6';g.fillRect(0,6,w,4);g.fillStyle='#00e5ff';g.fillRect(0,h-12,w,3);},[1,0]);}
const WIN=ctex(256,256,(g,w,h)=>{g.fillStyle='#0c0d14';g.fillRect(0,0,w,h);const cols=['#ffd98a','#ffe9c0','#9fe8ff','#ff9de2','#fff4d6'];
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){const lit=Math.random()<.42;g.fillStyle=lit?cols[Math.random()*cols.length|0]:(Math.random()<.5?'#141a2a':'#1a1f30');g.fillRect(x*32+6,y*32+8,20,16);}
 g.fillStyle='#0c0d14';g.fillRect(0,0,4,4);},[1,1]);
const SIGNS=['HOTEL','24H','SUSHI','DISCO','NEON','CAFÉ','GARAGEM','TURBO'],SIGNC=['#ff2bd6','#00e5ff','#ffd400','#7c4dff','#ff3b3b','#39ff88','#ff8a00','#2b8bff'];
const SIGN=ctex(512,512,(g)=>{for(let i=0;i<8;i++){const cx=(i%2)*256,cy=Math.floor(i/2)*128;g.save();g.translate(cx+128,cy+64);g.font='900 52px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.strokeStyle=SIGNC[i];g.lineWidth=8;g.shadowColor=SIGNC[i];g.shadowBlur=24;g.strokeRect(-118,-54,236,108);g.fillStyle='#fff';g.shadowBlur=30;g.fillText(SIGNS[i],0,4);g.shadowBlur=0;g.fillStyle=SIGNC[i];g.globalAlpha=.6;g.fillText(SIGNS[i],0,4);g.restore();}});
function pbrMaps(wet){const N=256,h=new Float32Array(N*N);let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 for(let i=0;i<N*N;i++)h[i]=rnd();for(let k=0;k<3;k++){const o=h.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++)h[y*N+x]=(o[y*N+x]+o[y*N+(x+1)%N]+o[((y+1)%N)*N+x]+o[y*N+(x+N-1)%N]+o[((y+N-1)%N)*N+x])/5;}
 const mk=fn=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');const img=g.createImageData(N,N);
  for(let i=0;i<N*N;i++){const v=fn(i);img.data.set([v[0],v[1],v[2],255],i*4);}g.putImageData(img,0,0);
  const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;};
 const normal=mk(i=>{const x=i%N,y=(i/N)|0;const dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];
  const nx=-dx*3.2,ny=-dy*3.2,l=Math.hypot(nx,ny,1);return[(nx/l*.5+.5)*255,(ny/l*.5+.5)*255,(1/l*.5+.5)*255];});
 // desgaste: manchas lisas (molhado/poca) = roughness baixa; asfalto seco = alta
 const rough=mk(i=>{const v=h[i]<.42?lerp(215,28,wet):lerp(235,150,wet);return[v,v,v];});
 const ao=mk(i=>{const v=190+h[i]*65;return[v,v,v];});
 return{normal,rough,ao};}
function paveTex(){return ctex(256,256,(g,w,h)=>{noiseFill(g,w,h,'#4a4d63',.35,6000);
 g.strokeStyle='rgba(10,10,18,.85)';g.lineWidth=5;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.stroke();g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}
 g.strokeStyle='rgba(190,200,230,.16)';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64+4,0);g.lineTo(i*64+4,h);g.stroke();}
 for(let i=0;i<26;i++){g.fillStyle=`rgba(${120+Math.random()*80|0},${140+Math.random()*70|0},220,${.05+Math.random()*.1})`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,8+Math.random()*30,4+Math.random()*12,Math.random()*3,0,7);g.fill();}},[1,1]);}
const CHECK=ctex(128,32,(g,w,h)=>{for(let x=0;x<16;x++)for(let y=0;y<4;y++){g.fillStyle=(x+y)%2?'#111':'#f4f4f4';g.fillRect(x*8,y*8,8,8);}},[1,1]);

/* ---------- geometria mesclada com cor por vértice (1 draw call por grupo) ---------- */
const BOX=new T3.BoxGeometry(1,1,1),CYL=new T3.CylinderGeometry(1,1,1,14),CONE=new T3.ConeGeometry(1,1,7),DODE=new T3.DodecahedronGeometry(1,0),CYL6=new T3.CylinderGeometry(1,1,1,7),TOR=new T3.TorusGeometry(.72,.3,8,18),SPH=new T3.SphereGeometry(1,14,10);
const _m=new T3.Matrix4(),_q=new T3.Quaternion(),_e=new T3.Euler(),_v=new T3.Vector3(),_s=new T3.Vector3();
function M(x,y,z,ry=0,sx=1,sy=1,sz=1,rx=0,rz=0){_e.set(rx,ry,rz,'YXZ');_q.setFromEuler(_e);return _m.clone().compose(_v.set(x,y,z),_q,_s.set(sx,sy,sz));}
function Merger(){const P=[],N=[],Cc=[],U=[];let useUV=false;return{
 add(geo,mat,color,uvf){const g=(geo.index?geo.toNonIndexed():geo.clone());g.applyMatrix4(mat);const p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;const col=color==null?null:new T3.Color(color);const ca=g.attributes.color?g.attributes.color.array:null;
  for(let i=0;i<p.length/3;i++){P.push(p[i*3],p[i*3+1],p[i*3+2]);N.push(n[i*3],n[i*3+1],n[i*3+2]);if(col)Cc.push(col.r,col.g,col.b);else Cc.push(ca?ca[i*3]:1,ca?ca[i*3+1]:1,ca?ca[i*3+2]:1);if(uvf){useUV=true;const r=uvf(i,uv?uv[i*2]:0,uv?uv[i*2+1]:0);U.push(r[0],r[1]);}else U.push(0,0);}g.dispose();},
 build(){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(N,3));g.setAttribute('color',new T3.Float32BufferAttribute(Cc,3));if(useUV)g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.computeBoundingSphere();return g;},
 get count(){return P.length/3;}};}

/* ---------- carros originais: carroceria "lofted" (seções arredondadas, sem caixa) ---------- */
const SHAPES=[{L:4.4,W:1.9,H:.52,cl:1.7,ch:.46,cz:-.25,wing:2,wr:.36},{L:4.8,W:2.0,H:.62,cl:1.55,ch:.44,cz:-.55,wing:1,wr:.39,scoop:1},
 {L:4.55,W:2.02,H:.42,cl:1.45,ch:.4,cz:.05,wing:2,wr:.37,wedge:1},{L:3.9,W:1.85,H:.6,cl:1.95,ch:.54,cz:-.4,wing:1,wr:.34},
 {L:4.5,W:2.18,H:.52,cl:1.6,ch:.45,cz:-.25,wing:2,wr:.38,flare:1},{L:5.0,W:2.05,H:.72,cl:1.7,ch:.58,cz:.45,wing:0,wr:.43,bed:1},
 {L:4.7,W:2.02,H:.78,cl:2.5,ch:.62,cz:-.15,wing:0,wr:.44,suv:1},{L:4.95,W:1.95,H:.55,cl:2.0,ch:.48,cz:-.3,wing:1,wr:.37,sedan:1},
 {L:4.25,W:1.9,H:.46,cl:1.35,ch:.34,cz:-.45,wing:1,wr:.36,roadster:1},{L:2.15,W:.62,H:.5,cl:.8,ch:.5,cz:0,wing:0,wr:.34,moto:1}];
/* proporções reais por classe: altura do nariz/capô/cintura/traseira/teto, cabine, tumblehome */
const BODY=[
 {yb:.24,nose:.60,hood:.80,belt:.87,deck:.92,roof:1.30,tum:.84},            // tuner JDM
 {yb:.26,nose:.76,hood:.90,belt:.94,deck:.97,roof:1.33,tum:.86},            // muscle
 {yb:.20,nose:.46,hood:.64,belt:.78,deck:.85,roof:1.16,tum:.80},            // superesportivo
 {yb:.25,nose:.64,hood:.82,belt:.91,deck:.97,roof:1.43,tum:.87,hatch:1},    // hot hatch
 {yb:.23,nose:.58,hood:.78,belt:.86,deck:.91,roof:1.28,tum:.82},            // wide-body
 {yb:.34,nose:.84,hood:1.00,belt:1.06,deck:1.08,roof:1.72,tum:.90},         // pickup
 {yb:.34,nose:.88,hood:1.04,belt:1.13,deck:1.16,roof:1.74,tum:.91,suv:1},  // SUV
 {yb:.26,nose:.66,hood:.84,belt:.91,deck:.96,roof:1.40,tum:.86},            // sedã de luxo
 {yb:.23,nose:.54,hood:.72,belt:.81,deck:.87,roof:0,tum:.83},               // roadster
 {yb:.2,nose:.6,hood:.7,belt:.8,deck:.85,roof:1.2,tum:.85}];
const _wear=pbrMaps(.5);
const carMat=new T3.MeshPhysicalMaterial({vertexColors:true,metalness:.16,roughness:.38,roughnessMap:_wear.rough,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:2.2});
const emMat=new T3.MeshBasicMaterial({vertexColors:true,toneMapped:false});
/* spline Catmull-Rom 2D p/ perfil da seção; loft = anéis suaves ao longo do comprimento */
function spline2(keys,n){const out=[],K=[keys[0],...keys,keys[keys.length-1]];
 for(let i=1;i<K.length-2;i++)for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t,p0=K[i-1],p1=K[i],p2=K[i+1],p3=K[i+2];
  out.push([.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
            .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}
 out.push(keys[keys.length-1]);return out;}
function ringPts(hw,yb,yt,tum,crown,lite){const h=Math.max(.05,yt-yb);
 const half=spline2([[0,yb],[.55*hw,yb],[.88*hw,yb+h*.05],[hw,yb+h*.24],[hw,yb+h*.55],[.985*hw,yb+h*.8],[(tum+.07)*hw,yt-h*.04],[.64*hw,yt+crown*.72],[0,yt+crown]],lite?2:3);
 const pts=half.map(p=>[Math.max(0,p[0]),Math.max(yb-.01,p[1])]);
 for(let i=pts.length-2;i>=1;i--)pts.push([-pts[i][0],pts[i][1]]);return pts;}
function loftGeo(secs){ /* secs: [{z,pts:[[x,y],...]}] mesmo nº de pontos */
 const n=secs[0].pts.length,pos=[],idx=[];
 secs.forEach(s=>s.pts.forEach(p=>pos.push(p[0],p[1],s.z)));
 for(let i=0;i<secs.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=(i+1)*n+j,d=(i+1)*n+(j+1)%n;idx.push(a,c,b,b,c,d);}
 const cap=(si,flip)=>{const s=secs[si];let cx=0,cy=0;s.pts.forEach(p=>{cx+=p[0];cy+=p[1];});cx/=n;cy/=n;
  const ci=pos.length/3;pos.push(cx,cy,s.z);for(let j=0;j<n;j++){const a=si*n+j,b=si*n+(j+1)%n;if(flip)idx.push(ci,b,a);else idx.push(ci,a,b);}};
 cap(0,true);cap(secs.length-1,false);
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));
 g.setIndex(idx);g.computeVertexNormals();return g;}
function loftFromKeys(keys,lite){ /* keys: [z,hw,yb,yt,tum,crown] -> seções interpoladas suaves */
 const secs=[],per=lite?2:3;
 for(let i=0;i<keys.length-1;i++)for(let j=0;j<per;j++){const t=j/per,s=t*t*(3-2*t),a=keys[i],b=keys[i+1];
  const v=k=>a[k]+(b[k]-a[k])*s;secs.push({z:v(0),pts:ringPts(v(1),v(2),v(3),v(4),v(5),lite)});}
 const L=keys[keys.length-1];secs.push({z:L[0],pts:ringPts(L[1],L[2],L[3],L[4],L[5],lite)});
 return loftGeo(secs);}
function limb(m,x1,y1,z1,x2,y2,z2,r,col){const d=new T3.Vector3(x2-x1,y2-y1,z2-z1),len=d.length();
 const q=new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize());
 const mat=new T3.Matrix4().compose(new T3.Vector3((x1+x2)/2,(y1+y2)/2,(z1+z2)/2),q,new T3.Vector3(r,len,r));
 m.add(CYL,mat,col);}
const _torCache={};const torGeo=(R,t,arc)=>{const k=R.toFixed(3)+','+t.toFixed(3)+','+(arc||0);
 return _torCache[k]||(_torCache[k]=new T3.TorusGeometry(R,t,10,26,arc||Math.PI*2));};
function addWheel(m,x,z,wr,RIM,lite,flare){const TI=0x0a0a0b,CB=0x14151b,CH=0xf2f4fa,sx=Math.sign(x)||1;
 m.add(CYL,M(x,wr,z,0,wr*1.04,.05,wr*1.04,0,Math.PI/2),0x050506);              // fundo da caixa de roda
 m.add(torGeo(wr*1.1,.05,Math.PI),M(x+sx*.1,wr,z,Math.PI/2,1,1,1),flare?CB:0x1c1d24); // arco do para-lama
 m.add(torGeo(wr*.79,wr*.23),M(x,wr,z,Math.PI/2,1,1,1),TI);                    // pneu
 m.add(CYL,M(x,wr,z,0,wr*.84,lite?.2:.26,wr*.84,0,Math.PI/2),0x101114);        // lateral do pneu
 m.add(CYL,M(x+sx*.06,wr,z,0,wr*.44,.07,wr*.44,0,Math.PI/2),0x9aa0ae);         // disco de freio
 m.add(SPH,M(x+sx*.1,wr+wr*.3,z+wr*.3,0,.045,wr*.2,.09),0xff2030);             // pinça
 m.add(CYL,M(x+sx*.08,wr,z,0,wr*.6,.16,wr*.6,0,Math.PI/2),0x23252e);           // barril do aro
 m.add(torGeo(wr*.6,.028),M(x+sx*.16,wr,z,Math.PI/2,1,1,1),CH);                // lábio cromado do aro
 const spokes=lite?5:5;
 for(let k=0;k<spokes;k++){const a=k/spokes*Math.PI*2+.3;
  m.add(BOX,M(x+sx*.15,wr+Math.sin(a)*wr*.3,z+Math.cos(a)*wr*.3,0,.055,wr*.66,.1,Math.PI/2-a),RIM);} // raios
 m.add(CYL,M(x+sx*.17,wr,z,0,wr*.17,.07,wr*.17,0,Math.PI/2),CH);}             // cubo
/* carroceria completa (jogador/bots e, com lite=1, trânsito civil) */
function addCarBody(m,o){const {L,W,wr,bp,cz,cl,paint:P,lite}=o,hw=W/2,hl=L/2;
 const D=0x0b0c12,GL=0x10203a,CB=0x14151b,CH=0xf2f4fa,RIM=o.rim;
 const wz=hl-.85;
 /* monobloco lofted: nariz baixo e afunilado, capô inclinado, cintura, ancas sobre as rodas, traseira curta */
 const bk=[[-hl-.03,hw*.8,bp.yb+.12,bp.deck-.1,bp.tum,.03],
  [-hl+.16,hw*.95,bp.yb+.03,bp.deck,bp.tum,.035],
  [-wz,hw,bp.yb,bp.belt+.035,bp.tum,.04],
  [cz-cl*.3,hw*.975,bp.yb,bp.belt,bp.tum,.04],
  [0,hw*.955,bp.yb,bp.belt-.015,bp.tum,.035],
  [wz*.55,hw*.97,bp.yb,bp.hood+.05,bp.tum,.04],
  [wz,hw,bp.yb,bp.hood+.045,bp.tum,.04],
  [hl-.42,hw*.945,bp.yb+.02,bp.hood-.05,bp.tum,.03],
  [hl-.1,hw*.875,bp.yb+.09,bp.nose+.11,bp.tum,.025],
  [hl+.07,hw*.68,bp.yb+.17,bp.nose,bp.tum,.02]];
 m.add(loftFromKeys(bk,lite),M(0,0,0),P);
 m.add(SPH,M(0,bp.yb+.02,0,0,hw*.92,.09,hl*.86),D);                              // assoalho escuro
 for(const sx of [-1,1]){
  m.add(CYL,M(sx*(hw-.04),bp.yb+.05,0,0,.075,L*.46,.075,Math.PI/2),CB);        // saia lateral arredondada
  m.add(CYL,M(sx*(hw+.005),bp.belt-.03,cz+.1,0,.016,cl*.95,.016,Math.PI/2),o.chrome?CH:CB); // friso da cintura
  if(!lite){m.add(BOX,M(sx*(hw+.002),bp.belt-.3,cz+cl*.42,0,.014,.44,.02),CB); // linha da porta
   m.add(BOX,M(sx*(hw+.002),bp.belt-.3,cz-cl*.52,0,.014,.44,.02),CB);
   m.add(CYL,M(sx*(hw+.01),bp.belt-.13,cz-cl*.28,0,.02,.24,.02,Math.PI/2),CB);} // maçaneta
  /* espelho: haste + carcaça arredondada + vidro */
  limb(m,sx*hw*.9,bp.belt+.1,cz+cl*.52,sx*(hw+.1),bp.belt+.2,cz+cl*.52,.025,CB);
  m.add(SPH,M(sx*(hw+.15),bp.belt+.22,cz+cl*.52,0,.1,.075,.17),P);
  m.add(SPH,M(sx*(hw+.15),bp.belt+.22,cz+cl*.52-.13,0,.085,.06,.05),GL);
 }
 /* frente: grade, faróis-lente, entradas de ar, splitter */
 const gw=o.bigGrille?.34:.26;
 m.add(SPH,M(0,bp.nose-.03,hl-.07,0,hw*gw*2,.14,.09),D);
 for(const dy of[-.05,.04])m.add(CYL,M(0,bp.nose-.03+dy,hl+.07,0,.02,hw*gw*1.7,.02,0,Math.PI/2),CH);
 m.add(SPH,M(0,bp.nose+.1,hl+.05,0,.07,.05,.04),CH);                            // emblema
 for(const sx of [-1,1]){
  m.add(SPH,M(sx*hw*.68,bp.hood-.11,hl-.22,sx*-.38,.27,.085,.14),D);             // carcaça do farol
  m.add(SPH,M(sx*hw*.7,bp.yb+.16,hl-.14,sx*-.3,.26,.11,.11),D);                  // entrada de ar
 }
 if(o.splitter)m.add(SPH,M(0,.15,hl-.02,0,hw*.96,.04,.3),CB);
 m.add(SPH,M(0,bp.yb+.18,hl+.06,0,.24,.08,.03),0xe8e8f0);                       // placa dianteira
 m.add(SPH,M(0,(bp.deck+bp.yb)/2+.02,-hl+.03,0,hw*.84,(bp.deck-bp.yb)*.48,.14),P);
 /* traseira: difusor, escapamentos, placa */
 m.add(SPH,M(0,bp.yb+.08,-hl+.02,0,hw*.8,.13,.18),CB);
 if(!lite)for(let k=-2;k<=2;k++)m.add(BOX,M(k*hw*.3,bp.yb+.06,-hl-.1,0,.04,.2,.3,-.25),CB);
 m.add(SPH,M(0,bp.deck-.34,-hl-.06,0,.17,.055,.025),0xe8e8f0);
 const ex=o.centerExhaust?[-.16,.16]:[-.36,.36];
 for(const exx of ex){m.add(CYL,M(exx,.24,-hl-.08,0,.075,.24,.075,Math.PI/2),CH);
  m.add(CYL,M(exx,.24,-hl-.19,0,.055,.05,.055,Math.PI/2),0x050505);}
 /* cabine de vidro lofted + teto pintado + colunas */
 if(bp.roof>0){
  const steep=bp.hatch||bp.suv,rb=cz-cl/2-(steep?.3:.44),fb=cz+cl/2+.5;
  const ck=[[rb,hw*.79,bp.belt-.09,bp.belt+.02,.9,.01],
   [cz-cl/2-(steep?.12:.3),hw*.75,bp.belt-.09,bp.roof-.14,.88,.02],
   [cz-cl*.34,hw*.71,bp.belt-.09,bp.roof-.015,.86,.03],
   [cz+cl*.3,hw*.71,bp.belt-.09,bp.roof-.03,.86,.03],
   [cz+cl/2+.34,hw*.76,bp.belt-.09,bp.belt+(bp.roof-bp.belt)*.42,.88,.015],
   [fb,hw*.82,bp.belt-.09,bp.belt+.02,.9,.01]];
  m.add(loftFromKeys(ck,lite),M(0,0,0),GL);
  m.add(SPH,M(0,bp.roof+.005,cz-.02,0,hw*.73,.11,cl*.42),P);                    // teto curvo pintado
  for(const sx of [-1,1]){
   limb(m,sx*hw*.8,bp.belt,fb-.1,sx*hw*.7,bp.roof-.06,cz+cl*.34,.028,P);       // coluna A
   limb(m,sx*hw*.78,bp.belt,rb+.08,sx*hw*.7,bp.roof-.06,cz-cl*.36,.04,P);      // coluna C
   if(!lite)m.add(BOX,M(sx*hw*.745,(bp.belt+bp.roof)/2,cz-.05,0,.03,bp.roof-bp.belt-.04,.07),CB); // coluna B
  }
  if(o.roofScoop)m.add(SPH,M(0,bp.roof+.05,cz+.1,0,.14,.045,.22),CB);
  if(bp.suv)for(const sx of [-1,1])m.add(CYL,M(sx*hw*.55,bp.roof+.09,cz,0,.03,cl*.85,.03,Math.PI/2),CB); // rack
 }else{ /* roadster: cockpit aberto, bancos, para-brisa */
  m.add(SPH,M(0,bp.belt-.04,cz-.1,0,hw*.72,.14,cl*.62),CB);
  for(const sx of [-1,1]){m.add(SPH,M(sx*hw*.36,bp.belt+.08,cz-.28,0,.26,.3,.14),0x23242e);
   m.add(SPH,M(sx*hw*.36,bp.belt+.34,cz-.44,0,.16,.14,.11),0x23242e);}
  m.add(SPH,M(0,bp.belt+.24,cz+cl*.52,0,hw*.74,.3,.07,-.5),GL);
  for(const sx of [-1,1])m.add(SPH,M(sx*hw*.5,bp.belt+.1,-hl+.42,0,.2,.12,.3),P); // corcovas atrás dos bancos
 }
 if(o.scoop){m.add(SPH,M(0,bp.hood+.07,hl-1.2,0,.34,.13,.52),P);
  m.add(SPH,M(0,bp.hood+.08,hl-.72,0,.26,.09,.1),0x050505);}
 if(o.bed){const bz=-hl+L*.21;
  m.add(SPH,M(0,bp.deck-.16,bz,0,hw*.82,.1,L*.2),CB);                           // fundo da caçamba
  for(const sx of [-1,1]){m.add(SPH,M(sx*hw*.9,bp.deck+.02,bz,0,.09,.22,L*.21),P);
   m.add(CYL,M(sx*hw*.9,bp.deck+.22,bz,0,.045,L*.42,.045,Math.PI/2),CB);}      // borda da caçamba
  m.add(SPH,M(0,bp.deck+.02,-hl+.06,0,hw*.9,.22,.08),P);}                       // tampa traseira
 if(o.stripes&&!lite)for(const sx of [-.15,.15]){
  m.add(SPH,M(sx,bp.hood+.045,hl-.85,0,.11,.025,.85,.06),CB);
  if(bp.roof>0)m.add(SPH,M(sx,bp.roof+.06,cz-.02,0,.11,.025,cl*.36),CB);
  m.add(SPH,M(sx,bp.deck+.045,-hl+.55,0,.11,.025,.55,-.05),CB);}
 /* aerofólio GT curvo / ducktail */
 if(o.wing===2){for(const sx of [-1,1]){limb(m,sx*hw*.55,bp.deck,-hl+.34,sx*hw*.55,bp.deck+.36,-hl+.26,.03,CB);
   m.add(SPH,M(sx*(hw+.01),bp.deck+.4,-hl+.26,0,.018,.07,.15),CB);}
  m.add(SPH,M(0,bp.deck+.42,-hl+.26,0,hw*.92,.024,.16,-.12),CB);}
 else if(o.wing===1)m.add(SPH,M(0,bp.deck+.03,-hl+.2,0,hw*.88,.045,.17,-.16),P);
 for(const sx of [-1,1])for(const sz of [-1,1])
  addWheel(m,sx*(hw-.04+(o.flare?.05:0)),sz*wz,wr,RIM,lite,o.flare);
 return {wz};}
function motoGeo(hex,opt){const m=Merger(),P=hex,D=0x0b0c12,CB=0x14151b,TI=0x0a0a0a,CH=0xf2f4fa;
 const RIM=[0xd6dae6,0xe8c66a,0x00e5ff,0x1a1a22][(opt&&opt.wheels)||0];
 for(const sz of [-1,1]){const z=sz*.78;
  m.add(torGeo(.26,.085),M(0,.34,z,Math.PI/2,1,1,1),TI);
  m.add(CYL,M(0,.34,z,0,.2,.07,.2,0,Math.PI/2),0x23252e);
  for(let k=0;k<5;k++){const a=k/5*Math.PI*2;
   m.add(BOX,M(0,.34+Math.sin(a)*.13,z+Math.cos(a)*.13,0,.04,.3,.05,Math.PI/2-a),RIM);}
  m.add(CYL,M(0,.34,z,0,.06,.1,.06,0,Math.PI/2),CH);}
 m.add(SPH,M(0,.52,-.05,0,.17,.26,.55),CB);                                     // motor/quadro
 m.add(SPH,M(0,.8,.18,0,.23,.2,.48),P);                                         // tanque curvo
 m.add(SPH,M(0,.88,-.42,0,.16,.09,.4,.14),CB);                                  // banco
 m.add(SPH,M(0,1.0,-.8,0,.13,.08,.3,.4),P);                                     // rabeta levantada
 m.add(SPH,M(0,.78,.66,0,.2,.34,.42,-.42),P);                                   // carenagem frontal curva
 m.add(SPH,M(0,1.04,.58,0,.17,.24,.05,-.55),0x9fd8ff);                          // bolha
 for(const sx of [-1,1]){limb(m,sx*.09,.34,.78,sx*.09,1.0,.5,.032,CH);          // garfo
  limb(m,sx*.05,1.02,.48,sx*.34,1.04,.42,.025,CB);                              // guidão
  m.add(SPH,M(sx*.4,1.16,.42,0,.09,.06,.03),CB);                                // espelho
  limb(m,sx*.12,.5,-.1,sx*.1,.34,-.78,.04,CB);}                                 // balança
 m.add(CYL,M(.18,.4,-.55,0,.065,.6,.065,Math.PI/2-.16),CH);                     // escapamento
 /* piloto com formas arredondadas */
 m.add(SPH,M(0,1.16,-.14,0,.22,.34,.26,.6),0x1c1e28);                           // torso inclinado
 m.add(SPH,M(0,1.5,.16,0,.19,.2,.2),P);                                         // capacete
 m.add(SPH,M(0,1.48,.3,0,.16,.09,.08),0x0a1424);                                // viseira
 for(const sx of [-1,1]){limb(m,sx*.24,1.32,.02,sx*.32,1.04,.42,.055,0x1c1e28); // braço
  limb(m,sx*.18,.98,-.34,sx*.26,.68,-.05,.075,0x23242e);                        // coxa
  limb(m,sx*.26,.68,-.05,sx*.22,.42,-.3,.06,0x14151b);}                         // canela/bota
 return m.build();}
function carGeo(mi,hex,opt){opt=opt||{};const s=SHAPES[mi];if(s.moto)return motoGeo(hex,opt);
 const m=Merger(),bp=BODY[mi];
 const wing=opt.wing==null?s.wing:[s.wing,2,1,0][opt.wing];
 addCarBody(m,{L:s.L,W:s.W,wr:s.wr,bp,cz:s.cz,cl:s.cl,paint:hex,lite:0,
  rim:[0xd6dae6,0xe8c66a,0x00e5ff,0x3a3d48][opt.wheels||0],wing,
  scoop:!!s.scoop,bed:!!s.bed,flare:!!s.flare,chrome:!!(s.sedan||s.suv),
  bigGrille:!!(s.sedan||s.suv||s.bed||mi===1),splitter:mi===0||mi===2||mi===4||mi===8,
  stripes:mi===0||mi===4||mi===8,roofScoop:mi===0||mi===4,centerExhaust:mi===2});
 return m.build();}
function carEm(mi){const s=SHAPES[mi],m=Merger(),bp=BODY[mi],hl=s.L/2,hw=s.W/2;
 if(s.moto){m.add(SPH,M(0,.86,.92,0,.15,.09,.05),0xfff3d6);m.add(SPH,M(0,.98,-.95,0,.12,.05,.04),0xff1030);
  for(const sx of [-1,1])m.add(SPH,M(sx*.22,.78,.88,0,.05,.04,.04),0xff8a00);return m.build();}
 for(const sx of [-1,1]){
  m.add(SPH,M(sx*hw*.68,bp.hood-.1,hl-.13,sx*-.38,.24,.055,.1),0xfff3d6);      // lente do farol
  m.add(SPH,M(sx*hw*.68,bp.hood-.015,hl-.08,sx*-.38,.28,.02,.1),0x9fe8ff);     // DRL
  m.add(SPH,M(sx*hw*.7,bp.yb+.17,hl+.03,sx*-.3,.16,.05,.06),0xffc27a);         // neblina
  m.add(SPH,M(sx*hw*.62,bp.deck-.16,-hl-.04,0,.3,.07,.05),0xff1030);           // lanterna
  m.add(SPH,M(sx*(hw+.01),bp.belt-.18,hl-.75,0,.02,.035,.14),0xff8a00);}       // seta lateral
 m.add(CYL,M(0,bp.deck-.16,-hl-.05,0,.035,hw*1.15,.035,0,Math.PI/2),0xff1030); // barra de luz traseira
 return m.build();}
const geoCache={};const carGeoC=(mi,ci,tune)=>{const k=mi+':'+ci+':'+(tune?tune.paint+','+tune.wheels+','+tune.wing:'');return geoCache[k]||(geoCache[k]=carGeo(mi,tune&&tune.paint===1?'#ffffff':C.COLORS[ci],tune));};const emCache={};const carEmC=mi=>emCache[mi]||(emCache[mi]=carEm(mi));
const PLANE=new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2);

const DECAL_TEX=[null,
 ctex(512,160,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<7;i++){const y=30+i*16,len=180+((i*67)%260);
  const gr=g.createLinearGradient(0,0,len,0);gr.addColorStop(0,'rgba(255,60,0,.95)');gr.addColorStop(.6,'rgba(255,150,0,.9)');gr.addColorStop(1,'rgba(255,220,0,0)');
  g.fillStyle=gr;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(len*.55,y-16-(i%3)*7,len,y+3);g.quadraticCurveTo(len*.55,y+13,0,y+15);g.closePath();g.fill();}}),
 ctex(512,160,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(255,230,0,.95)';g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=3;
  for(const ox of [40,210,380]){g.beginPath();g.moveTo(ox+70,8);g.lineTo(ox+18,88);g.lineTo(ox+52,88);g.lineTo(ox+6,152);g.lineTo(ox+104,66);g.lineTo(ox+64,66);g.lineTo(ox+112,8);g.closePath();g.fill();g.stroke();}}),
 ctex(512,160,(g,w,h)=>{g.clearRect(0,0,w,h);const cols=['#00e5ff','#ff2bd6','#ffd400'];
  cols.forEach((c,i)=>{g.fillStyle=c;g.save();g.translate(0,34+i*38);g.transform(1,0,-.45,1,0,0);g.fillRect(60,0,430,20);g.restore();});})];
DECAL_TEX.forEach(t=>{if(t)t.userData.own=1;});
const GLOW_COLS=[null,'#ff2bd6','#00e5ff','#39ff88','#ffd400','#7c4dff'];
const chamMats=new Set();
function makeCar(mi,ci,me,tune){tune=C.cleanTune(tune);const s=SHAPES[mi],g=new T3.Group();g.rotation.order='YXZ';
 let bodyMat=carMat;
 if(tune.paint===1){bodyMat=carMat.clone();bodyMat.iridescence=1;bodyMat.iridescenceIOR=1.6;bodyMat.metalness=.55;bodyMat.roughness=.22;chamMats.add(bodyMat);}
 const body=new T3.Mesh(carGeoC(mi,ci,tune),bodyMat);body.castShadow=true;g.add(body);g.add(new T3.Mesh(carEmC(mi),emMat));
 if(tune.decal&&DECAL_TEX[tune.decal]&&!s.moto){const dm=new T3.MeshBasicMaterial({map:DECAL_TEX[tune.decal],transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
  for(const sx of [-1,1]){const dp=new T3.Mesh(new T3.PlaneGeometry(s.L*.72,s.H*.95),dm);
   dp.position.set(sx*(s.W/2+.035),.3+s.H*.48,-.1);dp.rotation.y=sx>0?Math.PI/2:-Math.PI/2;if(sx<0)dp.scale.x=-1;dp.renderOrder=2;g.add(dp);}}
 const blob=new T3.Mesh(PLANE,new T3.MeshBasicMaterial({map:SOFT,color:0x000000,transparent:true,opacity:.55,depthWrite:false}));blob.scale.set(s.moto?1.1:s.W*2.1,1,s.L*1.25);blob.position.y=.045;g.add(blob);
 const neon=new T3.Color(tune.glow?GLOW_COLS[tune.glow]:(ci===9||ci===7?'#00e5ff':C.COLORS[ci]));
 const glow=new T3.Mesh(PLANE,new T3.MeshBasicMaterial({map:GLOW,color:neon,transparent:true,opacity:.95,blending:T3.AdditiveBlending,depthWrite:false,toneMapped:false}));glow.scale.set(s.moto?1.3:s.W*2.4,1,s.L*1.5);glow.position.y=.06;g.add(glow);
 const beam=new T3.Mesh(PLANE,new T3.MeshBasicMaterial({map:GLOW,color:0xfff0c8,transparent:true,opacity:me?.55:.3,blending:T3.AdditiveBlending,depthWrite:false}));beam.scale.set(s.moto?5:9,1,24);beam.position.set(0,.07,s.L/2+11);g.add(beam);
 const tail=new T3.Mesh(PLANE,new T3.MeshBasicMaterial({map:GLOW,color:0xff1030,transparent:true,opacity:.5,blending:T3.AdditiveBlending,depthWrite:false}));tail.scale.set(3,1,3);tail.position.set(0,.07,-s.L/2-1);g.add(tail);
 const fl=[];const fm=new T3.MeshBasicMaterial({color:0x66b3ff,transparent:true,opacity:.9,blending:T3.AdditiveBlending,depthWrite:false,toneMapped:false});
 for(const sx of [-.32,.32]){const f=new T3.Mesh(CONE,fm);f.rotation.x=-Math.PI/2;f.scale.set(.13,.9,.13);f.position.set(sx,.42,-s.L/2-.6);f.visible=false;g.add(f);fl.push(f);}
 g.userData={s,fl,tail,glow};return g;}
function disposeTree(o){o.traverse(x=>{if(x.geometry&&!x.userData.keep&&x.geometry!==PLANE&&x.geometry!==CONE&&!Object.values(geoCache).includes(x.geometry)&&!Object.values(emCache).includes(x.geometry))x.geometry.dispose();if(x.material&&x.material!==carMat&&x.material!==emMat){(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>{if(m.map&&m.map.userData&&m.map.userData.own)m.map.dispose();m.dispose();});}});}

/* ======================= PARTÍCULAS ======================= */
let PK=1;const pk=()=>Q?Q.particles:1;
class Particles{constructor(max,additive){this.max=max;this.n=0;const g=new T3.BufferGeometry();this.p=new Float32Array(max*3);this.c=new Float32Array(max*3);this.sz=new Float32Array(max);this.a=new Float32Array(max);
 this.v=new Float32Array(max*3);this.life=new Float32Array(max);this.age=new Float32Array(max);this.grow=new Float32Array(max);this.a0=new Float32Array(max);this.drag=new Float32Array(max);this.grav=new Float32Array(max);
 g.setAttribute('position',new T3.BufferAttribute(this.p,3).setUsage(T3.DynamicDrawUsage));g.setAttribute('color',new T3.BufferAttribute(this.c,3).setUsage(T3.DynamicDrawUsage));g.setAttribute('size',new T3.BufferAttribute(this.sz,1).setUsage(T3.DynamicDrawUsage));g.setAttribute('alpha',new T3.BufferAttribute(this.a,1).setUsage(T3.DynamicDrawUsage));
 this.mat=new T3.ShaderMaterial({uniforms:{map:{value:SOFT},uK:{value:500}},transparent:true,depthWrite:false,blending:additive?T3.AdditiveBlending:T3.NormalBlending,
  vertexShader:'attribute float size;attribute float alpha;attribute vec3 color;varying vec3 vC;varying float vA;uniform float uK;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(256.,size*uK/max(.5,-mv.z));gl_Position=projectionMatrix*mv;vC=color;vA=alpha;}',
  fragmentShader:'uniform sampler2D map;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC,t.a*vA);}'});
 this.pts=new T3.Points(g,this.mat);this.pts.frustumCulled=false;this.g=g;scene.add(this.pts);}
 spawn(x,y,z,vx,vy,vz,life,size,grow,r,gg,b,a,drag=1,grav=0){if(this.n>=this.max||Math.random()>pk())return;const i=this.n++;this.p.set([x,y,z],i*3);this.v.set([vx,vy,vz],i*3);this.c.set([r,gg,b],i*3);this.life[i]=life;this.age[i]=0;this.sz[i]=size;this.grow[i]=grow;this.a0[i]=a;this.a[i]=a;this.drag[i]=drag;this.grav[i]=grav;}
 update(dt){for(let i=0;i<this.n;i++){this.age[i]+=dt;if(this.age[i]>=this.life[i]){const j=--this.n;if(i!==j){for(let k=0;k<3;k++){this.p[i*3+k]=this.p[j*3+k];this.v[i*3+k]=this.v[j*3+k];this.c[i*3+k]=this.c[j*3+k];}
   this.life[i]=this.life[j];this.age[i]=this.age[j];this.sz[i]=this.sz[j];this.grow[i]=this.grow[j];this.a0[i]=this.a0[j];this.drag[i]=this.drag[j];this.grav[i]=this.grav[j];}i--;continue;}
  const d=Math.exp(-this.drag[i]*dt);this.v[i*3]*=d;this.v[i*3+1]=this.v[i*3+1]*d-this.grav[i]*dt;this.v[i*3+2]*=d;this.p[i*3]+=this.v[i*3]*dt;this.p[i*3+1]+=this.v[i*3+1]*dt;this.p[i*3+2]+=this.v[i*3+2]*dt;
  this.sz[i]+=this.grow[i]*dt;const f=this.age[i]/this.life[i];this.a[i]=this.a0[i]*(1-f)*(f<.1?f*10:1);}
  this.g.setDrawRange(0,this.n);for(const k of ['position','color','size','alpha'])this.g.attributes[k].needsUpdate=true;
  this.mat.uniforms.uK.value=renderer.domElement.height*.5/Math.tan(camera.fov*Math.PI/360);}}
const smoke=new Particles(700,false),sparks=new Particles(600,true);

/* ======================= TEMAS E MUNDO ======================= */
const TH={
 cidade:{sky:[0x02010a,0x2a0a52,0xa0187a],fog:0x2a1244,fogD:.0016,ground:0x2c2e3e,hills:0,road:'city',wet:1,weather:'rain',lamp:0xffc27a,hemi:[0x8a6aff,0x1a0a20,1.25],moon:0xb0a0ff,wall:'concrete',every:30},
 centro:{sky:[0x02010a,0x2a0a52,0xa0187a],fog:0x220a38,fogD:.0032,ground:0x232534,hills:6,road:'city',wet:1,weather:'rain',lamp:0xffc27a,hemi:[0x8a6aff,0x1a0a20,1.25],moon:0xb0a0ff,wall:'concrete',every:30},
 rodovia:{sky:[0x01030c,0x0b1d4a,0x5a3a7a],fog:0x101634,fogD:.0026,ground:0x0b130e,hills:40,road:'highway',wet:.25,weather:null,lamp:0xffa040,hemi:[0x5a7aff,0x0a1008,1.0],moon:0xd0d8ff,wall:'guard',every:40},
 gelo:{sky:[0x020a14,0x06283c,0x0f6a6a],fog:0x0e2434,fogD:.0038,ground:0xb8d0e6,hills:30,road:'ice',wet:.9,weather:'snow',lamp:0xbfe8ff,hemi:[0x7ad8ff,0x203040,1.2],moon:0xe0f4ff,wall:'snow',every:55,aurora:1},
 terra:{sky:[0x0c0412,0x401236,0xd0602a],fog:0x3a1a1e,fogD:.0042,ground:0x5e3018,hills:48,road:'dirt',wet:0,weather:'dust',lamp:0xff8a30,hemi:[0xff9a6a,0x2a1008,1.0],moon:0xffd0a0,wall:'fence',every:50},
 porto:{sky:[0x02070c,0x0a2a34,0x1e5a60],fog:0x10262c,fogD:.007,ground:0x16191e,hills:0,road:'port',wet:.75,weather:'rain',lamp:0xd8f0ff,hemi:[0x5ad0ff,0x101418,1.0],moon:0xc0f0ff,wall:'jersey',every:34},
 serra:{sky:[0x01020a,0x0a1a44,0x2a4a86],fog:0x0c162c,fogD:.0048,ground:0x0d1c12,hills:75,road:'mountain',wet:.2,weather:null,lamp:0xffd08a,hemi:[0x6a8aff,0x08100a,1.0],moon:0xe8eeff,wall:'guard',every:48}};
let world=null;
function skyMat(th){return new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,fog:false,uniforms:{c0:{value:new T3.Color(th.sky[0])},c1:{value:new T3.Color(th.sky[1])},c2:{value:new T3.Color(th.sky[2])},t:{value:0},au:{value:th.aurora?1:0}},
 vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 c0,c1,c2;uniform float t,au;varying vec3 vD;void main(){float h=vD.y;vec3 c=mix(c2,c1,smoothstep(0.,.28,h));c=mix(c,c0,smoothstep(.28,.9,h));if(h<0.)c=c2*.6;'+
 'if(au>0.){float a=atan(vD.z,vD.x);float b=sin(a*5.+t*.15+sin(a*3.-t*.1)*2.)*.5+.5;float band=smoothstep(.12,.3,h)*smoothstep(.62,.32,h);c+=vec3(.1,.9,.6)*b*band*.55+vec3(.5,.2,.8)*(1.-b)*band*.25;}gl_FragColor=vec4(c,1.);}'});}
function buildWorld(mapId){
 if(world&&world.id===mapId)return world;
 if(mapId==='cidade')return buildCity();if(world){scene.remove(world.grp);disposeTree(world.grp);if(world.env)world.env.dispose();}
 const T=C.buildTrack(mapId),th=TH[mapId],grp=new T3.Group();scene.add(grp);const R=C.rng(mapId.charCodeAt(0)*131+7);
 scene.fog=new T3.FogExp2(th.fog,th.fogD);scene.background=new T3.Color(th.fog);
 grp.add(new T3.HemisphereLight(th.hemi[0],th.hemi[1],th.hemi[2]));const moonL=new T3.DirectionalLight(th.moon,1.15);moonL.position.set(-120,180,-80);
 if(Q.shadow){moonL.castShadow=true;moonL.shadow.mapSize.set(Q.shadow,Q.shadow);moonL.shadow.camera.left=-70;moonL.shadow.camera.right=70;moonL.shadow.camera.top=70;moonL.shadow.camera.bottom=-70;moonL.shadow.camera.near=20;moonL.shadow.camera.far=460;moonL.shadow.bias=-.0004;moonL.shadow.normalBias=.03;moonL.shadow.radius=5;}
 grp.add(moonL);grp.add(moonL.target);const fillL=new T3.DirectionalLight(0xff9ad8,.55);fillL.position.set(140,60,120);grp.add(fillL);const fillL2=new T3.DirectionalLight(0x7ad8ff,.4);fillL2.position.set(60,40,-160);grp.add(fillL2);
 const sky=new T3.Mesh(new T3.SphereGeometry(2400,32,16),skyMat(th));grp.add(sky);
 {const n=1400,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,h=.08+Math.random()*.92,r=2200;p.set([Math.cos(a)*r*Math.sqrt(1-h*h),h*r,Math.sin(a)*r*Math.sqrt(1-h*h)],i*3);}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(p,3));const st=new T3.Points(g,new T3.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.8}));sky.add(st);}
 const moon=new T3.Sprite(new T3.SpriteMaterial({map:GLOW,color:th.moon,fog:false,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}));moon.scale.set(260,260,1);moon.position.set(-900,900,-1200);sky.add(moon);
 const moonD=new T3.Sprite(new T3.SpriteMaterial({map:SOFT,color:0xffffff,fog:false,transparent:true}));moonD.scale.set(70,70,1);moonD.position.copy(moon.position);sky.add(moonD);
 // reflexos: mapa de ambiente com o céu + blocos neon
 const es=new T3.Scene();es.add(new T3.Mesh(new T3.SphereGeometry(50,16,8),skyMat(th)));
 const neonCols=th.weather==='dust'?[0xff8a30,0xffd0a0]:[0xff2bd6,0x00e5ff,0xffd400,0x7c4dff,th.lamp];for(let i=0;i<18;i++){const b=new T3.Mesh(new T3.BoxGeometry(4+Math.random()*8,2+Math.random()*10,1),new T3.MeshBasicMaterial({color:neonCols[i%neonCols.length]}));const a=i/18*Math.PI*2;b.position.set(Math.cos(a)*40,2+Math.random()*12,Math.sin(a)*40);b.lookAt(0,b.position.y,0);es.add(b);}
 const env=pmrem.fromScene(es,.04);scene.environment=env.texture;es.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
 // grade espacial para medir distância à pista
 const cell=40,hash=new Map();for(let i=0;i<T.n;i++){const k=Math.floor(T.x[i]/cell)+','+Math.floor(T.z[i]/cell);if(!hash.has(k))hash.set(k,[]);hash.get(k).push(i);}
 const clear=(x,z,lim)=>{const cx=Math.floor(x/cell),cz=Math.floor(z/cell),r=Math.ceil(lim/cell);let b=1e9;for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){const l=hash.get((cx+a)+','+(cz+c));if(l)for(const i of l){const d=(T.x[i]-x)**2+(T.z[i]-z)**2;if(d<b)b=d;}}return Math.sqrt(b);};
 // terreno acompanhando a altura da pista
 {const [x0,x1,z0,z1]=T.box,pad=650,W=x1-x0+pad*2,D=z1-z0+pad*2,seg=isTouch?80:110;const g=new T3.PlaneGeometry(W,D,seg,seg).rotateX(-Math.PI/2);g.translate((x0+x1)/2,0,(z0+z1)/2);
  const p=g.attributes.position.array,cols=new Float32Array(p.length);const gc=new T3.Color(th.ground);
  for(let i=0;i<p.length;i+=3){const x=p[i],z=p[i+2];let b=1e18,bi=0;for(let j=0;j<T.n;j+=3){const d=(T.x[j]-x)**2+(T.z[j]-z)**2;if(d<b){b=d;bi=j;}}const d=Math.sqrt(b);
   const f=clamp((d-T.wall-18)/140,0,1);const hill=(Math.sin(x*.011)*Math.cos(z*.013)+Math.sin(x*.004+z*.006)*1.4+.6)*th.hills;p[i+1]=T.y[bi]-.45+f*f*hill-(d<T.wall+4?0:0);
   const k=.75+Math.random()*.3;cols[i]=gc.r*k;cols[i+1]=gc.g*k;cols[i+2]=gc.b*k;}
  g.setAttribute('color',new T3.BufferAttribute(cols,3));g.computeVertexNormals();
  const gm=new T3.Mesh(g,new T3.MeshStandardMaterial({vertexColors:true,roughness:mapId==='gelo'?.35:.95,metalness:mapId==='gelo'?.25:0,envMapIntensity:mapId==='gelo'?.8:.2}));grp.add(gm);}
 // fitas ao longo da pista
 function ribbon(la,lb,ya,yb,vLen,mat,uvA=0,uvB=1){const n=T.n,P=new Float32Array((n+1)*6),U=new Float32Array((n+1)*4),I=[];
  for(let i=0;i<=n;i++){const k=i%n;const ax=T.x[k]+T.tz[k]*la,az=T.z[k]-T.tx[k]*la,bx=T.x[k]+T.tz[k]*lb,bz=T.z[k]-T.tx[k]*lb;P.set([ax,T.y[k]+ya,az,bx,T.y[k]+yb,bz],i*6);const v=i*T.sp/vLen;U.set([uvA,v,uvB,v],i*4);
   if(i<n){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(P,3));g.setAttribute('uv',new T3.BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  if(g.attributes.normal.array[1]<0&&ya===yb){I.reverse();g.setIndex(I);g.computeVertexNormals();}const m=new T3.Mesh(g,mat);grp.add(m);return m;}
 const rt=roadTex(th.road);rt.userData.own=1;const rp=pbrMaps(th.wet);
 const roadMesh=ribbon(T.half,-T.half,.03,.03,24,new T3.MeshPhysicalMaterial({map:rt,normalMap:rp.normal,normalScale:new T3.Vector2(.6,.6),roughnessMap:rp.rough,aoMap:rp.ao,roughness:1,metalness:th.wet?.25*th.wet:0,clearcoat:th.wet*.8,clearcoatRoughness:.18,envMapIntensity:.4+th.wet*2.5}));
 roadMesh.receiveShadow=true;
 // pocas instanciadas no asfalto molhado (reflexo do ceu/neon via IBL + clearcoat; sem planar reflection)
 if(th.wet>.15&&Q.puddles){const pm=new T3.MeshPhysicalMaterial({color:0x8fb8d8,roughness:.04,metalness:0,transparent:true,opacity:.64,alphaMap:GLOW,normalMap:rp.normal,normalScale:new T3.Vector2(.25,.25),clearcoat:1,envMapIntensity:3.1,depthWrite:false});
  const inst=new T3.InstancedMesh(new T3.CircleGeometry(1,20),pm,Q.puddles);const m4=new T3.Matrix4(),e4=new T3.Euler(),q4=new T3.Quaternion(),v4=new T3.Vector3(),sc4=new T3.Vector3();
  for(let i=0;i<Q.puddles;i++){const pp=C.at(T,R()*T.L,(R()*2-1)*(T.half-1.6));e4.set(-Math.PI/2,0,pp.h);q4.setFromEuler(e4);
   m4.compose(v4.set(pp.x,pp.y+.055,pp.z),q4,sc4.set(1+R()*2.4,1.6+R()*3.6,1));inst.setMatrixAt(i,m4);}
  inst.renderOrder=2;grp.add(inst);}
 const shCol={city:0x2a2a34,highway:0x1c1e1a,ice:0xdce8f4,dirt:0x6a3a1e,port:0x24272e,mountain:0x1a2216}[th.road];
 const shM=new T3.MeshStandardMaterial({color:shCol,roughness:.9});const curb=mapId==='centro'?.18:.02;
 ribbon(T.wall+.3,T.half,curb,curb,10,shM);ribbon(-T.half,-T.wall-.3,curb,curb,10,shM);
 if(curb>.05){const cm=new T3.MeshStandardMaterial({color:0x8a8a96,roughness:.7});ribbon(T.half,T.half,.02,curb,10,cm).material.side=T3.DoubleSide;ribbon(-T.half,-T.half,.02,curb,10,cm).material.side=T3.DoubleSide;}
 const wt=wallTex(th.wall);wt.userData.own=1;wt.repeat.set(1,1);
 const wm=new T3.MeshStandardMaterial({map:wt,emissiveMap:wt,emissive:0xffffff,emissiveIntensity:th.wall==='snow'?.18:.45,roughness:.6,side:T3.DoubleSide});
 for(const sd of [1,-1]){const n=T.n,P=new Float32Array((n+1)*6),U=new Float32Array((n+1)*4),I=[];for(let i=0;i<=n;i++){const k=i%n,l=sd*T.wall,x=T.x[k]+T.tz[k]*l,z=T.z[k]-T.tx[k]*l;P.set([x,T.y[k]-.3,z,x,T.y[k]+1.1,z],i*6);const v=i*T.sp/8;U.set([v,0,v,1],i*4);if(i<n){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(P,3));g.setAttribute('uv',new T3.BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();grp.add(new T3.Mesh(g,wm));}
 if(mapId==='centro'||mapId==='porto'){const edge=(lat,col)=>{const mm=new T3.MeshBasicMaterial({color:col,toneMapped:false,side:T3.DoubleSide,transparent:true,opacity:.85});
   ribbon(lat+.1,lat-.1,.09,.09,10,mm);};edge(T.half-.25,0xff2bd6);edge(-(T.half-.25),0x00e5ff);}
 // largada/chegada
 {const p=C.at(T,0,0);const ln=new T3.Mesh(new T3.PlaneGeometry(T.width,3).rotateX(-Math.PI/2),new T3.MeshStandardMaterial({map:CHECK,roughness:.6}));ln.material.map.repeat.set(T.width/4,1);ln.position.set(p.x,p.y+.05,p.z);ln.rotation.y=p.h;grp.add(ln);
  const gate=makeGate(T,0xffffff,true);gate.position.set(p.x,p.y,p.z);gate.rotation.y=p.h;grp.add(gate);}
 const next=makeGate(T,0x00e5ff,false);grp.add(next);
 const guides=[]; // sem setas amarelas (pedido do Joao 31/12): marcador e so a fumaca
 // cenário por tema
 const em=Merger(),lit=Merger(),bld=Merger(),sig=Merger(),pools=Merger(),lampPts=[];
 const darkMetal=0x22242c;
 // postes de luz + poças de luz no asfalto
 for(let s=10,side=1;s<T.L;s+=th.every,side=-side){const lw=side*(T.wall+.6);const p=C.at(T,s,lw),q=C.at(T,s,side*(T.wall-2.2));if(clear(q.x,q.z,20)<T.wall-3)continue;
  lit.add(CYL,M(p.x,p.y+4,p.z,0,.12,8,.12),darkMetal);lit.add(BOX,M((p.x+q.x)/2,p.y+8,(p.z+q.z)/2,Math.atan2(q.x-p.x,q.z-p.z),.14,.14,2.9),darkMetal);
  em.add(BOX,M(q.x,p.y+7.9,q.z,p.h,.9,.12,.5),th.lamp);lampPts.push([q.x,p.y+7.9,q.z]);const pl=C.at(T,s,side*(T.half-2.5));pools.add(PLANE,M(pl.x,pl.y+.06,pl.z,pl.h,14,1,16),th.lamp);}
 const signAt=(x,y,z,ry,w,h,idx)=>{const u0=(idx%2)*.5,v0=1-(Math.floor(idx/2)+1)*.25;sig.add(new T3.PlaneGeometry(1,1),M(x,y,z,ry,w,h,1),0xffffff,(i,u,v)=>[u0+u*.5,v0+v*.25]);};
 const bldAt=(x,y,z,ry,w,h,d,tint)=>{bld.add(BOX,M(x,y+h/2,z,ry,w,h,d),tint,(i,u,v)=>{const f=Math.floor(i/6);if(f===2||f===3)return[.003,.997];const fw=(f<2)?d:w;return[u*fw/32,v*h/32];});};
 const tree=(x,y,z,s,snow)=>{lit.add(CYL6,M(x,y+s*1.2,z,0,.25*s,2.4*s,.25*s),0x3a2616);for(let k=0;k<3;k++)lit.add(CONE,M(x,y+s*(2.6+k*1.6),z,R()*6,(2.2-k*.55)*s,2.6*s,(2.2-k*.55)*s),k===2&&snow?0xe8f2ff:(snow?0x1f3a34:0x10301c));if(snow)lit.add(CONE,M(x,y+s*6.3,z,0,.55*s,.8*s,.55*s),0xffffff);};
 const scatter=(count,dmin,dmax,fn)=>{for(let i=0;i<count;i++){const s=R()*T.L,sd=R()<.5?1:-1,l=sd*(T.wall+dmin+R()*(dmax-dmin));const p=C.at(T,s,l);const c=clear(p.x,p.z,dmin+T.wall+10);if(c<T.wall+dmin*.8)continue;fn(p,sd,s,c);}};
 if(mapId==='centro'){const tints=[0x2a2638,0x1f2a38,0x382a30,0x23232b,0x30283a];
  for(let s=0;s<T.L;s+=22)for(const sd of [1,-1]){if(R()<.1)continue;const w=12+R()*18,d=12+R()*16,h=16+R()*R()*110,gap=3+R()*5;const l=sd*(T.wall+gap+d/2);const p=C.at(T,s,l);if(clear(p.x,p.z,60)<T.wall+gap+Math.max(w,d)*.5-1)continue;
   bldAt(p.x,p.y-.5,p.z,p.h,w,h,d,tints[R()*5|0]);em.add(BOX,M(p.x,p.y+h+.3,p.z,0,.5,.5,.5),0xff2030);if(R()<.82){const nc=SIGNC[R()*8|0];const fx2=C.at(T,s,sd*(T.wall+gap-.15));em.add(BOX,M(fx2.x,fx2.y+h*.42,fx2.z,p.h,.28,h*.8,.28),nc);const sh=Math.min(h-3,6+R()*18);const fx=C.at(T,s,sd*(T.wall+gap-.25));signAt(fx.x,fx.y+sh,fx.z,p.h+(sd>0?-Math.PI/2:Math.PI/2),6+R()*3,3,R()*8|0);
    const rf=C.at(T,s,sd*(T.half-2));pools.add(PLANE,M(rf.x,rf.y+.07,rf.z,rf.h,3.5,1,12),SIGNC[R()*8|0]);}}
  for(let s=0;s<T.L;s+=40)for(const sd of [1,-1]){const w=20+R()*25,d=20+R()*25,h=40+R()*150;const p=C.at(T,s,sd*(T.wall+40+R()*40));if(clear(p.x,p.z,90)<T.wall+30)continue;bldAt(p.x,p.y-.5,p.z,p.h,w,h,d,tints[R()*5|0]);}
  // semáforos nas esquinas
  for(let i=0;i<T.n;i+=1){if(Math.abs(T.k[i])<.035)continue;let pk=true;for(let j=-6;j<=6;j++)if(Math.abs(T.k[(i+j+T.n)%T.n])>Math.abs(T.k[i]))pk=false;if(!pk)continue;const sd=T.k[i]>0?-1:1;const p=C.at(T,T.cum[i],sd*(T.wall-.2));
   lit.add(CYL,M(p.x,p.y+2.6,p.z,0,.1,5.2,.1),darkMetal);lit.add(BOX,M(p.x,p.y+5.4,p.z,p.h,.45,1.3,.4),0x111216);em.add(BOX,M(p.x,p.y+5.8,p.z,p.h,.24,.24,.46),0xff2030);em.add(BOX,M(p.x,p.y+5.0,p.z,p.h,.24,.24,.46),0x30ff80);}}
 if(mapId==='rodovia'){for(let i=0;i<160;i++){const a=R()*Math.PI*2,r=1150+R()*500,w=20+R()*40,h=40+R()*R()*260;bldAt(Math.cos(a)*r,-2,Math.sin(a)*r,a,w,h,w,[0x1d2236,0x262035,0x1a2430][i%3]);}
  scatter(260,8,180,p=>tree(p.x,p.y-.4,p.z,.8+R()*.8,false));
  for(let s=50;s<T.L;s+=260){const sd=(s/260|0)%2?1:-1;const p=C.at(T,s,sd*(T.wall+7));lit.add(CYL,M(p.x,p.y+5,p.z,0,.35,10,.35),darkMetal);signAt(p.x,p.y+13,p.z,p.h+Math.PI,16,8,R()*8|0);signAt(p.x,p.y+13,p.z,p.h,16,8,R()*8|0);}}
 if(mapId==='gelo'){scatter(520,4,200,(p)=>tree(p.x,p.y-.4,p.z,.9+R()*1.1,true));scatter(90,2,30,p=>lit.add(DODE,M(p.x,p.y,p.z,R()*6,1.5+R()*3,.8+R()*1.5,1.5+R()*3),0xf4f8ff));
  for(let s=0;s<T.L;s+=6)for(const sd of [1,-1]){const p=C.at(T,s,sd*(T.wall+1.4));lit.add(DODE,M(p.x,p.y-.2,p.z,R()*6,1.6,1.1+R()*.5,1.6),0xf4f8ff);}}
 if(mapId==='terra'){for(let s=0;s<T.L;s+=5)for(const sd of [1,-1]){if(R()<.35)continue;const p=C.at(T,s,sd*(T.wall+1.5+R()*3));lit.add(DODE,M(p.x,p.y,p.z,R()*6,1+R()*2.2,.8+R()*2,1+R()*2.2),[0x7a3a1c,0x5a2a14,0x8a4a24][R()*3|0]);}
  scatter(220,6,160,p=>{const h=2+R()*3;lit.add(BOX,M(p.x,p.y+h/2,p.z,0,.6,h,.6),0x2f5a2a);if(R()<.7){lit.add(BOX,M(p.x+.7,p.y+h*.6,p.z,0,.8,.4,.4),0x2f5a2a);lit.add(BOX,M(p.x+1,p.y+h*.75,p.z,0,.4,1.2,.4),0x2f5a2a);}});
  for(let i=0;i<40;i++){const a=R()*Math.PI*2,r=700+R()*600,w=80+R()*180,h=50+R()*130;lit.add(CYL6,M(Math.cos(a)*r,h/2-5,Math.sin(a)*r,R()*3,w,h,w*.8),[0x7a3420,0x8a4428,0x5e2a1a][i%3]);}}
 if(mapId==='porto'){const cc=[0xb02a2a,0x2a5ab0,0x2a8a5a,0xd0761a,0x1a8a9a,0x6a6a72,0x8a2a6a];
  for(let s=0;s<T.L;s+=7)for(const sd of [1,-1]){if(R()<.3)continue;const p=C.at(T,s,sd*(T.wall+2+R()*4));if(clear(p.x,p.z,30)<T.wall+1.5)continue;const st=1+(R()*3|0);for(let k=0;k<st;k++)lit.add(BOX,M(p.x,p.y+1.3+k*2.6,p.z,p.h+(R()<.5?0:Math.PI/2),2.5,2.55,6.1),cc[R()*cc.length|0]);}
  for(let i=0;i<14;i++){const s=R()*T.L,sd=R()<.5?1:-1;const p=C.at(T,s,sd*(T.wall+30+R()*30));if(clear(p.x,p.z,60)<T.wall+20)continue;for(const o of [-6,6])lit.add(BOX,M(p.x+o,p.y+20,p.z,0,1.2,40,1.2),0xd0a020);lit.add(BOX,M(p.x,p.y+40,p.z,p.h,1.5,1.5,60),0xd0a020);em.add(BOX,M(p.x,p.y+41,p.z,0,.8,.8,.8),0xff2020);}}
 if(mapId==='serra'){scatter(700,3,220,p=>tree(p.x,p.y-.4,p.z,1+R()*1.2,false));}
 if(mapId!=='centro'&&mapId!=='porto')scatter(80,20,260,p=>bldAt(p.x,p.y-1,p.z,R()*6,8+R()*6,5+R()*5,8+R()*6,0x2a2430));
 const add=(m,mat)=>{if(m.count){const o=new T3.Mesh(m.build(),mat);grp.add(o);return o;}};
 {const o=add(lit,new T3.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.05}));if(o){o.castShadow=Q.name==='alta';o.receiveShadow=true;}}
 add(em,new T3.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 const wb=WIN;{const o=add(bld,new T3.MeshStandardMaterial({vertexColors:true,map:wb,emissiveMap:wb,emissive:0xffffff,emissiveIntensity:1.25,roughness:.8,metalness:.2}));if(o){o.castShadow=Q.name==='alta';o.receiveShadow=true;}}
 add(sig,new T3.MeshBasicMaterial({map:SIGN,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,toneMapped:false}));
 add(pools,new T3.MeshBasicMaterial({map:GLOW,vertexColors:true,transparent:true,opacity:.32+th.wet*.38,blending:T3.AdditiveBlending,depthWrite:false}));
 // halos emissivos dos postes + cones de luz (volumetrica aproximada, sem ray marching)
 if(Q.halos&&lampPts.length){const hp=new Float32Array(lampPts.length*3);lampPts.forEach((a,i)=>hp.set(a,i*3));
  const hg=new T3.BufferGeometry();hg.setAttribute('position',new T3.BufferAttribute(hp,3));
  const halos=new T3.Points(hg,new T3.PointsMaterial({map:GLOW,color:th.lamp,size:7,transparent:true,opacity:.5,blending:T3.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
  halos.frustumCulled=false;grp.add(halos);}
 if(Q.cones&&lampPts.length){const coneMat=new T3.MeshBasicMaterial({map:GLOW,color:th.lamp,transparent:true,opacity:.07,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide});
  const cones=new T3.InstancedMesh(new T3.ConeGeometry(3.4,7.8,12,1,true),coneMat,lampPts.length);const m4=new T3.Matrix4();
  lampPts.forEach((a,i)=>{m4.makeTranslation(a[0],a[1]-3.9,a[2]);cones.setMatrixAt(i,m4);});cones.renderOrder=3;grp.add(cones);}
 const traffic=makeTrafficMeshes(T,grp);
 // clima (GPU)
 let wx=null;if(th.weather){const n=Math.round((th.weather==='rain'?1800:1400)*Q.weather);const rain=th.weather==='rain';
  const g=new T3.BufferGeometry();const p=new Float32Array(n*(rain?6:3)),e=new Float32Array(n*(rain?2:1));for(let i=0;i<n;i++){const x=(Math.random()-.5)*120,y=Math.random()*40,z=(Math.random()-.5)*120;if(rain){p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1;}else p.set([x,y,z],i*3);}
  g.setAttribute('position',new T3.BufferAttribute(p,3));g.setAttribute('aE',new T3.BufferAttribute(e,1));
  const col={rain:'vec4(.75,.8,1.,.32)',snow:'vec4(1.,1.,1.,.9)',dust:'vec4(1.,.7,.45,.35)'}[th.weather];const fall={rain:'30.',snow:'2.2',dust:'.6'}[th.weather];
  const mat=new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uC:{value:new T3.Vector3()},uK:{value:400},map:{value:SOFT}},
   vertexShader:`uniform float uT,uK;uniform vec3 uC;attribute float aE;varying float vF;void main(){vec3 p=position;float t=uT;
    p.y=mod(p.y-t*${fall},40.)-10.+uC.y;p.x+=sin(t*.7+position.z)*${th.weather==='rain'?'0.':'1.5'}+t*${th.weather==='dust'?'4.':'0.'};
    p.x=mod(p.x-uC.x+60.,120.)-60.+uC.x;p.z=mod(p.z-uC.z+60.,120.)-60.+uC.z;p.y+=aE*1.1;p.x+=aE*.12;vec4 mv=viewMatrix*vec4(p,1.);vF=clamp(1.-length(mv.xyz)/60.,0.,1.);
    gl_PointSize=${th.weather==='snow'?'.16':'.3'}*uK/max(1.,-mv.z);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:rain?`varying float vF;void main(){gl_FragColor=${col}*vec4(1.,1.,1.,vF);}`:`uniform sampler2D map;varying float vF;void main(){vec4 c=${col};gl_FragColor=vec4(c.rgb,c.a*vF*texture2D(map,gl_PointCoord).a);}`});
  wx=rain?new T3.LineSegments(g,mat):new T3.Points(g,mat);wx.frustumCulled=false;grp.add(wx);}
 world={id:mapId,T,th,grp,sky,next,traffic,wx,env,clear,moonL,
  setGate(along,fin){const p=C.at(T,along,0);next.position.set(p.x,p.y,p.z);next.rotation.y=p.h;next.userData.fin.visible=!!fin;next.userData.cp.visible=true;next.visible=true;
   // direcao da curva apos o checkpoint: k<0 vira pra direita, k>0 pra esquerda, reto aponta pra cima/frente
   let ks=0;const i0=Math.floor(C.mod(along,T.L)/T.sp);for(let q=0;q<16;q++)ks+=T.k[(i0+q)%T.n];ks/=16;
   const rot=ks<-.004?0:ks>.004?Math.PI:Math.PI/2;
   next.userData.chev.forEach(cv=>cv.rotation.z=rot);
   if(next.userData.arrow)next.userData.arrow.userData.inner.rotation.z=rot;
   guides.forEach((pair,gi)=>{pair.forEach((cv,si)=>{const gp=C.at(T,along-20-gi*20,(si?1:-1)*(T.half+1.1));cv.position.set(gp.x,gp.y+1.5,gp.z);cv.userData.baseY=gp.y+1.5;cv.rotation.y=gp.h;cv.rotation.z=rot;cv.visible=true;});});},
  update(dt,t,rt){sky.position.copy(camera.position);sky.material.uniforms.t.value=t;
   if(moonL.castShadow){moonL.position.set(camera.position.x-90,camera.position.y+150,camera.position.z-60);moonL.target.position.copy(camera.position);}
   if(wx){wx.material.uniforms.uT.value=t;wx.material.uniforms.uC.value.copy(camera.position);wx.material.uniforms.uK.value=renderer.domElement.height*.5/Math.tan(camera.fov*Math.PI/360);}
   if(next.userData.smokeMat)next.userData.smokeMat.uniforms.uT.value=t;
   if(next.userData.arrow){const ar=next.userData.arrow;ar.position.y=ar.userData.baseY+Math.sin(t*2.2)*.35;ar.rotation.y=Math.sin(t*1.4)*.65;ar.rotation.x=Math.sin(t*1.1)*.12;}
   const pulse=.8+Math.sin(t*6)*.2;next.userData.cp.traverse(m=>{if(m.material&&m.userData.pulse)m.material.opacity=m.userData.pulse*pulse;});
   const allChev=[...next.userData.chev,...guides.flat()];allChev.forEach((cv,i)=>{const ph=t*6-i*.9;const sc=cv.userData.base*(1+Math.sin(ph)*.13);cv.scale.setScalar(sc);
    if(cv.userData.halo&&cv.userData.halo.material)cv.userData.halo.material.opacity=.4+Math.sin(ph)*.22;if(cv.userData.baseY!=null)cv.position.y=cv.userData.baseY+Math.sin(t*2.4+i)*.28;});
   guides.flat().forEach(cv=>cv.visible=next.visible);
   for(const o of traffic){const q=C.trafficAt(T,o.c,rt);o.g.position.set(q.x,q.y,q.z);o.g.rotation.y=q.h;o.x=q.x;o.z=q.z;o.tx=q.tx;o.tz=q.tz;}
}};
 return world;}


function makeTrafficMeshes(T,grp){
 const civ=['#c9ccd6','#2b2f3a','#7a1f24','#1f3f7a','#d8d8d8','#3a5a3a','#8a8a92','#5a4030','#28486a','#6a2a4a'];
 const TP={sedan:{bp:BODY[7],cz:-.3,cl:1.95,wr:.36},hatch:{bp:BODY[3],cz:-.4,cl:1.95,wr:.34},
  suv:{bp:BODY[6],cz:-.15,cl:2.4,wr:.44},pickup:{bp:BODY[5],cz:.55,cl:1.6,wr:.43},
  taxi:{bp:BODY[7],cz:-.3,cl:1.95,wr:.36},van:{bp:{yb:.32,nose:.8,hood:1.0,belt:1.12,deck:1.18,roof:1.86,tum:.92,suv:1},cz:-.35,cl:2.7,wr:.4}};
 return T.traffic.map(c=>{const g=new T3.Group();g.rotation.order='YXZ';const m=Merger(),e=Merger();
  const col=c.type==='taxi'?'#f2c200':civ[c.col%civ.length];const L=c.len;
  const W=c.type==='caminhao'||c.type==='onibus'?2.5:c.type==='moto'?.62:c.type==='suv'||c.type==='van'||c.type==='pickup'?2.0:1.88;
  const GL='#0d1626',CB='#14151b',CH='#d6dae6';
  if(c.type==='moto'){g.add(new T3.Mesh(motoGeo(col,{wheels:0}),carMat.clone()));
   e.add(SPH,M(0,.86,.92,0,.15,.09,.05),'#fff3d6');e.add(SPH,M(0,.98,-.95,0,.12,.05,.04),'#ff1030');}
  else if(c.type==='caminhao'){ /* cabine lofted arredondada na frente + baú com cantos suaves */
   const bp={yb:.4,nose:1.05,hood:1.5,belt:1.85,deck:1.9,roof:2.85,tum:.93,suv:1};
   const mc=Merger();
   addCarBody(mc,{L:4.6,W,wr:.48,bp,cz:.35,cl:1.7,paint:col,lite:1,rim:CH,wing:0,bigGrille:1,chrome:1});
   m.add(mc.build(),M(0,0,L/2-2.3),null);
   m.add(loftFromKeys([[-L/2,W*.46,.75,3.3,.97,.12],[-L/2+.6,W*.5,.7,3.42,.97,.12],[L/2-3.1,W*.5,.7,3.42,.97,.12],[L/2-2.7,W*.46,.75,3.3,.97,.12]],1),
    M(0,0,0),['#d8d8e0','#b03030','#2a60b0','#e0a020'][c.col%4]);
   for(const sx of [-1,1]){addWheel(m,sx*(W/2-.04),-(L/2-1.5),.48,CH,1,0);
    addWheel(m,sx*(W/2-.04),-(L/2-3.1),.48,CH,1,0);}
   e.add(SPH,M(0,.95,L/2+.02,0,.9,.14,.06),'#fff3d6');e.add(SPH,M(0,.9,-L/2-.02,0,.9,.13,.05),'#ff1030');}
  else if(c.type==='onibus'){ /* ônibus lofted: frente e teto arredondados, faixa de vidros */
   const bc=['#1f6a9a','#2a8a5a','#d8d8e0','#b02a2a'][c.col%4];
   m.add(loftFromKeys([[-L/2,W*.44,.5,2.9,.95,.22],[-L/2+.5,W*.5,.42,3.05,.95,.24],[0,W*.5,.42,3.08,.95,.24],
    [L/2-.6,W*.5,.42,3.0,.95,.24],[L/2,W*.42,.55,2.72,.94,.2]],1),M(0,0,0),bc);
   m.add(SPH,M(0,2.3,L/2-.12,0,W*.44,.55,.18),GL);
   for(const sx of [-1,1]){m.add(SPH,M(sx*(W/2+.005),2.35,-.3,0,.03,.42,L*.4),GL);
    m.add(CYL,M(sx*(W/2+.01),1.15,-.2,0,.03,L*.82,.03,Math.PI/2),CB);}
   for(const sx of [-1,1])for(const sz of [-1,1])addWheel(m,sx*(W/2-.04),sz*(L/2-1.9),.5,CH,1,0);
   e.add(SPH,M(0,.85,L/2+.02,0,.85,.14,.06),'#fff3d6');e.add(SPH,M(0,.95,-L/2-.02,0,.85,.14,.05),'#ff1030');}
  else{const tp=TP[c.type]||TP.sedan;
   addCarBody(m,{L,W,wr:tp.wr,bp:tp.bp,cz:tp.cz,cl:tp.cl,paint:col,lite:1,rim:CH,wing:0,
    bed:c.type==='pickup',chrome:c.type==='suv'||c.type==='taxi',bigGrille:c.type==='suv'||c.type==='pickup'});
   if(c.type==='taxi'){e.add(SPH,M(0,tp.bp.roof+.16,tp.cz,0,.3,.12,.17),'#fff0a0');
    for(const sx of [-1,1])m.add(CYL,M(sx*(W/2+.01),.62,0,0,.05,L*.68,.05,Math.PI/2),CB);}
   const hl=L/2,hw=W/2;
   for(const sx of [-1,1]){e.add(SPH,M(sx*hw*.68,tp.bp.hood-.1,hl-.05,sx*-.38,.26,.06,.12),'#fff3d6');
    e.add(SPH,M(sx*hw*.62,tp.bp.deck-.16,-hl-.04,0,.28,.07,.05),'#ff1030');}}
  if(c.type!=='moto')g.add(new T3.Mesh(m.build(),carMat.clone()));
  g.add(new T3.Mesh(e.build(),emMat));
  const b=new T3.Mesh(PLANE,new T3.MeshBasicMaterial({map:GLOW,color:0xfff0c8,transparent:true,opacity:.22,blending:T3.AdditiveBlending,depthWrite:false}));
  b.scale.set(c.type==='moto'?4:7,1,15);b.position.set(0,.07,L/2+7);g.add(b);
  const q0=C.trafficAt(T,c,0);g.position.set(q0.x,q0.y||0,q0.z);g.rotation.y=q0.h;
  grp.add(g);return {c,g,x:q0.x,z:q0.z,tx:q0.tx,tz:q0.tz,near:0,hitT:0,cool:0};});}

function buildCity(){
 if(world){scene.remove(world.grp);disposeTree(world.grp);if(world.env)world.env.dispose();}
 const T=C.buildTrack('cidade'),th=TH.cidade,grp=new T3.Group();scene.add(grp);const R=C.rng(4242);
 scene.fog=new T3.FogExp2(th.fog,th.fogD);scene.background=new T3.Color(th.fog);
 grp.add(new T3.HemisphereLight(th.hemi[0],th.hemi[1],th.hemi[2]));
 const moonL=new T3.DirectionalLight(th.moon,1.15);moonL.position.set(-120,180,-80);
 if(Q.shadow){moonL.castShadow=true;moonL.shadow.mapSize.set(Q.shadow,Q.shadow);moonL.shadow.camera.left=-70;moonL.shadow.camera.right=70;moonL.shadow.camera.top=70;moonL.shadow.camera.bottom=-70;moonL.shadow.camera.near=20;moonL.shadow.camera.far=460;moonL.shadow.bias=-.0004;moonL.shadow.normalBias=.03;moonL.shadow.radius=5;}
 grp.add(moonL);grp.add(moonL.target);const fillL=new T3.DirectionalLight(0xff9ad8,.55);fillL.position.set(140,60,120);grp.add(fillL);const fillL2=new T3.DirectionalLight(0x7ad8ff,.4);fillL2.position.set(60,40,-160);grp.add(fillL2);
 const sky=new T3.Mesh(new T3.SphereGeometry(2400,32,16),skyMat(th));grp.add(sky);
 {const n=1400,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,h=.08+Math.random()*.92,r=2200;p.set([Math.cos(a)*r*Math.sqrt(1-h*h),h*r,Math.sin(a)*r*Math.sqrt(1-h*h)],i*3);}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(p,3));sky.add(new T3.Points(g,new T3.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.8})));}
 const moon=new T3.Sprite(new T3.SpriteMaterial({map:GLOW,color:th.moon,fog:false,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}));moon.scale.set(260,260,1);moon.position.set(-900,900,-1200);sky.add(moon);
 const es=new T3.Scene();es.add(new T3.Mesh(new T3.SphereGeometry(50,16,8),skyMat(th)));
 const neonCols=[0xff2bd6,0x00e5ff,0xffd400,0x7c4dff,th.lamp];for(let i=0;i<18;i++){const b=new T3.Mesh(new T3.BoxGeometry(4+Math.random()*8,2+Math.random()*10,1),new T3.MeshBasicMaterial({color:neonCols[i%neonCols.length]}));const a=i/18*Math.PI*2;b.position.set(Math.cos(a)*40,2+Math.random()*12,Math.sin(a)*40);b.lookAt(0,b.position.y,0);es.add(b);}
 const env=pmrem.fromScene(es,.04);scene.environment=env.texture;es.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
 const A=C.CITY.avenues,B=C.CITY.bound;
 const em=Merger(),lit=Merger(),bld=Merger(),sig=Merger(),pools=Merger(),lampPts=[];
 // chao base (calcadas/quarteiroes): textura de pavimentacao clara, nunca vazio preto
 const pave=paveTex();pave.userData.own=1;pave.repeat.set(110,110);
 const ground=new T3.Mesh(new T3.PlaneGeometry(2800,2800).rotateX(-Math.PI/2),
  new T3.MeshStandardMaterial({map:pave,emissiveMap:pave,emissive:0x9aa2c8,emissiveIntensity:.5,roughness:.92,envMapIntensity:.35}));
 ground.position.y=-.08;ground.receiveShadow=true;grp.add(ground);
 // ruas: planos com textura de asfalto molhado
 const rt=roadTex('city');rt.userData.own=1;const rp=pbrMaps(1);
 const roadMat=new T3.MeshPhysicalMaterial({map:rt,normalMap:rp.normal,normalScale:new T3.Vector2(.6,.6),roughnessMap:rp.rough,aoMap:rp.ao,roughness:1,metalness:.25,clearcoat:.8,clearcoatRoughness:.18,envMapIntensity:.95});
 const half=v=>(v===0||Math.abs(v)===240)?15:11;
 for(const a of A){for(const rot of [0,1]){const len=1700,w=half(a)*2; // rua continua alem da barreira ate o skyline
   const g=new T3.PlaneGeometry(rot?len:w,rot?w:len).rotateX(-Math.PI/2);
   const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(rot?len/24:w/15),uv.getY(i)*(rot?w/15:len/24));
   const m=new T3.Mesh(g,roadMat);m.position.set(rot?0:a,.02,rot?a:0);m.receiveShadow=true;grp.add(m);}}
 // meio-fio + faixas centrais + faixas de pedestre
 for(const a of A){const hw=half(a);
  for(const sd of [-1,1]){lit.add(BOX,M(a+sd*(hw+.4),.09,0,0,.8,.18,1700),0x6a6e86);lit.add(BOX,M(0,.09,a+sd*(hw+.4),0,1700,.18,.8),0x6a6e86);
   // calcada larga e clara dos dois lados (segmentos entre cruzamentos + anel externo)
   const segs=[[-424,A[0]-half(A[0])]];for(let i=0;i<A.length-1;i++)segs.push([A[i]+half(A[i]),A[i+1]-half(A[i+1])]);segs.push([A[A.length-1]+half(A[A.length-1]),424]);
   for(const [d0,d1] of segs){const dc=(d0+d1)/2,dl=d1-d0;if(dl<4)continue;
    lit.add(BOX,M(a+sd*(hw+2.1),.07,dc,0,3.4,.14,dl),0x5c6078);lit.add(BOX,M(dc,.07,a+sd*(hw+2.1),0,dl,.14,3.4),0x5c6078);
    em.add(BOX,M(a+sd*(hw+3.75),.16,dc,0,.14,.05,dl),sd>0?0xff2bd6:0x00e5ff);em.add(BOX,M(dc,.16,a+sd*(hw+3.75),0,dl,.05,.14),sd>0?0x00e5ff:0xff2bd6);}}
  for(let d=-820;d<820;d+=14){if(Math.abs(d)<B&&A.some(o=>Math.abs(d-o)<half(o)+3))continue;
   em.add(BOX,M(a,.05,d,0,.28,.02,5),0xffd98a);em.add(BOX,M(d,.05,a,0,5,.02,.28),0xffd98a);}}
 for(const ax of A)for(const az of A){for(let k=-3;k<=3;k++){lit.add(BOX,M(ax+k*2.6,.045,az-half(az)-2.2,0,1.4,.02,3.4),0xd8d8e0);lit.add(BOX,M(ax+k*2.6,.045,az+half(az)+2.2,0,1.4,.02,3.4),0xd8d8e0);}}
 // lotes especiais (laje clara sob cada quarteirao)
 for(const lot of T.lots){lit.add(BOX,M(lot.cx,.035,lot.cz,0,lot.w+7,.07,lot.d+7),(lot.i+lot.j)%2?0x4c4f6e:0x565a7c);} 
 for(const lot of T.lots){
  if(lot.kind==='terreno'){lit.add(BOX,M(lot.cx,.06,lot.cz,0,lot.w,.12,lot.d),0x14301c);
   for(let i=0;i<14;i++){const x=lot.x0+6+R()*(lot.w-12),z=lot.z0+6+R()*(lot.d-12),sc=.8+R()*.7;
    lit.add(CYL6,M(x,sc*1.2,z,0,.25*sc,2.4*sc,.25*sc),0x3a2616);for(let k=0;k<3;k++)lit.add(CONE,M(x,sc*(2.6+k*1.6),z,R()*6,(2.2-k*.55)*sc,2.6*sc,(2.2-k*.55)*sc),0x10301c);}}
  else if(lot.kind==='estacionamento'){lit.add(BOX,M(lot.cx,.04,lot.cz,0,lot.w,.08,lot.d),0x1c1c24);
   for(let i=0;i<8;i++)for(let j=0;j<3;j++)em.add(BOX,M(lot.x0+8+i*(lot.w-16)/7,.09,lot.z0+10+j*(lot.d-20)/2,0,.18,.02,5),0x9fe8ff);}
  else if(lot.kind==='conteineres'){lit.add(BOX,M(lot.cx,.04,lot.cz,0,lot.w,.08,lot.d),0x1a1d22);}
  else if(lot.kind==='beco'){lit.add(BOX,M(lot.cx,.04,lot.cz,0,10,.08,lot.d),0x22222c);}}
 // predios / conteineres / vidro
 const tints=[0x2a2638,0x1f2a38,0x382a30,0x23232b,0x30283a],cc=[0xb02a2a,0x2a5ab0,0x2a8a5a,0xd0761a,0x1a8a9a,0x6a6a72,0x8a2a6a];
 const signAt=(x,y,z,ry,w,h,idx)=>{const u0=(idx%2)*.5,v0=1-(Math.floor(idx/2)+1)*.25;sig.add(new T3.PlaneGeometry(1,1),M(x,y,z,ry,w,h,1),0xffffff,(i,u,v)=>[u0+u*.5,v0+v*.25]);};
 for(const b of T.buildings){
  if(b.container!=null){lit.add(BOX,M(b.x,b.h/2,b.z,b.rot?Math.PI/2:0,b.w,b.h,b.d),cc[b.container]);continue;}
  if(b.glass){const gm=new T3.Mesh(new T3.BoxGeometry(b.w,b.h,b.d),new T3.MeshPhysicalMaterial({color:0x7fd8ff,transparent:true,opacity:.22,roughness:.08,metalness:.1,clearcoat:1,envMapIntensity:2.4,side:T3.DoubleSide,depthWrite:false}));
   gm.position.set(b.x,b.h/2,b.z);gm.renderOrder=3;grp.add(gm);
   for(let k=0;k<=6;k++){const fx=b.x-b.w/2+k*b.w/6;lit.add(BOX,M(fx,b.h/2,b.z-b.d/2,0,.35,b.h,.35),0x2a3a4a);lit.add(BOX,M(fx,b.h/2,b.z+b.d/2,0,.35,b.h,.35),0x2a3a4a);}
   em.add(BOX,M(b.x,b.h+.4,b.z,0,b.w,.5,.5),0x00e5ff);continue;}
  bld.add(BOX,M(b.x,b.h/2-.5,b.z,0,b.w,b.h,b.d),tints[b.tint],(i,u,v)=>{const f=Math.floor(i/6);if(f===2||f===3)return[.003,.997];const fw=(f<2)?b.d:b.w;return[u*fw/32,v*b.h/32];});
  em.add(BOX,M(b.x,b.h+.3,b.z,0,.5,.5,.5),0xff2030);
  em.add(BOX,M(b.x-b.w/2-.15,b.h*.42,b.z,0,.28,b.h*.8,.28),SIGNC[b.neon]);
  if(b.sign>=0)signAt(b.x-b.w/2-.3,Math.min(b.h-3,8+R()*14),b.z,-Math.PI/2,7+R()*3,3.2,b.sign);}
 // anel externo (entre a ultima avenida e a barreira): pracas, arvores, postes e letreiros
 for(const sd of [-1,1])for(let d=-400;d<=400;d+=40){
  for(const [px,pz] of [[sd*398,d],[d,sd*398]]){
   lit.add(BOX,M(px,.05,pz,0,34,.1,34),((d/40|0)+(sd>0?1:0))%2?0x4a6a58:0x5a5e7e);
   if(R()<.8){const sc=.9+R()*.7;lit.add(CYL6,M(px-8+R()*16,sc*1.2,pz-8+R()*16,0,.25*sc,2.4*sc,.25*sc),0x3a2616);
    for(let k=0;k<3;k++)lit.add(CONE,M(px-8,sc*(2.6+k*1.6),pz,0,(2.2-k*.55)*sc,2.6*sc,(2.2-k*.55)*sc),0x14402a);}
   if(R()<.55)signAt(px+(sd<0?6:-6)*(Math.abs(px)>Math.abs(pz)?1:0),7+R()*8,pz+(Math.abs(pz)>=Math.abs(px)?(sd<0?6:-6):0),Math.abs(px)>Math.abs(pz)?(sd<0?-Math.PI/2:Math.PI/2):(sd<0?0:Math.PI),8,3.4,R()*8|0);}}
 // barreira do limite do mundo: mureta com faixa neon + setas nas saidas das avenidas
 {const LIM=424;
  for(const sd of [-1,1]){
   lit.add(BOX,M(sd*LIM,.5,0,0,1.1,1,LIM*2),0x565a72);lit.add(BOX,M(0,.5,sd*LIM,0,LIM*2,1,1.1),0x565a72);
   for(let d=-LIM;d<LIM;d+=28){const col=((d/28|0)%2)?0xff2bd6:0x00e5ff;
    em.add(BOX,M(sd*LIM,1.18,d+14,0,1.2,.16,27),col);em.add(BOX,M(d+14,1.18,sd*LIM,0,27,.16,1.2),col);
    lit.add(BOX,M(sd*LIM,1.5,d,0,.5,3,.5),0x22242e);lit.add(BOX,M(d,1.5,sd*LIM,0,.5,3,.5),0x22242e);
    em.add(BOX,M(sd*LIM,3.05,d,0,.55,.18,.55),0xff2bd6);em.add(BOX,M(d,3.05,sd*LIM,0,.55,.18,.55),0x00e5ff);}
   for(const a of A){ // placa de rua fechada onde a avenida encontra a barreira
    em.add(BOX,M(a,1.7,sd*LIM,0,13,.45,.3),0xff2bd6);em.add(BOX,M(sd*LIM,1.7,a,0,.3,.45,13),0x00e5ff);}}}
 // predios logo alem da barreira (a cidade continua) + skyline distante em duas fileiras
 for(const sd of [-1,1])for(let d=-440;d<=440;d+=52){
  for(const [px,pz,ry] of [[sd*(468+R()*30),d+(R()-.5)*14,Math.PI/2],[d+(R()-.5)*14,sd*(468+R()*30),0]]){
   const w=30+R()*22,h=26+R()*R()*105;
   bld.add(BOX,M(px,h/2-.5,pz,ry,w,h,30),tints[R()*5|0],(i,u,v)=>{const f=Math.floor(i/6);if(f===2||f===3)return[.003,.997];return[u*w/32,v*h/32];});
   em.add(BOX,M(px,h+.3,pz,0,.5,.5,.5),0xff2030);}}
 for(let i=0;i<150;i++){const a=R()*Math.PI*2,r=B+240+R()*560,w=26+R()*46,h=50+R()*R()*260;
  bld.add(BOX,M(Math.cos(a)*r,h/2-2,Math.sin(a)*r,a,w,h,w),tints[i%5],(k,u,v)=>{const f=Math.floor(k/6);if(f===2||f===3)return[.003,.997];return[u*w/32,v*h/32];});}
 // postes nas avenidas
 for(const a of A)for(let d=-B+30;d<B;d+=46){if(A.some(o=>Math.abs(d-o)<20))continue;const sd=((d/46|0)%2)?1:-1,hw=half(a);
  lit.add(CYL,M(a+sd*(hw+.8),4,d,0,.12,8,.12),0x22242c);lit.add(BOX,M(a+sd*(hw-1),8,d,0,3,.14,.14),0x22242c);
  em.add(BOX,M(a+sd*(hw-2.2),7.9,d,0,.9,.12,.5),th.lamp);lampPts.push([a+sd*(hw-2.2),7.9,d]);
  pools.add(PLANE,M(a+sd*(hw-3),.06,d,0,13,1,15),th.lamp);}
 const add=(m,mat)=>{if(m.count){const o=new T3.Mesh(m.build(),mat);grp.add(o);return o;}};
 {const o=add(lit,new T3.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.05}));if(o){o.castShadow=Q.name==='alta';o.receiveShadow=true;}}
 add(em,new T3.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 {const o=add(bld,new T3.MeshStandardMaterial({vertexColors:true,map:WIN,emissiveMap:WIN,emissive:0xffffff,emissiveIntensity:1.25,roughness:.8,metalness:.2}));if(o){o.castShadow=Q.name==='alta';o.receiveShadow=true;}}
 add(sig,new T3.MeshBasicMaterial({map:SIGN,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,toneMapped:false}));
 add(pools,new T3.MeshBasicMaterial({map:GLOW,vertexColors:true,transparent:true,opacity:.48,blending:T3.AdditiveBlending,depthWrite:false}));
 if(Q.halos&&lampPts.length){const hp=new Float32Array(lampPts.length*3);lampPts.forEach((a,i)=>hp.set(a,i*3));
  const hg=new T3.BufferGeometry();hg.setAttribute('position',new T3.BufferAttribute(hp,3));
  const halos=new T3.Points(hg,new T3.PointsMaterial({map:GLOW,color:th.lamp,size:7,transparent:true,opacity:.5,blending:T3.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
  halos.frustumCulled=false;grp.add(halos);}
 if(Q.cones&&lampPts.length){const coneMat=new T3.MeshBasicMaterial({map:GLOW,color:th.lamp,transparent:true,opacity:.07,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide});
  const cones=new T3.InstancedMesh(new T3.ConeGeometry(3.4,7.8,12,1,true),coneMat,lampPts.length);const m4=new T3.Matrix4();
  lampPts.forEach((a,i)=>{m4.makeTranslation(a[0],a[1]-3.9,a[2]);cones.setMatrixAt(i,m4);});cones.renderOrder=3;grp.add(cones);}
 // checkpoint (fumaca + seta) e guias laterais
 const next=makeGate(T,0x00e5ff,false);grp.add(next);
 const guides=[]; // sem setas amarelas (pedido do Joao 31/12): marcador e so a fumaca
 const traffic=makeTrafficMeshes(T,grp);

 // pedestres nas calcadas (instanciados; se jogam pro lado quando o carro passa perto)
 const PEDN=Math.round(56*Q.particles)+16;
 const pedBody=new T3.InstancedMesh(new T3.CapsuleGeometry(.21,.62,3,8),new T3.MeshStandardMaterial({roughness:.8}),PEDN);
 const pedHead=new T3.InstancedMesh(new T3.SphereGeometry(.17,10,8),new T3.MeshStandardMaterial({color:0xe8b898,roughness:.7}),PEDN);
 pedBody.instanceMatrix.setUsage(T3.DynamicDrawUsage);pedHead.instanceMatrix.setUsage(T3.DynamicDrawUsage);
 const pedCols=[0xff2bd6,0x00e5ff,0xffd400,0xf4f4f8,0xff3b3b,0x39ff88,0xff8a00,0x7c4dff];
 const peds=[];const _pc=new T3.Color();
 for(let i=0;i<PEDN;i++){const a=A[R()*A.length|0];const vert=R()<.5;const sd=R()<.5?1:-1;
  peds.push({vert,fixed:a+sd*(half(a)+2.2),pos:(R()*2-1)*B,dir:R()<.5?1:-1,v:1.1+R()*1.1,ph:R()*9,dive:0,diveV:0,side:sd});
  pedBody.setColorAt(i,_pc.setHex(pedCols[i%pedCols.length]));}
 if(pedBody.instanceColor)pedBody.instanceColor.needsUpdate=true;
 grp.add(pedBody,pedHead);
 const _pm=new T3.Matrix4(),_pq=new T3.Quaternion(),_pe=new T3.Euler(),_pv=new T3.Vector3(),_ps=new T3.Vector3(1,1,1);
 function updatePeds(dt,t){const me=S.race&&S.screen==='race'?S.race.my:null;
  const px=me?me.x:camera.position.x,pz=me?me.z:camera.position.z;
  const spd=me?Math.hypot(me.vx,me.vz):0;
  for(let i=0;i<PEDN;i++){const p=peds[i];p.pos+=p.dir*p.v*dt*(p.dive>.4?0:1);
   if(p.pos>B)p.pos=-B;if(p.pos<-B)p.pos=B;
   let x=p.vert?p.fixed:p.pos,z=p.vert?p.pos:p.fixed;
   const dx=x-px,dz=z-pz,d2=dx*dx+dz*dz;
   if(me&&d2<64&&spd>7&&p.diveV===0){p.diveV=1;p.diveSide=(p.vert?Math.sign(dx)||1:Math.sign(dz)||1);}
   if(p.diveV>0){p.dive=Math.min(1,p.dive+dt*5);if(p.dive>=1)p.diveV=-1;}
   else if(p.diveV<0){p.dive=Math.max(0,p.dive-dt*1.4);if(p.dive<=0)p.diveV=0;}
   const off=p.dive*2.6*(p.diveSide||1);
   if(p.vert)x+=off;else z+=off;
   const bob=Math.abs(Math.sin(t*7*p.v+p.ph))*.09*(1-p.dive);
   const heading=p.vert?(p.dir>0?0:Math.PI):(p.dir>0?Math.PI/2:-Math.PI/2);
   _pe.set(p.dive*.9*(p.vert?0:1),heading,p.dive*.9*(p.vert?1:0),'YXZ');_pq.setFromEuler(_pe);
   _pm.compose(_pv.set(x,.78+bob+p.dive*.35,z),_pq,_ps);pedBody.setMatrixAt(i,_pm);
   _pm.compose(_pv.set(x,1.62+bob+p.dive*.5,z),_pq,_ps);pedHead.setMatrixAt(i,_pm);}
  pedBody.instanceMatrix.needsUpdate=true;pedHead.instanceMatrix.needsUpdate=true;}
 // chuva
 let wx=null;{const n=Math.round(1800*Q.weather);const g=new T3.BufferGeometry();const p=new Float32Array(n*6),e=new Float32Array(n*2);
  for(let i=0;i<n;i++){const x=(Math.random()-.5)*120,y=Math.random()*40,z=(Math.random()-.5)*120;p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1;}
  g.setAttribute('position',new T3.BufferAttribute(p,3));g.setAttribute('aE',new T3.BufferAttribute(e,1));
  const mat=new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uC:{value:new T3.Vector3()},uK:{value:400},map:{value:SOFT}},
   vertexShader:`uniform float uT,uK;uniform vec3 uC;attribute float aE;varying float vF;void main(){vec3 p=position;float t=uT;
    p.y=mod(p.y-t*30.,40.)-10.+uC.y;p.x=mod(p.x-uC.x+60.,120.)-60.+uC.x;p.z=mod(p.z-uC.z+60.,120.)-60.+uC.z;p.y+=aE*1.1;p.x+=aE*.12;
    vec4 mv=viewMatrix*vec4(p,1.);vF=clamp(1.-length(mv.xyz)/60.,0.,1.);gl_PointSize=.3*uK/max(1.,-mv.z);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying float vF;void main(){gl_FragColor=vec4(.75,.8,1.,.32)*vec4(1.,1.,1.,vF);}`});
  wx=new T3.LineSegments(g,mat);wx.frustumCulled=false;grp.add(wx);}
 world={id:'cidade',T,th,grp,sky,next,traffic,wx,env,moonL,clear:()=>99,
  setGateXY(x,z,fin,rot){next.position.set(x,0,z);next.rotation.y=0;next.userData.fin.visible=!!fin;next.userData.cp.visible=true;next.visible=true;
   next.userData.chev.forEach(cv=>cv.rotation.z=rot||Math.PI/2);
   if(next.userData.arrow)next.userData.arrow.userData.inner.rotation.z=rot||Math.PI/2;
   guides.flat().forEach(cv=>cv.visible=false);},
  setGate(){},
  update(dt,t,rt){sky.position.copy(camera.position);sky.material.uniforms.t.value=t;
   if(moonL.castShadow){moonL.position.set(camera.position.x-90,camera.position.y+150,camera.position.z-60);moonL.target.position.copy(camera.position);}
   if(wx){wx.material.uniforms.uT.value=t;wx.material.uniforms.uC.value.copy(camera.position);wx.material.uniforms.uK.value=renderer.domElement.height*.5/Math.tan(camera.fov*Math.PI/360);}
   if(next.userData.smokeMat)next.userData.smokeMat.uniforms.uT.value=t;
   if(next.userData.arrow){const ar=next.userData.arrow;ar.position.y=ar.userData.baseY+Math.sin(t*2.2)*.35;ar.rotation.y=Math.sin(t*1.4)*.65;ar.rotation.x=Math.sin(t*1.1)*.12;}
   const pulse=.8+Math.sin(t*6)*.2;next.userData.cp.traverse(m=>{if(m.material&&m.userData.pulse)m.material.opacity=m.userData.pulse*pulse;});
   for(const o of traffic){const q=C.trafficAt(T,o.c,rt);o.g.position.set(q.x,q.y,q.z);o.g.rotation.y=q.h;o.x=q.x;o.z=q.z;o.tx=q.tx;o.tz=q.tz;}
   updatePeds(dt,t);}};
 return world;}

/* checkpoint: so a coluna de fumaca dourada, transparente (sem setas amarelas) */
/* fumaca dourada subindo: particulas com shader, coluna alta visivel de longe */
function makeSmoke(){const n=Math.round(120*Q.particles);const H=85;
 const pos=new Float32Array(n*3),seed=new Float32Array(n);
 for(let i=0;i<n;i++){pos[i*3]=Math.random();pos[i*3+1]=Math.random();pos[i*3+2]=Math.random();seed[i]=Math.random()*100;}
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(pos,3));g.setAttribute('aSeed',new T3.BufferAttribute(seed,1));
 const mat=new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},map:{value:SOFT}},
  vertexShader:`uniform float uT;attribute float aSeed;varying float vA;varying float vH;
   void main(){float h=fract(position.y+uT*.045*(0.7+position.z*.6));vH=h;
    float ang=aSeed+uT*.35+h*5.0;float rad=(0.6+h*7.5)*(0.35+position.x*0.85);
    vec3 p=vec3(cos(ang)*rad+sin(uT*.5+h*7.0)*h*3.0,h*${H}.0,sin(ang)*rad);
    vec4 mv=modelViewMatrix*vec4(p,1.0);
    vA=smoothstep(0.0,0.08,h)*(1.0-smoothstep(0.55,1.0,h));
    gl_PointSize=(18.0+h*95.0)*(0.7+position.z*0.7)*140.0/max(1.0,-mv.z);
    gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform sampler2D map;varying float vA;varying float vH;
   void main(){float a=texture2D(map,gl_PointCoord).a;
    vec3 col=mix(vec3(1.0,0.62,0.12),vec3(0.85,0.45,0.08),vH);
    gl_FragColor=vec4(col,a*vA*0.15);}`});
 const pts=new T3.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=4;return {pts,mat};}
function makeGate(T,color,finish){const g=new T3.Group();const w=T.width+1.5,h=6.5;
 const cp=new T3.Group(),fin=new T3.Group();g.add(cp,fin);
 const smoke=makeSmoke();cp.add(smoke.pts);
 const glowBase=new T3.Mesh(PLANE,new T3.MeshBasicMaterial({map:GLOW,color:0xff9a10,transparent:true,opacity:.5,blending:T3.AdditiveBlending,depthWrite:false}));
 glowBase.scale.set(11,1,11);glowBase.position.y=.12;glowBase.userData.pulse=.3;cp.add(glowBase);
 const arrow=null,chev=[]; // sem seta amarela flutuante nem chevrons: so a coluna de fumaca
 const fm=new T3.MeshStandardMaterial({map:CHECK,emissiveMap:CHECK,emissive:0xffffff,emissiveIntensity:.6});
 for(const sx of [-1,1])fin.add(new T3.Mesh(new T3.BoxGeometry(.6,h+1,.6),new T3.MeshBasicMaterial({color:0xff2bd6,toneMapped:false})).translateX(sx*w/2).translateY((h+1)/2));
 const ban=new T3.Mesh(new T3.BoxGeometry(w,1.6,.3),fm);ban.position.y=h;fin.add(ban);
 if(finish){cp.visible=false;}else fin.visible=false;
 g.userData={cp,fin,chev,arrow,smokeMat:smoke.mat};return g;}

/* ======================= ENTRADA ======================= */
const keys=new Set();const inp={thr:0,brk:0,steer:0,hb:false,nitro:false};let padState=null,resetReq=false;
const KMAP={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'nitro',ShiftRight:'nitro',Space:'nitro',ControlLeft:'hb',ControlRight:'hb',KeyC:'hb'};
addEventListener('keydown',e=>{if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'))return;Snd.resume();
 if(S.screen==='race'){if(KMAP[e.code]){keys.add(KMAP[e.code]);e.preventDefault();}if(e.code==='KeyR'&&!e.repeat)resetReq=true;if(e.code==='KeyV'&&!e.repeat)prefs.cam=(prefs.cam+1)%3;if(e.code==='KeyM'&&!e.repeat)Snd.setMusic(!prefs.music);if(e.code==='Escape')leaveRace();}});
addEventListener('keyup',e=>{if(KMAP[e.code])keys.delete(KMAP[e.code]);});
addEventListener('blur',()=>keys.clear());
const touchK=new Set();document.querySelectorAll('#touch [data-k]').forEach(b=>{const k=b.dataset.k,ids=new Set();
 const on=e=>{e.preventDefault();Snd.resume();ids.add(e.pointerId);try{b.setPointerCapture(e.pointerId);}catch(_){}touchK.add(k);b.classList.add('on');};
 const off=e=>{ids.delete(e.pointerId);if(!ids.size){touchK.delete(k);b.classList.remove('on');}};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);b.addEventListener('contextmenu',e=>e.preventDefault());});
/* volante esportivo touch: arrastar gira o aro, esterco proporcional, retorno suave */
const WHEEL_MAX=2.35;let wheelAngle=0,wheelDrag=null,wheelUsed=false;
const wheelEl=$('#wheel'),wheelRot=$('#wheelRot');
function wheelDraw(){if(wheelRot)wheelRot.style.transform=`rotate(${(wheelAngle*180/Math.PI).toFixed(1)}deg)`;
 if(wheelEl)wheelEl.setAttribute('aria-valuenow',String(Math.round(clamp(wheelAngle/WHEEL_MAX,-1,1)*100)));}
if(wheelEl){const angOf=e=>{const r=wheelEl.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2));};
 wheelEl.addEventListener('pointerdown',e=>{e.preventDefault();Snd.resume();wheelUsed=true;wheelDrag={id:e.pointerId,grab:angOf(e),base:wheelAngle};
  try{wheelEl.setPointerCapture(e.pointerId);}catch(_){}});
 wheelEl.addEventListener('pointermove',e=>{if(!wheelDrag||e.pointerId!==wheelDrag.id)return;e.preventDefault();
  wheelAngle=clamp(wheelDrag.base+wrapA(angOf(e)-wheelDrag.grab),-WHEEL_MAX,WHEEL_MAX);wheelDraw();});
 const wEnd=e=>{if(wheelDrag&&e.pointerId===wheelDrag.id)wheelDrag=null;};
 wheelEl.addEventListener('pointerup',wEnd);wheelEl.addEventListener('pointercancel',wEnd);wheelEl.addEventListener('lostpointercapture',wEnd);
 wheelEl.addEventListener('contextmenu',e=>e.preventDefault());wheelDraw();}
let padResetPrev=false;
function readInput(dt){const has=k=>keys.has(k)||touchK.has(k);let st=(has('right')?1:0)-(has('left')?1:0),thr=has('gas')?1:0,brk=has('brake')?1:0,hb=has('hb'),ni=has('nitro');
 if(wheelDrag||(wheelUsed&&Math.abs(wheelAngle)>.002)){st=clamp(wheelAngle/WHEEL_MAX,-1,1);
  if(!wheelDrag){wheelAngle=lerp(wheelAngle,0,1-Math.exp(-7*dt));if(Math.abs(wheelAngle)<.002){wheelAngle=0;wheelUsed=false;}wheelDraw();}}
 else if(wheelRot&&st!==0){wheelAngle=st*WHEEL_MAX*.55;wheelDraw();}
 else if(wheelRot&&wheelAngle!==0){wheelAngle=lerp(wheelAngle,0,1-Math.exp(-7*dt));if(Math.abs(wheelAngle)<.002)wheelAngle=0;wheelDraw();}
 const pads=navigator.getGamepads?navigator.getGamepads():[];for(const p of pads){if(!p||!p.connected)continue;const ax=p.axes[0]||0;if(Math.abs(ax)>.15)st=ax;
  const b=i=>p.buttons[i]?(p.buttons[i].value||(p.buttons[i].pressed?1:0)):0;thr=Math.max(thr,b(7),b(0)?0:0);brk=Math.max(brk,b(6));if(b(1)||b(2))hb=true;if(b(0)||b(5))ni=true;const r=!!b(3);if(r&&!padResetPrev)resetReq=true;padResetPrev=r;break;}
 const k=Math.abs(st)>Math.abs(inp.steer)?7:10;inp.steer=st===0?lerp(inp.steer,0,1-Math.exp(-k*dt)):lerp(inp.steer,st,1-Math.exp(-(isTouch?9:7)*dt));
 inp.thr=thr;inp.brk=brk;inp.hb=hb;inp.nitro=ni;}

/* ======================= REDE ======================= */
const S={screen:'menu',net:null,me:null,lobby:null,race:null,off:0,rtt:1e9,solo:false};
const srvNow=()=>Date.now()+S.off;
class WsNet{constructor(){this.q=[];this.closed=false;this.tries=0;this.resume=null;this.connect();this.pingI=setInterval(()=>this.send({t:'ping',c:Date.now()}),2000);}
 connect(){const u=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/corrida-ws';let ws;try{ws=new WebSocket(u);}catch(e){this.fail();return;}this.ws=ws;
  ws.onopen=()=>{this.tries=0;$('#recon').classList.add('hidden');if(this.resume)ws.send(JSON.stringify({t:'resume',code:this.resume.code,token:this.resume.token}));for(const m of this.q)ws.send(JSON.stringify(m));this.q=[];this.send({t:'ping',c:Date.now()});};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(_){return;}onMsg(m);};
  ws.onclose=()=>{if(this.closed)return;this.fail();};ws.onerror=()=>{};}
 fail(){if(this.closed)return;this.tries++;if(!this.resume&&this.tries>=2){this.close();showMenu('Sem conexão com o servidor de corrida. Você pode jogar “Solo contra bots” normalmente.');return;}
  if(this.tries>20){this.close();showMenu('Conexão perdida. Entre de novo na sala pelo código.');return;}$('#recon').classList.toggle('hidden',!this.resume);setTimeout(()=>{if(!this.closed)this.connect();},Math.min(4000,600*this.tries));}
 send(m){if(this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(m));else if(m.t!=='st'&&m.t!=='ping'&&this.q.length<20)this.q.push(m);}
 close(){this.closed=true;clearInterval(this.pingI);try{this.ws&&this.ws.readyState===1&&this.ws.send(JSON.stringify({t:'leave'}));this.ws&&this.ws.close();}catch(e){}$('#recon').classList.add('hidden');}}
class LocalNet{constructor(o){this.room=new C.Room('SOLO',{map:o.map,mode:o.mode,solo:true});this.p=this.room.add(o,m=>queueMicrotask(()=>this.closed||onMsg(m)));this.room.handle(this.p,{t:'start'});this.iv=setInterval(()=>this.room.tick(),C.TICK);}
 send(m){if(!this.closed)this.room.handle(this.p,m);}close(){this.closed=true;clearInterval(this.iv);}}

function onMsg(m){switch(m.t){
 case 'hello':S.me=m.id;S.code=m.code;if(S.net&&S.net.resume!==undefined&&!S.solo){S.net.resume={code:m.code,token:m.token};try{sessionStorage.setItem('neonrush_sess',JSON.stringify({code:m.code,token:m.token}));}catch(e){}}
  S.off=S.solo?0:m.srv-Date.now();break;
 case 'pong':{const rtt=Date.now()-m.c;if(rtt<S.rtt*1.5||rtt<80){S.rtt=Math.min(S.rtt,rtt);S.off=m.srv+rtt/2-Date.now();}break;}
 case 'lobby':S.lobby=m;if(!S.solo&&(S.screen==='lobby'||S.screen==='connecting'||(S.screen==='results'&&m.phase==='lobby')))showLobby();break;
 case 'go':startRace(m);break;
 case 's':if(S.race)onSnap(m);break;
 case 'cp':if(S.race){S.race.cpsSrv=m.cps;}break;
 case 'fin':if(S.race&&!S.race.fin){S.race.fin=m;S.race.my.finT=performance.now();const f=$('#hFin');f.textContent=m.place+'º LUGAR!';f.classList.remove('hidden');Snd.blip(660,.2,'square',.12);setTimeout(()=>Snd.blip(990,.5,'square',.12),160);}break;
 case 'fix':if(S.race){const me=S.race.my;me.x=m.x;me.z=m.z;me.y=m.y;me.h=m.h;me.vx*=.3;me.vz*=.3;me.P=m.P;me.idx=-1;}break;
 case 'take':if(S.race){const me=S.race.my;Object.assign(me,{x:m.x,y:m.y,z:m.z,h:m.h,vx:Math.sin(m.h)*m.v,vz:Math.cos(m.h)*m.v,P:m.P,n:m.n,idx:-1});S.race.cps=m.cps;}break;
 case 'res':showResults(m);break;
 case 'err':if(S.screen==='connecting'||S.screen==='menu')showMenu(m.m);else toast(m.m);break;}}

/* ======================= TELAS ======================= */
const screens=['menu','lobby','results'];
function show(id){for(const s of screens)$('#'+s).classList.toggle('hidden',s!==id);const race=id==='race';$('#hud').classList.toggle('hidden',!race);$('#touch').classList.toggle('hidden',!(race&&isTouch));if(!race)$('#labels').innerHTML='';}
const sw=$('#sw');C.COLORS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.style.background=c;b.title=C.COLOR_NAMES[i];b.setAttribute('aria-label','Cor '+C.COLOR_NAMES[i]);b.onclick=()=>{prefs.color=i;store.set('color',i);renderMenu();};sw.appendChild(b);});
const mapsEl=$('#maps');C.MAPS.forEach(m=>{const b=document.createElement('button');b.type='button';b.dataset.id=m.id;b.innerHTML=`<span class="ic">${m.ic}</span><b>${m.nome}</b><small>${m.tipo}</small>`;b.onclick=()=>{prefs.map=m.id;store.set('map',m.id);renderMenu();};mapsEl.appendChild(b);});
document.querySelectorAll('#mode button').forEach(b=>b.onclick=()=>{prefs.mode=b.dataset.m;store.set('mode',prefs.mode);renderMenu();});
$('#cPrev').onclick=()=>{prefs.model=(prefs.model+C.MODELS.length-1)%C.MODELS.length;store.set('model',prefs.model);renderMenu();};
$('#cNext').onclick=()=>{prefs.model=(prefs.model+1)%C.MODELS.length;store.set('model',prefs.model);renderMenu();};
const qSel=$('#qualitySel');if(qSel){qSel.value=prefs.quality;qSel.onchange=()=>{prefs.quality=qSel.value;store.set('quality',qSel.value);Q=quality();PR=MAXPR();renderer.setPixelRatio(PR);resize();
 if(world){scene.remove(world.grp);disposeTree(world.grp);if(world.env)world.env.dispose();world=null;}show3.key='';if(show3.car){scene.remove(show3.car);show3.car=null;}renderMenu();toast('Qualidade: '+qSel.options[qSel.selectedIndex].text);};}
const mMus=$('#mMus'),mVol=$('#mVol');if(mMus)mMus.onclick=()=>{Snd.resume();Snd.setMusic(!prefs.music);};
if(mVol){mVol.value=Math.round(prefs.musicVol*100);mVol.oninput=()=>{Snd.resume();Snd.setVolume(mVol.value/100);};}
syncMusUI();
const tuneEls={paint:$('#tPaint'),decal:$('#tDecal'),wheels:$('#tWheels'),wing:$('#tWing'),glow:$('#tGlow')};
for(const k in tuneEls){const el=tuneEls[k];if(!el)continue;el.value=String(prefs.tune[k]);
 el.onchange=()=>{prefs.tune[k]=+el.value;store.set('tune',prefs.tune);show3.key='';renderMenu();
  if(S.net&&S.screen==='lobby')S.net.send({t:'set',tune:prefs.tune});};}
const nm=$('#nm');nm.value=prefs.name;nm.oninput=()=>{prefs.name=nm.value;store.set('name',nm.value);};
const codeIn=$('#code');const qs=new URLSearchParams(location.search).get('sala');if(qs)codeIn.value=qs.toUpperCase().slice(0,5);
codeIn.oninput=()=>{codeIn.value=codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g,'');};
function statBars(mi){const m=C.MODELS[mi];const r=(v,a,b)=>clamp((v-a)/(b-a),.12,1)*100;return `<span>Velocidade</span><i style="width:${r(m.top,64,84)}%"></i><span>Aceleração</span><i style="width:${r(m.acc,19,28)}%"></i><span>Aderência</span><i style="width:${r(m.grip,.85,1.12)}%"></i><span>Nitro</span><i style="width:${r(m.nitro,.9,1.18)}%"></i>`;}
function renderMenu(){const m=C.MODELS[prefs.model];$('#cName').textContent=m.nome;$('#cStyle').textContent=m.estilo;$('#cStats').innerHTML=statBars(prefs.model);
 sw.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===prefs.color));mapsEl.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.id===prefs.map));
 $('#mdesc').textContent=C.mapById(prefs.map).desc;const mb=document.querySelectorAll('#mode button');if(prefs.map==='cidade'){mb[0].textContent='Cidade · 12 checkpoints';mb[1].textContent='Cidade · 6 checkpoints';}else{mb[0].textContent='Circuito · 3 voltas';mb[1].textContent='Sprint · 1 volta';}document.querySelectorAll('#mode button').forEach(b=>b.classList.toggle('on',b.dataset.m===prefs.mode));
 setShowcase(prefs.map,prefs.model,prefs.color);}
function showMenu(err){if(S.net){S.net.close();S.net=null;}S.race=null;S.solo=false;S.screen='menu';S.lobby=null;try{sessionStorage.removeItem('neonrush_sess');}catch(e){}show('menu');$('#mErr').textContent=err||'';renderMenu();clearRaceObjects();}
const me0=()=>({name:(nm.value||'').trim()||'Piloto',model:prefs.model,color:prefs.color,tune:prefs.tune});
$('#bSolo').onclick=()=>{Snd.resume();if(S.net)S.net.close();S.solo=true;S.off=0;S.screen='connecting';S.net=new LocalNet({...me0(),map:prefs.map,mode:prefs.mode});};
$('#bCreate').onclick=()=>{Snd.resume();if(S.net)S.net.close();S.solo=false;S.screen='connecting';$('#mErr').textContent='Conectando…';S.net=new WsNet();S.net.resume=null;S.net.send({t:'create',...me0(),map:prefs.map,mode:prefs.mode});};
$('#bJoin').onclick=()=>{const c=codeIn.value.trim();if(c.length<5){$('#mErr').textContent='Digite o código de 5 letras.';return;}Snd.resume();if(S.net)S.net.close();S.solo=false;S.screen='connecting';$('#mErr').textContent='Entrando…';S.net=new WsNet();S.net.resume=null;S.net.send({t:'join',code:c,...me0()});};
// lobby
const lModel=$('#lModel'),lMap=$('#lMap'),lMode=$('#lMode'),lBots=$('#lBots'),lSw=$('#lSw');
C.MODELS.forEach(m=>lModel.add(new Option(m.nome+' · '+m.estilo,m.id)));C.MAPS.forEach(m=>lMap.add(new Option(m.ic+' '+m.nome+' — '+m.tipo,m.id)));
C.COLORS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.style.background=c;b.setAttribute('aria-label','Cor '+C.COLOR_NAMES[i]);b.onclick=()=>{prefs.color=i;store.set('color',i);S.net&&S.net.send({t:'set',color:i});};lSw.appendChild(b);});
lModel.onchange=()=>{prefs.model=+lModel.value;store.set('model',prefs.model);S.net&&S.net.send({t:'set',model:prefs.model});};
lMap.onchange=()=>S.net&&S.net.send({t:'cfg',map:lMap.value});lMode.onchange=()=>S.net&&S.net.send({t:'cfg',mode:lMode.value});lBots.onchange=()=>S.net&&S.net.send({t:'cfg',bots:lBots.checked});
$('#lReady').onclick=()=>{const p=S.lobby&&S.lobby.players.find(p=>p.id===S.me);S.net&&S.net.send({t:'set',ready:!(p&&p.ready)});};
$('#lStart').onclick=()=>S.net&&S.net.send({t:'start'});$('#lLeave').onclick=()=>showMenu();
$('#lCopy').onclick=()=>{const u=location.origin+location.pathname+'?sala='+S.code;const done=()=>toast('Convite copiado: '+u);if(navigator.clipboard)navigator.clipboard.writeText(u).then(done,()=>toast(u));else toast(u);};
function showLobby(){const L=S.lobby;if(!L)return;S.screen='lobby';show('lobby');$('#mErr').textContent='';$('#lCode').textContent=L.code;const host=L.host===S.me;
 const mine=L.players.find(p=>p.id===S.me)||{};$('#lPlayers').innerHTML=L.players.map(p=>`<div class="pl"><i style="background:${C.COLORS[p.color]}"></i><span>${p.id===L.host?'👑 ':''}${esc(p.name)}${p.id===S.me?' (você)':''}<br><small>${C.MODELS[p.model].nome}</small></span>${p.online?(p.ready?'<b class="ok">PRONTO</b>':'<small>aguardando</small>'):'<b class="off">offline</b>'}</div>`).join('')+
  `<small style="color:var(--mut)">${L.players.length}/10 pilotos${L.bots?' · bots completam as vagas':''}</small>`;
 lModel.value=mine.model;lMap.value=L.map;lMode.value=L.mode;lBots.checked=L.bots;[lMap,lMode,lBots].forEach(e=>e.disabled=!host);
 lSw.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('on',i===mine.color);b.disabled=L.players.some(p=>p.id!==S.me&&p.color===i);});
 $('#lReady').textContent=mine.ready?'Cancelar pronto':'Estou pronto';$('#lStart').classList.toggle('hidden',!host);
 $('#lInfo').textContent=(host?'Você é o anfitrião. ':'')+C.mapById(L.map).desc+' A corrida começa quando todos marcarem “pronto” ou quando o anfitrião iniciar.';
 if(L.phase==='results')$('#lInfo').textContent='Aguardando o anfitrião abrir a próxima corrida…';
 setShowcase(L.map,mine.model|0,mine.color|0);}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function showResults(m){S.screen='results';show('results');const R=S.race;$('#rMap').textContent=C.mapById(m.map).nome;
 const my=m.list.find(x=>x.id===S.me);$('#rTitle').textContent=my?(my.place===1?'🏆 Vitória!':my.place+'º lugar'):'Resultado';
 const L=m.map==='cidade'?(m.totalCp||12)*10000:C.buildTrack(m.map).L*m.laps;$('#rTab').innerHTML=m.list.map(x=>`<tr class="${x.id===S.me?'me':''}"><td>${x.place}</td><td><span class="dot" style="background:${C.COLORS[x.color]}"></span>${esc(x.name)}${x.human?'':' <small style="color:var(--mut)">bot</small>'}</td><td class="t">${x.time!=null?fmt(x.time):'DNF '+Math.round(clamp(x.P/L,0,1)*100)+'%'}</td></tr>`).join('');
 const host=S.solo||(S.lobby&&S.lobby.host===S.me);$('#rAgain').classList.toggle('hidden',!host);$('#rInfo').textContent=host?(R&&R.best?'Melhor volta: '+fmt(R.best):''):'Aguardando o anfitrião iniciar a revanche…';
 if(R&&R.best){const k='best_'+m.map+'_'+(m.laps===1?'s':'c');const old=store.get(k,null);if(my&&my.time&&(!old||my.time<old)){store.set(k,my.time);$('#rInfo').textContent+=' · Novo recorde pessoal: '+fmt(my.time);}}
 for(const e of (R?R.ents.values():[]))if(e.label)e.label.remove();}
$('#rAgain').onclick=()=>S.net&&S.net.send({t:'again'});$('#rMenu').onclick=()=>showMenu();
$('#hExit').onclick=()=>leaveRace();$('#hCam').onclick=()=>prefs.cam=(prefs.cam+1)%3;$('#hMus').onclick=()=>Snd.setMusic(!prefs.music);
function leaveRace(){if(confirm('Sair da corrida?'))showMenu();}

/* ======================= VITRINE (menu/lobby) ======================= */
let show3={car:null,key:''};
function setShowcase(map,mi,ci){buildWorld(map);const k=map+mi+':'+ci+(prefs.tune?JSON.stringify(prefs.tune):'');if(show3.key===k)return;show3.key=k;if(show3.car){scene.remove(show3.car);}show3.car=makeCar(mi,ci,true,prefs.tune);scene.add(show3.car);const p=world.T.open?{x:0,y:0,z:300,h:Math.PI}:C.at(world.T,-14,0);show3.car.position.set(p.x,p.y,p.z);show3.car.rotation.y=p.h;show3.p=p;}
function showcase(dt,t){if(!world||!show3.car)return;const p=show3.p;show3.car.rotation.y+=dt*.35;const a=t*.12;const r=9.5;
 camera.position.set(p.x+Math.sin(a)*r,p.y+2.6+Math.sin(t*.3)*.4,p.z+Math.cos(a)*r);camera.lookAt(p.x,p.y+.8,p.z);camera.fov=lerp(camera.fov,isTouch?60:46,.05);camera.updateProjectionMatrix();
 if(innerWidth>760){camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.18,0,innerWidth,innerHeight);}else{camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.3,innerWidth,innerHeight);}
 world.update(dt,t,t);}

/* ======================= CORRIDA ======================= */
function clearRaceObjects(){const R=S.race;if(R){for(const e of R.ents.values()){if(e.mesh)scene.remove(e.mesh);if(e.label)e.label.remove();}}if(world&&world.next)world.next.visible=false;$('#labels').innerHTML='';
 Snd.engine(0,0,false);Snd.loops(0,0,0,0);camera.clearViewOffset();}
function setCheckpointGate(){const R=S.race;if(!R)return;const T=R.T;
 if(T.open){if(R.cps>=R.totalCp){world.next.visible=false;return;}const cp=C.CITY.cps[R.cps];
  const nx=C.CITY.cps[R.cps+1];let rot=Math.PI/2;
  if(nx){const dx=nx[0]-cp[0],dz=nx[1]-cp[1];rot=Math.abs(dx)>Math.abs(dz)?(dx>0?0:Math.PI):Math.PI/2;}
  world.setGateXY(cp[0],cp[1],R.cps===R.totalCp-1,rot);}
 else world.setGate(C.mod((R.cps+1)*T.L/C.CP,T.L),R.cps+1===R.totalCp);}
function startRace(m){
 if(S.race&&S.race.goAt===m.goAt&&S.race.map===m.map){camera.clearViewOffset();S.screen='race';show('race');return;}
 clearRaceObjects();if(show3.car){scene.remove(show3.car);show3.car=null;show3.key='';}camera.clearViewOffset();
 const w=buildWorld(m.map),T=w.T;const ents=new Map();
 for(const e of m.ents){const o={id:e.id,name:e.name,color:e.color,model:e.model,human:e.human,mesh:makeCar(e.model,e.color,e.id===S.me,e.tune),buf:[],P:e.P,fin:false,bot:!e.human,cps:0};scene.add(o.mesh);
  const q=T.open?{x:e.x,y:0,z:e.z,h:e.h,i:0}:C.at(T,e.P,e.lat);o.mesh.position.set(q.x,q.y,q.z);o.mesh.rotation.y=q.h;
  if(e.id!==S.me){const l=document.createElement('div');l.textContent=e.name;l.style.borderColor=C.COLORS[e.color];$('#labels').appendChild(l);o.label=l;}ents.set(e.id,o);}
 const mine=m.ents.find(e=>e.id===S.me)||m.ents[0];const q=T.open?{x:mine.x,y:0,z:mine.z,h:mine.h,i:0}:C.at(T,mine.P,mine.lat);const spec=C.MODELS[mine.model];
 const my={x:q.x,y:q.y,z:q.z,h:q.h,vx:0,vz:0,P:mine.P,idx:q.i,lat:mine.lat,n:.35,spec,shape:SHAPES[mine.model],drift:0,sendT:0,lastLapT:0,roll:0,pitch:0,wrongT:0,scrape:0,finT:0};
 S.race={map:m.map,mode:m.mode,laps:m.laps,goAt:m.goAt,T,ents,my,cps:0,cpsSrv:0,rank:[],fin:null,best:null,lapStart:m.goAt,lastBeep:99,shake:0,msgT:0,camPos:null,totalCp:m.totalCp||m.laps*C.CP};
 const R=S.race;setCheckpointGate();
 $('#hFin').classList.add('hidden');$('#hWrong').classList.add('hidden');$('#hBest').textContent='';
 S.screen='race';show('race');buildMiniMap(T);Snd.resume();}
function onSnap(m){const R=S.race;R.rank=m.rank;for(const c of m.c){const e=R.ents.get(c[0]);if(!e)continue;e.P=c[7];e.fin=!!c[8];e.bot=!!c[9];e.cps=c[10];if(c[0]===S.me)continue;
  e.buf.push({t:m.srv,x:c[1],y:c[2],z:c[3],h:c[4],v:c[5],n:c[6]});if(e.buf.length>40)e.buf.shift();}}
function msg(t,col){const e=$('#hMsg');e.textContent=t;e.style.color=col||'';e.style.opacity=1;S.race.msgT=1.3;}
function spark(x,y,z,n,vx,vz){for(let i=0;i<n;i++)sparks.spawn(x,y,z,vx*.3+(Math.random()-.5)*10,Math.random()*6,vz*.3+(Math.random()-.5)*10,.3+Math.random()*.4,.18,0,1,.75+Math.random()*.25,.3,1,1.5,14);}

function physics(dt,canDrive){if(S.race.T.open)return physicsOpen(dt,canDrive);const R=S.race,T=R.T,me=R.my,sp=me.spec,M=T.map;
 const di=C.driveInputs(canDrive,!!R.fin,{thr:inp.thr,brk:inp.brk,hb:inp.hb,ni:inp.nitro&&me.n>.02});
 let thr=di.thr,brk=di.brk,hb=di.hb,ni=di.ni,st=canDrive?inp.steer:0;
 if(!canDrive&&!R.fin){me.vx=0;me.vz=0;} // contagem: carro cravado no grid, sem andar pra tras
 if(R.fin){// piloto automático depois da chegada
  const a=C.at(T,C.mod(me.P+22,T.L),0);const want=Math.atan2(a.x-me.x,a.z-me.z);st=clamp(-wrapA(want-me.h)*2,-1,1);}
 const fx=Math.sin(me.h),fz=Math.cos(me.h),rx=Math.cos(me.h),rz=-Math.sin(me.h);
 let vf=me.vx*fx+me.vz*fz,vl=me.vx*rx+me.vz*rz;
 const loc=C.locate(T,me.x,me.z,me.idx,14);const off=Math.abs(loc.lat)>T.half+.4;
 let grip=T.grip*sp.grip*(off?(M.id==='centro'?.85:.7):1);
 const top=sp.top+(ni?22*sp.nitro:0);
 vf=C.longStep(vf,dt,{thr,brk,acc:sp.acc,top,ni});
 if(vf>top)vf=lerp(vf,top,1-Math.exp(-1.5*dt));
 if(off)vf*=1-(M.id==='centro'?.12:.4)*dt;
 if(hb){vf*=1-.32*dt;}
 const gk=(hb?1.1:8.5)*grip*(M.id==='gelo'?.55:1);vl*=Math.exp(-gk*dt);
 const sf=clamp(Math.abs(vf)/10,0,1)/(1+Math.abs(vf)/75);const yaw=st*2.3*sf*(hb?1.6:1)*(1+(1-grip)*.3)*Math.sign(vf||1);me.h-=yaw*dt;
 const fx2=Math.sin(me.h),fz2=Math.cos(me.h),rx2=Math.cos(me.h),rz2=-Math.sin(me.h);
 // parte da velocidade lateral vira frontal (sensação de arcade)
 me.vx=fx2*vf+rx2*vl;me.vz=fz2*vf+rz2*vl;
 if(ni){me.n=Math.max(0,me.n-dt*.32);}
 const speed=Math.hypot(me.vx,me.vz);me.drift=Math.atan2(Math.abs(vl),Math.abs(vf)+.1);
 const drifting=me.drift>.2&&speed>13;if(drifting&&!R.fin){me.n=Math.min(1,me.n+dt*.17*clamp(me.drift*2,0,1.4));}
 me.n=Math.min(1,me.n+dt*.012);
 me.x+=me.vx*dt;me.z+=me.vz*dt;
 // muros
 const L2=C.locate(T,me.x,me.z,loc.i,8);me.idx=L2.i;me.lat=L2.lat;const lim=T.wall-1.05;
 if(Math.abs(L2.lat)>lim){const s=Math.sign(L2.lat),i=L2.i;const nx=-s*T.tz[i],nz=s*T.tx[i];const pen=Math.abs(L2.lat)-lim;me.x+=nx*pen;me.z+=nz*pen;
  const vn=me.vx*nx+me.vz*nz;if(vn<0){const imp=-vn;me.vx-=nx*vn*1.35;me.vz-=nz*vn*1.35;const k=1-Math.min(.45,imp*.02);me.vx*=k;me.vz*=k;
   if(imp>3){Snd.hit(imp/25);R.shake=Math.min(1,R.shake+imp/25);spark(me.x-nx*1,me.y+.5,me.z-nz*1,10+imp|0,me.vx,me.vz);}}
  if(speed>8){me.scrape+=dt;if(Math.random()<.6)spark(me.x-nx*1,me.y+.4,me.z-nz*1,2,me.vx,me.vz);me.vx*=1-.25*dt;me.vz*=1-.25*dt;}}
 // tráfego: colisão e quase-batida (recarrega nitro)
 const now=performance.now()/1000;
 for(const o of world.traffic){const dx=me.x-o.x,dz=me.z-o.z;if(dx*dx+dz*dz>400)continue;const hl=o.c.len/2-1;const a=clamp(dx*o.tx+dz*o.tz,-hl,hl);const cx=o.x+o.tx*a,cz=o.z+o.tz*a;
  let d=Math.hypot(me.x-cx,me.z-cz),best=d;for(const s of [-1.4,1.4]){const px=me.x+Math.sin(me.h)*s,pz=me.z+Math.cos(me.h)*s;const aa=clamp((px-o.x)*o.tx+(pz-o.z)*o.tz,-hl,hl);const dd=Math.hypot(px-o.x-o.tx*aa,pz-o.z-o.tz*aa);if(dd<best){best=dd;}}
  const rad=(o.c.type==='caminhao'||o.c.type==='onibus')?1.35:1.05,hit=best<rad+1.0;
  if(hit){const nx=(me.x-cx)/(d||1),nz=(me.z-cz)/(d||1);const tvx=o.tx*o.c.v,tvz=o.tz*o.c.v;const rvx=me.vx-tvx,rvz=me.vz-tvz;const vn=rvx*nx+rvz*nz;const pen=rad+1.0-best;me.x+=nx*pen;me.z+=nz*pen;
   if(vn<0){me.vx-=nx*vn*1.5;me.vz-=nz*vn*1.5;me.vx*=.72;me.vz*=.72;const imp=-vn;if(now-o.hitT>.25){Snd.hit(clamp(imp/22,.2,1));R.shake=Math.min(1,R.shake+.25+imp/30);spark(cx+nx*rad,me.y+.7,cz+nz*rad,18+imp|0,me.vx,me.vz);}}o.hitT=now;o.near=0;}
  else if(best<4.3&&speed>20)o.near=o.near||now;
  else if(o.near&&best>6){if(now-o.hitT>1.5&&now-o.cool>3&&!R.fin){o.cool=now;me.n=Math.min(1,me.n+.2);msg('QUASE! +NITRO','#00e5ff');Snd.whoosh();}o.near=0;}}
 // outros corredores (empurra só o seu carro)
 for(const e of R.ents.values()){if(e.id===S.me||!e.mesh.visible)continue;const p=e.mesh.position;const dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz);if(d<2.3&&d>.01){const nx=dx/d,nz=dz/d;me.x+=nx*(2.3-d)*.6;me.z+=nz*(2.3-d)*.6;const vn=me.vx*nx+me.vz*nz;if(vn<0){me.vx-=nx*vn*.8;me.vz-=nz*vn*.8;}if(now-(e.hitT||0)>.4){e.hitT=now;Snd.hit(.25);spark(p.x+nx*1.1,me.y+.6,p.z+nz*1.1,8,me.vx,me.vz);}}}
 // altura/inclinação
 const g=C.at(T,L2.along,L2.lat);me.y=lerp(me.y,g.y,1-Math.exp(-20*dt));me.pitch=lerp(me.pitch,-Math.atan(g.slope),.2);
 // progresso local
 let dA=L2.along-C.mod(me.P,T.L);if(dA>T.L/2)dA-=T.L;if(dA<-T.L/2)dA+=T.L;me.P+=dA;
 const len=T.L/C.CP;while(R.cps<R.totalCp&&me.P>=(R.cps+1)*len){R.cps++;Snd.cp();
  if(R.cps%C.CP===0&&R.cps<R.totalCp){const lt=srvNow()-R.lapStart;R.lapStart=srvNow();if(!R.best||lt<R.best)R.best=lt;msg('VOLTA '+(R.cps/C.CP+1)+' · '+fmt(lt),'#ffd400');$('#hBest').textContent='Melhor volta '+fmt(R.best);}
  else if(R.cps<R.totalCp)msg('CHECKPOINT','#00e5ff');
  if(R.cps<R.totalCp)world.setGate(C.mod((R.cps+1)*len,T.L),R.cps+1===R.totalCp);else world.next.visible=false;}
 if(R.cps===R.totalCp&&!R.best&&R.laps===1)R.best=srvNow()-R.lapStart;
 if(R.cps===R.totalCp&&R.laps>1&&!R.lastDone){R.lastDone=1;const lt=srvNow()-R.lapStart;if(!R.best||lt<R.best)R.best=lt;}
 // reposicionar (R)
 if(resetReq){resetReq=false;if(canDrive){const c=C.at(T,me.P,0);me.x=c.x;me.z=c.z;me.y=c.y;me.h=c.h;me.vx=me.vz=0;me.idx=c.i;S.net&&S.net.send({t:'st',x:+c.x.toFixed(2),y:+c.y.toFixed(2),z:+c.z.toFixed(2),h:+c.h.toFixed(3),v:0,n:me.n,r:1});me.sendT=0;}}
 // sentido errado
 const dot=Math.sin(me.h)*T.tx[L2.i]+Math.cos(me.h)*T.tz[L2.i];me.wrongT=(dot<-.3&&speed>4&&!R.fin)?me.wrongT+dt:0;
 // efeitos
 if(!canDrive&&!R.fin&&inp.thr>0&&Math.random()<.7){const s=me.shape;for(const sx of [-1,1]){const wx=me.x-fx2*(s.L/2-.8)+rx2*sx*s.W/2,wz=me.z-fz2*(s.L/2-.8)+rz2*sx*s.W/2;
  smoke.spawn(wx,me.y+.25,wz,-fx2*2+(Math.random()-.5)*2,.8,-fz2*2+(Math.random()-.5)*2,.9,1,3,.8,.8,.85,.3,1.2,-.3);}}
 if(drifting||(brk&&speed>20&&!R.fin)){const s=me.shape;for(const sx of [-1,1]){const wx=me.x-fx2*(s.L/2-.8)+rx2*sx*s.W/2,wz=me.z-fz2*(s.L/2-.8)+rz2*sx*s.W/2;const c=M.id==='terra'?[.6,.4,.25]:M.id==='gelo'?[.9,.95,1]:[.75,.75,.8];
  smoke.spawn(wx,me.y+.3,wz,(Math.random()-.5)*2,1+Math.random(),(Math.random()-.5)*2,1.2+Math.random()*.8,1.2,3.5,c[0],c[1],c[2],.32*clamp(me.drift*3,.3,1),1.2,-.4);}}
 if(off&&speed>8&&M.id!=='centro'&&Math.random()<.5){const c=M.id==='gelo'?[1,1,1]:[.55,.38,.22];smoke.spawn(me.x-fx2*2,me.y+.3,me.z-fz2*2,(Math.random()-.5)*3,1.5,(Math.random()-.5)*3,1,1.5,4,c[0],c[1],c[2],.35,1,-.2);}
 return {speed,vf,thr,brk,ni,drifting,off};}


function physicsOpen(dt,canDrive){const R=S.race,T=R.T,me=R.my,sp=me.spec;
 const di=C.driveInputs(canDrive,!!R.fin,{thr:inp.thr,brk:inp.brk,hb:inp.hb,ni:inp.nitro&&me.n>.02});
 let thr=di.thr,brk=di.brk,hb=di.hb,ni=di.ni,st=canDrive?inp.steer:0;
 if(!canDrive&&!R.fin){me.vx=0;me.vz=0;}
 if(R.fin){const cp=C.CITY.cps[R.totalCp-1];const want=Math.atan2(cp[0]-me.x,cp[1]-me.z);st=clamp(-wrapA(want-me.h)*2,-1,1);thr=.5;}
 const fx=Math.sin(me.h),fz=Math.cos(me.h),rx=Math.cos(me.h),rz=-Math.sin(me.h);
 let vf=me.vx*fx+me.vz*fz,vl=me.vx*rx+me.vz*rz;
 const sd=C.streetDist(me.x,me.z);const off=sd>2; // fora da rua: calcada/terreno
 const top=sp.top+(ni?22*sp.nitro:0);
 vf=C.longStep(vf,dt,{thr,brk,acc:sp.acc,top,ni});
 if(vf>top)vf=lerp(vf,top,1-Math.exp(-1.5*dt));
 if(off)vf*=1-.22*dt;
 if(hb)vf*=1-.32*dt;
 const grip=.96*sp.grip*(off?.82:1);
 vl*=Math.exp(-(hb?1.1:8.5)*grip*dt);
 const sf=clamp(Math.abs(vf)/10,0,1)/(1+Math.abs(vf)/75);
 me.h-=st*2.3*sf*(hb?1.6:1)*Math.sign(vf||1)*dt;
 const fx2=Math.sin(me.h),fz2=Math.cos(me.h),rx2=Math.cos(me.h),rz2=-Math.sin(me.h);
 me.vx=fx2*vf+rx2*vl;me.vz=fz2*vf+rz2*vl;
 if(ni)me.n=Math.max(0,me.n-dt*.32);
 const speed=Math.hypot(me.vx,me.vz);me.drift=Math.atan2(Math.abs(vl),Math.abs(vf)+.1);
 const drifting=me.drift>.2&&speed>13;if(drifting&&!R.fin)me.n=Math.min(1,me.n+dt*.17*clamp(me.drift*2,0,1.4));
 me.n=Math.min(1,me.n+dt*.012);
 me.x+=me.vx*dt;me.z+=me.vz*dt;
 const LIM=C.CITY.bound-12; // barreira neon em 424: bate e volta, sem sair do mapa
 for(const ax of ['x','z']){if(Math.abs(me[ax])>LIM){const sd=Math.sign(me[ax]);me[ax]=sd*LIM;const v=ax==='x'?me.vx:me.vz;
  if(v*sd>0){if(ax==='x')me.vx=-v*.35;else me.vz=-v*.35;const imp=Math.abs(v);
   if(imp>4){Snd.hit(Math.min(1,imp/25));R.shake=Math.min(1,R.shake+imp/30);spark(me.x,.6,me.z,12,me.vx,me.vz);msg('FIM DA CIDADE — VOLTA PRA RUA','#ff2bd6');}}}}
 const now=performance.now()/1000;
 // colisao com predios/conteineres (caixas alinhadas; vidro e atravessavel)
 for(const b of T.colliders){const dx=me.x-b.x,dz=me.z-b.z;if(Math.abs(dx)>b.hw+2||Math.abs(dz)>b.hd+2)continue;
  const px=b.hw+1.05-Math.abs(dx),pz=b.hd+1.05-Math.abs(dz);if(px<=0||pz<=0)continue;
  let nx=0,nz=0;if(px<pz){nx=Math.sign(dx)||1;me.x=b.x+nx*(b.hw+1.05);}else{nz=Math.sign(dz)||1;me.z=b.z+nz*(b.hd+1.05);}
  const vn=me.vx*nx+me.vz*nz;
  if(vn<0){const imp=-vn;me.vx-=nx*vn*1.35;me.vz-=nz*vn*1.35;const k=1-Math.min(.5,imp*.022);me.vx*=k;me.vz*=k;
   if(imp>3){Snd.hit(imp/25);R.shake=Math.min(1,R.shake+imp/25);spark(me.x-nx*1,.6,me.z-nz*1,10+imp|0,me.vx,me.vz);}}
  if(speed>8&&Math.random()<.6)spark(me.x-nx*1,.5,me.z-nz*1,2,me.vx,me.vz);}
 // trafego civil + quase-batida
 for(const o of world.traffic){const dx=me.x-o.x,dz=me.z-o.z;if(dx*dx+dz*dz>400)continue;const hl=o.c.len/2-1;
  const a=clamp(dx*o.tx+dz*o.tz,-hl,hl);const cx=o.x+o.tx*a,cz=o.z+o.tz*a;
  let d=Math.hypot(me.x-cx,me.z-cz),best=d;for(const s2 of [-1.4,1.4]){const px2=me.x+Math.sin(me.h)*s2,pz2=me.z+Math.cos(me.h)*s2;
   const aa=clamp((px2-o.x)*o.tx+(pz2-o.z)*o.tz,-hl,hl);best=Math.min(best,Math.hypot(px2-o.x-o.tx*aa,pz2-o.z-o.tz*aa));}
  const rad=o.c.type==='onibus'?1.35:1.05,hit=best<rad+1.0;
  if(hit){const nx=(me.x-cx)/(d||1),nz=(me.z-cz)/(d||1);const rvx=me.vx-o.tx*o.c.v,rvz=me.vz-o.tz*o.c.v;const vn=rvx*nx+rvz*nz;
   me.x+=nx*(rad+1.0-best);me.z+=nz*(rad+1.0-best);
   if(vn<0){me.vx-=nx*vn*1.5;me.vz-=nz*vn*1.5;me.vx*=.72;me.vz*=.72;const imp=-vn;
    if(now-o.hitT>.25){Snd.hit(clamp(imp/22,.2,1));R.shake=Math.min(1,R.shake+.25+imp/30);spark(cx+nx*rad,.7,cz+nz*rad,18+imp|0,me.vx,me.vz);}}o.hitT=now;o.near=0;}
  else if(best<4.3&&speed>20)o.near=o.near||now;
  else if(o.near&&best>6){if(now-o.hitT>1.5&&now-o.cool>3&&!R.fin){o.cool=now;me.n=Math.min(1,me.n+.2);msg('QUASE! +NITRO','#00e5ff');Snd.whoosh();}o.near=0;}}
 for(const e of R.ents.values()){if(e.id===S.me||!e.mesh.visible)continue;const p=e.mesh.position;const dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz);
  if(d<2.3&&d>.01){const nx=dx/d,nz=dz/d;me.x+=nx*(2.3-d)*.6;me.z+=nz*(2.3-d)*.6;const vn=me.vx*nx+me.vz*nz;
   if(vn<0){me.vx-=nx*vn*.8;me.vz-=nz*vn*.8;}if(now-(e.hitT||0)>.4){e.hitT=now;Snd.hit(.25);spark(p.x+nx*1.1,.6,p.z+nz*1.1,8,me.vx,me.vz);}}}
 me.y=0;me.pitch=0;me.wrongT=0;
 // checkpoints em sequencia, rota livre
 while(R.cps<R.totalCp){const cp=C.CITY.cps[R.cps];if(Math.hypot(cp[0]-me.x,cp[1]-me.z)>20)break;
  R.cps++;Snd.cp();if(R.cps<R.totalCp)msg('CHECKPOINT '+R.cps+'/'+R.totalCp,'#00e5ff');setCheckpointGate();}
 const cpN=C.CITY.cps[Math.min(R.cps,C.CITY.cps.length-1)];
 me.P=R.cps*10000-Math.hypot(cpN[0]-me.x,cpN[1]-me.z);
 if(resetReq){resetReq=false;if(canDrive){const A=C.CITY.avenues;
  const nx=A.reduce((a,b)=>Math.abs(b-me.x)<Math.abs(a-me.x)?b:a),nz=A.reduce((a,b)=>Math.abs(b-me.z)<Math.abs(a-me.z)?b:a);
  me.x=nx;me.z=nz;me.h=Math.atan2(cpN[0]-me.x,cpN[1]-me.z);me.vx=me.vz=0;
  S.net&&S.net.send({t:'st',x:+me.x.toFixed(2),y:0,z:+me.z.toFixed(2),h:+me.h.toFixed(3),v:0,n:me.n,r:1});me.sendT=0;}}
 if(!canDrive&&!R.fin&&inp.thr>0&&Math.random()<.7){const s=me.shape;for(const sx of [-1,1]){
  smoke.spawn(me.x-fx2*(s.L/2-.8)+rx2*sx*s.W/2,.25,me.z-fz2*(s.L/2-.8)+rz2*sx*s.W/2,-fx2*2+(Math.random()-.5)*2,.8,-fz2*2+(Math.random()-.5)*2,.9,1,3,.8,.8,.85,.3,1.2,-.3);}}
 if(drifting||(brk&&speed>20&&!R.fin)){const s=me.shape;for(const sx of [-1,1]){
  smoke.spawn(me.x-fx2*(s.L/2-.8)+rx2*sx*s.W/2,.3,me.z-fz2*(s.L/2-.8)+rz2*sx*s.W/2,(Math.random()-.5)*2,1+Math.random(),(Math.random()-.5)*2,1.2+Math.random()*.8,1.2,3.5,.75,.75,.8,.32*clamp(me.drift*3,.3,1),1.2,-.4);}}
 return {speed,vf,thr,brk,ni,drifting,off};}

function updateCamera(dt,st){const R=S.race,me=R.my;const sp=st.speed;const vh=sp>3?Math.atan2(me.vx,me.vz):me.h;const ch=prefs.cam===2?me.h:me.h+wrapA(vh-me.h)*.35*(st.vf>0?1:0);
 const port=camera.aspect<1?2.2:0;const back=(prefs.cam===1?11+sp*.03:7.3+sp*.02)+port,up=(prefs.cam===1?4.2:2.05+sp*.004)+port*.35;
 let tx,ty,tz;if(prefs.cam===2){tx=me.x+Math.sin(me.h)*1.15;ty=me.y+1.45;tz=me.z+Math.cos(me.h)*1.15;}else{tx=me.x-Math.sin(ch)*back;ty=me.y+up;tz=me.z-Math.cos(ch)*back;}
 if(!R.camPos){R.camPos=new T3.Vector3(tx,ty,tz);R.camYaw=ch;R.camY=ty;}
 if(prefs.cam===2)R.camPos.set(tx,ty,tz);else{R.camYaw+=wrapA(ch-R.camYaw)*(1-Math.exp(-6*dt));R.camY=lerp(R.camY,ty,1-Math.exp(-6*dt));R.camPos.set(me.x-Math.sin(R.camYaw)*back,R.camY,me.z-Math.cos(R.camYaw)*back);}
 R.shake=Math.max(0,R.shake-dt*2.2);const sh=R.shake*.35+(st.ni?.05:0)+(sp>60?(sp-60)*.0015:0);
 camera.position.set(R.camPos.x+(Math.random()-.5)*sh,R.camPos.y+(Math.random()-.5)*sh,R.camPos.z+(Math.random()-.5)*sh);
 const la=prefs.cam===2?14:4;camera.lookAt(me.x+Math.sin(me.h)*la,me.y+(prefs.cam===2?1.1:1.0),me.z+Math.cos(me.h)*la);
 const fov=(isTouch&&innerHeight>innerWidth?80:68)+clamp(sp*.17,0,18)+(st.ni?8:0);camera.fov=lerp(camera.fov,fov,1-Math.exp(-4*dt));camera.updateProjectionMatrix();}

/* ---------- minimapa (gira com o carro) ---------- */
let mm=null;function buildMiniMap(T){mm={T,pts:[]};if(!T.open)for(let i=0;i<T.n;i+=3)mm.pts.push([T.x[i],T.z[i]]);}
const hm=$('#hMap'),hmx=hm.getContext('2d'),spd=$('#hSpd'),spx=spd.getContext('2d');
function drawMini(){const R=S.race,me=R.my,W=hm.width,cx=W/2,cy=W/2,sc=W/(R.T.open?760:520);const fx=Math.sin(me.h),fz=Math.cos(me.h),rx=-Math.cos(me.h),rz=Math.sin(me.h);
 const P=(x,z)=>{const dx=x-me.x,dz=z-me.z;return [cx+(dx*rx+dz*rz)*sc,cy-(dx*fx+dz*fz)*sc];};
 hmx.clearRect(0,0,W,W);hmx.save();hmx.beginPath();hmx.arc(cx,cy,W/2-2,0,7);hmx.clip();hmx.fillStyle='rgba(8,4,20,.55)';hmx.fillRect(0,0,W,W);
 hmx.lineJoin='round';hmx.lineCap='round';
 if(R.T.open){hmx.strokeStyle='rgba(180,160,255,.5)';hmx.lineWidth=5;
  for(const a of C.CITY.avenues){let q1=P(a,-430),q2=P(a,430);hmx.beginPath();hmx.moveTo(q1[0],q1[1]);hmx.lineTo(q2[0],q2[1]);hmx.stroke();
   q1=P(-430,a);q2=P(430,a);hmx.beginPath();hmx.moveTo(q1[0],q1[1]);hmx.lineTo(q2[0],q2[1]);hmx.stroke();}
  if(R.cps<R.totalCp){const cp=C.CITY.cps[R.cps];const route=C.cityRoute(me.x,me.z,cp[0],cp[1]);
   hmx.beginPath();route.forEach((p,i)=>{const q=P(p.x,p.z);i?hmx.lineTo(q[0],q[1]):hmx.moveTo(q[0],q[1]);});
   hmx.strokeStyle='rgba(0,229,255,.95)';hmx.lineWidth=4;hmx.shadowColor='#00e5ff';hmx.shadowBlur=8;hmx.stroke();hmx.shadowBlur=0;
   let q=P(cp[0],cp[1]);const d=Math.hypot(q[0]-cx,q[1]-cy),mx=W/2-10;if(d>mx)q=[cx+(q[0]-cx)/d*mx,cy+(q[1]-cy)/d*mx];
   hmx.fillStyle='#ffd400';hmx.shadowColor='#ffd400';hmx.shadowBlur=10;hmx.beginPath();hmx.arc(q[0],q[1],6,0,7);hmx.fill();hmx.shadowBlur=0;}}
 else{hmx.beginPath();mm.pts.forEach((p,i)=>{const q=P(p[0],p[1]);i?hmx.lineTo(q[0],q[1]):hmx.moveTo(q[0],q[1]);});hmx.closePath();
 hmx.strokeStyle='rgba(255,255,255,.18)';hmx.lineWidth=R.T.width*sc+6;hmx.stroke();hmx.strokeStyle='rgba(180,160,255,.85)';hmx.lineWidth=3;hmx.stroke();
 if(R.cps<R.totalCp){const dest=(R.cps+1)*R.T.L/C.CP;hmx.beginPath();let started=false;
  for(let d=0;d<=dest-me.P&&d<900;d+=12){const q0=C.at(R.T,me.P+d,0),q=P(q0.x,q0.z);started?hmx.lineTo(q[0],q[1]):hmx.moveTo(q[0],q[1]);started=true;}
  hmx.strokeStyle='rgba(0,229,255,.95)';hmx.lineWidth=4;hmx.shadowColor='#00e5ff';hmx.shadowBlur=8;hmx.stroke();hmx.shadowBlur=0;
  const g=C.at(R.T,dest,0);let q=P(g.x,g.z);const d=Math.hypot(q[0]-cx,q[1]-cy),mx=W/2-10;if(d>mx)q=[cx+(q[0]-cx)/d*mx,cy+(q[1]-cy)/d*mx];hmx.fillStyle='#00e5ff';hmx.shadowColor='#00e5ff';hmx.shadowBlur=10;hmx.beginPath();hmx.arc(q[0],q[1],6,0,7);hmx.fill();hmx.shadowBlur=0;}
 {const g=R.T.open?{x:0,z:330}:C.at(R.T,0,0),q=P(g.x,g.z);hmx.fillStyle='#fff';hmx.fillRect(q[0]-4,q[1]-4,8,8);}}
 for(const e of R.ents.values()){if(e.id===S.me)continue;const p=e.mesh.position,q=P(p.x,p.z);hmx.fillStyle=C.COLORS[e.color];hmx.beginPath();hmx.arc(q[0],q[1],4.5,0,7);hmx.fill();hmx.strokeStyle='#000';hmx.lineWidth=1;hmx.stroke();}
 hmx.fillStyle=C.COLORS[S.race.ents.get(S.me)?S.race.ents.get(S.me).color:0];hmx.strokeStyle='#fff';hmx.lineWidth=2;hmx.beginPath();hmx.moveTo(cx,cy-9);hmx.lineTo(cx+6,cy+6);hmx.lineTo(cx-6,cy+6);hmx.closePath();hmx.fill();hmx.stroke();hmx.restore();}
function drawSpeed(kmh,n,gear){const W=spd.width,c=W/2;spx.clearRect(0,0,W,W);const a0=Math.PI*.75,a1=Math.PI*2.25,f=clamp(kmh/340,0,1);
 spx.lineCap='round';spx.lineWidth=12;spx.strokeStyle='rgba(255,255,255,.12)';spx.beginPath();spx.arc(c,c,c-16,a0,a1);spx.stroke();
 const g=spx.createLinearGradient(0,W,W,0);g.addColorStop(0,'#00e5ff');g.addColorStop(.6,'#7c4dff');g.addColorStop(1,'#ff2bd6');spx.strokeStyle=g;spx.shadowColor='#ff2bd6';spx.shadowBlur=14;spx.beginPath();spx.arc(c,c,c-16,a0,a0+(a1-a0)*f);spx.stroke();spx.shadowBlur=0;
 spx.fillStyle='#fff';spx.textAlign='center';spx.font='italic 900 '+(W*.27|0)+'px system-ui,sans-serif';spx.fillText(Math.round(kmh),c,c+W*.08);spx.font='700 '+(W*.07|0)+'px system-ui';spx.fillStyle='#a79fc0';spx.fillText('KM/H',c,c+W*.19);
 spx.font='italic 900 '+(W*.1|0)+'px system-ui';spx.fillStyle='#ffd400';spx.fillText(gear,c,c-W*.2);}
let lastPos=-1,lastBoard='';
function hud(st,dt){const R=S.race,me=R.my,now=srvNow();const rt=now-R.goAt;
 const lap=Math.min(R.laps,Math.floor(R.cps/C.CP)+1);$('#hLap').textContent=R.T.open?('CHECKPOINT '+Math.min(R.cps+1,R.totalCp)+'/'+R.totalCp):(R.laps===1?'SPRINT':'VOLTA '+lap+'/'+R.laps);
 $('#hTime').textContent=fmt(R.fin?R.fin.time:Math.max(0,rt));
 let pos=R.rank.indexOf(S.me)+1;if(pos<1)pos=R.ents.size;if(pos!==lastPos){lastPos=pos;$('#hPos').innerHTML=`<b>${pos}</b><span>/${R.ents.size}</span><small>POSIÇÃO</small>`;}
 if(innerWidth>760){const b=R.rank.slice(0,10).map((id,i)=>{const e=R.ents.get(id);return e?`<div class="${id===S.me?'me':''}"><em>${i+1}</em><span class="dot" style="background:${C.COLORS[e.color]}"></span>${esc(e.name)}${e.fin?' 🏁':''}</div>`:'';}).join('');if(b!==lastBoard){lastBoard=b;$('#hBoard').innerHTML=b;}}
 const kmh=st.speed*3.6;const bands=[0,14,27,40,54,70,999];let gi=0;while(st.speed>bands[gi+1])gi++;drawSpeed(kmh,me.n,st.vf<-1?'R':String(gi+1));
 const ni=$('#hNitro');ni.firstChild.style.width=(me.n*100).toFixed(1)+'%';ni.classList.toggle('full',me.n>.98);
 // seta para o próximo checkpoint
 const arrow=$('#hArrow');if(R.cps<R.totalCp&&!R.fin&&rt>0){const g=R.T.open?{x:C.CITY.cps[R.cps][0],z:C.CITY.cps[R.cps][1]}:C.at(R.T,(R.cps+1)*R.T.L/C.CP,0);const dx=g.x-me.x,dz=g.z-me.z;const f=dx*Math.sin(me.h)+dz*Math.cos(me.h),r=-dx*Math.cos(me.h)+dz*Math.sin(me.h);arrow.style.transform=`rotate(${Math.atan2(r,f)}rad)`;arrow.style.display='';}else arrow.style.display='none';
 // contagem
 const cd=$('#hCount');if(rt<0){const n=Math.ceil(-rt/1000);if(n<=3){cd.textContent=n;if(n!==R.lastBeep){R.lastBeep=n;Snd.beep(false);}}else cd.textContent='';}
 else if(rt<900){cd.textContent='GO!';if(R.lastBeep!==0){R.lastBeep=0;Snd.beep(true);}}else cd.textContent='';
 $('#hWrong').classList.toggle('hidden',me.wrongT<1.2);
 if(R.msgT>0){R.msgT-=dt;if(R.msgT<=0)$('#hMsg').style.opacity=0;}
 drawMini();
 // linhas de velocidade + borrão leve
 const W=fxC.width,H=fxC.height;fx.clearRect(0,0,W,H);const amt=clamp((st.speed-38)/40,0,1)+(st.ni?.5:0);
 if(amt>0){const vg=fx.createRadialGradient(W/2,H/2,Math.min(W,H)*.34,W/2,H/2,Math.max(W,H)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(4,2,14,'+(.34*amt)+')');fx.fillStyle=vg;fx.fillRect(0,0,W,H);fx.strokeStyle=st.ni?'rgba(140,200,255,'+(.2*amt)+')':'rgba(255,255,255,'+(.13*amt)+')';fx.lineWidth=1.5;fx.beginPath();for(let i=0;i<26*amt;i++){const a=Math.random()*Math.PI*2,r0=Math.max(W,H)*(.32+Math.random()*.2),r1=r0+30+Math.random()*90*amt;fx.moveTo(W/2+Math.cos(a)*r0,H/2+Math.sin(a)*r0*.75);fx.lineTo(W/2+Math.cos(a)*r1,H/2+Math.sin(a)*r1*.75);}fx.stroke();}}
function labels(){const R=S.race;const v=new T3.Vector3();for(const e of R.ents.values()){if(!e.label)continue;const p=e.mesh.position;v.set(p.x,p.y+2.3,p.z);const d=v.distanceTo(camera.position);v.project(camera);
 const vis=v.z<1&&d<140&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1;e.label.style.display=vis?'':'none';if(vis){e.label.style.left=((v.x+1)/2*innerWidth)+'px';e.label.style.top=((1-v.y)/2*innerHeight)+'px';e.label.style.opacity=clamp(1.4-d/100,0,1);}}}
function drawRemote(dt){const R=S.race,rt=srvNow()-130;
 for(const e of R.ents.values()){if(e.id===S.me)continue;const b=e.buf;if(!b.length)continue;let a=b[0],c=b[b.length-1],x,y,z,h,v=c.v,n=c.n;
  if(rt>=c.t){const ex=Math.min(.25,(rt-c.t)/1000);x=c.x+Math.sin(c.h)*c.v*ex;z=c.z+Math.cos(c.h)*c.v*ex;y=c.y;h=c.h;}
  else{for(let i=b.length-1;i>0;i--)if(b[i-1].t<=rt){a=b[i-1];c=b[i];break;}const f=clamp((rt-a.t)/((c.t-a.t)||1),0,1);x=lerp(a.x,c.x,f);y=lerp(a.y,c.y,f);z=lerp(a.z,c.z,f);h=a.h+wrapA(c.h-a.h)*f;v=lerp(a.v,c.v,f);}
  const m=e.mesh;let gy=0;if(!R.T.open){const sl=C.at(R.T,C.locate(R.T,x,z,e.li==null?-1:e.li,10).along,0);e.li=sl.i;gy=sl.y;m.rotation.x=-Math.atan(sl.slope);}else m.rotation.x=0;
  m.position.set(x,gy,z);m.rotation.y=h; // y sempre do chao local: carro nunca flutua
  const nit=e.lastN!=null&&n<e.lastN-.001&&v>25;e.lastN=n;m.userData.fl.forEach(f=>{f.visible=nit;f.scale.set(.2,1.4+Math.random()*1.4,.2);});}}
function placeMe(st,dt){const R=S.race,me=R.my,e=R.ents.get(S.me);if(!e)return;const m=e.mesh;m.position.set(me.x,me.y,me.z);
 me.roll=lerp(me.roll,clamp(-inp.steer*st.speed*.004,-.08,.08)+(st.drifting?-Math.sign(inp.steer)*.03:0),.15);m.rotation.set(me.pitch,me.h,me.roll,'YXZ');
 m.userData.fl.forEach(f=>{f.visible=st.ni;f.scale.set(.2+Math.random()*.1,1.5+Math.random()*1.6,.2);f.material.color.setHSL(.58+Math.random()*.06,1,.6);});
 if(m.userData.tail&&m.userData.tail.material)m.userData.tail.material.opacity=st.brk>0||inp.hb?1:.45;if(st.ni&&Math.random()<.5){const s=me.shape;for(const sx of [-.32,.32])sparks.spawn(me.x-Math.sin(me.h)*(s.L/2+.8)+Math.cos(me.h)*sx,me.y+.42,me.z-Math.cos(me.h)*(s.L/2+.8)-Math.sin(me.h)*sx,-me.vx*.2,0,-me.vz*.2,.15,.5,-1,.4,.6,1,.8,2,0);}}
function raceUpdate(dt,t){const R=S.race,me=R.my;const rt=(srvNow()-R.goAt);const can=rt>=0&&!R.fin;
 const st=physics(dt,can);placeMe(st,dt);drawRemote(dt);world.update(dt,t,rt/1000);updateCamera(dt,st);hud(st,dt);labels();
 me.sendT-=dt;if(me.sendT<=0&&rt>=0&&!R.fin){me.sendT=.05;S.net&&S.net.send({t:'st',x:+me.x.toFixed(2),y:+me.y.toFixed(2),z:+me.z.toFixed(2),h:+me.h.toFixed(3),v:+Math.hypot(me.vx,me.vz).toFixed(1),n:+me.n.toFixed(3)});}
 const bands=[0,14,27,40,54,70,999];let gi=0;const sp=Math.abs(st.vf);while(sp>bands[gi+1])gi++;const rpm=clamp((sp-bands[gi])/(bands[gi+1]-bands[gi]),0,1)*.75+.2+(rt<0?inp.thr*.5:0);
 Snd.engine(rpm,Math.max(st.thr,rt<0?inp.thr:0),true);Snd.loops(st.drifting?clamp(me.drift*2,.3,1):(st.brk&&st.speed>20?.5:0),st.ni?1:0,clamp(st.speed/80,0,1),st.off&&st.speed>5?clamp(st.speed/40,0,1):0);}

/* ======================= LAÇO PRINCIPAL ======================= */
const PROF={u:0,p:0,r:0,n:0};let last=performance.now(),acc=0,frames=0,prT=0;
function frame(){requestAnimationFrame(frame);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000;
 if(glLost)return;
 try{
 readInput(dt);
 if(S.screen==='race'&&S.race&&world){let left=dt;while(left>0){const h=Math.min(left,1/60);if(left===dt)raceUpdate(h,t);else{physics(h,(srvNow()-S.race.goAt)>=0&&!S.race.fin);}left-=h;}}
 else{showcase(dt,t);fx.clearRect(0,0,fxC.width,fxC.height);}
 const tA=performance.now();smoke.update(dt);sparks.update(dt);Snd.music();
 if(chamMats.size){const hue=(t*.045)%1;for(const m of chamMats)m.color.setHSL(hue,.85,.55);}
 const tB=performance.now();if(!window.__neonNoRender)renderer.render(scene,camera);const tC=performance.now();PROF.u+=tA-now;PROF.p+=tB-tA;PROF.r+=tC-tB;PROF.n++;
 if(frameErrs)frameErrs=0;
 }catch(err){frameErrs++;if(frameErrs===3)glOverlay('Algo travou nos gráficos do jogo ('+(err&&err.message||err)+'). Recarregue pra continuar — se repetir, baixe a Qualidade gráfica no menu.',true);return;}
 acc+=dt;frames++;if(acc>=1.5){const fps=frames/acc;acc=0;frames=0;
  if(fps<45&&PR>.6){PR=Math.max(.6,PR-.15);renderer.setPixelRatio(PR);resize();}else if(fps>58&&PR<MAXPR()&&now-prT>4000){prT=now;PR=Math.min(MAXPR(),PR+.1);renderer.setPixelRatio(PR);resize();}}}
window.__neon={S,C,PROF,keys,step(n,h){for(let i=0;i<n;i++){readInput(h);if(S.screen==='race'&&S.race)raceUpdate(h,performance.now()/1000);smoke.update(h);sparks.update(h);}},get world(){return world;},get PR(){return PR;}};
showMenu();requestAnimationFrame(frame);
document.addEventListener('pointerdown',()=>Snd.resume(),{once:true});
})();
