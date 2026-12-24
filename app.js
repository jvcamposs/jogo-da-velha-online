const $=(s,e=document)=>e.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=o=>esc(JSON.stringify(o));
const UI={};
const ARCADE=[{href:'/pinball.html',icon:'🌙',name:'Pinball Meia-Noite',d:'Flippers, bumpers, multiplicador e recorde local.',pl:'1 jogador'},
{href:'/pingpong.html',icon:'🏓',name:'Ping Pong',d:'Contra a CPU (3 níveis) ou 2 jogadores no mesmo aparelho.',pl:'1–2 jogadores'},
{href:'/cobrinha.html',icon:'🐍',name:'Cobrinha',d:'Fruta dourada, obstáculos e velocidade crescente.',pl:'1 jogador'},
{href:'/bruxas.html',icon:'🎃',name:'Noite das Bruxas',d:'Caça-níquel 5×3 com 10 linhas, coringa, giros grátis e som.',pl:'1 jogador'}];
const NEW=new Set(['lig4','forca','general']);
const S={code:null,pid:null,info:null,v:-1,started:null,timer:null,games:[]};
async function api(p,b){let r;try{r=await fetch('/api/'+p,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{cache:'no-store'})}catch{throw new Error('Sem conexão com o servidor')}
  const j=await r.json().catch(()=>({error:'Resposta inválida'}));if(!r.ok)throw new Error(j.error||'Erro');return j}
let tt;function toast(m,ok){const t=$('#toast');t.textContent=m;t.className='show'+(ok?' ok':'');clearTimeout(tt);tt=setTimeout(()=>t.className='',2600)}
const myName=()=>($('#nm')?.value||localStorage['maison:name']||'').trim();
function renderLobby(){clearInterval(S.timer);S.code=null;history.replaceState(null,'','/');
  const cats={Cartas:[],Tabuleiro:[],Salão:[]};S.games.forEach(g=>(cats[g.cat]||(cats[g.cat]=[])).push(g));
  $('#app').innerHTML=`<div class="wrap"><div class="brand"><div class="logo">MAISON<small>CLUBE PRIVADO DE JOGOS</small></div>
  <div class="row"><label class="muted" for="nm">Seu nome</label><input id="nm" class="inp" maxlength="16" value="${esc(localStorage['maison:name']||'')}" placeholder="Como quer ser chamado?"></div></div>
  <div class="panel row" style="justify-content:space-between"><div><h3>Entrar em uma sala</h3><span class="muted">Recebeu um código ou link? Digite aqui.</span></div>
  <form id="jf" class="row"><input id="jc" class="inp" maxlength="5" placeholder="CÓDIGO" style="text-transform:uppercase;width:130px;letter-spacing:3px"><button class="btn gold">Entrar</button></form></div>
  ${Object.entries(cats).map(([c,l])=>`<div class="cat">${c==='Cartas'?'♠ Mesa de cartas':c==='Tabuleiro'?'♜ Tabuleiros':'🎱 Salão de jogos'}</div><div class="grid">${l.map(g=>`
    <button type="button" class="gcard ${NEW.has(g.id)?'new':''}" data-g="${g.id}"><span class="ic">${g.icon}</span><b>${esc(g.name)}</b><span class="pl">${g.counts?g.counts.join(' ou '):g.min===g.max?g.min:g.min+'–'+g.max} jogadores · online</span><span class="d">${esc(g.desc)}</span></button>`).join('')}</div>`).join('')}
  <div class="cat">🕹️ Arcade</div><div class="grid">${ARCADE.map(a=>`<a class="gcard new" style="text-decoration:none" href="${a.href}"><span class="ic">${a.icon}</span><b>${a.name}</b><span class="pl">${a.pl}</span><span class="d">${a.d}</span></a>`).join('')}</div>
  <p class="muted center" style="margin-top:30px">Crie uma sala, envie o código aos amigos e complete as vagas com bots, se quiser.</p></div>`;
  $('#nm').oninput=e=>localStorage['maison:name']=e.target.value;
  $('#jf').onsubmit=async e=>{e.preventDefault();const code=$('#jc').value.trim().toUpperCase();if(!code)return toast('Digite o código');if(!myName())return toast('Digite seu nome primeiro'),$('#nm').focus();
    const saved=localStorage['maison:'+code];try{const r=await api('join',{code,name:myName(),pid:saved});enter(r.code,r.pid)}catch(err){toast(err.message)}};
  document.querySelectorAll('[data-g]').forEach(b=>b.onclick=async()=>{if(!myName()){toast('Digite seu nome primeiro');$('#nm').focus();return}
    try{const r=await api('create',{game:b.dataset.g,name:myName()});enter(r.code,r.pid)}catch(err){toast(err.message)}})}
function enter(code,pid){S.code=code;S.pid=pid;S.v=-1;S.started=null;localStorage['maison:'+code]=pid;history.replaceState(null,'','/?sala='+code);
  $('#app').innerHTML=`<div class="wrap" id="room"><p class="muted">Conectando…</p></div>`;clearInterval(S.timer);poll();S.timer=setInterval(poll,700)}
let busy=false;
async function poll(){if(busy||!S.code)return;busy=true;try{const i=await api(`state?code=${S.code}&pid=${S.pid}`);
    if(i.v!==S.v||i.started!==S.started){const changed=i.started!==S.started;S.info=i;S.v=i.v;S.started=i.started;i.started?renderGame(i,changed):renderRoom(i)}}
  catch(e){if(/não encontrada/.test(e.message)){toast('A sala expirou');renderLobby()}}finally{busy=false}}
function act(a){return api('act',{code:S.code,pid:S.pid,a}).then(()=>{busy=false;poll()}).catch(e=>toast(e.message))}
const hostCall=(p,extra)=>api(p,{code:S.code,pid:S.pid,...extra}).then(poll).catch(e=>toast(e.message));
function renderRoom(i){const link=location.origin+'/?sala='+i.code;
  if(i.you<0){$('#app').innerHTML=`<div class="wrap"><div class="panel center"><h2>${esc(i.gameName)}</h2><p>Você ainda não está nesta sala.</p><button class="btn gold" id="jn">Entrar como ${esc(myName()||'Jogador')}</button> <button class="btn" id="bk">Voltar</button></div></div>`;
    $('#jn').onclick=()=>api('join',{code:i.code,name:myName()||'Jogador'}).then(r=>enter(r.code,r.pid)).catch(e=>toast(e.message));$('#bk').onclick=renderLobby;return}
  const need=i.counts?`Aceita ${i.counts.join(' ou ')} jogadores.`:`De ${i.min} a ${i.max} jogadores.`;
  $('#app').innerHTML=`<div class="wrap"><div class="topbar"><button class="btn" id="out">← Lobby</button><h2>${esc(i.gameName)}</h2></div>
  <div class="panel"><div class="row" style="justify-content:space-between"><div><div class="muted">Código da sala</div><div class="code">${i.code}</div></div>
  <div class="row"><button class="btn" id="cp">📋 Copiar convite</button>${navigator.share?'<button class="btn" id="sh">Compartilhar</button>':''}</div></div>
  <h3 style="margin-top:14px">Jogadores (${i.players.length}/${i.max})</h3><p class="muted">${need} ${i.game==='truco'?'No 2×2, as duplas são 1+3 e 2+4.':''}${i.game==='sinuca'?'Com 2: Bola 8. De 3 a 10: Bola da Vez.':''}</p>
  <ul class="plist">${i.players.map((p,k)=>`<li><span class="dot ${p.online?'':'off'}"></span><b>${k+1}.</b> ${esc(p.name)} ${k===0?'<span class="chip">anfitrião</span>':''} ${k===i.you?'<span class="chip on">você</span>':''}
   <span style="flex:1"></span>${i.host&&k>0?`<button class="btn sm" data-kick="${k}">Remover</button>`:''}</li>`).join('')}</ul>
  ${i.host?`<div class="row"><button class="btn" id="bot" ${i.players.length>=i.max?'disabled':''}>🤖 Adicionar bot</button><button class="btn gold big" id="go">Começar partida</button></div>`:'<p class="muted">Aguardando o anfitrião começar…</p>'}</div></div>`;
  $('#out').onclick=()=>{api('leave',{code:S.code,pid:S.pid}).catch(()=>{});renderLobby()};
  $('#cp').onclick=()=>{navigator.clipboard?.writeText(link).then(()=>toast('Link copiado!',1),()=>toast(link,1))};
  if($('#sh'))$('#sh').onclick=()=>navigator.share({title:'MAISON',text:`Jogue ${i.gameName} comigo! Código ${i.code}`,url:link}).catch(()=>{});
  if(i.host){$('#bot').onclick=()=>hostCall('bot');$('#go').onclick=()=>hostCall('start');document.querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>hostCall('kick',{idx:+b.dataset.kick}))}}
function renderGame(i,fresh){const v=i.view||{};
  if(fresh||!$('#gb')){$('#app').innerHTML=`<div class="wrap"><div class="topbar"><button class="btn" id="out">← Lobby</button><h2>${esc(i.gameName)}</h2>
    <span class="chip">Sala <b style="margin-left:4px">${i.code}</b></span><span id="hb"></span></div><div id="ov"></div><div id="gb"></div></div>`;
    $('#out').onclick=()=>{if(confirm('Sair da partida?'))renderLobby()};
    $('#gb').addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t&&!t.disabled)act(JSON.parse(t.dataset.a))})}
  $('#hb').innerHTML=i.host?`<button class="btn sm" id="lb">Voltar à sala</button> ${v.over?'<button class="btn sm gold" id="rm">Revanche</button>':''}`:'';
  if($('#lb'))$('#lb').onclick=()=>confirm('Encerrar a partida e voltar à sala?')&&hostCall('lobby');if($('#rm'))$('#rm').onclick=()=>hostCall('rematch');
  $('#ov').innerHTML=v.over?`<div class="banner">🏆 ${esc(v.over)}</div>`:'';
  const r=UI[i.game];if(!r){$('#gb').textContent='Interface indisponível';return}
  try{r($('#gb'),v,act,i)}catch(e){console.error(e);$('#gb').innerHTML='<div class="status">Erro ao desenhar: '+esc(e.message)+'</div>'}}
async function boot(){try{S.games=await api('games')}catch(e){$('#app').innerHTML='<div class="wrap"><div class="panel">Servidor indisponível. Recarregue em instantes.</div></div>';return}
  const q=(new URLSearchParams(location.search).get('sala')||'').toUpperCase();renderLobby();
  if(q){const saved=localStorage['maison:'+q];if(saved)enter(q,saved);else{$('#jc').value=q;if(myName())$('#jf').requestSubmit();else toast('Digite seu nome e clique em Entrar',1)}}}
addEventListener('DOMContentLoaded',boot);
// utilidades de desenho compartilhadas
const RED=new Set(['♥','♦']);
const cardH=(c,cls='')=>c==null||typeof c==='number'?`<div class="card back ${cls}"></div>`:c.hidden?`<div class="card back ${cls}" title="Encoberta"></div>`:`<div class="card ${RED.has(c.s)?'red':''} ${cls}"><span class="cr">${c.r==='T'?'10':c.r}</span><span class="cs">${c.s}</span></div>`;
const PIPS={0:[],1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const pipsH=n=>[...Array(9)].map((_,k)=>PIPS[n].includes(k)?'<span class="pip"></span>':'<span></span>').join('');
const nameChips=(v,turn,extra=()=>'')=>`<div class="chips">${v.names.map((n,k)=>`<span class="chip ${turn===k&&!v.over?'on':''}">${k===v.me?'⭐ ':''}${esc(n)}${extra(k)}</span>`).join('')}</div>`;
