# MAISON · Clube privado de jogos

Servidor Node.js **sem dependências externas**. Salas privadas com código de convite, jogo entre aparelhos e bots para completar as vagas.

## Jogos online, com salas e bots (19)
| Mesa de cartas | Tabuleiros | Salão |
|---|---|---|
| Truco Paulista (2 ou 4; duplas 1+3 × 2+4) | Xadrez (regras completas) | **Sinuca (2 a 10 jogadores)** |
| Pôquer Texas Hold'em (2–10) | Damas (regra brasileira) | Stop/Adedonha (2–10) |
| UNO (2–10) | Batalha Naval (10×10, 7 navios) | Bingo (1–10) |
| 21/Blackjack (1–7) | Dominó (2–4) | Memória (2–6) |
| | Ludo (2–4) | **Forca (2–8)** — novo |
| | Magnata (2–6) | **General (2–6)** — novo |
| | Reversi · Jogo da Velha · **Lig 4** — novo | |

Sinuca: com 2 jogadores, Bola 8 (lisas × listradas); de 3 a 10, Bola da Vez (sempre a menor bola, pontos = número da bola, falta desconta).

## Arcade (no próprio aparelho)
Pinball Meia-Noite · Ping Pong (CPU em 3 níveis ou 2 jogadores) · Cobrinha · Noite das Bruxas (caça-níquel com som, créditos fictícios).

## Publicar no GitHub + Render
1. Substitua **todo** o conteúdo do repositório pelos arquivos deste ZIP (mantenha `package.json` e `render.yaml` na raiz).
2. No Render: Build `npm install` · Start `node server.js` (o `render.yaml` já define isso).

## Rodar e testar localmente
```
node server.js        # http://localhost:3000
npm test              # simula partidas com bots em todos os jogos + teste HTTP entre 2 aparelhos
```
Observação: as salas ficam na memória do servidor. No plano gratuito do Render, o servidor dorme sem uso e as salas abertas são perdidas.
