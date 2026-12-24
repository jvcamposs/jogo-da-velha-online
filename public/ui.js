UI.velha=(el,v)=>{const sym=['✕','◯'],me=v.me;
  el.innerHTML=`<div class="scorebar">${v.names.map((n,k)=>`<span class="${v.turn===k&&!v.roundOver?'on':''}">${sym[k]} ${esc(n)}: <b>${v.score[k]}</b></span>`).join('')}<span>Velhas: ${v.score[2]}</span></div>
  <div class="velha felt">${v.b.map((x,k)=>`<button class="vc ${v.line&&v.line.includes(k)?'win':''}" data-a='${J({cell:k})}' ${x!=null||v.roundOver||v.turn!==me?'disabled':''} aria-label="Casa ${k+1}">${x==null?'':sym[x]}</button>`).join('')}</div>
  <div class="status center">${v.roundOver?esc(v.roundOver):v.turn===me?'<b>Sua vez</b>':'Vez de '+esc(v.names[v.turn])}</div>
  ${v.roundOver?`<div class="center"><button class="btn gold" data-a='${J({t:'again'})}'>Nova rodada</button></div>`:''}`};

UI.naval=(el,v)=>{const me=v.me,my=v.turn===me&&v.phase==='battle'&&!v.over;
  const shipAt=(fl,r,c)=>{for(const f of fl){const j=f.cells.findIndex(x=>x[0]===r&&x[1]===c);if(j>=0)return{f,j}}return null};
  const seg=x=>`ship ${x.f.h?'h':'v'} ${x.j===0?'bow':x.j===x.f.l-1?'stern':'mid'} ${x.f.hits>=x.f.l?'sunk':''}`;
  const grid=(own)=>{let h='';for(let r=0;r<10;r++)for(let c=0;c<10;c++){const k=r+','+c;
    if(own){const s=shipAt(v.myFleet,r,c),sh=v.incoming[k],last=v.lastIn&&v.lastIn[0]===r&&v.lastIn[1]===c;
      h+=`<div class="nc ${s?seg(s):''} ${sh==='h'?'hit':sh==='m'?'miss':''} ${last?'lastshot':''}"></div>`}
    else{const s=shipAt(v.enemySunk,r,c),sh=v.myShots[k],last=v.lastOut&&v.lastOut[0]===r&&v.lastOut[1]===c,can=my&&!sh;
      h+=`<button class="nc ${s?seg(s):''} ${sh==='h'?'hit':sh==='m'?'miss':''} ${last?'lastshot':''} ${can?'can':''}" ${can?`data-a='${J({t:'fire',r,c})}'`:'disabled'} aria-label="Linha ${r+1} coluna ${c+1}"></button>`}}return h};
  el.innerHTML=`${nameChips(v,v.phase==='battle'?v.turn:-1,k=>v.phase==='setup'?(v.ready[k]?' ✔':' …'):'')}
  <div class="status">${esc(v.msg)} ${my?'<b>— Sua vez: atire no mar inimigo.</b>':''}</div>
  ${v.phase==='setup'?`<div class="row" style="justify-content:center;margin:8px">${v.ready[me]?'<span class="muted">Frota confirmada. Aguardando o adversário…</span>':`<button class="btn" data-a='${J({t:'shuffle'})}'>🔄 Reposicionar frota</button><button class="btn gold" data-a='${J({t:'ready'})}'>Pronto!</button>`}</div>`:''}
  <div class="seas"><div class="sea"><h3>Sua frota · ${v.afloat[0]} navios</h3><div class="nv">${grid(true)}</div><p class="muted center">✹ vermelho = acerto do inimigo · ● azul = água · contorno dourado = último tiro</p></div>
  <div class="sea"><h3>Mar inimigo · ${v.afloat[1]} navios</h3><div class="nv">${grid(false)}</div></div></div>`};

UI.truco=(el,v,act)=>{const me=v.me,n=v.n,team=p=>p%2,myT=team(me),tn=t=>n===2?v.names[t]:`Dupla ${t?'B':'A'}`;
  const pos=p=>{const r=(p-me+n)%n;return n===2?['bottom','top'][r]:['bottom','right','top','left'][r]};
  const tbl=v.table.length?v.table:(v.lastTable||[]);const faded=!v.table.length&&v.lastTable;
  const isMan=c=>c&&c.r===v.manilha;const nextV={1:'TRUCO!',3:'SEIS!',6:'NOVE!',9:'DOZE!'}[v.value];
  const seat=p=>{const P=pos(p),st={bottom:'left:50%;bottom:4%;transform:translateX(-50%)',top:'left:50%;top:4%;transform:translateX(-50%)',left:'left:2%;top:50%;transform:translateY(-50%)',right:'right:2%;top:50%;transform:translateY(-50%)'}[P];
    const cnt=typeof v.hands[p]==='number'?v.hands[p]:v.hands[p].length;
    return`<div style="position:absolute;${st};text-align:center"><span class="chip ${v.turn===p&&v.phase==='play'&&!v.pending?'on':''}" style="border-color:${team(p)?'#5dade2':'#e59866'}">${n===4?`<b>${team(p)?'B':'A'}</b>·`:''}${esc(v.names[p])}${p===me?' (você)':''}</span>
    ${p!==me?`<div class="hand" style="padding:4px">${Array(cnt).fill('<div class="card sm back"></div>').join('')}</div>`:''}</div>`};
  const played=x=>{const P=pos(x.p),off={bottom:'translate(-50%,30%)',top:'translate(-50%,-130%)',left:'translate(-160%,-50%)',right:'translate(60%,-50%)'}[P];
    return`<div style="position:absolute;left:50%;top:50%;transform:${off};${faded?'opacity:.55':''}">${cardH(x.c,isMan(x.c)?'manilha':'')}</div>`};
  let ctl='';
  if(!v.over){if(v.phase==='m11'&&v.m11===myT)ctl=`<b>Mão de 11!</b> <button class="btn gold" data-a='${J({t:'jogar'})}'>Jogar (vale 3)</button><button class="btn red" data-a='${J({t:'correr'})}'>Correr (+1 p/ adversário)</button>`;
    else if(v.pending&&v.pending.team!==myT)ctl=`<b>${esc(v.names[v.pending.by])} pediu ${v.pending.val===3?'TRUCO':v.pending.val}!</b> <button class="btn gold" data-a='${J({t:'aceito'})}'>Aceito</button>${v.pending.val<12?`<button class="btn" data-a='${J({t:'aumento'})}'>Pedir ${({3:'SEIS',6:'NOVE',9:'DOZE'})[v.pending.val]}</button>`:''}<button class="btn red" data-a='${J({t:'corro'})}'>Corro</button>`;
    else if(v.pending)ctl='Aguardando resposta do adversário…';
    else if(v.turn===me&&v.phase==='play')ctl=`<b>Sua vez.</b> ${!v.noTruco&&v.value<12&&v.lastRaise!==myT?`<button class="btn gold" data-a='${J({t:'truco'})}'>${nextV}</button>`:''} ${v.vazas.length?'<label><input type="checkbox" id="enc"> jogar encoberta</label>':''}`}
  el.innerHTML=`<div class="scorebar"><span style="border-color:#e59866">${esc(tn(0))}${n===4?` (${esc(v.names[0])} + ${esc(v.names[2])})`:''}: <b>${v.score[0]}</b></span><span style="border-color:#5dade2">${esc(tn(1))}${n===4?` (${esc(v.names[1])} + ${esc(v.names[3])})`:''}: <b>${v.score[1]}</b></span><span>Mão vale <b>${v.value}</b></span><span>Rodadas: ${v.vazas.map(x=>x<0?'=':x===myT?'✔':'✘').join(' ')||'—'}</span></div>
  <div class="felt oval" style="position:relative;height:min(470px,90vw);margin:8px auto;max-width:820px">${[...Array(n).keys()].map(seat).join('')}
   <div style="position:absolute;left:4%;bottom:4%;text-align:center" class="muted"><div style="font-size:12px">Vira</div>${cardH(v.vira,'sm')}<div style="font-size:12px">Manilha: <b style="color:var(--gold2)">${v.manilha}</b></div></div>${tbl.map(played).join('')}</div>
  <div class="status center">${esc(v.msg)}</div><div class="row" style="justify-content:center">${ctl}</div>
  <div class="hand">${Array.isArray(v.hands[me])?v.hands[me].map((c,k)=>`<div class="pick" data-play="${k}">${cardH(c,'pick '+(isMan(c)?'manilha':''))}</div>`).join(''):''}</div>`;
  el.querySelectorAll('[data-play]').forEach(d=>d.onclick=()=>{if(v.turn!==me||v.pending||v.phase!=='play')return toast(v.pending?'Responda ao truco primeiro':'Não é sua vez');act({t:'play',i:+d.dataset.play,hidden:!!(el.querySelector('#enc')||{}).checked})})};

UI.poker=(el,v,act)=>{const me=v.me,n=v.n;
  const seat=p=>{const r=(p-me+n)%n,a=Math.PI/2+r*2*Math.PI/n,x=50+43*Math.cos(a),y=50+40*Math.sin(a);const h=v.hole[p];const out=!v.inHand[p];
    return`<div style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);text-align:center;${v.folded[p]||out?'opacity:.45':''}">
    <div class="hand" style="padding:0;gap:3px">${h==null?'':Array.isArray(h)?h.map(c=>cardH(c,'sm')).join(''):cardH(null,'sm')+cardH(null,'sm')}</div>
    <div class="chip ${v.cur===p&&v.phase!=='showdown'&&!v.over?'on':''}" style="flex-direction:column;gap:0;border-radius:12px"><b>${esc(v.names[p])}${p===me?' (você)':''}</b><span>💰 ${v.chips[p]}${p===v.dealer?' · <b style="color:var(--gold)">D</b>':''}</span></div>
    ${v.bet[p]?`<div class="chip" style="margin-top:3px;background:#3b200c">aposta ${v.bet[p]}</div>`:''}${v.folded[p]?'<div class="muted" style="font-size:12px">desistiu</div>':''}</div>`};
  const my=v.cur===me&&v.phase!=='showdown'&&!v.over&&v.inHand[me]&&!v.folded[me];const toCall=v.highest-v.bet[me],max=v.bet[me]+v.chips[me],minR=Math.min(max,v.highest+v.minRaise);
  el.innerHTML=`<div class="felt oval" style="position:relative;height:min(520px,95vw);max-width:900px;margin:8px auto">${[...Array(n).keys()].map(seat).join('')}
  <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center"><div class="hand">${v.board.map(c=>cardH(c)).join('')||'<span class="muted">Pré-flop</span>'}</div>
  <div class="chip" style="font-size:15px">Pote: <b style="margin-left:5px;color:var(--gold2)">${v.pot}</b></div><div class="muted" style="font-size:12px">Blinds ${v.sb}/${v.bb} · Mão #${v.handNo}</div></div></div>
  <div class="status center">${esc(v.msg)}${v.myHand?` · <b>Seu jogo: ${v.myHand}</b>`:''}</div>
  ${my?`<div class="row" style="justify-content:center"><button class="btn red" data-a='${J({t:'fold'})}'>Desistir</button>
  ${toCall>0?`<button class="btn" data-a='${J({t:'call'})}'>Pagar ${Math.min(toCall,v.chips[me])}</button>`:`<button class="btn" data-a='${J({t:'check'})}'>Passar</button>`}
  ${max>v.highest?`<input type="range" id="rs" min="${minR}" max="${max}" step="${v.bb/2}" value="${minR}"><button class="btn gold" id="rb">Aumentar para ${minR}</button>`:''}
  <button class="btn" data-a='${J({t:'allin'})}'>All-in (${v.chips[me]})</button></div>`:''}`;
  const rs=el.querySelector('#rs');if(rs){const rb=el.querySelector('#rb');rs.oninput=()=>rb.textContent='Aumentar para '+rs.value;rb.onclick=()=>act({t:'raise',to:+rs.value})}};

const UNOL={skip:'⊘',rev:'⇄',wild:'★'};const unoH=(c,cls='')=>`<div class="uno ${c.c} ${cls}"><span>${UNOL[c.v]||c.v}</span></div>`;
UI.uno=(el,v,act)=>{const me=v.me,my=v.turn===me&&!v.over;const top=v.pile;const CN={R:'Vermelho',G:'Verde',B:'Azul',Y:'Amarelo'};
  const ok=c=>c.c==='W'||c.c===v.color||c.v===v.top.v;
  el.innerHTML=`${nameChips(v,v.turn,k=>` · ${v.counts[k]} 🂠${v.counts[k]===1?' <b>UNO!</b>':''}`)}
  <div class="felt" style="display:flex;gap:30px;justify-content:center;align-items:center;padding:24px;margin:10px 0;border-radius:18px">
   <div class="center"><button class="uno back" ${my&&!v.drawn?`data-a='${J({t:'draw'})}'`:'disabled'} style="cursor:pointer"><span>UNO</span></button><div class="muted">Comprar (${v.deck})</div></div>
   <div class="center">${unoH(v.top)}<div>Cor: <b style="color:${({R:'#ff6b5b',G:'#58d68d',B:'#5dade2',Y:'#f7dc6f'})[v.color]}">${CN[v.color]}</b></div></div>
   <div class="muted">Sentido: ${v.dir>0?'↻':'↺'}</div></div>
  <div class="status center">${esc(v.msg)} ${my?'<b>— Sua vez!</b>':''}</div>${my&&v.drawn?`<div class="center"><button class="btn" data-a='${J({t:'pass'})}'>Passar a vez</button></div>`:''}
  <div id="cp"></div><div class="hand">${v.hand.map((c,k)=>`<div data-k="${k}">${unoH(c,my&&ok(c)&&(!v.drawn||k===v.hand.length-1)?'pick':'no')}</div>`).join('')}</div>`;
  el.querySelectorAll('[data-k]').forEach(d=>d.onclick=()=>{if(!my)return toast('Não é sua vez');const k=+d.dataset.k,c=v.hand[k];
    if(c.c==='W'){el.querySelector('#cp').innerHTML=`<div class="center"><p>Escolha a cor:</p><div class="colorpick">${['R','G','B','Y'].map(x=>`<button class="uno ${x}" data-col="${x}" aria-label="${CN[x]}"></button>`).join('')}</div></div>`;
      el.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>act({t:'play',i:k,color:b.dataset.col}))}else act({t:'play',i:k})})};

const tileH=(t,o='h',cls='',attr='')=>`<div class="tile ${o} ${cls}" ${attr}><div class="hf">${pipsH(t[0])}</div><div class="hf">${pipsH(t[1])}</div></div>`;
UI.domino=(el,v,act)=>{const me=v.me,my=v.turn===me&&!v.over;const can=v.plays.some(p=>p.length);
  el.innerHTML=`${nameChips(v,v.turn,k=>` · ${v.counts[k]} pedras`)}<div class="felt dline" style="border-radius:16px;margin:10px 0">${v.line.map(t=>tileH(t,t[0]===t[1]?'v':'h')).join('')||'<span class="muted">Mesa vazia</span>'}</div>
  <div class="status center">${esc(v.msg)} · Monte: ${v.bone} ${my?'<b>— Sua vez!</b>':''}</div><div id="sd" class="center"></div>
  <div class="row" style="justify-content:center">${my&&!can?(v.bone?`<button class="btn gold" data-a='${J({t:'draw'})}'>Comprar do monte</button>`:`<button class="btn" data-a='${J({t:'pass'})}'>Passar</button>`):''}</div>
  <div class="hand">${v.hand.map((t,k)=>tileH(t,'v',my&&v.plays[k].length?'pick':'no',`data-k="${k}"`)).join('')}</div>`;
  el.querySelectorAll('[data-k]').forEach(d=>d.onclick=()=>{if(!my)return toast('Não é sua vez');const k=+d.dataset.k,p=v.plays[k];if(!p.length)return toast('Essa pedra não encaixa');
    if(p.length===2&&v.ends&&v.ends[0]!==v.ends[1]){el.querySelector('#sd').innerHTML=`Jogar em qual ponta? <button class="btn sm" id="pl">◀ Esquerda (${v.ends[0]})</button> <button class="btn sm" id="pr">Direita (${v.ends[1]}) ▶</button>`;
      el.querySelector('#pl').onclick=()=>act({t:'play',i:k,side:'L'});el.querySelector('#pr').onclick=()=>act({t:'play',i:k,side:'R'})}else act({t:'play',i:k,side:p[0]})})};

UI.blackjack=(el,v,act)=>{const me=v.me;const my=v.phase==='play'&&v.turn===me;
  el.innerHTML=`<div class="felt" style="border-radius:0 0 260px 260px;padding:16px;margin:8px auto;max-width:900px">
  <div class="center"><div class="muted">BANCA ${v.dval!=null?'· '+v.dval:''}</div><div class="hand">${v.dealer.map(c=>cardH(c)).join('')}</div><div class="muted" style="font-size:12px">A banca compra até 17 · Blackjack paga 3:2</div></div>
  <div class="row" style="justify-content:center;gap:16px;margin-top:10px">${v.names.map((nm,k)=>`<div class="center" style="min-width:110px">
   <div class="hand" style="padding:2px;gap:3px">${(v.hands[k]||[]).map(c=>cardH(c,'sm')).join('')}</div>
   <div class="chip ${v.turn===k&&v.phase==='play'?'on':''}" style="flex-direction:column;border-radius:12px"><b>${esc(nm)}${k===me?' (você)':''}</b><span>💰 ${v.chips[k]} ${v.bets[k]?'· aposta '+v.bets[k]:''}</span>${v.hands[k]?.length?`<span>Total: ${v.vals[k]}</span>`:''}</div>
   ${v.res&&v.res[k]?`<div style="color:${v.res[k].net>0?'#58d68d':v.res[k].net<0?'#ff6b5b':'#ddd'}"><b>${v.res[k].t}</b> ${v.res[k].net>0?'+':''}${v.res[k].net}</div>`:''}</div>`).join('')}</div></div>
  <div class="status center">${esc(v.msg)} · Rodada ${v.round}/${v.maxR}</div>
  <div class="row" style="justify-content:center">${v.phase==='bet'&&v.bets[me]===0?[10,25,50,100,250].filter(x=>x<=v.chips[me]).map(x=>`<button class="btn gold" data-a='${J({t:'bet',amount:x})}'>Apostar ${x}</button>`).join(''):''}
  ${my?`<button class="btn gold" data-a='${J({t:'hit'})}'>Pedir carta</button><button class="btn" data-a='${J({t:'stand'})}'>Parar</button>${v.hands[me].length===2&&v.chips[me]>=v.bets[me]?`<button class="btn" data-a='${J({t:'double'})}'>Dobrar</button>`:''}`:''}</div>`};

UI.memoria=(el,v)=>{const my=v.turn===v.me&&!v.over&&!v.hideIn;const col=['#e59866','#5dade2','#58d68d','#f7dc6f','#bb8fce','#f1948a'];
  el.innerHTML=`${nameChips(v,v.turn,k=>` · ${v.score[k]} pares`)}<div class="status center">${esc(v.msg)} ${my?'<b>— Sua vez!</b>':''}</div>
  <div class="mem">${v.cards.map((c,k)=>`<button class="mc ${c.up?'up':''} ${c.owner!=null?'own':''}" ${my&&!c.up&&c.owner==null?`data-a='${J({k})}'`:'disabled'} style="${c.owner!=null?`border-color:${col[c.owner]}`:''}">${c.e||''}</button>`).join('')}</div>`};

UI.lig4=(el,v)=>{const my=v.turn===v.me&&!v.roundOver;const w=(r,c)=>v.line&&v.line.some(x=>x[0]===r&&x[1]===c);
  el.innerHTML=`<div class="scorebar">${v.names.map((n,k)=>`<span class="${v.turn===k&&!v.roundOver?'on':''}">${k?'🟡':'🔴'} ${esc(n)}: <b>${v.score[k]}</b></span>`).join('')}</div>
  <div class="status center">${esc(v.msg)} ${my?'<b>— Sua vez: escolha a coluna.</b>':''}</div>
  <div class="l4">${v.b.map((row,r)=>row.map((x,c)=>`<button class="${x!=null?'p'+x:''} ${w(r,c)?'w':''}" ${my?`data-a='${J({c})}'`:'disabled'} aria-label="Coluna ${c+1}"></button>`).join('')).join('')}</div>
  ${v.roundOver?`<div class="center" style="margin:10px"><button class="btn gold" data-a='${J({t:'again'})}'>Nova rodada</button></div>`:''}`};

UI.reversi=(el,v)=>{const my=v.turn===v.me&&!v.over;const mv=new Set(v.moves.map(m=>m.join()));
  el.innerHTML=`<div class="scorebar">${v.names.map((n,k)=>`<span class="${v.turn===k&&!v.over?'on':''}">${k?'⚪':'⚫'} ${esc(n)}: <b>${v.count[k]}</b></span>`).join('')}</div>
  <div class="status center">${esc(v.msg)} ${my?'<b>— Sua vez</b>':''}</div>
  <div class="board8 rv">${v.b.map((row,r)=>row.map((x,c)=>`<button class="sq ${mv.has(r+','+c)?'tgt':''} ${v.last&&v.last[0]===r&&v.last[1]===c?'last':''}" ${mv.has(r+','+c)?`data-a='${J({r,c})}'`:'disabled'}>${x!=null?`<span class="disc p${x}"></span>`:''}</button>`).join('')).join('')}</div>`};
