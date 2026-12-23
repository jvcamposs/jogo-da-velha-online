'use strict';
const crypto=require('crypto');const rnd=n=>crypto.randomInt(n);
const SUSP=['Mordomo Alfredo','Dra. Violeta','Coronel Bronze','Srta. Carmim','Prof. Ametista','Sra. Esmeralda'];
const WEAP=['Candelabro','Punhal','Cano de chumbo','Corda','Revólver','Chave inglesa'];
const ROOMS=['Biblioteca','Salão de Baile','Cozinha','Estufa','Sala de Jantar','Escritório','Adega','Observatório','Sala de Música'];
const LISTS={S:SUSP,W:WEAP,R:ROOMS};const cardName=id=>LISTS[id[0]][Number(id.slice(1))];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const log=(s,m)=>{s.log.push(m);if(s.log.length>30)s.log.shift();};const nm=(s,p)=>s.names&&s.names[p]||`Jogador ${p+1}`;
function setup(s){const n=s.n,S=shuffle(SUSP.map((_,i)=>'S'+i)),W=shuffle(WEAP.map((_,i)=>'W'+i)),R=shuffle(ROOMS.map((_,i)=>'R'+i));s.envelope={S:S.pop(),W:W.pop(),R:R.pop()};const rest=shuffle([...S,...W,...R]);const per=Math.floor(rest.length/n);s.hands=Array.from({length:n},()=>rest.splice(0,per));s.shown=rest;s.room=Array.from({length:n},()=>rnd(9));s.turn=0;s.phase='turn';s.moved=false;s.suggested=false;s.eliminated=Array(n).fill(false);s.seen=Array.from({length:n},()=>[]);s.pending=null;s.history=[];s.winner=null;s.log=[];log(s,'O caso começa! Descubra o culpado, a arma e o local do crime.');}
function nextPlayer(s){for(let k=1;k<=s.n;k++){const q=(s.turn+k)%s.n;if(!s.eliminated[q]){s.turn=q;s.moved=false;s.suggested=false;return;}}}
const int=v=>{const n=Number(v);if(!Number.isInteger(n))throw Error('Parâmetro inválido');return n;};
function check(s,kind,i){i=int(i);if(i<0||i>=LISTS[kind].length)throw Error('Opção inválida');return kind+i;}
module.exports={title:'Detetive',min:3,max:6,SUSP,WEAP,ROOMS,
 create(n,names){if(!Number.isInteger(n)||n<3||n>6)throw Error('Detetive: de 3 a 6 jogadores');const s={n,names:names||null};setup(s);return s;},
 setNames(s,names){s.names=names;},
 turn:s=>s.phase==='turn'?s.turn:s.phase==='refute'?s.pending.resp:null,over:s=>s.phase==='over',
 view(s,p){const pend=s.pending?{by:s.pending.by,resp:s.pending.resp,sus:s.pending.sus,weap:s.pending.weap,room:s.pending.room,matches:s.pending.resp===p?s.pending.matches:null}:null;
  return {n:s.n,you:p,hand:s.hands[p],shown:s.shown,room:s.room,turn:s.turn,phase:s.phase,moved:s.moved,suggested:s.suggested,eliminated:s.eliminated,seen:s.seen[p],pending:pend,history:s.history.slice(-12),log:s.log.slice(-10),winner:s.winner,envelope:s.phase==='over'?s.envelope:null,counts:s.hands.map(h=>h.length),SUSP,WEAP,ROOMS};},
 actions:{
  move(s,p,[room]){if(s.phase!=='turn'||p!==s.turn)throw Error('Não é sua vez');if(s.moved)throw Error('Você já se moveu neste turno');const r=int(room);if(r<0||r>=9)throw Error('Cômodo inválido');if(r===s.room[p])throw Error('Você já está nesse cômodo');s.room[p]=r;s.moved=true;log(s,`${nm(s,p)} foi para ${ROOMS[r]}.`);},
  suggest(s,p,[sus,weap]){if(s.phase!=='turn'||p!==s.turn)throw Error('Não é sua vez');if(s.suggested)throw Error('Você já fez uma sugestão neste turno');const S=check(s,'S',sus),W=check(s,'W',weap),R='R'+s.room[p];s.suggested=true;s.history.push({by:p,sus:S,weap:W,room:R,by2:null});log(s,`${nm(s,p)} sugere: ${cardName(S)}, com ${cardName(W)}, em ${cardName(R)}.`);
   for(let k=1;k<s.n;k++){const q=(p+k)%s.n,m=s.hands[q].filter(c=>c===S||c===W||c===R);if(!m.length)continue;if(m.length===1){s.seen[p].push({card:m[0],by:q});s.history.at(-1).by2=q;log(s,`${nm(s,q)} mostrou uma carta a ${nm(s,p)}.`);return;}s.pending={by:p,resp:q,matches:m,sus:S,weap:W,room:R};s.phase='refute';log(s,`${nm(s,q)} precisa refutar a sugestão de ${nm(s,p)}.`);return;}log(s,'Ninguém conseguiu refutar a sugestão!');},
  show(s,p,[card]){if(s.phase!=='refute'||!s.pending||p!==s.pending.resp)throw Error('Você não precisa mostrar carta agora');if(!s.pending.matches.includes(card))throw Error('Escolha uma das cartas que refutam');s.seen[s.pending.by].push({card,by:p});s.history.at(-1).by2=p;log(s,`${nm(s,p)} mostrou uma carta a ${nm(s,s.pending.by)}.`);s.pending=null;s.phase='turn';},
  accuse(s,p,[sus,weap,room]){if(s.phase!=='turn'||p!==s.turn)throw Error('Não é sua vez');const S=check(s,'S',sus),W=check(s,'W',weap),R=check(s,'R',room);log(s,`${nm(s,p)} acusa: ${cardName(S)}, com ${cardName(W)}, em ${cardName(R)}.`);if(S===s.envelope.S&&W===s.envelope.W&&R===s.envelope.R){s.winner=p;s.phase='over';log(s,`${nm(s,p)} resolveu o caso!`);return;}s.eliminated[p]=true;log(s,`Acusação errada! ${nm(s,p)} está fora (mas ainda refuta sugestões).`);const alive=s.eliminated.map((e,i)=>e?-1:i).filter(i=>i>=0);if(alive.length===1){s.winner=alive[0];s.phase='over';log(s,`${nm(s,alive[0])} venceu por eliminação: o caso é dele.`);return;}nextPlayer(s);},
  end(s,p){if(s.phase!=='turn'||p!==s.turn)throw Error('Não é sua vez');nextPlayer(s);},
  rematch(s){if(s.phase!=='over')throw Error('O caso ainda não foi encerrado');setup(s);},next(s){if(s.phase!=='over')throw Error('O caso ainda não foi encerrado');setup(s);}},
 bot(s,p){if(s.phase==='refute'&&s.pending&&s.pending.resp===p)return [['show',[s.pending.matches[rnd(s.pending.matches.length)]]]];
  if(s.phase!=='turn'||s.turn!==p)return null;const known=new Set([...s.hands[p],...s.shown,...s.seen[p].map(x=>x.card)]);const unk=k=>LISTS[k].map((_,i)=>k+i).filter(c=>!known.has(c));const uS=unk('S'),uW=unk('W'),uR=unk('R');
  if(uS.length===1&&uW.length===1&&uR.length===1)return [['accuse',[Number(uS[0].slice(1)),Number(uW[0].slice(1)),Number(uR[0].slice(1))]]];
  if(!s.moved&&!s.suggested){const pool=uR.length?uR:ROOMS.map((_,i)=>'R'+i);const opts=pool.filter(c=>Number(c.slice(1))!==s.room[p]);if(opts.length&&Math.random()<.85)return [['move',[Number(opts[rnd(opts.length)].slice(1))]],['end',[]]];}
  if(!s.suggested){const a=uS.length&&Math.random()<.9?uS[rnd(uS.length)]:'S'+rnd(6),b=uW.length&&Math.random()<.9?uW[rnd(uW.length)]:'W'+rnd(6);return [['suggest',[Number(a.slice(1)),Number(b.slice(1))]],['end',[]]];}
  return [['end',[]]];}};
