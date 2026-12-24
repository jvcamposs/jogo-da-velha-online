const{shuffle}=require('./util');
const R=['4','5','6','7','Q','J','K','A','2','3'],S=['♦','♠','♥','♣'],NEXT={1:3,3:6,6:9,9:12};
function power(c,v){if(c.hidden)return -1;const m=R[(R.indexOf(v.r)+1)%10];return c.r===m?100+S.indexOf(c.s):R.indexOf(c.r)}
function tname(s,t){return s.n===2?s.names[t]:`Dupla ${t?'B':'A'} (${s.names[t]} + ${s.names[t+2]})`}
function result(v){const w=[0,0];v.forEach(x=>{if(x>=0)w[x]++});if(w[0]>=2)return 0;if(w[1]>=2)return 1;
  if(v.length===2){if(v[0]===-1&&v[1]>=0)return v[1];if(v[0]>=0&&v[1]===-1)return v[0];return null}
  if(v.length===3){if(v[2]===-1)return v[0]>=0?v[0]:(v[1]>=0?v[1]:-2);return v[2]}return null}
function deal(s){const d=[];for(const r of R)for(const x of S)d.push({r,s:x});shuffle(d);
  s.hands=[];for(let p=0;p<s.n;p++)s.hands.push(d.splice(0,3));s.vira=d.pop();s.table=[];s.vazas=[];s.value=1;s.pending=null;s.lastRaise=-1;
  s.dealer=(s.dealer+1)%s.n;s.turn=(s.dealer+1)%s.n;s.phase='play';s.lastTable=null;
  const e0=s.score[0]===11,e1=s.score[1]===11;s.noTruco=e0||e1;
  if(e0!==e1){s.phase='m11';s.m11=e0?0:1;s.msg=`Mão de 11: ${tname(s,s.m11)} decide se joga (vale 3) ou corre.`}
  else s.msg=`Nova mão. Vira: ${s.vira.r}${s.vira.s} — manilha: ${R[(R.indexOf(s.vira.r)+1)%10]}`}
function award(s,t,val,why){s.score[t]=Math.min(12,s.score[t]+val);s.msg=(why?why+' ':'')+`${tname(s,t)} ganhou ${val} ponto${val>1?'s':''}.`;
  if(s.score[t]>=12){s.over=`${tname(s,t)} venceu a partida!`;s.winTeam=t}else{s.phase='between';s.wait=5}}
module.exports={id:'truco',name:'Truco Paulista',min:2,max:4,counts:[2,4],cat:'Cartas',icon:'♣',desc:'1×1 ou 2×2 (duplas 1+3 e 2+4). Vira, manilha, truco até 12 e mão de 11.',
power,
init(n,o,names){const s={n,names,score:[0,0],dealer:-1,over:null};deal(s);return s},
view(s,i){const v=JSON.parse(JSON.stringify(s));v.hands=s.hands.map((h,p)=>p===i?h:h.length);v.me=i;
  const m=R[(R.indexOf(s.vira.r)+1)%10];v.manilha=m;return v},
tick(s){if(s.phase==='between'&&!s.over){if(--s.wait<=0){deal(s);return true}}},
act(s,i,a){if(s.over)return'Partida encerrada';const t=i%2;
  if(s.phase==='between')return'Aguarde a próxima mão';
  if(s.phase==='m11'){if(t!==s.m11)return'Aguardando a decisão da mão de 11';
    if(a.t==='jogar'){s.value=3;s.phase='play';s.msg=`${tname(s,t)} vai jogar a mão de 11 (vale 3).`;return}
    if(a.t==='correr'){award(s,1-t,1,`${tname(s,t)} correu da mão de 11.`);return}return'Escolha jogar ou correr'}
  if(s.pending){if(t===s.pending.team)return'Aguardando resposta do adversário';
    if(a.t==='aceito'){s.value=s.pending.val;s.lastRaise=s.pending.team;s.pending=null;s.msg=`${s.names[i]}: ACEITO! Mão valendo ${s.value}.`;return}
    if(a.t==='corro'){const tm=s.pending.team;s.pending=null;award(s,tm,s.value,`${s.names[i]} correu.`);return}
    if(a.t==='aumento'){if(s.pending.val>=12)return'Já está valendo 12';s.value=s.pending.val;s.lastRaise=t;s.pending={team:t,val:NEXT[s.value],by:i};
      s.msg=`${s.names[i]} pediu ${s.pending.val}!`;return}
    return'Responda: aceito, corro ou aumento'}
  if(s.turn!==i)return'Não é sua vez';
  if(a.t==='truco'){if(s.noTruco)return'Não se pede truco na mão de 11';if(s.value>=12)return'Já vale 12';if(s.lastRaise===t)return'Aguarde o adversário aumentar';
    s.pending={team:t,val:NEXT[s.value],by:i};s.msg=`${s.names[i]} pediu ${s.pending.val===3?'TRUCO':s.pending.val}!`;return}
  if(a.t!=='play')return'Ação inválida';
  const h=s.hands[i],k=a.i|0;if(!h[k])return'Carta inválida';if(a.hidden&&!s.vazas.length)return'Encoberta só a partir da 2ª rodada';
  const c=h.splice(k,1)[0];if(a.hidden)c.hidden=true;s.table.push({p:i,c});
  if(s.table.length<s.n){s.turn=(i+1)%s.n;return}
  let best=-9,bp=[];for(const x of s.table){const pw=power(x.c,s.vira);if(pw>best){best=pw;bp=[x.p]}else if(pw===best)bp.push(x.p)}
  const w=new Set(bp.map(p=>p%2)).size>1?-1:bp[0]%2;s.vazas.push(w);s.lastTable=s.table;s.table=[];
  const r=result(s.vazas);
  if(r===null){s.turn=bp[0];s.msg=w<0?'Rodada empatada (cangou).':`${s.names[bp[0]]} fez a ${s.vazas.length}ª rodada.`;return}
  if(r===-2){s.msg='Mão empatada: ninguém pontua.';s.phase='between';s.wait=5;return}
  award(s,r,s.value,`${tname(s,r)} levou a mão.`)},
bot(s,i){if(s.over||s.phase==='between')return null;const t=i%2,h=s.hands[i],pw=c=>power(c,s.vira);
  const str=h.reduce((a,c)=>a+Math.max(0,pw(c)),0)+s.vazas.filter(v=>v===t).length*8;
  if(s.phase==='m11')return t===s.m11?{t:str>=14?'jogar':'correr'}:null;
  if(s.pending){if(t===s.pending.team)return null;
    if(str>=110&&s.pending.val<12&&Math.random()<.35)return{t:'aumento'};return{t:str>=16||Math.random()<.35?'aceito':'corro'}}
  if(s.turn!==i||!h.length)return null;
  if(!s.noTruco&&s.lastRaise!==t&&s.value<12&&(str>=105||Math.random()<.06)&&Math.random()<.5)return{t:'truco'};
  const idx=h.map((c,k)=>k).sort((a,b)=>pw(h[a])-pw(h[b]));
  let best=-9,bp=-1;for(const x of s.table){const p=pw(x.c);if(p>best){best=p;bp=x.p}}
  if(bp>=0&&bp%2===t)return{t:'play',i:idx[0]};
  const win=idx.find(k=>pw(h[k])>best);return{t:'play',i:win!=null?win:idx[0]}}
};
