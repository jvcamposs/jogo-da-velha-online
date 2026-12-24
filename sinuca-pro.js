'use strict';
// Sinuca MAISON: 2 jogadores = Par ou Ímpar · 3 a 10 jogadores = Bola da Vez
const crypto=require('crypto');
const W=2.54,H=1.27,R=.028575,POCKET=.062,ROLL=.42,AIR=.32,MAXV=5.2;
const pockets=[[0,0],[W/2,-.01],[W,0],[0,H],[W/2,H+.01],[W,H]];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const type=id=>id===15?'final':id>=1&&id<=14?(id%2?'odd':'even'):null;
const GROUP={odd:'Ímpares',even:'Pares',final:'Bola 15'};
function create(n=2){n=Math.max(2,Math.min(10,Math.floor(Number(n))||2));const mode=n===2?'parimpar':'bolavez';
 const balls=Array.from({length:16},(_,id)=>({id,x:0,y:0,vx:0,vy:0,pocketed:false}));balls[0].x=W*.25;balls[0].y=H/2;
 const rest=shuffle([2,3,4,5,6,7,8,9,10,11,12,13,14,15].filter(x=>!(mode==='parimpar'&&x===15)));const order=[1,...rest];if(mode==='parimpar')order.splice(4,0,15);
 let k=0;for(let r=0;r<5;r++)for(let j=0;j<=r;j++){const b=balls[order[k++]];b.x=W*.72+r*R*1.75;b.y=H/2+(j-r/2)*R*2.02;}
 return {n,mode,balls,turn:0,groups:Array(n).fill(null),scores:Array(n).fill(0),winner:null,shot:null,shots:0,ballInHand:false,last:null,lastShot:null};}
function step(s,dt=1/120){const b=s.balls;for(const x of b){if(x.pocketed)continue;x.x+=x.vx*dt;x.y+=x.vy*dt;let gone=false;for(const [px,py] of pockets)if(Math.hypot(x.x-px,x.y-py)<POCKET){gone=true;break;}
  if(gone){x.pocketed=true;x.vx=x.vy=0;if(s.shot){s.shot.pocketed.push(x.id);if(x.id===0)s.shot.scratch=true;}continue;}
  if(x.x<R||x.x>W-R){x.x=Math.max(R,Math.min(W-R,x.x));x.vx*=-.8;if(s.shot&&s.shot.firstHit!==null)s.shot.railAfterContact=true;}
  if(x.y<R||x.y>H-R){x.y=Math.max(R,Math.min(H-R,x.y));x.vy*=-.8;if(s.shot&&s.shot.firstHit!==null)s.shot.railAfterContact=true;}
  const sp=Math.hypot(x.vx,x.vy);if(sp<.015){x.vx=x.vy=0;}else{const ns=Math.max(0,sp-ROLL*dt)*Math.exp(-AIR*dt);x.vx*=ns/sp;x.vy*=ns/sp;}}
 for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const a=b[i],c=b[j];if(a.pocketed||c.pocketed)continue;const dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy);if(d>=2*R)continue;
  if(s.shot&&s.shot.firstHit===null&&(a.id===0||c.id===0))s.shot.firstHit=a.id===0?c.id:a.id;const nx=dx/(d||1),ny=dy/(d||1),ov=2*R-d;a.x-=nx*ov/2;a.y-=ny*ov/2;c.x+=nx*ov/2;c.y+=ny*ov/2;
  const rel=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;if(rel<0){const imp=-(1+.95)*rel/2;a.vx-=imp*nx;a.vy-=imp*ny;c.vx+=imp*nx;c.vy+=imp*ny;}}return s;}
const moving=s=>s.balls.some(b=>!b.pocketed&&(b.vx!==0||b.vy!==0));
const ballOn=s=>{const l=s.balls.filter(b=>b.id&&!b.pocketed);return l.length?Math.min(...l.map(b=>b.id)):null;};
const remaining=(s,g)=>s.balls.filter(b=>!b.pocketed&&type(b.id)===g).length;
function shoot(s,angle,power){if(s.winner!==null)throw Error('Partida encerrada');if(!Number.isFinite(angle)||!Number.isFinite(power)||power<=0||power>1)throw Error('Tacada inválida');if(moving(s))throw Error('Bolas em movimento');
 const c=s.balls[0];if(c.pocketed||s.ballInHand)throw Error('Posicione a bola branca');s.shot={firstHit:null,pocketed:[],scratch:false,railAfterContact:false,on:ballOn(s)};c.vx=Math.cos(angle)*power*MAXV;c.vy=Math.sin(angle)*power*MAXV;}
function placeCue(s,x,y){const c=s.balls[0];if(!s.ballInHand&&!c.pocketed)throw Error('Bola na mão indisponível');
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<R||x>W-R||y<R||y>H-R||s.balls.slice(1).some(b=>!b.pocketed&&Math.hypot(b.x-x,b.y-y)<2*R))throw Error('Posição inválida para a branca');
 Object.assign(c,{x,y,vx:0,vy:0,pocketed:false});s.ballInHand=false;}
function respot(s,id){const b=s.balls[id];let x=W*.72+2*R*1.75;while(s.balls.some(o=>o!==b&&!o.pocketed&&Math.hypot(o.x-x,o.y-H/2)<2.05*R)&&x<W-R)x+=R*.5;Object.assign(b,{pocketed:false,x,y:H/2,vx:0,vy:0});}
function settleParImpar(s,e){const p=s.turn,o=1-p,g=s.groups[p];const target=g===null?null:remaining(s,g)===0?'final':g;const obj=e.pocketed.filter(id=>id!==0);let reason=null;
 if(e.scratch)reason='Branca encaçapada';else if(e.firstHit===null)reason='A branca não tocou nenhuma bola';
 else if(target===null&&e.firstHit===15)reason='Mesa aberta: não pode tocar a 15 primeiro';
 else if(target!==null&&type(e.firstHit)!==target)reason=target==='final'?'Era a vez da bola 15':'Tocou primeiro uma bola do adversário';
 else if(!e.railAfterContact&&!obj.length)reason='Nenhuma bola foi à tabela após o contato';
 const foul=reason!==null,isBreak=s.shots===0;s.shots++;
 if(obj.includes(15)){if(isBreak&&!e.scratch){respot(s,15);s.last={by:p,foul,reason,pocketed:obj,note:'15 na saída: bola recolocada',keeps:!foul};if(foul){s.turn=o;s.ballInHand=true;}else s.ballInHand=false;return s.last;}
  s.winner=!foul&&target==='final'?p:o;s.ballInHand=false;s.last={by:p,foul,reason:reason||(target==='final'?null:'Bola 15 encaçapada antes da hora'),pocketed:obj,winner:s.winner};return s.last;}
 if(g===null&&!foul&&!isBreak){const f=obj.find(id=>id!==15);if(f!==undefined){s.groups[p]=type(f);s.groups[o]=type(f)==='odd'?'even':'odd';}}
 const mine=s.groups[p];const keeps=!foul&&obj.some(id=>mine===null||type(id)===mine);if(!keeps)s.turn=o;s.ballInHand=foul;s.last={by:p,foul,reason,pocketed:obj,keeps};return s.last;}
function settleBolaVez(s,e){const p=s.turn,on=e.on;const obj=e.pocketed.filter(id=>id!==0);let reason=null;
 if(e.scratch)reason='Branca encaçapada';else if(e.firstHit===null)reason='A branca não tocou nenhuma bola';
 else if(e.firstHit!==on)reason=`Tocou primeiro a ${e.firstHit}; a bola da vez era a ${on}`;
 else if(!e.railAfterContact&&!obj.length)reason='Nenhuma bola foi à tabela após o contato';
 const foul=reason!==null;s.shots++;let pts;
 if(foul){pts=-Math.max(4,on||4);}else pts=obj.reduce((a,b)=>a+b,0);s.scores[p]+=pts;
 const keeps=!foul&&obj.length>0;s.ballInHand=foul;
 if(ballOn(s)===null){const best=Math.max(...s.scores);s.winner=s.scores.indexOf(best);s.ballInHand=false;s.last={by:p,foul,reason,pocketed:obj,pts,winner:s.winner,on};return s.last;}
 if(!keeps)s.turn=(p+1)%s.n;s.last={by:p,foul,reason,pocketed:obj,keeps,pts,on};return s.last;}
function finishShot(s){if(!s.shot)throw Error('Sem tacada');if(moving(s))throw Error('Bolas em movimento');const e=s.shot;s.shot=null;return s.mode==='parimpar'?settleParImpar(s,e):settleBolaVez(s,e);}
module.exports={create,step,shoot,placeCue,finishShot,moving,ballOn,remaining,type,GROUP,W,H,R,pockets};
