# MAISON | Expansão experimental

Projeto executável independente para prototipação de 8 novas modalidades. **Não substitua o MAISON de 8 jogos atual**: este pacote não contém o código dos jogos existentes. Publique como outro serviço Render até a integração ser realizada.

## Rodar
`npm start` e abrir `http://localhost:3000`. No Render, build `npm install`, start `npm start`.

## Funcionalidades e limitações
- Tycoon: 40 casas, compra, aluguel, construção, saldo inicial 1500; sem negociação entre jogadores, leilão, hipoteca ou prisão funcional.
- Buraco: distribuição, compra e descarte; ainda sem canastras, morto e pontuação final.
- Ludo: dado e avanço de quatro peças; ainda sem captura e regras de saída.
- Detetive: segredo e acusações; pistas e dedução ainda são protótipo.
- Stop: categorias, letra, respostas e pontos básicos; não há revisão de palavras ou duplicidade.
- Bingo: sorteio, cartelas, marcação e linha; cartelas e regras de coluna ainda simplificadas.
- Desenhe e Adivinhe: canvas compartilhado via polling, palavra secreta, palpites e pontos.
- Sinuca: controle de bolas e turnos; **não há física, tacada, mesa real ou regras de 8-ball**.

Salas são temporárias na memória. Não há login nem reconexão autenticada; códigos não são mecanismo de segurança. Protótipo para testes, não produção. Sem apostas reais. Sem assets oficiais de Monopoly ou outras marcas.
