import * as THREE from './three-mod.js';
import {Reflector} from './tj-reflector.js';
import {EffectComposer} from './tj-composer.js';
import {RenderPass} from './tj-renderpass.js';
import {UnrealBloomPass} from './tj-bloom.js';
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MOBILE=matchMedia('(pointer:coarse)').matches;
const MAPS={cidade:['Centro Metropolitano','🌆',0x0b111c,'wet'],rodovia:['Rodovia Costeira','🛣️',0x0a1822,'dry'],gelo:['Passagem Glacial','❄️',0x5a7488,'ice'],terra:['Cânion de Terra','🏜️',0x3a2620,'dirt'],porto:['Docas Industriais','⚓',0x0a1d28,'wet'],serra:['Serra da Neblina','⛰️',0x1b2630,'dry']};
const CARS=['Vector R','Spectra GT','Vortex S','Falcon XR','Nomad V8','Phantom X'],COLORS=[0x254bb9,0xc93135,0xe9bb45,0xededed,0x262d39,0x3b928c];
let map='cidade',model=0,me=null,ws=null,state='menu',goAt=0,total=1600,rank=[],carData=[],progress=0,vel=0,nitro=1,lane=0,camMode=0,ready=false,isHost=false;
const keys=new Set(),touch=new Set();

/* ---------- Menu primeiro (funciona mesmo se o WebGL falhar) ---------- */
for(const [id,v] of Object.entries(MAPS)){const b=document.createElement('button');b.type='button';b.textContent=v[1]+' '+v[0];if(id===map)b.classList.add('on');
 b.onclick=()=>{map=id;document.querySelectorAll('#maps button').forEach(x=>x.classList.remove('on'));b.classList.add('on');try{buildWorld();}catch(e){}};$('maps').append(b);}
CARS.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.textContent=n;if(!i)b.classList.add('on');
 b.onclick=()=>{model=i;document.querySelectorAll('#models button').forEach(x=>x.classList.remove('on'));b.classList.add('on');try{setPlayer(COLORS[i],i);}catch(e){}};$('models').append(b);});
function show(s){state=s;$('menu').classList.toggle('hidden',s!=='menu');$('lobby').classList.toggle('hidden',s!=='lobby');$('result').classList.toggle('hidden',s!=='result');$('hud').classList.toggle('hidden',s!=='race');$('touch').classList.toggle('hidden',!(s==='race'&&MOBILE));}
const msg=s=>{$('error').textContent=s;};
const send=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));};
function connect(first){audioStart();if(ws){ws.onclose=null;ws.close();}msg('Conectando…');
 ws=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/corrida-ws');
 ws.onopen=()=>{msg('');send(first);};
 ws.onerror=()=>msg('Não conectou ao servidor da corrida (/corrida-ws). Confira se server.js tem require(\'./corrida\').attach(srv).');
 ws.onclose=()=>{if(state==='race')$('msg').textContent='Conexão perdida';};
 ws.onmessage=e=>{try{onMsg(JSON.parse(e.data));}catch(err){console.error(err);}};}
const base=()=>({name:$('name').value,map,mode:$('mode').value,model});
$('solo').onclick=()=>connect({t:'solo',...base()});
$('create').onclick=()=>connect({t:'create',...base()});
$('join').onclick=()=>connect({t:'join',...base(),code:$('code').value.trim().toUpperCase()});
$('ready').onclick=()=>{ready=!ready;$('ready').classList.toggle('on',ready);send({t:'ready',ready});};
$('start').onclick=()=>send({t:'go'});
$('leave').onclick=$('menuBtn').onclick=()=>{if(ws){ws.onclose=null;ws.close();}ws=null;show('menu');};
$('again').onclick=()=>send({t:'again'});

/* ---------- Renderizador ---------- */
const renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:!MOBILE,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setPixelRatio(Math.min(devicePixelRatio,MOBILE?1:1.5));
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(68,1,.1,900);scene.fog=new THREE.FogExp2(0x0e1924,.0045);
scene.add(new THREE.HemisphereLight(0x9fb8e0,0x17151c,1.4));
const moon=new THREE.DirectionalLight(0xcfe0ff,1.6);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-40,right:40,top:40,bottom:-40,far:160});moon.shadow.normalBias=.03;scene.add(moon,moon.target);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.35,.4,.8);composer.addPass(bloom);
function resize(){renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();

/* Texturas procedurais: ruído multiescala -> cor, normal, rugosidade e AO */
function pbr(kind){const N=256,h=new Float32Array(N*N);const rnd=(x,y)=>{x&=63;y&=63;let n=Math.imul(x+3,374761393)+Math.imul(y+7,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;};
 const noise=(x,y,s)=>{const X=x/s,Y=y/s,a=Math.floor(X),b=Math.floor(Y),u=X-a,v=Y-b,f=t=>t*t*(3-2*t);const p=N/s;const R=(i,j)=>rnd(((i%p)+p)%p+s,((j%p)+p)%p+s*3);return(1-f(u))*(1-f(v))*R(a,b)+f(u)*(1-f(v))*R(a+1,b)+(1-f(u))*f(v)*R(a,b+1)+f(u)*f(v)*R(a+1,b+1);};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)h[y*N+x]=.45*noise(x,y,64)+.35*noise(x,y,16)+.2*noise(x,y,4);
 const mk=fn=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),d=g.createImageData(N,N);for(let i=0;i<N*N;i++){const v=fn(i);d.data[i*4]=v[0];d.data[i*4+1]=v[1];d.data[i*4+2]=v[2];d.data[i*4+3]=255;}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,12);t.anisotropy=8;return t;};
 const col={wet:[38,40,46],dry:[60,61,64],ice:[170,198,214],dirt:[112,72,44]}[kind];
 const map=mk(i=>col.map(c=>clamp(c+(h[i]-.5)*70+((h[i]*997)%1>.93?25:0),0,255)));map.colorSpace=THREE.SRGBColorSpace;
 const normalMap=mk(i=>{const x=i%N,y=(i/N)|0;const dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];const nx=-dx*4,ny=-dy*4,l=Math.hypot(nx,ny,1);return[(nx/l*.5+.5)*255,(ny/l*.5+.5)*255,(1/l*.5+.5)*255];});
 const roughnessMap=mk(i=>{const v=kind==='wet'?(h[i]<.47?30:170):kind==='ice'?40:kind==='dirt'?240:200;return[v,v,v];});
 const aoMap=mk(i=>{const v=clamp(150+h[i]*105,0,255);return[v,v,v];});
 return{map,normalMap,roughnessMap,aoMap};}
const TEX={};const tex=k=>TEX[k]||(TEX[k]=pbr(k));

/* Céu HDRI procedural (panorama equiretangular gerado + PMREM) */
const pmrem=new THREE.PMREMGenerator(renderer);
function sky(top,hor){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,top);gr.addColorStop(.5,hor);gr.addColorStop(.56,'#3a3036');gr.addColorStop(1,'#07090d');g.fillStyle=gr;g.fillRect(0,0,1024,512);
 for(let i=0;i<220;i++){g.globalAlpha=Math.random()*.8;g.fillStyle='#fff';g.fillRect(Math.random()*1024,Math.random()*220,1,1);}
 for(let i=0;i<500;i++){g.globalAlpha=.3+Math.random()*.6;g.fillStyle=['#ffd9a0','#bcd8ff','#ffb27a'][i%3];g.fillRect(Math.random()*1024,250+Math.random()*30,2,2);}
 g.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;scene.background=t;if(scene.environment)scene.environment.dispose();scene.environment=pmrem.fromEquirectangular(t).texture;}

/* ---------- Objetos ---------- */
const BOX=new THREE.BoxGeometry(1,1,1);const M=(c,m=.1,r=.7)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r});
function box(p,w,h,d,x,y,z,mat,sh=true){const o=new THREE.Mesh(BOX,mat);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;p.add(o);return o;}
const glass=M(0x101820,.6,.08),chrome=M(0xc8d0d8,1,.2),rubber=M(0x111111,0,.9),headM=new THREE.MeshBasicMaterial({color:0xfff1cc}),tailM=new THREE.MeshBasicMaterial({color:0xff1a10}),lineW=new THREE.MeshBasicMaterial({color:0xdddddd}),lineY=new THREE.MeshBasicMaterial({color:0xd9b44a}),lampM=new THREE.MeshBasicMaterial({color:0xffd59a});
function car(color,mi){const g=new THREE.Group(),paint=new THREE.MeshPhysicalMaterial({color,metalness:.6,roughness:.28,clearcoat:1,clearcoatRoughness:.08});
 const L=[4.4,4.6,4.3,4.5,4.9,4.7][mi],H=[.62,.55,.6,.58,.7,.5][mi];
 box(g,2,H,L,0,.35+H/2,0,paint);box(g,1.9,.3,L*.35,0,.5+H+.0,-L*.28,paint);
 const cab=box(g,1.7,.55,L*.45,0,.62+H+.1,.2,glass);cab.scale.x=1.65;
 box(g,1.6,.08,L*.38,0,.92+H+.12,.25,paint);
 if(mi%2===0){box(g,1.9,.07,.45,0,1.35+H*.4,L/2-.15,paint);box(g,.08,.35,.08,-.75,1.1+H*.3,L/2-.15,chrome);box(g,.08,.35,.08,.75,1.1+H*.3,L/2-.15,chrome);}
 const wg=new THREE.CylinderGeometry(.42,.42,.3,20),rg=new THREE.CylinderGeometry(.3,.3,.32,10);g.wheels=[];
 for(const sx of[-1,1])for(const z of[-L*.32,L*.32]){const w=new THREE.Mesh(wg,rubber);w.rotation.z=Math.PI/2;w.position.set(sx*1.0,.42,z);w.castShadow=true;g.add(w);const r=new THREE.Mesh(rg,chrome);r.rotation.z=Math.PI/2;r.position.copy(w.position);g.add(r);g.wheels.push(w,r);}
 for(const x of[-.7,.7]){box(g,.45,.14,.05,x,.45+H*.7,-L/2-.02,headM,false);box(g,.5,.16,.05,x,.45+H*.75,L/2+.02,tailM,false);}
 box(g,1.7,.05,L*.85,0,.18,0,new THREE.MeshBasicMaterial({color:0x2a6cff}),false); // neon sob chassi
 return g;}
let player=car(COLORS[0],0);scene.add(player);
function setPlayer(c,mi){scene.remove(player);player=car(c,mi);scene.add(player);addCones();}
// Luz volumétrica dos faróis (cones aditivos) + spot real
let cones=[];function addCones(){cones=[];for(const x of[-.7,.7]){const c=new THREE.Mesh(new THREE.ConeGeometry(2.4,16,18,1,true),new THREE.MeshBasicMaterial({color:0xfff0cc,transparent:true,opacity:.035,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));c.rotation.x=Math.PI/2;c.position.set(x,.8,-10.2);player.add(c);cones.push(c);}
 const s=new THREE.SpotLight(0xfff0d0,60,45,.45,.6,1.5);s.position.set(0,1,-2);s.target.position.set(0,0,-20);player.add(s,s.target);}
addCones();

const world=new THREE.Group();scene.add(world);let segs=[],reflector=null;const SEG=120,NSEG=6;
function building(p,x,z,i,side){const h=14+((i*37)%55),w=14+(i%3)*4,d=16+(i%4)*5;const wall=M([0x4a4e57,0x5a5148,0x3d4652,0x585a5f][i%4],.05,.85);box(p,w,h,d,x+side*w/2,h/2,z,wall);
 const win=new THREE.MeshBasicMaterial({color:[0xe8cf9a,0xbcd2ee,0xf0dcb0][i%3]});
 for(let y=4;y<h-3;y+=4)for(let k=-d/2+2;k<d/2-1;k+=3)if((i*13+y*7+k*5|0)%4!==0)box(p,.05,2,1.6,x-side*.03,y,z+k,win,false);
 box(p,.2,3.2,d,x-side*.1,1.6,z,new THREE.MeshBasicMaterial({color:[0xffb070,0xf5e3c0,0x9fd0ff][i%3]}),false);} // vitrine térrea
function segment(j){const g=new THREE.Group();world.add(g);const type=MAPS[map][3],t=tex(type);
 const road=new THREE.Mesh(new THREE.PlaneGeometry(24,SEG),new THREE.MeshStandardMaterial({...t,color:0xffffff,roughness:1,metalness:type==='wet'?.2:0,aoMapIntensity:.8,normalScale:new THREE.Vector2(1.2,1.2)}));
 road.geometry.setAttribute('uv2',road.geometry.attributes.uv);road.rotation.x=-Math.PI/2;road.position.set(0,0,-SEG/2);road.receiveShadow=true;g.add(road);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,SEG),M({cidade:0x2a2b2e,porto:0x24282c,rodovia:0x1d2a1c,gelo:0xd8e6ee,terra:0x7a4f35,serra:0x1c2b1c}[map],0,1));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.05,-SEG/2);ground.receiveShadow=true;g.add(ground);
 for(const s of[-1,1]){box(g,.25,.02,SEG,s*11.3,.02,-SEG/2,lineW,false);if(map==='cidade'||map==='porto')box(g,4,.3,SEG,s*14,.15,-SEG/2,M(0x77777a,0,.9),false);}
 for(let z=-5;z>-SEG;z-=10){box(g,.2,.02,4,-.25,.02,z,lineY,false);box(g,.2,.02,4,.25,.02,z,lineY,false);for(const s of[-1,1])box(g,.15,.02,3,s*5.6,.02,z,lineW,false);}
 for(let i=0;i<5;i++){const z=-i*24-12;for(const s of[-1,1]){const x=s*17,id=j*10+i*2+(s>0);
  if(map==='cidade'||map==='porto'){if(map==='porto'&&i%2)box(g,6,5.5,12,s*22,2.75,z,M([0xa0402a,0x2a5a8a,0x7a7a2a][id%3],.3,.6));else building(g,x,z,id,s);}
  else if(map==='gelo'||map==='serra'){const tr=new THREE.Mesh(new THREE.ConeGeometry(3,11,8),M(map==='gelo'?0xdbe9ef:0x1e3a26,0,.9));tr.position.set(s*(16+(id%3)*4),5.5,z);tr.castShadow=true;g.add(tr);}
  else if(map==='terra'){box(g,10,6+(id%4)*3,12,s*22,3,z,M(0x8a5534,0,1));}
  else{box(g,.4,1,SEG/5,s*12.6,.5,z,chrome,false);}
  if(i%2===0){box(g,.18,8,.18,s*12.8,4,z,M(0x333a40,.6,.5),false);box(g,2.6,.15,.2,s*11.6,8,z,M(0x333a40,.6,.5),false);box(g,.8,.12,.4,s*10.6,7.9,z,lampM,false);}}}
 return g;}
function buildWorld(){world.clear();segs=[];for(let j=0;j<NSEG;j++)segs.push(segment(j));
 const fogC=MAPS[map][2];scene.fog.color.set(fogC);scene.fog.density={serra:.012,gelo:.008,terra:.006}[map]||.0045;
 sky({cidade:'#050b18',porto:'#06101a',rodovia:'#0a1526',gelo:'#5d7c98',terra:'#2a1a28',serra:'#0e1620'}[map],{cidade:'#3b3a4c',porto:'#2a3a48',rodovia:'#4a4060',gelo:'#c9d6e0',terra:'#a0603a',serra:'#3a4a54'}[map]);
 if(reflector){scene.remove(reflector);reflector.dispose();reflector=null;}
 if(MAPS[map][3]==='wet'&&!MOBILE){reflector=new Reflector(new THREE.PlaneGeometry(22,160),{textureWidth:512,textureHeight:512,clipBias:.003,color:0x777777});reflector.rotation.x=-Math.PI/2;reflector.position.set(0,-.01,-70);scene.add(reflector);
  world.traverse(o=>{if(o.material&&o.material.map===tex('wet').map){o.material.transparent=true;o.material.opacity=.82;o.position.y=.005;}});}}
buildWorld();
// Partículas: chuva / neve / poeira
const PN=MOBILE?250:700,pos=new Float32Array(PN*3);for(let i=0;i<PN;i++){pos[i*3]=(Math.random()-.5)*60;pos[i*3+1]=Math.random()*30;pos[i*3+2]=-Math.random()*80+10;}
const pgeo=new THREE.BufferGeometry();pgeo.setAttribute('position',new THREE.BufferAttribute(pos,3));const parts=new THREE.Points(pgeo,new THREE.PointsMaterial({size:.12,transparent:true,opacity:.55,depthWrite:false}));scene.add(parts);
// Fumaça de drift / chama de nitro
const smoke=[];const smokeM=new THREE.SpriteMaterial({color:0xcccccc,transparent:true,opacity:.35,depthWrite:false});for(let i=0;i<30;i++){const s=new THREE.Sprite(smokeM.clone());s.visible=false;scene.add(s);smoke.push(s);}
const flame=new THREE.Mesh(new THREE.ConeGeometry(.18,1.2,10),new THREE.MeshBasicMaterial({color:0x66aaff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending}));flame.rotation.x=-Math.PI/2;scene.add(flame);
// Rastros de motion blur (linhas de velocidade)
const streaks=new THREE.Group();scene.add(streaks);for(let i=0;i<40;i++){const s=new THREE.Mesh(new THREE.PlaneGeometry(.05,6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));s.rotation.x=-Math.PI/2;s.userData={x:(Math.random()-.5)*20,y:.5+Math.random()*5,z:-Math.random()*60};streaks.add(s);}
// Correção de cor (vinheta + contraste) via CSS-filter-free shader simples: tonemapping ACES + exposição por mapa
const EXPO={cidade:1.15,porto:1.1,rodovia:1.2,gelo:.85,terra:1,serra:1.05};

/* ---------- Áudio procedural ---------- */
let AC=null,osc,gain,filt;function audioStart(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();osc=AC.createOscillator();osc.type='sawtooth';filt=AC.createBiquadFilter();filt.type='lowpass';filt.frequency.value=700;gain=AC.createGain();gain.gain.value=0;osc.connect(filt).connect(gain).connect(AC.destination);osc.start();}catch(_){}}
function beep(f){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;g.gain.setValueAtTime(.12,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.35);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.4);}

/* ---------- Rede ---------- */
const others=new Map();
function onMsg(m){
 if(m.t==='welcome')me=m.id;
 if(m.t==='error')msg(m.message);
 if(m.t==='lobby'){isHost=m.host===me;$('roomcode').textContent=m.code;$('players').replaceChildren(...m.players.map(p=>{const d=document.createElement('div');d.textContent=(p.id===m.host?'★ ':'')+p.name+' · '+CARS[p.model]+(p.ready?'  ✓ pronto':'');return d;}));$('start').classList.toggle('hidden',!isHost);show('lobby');}
 if(m.t==='start'){map=m.map;total=m.total;goAt=Date.now()+(m.goAt-Date.now());progress=0;vel=0;lane=0;nitro=1;rank=[];carData=[];lastCd=9;$('msg').textContent='';
  for(const c of others.values())scene.remove(c);others.clear();buildWorld();renderer.toneMappingExposure=EXPO[map];
  for(const p of m.players){if(p.id===me){setPlayer(COLORS[p.model],p.model);lane=p.x;progress=p.progress;player.position.x=lane;continue;}
   const c=car(parseInt(p.color.slice(1),16),p.model);c.userData={x:p.x,p:p.progress};c.position.set(p.x,0,4-(p.progress-progress));scene.add(c);others.set(p.id,c);}
  startProgress=progress;show('race');}
 if(m.t==='state'){carData=m.cars;rank=m.ranking;const q=carData.find(c=>c[0]===me);if(q){lane=q[1];progress=q[2];vel=q[3];nitro=q[5];}}
 if(m.t==='results'){$('results').replaceChildren(...m.rows.map(r=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td>';tr.children[0].textContent=r.place+'º';tr.children[1].textContent=r.name+(r.id===me?' (você)':'');tr.children[2].textContent=r.time?(r.time/1000).toFixed(2)+' s':'—';return tr;}));show('result');}}
let startProgress=0,lastCd=9;

/* ---------- Controles ---------- */
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select'))return;keys.add(e.code);if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.code==='KeyR')send({t:'reset'});if(e.code==='KeyC')camMode=(camMode+1)%2;});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();touch.add(k);});for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>touch.delete(k));});
function input(){const gp=(navigator.getGamepads&&navigator.getGamepads()[0])||null;const ax=gp?gp.axes[0]:0,bt=i=>gp&&gp.buttons[i]&&gp.buttons[i].pressed;const has=(...c)=>c.some(k=>keys.has(k)||touch.has(k));
 return{gas:has('KeyW','ArrowUp','gas')||bt(7)||bt(0),brake:has('KeyS','ArrowDown','brake')||bt(6),left:has('KeyA','ArrowLeft','left')||ax<-.35,right:has('KeyD','ArrowRight','right')||ax>.35,nitro:has('ShiftLeft','ShiftRight','nitro')||bt(1),drift:has('Space','ControlLeft','drift')||bt(2)};}

/* ---------- HUD ---------- */
const sc=$('speed').getContext('2d'),mc=$('mini').getContext('2d');
function hud(){const now=Date.now(),t=Math.max(0,(now-goAt)/1000),kmh=Math.round(vel*3.6);
 $('timer').textContent=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t%1*100)).padStart(2,'0');
 $('pos').innerHTML=(Math.max(1,rank.indexOf(me)+1))+'/'+(carData.length||10)+'<small>POSIÇÃO</small>';
 const laps=total===3600?3:1;$('lap').textContent='VOLTA '+Math.min(laps,1+Math.floor(Math.max(0,progress)/(total/laps)))+'/'+laps;
 $('nitro').firstElementChild.style.width=nitro*100+'%';
 const cd=Math.ceil((goAt-now)/1000);$('count').textContent=cd>0&&cd<=3?cd:(cd>-1&&cd<=0?'GO!':'');if(cd!==lastCd&&cd>=0&&cd<=3){beep(cd?440:880);lastCd=cd;}
 sc.clearRect(0,0,220,220);sc.save();sc.translate(110,110);sc.lineWidth=7;sc.strokeStyle='#c8b47a';sc.beginPath();sc.arc(0,0,88,.75*Math.PI,2.25*Math.PI);sc.stroke();
 sc.fillStyle='#e6d5aa';sc.font='bold 13px system-ui';sc.textAlign='center';for(let i=0;i<=8;i++){const a=(.75+i/8*1.5)*Math.PI;sc.fillText(i*40,Math.cos(a)*66,Math.sin(a)*66+4);}
 const a=(.75+clamp(kmh/320,0,1)*1.5)*Math.PI;sc.strokeStyle='#ff4a2a';sc.lineWidth=4;sc.beginPath();sc.moveTo(0,0);sc.lineTo(Math.cos(a)*80,Math.sin(a)*80);sc.stroke();
 sc.fillStyle='#fff';sc.font='bold 30px system-ui';sc.fillText(kmh,0,42);sc.font='11px system-ui';sc.fillText('KM/H',0,58);sc.restore();
 mc.clearRect(0,0,220,220);mc.strokeStyle='#8d97a2';mc.lineWidth=26;mc.beginPath();mc.moveTo(110,220);mc.lineTo(110,0);mc.stroke();
 for(const c of carData){const dz=(c[2]-progress)*.6;if(Math.abs(dz)>105)continue;mc.fillStyle=c[0]===me?'#4dff8a':'#ff7a3a';mc.beginPath();mc.arc(110+(c[1])*1.6,130-dz,c[0]===me?7:5,0,7);mc.fill();}}

/* ---------- Loop ---------- */
let last=performance.now(),sendT=0,shake=0,smokeI=0;const tmp=new THREE.Vector3();
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000);last=t;const I=input();
 if(state==='race'){sendT+=dt;if(sendT>.05){sendT=0;send({t:'input',...I});}
  const k=Math.min(1,dt*10);player.position.x+=(lane-player.position.x)*k;player.position.z=0;
  const steer=(I.left?1:0)-(I.right?1:0);player.rotation.y+=(steer*(I.drift?.35:.12)-player.rotation.y)*k;
  // O mundo se desloca para +Z conforme o progresso: o carro sempre anda para a frente (-Z).
  const off=((progress%SEG)+SEG)%SEG;segs.forEach((s,i)=>s.position.z=-(i-1)*SEG+off);
  for(const [id,c] of others){const d=carData.find(q=>q[0]===id);if(!d)continue;c.position.x+=(d[1]-c.position.x)*k;const tz=-(d[2]-progress);c.position.z+=(tz-c.position.z)*k;c.rotation.y=d[4];c.visible=c.position.z>-300&&c.position.z<40;}
  for(const w of player.wheels)w.rotation.x-=vel*dt*2.4;
  if(I.drift&&vel>15){const s=smoke[smokeI++%smoke.length];s.visible=true;s.position.set(player.position.x+(Math.random()-.5)*2,.4,player.position.z+2);s.scale.setScalar(1);s.material.opacity=.4;}
  flame.visible=I.nitro&&nitro>0&&vel>5;flame.position.set(player.position.x,.5,player.position.z+2.5+Math.random()*.2);
  if(AC){osc.frequency.setTargetAtTime(55+vel*4.5+(I.gas?20:0),AC.currentTime,.06);gain.gain.setTargetAtTime(.035,AC.currentTime,.2);}
  hud();}
 else{player.rotation.y+=dt*.3;if(AC)gain.gain.setTargetAtTime(0,AC.currentTime,.2);}
 for(const s of smoke)if(s.visible){s.position.z+=vel*dt*.9;s.scale.multiplyScalar(1+dt*1.5);s.material.opacity-=dt*.35;if(s.material.opacity<=0)s.visible=false;}
 const spd=clamp(vel/80,0,1);streaks.children.forEach(s=>{const u=s.userData;u.z+=vel*dt*1.6;if(u.z>10)u.z=-60;s.position.set(u.x,u.y,u.z);s.material.opacity=spd>.6&&state==='race'?(spd-.6)*.5:0;});
 const pa=pgeo.attributes.position,fall=map==='gelo'?3:map==='terra'?.6:22;for(let i=0;i<PN;i++){let y=pa.getY(i)-fall*dt,z=pa.getZ(i)+vel*dt;if(y<0)y=30;if(z>12)z-=80;pa.setY(i,y);pa.setZ(i,z);}pa.needsUpdate=true;
 parts.material.color.set(map==='terra'?0xb08060:0xd8e8f5);parts.visible=map!=='rodovia';
 shake=state==='race'?spd*.04:0;
 const cam=camMode?new THREE.Vector3(0,2.2,6.5):new THREE.Vector3(0,3.2,8.8);tmp.set(player.position.x*.85+cam.x,cam.y+(Math.random()-.5)*shake,player.position.z+cam.z);camera.position.lerp(tmp,Math.min(1,dt*6));
 camera.lookAt(player.position.x,1.1,player.position.z-14);camera.fov=66+spd*14+(flame.visible?4:0);camera.updateProjectionMatrix();
 moon.position.set(player.position.x+20,40,player.position.z+10);moon.target.position.set(player.position.x,0,player.position.z-15);
 if(MOBILE)renderer.render(scene,camera);else composer.render();}
show('menu');requestAnimationFrame(loop);
