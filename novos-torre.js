'use strict';
// MAISON · Defesa da Torre: cada jogador defende o próprio mapa, em paralelo,
// com ondas sincronizadas (começam juntas quando todos estão prontos ou o
// tempo de preparo acaba). Servidor autoritativo: economia, tiros e dano aqui;
// o cliente só manda intenções (build/upgrade/sell/wave).

const W = 12, H = 8, TOTAL_WAVES = 12;
const START_COINS = 240, START_LIVES = 20;

// Caminho em S: entra pela esquerda na linha 1, desce, volta pela linha 3,
// desce de novo e sai pela linha 5 até a base.
const PATH_CELLS_WP = [[0, 1], [9, 1], [9, 3], [2, 3], [2, 5], [11, 5]];
const PATH = [];
for (let i = 0; i < PATH_CELLS_WP.length - 1; i++) {
  let [x, y] = PATH_CELLS_WP[i]; const [tx, ty] = PATH_CELLS_WP[i + 1];
  const dx = Math.sign(tx - x), dy = Math.sign(ty - y);
  while (x !== tx || y !== ty) { PATH.push([x, y]); x += dx; y += dy; }
}
PATH.push(PATH_CELLS_WP[PATH_CELLS_WP.length - 1].slice());
const PATH_SET = new Set(PATH.map(([x, y]) => x + ',' + y));
const BLOCKED = [[4, 0], [0, 6], [11, 2], [7, 7]];
const BLOCKED_SET = new Set(BLOCKED.map(([x, y]) => x + ',' + y));
const BASE_CELL = [11, 5], ENTRANCE_CELL = [0, 1];

// Polilinha contínua (centros das células) por onde os inimigos andam.
const WAYPOINTS = [[-0.7, 1.5], [9.5, 1.5], [9.5, 3.5], [2.5, 3.5], [2.5, 5.5], [11.9, 5.5]];
const SEGS = []; let PATH_LEN = 0;
for (let i = 0; i < WAYPOINTS.length - 1; i++) {
  const [x1, y1] = WAYPOINTS[i], [x2, y2] = WAYPOINTS[i + 1];
  const len = Math.hypot(x2 - x1, y2 - y1);
  SEGS.push({ x1, y1, x2, y2, len, start: PATH_LEN }); PATH_LEN += len;
}
function posAt(s) {
  if (s <= 0) return [WAYPOINTS[0][0], WAYPOINTS[0][1]];
  for (const g of SEGS) {
    if (s <= g.start + g.len) {
      const t = g.len ? (s - g.start) / g.len : 0;
      return [g.x1 + (g.x2 - g.x1) * t, g.y1 + (g.y2 - g.y1) * t];
    }
  }
  const last = WAYPOINTS[WAYPOINTS.length - 1]; return [last[0], last[1]];
}

const TOWERS = {
  flecha:  { nome: 'Flecha',  emoji: '🏹', custo: 50,  dano: 11, alcance: 2.7, recarga: 0.45, proj: 10,
             desc: 'Rápida e barata. Tiros certeiros em um alvo.' },
  canhao:  { nome: 'Canhão',  emoji: '💣', custo: 110, dano: 34, alcance: 2.5, recarga: 1.35, proj: 6.5, splash: 1.05,
             desc: 'Lento, mas explode causando dano em área.' },
  gelo:    { nome: 'Gelo',    emoji: '❄️', custo: 70,  dano: 4,  alcance: 2.4, recarga: 0.75, proj: 8,
             desc: 'Desacelera os inimigos atingidos.' },
  raio:    { nome: 'Raio',    emoji: '⚡', custo: 130, dano: 17, alcance: 2.8, recarga: 1.0, proj: 0,
             desc: 'Relâmpago que salta entre vários inimigos.' },
  espinhos:{ nome: 'Espinhos',emoji: '🪤', custo: 40,  dano: 13, alcance: 0,   recarga: 0,    proj: 0, armadilha: true,
             desc: 'Armadilha no caminho: fere quem passa por cima.' },
};
const LVL_DMG = [1, 1.7, 2.6];
const upgradeCost = t => t.nivel >= 3 ? null : Math.round(TOWERS[t.tipo].custo * (t.nivel === 1 ? 0.8 : 1.25));
const sellValue = t => Math.floor(t.investido * 0.7);
const towerDmg = t => TOWERS[t.tipo].dano * LVL_DMG[t.nivel - 1];
const towerRange = t => TOWERS[t.tipo].alcance + 0.22 * (t.nivel - 1);

const ENEMIES = {
  normal: { nome: 'Goblin',  emoji: '👺', hp: 1,    vel: 1.15, recompensa: 6,  dano: 1, raio: 0.32, cor: '#7fae4c' },
  rapido: { nome: 'Lobo',    emoji: '🐺', hp: 0.62, vel: 2.05, recompensa: 7,  dano: 1, raio: 0.28, cor: '#c9a24f' },
  tanque: { nome: 'Ogromóvel', emoji: '🦏', hp: 3.4, vel: 0.62, recompensa: 14, dano: 2, raio: 0.42, cor: '#8d7bb8' },
  enxame: { nome: 'Formigão', emoji: '🐜', hp: 0.34, vel: 1.55,  recompensa: 3,  dano: 1, raio: 0.22, cor: '#d97b4f' },
  chefe:  { nome: 'Chefão',  emoji: '👹', hp: 15,   vel: 0.52, recompensa: 90, dano: 5, raio: 0.55, cor: '#c0392b' },
};

function composition(wave) {
  const list = [];
  const n = 7 + wave;
  for (let i = 0; i < n; i++) {
    let tipo = 'normal';
    if (wave >= 3 && i % 7 === 6) tipo = 'tanque';
    else if (wave >= 2 && i % 5 === 4) tipo = 'rapido';
    else if (wave >= 6 && i % 6 === 3) tipo = 'tanque';
    list.push(tipo);
    if (wave >= 4 && i % 4 === 2) { // enxame vem em grupinho
      const extra = Math.min(2 + Math.floor(wave / 3), 5);
      for (let k = 0; k < extra; k++) list.push('enxame');
    }
  }
  if (wave % 4 === 0) { // chefe a cada 4 ondas, com escolta nas finais
    if (wave >= 8) list.push('tanque', 'rapido', 'rapido');
    list.push('chefe');
    if (wave === TOTAL_WAVES) list.push('tanque', 'tanque');
  }
  return list.map(tipo => ({ tipo, gap: tipo === 'enxame' ? 0.38 : tipo === 'chefe' ? 1.6 : 0.85 }));
}
function enemyHp(tipo, wave) {
  const base = (24 + (wave - 1) * 4) * Math.pow(1.27, wave - 1);
  return Math.round(base * ENEMIES[tipo].hp);
}

function newBoard() {
  return {
    moedas: START_COINS, vidas: START_LIVES, pontos: 0, abates: 0, vazaram: 0,
    vivo: true, terminou: false, ondaAlcancada: 0,
    pronto: false, prontoProxima: false, bonusAntecipado: false,
    torres: [], inimigos: [], projeteis: [], efeitos: [],
    fila: [], spawnEm: 0, proximoId: 1,
    msg: 'Construa torres perto das curvas e chame a primeira onda!',
  };
}

function create(players) {
  const ps = (players && players.length ? players : [{ name: 'Jogador', bot: false }]).slice(0, 4);
  return {
    totalOndas: TOTAL_WAVES, onda: 1, fase: 'preparo', preparoRestante: 45,
    tempo: 0, acabou: false, ranking: null,
    jogadores: ps.map(p => ({ name: String(p.name || 'Jogador'), bot: !!p.bot })),
    tabuleiros: ps.map(newBoard),
  };
}

function boardOf(state, p) {
  const b = state.tabuleiros[p];
  if (!b) throw Error('Jogador inválido');
  return b;
}
function towerAt(b, x, y) { return b.torres.find(t => t.x === x && t.y === y); }

function act(state, p, action, args) {
  if (state.acabou) throw Error('A partida já terminou');
  const b = boardOf(state, p);
  if (!b.vivo) throw Error('Sua base caiu — você está só acompanhando o placar');
  args = Array.isArray(args) ? args : [];

  if (action === 'wave') {
    if (state.fase === 'preparo') {
      if (b.pronto) throw Error('Você já está pronto — aguardando os outros defensores');
      b.pronto = true;
      b.msg = 'Pronto! Aguardando os outros chamarem a onda…';
      if (state.tabuleiros.every(t => !t.vivo || t.pronto)) startWave(state, true);
    } else if (state.fase === 'onda') {
      if (b.fila.length || b.inimigos.length) throw Error('A onda ainda está no seu mapa — segure a base!');
      if (b.bonusAntecipado) throw Error('Você já garantiu o bônus de antecipação desta onda');
      const bonus = 10 + state.onda;
      b.bonusAntecipado = true; b.prontoProxima = true;
      b.moedas += bonus; b.pontos += bonus * 2;
      b.msg = `Mapa limpo antes dos outros! +${bonus} moedas de bônus e pronto para a próxima onda.`;
    } else throw Error('Não dá para chamar onda agora');
    return;
  }

  const x = Math.floor(Number(args[0])), y = Math.floor(Number(args[1]));
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x >= W || y < 0 || y >= H)
    throw Error('Toque numa célula do mapa primeiro');

  if (action === 'build') {
    const tipo = String(args[2] || '');
    const def = TOWERS[tipo];
    if (!def) throw Error('Tipo de torre inválido');
    const noCaminho = PATH_SET.has(x + ',' + y);
    if (def.armadilha) {
      if (!noCaminho) throw Error('Espinhos só podem ficar no caminho dos inimigos');
      if ((x === BASE_CELL[0] && y === BASE_CELL[1]) || (x === ENTRANCE_CELL[0] && y === ENTRANCE_CELL[1]))
        throw Error('Não dá para armar espinhos na entrada nem na base');
    } else {
      if (noCaminho) throw Error('Não dá para construir torre no caminho — ali só cabem espinhos');
      if (BLOCKED_SET.has(x + ',' + y)) throw Error('Essa célula está bloqueada por pedra/árvore');
    }
    if (towerAt(b, x, y)) throw Error('Já há uma construção nessa célula — melhore ou venda');
    if (b.moedas < def.custo) throw Error(`Moedas insuficientes: ${def.nome} custa ${def.custo} e você tem ${b.moedas}`);
    b.moedas -= def.custo;
    b.torres.push({ id: b.proximoId++, x, y, tipo, nivel: 1, investido: def.custo, recargaEm: 0 });
    b.msg = `${def.emoji} ${def.nome} construída por ${def.custo} moedas.`;
    return;
  }

  if (action === 'upgrade') {
    const t = towerAt(b, x, y);
    if (!t) throw Error('Não há torre nessa célula para melhorar');
    const custo = upgradeCost(t);
    if (custo === null) throw Error('Essa torre já está no nível máximo (3)');
    if (b.moedas < custo) throw Error(`Moedas insuficientes: melhorar custa ${custo} e você tem ${b.moedas}`);
    b.moedas -= custo; t.investido += custo; t.nivel++;
    b.msg = `${TOWERS[t.tipo].emoji} ${TOWERS[t.tipo].nome} melhorada para o nível ${t.nivel}!`;
    return;
  }

  if (action === 'sell') {
    const t = towerAt(b, x, y);
    if (!t) throw Error('Não há torre nessa célula para vender');
    const valor = sellValue(t);
    b.moedas += valor;
    b.torres = b.torres.filter(o => o !== t);
    b.msg = `${TOWERS[t.tipo].nome} vendida por ${valor} moedas.`;
    return;
  }

  throw Error('Ação desconhecida');
}

function startWave(state, antecipada) {
  const bonus = antecipada ? Math.min(12, Math.floor(state.preparoRestante / 3)) : 0;
  state.fase = 'onda';
  for (const b of state.tabuleiros) {
    if (!b.vivo) continue;
    if (bonus > 0 && b.pronto) { b.moedas += bonus; b.pontos += bonus * 2; }
    b.pronto = false; b.prontoProxima = false; b.bonusAntecipado = false;
    b.fila = composition(state.onda);
    b.spawnEm = 0.6;
    b.ondaAlcancada = Math.max(b.ondaAlcancada, state.onda);
    b.msg = state.onda % 4 === 0
      ? `⚠️ Onda ${state.onda}: vem um CHEFÃO por aí!` + (bonus ? ` Bônus de antecipação: +${bonus} moedas.` : '')
      : `Onda ${state.onda} a caminho!` + (bonus ? ` Bônus de antecipação: +${bonus} moedas.` : '');
  }
}

function damage(state, b, e, dano) {
  if (e.hp <= 0) return;
  e.hp -= dano;
  if (e.hp > 0) return;
  const def = ENEMIES[e.tipo];
  const recompensa = def.recompensa + Math.floor((state.onda - 1) / 2);
  b.moedas += recompensa;
  b.pontos += recompensa * 2 + Math.round(e.maxHp / 10);
  b.abates++;
  b.efeitos.push({ kind: 'texto', x: e.x, y: e.y - 0.4, txt: '+' + recompensa, ttl: 0.9, max: 0.9 });
  if (e.tipo === 'chefe') b.msg = `👹 Chefão derrotado! +${recompensa} moedas.`;
}

function spawn(state, b, tipo) {
  const def = ENEMIES[tipo];
  const hp = enemyHp(tipo, state.onda);
  const [x, y] = posAt(0);
  b.inimigos.push({
    id: b.proximoId++, tipo, x, y, s: 0, hp, maxHp: hp,
    vel: def.vel * (1 + Math.min(0.12, (state.onda - 1) * 0.012)),
    lentoEm: 0, fatorLento: 1,
  });
}

function fire(state, b, t, alvo) {
  const def = TOWERS[t.tipo];
  const cx = t.x + 0.5, cy = t.y + 0.5, dano = towerDmg(t);
  if (t.tipo === 'raio') {
    // cadeia instantânea: salta para o vizinho mais perto, dano caindo
    const atingidos = [alvo]; const pts = [[cx, cy], [alvo.x, alvo.y]];
    let atual = alvo, d = dano;
    damage(state, b, atual, d);
    const saltos = 2 + t.nivel; // nível 1: 3 alvos no total
    for (let i = 1; i < saltos; i++) {
      let prox = null, melhor = 1.7;
      for (const e of b.inimigos) {
        if (e.hp <= 0 || atingidos.includes(e)) continue;
        const dist = Math.hypot(e.x - atual.x, e.y - atual.y);
        if (dist < melhor) { melhor = dist; prox = e; }
      }
      if (!prox) break;
      d *= 0.65; atingidos.push(prox); pts.push([prox.x, prox.y]);
      damage(state, b, prox, d); atual = prox;
    }
    b.efeitos.push({ kind: 'raio', pts, ttl: 0.28, max: 0.28 });
    return;
  }
  b.projeteis.push({
    id: b.proximoId++, tipo: t.tipo, x: cx, y: cy, alvoId: alvo.id,
    tx: alvo.x, ty: alvo.y, vel: def.proj, dano,
    splash: def.splash || 0, nivel: t.nivel,
  });
}

function tickBoard(state, b, dt) {
  // efeitos sempre decaem (mesmo com a base caída, para limpar a tela)
  for (const ef of b.efeitos) ef.ttl -= dt;
  b.efeitos = b.efeitos.filter(ef => ef.ttl > 0);
  if (!b.vivo || state.fase !== 'onda') return;

  // nascimento dos inimigos
  if (b.fila.length) {
    b.spawnEm -= dt;
    while (b.fila.length && b.spawnEm <= 0) {
      const item = b.fila.shift();
      spawn(state, b, item.tipo);
      b.spawnEm += item.gap;
    }
  }

  // movimento pelo caminho
  for (const e of b.inimigos) {
    if (e.lentoEm > 0) e.lentoEm -= dt;
    const fator = e.lentoEm > 0 ? e.fatorLento : 1;
    e.s += e.vel * fator * dt;
    const [x, y] = posAt(e.s); e.x = x; e.y = y;
    if (e.s >= PATH_LEN && e.hp > 0) {
      e.hp = 0; e.vazou = true;
      const def = ENEMIES[e.tipo];
      b.vidas -= def.dano; b.vazaram++;
      b.pontos = Math.max(0, b.pontos - 30 * def.dano);
      b.efeitos.push({ kind: 'texto', x: 11.4, y: 5.1, txt: '-' + def.dano + ' ❤️', ttl: 1.1, max: 1.1 });
      b.msg = e.tipo === 'chefe' ? '👹 O Chefão invadiu a base! -5 vidas!'
        : `${def.emoji} Um ${def.nome} passou! -${def.dano} vida${def.dano > 1 ? 's' : ''}.`;
      if (b.vidas <= 0) {
        b.vidas = 0; b.vivo = false;
        b.inimigos = []; b.fila = []; b.projeteis = [];
        b.msg = '💀 Sua base caiu! Acompanhe o placar dos outros defensores.';
        return;
      }
    }
  }
  b.inimigos = b.inimigos.filter(e => e.hp > 0);

  // espinhos ferem quem está sobre a célula
  for (const t of b.torres) {
    if (t.tipo !== 'espinhos') continue;
    for (const e of b.inimigos) {
      if (Math.floor(e.x) === t.x && Math.floor(e.y) === t.y)
        damage(state, b, e, towerDmg(t) * dt);
    }
  }
  b.inimigos = b.inimigos.filter(e => e.hp > 0);

  // torres atiram no inimigo mais avançado dentro do alcance
  for (const t of b.torres) {
    if (t.tipo === 'espinhos') continue;
    t.recargaEm -= dt;
    if (t.recargaEm > 0) continue;
    const cx = t.x + 0.5, cy = t.y + 0.5, alcance = towerRange(t);
    let alvo = null;
    for (const e of b.inimigos) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - cx, e.y - cy) <= alcance && (!alvo || e.s > alvo.s)) alvo = e;
    }
    if (alvo) { fire(state, b, t, alvo); t.recargaEm = TOWERS[t.tipo].recarga; }
    else t.recargaEm = 0.05;
  }
  b.inimigos = b.inimigos.filter(e => e.hp > 0);

  // projéteis teleguiados
  const restantes = [];
  for (const pr of b.projeteis) {
    const alvo = b.inimigos.find(e => e.id === pr.alvoId && e.hp > 0);
    if (alvo) { pr.tx = alvo.x; pr.ty = alvo.y; }
    const dx = pr.tx - pr.x, dy = pr.ty - pr.y, dist = Math.hypot(dx, dy);
    const passo = pr.vel * dt;
    if (dist <= Math.max(passo, 0.22)) {
      if (alvo) {
        if (pr.splash) {
          b.efeitos.push({ kind: 'explosao', x: pr.tx, y: pr.ty, r: pr.splash, ttl: 0.35, max: 0.35 });
          for (const e of b.inimigos) {
            const d = Math.hypot(e.x - pr.tx, e.y - pr.ty);
            if (d <= pr.splash) damage(state, b, e, pr.dano * (d < 0.45 ? 1 : 0.6));
          }
        } else {
          if (pr.tipo === 'gelo') {
            alvo.lentoEm = Math.max(alvo.lentoEm, 1.8);
            alvo.fatorLento = Math.min(alvo.lentoEm > 0 ? alvo.fatorLento : 1, [0.55, 0.48, 0.4][pr.nivel - 1]);
          }
          damage(state, b, alvo, pr.dano);
        }
      }
    } else {
      pr.x += dx / dist * passo; pr.y += dy / dist * passo;
      restantes.push(pr);
    }
  }
  b.projeteis = restantes;
  b.inimigos = b.inimigos.filter(e => e.hp > 0);
  if (b.efeitos.length > 40) b.efeitos = b.efeitos.slice(-40);
}

function rankingOf(state) {
  const linhas = state.jogadores.map((j, i) => {
    const b = state.tabuleiros[i];
    const final = b.pontos + (b.vivo ? b.vidas * 40 : 0) + (b.terminou ? 500 : 0);
    return {
      id: i, name: j.name, bot: j.bot, pontos: final, pontosBase: b.pontos,
      vidas: b.vidas, onda: b.ondaAlcancada, abates: b.abates, vazaram: b.vazaram,
      vivo: b.vivo, terminou: b.terminou, torres: b.torres.length,
    };
  });
  linhas.sort((a, c) => c.onda - a.onda || (c.vivo - a.vivo) || c.pontos - a.pontos || c.abates - a.abates);
  linhas.forEach((l, i) => l.posicao = i + 1);
  return linhas;
}

function finish(state) {
  state.acabou = true; state.fase = 'fim';
  state.ranking = rankingOf(state);
}

function tick(state, dt) {
  if (state.acabou) return;
  dt = Math.min(Math.max(Number(dt) || 0.2, 0.01), 1);
  state.tempo += dt;

  if (state.fase === 'preparo') {
    state.preparoRestante -= dt;
    for (const b of state.tabuleiros) tickBoard(state, b, dt); // só efeitos
    if (state.preparoRestante <= 0) {
      if (state.tabuleiros.some(b => b.vivo)) startWave(state, false);
      else finish(state);
    }
    return;
  }
  if (state.fase !== 'onda') return;

  for (const b of state.tabuleiros) tickBoard(state, b, dt);

  if (!state.tabuleiros.some(b => b.vivo)) { finish(state); return; }

  const limpou = state.tabuleiros.every(b => !b.vivo || (!b.fila.length && !b.inimigos.length));
  if (!limpou) return;

  // onda vencida por todos os que restam
  const bonus = 25 + state.onda * 4;
  for (const b of state.tabuleiros) {
    if (!b.vivo) continue;
    b.moedas += bonus; b.pontos += 100 + state.onda * 25;
    b.projeteis = [];
  }
  if (state.onda >= TOTAL_WAVES) {
    for (const b of state.tabuleiros) if (b.vivo) { b.terminou = true; b.msg = '🏆 Você segurou todas as 12 ondas!'; }
    finish(state);
    return;
  }
  state.onda++;
  state.fase = 'preparo';
  state.preparoRestante = 30;
  for (const b of state.tabuleiros) {
    if (!b.vivo) continue;
    b.pronto = !!b.prontoProxima; b.prontoProxima = false; b.bonusAntecipado = false;
    b.msg = `Onda vencida! +${bonus} moedas. Reforce a defesa e chame a onda ${state.onda}.`;
  }
  // se todos já estavam prontos (bônus de antecipação), a próxima começa já
  if (state.tabuleiros.every(b => !b.vivo || b.pronto)) startWave(state, true);
}

function over(state) { return !!state.acabou; }

// ---- bot: constrói perto das curvas, mistura tipos, melhora e chama a onda
const CANDIDATOS = (() => {
  const cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (PATH_SET.has(x + ',' + y) || BLOCKED_SET.has(x + ',' + y)) continue;
    let cobertura = 0;
    for (const [px, py] of PATH)
      if (Math.hypot(px - x, py - y) <= 2.7) cobertura++;
    cells.push({ x, y, cobertura });
  }
  return cells.sort((a, c) => c.cobertura - a.cobertura);
})();
const PADRAO_BOT = ['flecha', 'flecha', 'gelo', 'canhao', 'flecha', 'raio',
                    'canhao', 'gelo', 'flecha', 'raio', 'canhao', 'flecha', 'raio', 'canhao'];
const ARMADILHAS_BOT = [[9, 2], [2, 4], [9, 3], [5, 5], [5, 1]];

function bot(state, p) {
  if (state.acabou) return null;
  const b = state.tabuleiros[p];
  if (!b || !b.vivo) return null;

  // mapa limpo no meio da onda: garante bônus e já fica pronto
  if (state.fase === 'onda' && !b.fila.length && !b.inimigos.length && !b.bonusAntecipado)
    return ['wave', []];

  const torres = b.torres.filter(t => t.tipo !== 'espinhos');
  const alvoTorres = Math.min(2 + state.onda, 9);
  const tipoDesejado = PADRAO_BOT[Math.min(torres.length, PADRAO_BOT.length - 1)];
  const custoDesejado = TOWERS[tipoDesejado].custo;

  // uma armadilha numa curva quando sobra moeda
  if (torres.length >= 4 && !b.torres.some(t => t.tipo === 'espinhos') && b.moedas >= 190) {
    const cel = ARMADILHAS_BOT.find(([x, y]) => !towerAt(b, x, y));
    if (cel) return ['build', [cel[0], cel[1], 'espinhos']];
  }

  // construir a próxima do padrão se cabe e ainda falta torre
  const querConstruir = torres.length < alvoTorres ||
    (torres.length < 12 && b.moedas >= custoDesejado + 220);
  if (querConstruir && b.moedas >= custoDesejado) {
    let melhor = null, melhorNota = -1;
    for (const c of CANDIDATOS) {
      if (towerAt(b, c.x, c.y)) continue;
      let nota = c.cobertura;
      for (const t of torres) if (Math.abs(t.x - c.x) + Math.abs(t.y - c.y) <= 1) nota -= 2.5;
      if (nota > melhorNota) { melhorNota = nota; melhor = c; }
    }
    if (melhor) return ['build', [melhor.x, melhor.y, tipoDesejado]];
  }
  // no começo, se o tipo desejado é caro, uma flecha resolve
  if (torres.length < 3 && b.moedas >= TOWERS.flecha.custo && b.moedas < custoDesejado) {
    const cel = CANDIDATOS.find(c => !towerAt(b, c.x, c.y));
    if (cel) return ['build', [cel.x, cel.y, 'flecha']];
  }

  // melhorar a torre mais fraca (prioriza canhão/raio) quando sobra moeda
  if (torres.length >= 5) {
    const melhoraveis = torres.filter(t => t.nivel < 3)
      .sort((a, c) => a.nivel - c.nivel || TOWERS[c.tipo].custo - TOWERS[a.tipo].custo);
    const t = melhoraveis[0];
    if (t && b.moedas >= upgradeCost(t) + (state.fase === 'preparo' ? 0 : 30))
      return ['upgrade', [t.x, t.y]];
  }

  // pronto para a onda: defesa montada ou sem moeda para mais nada
  if (state.fase === 'preparo' && !b.pronto) {
    if (torres.length >= 2 && (b.moedas < 50 || torres.length >= alvoTorres || state.preparoRestante < 10))
      return ['wave', []];
    if (state.preparoRestante < 4) return ['wave', []];
  }
  return null;
}

const clone = o => JSON.parse(JSON.stringify(o));

function view(state, p) {
  const b = boardOf(state, p);
  const placar = rankingOf(state);
  return {
    grade: { w: W, h: H, caminho: PATH, bloqueadas: BLOCKED, base: BASE_CELL, entrada: ENTRANCE_CELL },
    defs: TOWERS, inimigosDef: ENEMIES,
    totalOndas: TOTAL_WAVES, onda: state.onda, fase: state.fase,
    preparoRestante: Math.max(0, Math.ceil(state.preparoRestante)),
    bonusChamarAgora: state.fase === 'preparo' ? Math.min(12, Math.floor(state.preparoRestante / 3)) : 15 + state.onda * 2,
    prontos: state.tabuleiros.filter(t => t.vivo && t.pronto).length,
    vivos: state.tabuleiros.filter(t => t.vivo).length,
    acabou: state.acabou,
    eu: {
      moedas: b.moedas, vidas: b.vidas, pontos: b.pontos, abates: b.abates, vazaram: b.vazaram,
      vivo: b.vivo, terminou: b.terminou, pronto: b.pronto,
      mapaLimpo: !b.fila.length && !b.inimigos.length, bonusAntecipado: b.bonusAntecipado,
      restantes: b.fila.length + b.inimigos.length, msg: b.msg,
      torres: b.torres.map(t => ({
        x: t.x, y: t.y, tipo: t.tipo, nivel: t.nivel,
        dano: Math.round(towerDmg(t)), alcance: towerRange(t),
        custoMelhorar: upgradeCost(t), valorVenda: sellValue(t),
      })),
      inimigos: b.inimigos.map(e => ({
        id: e.id, tipo: e.tipo, x: +e.x.toFixed(2), y: +e.y.toFixed(2),
        hp: Math.max(0, Math.ceil(e.hp)), maxHp: e.maxHp, lento: e.lentoEm > 0,
      })),
      projeteis: b.projeteis.map(pr => ({ id: pr.id, tipo: pr.tipo, x: +pr.x.toFixed(2), y: +pr.y.toFixed(2) })),
      efeitos: clone(b.efeitos),
    },
    // placar ao vivo mostra os pontos atuais; o bônus de vidas entra no ranking final
    placar: placar.map(l => ({ ...l, pontos: l.pontosBase, eu: l.id === p, pronto: !!state.tabuleiros[l.id].pronto })),
    ranking: state.acabou ? placar.map(l => ({ ...l, eu: l.id === p })) : null,
  };
}

module.exports = { title: 'Defesa da Torre', min: 1, max: 4, create, act, tick, bot, view, over };
