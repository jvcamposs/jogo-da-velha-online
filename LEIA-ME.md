# MAISON · LEIA-ME (memória do projeto)

> **Para quem for retomar este projeto (inclusive a IA): leia este arquivo inteiro antes de mexer em qualquer coisa.**
> Versão **3.1.0** · consolidado em **24/12/2026** · pasta completa pronta para subir no GitHub.

---

## 1. Como trabalhar com o João (preferências confirmadas)

- Responder em **português do Brasil**, direto, sem enrolação. Respostas curtas para perguntas simples; passo a passo detalhado quando ele estiver executando algo técnico.
- Ele quer **arquivos prontos** (ZIP com a pasta completa para subir no Git), não só explicação. **Todo ZIP entregue deve trazer um LEIA-ME** com tudo o que foi desenvolvido (como este) para a IA não perder o contexto.
- **Nunca afirmar que testou algo que não testou.** Dizer com franqueza o que foi verificado (testes automáticos, navegador) e o que não foi (iPhone real, Render).
- **Trabalhar sobre os arquivos dele** (anexos), preservando o que já funciona. Ele já teve retrabalho porque arquivos foram reconstruídos do zero ou misturados de versões diferentes.
- O ambiente de execução da IA é **reiniciado com frequência**: arquivos criados em uma conversa somem. Os anexos do usuário são a fonte confiável. Pelo sandbox, **GitHub e Render dão erro 403** (não dá para baixar o repositório); por isso ele anexa os arquivos.
- Ele usa o jogo em **desktop e celular (iPhone/Safari)**. Tudo precisa funcionar nos dois, com toque.
- Gosta de visual elegante (verde-feltro + dourado, tema "clube privado"), com **som e música** em todos os jogos.

**Endereços (informados pelo usuário em conversas anteriores):**
- Repositório: `https://github.com/jvcamposs/jogo-da-velha-online`
- Render: `https://jogo-da-velha-online-0s2d.onrender.com`
- Existe também um app do Teams ("MAISON") que aponta para o Render; não depende deste código.

---

## 2. O que é

Clube de jogos online com **salas privadas por código/link**, **jogadores virtuais (CPU)**, **arenas ao vivo** (WebSocket), **arcade** e o caça-níquel **Noite das Bruxas** (fichas virtuais, sem dinheiro real).
Servidor **Node.js 18+ sem nenhuma dependência** (HTTP + WebSocket implementados à mão). Sem banco de dados: as salas ficam **na memória** (reiniciar o servidor apaga as salas).

```
node server.js    # http://localhost:3000
npm test          # regras (CPU contra CPU) + API HTTP + salas ao vivo
```

---

## 3. Estrutura de arquivos (tudo na raiz do repositório, exceto a pasta `a/`)

> **Importante:** a pasta `a/` precisa existir **com esse nome** (o servidor serve `/a/...`). Os demais arquivos ficam na raiz, ao lado de `package.json`.

| Arquivo | Função |
|---|---|
| `server.js` | HTTP + API REST das mesas, serve estáticos, injeta o ajuste de celular em `/bruxas.html`, anexa o WebSocket |
| `ws.js` | Servidor WebSocket mínimo (RFC 6455) |
| `live.js` | Salas **em tempo real**: Ping Pong, Tetris Batalha, Pinball duelo, Serpentes.io |
| `games.js` | Catálogo **original** das mesas (16 jogos) e `META`. Não editar sem necessidade |
| `games-plus.js` | Extensões sobre `games.js`: Sinuca 2–10, Forca online, **próxima mão automática**, Cubo Mágico, jogos-mesa, entradas de páginas (`/a/`) no catálogo |
| `jogos-mesa.js` | Motores de **Lig 4, General, Reversi, Memória, 21 (Blackjack)** |
| `cubo.js` | Motor do **Cubo Mágico** (54 adesivos, movimentos U D R L F B M E S) |
| `forcaon.js` | Motor da **Forca online** (turnos, 5 rodadas) |
| `sinuca.js` (antigo) / `sinuca-pro.js` (atual) | Física da sinuca: o `-pro` é o usado (2 jogadores = Par ou Ímpar; 3–10 = Bola da Vez) |
| `truco.js poker.js uno.js buraco.js domino.js xadrez.js dama.js ludo.js tycoon.js velha.js naval.js detetive.js stop.js bingo.js desenho.js` | Motores dos jogos originais |
| `core.js` | Cliente do lobby (**menu em lista**), sala de espera, polling, `M.act`, `M.register` |
| `g-classic.js g-cards.js g-boards.js g-extra.js` | Telas dos jogos originais (g-boards inclui os ícones de bomba/água da Batalha Naval) |
| `g-sinuca.js` | Tela da Sinuca (taco por clique/Espaço, vermelhas × amarelas, sons) |
| `g-cubo.js` | Tela do Cubo Mágico (3D em CSS, **arrastar para girar camadas**) |
| `g-mesa.js` | Telas de Lig 4, General, Reversi, Memória, 21 |
| `g-plus.js` | Forca online (tela), sons nas mesas, contagem da próxima mão |
| `style.css` | Estilos de tudo (inclui blocos: Batalha Naval, Cubo, Menu em lista, jogos-mesa `.x-`) |
| `index.html` | Lobby + mesa; carrega os scripts na ordem certa (**a ordem importa**) |
| `bruxas.html` | Caça-níquel (arquivo grande com imagens embutidas; **não é alterado**, só recebe injeção em tempo de execução) |
| `a/kit.js` `a/kit.css` `a/kit-music.css` | Kit compartilhado: sons, música procedural, **playlist (Spotify/Deezer/YouTube)**, conexão WebSocket, painel de sala |
| `a/bruxas-fix.js` | Ajuste de celular da Noite das Bruxas (injetado pelo servidor) |
| `a/pinball.html` | Pinball: 3 mesas + duelo online |
| `a/pingpong.html` `a/tetris.html` `a/slither.html` `a/pacman.html` `a/cobrinha.html` `a/forca.html` | Páginas de arcade e arenas ao vivo |
| `test.js` | Testes automáticos |
| `render.yaml` `package.json` `.gitignore` `README.md` | Deploy e metadados |

**Ordem dos scripts no `index.html` (não alterar):** `kit.js` → `core.js` → `g-classic` → `g-cards` → `g-boards` → `g-extra` → `g-cubo` → `g-mesa` → `g-sinuca` → `g-plus`. (Um `index.html` sem `g-cubo.js`/`g-mesa.js` faz a mesa ficar em "Carregando…" — foi exatamente o bug do Cubo.)

---

## 4. Catálogo (31 itens no `/api/games`)

| Categoria | Jogo | Como entra |
|---|---|---|
| Cartas | Truco Paulista (2 ou 4; duplas 1+3 × 2+4) · Pôquer Texas Hold'em (2–10) · UNO (2–8) · Buraco (4) · 21/Blackjack (1–7) | sala + CPU |
| Tabuleiro | Xadrez · Damas · Ludo (2–4) · Tycoon (2–6) · Dominó (2–4) · Jogo da Velha · Lig 4 · Reversi | sala + CPU |
| Estratégia | Batalha Naval · Detetive (3–6) · **Cubo Mágico Solo** · **Cubo Mágico Multiplayer** (2–10) | sala (+CPU) |
| Festa | Stop · Bingo · Desenhe e Adivinhe (sem CPU) · Forca online (2–8) · General (2–6) · Memória (2–6) | sala |
| Esporte | **Sinuca** 2–10 | sala + CPU |
| Ao vivo | Serpentes.io (até 16 + CPUs) · Tetris Batalha (2–6) · Pinball (solo ou duelo) · Ping Pong (CPU, 2 no aparelho ou online 1×1) | página própria `/a/…` |
| Arcade | Come-Come (estilo Pac-Man) · Cobrinha · Forca (solo/dupla no aparelho) | página própria |
| Cassino | Noite das Bruxas (individual) | `/bruxas.html` |

O **menu** (`core.js`) agrupa por categoria, tem busca e chips com contagem. Um jogo pode ter `variants` no `META` (ex.: Cubo Solo/Multiplayer): cada variante vira uma linha própria, com seu botão.

---

## 5. Arquitetura

### 5.1 Mesas (REST + polling) — `server.js`
Rotas `POST`: `/api/create {game,players,bots,name}` · `/api/join {code,name}` · `/api/state {code,token}` · `/api/action {code,token,action,args}` · `/api/bots` · **`/api/start`** (início antecipado) · `/api/version`. `GET`: `/api/games` (catálogo) · `/health`.
Cada pessoa recebe um `token` por assento. O cliente consulta `/api/version` a cada ~0,9 s e só pede `/api/state` quando a versão muda.

**Contrato de um jogo de mesa** (módulo `.js`):
```js
module.exports = {
  title, min, max,
  create(n, names) -> state          // estado 100% JSON (é clonado a cada ação)
  turn(s) -> índice|null  ·  over(s) -> bool
  view(s, p) -> o que o jogador p pode ver
  actions: { nome(s, p, [args]) {…} }  // lançam Error('mensagem') se inválido
  bot(s, p) -> [[ação,[args]], …]|null // candidatas, a 1ª válida é usada
  tick(s) -> bool                       // opcional: relógio do jogo (retorna true se mudou)
  flexStart: true                       // opcional: anfitrião pode começar antes de encher
}
```
Cliente: `M.register('id', { render(v, s) {…} })`, botões `data-a="ação" data-args='[…]'` (o `core.js` chama `M.act`).

**Início da partida:** só começa quando todos os assentos estão ocupados — exceto jogos com `flexStart` (Cubo): o anfitrião vê **“Começar agora com N jogadores”** (`/api/start`), que fecha a sala com quem já entrou.
**Mensagens de entrada:** sala individual → “Esta é uma sala individual…”; partida em andamento → “A partida já começou…”; senão “Sala cheia”.

### 5.2 Ao vivo (WebSocket `/ws`) — `live.js` + `a/kit.js`
Cliente → servidor: `hello{game,code,name,token}` · `ping` · `bot` · `kick` · `start`/`again` (anfitrião) · **`opt{map}`** (anfitrião escolhe a mesa do duelo de Pinball) · `in{…}` (entrada do jogo).
Servidor → cliente: `welcome` · `room{players,phase,host,opts}` · `s` (snapshot) · `go` · `g` (lixo do Tetris) · `atk` · `ko` · `opp` (placar/posição do adversário no Pinball) · `over` · `err`.
Jogos: `pingpong` (servidor autoritativo, 30 Hz), `tetris` (clientes simulam com a mesma semente; servidor distribui lixo), `pinball` (cada cliente simula a sua mesa; servidor relaya o estado e decide o vencedor aos 3 min), `slither` (arena autoritativa; sala pública `ARENA`).
`MAISON_PIN_MS` (variável de ambiente) encurta o duelo de Pinball — **só para testes**.

### 5.3 Kit de páginas (`a/kit.js` → `window.MaisonKit`)
`tone/noise/seq` (efeitos), `Music` (trilha procedural por tema), `musicBar` (botão ♫: liga/desliga trilha e efeitos; **playlist** por link Spotify/Deezer/YouTube/YT Music em player embutido), `connect/onlinePanel` (sala ao vivo), `REC` (recordes no `localStorage`), `fit`.

### 5.4 Noite das Bruxas no celular
O servidor injeta `a/bruxas-fix.js` (+ kit de música) antes de `</body>` ao servir `/bruxas.html`. O fix centraliza o palco 960×720 com `translate(-50%,-50%) scale(s)` (a causa do corte era o `display:grid` empurrando o palco para a direita), e em celular em pé mostra uma **barra grande LINHAS · APOSTA · GIRAR** que aciona os botões reais do jogo.

---

## 6. Regras e decisões por jogo

- **Sinuca** — 2 jogadores: **Par ou Ímpar** (ímpares **vermelhas** × pares **amarelas**, a **15 preta** decide; 15 antes da hora perde; na saída ela volta à mesa). 3–10: **Bola da Vez** (acertar primeiro a menor bola; bola vale seu número; falta = −(bola da vez, mín. 4) e bola na mão). **Sem botão “Tacar”**: segurar clique/Espaço carrega a força (sobe e desce), soltar taca; puxar o mouse para trás também define a força; toque rápido usa a barra de força. CPU espera a animação terminar.
- **Cubo Mágico** — 3 min por rodada, mesmo embaralhamento para todos, 5 s de contagem, pontuação 10/8/6… por ordem de resolução, recordes. Servidor valida cada giro. **Gestos:** arrastar uma peça gira a camada dela (mouse: clicar e mover; celular: tocar e mover; ~20 px). Botões U D R L F B **M E S** (+ ' e 2) e teclado são alternativa. Arrastar o fundo gira a visão. Verificado: 100% de acerto de direção para peças na linha do arrasto (5.304 casos simulados) e teste real com mouse no navegador.
- **Pinball** — 3 mesas (Meia-Noite, Vulcão, Galáxia Neon), 3 bolas, multiplicador até 5×, alvos de queda, cratera (Vulcão), **multibola** (Galáxia). **Bola presa:** a guia do estilingue agora encosta no pivô do flipper (antes havia um degrau); há empurrão automático após ~1,5 s parada. **Duelo:** 3 min, duas mesas na tela, bolas infinitas, anfitrião escolhe a mesa. Loop com **passo fixo de 60 Hz** (a velocidade não depende da taxa de atualização da tela).
- **Batalha Naval** — acerto = bomba explodindo (SVG), água = X com ondas; marcadores centralizados na casa.
- **Truco/Pôquer/UNO/Dominó** — após cada mão/rodada, **avançam sozinhos** (3,5–5,5 s); o botão “próxima” continua com contagem.
- **Lig 4, General, Reversi, Memória, 21** — adicionados nesta versão; CPUs jogam.
- **Magnata (estilo Banco Imobiliário)** existiu só em um projeto reconstruído antes e **não está aqui**; o **Tycoon** (original) cumpre esse papel.

---

## 7. Histórico — o que foi desenvolvido em 24/12/2026

1. Sinuca para **até 10 jogadores** (Par/Ímpar no 1×1; Bola da Vez de 3 a 10), nova física, mira com bola-fantasma, sons; depois taco por clique/Espaço, sem botão Tacar, bolas vermelhas/amarelas.
2. **Truco e Pôquer** (e UNO e Dominó) passam a próxima mão sozinhos.
3. Novos jogos: **Pinball, Ping Pong, Cobrinha, Tetris, Forca, Come-Come, Serpentes.io (estilo slither)**; **online**: Ping Pong 1×1, **Tetris Batalha** (até 6), **Forca online** (2–8), **Pinball duelo** (2 mesas, 3 min).
4. **Sons e músicas** em todos os jogos; **playlist** por link (Spotify/Deezer/YouTube).
5. Visual mobile em todas as páginas; **Noite das Bruxas** corrigida no celular (+ barra de toque).
6. **Batalha Naval:** marcadores centralizados com bomba/explosão.
7. **Cubo Mágico** (solo e multiplayer até 10, 3 min) + **giro por arrasto** (mouse e dedo) + camadas do meio M/E/S.
8. **Pinball:** 3 mesas novas, correção da bola presa, tamanho da tela; volta o duelo online junto das 3 mesas.
9. **Menu em lista** (categorias, busca, badges, Solo/Multiplayer separados).
10. **Lig 4, General, Reversi, Memória, 21** portados para o framework.

**Bugs encontrados e causas (para não repetir):**
- *Cubo "Carregando…"*: o `index.html` publicado não incluía `g-cubo.js` (um `index.html` mais novo sobrescreveu o que tinha o script). Agora `core.js` mostra um aviso claro se o módulo de tela não carregar.
- *Cubo "Sala cheia" para convidado*: a sala era criada com **1 vaga** (padrão). Agora Solo (1 vaga, fechada, com mensagem explicativa) e Multiplayer (2–10, início antecipado) são entradas separadas.
- *Sinuca com botão Tacar / cores antigas*: o site publicado ainda usava a Sinuca antiga (`g-classic.js`); a nova tela vive em `g-sinuca.js` (carregada depois e que a substitui).
- *Bruxas cortada no iPhone*: palco centralizado por `grid` com 960 px de largura (ver 5.4).
- *Pinball bola presa*: degrau entre guia e flipper (ver 6).
- *Física por quadro*: em telas 120/144 Hz o Pinball rodava rápido; corrigido com passo fixo.

---

## 8. Testes (`npm test`)

Cobrem: partidas completas CPU×CPU de todas as mesas; Cubo (permutações, M/E/S, solução, solo fechado, início antecipado, mensagens); Forca online; Lig 4/General/Reversi/Memória/21; catálogo e arquivos servidos (inclui `/a/…`); salas ao vivo (Ping Pong, Serpentes.io, Tetris Batalha, Pinball com escolha de mesa).
**Não cobrem** (feitos à mão com navegador automatizado nesta data): aparência, gestos do Cubo, layout de celular. **Não testado:** iPhone/Android reais, Render em produção, desempenho com muitos jogadores simultâneos.

---

## 9. Limitações e ideias pendentes

- Salas em memória; no plano gratuito do Render o serviço “dorme” e as salas se perdem.
- Playlist: os serviços exigem apertar ▶ no player embutido; Spotify sem login toca só prévias; a música reinicia ao trocar de página.
- **Pendente (perguntado, não implementado):** upload de **MP3** próprio como música de fundo (biblioteca local com play/pausa/próxima).
- Possíveis evoluções: Cubo com cronômetro de inspeção e modo 2×2/4×4; ranking global; Pinball online com mais mesas.

---

## 10. Como adicionar um jogo novo

**Mesa (turnos):** crie `meujogo.js` (contrato do item 5.1) → registre em `games-plus.js` (`games.meujogo=require('./meujogo'); META.meujogo={id,cat,ic,title,desc,min,max,bots,def}`) → crie a tela `g-meujogo.js` com `M.register('meujogo',{render(v,s){…}})` → inclua `<script src="/g-meujogo.js">` no `index.html` (antes de `g-sinuca.js`) → teste no `test.js`.
**Página própria:** crie `a/meujogo.html` (use `a/kit.js`/`kit.css`) → adicione `page('meujogo',cat,ícone,título,desc,tag)` em `games-plus.js`. Para jogos **ao vivo**, adicione o módulo em `live.js` (`GAMES`).

---

## 11. Publicar

1. Substitua o conteúdo do repositório pelos arquivos deste ZIP (**raiz** + pasta `a/`; `package.json` e `render.yaml` na raiz).
2. O Render faz o deploy sozinho (comando: `node server.js`). Se algo ficar antigo, use *Clear build cache & deploy* e **Ctrl+F5** no navegador.
3. Confira `…/health` (deve responder `{"ok":true,…}`) e abra o lobby.
