# MAISON 3.0 — pacote de atualização

Copie tudo para a **raiz** do projeto (onde está o `server.js`), incluindo a pasta **`a/`**, substituindo os arquivos de mesmo nome.
Os módulos originais (`games.js`, `truco.js`, `poker.js`, `uno.js`, `domino.js`, `sinuca.js`, `core.js`, `style.css`, `g-*.js` antigos e `bruxas.html`) **não são alterados**.
Se você aplicou a versão 2.1, pode apagar da raiz `pinball.html`, `pingpong.html`, `cobrinha.html`, `tetris.html` e `forca.html` (agora ficam em `a/`).

| Arquivo | Situação | Função |
|---|---|---|
| server.js | substitui | WebSocket `/ws`, pasta `/a/`, ajuste de celular do Noite das Bruxas |
| index.html | substitui | sons, trilha, playlist, layout de celular, novos scripts |
| test.js · package.json | substituem | testes das novidades · versão 3.0.0 |
| games-plus.js · sinuca-pro.js | substituem (2.1) | Sinuca 2–10, Forca online, próxima mão automática, catálogo |
| g-sinuca.js | substitui (2.1) | taco por clique/Espaço, vermelhas × amarelas |
| ws.js · live.js | novos | salas em tempo real (Ping Pong, Tetris Batalha, Pinball duelo, Serpentes.io) |
| forcaon.js · g-plus.js | novos | Forca online · sons nas mesas e contagem da próxima mão |
| a/ | nova pasta | kit de som/música/playlist e as páginas de Arcade/Ao vivo |

Depois: `npm test` e `npm start`. No Render, nada muda (Node 18+). Salas ao vivo usam WebSocket, que o Render suporta.
