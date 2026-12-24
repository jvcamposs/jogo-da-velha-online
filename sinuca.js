'use strict';
const W=2.54,H=1.27,R=.028575,POCKET=.062,ROLL=.42,AIR=.32,MAXV=5.2;
const pockets=[[0,0],[W/2,-.01],[W,0],[0,H],[W/2,H+.01],[W,H]];
const RACK=[1,9,2,10,8,3,11,4,12,5,13,6,14,15,7];
function create(){const balls=Array.from({length:16},(_,id)=>({id,x:0,y:0,vx:0,vy:0,pocketed:false}));balls[0].x=W*.25;balls[0].y=H/2;let k=0;for(let r=0;r<5;r++)for(let j=0;j<=r;j++){const b=balls[RACK[k++]];b.x=W*.72+r*R*1.75;b.y=H/2+(j-r/2)*R*2.02;}return {balls,turn:0,groups:[null,null],winner:null,foul:false,shot:null,shots:0,ballInHand:false,last:null};}
function step(s,dt=1/120){const b=s.balls;for(const x of b){if(x.pocketed)continue;x.x+=x.vx*dt;x.y+=x.vy*dt;let gone=false;for(const [px,py] of pockets)if(Math.hypot(x.x-px,x.y-py)<POCKET){gone=true;break;}if(gone){x.pocketed=true;x.vx=x.vy=0;if(s.shot){s.shot.pocketed.push(x.id);if(x.id===0)s.shot.scratch=true;}continue;}
 if(x.x<R||x.x>W-R){x.x=Math.max(R,Math.min(W-R,x.x));x.vx*=-.8;if(s.shot&&s.shot.firstHit!==null)s.shot.railAfterContact=true;}
 if(x.y<R||x.y>H-R){x.y=Math.max(R,Math.min(H-R,x.y));x.vy*=-.8;if(s.shot&&s.shot.firstHit!==null)s.shot.railAfterContact=true;}
 const sp=Math.hypot(x.vx,x.vy);if(sp<.015){x.vx=x.vy=0;}else{const ns=Math.max(0,sp-ROLL*dt)*Math.exp(-AIR*dt);x.vx*=ns/sp;x.vy*=ns/sp;}}
 for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const a=b[i],c=b[j];if(a.pocketed||c.pocketed)continue;const dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy);if(d>=2*R)continue;if(s.shot&&s.shot.firstHit===null&&(a.id===0||c.id===0))s.shot.firstHit=a.id===0?c.id:a.id;const nx=dx/(d||1),ny=dy/(d||1),ov=2*R-d;a.x-=nx*ov/2;a.y-=ny*ov/2;c.x+=nx*ov/2;c.y+=ny*ov/2;const rel=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;if(rel<0){const imp=-(1+.95)*rel/2;a.vx-=imp*nx;a.vy-=imp*ny;c.vx+=imp*nx;c.vy+=imp*ny;}}return s;}
const moving=s=>s.balls.some(b=>!b.pocketed&&(b.vx!==0||b.vy!==0));
function shoot(s,angle,power){if(s.winner!==null)throw Error('Partida encerrada');if(!Number.isFinite(angle)||!Number.isFinite(power)||power<=0||power>1)throw Error('Tacada inválida');if(moving(s))throw Error('Bolas em movimento');const c=s.balls[0];if(c.pocketed)throw Error('Posicione a bola branca');s.shot={firstHit:null,pocketed:[],scratch:false,railAfterContact:false};c.vx=Math.cos(angle)*power*MAXV;c.vy=Math.sin(angle)*power*MAXV;}
function placeCue(s,x,y){const c=s.balls[0];if(!s.ballInHand&&!c.pocketed)throw Error('Bola na mão indisponível');if(!Number.isFinite(x)||!Number.isFinite(y)||x<R||x>W-R||y<R||y>H-R||s.balls.slice(1).some(b=>!b.pocketed&&Math.hypot(b.x-x,b.y-y)<2*R))throw Error('Posição inválida para a branca');Object.assign(c,{x,y,vx:0,vy:0,pocketed:false});s.ballInHand=false;}
const type=id=>id===8?'eight':id>=1&&id<=7?'solid':id>=9&&id<=15?'stripe':null;
const remaining=(s,g)=>s.balls.filter(b=>!b.pocketed&&type(b.id)===g).length;
function settleShot(s,{firstHit=null,pocketed=[],scratch=false,railAfterContact=false}={}){if(s.winner!==null)throw Error('Partida encerrada');const p=s.turn,o=1-p,group=s.groups[p];const target=group===null?null:remaining(s,group)===0?'eight':group;const obj=pocketed.filter(id=>id!==0);let reason=null;
 if(scratch)reason='Branca encaçapada';else if(firstHit===null)reason='A branca não tocou nenhuma bola';else if(target===null&&firstHit===8)reason='Mesa aberta: não pode tocar a 8 primeiro';else if(target!==null&&type(firstHit)!==target)reason='Tocou primeiro a bola errada';else if(!railAfterContact&&!obj.length)reason='Nenhuma bola foi à tabela após o contato';
 const foul=reason!==null,isBreak=s.shots===0;s.shots++;
 if(pocketed.includes(8)){if(isBreak&&!scratch){Object.assign(s.balls[8],{pocketed:false,x:W*.72+2*R*1.75,y:H/2,vx:0,vy:0});s.last={by:p,foul,reason,pocketed,note:'8 no break: bola recolocada'};if(foul){s.turn=o;s.ballInHand=true;}s.foul=foul;return s.last;}
  s.winner=!foul&&target==='eight'?p:o;s.last={by:p,foul,reason:reason||(target==='eight'?null:'Bola 8 encaçapada antes da hora'),pocketed,winner:s.winner};return s.last;}
 if(group===null&&!foul&&!isBreak){const f=obj.find(id=>type(id)==='solid'||type(id)==='stripe');if(f!==undefined){s.groups[p]=type(f);s.groups[o]=s.groups[p]==='solid'?'stripe':'solid';}}
 const mine=s.groups[p];const keeps=!foul&&obj.some(id=>id!==8&&(mine===null||type(id)===mine));if(!keeps)s.turn=o;s.foul=foul;s.ballInHand=foul;s.last={by:p,foul,reason,pocketed,keeps};return s.last;}
function finishShot(s){if(!s.shot)throw Error('Sem tacada');if(moving(s))throw Error('Bolas em movimento');const e=s.shot;s.shot=null;return settleShot(s,e);}
module.exports={create,step,shoot,placeCue,settleShot,finishShot,moving,type,W,H,R,pockets};
