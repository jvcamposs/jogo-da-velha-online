const{in8}=require('./util');
const D={N:[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],B:[[1,1],[1,-1],[-1,1],[-1,-1]],R:[[1,0],[-1,0],[0,1],[0,-1]]};D.Q=D.K=[...D.B,...D.R];
const VAL={P:1,N:3,B:3,R:5,Q:9,K:0};
function attacked(b,r,c,by){const pd=by==='w'?1:-1;
  for(const dc of[-1,1]){const rr=r+pd,cc=c+dc;if(in8(rr,cc)&&b[rr][cc]===by+'P')return true}
  for(const[x,y]of D.N)if(in8(r+x,c+y)&&b[r+x][c+y]===by+'N')return true;
  for(const[x,y]of D.K)if(in8(r+x,c+y)&&b[r+x][c+y]===by+'K')return true;
  for(const[ds,ps]of[[D.B,'BQ'],[D.R,'RQ']])for(const[x,y]of ds){let rr=r+x,cc=c+y;while(in8(rr,cc)){const p=b[rr][cc];if(p){if(p[0]===by&&ps.includes(p[1]))return true;break}rr+=x;cc+=y}}
  return false}
function king(b,col){for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]===col+'K')return[r,c]}
function pseudo(s,col){const b=s.b,en=col==='w'?'b':'w',m=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c];if(!p||p[0]!==col)continue;const t=p[1];
    const add=(tr,tc,x={})=>m.push({fr:r,fc:c,tr,tc,...x});
    if(t==='P'){const d=col==='w'?-1:1,st=col==='w'?6:1,last=col==='w'?0:7;
      const pr=(tr,tc,x={})=>tr===last?add(tr,tc,{...x,promo:'Q'}):add(tr,tc,x);
      if(in8(r+d,c)&&!b[r+d][c]){pr(r+d,c);if(r===st&&!b[r+2*d][c])add(r+2*d,c,{dbl:1})}
      for(const dc of[-1,1]){const tr=r+d,tc=c+dc;if(!in8(tr,tc))continue;if(b[tr][tc]&&b[tr][tc][0]===en)pr(tr,tc);
        else if(s.ep&&s.ep[0]===tr&&s.ep[1]===tc)add(tr,tc,{ep:1})}}
    else if(t==='N'||t==='K'){for(const[x,y]of D[t]){const tr=r+x,tc=c+y;if(in8(tr,tc)&&(!b[tr][tc]||b[tr][tc][0]===en))add(tr,tc)}
      if(t==='K'){const R0=col==='w'?7:0;if(r===R0&&c===4&&!attacked(b,r,4,en)){
        if(s.castle[col+'K']&&!b[R0][5]&&!b[R0][6]&&b[R0][7]===col+'R'&&!attacked(b,R0,5,en)&&!attacked(b,R0,6,en))add(R0,6,{castle:'K'});
        if(s.castle[col+'Q']&&!b[R0][1]&&!b[R0][2]&&!b[R0][3]&&b[R0][0]===col+'R'&&!attacked(b,R0,3,en)&&!attacked(b,R0,2,en))add(R0,2,{castle:'Q'})}}}
    else for(const[x,y]of D[t]){let tr=r+x,tc=c+y;while(in8(tr,tc)){if(b[tr][tc]){if(b[tr][tc][0]===en)add(tr,tc);break}add(tr,tc);tr+=x;tc+=y}}}
  return m}
function apply(s,m){const b=s.b,p=b[m.fr][m.fc],col=p[0];const cap=m.ep?b[m.fr][m.tc]:b[m.tr][m.tc];
  b[m.tr][m.tc]=m.promo?col+m.promo:p;b[m.fr][m.fc]=null;if(m.ep)b[m.fr][m.tc]=null;
  if(m.castle){const R0=m.tr;if(m.castle==='K'){b[R0][5]=b[R0][7];b[R0][7]=null}else{b[R0][3]=b[R0][0];b[R0][0]=null}}
  if(p[1]==='K'){s.castle[col+'K']=s.castle[col+'Q']=false}
  for(const[r,c,k]of[[7,0,'wQ'],[7,7,'wK'],[0,0,'bQ'],[0,7,'bK']])if((m.fr===r&&m.fc===c)||(m.tr===r&&m.tc===c))s.castle[k]=false;
  s.ep=m.dbl?[(m.fr+m.tr)/2,m.fc]:null;return cap}
function legal(s,col){const en=col==='w'?'b':'w';return pseudo(s,col).filter(m=>{const t={b:s.b.map(r=>r.slice()),castle:{...s.castle},ep:s.ep};apply(t,m);const k=king(t.b,col);return!attacked(t.b,k[0],k[1],en)})}
function initB(){const b=Array.from({length:8},()=>Array(8).fill(null)),bk='RNBQKBNR';for(let c=0;c<8;c++){b[0][c]='b'+bk[c];b[1][c]='bP';b[6][c]='wP';b[7][c]='w'+bk[c]}return b}
module.exports={id:'xadrez',name:'Xadrez',min:2,max:2,cat:'Tabuleiro',icon:'♛',desc:'Regras completas: roque, en passant, promoção, xeque-mate e afogamento.',
legal,
init(n,o,names){return{names,b:initB(),turn:0,castle:{wK:true,wQ:true,bK:true,bQ:true},ep:null,half:0,caps:{w:[],b:[]},last:null,check:false,over:null,msg:`${names[0]} joga de brancas.`}},
view(s,i){const v=JSON.parse(JSON.stringify(s));v.me=i;v.moves=i===s.turn&&!s.over?legal(s,i===0?'w':'b'):[];return v},
act(s,i,a){if(s.over)return'Partida encerrada';if(a.t==='resign'){s.over=`${s.names[i]} abandonou. ${s.names[1-i]} venceu!`;return}
  if(s.turn!==i)return'Não é sua vez';const col=i===0?'w':'b',f=a.from||[],t=a.to||[];
  const m=legal(s,col).find(x=>x.fr===f[0]&&x.fc===f[1]&&x.tr===t[0]&&x.tc===t[1]);if(!m)return'Movimento ilegal';
  if(m.promo&&'QRBN'.includes(a.promo))m.promo=a.promo;const moving=s.b[m.fr][m.fc];const cap=apply(s,m);if(cap)s.caps[col].push(cap);
  s.half=cap||moving[1]==='P'?0:s.half+1;s.last=m;s.turn=1-i;const en=col==='w'?'b':'w';const k=king(s.b,en);s.check=attacked(s.b,k[0],k[1],col);
  const nm=legal(s,en);s.msg=s.check?'Xeque!':`Vez de ${s.names[s.turn]}.`;
  if(!nm.length)s.over=s.check?`Xeque-mate! ${s.names[i]} venceu!`:'Afogamento: empate.';
  else if(s.half>=100)s.over='Empate pela regra dos 50 lances.';
  else{const pcs=s.b.flat().filter(Boolean);if(pcs.length===2)s.over='Empate: só restaram os reis.'}},
bot(s,i){if(s.over||s.turn!==i)return null;const col=i===0?'w':'b',en=col==='w'?'b':'w';const ms=legal(s,col);let best=null,bs=-1e9;
  for(const m of ms){const p=s.b[m.fr][m.fc];const tgt=m.ep?'xP':s.b[m.tr][m.tc];let sc=(tgt?VAL[tgt[1]]*10:0)+(m.promo?80:0)+Math.random()*3;
    const t={b:s.b.map(r=>r.slice()),castle:{...s.castle},ep:s.ep};apply(t,m);if(attacked(t.b,m.tr,m.tc,en))sc-=VAL[(m.promo||p[1])]*9;
    const k=king(t.b,en);if(attacked(t.b,k[0],k[1],col))sc+=4;if(sc>bs){bs=sc;best=m}}
  return best&&{from:[best.fr,best.fc],to:[best.tr,best.tc]}}
};
