(()=>{'use strict';
// MAISON · base dos jogos novos: menu, lobby por código, WebSocket /novos-ws.
// Cada jogo registra seu renderizador em window.NOVOS.register(slug,{title,desc,howto,render}).
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=new URLSearchParams(location.search).get('jogo')||'';
const renderers={};
const N=window.NOVOS={register:(s,def)=>{renderers[s]=def;},esc,
 toast:m=>{const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(N.toast.t);N.toast.t=setTimeout(()=>t.style.display='none',3600);}};
let ws=null,you=null,host=null,phase='menu',players=[];
function send(o){if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));}
N.act=(action,...args)=>send({t:'act',action,args});
function connect(first){
 const proto=location.protocol==='https:'?'wss:':'ws:';
 ws=new WebSocket(proto+'//'+location.host+'/novos-ws');
 ws.onopen=()=>send(first);
 ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data);}catch(e){return;}
  if(m.t==='error'){N.toast(m.message);return;}
  if(m.t==='welcome'){you=m.id;$('roomCode').innerHTML='Sala <b>'+esc(m.code)+'</b>';return;}
  if(m.t==='lobby'){host=m.host;players=m.players;phase='lobby';
   $('menu').hidden=true;$('stage').hidden=true;$('lobby').hidden=false;
   $('lobbyCode').textContent=m.code;
   $('lobbySeats').innerHTML=players.map(p=>`<span class="seat ${p.id===you?'me':''}">${esc(p.name)}${p.bot?' 🤖':''}${p.id===m.host?' 👑':''}</span>`).join('');
   $('lobbyHint').textContent=`${players.length} de ${m.max} jogadores (mínimo ${m.min}). Compartilhe o código com os amigos.`+(you===m.host?' Você é o anfitrião.':' Aguardando o anfitrião começar…');
   $('startBtn').disabled=you!==m.host;$('botsBtn').disabled=you!==m.host||players.length>=m.max;
   return;}
  if(m.t==='state'){host=m.players.find(p=>p.host)?.id;players=m.players;phase=m.phase;
   $('menu').hidden=true;$('lobby').hidden=true;$('stage').hidden=false;
   $('seats').innerHTML=players.map(p=>`<span class="seat ${p.id===you?'me':''}">${esc(p.name)}${p.bot?' 🤖':''}${p.host?' 👑':''}</span>`).join('');
   $('againBtn').hidden=!(phase==='over'&&you===host);
   const def=renderers[slug];
   if(def&&def.render)def.render($('game'),m.state,{act:N.act,you,players,phase,esc,toast:N.toast});
   return;}
 };
 ws.onclose=()=>{if(phase!=='menu')N.toast('Conexão encerrada. Atualize a página para voltar.');};
}
function myName(){const n=$('nameIn').value.trim();if(n)try{localStorage.setItem('maison-name',n);}catch(e){}return n||'Jogador';}
document.addEventListener('DOMContentLoaded',()=>{
 const def=renderers[slug];
 if(!def){$('desc').textContent='Jogo não encontrado.';return;}
 document.title='MAISON · '+def.title;$('title').textContent=def.title;
 $('desc').textContent=def.desc||'';$('howto').textContent=def.howto||'';
 try{$('nameIn').value=localStorage.getItem('maison-name')||'';}catch(e){}
 $('soloBtn').onclick=()=>connect({t:'create',game:slug,name:myName(),solo:true,bots:def.soloBots||0});
 $('createBtn').onclick=()=>connect({t:'create',game:slug,name:myName()});
 $('joinBtn').onclick=()=>{const code=$('codeIn').value.trim().toUpperCase();
  if(code.length!==5)return N.toast('Informe o código de 5 caracteres');
  connect({t:'join',game:slug,code,name:myName()});};
 $('botsBtn').onclick=()=>send({t:'bots',count:1});
 $('startBtn').onclick=()=>send({t:'start'});
 $('againBtn').onclick=()=>send({t:'again'});
 $('leaveBtn').onclick=()=>{location.href='/';};
 // sem menu Copiar do iOS fora de campos de texto
 document.addEventListener('contextmenu',e=>{if(!/INPUT|TEXTAREA/.test(e.target.tagName))e.preventDefault();});
 document.addEventListener('selectstart',e=>{if(!/INPUT|TEXTAREA/.test(e.target.tagName))e.preventDefault();});
});
})();
