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
let CAT='Todos',QRY='';
const CAT_ORDER=['Cartas','Tabuleiro','Estratégia','Festa','Esporte','Ao vivo','Arcade','Cassino'];
const CAT_ICON={Cartas:'♠',Tabuleiro:'♜',Estratégia:'⚓','Festa':'✎',Esporte:'●','Ao vivo':'◉',Arcade:'▶',Cassino:'♦'};
const CAT_COLOR={Cartas:'#d9b44a',Tabuleiro:'#c8956b',Estratégia:'#5fa8d3','Festa':'#e0789f',Esporte:'#58c28a','Ao vivo':'#7be26b',Arcade:'#7fd0e8',Cassino:'#c9a6ff'};
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
async function loadGames(){try{S.meta=await (await fetch('/api/games')).json();}catch(e){S.meta=[];M.toast('Não foi possível carregar os jogos');}buildLobby();}
// Um jogo pode ter "variants" (ex.: Cubo Mágico Solo e Multiplayer): cada variante vira uma linha própria.
function entries(){const out=[];for(const m of S.meta){if(m.variants&&m.variants.length)m.variants.forEach(v=>out.push({m,v,key:m.id+':'+v.key,cfg:{...m,...v}}));else out.push({m,v:null,key:m.id,cfg:m});}return out;}
function rowHTML(e){const c=e.cfg,m=e.m,col=CAT_COLOR[m.cat]||'#d4b06a';const page=!!m.solo;
 const solo=page||e.v&&e.v.players===1;const live=page&&/online|duelo|ao vivo/i.test(m.tag||'');
 const badges=[];if(page)badges.push(live?['Ao vivo','live']:['Individual','solo']);else if(solo)badges.push(['Individual','solo']);else badges.push(['Mesa online','room']);if(!page&&c.bots&&!solo)badges.push(['com virtuais','cpu']);
 const sizes=page||solo?null:(c.sizes||(c.min===c.max?null:Array.from({length:c.max-c.min+1},(_,i)=>c.min+i)));const top=sizes?Math.max(...sizes):c.max;
 const range=page?(m.tag?m.tag.replace(/^[^·]*·\s*/,'').replace(/^./,x=>x):'1 jogador'):solo?'1 jogador':c.min===c.max?`${c.min} jogadores`:`${c.min} a ${c.max} jogadores`;
 const def=c.def&&sizes&&sizes.includes(c.def)?c.def:(sizes?sizes[0]:null);
 let act;
 if(page)act=`<a class="btn" href="${esc(m.href)}">Jogar</a>`;
 else act=`${sizes?`<label class="field">Jogadores<select data-n="${esc(e.key)}">${sizes.map(n=>`<option ${n===def?'selected':''}>${n}</option>`).join('')}</select></label>`:''}${c.bots&&!solo?`<label class="field">Virtuais<select data-b="${esc(e.key)}">${Array.from({length:Math.min(top,10)},(_,i)=>`<option>${i}</option>`).join('')}</select></label>`:''}<button class="btn" type="button" data-create="${esc(m.id)}" data-key="${esc(e.key)}">${esc(c.btn||'Criar mesa')}</button>`;
 return `<article class="grow ${solo?'is-solo':''}" style="--cc:${col}" data-game="${esc(e.key)}"><div class="grow-ic" aria-hidden="true">${esc(m.ic||'◈')}</div><div class="grow-body"><div class="grow-top"><h3>${esc(c.title)}</h3>${badges.map(([t,k])=>`<span class="gbadge ${k}">${t}</span>`).join('')}</div><p>${esc(c.desc||'')}</p></div><div class="grow-meta"><span class="grow-range">${esc(range)}</span></div><div class="grow-act">${act}</div></article>`;}
function buildLobby(){const all=entries();const cnt={};all.forEach(e=>cnt[e.m.cat]=(cnt[e.m.cat]||0)+1);
 const cats=[...CAT_ORDER.filter(c=>cnt[c]),...Object.keys(cnt).filter(c=>!CAT_ORDER.includes(c))];
 $('cats').innerHTML=[`<button type="button" class="chip ${CAT==='Todos'?'on':''}" data-cat="Todos">Todos <small>${all.length}</small></button>`,...cats.map(c=>`<button type="button" class="chip ${c===CAT?'on':''}" data-cat="${esc(c)}"><span aria-hidden="true">${CAT_ICON[c]||''}</span> ${esc(c)} <small>${cnt[c]}</small></button>`)].join('');
 const q=norm(QRY).trim();const list=all.filter(e=>(CAT==='Todos'||e.m.cat===CAT)&&(!q||norm(e.cfg.title+' '+e.cfg.desc+' '+e.m.cat).includes(q)));
 let html='';if(!list.length)html='<p class="muted" style="padding:20px;text-align:center">Nenhum jogo encontrado.</p>';
 else if(CAT==='Todos'&&!q){for(const c of cats){const l=list.filter(e=>e.m.cat===c);if(!l.length)continue;html+=`<h2 class="gsec" style="--cc:${CAT_COLOR[c]||'#d4b06a'}"><span aria-hidden="true">${CAT_ICON[c]||''}</span> ${esc(c)} <small>${l.length}</small></h2>${l.map(rowHTML).join('')}`;}}
 else html=list.map(rowHTML).join('');
 $('games').className='glist';$('games').innerHTML=html;}
$('cats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;CAT=b.dataset.cat;buildLobby();});
if($('q'))$('q').addEventListener('input',e=>{QRY=e.target.value;buildLobby();});
$('games').addEventListener('click',async e=>{const b=e.target.closest('[data-create]');if(!b)return;const id=b.dataset.create,key=b.dataset.key||id;const ent=entries().find(x=>x.key===key);if(!ent)return M.toast('Jogo indisponível');const c=ent.cfg;
 const n=document.querySelector(`[data-n="${key}"]`),bt=document.querySelector(`[data-b="${key}"]`);const players=c.players!=null?c.players:(n?Number(n.value):c.min);let bots=bt?Number(bt.value):0;if(bots>=players)bots=Math.max(0,players-1);
 try{b.disabled=true;enter(await M.api('create',{game:id,players,bots,name:M.myName()}));}catch(err){M.toast(err.message);}finally{b.disabled=false;}});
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
['game','notice'].forEach(id=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&!['startnow','botsfill'].includes(b.dataset.a)){e.preventDefault();M.act(b.dataset.a,...JSON.parse(b.dataset.args||'[]'));}}));
function render(){const v=S.v;if(!v)return;const meta=S.meta.find(m=>m.id===v.game)||{};$('tTitle').textContent=v.title+(meta.variants&&meta.variants.length?(v.n===1?' · Solo':' · Multiplayer'):'');$('tTag').textContent=meta.cat?meta.cat+' · mesa privada':'Mesa privada';$('tCode').textContent=v.code;$('topRight').textContent='Sala '+v.code;
 $('seats').innerHTML=v.players.map((p,i)=>`<div class="seat ${p?'':'empty'} ${v.turn===i&&v.ready?'turn':''} ${v.you===i?'me':''}"><span class="dot" style="background:${COLORS[i%12]}"></span><b>${p?esc(p.name):'Lugar vago'}</b>${p&&p.bot?' <span class="bot">virtual</span>':''}${v.you===i?' (você)':''}${i===0?' <span class="host">anfitrião</span>':''}</div>`).join('');
 const focusId=document.activeElement&&document.activeElement.id,ss=focusId?document.activeElement.selectionStart:null;
 if(!v.ready){const miss=v.players.filter(p=>!p).length,have=v.players.length-miss;const g0=M.games[v.game];if(g0&&g0.leave)g0.leave();
  M.notice(v.flexStart?`Sala aberta: <b>${have}</b> de ${v.players.length} vagas ocupadas. Envie o código <b>${v.code}</b> aos convidados.`:`Aguardando ${miss} jogador${miss>1?'es':''}. Compartilhe o código <b>${v.code}</b> ou o convite abaixo.`,false);
  $('game').innerHTML=`<div class="felt wait"><div class="eyebrow">Convite</div><p class="big">Código da sala: <span class="code">${v.code}</span></p><div class="row ctr" style="justify-content:center"><input readonly style="width:min(520px,100%)" value="${esc(location.origin+location.pathname+'?sala='+v.code)}" onclick="this.select()"></div>
  ${v.canBots?`<p class="muted">Sem amigos por perto? Complete a mesa com jogadores virtuais.</p>${M.B('Completar com jogadores virtuais','botsfill',[],'btn')}`:''}
  ${v.canStart?`<p class="muted" style="margin-top:14px">Já tem gente suficiente? Não precisa esperar encher.</p><button type="button" class="btn big" data-a="startnow">Começar agora com ${have} jogadores</button>`:''}
  <p class="muted">${v.flexStart?(v.host?'A partida começa quando você clicar em “Começar agora” ou quando todas as vagas forem preenchidas.':'Aguardando o anfitrião iniciar a partida…'):'A partida começa automaticamente quando todos os lugares estiverem ocupados.'}</p></div>`;
  const b=$('game').querySelector('[data-a="botsfill"]');if(b)b.onclick=async e=>{e.stopPropagation();try{await M.api('bots',{code:S.code,token:S.token});await M.refresh(true);}catch(err){M.toast(err.message);}};
  const sn=$('game').querySelector('[data-a="startnow"]');if(sn)sn.onclick=async e=>{e.stopPropagation();sn.disabled=true;try{await M.api('start',{code:S.code,token:S.token});await M.refresh(true);}catch(err){M.toast(err.message);sn.disabled=false;}};return;}
 const G=M.games[v.game];if(!G){S.loadTry=(S.loadTry||0)+1;if(S.loadTry>8){$('game').innerHTML='<div class="felt wait"><p class="big">Este jogo não carregou.</p><p class="muted">O módulo da tela do jogo não foi encontrado. Atualize a página (Ctrl+F5). Se continuar, o arquivo g-'+esc(v.game)+'.js não foi publicado.</p></div>';return;}$('game').innerHTML='<p class="muted">Carregando…</p>';setTimeout(render,300);return;}S.loadTry=0;G.render(v,v.state);
 if(focusId){const el=$(focusId);if(el&&el!==document.activeElement){el.focus();try{if(ss!=null)el.setSelectionRange(ss,ss);}catch(e){}}}}
M.isMyTurn=()=>S.v&&S.v.turn===S.v.you;
loadGames();
})();
