const{shuffle}=require('./util');const C=['R','G','B','Y'],CN={R:'vermelho',G:'verde',B:'azul',Y:'amarelo'};
function deck(){const d=[];for(const c of C){d.push({c,v:'0'});for(let k=0;k<2;k++){for(let n=1;n<=9;n++)d.push({c,v:''+n});d.push({c,v:'skip'},{c,v:'rev'},{c,v:'+2'})}}
  for(let k=0;k<4;k++)d.push({c:'W',v:'wild'},{c:'W',v:'+4'});return shuffle(d)}
function draw1(s){if(!s.deck.length){const top=s.pile.pop();s.deck=shuffle(s.pile);s.pile=[top]}return s.deck.pop()||null}
const nx=(s,k=1)=>(((s.turn+s.dir*k)%s.n)+s.n)%s.n;
const playable=(s,c)=>{const t=s.pile[s.pile.length-1];return c.c==='W'||c.c===s.color||c.v===t.v};
module.exports={id:'uno',name:'UNO',min:2,max:10,cat:'Cartas',icon:'🃏',desc:'2 a 10 jogadores. +2, +4, inverter, bloquear e coringa.',
init(n,o,names){const s={n,names,deck:deck(),turn:0,dir:1,drawn:false,over:null};s.hands=[];for(let p=0;p<n;p++)s.hands.push(s.deck.splice(0,7));
  let t;while(true){t=s.deck.pop();if(/^\d$/.test(t.v))break;s.deck.unshift(t)}s.pile=[t];s.color=t.c;s.msg=`${names[0]} começa.`;return s},
view(s,i){return{names:s.names,n:s.n,turn:s.turn,dir:s.dir,color:s.color,top:s.pile[s.pile.length-1],drawn:s.drawn,over:s.over,msg:s.msg,deck:s.deck.length,
  hand:i>=0?s.hands[i]:[],counts:s.hands.map(h=>h.length),me:i}},
act(s,i,a){if(s.over)return'Partida encerrada';if(s.turn!==i)return'Não é sua vez';const h=s.hands[i];
  if(a.t==='draw'){if(s.drawn)return'Você já comprou';const c=draw1(s);s.drawn=true;
    if(!c){s.drawn=false;s.turn=nx(s);s.msg='Monte vazio; vez passada.';return}h.push(c);
    if(!playable(s,c)){s.drawn=false;s.turn=nx(s);s.msg=`${s.names[i]} comprou e passou.`}else s.msg=`${s.names[i]} comprou uma carta jogável.`;return}
  if(a.t==='pass'){if(!s.drawn)return'Compre antes de passar';s.drawn=false;s.turn=nx(s);s.msg=`${s.names[i]} passou.`;return}
  if(a.t!=='play')return'Ação inválida';const k=a.i|0,c=h[k];if(!c)return'Carta inválida';if(!playable(s,c))return'Essa carta não combina';
  if(s.drawn&&k!==h.length-1)return'Só pode jogar a carta que comprou';if(c.c==='W'&&!C.includes(a.color))return'Escolha uma cor';
  h.splice(k,1);s.pile.push(c);s.color=c.c==='W'?a.color:c.c;s.drawn=false;let m=`${s.names[i]} jogou ${c.v==='wild'?'coringa':c.v}${c.c==='W'?' e escolheu '+CN[s.color]:''}`;
  if(!h.length){s.over=s.names[i]+' venceu!';s.msg=m;return}
  if(h.length===1)m+=' — UNO!';
  if(c.v==='skip')s.turn=nx(s,2);
  else if(c.v==='rev'){if(s.n===2)s.turn=nx(s,2);else{s.dir*=-1;s.turn=nx(s)}}
  else if(c.v==='+2'||c.v==='+4'){const v=nx(s),q=c.v==='+2'?2:4;for(let k2=0;k2<q;k2++){const d=draw1(s);if(d)s.hands[v].push(d)}m+=` · ${s.names[v]} compra ${q}`;s.turn=nx(s,2)}
  else s.turn=nx(s);s.msg=m},
bot(s,i){if(s.over||s.turn!==i)return null;const h=s.hands[i];
  const col=()=>{const c={R:0,G:0,B:0,Y:0};h.forEach(x=>{if(x.c!=='W')c[x.c]++});return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]};
  if(s.drawn){const k=h.length-1;return playable(s,h[k])?{t:'play',i:k,color:col()}:{t:'pass'}}
  let k=h.findIndex(c=>c.c!=='W'&&playable(s,c));if(k<0)k=h.findIndex(c=>playable(s,c));
  return k>=0?{t:'play',i:k,color:col()}:{t:'draw'}}
};
