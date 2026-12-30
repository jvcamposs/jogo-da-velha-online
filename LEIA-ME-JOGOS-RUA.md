# Jogos de Rua do MAISON

Oito jogos 3D derivados da base do Jogo da Paulista (Three.js local, servidor
autoritativo, salas por código até 10, solo com bots, volante + pedais no
celular, sem menu Copiar do iOS, qualidade gráfica selecionável).

Motor compartilhado: `jogos-rua.js` (servidor, WebSocket `/rua-ws?game=<slug>`)
e `a/rua.html` (cliente parametrizado). Cada jogo tem card e página próprios
em `a/<slug>.html`, identidade visual/cenário e regra central própria validada
no servidor:

1. **Motoboy Express** (`motoboy-express`) — todos de moto; coletar no ponto
   verde e entregar no laranja antes do prazo; corredor com bônus.
2. **Fuga na Marginal** (`fuga-na-marginal`) — um fugitivo contra viaturas;
   captura ficando colado por 2 s; 3 rodadas com troca de fugitivo; rio ao lado.
3. **Rei da Baliza** (`rei-da-baliza`) — parar dentro de 4 vagas emolduradas
   por carros estacionados; precisão e tempo pontuam, encostar penaliza.
4. **Entrega em Jundiaí** (`entrega-em-jundiai`) — entregas por bairros
   genéricos com placas, subidas que pesam no motor e rua mais estreita.
5. **Ônibus Lotado** (`onibus-lotado`) — parar nos pontos e embarcar;
   conforto cai com freada/curva brusca e entra na pontuação.
6. **Blitz** (`blitz`) — portões de cones e radares de 60 km/h validados no
   servidor; multa, cone derrubado e radar limpo pontuam.
7. **Drift na Serra** (`drift-na-serra`) — morros verdes e guard-rail;
   derrapagem com freio de mão pontua com combo; sair da pista quebra.
8. **Corrida de Ônibus** (`corrida-de-onibus`) — pontos disputados: o
   primeiro a chegar pega todos os passageiros; os outros pulam o ponto.

Testes: `node test-jogos-rua.js` cobre HTTP/cards/páginas, solo com bots nos
8 via WebSocket, sala multiplayer, a regra central de cada jogo e o pódio.
Não quebrar: `node test-paulista.js` e `npm test` continuam passando.
