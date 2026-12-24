const{in8}=require('./util');const DG=[[1,1],[1,-1],[-1,1],[-1,-1]];
const has=(l,r,c)=>l.some(x=>x[0]===r&&x[1]===c);
function caps(b,r,c,pc,taken){const res=[];
  for(const[dr,dc]of DG){
    if(!pc.k){const mr=r+dr,mc=c+dc,lr=r+2*dr,lc=c+2*dc;
      if(in8(lr,lc)&&b[mr][mc]&&b[mr][mc].p!==pc.p&&!has(taken,mr,mc)&&!b[lr][lc]){const t2=[...taken,[mr,mc]],sub=caps(b,lr,lc,pc,t2);
        if(sub.length)sub.forEach(x=>res.push({path:[[lr,lc],...x.path],caps:[[mr,mc],...x.caps]}));else res.push({path:[[lr,lc]],caps:[[mr,mc]]})}}
    else{let k=1;while(in8(r+k*dr,c+k*dc)&&!b[r+k*dr][c+k*dc])k++;const mr=r+k*dr,mc=c+k*dc;
      if(in8(mr,mc)&&b[mr][mc].p!==pc.p&&!has(taken,mr,mc)){let j=k+1;
        while(in8(r+j*dr,c+j*dc)&&!b[r+j*dr][c+j*dc]){const lr=r+j*dr,lc=c+j*dc,t2=[...taken,[mr,mc]],sub=caps(b,lr,lc,pc,t2);
          if(sub.length)sub.forEach(x=>res.push({path:[[lr,lc],...x.path],caps:[[mr,mc],...x.caps]}));else res.push({path:[[lr,lc]],caps:[[mr,mc]]});j++}}}}
  return res}
function moves(s,p){const b=s.b,all=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const pc=b[r][c];if(!pc||pc.p!==p)continue;b[r][c]=null;caps(b,r,c,pc,[]).forEach(x=>all.push({from:[r,c],...x}));b[r][c]=pc}
  if(all.length){const mx=Math.max(...all.map(x=>x.caps.length));return all.filter(x=>x.caps.length===mx)}
  const dr=p===0?-1:1;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const pc=b[r][c];if(!pc||pc.p!==p)continue;
    if(!pc.k){for(const dc of[-1,1])if(in8(r+dr,c+dc)&&!b[r+dr][c+dc])all.push({from:[r,c],path:[[r+dr,c+dc]],caps:[]})}
    else for(const[x,y]of DG){let k=1;while(in8(r+k*x,c+k*y)&&!b[r+k*x][c+k*y]){all.push({from:[r,c],path:[[r+k*x,c+k*y]],caps:[]});k++}}}
  return all}
module.exports={id:'damas',name:'Damas',min:2,max:2,cat:'Tabuleiro',icon:'⛀',desc:'Regra brasileira: captura obrigatória, lei da maioria e dama voadora.',
moves,
init(n,o,names){const b=Array.from({length:8},()=>Array(8).fill(null));for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2===1){if(r<3)b[r][c]={p:1,k:false};if(r>4)b[r][c]={p:0,k:false}}
  return{names,b,turn:0,quiet:0,last:null,over:null,msg:`${names[0]} começa (peças claras).`}},
view(s,i){const v=JSON.parse(JSON.stringify(s));v.me=i;v.moves=i===s.turn&&!s.over?moves(s,i):[];return v},
act(s,i,a){if(s.over)return'Partida encerrada';if(s.turn!==i)return'Não é sua vez';const f=a.from||[],t=a.to||[];
  const m=moves(s,i).find(x=>x.from[0]===f[0]&&x.from[1]===f[1]&&x.path[x.path.length-1][0]===t[0]&&x.path[x.path.length-1][1]===t[1]);
  if(!m){const any=moves(s,i);return any.length&&any[0].caps.length?`Captura obrigatória (máximo: ${any[0].caps.length})`:'Movimento inválido'}
  const pc=s.b[f[0]][f[1]];s.b[f[0]][f[1]]=null;m.caps.forEach(([r,c])=>s.b[r][c]=null);const[er,ec]=m.path[m.path.length-1];s.b[er][ec]=pc;
  if(!pc.k&&((i===0&&er===0)||(i===1&&er===7))){pc.k=true}
  s.quiet=m.caps.length?0:(pc.k?s.quiet+1:0);s.last={from:f,path:m.path,caps:m.caps};s.turn=1-i;
  s.msg=m.caps.length?`${s.names[i]} capturou ${m.caps.length} peça${m.caps.length>1?'s':''}.`:`Vez de ${s.names[s.turn]}.`;
  if(!moves(s,1-i).length)s.over=`${s.names[i]} venceu!`;else if(s.quiet>=40)s.over='Empate (20 lances de dama sem captura).'},
bot(s,i){if(s.over||s.turn!==i)return null;const ms=moves(s,i);const m=ms[Math.random()*ms.length|0];return{from:m.from,to:m.path[m.path.length-1]}}
};
