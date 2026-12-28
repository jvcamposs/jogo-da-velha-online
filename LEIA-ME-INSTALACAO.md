# MAISON ASPHALT LEGENDS | build original de corrida 3D

## O que é
Nova implementação separada do antigo Neon Rush, com referência de enquadramento e interface em jogos de corrida arcade de rua. Não usa nomes, logotipos, carros ou arquivos do Midnight Club 3. É uma **base 3D jogável**, não uma réplica fotorrealista AAA.

## Testar isoladamente
1. Instale Node.js 20+.
2. Na pasta extraída execute `node demo-server.js`.
3. Abra `http://localhost:3300/a/corrida.html` em Chrome/Edge com WebGL.
4. Clique em CORRER CONTRA BOTS e use W/↑ para acelerar, A/D para virar, Shift para nitro, Espaço para drift, R para reposicionar.

## Instalar no MAISON existente
1. Copie `a/` para a raiz pública do MAISON (mescle com a pasta `a` existente). Não apague os demais jogos.
2. Copie `corrida.js` para a raiz do repositório.
3. No `server.js` existente, depois de criar o objeto HTTP `srv` e depois de registrar outros listeners de upgrade WebSocket, antes de `srv.listen(...)`, adicione a linha `require('./corrida').attach(srv);`. Se o servidor HTTP usa outra variável, passe-a em vez de `srv`.
4. Verifique que o servidor estático do MAISON serve os caminhos `/a/corrida.html`, `/a/corrida-real.js` e `/a/vendor/*.js` com Content-Type JavaScript para `.js`. Se houver lista de arquivos permitidos, inclua-os.
5. No menu MAISON, atualize o link da corrida para `/a/corrida.html` e retire o card antigo Neon Rush. Não substitua o `server.js` ou o `games-plus.js` sem inspecionar sua versão atual.
6. Reinicie o Render e abra duas abas para testar multiplayer com código da sala.

## Efeitos implementados e limites
- Ruído procedural multiescala, mapa normal, rugosidade, AO aproximado em material PBR, equiretangular de ambiente sintético, PCF soft shadows, reflexo planar em baixa resolução em cidade/porto, partículas, cones translúcidos simulando espalhamento volumétrico, bloom e ACES color grading.
- Motion blur **não é blur temporal real**. O efeito de velocidade é por FOV dinâmico e bloom. HDRI é panorama LDR sintético, não um arquivo HDR de captura real.
- Carros são malhas geométricas originais simplificadas; sem modelos GLTF high-poly, fotogrametria, texturas 4K ou física de suspensão. O objetivo de fotorrealismo extremo ainda exige assets licenciados e orçamento de GPU.
- 6 cenários temáticos usam corredor rodoviário gerado em trechos, sem rede viária urbana aberta; circuito significa três segmentos de 1.200 m, não um anel geográfico.
- Simulação de aceleração, direção lateral, nitro, progresso, bots e ranking no servidor, 20 ticks/s; física de colisão e tráfego NPC ainda não implementados. Não anuncie esses recursos como concluídos.
- Desempenho variável; em celulares o reflexo planar e pós-processamento são desativados.

## Referências técnicas
- Three.js r160, distribuído localmente (licença MIT); veja `a/vendor/three.module.js`.
- `Reflector`, `EffectComposer`, `UnrealBloomPass`, `RenderPass` do projeto Three.js.
- Referência estética: Midnight Club 3: DUB Edition, Rockstar San Diego (2005). Nenhum arquivo do jogo foi reutilizado.
