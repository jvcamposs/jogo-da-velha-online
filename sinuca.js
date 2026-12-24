const W=1000,H=500,R=11,PR=24;
const POCKETS=[[0,0],[W/2,-4],[W,0],[0,H],[W/2,H+4],[W,H]];
function rack(mode){const b=[{n:0,x:250,y:250,in:false}];const nums=[1,2,3,4,5,6,7,9,10,11,12,13,14,15].sort(()=>Math.random()-.5);
  let k=0;for(let row=0;row<5;row++)for(let j=0;j<=row;j++){const x=730+row*R*1.75,y=250+(j-row/2)*R*2.02;let n;
    if(row===2&&j===1)n=8;else if(mode==='vez'&&row===0)n=1;else{n=nums[k++];if(mode==='vez'&&n===1)n=nums[k++]}b.push({n,x,y,in:false})}
  if(mode==='vez'){const have=new Set(b.map(x=>x.n));for(const x of b)if(x.n===undefined){x.n=[...Array(16).keys()].find(z=>!have.has(z));have.add(x.n)}}
  return b}
function free(s,x,y){return x>R&&x<W-R&&y>R&&y<H-R&&s.balls.every(b=>b.in||Math.hypot(b.x-x,b.y-y)>2*R+1)}
function spot(s,b,x0=750,y0=250){for(let d=0;d<400;d+=3){for(const[x,y]of[[x0+d,y0],[x0-d,y0],[x0,y0+d],[x0,y0-d]])if(free(s,x,y)){b.x=x;b.y=y;b.in=false;return}}}
function simulate(s,ang,pow){const B=s.balls.filter(b=>!b.in);const cue=B.find(b=>b.n===0);const v=4+pow*26;
  for(const b of B){b.vx=0;b.vy=0}cue.vx=Math.cos(ang)*v;cue.vy=Math.sin(ang)*v;
  const frames=[],potted=[];let first=null,rails=0;const SUB=4;
  for(let step=0;step<1600;step++){let moving=false;
    for(let sub=0;sub<SUB;sub++){
      for(const b of B){if(b.in)continue;b.x+=b.vx/SUB;b.y+=b.vy/SUB;
        for(const[px,py]of POCKETS)if(Math.hypot(b.x-px,b.y-py)<PR){b.in=true;b.vx=b.vy=0;potted.push(b.n);break}
        if(b.in)continue;
        if(b.x<R){b.x=R;b.vx=-b.vx*.8;rails++}if(b.x>W-R){b.x=W-R;b.vx=-b.vx*.8;rails++}
        if(b.y<R){b.y=R;b.vy=-b.vy*.8;rails++}if(b.y>H-R){b.y=H-R;b.vy=-b.vy*.8;rails++}}
      for(let a=0;a<B.length;a++)for(let c=a+1;c<B.length;c++){const p=B[a],q=B[c];if(p.in||q.in)continue;
        const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>=2*R||d===0)continue;const nx=dx/d,ny=dy/d;
        const rel=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;if(rel>0){p.vx-=rel*nx;p.vy-=rel*ny;q.vx+=rel*nx;q.vy+=rel*ny;
          if(first===null){if(p.n===0)first=q.n;else if(q.n===0)first=p.n}}
        const ov=(2*R-d)/2;p.x-=nx*ov;p.y-=ny*ov;q.x+=nx*ov;q.y+=ny*ov}}
    for(const b of B){if(b.in)continue;b.vx*=.987;b.vy*=.987;if(Math.hypot(b.vx,b.vy)<.06){b.vx=b.vy=0}else moving=true}
    if(step%2===0)frames.push(s.balls.map(b=>b.in?null:[Math.round(b.x),Math.round(b.y)]));
    if(!moving)break}
  frames.push(s.balls.map(b=>b.in?null:[Math.round(b.x),Math.round(b.y)]));
  for(const b of B){delete b.vx;delete b.vy}
  return{frames,potted,first,rails}}
const group=n=>n>=1&&n<=7?'lisas':n>=9?'listradas':null;
function onTable(s,f){return s.balls.filter(b=>!b.in&&f(b.n))}
function lowest(s){const l=onTable(s,n=>n>0).map(b=>b.n);return l.length?Math.min(...l):null}
module.exports={id:'sinuca',name:'Sinuca',min:2,max:10,cat:'Salão',icon:'🎱',desc:'2 jogadores: Bola 8 (lisas × listradas). 3 a 10: Bola da Vez com pontuação.',
W,H,R,POCKETS,simulate,
init(n,o,names){const mode=n===2?'8':'vez';const s={n,names,mode,balls:rack(mode),turn:0,groups:Array(n).fill(null),score:Array(n).fill(0),bih:true,shots:0,shotId:0,frames:null,over:null,
  msg:mode==='8'?`Bola 8! ${names[0]} abre a partida (posicione a branca).`:`Bola da Vez com ${n} jogadores. Mire sempre na menor bola. ${names[0]} abre.`};return s},
view(s,i){return{...s,frames:Date.now()-(s.shotAt||0)<8000?s.frames:null,me:i,target:s.mode==='vez'?lowest(s):null}},
act(s,i,a){if(s.over)return'Partida encerrada';if(s.turn!==i)return'Não é sua vez';const cue=s.balls[0];
  if(a.t==='place'){if(!s.bih)return'Sem bola na mão';const x=+a.x,y=+a.y;if(!free(s,x,y))return'Posição ocupada';
    if(s.shots===0&&x>250)return'Na abertura, posicione a branca antes da linha (lado esquerdo)';cue.x=x;cue.y=y;cue.in=false;s.placed=true;return}
  if(a.t!=='shoot')return'Ação inválida';const ang=+a.ang,pow=Math.max(.05,Math.min(1,+a.pow||.5));if(!isFinite(ang))return'Mira inválida';
  if(cue.in)return'Posicione a branca';
  const tgt=s.mode==='vez'?lowest(s):null;const before={own:s.groups[i]};
  const r=simulate(s,ang,pow);s.frames=r.frames;s.shotAt=Date.now();s.shotId++;s.busyUntil=Date.now()+r.frames.length*1000/60+250;s.bih=false;s.placed=false;s.shots++;
  const pot=r.potted.filter(n=>n>0),scratch=r.potted.includes(0);const nextP=(i+1)%s.n;let foul=null,keep=false,m='';
  if(s.mode==='8'){const own=s.groups[i];const ownLeft=own?onTable(s,n=>group(n)===own).length:1;
    if(r.first===null)foul='não acertou nenhuma bola';else if(scratch)foul='bola branca caçapada';
    else if(own){const need=onTable(s,n=>group(n)===own).length+pot.filter(n=>group(n)===own).length>0?own:'8';if(need==='8'?r.first!==8:group(r.first)!==own)foul='acertou primeiro a bola errada'}
    else if(r.first===8)foul='acertou a bola 8 primeiro';
    if(pot.includes(8)){
      if(s.shots===1){spot(s,s.balls.find(b=>b.n===8));m='Bola 8 voltou à mesa. '}
      else{const cleared=own&&onTable(s,n=>group(n)===own).length===0&&!pot.some(n=>group(n)===own&&false);
        if(cleared&&!foul){s.over=`${s.names[i]} encaçapou a 8 e venceu!`}else{s.over=`${s.names[i]} encaçapou a 8 fora de hora. ${s.names[1-i]} venceu!`}
        s.msg=s.over;if(scratch)spot(s,cue,250,250);return}}
    if(!foul&&!own){const g=pot.map(group).find(Boolean);if(g){s.groups[i]=g;s.groups[1-i]=g==='lisas'?'listradas':'lisas';m+=`${s.names[i]} fica com as ${g}. `}}
    const mine=s.groups[i];if(!foul&&pot.some(n=>mine?group(n)===mine:n!==8))keep=true;
    s.score=[0,1].map(p=>s.groups[p]?7-onTable(s,n=>group(n)===s.groups[p]).length:0)}
  else{if(r.first===null)foul='não acertou nenhuma bola';else if(scratch)foul='bola branca caçapada';else if(r.first!==tgt)foul=`não acertou primeiro a bola ${tgt}`;
    if(foul){s.score[i]-=tgt;pot.forEach(n=>spot(s,s.balls.find(b=>b.n===n)));m+=`Falta: −${tgt}. `}
    else if(pot.length){const v=pot.reduce((a,b)=>a+b,0);s.score[i]+=v;keep=true;m+=`${s.names[i]} encaçapou ${pot.join(', ')} (+${v}). `}
    if(!onTable(s,n=>n>0).length){const mx=Math.max(...s.score);const w=s.score.map((v,p)=>v===mx?s.names[p]:null).filter(Boolean);s.over=`Fim! ${w.join(' e ')} venceu com ${mx} pontos.`;s.msg=m+s.over;return}}
  if(scratch){cue.in=true;spot(s,cue,250,250)}
  if(foul){s.turn=nextP;s.bih=true;s.msg=m+`Falta (${foul}). ${s.names[nextP]} joga com bola na mão.`}
  else if(keep)s.msg=m+`${s.names[i]} continua.`;else{s.turn=nextP;s.msg=m+`Vez de ${s.names[nextP]}.`}},
bot(s,i){if(s.over||s.turn!==i)return null;const cue=s.balls[0];
  if(s.bih&&!s.placed){for(let t=0;t<50;t++){const x=60+Math.random()*180,y=60+Math.random()*380;if(free(s,x,y))return{t:'place',x,y}}}
  let tg;if(s.mode==='vez'){const l=lowest(s);tg=s.balls.filter(b=>!b.in&&b.n===l)}
  else{const own=s.groups[i];tg=s.balls.filter(b=>!b.in&&b.n>0&&(own?group(b.n)===own:b.n!==8));if(!tg.length)tg=s.balls.filter(b=>!b.in&&b.n===8)}
  let best=null,bs=-1e9;for(const b of tg)for(const[px,py]of POCKETS){const dx=px-b.x,dy=py-b.y,d=Math.hypot(dx,dy);const gx=b.x-dx/d*2*R,gy=b.y-dy/d*2*R;
    const ax=gx-cue.x,ay=gy-cue.y,ad=Math.hypot(ax,ay);const cut=(ax*dx+ay*dy)/(ad*d);if(cut<.2)continue;const sc=cut*3-d/600-ad/900;if(sc>bs){bs=sc;best={ang:Math.atan2(ay,ax)+(Math.random()-.5)*.03,pow:Math.min(1,.35+(d+ad)/1800)}}}
  if(!best){const b=tg[0];best={ang:Math.atan2(b.y-cue.y,b.x-cue.x),pow:.6}}
  if(s.shots===0)best={ang:(Math.random()-.5)*.04,pow:1};return{t:'shoot',...best}}
};
