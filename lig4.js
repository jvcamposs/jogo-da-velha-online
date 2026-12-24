const W=7,H=6;
function win(b,r,c,p){for(const[x,y]of[[0,1],[1,0],[1,1],[1,-1]]){const l=[[r,c]];for(const s of[1,-1]){let rr=r+x*s,cc=c+y*s;while(rr>=0&&rr<H&&cc>=0&&cc<W&&b[rr][cc]===p){l.push([rr,cc]);rr+=x*s;cc+=y*s}}if(l.length>=4)return l}return null}
function drop(b,c){for(let r=H-1;r>=0;r--)if(b[r][c]==null)return r;return -1}
module.exports={id:'lig4',name:'Lig 4',min:2,max:2,cat:'Tabuleiro',icon:'🔴',desc:'Alinhe 4 fichas na horizontal, vertical ou diagonal.',
init(n,o,names){return{names,b:Array.from({length:H},()=>Array(W).fill(null)),turn:0,score:[0,0],start:0,over:null,roundOver:null,msg:`${names[0]} começa.`}},
view(s,i){return{...s,me:i}},
act(s,i,a){if(a.t==='again'){if(!s.roundOver)return'Rodada em andamento';s.start=1-s.start;s.b=Array.from({length:H},()=>Array(W).fill(null));s.turn=s.start;s.roundOver=null;s.line=null;s.last=null;s.msg=`${s.names[s.turn]} começa.`;return}
  if(s.roundOver)return'Rodada encerrada';if(s.turn!==i)return'Não é sua vez';const c=a.c|0;if(c<0||c>=W)return'Coluna inválida';const r=drop(s.b,c);if(r<0)return'Coluna cheia';
  s.b[r][c]=i;s.last=[r,c];const l=win(s.b,r,c,i);
  if(l){s.line=l;s.score[i]++;s.roundOver=s.msg=`${s.names[i]} ligou 4!`}else if(s.b[0].every(x=>x!=null)){s.roundOver=s.msg='Empate!'}else{s.turn=1-i;s.msg=`Vez de ${s.names[1-i]}.`}},
bot(s,i){if(s.roundOver||s.turn!==i)return null;const cols=[...Array(W).keys()].filter(c=>drop(s.b,c)>=0);
  for(const p of[i,1-i])for(const c of cols){const r=drop(s.b,c);s.b[r][c]=p;const w=win(s.b,r,c,p);s.b[r][c]=null;if(w)return{c}}
  const safe=cols.filter(c=>{const r=drop(s.b,c);if(r===0)return true;s.b[r][c]=i;s.b[r-1][c]=1-i;const w=win(s.b,r-1,c,1-i);s.b[r-1][c]=null;s.b[r][c]=null;return!w});
  const pool=(safe.length?safe:cols).sort((a,b)=>Math.abs(3-a)-Math.abs(3-b)+Math.random()*2-1);return{c:pool[0]}}
};
