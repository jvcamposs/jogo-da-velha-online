const{pick}=require('./util');
const NAMES=['Rua das Acácias','Vila Aurora','Beco do Café','Praça dos Ipês','Av. Mirante','Rua do Porto','Largo da Matriz','Rua Bela Vista','Av. das Palmeiras','Alameda Jasmim','Rua Horizonte','Jardim Europa','Av. Atlântica','Rua dos Nobres','Boulevard Real','Av. Imperial','Torre Safira','Palácio Dourado'];
const COLORS=['#8b5a2b','#5fb7e5','#d6409f','#f28c28','#d62828','#f6c90e'];
const LAYOUT=['go','p','p','luck','p','tax','p','jail','p','p','luck','p','p','p','park','p','p','luck','p','p','p','gojail','p','p','tax','p','luck','p'];
function board(){let k=0;return LAYOUT.map((t,i)=>{if(t!=='p')return{t,name:{go:'Início',luck:'Sorte',tax:'Imposto',jail:'Prisão',park:'Descanso',gojail:'Vá para a prisão'}[t]};
  const g=Math.floor(k/3),price=60+k*20;const sq={t:'p',name:NAMES[k],g,color:COLORS[g],price,rent:Math.round(price/10),house:Math.round(price/2),owner:null,houses:0};k++;return sq})}
const CARDS=[['Prêmio de loteria: +150',150],['Conserto do carro: −80',-80],['Restituição do IR: +100',100],['Multa de trânsito: −50',-50],['Aniversário! +60',60],['Vá para o Início (+200)','go'],['Vá para a prisão','jail'],['Bônus do trabalho: +120',120]];
function rent(s,sq){const mono=s.board.filter(x=>x.g===sq.g).every(x=>x.owner===sq.owner);return sq.houses?sq.rent*(1+sq.houses*2)*(1):sq.rent*(mono?2:1)}
function L(s,m){s.logs.unshift(m);if(s.logs.length>8)s.logs.length=8}
function alive(s){return s.p.filter(x=>!x.out)}
function nextTurn(s){let j=s.turn;do{j=(j+1)%s.n}while(s.p[j].out);if(j<=s.turn)s.rounds++;s.turn=j;s.phase='roll';s.doubles=0;
  if(s.rounds>=s.maxRounds){const w=s.p.map((x,k)=>({k,v:worth(s,k)})).filter(x=>!s.p[x.k].out).sort((a,b)=>b.v-a.v)[0];s.over=`Fim das rodadas! ${s.names[w.k]} é o Magnata com patrimônio de $${w.v}.`}}
function worth(s,k){return s.p[k].money+s.board.filter(x=>x.owner===k).reduce((a,x)=>a+x.price+x.houses*x.house,0)}
function pay(s,k,amt,to){s.p[k].money-=amt;if(to!=null)s.p[to].money+=amt;
  if(s.p[k].money<0){s.p[k].out=true;s.board.forEach(x=>{if(x.owner===k){x.owner=to!=null?to:null;x.houses=0}});if(to!=null)s.p[to].money+=0;L(s,`${s.names[k]} faliu!`);
    if(alive(s).length===1){const w=s.p.findIndex(x=>!x.out);s.over=`${s.names[w]} é o grande Magnata!`}return true}}
function land(s,k){const P=s.p[k],sq=s.board[P.pos];
  if(sq.t==='p'){if(sq.owner==null){s.phase='buy';L(s,`${sq.name} está à venda por $${sq.price}.`);return}
    if(sq.owner!==k){const r=rent(s,sq);L(s,`${s.names[k]} pagou $${r} de aluguel a ${s.names[sq.owner]}.`);if(pay(s,k,r,sq.owner))return nextTurn(s)}}
  else if(sq.t==='tax'){L(s,`${s.names[k]} pagou $100 de imposto.`);s.pot+=100;if(pay(s,k,100))return nextTurn(s)}
  else if(sq.t==='park'){if(s.pot){L(s,`${s.names[k]} recolheu $${s.pot} do Descanso!`);P.money+=s.pot;s.pot=0}}
  else if(sq.t==='gojail'){P.pos=7;P.jail=1;L(s,`${s.names[k]} foi para a prisão.`);s.phase='end';s.doubles=0;return}
  else if(sq.t==='luck'){const c=pick(CARDS);s.lastCard=c[0];L(s,`Sorte: ${c[0]}`);
    if(c[1]==='go'){P.pos=0;P.money+=200}else if(c[1]==='jail'){P.pos=7;P.jail=1;s.phase='end';s.doubles=0;return}else if(c[1]<0){s.pot+=-c[1];if(pay(s,k,-c[1]))return nextTurn(s)}else P.money+=c[1]}
  s.phase='end'}
module.exports={id:'magnata',name:'Magnata',min:2,max:6,cat:'Tabuleiro',icon:'🏦',desc:'Jogo original de compra de imóveis: 18 terrenos, casas, aluguel, sorte e prisão.',
init(n,o,names){const s={n,names,board:board(),p:names.map(()=>({money:1500,pos:0,jail:0,out:false})),turn:0,phase:'roll',dice:[1,1],doubles:0,rounds:0,maxRounds:30,pot:0,logs:[],over:null};return s},
view(s,i){return{...s,me:i,rents:s.board.map(x=>x.t==='p'&&x.owner!=null?rent(s,x):null),worth:s.p.map((_,k)=>worth(s,k))}},
act(s,i,a){if(s.over)return'Fim de jogo';if(s.turn!==i)return'Não é sua vez';const P=s.p[i];
  if(a.t==='build'){const sq=s.board[a.sq|0];if(!sq||sq.t!=='p'||sq.owner!==i)return'Terreno não é seu';if(!s.board.filter(x=>x.g===sq.g).every(x=>x.owner===i))return'Precisa ter as 3 do grupo';
    if(sq.houses>=3)return'Máximo de 3 casas';if(P.money<sq.house)return'Dinheiro insuficiente';P.money-=sq.house;sq.houses++;L(s,`${s.names[i]} construiu casa em ${sq.name}.`);return}
  if(a.t==='bail'){if(!P.jail||s.phase!=='roll')return'Você não está preso';if(P.money<50)return'Sem dinheiro';P.money-=50;s.pot+=50;P.jail=0;L(s,`${s.names[i]} pagou fiança.`);return}
  if(a.t==='roll'){if(s.phase!=='roll')return'Você já rolou';const d=[1+(Math.random()*6|0),1+(Math.random()*6|0)];s.dice=d;const dbl=d[0]===d[1];L(s,`${s.names[i]} tirou ${d[0]}+${d[1]}.`);
    if(P.jail){if(dbl){P.jail=0;L(s,'Dupla! Saiu da prisão.')}else if(++P.jail>3){P.jail=0;s.pot+=50;if(pay(s,i,50)){nextTurn(s);return}L(s,'Pagou $50 e saiu.')}else{s.phase='end';return}}
    if(dbl&&++s.doubles>=3){P.pos=7;P.jail=1;s.phase='end';L(s,'Três duplas: prisão!');return}
    const np=P.pos+d[0]+d[1];if(np>=28){P.money+=200;L(s,`${s.names[i]} passou pelo Início: +$200.`)}P.pos=np%28;
    land(s,i);if(!s.over&&s.phase==='end'&&dbl&&!P.jail&&!P.out)s.phase='roll';return}
  if(a.t==='buy'){if(s.phase!=='buy')return'Nada para comprar';const sq=s.board[P.pos];if(P.money<sq.price)return'Dinheiro insuficiente';P.money-=sq.price;sq.owner=i;L(s,`${s.names[i]} comprou ${sq.name}.`);
    s.phase=s.dice[0]===s.dice[1]&&s.doubles?'roll':'end';return}
  if(a.t==='skip'){if(s.phase!=='buy')return'Ação inválida';s.phase=s.dice[0]===s.dice[1]&&s.doubles?'roll':'end';return}
  if(a.t==='end'){if(s.phase!=='end')return s.phase==='buy'?'Compre ou recuse o terreno':'Role os dados';nextTurn(s);return}
  return'Ação inválida'},
bot(s,i){if(s.over||s.turn!==i)return null;const P=s.p[i];
  if(s.phase==='buy'){const sq=s.board[P.pos];return P.money-sq.price>=120?{t:'buy'}:{t:'skip'}}
  if(s.phase==='end'||s.phase==='roll'){const b=s.board.findIndex(x=>x.t==='p'&&x.owner===i&&x.houses<3&&P.money>x.house+250&&s.board.filter(y=>y.g===x.g).every(y=>y.owner===i));if(b>=0)return{t:'build',sq:b}}
  if(s.phase==='roll')return{t:'roll'};return{t:'end'}}
};
