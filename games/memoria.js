const{shuffle}=require('./util');const E=['🎩','🍷','🎻','💎','🕰️','🗝️','🎲','🃏','🏆','🌹','🦚','🥂','🎭','🪙','🕯️','📜','⚜️','🐎'];
module.exports={id:'memoria',name:'Memória',min:2,max:6,cat:'Salão',icon:'🧠',desc:'18 pares. Acertou, joga de novo.',
init(n,o,names){const cards=shuffle([...E,...E]).map(e=>({e,up:false,owner:null}));return{n,names,cards,turn:0,flip:[],score:Array(n).fill(0),seen:{},hideIn:0,over:null,msg:`${names[0]} começa.`}},
view(s,i){return{names:s.names,n:s.n,turn:s.turn,score:s.score,over:s.over,msg:s.msg,me:i,hideIn:s.hideIn,cards:s.cards.map(c=>({e:c.up||c.owner!=null?c.e:null,up:c.up,owner:c.owner}))}},
tick(s){if(s.hideIn>0&&--s.hideIn===0){s.flip.forEach(k=>s.cards[k].up=false);s.flip=[];s.turn=(s.turn+1)%s.n;s.msg=`Vez de ${s.names[s.turn]}.`;return true}},
act(s,i,a){if(s.over)return'Fim de jogo';if(s.turn!==i)return'Não é sua vez';if(s.hideIn)return'Aguarde';const k=a.k|0,c=s.cards[k];if(!c||c.up||c.owner!=null)return'Carta inválida';
  c.up=true;s.flip.push(k);s.seen[k]=c.e;
  if(s.flip.length===2){const[x,y]=s.flip;if(s.cards[x].e===s.cards[y].e){s.cards[x].owner=s.cards[y].owner=i;s.cards[x].up=s.cards[y].up=false;s.flip=[];s.score[i]++;s.msg=`${s.names[i]} achou um par!`;
      if(s.cards.every(c=>c.owner!=null)){const m=Math.max(...s.score),w=s.score.map((v,j)=>v===m?s.names[j]:null).filter(Boolean);s.over=w.length>1?`Empate: ${w.join(' e ')}`:`${w[0]} venceu com ${m} pares!`}}
    else{s.hideIn=3;s.msg='Não formou par.'}}},
bot(s,i){if(s.over||s.turn!==i||s.hideIn)return null;const avail=s.cards.map((c,k)=>!c.up&&c.owner==null?k:-1).filter(k=>k>=0);const mem=Math.random()<.7;
  if(s.flip.length===1){const e=s.cards[s.flip[0]].e;const m=mem&&avail.find(k=>s.seen[k]===e);return{k:m!=null&&m!==false?m:avail[Math.random()*avail.length|0]}}
  if(mem){const by={};for(const k of avail)if(s.seen[k]){(by[s.seen[k]]=by[s.seen[k]]||[]).push(k)}const pr=Object.values(by).find(l=>l.length>=2);if(pr)return{k:pr[0]}}
  const un=avail.filter(k=>!s.seen[k]);const pool=un.length?un:avail;return{k:pool[Math.random()*pool.length|0]}}
};
