const SHIPS=[['Porta-aviões',5],['Encouraçado',4],['Cruzador',3],['Submarino',3],['Contratorpedeiro',2],['Corveta',2],['Patrulha',2]];
const N=10,key=(r,c)=>r+','+c;
function fleet(){for(let t=0;t<500;t++){const occ=new Set(),f=[];let ok=true;
  for(const[n,l]of SHIPS){let placed=false;
    for(let k=0;k<200&&!placed;k++){const h=Math.random()<.5,r=Math.random()*(h?N:N-l+1)|0,c=Math.random()*(h?N-l+1:N)|0;
      const cells=[];for(let j=0;j<l;j++)cells.push(h?[r,c+j]:[r+j,c]);
      if(cells.some(([a,b])=>{for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(occ.has(key(a+x,b+y)))return true;return false}))continue;
      cells.forEach(([a,b])=>occ.add(key(a,b)));f.push({n,l,h,cells,hits:0});placed=true}
    if(!placed){ok=false;break}}
  if(ok)return f}throw new Error('frota')}
module.exports={id:'naval',name:'Batalha Naval',min:2,max:2,cat:'Tabuleiro',icon:'⚓',desc:'Mapa 10×10, 7 navios. Acertou, joga de novo.',
init(n,o,names){return{names,phase:'setup',fleets:[fleet(),fleet()],shots:[{},{}],ready:[false,false],turn:0,last:[null,null],over:null,msg:'Posicione sua frota e clique em Pronto.'}},
view(s,i){const me=i<0?0:i,op=1-me;
  const sunkOp=s.fleets[op].filter(f=>f.hits>=f.l);
  return{names:s.names,phase:s.phase,turn:s.turn,over:s.over,msg:s.msg,ready:s.ready,me,
    myFleet:s.fleets[me],incoming:s.shots[op],myShots:s.shots[me],lastIn:s.last[op],lastOut:s.last[me],
    enemySunk:s.over?s.fleets[op]:sunkOp,afloat:[s.fleets[me].filter(f=>f.hits<f.l).length,s.fleets[op].filter(f=>f.hits<f.l).length]}},
act(s,i,a){if(s.over)return'Partida encerrada';
  if(s.phase==='setup'){
    if(a.t==='shuffle'){if(s.ready[i])return'Você já confirmou';s.fleets[i]=fleet();return}
    if(a.t==='ready'){s.ready[i]=true;if(s.ready[0]&&s.ready[1]){s.phase='battle';s.msg='Batalha! '+s.names[0]+' começa.'}return}
    return'Confirme a frota primeiro'}
  if(a.t!=='fire')return'Ação inválida';if(s.turn!==i)return'Não é sua vez';
  const r=a.r|0,c=a.c|0;if(r<0||r>=N||c<0||c>=N)return'Fora do mapa';const k=key(r,c);if(s.shots[i][k])return'Você já atirou aí';
  const op=1-i,ship=s.fleets[op].find(f=>f.cells.some(([x,y])=>x===r&&y===c));s.last[i]=[r,c];
  if(ship){s.shots[i][k]='h';ship.hits++;
    if(ship.hits>=ship.l){s.msg=`${s.names[i]} afundou o ${ship.n}!`;if(s.fleets[op].every(f=>f.hits>=f.l)){s.over=s.names[i]+' venceu a batalha!';s.winner=i}}
    else s.msg=`${s.names[i]} acertou um navio e joga de novo.`}
  else{s.shots[i][k]='m';s.turn=op;s.msg=`${s.names[i]} errou (água). Vez de ${s.names[op]}.`}},
bot(s,i){if(s.over)return null;
  if(s.phase==='setup')return s.ready[i]?null:{t:'ready'};if(s.turn!==i)return null;
  const sh=s.shots[i],op=1-i,sunk=new Set();s.fleets[op].filter(f=>f.hits>=f.l).forEach(f=>f.cells.forEach(([a,b])=>sunk.add(key(a,b))));
  const hits=Object.keys(sh).filter(k=>sh[k]==='h'&&!sunk.has(k)).map(k=>k.split(',').map(Number));
  const free=(r,c)=>r>=0&&r<N&&c>=0&&c<N&&!sh[key(r,c)];
  if(hits.length){const cand=[];
    if(hits.length>1){const h=hits.every(x=>x[0]===hits[0][0]);const sorted=hits.sort((a,b)=>h?a[1]-b[1]:a[0]-b[0]);const A=sorted[0],B=sorted[sorted.length-1];
      if(h){cand.push([A[0],A[1]-1],[B[0],B[1]+1])}else{cand.push([A[0]-1,A[1]],[B[0]+1,B[1]])}}
    for(const[r,c]of hits)cand.push([r+1,c],[r-1,c],[r,c+1],[r,c-1]);
    const ok=cand.filter(([r,c])=>free(r,c));if(ok.length)return{t:'fire',r:ok[0][0],c:ok[0][1]}}
  const opts=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(free(r,c)&&(r+c)%2===0)opts.push([r,c]);
  if(!opts.length)for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(free(r,c))opts.push([r,c]);
  const p=opts[Math.random()*opts.length|0];return{t:'fire',r:p[0],c:p[1]}}
};
