const{in8}=require('./util');const DR=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function flips(b,r,c,p){if(b[r][c]!=null)return[];const out=[];for(const[x,y]of DR){const l=[];let rr=r+x,cc=c+y;while(in8(rr,cc)&&b[rr][cc]===1-p){l.push([rr,cc]);rr+=x;cc+=y}
  if(l.length&&in8(rr,cc)&&b[rr][cc]===p)out.push(...l)}return out}
function moves(b,p){const m=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(flips(b,r,c,p).length)m.push([r,c]);return m}
const cnt=(b,p)=>b.flat().filter(x=>x===p).length;
function end(s){const a=cnt(s.b,0),b=cnt(s.b,1);s.over=a===b?`Empate ${a}×${b}!`:`${s.names[a>b?0:1]} venceu ${Math.max(a,b)}×${Math.min(a,b)}!`}
module.exports={id:'reversi',name:'Reversi',min:2,max:2,cat:'Tabuleiro',icon:'◐',desc:'Cerque as peças do adversário para virá-las.',
init(n,o,names){const b=Array.from({length:8},()=>Array(8).fill(null));b[3][3]=b[4][4]=1;b[3][4]=b[4][3]=0;return{names,b,turn:0,over:null,msg:`${names[0]} (pretas) começa.`}},
view(s,i){return{...s,me:i,moves:s.turn===i&&!s.over?moves(s.b,i):[],count:[cnt(s.b,0),cnt(s.b,1)]}},
act(s,i,a){if(s.over)return'Partida encerrada';if(s.turn!==i)return'Não é sua vez';const r=a.r|0,c=a.c|0;if(!in8(r,c))return'Inválido';
  const f=flips(s.b,r,c,i);if(!f.length)return'Jogada inválida';s.b[r][c]=i;f.forEach(([x,y])=>s.b[x][y]=i);s.last=[r,c];
  if(moves(s.b,1-i).length){s.turn=1-i;s.msg=`Vez de ${s.names[1-i]}.`}else if(moves(s.b,i).length)s.msg=`${s.names[1-i]} não tem jogada; ${s.names[i]} joga de novo.`;else end(s)},
bot(s,i){if(s.over||s.turn!==i)return null;const m=moves(s.b,i);const corner=m.find(([r,c])=>(r===0||r===7)&&(c===0||c===7));
  let b=corner;if(!b){let bs=-1;for(const x of m){const v=flips(s.b,x[0],x[1],i).length+Math.random();if(v>bs){bs=v;b=x}}}return{r:b[0],c:b[1]}}
};
