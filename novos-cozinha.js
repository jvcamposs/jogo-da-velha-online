'use strict';
// MAISON · Cozinha Caótica: cooperativo 2-4, servidor autoritativo.
// Toque numa estação: o personagem vai até ela e interage ao chegar.
// Fluxo: despensa -> cortar (tábua) / cozinhar (fogão) -> montar o prato na
// bancada -> pegar o prato -> servir no balcão antes da paciência acabar.

const W = 12, H = 8, DUR = 180, SPEED = 4.6;
const COLORS = ['#e0786b', '#58c28a', '#6ba8e0', '#e0c46b'];

// ingrediente: onde prepara ('cut' tábua, 'cook' fogão) e tempos
const ING = {
  alface: { label: 'Alface', icon: '🥬', prep: 'cut', done: 'Alface cortada' },
  tomate: { label: 'Tomate', icon: '🍅', prep: 'cut', done: 'Tomate cortado' },
  queijo: { label: 'Queijo', icon: '🧀', prep: 'cut', done: 'Queijo fatiado' },
  massa:  { label: 'Massa',  icon: '🌾', prep: 'cook', done: 'Massa cozida', doneIcon: '🍝' },
  carne:  { label: 'Carne',  icon: '🥩', prep: 'cook', done: 'Carne frita', doneIcon: '🍖' },
};
const key = (ing, form) => ing + ':' + form;
const preparedKey = ing => key(ing, ING[ing].prep === 'cut' ? 'cortado' : 'cozido');
const ITEMS = {};
for (const [ing, d] of Object.entries(ING)) {
  ITEMS[key(ing, 'cru')] = { label: d.label, icon: d.icon };
  ITEMS[preparedKey(ing)] = { label: d.done, icon: d.doneIcon || d.icon };
  ITEMS[key(ing, 'queimado')] = { label: d.label + ' queimado(a)', icon: '🖤' };
}
ITEMS['prato'] = { label: 'Prato montado', icon: '🍽️' };

const RECIPES = [
  { id: 'salada',    name: 'Salada fresca',     icon: '🥗', items: ['alface', 'tomate'], tier: 0 },
  { id: 'macarrao',  name: 'Macarrão ao sugo',  icon: '🍝', items: ['massa', 'tomate'], tier: 0 },
  { id: 'hamburguer',name: 'Hambúrguer da casa',icon: '🍔', items: ['carne', 'queijo', 'alface'], tier: 1 },
  { id: 'salada2',   name: 'Salada da casa',    icon: '🥗', items: ['alface', 'tomate', 'queijo'], tier: 1 },
  { id: 'macarrao2', name: 'Macarrão completo', icon: '🍝', items: ['massa', 'tomate', 'queijo'], tier: 1 },
  { id: 'banquete',  name: 'Banquete do chef',  icon: '🍽️', items: ['carne', 'massa', 'queijo', 'tomate'], tier: 2 },
].map(r => ({ ...r, needs: r.items.map(preparedKey) }));

// estações: célula (x,y) do móvel e ponto (fx,fy) onde o personagem para
const STATIONS = [
  { id: 'despensa-alface', kind: 'pantry', ing: 'alface', x: 1, y: 0, fx: 1.5, fy: 1.6, label: 'Alface', icon: '🥬' },
  { id: 'despensa-tomate', kind: 'pantry', ing: 'tomate', x: 2, y: 0, fx: 2.5, fy: 1.6, label: 'Tomate', icon: '🍅' },
  { id: 'despensa-queijo', kind: 'pantry', ing: 'queijo', x: 3, y: 0, fx: 3.5, fy: 1.6, label: 'Queijo', icon: '🧀' },
  { id: 'despensa-massa',  kind: 'pantry', ing: 'massa',  x: 4, y: 0, fx: 4.5, fy: 1.6, label: 'Massa', icon: '🌾' },
  { id: 'despensa-carne',  kind: 'pantry', ing: 'carne',  x: 5, y: 0, fx: 5.5, fy: 1.6, label: 'Carne', icon: '🥩' },
  { id: 'servir', kind: 'serve', x: 10, y: 0, fx: 10.5, fy: 1.6, label: 'Servir', icon: '🔔' },
  { id: 'tabua-0', kind: 'board', idx: 0, x: 0, y: 2, fx: 1.4, fy: 2.5, label: 'Tábua', icon: '🔪' },
  { id: 'tabua-1', kind: 'board', idx: 1, x: 0, y: 4, fx: 1.4, fy: 4.5, label: 'Tábua', icon: '🔪' },
  { id: 'fogao-0', kind: 'stove', idx: 0, x: 11, y: 2, fx: 10.6, fy: 2.5, label: 'Fogão', icon: '🍳' },
  { id: 'fogao-1', kind: 'stove', idx: 1, x: 11, y: 4, fx: 10.6, fy: 4.5, label: 'Fogão', icon: '🍳' },
  { id: 'bancada-0', kind: 'counter', idx: 0, x: 4, y: 7, fx: 4.5, fy: 6.4, label: 'Montagem', icon: '🍽️' },
  { id: 'bancada-1', kind: 'counter', idx: 1, x: 7, y: 7, fx: 7.5, fy: 6.4, label: 'Montagem', icon: '🍽️' },
  { id: 'lixeira', kind: 'trash', x: 10, y: 7, fx: 10.5, fy: 6.4, label: 'Lixeira', icon: '🗑️' },
];
const byId = Object.fromEntries(STATIONS.map(s => [s.id, s]));
const CUT_TIME = 2.6, COOK_TIME = 4.6, BURN_TIME = 7;

function create(players) {
  const st = {
    t: 0, dur: DUR, score: 0, combo: 0, bestCombo: 0, served: 0, expired: 0,
    hearts: 4, over: false, stars: 0, orderSeq: 0, nextOrderIn: 6,
    players: players.map((p, i) => ({
      name: p.name, bot: !!p.bot, color: COLORS[i % COLORS.length],
      x: 3.5 + i * 1.8, y: 3.8, tx: 3.5 + i * 1.8, ty: 3.8,
      target: null, pending: null, carry: null, note: '', noteId: 0,
    })),
    boards: [{ item: null }, { item: null }],
    stoves: [{ item: null }, { item: null }],
    counters: [{ plate: null }, { plate: null }],
    orders: [],
    msg: '', msgId: 0,
  };
  spawnOrder(st); spawnOrder(st);
  return st;
}

function tier(st) { return st.t < 45 ? 0 : st.t < 105 ? 1 : 2; }
function spawnOrder(st) {
  if (st.orders.length >= 4) return;
  const pool = RECIPES.filter(r => r.tier <= tier(st));
  // receitas do tier atual pesam mais conforme o caos aumenta
  const bag = [];
  for (const r of pool) { bag.push(r); if (r.tier === tier(st)) bag.push(r, r); }
  const r = bag[Math.floor(Math.random() * bag.length)];
  const patience = Math.round(66 - Math.min(20, st.t / 8) + r.needs.length * 5);
  st.orders.push({
    id: ++st.orderSeq, recipe: r.id, name: r.name, icon: r.icon,
    needs: r.needs.slice(), patience, maxPatience: patience,
  });
}

function note(st, p, text) { const pl = st.players[p]; pl.note = text; pl.noteId++; }
function announce(st, text) { st.msg = text; st.msgId++; }
const isPrepared = c => c && c.form !== 'cru' && c.form !== 'queimado' && !c.plate;
const carryKey = c => (c && !c.plate ? key(c.ing, c.form) : null);
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

function interact(st, p, s) {
  const pl = st.players[p], c = pl.carry;
  if (s.kind === 'pantry') {
    if (c) return note(st, p, 'Mãos ocupadas! Use ou descarte o que está carregando.');
    pl.carry = { ing: s.ing, form: 'cru' };
    return;
  }
  if (s.kind === 'board' || s.kind === 'stove') {
    const slot = (s.kind === 'board' ? st.boards : st.stoves)[s.idx];
    const wantPrep = s.kind === 'board' ? 'cut' : 'cook';
    if (!c) {
      if (!slot.item) return note(st, p, s.kind === 'board' ? 'A tábua está vazia.' : 'O fogão está livre.');
      if (slot.item.prog < 1) return note(st, p, s.kind === 'board' ? 'Ainda cortando…' : 'Ainda cozinhando…');
      pl.carry = { ing: slot.item.ing, form: slot.item.burnt ? 'queimado' : (wantPrep === 'cut' ? 'cortado' : 'cozido') };
      slot.item = null;
      return;
    }
    if (c.plate || c.form !== 'cru') return note(st, p, 'Isso não vai ' + (s.kind === 'board' ? 'na tábua.' : 'no fogão.'));
    if (ING[c.ing].prep !== wantPrep) return note(st, p, ING[c.ing].label + (wantPrep === 'cut' ? ' não se corta; vai ao fogão.' : ' não se cozinha; vai à tábua.'));
    if (slot.item) return note(st, p, (s.kind === 'board' ? 'Tábua' : 'Fogão') + ' ocupado(a). Tente o outro.');
    slot.item = { ing: c.ing, prog: 0, burn: 0, burnt: false };
    pl.carry = null;
    return;
  }
  if (s.kind === 'counter') {
    const slot = st.counters[s.idx];
    if (!c) {
      if (!slot.plate || !slot.plate.length) return note(st, p, 'Bancada vazia: traga ingredientes preparados.');
      pl.carry = { plate: slot.plate.slice() };
      slot.plate = null;
      return;
    }
    if (c.plate) {
      if (slot.plate) return note(st, p, 'Esta bancada já tem um prato.');
      slot.plate = c.plate.slice(); pl.carry = null;
      return;
    }
    if (!isPrepared(c)) return note(st, p, c.form === 'queimado' ? 'Isso queimou! Jogue na lixeira.' : 'Prepare antes: corte na tábua ou cozinhe no fogão.');
    const k = carryKey(c);
    if (!slot.plate) slot.plate = [];
    if (slot.plate.includes(k)) return note(st, p, 'O prato já tem ' + ITEMS[k].label.toLowerCase() + '.');
    if (slot.plate.length >= 4) return note(st, p, 'O prato está cheio.');
    slot.plate.push(k); pl.carry = null;
    return;
  }
  if (s.kind === 'serve') {
    if (!c || !c.plate) return note(st, p, 'Monte o prato na bancada e traga para servir.');
    const i = st.orders.findIndex(o => sameSet(o.needs, c.plate));
    if (i < 0) return note(st, p, 'Nenhum pedido confere com esse prato. Confira a receita!');
    const o = st.orders.splice(i, 1)[0];
    const pts = 60 + Math.round(50 * Math.max(0, o.patience / o.maxPatience)) + Math.min(50, st.combo * 10);
    st.score += pts; st.served++; st.combo++; st.bestCombo = Math.max(st.bestCombo, st.combo);
    pl.carry = null;
    announce(st, o.icon + ' ' + o.name + ' servido! +' + pts + ' pontos' + (st.combo > 1 ? ' (combo x' + st.combo + ')' : ''));
    return;
  }
  if (s.kind === 'trash') {
    if (!c) return note(st, p, 'Nada para descartar.');
    pl.carry = null;
    note(st, p, 'Descartado.');
  }
}

function act(st, p, action, args) {
  if (st.over) throw Error('A partida terminou');
  const pl = st.players[p];
  if (!pl) throw Error('Jogador inválido');
  args = args || [];
  if (action === 'go') {
    const s = byId[args[0]];
    if (!s) throw Error('Estação desconhecida');
    // pequeno deslocamento por jogador para não empilharem no mesmo ponto
    const off = (p - (st.players.length - 1) / 2) * 0.34;
    pl.tx = Math.min(W - 0.4, Math.max(0.4, s.fx + (s.kind === 'board' || s.kind === 'stove' ? 0 : off)));
    pl.ty = Math.min(H - 0.4, Math.max(0.4, s.fy + (s.kind === 'board' || s.kind === 'stove' ? off : 0)));
    pl.target = s.id; pl.pending = s.id;
    return;
  }
  if (action === 'move' || action === 'nudge') {
    let x = Number(args[0]), y = Number(args[1]);
    if (!isFinite(x) || !isFinite(y)) throw Error('Destino inválido');
    if (action === 'nudge') { x = pl.x + Math.max(-1, Math.min(1, x)) * 1.6; y = pl.y + Math.max(-1, Math.min(1, y)) * 1.6; }
    pl.tx = Math.min(W - 0.4, Math.max(0.4, x));
    pl.ty = Math.min(H - 0.4, Math.max(0.4, y));
    pl.target = null; pl.pending = null;
    return;
  }
  if (action === 'interact') {
    let best = null, bd = 1.9;
    for (const s of STATIONS) {
      const d = Math.hypot(pl.x - s.fx, pl.y - s.fy);
      if (d < bd) { bd = d; best = s; }
    }
    if (!best) throw Error('Chegue perto de uma estação para interagir');
    interact(st, p, best);
    return;
  }
  throw Error('Ação desconhecida');
}

function finish(st) {
  st.over = true;
  const n = st.players.length;
  const metas = [260 * n, 430 * n, 600 * n];
  st.stars = st.score >= metas[2] ? 3 : st.score >= metas[1] ? 2 : st.score >= metas[0] ? 1 : 0;
  st.metas = metas;
}

function tick(st, dt) {
  if (st.over) return;
  st.t += dt;
  // movimento + interação ao chegar
  st.players.forEach((pl, i) => {
    const dx = pl.tx - pl.x, dy = pl.ty - pl.y, d = Math.hypot(dx, dy);
    if (d > 0.02) {
      const step = Math.min(d, SPEED * dt);
      pl.x += dx / d * step; pl.y += dy / d * step;
    }
    if (Math.hypot(pl.tx - pl.x, pl.ty - pl.y) <= 0.05 && pl.pending) {
      const s = byId[pl.pending]; pl.pending = null; pl.target = null;
      if (s) interact(st, i, s);
    }
  });
  // preparo
  for (const b of st.boards) if (b.item && b.item.prog < 1) b.item.prog = Math.min(1, b.item.prog + dt / CUT_TIME);
  for (const f of st.stoves) if (f.item) {
    if (f.item.prog < 1) f.item.prog = Math.min(1, f.item.prog + dt / COOK_TIME);
    else if (!f.item.burnt) { f.item.burn += dt; if (f.item.burn >= BURN_TIME) { f.item.burnt = true; announce(st, '🔥 Algo queimou no fogão!'); } }
  }
  // pedidos: paciência e chegada (caos progressivo)
  for (let i = st.orders.length - 1; i >= 0; i--) {
    const o = st.orders[i];
    o.patience -= dt;
    if (o.patience <= 0) {
      st.orders.splice(i, 1);
      st.expired++; st.combo = 0; st.hearts--;
      st.score = Math.max(0, st.score - 30);
      announce(st, '💔 O cliente do ' + o.name.toLowerCase() + ' foi embora! −30 pontos');
    }
  }
  st.nextOrderIn -= dt;
  if (st.nextOrderIn <= 0) {
    spawnOrder(st);
    const base = Math.max(7, 15 - st.t * 0.05);
    st.nextOrderIn = base / (0.75 + 0.18 * st.players.length);
  }
  if (st.t >= st.dur || st.hearts <= 0) finish(st);
}

// ---------- bots ajudantes (decisão pura, sem mutar o estado) ----------
function bot(st, p) {
  if (st.over) return null;
  const pl = st.players[p];
  if (pl.pending) return null; // já a caminho de uma estação
  const go = id => ['go', [id]];
  const othersTarget = id => st.players.some((q, i) => i !== p && q.pending === id);
  const orders = st.orders.slice().sort((a, b) => a.patience - b.patience);
  const c = pl.carry;

  if (c) {
    if (c.plate) {
      if (orders.some(o => sameSet(o.needs, c.plate))) return go('servir');
      if (orders.some(o => c.plate.every(k => o.needs.includes(k)))) {
        const free = st.counters.findIndex(s => !s.plate);
        return free >= 0 && !othersTarget('bancada-' + free) ? go('bancada-' + free) : null;
      }
      return go('lixeira'); // prato que não serve para nenhum pedido
    }
    if (c.form === 'queimado') return go('lixeira');
    if (c.form === 'cru') {
      const kind = ING[c.ing].prep === 'cut' ? 'board' : 'stove';
      const slots = kind === 'board' ? st.boards : st.stoves;
      const prefix = kind === 'board' ? 'tabua-' : 'fogao-';
      const free = slots.findIndex((s, i) => !s.item && !othersTarget(prefix + i));
      if (free >= 0) return go(prefix + free);
      const anyFree = slots.findIndex(s => !s.item);
      if (anyFree >= 0) return go(prefix + anyFree);
      // estações cheias de item pronto e ninguém de mãos vazias para retirar:
      // descarta o cru para liberar as mãos e destravar a cozinha
      if (slots.every(s => s.item && s.item.prog >= 1) &&
          !st.players.some((q, i) => i !== p && q.bot && !q.carry)) return go('lixeira');
      return null; // espera liberar
    }
    // ingrediente preparado: deposita num prato que precise dele
    const k = carryKey(c);
    let idx = st.counters.findIndex(s => s.plate && !s.plate.includes(k) &&
      orders.some(o => o.needs.includes(k) && s.plate.every(x => o.needs.includes(x))));
    if (idx < 0 && orders.some(o => o.needs.includes(k)))
      idx = st.counters.findIndex(s => !s.plate);
    if (idx >= 0) return go('bancada-' + idx);
    // ninguém precisa agora: guarda numa bancada livre ou descarta o excesso
    idx = st.counters.findIndex(s => !s.plate);
    const alreadyPlated = st.counters.some(s => s.plate && s.plate.includes(k));
    if (idx >= 0 && !alreadyPlated) return go('bancada-' + idx);
    return go('lixeira');
  }

  // mãos vazias
  // 1) prato completo esperando na bancada
  for (let i = 0; i < st.counters.length; i++) {
    const plate = st.counters[i].plate;
    if (plate && plate.length && orders.some(o => sameSet(o.needs, plate)) && !othersTarget('bancada-' + i))
      return go('bancada-' + i);
  }
  // oferta já a caminho (pratos, mãos dos outros, preparo, idas à despensa)
  const supply = {};
  const add = k => { supply[k] = (supply[k] || 0) + 1; };
  for (const s of st.counters) if (s.plate) s.plate.forEach(add);
  st.players.forEach((q, i) => {
    if (i === p) return;
    if (q.carry && !q.carry.plate && q.carry.form !== 'queimado') add(preparedKey(q.carry.ing));
    if (q.carry && q.carry.plate) q.carry.plate.forEach(add);
    const t = q.pending && byId[q.pending];
    if (t && t.kind === 'pantry' && !q.carry) add(preparedKey(t.ing));
  });
  for (const b of st.boards) if (b.item) add(preparedKey(b.item.ing));
  for (const f of st.stoves) if (f.item && !f.item.burnt) add(preparedKey(f.item.ing));

  // 2) item pronto (ou queimado, para liberar) numa estação
  const ready = [];
  st.boards.forEach((b, i) => { if (b.item && b.item.prog >= 1) ready.push({ id: 'tabua-' + i, k: preparedKey(b.item.ing), burnt: false }); });
  st.stoves.forEach((f, i) => { if (f.item && f.item.prog >= 1) ready.push({ id: 'fogao-' + i, k: preparedKey(f.item.ing), burnt: !!f.item.burnt }); });
  const demand = {};
  orders.slice(0, 3).forEach(o => o.needs.forEach(k => { demand[k] = (demand[k] || 0) + 1; }));
  const plated = {};
  for (const s of st.counters) if (s.plate) s.plate.forEach(k => { plated[k] = (plated[k] || 0) + 1; });
  for (const r of ready) {
    if (othersTarget(r.id)) continue;
    // retira item pronto que algum pedido usa (libera a estação) ou queimado
    if (r.burnt || ((demand[r.k] || 0) > (plated[r.k] || 0))) return go(r.id);
  }
  // 3) buscar ingrediente que falta para os pedidos mais urgentes
  for (const o of orders.slice(0, 3)) {
    for (const k of o.needs) {
      if ((supply[k] || 0) < (demand[k] || 0)) {
        supply[k] = (supply[k] || 0) + 1;
        return go('despensa-' + k.split(':')[0]);
      }
    }
  }
  // 4) limpar estação com item pronto sem uso / prato inútil na bancada
  for (const r of ready) if (!othersTarget(r.id)) return go(r.id);
  for (let i = 0; i < st.counters.length; i++) {
    const plate = st.counters[i].plate;
    if (plate && plate.length && !orders.some(o => plate.every(k => o.needs.includes(k))) && !othersTarget('bancada-' + i))
      return go('bancada-' + i); // pega para descartar
  }
  return null;
}

function view(st, p) {
  const slotView = s => s.item ? {
    ing: s.item.ing, icon: ITEMS[key(s.item.ing, s.item.burnt ? 'queimado' : 'cru')].icon,
    label: ING[s.item.ing].label, prog: Math.round(s.item.prog * 100) / 100,
    ready: s.item.prog >= 1, burnt: !!s.item.burnt,
    burnFrac: s.item.prog >= 1 && !s.item.burnt ? Math.round(s.item.burn / BURN_TIME * 100) / 100 : 0,
  } : null;
  return {
    t: Math.round(st.t * 10) / 10, dur: st.dur,
    timeLeft: Math.max(0, Math.ceil(st.dur - st.t)),
    score: st.score, combo: st.combo, bestCombo: st.bestCombo,
    served: st.served, expired: st.expired, hearts: st.hearts,
    over: st.over, stars: st.stars, metas: st.metas || null,
    msg: st.msg, msgId: st.msgId, you: p,
    grid: { w: W, h: H },
    items: ITEMS,
    stations: STATIONS.map(s => {
      const v = { id: s.id, kind: s.kind, x: s.x, y: s.y, fx: s.fx, fy: s.fy, label: s.label, icon: s.icon };
      if (s.kind === 'board') v.slot = slotView(st.boards[s.idx]);
      if (s.kind === 'stove') v.slot = slotView(st.stoves[s.idx]);
      if (s.kind === 'counter') v.plate = st.counters[s.idx].plate ? st.counters[s.idx].plate.slice() : null;
      return v;
    }),
    orders: st.orders.map(o => ({
      id: o.id, name: o.name, icon: o.icon, needs: o.needs.slice(),
      patience: Math.max(0, Math.ceil(o.patience)),
      patienceFrac: Math.round(Math.max(0, o.patience / o.maxPatience) * 100) / 100,
    })),
    players: st.players.map((pl, i) => ({
      id: i, name: pl.name, bot: pl.bot, color: pl.color,
      x: Math.round(pl.x * 100) / 100, y: Math.round(pl.y * 100) / 100,
      tx: pl.tx, ty: pl.ty, target: pl.target,
      carry: pl.carry ? (pl.carry.plate ? { plate: pl.carry.plate.slice() } : { ing: pl.carry.ing, form: pl.carry.form, k: carryKey(pl.carry) }) : null,
      note: i === p ? pl.note : '', noteId: pl.noteId,
    })),
  };
}

module.exports = {
  title: 'Cozinha Caótica', min: 2, max: 4,
  create, act, tick, bot, view,
  over: st => !!st.over,
};
