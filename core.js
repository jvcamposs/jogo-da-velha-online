(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#c8453b','#3d9a5b','#d9b44a','#3a78c2','#9b59b6','#e67e22','#1abc9c','#ecf0f1','#e84393','#95a5a6','#2ecc71','#f39c12'];
const M=window.MAISON={$,esc,COLORS,games:{},S:{code:null,token:null,v:null,version:-1,sel:new Set(),draft:{},busy:false,meta:[]}};
const S=M.S;
M.register=(id,def)=>{M.games[id]=def;};
M.toast=m=>{const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(M.toast.t);M.toast.t=setTimeout(()=>t.style.display='none',4200);};
M.api=async(route,body)=>{const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({error:'Resposta inválida do servidor'}));if(!r.ok)throw Error(j.error||'Erro de comunicação');return j;};
M.name=i=>{const p=S.v&&S.v.players[i];return esc(p?p.name:'Jogador '+(i+1));};
M.isBot=i=>!!(S.v&&S.v.players[i]&&S.v.players[i].bot);
M.notice=(html,mine)=>{const n=$('notice');n.innerHTML=html;n.classList.toggle('turn',!!mine);};
M.B=(label,a,args=[],cls='btn',dis=false)=>`<button type="button" class="${cls}" data-a="${a}" data-args='${esc(JSON.stringify(args))}' ${dis?'disabled':''}>${label}</button>`;
M.act=async(action,...args)=>{if(S.busy)return;S.busy=true;try{await M.api('action',{code:S.code,token:S.token,action,args});}catch(e){M.toast(e.message);}finally{S.busy=false;}await M.refresh(true);};
M.render=()=>render();
M.myName=()=>{const n=$('nameIn').value.trim();if(n)try{localStorage.setItem('maison-name',n);}catch(e){}return n||'Jogador';};
let CAT='Todos';
async function loadGames(){try{S.meta=await (await fetch('/api/games')).json();}catch(e){S.meta=[];M.toast('Não foi possível carregar os jogos');}buildLobby();}
function buildLobby(){const cats=['Todos',...new Set(S.meta.map(m=>m.cat))];$('cats').innerHTML=cats.map(c=>`<button type="button" class="chip ${c===CAT?'on':''}" data-cat="${c}">${c}</button>`).join('');
 $('games').innerHTML=S.meta.filter(m=>CAT==='Todos'||m.cat===CAT).map(m=>{
  if(m.solo)return `<article class="card game solo"><div class="row ctr"><div class="ic">${esc(m.ic)}</div><div><h3>${esc(m.title)}</h3><div class="tag">${esc(m.cat)} · individual</div></div></div><p>${esc(m.desc)}</p><div class="row end"><a class="btn" href="${esc(m.href)}">Jogar agora</a></div></article>`;
  const sizes=m.sizes||(m.min===m.max?null:Array.from({length:m.max-m.min+1},(_,i)=>m.min+i));const range=m.min===m.max?`${m.min} jogadores`:`${m.min} a ${m.max} jogadores`;const top=sizes?Math.max(...sizes):m.max;
  return `<article class="card game"><div class="row ctr"><div class="ic">${esc(m.ic)}</div><div><h3>${esc(m.title)}</h3><div class="tag">${esc(m.cat)} · ${range}</div></div></div><p>${esc(m.desc)}</p><div class="row end">${sizes?`<label class="field">Jogadores<select data-n="${m.id}">${sizes.map(n=>`<option ${n===(m.def||sizes[0])?'selected':''}>${n}</option>`).join('')}</select></label>`:''}${m.bots?`<label class="field">Virtuais<select data-b="${m.id}">${Array.from({length:Math.min(top,9)},(_,i)=>`<option>${i}</option>`).join('')}</select></label>`:''}<button class="btn" type="button" data-create="${m.id}">Criar mesa</button></div></article>`;}).join('');}
$('cats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;CAT=b.dataset.cat;buildLobby();});
$('games').addEventListener('click',async e=>{const b=e.target.closest('[data-create]');if(!b)return;const g=b.dataset.create,m=S.meta.find(x=>x.id===g),n=document.querySelector(`[data-n="${g}"]`),bt=document.querySelector(`[data-b="${g}"]`);const players=n?Number(n.value):m.min;let bots=bt?Number(bt.value):0;if(bots>=players)bots=players-1;try{b.disabled=true;enter(await M.api('create',{game:g,players,bots,name:M.myName()}));}catch(err){M.toast(err.message);}finally{b.disabled=false;}});
$('joinBtn').addEventListener('click',async()=>{const code=$('codeIn').value.trim().toUpperCase();if(code.length!==5)return M.toast('Informe o código de 5 caracteres');try{enter(await M.api('join',{code,name:M.myName()}));}catch(e){M.toast(e.message);}});
$('codeIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('joinBtn').click();});
try{$('nameIn').value=localStorage.getItem('maison-name')||'';}catch(e){}
const qs=new URLSearchParams(location.search);if(qs.get('sala'))$('codeIn').value=qs.get('sala').toUpperCase();
function enter(r){S.code=r.code;S.token=r.token;S.version=-1;S.v=null;S.sel.clear();S.draft={};try{sessionStorage.setItem('maison-seat',JSON.stringify({code:r.code,token:r.token}));}catch(e){}$('lobby').hidden=true;$('table').hidden=false;$('game').innerHTML='';M.refresh(true);}
function leave(){const g=S.v&&M.games[S.v.game];if(g&&g.leave)g.leave();S.code=null;S.token=null;S.v=null;try{sessionStorage.removeItem('maison-seat');}catch(e){}$('table').hidden=true;$('lobby').hidden=false;$('topRight').textContent='';history.replaceState(null,'',location.pathname);}
$('leaveBtn').addEventListener('click',()=>{if(confirm('Sair da mesa? Você pode voltar enquanto esta aba estiver aberta.'))leave();});
$('copyBtn').addEventListener('click',()=>{const link=location.origin+location.pathname+'?sala='+S.code;const done=()=>M.toast('Convite copiado: '+link);if(navigator.clipboard)navigator.clipboard.writeText(link).then(done,()=>prompt('Copie o convite:',link));else prompt('Copie o convite:',link);});
M.refresh=async force=>{if(!S.code||S.refreshing)return;S.refreshing=true;try{if(!force){const r=await M.api('version',{code:S.code,token:S.token});if(r.version===S.version&&r.ready===!!(S.v&&S.v.ready)){const g=S.v&&M.games[S.v.game];if(g&&g.tick)g.tick();return;}}const extra=S.v&&M.games[S.v.game]&&M.games[S.v.game].params?M.games[S.v.game].params():{};const v=await M.api('state',{code:S.code,token:S.token,...extra});S.version=v.version;S.v=v;render();}catch(e){if(/Credencial|não encontrada|expirar/.test(e.message)){M.toast(e.message);leave();}}finally{S.refreshing=false;}};
setInterval(()=>M.refresh(false),900);
document.addEventListener('DOMContentLoaded',()=>{try{const saved=JSON.parse(sessionStorage.getItem('maison-seat')||'null');if(saved&&saved.code){S.code=saved.code;S.token=saved.token;$('lobby').hidden=true;$('table').hidden=false;M.refresh(true);}}catch(e){}});
['game','notice'].forEach(id=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled){e.preventDefault();M.act(b.dataset.a,...JSON.parse(b.dataset.args||'[]'));}}));
function render(){const v=S.v;if(!v)return;const meta=S.meta.find(m=>m.id===v.game)||{};$('tTitle').textContent=v.title;$('tTag').textContent=meta.cat?meta.cat+' · mesa privada':'Mesa privada';$('tCode').textContent=v.code;$('topRight').textContent='Sala '+v.code;
 $('seats').innerHTML=v.players.map((p,i)=>`<div class="seat ${p?'':'empty'} ${v.turn===i&&v.ready?'turn':''} ${v.you===i?'me':''}"><span class="dot" style="background:${COLORS[i%12]}"></span><b>${p?esc(p.name):'Lugar vago'}</b>${p&&p.bot?' <span class="bot">virtual</span>':''}${v.you===i?' (você)':''}${i===0?' <span class="host">anfitrião</span>':''}</div>`).join('');
 const focusId=document.activeElement&&document.activeElement.id,ss=focusId?document.activeElement.selectionStart:null;
 if(!v.ready){const miss=v.players.filter(p=>!p).length;M.notice(`Aguardando ${miss} jogador${miss>1?'es':''}. Compartilhe o código <b>${v.code}</b> ou o convite abaixo.`,false);const g=M.games[v.game];if(g&&g.leave)g.leave();$('game').innerHTML=`<div class="felt wait"><div class="eyebrow">Convite</div><p class="big">Código da sala: <span class="code">${v.code}</span></p><div class="row ctr" style="justify-content:center"><input readonly style="width:min(520px,100%)" value="${esc(location.origin+location.pathname+'?sala='+v.code)}" onclick="this.select()"></div>${v.canBots?`<p class="muted">Sem amigos por perto? Complete a mesa com jogadores virtuais.</p>${M.B('Completar com jogadores virtuais','botsfill',[],'btn')}`:''}<p class="muted">A partida começa automaticamente quando todos os lugares estiverem ocupados.</p></div>`;
  const b=$('game').querySelector('[data-a="botsfill"]');if(b)b.onclick=async e=>{e.stopPropagation();try{await M.api('bots',{code:S.code,token:S.token});await M.refresh(true);}catch(err){M.toast(err.message);}};return;}
 const G=M.games[v.game];if(!G){$('game').innerHTML='<p class="muted">Carregando…</p>';setTimeout(render,300);return;}G.render(v,v.state);
 if(focusId){const el=$(focusId);if(el&&el!==document.activeElement){el.focus();try{if(ss!=null)el.setSelectionRange(ss,ss);}catch(e){}}}}
M.isMyTurn=()=>S.v&&S.v.turn===S.v.you;
loadGames();
})();
