const{pick}=require('./util');
const WORDS=[['Animal','ELEFANTE'],['Animal','TAMANDUA'],['Animal','JABUTI'],['Animal','PAPAGAIO'],['Fruta','JABUTICABA'],['Fruta','MARACUJA'],['Fruta','PITANGA'],['Lugar','JUNDIAI'],['Lugar','FLORIANOPOLIS'],['Lugar','AMAZONIA'],
['Objeto','GUARDA CHUVA'],['Objeto','LIQUIDIFICADOR'],['Objeto','TRAVESSEIRO'],['Profissão','ENGENHEIRO'],['Profissão','BOMBEIRO'],['Esporte','BASQUETE'],['Esporte','VOLEIBOL'],['Comida','FEIJOADA'],['Comida','BRIGADEIRO'],['Comida','COXINHA'],
['Jogo','XADREZ'],['Jogo','DOMINO'],['Jogo','SINUCA'],['Música','VIOLONCELO'],['Música','PANDEIRO'],['Natureza','CACHOEIRA'],['Natureza','ARCO IRIS'],['Transporte','HELICOPTERO'],['Transporte','BICICLETA'],['Indústria','PAPELAO']];
const FREQ='AEOSRINDMUTCLPVGHQBFZJXKWY'.split('');
function newRound(s){s.round++;let w;do{w=pick(WORDS)}while(s.usedW.includes(w[1]));s.usedW.push(w[1]);s.hint=w[0];s.word=w[1];s.guessed=[];s.errors=0;s.phase='play';s.turn=(s.round-1)%s.n;s.msg=`Rodada ${s.round}/${s.rounds}. Dica: ${s.hint}. ${s.names[s.turn]} começa.`}
const solved=s=>[...s.word].every(ch=>ch===' '||s.guessed.includes(ch));
function endRound(s,m){s.phase='between';s.wait=6;s.msg=m+` A palavra era ${s.word}.`;if(s.round>=s.rounds){const mx=Math.max(...s.score);s.over=`${s.names[s.score.indexOf(mx)]} venceu com ${mx} pontos!`;s.msg+=' '+s.over}}
module.exports={id:'forca',name:'Forca',min:2,max:8,cat:'Salão',icon:'🪢',desc:'Forca competitiva: cada letra certa pontua; arriscar a palavra vale bônus.',
init(n,o,names){const s={n,names,score:Array(n).fill(0),round:0,rounds:Math.max(4,n),usedW:[],over:null};newRound(s);return s},
view(s,i){return{names:s.names,n:s.n,score:s.score,round:s.round,rounds:s.rounds,hint:s.hint,guessed:s.guessed,errors:s.errors,phase:s.phase,turn:s.turn,msg:s.msg,over:s.over,me:i,
  mask:[...s.word].map(ch=>ch===' '?' ':(s.guessed.includes(ch)||s.phase!=='play'?ch:'_'))}},
tick(s){if(s.phase==='between'&&!s.over&&--s.wait<=0){newRound(s);return true}},
act(s,i,a){if(s.over)return'Fim de jogo';if(s.phase!=='play')return'Aguarde a próxima rodada';if(s.turn!==i)return'Não é sua vez';
  if(a.t==='letter'){const l=String(a.l||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')[0];if(!l||!/[A-Z]/.test(l))return'Letra inválida';if(s.guessed.includes(l))return'Letra já usada';
    s.guessed.push(l);const k=[...s.word].filter(ch=>ch===l).length;
    if(k){s.score[i]+=k*10;s.msg=`${s.names[i]} acertou ${l} (+${k*10}) e joga de novo.`;if(solved(s)){s.score[i]+=20;endRound(s,`${s.names[i]} completou a palavra (+20)!`)}}
    else{s.errors++;if(s.errors>=6)return endRound(s,'Enforcado!');s.turn=(i+1)%s.n;s.msg=`Não tem ${l}. Vez de ${s.names[s.turn]}.`}return}
  if(a.t==='solve'){const w=String(a.w||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ');
    if(w===s.word){const left=new Set([...s.word].filter(ch=>ch!==' '&&!s.guessed.includes(ch))).size;s.score[i]+=30+left*10;s.guessed=[...new Set([...s.word])];endRound(s,`${s.names[i]} acertou a palavra! (+${30+left*10})`)}
    else{s.errors=Math.min(6,s.errors+2);if(s.errors>=6)return endRound(s,`${s.names[i]} errou o chute e enforcou o boneco!`);s.turn=(i+1)%s.n;s.msg=`${s.names[i]} chutou errado (−2 vidas). Vez de ${s.names[s.turn]}.`}return}
  return'Ação inválida'},
bot(s,i){if(s.over||s.phase!=='play'||s.turn!==i)return null;const left=new Set([...s.word].filter(ch=>ch!==' '&&!s.guessed.includes(ch)));
  if(left.size<=1&&Math.random()<.8)return{t:'solve',w:s.word};const l=FREQ.find(x=>!s.guessed.includes(x)&&Math.random()<.75)||FREQ.find(x=>!s.guessed.includes(x));return{t:'letter',l}}
};
