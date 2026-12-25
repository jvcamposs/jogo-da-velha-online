(()=>{'use strict';
// Telas de: Lig 4 · General · Reversi · Memória · 21 (Blackjack). Estilos com prefixo .x- em style.css.
const M=window.MAISON,{$,esc,COLORS,S,B,notice}=M;const name=i=>M.name(i);
const A=(a,args=[])=>`data-a="${a}" data-args='${esc(JSON.stringify(args))}'`;
const chips=(v,turn,extra=()=>'')=>`<div class="x-chips">${Array.from({length:v.players.length},(_,k)=>`<span class="x-chip ${turn===k?'on':''}"><span class="dot" style="background:${COLORS[k%12]}"></span>${k===v.you?'⭐ ':''}${name(k)}${extra(k)}</span>`).join('')}</div>`;
const KT=()=>window.MaisonKit,tone=(...a)=>KT()&&KT().sfx()&&KT().tone(...a),seq=(...a)=>KT()&&KT().sfx()&&KT().seq(...a);
// sons simples quando a versão do estado muda
const ping=(v,s,win)=>{const k=S.xv||(S.xv={});if(k.code!==v.code){S.xv={code:v.code,ver:v.version,turn:v.turn,over:false};return;}if(v.version===k.ver)return;const over=!!win;if(over&&!k.over)seq([523,659,784,1047],.12,'triangle',.14);else if(v.turn===v.you&&k.turn!==v.you){tone(880,.08,'triangle',.11);tone(1320,.1,'triangle',.09,null,.08);}else tone(420,.04,'triangle',.05);k.ver=v.version;k.turn=v.turn;k.over=over;};
/* ---------- LIG 4 ---------- */
M.register('lig4',{render(v,s){const me=v.you,my=s.phase==='play'&&s.turn===me;const line=new Set(s.line||[]);const CL=['#e2453a','#f2c230'];ping(v,s,s.phase==='end');
 notice(s.phase==='end'?(s.draw?'Empate: tabuleiro cheio!':`<b>${name(s.winner)}</b> ligou 4!`)+' '+B('Próxima rodada','next',[],'btn sm'):(my?'<b>Sua vez:</b> toque numa coluna.':`Vez de <b>${name(s.turn)}</b>`),s.phase==='end'||my);
 $('game').innerHTML=`<div class="felt"><div class="x-score">${[0,1].map(i=>`<span class="x-chip ${s.turn===i&&s.phase==='play'?'on':''}"><span class="dot" style="background:${CL[i]}"></span>${name(i)}: <b>${s.scores[i]}</b></span>`).join('')}<span class="x-chip">Rodada ${s.round}</span></div>
 <div class="x-l4">${Array.from({length:7},(_,c)=>`<button type="button" class="x-l4col" ${my?A('drop',[c]):'disabled'} aria-label="Coluna ${c+1}">${Array.from({length:6},(_,r)=>{const x=s.board[r*7+c];return `<span class="x-l4h ${line.has(r*7+c)?'w':''} ${s.last===r*7+c?'nw':''}" style="${x!==null?'background:'+CL[x]:''}"></span>`;}).join('')}</button>`).join('')}</div></div>`;}});
/* ---------- GENERAL ---------- */
const PIP6={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
M.register('general',{render(v,s){const me=v.you,my=s.phase==='play'&&s.turn===me;ping(v,s,s.phase==='over');
 notice(s.phase==='over'?`<b>${name(s.winner)}</b> venceu o General!`:(my?(s.rolls===0?'<b>Sua vez:</b> jogue os dados.':s.rolls<3?`Lance ${s.rolls}/3: toque nos dados para segurá-los, jogue de novo ou marque uma categoria.`:'Marque uma categoria.'):`Vez de <b>${name(s.turn)}</b>${s.rolls?` · lance ${s.rolls}/3`:''}`),my);
 $('game').innerHTML=`${s.phase==='over'?`<div class="win">🏆 ${name(s.winner)} venceu com ${s.totals[s.winner]}<div style="margin-top:10px">${B('Nova partida','rematch',[],'btn big')}</div></div>`:''}<div class="felt">${chips(v,s.turn,k=>` · ${s.totals[k]} pts`)}
 <div class="x-dice">${s.dice.map((d,i)=>`<button type="button" class="x-die ${s.held[i]&&s.rolls?'hold':''}" ${my&&s.rolls>0&&s.rolls<3?A('hold',[i]):'disabled'} aria-label="Dado ${d||'-'}${s.held[i]?' segurado':''}">${[...Array(9)].map((_,k)=>d&&PIP6[d].includes(k)?'<span class="x-pip"></span>':'<span></span>').join('')}</button>`).join('')}</div>
 <div style="text-align:center;margin:10px 0">${my?B(s.rolls?`Jogar de novo (${3-s.rolls})`:'Jogar dados','roll',[],'btn big',s.rolls>=3):''}</div>
 <div style="overflow-x:auto"><table class="x-tbl"><tr><th>Categoria</th>${s.card.map((_,i)=>`<th><span class="dot" style="background:${COLORS[i%12]}"></span> ${name(i)}</th>`).join('')}</tr>${s.cats.map((c,k)=>`<tr><td>${c}</td>${s.card.map((row,i)=>`<td>${row[k]!==null?row[k]:(my&&i===me&&s.preview?`<button type="button" class="btn sm ${s.preview[k]?'':'ghost'}" ${A('score',[k])}>${s.preview[k]?'+'+s.preview[k]:'riscar'}</button>`:'—')}</td>`).join('')}</tr>`).join('')}<tr><th>Total</th>${s.totals.map(t=>`<th>${t}</th>`).join('')}</tr></table></div>
 <p class="muted small">Sequência 20 · Full 30 · Quadra 40 · General 50 (+5 em sequência/full/quadra de primeira; General de primeira vale 100).</p></div>`;}});
/* ---------- REVERSI ---------- */
M.register('reversi',{render(v,s){const my=s.turn===s.me&&!s.over;const mv=new Set(s.moves.map(m=>m.join()));ping(v,s,s.over);
 notice(s.over?`<b>${esc(s.over)}</b> ${B('Nova partida','rematch',[],'btn sm')}`:(my?'<b>Sua vez:</b> toque numa casa marcada.':`Vez de <b>${name(s.turn)}</b>`)+' · '+esc(s.msg),s.over||my);
 $('game').innerHTML=`<div class="felt"><div class="x-score">${[0,1].map(i=>`<span class="x-chip ${s.turn===i&&!s.over?'on':''}">${i?'⚪':'⚫'} ${name(i)}: <b>${s.count[i]}</b></span>`).join('')}</div>
 <div class="x-rv">${s.b.map((row,r)=>row.map((x,c)=>`<button type="button" class="x-rvc ${mv.has(r+','+c)?'tgt':''} ${s.last&&s.last[0]===r&&s.last[1]===c?'last':''}" ${mv.has(r+','+c)?A('play',[r,c]):'disabled'} aria-label="Linha ${r+1} coluna ${c+1}">${x!=null?`<span class="x-disc p${x}"></span>`:''}</button>`).join('')).join('')}</div></div>`;}});
/* ---------- MEMÓRIA ---------- */
M.register('memoria',{render(v,s){const my=s.turn===s.me&&!s.over&&!s.hiding;const col=['#e59866','#5dade2','#58d68d','#f7dc6f','#bb8fce','#f1948a'];ping(v,s,s.over);
 notice((s.over?`<b>${esc(s.over)}</b> ${B('Nova partida','rematch',[],'btn sm')}`:esc(s.msg)+(my?' <b>— Sua vez!</b>':` Vez de <b>${name(s.turn)}</b>`)),s.over||my);
 $('game').innerHTML=`<div class="felt">${chips(v,s.over?null:s.turn,k=>` · ${s.score[k]} pares`)}<div class="x-mem">${s.cards.map((c,k)=>`<button type="button" class="x-mc ${c.up?'up':''} ${c.owner!=null?'own':''}" ${my&&!c.up&&c.owner==null?A('flip',[k]):'disabled'} style="${c.owner!=null?`border-color:${col[c.owner%6]}`:''}" aria-label="Carta ${k+1}">${c.e||''}</button>`).join('')}</div></div>`;}});
/* ---------- 21 (BLACKJACK) ---------- */
const RED=new Set(['♥','♦']);const bc=(c,cls='')=>c?`<span class="x-pc ${RED.has(c.s)?'r':''} ${cls}"><b>${c.r}</b><i>${c.s}</i></span>`:`<span class="x-pc back ${cls}"></span>`;
M.register('blackjack',{render(v,s){const me=s.me,my=s.phase==='play'&&s.turn===me;ping(v,s,s.over);
 const key=[s.round,s.phase,s.turn,s.bets.join(),s.hands.map(h=>h.length).join(),s.chips.join(),s.dealer.length].join('|');
 notice(s.over?`<b>${esc(s.over)}</b> ${B('Nova partida','rematch',[],'btn sm')}`:`${esc(s.msg)} · Rodada ${s.round}/${s.maxR}${my?' <b>— Sua vez!</b>':''}`,s.over||my);
 const bets=s.phase==='bet'&&s.bets[me]===0?[10,25,50,100,250].filter(x=>x<=s.chips[me]).map(x=>`<button type="button" class="btn" ${A('bet',[x])}>Apostar ${x}</button>`).join(''):'';
 $('game').innerHTML=`<div class="felt"><div style="text-align:center"><div class="muted">BANCA ${s.dval!=null?'· '+s.dval:''}</div><div class="x-hand">${s.dealer.map(c=>bc(c)).join('')||'<span class="muted">—</span>'}</div></div>
 <div class="x-seats">${s.chips.map((c,k)=>`<div class="x-seat ${s.turn===k&&s.phase==='play'?'on':''}"><div class="x-hand sm">${(s.hands[k]||[]).map(h=>bc(h,'sm')).join('')}</div><b>${k===me?'⭐ ':''}${name(k)}</b><span>💰 ${c}${s.bets[k]?' · aposta '+s.bets[k]:''}</span>${s.hands[k]&&s.hands[k].length?`<span>Total: ${s.vals[k]}</span>`:''}
  ${s.res&&s.res[k]?`<span style="color:${s.res[k].net>0?'#58d68d':s.res[k].net<0?'#ff6b5b':'#ddd'}"><b>${s.res[k].t}</b> ${s.res[k].net>0?'+':''}${s.res[k].net}</span>`:''}</div>`).join('')}</div>
 <div class="x-act">${bets}${my?`<button type="button" class="btn" ${A('hit')}>Pedir carta</button><button type="button" class="btn ghost" ${A('stand')}>Parar</button>${s.hands[me].length===2&&s.chips[me]>=s.bets[me]?`<button type="button" class="btn ghost" ${A('double')}>Dobrar</button>`:''}`:''}${s.phase==='bet'&&s.bets[me]>0?'<span class="muted">Aposta feita. Aguardando os demais…</span>':''}</div></div>`;void key;}});
})();
