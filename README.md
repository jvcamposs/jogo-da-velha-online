# MAISON · Private Game Club

16 jogos multiplayer em salas privadas + o caça-níquel **Noite das Bruxas** (individual, 1.000 fichas virtuais, sem dinheiro real).

## Jogos
- **Cartas:** Truco Paulista, Pôquer Texas Hold'em, UNO, Buraco
- **Tabuleiro:** Xadrez, Damas, Ludo, Tycoon, Dominó, Jogo da Velha
- **Estratégia:** Batalha Naval, Detetive
- **Festa:** Stop, Bingo, Desenhe e Adivinhe
- **Esporte:** Sinuca 8-Ball
- **Cassino (individual):** Noite das Bruxas → `/bruxas.html`

Todos os jogos multiplayer (exceto Desenhe e Adivinhe) aceitam jogadores virtuais para completar a mesa.

## Rodar localmente
Requer Node.js 18 ou superior. Não há dependências para instalar.
```
node server.js
```
Abra http://localhost:3000

## Testes
```
node test.js
```
Simula partidas com jogadores virtuais em todos os jogos e testa a API HTTP.

## Publicar no Render
1. Envie **o conteúdo desta pasta** para a raiz do repositório no GitHub (o `package.json` precisa ficar na raiz).
2. No Render: New → Web Service → selecione o repositório.
3. Build command: `echo ok` · Start command: `node server.js` (ou use o `render.yaml`).

Observações: as salas ficam em memória (reiniciar o servidor apaga as salas). No plano gratuito do Render o serviço "dorme" após inatividade e leva alguns segundos para acordar. As fichas do caça-níquel ficam salvas no navegador de cada pessoa.
