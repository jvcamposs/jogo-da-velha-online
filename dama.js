'use strict';
const D4=[[1,1],[1,-1],[-1,1],[-1,-1]];const inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const sideOf=ch=>ch?(ch.toLowerCase()==='w'?0:1):-1;const isK=ch=>ch==='W'||ch==='B';
function initial(){const b=Array(64).fill('');for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2===1){if(r<3)b[r*8+c]='b';else if(r>4)b[r*8+c]='w';}return b;}
function captures(b,from,sd){const piece=b[from];const king=isK(piece),res=[];const bb=b.slice();bb[from]='';
 (function dfs(pos,path,caps){let found=false;const r=pos>>3,c=pos&7;for(const [dr,dc] of D4){
   if(!king){const r1=r+dr,c1=c+dc,r2=r+2*dr,c2=c+2*dc;if(!inb(r2,c2))continue;const mid=bb[r1*8+c1];if(mid&&sideOf(mid)===1-sd&&!caps.includes(r1*8+c1)&&!bb[r2*8+c2]){found=true;dfs(r2*8+c2,[...path,r2*8+c2],[...caps,r1*8+c1]);}}
   else{let x=r+dr,y=c+dc;while(inb(x,y)&&!bb[x*8+y]){x+=dr;y+=dc;}if(!inb(x,y))continue;const mid=bb[x*8+y];if(sideOf(mid)!==1-sd||caps.includes(x*8+y))continue;let lx=x+dr,ly=y+dc;while(inb(lx,ly)&&!bb[lx*8+ly]){found=true;dfs(lx*8+ly,[...path,lx*8+ly],[...caps,x*8+y]);lx+=dr;ly+=dc;}}}
  if(!found&&caps.length)res.push({from,path,caps});})(from,[],[]);return res;}
function legal(st){const b=st.board,sd=st.turn;let caps=[];for(let i=0;i<64;i++)if(sideOf(b[i])===sd)caps.push(...captures(b,i,sd));if(caps.length){const mx=Math.max(...caps.map(m=>m.caps.length));return caps.filter(m=>m.caps.length===mx);}
 const out=[];for(let i=0;i<64;i++){const ch=b[i];if(sideOf(ch)!==sd)continue;const r=i>>3,c=i&7;if(isK(ch)){for(const [dr,dc] of D4){let x=r+dr,y=c+dc;while(inb(x,y)&&!b[x*8+y]){out.push({from:i,path:[x*8+y],caps:[]});x+=dr;y+=dc;}}}else{const dr=sd===0?-1:1;for(const dc of [-1,1])if(inb(r+dr,c+dc)&&!b[(r+dr)*8+c+dc])out.push({from:i,path:[(r+dr)*8+c+dc],caps:[]});}}return out;}
function apply(st,m){const b=st.board.slice(),ch=b[m.from],sd=st.turn,to=m.path.at(-1);m.caps.forEach(c=>{b[c]='';});b[m.from]='';let nc=ch;if(!isK(ch)&&(to>>3)===(sd===0?0:7))nc=ch.toUpperCase();b[to]=nc;return {board:b,turn:1-sd,kingMoves:(isK(ch)&&!m.caps.length)?st.kingMoves+1:0};}
const count=(b,sd)=>b.filter(x=>sideOf(x)===sd).length;
const sq=i=>'abcdefgh'[i&7]+(8-(i>>3));
function evalB(b){let v=0;for(let i=0;i<64;i++){const ch=b[i];if(!ch)continue;const sd=sideOf(ch),r=i>>3;let x=isK(ch)?320:100+(sd===0?7-r:r)*4;v+=sd===0?x:-x;}return v;}
function fresh(s){s.board=initial();s.turn=0;s.kingMoves=0;s.phase='play';s.result=null;s.last=null;s.moves=[];s.drawOffer=null;}
module.exports={title:'Damas',min:2,max:2,legal,apply,
 create(){const s={seat:[0,1],scores:[0,0,0],games:1};fresh(s);return s;},
 turn:s=>s.phase==='play'?s.seat[s.turn]:null,over:()=>false,
 view(s,p){const me=s.seat.indexOf(p);const mine=s.phase==='play'&&s.turn===me;const lm=mine?legal(s):[];return {you:p,side:me,board:s.board,turn:s.turn,legal:lm,mustCapture:lm.length>0&&lm[0].caps.length>0,last:s.last,result:s.result,phase:s.phase,counts:[count(s.board,0),count(s.board,1)],moves:s.moves.slice(-30),scores:s.scores,seats:s.seat,drawOffer:s.drawOffer,games:s.games,kingMoves:s.kingMoves};},
 actions:{
  move(s,p,[from,path]){if(s.phase!=='play')throw Error('Partida encerrada');if(p!==s.seat[s.turn])throw Error('Não é sua vez');from=Number(from);if(!Array.isArray(path))path=[path];path=path.map(Number);const lm=legal(s);const m=lm.find(x=>x.from===from&&x.path.length===path.length&&x.path.every((v,i)=>v===path[i]));if(!m){if(lm.some(x=>x.caps.length))throw Error('Captura obrigatória: você deve capturar o maior número de peças possível');throw Error('Movimento inválido');}
   const n=apply(s,m);s.moves.push(sq(m.from)+(m.caps.length?'x':'-')+m.path.map(sq).join(m.caps.length?'x':'-'));s.board=n.board;s.turn=n.turn;s.kingMoves=n.kingMoves;s.last={from:m.from,to:m.path.at(-1),caps:m.caps};s.drawOffer=null;
   if(!legal(s).length){s.result={winner:1-s.turn,reason:count(s.board,s.turn)?'Sem movimentos':'Sem peças'};s.phase='end';s.scores[s.seat[1-s.turn]]++;}else if(s.kingMoves>=40){s.result={winner:'draw',reason:'20 lances de damas sem captura (empate)'};s.phase='end';s.scores[2]++;}},
  resign(s,p){if(s.phase!=='play')throw Error('Partida encerrada');const me=s.seat.indexOf(p);s.result={winner:1-me,reason:'Desistência'};s.phase='end';s.scores[s.seat[1-me]]++;},
  draw(s,p){if(s.phase!=='play')throw Error('Partida encerrada');if(s.drawOffer===null)s.drawOffer=p;else if(s.drawOffer!==p){s.result={winner:'draw',reason:'Empate por acordo'};s.phase='end';s.scores[2]++;}},
  declinedraw(s){s.drawOffer=null;},
  rematch(s){if(s.phase!=='end')throw Error('A partida ainda não terminou');s.seat=[s.seat[1],s.seat[0]];s.games++;fresh(s);},next(s){if(s.phase!=='end')throw Error('A partida ainda não terminou');s.seat=[s.seat[1],s.seat[0]];s.games++;fresh(s);}},
 bot(s,p){if(s.drawOffer!==null&&s.drawOffer!==p)return [['declinedraw',[]]];if(s.phase!=='play'||s.seat[s.turn]!==p)return null;const ms=legal(s);if(!ms.length)return null;const sd=s.turn;let bv=-1e9,pick=[];for(const m of ms){const n=apply(s,m);const nl=legal(n);let v;if(!nl.length)v=99999;else{let worst=1e9;for(const r of nl){const n2=apply(n,r);const sc=evalB(n2.board);worst=Math.min(worst,sd===0?sc:-sc);}v=worst;}if(v>bv+3){bv=v;pick=[m];}else if(Math.abs(v-bv)<=3){if(v>bv)bv=v;pick.push(m);}}
  const m=pick[Math.floor(Math.random()*pick.length)];return [['move',[m.from,m.path]],...ms.slice(0,4).map(x=>['move',[x.from,x.path]])];}};
