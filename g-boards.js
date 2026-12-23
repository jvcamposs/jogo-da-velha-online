(()=>{'use strict';
const M=window.MAISON,{$,esc,COLORS,S,B,notice}=M;const name=i=>M.name(i);const act=(...a)=>M.act(...a);
/* ---------- VELHA ---------- */
M.register('velha',{render(v,s){const me=v.you,my=s.phase==='play'&&s.turn===me;const mark=me?'O':'X';
 if(s.phase==='end')notice(`${s.draw?'Deu velha!':'<b>'+name(s.winner)+'</b> venceu a rodada!'} ${B('Próxima rodada','next',[],'btn sm')}`,true);else notice(my?`<b>Sua vez</b> (você é ${mark})`:`Vez de <b>${name(s.turn)}</b>`,my);
 const line=new Set(s.line||[]);
 $('game').innerHTML=`<div class="felt"><div class="tablezone"><div class="zone"><h4>${name(0)} · X</h4><div class="big">${s.scores[0]}</div></div><div class="zone"><h4>Empates</h4><div class="big">${s.draws}</div></div><div class="zone"><h4>${name(1)} · O</h4><div class="big">${s.scores[1]}</div></div></div>
 <div class="ttt">${s.board.map((c,i)=>`<button type="button" class="${c==='O'?'o':''} ${line.has(i)?'w':''}" ${my&&!c?`data-a="move" data-args="[${i}]"`:'disabled'} aria-label="Casa ${i+1}${c?' '+c:''}">${c}</button>`).join('')}</div><p class="muted" style="text-align:center">Rodada ${s.round}</p></div>`;}});
/* ---------- BATALHA NAVAL ---------- */
function shipParts(fleet){const m=new Map();fleet.forEach((sh,si)=>sh.cells.forEach((c,k)=>m.set(c,{si,h:sh.horizontal,pos:k===0?'bow':k===sh.size-1?'stern':'mid'})));return m;}
const part=p=>p?`<span class="sp ${p.h?'h':'v'} ${p.pos}"></span>`:'';
M.register('naval',{render(v,s){const my=s.phase==='play'&&s.turn===s.you;
 if(s.phase==='end')notice(`${s.winner===s.you?'<b>Vitória!</b> Você afundou a frota inimiga.':'<b>'+name(s.winner)+'</b> afundou sua frota.'} ${B('Próxima rodada','next',[],'btn sm')}`,true);
 else notice(my?'<b>Sua vez:</b> escolha uma casa no radar inimigo.':`Vez de <b>${name(s.turn)}</b>${s.last?` · último disparo: ${s.last.hit?(s.last.sunk?'afundou '+esc(s.last.sunk):'acertou'):'água'}`:''}`,my);
 const out=new Map(s.outgoing.map(x=>[x.cell,x])),inc=new Map(s.incoming.map(x=>[x.cell,x]));const mineP=shipParts(s.mine),sunkP=shipParts(s.sunk),revP=s.revealed?shipParts(s.revealed):new Map();const lastMine=s.last&&s.last.by===s.you?s.last.cell:-1,lastTheirs=s.last&&s.last.by!==s.you?s.last.cell:-1;
 const radar=Array.from({length:100},(_,i)=>{const sh=out.get(i);const p=sunkP.get(i)||revP.get(i);return `<button type="button" class="${sh?(sh.hit?'hit':'miss'):''} ${sunkP.has(i)?'sunk':''} ${i===lastMine?'last':''}" ${my&&!sh?`data-a="shoot" data-args="[${i}]"`:'disabled'} aria-label="${'ABCDEFGHIJ'[Math.floor(i/10)]}${i%10+1}">${part(p)}<span class="mk">${sh?(sh.hit?'✹':'•'):''}</span></button>`;}).join('');
 const own=Array.from({length:100},(_,i)=>{const h=inc.get(i);return `<div class="cl ${h?(h.hit?'hit':'miss'):''} ${i===lastTheirs?'last':''}">${part(mineP.get(i))}<span class="mk">${h?(h.hit?'✹':'•'):''}</span></div>`;}).join('');
 $('game').innerHTML=`<div class="grid2" style="margin-top:0"><div class="felt" style="background:#0a2636"><h3 style="margin:0 0 8px;font:400 20px Georgia,serif;text-align:center">Radar inimigo · ${s.remaining} navio(s) restante(s)</h3><div class="sea">${radar}</div></div>
 <div class="felt" style="background:#0a2636"><h3 style="margin:0 0 8px;font:400 20px Georgia,serif;text-align:center">Sua frota · ${s.myRemaining} navio(s) de pé</h3><div class="sea">${own}</div>${s.canShuffle?`<div style="text-align:center;margin-top:10px">${B('Reposicionar frota','shuffle',[],'btn ghost sm')}</div>`:''}</div></div>
 <div class="card" style="margin-top:12px"><b>Placar:</b> ${name(0)} ${s.scores[0]} × ${s.scores[1]} ${name(1)} · rodada ${s.round}<div class="muted small">Frota: ${s.fleetNames.map(esc).join(', ')}. Navios afundados: ${s.sunk.map(x=>esc(x.name)).join(', ')||'nenhum'}.</div></div>`;}});
/* ---------- XADREZ ---------- */
const GL={K:'♚',Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟'};
M.register('xadrez',{render(v,s){const me=s.side,my=s.phase==='play'&&s.turn===me;const flip=me===1;
 if(S.chSel!=null&&!s.legal.some(m=>m.from===S.chSel))S.chSel=null;
 const r=s.result;if(s.phase==='end')notice(`${r.winner==='draw'?'Empate':'<b>'+(r.winner===me?'Você venceu':name(s.seats[r.winner])+' venceu')+'</b>'} · ${esc(r.reason)} ${B('Nova partida (troca de cores)','rematch',[],'btn sm')}`,true);
 else if(s.drawOffer!==null&&s.drawOffer!==s.you)notice(`${name(s.drawOffer)} propõe empate. ${B('Aceitar','draw',[],'btn sm')} ${B('Recusar','declinedraw',[],'btn ghost sm')}`,true);
 else notice(my?`<b>Sua vez</b> (${me===0?'brancas':'pretas'})${s.check>=0?' · <b style="color:#ff9b8f">XEQUE!</b>':''}`:`Vez de <b>${name(s.seats[s.turn])}</b>${s.check>=0?' · xeque':''}`,my);
 const targets=new Map();if(S.chSel!=null)s.legal.filter(m=>m.from===S.chSel).forEach(m=>targets.set(m.to,m));const from=new Set(s.legal.map(m=>m.from));
 const order=Array.from({length:64},(_,i)=>flip?63-i:i);
 const sqs=order.map(i=>{const ch=s.board[i],r=i>>3,c=i&7;const cls=[(r+c)%2?'dk':'lt',S.chSel===i?'sel':'',targets.has(i)?'mv'+(ch?' cp':''):'',s.last&&(s.last.from===i||s.last.to===i)?'lm':'',s.check===i?'chk':''].join(' ');return `<button type="button" class="${cls}" data-sq="${i}" aria-label="${'abcdefgh'[c]}${8-r}">${ch?`<span class="${ch===ch.toUpperCase()?'pwh':'pb'}">${GL[ch.toUpperCase()]}</span>`:''}</button>`;}).join('');
 const capt=sd=>s.captured[sd].map(ch=>GL[ch.toUpperCase()]).join('');
 $('game').innerHTML=`<div class="split"><div class="felt" style="padding:12px"><div class="sq8" id="chB">${sqs}</div>${S.promo?`<div class="row" style="justify-content:center;margin-top:10px"><b>Promover para:</b>${['q','r','b','n'].map(p=>`<button type="button" class="btn sm" data-promo="${p}">${GL[p.toUpperCase()]}</button>`).join('')}</div>`:''}</div>
 <div class="card"><div><span class="dot" style="background:#fff"></span> Brancas: ${name(s.seats[0])}</div><div><span class="dot" style="background:#111"></span> Pretas: ${name(s.seats[1])}</div><p class="muted small">Placar: ${name(0)} ${s.scores[0]} · ${name(1)} ${s.scores[1]} · empates ${s.scores[2]}</p><div>Capturas das brancas: ${capt(0)||'—'}</div><div>Capturas das pretas: ${capt(1)||'—'}</div>
 <div class="log" style="margin:10px 0">${s.moves.map((m,i)=>`<div>${i+1}. ${esc(m)}</div>`).reverse().join('')||'<div>—</div>'}</div>${s.phase==='play'?`<div class="row">${B('Propor empate','draw',[],'btn ghost sm',s.drawOffer===s.you)}${B('Desistir','resign',[],'btn red sm')}</div>`:''}</div></div>`;
 $('chB').onclick=e=>{const b=e.target.closest('[data-sq]');if(!b||!my)return;const i=Number(b.dataset.sq);if(targets.has(i)){const m=targets.get(i);if(m.promo){S.promo={from:S.chSel,to:i};M.render();return;}S.chSel=null;act('move',m.from,m.to);return;}S.chSel=from.has(i)?i:null;S.promo=null;M.render();};
 document.querySelectorAll('[data-promo]').forEach(b=>b.onclick=()=>{const p=S.promo;S.promo=null;S.chSel=null;act('move',p.from,p.to,b.dataset.promo);});},leave(){S.chSel=null;S.promo=null;}});
/* ---------- DAMAS ---------- */
M.register('dama',{render(v,s){const me=s.side,my=s.phase==='play'&&s.turn===me;const flip=me===1;
 const path=S.dmPath||[];if(S.dmFrom!=null&&!s.legal.some(m=>m.from===S.dmFrom)){S.dmFrom=null;S.dmPath=[];}
 const r=s.result;if(s.phase==='end')notice(`${r.winner==='draw'?'Empate':'<b>'+(r.winner===me?'Você venceu':name(s.seats[r.winner])+' venceu')+'</b>'} · ${esc(r.reason)} ${B('Nova partida (troca de lados)','rematch',[],'btn sm')}`,true);
 else if(s.drawOffer!==null&&s.drawOffer!==s.you)notice(`${name(s.drawOffer)} propõe empate. ${B('Aceitar','draw',[],'btn sm')} ${B('Recusar','declinedraw',[],'btn ghost sm')}`,true);
 else notice(my?`<b>Sua vez</b> (${me===0?'claras':'escuras'})${s.mustCapture?' · <b>captura obrigatória pela maioria</b>':''}`:`Vez de <b>${name(s.seats[s.turn])}</b>`,my);
 const cand=s.legal.filter(m=>m.from===S.dmFrom&&path.every((p,i)=>m.path[i]===p));const next=new Set(cand.map(m=>m.path[path.length]).filter(x=>x!=null));const from=new Set(s.legal.map(m=>m.from));
 const order=Array.from({length:64},(_,i)=>flip?63-i:i);
 const sqs=order.map(i=>{const ch=s.board[i],rr=i>>3,c=i&7;const cls=[(rr+c)%2?'dk':'lt',S.dmFrom===i?'sel':'',next.has(i)?'mv':'',path.includes(i)?'sel':'',s.last&&(s.last.from===i||s.last.to===i)?'lm':'',my&&S.dmFrom==null&&from.has(i)?'lm':''].join(' ');return `<button type="button" class="${cls}" data-sq="${i}" aria-label="${'abcdefgh'[c]}${8-rr}">${ch?`<span class="chkr ${ch.toLowerCase()==='w'?'w':'b'}">${ch==='W'||ch==='B'?'♛':''}</span>`:''}</button>`;}).join('');
 $('game').innerHTML=`<div class="split"><div class="felt" style="padding:12px"><div class="sq8" id="dmB">${sqs}</div></div><div class="card"><div><span class="dot" style="background:#eee"></span> Claras: ${name(s.seats[0])} · ${s.counts[0]} peças</div><div><span class="dot" style="background:#222"></span> Escuras: ${name(s.seats[1])} · ${s.counts[1]} peças</div><p class="muted small">Placar: ${name(0)} ${s.scores[0]} · ${name(1)} ${s.scores[1]} · empates ${s.scores[2]}</p><p class="muted small">Toque na peça e depois em cada casa de destino (em capturas múltiplas, toque casa a casa).</p><div class="log" style="margin:10px 0">${s.moves.map((m,i)=>`<div>${i+1}. ${esc(m)}</div>`).reverse().join('')||'<div>—</div>'}</div>${s.phase==='play'?`<div class="row">${B('Propor empate','draw',[],'btn ghost sm',s.drawOffer===s.you)}${B('Desistir','resign',[],'btn red sm')}</div>`:''}</div></div>`;
 $('dmB').onclick=e=>{const b=e.target.closest('[data-sq]');if(!b||!my)return;const i=Number(b.dataset.sq);
  if(S.dmFrom!=null&&next.has(i)){const np=[...path,i];const done=cand.filter(m=>m.path.length===np.length&&m.path.every((p,k)=>p===np[k]));const more=cand.some(m=>m.path.length>np.length&&m.path[path.length]===i);if(done.length&&!more){const f=S.dmFrom;S.dmFrom=null;S.dmPath=[];act('move',f,np);return;}S.dmPath=np;M.render();return;}
  S.dmFrom=from.has(i)?i:null;S.dmPath=[];M.render();};},leave(){S.dmFrom=null;S.dmPath=[];}});
})();
