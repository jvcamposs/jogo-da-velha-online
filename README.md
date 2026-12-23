# MAISON | Private Game Club — versão 4.0 (16 jogos)

Servidor Node.js sem dependências externas. Salas privadas com código de 5 letras, link de convite e **jogadores virtuais** em 15 dos 16 jogos.

## Jogos
| Categoria | Jogo | Jogadores | Observações |
|---|---|---|---|
| Cartas | Truco Paulista | 1×1 ou 2×2 | vira, manilhas, truco/seis/nove/doze, mão de 11 e mão de ferro |
| Cartas | Pôquer Texas Hold'em | 2–10 | 1.000 fichas, blinds 10/20, all-in, potes laterais |
| Cartas | UNO | 2–8 | grito de UNO e acusação, placar até 500 |
| Cartas | Buraco | 4 (duplas) | dois baralhos, morto, canastras limpa/suja, batida |
| Tabuleiro | Xadrez | 2 | todas as regras (roque, en passant, promoção, mate, afogamento, 50 lances, repetição) |
| Tabuleiro | Damas | 2 | damas brasileiras: captura obrigatória pela maioria, damas voadoras |
| Tabuleiro | Ludo | 2–4 | casas seguras, capturas, jogada extra |
| Tabuleiro | Tycoon | 2–6 | imóveis, casas/hotel, leilão, hipoteca, Detenção, eventos, negociação |
| Tabuleiro | Dominó | 2–4 | duplo-seis, batida e jogo trancado, até 100 pontos |
| Tabuleiro | Jogo da Velha | 2 | placar de rodadas |
| Estratégia | Batalha Naval | 2 | 10×10, 7 navios, radar, último disparo do adversário destacado |
| Estratégia | Detetive | 3–6 | dedução, sugestões, refutações, acusação e caderno |
| Festa | Stop | 2–12 | 5 categorias, letra sorteada, dicionário e revisão do anfitrião |
| Festa | Bingo | 2–30 | cartelas por coluna, sorteio do anfitrião, conferência |
| Festa | Desenhe e Adivinhe | 2–12 | desenho ao vivo, dicas, chat (sem jogadores virtuais) |
| Esporte | Sinuca 8-Ball | 2 | física, mira/força, faltas, bola na mão |

## Publicar no GitHub + Render (mesmo serviço que já está no ar)
1. **Extraia o ZIP** e envie os arquivos **soltos, na raiz** do repositório (arraste todos para *Add file → Upload files*). Não há pastas.
2. Substitua os arquivos com o mesmo nome (`index.html`, `server.js`, `package.json`, `render.yaml`) e faça *Commit changes*.
3. O Render refaz o deploy sozinho (Build `npm install`, Start `npm start`, health check `/health`). O endereço continua o mesmo, então o app do Teams não precisa ser reinstalado.
4. Arquivos antigos que não existem neste pacote (ex.: `extra-games.js`) podem ser apagados; não são usados.

## Rodar localmente
`npm start` e abra http://localhost:3000. Testes: `npm test` (regras, partidas completas entre bots, integração HTTP).

## Limitações
- **Salas ficam na memória:** se o Render reiniciar ou o plano gratuito hibernar, as partidas em andamento são perdidas. Sem contas nem histórico.
- Jogadores virtuais usam heurísticas simples; não são adversários fortes (exceto na Velha).
- Regras simplificadas de propósito: Tycoon termina em 60 rodadas (vence o maior patrimônio) e não troca imóvel por imóvel; Dominó é individual e sem “carroça-spinner”; Buraco aceita só sequências; Detetive não usa dados (o jogador escolhe o cômodo); Ludo sem regra dos três 6; Sinuca sem efeito na bola; UNO sem desafio do +4 nem empilhamento; Stop tem dicionário pequeno (o anfitrião aprova palavras fora dele).
- Testado em Chromium (desktop e tela de celular) com testes automáticos. **Não foi testado** no Render, no Teams nem em aparelhos reais.
- Jogos e nomes pertencem aos respectivos detentores; este projeto usa tabuleiros, textos e artes próprios.
