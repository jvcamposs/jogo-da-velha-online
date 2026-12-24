(()=>{'use strict';
// MAISON+: Forca online, sons nas mesas, avanço automático visível, etiquetas do lobby
const M=window.MAISON,{$,esc,COLORS,S,notice,B}=M;const name=i=>M.name(i);const act=(...a)=>M.act(...a);const KT=()=>window.MaisonKit;
const tone=(...a)=>KT()&&KT().tone(...a),seq=(...a)=>KT()&&KT().seq(...a),noise=(...a)=>KT()&&KT().noise(...a);
/* ---------- FORCA ONLINE ---------- */
const norm=c=>c.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const PARTS=['<circle cx="150" cy="70" r="18"/>','<line x1="150" y1="88" x2="150" y2="150"/>','<line x1="150" y1="104" x2="126" y2="132"/>','<line x1="150" y1="104" x2="174" y2="132"/>','<line x1="150" y1="150" x2="130" y2="192"/>','<line x1="150" y1="150" x2="170" y2="192"/>'];
function fzTick(){const el=$('fzT');if(!el||S.fzEnd==null)return;const r=Math.max(0,Math.ceil((S.fzEnd-Date.now())/1000));el.textContent=r+'s';el.style.color=r<=5?'#ff9b8f':'';}
setInterval(fzTick,400);
M.register('forca',{tick:fzTick,render(v,s){const me=v.you,my=s.turn===me&&s.phase==='play';const hits=new Set(s.hits);
 S.fzEnd=s.phase==='play'&&s.remaining!=null?Date.now()+s.remaining:s.next!=null?Date.now()+s.next:null;
 if(s.phase==='over')notice(`<b>${name(s.winner)}</b> venceu a Forca com ${s.scores[s.winner]} pontos!`,false);
 else if(s.phase==='end')notice(`${s.solvedBy!==null?`<b>${name(s.solvedBy)}</b> completou a palavra!`:'Enforcado!'} A palavra era <b>${esc(s.word)}</b>. Próxima rodada em <b id="fzT"></b>.`,false);
 else notice(my?`<b>Sua vez!</b> Escolha uma letra ou chute a palavra · <b id="fzT"></b>`:`Vez de <b>${name(s.turn)}</b> · <span id="fzT"></span>`,my);
 const key=JSON.stringify([s.round,s.phase,s.guessed.length,s.turn,s.wrong,s.scores]);if(S.fzKey===key)return fzTick();
 const prev=S.fzPrev;if(prev&&prev.round===s.round&&s.guessed.length>prev.g){const l=s.guessed[s.guessed.length-1];if(hits.has(l))seq([784,1175],.07,'triangle',.12);else tone(180,.25,'sawtooth',.1,120);}if(prev&&prev.turn!==s.turn&&my)tone(988,.1,'triangle',.1);S.fzPrev={round:s.round,g:s.guessed.length,turn:s.turn};
 S.fzKey=key;const keep=$('fzS')?$('fzS').value:'';
 $('game').innerHTML=`${s.phase==='over'?`<div class="win">🏆 ${name(s.winner)} venceu a Forca<div style="margin-top:10px">${B('Nova partida','rematch',[],'btn big')}</div></div>`:''}
 <style>.fz{display:grid;grid-template-columns:220px 1fr;gap:16px;align-items:center}.fz svg{width:100%;max-width:220px}.fz svg .p{stroke:#f4ecdc;stroke-width:5;stroke-linecap:round;fill:none}.fzw{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin:8px 0}.fzw span{width:clamp(24px,5vw,40px);height:clamp(36px,7vw,52px);border-bottom:3px solid #d4b06a;display:grid;place-items:center;font:700 clamp(20px,4vw,32px) Georgia,serif}.fzw span.sp{border:0;width:12px}
 .fzk{display:grid;grid-template-columns:repeat(13,1fr);gap:5px;margin-top:12px}.fzk button{height:42px;border-radius:9px;border:1px solid #58806f;background:#0e2a20;color:#f4ecdc;font:700 17px Georgia,serif;padding:0}.fzk button.ok{background:#1f5a3a;border-color:#4fae78}.fzk button.no{background:#4a1f1b;border-color:#c4473b}.fzk button:disabled{cursor:default;opacity:.85}
 .fzs{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.fzs div{padding:6px 10px;border-radius:10px;background:#0b2a1f88;border:1px solid #ffffff14}.fzs .on{border-color:#d4b06a}@media (max-width:860px){.fz{grid-template-columns:1fr}.fz svg{max-width:150px;margin:0 auto;display:block}.fzk{grid-template-columns:repeat(7,1fr)}}</style>
 <div class="felt"><div class="row" style="justify-content:space-between"><div class="eyebrow">Rodada ${s.round}/${s.rounds} · ${esc(s.cat)}</div><div>${'♥'.repeat(Math.max(0,s.max-s.wrong))}${'♡'.repeat(Math.min(s.max,s.wrong))}</div></div>
 <div class="fz"><svg viewBox="0 0 220 230" aria-label="Forca"><rect x="20" y="212" width="160" height="10" fill="#3b2414"/><rect x="44" y="20" width="10" height="194" fill="#6a4428"/><rect x="44" y="20" width="116" height="8" fill="#6a4428"/><line x1="150" y1="28" x2="150" y2="52" stroke="#c9a26a" stroke-width="3"/><g class="p">${PARTS.slice(0,s.wrong).join('')}</g></svg>
 <div><div class="fzw">${s.mask.map(c=>c===' '?'<span class="sp"></span>':`<span>${esc(c)}</span>`).join('')}</div>
 ${my?`<form id="fzF" class="row" style="justify-content:center"><input id="fzS" maxlength="24" autocomplete="off" placeholder="Chutar a palavra (erro = −2 vidas)" value="${esc(keep)}" style="flex:1;max-width:320px"><button class="btn sm" type="submit">Chutar</button></form>`:''}</div></div>
 <div class="fzk">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l=>{const used=s.guessed.includes(l);return `<button type="button" class="${used?(hits.has(l)?'ok':'no'):''}" ${used||!my?'disabled':''} data-fl="${l}">${l}</button>`;}).join('')}</div>
 <div class="fzs">${s.scores.map((p,i)=>`<div class="${s.turn===i?'on':''}"><span class="dot" style="background:${COLORS[i%12]}"></span> ${name(i)} · <b>${p}</b>${s.gain[i]?` <span class="muted small">+${s.gain[i]}</span>`:''}</div>`).join('')}</div>
 <div class="log" style="margin-top:10px">${s.log.slice().reverse().map(l=>`<div>${esc(l)}</div>`).join('')}</div></div>`;
 document.querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>act('letter',b.dataset.fl));const f=$('fzF');if(f)f.onsubmit=e=>{e.preventDefault();const w=$('fzS').value.trim();if(!w)return;$('fzS').value='';act('solve',w);};
 if(my&&!S.fzKeyBound){S.fzKeyBound=true;}fzTick();},leave(){S.fzKey=null;S.fzPrev=null;}});
addEventListener('keydown',e=>{const v=S.v;if(!v||v.game!=='forca'||!v.state||v.state.turn!==v.you||v.state.phase!=='play')return;if(e.target&&e.target.tagName==='INPUT')return;const l=norm(e.key.toUpperCase());if(/^[A-Z]$/.test(l)&&!v.state.guessed.includes(l))act('letter',l);});
/* ---------- sons e avanço automático em todas as mesas ---------- */
const snd={you:()=>{tone(880,.08,'triangle',.11);tone(1320,.12,'triangle',.09,null,.08);},move:()=>{noise(.04,.12,2600,1.5);tone(420,.04,'triangle',.04);},win:()=>seq([523,659,784,1047,1319],.12,'triangle',.15)};
for(const [id,G] of Object.entries(M.games)){if(id==='sinuca'||id==='forca')continue;const orig=G.render;G.render=function(v,s){const r=orig.apply(this,arguments);try{
 const st=S.sndState||(S.sndState={});if(st.code!==v.code){S.sndState={code:v.code,ver:v.version,turn:v.turn,over:false};}else if(v.version!==st.ver){const over=!!(s&&(s.winner!=null&&s.winner!==undefined&&s.phase!=='bet'||s.phase==='over'||s.result&&s.result.winner!=null));
  if(over&&!st.over)snd.win();else if(v.turn===v.you&&st.turn!==v.you)snd.you();else snd.move();st.ver=v.version;st.turn=v.turn;st.over=over;}
 if(s&&s.autoNext!=null){const b=document.querySelector('#notice [data-a="next"]');if(b){const end=Date.now()+s.autoNext;b.dataset.end=end;b.textContent=b.textContent.replace(/\s*\(.*\)$/,'')+` (auto em ${Math.ceil(s.autoNext/1000)}s)`;}}}catch(e){}return r;};}
setInterval(()=>{const b=document.querySelector('#notice [data-a="next"][data-end]');if(b){const r=Math.max(0,Math.ceil((b.dataset.end-Date.now())/1000));b.textContent=b.textContent.replace(/\(auto em \d+s\)/,`(auto em ${r}s)`);}},500);
/* ---------- etiquetas dos cards de páginas próprias ---------- */
const fixTags=()=>{document.querySelectorAll('#games .game.solo').forEach(card=>{const a=card.querySelector('a[href]');if(!a)return;const m=(S.meta||[]).find(x=>x.href===a.getAttribute('href'));const t=card.querySelector('.tag');if(m&&t&&m.tag&&!t.dataset.fx){t.dataset.fx=1;t.textContent=m.cat+' · '+m.tag;}});};
new MutationObserver(fixTags).observe($('games'),{childList:true});
})();
