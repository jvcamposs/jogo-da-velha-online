MAISON - Kit incremental de Truco e visual UNO/Domino

Este pacote NAO substitui o projeto GitHub. O repositorio publico foi identificado, mas o conteudo dos arquivos nao ficou acessivel para leitura automatica neste ambiente. Portanto nao e seguro afirmar que o patch esta integrado ao servidor atual.

Arquivos:
- truco-rules.js: motor de pedidos 3/6/9/12, aceitar, correr, contra-aumentar, mao de 11.
- maison-table.css: estilos de mesas, cartas UNO e pecas de domino.
- test-truco.js: testes de regras, rodar com node test-truco.js.

Integracao necessaria:
- Conectar truco-rules.js aos eventos de sala do servidor e persistir o estado por partida.
- Bloquear jogadas enquanto houver pedido pendente.
- Exibir pedido para equipe adversaria, com aceitar/correr/aumentar.
- Conectar estilos CSS as cartas e pecas renderizadas no index.html.
- Para mao 11x11, definir regra de mao de ferro conforme variante escolhida.

Nao publicar este kit isoladamente no Render: nao e uma aplicacao completa.
