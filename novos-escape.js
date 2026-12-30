'use strict';
// MAISON · Escape Room — "A Biblioteca do Faroleiro".
// Cooperativo: uma sala compartilhada, inventário e descobertas coletivos,
// relógio de 10 minutos. O servidor guarda os segredos (ano do cofre e
// sequência do painel, sorteados a cada partida) e só os revela no view
// depois que o grupo os descobre examinando a sala.
// Ações: examine [obj] · code [obj, valor] · use [item, obj] · hint []
//        suggest [] (só bots: comentário de ajuda no registro)

const TOTAL_TIME = 600;      // 10 minutos
const HINTS = 3;             // dicas disponíveis
const HINT_COST = 45;        // segundos descontados por dica
const WRONG_COST = 10;       // segundos descontados por código errado

const SYMBOLS = [
  { id: 'lua',    emoji: '🌙', name: 'Lua' },
  { id: 'onda',   emoji: '🌊', name: 'Onda' },
  { id: 'estrela',emoji: '⭐', name: 'Estrela' },
  { id: 'concha', emoji: '🐚', name: 'Concha' },
  { id: 'ancora', emoji: '⚓', name: 'Âncora' },
  { id: 'farol',  emoji: '🗼', name: 'Farol' },
];
const symById = id => SYMBOLS.find(s => s.id === id);

const ITEMS = {
  'chave-latao': { id: 'chave-latao', emoji: '🗝️', name: 'Chave de latão' },
  'lente':       { id: 'lente',       emoji: '🔍', name: 'Lente de aumento' },
  'fosforos':    { id: 'fosforos',    emoji: '🔥', name: 'Caixa de fósforos' },
};

// Objetos da sala. `status(s)` é o selo curto mostrado na cena;
// `detail(s)` é o texto ao examinar (nunca contém segredo não descoberto).
const OBJECTS = {
  janela:      { emoji: '🪟', name: 'Janela',
    status: () => 'tempestade',
    detail: () => 'Lá fora, a tempestade castiga as pedras e o mar ruge no escuro. As grades da janela não cedem — a única saída é a porta.' },
  quadro:      { emoji: '🖼️', name: 'Quadro do farol',
    status: s => s.flags.readNote ? 'bilhete lido' : '',
    detail: () => 'O quadro mostra o farol em sua primeira noite de luz. Atrás da moldura, um bilhete amarelado: “O cofre guarda o ano em que a primeira luz brilhou. O diário lembra.”' },
  relogio:     { emoji: '🕰️', name: 'Relógio de pêndulo',
    status: () => 'parado',
    detail: () => 'O pêndulo está imóvel e os ponteiros marcam 23h47 há sabe-se lá quanto tempo. Dentro da caixa, só poeira e uma teia de aranha.' },
  estante:     { emoji: '📚', name: 'Estante de livros',
    status: s => s.flags.foundYear ? 'diário lido' : '',
    detail: s => s.flags.foundYear
      ? `Entre os livros de navegação está o diário do faroleiro, aberto na página marcada: “${s.secrets.year} — acendi a luz pela primeira vez. Que ela nunca se apague.”`
      : 'Livros de navegação, marés e ventos. Um deles, encadernado em couro gasto, parece um diário…' },
  cofre:       { emoji: '🔐', name: 'Cofre',
    status: s => s.flags.safeOpen ? 'aberto' : 'trancado',
    detail: s => s.flags.safeOpen
      ? 'O cofre está aberto e vazio — a chave de latão já está com o grupo.'
      : 'Um cofre de ferro com quatro discos numerados. Na tampa, gravado: “O ano da primeira luz.” Toque nele e digite o código de 4 dígitos.' },
  escrivaninha:{ emoji: '🗄️', name: 'Escrivaninha',
    status: s => s.flags.drawerOpen ? 'gaveta aberta' : 'gaveta trancada',
    detail: s => s.flags.drawerOpen
      ? 'A gaveta está aberta e vazia: a lente e os fósforos já estão com o grupo.'
      : 'Papéis, tinta seca e uma gaveta com fechadura de latão. Algo tilinta lá dentro quando você balança a mesa.' },
  lamparina:   { emoji: '🪔', name: 'Lamparina',
    status: s => s.flags.lampLit ? 'acesa' : 'apagada',
    detail: s => s.flags.lampLit
      ? 'A lamparina arde firme e ilumina o canto do mapa náutico, antes mergulhado em sombra.'
      : 'Uma lamparina a óleo, cheia e com o pavio pronto — falta só uma chama para acendê-la.' },
  mapa:        { emoji: '🗺️', name: 'Mapa náutico',
    status: s => s.flags.symbolsKnown ? 'segredo lido' : (s.flags.lampLit ? 'iluminado' : 'no escuro'),
    detail: s => {
      if (s.flags.symbolsKnown) return 'Com a lente, as letras miúdas da margem do mapa já foram lidas: a sequência de símbolos está registrada nas pistas do grupo.';
      if (!s.flags.lampLit) return 'O mapa fica num canto escuro da biblioteca. Sem uma luz acesa por perto, não dá para ler nada dele.';
      return 'À luz da lamparina, você nota uma fileira de letras miúdas na margem do mapa — pequenas demais para ler a olho nu.';
    } },
  globo:       { emoji: '🌐', name: 'Globo terrestre',
    status: () => '',
    detail: () => 'O globo gira com um rangido. Alguém marcou a ilha do farol com um alfinete vermelho — nada além disso.' },
  bau:         { emoji: '🧰', name: 'Baú do faroleiro',
    status: () => '',
    detail: () => 'Cartas antigas, um suéter de lã com cheiro de mar e uma vela pela metade. Nada que abra portas, infelizmente.' },
  painel:      { emoji: '🎛️', name: 'Painel da porta',
    status: s => s.flags.doorUnlocked ? 'destrancado' : 'aguardando símbolos',
    detail: s => s.flags.doorUnlocked
      ? 'Os símbolos do painel brilham em verde. A porta está destrancada!'
      : 'Ao lado da porta, um painel de bronze com seis símbolos: 🌙 🌊 ⭐ 🐚 ⚓ 🗼. Ele espera uma sequência de quatro, na ordem certa.' },
  porta:       { emoji: '🚪', name: 'Porta de saída',
    status: s => s.flags.escaped ? 'vocês saíram!' : (s.flags.doorUnlocked ? 'destrancada' : 'trancada'),
    detail: s => s.flags.doorUnlocked
      ? 'A porta está destrancada e a luz do corredor entra pela fresta. Toque nela para sair!'
      : 'Uma porta pesada de carvalho, sem maçaneta do lado de dentro. Só o painel de símbolos a destranca.' },
};

// Etapas encadeadas, na ordem. `done(s)` lê as bandeiras do estado.
const STAGES = [
  { title: 'O diário do faroleiro', done: s => s.flags.foundYear,
    objective: 'Descubram o ano em que a primeira luz do farol brilhou. Examinem a sala — quadro e estante guardam a pista.',
    hints: ['O bilhete atrás do quadro fala de um diário. Onde um faroleiro guardaria um diário?',
            'Examinem a estante de livros: o diário está entre os livros de navegação.'] },
  { title: 'O cofre de ferro', done: s => s.flags.safeOpen,
    objective: 'Abram o cofre com o código de 4 dígitos: o ano registrado no diário (vejam as pistas descobertas).',
    hints: ['O código do cofre é o ano da primeira luz, que vocês já descobriram.',
            'Toquem no cofre e digitem o ano do diário, que está nas pistas do grupo.'] },
  { title: 'A gaveta trancada', done: s => s.flags.drawerOpen,
    objective: 'Usem a chave de latão em algum lugar da sala. Uma gaveta com fechadura de latão espera…',
    hints: ['Selecionem a chave de latão no inventário e toquem no móvel com fechadura de latão.',
            'A chave abre a gaveta da escrivaninha: selecionem a chave e toquem na escrivaninha.'] },
  { title: 'Luz na biblioteca', done: s => s.flags.lampLit,
    objective: 'O canto do mapa está escuro demais. Acendam uma luz com o que acharam na gaveta.',
    hints: ['A lamparina está cheia e pronta — falta uma chama.',
            'Selecionem a caixa de fósforos e toquem na lamparina.'] },
  { title: 'Letras miúdas', done: s => s.flags.symbolsKnown,
    objective: 'À luz da lamparina, o mapa revela letras miúdas. Leiam-nas com o instrumento certo.',
    hints: ['As letras da margem do mapa são pequenas demais a olho nu.',
            'Selecionem a lente de aumento e toquem no mapa náutico.'] },
  { title: 'O painel de símbolos', done: s => s.flags.doorUnlocked,
    objective: 'Digitem no painel, ao lado da porta, a sequência de quatro símbolos revelada pelo mapa (vejam as pistas).',
    hints: ['A sequência está nas pistas descobertas, na ordem em que o mapa a revelou.',
            'Toquem no painel e montem a sequência das pistas, símbolo por símbolo, na ordem exata.'] },
  { title: 'A saída', done: s => s.flags.escaped,
    objective: 'A porta está destrancada. Saiam da biblioteca!',
    hints: ['É só tocar na porta.', 'Toquem na porta de saída para escapar.'] },
];

function stageOf(s) {
  for (let i = 0; i < STAGES.length; i++) if (!STAGES[i].done(s)) return i;
  return STAGES.length - 1;
}
function nameOf(s, p) { return (s.players[p] && s.players[p].name) || 'Alguém'; }
function log(s, who, text, kind) {
  s.log.push({ t: Math.floor(s.elapsed), who: who || '', text, kind: kind || 'info' });
  if (s.log.length > 60) s.log.splice(0, s.log.length - 60);
}
function refreshStage(s) {
  const st = stageOf(s);
  if (st !== s.stage) {
    s.stage = st;
    s.stageSince = s.elapsed;
    if (!s.finished) log(s, '', `Nova etapa: ${STAGES[st].title}.`, 'stage');
  }
}
function finish(s, won) {
  if (s.finished) return;
  s.finished = true;
  s.won = won;
  s.timeLeft = Math.max(0, s.timeLeft);
  if (won) {
    s.score = Math.max(100, 500 + Math.round(s.timeLeft) * 2 - s.hintsUsed * 100 - s.attempts * 15);
    s.rating = s.hintsUsed === 0 && s.timeLeft >= 300 ? 'S — Mestres do farol'
      : s.timeLeft >= 240 ? 'A — Exploradores afiados'
      : s.timeLeft >= 120 ? 'B — Saíram com folga'
      : 'C — Por um fio!';
  } else {
    s.score = 0;
    s.rating = 'A tempestade venceu desta vez';
  }
}

function create(players) {
  const year = 1743 + Math.floor(Math.random() * 226); // 1743–1968
  const pool = SYMBOLS.map(x => x.id);
  const sequence = [];
  while (sequence.length < 4) sequence.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  const s = {
    players: (players || []).map(p => ({ name: String(p.name || 'Jogador'), bot: !!p.bot })),
    secrets: { year: String(year), sequence },
    flags: { readNote: false, foundYear: false, safeOpen: false, drawerOpen: false,
             lampLit: false, symbolsKnown: false, doorUnlocked: false, escaped: false },
    inventory: [],
    examined: {},
    focus: {},           // última coisa examinada, por jogador
    clues: [],           // só pistas já descobertas (seguro mostrar)
    log: [],
    elapsed: 0,
    timeLeft: TOTAL_TIME,
    totalTime: TOTAL_TIME,
    hintsLeft: HINTS,
    hintsUsed: 0,
    hintLevel: {},       // dicas já dadas por etapa
    attempts: 0,         // códigos errados
    stage: 0,
    stageSince: 0,
    finished: false,
    won: false,
    score: 0,
    rating: '',
    botNext: {},         // próximo instante (elapsed) em que cada bot pode agir
    lastBotAt: -99,
  };
  s.players.forEach((p, i) => { if (p.bot) s.botNext[i] = 14 + i * 7; });
  log(s, '', 'A porta se fechou atrás de vocês. A tempestade lá fora não espera: escapem da biblioteca do faroleiro em 10 minutos!', 'stage');
  return s;
}

function addClue(s, id, label, text) {
  if (!s.clues.some(c => c.id === id)) s.clues.push({ id, label, text });
}
function giveItem(s, p, itemId) {
  if (!s.inventory.includes(itemId)) s.inventory.push(itemId);
  log(s, nameOf(s, p), `pegou: ${ITEMS[itemId].emoji} ${ITEMS[itemId].name} (inventário do grupo).`, 'item');
}
function setFocus(s, p, obj) {
  s.focus[p] = { obj, title: OBJECTS[obj].emoji + ' ' + OBJECTS[obj].name, text: OBJECTS[obj].detail(s) };
}

function examine(s, p, obj) {
  if (!OBJECTS[obj]) throw Error('Objeto desconhecido');
  const first = !s.examined[obj];
  s.examined[obj] = true;

  if (obj === 'quadro' && !s.flags.readNote) {
    s.flags.readNote = true;
    addClue(s, 'bilhete', 'Bilhete atrás do quadro',
      '“O cofre guarda o ano em que a primeira luz brilhou. O diário lembra.”');
    log(s, nameOf(s, p), 'achou um bilhete atrás do quadro: o cofre guarda o ano da primeira luz, e o diário lembra.', 'clue');
  } else if (obj === 'estante' && !s.flags.foundYear) {
    s.flags.foundYear = true;
    addClue(s, 'ano', 'Ano da primeira luz', `${s.secrets.year} — registrado no diário do faroleiro.`);
    log(s, nameOf(s, p), `encontrou o diário do faroleiro: a primeira luz brilhou em ${s.secrets.year}.`, 'clue');
  } else if (obj === 'porta' && s.flags.doorUnlocked && !s.flags.escaped) {
    s.flags.escaped = true;
    setFocus(s, p, obj);
    finish(s, true);
    log(s, nameOf(s, p), 'abriu a porta — vocês escaparam da biblioteca do faroleiro! 🎉', 'win');
    refreshStage(s);
    return;
  } else if (first) {
    log(s, nameOf(s, p), `examinou ${OBJECTS[obj].name.toLowerCase()}.`, 'info');
  }
  setFocus(s, p, obj);
  refreshStage(s);
}

function wrongCode(s, p, obj) {
  s.attempts++;
  s.timeLeft -= WRONG_COST;
  log(s, nameOf(s, p), `tentou um código em ${OBJECTS[obj].name.toLowerCase()} — recusado! (−${WRONG_COST}s)`, 'warn');
  s.focus[p] = { obj, title: OBJECTS[obj].emoji + ' ' + OBJECTS[obj].name,
    text: `Código recusado. O mecanismo trava por um instante e o relógio corre: −${WRONG_COST} segundos. Confiram as pistas descobertas antes de tentar de novo.` };
  if (s.timeLeft <= 0) { s.timeLeft = 0; finish(s, false); log(s, '', 'O tempo acabou com a porta ainda trancada…', 'lose'); }
}

function code(s, p, obj, value) {
  const v = String(value == null ? '' : value).trim().toLowerCase();
  if (obj === 'cofre') {
    if (s.flags.safeOpen) throw Error('O cofre já está aberto');
    if (!/^\d{4}$/.test(v)) throw Error('O cofre pede um código de 4 dígitos');
    if (v !== s.secrets.year) return wrongCode(s, p, obj);
    s.flags.safeOpen = true;
    log(s, nameOf(s, p), 'abriu o cofre com o ano da primeira luz! 🔓', 'clue');
    giveItem(s, p, 'chave-latao');
  } else if (obj === 'painel') {
    if (s.flags.doorUnlocked) throw Error('O painel já destrancou a porta');
    const parts = v.split('-').filter(Boolean);
    if (parts.length !== 4 || parts.some(id => !symById(id)))
      throw Error('O painel pede uma sequência de 4 símbolos');
    if (parts.join('-') !== s.secrets.sequence.join('-')) return wrongCode(s, p, obj);
    s.flags.doorUnlocked = true;
    log(s, nameOf(s, p), 'acertou a sequência do painel — a porta destrancou! 🔓', 'clue');
  } else {
    throw Error('Isso não tem teclado nem discos de código');
  }
  setFocus(s, p, obj);
  refreshStage(s);
}

function use(s, p, item, obj) {
  if (!ITEMS[item]) throw Error('Item desconhecido');
  if (!OBJECTS[obj]) throw Error('Objeto desconhecido');
  if (!s.inventory.includes(item)) throw Error('O grupo não tem esse item (ainda)');
  const drop = id => { s.inventory = s.inventory.filter(x => x !== id); };

  if (item === 'chave-latao' && obj === 'escrivaninha') {
    if (s.flags.drawerOpen) throw Error('A gaveta já está aberta');
    s.flags.drawerOpen = true;
    drop('chave-latao');
    log(s, nameOf(s, p), 'destravou a gaveta da escrivaninha com a chave de latão (a chave ficou na fechadura).', 'clue');
    giveItem(s, p, 'lente');
    giveItem(s, p, 'fosforos');
  } else if (item === 'fosforos' && obj === 'lamparina') {
    if (s.flags.lampLit) throw Error('A lamparina já está acesa');
    s.flags.lampLit = true;
    drop('fosforos');
    log(s, nameOf(s, p), 'acendeu a lamparina — o canto do mapa se iluminou. 🪔', 'clue');
  } else if (item === 'lente' && obj === 'mapa') {
    if (!s.flags.lampLit) throw Error('Escuro demais: sem luz acesa, a lente não ajuda a ler o mapa');
    if (s.flags.symbolsKnown) throw Error('Vocês já leram as letras miúdas do mapa');
    s.flags.symbolsKnown = true;
    const seq = s.secrets.sequence.map(id => `${symById(id).emoji} ${symById(id).name}`).join(' → ');
    addClue(s, 'sequencia', 'Sequência do painel', seq);
    log(s, nameOf(s, p), `leu as letras miúdas do mapa com a lente: ${seq}.`, 'clue');
  } else if (item === 'chave-latao' && obj === 'porta') {
    throw Error('A chave de latão é pequena demais — a porta só abre pelo painel de símbolos');
  } else if (item === 'fosforos') {
    throw Error('Melhor não sair acendendo fósforos à toa numa biblioteca de papel…');
  } else if (item === 'lente') {
    throw Error('Pela lente, nada de novo aparece aí');
  } else {
    throw Error('Isso não parece funcionar aí');
  }
  setFocus(s, p, obj);
  refreshStage(s);
}

function hint(s, p) {
  if (s.hintsLeft <= 0) throw Error('As dicas acabaram — agora é com vocês!');
  const st = STAGES[s.stage];
  const level = s.hintLevel[s.stage] || 0;
  if (level >= st.hints.length) throw Error('Sem dicas novas para esta etapa — usem a que já receberam');
  s.hintLevel[s.stage] = level + 1;
  s.hintsLeft--;
  s.hintsUsed++;
  s.timeLeft -= HINT_COST;
  log(s, nameOf(s, p), `pediu uma dica (−${HINT_COST}s): ${st.hints[level]}`, 'hint');
  if (s.timeLeft <= 0) { s.timeLeft = 0; finish(s, false); log(s, '', 'O tempo acabou…', 'lose'); }
}

const SUGGESTIONS = [
  'Que tal examinar o quadro e a estante? O faroleiro deve ter deixado algo escrito.',
  'O ano está nas pistas descobertas — quem quer tentar o cofre?',
  'Temos uma chave de latão… alguma fechadura de latão por aqui?',
  'O mapa está num canto escuro. Não temos como acender uma luz?',
  'Com a lamparina acesa, falta ler aquelas letras miúdas do mapa.',
  'A sequência do mapa está nas pistas — montem no painel ao lado da porta, na ordem exata.',
  'A porta está destrancada, gente. Vamos sair!',
];

function act(s, p, action, args) {
  if (s.finished) throw Error('A partida já terminou');
  args = Array.isArray(args) ? args : [];
  if (action === 'examine') return examine(s, p, String(args[0] || ''));
  if (action === 'code') return code(s, p, String(args[0] || ''), args[1]);
  if (action === 'use') return use(s, p, String(args[0] || ''), String(args[1] || ''));
  if (action === 'hint') return hint(s, p);
  if (action === 'suggest') {
    if (!(s.players[p] && s.players[p].bot)) throw Error('Para pedir ajuda, usem o botão de dica');
    log(s, nameOf(s, p), `sugere: ${SUGGESTIONS[s.stage]}`, 'bot');
    return;
  }
  throw Error('Ação desconhecida');
}

function tick(s, dt) {
  if (s.finished) return;
  s.elapsed += dt;
  s.timeLeft -= dt;
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    finish(s, false);
    log(s, '', 'O relógio zerou e a tempestade tomou a biblioteca… tempo esgotado.', 'lose');
  }
}

// Bots ajudam sem resolver sozinhos: examinam o cenário, sugerem o próximo
// passo e, se o grupo travar por muito tempo numa etapa já destravada,
// executam aquela ação (nunca o painel final nem a saída).
function bot(s, p) {
  if (s.finished) return null;
  if (s.elapsed < (s.botNext[p] || 0)) return null;
  if (s.elapsed - s.lastBotAt < 8) return null;
  const stageAge = s.elapsed - s.stageSince;
  const schedule = (move, cooldown) => {
    s.botNext[p] = s.elapsed + cooldown;
    s.lastBotAt = s.elapsed;
    return move;
  };

  if (stageAge > 75) {
    const stuck = [
      ['examine', ['estante']],
      s.flags.foundYear ? ['code', ['cofre', s.secrets.year]] : ['examine', ['estante']],
      s.inventory.includes('chave-latao') ? ['use', ['chave-latao', 'escrivaninha']] : ['suggest', []],
      s.inventory.includes('fosforos') ? ['use', ['fosforos', 'lamparina']] : ['suggest', []],
      s.inventory.includes('lente') ? ['use', ['lente', 'mapa']] : ['suggest', []],
      ['suggest', []],   // painel final é dos humanos
      ['suggest', []],   // sair também
    ][s.stage];
    return schedule(stuck, 30 + Math.random() * 15);
  }

  const decoys = ['quadro', 'janela', 'relogio', 'globo', 'bau'].filter(o => !s.examined[o]);
  if (decoys.length) {
    return schedule(['examine', [decoys[Math.floor(Math.random() * decoys.length)]]], 18 + Math.random() * 12);
  }
  if (stageAge > 35) return schedule(['suggest', []], 45);
  s.botNext[p] = s.elapsed + 20;
  return null;
}

function view(s, p) {
  const st = STAGES[s.stage];
  return {
    theme: 'A Biblioteca do Faroleiro',
    intro: 'Tempestade lá fora, porta trancada aqui dentro. Examinem a sala, juntem as pistas e escapem antes de o relógio zerar.',
    timeLeft: Math.max(0, Math.ceil(s.timeLeft)),
    totalTime: s.totalTime,
    elapsed: Math.floor(s.elapsed),
    stage: { n: s.stage + 1, total: STAGES.length, title: st.title, objective: st.objective },
    hintsLeft: s.hintsLeft,
    hintsUsed: s.hintsUsed,
    hintCost: HINT_COST,
    attempts: s.attempts,
    flags: { ...s.flags },
    objects: Object.keys(OBJECTS).map(id => ({
      id, emoji: OBJECTS[id].emoji, name: OBJECTS[id].name,
      status: OBJECTS[id].status(s), examined: !!s.examined[id],
    })),
    inventory: s.inventory.map(id => ({ ...ITEMS[id] })),
    clues: s.clues.map(c => ({ ...c })),
    focus: s.focus[p] ? { ...s.focus[p] } : null,
    log: s.log.slice(-40).map(e => ({ ...e })),
    finished: s.finished,
    won: s.won,
    result: s.finished ? {
      won: s.won, score: s.score, rating: s.rating,
      timeLeft: Math.max(0, Math.ceil(s.timeLeft)),
      timeUsed: Math.floor(s.elapsed),
      hintsUsed: s.hintsUsed, attempts: s.attempts,
    } : null,
  };
}

function over(s) { return !!s.finished; }

module.exports = { title: 'Escape Room', min: 1, max: 6, create, act, tick, bot, view, over };
