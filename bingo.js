const{shuffle}=require('./util');
function card(){const c=[];for(let col=0;col<5;col++){const nums=shuffle([...Array(15).keys()].map(k=>k+1+col*15)).slice(0,5);c.push(nums)}
  const g=[];for(let r=0;r<5;r++){g.push([]);for(let col=0;col<5;col++)g[r].push(r===2&&col===2?0:c[col][r])}return g}
function lines(g,m){const L=[];for(let r=0;r<5;r++)L.push([...Array(5).keys()].map(c=>[r,c]));for(let c=0;c<5;c++)L.push([...Array(5).keys()].map(r=>[r,c]));
  L.push([0,1,2,3,4].map(k=>[k,k]),[0,1,2,3,4].map(k=>[k,4-k]));return L.find(l=>l.every(([r,c])=>m[r][c]))}
module.exports={id:'bingo',name:'Bingo',min:1,max:10,cat:'Salão',icon:'🎯',desc:'Cartela 5×5. Marque os números sorteados e grite BINGO ao completar uma linha.',
init(n,o,names){const s={n,names,cards:names.map(()=>card()),marks:names.map(()=>Array.from({length:5},(_,r)=>Array(5).fill(false).map((x,c)=>r===2&&c===2))),drawn:[],bag:shuffle([...Array(75).keys()].map(k=>k+1)),clock:0,speed:5,over:null,msg:'O sorteio vai começar!'};return s},
view(s,i){return{names:s.names,n:s.n,drawn:s.drawn,last:s.drawn[s.drawn.length-1],over:s.over,msg:s.msg,me:i,card:i>=0?s.cards[i]:null,marks:i>=0?s.marks[i]:null,
  progress:s.marks.map(m=>m.flat().filter(Boolean).length),win:s.win}},
tick(s){if(s.over)return;if(++s.clock>=s.speed){s.clock=0;const b=s.bag.pop();if(b==null){s.over='Bolas esgotadas: ninguém completou.';return true}s.drawn.push(b);s.msg=`Saiu ${'BINGO'[Math.floor((b-1)/15)]}-${b}`;return true}},
act(s,i,a){if(s.over)return'Fim de jogo';
  if(a.t==='mark'){const r=a.r|0,c=a.c|0,v=(s.cards[i][r]||[])[c];if(v==null)return'Inválido';if(v&&!s.drawn.includes(v))return'Esse número ainda não saiu';s.marks[i][r][c]=!s.marks[i][r][c]||!v;return}
  if(a.t==='bingo'){const l=lines(s.cards[i],s.marks[i].map((row,r)=>row.map((m,c)=>m&&(s.cards[i][r][c]===0||s.drawn.includes(s.cards[i][r][c])))));
    if(!l)return'Ainda não tem linha completa!';s.win={p:i,line:l};s.over=`BINGO! ${s.names[i]} venceu!`;return}
  return'Ação inválida'},
bot(s,i){if(s.over)return null;const g=s.cards[i];for(let r=0;r<5;r++)for(let c=0;c<5;c++)if(!s.marks[i][r][c]&&s.drawn.includes(g[r][c])&&Math.random()<.6)return{t:'mark',r,c};
  if(lines(g,s.marks[i]))return{t:'bingo'};return null}
};
