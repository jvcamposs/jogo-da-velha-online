'use strict';
// Cubo Mágico 3×3 — modelo de 54 adesivos; servidor valida todos os giros.
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const FACES={U:[1,1],D:[1,-1],R:[0,1],L:[0,-1],F:[2,1],B:[2,-1]};
const ST=[];const NRM=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
// cor inicial = índice da normal: 0 R,1 L,2 U,3 D,4 F,5 B
for(let c=0;c<6;c++){const n=NRM[c],a=n.findIndex(v=>v);for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++){const p=[0,0,0];p[a]=n[a];const o=[0,1,2].filter(k=>k!==a);p[o[0]]=u;p[o[1]]=w;ST.push({p,n,c});}}
const key=(p,n)=>p.join()+'|'+n.join();const IDX=new Map(ST.map((s,i)=>[key(s.p,s.n),i]));
function rot(v,a,sg,cw){const k=[0,0,0];k[a]=sg;const s=cw?-1:1;const cr=[k[1]*v[2]-k[2]*v[1],k[2]*v[0]-k[0]*v[2],k[0]*v[1]-k[1]*v[0]];const d=k[0]*v[0]+k[1]*v[1]+k[2]*v[2];return [0,1,2].map(i=>s*cr[i]+k[i]*d);}
const PERM={};for(const f in FACES){const [a,sg]=FACES[f];const pm=ST.map((s,i)=>s.p[a]===sg?IDX.get(key(rot(s.p,a,sg,true),rot(s.n,a,sg,true))):i);PERM[f]=pm;}
const solved=()=>ST.map(s=>s.c);
function turn(st,m){const f=m[0],q=m[1]==="'"?3:m[1]==='2'?2:1;let cur=st;for(let k=0;k<q;k++){const nx=cur.slice();PERM[f].forEach((j,i)=>{nx[j]=cur[i];});cur=nx;}return cur;}
const parse=str=>{const t=String(str||'').trim().split(/\s+/).filter(Boolean);if(t.length>120)throw Error('Movimentos demais');for(const m of t)if(!/^[UDRLFB]['2]?$/.test(m))throw Error('Movimento inválido');return t;};
const isSolved=st=>{for(let f=0;f<6;f++){const c=st[f*9];for(let i=1;i<9;i++)if(st[f*9+i]!==c)return false;}return true;};
const progress=st=>{let ok=0;for(let f=0;f<6;f++){const c=st[f*9+4];for(let i=0;i<9;i++)if(st[f*9+i]===c)ok++;}return Math.round((ok-6)/48*100);};
const inv=m=>m[1]==='2'?m:m[1]==="'"?m[0]:m+"'";
function scramble(){const out=[];let last='',prev='';const ax={U:1,D:1,R:0,L:0,F:2,B:2};while(out.length<22){const f='UDRLFB'[rnd(6)];if(f===last||(ax[f]===ax[last]&&prev===f))continue;prev=last;last=f;out.push(f+['',"'",'2'][rnd(3)]);}return out;}
const LIMIT=180000,PREP=5000,PAUSE=9000;
function newRound(s){const sc=scramble();let cube=solved();sc.forEach(m=>{cube=turn(cube,m);});Object.assign(s,{phase:'prep',scramble:sc,sol:sc.slice().reverse().map(inv),start:Date.now()+PREP,end:Date.now()+PREP+LIMIT,round:(s.round||0)+1,
 pl:Array.from({length:s.n},()=>({cube:cube.slice(),moves:0,done:false,time:null,gave:false,bi:0,target:40000+rnd(150000)})),results:null,nextAt:null});}
function finish(s){s.phase='end';const order=s.pl.map((p,i)=>({i,time:p.time,prog:p.done?100:progress(p.cube),moves:p.moves})).sort((a,b)=>(a.time??1e12)-(b.time??1e12)||b.prog-a.prog);
 order.forEach((o,k)=>{const pts=o.time!=null?Math.max(1,10-k*2):0;s.scores[o.i]+=pts;o.pts=pts;if(o.time!=null&&(s.best[o.i]==null||o.time<s.best[o.i]))s.best[o.i]=o.time;});s.results=order;s.nextAt=Date.now()+PAUSE;}
function tick(s){const now=Date.now();if(s.phase==='prep'&&now>=s.start){s.phase='play';return true;}
 if(s.phase==='play'&&(now>=s.end||s.pl.every(p=>p.done||p.gave))){finish(s);return true;}
 if(s.phase==='end'&&now>=s.nextAt){newRound(s);return true;}return false;}
module.exports={title:'Cubo Mágico',min:1,max:10,turn:()=>null,over:()=>false,tick,
 create(n){const s={n,scores:Array(n).fill(0),best:Array(n).fill(null)};newRound(s);return s;},
 view(s,p){const now=Date.now();return {phase:s.phase,round:s.round,scramble:s.scramble.join(' '),cube:s.pl[p].cube,me:{moves:s.pl[p].moves,done:s.pl[p].done,time:s.pl[p].time,gave:s.pl[p].gave},
  toStart:Math.max(0,s.start-now),left:Math.max(0,s.end-now),toNext:s.nextAt?Math.max(0,s.nextAt-now):null,limit:LIMIT,
  others:s.pl.map(x=>({moves:x.moves,done:x.done,time:x.time,gave:x.gave,prog:x.done?100:progress(x.cube)})),scores:s.scores,best:s.best,results:s.results};},
 actions:{
  move(s,p,[str]){tick(s);if(s.phase!=='play')throw Error(s.phase==='prep'?'Aguarde a contagem':'Tempo encerrado');const P=s.pl[p];if(P.done||P.gave)throw Error('Você já terminou esta rodada');
   for(const m of parse(str)){P.cube=turn(P.cube,m);P.moves++;if(isSolved(P.cube)){P.done=true;P.time=Date.now()-s.start;break;}}tick(s);return {done:P.done,time:P.time};},
  giveup(s,p){if(s.phase!=='play')throw Error('Nada a desistir');s.pl[p].gave=true;tick(s);},
  next(s,p){if(p!==0)throw Error('Apenas o anfitrião');if(s.phase!=='end')throw Error('A rodada ainda não terminou');newRound(s);}},
 bot(s,p){if(s.phase!=='play')return null;const P=s.pl[p];if(P.done||P.gave)return null;const el=Date.now()-s.start;
  if(P.target>LIMIT-3000)return null; // este virtual não consegue
  const want=Math.min(s.sol.length,Math.floor(el/P.target*s.sol.length));if(want<=P.bi)return null;const seq=s.sol.slice(P.bi,want);P.bi=want;return [['move',[seq.join(' ')]]];},
 _:{turn,solved,isSolved,PERM,scramble,progress}};
