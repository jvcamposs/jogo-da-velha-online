# MAISON STREETLINE - reconstrução experimental

## Instalação
Substitua somente `a/corrida.html` do seu repositório MAISON por este arquivo. O card `pg-corrida` existente continuará apontando para `/a/corrida.html`. Não substitua `server.js`, `corrida.js` ou `games-plus.js` nesta etapa. Faça commit e push e aguarde o Render publicar.

## O que esta entrega realmente contém
- Protótipo novo de corrida solo em Three.js r160.1 via CDN (requer internet), com 4 temas: cidade, rodovia, terra e neve.
- Carro esportivo gerado por primitivas 3D, seis pinturas, cinco rivais locais, tráfego, colisões simples, HUD, minimapa, 3 voltas, nitro, drift, controles touch e teclado.
- Asfalto com textura procedural Canvas, materiais Standard PBR, sombras suaves, neblina, iluminação e ACESFilmicToneMapping.
- Correção da orientação da largada: o veículo aponta para Z negativo, a direção inicial reduz Z, e a câmera fica atrás em Z positivo.

## Limitações importantes
- Esta versão é **solo**. O servidor multiplayer anterior permanece intacto, mas esta nova página ainda NÃO usa as salas WebSocket. Não anuncie 10 jogadores online como funcional nesta versão.
- Não contém HDRI real, normalMap, roughnessMap, AO, reflexo planar verdadeiro, volumetria física ou motion blur real. Não é fotorrealista. Os edifícios e carros são geometria procedural simplificada.
- Os rivais usam IA básica em linha reta. A pista é longa, não um mundo aberto com curvas e checkpoints.
- Não foi verificado em navegador real ou no Render. FPS 60 não medido.
- A dependência Three.js vem de jsDelivr. O MAISON precisa ter acesso ao CDN; caso CSP bloqueie, será preciso hospedar a biblioteca localmente e adaptar a política de arquivos estáticos.

## Controles
W / seta cima acelerar; S / baixo frear; A/D ou setas virar; Shift nitro; Espaço drift; R reposicionar; C câmera. Botões touch para celular.

## Próxima fase recomendada
Substituir pistas retas por malha urbana navegável, IA de checkpoints, tráfego com rotas, carros com geometria de qualidade, pipeline de mapas PBR completos, reflexos, pós-processamento, testes automatizados e integração do protocolo autoritativo do `corrida.js` existente. Evitar alegar funcionalidades não implementadas.
