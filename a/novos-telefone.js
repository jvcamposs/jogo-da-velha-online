(()=>{'use strict';
// MAISON · Telefone Desenhado (cliente).
// render() roda ~5x/s: a estrutura é montada uma vez por fase/rodada e só
// relógio, status e votos são atualizados — o desenho em andamento e o texto
// digitado nunca são apagados por um render.
const PAPER='#fff8ec';
const COLORS=['#2b2118','#d64541','#e8833a','#d9a441','#3f9e5f','#3a6fd8','#7ec3e8','#e87aa1','#8a5fc0','#8a5a33'];
const SIZES=[{w:0.005,label:'Fino',dot:5},{w:0.011,label:'Médio',dot:10},{w:0.02,label:'Grosso',dot:17}];
const IDEAS=[
 'Um gato de óculos pilotando um foguete','Uma casa com chaminé soltando corações',
 'Um peixe de guarda-chuva na chuva','Um cachorro comendo um bolo gigante',
 'Um robô dançando na praia','Uma bicicleta com asas voando sobre a cidade',
 'Um elefante equilibrando uma xícara na tromba','Um pinguim de cachecol tomando sorvete',
 'Um tubarão escovando os dentes','Um barco pirata navegando num mar de gelatina',
 'Um sapo príncipe com coroa torta','Uma pizza com pernas fugindo do forno',
 'Um dinossauro tentando andar de bicicleta','Um macaco tocando guitarra na floresta',
 'Um fantasma com medo do escuro','Uma abelha rainha com coroa de flores',
 'Um boneco de neve tomando sol na praia','Um pássaro entregando cartas de bicicleta',
];

const CSS=`
.td-card{background:var(--panel);border:1px solid #3a2f22;border-radius:14px;padding:16px;margin-bottom:14px}
.td-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.td-head h2{margin:0;font-size:21px;color:var(--gold);letter-spacing:.02em}
.td-round{color:var(--muted);font-size:14px}
.td-timer{margin-left:auto;font-size:26px;font-weight:bold;color:var(--cream);font-variant-numeric:tabular-nums}
.td-timer.low{color:var(--red)}
.td-bar{height:8px;border-radius:99px;background:#171208;border:1px solid #4a3b28;overflow:hidden;margin:10px 0 4px}
.td-bar i{display:block;height:100%;background:linear-gradient(90deg,#c9a24f,#e6c87e);border-radius:99px;transition:width .25s linear}
.td-bar i.low{background:var(--red)}
.td-status{color:var(--muted);font-size:14px;margin:8px 0 0}
.td-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.td-chip{background:var(--panel2);border:1px solid #4a3b28;border-radius:999px;padding:4px 11px;font-size:13px;color:var(--muted)}
.td-chip.done{color:var(--green);border-color:var(--green)}
.td-chip.me{border-color:var(--gold);color:var(--gold)}
.td-prompt{font-size:22px;line-height:1.35;text-align:center;padding:18px 14px;margin:14px 0;
 background:#171208;border:1px dashed #6b573a;border-radius:12px;color:var(--cream)}
.td-prompt small{display:block;font-size:13px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase;margin-bottom:8px}
.td-paper{background:${PAPER};border-radius:12px;border:3px solid #6b573a;overflow:hidden;line-height:0}
.td-paper canvas{display:block;width:100%;aspect-ratio:4/3;touch-action:none;cursor:crosshair}
.td-paper.locked canvas{cursor:default;opacity:.92}
.td-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}
.td-swatches{display:flex;gap:6px;flex-wrap:wrap}
.td-swatch{width:34px;height:34px;border-radius:50%;border:2px solid #4a3b28;padding:0;cursor:pointer;touch-action:manipulation}
.td-swatch.sel{border-color:var(--gold);box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--gold)}
.td-tool{background:var(--panel2);color:var(--cream);border:1px solid #4a3b28;border-radius:10px;
 padding:9px 13px;font-family:inherit;font-size:14px;cursor:pointer;touch-action:manipulation;
 display:inline-flex;align-items:center;gap:7px}
.td-tool.sel{border-color:var(--gold);color:var(--gold)}
.td-tool:disabled{opacity:.45}
.td-tool .dot{background:currentColor;border-radius:50%;display:inline-block}
.td-send{width:100%;margin-top:14px;font-size:18px;padding:15px}
.td-count{text-align:right;color:var(--muted);font-size:13px;margin-top:5px}
.td-wait{text-align:center;color:var(--green);font-size:17px;padding:12px 0 2px}
.td-album{border:1px solid #4a3b28;border-radius:14px;padding:14px;margin-bottom:18px;background:#1c150f}
.td-album.winner{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold),0 6px 24px #0008}
.td-album-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.td-album-head h3{margin:0;font-size:18px;color:var(--gold)}
.td-votes{color:var(--muted);font-size:14px}
.td-vote{margin-left:auto}
.td-vote.sel{background:linear-gradient(180deg,#7fd6a8,#58c28a);color:#0d2417}
.td-step{margin:0}
.td-step-label{color:var(--muted);font-size:13px;letter-spacing:.05em;text-transform:uppercase;margin:0 0 6px}
.td-phrase{font-size:19px;line-height:1.4;background:#171208;border:1px solid #4a3b28;
 border-radius:12px;padding:13px 15px;color:var(--cream)}
.td-phrase .auto{color:var(--muted);font-size:13px}
.td-arrow{text-align:center;color:var(--gold);font-size:20px;line-height:1;padding:7px 0}
.td-banner{text-align:center;font-size:20px;color:var(--gold);padding:6px 0 2px;line-height:1.45}
@media(max-width:640px){.td-prompt{font-size:19px}.td-timer{font-size:22px}.td-swatch{width:32px;height:32px}}
`;
function ensureStyle(){
 if(document.getElementById('td-style'))return;
 const s=document.createElement('style');s.id='td-style';s.textContent=CSS;
 document.head.appendChild(s);
}

// Desenha traços normalizados num canvas (papel claro já vem do CSS).
function paint(canvas,strokes){
 const g=canvas.getContext('2d');
 g.clearRect(0,0,canvas.width,canvas.height);
 g.lineCap='round';g.lineJoin='round';
 for(const tr of strokes||[]){
  if(!tr.pts||!tr.pts.length)continue;
  g.strokeStyle=tr.c;g.lineWidth=Math.max(1,tr.w*canvas.width);
  g.beginPath();
  tr.pts.forEach((pt,i)=>{
   const x=pt[0]*canvas.width,y=pt[1]*canvas.height;
   if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  });
  if(tr.pts.length===1)g.lineTo(tr.pts[0][0]*canvas.width+0.1,tr.pts[0][1]*canvas.height);
  g.stroke();
 }
}

let ui=null;   // estrutura persistente da fase atual

function nameOf(ctx,id){
 const p=(ctx.players||[]).find(x=>x.id===id);
 return p?p.name:'Jogador '+(id+1);
}
function chipsHtml(state,ctx,flags){
 return (ctx.players||[]).map(p=>
  `<span class="td-chip ${flags[p.id]?'done':''} ${p.id===ctx.you?'me':''}">${flags[p.id]?'✓ ':''}${ctx.esc(p.name)}${p.bot?' 🤖':''}</span>`
 ).join('');
}
function headHtml(title,state){
 return `<div class="td-head"><h2>${title}</h2>
  <span class="td-round">Rodada ${state.round} de ${state.rounds}</span>
  <span class="td-timer" data-td="timer"></span></div>
  <div class="td-bar"><i data-td="bar"></i></div>
  <p class="td-status" data-td="status"></p>
  <div class="td-chips" data-td="chips"></div>`;
}

function buildWrite(el,state,ctx){
 const first=!state.prompt;
 const title=first?'✍️ Escreva uma frase':'✍️ O que é esse desenho?';
 el.innerHTML=`<div class="td-card">${headHtml(title,state)}
  ${first
    ?`<div class="td-prompt"><small>Começo do seu álbum</small>Escreva uma frase engraçada.<br>
       <span class="muted" style="font-size:15px">O próximo jogador vai desenhá-la sem você ver!</span></div>`
    :`<p class="td-step-label" style="margin-top:14px">Desenho que você recebeu — descreva em uma frase:</p>
      <div class="td-paper"><canvas width="900" height="675" data-td="promptCanvas"></canvas></div>`}
  <label>Sua frase</label>
  <textarea data-td="text" rows="3" maxlength="140" autocomplete="off"
    placeholder="${first?'Ex.: Um gato de óculos pilotando um foguete':'Ex.: Um gato pilotando um foguete'}"></textarea>
  <div class="td-count"><span data-td="count">0</span>/140</div>
  <div class="row" style="margin-top:8px">
   ${first?'<button class="btn ghost" data-td="idea" type="button">🎲 Sortear ideia</button>':''}
   <button class="btn" data-td="send" type="button" style="flex:2">Enviar frase</button>
  </div>
  <div class="td-wait" data-td="wait" hidden>✓ Enviado! Aguardando os outros jogadores…</div>
 </div>`;
 const q=s=>el.querySelector(`[data-td="${s}"]`);
 ui={key:ui.key,el,kind:'write',draft:'',sentAt:0,chipsCache:'',
     timer:q('timer'),bar:q('bar'),status:q('status'),chips:q('chips'),
     text:q('text'),count:q('count'),send:q('send'),wait:q('wait')};
 if(!first)paint(q('promptCanvas'),state.prompt.strokes);
 ui.text.addEventListener('input',()=>{
  ui.draft=ui.text.value;ui.count.textContent=String(ui.text.value.length);
 });
 const idea=q('idea');
 if(idea)idea.onclick=()=>{
  let t=IDEAS[Math.floor(Math.random()*IDEAS.length)];
  if(t===ui.text.value)t=IDEAS[(IDEAS.indexOf(t)+1)%IDEAS.length];
  ui.text.value=t;ui.draft=t;ui.count.textContent=String(t.length);ui.text.focus();
 };
 ui.send.onclick=()=>{
  const t=ui.text.value.replace(/\s+/g,' ').trim();
  if(!t)return ctx.toast('Escreva uma frase antes de enviar');
  ui.sentAt=Date.now();
  ctx.act('phrase',t);
 };
}

function buildDraw(el,state,ctx){
 el.innerHTML=`<div class="td-card">${headHtml('🎨 Desenhe a frase',state)}
  <div class="td-prompt"><small>Frase para desenhar</small>“${ctx.esc(state.prompt?state.prompt.text:'')}”</div>
  <div class="td-paper" data-td="paper"><canvas width="900" height="675" data-td="canvas"></canvas></div>
  <div class="td-tools">
   <div class="td-swatches" data-td="swatches"></div>
  </div>
  <div class="td-tools" style="margin-top:0">
   ${SIZES.map((s,i)=>`<button class="td-tool ${i===1?'sel':''}" type="button" data-size="${i}">
     <span class="dot" style="width:${s.dot}px;height:${s.dot}px"></span>${s.label}</button>`).join('')}
   <button class="td-tool" type="button" data-td="eraser">🧽 Borracha</button>
   <button class="td-tool" type="button" data-td="undo">↩ Desfazer</button>
   <button class="td-tool" type="button" data-td="clear">🗑 Limpar</button>
  </div>
  <button class="btn td-send" data-td="send" type="button">Enviar desenho</button>
  <div class="td-wait" data-td="wait" hidden>✓ Enviado! Aguardando os outros jogadores…</div>
 </div>`;
 const q=s=>el.querySelector(`[data-td="${s}"]`);
 ui={key:ui.key,el,kind:'draw',strokes:[],color:COLORS[0],width:SIZES[1].w,eraser:false,
     drawing:null,sentAt:0,chipsCache:'',
     timer:q('timer'),bar:q('bar'),status:q('status'),chips:q('chips'),
     paper:q('paper'),canvas:q('canvas'),send:q('send'),wait:q('wait'),
     eraserBtn:q('eraser'),undoBtn:q('undo'),clearBtn:q('clear')};
 const sw=q('swatches');
 sw.innerHTML=COLORS.map((c,i)=>
  `<button class="td-swatch ${i===0?'sel':''}" type="button" data-color="${c}"
    style="background:${c}" aria-label="Cor ${c}"></button>`).join('');
 sw.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{
  ui.color=b.dataset.color;ui.eraser=false;
  sw.querySelectorAll('.td-swatch').forEach(x=>x.classList.toggle('sel',x===b));
  ui.eraserBtn.classList.remove('sel');
 });
 el.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{
  ui.width=SIZES[Number(b.dataset.size)].w;
  el.querySelectorAll('[data-size]').forEach(x=>x.classList.toggle('sel',x===b));
 });
 ui.eraserBtn.onclick=()=>{
  ui.eraser=!ui.eraser;
  ui.eraserBtn.classList.toggle('sel',ui.eraser);
  if(ui.eraser)sw.querySelectorAll('.td-swatch').forEach(x=>x.classList.remove('sel'));
 };
 ui.undoBtn.onclick=()=>{ui.strokes.pop();paint(ui.canvas,ui.strokes);};
 ui.clearBtn.onclick=()=>{ui.strokes=[];paint(ui.canvas,ui.strokes);};

 const pos=e=>{
  const r=ui.canvas.getBoundingClientRect();
  return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),
          Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))];
 };
 const locked=()=>ui.paper.classList.contains('locked');
 ui.canvas.addEventListener('pointerdown',e=>{
  if(locked())return;
  e.preventDefault();
  try{ui.canvas.setPointerCapture(e.pointerId);}catch(_){}
  if(ui.strokes.length>=110)return ctx.toast('Traços demais! Use Desfazer ou Limpar.');
  ui.drawing={c:ui.eraser?PAPER:ui.color,w:ui.eraser?Math.max(ui.width,0.02):ui.width,pts:[pos(e)]};
  ui.strokes.push(ui.drawing);
  paint(ui.canvas,ui.strokes);
 });
 ui.canvas.addEventListener('pointermove',e=>{
  if(!ui.drawing||locked())return;
  e.preventDefault();
  const p=pos(e),last=ui.drawing.pts[ui.drawing.pts.length-1];
  if(Math.hypot(p[0]-last[0],p[1]-last[1])<0.004)return;   // simplifica os pontos
  if(ui.drawing.pts.length>=380)return;
  ui.drawing.pts.push(p);
  // segmento incremental: redesenha só o último trecho, sem apagar o resto
  const g=ui.canvas.getContext('2d');
  g.strokeStyle=ui.drawing.c;g.lineWidth=Math.max(1,ui.drawing.w*ui.canvas.width);
  g.lineCap='round';g.lineJoin='round';g.beginPath();
  g.moveTo(last[0]*ui.canvas.width,last[1]*ui.canvas.height);
  g.lineTo(p[0]*ui.canvas.width,p[1]*ui.canvas.height);g.stroke();
 });
 const endStroke=()=>{ui.drawing=null;};
 ui.canvas.addEventListener('pointerup',endStroke);
 ui.canvas.addEventListener('pointercancel',endStroke);
 ui.canvas.addEventListener('contextmenu',e=>e.preventDefault());

 ui.send.onclick=()=>{
  if(!ui.strokes.length)ctx.toast('Enviando desenho em branco…');
  ui.sentAt=Date.now();
  ctx.act('draw',ui.strokes.map(tr=>({c:tr.c,w:tr.w,pts:tr.pts.map(p=>[+p[0].toFixed(3),+p[1].toFixed(3)])})));
 };
}

function buildReveal(el,state,ctx){
 const albums=state.albums||[];
 el.innerHTML=`<div class="td-card">
  <div class="td-head"><h2>🎉 Revelação dos álbuns</h2>
   <span class="td-timer" data-td="timer"></span></div>
  <div class="td-bar"><i data-td="bar"></i></div>
  <p class="td-status" data-td="status"></p>
  <div class="td-chips" data-td="chips"></div>
  <div class="td-banner" data-td="banner" hidden></div>
 </div>
 ${albums.map((a,i)=>`<section class="td-album" data-album="${i}">
   <div class="td-album-head">
    <h3>📖 Álbum de ${ctx.esc(nameOf(ctx,a.owner))}${a.owner===ctx.you?' (você)':''}</h3>
    <span class="td-votes" data-td="votes"></span>
    <button class="btn small td-vote" type="button" data-vote="${i}">😂 Mais engraçado</button>
   </div>
   ${a.steps.map((stp,j)=>`
    ${j?'<div class="td-arrow">↓</div>':''}
    <div class="td-step">
     <p class="td-step-label">${j+1} · ${ctx.esc(nameOf(ctx,stp.by))} ${stp.kind==='phrase'?'escreveu':'desenhou'}</p>
     ${stp.kind==='phrase'
       ?`<div class="td-phrase">“${ctx.esc(stp.text)}”${stp.auto?' <span class="auto">(frase sorteada)</span>':''}</div>`
       :`<div class="td-paper"><canvas width="600" height="450" data-step="${j}"></canvas></div>`}
    </div>`).join('')}
  </section>`).join('')}`;
 const q=s=>el.querySelector(`[data-td="${s}"]`);
 ui={key:ui.key,el,kind:'reveal',chipsCache:'',bannerCache:'',
     timer:q('timer'),bar:q('bar'),status:q('status'),chips:q('chips'),banner:q('banner'),
     cards:[...el.querySelectorAll('[data-album]')].map(card=>({
       card,votes:card.querySelector('[data-td="votes"]'),
       btn:card.querySelector('[data-vote]'),
     }))};
 albums.forEach((a,i)=>{
  a.steps.forEach((stp,j)=>{
   if(stp.kind!=='draw')return;
   const cv=ui.cards[i].card.querySelector(`canvas[data-step="${j}"]`);
   if(cv)paint(cv,stp.strokes);
  });
 });
 ui.cards.forEach((c,i)=>{c.btn.onclick=()=>ctx.act('vote',i);});
}

function updateClock(state){
 const t=state.timeLeft;
 ui.timer.textContent=state.phase==='done'?'🏁':t+'s';
 ui.timer.classList.toggle('low',state.phase!=='done'&&t<=10);
 const pct=state.roundTime?Math.max(0,Math.min(100,t/state.roundTime*100)):0;
 ui.bar.style.width=pct+'%';
 ui.bar.classList.toggle('low',state.phase!=='done'&&t<=10);
}
function updateChips(html){
 if(html!==ui.chipsCache){ui.chipsCache=html;ui.chips.innerHTML=html;}
}

function render(el,state,ctx){
 ensureStyle();
 if(!state)return;
 const key=state.phase==='play'
   ?'play-'+state.round+'-'+state.kind
   :'reveal';
 if(!ui||ui.el!==el||ui.key!==key){
  ui={key,el};
  if(state.phase==='play'&&state.kind==='phrase')buildWrite(el,state,ctx);
  else if(state.phase==='play')buildDraw(el,state,ctx);
  else buildReveal(el,state,ctx);
 }
 updateClock(state);

 if(state.phase==='play'){
  updateChips(chipsHtml(state,ctx,state.submitted));
  const left=(ctx.players||[]).length-state.submittedCount;
  ui.status.textContent=state.mySubmitted
    ?'Você já enviou. '+(left>0?`Falta${left>1?'m':''} ${left} jogador${left>1?'es':''}…`:'Fechando a rodada…')
    :(state.kind==='phrase'
      ?'Escreva e envie — quando todos enviarem (ou o tempo acabar), os álbuns passam adiante.'
      :'Desenhe e envie — quando todos enviarem (ou o tempo acabar), os álbuns passam adiante.');
  // Trava após o envio confirmado pelo servidor; se o envio foi recusado
  // (toast de erro), destrava depois de ~2,5s para tentar de novo.
  if(ui.sentAt&&!state.mySubmitted&&Date.now()-ui.sentAt>2500)ui.sentAt=0;
  const busy=state.mySubmitted||!!ui.sentAt;
  ui.send.disabled=busy;
  ui.send.textContent=state.mySubmitted?'✓ Enviado':(ui.sentAt?'Enviando…'
    :(ui.kind==='write'?'Enviar frase':'Enviar desenho'));
  ui.wait.hidden=!state.mySubmitted;
  if(ui.kind==='write'){
   ui.text.readOnly=state.mySubmitted;
  }else{
   ui.paper.classList.toggle('locked',state.mySubmitted);
   ui.undoBtn.disabled=state.mySubmitted;
   ui.clearBtn.disabled=state.mySubmitted;
   ui.eraserBtn.disabled=state.mySubmitted;
  }
  return;
 }

 // Revelação / fim: só atualiza votos, status e vencedor (álbuns já montados).
 updateChips(chipsHtml(state,ctx,state.voted));
 const done=state.phase==='done';
 const votedCount=(state.voted||[]).filter(Boolean).length;
 const total=(ctx.players||[]).length;
 ui.status.textContent=done
  ?'Votação encerrada. Veja como cada frase se transformou!'
  :`Vote no álbum mais engraçado (não vale o seu). ${votedCount} de ${total} já votaram — pode trocar o voto.`;
 (state.albums||[]).forEach((a,i)=>{
  const c=ui.cards[i];if(!c)return;
  const n=a.votes||0;
  c.votes.textContent=n?`😂 ${n} voto${n>1?'s':''}`:'';
  c.btn.disabled=done||a.owner===ctx.you;
  c.btn.classList.toggle('sel',state.myVote===i);
  c.btn.textContent=a.owner===ctx.you?'Seu álbum'
    :(state.myVote===i?'✓ Seu voto':'😂 Mais engraçado');
  c.card.classList.toggle('winner',done&&(state.winners||[]).includes(i));
 });
 let banner='';
 if(done){
  const w=state.winners||[];
  banner=w.length
   ?'🏆 '+(w.length>1?'Empate! Álbuns mais engraçados: ':'Álbum mais engraçado: ')
     +w.map(i=>ctx.esc(nameOf(ctx,state.albums[i].owner))).join(' e ')
     +` (${state.albums[w[0]].votes} voto${state.albums[w[0]].votes>1?'s':''})`
   :'Ninguém votou desta vez. Na próxima, caprichem nas frases!';
 }
 if(banner!==ui.bannerCache){
  ui.bannerCache=banner;
  ui.banner.innerHTML=banner;
  ui.banner.hidden=!banner;
 }
}

window.NOVOS.register('telefone-desenhado',{
 title:'Telefone Desenhado',
 desc:'A frase vira desenho, o desenho vira frase… e no fim ninguém reconhece o começo!',
 howto:'3 a 10 jogadores. Cada um começa um álbum escrevendo uma frase; os álbuns passam de mão em mão alternando desenho e descrição. Na revelação, vote no álbum mais engraçado. Solo: você + 3 bots.',
 soloBots:3,
 render,
});
})();
