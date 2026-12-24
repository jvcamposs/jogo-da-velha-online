# MAISON 2.1 — pacote de atualização

Copie estes arquivos para a raiz do projeto (a mesma pasta de `server.js`), substituindo os de mesmo nome.
Nenhum jogo existente foi alterado: `games.js`, `sinuca.js`, `core.js`, `style.css` e os demais ficam como estão.

## Arquivos
| Arquivo | Situação | O que faz |
|---|---|---|
| server.js | substitui | carrega `games-plus.js`, libera as 5 páginas novas e faz o jogador virtual da sinuca esperar a animação |
| index.html | substitui | inclui `g-sinuca.js`, novo visual dos cards de Arcade e texto do topo |
| test.js | substitui | testa Sinuca com 2, 3 e 10 jogadores, as páginas novas e o catálogo com 22 itens |
| package.json | substitui | versão 2.1.0 |
| games-plus.js | novo | nova Sinuca (2 a 10) + entradas de Arcade no lobby, sem mexer no games.js |
| sinuca-pro.js | novo | regras e física: Par ou Ímpar (1×1) e Bola da Vez (3 a 10) |
| g-sinuca.js | novo | mesa, mira com bola-fantasma, placar de até 10 jogadores e sons |
| pinball.html, pingpong.html, cobrinha.html, tetris.html, forca.html | novos | jogos de Arcade com som |

## Regras da Sinuca
- **2 jogadores — Par ou Ímpar:** ímpares 1–13 contra pares 2–14. A mesa fica aberta até a primeira bola encaçapada após a saída. Depois de encaçapar todo o seu grupo, encaçape a **15** para vencer. Encaçapar a 15 antes da hora ou com falta perde a partida (na saída ela volta para a mesa).
- **3 a 10 jogadores — Bola da Vez:** acerte primeiro a menor bola da mesa. Cada bola encaçapada vale o seu número; quem encaçapa continua. Em caso de falta, o jogador perde pontos iguais à bola da vez (mínimo 4) e o próximo recebe a bola na mão. Quando a mesa esvazia, vence quem tiver mais pontos.

Depois de copiar: `npm test` e, em seguida, `npm start`.
