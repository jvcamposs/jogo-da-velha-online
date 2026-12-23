const {games,META}=require('./games');
function sim(key,n,max){const g=games[key];let s=g.create(n,Array.from({length:n},(_,i)=>'J'+i));let steps=0,fails=0,rounds=0,idle=0,t=Date.now();
 const finished=()=>g.over(s)||(['velha','naval','xadrez','dama'].includes(key)&&rounds>=(key==='velha'?15:1)&&s.phase==='end');
 while(steps<max){if(finished())return `OK ${key}/${n}: ${steps} ações, ${rounds} rodadas, ${fails} tentativas rejeitadas, ${Date.now()-t}ms`;
  let acted=false;for(let p=0;p<n&&!acted;p++){let c;try{c=g.bot(s,p);}catch(e){throw Error(key+' bot lançou: '+e.message);}if(!c)continue;for(const [a,args] of c){try{const d=structuredClone(s);g.actions[a](d,p,(args||[]).map(x=>x===undefined?null:x));s=d;acted=true;break;}catch(e){fails++;}}}
  steps++;if(g.tick&&g.tick(s))acted=true;
  if(!acted){const ph=s.phase;if(ph==='end'||ph==='show'||(key==='stop'&&ph==='review')){rounds++;try{g.actions.next(s,0,[]);}catch(e){throw Error(key+' next falhou: '+e.message);}idle=0;continue;}if(++idle>5)return `FALHA ${key}/${n}: travou em fase=${ph} turno=${g.turn(s)} após ${steps}`;}else idle=0;}
 return `FALHA ${key}/${n}: não terminou em ${max} ações (${rounds} rodadas)`;}
const plan=[['velha',2,3000],['naval',2,3000],['truco',2,4000],['truco',4,4000],['poker',2,40000],['poker',6,40000],['poker',10,60000],['uno',2,20000],['uno',5,20000],['domino',2,10000],['domino',4,10000],['xadrez',2,400],['dama',2,600],['detetive',3,3000],['detetive',6,3000],['buraco',4,20000],['ludo',4,40000],['tycoon',4,40000],['tycoon',2,40000]];
let bad=0;for(const [k,n,m] of plan){try{const r=sim(k,n,m);console.log(r);if(r.startsWith('FALHA'))bad++;}catch(e){bad++;console.log('ERRO',k,n,e.message);}}process.exit(bad?1:0);
