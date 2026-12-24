const PATH=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
const HOME=[[[7,1],[7,2],[7,3],[7,4],[7,5]],[[1,7],[2,7],[3,7],[4,7],[5,7]],[[7,13],[7,12],[7,11],[7,10],[7,9]],[[13,7],[12,7],[11,7],[10,7],[9,7]]];
const SAFE=[0,8,13,21,26,34,39,47],COLN=['Vermelho','Verde','Amarelo','Azul'];
const colOf=(s,p)=>s.n===2?[0,2][p]:p;const abs=(s,p,pos)=>(colOf(s,p)*13+pos)%52;
function movable(s,p){const d=s.dice;return s.pos[p].map((x,k)=>(x<0&&d===6)||(x>=0&&x+d<=56)?k:-1).filter(k=>k>=0)}
module.exports={id:'ludo',name:'Ludo',min:2,max:4,cat:'Tabuleiro',icon:'🎲',desc:'2 a 4 jogadores. Tire 6 para sair, capture e leve as 4 peças para casa.',
PATH,HOME,SAFE,
init(n,o,names){return{n,names,pos:Array.from({length:n},()=>[-1,-1,-1,-1]),turn:0,dice:null,rolled:false,over:null,cols:[...Array(n).keys()].map(p=>n===2?[0,2][p]:p),msg:`${names[0]} começa. Role o dado!`}},
view(s,i){return{...s,me:i,movable:s.rolled&&s.turn===i?movable(s,i):[]}},
act(s,i,a){if(s.over)return'Partida encerrada';if(s.turn!==i)return'Não é sua vez';
  if(a.t==='roll'){if(s.rolled)return'Mova uma peça';s.dice=1+(Math.random()*6|0);s.rolled=true;
    if(!movable(s,i).length){s.msg=`${s.names[i]} tirou ${s.dice} e não pode mover.`;s.rolled=false;s.turn=(i+1)%s.n}
    else s.msg=`${s.names[i]} tirou ${s.dice}.`;return}
  if(a.t!=='move')return'Ação inválida';if(!s.rolled)return'Role o dado primeiro';const k=a.k|0;if(!movable(s,i).includes(k))return'Essa peça não pode mover';
  let x=s.pos[i][k],extra=s.dice===6,m='';x=x<0?0:x+s.dice;s.pos[i][k]=x;
  if(x<=50){const A=abs(s,i,x);if(!SAFE.includes(A))for(let p=0;p<s.n;p++){if(p===i)continue;s.pos[p].forEach((y,j)=>{if(y>=0&&y<=50&&abs(s,p,y)===A){s.pos[p][j]=-1;extra=true;m=` Capturou ${s.names[p]}!`}})}}
  if(x===56){extra=true;m=' Peça chegou em casa!'}
  s.rolled=false;if(s.pos[i].every(y=>y===56)){s.over=`${s.names[i]} venceu!`;s.msg=s.over;return}
  if(!extra)s.turn=(i+1)%s.n;s.msg=`${s.names[i]} moveu.${m}${extra?' Joga de novo.':''}`},
bot(s,i){if(s.over||s.turn!==i)return null;if(!s.rolled)return{t:'roll'};const mv=movable(s,i);let b=mv[0],bs=-1e9;
  for(const k of mv){const x=s.pos[i][k],nx=x<0?0:x+s.dice;let sc=x<0?30:nx;if(nx===56)sc+=60;
    if(nx<=50){const A=abs(s,i,nx);for(let p=0;p<s.n;p++)if(p!==i&&s.pos[p].some(y=>y>=0&&y<=50&&abs(s,p,y)===A)&&!SAFE.includes(A))sc+=100}
    if(sc>bs){bs=sc;b=k}}return{t:'move',k:b}}
};
