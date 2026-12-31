(() => {
'use strict';
// MAISON · Construtor de Pontes (cliente): cânion ao pôr do sol, rio,
// torres e cabos, painel de peças/tensão e ferramentas iguais à referência.
// Construção por arrastar (mouse/touch); física e teste rodam no servidor,
// aqui animamos os quadros devolvidos.

let S = null, ctxRef = null, tool = 'madeira';
let drag = null, anim = null; // {frames, i, start}
const TOOLDEF = [
  ['madeira', '🪵', 'Madeira'], ['aco', '🏗️', 'Viga de aço'],
  ['cabo', '🪢', 'Cabo de aço'], ['no', '✦', 'Nó'], ['apagar', '🧽', 'Apagar'],
];

function transform(W, H) {
  const gap = S ? S.gap : 36;
  const worldW = gap + (W < 640 ? 15 : 22);
  const scale = Math.min(W / worldW, H / 24);
  const ox = (W - worldW * scale) / 2 + (worldW - gap) / 2 * scale;
  // cena centrada na vertical: pista (y=10) um pouco acima do meio
  const oy = H / 2 + 9.5 * scale;
  return { scale, X: x => ox + x * scale, Y: y => oy - y * scale,
           invX: px => (px - ox) / scale, invY: py => (oy - py) / scale };
}
function stressColor(v) {
  // verde -> amarelo -> vermelho
  const h = 120 - Math.min(1, v) * 120;
  return `hsl(${h},95%,52%)`;
}

function draw(c, W, H, t) {
  const s = S; if (!s) return;
  const tr = transform(W, H), gap = s.gap;
  // céu pôr do sol
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#5a6fd6'); sky.addColorStop(0.42, '#e88ca0');
  sky.addColorStop(0.68, '#ffb26b'); sky.addColorStop(1, '#ffd98a');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  // sol
  const sunX = W * 0.66, sunY = H * 0.52;
  const sg = c.createRadialGradient(sunX, sunY, 6, sunX, sunY, 130);
  sg.addColorStop(0, 'rgba(255,240,190,.95)'); sg.addColorStop(0.25, 'rgba(255,200,110,.55)');
  sg.addColorStop(1, 'rgba(255,180,90,0)');
  c.fillStyle = sg; c.beginPath(); c.arc(sunX, sunY, 130, 0, 7); c.fill();
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(sunX, sunY, 30, 0, 7); c.fill();
  // nuvens rosas
  c.fillStyle = 'rgba(255,166,150,.9)';
  const cloud = (x, y, sc) => {
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      c.beginPath(); c.ellipse(x + dx * sc, y + dy * sc, r * sc * 1.5, r * sc * 0.55, 0, 0, 7); c.fill();
    }
  };
  cloud(W * 0.16 + Math.sin(t / 9000) * 8, H * 0.14, 1.15);
  cloud(W * 0.52, H * 0.1, 0.8); cloud(W * 0.86, H * 0.2, 1.3);
  cloud(W * 0.34, H * 0.3, 0.62); cloud(W * 0.74, H * 0.34, 0.55);
  // montanhas em camadas
  const ridge = (base, amp, col, seed) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 26) {
      const y = base - Math.abs(Math.sin(x * 0.006 + seed) * amp + Math.sin(x * 0.017 + seed * 2) * amp * 0.4);
      c.lineTo(x, y);
    }
    c.lineTo(W, H); c.closePath(); c.fill();
  };
  ridge(H * 0.62, 90, 'rgba(110,90,160,.75)', 2);
  ridge(H * 0.72, 70, 'rgba(84,74,128,.85)', 5);
  ridge(H * 0.82, 46, 'rgba(58,70,96,.9)', 9);

  // rio turquesa no fundo do cânion
  const riverY = tr.Y(0.4);
  const rg = c.createLinearGradient(0, riverY, 0, H);
  rg.addColorStop(0, '#2fb7c9'); rg.addColorStop(1, '#0d6e96');
  c.fillStyle = rg;
  c.beginPath();
  c.moveTo(tr.X(-4), H); c.lineTo(tr.X(gap * 0.32), riverY + 16);
  c.quadraticCurveTo(tr.X(gap / 2), riverY - 8, tr.X(gap * 0.68), riverY + 16);
  c.lineTo(tr.X(gap + 4), H); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const yy = riverY + 22 + i * 15, off = Math.sin(t / 500 + i * 2) * 9;
    c.beginPath();
    c.moveTo(tr.X(gap / 2) - 66 + off + i * 7, yy);
    c.quadraticCurveTo(tr.X(gap / 2) + off, yy - 6, tr.X(gap / 2) + 66 + off - i * 7, yy);
    c.stroke();
  }

  // penhascos laranja dos dois lados
  const cliff = (x0, x1, flip) => {
    const topY = tr.Y(s.deckY);
    c.beginPath();
    c.moveTo(tr.X(x0), H);
    c.lineTo(tr.X(x0), topY);
    c.lineTo(tr.X(x1), topY);
    // parede irregular descendo
    const steps = 7;
    for (let i = 1; i <= steps; i++) {
      const yy = topY + (H - topY) * i / steps;
      const xx = tr.X(x1) + (flip ? 1 : -1) * (Math.sin(i * 2.3 + x0) * 14 + i * 7);
      c.lineTo(xx, yy);
    }
    c.lineTo(tr.X(x0), H); c.closePath();
    const cg = c.createLinearGradient(0, topY, 0, H);
    cg.addColorStop(0, '#d97b4a'); cg.addColorStop(0.5, '#b4532e'); cg.addColorStop(1, '#7a3420');
    c.fillStyle = cg; c.fill();
    // estratos
    c.strokeStyle = 'rgba(90,40,20,.45)'; c.lineWidth = 3;
    for (let i = 1; i < 6; i++) {
      const yy = topY + (H - topY) * i / 6;
      c.beginPath(); c.moveTo(tr.X(x0), yy + Math.sin(i * 3) * 5);
      c.lineTo(tr.X(x1) + (flip ? 1 : -1) * i * 8, yy); c.stroke();
    }
    // grama no topo + estrada
    c.fillStyle = '#5d9c46'; c.fillRect(Math.min(tr.X(x0), tr.X(x1)), topY - 9, Math.abs(tr.X(x1) - tr.X(x0)), 10);
    c.fillStyle = '#c9b18a';
    c.fillRect(Math.min(tr.X(x0), tr.X(x1)), topY - 4, Math.abs(tr.X(x1) - tr.X(x0)), 5);
  };
  cliff(-11, 0, false); cliff(gap, gap + 11, true);

  // pinheiros
  const pine = (x, y, sc) => {
    const px = tr.X(x), py = tr.Y(y);
    c.fillStyle = '#5a3a20'; c.fillRect(px - 3 * sc, py - 14 * sc, 6 * sc, 14 * sc);
    c.fillStyle = '#1e5c38';
    for (let i = 0; i < 3; i++) {
      const w = (30 - i * 7) * sc, yy = py - 12 * sc - i * 17 * sc;
      c.beginPath(); c.moveTo(px - w / 2, yy); c.lineTo(px + w / 2, yy); c.lineTo(px, yy - 30 * sc);
      c.closePath(); c.fill();
    }
  };
  [[-9.5, 10.4, 1.25], [-7.6, 10.3, 0.95], [-5.4, 10.4, 1.4], [-3.2, 10.3, 0.8],
   [gap + 3.4, 10.3, 0.9], [gap + 5.8, 10.4, 1.35], [gap + 8.2, 10.3, 1.05], [gap + 9.8, 10.4, 1.5],
   [-8.6, 4.5, 0.8], [gap + 8.8, 4, 0.85]].forEach(([x, y, sc]) => pine(x, y, sc));

  // placa CHEGADA + bandeira quadriculada
  const fx = tr.X(gap + 3.2), fy = tr.Y(s.deckY);
  c.fillStyle = '#5a3a20'; c.fillRect(fx - 3, fy - 74, 6, 74);
  for (let r = 0; r < 3; r++) for (let col = 0; col < 4; col++) {
    c.fillStyle = (r + col) % 2 ? '#16181f' : '#f5f5f5';
    c.fillRect(fx + 3 + col * 11, fy - 74 + r * 11, 11, 11);
  }
  c.fillStyle = '#7a4a22'; roundRect(c, fx - 38, fy - 36, 84, 24, 5); c.fill();
  c.fillStyle = '#ffe9c9'; c.font = 'bold 13px Arial'; c.textAlign = 'center';
  c.fillText('CHEGADA', fx + 4, fy - 20);

  // torres de suspensão
  for (const tx of [-1.5, gap + 1.5]) {
    const px = tr.X(tx), top = tr.Y(s.deckY + 7), bot = tr.Y(s.deckY - 0.6);
    c.fillStyle = '#3d4454'; c.fillRect(px - 17, top, 9, bot - top); c.fillRect(px + 8, top, 9, bot - top);
    c.fillRect(px - 19, top - 6, 38, 9);
    c.strokeStyle = '#2b303c'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(px - 13, top + 26); c.lineTo(px + 13, top + 74);
    c.moveTo(px + 13, top + 26); c.lineTo(px - 13, top + 74); c.stroke();
    c.fillStyle = '#9aa4b5'; c.beginPath(); c.arc(px, top - 2, 8, 0, 7); c.fill();
  }

  // ponte: design ou quadro da animação do teste
  let nodePos = new Map(s.nodes.map(n => [n.id, n]));
  let beamState = new Map();
  let truck = { x: -7.5, y: s.deckY + 0.9, ang: 0 };
  if (anim && s.lastTest) {
    const f = s.lastTest.frames[Math.min(anim.i, s.lastTest.frames.length - 1)];
    if (f) {
      nodePos = new Map(f.n.map(([id, x, y]) => [id, { id, x, y }]));
      beamState = new Map(f.b.map(([id, br, st]) => [id, { broken: !!br, stress: st }]));
      truck = { x: f.t[0], y: f.t[1], ang: f.t[2] };
    }
  }
  // grade de construção
  if (s.phase === 'build') {
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (let gx = 0; gx <= gap; gx += 2) for (let gy = 3; gy <= s.deckY + 6; gy += 2) {
      c.beginPath(); c.arc(tr.X(gx), tr.Y(gy), 2.2, 0, 7); c.fill();
    }
  }
  for (const b of s.beams) {
    const A = nodePos.get(b.a), B = nodePos.get(b.b);
    if (!A || !B) continue;
    const st = beamState.get(b.id);
    if (st && st.broken) continue;
    const x1 = tr.X(A.x), y1 = tr.Y(A.y), x2 = tr.X(B.x), y2 = tr.Y(B.y);
    if (anim && st) {
      c.strokeStyle = stressColor(st.stress);
      c.lineWidth = b.tipo === 'cabo' ? 3 : 8;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      if (b.tipo === 'madeira') { // tábuas por cima
        c.strokeStyle = 'rgba(160,105,55,.85)'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(x1, y1 - 4); c.lineTo(x2, y2 - 4); c.stroke();
      }
    } else if (b.tipo === 'cabo') {
      c.strokeStyle = '#39404e'; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    } else if (b.tipo === 'aco') {
      c.strokeStyle = '#5b6a80'; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.strokeStyle = '#93a5bc'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x1, y1 - 2); c.lineTo(x2, y2 - 2); c.stroke();
    } else { // madeira: tábuas
      c.strokeStyle = '#8a5a2e'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.strokeStyle = '#c98d4e'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(x1, y1 - 2); c.lineTo(x2, y2 - 2); c.stroke();
      c.strokeStyle = 'rgba(90,55,25,.8)'; c.lineWidth = 2;
      const n = Math.max(2, Math.round(b.len / 1.4));
      for (let i = 1; i < n; i++) {
        const px = x1 + (x2 - x1) * i / n, py = y1 + (y2 - y1) * i / n;
        c.beginPath(); c.moveTo(px, py - 6); c.lineTo(px, py + 4); c.stroke();
      }
    }
  }
  // nós brilhantes
  for (const n of nodePos.values()) {
    const px = tr.X(n.x), py = tr.Y(n.y);
    const orig = s.nodes.find(x => x.id === n.id);
    c.fillStyle = orig && orig.fixo ? '#ffd640' : '#2eff8c';
    c.shadowColor = c.fillStyle; c.shadowBlur = 9;
    c.beginPath(); c.arc(px, py, orig && orig.fixo ? 7 : 5.5, 0, 7); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#0d2b18'; c.beginPath(); c.arc(px, py, 2.4, 0, 7); c.fill();
  }
  // arrasto em andamento
  if (drag) {
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.setLineDash([8, 6]);
    c.beginPath(); c.moveTo(tr.X(drag.x1), tr.Y(drag.y1)); c.lineTo(tr.X(drag.x2), tr.Y(drag.y2)); c.stroke();
    c.setLineDash([]);
  }
  drawTruck(c, tr.X(truck.x), tr.Y(truck.y), truck.ang, tr.scale);
  drawHUD(c, W, H, s, truck);
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function drawTruck(c, x, y, ang, scale) {
  const u = Math.max(0.62, scale / 26);
  c.save(); c.translate(x, y); c.rotate(-ang);
  c.fillStyle = 'rgba(0,0,0,.25)';
  c.beginPath(); c.ellipse(0, 16 * u, 52 * u, 8 * u, 0, 0, 7); c.fill();
  // baú
  c.fillStyle = '#e8dcc4'; roundRect(c, -52 * u, -46 * u, 62 * u, 44 * u, 5 * u); c.fill();
  c.strokeStyle = '#b8a888'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(150,130,95,.6)';
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo((-52 + i * 15) * u, -46 * u); c.lineTo((-52 + i * 15) * u, -2 * u); c.stroke(); }
  // cabine azul
  c.fillStyle = '#2e7fd6';
  c.beginPath();
  c.moveTo(10 * u, -2 * u); c.lineTo(10 * u, -34 * u); c.lineTo(30 * u, -34 * u);
  c.lineTo(46 * u, -16 * u); c.lineTo(48 * u, -2 * u); c.closePath(); c.fill();
  c.fillStyle = '#bfe6ff';
  c.beginPath(); c.moveTo(15 * u, -30 * u); c.lineTo(28 * u, -30 * u); c.lineTo(40 * u, -17 * u); c.lineTo(15 * u, -17 * u); c.closePath(); c.fill();
  c.fillStyle = '#ffd640'; c.beginPath(); c.arc(46 * u, -8 * u, 4 * u, 0, 7); c.fill();
  // rodas
  for (const wx of [-36, 32]) {
    c.fillStyle = '#16181f'; c.beginPath(); c.arc(wx * u, 4 * u, 12 * u, 0, 7); c.fill();
    c.fillStyle = '#c8cfda'; c.beginPath(); c.arc(wx * u, 4 * u, 5.5 * u, 0, 7); c.fill();
  }
  c.restore();
}

function drawHUDCompact(c, W, H, s, truck) {
  const dist = Math.max(0, Math.round(truck.x + 7));
  const total = s.gap + 13;
  c.fillStyle = 'rgba(16,24,44,.9)'; roundRect(c, 6, 6, W - 12, 40, 12); c.fill();
  c.textAlign = 'left'; c.fillStyle = '#ffb02e'; c.font = 'bold 14px Arial';
  c.fillText('Fase ' + (s.level + 1) + ' · ' + s.levelNome, 14, 31);
  c.textAlign = 'right'; c.fillStyle = '#fff';
  c.fillText('🚚 ' + dist + '/' + total + 'm', W - 14, 31);
  c.textAlign = 'center'; c.fillStyle = 'rgba(16,24,44,.85)';
  const mw = Math.min(W - 16, 440);
  roundRect(c, W / 2 - mw / 2, 52, mw, 28, 10); c.fill();
  c.fillStyle = '#ffe9a8'; c.font = 'bold 13px Arial';
  c.fillText(s.msg, W / 2, 71);
  if (s.phase === 'test' && s.lastTest && anim && anim.i >= s.lastTest.frames.length - 1) {
    c.fillStyle = s.lastTest.win ? '#2eff8c' : '#ff7060';
    c.font = '900 34px Georgia'; c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 10;
    c.fillText(s.lastTest.win ? '🎉 ATRAVESSOU!' : '💥 CAIU!', W / 2, H * 0.3);
    c.shadowBlur = 0; c.fillStyle = '#fff'; c.font = 'bold 14px Arial';
    c.fillText(s.lastTest.win
      ? `Estresse máximo ${Math.round(s.lastTest.maxStress * 100)}% · custo $${s.custo}`
      : `${s.lastTest.broken} peça(s) quebraram · estresse ${Math.round(s.lastTest.maxStress * 100)}%`,
      W / 2, H * 0.3 + 28);
  }
}

function drawHUD(c, W, H, s, truck) {
  if (W < 640) return drawHUDCompact(c, W, H, s, truck);
  // título
  c.textAlign = 'left';
  c.fillStyle = '#fff'; c.font = '900 30px Georgia';
  c.shadowColor = 'rgba(60,30,0,.6)'; c.shadowBlur = 6;
  c.fillText('Construtor', 64, 40);
  c.fillStyle = '#ffb02e'; c.fillText('de Pontes', 64, 74);
  c.shadowBlur = 0;
  c.fillStyle = 'rgba(16,24,44,.88)'; roundRect(c, 60, 84, 172, 24, 12); c.fill();
  c.fillStyle = '#cfe0ff'; c.font = 'bold 11px Arial';
  c.fillText('🌉 JOGO DE NAVEGADOR', 72, 100);
  // fase
  c.fillStyle = 'rgba(16,24,44,.9)'; roundRect(c, 14, 118, 218, 36, 12); c.fill();
  c.fillStyle = '#ffb02e'; c.font = 'bold 17px Arial';
  c.fillText('Fase ' + (s.level + 1), 28, 142);
  c.fillStyle = '#fff'; c.fillText(s.levelNome, 96, 142);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i < s.wins ? '#2eff8c' : i === s.level ? '#ffd640' : '#44506e';
    c.beginPath(); c.arc(196 + i * 0, 136, 0, 0, 7); c.fill();
  }
  // objetivo topo centro
  const dist = Math.max(0, Math.round(truck.x + 7));
  const total = s.gap + 13;
  c.fillStyle = 'rgba(16,24,44,.9)';
  const ow = Math.min(560, W * 0.5);
  roundRect(c, W / 2 - ow / 2, 14, ow, 42, 13); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 15px Arial'; c.textAlign = 'center';
  c.fillText(`🚚 Objetivo: leve o caminhão até o outro lado    Distância: ${dist} / ${total} m`, W / 2, 41);
  // mensagem
  c.fillStyle = 'rgba(16,24,44,.88)';
  const mw = Math.min(W - 40, 620);
  roundRect(c, W / 2 - mw / 2, 64, mw, 32, 10); c.fill();
  c.fillStyle = '#ffe9a8'; c.font = 'bold 15px Arial';
  c.fillText(s.msg, W / 2, 85);
  if (s.phase === 'test' && s.lastTest && anim && anim.i >= s.lastTest.frames.length - 1) {
    c.fillStyle = s.lastTest.win ? '#2eff8c' : '#ff7060';
    c.font = '900 46px Georgia';
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 10;
    c.fillText(s.lastTest.win ? '🎉 ATRAVESSOU!' : '💥 CAIU!', W / 2, H * 0.34);
    c.shadowBlur = 0;
    c.fillStyle = '#fff'; c.font = 'bold 17px Arial';
    c.fillText(s.lastTest.win
      ? `Estresse máximo ${Math.round(s.lastTest.maxStress * 100)}% · custo $${s.custo}`
      : `${s.lastTest.broken} peça(s) quebraram · estresse ${Math.round(s.lastTest.maxStress * 100)}%`,
      W / 2, H * 0.34 + 34);
  }
}

function panelHTML(s) {
  const rows = [['madeira', '🪵 Madeira', '#e8893a'], ['aco', '🏗️ Viga de aço', '#4db2ff'],
                ['cabo', '🪢 Cabo de aço', '#b48cff'], ['nos', '✦ Nós', '#2eff8c']];
  return `
  <div class="pt-panel">
    <h3>🔧 Peças restantes</h3>
    ${rows.map(([k, nome, cor]) => {
      const used = s.counts[k], max = s.pecas[k], left = max - used;
      return `<div class="pt-row"><span>${nome}</span><b>${left} / ${max}</b></div>
      <div class="pt-bar"><i style="width:${max ? left / max * 100 : 0}%;background:${cor}"></i></div>`;
    }).join('')}
    <h3 style="margin-top:14px">Tensão</h3>
    <div class="pt-tensao"></div>
    <div class="pt-row small"><span>Baixa</span><span>Alta</span></div>
    <div class="small">🟢 Compressão / Baixa<br>🔴 Tensão alta</div>
    ${s.phase === 'build'
      ? '<button type="button" class="pt-test" data-a="test">▶ Testar Ponte</button>'
      : '<button type="button" class="pt-test" data-a="edit">🔨 Voltar a construir</button>'}
    <div class="pt-duo">
      <button type="button" class="pt-mini" data-a="exemplo">✨ Exemplo</button>
      <button type="button" class="pt-mini" data-a="clear">🗑️ Limpar</button>
    </div>
    ${s.lastTest && s.lastTest.win && s.level < 4
      ? '<button type="button" class="pt-next" data-a="next">Próxima fase ➜</button>' : ''}
    <div class="pt-custo">Custo total: <b>$${s.custo}</b><br>Orçamento: <b>$${s.budget}</b></div>
    <div class="pt-fases">${s.levels.map((n, i) =>
      `<button type="button" class="pt-fase ${i === s.level ? 'on' : ''}" data-lv="${i}" title="${n}">${i + 1}</button>`).join('')}</div>
  </div>`;
}

function mount(el) {
  document.body.classList.add('fullplay');
  el.innerHTML = `
  <style>
    .pt-wrap{position:relative;color:#eef2ff;display:flex;flex-direction:column;gap:8px;
      height:calc(100dvh - 132px);min-height:420px;
      -webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    .pt-stage{position:relative;flex:1;min-height:0}
    .pt-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;border-radius:14px;
      border:1px solid #44506e;background:#87a6d6;touch-action:none}
    .pt-panel{position:absolute;top:118px;right:12px;width:212px;background:rgba(13,20,38,.94);
      border:1px solid #3a4a6e;border-radius:14px;padding:14px;font-size:14px;z-index:3}
    .pt-panel h3{margin:0 0 10px;font-size:16px}
    .pt-row{display:flex;justify-content:space-between;margin-top:7px}
    .pt-row.small,.pt-panel .small{font-size:12px;color:#b9c6e2}
    .pt-bar{height:8px;background:#26314e;border-radius:99px;overflow:hidden;margin-top:3px}
    .pt-bar i{display:block;height:100%;border-radius:99px}
    .pt-tensao{height:12px;border-radius:99px;background:linear-gradient(90deg,#2eff8c,#ffd640,#ff7a2e,#ff3040)}
    .pt-test{width:100%;margin-top:14px;background:linear-gradient(180deg,#54e07a,#27b34c);color:#06280f;
      border:0;border-radius:11px;padding:14px;font-family:inherit;font-size:18px;font-weight:900;cursor:pointer;
      touch-action:manipulation;-webkit-touch-callout:none}
    .pt-next{width:100%;margin-top:9px;background:linear-gradient(180deg,#ffd76e,#e8a93e);color:#2c1c04;
      border:0;border-radius:11px;padding:12px;font-family:inherit;font-size:16px;font-weight:900;cursor:pointer}
    .pt-duo{display:flex;gap:8px;margin-top:9px}
    .pt-mini{flex:1;background:#26314e;color:#eef2ff;border:1px solid #44506e;border-radius:10px;
      padding:10px 4px;font-family:inherit;font-size:14px;cursor:pointer;touch-action:manipulation}
    .pt-custo{margin-top:12px;text-align:right;color:#b9c6e2;font-size:13px;line-height:1.5}
    .pt-custo b{color:#fff}
    .pt-fases{display:flex;gap:6px;margin-top:10px}
    .pt-fase{flex:1;background:#26314e;color:#b9c6e2;border:1px solid #44506e;border-radius:8px;
      padding:7px 0;font-family:inherit;font-weight:bold;cursor:pointer;touch-action:manipulation}
    .pt-fase.on{background:#e8a93e;color:#2c1c04;border-color:#e8a93e}
    .pt-tools{display:flex;gap:6px;background:rgba(13,20,38,.92);
      border:1px solid #3a4a6e;border-radius:14px;padding:7px}
    .pt-tool{flex:1;background:#1d2947;color:#dbe6ff;border:2px solid transparent;border-radius:11px;
      padding:7px 4px;font-family:inherit;font-size:12px;cursor:pointer;text-align:center;
      touch-action:manipulation;-webkit-touch-callout:none}
    .pt-tool .ic{display:block;font-size:21px}
    .pt-tool.on{border-color:#ffb02e;background:#2c2412;color:#ffe2a8}
    .pt-hint{position:absolute;left:12px;bottom:12px;background:rgba(13,20,38,.85);border-radius:99px;
      padding:7px 14px;font-size:13px;color:#dbe6ff;pointer-events:none}
    .pt-stress{position:absolute;right:12px;bottom:12px;background:rgba(13,20,38,.9);border-radius:11px;
      padding:9px 14px;font-size:14px;pointer-events:none}
    .pt-stress b{color:#ff9a5c}
    .pt-rotate{display:none;position:absolute;top:88px;left:50%;transform:translateX(-50%);
      background:rgba(13,20,38,.8);color:#cfe0ff;border:1px solid rgba(255,176,46,.55);
      border-radius:99px;padding:4px 12px;font-size:12px;pointer-events:none;white-space:nowrap;z-index:2}
    @media(orientation:portrait) and (pointer:coarse){.pt-rotate{display:block}}
    @media(max-width:820px){
      .pt-hint{display:none}
      .pt-panel{position:static;width:auto;padding:9px 12px;display:grid;
        grid-template-columns:1fr 1fr;column-gap:16px;align-items:center}
      .pt-panel h3,.pt-bar,.pt-tensao,.pt-panel .small{display:none}
      .pt-row{margin-top:3px;font-size:13px}
      .pt-test{grid-column:1/-1;margin-top:8px;padding:11px;font-size:16px}
      .pt-next{grid-column:1/-1;margin-top:6px;padding:9px}
      .pt-duo{margin-top:6px}
      .pt-custo{margin-top:6px;text-align:left;font-size:12px}
      .pt-custo br{display:none}
      .pt-fases{margin-top:6px}
      .pt-tool{font-size:11px;padding:6px 2px}
      .pt-tool .ic{font-size:19px}
    }
    @media(max-height:500px) and (orientation:landscape){
      .pt-panel{top:64px;width:178px;padding:10px;font-size:12px}
      .pt-test{padding:9px;font-size:15px;margin-top:8px}
    }
  </style>
  <div class="pt-wrap">
    <div class="pt-stage">
      <canvas class="pt-canvas"></canvas>
      <div class="pt-rotate">↻ Vire o celular pra ponte ficar maior</div>
      <div class="pt-hint">💡 Arraste para construir · Clique em um nó para mover</div>
      <div class="pt-stress" hidden></div>
    </div>
    <div class="pt-tools">${TOOLDEF.map(([id, ic, nome]) =>
      `<button type="button" class="pt-tool ${id === tool ? 'on' : ''}" data-tool="${id}"><span class="ic">${ic}</span>${nome}</button>`).join('')}
    </div>
    <div class="pt-side"></div>
  </div>`;
  const canvas = el.querySelector('.pt-canvas');
  const c = canvas.getContext('2d');
  const view = { w: 1280, h: 720 };
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = r.width; view.h = r.height;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit(); window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const side = el.querySelector('.pt-side');
  const stressEl = el.querySelector('.pt-stress');
  let lastPanel = '';
  const loop = t => {
    if (!canvas.isConnected) return;
    if (S) {
      if (anim && S.lastTest) {
        anim.i = Math.min(S.lastTest.frames.length - 1,
          Math.floor((t - anim.start) / 50)); // ~20 quadros/s da simulação
        const f = S.lastTest.frames[anim.i];
        if (f) {
          const mx = Math.max(0, ...f.b.map(b => b[2]));
          stressEl.hidden = false;
          stressEl.innerHTML = `Estresse máx.: <b>${Math.round(mx * 100)}%</b>`;
        }
      } else stressEl.hidden = true;
      draw(c, view.w, view.h, t || 0);
      const html = panelHTML(S);
      if (html !== lastPanel) {
        lastPanel = html; side.innerHTML = html;
        side.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
          if (b.dataset.a === 'test') anim = null;
          ctxRef.act(b.dataset.a);
        });
        side.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => ctxRef.act('level', Number(b.dataset.lv)));
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  el.querySelectorAll('.pt-tool').forEach(b => b.onclick = () => {
    tool = b.dataset.tool;
    el.querySelectorAll('.pt-tool').forEach(x => x.classList.toggle('on', x === b));
  });
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width * view.w;
    const py = (e.clientY - r.top) / r.height * view.h;
    const tr = transform(view.w, view.h);
    return { x: Math.round(tr.invX(px) * 2) / 2, y: Math.round(tr.invY(py) * 2) / 2 };
  };
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!S || S.phase !== 'build') return;
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e);
    if (tool === 'apagar') { ctxRef.act('erase', p.x, p.y); return; }
    if (tool === 'no') { ctxRef.act('beam', p.x, p.y, p.x + 0.5, p.y, 'madeira'); return; }
    drag = { x1: p.x, y1: p.y, x2: p.x, y2: p.y };
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = pos(e); drag.x2 = p.x; drag.y2 = p.y;
  });
  canvas.addEventListener('pointerup', e => {
    if (!drag) return;
    const p = pos(e);
    const d = drag; drag = null;
    if (Math.hypot(p.x - d.x1, p.y - d.y1) < 0.6) return;
    ctxRef.act('beam', d.x1, d.y1, p.x, p.y, tool);
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
}

window.NOVOS.register('construtor-de-pontes', {
  title: 'Construtor de Pontes',
  desc: 'Construa a ponte sobre o cânion com madeira, vigas e cabos dentro do orçamento e teste: o caminhão atravessa, as peças mudam de cor com a tensão e quebram se sobrecarregadas. 5 fases, do riacho ao abismo.',
  howto: 'Escolha o material embaixo e arraste no cânion para criar a peça (os nós surgem nas pontas). Madeira é a pista, aço aguenta mais, cabo só puxa. Triângulos deixam a ponte forte! Depois clique em Testar Ponte. Dá para construir junto com amigos na sala.',
  soloBots: 0,
  render(el, state, ctx) {
    const wasTest = S && S.phase === 'test';
    S = state; ctxRef = ctx;
    if (!el.dataset.init) { el.dataset.init = '1'; mount(el); }
    if (S.phase === 'test' && S.lastTest && !wasTest) anim = { i: 0, start: performance.now() };
    if (S.phase === 'build') anim = null;
  },
});
})();
