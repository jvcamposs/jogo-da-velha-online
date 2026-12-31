'use strict';
// MAISON · Construtor de Pontes: coop 1-4 construindo a mesma ponte.
// Física verlet determinística no servidor: o teste roda inteiro aqui e
// devolve os quadros p/ o cliente animar (caminhão, tensão verde→vermelho,
// vigas quebrando). Materiais: madeira (pista), aço (forte), cabo (só tração).

const LEVELS = [
  { nome: 'O Riacho', gap: 18, budget: 900, pecas: { madeira: 14, aco: 8, cabo: 6, nos: 20 }, truck: 1 },
  { nome: 'O Rio Azul', gap: 26, budget: 1300, pecas: { madeira: 18, aco: 12, cabo: 8, nos: 26 }, truck: 1.15 },
  { nome: 'O Cânion', gap: 36, budget: 2000, pecas: { madeira: 22, aco: 16, cabo: 12, nos: 34 }, truck: 1.3 },
  { nome: 'A Garganta', gap: 46, budget: 2700, pecas: { madeira: 26, aco: 20, cabo: 16, nos: 42 }, truck: 1.45 },
  { nome: 'O Abismo', gap: 56, budget: 3500, pecas: { madeira: 30, aco: 26, cabo: 20, nos: 52 }, truck: 1.6 },
];
const MAT = {
  madeira: { nome: 'Madeira', custo: 11, rigidez: 0.38, quebra: 0.034, deck: true },
  aco: { nome: 'Viga de aço', custo: 24, rigidez: 0.92, quebra: 0.11, deck: true },
  cabo: { nome: 'Cabo de aço', custo: 15, rigidez: 0.8, quebra: 0.09, deck: false, soTracao: true },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DECK_Y = 10; // altura da pista (m, y pra cima)

function anchors(level) {
  const g = LEVELS[level].gap;
  return [
    { x: -6, y: DECK_Y, fixo: true, ancora: 'esq' },
    { x: 0, y: DECK_Y, fixo: true, ancora: 'esq' },
    { x: g, y: DECK_Y, fixo: true, ancora: 'dir' },
    { x: g + 6, y: DECK_Y, fixo: true, ancora: 'dir' },
    { x: -1.5, y: DECK_Y + 7, fixo: true, ancora: 'torre' },
    { x: g + 1.5, y: DECK_Y + 7, fixo: true, ancora: 'torre' },
  ];
}
function create(players) {
  const s = {
    phase: 'build', level: 0, players: players.map(p => p.name),
    nodes: [], beams: [], nextId: 1, lastTest: null, wins: 0,
    msg: 'Construa a ponte e clique em Testar Ponte!',
  };
  resetDesign(s);
  return s;
}
function resetDesign(s) {
  s.nodes = anchors(s.level).map((a, i) => ({ id: i, ...a }));
  s.beams = []; s.nextId = s.nodes.length; s.lastTest = null; s.phase = 'build';
}
const nodeById = (s, id) => s.nodes.find(n => n.id === id);
function cost(s) {
  return s.beams.reduce((sum, b) => sum + MAT[b.tipo].custo * Math.ceil(b.len / 3), 0);
}
function counts(s) {
  const c = { madeira: 0, aco: 0, cabo: 0, nos: s.nodes.filter(n => !n.fixo).length };
  for (const b of s.beams) c[b.tipo]++;
  return c;
}
function addNode(s, x, y) {
  const L = LEVELS[s.level];
  x = clamp(Math.round(Number(x) * 2) / 2, -8, L.gap + 8);
  y = clamp(Math.round(Number(y) * 2) / 2, 1, DECK_Y + 8);
  const near = s.nodes.find(n => Math.hypot(n.x - x, n.y - y) < 0.8);
  if (near) return near;
  if (counts(s).nos >= L.pecas.nos) throw Error('Sem nós restantes');
  const n = { id: s.nextId++, x, y, fixo: false };
  s.nodes.push(n); return n;
}
function act(s, p, action, args) {
  const L = LEVELS[s.level];
  if (action === 'beam') {
    if (s.phase !== 'build') throw Error('Volte para construir antes de editar');
    let [x1, y1, x2, y2, tipo] = args;
    if (!MAT[tipo]) throw Error('Material inválido');
    if (counts(s)[tipo] >= L.pecas[tipo]) throw Error('Sem ' + MAT[tipo].nome + ' restante');
    const a = addNode(s, x1, y1), b = addNode(s, x2, y2);
    if (a.id === b.id) throw Error('Arraste até outro ponto');
    const len = Math.hypot(a.x - b.x, a.y - b.y);
    if (len > 14) throw Error('Peça longa demais (máx. 14 m)');
    if (s.beams.some(x => (x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id)))
      throw Error('Já existe uma peça aí');
    const beam = { id: s.nextId++, a: a.id, b: b.id, tipo, len: +len.toFixed(2) };
    if (cost(s) + MAT[tipo].custo * Math.ceil(len / 3) > L.budget) throw Error('Estouraria o orçamento');
    s.beams.push(beam); s.msg = MAT[tipo].nome + ' colocada.';
    return;
  }
  if (action === 'erase') {
    if (s.phase !== 'build') throw Error('Volte para construir antes de editar');
    const [x, y] = args.map(Number);
    let best = null, bd = 1.6;
    for (const b of s.beams) {
      const A = nodeById(s, b.a), B = nodeById(s, b.b);
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < bd) { bd = d; best = b; }
    }
    if (best) { s.beams = s.beams.filter(b => b !== best); s.msg = 'Peça removida.'; }
    else {
      const n = s.nodes.find(n => !n.fixo && Math.hypot(n.x - x, n.y - y) < 1.2);
      if (n) {
        s.nodes = s.nodes.filter(x2 => x2 !== n);
        s.beams = s.beams.filter(b => b.a !== n.id && b.b !== n.id);
        s.msg = 'Nó removido.';
      }
    }
    return;
  }
  if (action === 'clear') { if (s.phase === 'build') { resetDesign(s); s.msg = 'Ponte limpa. Comece de novo!'; } return; }
  if (action === 'exemplo') { if (s.phase === 'build') { buildExample(s); s.msg = 'Exemplo montado — teste ou melhore!'; } return; }
  if (action === 'test') {
    if (!s.beams.length) throw Error('Construa alguma coisa primeiro');
    s.lastTest = simulate(s);
    s.phase = 'test';
    s.msg = s.lastTest.win ? '🎉 O caminhão atravessou!' : '💥 A ponte não aguentou… ajuste e tente de novo.';
    if (s.lastTest.win) s.wins = Math.max(s.wins, s.level + 1);
    return;
  }
  if (action === 'edit') { s.phase = 'build'; s.lastTest = null; return; }
  if (action === 'next') {
    if (s.level >= LEVELS.length - 1) throw Error('Última fase!');
    s.level++; resetDesign(s); s.msg = 'Fase ' + (s.level + 1) + ': ' + LEVELS[s.level].nome;
    return;
  }
  if (action === 'level') {
    const n = clamp(Math.floor(Number(args[0]) || 0), 0, LEVELS.length - 1);
    s.level = n; resetDesign(s); s.msg = 'Fase ' + (n + 1) + ': ' + LEVELS[n].nome;
    return;
  }
  throw Error('Ação inválida');
}
// Treliça de exemplo que aguenta (pista + diagonais + cabos das torres)
function buildExample(s) {
  resetDesign(s);
  const L = LEVELS[s.level], g = L.gap;
  const seg = Math.max(4, Math.round(g / 6));
  const top = [], bot = [];
  for (let i = 0; i <= seg; i++) {
    const x = g * i / seg;
    top.push(i === 0 ? s.nodes[1] : i === seg ? s.nodes[2] : addNode(s, x, DECK_Y));
    bot.push(addNode(s, x, DECK_Y - 3));
  }
  const beam = (a, b, tipo) => {
    const len = Math.hypot(a.x - b.x, a.y - b.y);
    s.beams.push({ id: s.nextId++, a: a.id, b: b.id, tipo, len: +len.toFixed(2) });
  };
  for (let i = 0; i < seg; i++) {
    beam(top[i], top[i + 1], 'madeira');
    beam(bot[i], bot[i + 1], 'aco');
    beam(top[i], bot[i], 'aco'); beam(top[i], bot[i + 1], 'aco');
  }
  beam(top[seg], bot[seg], 'aco');
  beam(s.nodes[4], top[Math.floor(seg / 3)], 'cabo');
  beam(s.nodes[4], top[Math.floor(seg / 2)], 'cabo');
  beam(s.nodes[5], top[Math.ceil(seg * 2 / 3)], 'cabo');
  beam(s.nodes[5], top[Math.floor(seg / 2)], 'cabo');
  // respeita orçamento/peças: se estourou, mantém mesmo assim como exemplo jogável
}

// ---- física verlet ----
function simulate(s) {
  const L = LEVELS[s.level], g = L.gap;
  const P = new Map(s.nodes.map(n => [n.id, {
    id: n.id, x: n.x, y: n.y, px: n.x, py: n.y, fixo: n.fixo,
  }]));
  const B = s.beams.map(b => ({ ...b, rest: b.len, broken: false, stress: 0 }));
  const truck = { x: -7, y: DECK_Y + 0.9, vx: 0, vy: 0, ang: 0, fallen: false, done: false };
  const dt = 1 / 60, frames = [];
  let maxStress = 0, win = false;
  const deckBeams = () => B.filter(b => !b.broken && MAT[b.tipo].deck);
  for (let step = 0; step < 60 * 26; step++) {
    // nós: gravidade + inércia
    for (const p of P.values()) {
      if (p.fixo) continue;
      const vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy - 9.8 * dt * dt * 3.2;
    }
    // caminhão: anda pra direita, peso sobre a pista
    if (!truck.done && !truck.fallen) {
      truck.vx = Math.min(truck.vx + 2.2 * dt, 3.4);
      truck.x += truck.vx * dt;
      // acha a pista sob o caminhão
      let support = null;
      for (const b of deckBeams()) {
        const A = P.get(b.a), Bp = P.get(b.b);
        const lo = Math.min(A.x, Bp.x), hi = Math.max(A.x, Bp.x);
        if (truck.x < lo - 0.4 || truck.x > hi + 0.4 || hi - lo < 0.3) continue;
        const t = clamp((truck.x - A.x) / (Bp.x - A.x || 1), 0, 1);
        const y = A.y + (Bp.y - A.y) * t;
        if (!support || y > support.y) support = { y, A, Bp, t };
      }
      const onBank = truck.x <= 0.2 || truck.x >= g - 0.2;
      if (support && support.y > DECK_Y - 4.5) {
        truck.y = support.y + 0.9;
        truck.ang = Math.atan2(support.Bp.y - support.A.y, support.Bp.x - support.A.x);
        truck.vy = 0;
        // peso distribui nos dois nós da viga
        const w = 0.115 * L.truck;
        if (!support.A.fixo) support.A.y -= w * (1 - support.t);
        if (!support.Bp.fixo) support.Bp.y -= w * support.t;
      } else if (onBank) {
        truck.y = DECK_Y + 0.9; truck.ang *= 0.8; truck.vy = 0;
      } else {
        truck.vy -= 9.8 * dt * 2.4; truck.y += truck.vy * dt; truck.ang -= dt * 1.4;
        if (truck.y < 2.2) truck.fallen = true;
      }
      if (truck.x >= g + 5.5 && !truck.fallen) { truck.done = true; win = true; }
    }
    // tensão sob carga, antes de as restrições corrigirem
    for (const b of B) {
      if (b.broken) continue;
      const A = P.get(b.a), Bp = P.get(b.b);
      const d = Math.hypot(Bp.x - A.x, Bp.y - A.y);
      const strain = Math.abs(d - b.rest) / b.rest;
      b.stress = clamp(strain / MAT[b.tipo].quebra, 0, 1.4);
      if (b.stress > maxStress) maxStress = b.stress;
      if (strain > MAT[b.tipo].quebra && step > 30) b.broken = true;
    }
    // restrições das vigas
    for (let it = 0; it < 22; it++) {
      for (const b of B) {
        if (b.broken) continue;
        const A = P.get(b.a), Bp = P.get(b.b);
        let dx = Bp.x - A.x, dy = Bp.y - A.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const strain = (d - b.rest) / b.rest;
        if (MAT[b.tipo].soTracao && strain < 0) continue;
        const diff = (d - b.rest) / d * MAT[b.tipo].rigidez;
        const wa = A.fixo ? 0 : 0.5, wb = Bp.fixo ? 0 : 0.5, tot = wa + wb;
        if (!tot) continue;
        A.x += dx * diff * (wa / tot) * (A.fixo ? 0 : 1) * (Bp.fixo ? 2 : 1) * 0.5 * 2 * 0.5;
        A.y += dy * diff * (wa / tot) * (A.fixo ? 0 : 1) * (Bp.fixo ? 2 : 1) * 0.5 * 2 * 0.5;
        Bp.x -= dx * diff * (wb / tot) * (Bp.fixo ? 0 : 1) * (A.fixo ? 2 : 1) * 0.5 * 2 * 0.5;
        Bp.y -= dy * diff * (wb / tot) * (Bp.fixo ? 0 : 1) * (A.fixo ? 2 : 1) * 0.5 * 2 * 0.5;
      }
    }
    if (step % 3 === 0) {
      frames.push({
        n: [...P.values()].map(p => [p.id, +p.x.toFixed(2), +p.y.toFixed(2)]),
        b: B.map(b => [b.id, b.broken ? 1 : 0, +clamp(b.stress, 0, 1).toFixed(2)]),
        t: [+truck.x.toFixed(2), +truck.y.toFixed(2), +truck.ang.toFixed(2)],
      });
    }
    if (truck.done || truck.fallen) {
      // deixa a cena assentar um pouco
      if (step % 3 === 0 && frames.length && (truck.done || truck.y < 2.4)) {
        for (let k = 0; k < 18; k++) frames.push(frames[frames.length - 1]);
        break;
      }
    }
  }
  return {
    win, frames, maxStress: +clamp(maxStress, 0, 1).toFixed(2),
    broken: B.filter(b => b.broken).length, dist: Math.round(clamp(truck.x + 7, 0, g + 13)),
  };
}
function tick() { /* construção é por ações; teste é instantâneo */ }
function bot() { return null; }
function view(s, p) {
  const L = LEVELS[s.level];
  return {
    phase: s.phase, level: s.level, levelNome: L.nome, gap: L.gap, deckY: DECK_Y,
    budget: L.budget, custo: cost(s), pecas: L.pecas, counts: counts(s),
    mat: MAT, levels: LEVELS.map(l => l.nome), wins: s.wins, msg: s.msg,
    nodes: s.nodes, beams: s.beams, lastTest: s.lastTest, you: p,
  };
}
const over = () => false;
module.exports = {
  title: 'Construtor de Pontes', min: 1, max: 4, create, act, tick, bot, view, over,
  _: { LEVELS, MAT, simulate, buildExample, cost, counts },
};
