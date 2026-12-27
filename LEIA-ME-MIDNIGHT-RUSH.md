# MAISON · MIDNIGHT RUSH (corrida online PvP) — LEIA-ME / memória

> Para quem retomar (inclusive a IA): leia tudo antes de mexer. Versão **1.0** · 26/12/2026.
> Regra do João: **todo pacote entregue traz um LEIA-ME com tudo que foi desenvolvido.**

## 1. O que é
Racha de rua **online, até 10 pilotos** (humanos + virtuais), inspirado no estilo *Midnight Club*: corridas por **checkpoints numa cidade aberta** — a ordem dos checkpoints é fixa, mas o **caminho entre eles é livre** (referência: tipos de corrida "Ordered" e "Circuit" da série). Roda no navegador, desktop e celular.

- Cidade noturna **"São Paulo Noturna"** (grade 7×7 quarteirões, ruas de 16 m) com nomes de ruas reais de SP (Av. Paulista, R. Augusta, Faria Lima…) exibidos no HUD. É uma cidade **procedural inspirada** em SP — não é um mapa real georreferenciado.
- 2 parques, prédios com janelas acesas, letreiros neon, postes com cones de luz, semáforos que ciclam, faixas de pedestre, carros estacionados, barreiras, silhueta de arranha-céus no horizonte, chuva iluminada e poças.
- **6 carros** feitos por código: Kaiju GT-R (JDM, asa), Vortex V12 (supercarro), Bravo 69 (muscle, faixas), Rally Hatch (barra de luz), Phantom S (sedã), Neon Coupé (frisos neon). 10 cores. Neon sob o carro, faróis com feixe, lanternas de freio, chamas de nitro.
- Modos: **Ordenada** (7 checkpoints) e **Circuito** (5 checkpoints, 2 voltas). Revanche na mesma sala.

## 2. Arquivos
| Arquivo | Onde | Função |
|---|---|---|
| `corrida.js` | raiz | Servidor da corrida: WebSocket próprio em **`/corrida-ws`**, salas (código de 5 letras), até 10 pilotos, virtuais, rotas, validação de checkpoints, ranking, resultado. Sem dependências. |
| `a/corrida.html` | pasta `a/` | O jogo inteiro (cliente). **Motor WebGL2 próprio, sem bibliotecas/CDN**, sem imagens/áudios externos. |
| `test-corrida.js` | raiz | Testes automáticos (`node test-corrida.js`). |
| `instalar-corrida.js` | raiz | Instalador: liga o módulo no `server.js`, coloca o jogo no menu (`games-plus.js`), ajusta `test.js` e acrescenta esta seção no `LEIA-ME.md`. Pode rodar de novo sem duplicar. |
| `LEIA-ME-MIDNIGHT-RUSH.md` | raiz | Este documento. |

## 3. Instalação (uma vez)
1. Copie os arquivos do ZIP para a **raiz** do repositório (mantendo `a/corrida.html` dentro de `a/`).
2. Na raiz: `node instalar-corrida.js` → depois `npm test` e `node test-corrida.js`.
3. Commit + push. O Render publica sozinho (WebSocket funciona no plano gratuito).
4. No menu do MAISON: **Ao vivo → Midnight Rush** (ou direto em `/a/corrida.html`).

Integração no servidor: `require('./corrida').attach(srv)` logo após `live.attach(srv)`. O `attach` **embrulha** os ouvintes de `upgrade` já existentes: só `/corrida-ws` é atendido pela corrida; o `/ws` do MAISON continua igual (testado).

## 4. Como jogar
- Teclado: **W/↑** acelera · **S/↓** freia/ré · **A D/← →** vira · **Espaço** freio de mão (derrapa) · **Shift/N** nitro · **C** câmera (perseguição, capô, alta) · **R** volta à pista.
- Celular: botões ◀ ▶ · GÁS · FREIO · N₂O · ↯ (freio de mão) · CAM.
- Siga a **seta verde** sobre o carro e o **pilar de luz** do próximo checkpoint; minimapa gira com o carro; ranking ao vivo à direita.
- Sala: **Criar sala** → copiar convite (link `?sala=CÓDIGO`) → amigos entram → anfitrião adiciona virtuais e escolhe o modo → **Largar!** · **Treinar contra virtuais** cria a sala com 5 virtuais.

## 5. Arquitetura / protocolo
- Cliente envia o próprio estado a 15 Hz (`st{x,z,yaw,v,n}`) e simula o próprio carro na hora (sem atraso). Os outros carros são desenhados **140 ms no passado, interpolados** entre os pacotes (técnica padrão de multiplayer em navegador), com extrapolação curta se um pacote atrasar.
- Servidor (15 Hz): move os virtuais pela malha de ruas, transmite `s{now,cars,order}`; **valida**: checkpoint só conta se o servidor viu o carro a < 26 m dele e na ordem; saltos impossíveis de posição são ignorados (anti-teleporte); velocidade limitada.
- Mensagens cliente→servidor: `hello{name,code?,token?}` · `car{car,color}` · `mode` · `bot` · `kick` · `start` · `lobby` · `st` · `cp{i}` · `ping`. Servidor→cliente: `welcome` · `room` · `go{route,startAt,serverNow,grid}` · `s` · `cpok`/`cpno` · `fin` · `over{results}` · `err`.
- Reconexão: o token fica no `sessionStorage`; recarregar a página com `?sala=` volta ao mesmo lugar.
- Fim da corrida: todos chegaram, ou 45 s após o 1º chegar, ou 8 min. Sala vazia some após 2 min.
- Mapa idêntico no cliente e no servidor: `N=7`, `CELL=72`, `ROAD=16` (mudar nos dois arquivos juntos).

## 6. Gráficos (motor próprio em WebGL2)
- Tudo é **instanciado** (uma chamada de desenho por lote): ~4 mil peças estáticas da cidade + carros/chuva/efeitos dinâmicos.
- Janelas, letreiros, semáforos, asfalto, faixas e poças são **procedurais no shader** (sem texturas).
- **Reflexo planar real**: a cena é desenhada espelhada numa textura e o asfalto molhado a reflete, com ondulação da chuva nas poças.
- Iluminação: postes (calculados analiticamente no shader, sem custo de luz), faróis de até 10 carros como spots, neblina com altura.
- Pós-processamento: **bloom** em 2 níveis, tonemapping **ACES**, contraste/cores de cinema, vinheta, grão, **aberração cromática e desfoque radial** que crescem com a velocidade, tremida da câmera e FOV dinâmico.
- **Qualidade automática**: se cair abaixo de ~40 FPS reduz a resolução e desliga o reflexo; no celular começa mais leve (menos chuva, sem reflexo).

## 7. Testes feitos (26/12/2026)
- `node test-corrida.js`: sala com 10 (2 humanos + 8 virtuais) e 11º recusado; só anfitrião larga; carro/cor sincronizados; grade de 10; checkpoint fora do lugar recusado; teletransporte ignorado; humano completa 7 checkpoints; corrida termina com resultado; revanche em circuito de 2 voltas. **Tudo passou.**
- Navegador automatizado (Chromium com renderização por software): menu, lobby, largada, condução, câmeras, corrida com 2 navegadores ao mesmo tempo (desktop + celular) vendo o carro um do outro, controles de toque. Sem erros de JavaScript.
- Instalador testado numa cópia com a estrutura do MAISON v3.1 (rodado 2× sem duplicar).
- **Não testado:** iPhone/Android reais, Render em produção, desempenho real de FPS (o ambiente de teste não tem GPU), o `server.js`/`games-plus.js` reais do repositório (o instalador procura os pontos de encaixe e avisa se não achar).

## 8. Limitações e próximos passos
- Física arcade simples (sem suspensão/danos). Colisão de carros é resolvida por cada cliente.
- Sem tráfego civil e sem polícia (ideias: tráfego instanciado, perseguição policial, "red light race" piscando farol).
- Sem garagem/upgrades nem ranking permanente (salas em memória).
- Ideias: mais cidades (Rio, Tóquio), modo "desordenado" (checkpoints em qualquer ordem), fantasma do recorde, chat rápido.

## 9. Contexto do MAISON (resumo)
Projeto do João: clube de jogos em Node.js sem dependências, publicado no Render a partir do GitHub (`jvcamposs/jogo-da-velha-online`). Versão de base: **MAISON v3.1** (lobby em lista, 31 itens no catálogo: mesas por turnos com virtuais, arenas ao vivo em `/ws`, arcade em `/a/`, Noite das Bruxas, Cubo Mágico solo/multiplayer, Pinball 3 mesas + duelo, Lig 4, General, Reversi, Memória, 21). O Midnight Rush é um complemento que **não altera** nenhum jogo existente.
