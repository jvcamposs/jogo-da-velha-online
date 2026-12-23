# MAISON | Projeto completo v2.1

Inclui oito jogos, menu lateral, salas privadas e Batalha Naval 10x10 com navios contínuos e marcação de tiros recebidos.

## Instalação no GitHub / Render

1. Faça backup do repositório atual.
2. Substitua os arquivos da raiz pelos oito arquivos deste pacote. Remova arquivos legados que possam conflitar, como extra-games.js, se não forem mais usados.
3. Render: Build Command `npm install`, Start Command `npm start`.
4. Faça o deploy. O aplicativo Teams já aponta para o endereço Render e não precisa de novo pacote.

## Testes

`npm test` verifica a inicialização de oito jogos, as frotas, as salas, a privacidade das posições inimigas e o recebimento dos tiros do adversário.

## Limitações

Esta versão foi reconstruída de forma independente, pois o código exato da versão publicada não estava disponível para edição. Não é garantia de preservação de todos os recursos do site anterior. Truco, Pôquer, UNO, Dominó, Xadrez e Damas são implementações simplificadas; Pôquer ainda usa vencedor aleatório no fim, sem avaliação real das mãos. Não há bots, persistência das salas após reinício, nem autenticação. Teste no navegador antes de substituir o site em produção.
