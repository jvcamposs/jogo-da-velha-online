'use strict';
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const parse=f=>{const b=[];for(const ch of f){if(ch==='/')continue;if(/\d/.test(ch))for(let i=0;i<+ch;i++)b.push('');else b.push(ch);}return b;};
const side=ch=>ch?(ch===ch.toUpperCase()?0:1):-1;const inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],KG=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],DG=[[1,1],[1,-1],[-1,1],[-1,-1]],ST=[[1,0],[-1,0],[0,1],[0,-1]];
function attacked(b,sq,by){const r=sq>>3,c=sq&7,pr=by===0?r+1:r-1;for(const dc of [-1,1])if(inb(pr,c+dc)&&b[pr*8+c+dc]===(by===0?'P':'p'))return true;
 const N=by===0?'N':'n',K=by===0?'K':'k',B=by===0?'B':'b',R=by===0?'R':'r',Q=by===0?'Q':'q';
 for(const [a,d] of KN)if(inb(r+a,c+d)&&b[(r+a)*8+c+d]===N)return true;for(const [a,d] of KG)if(inb(r+a,c+d)&&b[(r+a)*8+c+d]===K)return true;
 for(const [dr,dc] of DG){let x=r+dr,y=c+dc;while(inb(x,y)){const p=b[x*8+y];if(p){if(p===B||p===Q)return true;break;}x+=dr;y+=dc;}}
 for(const [dr,dc] of ST){let x=r+dr,y=c+dc;while(inb(x,y)){const p=b[x*8+y];if(p){if(p===R||p===Q)return true;break;}x+=dr;y+=dc;}}return false;}
function gen(st){const {board:b,turn:sd,castle,ep}=st,out=[];for(let i=0;i<64;i++){const ch=b[i];if(!ch||side(ch)!==sd)continue;const t=ch.toLowerCase(),r=i>>3,c=i&7;
  if(t==='p'){const dir=sd===0?-1:1,start=sd===0?6:1,last=sd===0?0:7;const push=(to,x={})=>{if((to>>3)===last)for(const pr of 'qrbn')out.push({from:i,to,promo:pr,...x});else out.push({from:i,to,...x});};
   if(inb(r+dir,c)&&!b[(r+dir)*8+c]){push((r+dir)*8+c);if(r===start&&!b[(r+2*dir)*8+c])out.push({from:i,to:(r+2*dir)*8+c,dbl:true});}
   for(const dc of [-1,1]){if(!inb(r+dir,c+dc))continue;const to=(r+dir)*8+c+dc;if(b[to]&&side(b[to])!==sd)push(to);else if(to===ep)push(to,{ep:true});}}
  else if(t==='n'||t==='k'){for(const [a,d] of (t==='n'?KN:KG)){if(!inb(r+a,c+d))continue;const to=(r+a)*8+c+d;if(!b[to]||side(b[to])!==sd)out.push({from:i,to});}
   if(t==='k'){const row=sd===0?7:0,ks=sd===0?'K':'k',qs=sd===0?'Q':'q',R=sd===0?'R':'r';if(i===row*8+4&&!attacked(b,i,1-sd)){
     if(castle[ks]&&b[row*8+7]===R&&!b[row*8+5]&&!b[row*8+6]&&!attacked(b,row*8+5,1-sd)&&!attacked(b,row*8+6,1-sd))out.push({from:i,to:row*8+6,castle:'K'});
     if(castle[qs]&&b[row*8]===R&&!b[row*8+1]&&!b[row*8+2]&&!b[row*8+3]&&!attacked(b,row*8+3,1-sd)&&!attacked(b,row*8+2,1-sd))out.push({from:i,to:row*8+2,castle:'Q'});}}}
  else{const dirs=t==='b'?DG:t==='r'?ST:[...DG,...ST];for(const [dr,dc] of dirs){let x=r+dr,y=c+dc;while(inb(x,y)){const to=x*8+y;if(!b[to])out.push({from:i,to});else{if(side(b[to])!==sd)out.push({from:i,to});break;}x+=dr;y+=dc;}}}}return out;}
function apply(st,m){const b=st.board.slice(),ch=b[m.from],sd=st.turn;const castle={...st.castle};let cap=b[m.to];if(m.ep){const cp=(m.from>>3)*8+(m.to&7);cap=b[cp];b[cp]='';}
 b[m.to]=m.promo?(sd===0?m.promo.toUpperCase():m.promo):ch;b[m.from]='';if(m.castle){const row=sd===0?7:0;if(m.castle==='K'){b[row*8+5]=b[row*8+7];b[row*8+7]='';}else{b[row*8+3]=b[row*8];b[row*8]='';}}
 if(ch==='K'){castle.K=castle.Q=false;}if(ch==='k'){castle.k=castle.q=false;}for(const [sq,f] of [[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.from===sq||m.to===sq)castle[f]=false;
 return {board:b,turn:1-sd,castle,ep:m.dbl?(m.from+m.to)/2:-1,half:(ch.toLowerCase()==='p'||cap)?0:st.half+1,full:st.full+(sd===1?1:0),cap};}
const kingSq=(b,sd)=>b.indexOf(sd===0?'K':'k');
const inCheck=(st,sd=st.turn)=>attacked(st.board,kingSq(st.board,sd),1-sd);
function legal(st){return gen(st).filter(m=>{const n=apply(st,m);return !attacked(n.board,kingSq(n.board,st.turn),1-st.turn);});}
const key=st=>st.board.map(x=>x||'.').join('')+st.turn+(st.castle.K?'K':'')+(st.castle.Q?'Q':'')+(st.castle.k?'k':'')+(st.castle.q?'q':'')+st.ep;
function insufficient(b){const ps=b.filter(x=>x&&x.toLowerCase()!=='k');if(!ps.length)return true;if(ps.length===1&&'nb'.includes(ps[0].toLowerCase()))return true;return false;}
const sq=i=>'abcdefgh'[i&7]+(8-(i>>3));
const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
function evalB(b){let v=0;for(let i=0;i<64;i++){const ch=b[i];if(!ch)continue;const t=ch.toLowerCase(),sd=side(ch),r=i>>3,c=i&7;let x=VAL[t];const cen=3.5-Math.max(Math.abs(c-3.5),Math.abs(r-3.5));if(t==='n'||t==='b')x+=cen*8;if(t==='p'){x+=cen*3+((sd===0?6-r:r-1))*5;}v+=sd===0?x:-x;}return v;}
function over(s,legalMoves){const st=s;const lm=legalMoves||legal(st);if(!lm.length)return inCheck(st)?{winner:1-st.turn,reason:'Xeque-mate'}:{winner:'draw',reason:'Afogamento (empate)'};if(insufficient(st.board))return {winner:'draw',reason:'Material insuficiente'};if(st.half>=100)return {winner:'draw',reason:'Regra dos 50 lances'};if((st.hist[key(st)]||0)>=3)return {winner:'draw',reason:'Tripla repetição'};return null;}
function fresh(s){s.board=parse(START);s.turn=0;s.castle={K:true,Q:true,k:true,q:true};s.ep=-1;s.half=0;s.full=1;s.hist={};s.hist[key(s)]=1;s.phase='play';s.result=null;s.last=null;s.captured=[[],[]];s.drawOffer=null;s.moves=[];}
module.exports={title:'Xadrez',min:2,max:2,legal,apply,inCheck,gen,attacked,
 create(){const s={seat:[0,1],scores:[0,0,0],games:1};fresh(s);return s;},
 turn:s=>s.phase==='play'?s.seat[s.turn]:null,over:()=>false,
 view(s,p){const me=s.seat.indexOf(p);const mine=s.phase==='play'&&s.turn===me;const lm=mine?legal(s).map(m=>({from:m.from,to:m.to,promo:m.promo||null})):[];return {you:p,side:me,board:s.board,turn:s.turn,legal:lm,check:s.phase==='play'&&inCheck(s)?kingSq(s.board,s.turn):-1,last:s.last,captured:s.captured,result:s.result,phase:s.phase,drawOffer:s.drawOffer,moves:s.moves.slice(-40),full:s.full,scores:s.scores,seats:s.seat,games:s.games};},
 actions:{
  move(s,p,[from,to,promo]){if(s.phase!=='play')throw Error('Partida encerrada');if(p!==s.seat[s.turn])throw Error('Não é sua vez');from=Number(from);to=Number(to);const all=legal(s).filter(m=>m.from===from&&m.to===to);if(!all.length)throw Error('Movimento ilegal');const m=all.length>1?(all.find(x=>x.promo===(promo||'q'))||(()=>{throw Error('Escolha a peça da promoção');})()):all[0];const n=apply(s,m);const ch=s.board[m.from];if(n.cap)s.captured[s.turn].push(n.cap);s.moves.push((ch.toUpperCase()==='P'?'':ch.toUpperCase())+sq(m.from)+(n.cap?'x':'-')+sq(m.to)+(m.promo?'='+m.promo.toUpperCase():'')+(m.castle?(m.castle==='K'?' O-O':' O-O-O'):''));
   Object.assign(s,{board:n.board,turn:n.turn,castle:n.castle,ep:n.ep,half:n.half,full:n.full});s.last={from:m.from,to:m.to};s.drawOffer=null;s.hist[key(s)]=(s.hist[key(s)]||0)+1;const r=over(s);if(r){s.result=r;s.phase='end';if(r.winner==='draw'){s.scores[2]++;}else s.scores[s.seat[r.winner]]++;}},
  resign(s,p){if(s.phase!=='play')throw Error('Partida encerrada');const me=s.seat.indexOf(p);s.result={winner:1-me,reason:'Desistência'};s.phase='end';s.scores[s.seat[1-me]]++;},
  draw(s,p){if(s.phase!=='play')throw Error('Partida encerrada');if(s.drawOffer===null)s.drawOffer=p;else if(s.drawOffer!==p){s.result={winner:'draw',reason:'Empate por acordo'};s.phase='end';s.scores[2]++;}},
  declinedraw(s){s.drawOffer=null;},
  rematch(s){if(s.phase!=='end')throw Error('A partida ainda não terminou');s.seat=[s.seat[1],s.seat[0]];s.games++;fresh(s);},next(s){if(s.phase!=='end')throw Error('A partida ainda não terminou');s.seat=[s.seat[1],s.seat[0]];s.games++;fresh(s);}},
 bot(s,p){if(s.drawOffer!==null&&s.drawOffer!==p)return [['declinedraw',[]]];if(s.phase!=='play'||s.seat[s.turn]!==p)return null;const ms=legal(s);if(!ms.length)return null;let bestV=-1e9,pick=[];const sd=s.turn;for(const m of ms){const n=apply(s,m);let v;const nl=legal(n);if(!nl.length)v=inCheck(n,n.turn)?99999:0;else{let worst=1e9;for(const r of nl){const n2=apply(n,r);const sc=evalB(n2.board);worst=Math.min(worst,sd===0?sc:-sc);}v=worst;}if(m.promo&&m.promo!=='q')v-=500;if(v>bestV+8){bestV=v;pick=[m];}else if(Math.abs(v-bestV)<=8){if(v>bestV)bestV=v;pick.push(m);}}
  const m=pick[Math.floor(Math.random()*pick.length)];return [['move',[m.from,m.to,m.promo||undefined]],...ms.slice(0,5).map(x=>['move',[x.from,x.to,x.promo||undefined]])];}};
