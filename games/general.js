const CATS=['1','2','3','4','5','6','Sequência','Full','Quadra','General'];
function points(d,c){const cnt=[0,0,0,0,0,0,0];d.forEach(x=>cnt[x]++);const s=[...d].sort().join('');
  if(/^[1-6]$/.test(c))return cnt[+c]*+c;
  if(c==='Sequência')return s==='12345'||s==='23456'?20:0;
  if(c==='Full')return cnt.includes(3)&&cnt.includes(2)?30:0;
  if(c==='Quadra')return cnt.some(x=>x>=4)?40:0;
  if(c==='General')return cnt.includes(5)?50:0;return 0}
const roll=()=>1+(Math.random()*6|0);
module.exports={id:'general',name:'General',min:2,max:6,cat:'Salão',icon:'🎲',desc:'Dados: 3 lances por vez, segure os que quiser e preencha 10 categorias.',
CATS,points,
init(n,o,names){return{n,names,cards:names.map(()=>({})),turn:0,dice:[1,1,1,1,1],hold:[false,false,false,false,false],rolls:0,over:null,msg:`${names[0]} começa: role os dados.`}},
view(s,i){const v={...s,me:i,cats:CATS,totals:s.cards.map(c=>Object.values(c).reduce((a,b)=>a+b,0))};v.preview=s.rolls&&s.turn===i?Object.fromEntries(CATS.map(c=>[c,points(s.dice,c)])):null;return v},
act(s,i,a){if(s.over)return'Fim de jogo';if(s.turn!==i)return'Não é sua vez';
  if(a.t==='roll'){if(s.rolls>=3)return'Já usou os 3 lances; marque uma categoria';s.dice=s.dice.map((d,k)=>s.hold[k]&&s.rolls?d:roll());s.rolls++;s.msg=`${s.names[i]}: lance ${s.rolls}/3.`;return}
  if(a.t==='hold'){if(!s.rolls)return'Role primeiro';const k=a.k|0;if(k<0||k>4)return'Dado inválido';s.hold[k]=!s.hold[k];return}
  if(a.t==='score'){if(!s.rolls)return'Role primeiro';if(!CATS.includes(a.c))return'Categoria inválida';if(a.c in s.cards[i])return'Categoria já usada';
    let p=points(s.dice,a.c);if(s.rolls===1&&['Sequência','Full','Quadra'].includes(a.c)&&p)p+=5;s.cards[i][a.c]=p;s.msg=`${s.names[i]} marcou ${p} em ${a.c}.`;
    s.turn=(i+1)%s.n;s.rolls=0;s.hold=[false,false,false,false,false];
    if(s.cards.every(c=>Object.keys(c).length===CATS.length)){const t=s.cards.map(c=>Object.values(c).reduce((x,y)=>x+y,0)),m=Math.max(...t);s.over=`${s.names[t.indexOf(m)]} venceu com ${m} pontos!`}return}
  return'Ação inválida'},
bot(s,i){if(s.over||s.turn!==i)return null;const free=CATS.filter(c=>!(c in s.cards[i]));
  const best=()=>{let b=free[0],bv=-1;for(const c of free){const v=points(s.dice,c)-(/^[1-6]$/.test(c)?+c*2.5:0)*.5;if(v>bv){bv=v;b=c}}return{b,bv}};
  if(!s.rolls)return{t:'roll'};const{b,bv}=best();if(s.rolls>=3||points(s.dice,b)>=30)return{t:'score',c:b};
  const cnt={};s.dice.forEach(d=>cnt[d]=(cnt[d]||0)+1);const top=+Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x]||y-x)[0];
  const want=s.dice.map(d=>d===top);const k=want.findIndex((w,k)=>w!==s.hold[k]);if(k>=0)return{t:'hold',k};return{t:'roll'}}
};
