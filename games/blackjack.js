const{shuffle}=require('./util');const RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],SU=['♠','♥','♦','♣'];
function shoe(){const d=[];for(let k=0;k<4;k++)for(const r of RK)for(const x of SU)d.push({r,s:x});return shuffle(d)}
function val(h){let t=0,a=0;for(const c of h){if(c.r==='A'){a++;t+=11}else t+=['J','Q','K'].includes(c.r)?10:+c.r}while(t>21&&a){t-=10;a--}return t}
const bj=h=>h.length===2&&val(h)===21;
function draw(s){if(s.shoe.length<20)s.shoe=shoe();return s.shoe.pop()}
function newRound(s){s.round++;s.phase='bet';s.bets=s.chips.map(c=>c>0?0:null);s.hands=s.chips.map(()=>[]);s.dealer=[];s.res=null;s.done=s.chips.map(c=>c<=0);s.msg=`Rodada ${s.round}/${s.maxR}: façam suas apostas.`}
function nextPlayer(s,from){for(let j=from;j<s.n;j++)if(s.bets[j]&&!s.done[j]){s.turn=j;return}dealerPlay(s)}
function dealerPlay(s){s.turn=-1;while(val(s.dealer)<17)s.dealer.push(draw(s));const d=val(s.dealer);s.res=[];
  for(let j=0;j<s.n;j++){if(!s.bets[j]){s.res.push(null);continue}const v=val(s.hands[j]),b=s.bets[j];let w=0,t;
    if(v>21){t='Estourou';w=0}else if(bj(s.hands[j])&&!bj(s.dealer)){t='Blackjack!';w=b+Math.floor(b*1.5)}else if(d>21||v>d){t='Venceu';w=2*b}else if(v===d){t='Empate';w=b}else{t='Perdeu';w=0}
    s.chips[j]+=w;s.res.push({t,net:w-b})}
  s.phase='result';s.wait=8;s.msg=`Banca fez ${d>21?'estouro ('+d+')':d}.`}
module.exports={id:'blackjack',name:'21 (Blackjack)',min:1,max:7,cat:'Cartas',icon:'🂡',desc:'Contra a banca. 500 fichas, 10 rodadas. Blackjack paga 3:2.',
val,
init(n,o,names){const s={n,names,chips:Array(n).fill(500),shoe:shoe(),round:0,maxR:10,over:null};newRound(s);return s},
view(s,i){const v=JSON.parse(JSON.stringify(s));delete v.shoe;v.me=i;if(s.phase==='play')v.dealer=[s.dealer[0],null];v.vals=s.hands.map(val);v.dval=s.phase==='play'?null:val(s.dealer);return v},
tick(s){if(s.phase==='result'&&--s.wait<=0){if(s.round>=s.maxR||s.chips.every(c=>c<=0)){const m=Math.max(...s.chips);s.over=`${s.names[s.chips.indexOf(m)]} venceu com ${m} fichas!`;s.phase='end'}else newRound(s);return true}},
act(s,i,a){if(s.over)return'Fim de jogo';
  if(s.phase==='bet'){if(a.t!=='bet')return'Faça sua aposta';if(s.bets[i]===null)return'Sem fichas';if(s.bets[i])return'Aposta feita';const b=Math.floor(+a.amount);if(!(b>=10&&b<=s.chips[i]))return'Aposta entre 10 e '+s.chips[i];
    s.bets[i]=b;s.chips[i]-=b;if(s.bets.every(x=>x===null||x>0)){s.phase='play';for(let j=0;j<s.n;j++)if(s.bets[j])s.hands[j]=[draw(s),draw(s)];s.dealer=[draw(s),draw(s)];
      for(let j=0;j<s.n;j++)if(s.bets[j]&&bj(s.hands[j]))s.done[j]=true;s.msg='Cartas na mesa!';nextPlayer(s,0)}return}
  if(s.phase!=='play')return'Aguarde';if(s.turn!==i)return'Não é sua vez';const h=s.hands[i];
  if(a.t==='hit'){h.push(draw(s));if(val(h)>=21){s.done[i]=true;nextPlayer(s,i+1)}return}
  if(a.t==='stand'){s.done[i]=true;nextPlayer(s,i+1);return}
  if(a.t==='double'){if(h.length!==2)return'Só com 2 cartas';if(s.chips[i]<s.bets[i])return'Fichas insuficientes';s.chips[i]-=s.bets[i];s.bets[i]*=2;h.push(draw(s));s.done[i]=true;nextPlayer(s,i+1);return}
  return'Ação inválida'},
bot(s,i){if(s.over)return null;if(s.phase==='bet')return s.bets[i]===0?{t:'bet',amount:Math.min(s.chips[i],Math.max(10,Math.round(s.chips[i]*.1/10)*10))}:null;
  if(s.phase!=='play'||s.turn!==i)return null;const v=val(s.hands[i]),up=val([s.dealer[0]]);
  if(s.hands[i].length===2&&(v===10||v===11)&&up<10&&s.chips[i]>=s.bets[i])return{t:'double'};
  return{t:v<12||(v<17&&up>=7)?'hit':'stand'}}
};
