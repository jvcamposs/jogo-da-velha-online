/* Noite das Bruxas no celular (injetado pelo servidor; o bruxas.html original não é alterado):
   1) centraliza e escala o palco 960×720 para caber em qualquer tela, sem rolagem lateral;
   2) em celular em pé, mostra uma barra grande com LINHAS · APOSTA · GIRAR (os botões do palco ficam pequenos). */
(()=>{'use strict';const st=document.getElementById('stage'),wr=document.getElementById('wrap');if(!st||!wr)return;
const css=document.createElement('style');css.textContent='html,body{overflow:hidden;height:100%;overscroll-behavior:none}#wrap{display:block!important;overflow:hidden}#stage{position:absolute!important;left:50%!important;top:50%!important;transform-origin:center center!important;margin:0!important}'
 +'.bx-rot{position:fixed;left:0;right:0;bottom:78px;text-align:center;color:#cdbbe6;font:12px Arial,sans-serif;z-index:98;pointer-events:none;display:none}'
 +'.bx-bar{position:fixed;left:66px;right:10px;bottom:10px;display:none;gap:8px;z-index:99}.bx-bar button{flex:1;min-height:56px;border-radius:14px;border:2px solid #f2d47a;background:linear-gradient(#f6e4a8,#caa04a 60%,#8a5d16);color:#33200a;font:900 15px Arial,sans-serif;box-shadow:0 4px 0 #4a2c05;touch-action:manipulation}'
 +'.bx-bar button.go{flex:1.6;background:linear-gradient(#ff7a3d,#d12a0c 60%,#7a1004);color:#fff;border-color:#ffd35a;font-size:20px}.bx-bar button:active{transform:translateY(3px);box-shadow:none}.bx-bar small{display:block;font:700 10px Arial,sans-serif;opacity:.8}'
 +'body>div:first-child span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}';document.head.appendChild(css);
const hint=document.createElement('div');hint.className='bx-rot';hint.textContent='Dica: gire o celular para ver os rolos maiores';document.body.appendChild(hint);
const bar=document.createElement('div');bar.className='bx-bar';bar.innerHTML='<button type="button" data-t="bLines">LINHAS<small id="bxL"></small></button><button type="button" data-t="bBet">APOSTA<small id="bxB"></small></button><button type="button" class="go" data-t="bGo">GIRAR</button>';document.body.appendChild(bar);
bar.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=document.getElementById(b.dataset.t);if(t&&!t.disabled)t.click();});
function fit(){const vv=window.visualViewport,w=vv?vv.width:innerWidth,vh=vv?vv.height:innerHeight,portrait=w<vh&&w<700;const reserve=portrait?76:0;const h=vh-46-reserve;const s=Math.max(.2,Math.min(w/960,h/720));
 st.style.transform=`translate(-50%,-50%) scale(${s})`;st.style.top=`calc(50% - ${reserve/2}px + 23px)`;hint.style.display=portrait&&s<.5?'block':'none';bar.style.display=portrait?'flex':'none';
 const L=document.getElementById('sLines'),B=document.getElementById('sBet');if(L)document.getElementById('bxL').textContent=L.textContent;if(B)document.getElementById('bxB').textContent=B.textContent.replace(' / linha','');}
const later=()=>setTimeout(fit,0);addEventListener('resize',later);addEventListener('orientationchange',()=>setTimeout(fit,250));if(window.visualViewport)visualViewport.addEventListener('resize',later);
bar.addEventListener('click',()=>setTimeout(fit,50));fit();setTimeout(fit,300);setInterval(fit,1500);})();
