const{shuffle}=require('./util');
const RK='23456789TJQKA',SU=['♠','♥','♦','♣'],NAMES=['Carta alta','Par','Dois pares','Trinca','Sequência','Flush','Full house','Quadra','Straight flush'];
function eval5(cs){const v=cs.map(c=>RK.indexOf(c.r)+2).sort((a,b)=>b-a),fl=cs.every(c=>c.s===cs[0].s),cnt={};v.forEach(x=>cnt[x]=(cnt[x]||0)+1);
  const g=Object.entries(cnt).map(([k,n])=>[n,+k]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]),u=[...new Set(v)];let st=0;
  if(u.length===5){if(u[0]-u[4]===4)st=u[0];else if(u.join()==='14,5,4,3,2')st=5}
  if(st&&fl)return[8,st];if(g[0][0]===4)return[7,g[0][1],g[1][1]];if(g[0][0]===3&&g[1][0]===2)return[6,g[0][1],g[1][1]];
  if(fl)return[5,...v];if(st)return[4,st];if(g[0][0]===3)return[3,...g.map(x=>x[1])];
  if(g[0][0]===2&&g[1][0]===2)return[2,g[0][1],g[1][1],g[2][1]];if(g[0][0]===2)return[1,...g.map(x=>x[1])];return[0,...v]}
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d}return 0};
function best(cs){let b=null;const n=cs.length;if(n<5)return null;const rec=(st,ch)=>{if(ch.length===5){const e=eval5(ch);if(!b||cmp(e,b)>0)b=e;return}for(let k=st;k<n;k++)rec(k+1,[...ch,cs[k]])};rec(0,[]);return b}
const nxt=(s,i)=>{for(let k=1;k<=s.n;k++){const j=((i+k)%s.n+s.n)%s.n;if(s.inHand[j])return j}return i};
const put=(s,j,a)=>{a=Math.max(0,Math.min(a,s.chips[j]));s.chips[j]-=a;s.bet[j]+=a;s.total[j]+=a};
const live=s=>[...Array(s.n).keys()].filter(j=>s.inHand[j]&&!s.folded[j]);
function startHand(s){const alive=s.chips.map(c=>c>0);
  if(alive.filter(Boolean).length<2){const w=s.chips.findIndex(c=>c>0);s.over=`${s.names[w]} venceu o torneio com ${s.chips[w]} fichas!`;s.phase='over';return}
  s.handNo++;if(s.handNo>1&&(s.handNo-1)%8===0){s.sb*=2;s.bb*=2}
  s.inHand=alive;s.folded=Array(s.n).fill(false);s.bet=Array(s.n).fill(0);s.total=Array(s.n).fill(0);s.acted=Array(s.n).fill(false);
  s.dealer=nxt(s,s.dealer);const d=[];for(const r of RK)for(const x of SU)d.push({r,s:x});shuffle(d);
  s.hole=alive.map(a=>a?[d.pop(),d.pop()]:null);s.deck=d;s.board=[];s.phase='preflop';s.reveal=[];s.results=null;
  const heads=alive.filter(Boolean).length===2,sb=heads?s.dealer:nxt(s,s.dealer),bb=nxt(s,sb);
  put(s,sb,s.sb);put(s,bb,s.bb);s.highest=s.bb;s.minRaise=s.bb;s.sbp=sb;s.bbp=bb;s.cur=bb;
  s.msg=`Mão #${s.handNo} — blinds ${s.sb}/${s.bb}`;progress(s,true)}
function nextStreet(s){s.bet.fill(0);s.acted.fill(false);s.highest=0;s.minRaise=s.bb;
  if(s.phase==='preflop'){s.board.push(s.deck.pop(),s.deck.pop(),s.deck.pop());s.phase='flop'}
  else if(s.phase==='flop'){s.board.push(s.deck.pop());s.phase='turn'}
  else if(s.phase==='turn'){s.board.push(s.deck.pop());s.phase='river'}
  else return finish(s);
  s.cur=s.dealer;progress(s,true)}
function progress(s,fresh){const L=live(s);if(L.length===1)return finish(s);
  const act=L.filter(j=>s.chips[j]>0);const need=j=>!(s.acted[j]&&s.bet[j]===s.highest);
  if(!act.length||(act.length===1&&s.bet[act[0]]>=s.highest)||act.every(j=>!need(j)))return nextStreet(s);
  let j=s.cur;for(let k=0;k<s.n;k++){j=(j+1)%s.n;if(act.includes(j)&&need(j)){s.cur=j;return}}}
function finish(s){const L=live(s),c=s.total;const rk={};if(L.length>1)for(const j of L)rk[j]=best([...s.hole[j],...s.board]);
  const lv=[...new Set(L.map(j=>c[j]))].sort((a,b)=>a-b);let prev=0;const win=Array(s.n).fill(0);
  lv.forEach((Lv,li)=>{let pot=0;for(let j=0;j<s.n;j++){pot+=Math.max(0,Math.min(c[j],Lv)-prev);if(li===lv.length-1)pot+=Math.max(0,c[j]-Lv)}
    const el=L.filter(j=>c[j]>=Lv);let b=null,ws=[];for(const j of el){const r=rk[j]||[0];const d=b?cmp(r,b):1;if(d>0){b=r;ws=[j]}else if(d===0)ws.push(j)}
    const sh=Math.floor(pot/ws.length);ws.forEach(j=>win[j]+=sh);win[ws[0]]+=pot-sh*ws.length;prev=Lv});
  win.forEach((w,j)=>s.chips[j]+=w);s.phase='showdown';s.wait=9;s.reveal=L.length>1?L:[];
  s.results=win.map((w,j)=>w>0?{p:j,won:w,hand:rk[j]?NAMES[rk[j][0]]:null}:null).filter(Boolean);
  s.msg=s.results.map(r=>`${s.names[r.p]} ganhou ${r.won}${r.hand?' com '+r.hand:''}`).join(' · ');s.bet.fill(0)}
module.exports={id:'poker',name:"Pôquer Texas Hold'em",min:2,max:10,cat:'Cartas',icon:'♠',desc:'2 a 10 jogadores, 1.000 fichas, blinds sobem a cada 8 mãos. Side pots.',
eval5,best,NAMES,
init(n,o,names){const s={n,names,chips:Array(n).fill(1000),dealer:-1,sb:10,bb:20,handNo:0,over:null};startHand(s);return s},
tick(s){if(s.phase==='showdown'&&!s.over&&--s.wait<=0){startHand(s);return true}},
view(s,i){const v=JSON.parse(JSON.stringify(s));delete v.deck;v.hole=s.hole.map((h,j)=>h&&(j===i||s.reveal.includes(j))?h:(h?2:null));
  v.pot=s.total.reduce((a,b)=>a+b,0);v.me=i;if(i>=0&&s.hole[i]&&s.board.length>=3){const b=best([...s.hole[i],...s.board]);v.myHand=NAMES[b[0]]}return v},
act(s,i,a){if(s.over)return'Fim do torneio';if(s.phase==='showdown')return'Aguarde a próxima mão';if(s.cur!==i)return'Não é sua vez';
  const toCall=s.highest-s.bet[i];
  switch(a.t){case'fold':s.folded[i]=true;break;
    case'check':if(toCall>0)return'Há aposta para pagar';break;
    case'call':if(toCall<=0)return'Nada a pagar';put(s,i,toCall);break;
    case'raise':{const max=s.bet[i]+s.chips[i];let to=Math.floor(+a.to||0);if(to>max)to=max;
      if(to<=s.highest)return'Aumento inválido';if(to<s.highest+s.minRaise&&to<max)return'Aumento mínimo: '+(s.highest+s.minRaise);
      if(to-s.highest>=s.minRaise)s.minRaise=to-s.highest;put(s,i,to-s.bet[i]);s.highest=to;s.acted.fill(false);break}
    case'allin':{const to=s.bet[i]+s.chips[i];if(to>s.highest){if(to-s.highest>=s.minRaise){s.minRaise=to-s.highest;s.acted.fill(false)}s.highest=to}put(s,i,s.chips[i]);break}
    default:return'Ação inválida'}
  s.acted[i]=true;s.last={p:i,t:a.t};const lbl={fold:'desistiu',check:'passou',call:'pagou',raise:'aumentou para '+s.highest,allin:'foi ALL-IN'};
  s.msg=`${s.names[i]} ${lbl[a.t]}`;progress(s)},
bot(s,i){if(s.over||s.phase==='showdown'||s.cur!==i)return null;const toCall=s.highest-s.bet[i],h=s.hole[i];let str;
  if(!s.board.length){const a=RK.indexOf(h[0].r),b=RK.indexOf(h[1].r);str=(a===b?.55+a/30:Math.max(a,b)/16)+(h[0].s===h[1].s?.05:0)}
  else str=best([...h,...s.board])[0]/3.5+Math.random()*.15;
  const r=Math.random(),canRaise=s.bet[i]+s.chips[i]>s.highest+s.minRaise;
  if(toCall<=0){if(str>.65&&r<.45&&canRaise)return{t:'raise',to:s.highest+s.minRaise+s.bb*(r<.2?2:0)};return{t:'check'}}
  if(str>.85&&r<.35&&canRaise)return{t:'raise',to:s.highest+s.minRaise*2};
  if(str>.4||(toCall<=s.bb*2&&r<.75)||(toCall<s.chips[i]*.08&&r<.5))return{t:'call'};return{t:'fold'}}
};
