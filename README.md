# MAISON | Private Game Club

Projeto autossuficiente para GitHub + Render. Arquivos: `index.html`, `app.js`, `style.css`, `server.js`, `package.json`, `render.yaml`, `test.js`.

## Publicar
Substitua os arquivos da raiz do repositório GitHub pelos arquivos do ZIP. Remova `extra-games.js` se existir: este projeto não o utiliza. No Render use `npm install` e `npm start`. A porta é `process.env.PORT`.

## Funcionalidades
8 mesas selecionáveis; salas com códigos de convite; sincronização por consulta periódica; Batalha Naval 10x10 com 7 navios contínuos vistos de cima, ocultação da frota adversária e disparos; Jogo da Velha; Truco, Pôquer, UNO, Dominó, Xadrez e Damas.

## Limitações transparentes
Esta é uma reconstrução independente e não uma edição fiel do código anterior do GitHub, que não pôde ser clonado no ambiente. O foco de qualidade é a Batalha Naval. Os demais jogos são **protótipos simplificados**: Truco não tem partida completa até 12 nem mão de 11; Pôquer ainda não avalia mãos e define vencedor aleatório no encerramento; Xadrez e Damas não validam todas as regras; UNO e Dominó não implementam todas as regras oficiais. Não há bots nem persistência após reinício do Render. Não usar para apostas reais. Evite substituir uma versão mais completa em produção sem fazer backup.

## Testes
`npm test` verifica criação das frotas, inicialização das 8 mesas e fluxo HTTP básico. O visual precisa ser validado no navegador e em celular.
