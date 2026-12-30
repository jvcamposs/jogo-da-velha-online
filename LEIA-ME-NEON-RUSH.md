# NEON RUSH: corrida arcade do MAISON

Substitui o Midnight Rush. Usa a mesma rota (`/a/corrida.html`), o mesmo card (`pg-corrida`) e o mesmo servidor (`require('./corrida').attach(srv)`). O `server.js` não muda.

## Arquivos
| Arquivo | O que faz |
|---|---|
| `corrida.js` | Servidor WebSocket em `/corrida-ws`, sem dependências. Cria as salas e roda o loop de 20 Hz. |
| `a/corrida-pistas.js` | Núcleo usado pelo servidor e pelo navegador: 6 mapas, tráfego, bots e regras da sala (servidor autoritativo). |
| `a/corrida-jogo.js` | Cliente: gráficos, física arcade, HUD, minimapa, áudio, controles e rede. |
| `a/corrida.html` | Telas (menu, lobby, HUD, resultado) e CSS. |
| `a/three-r160.js` | Three.js r160 (MIT) servido pelo próprio MAISON, sem CDN. |
| `test-corrida.js` | Testes: `node test-corrida.js` |

## Instalação no repositório
1. Copie estes arquivos para a raiz do projeto, mantendo a pasta `a/`. Substitua os que já existirem.
2. Apague os arquivos antigos que não são mais usados: `instalar-corrida.js` e `LEIA-ME-MIDNIGHT-RUSH.md`.
3. No `games-plus.js`, troque a linha `pg-corrida` pela versão do arquivo `games-plus.js` deste pacote (muda só o nome e a descrição do card).
4. O `server.js` continua com `live.attach(srv);require('./corrida').attach(srv);return srv;}`.
5. Rode `node test-corrida.js`, faça commit e push. O Render publica sozinho.

## Rodar localmente
`npm start` (ou `node server.js`) e abra `http://localhost:3000/a/corrida.html`.

## Jogo
- **Mapas:**
  - Centro Neon (rua com chuva)
  - Rodovia Aurora (4 faixas, alta velocidade)
  - Lago Congelado (gelo com neve e aurora)
  - Cânion Poeira (terra, deserto)
  - Porto Neon (docas com contêineres)
  - Serra das Curvas (montanha com subidas)
- **Modos:** Circuito (3 voltas) ou Sprint (1 volta), com 6 checkpoints por volta.
- **Corredores:** até 10, entre humanos e bots. O modo "Solo contra bots" roda inteiro no navegador e funciona mesmo sem servidor.
- **Física arcade:** nitro (Shift/Espaço) e freio de mão para drift (Ctrl/C). O nitro recarrega com drift e com quase-batidas no tráfego. Há colisões com faíscas e perda de velocidade, e o R reposiciona o carro na pista.
- **Tráfego civil:** é determinístico (mesma posição no servidor e em todos os clientes). Os bots desviam dele.
- **HUD:** posição, volta, tempo, melhor volta, velocímetro com marcha, barra de nitro, seta do próximo checkpoint, minimapa giratório, ranking ao vivo, contagem 3-2-1-GO e tela de resultado. O recorde pessoal fica salvo no navegador.
- **Online:** salas com código de 5 letras e link de convite. No lobby, cada piloto escolhe carro e cor (cores não se repetem) e marca "pronto". O anfitrião escolhe mapa, modo e bots e pode iniciar a corrida.
- **Servidor autoritativo:** decide largada, checkpoints, voltas e ranking, e rejeita teletransporte e atalhos.
- **Queda e reconexão:** quem cai reconecta sozinho com o mesmo token. Enquanto está fora, o carro vira bot e continua correndo. Ao voltar, o piloto retoma o controle.
- **Áudio:** motor, nitro, pneus, colisões, contagem e música synthwave, tudo gerado por código (WebAudio). M liga e desliga a música.
- **Controles:** teclado, botões de toque no celular e gamepad (gatilhos, analógico, A = nitro, B = drift, Y = reposicionar). V troca a câmera.
- **Desempenho:** a resolução se ajusta sozinha conforme o FPS, e o celular usa menos partículas e um terreno mais leve.

## Testado
- `node test-corrida.js`: pistas, tráfego, limite de 10, corrida completa até o resultado, anti-teletransporte, queda e retomada, WebSocket real, e `/ws` preservado.
- Chromium automatizado: corrida solo até a chegada no Centro Neon; telas dos 6 mapas; sala online com 2 navegadores (desktop e celular) vendo um ao outro; queda e reconexão.

## Não testado
- FPS em GPU real. O ambiente de teste só tinha renderização por software, então "60 FPS" é meta, não medição.
- Integração dentro do repositório real e deploy no Render.

## Melhoria visual (30/12/2026, referências do Paulista)
- Página e servidor do Neon Rush restaurados (uploads de 27/12 tinham sobrescrito `a/corrida.html` e `corrida.js` com outro jogo, quebrando o multiplayer; cliente/pistas já eram do Neon).
- Carros: clearcoat/verniz + roughness de desgaste, menos quadrados (espelhos, saias, difusor, para-lamas torus, teto curvo), sombra real + blob AO.
- Asfalto PBR procedural: normal map, roughness map (manchas molhadas lisas), AO map, clearcoat no molhado; poças instanciadas com alpha/normal e reflexo IBL.
- Céu procedural PMREM/IBL com blocos neon (já existia), halos emissivos nos postes, cones de luz (volumétrica aproximada), névoa atmosférica, ACES + vinheta/grade, linhas de velocidade + vinheta dinâmica (motion-blur leve aproximado).
- Sombras suaves PCFSoft seguindo a câmera; seletor de qualidade Automática/Alta/Média/Baixa (pixel ratio, sombra, clima, poças, halos/cones, partículas); HUD mobile sem sobreposição (velocímetro embaixo-centro acima dos botões).
- Aproximações honestas: sem bloom HDR real (halos aditivos), sem planar reflection (poças/asfalto refletem o ambiente IBL), sem path tracing, volumétrica é cone aditivo.
