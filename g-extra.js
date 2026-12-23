(()=>{'use strict';
const M=window.MAISON,{$,esc,COLORS,S,B,notice}=M;const name=i=>M.name(i);const act=(...a)=>M.act(...a);
/* ---------- DETETIVE ---------- */
M.register('detetive',{render(v,s){const me=v.you,my=s.phase==='turn'&&s.turn===me;const L={S:s.SUSP,W:s.WEAP,R:s.ROOMS};const cn=id=>esc(L[id[0]][Number(id.slice(1))]);
 const mine=new Set(s.hand),pub=new Set(s.shown),seen=new Map(s.seen.map(x=>[x.card,x.by]));S.dtN=S.dtN||{};
 const refuting=s.phase==='refute'&&s.pending&&s.pending.resp===me;
 if(s.phase==='over')notice(`<b>${name(s.winner)}</b> resolveu o caso: ${cn(s.envelope.S)}, com ${cn(s.envelope.W)}, em ${cn(s.envelope.R)}.`,false);
 else if(refuting)notice(`<b>Refute a sugestão</b> de ${name(s.pending.by)}: escolha qual carta mostrar.`,true);
 else if(s.phase==='refute')notice(`${name(s.pending.resp)} está escolhendo uma carta para mostrar a ${name(s.pending.by)}.`,false);
 else notice(my?`<b>Sua vez</b> · você está em <b>${esc(s.ROOMS[s.room[me]])}</b>. ${s.moved?'':'Mova-se (opcional), '}${s.suggested?'':'faça uma sugestão, '}acuse ou encerre o turno.`:`Vez de <b>${name(s.turn)}</b>${s.eliminated[me]?' · você foi eliminado, mas ainda refuta':''}`,my);
 const list=(k,title)=>`<div class="listbox"><h4>${title}</h4>${L[k].map((n,i)=>{const id=k+i,known=mine.has(id)||pub.has(id)||seen.has(id);const tag=mine.has(id)?'sua carta':pub.has(id)?'pública':seen.has(id)?'mostrada por '+name(seen.get(id)):'';return `<label class="${known?'kn':''} ${mine.has(id)?'mine':''}"><input type="checkbox" data-note="${id}" ${known||S.dtN[id]?'checked':''} ${known?'disabled':''}> ${esc(n)} ${tag?`<span class="muted small">(${tag})</span>`:''}</label>`;}).join('')}</div>`;
 const opt=(k,sel)=>L[k].map((n,i)=>`<option value="${i}" ${String(sel)===String(i)?'selected':''}>${esc(n)}</option>`).join('');S.draft.dt=S.draft.dt||{s:0,w:0,as:0,aw:0,ar:0,mv:0};const d=S.draft.dt;
 $('game').innerHTML=`${s.phase==='over'?`<div class="win">🔎 ${name(s.winner)} resolveu o caso<div style="margin-top:10px">${B('Novo caso','rematch',[],'btn big')}</div></div>`:''}
 <div class="felt"><div class="tablezone">${Array.from({length:s.n},(_,i)=>`<div class="zone" style="${s.turn===i?'border-color:#d4b06a':''}"><h4><span class="dot" style="background:${COLORS[i]}"></span> ${name(i)}</h4><div class="small">${esc(s.ROOMS[s.room[i]])}</div><div class="muted small">${s.counts[i]} cartas${s.eliminated[i]?' · eliminado':''}</div></div>`).join('')}</div>
 ${refuting?`<div class="card" style="text-align:center;margin-bottom:12px"><b>Mostrar a ${name(s.pending.by)}:</b><div class="row" style="justify-content:center;margin-top:8px">${s.pending.matches.map(c=>B(cn(c),'show',[c],'btn')).join('')}</div></div>`:''}
 ${s.pending&&!refuting?`<p class="muted" style="text-align:center">Sugestão: ${cn(s.pending.sus)}, ${cn(s.pending.weap)}, ${cn(s.pending.room)}</p>`:''}
 ${my?`<div class="card" style="margin-bottom:12px"><div class="row end">${s.moved||s.suggested?'':`<label class="field">Ir para<select id="dMv">${opt('R',d.mv)}</select></label><button type="button" class="btn ghost" id="dMvB">Mover</button>`}
 ${s.suggested?'':`<label class="field">Suspeito<select id="dS">${opt('S',d.s)}</select></label><label class="field">Arma<select id="dW">${opt('W',d.w)}</select></label><button type="button" class="btn" id="dSg">Sugerir em ${esc(s.ROOMS[s.room[me]])}</button>`}</div>
 <div class="row end" style="margin-top:10px"><label class="field">Acusar<select id="aS">${opt('S',d.as)}</select></label><label class="field">com<select id="aW">${opt('W',d.aw)}</select></label><label class="field">em<select id="aR">${opt('R',d.ar)}</select></label><button type="button" class="btn red" id="dAc">Acusação final</button>${B('Encerrar turno','end',[],'btn ghost')}</div><p class="muted small">Acusação errada elimina você (você continua refutando).</p></div>`:''}
 <div class="dt">${list('S','Suspeitos')}${list('W','Armas')}${list('R','Cômodos')}</div>
 <div class="grid2"><div class="log">${s.log.slice().reverse().map(l=>`<div>${esc(l).replace(/Jogador (\d+)/g,(_,n)=>name(Number(n)-1))}</div>`).join('')}</div><div class="log">${s.history.slice().reverse().map(h=>`<div>${name(h.by)}: ${cn(h.sus)}, ${cn(h.weap)}, ${cn(h.room)} → ${h.by2===null?'ninguém refutou':'refutado por '+name(h.by2)}</div>`).join('')||'<div>Sem sugestões ainda</div>'}</div></div></div>`;
 document.querySelectorAll('[data-note]').forEach(c=>c.onchange=()=>{S.dtN[c.dataset.note]=c.checked;});
 const bind=(id,k)=>{const e=$(id);if(e)e.onchange=()=>d[k]=e.value;};bind('dMv','mv');bind('dS','s');bind('dW','w');bind('aS','as');bind('aW','aw');bind('aR','ar');
 const mb=$('dMvB');if(mb)mb.onclick=()=>act('move',Number($('dMv').value));const sg=$('dSg');if(sg)sg.onclick=()=>act('suggest',Number($('dS').value),Number($('dW').value));
 const ac=$('dAc');if(ac)ac.onclick=()=>{if(confirm('Confirmar acusação final? Se errar, você será eliminado.'))act('accuse',Number($('aS').value),Number($('aW').value),Number($('aR').value));};},leave(){S.dtN={};}});
/* ---------- DESENHE E ADIVINHE ---------- */
const DW=900,DH=600;
function dz(){return S.dz||(S.dz={epoch:-1,ops:[],pending:[],color:'#111111',width:6,draw:null});}
function replay(cv){const z=dz(),g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,DW,DH);let strokes=[];for(const o of z.ops){if(o.k==='clear')strokes=[];else if(o.k==='undo')strokes.pop();else strokes.push(o);}const ids=new Set(strokes.map(o=>o.id));for(const o of [...strokes,...z.pending.filter(p=>!z.ops.some(x=>x.id===p.id)),...(z.draw?[z.draw]:[])])line(g,o);void ids;}
function line(g,o){if(!o.pts.length)return;g.strokeStyle=o.c;g.lineWidth=o.w*.9;g.lineCap='round';g.lineJoin='round';g.beginPath();o.pts.forEach(([x,y],i)=>{const X=x*DW/1000,Y=y*DH/1000;i?g.lineTo(X,Y):g.moveTo(X,Y);});if(o.pts.length===1)g.lineTo(o.pts[0][0]*DW/1000+.1,o.pts[0][1]*DH/1000);g.stroke();}
function dzTick(){const v=S.v;if(!v||v.game!=='desenho'||!v.ready)return;const s=v.state;const el=$('dzT');if(!el)return;if(S.dzEnd==null)return;const t=Math.max(0,Math.ceil((S.dzEnd-Date.now())/1000));el.textContent=s.phase==='over'?'':t+'s';}
M.register('desenho',{params(){const z=dz();return {epoch:z.epoch,since:z.ops.length};},tick:dzTick,render(v,s){const me=v.you,isD=s.drawer===me;const z=dz();
 if(s.epoch!==z.epoch||s.since===0){z.epoch=s.epoch;z.ops=s.ops.slice();if(s.since===0)z.pending=z.pending.filter(p=>s.epoch===z.epoch&&!z.ops.some(x=>x.id===p.id));}else if(s.since===z.ops.length)z.ops.push(...s.ops);else{z.ops=[];z.epoch=-1;}
 z.pending=z.pending.filter(p=>!z.ops.some(x=>x.id===p.id));
 S.dzEnd=Date.now()+s.timeLeft;
 const key=[s.epoch,s.phase,isD,s.guessed[me],s.mask,s.chat.length,s.close,s.scores.join()].join('|');
 if(s.phase==='over')notice(`<b>${name(s.winner)}</b> venceu com ${s.scores[s.winner]} pontos!`,false);
 else if(s.phase==='choose')notice(isD?'<b>Escolha a palavra</b> que vai desenhar.':`${name(s.drawer)} está escolhendo a palavra…`,isD);
 else if(s.phase==='draw')notice(isD?`<b>Desenhe:</b> ${esc(s.word)}`:(s.guessed[me]?'Você acertou! Aguarde os demais.':`Adivinhe o desenho de ${name(s.drawer)}`),isD||!s.guessed[me]);
 else notice(`A palavra era <b>${esc(s.word)}</b>.`,false);
 if(S.dzKey!==key){S.dzKey=key;const keepGuess=$('dzG')?$('dzG').value:'';
  $('game').innerHTML=`${s.phase==='over'?`<div class="win">🏆 ${name(s.winner)} venceu<div style="margin-top:10px">${B('Nova partida','rematch',[],'btn big')}</div></div>`:''}<div class="split"><div class="felt" style="padding:12px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="eyebrow">Turno ${s.turnNo}/${s.turns} · ${name(s.drawer)} desenha</div><div class="big" id="dzT"></div></div>
  ${s.phase==='choose'&&isD?`<div class="row" style="justify-content:center;margin:30px 0">${s.choices.map((w,i)=>B(esc(w),'pick',[i],'btn big')).join('')}</div>`:''}
  ${s.phase==='draw'&&!isD?`<div class="letter" style="font-size:34px;letter-spacing:.12em">${esc(s.mask||'')}</div>`:''}${s.phase==='reveal'||s.phase==='over'?`<div class="letter" style="font-size:40px">${esc(s.word||'')}</div>`:''}
  <canvas id="dzC" class="dz" width="${DW}" height="${DH}" aria-label="Área de desenho"></canvas>
  ${isD&&s.phase==='draw'?`<div class="row" style="margin-top:8px;justify-content:space-between"><div class="pal">${s.colors.map(c=>`<button type="button" data-col="${c}" class="${z.color===c?'on':''}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div><div class="row"><label class="field">Espessura<input id="dzW" type="range" min="2" max="30" value="${z.width}"></label>${B('Desfazer','undo',[],'btn ghost sm')}${B('Limpar','clear',[],'btn ghost sm')}</div></div>`:''}</div>
  <div class="card"><h3 style="margin:0 0 6px;font:400 20px Georgia,serif">Placar</h3>${s.scores.map((p,i)=>`<div><span class="dot" style="background:${COLORS[i%12]}"></span> ${name(i)} · <b>${p}</b>${s.guessed[i]?' ✓':''}${i===s.drawer?' ✐':''}${s.gain[i]?` <span class="muted small">+${s.gain[i]}</span>`:''}</div>`).join('')}
  <div class="chatbox" id="dzChat" style="margin-top:10px">${s.chat.map(c=>c.ok?`<div class="ok">${name(c.p)} acertou!</div>`:`<div><b>${name(c.p)}:</b> ${esc(c.text)}</div>`).join('')}</div>
  ${s.phase==='draw'&&!isD&&!s.guessed[me]?`<form id="dzF" class="row" style="margin-top:8px"><input id="dzG" maxlength="60" autocomplete="off" placeholder="Seu palpite" style="flex:1" value="${esc(keepGuess)}"><button class="btn sm" type="submit">Enviar</button></form>${s.close?'<div class="st pending">Quase lá!</div>':''}`:''}</div></div>`;
  const ch=$('dzChat');ch.scrollTop=ch.scrollHeight;const f=$('dzF');if(f)f.onsubmit=e=>{e.preventDefault();const g=$('dzG'),t=g.value.trim();if(!t)return;g.value='';act('guess',t);};
  document.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>{z.color=b.dataset.col;document.querySelectorAll('[data-col]').forEach(x=>x.classList.toggle('on',x===b));});const w=$('dzW');if(w)w.oninput=()=>z.width=Number(w.value);
  const cv=$('dzC');if(isD&&s.phase==='draw'){const pos=e=>{const r=cv.getBoundingClientRect();return [Math.max(0,Math.min(1000,Math.round((e.clientX-r.left)/r.width*1000))),Math.max(0,Math.min(1000,Math.round((e.clientY-r.top)/r.height*1000)))];};
   cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);z.draw={k:'pt',id:Math.random().toString(36).slice(2,10),c:z.color,w:z.width,pts:[pos(e)]};replay(cv);};
   cv.onpointermove=e=>{if(!z.draw)return;const p=pos(e),l=z.draw.pts.at(-1);if(Math.abs(p[0]-l[0])+Math.abs(p[1]-l[1])<4)return;z.draw.pts.push(p);if(z.draw.pts.length>=290){const d=z.draw;finish(d);z.draw={...d,id:Math.random().toString(36).slice(2,10),pts:[p]};}replay(cv);};
   const finish=d=>{z.pending.push(d);M.api('action',{code:S.code,token:S.token,action:'stroke',args:[d.id,d.c,d.w,d.pts]}).catch(err=>{M.toast(err.message);z.pending=z.pending.filter(x=>x!==d);replay(cv);});};
   cv.onpointerup=cv.onpointercancel=()=>{if(!z.draw)return;const d=z.draw;z.draw=null;finish(d);replay(cv);};}}
 const cv=$('dzC');if(cv)replay(cv);dzTick();},leave(){S.dz=null;S.dzKey=null;}});
setInterval(dzTick,500);
})();
