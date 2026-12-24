const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function line(b){return L.find(([a,c,d])=>b[a]!=null&&b[a]===b[c]&&b[a]===b[d])}
module.exports={id:'velha',name:'Jogo da Velha',min:2,max:2,cat:'Tabuleiro',icon:'✕',desc:'O clássico 3×3. Melhor de muitas.',
init(n,o,names){return{names,b:Array(9).fill(null),turn:0,start:0,score:[0,0,0],over:null}},
view(s){return s},
act(s,i,a){
  if(a.t==='again'){if(!s.roundOver)return'A rodada não terminou';s.start=1-s.start;s.b=Array(9).fill(null);s.turn=s.start;s.roundOver=null;s.line=null;return}
  if(s.roundOver)return'Rodada encerrada. Clique em Nova rodada';
  if(s.turn!==i)return'Não é sua vez';const c=a.cell|0;if(c<0||c>8||s.b[c]!=null)return'Casa ocupada';
  s.b[c]=i;const l=line(s.b);
  if(l){s.line=l;s.score[i]++;s.roundOver=s.names[i]+' venceu a rodada!'}else if(s.b.every(x=>x!=null)){s.score[2]++;s.roundOver='Deu velha!'}else s.turn=1-i},
bot(s,i){
  if(s.roundOver)return null;if(s.turn!==i)return null;const free=s.b.map((v,k)=>v==null?k:-1).filter(k=>k>=0);
  for(const who of[i,1-i])for(const k of free){const b=s.b.slice();b[k]=who;if(line(b))return{cell:k}}
  if(s.b[4]==null)return{cell:4};const cor=[0,2,6,8].filter(k=>s.b[k]==null);
  return{cell:(cor.length?cor:free)[Math.random()*(cor.length||free.length)|0]}},

};
