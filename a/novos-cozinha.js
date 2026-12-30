(()=>{'use strict';
// MAISON · Cozinha Caótica (cliente): canvas 2D vista de cima, toque na
// estação para ir até ela e interagir. Estrutura montada uma vez; o estado
// (5x/s) só atualiza textos/pedidos e o desenho roda em requestAnimationFrame
// com posições suavizadas.
let S=null, CTX=null, EL=null, raf=0, lastNoteId=0, lastMsgId=0, prevT=-1;
const smooth={}; // id -> {x,y} posição desenhada (interpolada)

function build(el){
  el.innerHTML=
   '<div class="card" style="padding:12px">'
  +'<div id="czHud" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;font-size:16px"></div>'
  +'<div id="czOrders" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"></div>'
  +'<canvas id="czCanvas" class="game" width="960" height="640" aria-label="Cozinha"></canvas>'
  +'<p class="muted small" style="margin:10px 0 0">Toque numa estação: seu cozinheiro vai até lá e interage. '
  +'Fluxo: despensa → 🔪 tábua / 🍳 fogão → 🍽️ montagem → pegue o prato → 🔔 servir. '
  +'No teclado: setas/WASD movem, espaço interage.</p>'
  +'<div class="row" style="margin-top:10px">'
  +'<button class="btn ghost small" id="czServe">🔔 Servir</button>'
  +'<button class="btn ghost small" id="czTrash">🗑️ Lixeira</button>'
  +'<button class="btn ghost small" id="czAct">✋ Interagir</button>'
  +'</div>'
  +'<div id="czOver" hidden style="text-align:center;padding:18px 8px 6px"></div>'
  +'</div>';
  const cv=el.querySelector('#czCanvas');
  const tap=ev=>{
    if(!S||!CTX||S.over)return;
    const r=cv.getBoundingClientRect();
    const px=(ev.clientX-r.left)/r.width*S.grid.w, py=(ev.clientY-r.top)/r.height*S.grid.h;
    let best=null,bd=1.35;
    for(const s of S.stations){
      const d=Math.hypot(px-(s.x+0.5),py-(s.y+0.5));
      if(d<bd){bd=d;best=s;}
    }
    if(best)CTX.act('go',best.id);
    else CTX.act('move',Math.round(px*10)/10,Math.round(py*10)/10);
  };
  cv.addEventListener('pointerdown',ev=>{ev.preventDefault();tap(ev);});
  el.querySelector('#czServe').onclick=()=>CTX&&CTX.act('go','servir');
  el.querySelector('#czTrash').onclick=()=>CTX&&CTX.act('go','lixeira');
  el.querySelector('#czAct').onclick=()=>CTX&&CTX.act('interact');
  document.addEventListener('keydown',ev=>{
    if(!S||!CTX||S.over||/INPUT|TEXTAREA/.test(ev.target.tagName))return;
    const k=ev.key.toLowerCase();
    const dirs={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
    if(dirs[k]){ev.preventDefault();CTX.act('nudge',dirs[k][0],dirs[k][1]);}
    else if(k===' '){ev.preventDefault();CTX.act('interact');}
  });
  if(!raf){const loop=()=>{raf=requestAnimationFrame(loop);draw();};loop();}
}

function fmtTime(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}

function update(el,state,ctx){
  const esc=ctx.esc;
  if(state.t<prevT){lastNoteId=0;lastMsgId=0;for(const k in smooth)delete smooth[k];} // partida nova
  prevT=state.t;
  const hud=el.querySelector('#czHud');
  hud.innerHTML=
    '<span>⏱️ <b style="color:var(--gold)">'+fmtTime(state.timeLeft)+'</b></span>'
   +'<span>⭐ <b>'+state.score+'</b> pontos</span>'
   +(state.combo>1?'<span style="color:var(--gold)">🔥 combo x'+state.combo+'</span>':'')
   +'<span>'+'❤️'.repeat(Math.max(0,state.hearts))+'</span>'
   +'<span class="muted small">'+state.served+' servidos</span>';
  const me=state.players[state.you];
  const carryTxt=me&&me.carry
    ?(me.carry.plate?'🍽️ prato com '+me.carry.plate.map(k=>state.items[k].icon).join(' ')
      :state.items[me.carry.k].icon+' '+state.items[me.carry.k].label)
    :'mãos vazias';
  hud.innerHTML+='<span class="chip">Você: '+esc(carryTxt)+'</span>';

  el.querySelector('#czOrders').innerHTML=state.orders.length?state.orders.map(o=>{
    const f=o.patienceFrac, col=f>0.45?'var(--green)':f>0.2?'#e0c46b':'var(--red)';
    return '<div style="flex:1 1 150px;min-width:140px;background:var(--panel2);border:1px solid #4a3b28;border-radius:10px;padding:8px 10px">'
      +'<div style="font-size:15px">'+o.icon+' <b>'+esc(o.name)+'</b> <span class="muted small">'+o.patience+'s</span></div>'
      +'<div style="font-size:14px;margin:3px 0">'+o.needs.map(k=>state.items[k].icon+' <span class="small">'+esc(state.items[k].label)+'</span>').join(' + ')+'</div>'
      +'<div style="height:7px;background:#171208;border-radius:99px;overflow:hidden"><div style="height:100%;width:'+Math.round(f*100)+'%;background:'+col+'"></div></div>'
      +'</div>';
  }).join(''):'<span class="muted">Aguardando pedidos…</span>';

  if(me&&me.noteId!==lastNoteId){lastNoteId=me.noteId;if(me.note)ctx.toast(me.note);}
  if(state.msgId!==lastMsgId){lastMsgId=state.msgId;if(state.msg)ctx.toast(state.msg);}

  const over=el.querySelector('#czOver');
  if(state.over||ctx.phase==='over'){
    const stars='⭐'.repeat(state.stars)+'☆'.repeat(3-state.stars);
    over.hidden=false;
    over.innerHTML='<div style="font-size:34px;letter-spacing:.15em">'+stars+'</div>'
      +'<h2 style="margin:6px 0;color:var(--gold)">'+(state.hearts<=0?'Os clientes perderam a paciência!':'Fim do expediente!')+'</h2>'
      +'<p style="margin:4px 0;font-size:18px"><b>'+state.score+'</b> pontos · '+state.served+' pratos servidos · '
      +state.expired+' pedidos perdidos · melhor combo x'+state.bestCombo+'</p>'
      +(state.metas?'<p class="muted small">Metas: ⭐ '+state.metas[0]+' · ⭐⭐ '+state.metas[1]+' · ⭐⭐⭐ '+state.metas[2]+'</p>':'');
  }else over.hidden=true;
}

function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}

function draw(){
  if(!EL||!S)return;
  const cv=EL.querySelector('#czCanvas');if(!cv)return;
  const g=cv.getContext('2d'), W=S.grid.w, H=S.grid.h, C=cv.width/W;
  // piso xadrez quente
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    g.fillStyle=(x+y)%2?'#2a2118':'#241b12';
    g.fillRect(x*C,y*C,C,C);
  }
  g.strokeStyle='#3a2f22';g.lineWidth=1;
  for(let x=0;x<=W;x++){g.beginPath();g.moveTo(x*C,0);g.lineTo(x*C,H*C);g.stroke();}
  for(let y=0;y<=H;y++){g.beginPath();g.moveTo(0,y*C);g.lineTo(W*C,y*C);g.stroke();}

  // estações
  g.textAlign='center';g.textBaseline='middle';
  for(const s of S.stations){
    const x=s.x*C+4,y=s.y*C+4,w=C-8,h=C-8;
    const ready=s.slot&&s.slot.ready, burning=s.slot&&s.slot.ready&&!s.slot.burnt&&s.slot.burnFrac>0.55;
    g.fillStyle=s.kind==='serve'?'#4a3a1c':s.kind==='trash'?'#33302c':'#3d2f1e';
    rr(g,x,y,w,h,12);g.fill();
    g.strokeStyle=burning&&Math.floor(Date.now()/250)%2?'#e0786b':ready?'#58c28a':'#d4b06a';
    g.lineWidth=ready?3:1.5;g.stroke();
    g.font='30px serif';
    g.fillText(s.slot?s.slot.icon:s.icon,x+w/2,y+h/2-9);
    g.font='bold 13px Georgia,serif';g.fillStyle='#f3e9d2';
    g.fillText(s.label,x+w/2,y+h-12);
    if(s.slot){
      // barra de preparo / risco de queimar
      const f=s.slot.burnt?1:s.slot.prog<1?s.slot.prog:s.slot.burnFrac;
      g.fillStyle='#171208';rr(g,x+6,y+5,w-12,7,4);g.fill();
      g.fillStyle=s.slot.burnt?'#555':s.slot.prog<1?'#d4b06a':s.slot.burnFrac>0.55?'#e0786b':'#58c28a';
      if(f>0){rr(g,x+6,y+5,Math.max(7,(w-12)*f),7,4);g.fill();}
      if(s.slot.ready&&!s.slot.burnt){g.font='15px serif';g.fillText('✔️',x+w-11,y+18);}
      if(s.slot.burnt){g.font='15px serif';g.fillText('🔥',x+w-11,y+18);}
    }
    if(s.kind==='counter'&&s.plate&&s.plate.length){
      g.font='19px serif';
      g.fillText(s.plate.map(k=>S.items[k].icon).join(''),x+w/2,y+16);
    }
  }

  // destino do jogador local
  const me=S.players[S.you];
  if(me&&me.target){
    const p=smooth[me.id]||me;
    g.strokeStyle='rgba(212,176,106,.45)';g.lineWidth=2;g.setLineDash([6,6]);
    g.beginPath();g.moveTo(p.x*C,p.y*C);g.lineTo(me.tx*C,me.ty*C);g.stroke();g.setLineDash([]);
  }

  // personagens (posições suavizadas entre estados)
  for(const pl of S.players){
    const cur=smooth[pl.id]||(smooth[pl.id]={x:pl.x,y:pl.y});
    cur.x+=(pl.x-cur.x)*0.35;cur.y+=(pl.y-cur.y)*0.35;
    const x=cur.x*C,y=cur.y*C;
    g.beginPath();g.arc(x,y+3,19,0,7);g.fillStyle='rgba(0,0,0,.35)';g.fill();
    g.beginPath();g.arc(x,y,19,0,7);g.fillStyle=pl.color;g.fill();
    g.lineWidth=pl.id===S.you?3.5:2;g.strokeStyle=pl.id===S.you?'#d4b06a':'#f3e9d2';g.stroke();
    g.font='19px serif';g.fillText('🧑‍🍳',x,y+1);
    g.font='bold 13px Georgia,serif';
    g.fillStyle='rgba(0,0,0,.55)';
    const label=pl.name+(pl.bot?' 🤖':'');
    const tw=g.measureText(label).width;
    rr(g,x-tw/2-5,y-38,tw+10,17,8);g.fill();
    g.fillStyle=pl.id===S.you?'#d4b06a':'#f3e9d2';
    g.fillText(label,x,y-29);
    if(pl.carry){
      const icons=pl.carry.plate?pl.carry.plate.map(k=>S.items[k].icon).join(''):S.items[pl.carry.k].icon;
      g.font='17px serif';
      const cw=Math.max(26,g.measureText(icons).width+12);
      g.fillStyle='rgba(243,233,210,.95)';rr(g,x-cw/2,y+20,cw,24,10);g.fill();
      g.fillText(icons,x,y+33);
    }
  }
}

window.NOVOS.register('cozinha-caotica',{
  title:'Cozinha Caótica',
  desc:'Cooperativo de cozinha para 2 a 4 cozinheiros: prepare os ingredientes, monte os pratos e sirva antes que os clientes percam a paciência. Partida de 3 minutos.',
  howto:'Toque numa estação para ir até ela e interagir. Pegue ingredientes na despensa, corte na tábua (alface, tomate, queijo), cozinhe no fogão (massa, carne — cuidado para não queimar!), monte o prato na bancada, pegue o prato e sirva no balcão. Pedido expirado custa pontos e um coração. Combo de entregas seguidas vale bônus!',
  soloBots:2,
  render(el,state,ctx){
    S=state;CTX=ctx;EL=el;
    if(!el.dataset.init){el.dataset.init='1';build(el);}
    update(el,state,ctx);
    draw();
  },
});
})();
