const{shuffle}=require('./util');
const pips=h=>h.reduce((a,t)=>a+t[0]+t[1],0);
function ends(s){return s.line.length?[s.line[0][0],s.line[s.line.length-1][1]]:null}
function sides(s,t){const e=ends(s);if(!e)return['R'];const r=[];if(t[0]===e[1]||t[1]===e[1])r.push('R');if(t[0]===e[0]||t[1]===e[0])r.push('L');return r}
module.exports={id:'domino',name:'Dominó',min:2,max:4,cat:'Tabuleiro',icon:'🁫',desc:'Dobre-seis, 7 pedras cada. Compra no monte com 2–3 jogadores.',
init(n,o,names){const all=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)all.push([a,b]);shuffle(all);const hands=[];for(let p=0;p<n;p++)hands.push(all.splice(0,7));
  let turn=0;for(let d=6;d>=0;d--){const p=hands.findIndex(h=>h.some(t=>t[0]===d&&t[1]===d));if(p>=0){turn=p;break}}
  return{n,names,hands,bone:all,line:[],turn,passes:0,over:null,msg:`${names[turn]} começa (maior carroça).`}},
view(s,i){return{names:s.names,n:s.n,line:s.line,turn:s.turn,over:s.over,msg:s.msg,bone:s.bone.length,hand:i>=0?s.hands[i]:[],counts:s.hands.map(h=>h.length),me:i,
  ends:ends(s),plays:i>=0?s.hands[i].map(t=>sides(s,t)):[]}},
act(s,i,a){if(s.over)return'Partida encerrada';if(s.turn!==i)return'Não é sua vez';const h=s.hands[i];const can=h.some(t=>sides(s,t).length);
  if(a.t==='draw'){if(can)return'Você tem pedra para jogar';if(!s.bone.length)return'Monte vazio: passe a vez';h.push(s.bone.pop());s.msg=`${s.names[i]} comprou.`;return}
  if(a.t==='pass'){if(can)return'Você tem pedra para jogar';if(s.bone.length)return'Compre do monte';s.passes++;s.msg=`${s.names[i]} passou.`;
    if(s.passes>=s.n){const p=s.hands.map(pips),m=Math.min(...p),w=p.indexOf(m);s.over=`Jogo trancado! ${s.names[w]} venceu com menos pontos (${m}).`;return}
    s.turn=(i+1)%s.n;return}
  if(a.t!=='play')return'Ação inválida';const k=a.i|0,t=h[k];if(!t)return'Pedra inválida';const sd=sides(s,t);if(!sd.length)return'Essa pedra não encaixa';
  const side=sd.includes(a.side)?a.side:sd[0];
  if(!s.line.length)s.line.push([t[0],t[1]]);
  else if(side==='R'){const e=s.line[s.line.length-1][1];s.line.push(t[0]===e?[t[0],t[1]]:[t[1],t[0]])}
  else{const e=s.line[0][0];s.line.unshift(t[1]===e?[t[0],t[1]]:[t[1],t[0]])}
  h.splice(k,1);s.passes=0;s.msg=`${s.names[i]} jogou ${t[0]}|${t[1]}.`;
  if(!h.length){s.over=`${s.names[i]} bateu e venceu!`;return}s.turn=(i+1)%s.n},
bot(s,i){if(s.over||s.turn!==i)return null;const h=s.hands[i];let b=-1,bs=-1;
  h.forEach((t,k)=>{if(sides(s,t).length&&t[0]+t[1]>bs){bs=t[0]+t[1];b=k}});
  if(b>=0)return{t:'play',i:b,side:sides(s,h[b])[0]};return s.bone.length?{t:'draw'}:{t:'pass'}}
};
