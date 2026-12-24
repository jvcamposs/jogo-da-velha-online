const PZ={K:'♚',Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟'};const PV={P:'♟',N:'♞',B:'♝',R:'♜',Q:'♛'};
UI.xadrez=(el,v,act)=>{const me=v.me,flip=me===1,my=v.turn===me&&!v.over;let sel=el._sel&&el._v===v.turn+'|'+JSON.stringify(v.last)?el._sel:null;
  const draw=()=>{const tg=sel?v.moves.filter(m=>m.fr===sel[0]&&m.fc===sel[1]):[];let h='';
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){const r=flip?7-i:i,c=flip?7-j:j,p=v.b[r][c],t=tg.find(m=>m.tr===r&&m.tc===c);
      const last=v.last&&((v.last.fr===r&&v.last.fc===c)||(v.last.tr===r&&v.last.tc===c));const chk=v.check&&p===(v.turn===0?'wK':'bK');
      h+=`<button class="sq ${(r+c)%2?'d':'l'} ${sel&&sel[0]===r&&sel[1]===c?'sel':''} ${t?'tgt'+(p?' cap':''):''} ${last?'last':''} ${chk?'chk':''}" data-sq="${r},${c}" aria-label="${'abcdefgh'[c]}${8-r}">${p?`<span class="pc ${p[0]}">${PZ[p[1]]}</span>`:''}</button>`}
    el.querySelector('.board8').innerHTML=h};
  el.innerHTML=`${nameChips(v,v.turn,k=>k?' ♚ pretas':' ♔ brancas')}<div class="status center">${esc(v.msg)} ${my?'<b>— Sua vez</b>':''}</div>
  <div class="board8"></div><div class="row" style="justify-content:center;margin-top:10px">
  <span class="muted">Capturas: ${v.caps.w.map(p=>PV[p[1]]).join('')} | ${v.caps.b.map(p=>PV[p[1]]).join('')}</span>
  <label>Promover para <select id="pr" class="inp">${['Q','R','B','N'].map(x=>`<option value="${x}">${PV[x]} ${({Q:'Dama',R:'Torre',B:'Bispo',N:'Cavalo'})[x]}</option>`).join('')}</select></label>
  ${!v.over&&me>=0?`<button class="btn sm red" data-a='${J({t:'resign'})}'>Abandonar</button>`:''}</div>`;
  draw();el.querySelector('.board8').onclick=e=>{const b=e.target.closest('[data-sq]');if(!b||!my)return;const[r,c]=b.dataset.sq.split(',').map(Number);
    const mv=sel&&v.moves.find(m=>m.fr===sel[0]&&m.fc===sel[1]&&m.tr===r&&m.tc===c);
    if(mv){el._sel=null;act({from:sel,to:[r,c],promo:el.querySelector('#pr').value});return}
    sel=v.moves.some(m=>m.fr===r&&m.fc===c)?[r,c]:null;el._sel=sel;el._v=v.turn+'|'+JSON.stringify(v.last);draw()}};

UI.damas=(el,v,act)=>{const me=v.me,flip=me===1,my=v.turn===me&&!v.over;let sel=null;
  const end=m=>m.path[m.path.length-1];
  const draw=()=>{const tg=sel?v.moves.filter(m=>m.from[0]===sel[0]&&m.from[1]===sel[1]):[];const can=new Set(v.moves.map(m=>m.from.join()));let h='';
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){const r=flip?7-i:i,c=flip?7-j:j,p=v.b[r][c],t=tg.find(m=>end(m)[0]===r&&end(m)[1]===c);
      const last=v.last&&(v.last.path.some(x=>x[0]===r&&x[1]===c)||(v.last.from[0]===r&&v.last.from[1]===c));
      h+=`<button class="sq ${(r+c)%2?'d':'l'} ${sel&&sel[0]===r&&sel[1]===c?'sel':''} ${t?'tgt':''} ${last?'last':''}" data-sq="${r},${c}" style="${my&&can.has(r+','+c)&&!sel?'box-shadow:inset 0 0 0 3px #58d68d':''}">${p?`<span class="man p${p.p} ${p.k?'k':''}"></span>`:''}</button>`}
    el.querySelector('.board8').innerHTML=h};
  const mc=v.moves.length&&v.moves[0].caps.length;
  el.innerHTML=`${nameChips(v,v.turn,k=>k?' ● escuras':' ○ claras')}<div class="status center">${esc(v.msg)} ${my?`<b>— Sua vez${mc?` (captura obrigatória de ${mc})`:''}</b>`:''}</div><div class="board8"></div>`;
  draw();el.querySelector('.board8').onclick=e=>{const b=e.target.closest('[data-sq]');if(!b||!my)return;const[r,c]=b.dataset.sq.split(',').map(Number);
    const mv=sel&&v.moves.find(m=>m.from[0]===sel[0]&&m.from[1]===sel[1]&&end(m)[0]===r&&end(m)[1]===c);if(mv){act({from:sel,to:[r,c]});return}
    sel=v.moves.some(m=>m.from[0]===r&&m.from[1]===c)?[r,c]:null;draw()}};

const LP=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
const LH=[[[7,1],[7,2],[7,3],[7,4],[7,5]],[[1,7],[2,7],[3,7],[4,7],[5,7]],[[7,13],[7,12],[7,11],[7,10],[7,9]],[[13,7],[12,7],[11,7],[10,7],[9,7]]];
const LC=['#c0392b','#27ae60','#e1b12c','#2471a3'],LZ=[[0,0],[0,9],[9,9],[9,0]],LSAFE=[0,8,13,21,26,34,39,47],LN=['Vermelho','Verde','Amarelo','Azul'];
UI.ludo=(el,v)=>{const me=v.me,my=v.turn===me&&!v.over;const cells=Array.from({length:15},()=>Array(15).fill(null).map(()=>({bg:'',t:[]})));
  for(let z=0;z<4;z++)for(let r=0;r<6;r++)for(let c=0;c<6;c++){const cell=cells[LZ[z][0]+r][LZ[z][1]+c];cell.bg=(r===0||r===5||c===0||c===5)?LC[z]:'#fffaf0'}
  LP.forEach(([r,c],k)=>{cells[r][c].bg=LSAFE.includes(k)?'#d5d8dc':'#fff';const st=[0,13,26,39].indexOf(k);if(st>=0)cells[r][c].bg=LC[st]});
  LH.forEach((l,z)=>l.forEach(([r,c])=>cells[r][c].bg=LC[z]));for(let r=6;r<9;r++)for(let c=6;c<9;c++)cells[r][c].bg='#d8b46a';
  v.pos.forEach((ps,p)=>{const z=v.cols[p];ps.forEach((x,k)=>{let rc;if(x<0)rc=[LZ[z][0]+[1,1,4,4][k]+.0,LZ[z][1]+[1,4,1,4][k]];else if(x<=50)rc=LP[(z*13+x)%52];else if(x<=55)rc=LH[z][x-51];else rc=[7,7];
    cells[rc[0]][rc[1]].t.push({p,k,z,can:my&&p===me&&v.movable.includes(k)})})});
  const D=['','⚀','⚁','⚂','⚃','⚄','⚅'];
  el.innerHTML=`${nameChips(v,v.turn,k=>` · <span style="color:${LC[v.cols[k]]}">●</span> ${LN[v.cols[k]]} · ${v.pos[k].filter(x=>x===56).length}/4`)}
  <div class="row" style="justify-content:center;margin:8px"><span class="dice">${v.dice?D[v.dice]:'🎲'}</span>${my&&!v.rolled?`<button class="btn gold big" data-a='${J({t:'roll'})}'>Rolar dado</button>`:''}<span class="status" style="flex:1;max-width:520px">${esc(v.msg)} ${my?(v.rolled?'<b>— Clique na peça que pisca.</b>':'<b>— Sua vez!</b>'):''}</span></div>
  <div class="ludo">${cells.map(row=>row.map(c=>`<div class="lc" style="background:${c.bg}">${c.t.map(t=>`<button class="tok ${t.can?'can':''}" style="background:${LC[t.z]};${c.t.length>1?'width:46%;height:46%':''}" ${t.can?`data-a='${J({t:'move',k:t.k})}'`:'disabled'} aria-label="Peça ${t.k+1}">${t.k+1}</button>`).join('')}</div>`).join('')).join('')}</div>`};

UI.stop=(el,v,act)=>{const me=v.me;const key=v.round+'|'+v.phase;
  if(v.phase==='write'){
    if(el._key!==key){el._key=key;const mine=v.answers[me]||{};
      el.innerHTML=`<div class="row" style="justify-content:center"><div class="center"><div class="muted">Letra</div><div style="font:800 72px Georgia;color:var(--gold)">${v.letter}</div></div>
      <div><div class="muted">Rodada ${v.round}/${v.rounds}</div><div id="tm" style="font-size:24px"></div></div></div>
      <div class="panel" style="max-width:640px;margin:10px auto"><form id="sf" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${v.cats.map(c=>`<label>${c}<input class="inp" style="width:100%" name="${esc(c)}" maxlength="30" value="${esc(mine[c]||'')}" autocomplete="off"></label>`).join('')}</form>
      <div class="center" style="margin-top:12px"><button class="btn red big" id="st">✋ STOP!</button></div></div><div class="status center" id="sm"></div><div id="pp"></div>`;
      const f=el.querySelector('#sf'),get=()=>Object.fromEntries(v.cats.map(c=>[c,f.elements[c].value]));let tmr;
      f.oninput=()=>{clearTimeout(tmr);tmr=setTimeout(()=>act({t:'save',answers:get()}),500)};f.onsubmit=e=>e.preventDefault();
      el.querySelector('#st').onclick=()=>act({t:'stop',answers:get()})}
    el.querySelector('#tm').textContent='⏱ '+Math.max(0,Math.ceil(v.timer/2))+'s';el.querySelector('#sm').textContent=v.msg;
    el.querySelector('#pp').innerHTML=nameChips(v,-1,k=>` · ${k===me?Object.values(v.answers[me]||{}).filter(x=>String(x).trim()).length:v.answers[k].filled}/${v.cats.length}`);return}
  el._key=key;const sc=v.score;
  el.innerHTML=`<div class="center"><span style="font:800 40px Georgia;color:var(--gold)">${v.letter}</span> <span class="muted">Rodada ${v.round}/${v.rounds}</span></div>
  <div class="status center">${esc(v.msg)} ${v.phase==='review'?`· Clique numa resposta para invalidar/validar · ⏱ ${Math.ceil(v.timer/2)}s`:''}</div>
  <div style="overflow:auto"><table class="t"><tr><th>Jogador</th>${v.cats.map(c=>`<th>${c}</th>`).join('')}<th>Rodada</th><th>Total</th></tr>
  ${v.names.map((n,p)=>`<tr><th>${esc(n)}</th>${v.cats.map(c=>{const k=p+'|'+c;return`<td class="${v.phase==='review'?'can':''} ${v.inv[k]?'inv':''}" ${v.phase==='review'?`data-a='${J({t:'invalid',p,c})}'`:''}>${esc(v.answers[p][c]||'—')}<br><small>${sc.det[k]}</small></td>`}).join('')}<td><b>${sc.pts[p]}</b></td><td>${v.total[p]}</td></tr>`).join('')}</table></div>
  ${v.phase==='review'?`<div class="center" style="margin:12px"><button class="btn gold" data-a='${J({t:'next'})}'>${v.round>=v.rounds?'Ver resultado final':'Próxima rodada'}</button></div>`:''}`};

const BCOL=['#fff','#f4d03f','#2e86c1','#e74c3c','#7d3c98','#f39c12','#1e8449','#922b21','#111','#f4d03f','#2e86c1','#e74c3c','#7d3c98','#f39c12','#1e8449','#922b21'];
UI.sinuca=(el,v,act)=>{const W=1000,H=500,R=11,M=46;
  if(!el._c){el.innerHTML=`<div id="pi"></div><div class="status center" id="pm"></div><div class="pool"><canvas class="tbl" width="${W+2*M}" height="${H+2*M}"></canvas></div>
    <div class="row" style="justify-content:center;margin-top:10px" id="pc"><label>Força <input type="range" id="pw" min="5" max="100" value="55"></label><b id="pv">55%</b><button class="btn gold big" id="sh">Tacar</button></div>
    <p class="muted center" id="ph"></p>`;el._c=el.querySelector('canvas');el._ang=0;el._shot=null;
    const pw=el.querySelector('#pw');pw.oninput=()=>{el.querySelector('#pv').textContent=pw.value+'%';el._draw()};
    const pt=e=>{const r=el._c.getBoundingClientRect();return[(e.clientX-r.left)*(W+2*M)/r.width-M,(e.clientY-r.top)*(H+2*M)/r.height-M]};
    el._c.addEventListener('pointermove',e=>{const V=el._v;if(!V||el._anim||V.turn!==V.me)return;const[x,y]=pt(e);const cb=V.balls[0];el._ang=Math.atan2(y-cb.y,x-cb.x);el._draw()});
    el._c.addEventListener('pointerdown',e=>{const V=el._v;if(!V||el._anim||V.turn!==V.me||V.over)return;const[x,y]=pt(e);
      if(V.bih&&!V.placed){el._act({t:'place',x:Math.round(x),y:Math.round(y)});return}const cb=V.balls[0];el._ang=Math.atan2(y-cb.y,x-cb.x);el._draw()});
    el.querySelector('#sh').onclick=()=>{const V=el._v;if(V.turn!==V.me)return toast('Não é sua vez');if(V.bih&&!V.placed)return toast('Clique na mesa para posicionar a branca');el._act({t:'shoot',ang:el._ang,pow:pw.value/100})};
    el._draw=(pos)=>{const V=el._v,g=el._c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W+2*M,H+2*M);
      let wg=g.createLinearGradient(0,0,0,H+2*M);wg.addColorStop(0,'#6b3d1a');wg.addColorStop(.5,'#3b200c');wg.addColorStop(1,'#6b3d1a');g.fillStyle=wg;g.beginPath();g.roundRect(0,0,W+2*M,H+2*M,26);g.fill();
      g.strokeStyle='#d8b46a';g.lineWidth=2;g.strokeRect(M-14,M-14,W+28,H+28);g.translate(M,M);
      const fg=g.createRadialGradient(W/2,H/2,50,W/2,H/2,W*.6);fg.addColorStop(0,'#17834f');fg.addColorStop(1,'#0b4d2f');g.fillStyle=fg;g.fillRect(0,0,W,H);
      g.strokeStyle='#ffffff22';g.beginPath();g.moveTo(250,0);g.lineTo(250,H);g.stroke();g.fillStyle='#ffffff40';g.beginPath();g.arc(750,250,3,0,7);g.fill();
      for(const[x,y]of[[0,0],[W/2,-4],[W,0],[0,H],[W/2,H+4],[W,H]]){g.fillStyle='#050505';g.beginPath();g.arc(x,y,22,0,7);g.fill()}
      for(const d of[1,2,3,5,6,7])g.fillStyle='#f3dca0',g.fillRect(W*d/8-3,-30,6,6),g.fillRect(W*d/8-3,H+24,6,6);
      const P=pos||V.balls.map(b=>b.in?null:[b.x,b.y]);
      P.forEach((p,k)=>{if(!p)return;const n=V.balls[k].n;const[x,y]=p;g.fillStyle='#0006';g.beginPath();g.arc(x+3,y+4,R,0,7);g.fill();
        g.fillStyle=n>8?'#fff':BCOL[n];g.beginPath();g.arc(x,y,R,0,7);g.fill();if(n>8){g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();g.fillStyle=BCOL[n];g.fillRect(x-R,y-R*.55,2*R,R*1.1);g.restore()}
        if(n>0){g.fillStyle='#fff';g.beginPath();g.arc(x,y,R*.48,0,7);g.fill();g.fillStyle='#111';g.font='bold 9px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,x,y+.5)}
        g.fillStyle='#ffffff70';g.beginPath();g.arc(x-R*.35,y-R*.4,R*.28,0,7);g.fill();
        if(V.target===n&&!pos){g.strokeStyle='#f1c40f';g.lineWidth=2;g.beginPath();g.arc(x,y,R+4,0,7);g.stroke()}});
      if(!pos&&V.turn===V.me&&!V.over&&!(V.bih&&!V.placed)&&!V.balls[0].in){const cb=V.balls[0],a=el._ang,pwv=el.querySelector('#pw').value/100;
        g.setLineDash([6,6]);g.strokeStyle='#ffffffaa';g.lineWidth=1.5;g.beginPath();g.moveTo(cb.x,cb.y);g.lineTo(cb.x+Math.cos(a)*700,cb.y+Math.sin(a)*700);g.stroke();g.setLineDash([]);
        const back=R+8+pwv*60;g.lineCap='round';g.strokeStyle='#e8c98f';g.lineWidth=7;g.beginPath();g.moveTo(cb.x-Math.cos(a)*back,cb.y-Math.sin(a)*back);g.lineTo(cb.x-Math.cos(a)*(back+330),cb.y-Math.sin(a)*(back+330));g.stroke();
        g.strokeStyle='#3b200c';g.lineWidth=9;g.beginPath();g.moveTo(cb.x-Math.cos(a)*(back+230),cb.y-Math.sin(a)*(back+230));g.lineTo(cb.x-Math.cos(a)*(back+330),cb.y-Math.sin(a)*(back+330));g.stroke()}
      if(!pos&&V.turn===V.me&&V.bih&&!V.placed){g.fillStyle='#fff';g.font='bold 22px Georgia';g.textAlign='center';g.fillText('Bola na mão: clique para posicionar a branca',W/2,H/2-40)}}}
  el._v=v;el._act=act;
  const lbl=k=>v.mode==='8'?(v.groups[k]?` · ${v.groups[k]} (${v.score[k]}/7)`:' · mesa aberta'):` · <b>${v.score[k]}</b> pts`;
  el.querySelector('#pi').innerHTML=nameChips(v,v.turn,lbl)+(v.mode==='vez'&&v.target?`<div class="center muted">Bola da vez: <b style="color:var(--gold2)">${v.target}</b></div>`:'');
  el.querySelector('#pm').innerHTML=esc(v.msg)+(v.turn===v.me&&!v.over?' <b>— Sua vez!</b>':'');
  el.querySelector('#ph').textContent=v.turn===v.me?'Mova o mouse (ou toque) para mirar, ajuste a força e clique em Tacar.':'';el.querySelector('#pc').style.visibility=v.turn===v.me&&!v.over?'visible':'hidden';
  if(v.shotId!==el._shot&&v.frames&&el._shot!==null){el._shot=v.shotId;const F=v.frames;let i=0;el._anim=true;const step=()=>{if(i<F.length){el._draw(F[i]);i++;requestAnimationFrame(step)}else{el._anim=false;el._draw()}};step()}
  else{el._shot=v.shotId;if(!el._anim)el._draw()}};

const MGPOS=k=>k===0?[7,7]:k<7?[7,7-k]:k===7?[7,0]:k<14?[7-(k-7),0]:k===14?[0,0]:k<21?[0,k-14]:k===21?[0,7]:[k-21,7];
const PCOL=['#e74c3c','#3498db','#2ecc71','#f1c40f','#9b59b6','#e67e22'];
UI.magnata=(el,v)=>{const me=v.me,my=v.turn===me&&!v.over,P=v.p[me]||{};const D=['','⚀','⚁','⚂','⚃','⚄','⚅'];
  const sq=(s,k)=>{const[r,c]=MGPOS(k);const toks=v.p.map((x,j)=>!x.out&&x.pos===k?`<span class="tk" style="background:${PCOL[j]}" title="${esc(v.names[j])}"></span>`:'').join('');
    if(s.t!=='p')return`<div class="ms corner" style="grid-row:${r+1};grid-column:${c+1}">${({go:'➜ INÍCIO +200',jail:'⛓ PRISÃO',park:'🅿 DESCANSO $'+v.pot,gojail:'👮 VÁ PARA A PRISÃO',luck:'❓ SORTE',tax:'💸 IMPOSTO $100'})[s.t]}<div class="toks">${toks}</div></div>`;
    return`<div class="ms" style="grid-row:${r+1};grid-column:${c+1};${s.owner!=null?`border-color:${PCOL[s.owner]}`:''}"><div class="band" style="background:${s.color}">${'🏠'.repeat(s.houses)}</div><div class="nm">${esc(s.name)}</div><div class="pr">${s.owner!=null?'Aluguel $'+v.rents[k]:'$'+s.price}</div><div class="toks">${toks}</div></div>`};
  const here=v.board[P.pos]||{};const mine=v.board.map((s,k)=>({s,k})).filter(x=>x.s.owner===me);
  let ctl='';if(my){if(v.phase==='roll')ctl=`<button class="btn gold" data-a='${J({t:'roll'})}'>🎲 Rolar dados</button>${P.jail?`<button class="btn" data-a='${J({t:'bail'})}'>Pagar fiança $50</button>`:''}`;
    else if(v.phase==='buy')ctl=`<button class="btn gold" data-a='${J({t:'buy'})}'>Comprar ${esc(here.name)} por $${here.price}</button><button class="btn" data-a='${J({t:'skip'})}'>Não comprar</button>`;
    else ctl=`<button class="btn gold" data-a='${J({t:'end'})}'>Encerrar vez</button>`}
  el.innerHTML=`<div class="mg">${v.board.map(sq).join('')}<div class="mgc"><div class="row" style="justify-content:space-between"><b style="font:700 22px Georgia;color:var(--gold)">MAGNATA</b><span style="font-size:34px">${D[v.dice[0]]}${D[v.dice[1]]}</span></div>
   <div>${v.names.map((n,j)=>`<div style="${v.p[j].out?'opacity:.4;text-decoration:line-through':''}"><span class="tk" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${PCOL[j]}"></span> ${v.turn===j?'▶ ':''}<b>${esc(n)}</b> $${v.p[j].money} ${v.p[j].jail?'⛓':''} <span class="muted">(patrimônio $${v.worth[j]})</span></div>`).join('')}</div>
   <div class="row">${ctl}</div><div class="muted">Rodada ${Math.min(v.rounds+1,v.maxRounds)}/${v.maxRounds}</div><div>${v.logs.map(l=>`<div>• ${esc(l)}</div>`).join('')}</div></div></div>
  ${mine.length?`<div class="panel" style="margin-top:10px"><b>Seus imóveis</b> <span class="muted">(complete o grupo de cor para construir casas)</span><div class="row" style="margin-top:6px">${mine.map(({s,k})=>`<span class="chip" style="border-color:${s.color}">${esc(s.name)} ${'🏠'.repeat(s.houses)} ${my&&v.phase!=='buy'&&s.houses<3?`<button class="btn sm" data-a='${J({t:'build',sq:k})}'>+casa $${s.house}</button>`:''}</span>`).join('')}</div></div>`:''}`};

UI.bingo=(el,v)=>{const me=v.me;if(!v.card){el.innerHTML='Espectador';return}const L='BINGO';const win=v.win&&v.win.p===me?new Set(v.win.line.map(x=>x.join())):new Set();
  el.innerHTML=`<div class="row" style="justify-content:center;gap:24px"><div class="center"><div class="muted">Última bola</div><div class="ball big">${v.last?L[Math.floor((v.last-1)/15)]+v.last:'—'}</div></div>
  <div style="max-width:420px"><div class="muted">Sorteadas (${v.drawn.length}/75)</div>${v.drawn.slice().reverse().slice(0,30).map(b=>`<span class="ball">${b}</span>`).join('')}</div></div>
  <div class="status center">${esc(v.msg)}</div>
  <div class="bcard">${[...L].map(c=>`<div class="hd">${c}</div>`).join('')}${v.card.map((row,r)=>row.map((x,c)=>`<button class="${v.marks[r][c]?'m':''} ${x&&v.drawn.includes(x)?'dr':''}" ${win.has(r+','+c)?'style="box-shadow:0 0 0 3px gold"':''} data-a='${J({t:'mark',r,c})}'>${x||'★'}</button>`).join('')).join('')}</div>
  <div class="center" style="margin:12px"><button class="btn gold big" data-a='${J({t:'bingo'})}'>BINGO!</button></div>${nameChips(v,-1,k=>` · ${v.progress[k]} marcados`)}`};

UI.forca=(el,v,act)=>{const me=v.me,my=v.turn===me&&v.phase==='play'&&!v.over;const e=v.errors;
  const parts=[`<circle cx="140" cy="62" r="16"/>`,`<line x1="140" y1="78" x2="140" y2="128"/>`,`<line x1="140" y1="90" x2="118" y2="112"/>`,`<line x1="140" y1="90" x2="162" y2="112"/>`,`<line x1="140" y1="128" x2="122" y2="160"/>`,`<line x1="140" y1="128" x2="158" y2="160"/>`];
  el.innerHTML=`${nameChips(v,v.phase==='play'?v.turn:-1,k=>` · ${v.score[k]} pts`)}<div class="row" style="justify-content:center;gap:30px;margin-top:10px">
  <svg viewBox="0 0 200 190" width="190" stroke="#f3dca0" stroke-width="5" fill="none" stroke-linecap="round"><line x1="20" y1="180" x2="110" y2="180" stroke="#8a5a34" stroke-width="8"/><line x1="50" y1="180" x2="50" y2="20" stroke="#8a5a34" stroke-width="8"/><line x1="46" y1="20" x2="142" y2="20" stroke="#8a5a34" stroke-width="8"/><line x1="140" y1="20" x2="140" y2="46"/>${parts.slice(0,e).join('')}</svg>
  <div><div class="muted">Rodada ${v.round}/${v.rounds} · Dica: <b style="color:var(--gold2)">${esc(v.hint)}</b> · Vidas: ${'❤️'.repeat(6-e)}${'🖤'.repeat(e)}</div>
  <div class="word">${v.mask.map(ch=>ch===' '?'<span class="sp"></span>':`<span>${ch==='_'?'':ch}</span>`).join('')}</div></div></div>
  <div class="status center">${esc(v.msg)} ${my?'<b>— Sua vez!</b>':''}</div>
  <div class="kb">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l=>`<button ${my&&!v.guessed.includes(l)?`data-a='${J({t:'letter',l})}'`:'disabled'}>${l}</button>`).join('')}</div>
  ${my?`<form id="sv" class="row" style="justify-content:center;margin-top:12px"><input class="inp" id="sw" placeholder="Arriscar a palavra" maxlength="20"><button class="btn gold">Chutar</button></form>`:''}`;
  const f=el.querySelector('#sv');if(f)f.onsubmit=e=>{e.preventDefault();const w=el.querySelector('#sw').value.trim();if(w)act({t:'solve',w})}};

UI.general=(el,v)=>{const me=v.me,my=v.turn===me&&!v.over;const P6={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  el.innerHTML=`${nameChips(v,v.turn,k=>` · ${v.totals[k]} pts`)}<div class="status center">${esc(v.msg)} ${my?`<b>— Sua vez (${v.rolls}/3 lances)</b>`:''}</div>
  <div class="felt" style="border-radius:16px;padding:16px;max-width:520px;margin:8px auto"><div class="dz">${v.dice.map((d,k)=>`<button class="die ${v.hold[k]&&v.rolls?'hold':''}" ${my&&v.rolls?`data-a='${J({t:'hold',k})}'`:'disabled'} aria-label="Dado ${d}">${[...Array(9)].map((_,i)=>P6[d].includes(i)?'<span class="pip"></span>':'<span></span>').join('')}</button>`).join('')}</div>
  <div class="center">${my&&v.rolls<3?`<button class="btn gold big" data-a='${J({t:'roll'})}'>${v.rolls?'Rolar de novo':'Rolar dados'}</button>`:''}<div class="muted" style="font-size:12px;margin-top:6px">Clique nos dados para segurá-los. Sequência/Full/Quadra no 1º lance: +5.</div></div></div>
  <div style="overflow:auto;max-width:760px;margin:0 auto"><table class="t"><tr><th>Categoria</th>${v.names.map((n,k)=>`<th>${esc(n)}</th>`).join('')}</tr>
  ${v.cats.map(c=>`<tr><th>${c}</th>${v.names.map((n,k)=>{const has=c in v.cards[k];const can=k===me&&my&&v.rolls&&!has;return`<td class="${can?'can':''}" ${can?`data-a='${J({t:'score',c})}'`:''}>${has?v.cards[k][c]:can?`<span class="muted">${v.preview[c]}</span>`:''}</td>`}).join('')}</tr>`).join('')}
  <tr><th>Total</th>${v.totals.map(t=>`<th>${t}</th>`).join('')}</tr></table></div>`};
