(()=>{'use strict';
// MAISON · Escape Room — "A Biblioteca do Faroleiro" (cliente).
// Cena DOM ilustrada com objetos clicáveis; estrutura montada uma vez e só
// atualizada a cada render (~5x/s), para nunca apagar o código digitado
// nem a sequência de símbolos em montagem.
const POS={ // posição de cada objeto na cena (% da largura/altura)
 janela:{l:10,t:16}, quadro:{l:31,t:15}, relogio:{l:50,t:13}, mapa:{l:68,t:16},
 estante:{l:11,t:48}, cofre:{l:31,t:62}, escrivaninha:{l:50,t:58},
 lamparina:{l:63,t:44}, globo:{l:74,t:62}, bau:{l:13,t:84},
 painel:{l:84,t:58}, porta:{l:90,t:30},
};
const SYMBOLS=[['lua','🌙','Lua'],['onda','🌊','Onda'],['estrela','⭐','Estrela'],
 ['concha','🐚','Concha'],['ancora','⚓','Âncora'],['farol','🗼','Farol']];
const CSS=`
.esc-wrap{position:relative}
.esc-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.esc-pill{background:var(--panel);border:1px solid #3a2f22;border-radius:999px;padding:7px 14px;font-size:15px}
.esc-pill b{color:var(--gold)}
.esc-timer{font-size:20px;font-weight:bold;letter-spacing:.06em}
.esc-timer.urgent{color:var(--red);border-color:var(--red);animation:esc-pulse 1s infinite}
@keyframes esc-pulse{50%{opacity:.55}}
.esc-objective{background:linear-gradient(180deg,#2a2118,#211a14);border:1px solid #4a3b28;
 border-left:4px solid var(--gold);border-radius:12px;padding:12px 14px;margin-bottom:12px;line-height:1.45}
.esc-objective .esc-stage{color:var(--gold);font-size:13px;letter-spacing:.12em;text-transform:uppercase}
.esc-layout{display:grid;grid-template-columns:1fr;gap:12px}
@media(min-width:780px){.esc-layout{grid-template-columns:1.55fr 1fr;align-items:start}
 .esc-scene{position:sticky;top:64px}}
.esc-scene{position:relative;width:100%;aspect-ratio:4/3.1;border-radius:16px;overflow:hidden;
 border:1px solid #4a3b28;box-shadow:inset 0 0 60px #000c;
 background:
  radial-gradient(ellipse 60% 45% at 12% 12%,#5a6d8c55,transparent 70%),
  linear-gradient(180deg,#33261a 0%,#2b1f15 62%,#241910 63%,#1a110a 100%)}
.esc-scene.lit{background:
  radial-gradient(ellipse 55% 50% at 63% 44%,#ffca7a44,transparent 70%),
  radial-gradient(ellipse 60% 45% at 12% 12%,#5a6d8c44,transparent 70%),
  linear-gradient(180deg,#3a2b1c 0%,#31241a 62%,#281b11 63%,#1e130b 100%)}
.esc-floor{position:absolute;left:0;right:0;bottom:0;height:24%;
 background:repeating-linear-gradient(90deg,#2e2013 0 46px,#261a0f 46px 48px);
 border-top:3px solid #17100a;opacity:.9}
.esc-rug{position:absolute;left:26%;bottom:3%;width:48%;height:15%;border-radius:50%;
 background:radial-gradient(ellipse,#6e2f2b 0 55%,#8a6a35 56% 68%,#54231f 69%);opacity:.85}
.esc-obj{position:absolute;transform:translate(-50%,-50%);background:transparent;border:2px solid transparent;
 border-radius:14px;color:var(--cream);font-family:inherit;cursor:pointer;padding:4px 6px 2px;
 display:flex;flex-direction:column;align-items:center;gap:0;touch-action:manipulation;min-width:52px}
.esc-obj .esc-emoji{font-size:clamp(30px,7.5vw,46px);line-height:1.05;filter:drop-shadow(0 3px 4px #000a)}
.esc-obj .esc-name{font-size:11px;color:var(--cream);background:#0009;border-radius:6px;padding:1px 6px;white-space:nowrap}
.esc-obj .esc-status{font-size:10px;color:var(--gold);min-height:13px;white-space:nowrap}
.esc-obj:active{transform:translate(-50%,-50%) scale(.96)}
.esc-obj.sel{border-color:var(--gold);background:#d4b06a22}
.esc-obj.done .esc-emoji{filter:drop-shadow(0 0 8px #58c28a)}
.esc-obj-porta .esc-emoji{font-size:clamp(56px,13vw,84px)}
.esc-obj-porta.open{border-color:var(--green);background:#58c28a26}
.esc-obj-lamparina.lit .esc-emoji{filter:drop-shadow(0 0 14px #ffca7a)}
.esc-card{background:var(--panel);border:1px solid #3a2f22;border-radius:14px;padding:13px 14px;margin-bottom:12px}
.esc-card h3{margin:0 0 8px;font-size:14px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
.esc-focus-title{font-size:18px;margin-bottom:5px}
.esc-focus-text{line-height:1.5;color:var(--cream)}
.esc-code-row{display:flex;gap:10px}
.esc-code-row input{flex:1;text-align:center;font-size:26px;letter-spacing:.5em;padding:10px}
.esc-seq{display:flex;gap:8px;justify-content:center;margin:8px 0}
.esc-slot{width:52px;height:52px;border:2px dashed #4a3b28;border-radius:12px;display:flex;
 align-items:center;justify-content:center;font-size:28px;background:#171208}
.esc-slot.full{border-style:solid;border-color:var(--gold)}
.esc-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.esc-sym{background:var(--panel2);border:1px solid #4a3b28;border-radius:12px;color:var(--cream);
 font-family:inherit;font-size:15px;padding:10px 4px;cursor:pointer;touch-action:manipulation}
.esc-sym:active{transform:scale(.96)}
.esc-sym .e{display:block;font-size:28px}
.esc-item{background:var(--panel2);border:2px solid #4a3b28;border-radius:999px;color:var(--cream);
 font-family:inherit;font-size:15px;padding:8px 14px;margin:0 6px 8px 0;cursor:pointer;touch-action:manipulation}
.esc-item.sel{border-color:var(--gold);background:#d4b06a2b;color:var(--gold)}
.esc-clue{border-left:3px solid var(--gold);padding:4px 0 4px 10px;margin-bottom:9px;line-height:1.45}
.esc-clue b{color:var(--gold)}
.esc-log{max-height:230px;overflow-y:auto;line-height:1.5;font-size:14.5px}
.esc-log div{padding:4px 0;border-bottom:1px solid #2e2419}
.esc-log .who{color:var(--gold);font-weight:bold}
.esc-log .k-clue{color:#bfe6cf}.esc-log .k-warn{color:var(--red)}
.esc-log .k-stage{color:var(--gold);font-style:italic}.esc-log .k-hint{color:#ffe1a3}
.esc-log .k-win{color:var(--green);font-weight:bold}.esc-log .k-lose{color:var(--red);font-weight:bold}
.esc-result{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;
 background:#0d0906d9;border-radius:16px;padding:18px}
.esc-result-box{text-align:center;max-width:440px;background:var(--panel);border:1px solid var(--gold);
 border-radius:18px;padding:26px 22px;line-height:1.55}
.esc-result-box .big{font-size:52px}
.esc-result-box h2{margin:6px 0;color:var(--gold)}
.esc-result-box .score{font-size:30px;color:var(--gold);font-weight:bold}
`;
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
let R=null; // referências do DOM montado + estado local da interface

function build(el,ctx){
 el.innerHTML=`<style>${CSS}</style>
 <div class="esc-wrap">
  <div class="esc-top">
   <span class="esc-pill esc-timer" data-r="timer">⏳ 10:00</span>
   <span class="esc-pill" data-r="stagePill"></span>
   <span class="esc-pill" data-r="hintsPill"></span>
  </div>
  <div class="esc-objective"><div class="esc-stage" data-r="stageTitle"></div>
   <div data-r="objective"></div></div>
  <div class="esc-layout">
   <div class="esc-scene" data-r="scene"><div class="esc-floor"></div><div class="esc-rug"></div></div>
   <div>
    <div class="esc-card"><div class="esc-focus-title" data-r="focusTitle"></div>
     <div class="esc-focus-text" data-r="focusText"></div></div>
    <div class="esc-card" data-r="codeBox" hidden><h3>🔐 Código do cofre</h3>
     <div class="esc-code-row">
      <input type="text" data-r="codeIn" inputmode="numeric" pattern="[0-9]*" maxlength="4"
       placeholder="····" autocomplete="off" aria-label="Código de 4 dígitos">
      <button class="btn" data-r="codeBtn" style="flex:0 0 110px">Abrir</button>
     </div>
     <p class="muted small" style="margin:8px 0 0">Código errado custa 10 segundos. Confiram as pistas!</p></div>
    <div class="esc-card" data-r="panelBox" hidden><h3>🎛️ Painel de símbolos</h3>
     <div class="esc-seq" data-r="seq"></div>
     <div class="esc-pad" data-r="pad"></div>
     <div class="row" style="margin-top:10px">
      <button class="btn ghost small" data-r="seqClear">Limpar</button>
      <button class="btn small" data-r="seqBtn">Tentar sequência</button>
     </div>
     <p class="muted small" style="margin:8px 0 0">Sequência errada custa 10 segundos.</p></div>
    <div class="esc-card"><h3>🎒 Inventário do grupo</h3>
     <div data-r="inventory"></div>
     <div class="muted small" data-r="itemHint">Toque num item para selecioná-lo e depois toque onde quer usá-lo.</div></div>
    <div class="esc-card"><h3>🔎 Pistas descobertas</h3><div data-r="clues"></div></div>
    <div class="esc-card"><button class="btn ghost" data-r="hintBtn" style="width:100%"></button></div>
    <div class="esc-card"><h3>📜 Registro do grupo</h3><div class="esc-log" data-r="log"></div></div>
   </div>
  </div>
  <div class="esc-result" data-r="result" hidden><div class="esc-result-box" data-r="resultBox"></div></div>
 </div>`;
 const q=n=>el.querySelector(`[data-r="${n}"]`);
 R={el,ctx,state:null,objs:{},selectedObj:null,selectedItem:null,seq:[],
    hintArmed:false,hintTimer:null,lastElapsed:-1,sig:{},
    timer:q('timer'),stagePill:q('stagePill'),hintsPill:q('hintsPill'),
    stageTitle:q('stageTitle'),objective:q('objective'),scene:q('scene'),
    focusTitle:q('focusTitle'),focusText:q('focusText'),
    codeBox:q('codeBox'),codeIn:q('codeIn'),panelBox:q('panelBox'),
    seqEl:q('seq'),pad:q('pad'),inventory:q('inventory'),itemHint:q('itemHint'),
    clues:q('clues'),hintBtn:q('hintBtn'),log:q('log'),
    result:q('result'),resultBox:q('resultBox')};
 // slots da sequência + teclado de símbolos (montados uma vez)
 R.seqEl.innerHTML='<div class="esc-slot"></div>'.repeat(4);
 R.pad.innerHTML=SYMBOLS.map(([id,e,n])=>
  `<button class="esc-sym" data-sym="${id}"><span class="e">${e}</span>${n}</button>`).join('');
 R.pad.querySelectorAll('[data-sym]').forEach(b=>b.onclick=()=>{
  if(R.seq.length>=4)return R.ctx.toast('A sequência tem 4 símbolos — limpe para recomeçar');
  R.seq.push(b.dataset.sym);drawSeq();});
 q('seqClear').onclick=()=>{R.seq=[];drawSeq();};
 q('seqBtn').onclick=()=>{
  if(R.seq.length!==4)return R.ctx.toast('Monte a sequência de 4 símbolos primeiro');
  R.ctx.act('code','painel',R.seq.join('-'));R.seq=[];drawSeq();};
 const tryCode=()=>{
  const v=R.codeIn.value.trim();
  if(!/^\d{4}$/.test(v))return R.ctx.toast('Digite os 4 dígitos do código');
  R.ctx.act('code','cofre',v);R.codeIn.value='';};
 q('codeBtn').onclick=tryCode;
 R.codeIn.addEventListener('keydown',e=>{if(e.key==='Enter')tryCode();});
 R.codeIn.addEventListener('input',()=>{R.codeIn.value=R.codeIn.value.replace(/\D/g,'').slice(0,4);});
 R.hintBtn.onclick=()=>{
  const s=R.state;if(!s||s.finished)return;
  if(s.hintsLeft<=0)return R.ctx.toast('As dicas acabaram');
  if(!R.hintArmed){R.hintArmed=true;drawHintBtn();
   clearTimeout(R.hintTimer);R.hintTimer=setTimeout(()=>{R.hintArmed=false;drawHintBtn();},3500);return;}
  R.hintArmed=false;clearTimeout(R.hintTimer);
  R.ctx.act('hint');};
}
function drawSeq(){
 const emoji=id=>(SYMBOLS.find(x=>x[0]===id)||[])[1]||'';
 [...R.seqEl.children].forEach((slot,i)=>{
  slot.textContent=R.seq[i]?emoji(R.seq[i]):'';
  slot.classList.toggle('full',!!R.seq[i]);});
}
function drawHintBtn(){
 const s=R.state;if(!s)return;
 R.hintBtn.disabled=s.finished||s.hintsLeft<=0;
 R.hintBtn.textContent=s.hintsLeft<=0?'💡 Dicas esgotadas'
  :R.hintArmed?`Confirmar dica? Custa ${s.hintCost} segundos do relógio`
  :`💡 Pedir dica (${s.hintsLeft} restante${s.hintsLeft>1?'s':''} · −${s.hintCost}s)`;
}
function buildObjects(state){
 for(const o of state.objects){
  if(R.objs[o.id])continue;
  const pos=POS[o.id]||{l:50,t:50};
  const b=document.createElement('button');
  b.className='esc-obj esc-obj-'+o.id;
  b.style.left=pos.l+'%';b.style.top=pos.t+'%';
  b.innerHTML=`<span class="esc-emoji">${o.emoji}</span>`+
   `<span class="esc-name">${R.ctx.esc(o.name)}</span><span class="esc-status"></span>`;
  b.onclick=()=>clickObject(o.id);
  R.scene.appendChild(b);
  R.objs[o.id]={btn:b,status:b.querySelector('.esc-status')};
 }
}
function clickObject(id){
 const s=R.state;if(!s)return;
 if(s.finished)return R.ctx.toast('A partida já terminou');
 R.selectedObj=id;
 if(R.selectedItem){
  const item=R.selectedItem;R.selectedItem=null;
  R.ctx.act('use',item,id);
 }else{
  R.ctx.act('examine',id);
 }
 paintSelection();
}
function paintSelection(){
 for(const[id,o]of Object.entries(R.objs))
  o.btn.classList.toggle('sel',id===R.selectedObj);
 R.inventory.querySelectorAll('[data-item]').forEach(b=>
  b.classList.toggle('sel',b.dataset.item===R.selectedItem));
 const s=R.state;
 const item=s&&s.inventory.find(i=>i.id===R.selectedItem);
 R.itemHint.textContent=item
  ?`${item.emoji} ${item.name} selecionado — agora toque no objeto onde quer usar. Toque no item de novo para cancelar.`
  :'Toque num item para selecioná-lo e depois toque onde quer usá-lo.';
 const f=s&&s.flags;
 R.codeBox.hidden=!(s&&!s.finished&&R.selectedObj==='cofre'&&f&&!f.safeOpen);
 R.panelBox.hidden=!(s&&!s.finished&&R.selectedObj==='painel'&&f&&!f.doorUnlocked);
}

function render(el,state,ctx){
 if(!R||R.el!==el)build(el,ctx);
 R.ctx=ctx;
 // partida nova (relógio voltou): limpa seleção, sequência e campo de código
 if(state.elapsed<R.lastElapsed-1){
  R.selectedObj=null;R.selectedItem=null;R.seq=[];R.codeIn.value='';
  R.hintArmed=false;R.sig={};drawSeq();
 }
 R.lastElapsed=state.elapsed;
 R.state=state;
 buildObjects(state);
 const esc=ctx.esc,f=state.flags;

 R.timer.textContent='⏳ '+mmss(state.timeLeft);
 R.timer.classList.toggle('urgent',!state.finished&&state.timeLeft<=60);
 R.stagePill.innerHTML=`Etapa <b>${state.stage.n}/${state.stage.total}</b>`;
 R.hintsPill.innerHTML='💡 '+'●'.repeat(state.hintsLeft)+'○'.repeat(state.hintsUsed);
 R.stageTitle.textContent=`Etapa ${state.stage.n} de ${state.stage.total} · ${state.stage.title}`;
 R.objective.textContent=state.finished
  ?(state.won?'Vocês escaparam da biblioteca do faroleiro!':'O tempo acabou… a biblioteca guarda seu segredo.')
  :state.stage.objective;
 R.scene.classList.toggle('lit',!!f.lampLit);

 for(const o of state.objects){
  const ref=R.objs[o.id];if(!ref)continue;
  if(ref.status.textContent!==o.status)ref.status.textContent=o.status;
  ref.btn.classList.toggle('done',
   (o.id==='cofre'&&f.safeOpen)||(o.id==='escrivaninha'&&f.drawerOpen)||
   (o.id==='painel'&&f.doorUnlocked)||(o.id==='estante'&&f.foundYear)||
   (o.id==='mapa'&&f.symbolsKnown));
  if(o.id==='porta')ref.btn.classList.toggle('open',!!f.doorUnlocked);
  if(o.id==='lamparina')ref.btn.classList.toggle('lit',!!f.lampLit);
 }

 // foco: o que VOCÊ examinou por último (cada jogador tem o seu)
 const focusSig=state.focus?state.focus.obj+'|'+state.focus.text:'';
 if(R.sig.focus!==focusSig){
  R.sig.focus=focusSig;
  if(state.focus){
   R.focusTitle.textContent=state.focus.title;
   R.focusText.textContent=state.focus.text;
   R.selectedObj=state.focus.obj;
  }else{
   R.focusTitle.textContent='🗼 '+state.theme;
   R.focusText.textContent=state.intro+' Toque num objeto da sala para examinar.';
  }
 }

 const invSig=JSON.stringify(state.inventory.map(i=>i.id));
 if(R.sig.inv!==invSig){
  R.sig.inv=invSig;
  if(R.selectedItem&&!state.inventory.some(i=>i.id===R.selectedItem))R.selectedItem=null;
  R.inventory.innerHTML=state.inventory.length
   ?state.inventory.map(i=>`<button class="esc-item" data-item="${i.id}">${i.emoji} ${esc(i.name)}</button>`).join('')
   :'<span class="muted">Nada ainda — examinem a sala.</span>';
  R.inventory.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{
   R.selectedItem=R.selectedItem===b.dataset.item?null:b.dataset.item;
   paintSelection();});
 }
 const clueSig=JSON.stringify(state.clues);
 if(R.sig.clues!==clueSig){
  R.sig.clues=clueSig;
  R.clues.innerHTML=state.clues.length
   ?state.clues.map(c=>`<div class="esc-clue"><b>${esc(c.label)}:</b> ${esc(c.text)}</div>`).join('')
   :'<span class="muted">Nenhuma pista ainda. O quadro e a estante parecem promissores…</span>';
 }
 const logSig=state.log.length+'|'+(state.log.length?state.log[state.log.length-1].text:'');
 if(R.sig.log!==logSig){
  R.sig.log=logSig;
  const nearBottom=R.log.scrollHeight-R.log.scrollTop-R.log.clientHeight<60;
  R.log.innerHTML=state.log.map(e=>
   `<div class="k-${esc(e.kind)}"><span class="muted">${mmss(e.t)}</span> `+
   (e.who?`<span class="who">${esc(e.who)}</span> `:'')+esc(e.text)+'</div>').join('');
  if(nearBottom)R.log.scrollTop=R.log.scrollHeight;
 }
 drawHintBtn();
 paintSelection();

 if(state.finished&&state.result){
  const r=state.result;
  const sig=JSON.stringify(r);
  if(R.sig.result!==sig){
   R.sig.result=sig;
   R.resultBox.innerHTML=r.won
    ?`<div class="big">🎉🗼</div><h2>Vocês escaparam!</h2>
      <div class="score">${r.score} pontos</div>
      <div><b>${esc(r.rating)}</b></div>
      <div class="muted">Tempo restante: ${mmss(r.timeLeft)} · dicas usadas: ${r.hintsUsed} · códigos errados: ${r.attempts}</div>
      <p class="muted small">O anfitrião pode tocar em “Jogar de novo” abaixo — os códigos mudam a cada partida.</p>`
    :`<div class="big">🌊⏳</div><h2>Tempo esgotado</h2>
      <div><b>${esc(r.rating)}</b></div>
      <div class="muted">Vocês chegaram à etapa ${state.stage.n} de ${state.stage.total} · dicas usadas: ${r.hintsUsed} · códigos errados: ${r.attempts}</div>
      <p class="muted small">O anfitrião pode tocar em “Jogar de novo” abaixo — os códigos mudam a cada partida.</p>`;
  }
  R.result.hidden=false;
 }else{
  R.result.hidden=true;R.sig.result='';
 }
}

window.NOVOS.register('escape-room',{
 title:'Escape Room',
 desc:'Cooperativo de 1 a 6 jogadores: escapem da biblioteca do faroleiro em 10 minutos, examinando a sala, juntando pistas e destravando enigmas em cadeia. Inventário e descobertas são do grupo inteiro.',
 howto:'Toque nos objetos para examinar. Selecione um item do inventário e toque onde quer usá-lo. Códigos errados e dicas custam tempo do relógio. Dá para jogar solo ou adicionar jogadores virtuais no lobby para ajudar.',
 soloBots:0,
 render,
});
})();
