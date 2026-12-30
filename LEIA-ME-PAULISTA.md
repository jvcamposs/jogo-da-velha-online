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
  R recolocar, Esc pausa; botões de toque no celular e gamepad.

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
