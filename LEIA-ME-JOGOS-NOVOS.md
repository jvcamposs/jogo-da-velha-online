# Jogos novos do MAISON

Quatro jogos totalmente diferentes de dirigir, criados a pedido do João depois
da remoção dos 8 Jogos de Rua (parecidos demais com o Jogo da Paulista, que
segue no hub).

- **Cozinha Caótica** (`/a/cozinha-caotica.html`) — cooperativo 2–4 (solo com
  bots ajudantes): pedidos com paciência, estações de cortar/fritar/montar/
  servir, combo, corações e estrelas em partidas de 3 minutos.
- **Defesa da Torre** (`/a/defesa-da-torre.html`) — estratégia em tempo real
  1–4: torres de flecha/canhão/gelo/raio e espinhos, upgrades, venda, 12
  ondas sincronizadas, mapa próprio por jogador e ranking.
- **Escape Room** (`/a/escape-room.html`) — cooperativo 1–6 de enigmas contra
  o relógio: "A Biblioteca do Faroleiro", 7 etapas encadeadas, códigos
  sorteados por partida, inventário e registro coletivos, 3 dicas.
- **Telefone Desenhado** (`/a/telefone-desenhado.html`) — festa 3–10 (solo com
  bots): frase → desenho → frase em álbuns rotativos, revelação e votação no
  álbum mais engraçado. Bots escrevem frases e desenham cenas por código.

Arquitetura: `novos.js` (salas por código, lobby, bots, tick e broadcast
autoritativo via WebSocket `/novos-ws`), um módulo de regras por jogo
(`novos-cozinha.js`, `novos-torre.js`, `novos-escape.js`,
`novos-telefone.js`), cliente compartilhado `a/novos.html` + `a/novos.js` e
um renderizador por jogo (`a/novos-<jogo>.js`). Testes: `node test-novos.js`.
