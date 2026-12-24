'use strict';
// Forca online (turnos): letras certas valem 10 por ocorrência e mantêm a vez; erro passa a vez.
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const BANK={'Animais':['ELEFANTE','GIRAFA','JACARÉ','TAMANDUÁ','CAPIVARA','ONÇA-PINTADA','PAPAGAIO','TUCANO','HIPOPÓTAMO','CAMALEÃO','ORNITORRINCO','PINGUIM','TARTARUGA','BORBOLETA','ESCORPIÃO','GOLFINHO','CANGURU','RINOCERONTE','SUCURI','BEIJA-FLOR','TATU','MICO-LEÃO-DOURADO','CORUJA','ARARA-AZUL'],
 'Frutas':['ABACAXI','JABUTICABA','MARACUJÁ','PITANGA','CAJU','GOIABA','MELANCIA','TANGERINA','FRAMBOESA','ACEROLA','CUPUAÇU','AÇAÍ','CARAMBOLA','MANGA','PÊSSEGO','JACA','GRAVIOLA','AMORA','ROMÃ','CEREJA','PITAIA','MIRTILO'],
 'Países':['BRASIL','ARGENTINA','PORTUGAL','JAPÃO','AUSTRÁLIA','CANADÁ','MARROCOS','NORUEGA','MOÇAMBIQUE','COLÔMBIA','ISLÂNDIA','EGITO','ÍNDIA','MÉXICO','TAILÂNDIA','CHILE','GRÉCIA','TURQUIA','VIETNÃ','URUGUAI','ANGOLA','NOVA ZELÂNDIA'],
 'Profissões':['ENGENHEIRO','ENFERMEIRA','ARQUITETO','ASTRONAUTA','BOMBEIRO','CARPINTEIRO','JORNALISTA','VETERINÁRIO','ELETRICISTA','PROGRAMADOR','FOTÓGRAFO','CONFEITEIRO','PROFESSOR','ADVOGADO','CIENTISTA','NUTRICIONISTA','ANALISTA','COMPRADOR','AGRÔNOMO'],
 'Objetos':['GUARDA-CHUVA','LIQUIDIFICADOR','TELESCÓPIO','APONTADOR','TRAVESSEIRO','VENTILADOR','CHAVEIRO','CALCULADORA','MICROFONE','BICICLETA','LANTERNA','TESOURA','RELÓGIO','ESPELHO','CADEADO','BÚSSOLA','MOCHILA','GRAMPEADOR','EMBALAGEM'],
 'Esportes':['FUTEBOL','VÔLEI','BASQUETE','HANDEBOL','NATAÇÃO','CAPOEIRA','JUDÔ','SURFE','SKATE','ATLETISMO','GINÁSTICA','ESGRIMA','TÊNIS','CICLISMO','BOLICHE','TAEKWONDO','ESCALADA','AUTOMOBILISMO'],
 'Cidades brasileiras':['SÃO PAULO','JUNDIAÍ','CAMPINAS','FLORIANÓPOLIS','SALVADOR','RECIFE','MANAUS','BELÉM','CURITIBA','FORTALEZA','GOIÂNIA','TELÊMACO BORBA','PORTO ALEGRE','MACEIÓ','OURO PRETO','PARATY','GRAMADO','SANTOS','SOROCABA','PIRACICABA','LONDRINA','CUIABÁ'],
 'Comidas':['FEIJOADA','BRIGADEIRO','COXINHA','PÃO DE QUEIJO','MOQUECA','TAPIOCA','ACARAJÉ','PAMONHA','CUSCUZ','PASTEL','LASANHA','ESTROGONOFE','QUINDIM','PAÇOCA','CANJICA','BAIÃO DE DOIS','VATAPÁ','ESFIHA','PUDIM','BOLINHO DE CHUVA']};
const norm=c=>c.normalize('NFD').replace(/[\u0300-\u036f]/g,'');const isL=c=>/[A-Z]/.test(norm(c));
const MAXW=6,TURN_MS=25000,ROUNDS=5,FREQ='AEOSRINDMUTCLPVGHQBFZJXKWY';
const nm=(s,p)=>s.names&&s.names[p]||`Jogador ${p+1}`;const log=(s,m)=>{s.log.push(m);if(s.log.length>20)s.log.shift();};
function newRound(s){const cats=Object.keys(BANK);const c=cats[rnd(cats.length)];let w;do{w=BANK[c][rnd(BANK[c].length)];}while(s.used.includes(w));s.used.push(w);
 Object.assign(s,{word:w,cat:c,guessed:[],wrong:0,phase:'play',round:s.round+1,turn:(s.starter+s.round)%s.n,deadline:Date.now()+TURN_MS,endAt:null,solvedBy:null,gain:Array(s.n).fill(0)});log(s,`Rodada ${s.round}: ${c}.`);}
const hidden=s=>[...new Set([...s.word].filter(isL).map(norm))].filter(l=>!s.guessed.includes(l));
function endRound(s,by){s.phase=s.round>=s.rounds?'over':'end';s.solvedBy=by;s.endAt=Date.now()+5000;if(s.phase==='over'){const best=Math.max(...s.scores);s.winner=s.scores.indexOf(best);log(s,`${nm(s,s.winner)} venceu com ${best} pontos!`);}}
const nextTurn=s=>{s.turn=(s.turn+1)%s.n;s.deadline=Date.now()+TURN_MS;};
module.exports={title:'Forca online',min:2,max:8,BANK,
 create(n,names){const s={n,names:names||null,scores:Array(n).fill(0),round:0,rounds:ROUNDS,starter:rnd(n),used:[],log:[],winner:null};newRound(s);return s;},
 setNames(s,names){s.names=names;},
 turn:s=>s.phase==='play'?s.turn:null,over:s=>s.phase==='over',
 tick(s){if(s.phase==='play'&&Date.now()>s.deadline){log(s,`${nm(s,s.turn)} perdeu a vez (tempo).`);nextTurn(s);return true;}if(s.phase==='end'&&Date.now()>s.endAt){newRound(s);return true;}return false;},
 view(s,p){const show=s.phase!=='play';return {n:s.n,you:p,mask:[...s.word].map(c=>!isL(c)?c:(show||s.guessed.includes(norm(c))?c:'')),cat:s.cat,guessed:s.guessed,wrong:s.wrong,max:MAXW,turn:s.phase==='play'?s.turn:null,scores:s.scores,gain:s.gain,round:s.round,rounds:s.rounds,phase:s.phase,
  remaining:s.phase==='play'?Math.max(0,s.deadline-Date.now()):null,next:s.endAt?Math.max(0,s.endAt-Date.now()):null,solvedBy:s.solvedBy,word:show?s.word:null,winner:s.winner,log:s.log.slice(-8),
  hits:s.guessed.filter(l=>[...s.word].some(c=>norm(c)===l))};},
 actions:{
  letter(s,p,[l]){if(s.phase!=='play')throw Error('Rodada encerrada');if(p!==s.turn)throw Error('Não é sua vez');l=norm(String(l||'').toUpperCase()).slice(0,1);if(!/[A-Z]/.test(l))throw Error('Letra inválida');if(s.guessed.includes(l))throw Error('Essa letra já foi');
   s.guessed.push(l);const k=[...s.word].filter(c=>norm(c)===l).length;
   if(k){s.scores[p]+=10*k;s.gain[p]+=10*k;log(s,`${nm(s,p)}: ${l} ✓ (+${10*k})`);if(!hidden(s).length){s.scores[p]+=20;s.gain[p]+=20;log(s,`${nm(s,p)} completou a palavra!`);return endRound(s,p);}s.deadline=Date.now()+TURN_MS;}
   else{s.wrong++;log(s,`${nm(s,p)}: ${l} ✗`);if(s.wrong>=MAXW){log(s,`Enforcado! A palavra era ${s.word}.`);return endRound(s,null);}nextTurn(s);}},
  solve(s,p,[w]){if(s.phase!=='play')throw Error('Rodada encerrada');if(p!==s.turn)throw Error('Não é sua vez');const g=norm(String(w||'').toUpperCase()).replace(/[^A-Z]/g,'');if(g.length<2)throw Error('Digite a palavra');
   if(g===norm(s.word).replace(/[^A-Z]/g,'')){const b=50+10*hidden(s).length;s.scores[p]+=b;s.gain[p]+=b;s.guessed.push(...hidden(s));log(s,`${nm(s,p)} chutou certo: ${s.word}! (+${b})`);return endRound(s,p);}
   s.wrong=Math.min(MAXW,s.wrong+2);log(s,`${nm(s,p)} chutou errado (−2 vidas).`);if(s.wrong>=MAXW){log(s,`Enforcado! A palavra era ${s.word}.`);return endRound(s,null);}nextTurn(s);},
  next(s){if(s.phase!=='end')throw Error('A rodada ainda não terminou');newRound(s);},
  rematch(s){if(s.phase!=='over')throw Error('A partida ainda não terminou');Object.assign(s,{scores:Array(s.n).fill(0),round:0,used:[],winner:null,starter:rnd(s.n)});newRound(s);}},
 bot(s,p){if(s.phase!=='play'||s.turn!==p)return null;if(Date.now()<s.deadline-TURN_MS+1400)return null;const h=hidden(s);
  const known=[...s.word].filter(isL).length,rev=[...s.word].filter(c=>isL(c)&&s.guessed.includes(norm(c))).length;if(h.length<=2&&rev/known>.7&&Math.random()<.5)return [['solve',[s.word]]];
  const opts=[...FREQ].filter(l=>!s.guessed.includes(l));const pick=Math.random()<.75?opts[0]:opts[rnd(Math.min(6,opts.length))];return [['letter',[pick]],...opts.map(l=>['letter',[l]])];}};
