/* MAISON kit: sons, música procedural, playlist de fundo e conexão ao vivo */
(()=>{'use strict';if(window.MaisonKit)return;
const LS={get:(k,d)=>{try{const v=localStorage.getItem('maison-'+k);return v===null?d:v;}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem('maison-'+k,String(v));}catch(e){}}};
let ctx=null,master=null,musGain=null,sfxOn=LS.get('som','1')!=='0',musOn=LS.get('musica','1')!=='0';
const playlist=()=>LS.get('playlist','');const plOn=()=>LS.get('playlist-on','0')==='1'&&!!playlist();
function ac(){if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();master=ctx.createGain();master.gain.value=.9;master.connect(ctx.destination);musGain=ctx.createGain();musGain.gain.value=.16;musGain.connect(master);}if(ctx.state==='suspended')ctx.resume();return ctx;}
function tone(f,d=.12,type='sine',v=.18,f2=null,delay=0,dest){if(!sfxOn&&!dest)return;const c=ac();if(!c)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(dest||master);o.start(t);o.stop(t+d+.05);}
function noise(d=.1,v=.2,freq=1500,q=1,delay=0){if(!sfxOn)return;const c=ac();if(!c)return;const t=c.currentTime+delay,len=Math.max(1,Math.floor(c.sampleRate*d)),buf=c.createBuffer(1,len,c.sampleRate),a=buf.getChannelData(0);for(let i=0;i<len;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.value=v;s.connect(f).connect(g).connect(master);s.start(t);}
const seq=(notes,step=.12,type='triangle',v=.15)=>notes.forEach((f,i)=>f&&tone(f,step*1.4,type,v,null,i*step));
/* ---------- música procedural ---------- */
const hz=m=>440*Math.pow(2,(m-69)/12);
const THEMES={
 lounge:{bpm:84,root:50,prog:[[0,4,7,11],[9,12,16,19],[2,5,9,12],[7,11,14,17]],lead:'sine',bass:'triangle',arp:[0,2,1,3,2,1,3,2],swing:.12,lv:.5,pad:1},
 arcade:{bpm:132,root:57,prog:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],lead:'square',bass:'triangle',arp:[0,1,2,1,0,2,1,2],lv:.35},
 neon:{bpm:118,root:52,prog:[[0,3,7,10],[5,8,12,15],[8,12,15,19],[7,10,14,17]],lead:'sawtooth',bass:'square',arp:[0,2,3,1,2,3,1,0],lv:.22,pad:1},
 sport:{bpm:140,root:55,prog:[[0,4,7],[5,9,12],[7,11,14],[5,9,12]],lead:'square',bass:'triangle',arp:[0,1,2,0,1,2,1,2],lv:.3},
 calm:{bpm:96,root:55,prog:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],lead:'triangle',bass:'sine',arp:[0,1,2,1,3,2,1,2],lv:.45,pad:1},
 chase:{bpm:150,root:53,prog:[[0,3,7],[0,3,7],[8,12,15],[7,11,14]],lead:'square',bass:'square',arp:[0,2,1,2,0,2,1,3],lv:.25}};
const Music={theme:null,timer:null,step:0,next:0,
 play(name){this.theme=THEMES[name]||THEMES.lounge;this.sync();},
 sync(){const want=musOn&&!plOn()&&this.theme;if(want&&!this.timer){const c=ac();if(!c)return;this.step=0;this.next=c.currentTime+.1;musGain.gain.setTargetAtTime(.16,c.currentTime,.3);this.timer=setInterval(()=>this.sched(),90);}else if(!want&&this.timer){clearInterval(this.timer);this.timer=null;if(musGain)musGain.gain.setTargetAtTime(.0001,ctx.currentTime,.1);}},
 sched(){const c=ctx,T=this.theme;if(!c||c.state!=='running')return;const sp=60/T.bpm/2;while(this.next<c.currentTime+.3){const s=this.step,bar=Math.floor(s/8)%T.prog.length,ch=T.prog[bar],i=s%8;const sw=(i%2&&T.swing)?sp*T.swing:0,t=this.next+sw-c.currentTime;
  if(i===0||i===4)tone(hz(T.root-12+ch[0]+(i===4&&ch.length>2?0:0)),sp*3.5,T.bass,.5,null,t,musGain);
  const a=T.arp[i]%ch.length;tone(hz(T.root+12+ch[a]),sp*1.6,T.lead,T.lv*(i%2?.7:1),null,t,musGain);
  if(T.pad&&i===0)ch.forEach(n=>tone(hz(T.root+n),sp*7.5,'sine',.12,null,t,musGain));
  if(!T.pad&&(i===2||i===6))noise(.03,.035,8000,1,t);
  this.next+=sp;this.step++;}},
 stop(){this.theme=null;this.sync();}};
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>{ac();Music.sync();},{passive:true}));
document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend():ctx.resume();});
/* ---------- playlist ---------- */
function embedOf(u){u=String(u||'').trim();let m;
 if((m=u.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]+)/)))return {src:`https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`,h:152,name:'Spotify'};
 if((m=u.match(/deezer\.com\/(?:[a-z]{2}\/)?(playlist|album|track)\/(\d+)/)))return {src:`https://widget.deezer.com/widget/dark/${m[1]}/${m[2]}`,h:180,name:'Deezer'};
 if((m=u.match(/[?&]list=([A-Za-z0-9_-]+)/)))return {src:`https://www.youtube.com/embed/videoseries?list=${m[1]}&autoplay=1&loop=1`,h:180,name:'YouTube'};
 if((m=u.match(/(?:youtu\.be\/|[?&]v=)([A-Za-z0-9_-]{11})/)))return {src:`https://www.youtube.com/embed/${m[1]}?autoplay=1&loop=1&playlist=${m[1]}`,h:180,name:'YouTube'};
 return null;}
function musicBar(opt={}){if(document.querySelector('.mz-bar'))return;const el=document.createElement('div');el.className='mz-bar';
 el.innerHTML=`<div class="mz-pan" role="dialog" aria-label="Música"><h4>Música e sons</h4>
 <div class="mz-row"><label><input type="checkbox" class="mz-mus"> Trilha do jogo</label><label><input type="checkbox" class="mz-sfx"> Efeitos</label></div>
 <div class="mz-row"><input class="mz-in" placeholder="Link de playlist: Spotify, Deezer, YouTube ou YT Music"></div>
 <div class="mz-row"><button type="button" class="mz-b mz-save">Tocar no fundo</button><button type="button" class="mz-b g mz-off">Desligar playlist</button></div>
 <div class="mz-hint">Com a playlist ligada, a trilha do jogo silencia. O player aparece abaixo; aperte o ▶ dele. No Spotify, faixas completas exigem estar logado no navegador.</div>
 <div class="mz-frame"></div></div><button type="button" class="mz-fab" aria-label="Música e sons">♫</button>`;
 if(opt.left){el.style.right='auto';el.style.left='12px';el.querySelector('.mz-pan').style.right='auto';el.querySelector('.mz-pan').style.left='0';}document.body.appendChild(el);const $=s=>el.querySelector(s);const pan=$('.mz-pan'),fr=$('.mz-frame');
 $('.mz-mus').checked=musOn;$('.mz-sfx').checked=sfxOn;$('.mz-in').value=playlist();
 const render=()=>{const e=plOn()?embedOf(playlist()):null;$('.mz-fab').classList.toggle('on',!!e||(musOn&&!!Music.theme));if(!e){fr.innerHTML='';return;}if(fr.dataset.src!==e.src){fr.dataset.src=e.src;fr.innerHTML=`<iframe src="${e.src}" height="${e.h}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Playlist ${e.name}"></iframe>`;}};
 $('.mz-fab').onclick=()=>pan.classList.toggle('open');
 $('.mz-mus').onchange=e=>{musOn=e.target.checked;LS.set('musica',musOn?1:0);Music.sync();render();};
 $('.mz-sfx').onchange=e=>{sfxOn=e.target.checked;LS.set('som',sfxOn?1:0);if(sfxOn)tone(880,.1,'triangle',.12);};
 $('.mz-save').onclick=()=>{const u=$('.mz-in').value.trim();if(!embedOf(u)){$('.mz-in').style.borderColor='#c4473b';$('.mz-in').focus();return;}$('.mz-in').style.borderColor='';LS.set('playlist',u);LS.set('playlist-on',1);Music.sync();render();};
 $('.mz-off').onclick=()=>{LS.set('playlist-on',0);fr.dataset.src='';Music.sync();render();};
 render();if(opt.theme)Music.play(opt.theme);}
/* ---------- conexão ao vivo ---------- */
function connect(game,on){let ws=null,closed=false,code=null,name='',tries=0,pingT=null;const key=c=>'maison-live-'+game+'-'+c;
 const api={you:null,code:null,room:null,send(o){if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));},
  join(c,n){code=c?String(c).toUpperCase():null;name=n;open();},close(){closed=true;if(ws)ws.close();clearInterval(pingT);}};
 function open(){if(ws)try{ws.onclose=null;ws.close();}catch(e){}const proto=location.protocol==='https:'?'wss':'ws';ws=new WebSocket(`${proto}://${location.host}/ws`);on.status&&on.status('Conectando…');
  ws.onopen=()=>{tries=0;let token=null;try{token=code&&sessionStorage.getItem(key(code));}catch(e){}ws.send(JSON.stringify({t:'hello',game,code,name,token}));clearInterval(pingT);pingT=setInterval(()=>api.send({t:'ping'}),20000);};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(x){return;}if(m.t==='welcome'){code=api.code=m.code;api.you=m.you;try{sessionStorage.setItem(key(m.code),m.token);}catch(x){}const u=new URL(location.href);u.searchParams.set('sala',m.code);history.replaceState(null,'',u);on.status&&on.status('');}
   if(m.t==='room')api.room=m;if(m.t==='err'){on.error&&on.error(m.m);if(/não encontrada|outro jogo|cheia|começou/.test(m.m)){closed=true;}}on.msg&&on.msg(m);};
  ws.onclose=()=>{clearInterval(pingT);if(closed)return;on.status&&on.status('Reconectando…');setTimeout(open,Math.min(5000,500*(++tries)));};}
 return api;}
/* painel de sala online padrão */
function onlinePanel(el,o){const qs=new URLSearchParams(location.search);const nm=LS.get('name','');
 el.innerHTML=`<div class="op"><div class="op-join"><label class="fl">Seu nome<input class="op-name" maxlength="16" value="${nm.replace(/"/g,'')}" placeholder="Como quer ser chamado?"></label>
 <div class="row"><button type="button" class="btn op-new">${o.createLabel||'Criar sala'}</button>${o.publicCode?`<button type="button" class="btn op-pub">${o.publicLabel}</button>`:''}</div>
 <div class="row"><input class="op-code" maxlength="5" placeholder="CÓDIGO" style="text-transform:uppercase;letter-spacing:.2em;width:120px"><button type="button" class="btn ghost op-go">Entrar</button></div></div>
 <div class="op-room" hidden><div class="row" style="justify-content:space-between"><div><div class="eyebrow">Sala</div><b class="op-c code"></b></div><button type="button" class="btn ghost sm op-copy">Copiar convite</button></div>
 <div class="op-pl"></div><div class="row op-act"></div><div class="muted small op-st"></div></div></div>`;
 const $=s=>el.querySelector(s);if(qs.get('sala'))$('.op-code').value=qs.get('sala').toUpperCase();
 const L=connect(o.game,{msg:m=>{if(m.t==='room')draw(m);o.msg&&o.msg(m,L);},status:t=>{$('.op-st').textContent=t;},error:t=>{toast(t);if(!L.room){$('.op-join').hidden=false;$('.op-room').hidden=true;}}});
 const go=c=>{const n=$('.op-name').value.trim()||'Jogador';LS.set('name',n);try{localStorage.setItem('maison-name',n);}catch(e){}$('.op-join').hidden=true;$('.op-room').hidden=false;L.join(c,n);o.joined&&o.joined(L);};
 $('.op-new').onclick=()=>go(null);$('.op-go').onclick=()=>{const c=$('.op-code').value.trim();if(c.length!==5)return toast('Informe o código de 5 letras');go(c);};if($('.op-pub'))$('.op-pub').onclick=()=>go(o.publicCode);
 $('.op-copy').onclick=()=>{const link=location.origin+location.pathname+'?sala='+L.code;(navigator.clipboard?navigator.clipboard.writeText(link):Promise.reject()).then(()=>toast('Convite copiado!'),()=>prompt('Copie o convite:',link));};
 function draw(r){$('.op-c').textContent=r.code;const host=r.host===L.you;$('.op-pl').innerHTML=r.players.map(p=>`<div class="op-p"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.id===L.you?' <span class="muted small">(você)</span>':''}${p.bot?' <span class="tagm">CPU</span>':''}${p.id===r.host?' <span class="tagm gold">anfitrião</span>':''}${!p.online?' <span class="muted small">offline</span>':''}</div>`).join('');
  const act=$('.op-act');act.innerHTML='';const st=$('.op-st');
  if(r.phase==='lobby'||r.phase==='over'){if(host){if(o.bots&&r.players.length<r.max&&r.phase==='lobby')act.appendChild(btn('+ CPU',()=>L.send({t:'bot'}),'ghost'));act.appendChild(btn(r.phase==='over'?'Jogar de novo':'Começar',()=>L.send({t:r.phase==='over'?'again':'start'})));st.textContent=r.players.length<r.min?`Aguardando jogadores (mínimo ${r.min}). Envie o convite.`:'';}else st.textContent='Aguardando o anfitrião começar…';}else st.textContent='';}
 if(qs.get('sala')&&o.autoJoin!==false&&nm)setTimeout(()=>go(qs.get('sala')),50);
 return L;}
const btn=(t,f,cls='')=>{const b=document.createElement('button');b.type='button';b.className='btn '+cls;b.textContent=t;b.onclick=f;return b;};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(m){let t=document.getElementById('kt');if(!t){t=document.createElement('div');t.id='kt';t.className='ktoast';document.body.appendChild(t);}t.textContent=m;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',3200);}
/* canvas que cabe na tela */
function fit(canvas,reserve=0){const f=()=>{const r=canvas.width/canvas.height,par=canvas.parentElement.clientWidth;const maxH=Math.max(220,innerHeight-reserve);let w=Math.min(par,maxH*r);canvas.style.width=w+'px';canvas.style.height=(w/r)+'px';};addEventListener('resize',f);f();setTimeout(f,60);return f;}
window.MaisonKit={tone,noise,seq,wake:ac,Music,musicBar,connect,onlinePanel,toast,esc,fit,LS,REC:{get:k=>Number(LS.get(k,0))||0,set:(k,v)=>LS.set(k,v)},sfx:()=>sfxOn};
})();
