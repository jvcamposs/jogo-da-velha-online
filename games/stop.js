const{pick}=require('./util');
const CATS=['Nome','Cidade/País','Animal','Fruta/Comida','Cor','Objeto','Profissão','Marca'];
const BANK={Nome:'Ana Bruno Carla Daniel Eduardo Fernanda Gabriel Helena Igor Júlia Lucas Mariana Nicolas Olívia Pedro Rafael Sofia Tiago Valéria Wagner'.split(' '),
'Cidade/País':'Argentina Brasília Curitiba Dinamarca Espanha França Goiânia Holanda Itália Jundiaí Lisboa Manaus Natal Osasco Paris Recife Salvador Toronto Uruguai Vitória'.split(' '),
Animal:'Abelha Baleia Cavalo Dromedário Elefante Foca Girafa Hipopótamo Iguana Jacaré Leão Macaco Nhandu Onça Pato Rato Sapo Tatu Urso Vaca'.split(' '),
'Fruta/Comida':'Abacaxi Banana Caju Damasco Esfiha Figo Goiaba Hambúrguer Inhame Jabuticaba Laranja Manga Nhoque Omelete Pera Romã Sushi Tomate Uva Vatapá'.split(' '),
Cor:'Azul Bege Cinza Dourado Esmeralda Fúcsia Grafite Hortelã Índigo Jade Lilás Marrom Nude Ocre Preto Rosa Salmão Turquesa Uva Verde'.split(' '),
Objeto:'Agulha Bola Cadeira Dado Escova Faca Garfo Halter Isqueiro Jarra Lápis Mesa Notebook Óculos Panela Régua Sofá Tesoura Urna Vassoura'.split(' '),
'Profissão':'Advogado Bombeiro Cozinheiro Dentista Engenheiro Farmacêutico Garçom Historiador Instrutor Jornalista Livreiro Médico Nutricionista Odontólogo Professor Radialista Sapateiro Taxista Urologista Veterinário'.split(' '),
Marca:'Adidas Bic Coca-Cola Dell Esso Ferrari Gol Havaianas Ipiranga Jeep Lacta Mizuno Nike Omo Puma Renault Samsung Toyota Uber Volkswagen'.split(' ')};
const LET='ABCDEFGILMNOPRSTUV'.split('');
const norm=w=>String(w||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function newRound(s){s.round++;let l;do{l=pick(LET)}while(s.used.includes(l));s.used.push(l);s.letter=l;s.phase='write';s.answers=Array.from({length:s.n},()=>({}));s.inv={};s.timer=180;s.stopBy=null;s.msg=`Rodada ${s.round}/${s.rounds}: letra ${l}!`}
function score(s){const pts=Array(s.n).fill(0);const det={};
  for(const c of CATS){const vals=s.answers.map((a,p)=>{const w=norm(a[c]);return w&&w[0]===norm(s.letter)&&!s.inv[p+'|'+c]?w:''});
    vals.forEach((w,p)=>{let v=0;if(w){v=vals.filter(x=>x===w).length>1?5:10;if(vals.filter(Boolean).length===1)v=15}pts[p]+=v;det[p+'|'+c]=v})}
  return{pts,det}}
module.exports={id:'stop',name:'Stop (Adedonha)',min:2,max:10,cat:'Salão',icon:'✍️',desc:'8 categorias, 5 rodadas. Única vale 10, repetida 5, só você respondeu 15.',
CATS,
init(n,o,names){const s={n,names,round:0,rounds:5,used:[],total:Array(n).fill(0),over:null};newRound(s);return s},
view(s,i){const v=JSON.parse(JSON.stringify(s));v.me=i;v.cats=CATS;if(s.phase==='write')v.answers=s.answers.map((a,p)=>p===i?a:{filled:Object.values(a).filter(x=>String(x).trim()).length});else v.score=score(s);return v},
tick(s){if(s.over)return;if(s.phase==='write'||s.phase==='review'){if(--s.timer<=0){if(s.phase==='write'){s.phase='review';s.timer=60;s.msg='Tempo esgotado! Confira as respostas.'}else this.act(s,0,{t:'next',force:1});return true}if(s.timer%2===0)return true}},
act(s,i,a){if(s.over)return'Fim de jogo';
  if(a.t==='save'){if(s.phase!=='write')return'Fase de revisão';const o={};for(const c of CATS)o[c]=String((a.answers||{})[c]||'').slice(0,30);s.answers[i]=o;return}
  if(a.t==='stop'){if(s.phase!=='write')return'Já parou';if(a.answers)this.act(s,i,{t:'save',answers:a.answers});
    const miss=CATS.filter(c=>norm(s.answers[i][c])[0]!==norm(s.letter));if(miss.length)return`Preencha tudo com ${s.letter} antes do STOP (faltam ${miss.length})`;
    s.phase='review';s.timer=60;s.stopBy=i;s.msg=`STOP! ${s.names[i]} parou. Revisem as respostas.`;return}
  if(a.t==='invalid'){if(s.phase!=='review')return'Só na revisão';const k=(a.p|0)+'|'+a.c;s.inv[k]=!s.inv[k];return}
  if(a.t==='next'){if(s.phase!=='review')return'Só na revisão';const{pts}=score(s);pts.forEach((v,p)=>s.total[p]+=v);
    if(s.round>=s.rounds){const m=Math.max(...s.total);s.over=`${s.names[s.total.indexOf(m)]} venceu com ${m} pontos!`;s.phase='end';return}newRound(s);return}
  return'Ação inválida'},
bot(s,i){if(s.over)return null;
  if(s.phase==='write'){const a=s.answers[i];if(Object.keys(a).length)return null;const o={};for(const c of CATS){const w=BANK[c].filter(x=>norm(x)[0]===norm(s.letter));o[c]=w.length&&Math.random()<.85?pick(w):''}return{t:'save',answers:o}}
  return null}
};
