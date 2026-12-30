(() => {
'use strict';
// MAISON · Defesa da Torre (cliente): desenha o mapa do jogador em canvas,
// HUD, botões de construir/melhorar/vender/chamar onda e placar dos outros.
// Toda a regra mora no servidor; aqui só vão intenções via ctx.act.

const ORDEM = ['flecha', 'canhao', 'gelo', 'raio', 'espinhos'];
const COR_TORRE = { flecha: '#8a6a3b', canhao: '#4a4a55', gelo: '#3b7ea1', raio: '#6b4a9e', espinhos: '#6e6e6e' };
const MEDALHA = ['🥇', '🥈', '🥉', '4º'];

function mount(el, state) {
  el.dataset.init = '1';
  const botoes = ORDEM.map(tipo => {
    const d = state.defs[tipo];
    return `<button type="button" class="td-build" data-tipo="${tipo}">
      <span class="td-build-topo">${d.emoji} ${d.nome} <b class="td-custo">${d.custo}🪙</b></span>
      <span class="td-build-desc">${d.desc}</span>
    </button>`;
  }).join('');
  el.innerHTML = `
  <style>
    .td-wrap{color:#f3e9d2}
    .td-hud{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
    .td-chip{background:#2a2118;border:1px solid #4a3b28;border-radius:999px;padding:5px 12px;font-size:15px}
    .td-chip b{color:#d4b06a}
    .td-msg{background:#211a14;border:1px solid #3a2f22;border-left:4px solid #d4b06a;border-radius:10px;
      padding:9px 12px;margin-bottom:8px;font-size:15px;min-height:42px}
    .td-canvas{display:block;width:100%;border-radius:12px;border:1px solid #3a2f22;background:#2e4a26;touch-action:manipulation}
    .td-sel{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#211a14;border:1px solid #3a2f22;
      border-radius:10px;padding:9px 12px;margin:8px 0;font-size:15px}
    .td-sel .td-sel-txt{flex:1 1 200px}
    .td-mini{background:#2a2118;color:#f3e9d2;border:1px solid #d4b06a;border-radius:9px;padding:9px 13px;
      font-family:inherit;font-size:15px;cursor:pointer;touch-action:manipulation}
    .td-mini:disabled{opacity:.4}
    .td-builds{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px;margin-bottom:10px}
    .td-build{background:#2a2118;color:#f3e9d2;border:1px solid #4a3b28;border-radius:11px;padding:9px 10px;
      font-family:inherit;text-align:left;cursor:pointer;touch-action:manipulation}
    .td-build:active{transform:translateY(1px)}
    .td-build:disabled{opacity:.42}
    .td-build.td-tipo-sel{border-color:#d4b06a;box-shadow:0 0 0 1px #d4b06a inset}
    .td-build-topo{display:block;font-size:16px;font-weight:bold}
    .td-custo{color:#d4b06a;float:right}
    .td-build.pobre .td-custo{color:#e0786b}
    .td-build-desc{display:block;color:#b8a888;font-size:12px;margin-top:3px;line-height:1.3}
    .td-wave{width:100%;margin-bottom:12px}
    .td-placar{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
    .td-jog{background:#211a14;border:1px solid #3a2f22;border-radius:10px;padding:7px 11px;font-size:14px}
    .td-jog.eu{border-color:#d4b06a}
    .td-jog .nome{color:#d4b06a;font-weight:bold}
    .td-ranking{background:#211a14;border:2px solid #d4b06a;border-radius:14px;padding:16px;margin:10px 0;text-align:center}
    .td-ranking h2{margin:0 0 4px;color:#d4b06a;font-size:24px}
    .td-ranking table{width:100%;border-collapse:collapse;margin-top:10px;font-size:15px}
    .td-ranking td,.td-ranking th{padding:7px 4px;border-bottom:1px solid #3a2f22;text-align:left}
    .td-ranking th{color:#b8a888;font-weight:normal;font-size:13px}
    .td-ranking tr.eu td{color:#d4b06a;font-weight:bold}
  </style>
  <div class="td-wrap">
    <div class="td-hud"></div>
    <div class="td-msg"></div>
    <canvas class="td-canvas" width="960" height="640"></canvas>
    <div class="td-ranking" hidden></div>
    <div class="td-sel">
      <span class="td-sel-txt">👆 Toque numa célula do mapa para construir.</span>
      <button type="button" class="td-mini td-up" hidden>⬆️ Melhorar</button>
      <button type="button" class="td-mini td-sell" hidden>💰 Vender</button>
    </div>
    <div class="td-builds">${botoes}</div>
    <button type="button" class="btn td-wave">▶ Chamar onda</button>
    <div class="muted small" style="margin-bottom:4px">Placar dos defensores (ao vivo):</div>
    <div class="td-placar"></div>
  </div>`;

  const q = s => el.querySelector(s);
  const ui = {
    hud: q('.td-hud'), msg: q('.td-msg'), canvas: q('.td-canvas'),
    selTxt: q('.td-sel-txt'), up: q('.td-up'), sell: q('.td-sell'),
    wave: q('.td-wave'), placar: q('.td-placar'), ranking: q('.td-ranking'),
    builds: [...el.querySelectorAll('.td-build')],
  };
  const st = el._td = {
    ui, sel: null, tipoSel: 'flecha', state: null, ctx: null,
    prevInimigos: new Map(), prevProjeteis: new Map(), snapEm: 0,
  };

  ui.canvas.addEventListener('pointerdown', ev => {
    const s = st.state; if (!s) return;
    const r = ui.canvas.getBoundingClientRect();
    const x = Math.floor((ev.clientX - r.left) / r.width * s.grade.w);
    const y = Math.floor((ev.clientY - r.top) / r.height * s.grade.h);
    if (x >= 0 && x < s.grade.w && y >= 0 && y < s.grade.h) {
      st.sel = { x, y };
      update(el);
    }
  });
  for (const btn of ui.builds) {
    btn.addEventListener('click', () => {
      if (!st.sel || !st.ctx) return;
      st.tipoSel = btn.dataset.tipo;
      st.ctx.act('build', st.sel.x, st.sel.y, btn.dataset.tipo);
    });
  }
  ui.up.addEventListener('click', () => { if (st.sel && st.ctx) st.ctx.act('upgrade', st.sel.x, st.sel.y); });
  ui.sell.addEventListener('click', () => { if (st.sel && st.ctx) st.ctx.act('sell', st.sel.x, st.sel.y); });
  ui.wave.addEventListener('click', () => { if (st.ctx) st.ctx.act('wave'); });

  // desenho contínuo com interpolação entre os estados do servidor (~5x/s)
  const loop = () => {
    if (!el.isConnected) return;
    if (st.state) draw(el);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function torreSel(s, sel) {
  return sel ? s.eu.torres.find(t => t.x === sel.x && t.y === sel.y) : null;
}
function noCaminho(s, x, y) { return s.grade.caminho.some(([cx, cy]) => cx === x && cy === y); }
function bloqueada(s, x, y) { return s.grade.bloqueadas.some(([cx, cy]) => cx === x && cy === y); }

function update(el) {
  const st = el._td, s = st.state, ctx = st.ctx, ui = st.ui, esc = ctx.esc;
  const eu = s.eu;

  const faseTxt = s.acabou ? '🏁 Fim de partida'
    : s.fase === 'preparo' ? `⏳ Preparo: onda em ${s.preparoRestante}s`
    : `⚔️ Onda ${s.onda} em andamento`;
  ui.hud.innerHTML =
    `<span class="td-chip">🪙 <b>${eu.moedas}</b></span>` +
    `<span class="td-chip">❤️ <b>${eu.vidas}</b></span>` +
    `<span class="td-chip">🌊 Onda <b>${Math.min(s.onda, s.totalOndas)}/${s.totalOndas}</b></span>` +
    `<span class="td-chip">⭐ <b>${eu.pontos}</b> pts</span>` +
    (s.fase === 'onda' ? `<span class="td-chip">👾 Restam <b>${eu.restantes}</b></span>` : '') +
    `<span class="td-chip">${faseTxt}</span>`;
  ui.msg.textContent = eu.msg || '';

  // seleção / botões de construir
  const t = torreSel(s, st.sel);
  ui.up.hidden = ui.sell.hidden = !t;
  if (!st.sel) {
    ui.selTxt.textContent = '👆 Toque numa célula do mapa para construir. Torres vão fora do caminho; espinhos, no caminho.';
  } else if (t) {
    const d = s.defs[t.tipo];
    ui.selTxt.innerHTML = `${d.emoji} <b>${d.nome}</b> nível ${t.nivel} · dano ${t.dano}` +
      (t.alcance ? ` · alcance ${t.alcance.toFixed(1)}` : ' · fere quem passa por cima');
    ui.up.textContent = t.custoMelhorar === null ? '⬆️ Nível máximo' : `⬆️ Melhorar (${t.custoMelhorar}🪙)`;
    ui.up.disabled = t.custoMelhorar === null || eu.moedas < t.custoMelhorar || !eu.vivo || s.acabou;
    ui.sell.textContent = `💰 Vender (+${t.valorVenda}🪙)`;
    ui.sell.disabled = !eu.vivo || s.acabou;
  } else if (bloqueada(s, st.sel.x, st.sel.y)) {
    ui.selTxt.textContent = '🪨 Célula bloqueada por pedra/árvore. Escolha outra.';
  } else if (noCaminho(s, st.sel.x, st.sel.y)) {
    ui.selTxt.textContent = '🛤️ Caminho dos inimigos: aqui só cabem espinhos 🪤.';
  } else {
    ui.selTxt.textContent = '🌿 Célula livre: escolha uma torre abaixo. Perto das curvas ela atira por mais tempo!';
  }
  for (const btn of ui.builds) {
    const tipo = btn.dataset.tipo, d = s.defs[tipo];
    let ok = !!st.sel && !t && eu.vivo && !s.acabou && eu.moedas >= d.custo;
    if (ok && d.armadilha) ok = noCaminho(s, st.sel.x, st.sel.y) &&
      !(st.sel.x === s.grade.base[0] && st.sel.y === s.grade.base[1]) &&
      !(st.sel.x === s.grade.entrada[0] && st.sel.y === s.grade.entrada[1]);
    if (ok && !d.armadilha) ok = !noCaminho(s, st.sel.x, st.sel.y) && !bloqueada(s, st.sel.x, st.sel.y);
    btn.disabled = !ok;
    btn.classList.toggle('pobre', eu.moedas < d.custo);
    btn.classList.toggle('td-tipo-sel', st.tipoSel === tipo);
  }

  // botão da onda
  const w = ui.wave;
  if (s.acabou) { w.disabled = true; w.textContent = '🏁 Partida encerrada'; }
  else if (!eu.vivo) { w.disabled = true; w.textContent = '💀 Sua base caiu — acompanhando o placar'; }
  else if (s.fase === 'preparo') {
    if (eu.pronto) {
      w.disabled = true;
      w.textContent = `✓ Pronto! Aguardando os outros (${s.prontos}/${s.vivos} prontos · onda em ${s.preparoRestante}s)`;
    } else {
      w.disabled = false;
      w.textContent = `▶ Chamar onda ${s.onda} agora (+${s.bonusChamarAgora}🪙 de bônus)`;
    }
  } else if (eu.mapaLimpo && !eu.bonusAntecipado) {
    w.disabled = false;
    w.textContent = `✓ Mapa limpo! Pronto p/ próxima (+${s.bonusChamarAgora}🪙 de bônus)`;
  } else if (eu.mapaLimpo) {
    w.disabled = true;
    w.textContent = '✓ Bônus garantido — aguardando os outros limparem o mapa';
  } else {
    w.disabled = true;
    w.textContent = `⚔️ Onda ${s.onda} em andamento — restam ${eu.restantes} inimigos`;
  }

  // placar ao vivo
  ui.placar.innerHTML = s.placar.map(l =>
    `<span class="td-jog${l.eu ? ' eu' : ''}">${MEDALHA[l.posicao - 1] || l.posicao + 'º'} ` +
    `<span class="nome">${esc(l.name)}</span>${l.bot ? ' 🤖' : ''}${l.eu ? ' (você)' : ''} · ` +
    (l.terminou ? '🏆 segurou tudo' : l.vivo ? `❤️${l.vidas} 🌊${l.onda || s.onda} ⭐${l.pontos}` : `💀 caiu na onda ${l.onda} ⭐${l.pontos}`) +
    (l.vivo && l.pronto && s.fase === 'preparo' ? ' ✓ pronto' : '') + '</span>'
  ).join('');

  // ranking final
  if (s.acabou && s.ranking) {
    const vencedor = s.ranking[0];
    ui.ranking.hidden = false;
    ui.ranking.innerHTML =
      `<h2>${vencedor.eu ? '🏆 Você venceu!' : '🏆 ' + esc(vencedor.name) + ' venceu!'}</h2>` +
      `<div class="muted">${vencedor.terminou ? 'Segurou as 12 ondas da Defesa da Torre.' :
        'Sobreviveu mais e pontuou melhor na Defesa da Torre.'}</div>` +
      '<table><tr><th></th><th>Defensor</th><th>Onda</th><th>Vidas</th><th>Abates</th><th>Pontos</th></tr>' +
      s.ranking.map(l =>
        `<tr class="${l.eu ? 'eu' : ''}"><td>${MEDALHA[l.posicao - 1] || l.posicao + 'º'}</td>` +
        `<td>${esc(l.name)}${l.bot ? ' 🤖' : ''}${l.eu ? ' (você)' : ''}${l.terminou ? ' 🏆' : l.vivo ? '' : ' 💀'}</td>` +
        `<td>${l.onda}/${s.totalOndas}</td><td>❤️ ${l.vidas}</td><td>${l.abates}</td><td>⭐ ${l.pontos}</td></tr>`
      ).join('') + '</table>';
  } else {
    ui.ranking.hidden = true;
  }
}

function draw(el) {
  const st = el._td, s = st.state, ui = st.ui;
  const cv = ui.canvas, g = cv.getContext('2d');
  const W = s.grade.w, H = s.grade.h, C = cv.width / W;
  const agora = performance.now();
  const alfa = Math.min(1, (agora - st.snapEm) / 200);
  const decorrido = (agora - st.snapEm) / 1000;
  const interp = (map, item) => {
    const antes = map.get(item.id);
    if (!antes) return [item.x, item.y];
    return [antes[0] + (item.x - antes[0]) * alfa, antes[1] + (item.y - antes[1]) * alfa];
  };

  // gramado
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    g.fillStyle = (x + y) % 2 ? '#2e4a26' : '#35552c';
    g.fillRect(x * C, y * C, C, C);
    g.fillStyle = 'rgba(255,255,220,0.05)';
    const n = ((x * 31 + y * 17) % 5);
    g.fillRect(x * C + 12 + n * 11, y * C + 16 + ((x * 13 + y * 7) % 4) * 13, 3, 7);
  }
  // caminho de terra
  for (const [x, y] of s.grade.caminho) {
    g.fillStyle = '#a37f4c'; g.fillRect(x * C, y * C, C, C);
    g.fillStyle = '#b08d57'; g.fillRect(x * C + 5, y * C + 5, C - 10, C - 10);
    g.fillStyle = 'rgba(90,64,32,0.5)';
    g.beginPath(); g.arc(x * C + 22 + ((x * 19 + y * 11) % 34), y * C + 24 + ((x * 7 + y * 23) % 30), 4, 0, 7); g.fill();
  }
  // bloqueios: pedra e árvore alternados
  s.grade.bloqueadas.forEach(([x, y], i) => {
    const cx = (x + 0.5) * C, cy = (y + 0.5) * C;
    if (i % 2) { // árvore
      g.fillStyle = '#5a4028'; g.fillRect(cx - 5, cy + 8, 10, 20);
      g.fillStyle = '#1f3d1c';
      for (const [dx, dy, r] of [[0, -14, 26], [-18, 2, 19], [18, 2, 19]]) {
        g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, 7); g.fill();
      }
      g.fillStyle = '#2c5527'; g.beginPath(); g.arc(cx - 6, cy - 20, 15, 0, 7); g.fill();
    } else { // pedra
      g.fillStyle = '#7a7a72';
      g.beginPath();
      g.moveTo(cx - 28, cy + 22); g.lineTo(cx - 18, cy - 14); g.lineTo(cx + 4, cy - 26);
      g.lineTo(cx + 26, cy - 6); g.lineTo(cx + 28, cy + 22); g.closePath(); g.fill();
      g.fillStyle = '#92928a';
      g.beginPath(); g.moveTo(cx - 18, cy - 14); g.lineTo(cx + 4, cy - 26); g.lineTo(cx + 10, cy + 4); g.lineTo(cx - 8, cy + 10); g.closePath(); g.fill();
    }
  });
  // grade
  g.strokeStyle = 'rgba(20,16,13,0.25)'; g.lineWidth = 1;
  for (let x = 1; x < W; x++) { g.beginPath(); g.moveTo(x * C, 0); g.lineTo(x * C, H * C); g.stroke(); }
  for (let y = 1; y < H; y++) { g.beginPath(); g.moveTo(0, y * C); g.lineTo(W * C, y * C); g.stroke(); }

  // portal de entrada
  {
    const [x, y] = s.grade.entrada, cx = (x + 0.5) * C, cy = (y + 0.5) * C;
    g.fillStyle = '#241a30';
    g.beginPath(); g.ellipse(cx, cy, 24, 33, 0, 0, 7); g.fill();
    g.strokeStyle = '#9b7ed9'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(cx, cy, 24, 33, 0, 0, 7); g.stroke();
    g.font = '22px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('🌀', cx, cy);
  }
  // base (castelo)
  {
    const [x, y] = s.grade.base, cx = (x + 0.5) * C, cy = (y + 0.5) * C;
    g.fillStyle = '#e8dcc0'; g.fillRect(cx - 30, cy - 12, 60, 42);
    g.fillRect(cx - 34, cy - 30, 18, 60); g.fillRect(cx + 16, cy - 30, 18, 60);
    g.fillStyle = '#d4b06a';
    for (const dx of [-34, -24, 16, 26]) g.fillRect(cx + dx, cy - 38, 8, 9);
    g.fillStyle = '#5a4028';
    g.beginPath(); g.arc(cx, cy + 30, 12, Math.PI, 0); g.fill(); g.fillRect(cx - 12, cy + 18, 24, 12);
    g.strokeStyle = '#8a6a3b'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx, cy - 42); g.stroke();
    g.fillStyle = '#c0392b';
    g.beginPath(); g.moveTo(cx, cy - 42); g.lineTo(cx + 22, cy - 35); g.lineTo(cx, cy - 28); g.closePath(); g.fill();
  }

  // seleção + alcance
  if (st.sel) {
    const { x, y } = st.sel;
    const t = torreSel(s, st.sel);
    const alcance = t ? t.alcance : (s.defs[st.tipoSel] ? s.defs[st.tipoSel].alcance : 0);
    if (alcance > 0 && (!t || t.tipo !== 'espinhos')) {
      g.fillStyle = 'rgba(212,176,106,0.13)';
      g.strokeStyle = 'rgba(212,176,106,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.arc((x + 0.5) * C, (y + 0.5) * C, alcance * C, 0, 7); g.fill(); g.stroke();
    }
    g.strokeStyle = '#d4b06a'; g.lineWidth = 4;
    g.strokeRect(x * C + 2, y * C + 2, C - 4, C - 4);
  }

  // torres
  for (const t of s.eu.torres) {
    const cx = (t.x + 0.5) * C, cy = (t.y + 0.5) * C, d = s.defs[t.tipo];
    if (t.tipo === 'espinhos') {
      g.fillStyle = '#c9c9c9';
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const px = cx + i * 22, py = cy + j * 22;
        g.beginPath(); g.moveTo(px - 8, py + 9); g.lineTo(px, py - 12); g.lineTo(px + 8, py + 9); g.closePath(); g.fill();
      }
    } else {
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.beginPath(); g.ellipse(cx, cy + 26, 28, 9, 0, 0, 7); g.fill();
      g.fillStyle = '#5a4028';
      g.beginPath(); g.roundRect(cx - 30, cy - 30, 60, 60, 12); g.fill();
      g.fillStyle = COR_TORRE[t.tipo];
      g.beginPath(); g.arc(cx, cy - 2, 25, 0, 7); g.fill();
      g.strokeStyle = '#d4b06a'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy - 2, 25, 0, 7); g.stroke();
      g.font = '30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(d.emoji, cx, cy - 1);
    }
    // nível: pontinhos dourados
    for (let i = 0; i < t.nivel; i++) {
      g.fillStyle = '#ffd97a';
      g.beginPath(); g.arc(cx - (t.nivel - 1) * 8 + i * 16, cy + 33, 4.5, 0, 7); g.fill();
    }
  }

  // inimigos
  for (const e of s.eu.inimigos) {
    const def = s.inimigosDef[e.tipo] || {};
    const [ex, ey] = interp(st.prevInimigos, e);
    const cx = ex * C, cy = ey * C, r = (def.raio || 0.32) * C;
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath(); g.ellipse(cx, cy + r * 0.85, r * 0.9, r * 0.32, 0, 0, 7); g.fill();
    g.fillStyle = def.cor || '#7fae4c';
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    if (e.lento) {
      g.strokeStyle = '#9fdcff'; g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy, r + 3, 0, 7); g.stroke();
    }
    g.font = Math.round(r * 1.35) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(def.emoji || '👾', cx, cy + 1);
    // barra de HP
    const bw = Math.max(40, r * 2), frac = Math.max(0, Math.min(1, e.hp / e.maxHp));
    g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(cx - bw / 2, cy - r - 13, bw, 7);
    g.fillStyle = frac > 0.5 ? '#58c28a' : frac > 0.25 ? '#e6c87e' : '#e0786b';
    g.fillRect(cx - bw / 2 + 1, cy - r - 12, (bw - 2) * frac, 5);
  }

  // projéteis
  for (const pr of s.eu.projeteis) {
    const [px, py] = interp(st.prevProjeteis, pr);
    const cx = px * C, cy = py * C;
    if (pr.tipo === 'canhao') {
      g.fillStyle = '#22222a'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
      g.fillStyle = '#e0786b'; g.beginPath(); g.arc(cx + 3, cy - 4, 3.5, 0, 7); g.fill();
    } else if (pr.tipo === 'gelo') {
      g.fillStyle = '#bfeaff';
      g.beginPath(); g.moveTo(cx, cy - 10); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 10); g.lineTo(cx - 7, cy);
      g.closePath(); g.fill();
    } else {
      g.fillStyle = '#f3e9d2'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
      g.strokeStyle = 'rgba(243,233,210,0.6)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx - 12, cy + 4); g.lineTo(cx, cy); g.stroke();
    }
  }

  // efeitos
  for (const ef of s.eu.efeitos) {
    const ttl = ef.ttl - decorrido;
    if (ttl <= 0) continue;
    const frac = Math.max(0, Math.min(1, ttl / (ef.max || 1)));
    if (ef.kind === 'raio' && ef.pts) {
      g.save();
      g.globalAlpha = frac; g.strokeStyle = '#ffe66d'; g.lineWidth = 4;
      g.shadowColor = '#ffd93b'; g.shadowBlur = 14; g.lineJoin = 'round';
      g.beginPath();
      ef.pts.forEach(([x, y], i) => {
        const px = x * C + (i ? (Math.random() - 0.5) * 7 : 0);
        const py = y * C + (i ? (Math.random() - 0.5) * 7 : 0);
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      });
      g.stroke(); g.restore();
    } else if (ef.kind === 'explosao') {
      g.save(); g.globalAlpha = frac * 0.85;
      g.fillStyle = '#e0786b';
      g.beginPath(); g.arc(ef.x * C, ef.y * C, ef.r * C * (1.15 - frac * 0.4), 0, 7); g.fill();
      g.fillStyle = '#ffd97a';
      g.beginPath(); g.arc(ef.x * C, ef.y * C, ef.r * C * 0.45, 0, 7); g.fill();
      g.restore();
    } else if (ef.kind === 'texto') {
      g.save(); g.globalAlpha = frac;
      g.font = 'bold 24px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.strokeStyle = 'rgba(20,16,13,0.85)';
      const ty = ef.y * C - (1 - frac) * 26;
      g.strokeText(ef.txt, ef.x * C, ty);
      g.fillStyle = '#ffd97a'; g.fillText(ef.txt, ef.x * C, ty);
      g.restore();
    }
  }

  // véu quando a base caiu
  if (!s.eu.vivo && !s.acabou) {
    g.fillStyle = 'rgba(20,10,10,0.45)'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#f3e9d2'; g.font = 'bold 40px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('💀 Sua base caiu', cv.width / 2, cv.height / 2);
  }
}

window.NOVOS.register('defesa-da-torre', {
  title: 'Defesa da Torre',
  desc: 'Tower defense para 1 a 4 defensores: cada um protege a própria base no seu mapa, ' +
        'com ondas sincronizadas. Sobreviva às 12 ondas — ou caia por último e pontue mais!',
  howto: 'Toque numa célula e construa: 🏹 Flecha (rápida), 💣 Canhão (dano em área), ' +
         '❄️ Gelo (desacelera), ⚡ Raio (salta entre inimigos) e 🪤 Espinhos no caminho. ' +
         'Melhore até o nível 3, venda por 70% do investido e chame a onda antes do tempo ' +
         'para ganhar bônus. Chefão a cada 4 ondas! No multiplayer, a onda só começa quando ' +
         'todos estiverem prontos (ou o preparo acabar) — quem limpar o mapa primeiro ganha bônus.',
  soloBots: 0,
  render(el, state, ctx) {
    if (!el.dataset.init) mount(el, state);
    const st = el._td;
    if (st.state && st.state.acabou && !state.acabou) { st.sel = null; } // partida nova
    st.prevInimigos = new Map((st.state ? st.state.eu.inimigos : []).map(e => [e.id, [e.x, e.y]]));
    st.prevProjeteis = new Map((st.state ? st.state.eu.projeteis : []).map(p => [p.id, [p.x, p.y]]));
    st.state = state; st.ctx = ctx; st.snapEm = performance.now();
    update(el);
    draw(el);
  },
});
})();
