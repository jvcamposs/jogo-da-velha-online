(()=>{'use strict';
const M=window.MAISON,{$,esc,COLORS,S,B,notice}=M;const name=i=>M.name(i);const act=(...a)=>M.act(...a);
const SYM={C:'♣',D:'♦',H:'♥',S:'♠'};
/* ---------- TRUCO ---------- */
const tc=(c,cls='',attr='')=>c?`<span class="pc ${['D','H'].includes(c.s)?'r':''} ${cls}" ${attr}><span>${esc(c.r)}</span><i>${SYM[c.s]}</i></span>`:`<span class="pc back ${cls}" ${attr}></span>`;
M.register('truco',{render(v,s){const me=v.you,my=s.turn===me&&s.phase==='play'&&!s.req;const tm=i=>s.n===4?i%2:i;const TN=t=>s.n===4?`Equipe ${t+1} (${name(t)} & ${name(t+2)})`:name(t);const RV={3:'TRUCO',6:'SEIS',9:'NOVE',12:'DOZE'};
 const iAnswer=s.req&&s.req.by!==s.team;const i11=s.phase==='eleven'&&s.team===s.elevenTeam;
 if(s.phase==='over')notice(`<b>${TN(s.winner)}</b> venceu a partida!`,false);
 else if(s.phase==='end')notice(`${TN(s.handWinner)} levou a mão. ${B('Próxima mão','next',[],'btn sm')}`,true);
 else if(s.req)notice(iAnswer?`<b>${RV[s.req.to]}!</b> ${name(s.req.from)} pediu aumento. Sua equipe responde.`:`Aguardando a resposta ao seu pedido de ${RV[s.req.to]}.`,iAnswer);
 else if(s.phase==='eleven')notice(i11?'<b>Mão de 11:</b> veja suas cartas (e as do parceiro) e decida se joga.':'A equipe adversária decide a mão de 11.',i11);
 else notice(my?'<b>Sua vez:</b> jogue uma carta.':`Vez de <b>${name(s.turn)}</b>`,my);
 const seats=Array.from({length:s.n},(_,i)=>i);const played=new Map(s.table.map(x=>[x.p,x.card]));
 const trick=s.tricks.map(t=>t===-1?'<span class="st pending">empate</span>':`<span class="st ${t===s.team?'valid':'invalid'}">${t===s.team?'nós':'eles'}</span>`).join(' ');
 $('game').innerHTML=`${s.phase==='over'?`<div class="win">🏆 ${TN(s.winner)} venceu · ${s.score[0]} × ${s.score[1]}<div style="margin-top:10px">${B('Nova partida','rematch',[],'btn big')}</div></div>`:''}
 <div class="felt"><div class="tablezone">
 <div class="zone"><h4>Placar</h4><div class="big">${s.score[0]} × ${s.score[1]}</div><div class="muted small">${s.n===4?'Equipe 1 × Equipe 2':name(0)+' × '+name(1)} · até 12</div></div>
 <div class="zone"><h4>Vira e manilha</h4>${tc(s.vira,'vira')}<div class="muted">Manilha: <b>${esc(s.manilha)}</b> (♣ &gt; ♥ &gt; ♠ &gt; ♦)</div></div>
 <div class="zone"><h4>Mão ${s.handNo} · vale ${s.value}</h4><div>${trick||'<span class="muted">primeira rodada</span>'}</div>${s.iron?'<div class="st pending">mão de ferro</div>':''}</div></div>
 <div class="tablezone">${seats.map(i=>`<div class="zone"><h4><span class="dot" style="background:${COLORS[i]}"></span> ${name(i)}${s.n===4?` · E${tm(i)+1}`:''}</h4>${played.has(i)?tc(played.get(i),played.get(i).r===s.manilha?'man':''):`<span class="muted">${s.counts[i]} carta(s)</span>`}</div>`).join('')}</div>
 ${s.lastTrick?`<p class="muted small" style="text-align:center">Última rodada: ${s.lastTrick.cards.map(x=>name(x.p)+' '+esc(x.card.r)+SYM[x.card.s]).join(' · ')} → ${s.lastTrick.team===-1?'empate':s.lastTrick.team===s.team?'sua equipe':'adversários'}</p>`:''}
 <div class="zone"><h4>Sua mão</h4><div class="hand">${s.hand.map((c,i)=>my?`<button type="button" class="pc can ${c&&['D','H'].includes(c.s)?'r':''} ${c?'':'back'} ${c&&c.r===s.manilha?'man':''}" data-a="play" data-args="[${i}]" aria-label="Jogar carta">${c?`<span>${esc(c.r)}</span><i>${SYM[c.s]}</i>`:''}</button>`:tc(c,c&&c.r===s.manilha?'man':'')).join('')||'<span class="muted">sem cartas</span>'}</div>
 ${s.partnerHand?`<p class="muted">Cartas do parceiro: ${s.partnerHand.map(c=>tc(c,'mini')).join(' ')}</p>`:''}
 <div class="row" style="justify-content:center;margin-top:12px">${s.canRaise&&s.nextValue?B('Pedir '+RV[s.nextValue],'truco',[],'btn red'):''}${iAnswer?B('Aceitar','accept',[],'btn ok')+B('Correr','run',[],'btn ghost')+(s.req.to<12?B('Aumentar para '+RV[{3:6,6:9,9:12}[s.req.to]],'raise',[],'btn red'):''):''}${i11?B('Jogar (vale 3)','play11',[],'btn ok')+B('Correr','run11',[],'btn ghost'):''}</div></div>
 <div class="log" style="margin-top:12px">${s.log.slice().reverse().map(l=>`<div>${esc(l)}</div>`).join('')}</div></div>`;}});
/* ---------- POKER ---------- */
const PR='23456789TJQKA',PS=['♣','♦','♥','♠'];
const pc=(c,cls='')=>c?`<span class="pc ${c.s===1||c.s===2?'r':''} ${cls}"><span>${PR[c.r]==='T'?'10':PR[c.r]}</span><i>${PS[c.s]}</i></span>`:`<span class="pc back ${cls}"></span>`;
M.register('poker',{render(v,s){const me=v.you,my=s.turn===me&&s.phase==='bet';const res=s.result;
 if(s.winner!==null)notice(`<b>${name(s.winner)}</b> ficou com todas as fichas!`,false);
 else if(s.phase==='show')notice(`Mão encerrada. ${Object.entries(res.gains).map(([w,g])=>`${name(+w)} ganhou ${g}${res.hands[w]?' com '+esc(res.hands[w]):''}`).join(' · ')} ${B('Próxima mão','next',[],'btn sm')}`,true);
 else notice(my?`<b>Sua vez.</b> ${s.toCall?'Para pagar: '+s.toCall:'Você pode passar.'}`:`Vez de <b>${name(s.turn)}</b>`,my);
 const seat=i=>{const out=!s.inHand[i];return `<div class="pkseat ${s.turn===i?'turn':''} ${s.folded[i]||out?'fold':''}">${s.button===i?'<span class="btn2">D</span>':''}<div><span class="dot" style="background:${COLORS[i%12]}"></span> ${name(i)}${i===me?' (você)':''}</div><div class="cs">${s.hole[i]?s.hole[i].map(c=>pc(c,'mini')).join(''):'<span class="muted small">fora</span>'}</div><div class="st2">${s.stack[i]}</div>${s.bets[i]?`<div class="bet">aposta ${s.bets[i]}</div>`:''}${s.allin[i]?'<div class="st pending">all-in</div>':''}${s.folded[i]&&!out?'<div class="muted small">desistiu</div>':''}${res&&res.gains[i]?`<div class="st valid">+${res.gains[i]}</div>`:''}</div>`;};
 const mn=Math.min(s.minTo,s.maxTo);if(S.draft.hand!==s.handNo+'-'+s.street){S.draft.hand=s.handNo+'-'+s.street;S.draft.raise=mn;}
 $('game').innerHTML=`${s.winner!==null?`<div class="win">🏆 ${name(s.winner)} venceu o Pôquer<div style="margin-top:10px">${B('Nova partida','rematch',[],'btn big')}</div></div>`:''}<div class="pk"><div class="pkoval"><div class="pkseats">${Array.from({length:s.n},(_,i)=>seat(i)).join('')}</div>
 <div class="pkmid"><div class="eyebrow">Mão ${s.handNo} · blinds ${s.blinds[0]}/${s.blinds[1]}</div><div class="row" style="justify-content:center;gap:6px;margin:8px 0">${[0,1,2,3,4].map(k=>s.community[k]?pc(s.community[k]):'<span class="pc" style="opacity:.15"></span>').join('')}</div><div class="pot"><span class="chipdot"></span> Pote ${s.pot}</div>${s.myHand?`<div class="muted">Seu jogo: <b>${esc(s.myHand)}</b></div>`:''}</div></div>
 ${my?`<div class="card pkact">${B('Desistir','fold',[],'btn ghost')}${s.toCall?B('Pagar '+Math.min(s.toCall,s.stack[me]),'call',[],'btn'):B('Passar','check',[],'btn')}${s.maxTo>s.minTo?`<input type="range" id="rgR" min="${mn}" max="${s.maxTo}" step="10" value="${S.draft.raise}" aria-label="Valor do aumento"><input type="number" id="nR" min="${mn}" max="${s.maxTo}" step="10" value="${S.draft.raise}" aria-label="Aumentar para"><button type="button" class="btn" id="rBtn">Aumentar para</button>`:''}${B('All-in '+s.maxTo,'allin',[],'btn red')}</div>`:''}
 <div class="log">${s.log.slice().reverse().map(l=>`<div>${esc(l).replace(/Jogador (\d+)/g,(_,n)=>name(Number(n)-1))}</div>`).join('')}</div></div>`;
 const rg=$('rgR'),nr=$('nR');if(rg){const sync=x=>{S.draft.raise=x;rg.value=x;nr.value=x;};rg.oninput=()=>sync(rg.value);nr.oninput=()=>{S.draft.raise=nr.value;};$('rBtn').onclick=()=>act('raise',Number(nr.value));}}});
/* ---------- UNO ---------- */
const UC={red:'Vermelho',yellow:'Amarelo',green:'Verde',blue:'Azul'};const UV=v=>({skip:'⊘',reverse:'⇄',wild:'★'}[v]||v);
const uc=(c,cls='',attr='')=>`<span class="unoc ${c.c} ${cls}" ${attr}><span class="v">${UV(c.v)}</span></span>`;
M.register('uno',{render(v,s){const me=v.you,my=s.turn===me&&s.phase==='play';const ok=new Set(s.playable);
 if(s.phase==='over')notice(`<b>${name(s.winner)}</b> chegou a ${s.target} pontos!`,false);
 else if(s.phase==='end')notice(`${name(s.roundWinner)} venceu a rodada (+${s.lastPoints}). ${B('Próxima rodada','next',[],'btn sm')}`,true);
 else notice(my?(s.drawn!==null?'Você comprou uma carta jogável: jogue-a ou passe.':'<b>Sua vez:</b> jogue uma carta destacada ou compre.'):`Vez de <b>${name(s.turn)}</b> · sentido ${s.dir>0?'horário ↻':'anti-horário ↺'}`,my);
 const pend=S.unoWild;
 $('game').innerHTML=`${s.phase==='over'?`<div class="win">🏆 ${name(s.winner)} venceu o UNO<div style="margin-top:10px">${B('Nova partida','rematch',[],'btn big')}</div></div>`:''}<div class="felt">
 <div class="tablezone">${s.counts.map((n,i)=>`<div class="zone" style="${s.turn===i?'border-color:#d4b06a':''}"><h4><span class="dot" style="background:${COLORS[i%12]}"></span> ${name(i)}</h4><div>${n} carta${n===1?'':'s'} ${s.called[i]&&n<=2?'<span class="st valid">UNO!</span>':''}</div><div class="muted small">${s.scores[i]} pts</div>${s.catchable===i&&i!==me?B('Pegou sem UNO! +2','catch',[],'btn red sm'):''}</div>`).join('')}</div>
 <div class="row" style="justify-content:center;gap:24px;margin:10px 0"><div style="text-align:center"><div class="eyebrow">Monte (${s.deck})</div><button type="button" class="unoc back" data-a="draw" data-args="[]" ${my&&s.drawn===null?'':'disabled'} aria-label="Comprar carta"><span>UNO</span></button></div><div style="text-align:center"><div class="eyebrow">Mesa · cor ${UC[s.color]}</div>${uc(s.top)}<div><span class="dot" style="width:18px;height:18px;background:${{red:'#c53a3a',yellow:'#e2b42f',green:'#2a8a55',blue:'#2a62b8'}[s.color]}"></span></div></div></div>
 ${pend?`<div class="card" style="text-align:center"><b>Escolha a cor:</b><div class="row" style="justify-content:center;margin-top:8px">${Object.entries(UC).map(([k,l])=>`<button type="button" class="unoc ${k} mini" data-color="${k}" aria-label="${l}"><span></span></button>`).join('')}<button type="button" class="btn ghost sm" id="wCancel">Cancelar</button></div></div>`:''}
 <div class="zone" style="margin-top:12px"><h4>Sua mão · ${s.hand.length} cartas</h4><div class="hand" id="uHand">${s.hand.map(c=>uc(c,my?(ok.has(c.id)?'can':'dim'):'',`data-id="${c.id}" role="button" tabindex="0"`)).join('')}</div>
 <div class="row" style="justify-content:center;margin-top:10px">${my&&s.drawn!==null?B('Passar','pass',[],'btn ghost'):''}${s.phase==='play'?B('UNO!','uno',[],'btn red',s.hand.length>2||s.called[me]):''}</div></div>
 ${s.revealed&&s.phase!=='play'?`<div class="zone" style="margin-top:10px"><h4>Cartas restantes</h4>${s.revealed.map((h,i)=>`<div>${name(i)}: ${h.map(c=>uc(c,'mini')).join(' ')||'—'}</div>`).join('')}</div>`:''}
 <div class="log" style="margin-top:12px">${s.log.slice().reverse().map(l=>`<div>${esc(l).replace(/\b(red|yellow|green|blue)\b/g,m=>UC[m])}</div>`).join('')}</div></div>`;
 const playId=id=>{const c=s.hand.find(x=>x.id===id);if(!c||!my||!ok.has(id))return;if(c.c==='wild'){S.unoWild=id;M.render();}else act('play',id);};
 $('uHand').onclick=e=>{const el=e.target.closest('[data-id]');if(el)playId(Number(el.dataset.id));};$('uHand').onkeydown=e=>{if(e.key==='Enter'){const el=e.target.closest('[data-id]');if(el)playId(Number(el.dataset.id));}};
 document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{const id=S.unoWild;S.unoWild=null;act('play',id,b.dataset.color);});const wc=$('wCancel');if(wc)wc.onclick=()=>{S.unoWild=null;M.render();};
 if(pend&&!(my&&ok.has(pend)))S.unoWild=null;},leave(){S.unoWild=null;}});
/* ---------- DOMINÓ ---------- */
const PIP={0:[],1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[0,2],[2,0],[2,2]],5:[[0,0],[0,2],[1,1],[2,0],[2,2]],6:[[0,0],[1,0],[2,0],[0,2],[1,2],[2,2]]};
function half(n,ox,oy){return PIP[n].map(([r,c])=>`<circle cx="${ox+8+c*10}" cy="${oy+8+r*10}" r="3.2" fill="#1a1a1a"/>`).join('');}
function tile(a,b,vert,cls='',attr=''){const w=vert?36:72,h=vert?72:36;return `<span class="dmn ${cls}" ${attr}><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-label="${a}-${b}">${vert?half(a,0,0)+`<line x1="4" y1="36" x2="32" y2="36" stroke="#8a7a5a" stroke-width="1.5"/>`+half(b,0,36):half(a,0,0)+`<line x1="36" y1="4" x2="36" y2="32" stroke="#8a7a5a" stroke-width="1.5"/>`+half(b,36,0)}</svg></span>`;}
M.register('domino',{render(v,s){const me=v.you,my=s.turn===me&&s.phase==='play';const mv=new Map(s.moves.map(m=>[m.id,m.sides]));
 if(S.domSel&&!mv.has(S.domSel))S.domSel=null;
 if(s.phase==='over')notice(`<b>${name(s.winner)}</b> chegou a ${s.target} pontos!`,false);
 else if(s.phase==='end')notice(`${s.roundWinner===null?'Jogo trancado empatado.':name(s.roundWinner)+(s.blocked?' venceu o jogo trancado':' bateu')+` (+${s.lastPoints}).`} ${B('Próxima rodada','next',[],'btn sm')}`,true);
 else notice(my?(s.moves.length?(s.mustOpen?`<b>Sua vez:</b> abra com a ${s.mustOpen}.`:'<b>Sua vez:</b> toque numa peça destacada.'):(s.canDraw?'Sem peça: compre do monte.':'Sem peça: passe a vez.')):`Vez de <b>${name(s.turn)}</b>`,my);
 const sel=S.domSel,sides=sel?mv.get(sel):null;
 $('game').innerHTML=`${s.phase==='over'?`<div class="win">🏆 ${name(s.winner)} venceu o Dominó<div style="margin-top:10px">${B('Nova partida','rematch',[],'btn big')}</div></div>`:''}<div class="felt">
 <div class="tablezone">${s.counts.map((n,i)=>`<div class="zone" style="${s.turn===i?'border-color:#d4b06a':''}"><h4><span class="dot" style="background:${COLORS[i]}"></span> ${name(i)}</h4><div>${n} peça${n===1?'':'s'}</div><div class="muted small">${s.scores[i]} / ${s.target} pts</div></div>`).join('')}${s.drawable?`<div class="zone"><h4>Monte</h4>${s.stock} peças</div>`:''}</div>
 <div class="chain">${s.chain.length?s.chain.map(([a,b])=>tile(a,b,a===b)).join(''):'<span class="muted">Mesa vazia</span>'}</div>
 ${s.ends?`<p class="muted" style="text-align:center">Pontas: <b>${s.ends[0]}</b> e <b>${s.ends[1]}</b></p>`:''}
 ${sides&&sides.length>1?`<div class="endsel"><button type="button" class="btn" data-side="L">Ponta esquerda (${s.ends[0]})</button><button type="button" class="btn" data-side="R">Ponta direita (${s.ends[1]})</button></div>`:''}
 <div class="zone"><h4>Suas peças</h4><div class="hand" id="dHand">${s.hand.map(([a,b])=>{const id=a+'-'+b;return tile(a,b,true,my?(mv.has(id)?'can':'dim'):'',`data-id="${id}" role="button" tabindex="0" ${sel===id?'style="outline:3px solid #fff"':''}`);}).join('')}</div>
 <div class="row" style="justify-content:center;margin-top:10px">${s.canDraw?B('Comprar do monte','draw',[],'btn'):''}${s.canPass?B('Passar a vez','pass',[],'btn ghost'):''}</div></div>
 ${s.revealed&&s.phase!=='play'?`<div class="zone" style="margin-top:10px"><h4>Peças restantes</h4>${s.revealed.map((h,i)=>`<div>${name(i)}: ${h.map(([a,b])=>a+'|'+b).join('  ')||'—'}</div>`).join('')}</div>`:''}
 <div class="log" style="margin-top:12px">${s.log.slice().reverse().map(l=>`<div>${esc(l)}</div>`).join('')}</div></div>`;
 const choose=id=>{if(!my||!mv.has(id))return;const sd=mv.get(id);if(sd.length===1){S.domSel=null;act('play',id,sd[0]);}else{S.domSel=id;M.render();}};
 $('dHand').onclick=e=>{const el=e.target.closest('[data-id]');if(el)choose(el.dataset.id);};$('dHand').onkeydown=e=>{if(e.key==='Enter'){const el=e.target.closest('[data-id]');if(el)choose(el.dataset.id);}};
 document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{const id=S.domSel;S.domSel=null;act('play',id,b.dataset.side);});},leave(){S.domSel=null;}});
})();
