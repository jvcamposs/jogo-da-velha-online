# Jogo da Paulista (MAISON)

Trânsito paulistano 3D no navegador: sair às 8h47 e chegar ao trabalho antes
das 9h00, atravessando ~1,45 km de avenida com carros, ônibus parando no
ponto, táxis, caminhões e motoboys cortando no corredor.

## Como jogar

- No lobby do MAISON, abra o card **Jogo da Paulista**.
- **Solo contra bots**, ou **criar sala** e compartilhar o código de 5 letras
  (até 10 jogadores; o anfitrião larga quando quiser, ou todos marcam pronto).
- Veículos: hatch, sedan, SUV, picape, esportivo, táxi e moto, com cor e
  aceleração/velocidade/agilidade/tamanho diferentes.
- Modos da sala (anfitrião escolhe): **Só carros**, **Só motos** ou **Misto**.
- Trânsito: Leve (já travado), Pesado ou Paulista travada.
- Pontuação: quase-batida e corredor pontuam com combo; chegar no horário dá
  bônus pelo tempo restante. Batida, calçada e sinal vermelho tiram pontos
  (batida de moto custa mais). **Vence quem pontua mais**, não só quem chega
  primeiro.
- Controles: W/A/S/D ou setas, Espaço freio de mão, B buzina, C câmera,
  R recolocar, Esc pausa; gamepad com direção analógica. No celular:
  **volante à esquerda** (arrastar gira proporcional, soltar volta ao centro),
  **acelerar** e **freio/ré** à direita, multitoque simultâneo, e botões
  rápidos de recolocar/buzina/câmera/pausa. Segurar os controles não abre o
  menu de seleção de texto do iOS.
- **Recolocar na pista** teleporta no servidor para o centro da faixa de
  rolamento válida mais próxima e livre (nunca ciclofaixa/calçada), alinhado
  à via, com velocidade baixa e escudo breve contra colisão imediata; o
  cliente só confirma com o `resetDone` do servidor.

## Arquitetura

- `a/paulista.html` — cliente Three.js (usa o `a/three-r160.js` local, sem CDN).
  O trânsito é gerado da mesma seed para todos os jogadores da sala.
- `paulista.js` — servidor WebSocket em `/paulista-ws`, anexado em `server.js`
  sem tocar nos listeners `/ws` e `/corrida-ws`. Simulação autoritativa de
  posição/progresso/velocidade a partir dos inputs e das stats do veículo;
  eventos de pontuação do cliente passam por limites de frequência, teto e
  sanidade. Multa de calçada e bônus de chegada são calculados no servidor.
- Card `pg-paulista` em `games-plus.js`, ao lado do Neon Rush.

## Testes

```bash
node test-paulista.js   # HTTP, sala com 2 clientes WS, modos, largada, pontos
npm test                # suíte existente do hub
```

## Visual (dicas dos reels, adaptadas à Paulista diurna)
Instancing (prédios, árvores com alpha, postes, marquises, letreiros), texturas PBR
procedurais com normal maps (asfalto remendado pós-chuva, calçada, fachadas),
IBL/HDRI procedural via PMREM + environment map em vidros e pintura com clearcoat,
emissivos com halos (faróis, semáforos, letreiros), sombras suaves, oclusão
ambiente assada e sombras de contato, partículas (poeira/folhas, escapamento,
faíscas), poças com ondulação e reflexo de ambiente, névoa atmosférica, nuvens
volumétricas baratas, feixes de luz falsos (qualidade alta), ACES + vinheta e
motion blur barato (FOV + linhas de velocidade). Qualidade Automática/Alta/Média/
Baixa no menu. Não há bloom HDR real, reflexo planar real nem path tracing em
tempo real: são aproximados por halos emissivos, environment map nas poças/vidros
e luz indireta falsa, para manter fluidez no celular.
