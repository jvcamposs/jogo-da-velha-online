'use strict';
// MAISON · Fuga do Museu: coop 1-4 (solo com bots parceiros). Servidor
// autoritativo: movimento, guardas com cone de visão, lasers, alarme,
// roubo das 5 relíquias e fuga pela saída antes do tempo acabar.

const W = 26, H = 17, TIME = 210;
const EXIT = { x: 23.2, y: 1.2, w: 2.6, h: 2.2 };
const SPAWNS = [[2, 14.5], [3.4, 15.2], [1.2, 13.2], [4.6, 14.2]];

// Obstáculos [x,y,w,h,tipo] — vitrines, estátuas, pedestal central, plantas
const OBST = [
  [11.7, 7.2, 2.6, 2.6, 'pedestal'],
  [4.2, 3.2, 3.0, 1.7, 'vitrine'], [8.6, 2.2, 3.0, 1.7, 'vitrine'],
  [17.4, 3.4, 2.8, 1.7, 'vitrine'], [21.6, 6.4, 2.8, 1.7, 'vitrine'],
  [3.0, 8.6, 2.8, 1.7, 'vitrine'], [19.6, 11.6, 3.0, 1.8, 'vitrine'],
  [6.4, 12.6, 3.0, 1.7, 'vitrine'], [13.8, 13.4, 3.0, 1.7, 'vitrine'],
  [6.2, 6.0, 1.3, 1.3, 'estatua'], [9.2, 10.6, 1.3, 1.3, 'estatua'],
  [16.8, 8.2, 1.3, 1.3, 'estatua'], [21.2, 13.6, 1.3, 1.3, 'estatua'],
  [1.2, 5.6, 1.2, 1.2, 'planta'], [23.8, 10.2, 1.2, 1.2, 'planta'],
  [12.2, 15.2, 1.2, 1.2, 'planta'],
];
const RELICS = [
  { x: 13, y: 6.2, nome: 'Diamante Azul', emoji: '💎' },
  { x: 5.7, y: 5.6, nome: 'Máscara Dourada', emoji: '🎭' },
  { x: 18.8, y: 5.8, nome: 'Coroa Real', emoji: '👑' },
  { x: 21.1, y: 10.6, nome: 'Esfinge de Ouro', emoji: '🗿' },
  { x: 7.9, y: 11.3, nome: 'Busto de Mármore', emoji: '🏺' },
];
// Lasers [x1,y1,x2,y2] protegendo o pedestal e corredores
const LASERS = [
  [9.6, 6.4, 16.4, 6.4], [9.6, 10.6, 16.4, 10.6],
  [9.6, 6.4, 9.6, 10.6], [16.4, 6.4, 16.4, 10.6],
  [3.2, 7.6, 10.2, 7.6], [15.8, 12.2, 22.8, 12.2],
];
const PATROLS = [
  [[20, 2.6], [20, 9], [14.5, 9], [14.5, 2.6]],
  [[5, 15.4], [11, 15.4], [11, 11.8], [5, 11.8]],
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function collide(p, r) {
  p.x = clamp(p.x, 0.6, W - 0.6); p.y = clamp(p.y, 0.6, H - 0.6);
  for (const [x, y, w, h] of OBST) {
    const cx = clamp(p.x, x, x + w), cy = clamp(p.y, y, y + h);
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
    if (d < r) {
      if (d < 1e-4) { p.y = y - r; continue; }
      p.x = cx + dx / d * r; p.y = cy + dy / d * r;
    }
  }
}
function segRect(x1, y1, x2, y2, rx, ry, rw, rh) {
  // amostragem fina: suficiente p/ linha de visão
  const n = 24;
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    if (x > rx && x < rx + rw && y > ry && y < ry + rh) return true;
  }
  return false;
}
const losBlocked = (a, b) => OBST.some(([x, y, w, h, t]) => t !== 'planta' && segRect(a.x, a.y, b.x, b.y, x, y, w, h));
function segCross(p, q, a, b) {
  const d = (q.x - p.x) * (b[1] - a[1]) - (q.y - p.y) * (b[0] - a[0]);
  if (!d) return false;
  const t = ((a[0] - p.x) * (b[1] - a[1]) - (a[1] - p.y) * (b[0] - a[0])) / d;
  const u = ((a[0] - p.x) * (q.y - p.y) - (a[1] - p.y) * (q.x - p.x)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}
// BFS em grade p/ bots (e perseguição dos guardas)
function pathTo(from, to) {
  const cell = 0.65, gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
  const key = (x, y) => x + ',' + y;
  const blocked = (gx, gy) => {
    const x = gx * cell + cell / 2, y = gy * cell + cell / 2;
    return OBST.some(([ox, oy, ow, oh]) => x > ox - 0.35 && x < ox + ow + 0.35 && y > oy - 0.35 && y < oy + oh + 0.35);
  };
  const s = [clamp(Math.floor(from.x / cell), 0, gw - 1), clamp(Math.floor(from.y / cell), 0, gh - 1)];
  const t = [clamp(Math.floor(to.x / cell), 0, gw - 1), clamp(Math.floor(to.y / cell), 0, gh - 1)];
  const prev = new Map([[key(...s), null]]), q = [s];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === t[0] && y === t[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh || prev.has(key(nx, ny))) continue;
      if (blocked(nx, ny) && !(nx === t[0] && ny === t[1])) continue;
      prev.set(key(nx, ny), [x, y]); q.push([nx, ny]);
    }
  }
  if (!prev.has(key(...t))) return null;
  const pts = []; let cur = t;
  while (cur) { pts.push({ x: cur[0] * cell + cell / 2, y: cur[1] * cell + cell / 2 }); cur = prev.get(key(...cur)); }
  pts.reverse(); pts.push({ x: to.x, y: to.y });
  return pts.slice(1);
}

function create(players) {
  return {
    phase: 'play', time: TIME, alert: 0, alarm: 0, msg: 'Roube as 5 relíquias e fuja pela saída!',
    relics: RELICS.map(r => ({ ...r, taken: false, prog: 0 })),
    thieves: players.map((p, i) => ({
      id: i, name: p.name, bot: !!p.bot, x: SPAWNS[i][0], y: SPAWNS[i][1],
      dx: 0, dy: 0, run: false, crouch: false, interact: false,
      caught: 0, escaped: false, seen: 0, path: null, pathAt: 0, target: -1,
    })),
    guards: PATROLS.map((wp, i) => ({
      x: wp[0][0], y: wp[0][1], ang: 0, wp, wi: 1, mode: 'patrol', tx: wp[1][0], ty: wp[1][1],
      wait: 0, path: null, pathAt: 0, id: i,
    })),
    log: [],
  };
}
const stolen = s => s.relics.filter(r => r.taken).length;
function say(s, m) { s.msg = m; s.log.unshift(m); s.log = s.log.slice(0, 6); }

function act(s, p, action, args) {
  const t = s.thieves[p]; if (!t) throw Error('Jogador inválido');
  if (action === 'input') {
    let [dx, dy, run, crouch, interact] = args;
    dx = clamp(Number(dx) || 0, -1, 1); dy = clamp(Number(dy) || 0, -1, 1);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    t.dx = dx; t.dy = dy; t.run = !!run; t.crouch = !!crouch; t.interact = !!interact;
    return;
  }
  throw Error('Ação inválida');
}

function moveThief(s, t, dt) {
  if (t.caught > 0 || t.escaped) return;
  const sp = t.crouch ? 1.9 : t.run ? 4.7 : 3.3;
  const prev = { x: t.x, y: t.y };
  t.x += t.dx * sp * dt; t.y += t.dy * sp * dt;
  collide(t, 0.34);
  // lasers: cruzar dispara alarme (agachado passa por baixo devagar)
  if (!(t.crouch && Math.hypot(t.dx, t.dy) < 0.6)) {
    for (const L of LASERS) {
      if (segCross(prev, t, [L[0], L[1]], [L[2], L[3]]) && s.alarm <= 0) {
        s.alarm = 12; s.alert = Math.min(100, s.alert + 45);
        say(s, '🚨 Laser acionado! Os guardas estão vindo!');
        for (const g of s.guards) { g.mode = 'hunt'; g.tx = t.x; g.ty = t.y; g.path = null; }
      }
    }
  }
  // roubar: segurar interagir perto da relíquia
  for (const r of s.relics) {
    if (r.taken) continue;
    if (dist(t, r) < 1.25 && t.interact) {
      r.prog += dt / 1.4;
      if (r.prog >= 1) {
        r.taken = true; s.alert = Math.min(100, s.alert + 12);
        say(s, `${r.emoji} ${t.name} roubou: ${r.nome}! (${stolen(s)}/5)`);
        if (stolen(s) === 5) say(s, '💎 Todas as relíquias! Fujam pela SAÍDA!');
      }
    }
  }
  // fuga
  if (stolen(s) === 5 && t.x > EXIT.x && t.x < EXIT.x + EXIT.w && t.y > EXIT.y - 0.4 && t.y < EXIT.y + EXIT.h) {
    t.escaped = true; say(s, `🏃 ${t.name} escapou!`);
  }
}

function guardSee(s, g, t) {
  if (t.caught > 0 || t.escaped) return 0;
  const d = dist(g, t);
  const range = t.crouch ? 4.6 : 6.4;
  if (d > range) return 0;
  const ang = Math.atan2(t.y - g.y, t.x - g.x);
  let da = Math.abs(ang - g.ang); while (da > Math.PI) da = Math.abs(da - 2 * Math.PI);
  if (da > 0.62 && d > 1.1) return 0;
  if (losBlocked(g, t)) return 0;
  return (1 - d / range) * (t.crouch ? 0.45 : t.run ? 1.5 : 1);
}

function moveGuard(s, g, dt) {
  // percepção
  let best = null, bestV = 0;
  for (const t of s.thieves) {
    const v = guardSee(s, g, t);
    t.seen = v > 0 ? Math.min(1, t.seen + dt * v * 1.6) : Math.max(0, t.seen - dt * 0.5);
    if (v > bestV) { bestV = v; best = t; }
    if (t.seen >= 1 && g.mode !== 'chase') {
      g.mode = 'chase'; g.target = t.id; s.alarm = Math.max(s.alarm, 8);
      s.alert = Math.min(100, s.alert + 30); say(s, `👁️ Guarda avistou ${t.name}!`);
    }
    // barulho de correr
    if (t.run && Math.hypot(t.dx, t.dy) > 0.3 && dist(g, t) < 4.2 && g.mode === 'patrol') {
      g.mode = 'hunt'; g.tx = t.x; g.ty = t.y; g.path = null;
    }
  }
  let dest = null, sp = 1.7;
  if (g.mode === 'chase') {
    const t = s.thieves[g.target];
    if (!t || t.caught > 0 || t.escaped) { g.mode = 'patrol'; }
    else {
      dest = t; sp = 3.55;
      if (dist(g, t) < 0.75) {
        t.caught = 6; t.seen = 0; t.dx = t.dy = 0;
        s.time = Math.max(0, s.time - 10);
        say(s, `🚔 ${t.name} foi pego! -10s e volta pra entrada.`);
        g.mode = 'patrol'; g.path = null;
      }
      if (guardSee(s, g, t) === 0) { g.loseT = (g.loseT || 0) + dt; if (g.loseT > 3.5) { g.mode = 'hunt'; g.tx = t.x; g.ty = t.y; g.path = null; g.loseT = 0; } }
      else g.loseT = 0;
    }
  }
  if (g.mode === 'hunt') { dest = { x: g.tx, y: g.ty }; sp = 2.7; if (dist(g, dest) < 0.6) { g.mode = 'patrol'; g.path = null; } }
  if (g.mode === 'patrol') {
    const wp = g.wp[g.wi]; dest = { x: wp[0], y: wp[1] };
    if (dist(g, dest) < 0.5) { g.wi = (g.wi + 1) % g.wp.length; g.path = null; return; }
  }
  if (!dest) return;
  // segue caminho BFS (recalcula de tempos em tempos)
  g.pathAt -= dt;
  if (!g.path || !g.path.length || g.pathAt <= 0) { g.path = pathTo(g, dest); g.pathAt = g.mode === 'chase' ? 0.8 : 2.5; }
  const nxt = g.path && g.path[0] ? g.path[0] : dest;
  const dx = nxt.x - g.x, dy = nxt.y - g.y, d = Math.hypot(dx, dy);
  if (d < 0.25) { if (g.path) g.path.shift(); return; }
  const want = Math.atan2(dy, dx);
  let da = want - g.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  g.ang += clamp(da, -3.2 * dt, 3.2 * dt);
  g.x += Math.cos(g.ang) * Math.min(sp * dt, d) * (Math.abs(da) < 1.2 ? 1 : 0.35);
  g.y += Math.sin(g.ang) * Math.min(sp * dt, d) * (Math.abs(da) < 1.2 ? 1 : 0.35);
  collide(g, 0.36);
}

function tick(s, dt) {
  if (s.phase !== 'play') return;
  // substeps p/ movimento suave mesmo com tick de 200ms
  const steps = 4, h = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.time -= h;
    if (s.alarm > 0) s.alarm -= h;
    for (const t of s.thieves) {
      if (t.caught > 0) { t.caught -= h; if (t.caught <= 0) { t.x = SPAWNS[t.id][0]; t.y = SPAWNS[t.id][1]; } }
      else moveThief(s, t, h);
    }
    for (const g of s.guards) moveGuard(s, g, h);
    if (s.thieves.every(t => t.escaped)) { s.phase = 'win'; say(s, '🏆 Fuga perfeita! Todas as relíquias roubadas!'); return; }
    if (s.time <= 0) { s.time = 0; s.phase = 'lose'; say(s, '⏰ O museu abriu! Vocês foram pegos.'); return; }
  }
  s.alert = Math.max(0, s.alert - dt * 1.2);
}

// Bot parceiro: vai à relíquia livre mais próxima (evita cone se der), rouba, foge
function bot(s, p) {
  const t = s.thieves[p];
  if (!t || s.phase !== 'play' || t.caught > 0 || t.escaped) return null;
  let dest, interact = false;
  const free = s.relics.filter(r => !r.taken);
  if (!free.length) dest = { x: EXIT.x + 1.2, y: EXIT.y + 1 };
  else {
    free.sort((a, b) => dist(t, a) - dist(t, b));
    // não disputa a mesma relíquia que outro bot
    const mine = free.find(r => !s.thieves.some(o => o.bot && o.id !== p && o.target === s.relics.indexOf(r))) || free[0];
    t.target = s.relics.indexOf(mine);
    dest = mine; interact = dist(t, mine) < 1.2;
  }
  if (interact) return ['input', [0, 0, false, true, true]];
  t.pathAt -= 0.7;
  if (!t.path || !t.path.length || t.pathAt <= 0) { t.path = pathTo(t, dest); t.pathAt = 2; }
  const nxt = t.path && t.path[0] ? t.path[0] : dest;
  if (Math.hypot(nxt.x - t.x, nxt.y - t.y) < 0.3 && t.path) t.path.shift();
  // destravamento: se não progrediu, recalcula e desvia de lado
  if (t.lastPos && Math.hypot(t.x - t.lastPos[0], t.y - t.lastPos[1]) < 0.12) {
    t.stuck = (t.stuck || 0) + 1;
    if (t.stuck >= 2) { t.path = null; t.pathAt = 0; t.stuck = 0;
      const a = Math.atan2(dest.y - t.y, dest.x - t.x) + Math.PI / 2;
      return ['input', [Math.cos(a), Math.sin(a), false, false, false]]; }
  } else t.stuck = 0;
  t.lastPos = [t.x, t.y];
  const dx = nxt.x - t.x, dy = nxt.y - t.y, d = Math.hypot(dx, dy) || 1;
  // agacha se guarda olhando pra perto; corre se perseguido
  const danger = s.guards.some(g => dist(g, t) < 4.5);
  const chased = s.guards.some(g => g.mode === 'chase' && g.target === p);
  return ['input', [dx / d, dy / d, chased, danger && !chased, false]];
}

function view(s, p) {
  return {
    phase: s.phase, time: Math.max(0, Math.ceil(s.time)), alert: Math.round(s.alert),
    alarm: s.alarm > 0, msg: s.msg, log: s.log, stolen: stolen(s), total: 5,
    w: W, h: H, exit: EXIT, obst: OBST, lasers: LASERS,
    relics: s.relics.map(r => ({ x: r.x, y: r.y, nome: r.nome, emoji: r.emoji, taken: r.taken, prog: +r.prog.toFixed(2) })),
    thieves: s.thieves.map(t => ({
      id: t.id, name: t.name, bot: t.bot, x: +t.x.toFixed(2), y: +t.y.toFixed(2),
      crouch: t.crouch, run: t.run, caught: Math.ceil(Math.max(0, t.caught)),
      escaped: t.escaped, seen: +t.seen.toFixed(2), moving: Math.hypot(t.dx, t.dy) > 0.1,
      dir: Math.atan2(t.dy, t.dx),
    })),
    guards: s.guards.map(g => ({ x: +g.x.toFixed(2), y: +g.y.toFixed(2), ang: +g.ang.toFixed(2), mode: g.mode })),
    you: p,
  };
}
const over = s => s.phase !== 'play';
module.exports = { title: 'Fuga do Museu', min: 1, max: 4, create, act, tick, bot, view, over, _: { pathTo, OBST, LASERS, RELICS } };
