'use strict';
// MAISON · Telefone Desenhado (cadeia frase -> desenho -> frase -> desenho).
// Cada jogador começa um álbum; a cada rodada o álbum passa ao próximo
// jogador e a tarefa alterna escrever/desenhar. No fim, revelação dos álbuns
// completos e votação no mais engraçado. Estado 100% JSON-serializável.
// view() só expõe o passo anterior do álbum da vez — nada de álbuns alheios
// durante as rodadas.

const WRITE_TIME = 60;   // segundos para escrever a frase
const DRAW_TIME = 90;    // segundos para desenhar
const VOTE_TIME = 75;    // segundos de revelação/votação
const MAX_PHRASE = 140;
const MAX_STROKES = 120;
const MAX_POINTS_STROKE = 400;
const MAX_POINTS_TOTAL = 4000;

// Frases iniciais (bot na rodada 1 e sorteio quando alguém não envia a tempo).
const STARTERS = [
  'Um gato de óculos pilotando um foguete',
  'Uma casa com chaminé soltando corações',
  'Um peixe de guarda-chuva na chuva',
  'Um cachorro comendo um bolo gigante',
  'Um robô dançando na praia',
  'Uma bicicleta com asas voando sobre a cidade',
  'Um elefante equilibrando uma xícara na tromba',
  'Um pinguim de cachecol tomando sorvete',
  'Um tubarão escovando os dentes',
  'Uma árvore com maçãs do tamanho de bolas',
  'Um barco pirata navegando num mar de gelatina',
  'Um sapo príncipe com coroa torta',
  'Uma pizza com pernas fugindo do forno',
  'Um dinossauro tentando andar de bicicleta',
  'Um macaco tocando guitarra na floresta',
  'Uma tartaruga ganhando uma corrida de Fórmula 1',
  'Um fantasma com medo do escuro',
  'Um avião de papel gigante sobre as montanhas',
  'Uma abelha rainha com coroa de flores',
  'Um boneco de neve tomando sol na praia',
  'Um unicórnio comendo arco-íris no café da manhã',
  'Um pássaro entregando cartas de bicicleta',
  'Um castelo feito de bolo de chocolate',
  'Uma borboleta do tamanho de um elefante',
];
// Palpites do bot ao descrever um desenho que ele não reconhece.
const GUESSES = [
  'Alguma coisa muito importante acontecendo aqui',
  'Um bicho misterioso fazendo pose para a foto',
  'Uma cena de ação que ninguém entendeu direito',
  'Alguém tentando muito, mas muito mesmo',
  'Uma obra de arte abstrata sobre a vida',
  'Um herói em sua missão mais difícil',
  'Isso claramente é um plano que deu errado',
  'Uma festa surpresa que saiu do controle',
  'O momento exato em que tudo desandou',
  'Um inventor apresentando sua maior criação',
  'Uma criatura rara avistada pela primeira vez',
  'Alguém fugindo de uma segunda-feira',
  'Um retrato fiel da minha segunda-feira',
  'Uma máquina que faz tudo, menos funcionar',
  'Um sonho estranho que tive ontem à noite',
  'A reunião mais produtiva do ano',
];

const r3 = v => Math.round(v * 1000) / 1000;
const clamp01 = v => Math.min(1, Math.max(0, v));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ---------- desenhos do bot (traços gerados por código) ----------
// Coordenadas normalizadas 0-1; o canvas do cliente é 4:3, então o raio x
// dos círculos é escalado por 0,75 para não virar elipse na tela.
const INK = '#2b2118', RED = '#d64541', ORANGE = '#e8833a', GOLD = '#d9a441',
  GREEN = '#3f9e5f', BLUE = '#3a6fd8', SKY = '#7ec3e8', PINK = '#e87aa1',
  PURPLE = '#8a5fc0', BROWN = '#8a5a33', GRAY = '#8d8578', PAPER = '#fff8ec';
const st = (c, w, pts) => ({ c, w, pts: pts.map(p => [r3(clamp01(p[0])), r3(clamp01(p[1]))]) });
const ln = (c, w, x1, y1, x2, y2) => st(c, w, [[x1, y1], [x2, y2]]);
function circPts(cx, cy, r, a0 = 0, a1 = Math.PI * 2, n = 28) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r]); }
  return pts;
}
const circ = (c, w, cx, cy, r) => st(c, w, circPts(cx, cy, r));
const arc = (c, w, cx, cy, r, a0, a1) => st(c, w, circPts(cx, cy, r, a0, a1, 18));
const rect = (c, w, x, y, ww, h) => st(c, w, [[x, y], [x + ww, y], [x + ww, y + h], [x, y + h], [x, y]]);
const poly = (c, w, pts) => st(c, w, [...pts, pts[0]]);
const dot = (c, x, y, r = 0.012) => st(c, r * 1.6, [[x - 0.004, y], [x + 0.004, y]]);
function face(c, cx, cy, r, w = 0.008) {
  return [circ(c, w, cx, cy, r), dot(INK, cx - r * 0.32, cy - r * 0.15), dot(INK, cx + r * 0.32, cy - r * 0.15),
    arc(INK, w, cx, cy + r * 0.05, r * 0.45, Math.PI * 0.15, Math.PI * 0.85)];
}
function sun(cx = 0.86, cy = 0.16, r = 0.09) {
  const out = [circ(GOLD, 0.009, cx, cy, r), dot(INK, cx - 0.022, cy - 0.012), dot(INK, cx + 0.022, cy - 0.012),
    arc(INK, 0.007, cx, cy + 0.005, r * 0.45, Math.PI * 0.15, Math.PI * 0.85)];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
    out.push(ln(GOLD, 0.008, cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 1.25,
      cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r * 1.65)); }
  return out;
}
const ground = (c = GREEN) => [ln(c, 0.01, 0.04, 0.88, 0.96, 0.88),
  ln(c, 0.006, 0.12, 0.88, 0.1, 0.83), ln(c, 0.006, 0.78, 0.88, 0.8, 0.82), ln(c, 0.006, 0.6, 0.88, 0.58, 0.84)];
function star(c, cx, cy, r, w = 0.007) {
  const pts = [];
  for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    pts.push([cx + Math.cos(a) * rr * 0.75, cy + Math.sin(a) * rr]); }
  return st(c, w, pts);
}
function heart(c, cx, cy, r, w = 0.009) {
  const pts = [];
  for (let i = 0; i <= 36; i++) { const t = i / 36 * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([cx + x / 17 * r * 0.75, cy - y / 17 * r]); }
  return st(c, w, pts);
}
function wave(c, y, amp = 0.03, w = 0.008) {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const x = 0.03 + 0.94 * i / 40; pts.push([x, y + Math.sin(i / 40 * Math.PI * 6) * amp]); }
  return st(c, w, pts);
}

// Cada cena: palavras-chave (sem acento), desenho e como o bot a descreve
// depois (dica interna, nunca exposta na view durante as rodadas).
const SCENES = [
  { key: 'gato', words: ['gato', 'gata', 'gatinho', 'felino'], desc: 'Um gato muito confiante posando para a foto',
    draw: () => [...ground(), ...sun(), circ(ORANGE, 0.01, 0.5, 0.55, 0.24),
      poly(ORANGE, 0.009, [[0.36, 0.4], [0.38, 0.24], [0.47, 0.35]]),
      poly(ORANGE, 0.009, [[0.64, 0.4], [0.62, 0.24], [0.53, 0.35]]),
      dot(INK, 0.44, 0.52, 0.016), dot(INK, 0.56, 0.52, 0.016),
      poly(PINK, 0.007, [[0.485, 0.6], [0.515, 0.6], [0.5, 0.63]]),
      arc(INK, 0.007, 0.5, 0.63, 0.07, Math.PI * 0.1, Math.PI * 0.9),
      ln(INK, 0.005, 0.3, 0.6, 0.42, 0.62), ln(INK, 0.005, 0.7, 0.6, 0.58, 0.62),
      ln(INK, 0.005, 0.31, 0.67, 0.42, 0.65), ln(INK, 0.005, 0.69, 0.67, 0.58, 0.65)] },
  { key: 'cachorro', words: ['cachorro', 'cachorra', 'cao', 'cachorrinho'], desc: 'Um cachorro feliz esperando o petisco',
    draw: () => [...ground(), ...sun(), circ(BROWN, 0.01, 0.5, 0.52, 0.23),
      arc(BROWN, 0.014, 0.35, 0.42, 0.13, Math.PI * 0.6, Math.PI * 1.7),
      arc(BROWN, 0.014, 0.65, 0.42, 0.13, -Math.PI * 0.7, Math.PI * 0.4),
      dot(INK, 0.44, 0.48, 0.016), dot(INK, 0.56, 0.48, 0.016),
      circ(INK, 0.008, 0.5, 0.6, 0.045),
      arc(RED, 0.012, 0.5, 0.68, 0.06, 0, Math.PI),
      circ(GRAY, 0.007, 0.78, 0.8, 0.05), ln(GRAY, 0.007, 0.74, 0.84, 0.82, 0.76)] },
  { key: 'foguete', words: ['foguete', 'espaco', 'astronauta', 'lua', 'planeta', 'marte'], desc: 'Um foguete decolando rumo às estrelas',
    draw: () => [star(GOLD, 0.15, 0.15, 0.05), star(GOLD, 0.85, 0.3, 0.04), star(GOLD, 0.2, 0.45, 0.035),
      circ(GRAY, 0.008, 0.86, 0.13, 0.07), circ(GRAY, 0.006, 0.84, 0.11, 0.02),
      poly(RED, 0.01, [[0.5, 0.06], [0.62, 0.34], [0.62, 0.66], [0.38, 0.66], [0.38, 0.34]]),
      circ(SKY, 0.009, 0.5, 0.38, 0.09), dot(INK, 0.5, 0.38, 0.014),
      poly(RED, 0.009, [[0.38, 0.55], [0.26, 0.78], [0.38, 0.72]]),
      poly(RED, 0.009, [[0.62, 0.55], [0.74, 0.78], [0.62, 0.72]]),
      poly(ORANGE, 0.009, [[0.43, 0.68], [0.5, 0.92], [0.57, 0.68]]),
      poly(GOLD, 0.007, [[0.46, 0.68], [0.5, 0.82], [0.54, 0.68]])] },
  { key: 'casa', words: ['casa', 'castelo', 'lar', 'cabana'], desc: 'Uma casinha aconchegante com fumaça na chaminé',
    draw: () => [...ground(), ...sun(), rect(BROWN, 0.01, 0.3, 0.45, 0.4, 0.43),
      poly(RED, 0.011, [[0.24, 0.46], [0.5, 0.2], [0.76, 0.46]]),
      rect(GRAY, 0.008, 0.62, 0.24, 0.07, 0.14),
      arc(GRAY, 0.007, 0.68, 0.16, 0.045, 0, Math.PI * 2), arc(GRAY, 0.006, 0.72, 0.08, 0.035, 0, Math.PI * 2),
      rect(BROWN, 0.009, 0.45, 0.64, 0.11, 0.24), dot(GOLD, 0.53, 0.77),
      rect(SKY, 0.008, 0.34, 0.55, 0.09, 0.11), rect(SKY, 0.008, 0.58, 0.55, 0.09, 0.11)] },
  { key: 'peixe', words: ['peixe', 'aquario', 'tropical'], desc: 'Um peixe nadando todo feliz no fundo do mar',
    draw: () => [wave(SKY, 0.14), wave(BLUE, 0.9),
      arc(ORANGE, 0.011, 0.46, 0.52, 0.26, -Math.PI * 0.55, Math.PI * 0.55),
      arc(ORANGE, 0.011, 0.46, 0.52, 0.26, Math.PI * 0.45, Math.PI * 1.55),
      poly(ORANGE, 0.01, [[0.64, 0.52], [0.82, 0.34], [0.82, 0.7]]),
      dot(INK, 0.36, 0.46, 0.017), arc(INK, 0.007, 0.3, 0.56, 0.05, -Math.PI * 0.4, Math.PI * 0.4),
      arc(RED, 0.008, 0.46, 0.52, 0.16, -Math.PI * 0.5, Math.PI * 0.5),
      circ(SKY, 0.006, 0.24, 0.34, 0.035), circ(SKY, 0.006, 0.3, 0.22, 0.025), circ(SKY, 0.006, 0.18, 0.2, 0.02)] },
  { key: 'tubarao', words: ['tubarao'], desc: 'Um tubarão sorrindo com todos os dentes',
    draw: () => [wave(SKY, 0.16), wave(BLUE, 0.88),
      arc(GRAY, 0.011, 0.48, 0.52, 0.28, -Math.PI * 0.55, Math.PI * 0.55),
      arc(GRAY, 0.011, 0.48, 0.52, 0.28, Math.PI * 0.45, Math.PI * 1.55),
      poly(GRAY, 0.01, [[0.68, 0.52], [0.86, 0.32], [0.86, 0.72]]),
      poly(GRAY, 0.009, [[0.48, 0.28], [0.58, 0.12], [0.62, 0.3]]),
      dot(INK, 0.36, 0.46, 0.016),
      st(INK, 0.007, [[0.26, 0.58], [0.32, 0.64], [0.38, 0.58], [0.44, 0.64], [0.5, 0.58]])] },
  { key: 'carro', words: ['carro', 'formula', 'corrida', 'onibus', 'caminhao'], desc: 'Um carro veloz levantando poeira na estrada',
    draw: () => [...sun(), ln(GRAY, 0.01, 0.03, 0.84, 0.97, 0.84),
      st(GOLD, 0.008, [[0.08, 0.84], [0.2, 0.84]]), st(GOLD, 0.008, [[0.42, 0.84], [0.54, 0.84]]),
      st(GOLD, 0.008, [[0.76, 0.84], [0.88, 0.84]]),
      poly(RED, 0.011, [[0.14, 0.72], [0.16, 0.58], [0.3, 0.56], [0.4, 0.4], [0.64, 0.4], [0.76, 0.56], [0.88, 0.6], [0.88, 0.72]]),
      poly(SKY, 0.008, [[0.43, 0.54], [0.47, 0.44], [0.6, 0.44], [0.68, 0.54]]),
      circ(INK, 0.011, 0.3, 0.74, 0.09), circ(GRAY, 0.007, 0.3, 0.74, 0.04),
      circ(INK, 0.011, 0.72, 0.74, 0.09), circ(GRAY, 0.007, 0.72, 0.74, 0.04),
      ln(GRAY, 0.006, 0.04, 0.6, 0.12, 0.6), ln(GRAY, 0.006, 0.03, 0.67, 0.13, 0.67)] },
  { key: 'arvore', words: ['arvore', 'floresta', 'maca', 'jardim', 'natureza'], desc: 'Uma árvore frondosa cheia de frutas',
    draw: () => [...ground(), ...sun(), rect(BROWN, 0.01, 0.46, 0.58, 0.08, 0.3),
      ln(BROWN, 0.009, 0.5, 0.62, 0.36, 0.48), ln(BROWN, 0.009, 0.5, 0.58, 0.64, 0.44),
      circ(GREEN, 0.01, 0.5, 0.36, 0.26), circ(GREEN, 0.009, 0.32, 0.46, 0.16), circ(GREEN, 0.009, 0.68, 0.46, 0.16),
      dot(RED, 0.42, 0.3, 0.02), dot(RED, 0.58, 0.38, 0.02), dot(RED, 0.48, 0.48, 0.02),
      dot(RED, 0.34, 0.44, 0.018), dot(RED, 0.66, 0.44, 0.018)] },
  { key: 'bolo', words: ['bolo', 'aniversario', 'festa', 'chocolate'], desc: 'Um bolo de aniversário com velinhas acesas',
    draw: () => [ln(GRAY, 0.009, 0.16, 0.86, 0.84, 0.86),
      rect(PINK, 0.01, 0.24, 0.62, 0.52, 0.24), rect(PAPER, 0.008, 0.24, 0.62, 0.52, 0.07),
      rect(SKY, 0.01, 0.32, 0.42, 0.36, 0.2), rect(PAPER, 0.008, 0.32, 0.42, 0.36, 0.06),
      ln(RED, 0.01, 0.4, 0.42, 0.4, 0.3), ln(BLUE, 0.01, 0.5, 0.42, 0.5, 0.28), ln(GREEN, 0.01, 0.6, 0.42, 0.6, 0.3),
      dot(ORANGE, 0.4, 0.26, 0.02), dot(ORANGE, 0.5, 0.24, 0.02), dot(ORANGE, 0.6, 0.26, 0.02),
      dot(RED, 0.36, 0.76, 0.016), dot(RED, 0.5, 0.78, 0.016), dot(RED, 0.64, 0.76, 0.016)] },
  { key: 'coracao', words: ['coracao', 'amor', 'apaixonado', 'beijo'], desc: 'Um coração gigante transbordando de amor',
    draw: () => [heart(RED, 0.5, 0.5, 0.34, 0.013), heart(PINK, 0.5, 0.5, 0.24, 0.009),
      dot(INK, 0.44, 0.46, 0.015), dot(INK, 0.56, 0.46, 0.015),
      arc(INK, 0.008, 0.5, 0.52, 0.08, Math.PI * 0.15, Math.PI * 0.85),
      heart(PINK, 0.16, 0.2, 0.07, 0.008), heart(PINK, 0.85, 0.24, 0.06, 0.008), heart(RED, 0.8, 0.78, 0.08, 0.008)] },
  { key: 'estrela', words: ['estrela', 'noite', 'ceu'], desc: 'Uma estrela brilhante reinando no céu da noite',
    draw: () => [star(GOLD, 0.5, 0.48, 0.32, 0.012), dot(INK, 0.45, 0.46, 0.015), dot(INK, 0.55, 0.46, 0.015),
      arc(INK, 0.008, 0.5, 0.5, 0.07, Math.PI * 0.15, Math.PI * 0.85),
      star(GOLD, 0.16, 0.18, 0.06), star(GOLD, 0.85, 0.2, 0.05), star(GOLD, 0.82, 0.78, 0.06),
      star(PINK, 0.18, 0.8, 0.05), arc(GOLD, 0.009, 0.84, 0.45, 0.09, Math.PI * 0.4, Math.PI * 1.6)] },
  { key: 'flor', words: ['flor', 'flores', 'rosa', 'girassol'], desc: 'Uma flor sorridente tomando sol no jardim',
    draw: () => [...ground(), ...sun(0.14, 0.16),
      ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3;
        return circ(PINK, 0.009, 0.52 + Math.cos(a) * 0.13, 0.36 + Math.sin(a) * 0.17, 0.11); }),
      circ(GOLD, 0.01, 0.52, 0.36, 0.11), dot(INK, 0.485, 0.34), dot(INK, 0.555, 0.34),
      arc(INK, 0.007, 0.52, 0.37, 0.05, Math.PI * 0.15, Math.PI * 0.85),
      ln(GREEN, 0.011, 0.52, 0.47, 0.52, 0.88),
      arc(GREEN, 0.009, 0.44, 0.68, 0.09, Math.PI * 0.9, Math.PI * 1.9),
      arc(GREEN, 0.009, 0.6, 0.76, 0.09, -Math.PI * 0.1, Math.PI * 0.9)] },
  { key: 'barco', words: ['barco', 'navio', 'pirata', 'vela', 'mar', 'oceano'], desc: 'Um barco navegando em mar tranquilo',
    draw: () => [...sun(), wave(BLUE, 0.78), wave(SKY, 0.88),
      poly(BROWN, 0.011, [[0.24, 0.62], [0.78, 0.62], [0.68, 0.78], [0.34, 0.78]]),
      ln(BROWN, 0.01, 0.51, 0.62, 0.51, 0.16),
      poly(PAPER, 0.009, [[0.53, 0.2], [0.53, 0.56], [0.74, 0.56]]),
      poly(RED, 0.009, [[0.49, 0.26], [0.49, 0.56], [0.32, 0.56]]),
      poly(RED, 0.007, [[0.51, 0.16], [0.63, 0.2], [0.51, 0.25]]),
      dot(GOLD, 0.42, 0.7, 0.016), dot(GOLD, 0.54, 0.7, 0.016), dot(GOLD, 0.65, 0.7, 0.016)] },
  { key: 'praia', words: ['praia', 'sorvete', 'verao', 'sol'], desc: 'Um dia de praia com guarda-sol e mar azul',
    draw: () => [...sun(0.84, 0.15, 0.11), wave(BLUE, 0.72), wave(SKY, 0.84),
      ln(GOLD, 0.009, 0.05, 0.94, 0.95, 0.94),
      ln(BROWN, 0.009, 0.36, 0.88, 0.42, 0.42),
      arc(RED, 0.011, 0.42, 0.44, 0.3, Math.PI, Math.PI * 2),
      ln(RED, 0.007, 0.42, 0.16, 0.42, 0.44), ln(RED, 0.007, 0.42, 0.16, 0.24, 0.42), ln(RED, 0.007, 0.42, 0.16, 0.6, 0.42),
      poly(ORANGE, 0.009, [[0.72, 0.62], [0.8, 0.62], [0.76, 0.8]]), circ(PINK, 0.009, 0.76, 0.56, 0.07)] },
  { key: 'aviao', words: ['aviao', 'voando', 'voo', 'asas'], desc: 'Um avião cruzando as nuvens',
    draw: () => [arc(SKY, 0.008, 0.18, 0.82, 0.12, Math.PI, Math.PI * 2), arc(SKY, 0.008, 0.82, 0.86, 0.1, Math.PI, Math.PI * 2),
      arc(BLUE, 0.011, 0.5, 0.46, 0.34, -Math.PI * 0.32, Math.PI * 0.32),
      arc(BLUE, 0.011, 0.5, 0.46, 0.34, Math.PI * 0.68, Math.PI * 1.32),
      poly(BLUE, 0.01, [[0.46, 0.56], [0.3, 0.84], [0.56, 0.62]]),
      poly(RED, 0.009, [[0.2, 0.44], [0.12, 0.24], [0.3, 0.36]]),
      dot(SKY, 0.44, 0.42, 0.018), dot(SKY, 0.55, 0.42, 0.018), dot(SKY, 0.66, 0.42, 0.018),
      ln(GRAY, 0.006, 0.04, 0.52, 0.14, 0.52), ln(GRAY, 0.006, 0.03, 0.6, 0.15, 0.6)] },
  { key: 'passaro', words: ['passaro', 'pombo', 'coruja', 'papagaio'], desc: 'Um passarinho cantando no galho',
    draw: () => [...ground(), ...sun(), ln(BROWN, 0.01, 0.1, 0.78, 0.9, 0.7),
      circ(SKY, 0.011, 0.5, 0.5, 0.22), circ(SKY, 0.01, 0.62, 0.32, 0.13),
      poly(ORANGE, 0.009, [[0.71, 0.32], [0.84, 0.37], [0.71, 0.42]]),
      dot(INK, 0.64, 0.29, 0.016),
      arc(BLUE, 0.01, 0.46, 0.52, 0.13, Math.PI * 0.1, Math.PI * 1.1),
      ln(ORANGE, 0.008, 0.47, 0.71, 0.47, 0.76), ln(ORANGE, 0.008, 0.56, 0.71, 0.56, 0.75),
      arc(INK, 0.006, 0.82, 0.22, 0.05, Math.PI * 0.1, Math.PI * 0.9),
      arc(INK, 0.006, 0.9, 0.18, 0.04, Math.PI * 0.1, Math.PI * 0.9)] },
  { key: 'robo', words: ['robo', 'maquina', 'computador'], desc: 'Um robô simpático acenando para todo mundo',
    draw: () => [...ground(), rect(GRAY, 0.011, 0.34, 0.22, 0.32, 0.3),
      ln(GRAY, 0.008, 0.5, 0.22, 0.5, 0.1), dot(RED, 0.5, 0.08, 0.022),
      circ(SKY, 0.009, 0.44, 0.36, 0.05), circ(SKY, 0.009, 0.56, 0.36, 0.05),
      dot(INK, 0.44, 0.36), dot(INK, 0.56, 0.36),
      st(INK, 0.007, [[0.43, 0.46], [0.47, 0.46], [0.47, 0.43], [0.51, 0.43], [0.51, 0.46], [0.57, 0.46]]),
      rect(BLUE, 0.01, 0.38, 0.54, 0.24, 0.22), heart(RED, 0.5, 0.65, 0.07, 0.008),
      ln(GRAY, 0.011, 0.38, 0.6, 0.24, 0.44), ln(GRAY, 0.011, 0.62, 0.6, 0.76, 0.74),
      ln(GRAY, 0.011, 0.45, 0.76, 0.45, 0.88), ln(GRAY, 0.011, 0.55, 0.76, 0.55, 0.88)] },
  { key: 'pizza', words: ['pizza', 'comida', 'fome', 'lanche'], desc: 'Uma pizza quentinha com muito queijo',
    draw: () => [circ(GOLD, 0.013, 0.5, 0.52, 0.36), circ(ORANGE, 0.009, 0.5, 0.52, 0.3),
      circ(RED, 0.009, 0.4, 0.4, 0.07), circ(RED, 0.009, 0.62, 0.44, 0.07),
      circ(RED, 0.009, 0.48, 0.66, 0.07), circ(RED, 0.009, 0.64, 0.68, 0.055),
      dot(GREEN, 0.52, 0.34, 0.018), dot(GREEN, 0.34, 0.58, 0.018), dot(GREEN, 0.58, 0.56, 0.018),
      arc(GRAY, 0.006, 0.42, 0.12, 0.04, Math.PI * 0.2, Math.PI * 1.2),
      arc(GRAY, 0.006, 0.58, 0.1, 0.04, Math.PI * 0.2, Math.PI * 1.2)] },
  { key: 'bicicleta', words: ['bicicleta', 'bike', 'pedalando'], desc: 'Uma bicicleta passeando pela rua',
    draw: () => [...sun(), ln(GRAY, 0.009, 0.04, 0.86, 0.96, 0.86),
      circ(INK, 0.01, 0.28, 0.7, 0.15), circ(INK, 0.01, 0.72, 0.7, 0.15),
      ln(RED, 0.01, 0.28, 0.7, 0.48, 0.46), ln(RED, 0.01, 0.48, 0.46, 0.66, 0.46),
      ln(RED, 0.01, 0.66, 0.46, 0.72, 0.7), ln(RED, 0.01, 0.48, 0.46, 0.52, 0.7),
      ln(RED, 0.01, 0.28, 0.7, 0.52, 0.7), circ(GRAY, 0.008, 0.52, 0.7, 0.045),
      ln(INK, 0.009, 0.44, 0.42, 0.54, 0.42), ln(INK, 0.009, 0.66, 0.46, 0.7, 0.38),
      arc(INK, 0.008, 0.7, 0.36, 0.05, Math.PI * 0.9, Math.PI * 1.9)] },
  { key: 'chuva', words: ['chuva', 'guarda-chuva', 'guarda chuva', 'tempestade'], desc: 'Alguém se protegendo da chuva com guarda-chuva',
    draw: () => [arc(GRAY, 0.01, 0.5, 0.2, 0.2, Math.PI, Math.PI * 2),
      arc(GRAY, 0.009, 0.34, 0.22, 0.13, Math.PI, Math.PI * 2), arc(GRAY, 0.009, 0.66, 0.22, 0.13, Math.PI, Math.PI * 2),
      ...[0.18, 0.3, 0.42, 0.58, 0.7, 0.82].map(x => ln(BLUE, 0.007, x, 0.34, x - 0.03, 0.46)),
      ...[0.24, 0.36, 0.64, 0.76].map(x => ln(BLUE, 0.007, x, 0.52, x - 0.03, 0.64)),
      arc(RED, 0.012, 0.5, 0.62, 0.3, Math.PI, Math.PI * 2),
      ln(INK, 0.008, 0.5, 0.34, 0.5, 0.84), arc(INK, 0.008, 0.54, 0.84, 0.05, 0, Math.PI),
      ln(RED, 0.006, 0.5, 0.34, 0.3, 0.6), ln(RED, 0.006, 0.5, 0.34, 0.7, 0.6)] },
  { key: 'neve', words: ['neve', 'boneco de neve', 'inverno', 'gelo'], desc: 'Um boneco de neve de cachecol e chapéu',
    draw: () => [ln(SKY, 0.01, 0.05, 0.92, 0.95, 0.92),
      circ(SKY, 0.01, 0.5, 0.72, 0.2), circ(SKY, 0.01, 0.5, 0.42, 0.14),
      rect(INK, 0.009, 0.42, 0.14, 0.16, 0.14), ln(INK, 0.01, 0.36, 0.28, 0.64, 0.28),
      dot(INK, 0.46, 0.4), dot(INK, 0.54, 0.4),
      poly(ORANGE, 0.008, [[0.5, 0.44], [0.62, 0.47], [0.5, 0.49]]),
      arc(RED, 0.014, 0.5, 0.55, 0.13, Math.PI * 0.1, Math.PI * 0.9),
      ln(RED, 0.012, 0.58, 0.58, 0.62, 0.72),
      dot(INK, 0.5, 0.68), dot(INK, 0.5, 0.78),
      ln(BROWN, 0.008, 0.36, 0.66, 0.2, 0.52), ln(BROWN, 0.008, 0.64, 0.66, 0.8, 0.52),
      star(SKY, 0.16, 0.2, 0.045), star(SKY, 0.84, 0.16, 0.04), star(SKY, 0.8, 0.44, 0.035)] },
  { key: 'elefante', words: ['elefante'], desc: 'Um elefante grandão com a tromba levantada',
    draw: () => [...ground(), ...sun(0.12, 0.14),
      arc(GRAY, 0.012, 0.44, 0.52, 0.28, -Math.PI * 0.6, Math.PI * 0.6),
      arc(GRAY, 0.012, 0.44, 0.52, 0.28, Math.PI * 0.4, Math.PI * 1.6),
      circ(GRAY, 0.01, 0.66, 0.42, 0.16), arc(GRAY, 0.01, 0.6, 0.42, 0.11, Math.PI * 0.5, Math.PI * 1.6),
      st(GRAY, 0.013, circPts(0.74, 0.52, 0.14, -Math.PI * 0.4, Math.PI * 0.7, 16)),
      dot(INK, 0.68, 0.38, 0.015),
      ln(GRAY, 0.013, 0.34, 0.74, 0.34, 0.88), ln(GRAY, 0.013, 0.54, 0.74, 0.54, 0.88),
      ln(GRAY, 0.008, 0.2, 0.48, 0.14, 0.66)] },
  { key: 'pinguim', words: ['pinguim'], desc: 'Um pinguim elegante de barriga branca',
    draw: () => [ln(SKY, 0.01, 0.05, 0.92, 0.95, 0.92), star(SKY, 0.16, 0.18, 0.04), star(SKY, 0.84, 0.14, 0.045),
      arc(INK, 0.012, 0.5, 0.52, 0.34, -Math.PI * 0.55, Math.PI * 0.55),
      arc(INK, 0.012, 0.5, 0.52, 0.34, Math.PI * 0.45, Math.PI * 1.55),
      arc(GRAY, 0.009, 0.5, 0.6, 0.22, -Math.PI * 0.55, Math.PI * 0.55),
      arc(GRAY, 0.009, 0.5, 0.6, 0.22, Math.PI * 0.45, Math.PI * 1.55),
      dot(INK, 0.45, 0.34, 0.015), dot(INK, 0.55, 0.34, 0.015),
      poly(ORANGE, 0.008, [[0.47, 0.4], [0.53, 0.4], [0.5, 0.45]]),
      arc(RED, 0.013, 0.5, 0.47, 0.14, Math.PI * 0.1, Math.PI * 0.9),
      ln(ORANGE, 0.01, 0.42, 0.88, 0.48, 0.88), ln(ORANGE, 0.01, 0.54, 0.88, 0.6, 0.88)] },
  { key: 'sapo', words: ['sapo', 'principe'], desc: 'Um sapo de coroa esperando o beijo da princesa',
    draw: () => [...ground(), wave(BLUE, 0.9),
      arc(GREEN, 0.012, 0.5, 0.6, 0.28, Math.PI, Math.PI * 2), ln(GREEN, 0.01, 0.29, 0.6, 0.71, 0.6),
      circ(GREEN, 0.01, 0.38, 0.34, 0.08), circ(GREEN, 0.01, 0.62, 0.34, 0.08),
      dot(INK, 0.38, 0.34, 0.017), dot(INK, 0.62, 0.34, 0.017),
      arc(INK, 0.008, 0.5, 0.52, 0.14, Math.PI * 0.15, Math.PI * 0.85),
      dot(PINK, 0.34, 0.54, 0.02), dot(PINK, 0.66, 0.54, 0.02),
      poly(GOLD, 0.009, [[0.42, 0.24], [0.44, 0.12], [0.5, 0.2], [0.56, 0.12], [0.58, 0.24]])] },
  { key: 'tartaruga', words: ['tartaruga'], desc: 'Uma tartaruga determinada a vencer a corrida',
    draw: () => [...ground(), ...sun(),
      arc(GREEN, 0.012, 0.46, 0.62, 0.28, Math.PI, Math.PI * 2), ln(GREEN, 0.01, 0.25, 0.62, 0.67, 0.62),
      arc(BROWN, 0.008, 0.46, 0.62, 0.18, Math.PI, Math.PI * 2),
      ln(BROWN, 0.007, 0.46, 0.38, 0.46, 0.62), ln(BROWN, 0.007, 0.34, 0.46, 0.58, 0.46),
      circ(GREEN, 0.01, 0.76, 0.56, 0.09), dot(INK, 0.79, 0.53, 0.014),
      arc(INK, 0.006, 0.78, 0.58, 0.04, Math.PI * 0.1, Math.PI * 0.9),
      ln(GREEN, 0.011, 0.34, 0.62, 0.34, 0.78), ln(GREEN, 0.011, 0.58, 0.62, 0.58, 0.78)] },
  { key: 'macaco', words: ['macaco', 'banana'], desc: 'Um macaco arteiro comendo banana',
    draw: () => [...ground(), circ(BROWN, 0.01, 0.32, 0.42, 0.09), circ(BROWN, 0.01, 0.68, 0.42, 0.09),
      ...face(BROWN, 0.5, 0.46, 0.2, 0.011),
      arc(BROWN, 0.008, 0.5, 0.54, 0.11, Math.PI * 0.1, Math.PI * 0.9),
      arc(GOLD, 0.013, 0.78, 0.66, 0.13, Math.PI * 0.9, Math.PI * 1.9),
      arc(GOLD, 0.009, 0.78, 0.66, 0.09, Math.PI * 0.9, Math.PI * 1.9),
      ln(BROWN, 0.01, 0.36, 0.64, 0.24, 0.84), ln(BROWN, 0.01, 0.64, 0.64, 0.72, 0.8),
      st(BROWN, 0.008, circPts(0.2, 0.7, 0.12, Math.PI * 0.2, Math.PI * 1.4, 16))] },
  { key: 'dinossauro', words: ['dinossauro', 'dino'], desc: 'Um dinossauro bonzinho passeando por aí',
    draw: () => [...ground(), ...sun(0.12, 0.14),
      arc(GREEN, 0.012, 0.44, 0.56, 0.3, Math.PI * 0.95, Math.PI * 2.05),
      ln(GREEN, 0.01, 0.22, 0.6, 0.68, 0.6),
      st(GREEN, 0.011, [[0.62, 0.44], [0.72, 0.26], [0.84, 0.28], [0.82, 0.4], [0.7, 0.42]]),
      dot(INK, 0.78, 0.32, 0.015), ln(INK, 0.006, 0.76, 0.38, 0.82, 0.38),
      poly(GREEN, 0.009, [[0.24, 0.56], [0.06, 0.72], [0.26, 0.66]]),
      ...[0.34, 0.44, 0.54].map(x => poly(GOLD, 0.007, [[x, 0.34], [x + 0.04, 0.24], [x + 0.08, 0.34]])),
      ln(GREEN, 0.013, 0.36, 0.6, 0.36, 0.84), ln(GREEN, 0.013, 0.56, 0.6, 0.56, 0.84)] },
  { key: 'borboleta', words: ['borboleta'], desc: 'Uma borboleta colorida voando sobre as flores',
    draw: () => [...ground(), circ(PURPLE, 0.01, 0.32, 0.38, 0.17), circ(PURPLE, 0.01, 0.68, 0.38, 0.17),
      circ(PINK, 0.01, 0.34, 0.62, 0.13), circ(PINK, 0.01, 0.66, 0.62, 0.13),
      dot(GOLD, 0.32, 0.38, 0.025), dot(GOLD, 0.68, 0.38, 0.025),
      ln(INK, 0.014, 0.5, 0.3, 0.5, 0.74), circ(INK, 0.009, 0.5, 0.26, 0.06),
      arc(INK, 0.007, 0.44, 0.18, 0.07, Math.PI * 0.9, Math.PI * 1.8),
      arc(INK, 0.007, 0.56, 0.18, 0.07, Math.PI * 1.2, Math.PI * 2.1),
      dot(PAPER, 0.48, 0.25), dot(PAPER, 0.52, 0.25)] },
  { key: 'abelha', words: ['abelha', 'mel'], desc: 'Uma abelha trabalhadora carregando mel',
    draw: () => [...ground(), circ(GOLD, 0.011, 0.5, 0.52, 0.24),
      arc(INK, 0.013, 0.44, 0.52, 0.2, -Math.PI * 0.55, Math.PI * 0.55),
      arc(INK, 0.013, 0.58, 0.52, 0.2, -Math.PI * 0.55, Math.PI * 0.55),
      arc(SKY, 0.009, 0.42, 0.3, 0.13, Math.PI * 0.9, Math.PI * 2),
      arc(SKY, 0.009, 0.6, 0.3, 0.13, Math.PI, Math.PI * 2.1),
      dot(INK, 0.36, 0.46, 0.016), arc(INK, 0.007, 0.34, 0.54, 0.05, -Math.PI * 0.4, Math.PI * 0.5),
      poly(INK, 0.008, [[0.68, 0.52], [0.8, 0.56], [0.68, 0.6]]),
      st(GRAY, 0.006, [[0.14, 0.66], [0.22, 0.6], [0.14, 0.54], [0.22, 0.48]])] },
  { key: 'fantasma', words: ['fantasma', 'assombrado'], desc: 'Um fantasminha simpático flutuando no ar',
    draw: () => [star(GOLD, 0.14, 0.16, 0.045), star(GOLD, 0.86, 0.2, 0.04),
      arc(GRAY, 0.012, 0.5, 0.44, 0.3, Math.PI, Math.PI * 2),
      ln(GRAY, 0.011, 0.275, 0.44, 0.275, 0.8), ln(GRAY, 0.011, 0.725, 0.44, 0.725, 0.8),
      st(GRAY, 0.01, [[0.275, 0.8], [0.35, 0.7], [0.425, 0.8], [0.5, 0.7], [0.575, 0.8], [0.65, 0.7], [0.725, 0.8]]),
      circ(INK, 0.009, 0.43, 0.42, 0.045), circ(INK, 0.009, 0.57, 0.42, 0.045),
      circ(INK, 0.008, 0.5, 0.56, 0.05), dot(PINK, 0.36, 0.54, 0.02), dot(PINK, 0.64, 0.54, 0.02)] },
  { key: 'montanha', words: ['montanha', 'serra', 'pico'], desc: 'Uma montanha imponente com neve no topo',
    draw: () => [...sun(0.86, 0.14), ln(GREEN, 0.01, 0.03, 0.9, 0.97, 0.9),
      poly(GRAY, 0.011, [[0.14, 0.9], [0.44, 0.22], [0.74, 0.9]]),
      poly(PAPER, 0.008, [[0.37, 0.38], [0.44, 0.22], [0.51, 0.38], [0.47, 0.34], [0.44, 0.4], [0.4, 0.34]]),
      poly(GRAY, 0.01, [[0.52, 0.9], [0.74, 0.42], [0.96, 0.9]]),
      poly(PAPER, 0.007, [[0.68, 0.55], [0.74, 0.42], [0.8, 0.55], [0.77, 0.52], [0.74, 0.57], [0.71, 0.52]]),
      ln(GREEN, 0.009, 0.2, 0.9, 0.2, 0.76), poly(GREEN, 0.008, [[0.15, 0.78], [0.2, 0.66], [0.25, 0.78]])] },
  { key: 'livro', words: ['livro', 'escola', 'historia', 'leitura'], desc: 'Um livro aberto cheio de histórias',
    draw: () => [poly(BLUE, 0.011, [[0.5, 0.3], [0.2, 0.2], [0.2, 0.78], [0.5, 0.88]]),
      poly(BLUE, 0.011, [[0.5, 0.3], [0.8, 0.2], [0.8, 0.78], [0.5, 0.88]]),
      ln(BLUE, 0.009, 0.5, 0.3, 0.5, 0.88),
      ln(GRAY, 0.006, 0.27, 0.36, 0.44, 0.42), ln(GRAY, 0.006, 0.27, 0.48, 0.44, 0.54),
      ln(GRAY, 0.006, 0.27, 0.6, 0.44, 0.66), ln(GRAY, 0.006, 0.56, 0.42, 0.73, 0.36),
      ln(GRAY, 0.006, 0.56, 0.54, 0.73, 0.48), ln(GRAY, 0.006, 0.56, 0.66, 0.73, 0.6),
      star(GOLD, 0.5, 0.14, 0.055)] },
  { key: 'musica', words: ['guitarra', 'violao', 'musica', 'cantando', 'show'], desc: 'Uma guitarra pronta para o show',
    draw: () => [circ(ORANGE, 0.011, 0.42, 0.66, 0.24), circ(ORANGE, 0.011, 0.52, 0.52, 0.17),
      circ(BROWN, 0.009, 0.47, 0.6, 0.08),
      poly(BROWN, 0.01, [[0.58, 0.44], [0.84, 0.14], [0.9, 0.2], [0.64, 0.5]]),
      ln(INK, 0.005, 0.4, 0.72, 0.86, 0.18), ln(INK, 0.005, 0.46, 0.76, 0.89, 0.22),
      ln(GRAY, 0.008, 0.16, 0.3, 0.16, 0.16), circ(GRAY, 0.007, 0.13, 0.32, 0.04),
      ln(GRAY, 0.008, 0.84, 0.62, 0.84, 0.48), circ(GRAY, 0.007, 0.81, 0.64, 0.04)] },
  { key: 'futebol', words: ['bola', 'futebol', 'gol', 'jogador'], desc: 'Uma bola de futebol pronta para o chute',
    draw: () => [...ground(), circ(INK, 0.012, 0.5, 0.52, 0.32),
      poly(INK, 0.009, [[0.5, 0.4], [0.59, 0.47], [0.55, 0.58], [0.45, 0.58], [0.41, 0.47]]),
      ln(INK, 0.007, 0.5, 0.4, 0.5, 0.24), ln(INK, 0.007, 0.59, 0.47, 0.72, 0.42),
      ln(INK, 0.007, 0.55, 0.58, 0.64, 0.72), ln(INK, 0.007, 0.45, 0.58, 0.36, 0.72),
      ln(INK, 0.007, 0.41, 0.47, 0.28, 0.42),
      ln(GRAY, 0.006, 0.06, 0.4, 0.16, 0.4), ln(GRAY, 0.006, 0.05, 0.5, 0.17, 0.5)] },
];
function abstractDraw(seed) {
  const cols = [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE];
  const out = [...sun(0.14, 0.16)];
  cols.forEach((c, i) => out.push(arc(c, 0.011, 0.52, 0.88, 0.62 - i * 0.085, Math.PI, Math.PI * 2)));
  out.push(ln(GREEN, 0.01, 0.04, 0.88, 0.96, 0.88));
  out.push(star(GOLD, 0.84, 0.2, 0.055), star(PINK, 0.72, 0.38, 0.04), heart(PINK, 0.3, 0.42, 0.07, 0.008));
  const spiral = [];
  for (let i = 0; i <= 44; i++) { const a = i / 44 * Math.PI * 5, r = 0.02 + i / 44 * 0.11;
    spiral.push([0.52 + Math.cos(a) * r * 0.75, 0.52 + Math.sin(a) * r]); }
  out.push(st(cols[seed % cols.length], 0.008, spiral));
  return out;
}
function sceneFor(text) {
  const t = ' ' + norm(text) + ' ';
  for (const s of SCENES) if (s.words.some(w => t.includes(w))) return s;
  return null;
}

// ---------- estado e regras ----------
function create(players) {
  if (!Array.isArray(players) || players.length < 3 || players.length > 10)
    throw Error('Telefone Desenhado precisa de 3 a 10 jogadores');
  const n = players.length;
  // Rodadas: até o álbum voltar ao dono (ou teto de 6), sempre ímpar para
  // terminar em frase — a última é o palpite final antes da revelação.
  let rounds = Math.min(n, 6);
  if (rounds % 2 === 0) rounds += 1;
  return {
    n,
    names: players.map(p => String((p && p.name) || 'Jogador').slice(0, 16)),
    phase: 'play',            // play | reveal | done
    round: 0,                 // 0-based
    rounds,
    kind: 'phrase',           // phrase | draw (rodada atual)
    timeLeft: WRITE_TIME,
    roundTime: WRITE_TIME,
    clock: 0,                 // segundos acumulados via tick (ritmo dos bots)
    roundStart: 0,
    albums: players.map((_, i) => ({ owner: i, steps: [] })),
    subs: Array(n).fill(null),       // envio da rodada: {text} | {strokes,hint}
    submitted: Array(n).fill(false),
    votes: Array(n).fill(null),      // índice do álbum votado
    pendingHint: Array(n).fill(null),// dica interna da cena desenhada por bot
  };
}
// Álbum que o jogador p recebe na rodada atual (rotação para o próximo).
const albumOf = (s, p) => ((p - s.round) % s.n + s.n) % s.n;

function startRound(s) {
  s.kind = s.round % 2 === 0 ? 'phrase' : 'draw';
  s.roundTime = s.kind === 'draw' ? DRAW_TIME : WRITE_TIME;
  s.timeLeft = s.roundTime;
  s.roundStart = s.clock;
  s.subs = Array(s.n).fill(null);
  s.submitted = Array(s.n).fill(false);
  s.pendingHint = Array(s.n).fill(null);
}
function autoPhrase(s, album) {
  const used = new Set();
  s.albums.forEach(a => a.steps.forEach(stp => { if (stp.text) used.add(stp.text); }));
  const prev = album.steps.length ? album.steps[album.steps.length - 1].text : null;
  const pool = STARTERS.filter(t => !used.has(t) && t !== prev);
  return pick(pool.length ? pool : STARTERS);
}
function advance(s) {
  for (let p = 0; p < s.n; p++) {
    const album = s.albums[albumOf(s, p)];
    const sub = s.subs[p];
    if (s.kind === 'phrase') {
      const text = sub && sub.text ? sub.text : '';
      album.steps.push({ kind: 'phrase', by: p, text: text || autoPhrase(s, album), auto: !text });
    } else {
      album.steps.push({ kind: 'draw', by: p, strokes: (sub && sub.strokes) || [],
        hint: (sub && sub.hint) || null });
    }
  }
  s.round += 1;
  if (s.round >= s.rounds) {
    s.phase = 'reveal'; s.kind = null;
    s.roundTime = VOTE_TIME; s.timeLeft = VOTE_TIME; s.roundStart = s.clock;
    s.subs = Array(s.n).fill(null); s.submitted = Array(s.n).fill(false);
  } else startRound(s);
}
const allSubmitted = s => s.submitted.every(Boolean);
const allVoted = s => s.votes.every(v => v !== null);
function finish(s) { s.phase = 'done'; s.timeLeft = 0; }

function checkPlayer(s, p) {
  if (!Number.isInteger(p) || p < 0 || p >= s.n) throw Error('Jogador inválido');
}
function cleanStrokes(raw) {
  if (!Array.isArray(raw)) throw Error('Desenho inválido');
  if (raw.length > MAX_STROKES) throw Error('Desenho com traços demais (máximo ' + MAX_STROKES + ')');
  let total = 0;
  return raw.map(tr => {
    if (!tr || typeof tr !== 'object' || !Array.isArray(tr.pts))
      throw Error('Traço inválido no desenho');
    const c = String(tr.c || '');
    if (!/^#[0-9a-fA-F]{6}$/.test(c)) throw Error('Cor inválida no desenho');
    const w = Number(tr.w);
    if (!Number.isFinite(w) || w < 0.001 || w > 0.08) throw Error('Espessura de pincel inválida');
    if (tr.pts.length < 1 || tr.pts.length > MAX_POINTS_STROKE)
      throw Error('Traço com pontos demais no desenho');
    total += tr.pts.length;
    if (total > MAX_POINTS_TOTAL) throw Error('Desenho detalhado demais (pontos em excesso)');
    const pts = tr.pts.map(pt => {
      if (!Array.isArray(pt) || pt.length !== 2) throw Error('Ponto inválido no desenho');
      const x = Number(pt[0]), y = Number(pt[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1)
        throw Error('Ponto fora da folha de desenho');
      return [r3(x), r3(y)];
    });
    return { c: c.toLowerCase(), w: r3(w), pts };
  });
}

function act(s, p, action, args) {
  checkPlayer(s, p);
  args = Array.isArray(args) ? args : [];
  if (action === 'phrase') {
    if (s.phase !== 'play' || s.kind !== 'phrase') throw Error('Agora não é hora de escrever frase');
    if (s.submitted[p]) throw Error('Você já enviou nesta rodada');
    if (typeof args[0] !== 'string') throw Error('Escreva uma frase');
    const text = args[0].replace(/\s+/g, ' ').trim();
    if (text.length > MAX_PHRASE) throw Error('Frase longa demais (máximo ' + MAX_PHRASE + ' caracteres)');
    // Frase vazia é aceita: vira frase sorteada ao fechar a rodada.
    s.subs[p] = { text };
    s.submitted[p] = true;
    if (allSubmitted(s)) advance(s);
  } else if (action === 'draw') {
    if (s.phase !== 'play' || s.kind !== 'draw') throw Error('Agora não é hora de desenhar');
    if (s.submitted[p]) throw Error('Você já enviou nesta rodada');
    const strokes = cleanStrokes(args[0]);
    const hint = s.pendingHint && s.pendingHint[p] ? s.pendingHint[p] : null;
    s.subs[p] = { strokes, hint };
    s.submitted[p] = true;
    if (allSubmitted(s)) advance(s);
  } else if (action === 'vote') {
    if (s.phase !== 'reveal') throw Error('A votação só abre na revelação dos álbuns');
    const idx = args[0];
    if (!Number.isInteger(idx) || idx < 0 || idx >= s.n) throw Error('Álbum inválido para votar');
    if (idx === p) throw Error('Você não pode votar no seu próprio álbum');
    s.votes[p] = idx;   // pode trocar o voto enquanto a revelação estiver aberta
    if (allVoted(s)) finish(s);
  } else {
    throw Error('Ação desconhecida: ' + String(action).slice(0, 24));
  }
}

function tick(s, dt) {
  dt = Number(dt);
  if (!Number.isFinite(dt) || dt <= 0) dt = 0.2;
  if (dt > 5) dt = 5;
  s.clock += dt;
  if (s.phase === 'done') return;
  s.timeLeft -= dt;
  if (s.phase === 'play') {
    if (allSubmitted(s) || s.timeLeft <= 0) advance(s);   // timeout: envia o que houver
  } else if (s.phase === 'reveal') {
    if (allVoted(s) || s.timeLeft <= 0) finish(s);
  }
}

function voteCounts(s) {
  const counts = Array(s.n).fill(0);
  s.votes.forEach(v => { if (v !== null) counts[v] += 1; });
  return counts;
}

function view(s, p) {
  checkPlayer(s, p);
  const counts = voteCounts(s);
  const maxVotes = Math.max(0, ...counts);
  const v = {
    phase: s.phase,
    round: Math.min(s.round + 1, s.rounds),
    rounds: s.rounds,
    kind: s.kind,
    timeLeft: Math.max(0, Math.ceil(s.timeLeft)),
    roundTime: s.roundTime,
    submitted: s.submitted.slice(),
    submittedCount: s.submitted.filter(Boolean).length,
    mySubmitted: !!s.submitted[p],
    prompt: null,             // só o passo anterior do álbum da vez
    votes: counts,
    voted: s.votes.map(x => x !== null),
    myVote: s.votes[p],
    winners: maxVotes > 0 ? counts.map((c, i) => (c === maxVotes ? i : -1)).filter(i => i >= 0) : [],
  };
  if (s.phase === 'play') {
    const album = s.albums[albumOf(s, p)];
    const prev = album.steps[album.steps.length - 1];
    if (prev) {
      v.prompt = prev.kind === 'phrase'
        ? { kind: 'phrase', text: prev.text }
        : { kind: 'draw', strokes: prev.strokes };
    }
  } else {
    // Revelação: álbuns completos, sem a dica interna dos bots.
    v.albums = s.albums.map((a, i) => ({
      owner: a.owner,
      votes: counts[i],
      steps: a.steps.map(stp => stp.kind === 'phrase'
        ? { kind: 'phrase', by: stp.by, text: stp.text, auto: !!stp.auto }
        : { kind: 'draw', by: stp.by, strokes: stp.strokes }),
    }));
  }
  return v;
}

function bot(s, p) {
  if (!Number.isInteger(p) || p < 0 || p >= s.n) return null;
  // Ritmo humano: cada bot "pensa" alguns segundos antes de enviar.
  const waited = s.clock - s.roundStart;
  const seed = (p * 7 + s.round * 13) % 10;
  if (s.phase === 'reveal') {
    if (s.votes[p] !== null || waited < 2 + seed * 0.5) return null;
    let idx = Math.floor(Math.random() * (s.n - 1));
    if (idx >= p) idx += 1;   // nunca no próprio álbum
    return ['vote', [idx]];
  }
  if (s.phase !== 'play' || s.submitted[p]) return null;
  const album = s.albums[albumOf(s, p)];
  const prev = album.steps[album.steps.length - 1];
  if (s.kind === 'phrase') {
    if (waited < 3 + seed * 0.6) return null;
    if (!prev) {   // rodada 1: frase inicial, sem repetir as dos outros álbuns
      const used = new Set();
      s.albums.forEach(a => a.steps.forEach(stp => { if (stp.text) used.add(stp.text); }));
      s.subs.forEach(sub => { if (sub && sub.text) used.add(sub.text); });
      const pool = STARTERS.filter(t => !used.has(t));
      return ['phrase', [pick(pool.length ? pool : STARTERS)]];
    }
    // Descrevendo desenho: se foi outro bot, usa a dica interna da cena.
    if (prev.hint) {
      const scene = SCENES.find(x => x.key === prev.hint);
      if (scene) return ['phrase', [scene.desc]];
    }
    return ['phrase', [pick(GUESSES)]];
  }
  // Desenhar a frase recebida: cena por palavra-chave ou abstrato simpático.
  if (waited < 6 + seed * 0.9) return null;
  const scene = prev && prev.text ? sceneFor(prev.text) : null;
  if (!s.pendingHint) s.pendingHint = Array(s.n).fill(null);
  s.pendingHint[p] = scene ? scene.key : null;
  return ['draw', [scene ? scene.draw() : abstractDraw(p + s.round)]];
}

function over(s) { return s.phase === 'done'; }

module.exports = { title: 'Telefone Desenhado', min: 3, max: 10, create, act, tick, bot, view, over };
