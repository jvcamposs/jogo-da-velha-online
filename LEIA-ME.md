# Asphalt Legends – instalação no MAISON
Por que não abria: os arquivos ficavam em /a/vendor/ e tinham nomes com pontos/maiúsculas.
O server.js do MAISON só serve /a/nome-simples.js (regex ASTATIC), então o Three.js dava 404 e o menu ficava vazio.
Agora tudo está direto em /a/ com nomes compatíveis.

1. Copie todo o conteúdo da pasta `a/` para a pasta `a/` do repositório (substitua corrida.html).
2. Substitua `corrida.js` na raiz.
3. O server.js precisa ter, antes do `return srv`:  live.attach(srv);require('./corrida').attach(srv);
4. Pode apagar a pasta a/vendor e o antigo a/corrida-jogo.js, se existirem.
5. Commit + deploy no Render. Teste local isolado: `node demo-server.js` → http://localhost:3300
