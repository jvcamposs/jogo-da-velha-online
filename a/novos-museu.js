(() => {
'use strict';
// MAISON · Fuga do Museu (cliente): salão isométrico azul/dourado, vitrines,
// lasers vermelhos, cone de visão do guarda, HUD igual à referência.
// Regras no servidor; aqui input (WASD/setas, Shift correr, C agachar,
// E roubar) + joystick e botões touch, com interpolação entre estados.

const COLORS = ['#35c4ff', '#b45cff', '#ffb02e', '#3ddc84'];
let S = null, ctxRef = null, keys = {}, joy = { x: 0, y: 0, on: false };
let btn = { run: false, crouch: false, interact: false };
let disp = new Map(); // posições interpoladas id-> {x,y}
let lastSent = '';

let CAM = { tw: 30, cx: 0, cy: 0 }, U = 1; // câmera + escala dos sprites
function iso(x, y) {
  const th = CAM.tw * 0.52;
  return [CAM.cx + (x - y - 4.5) * CAM.tw, CAM.cy + (x + y) * th * 0.62];
}
function setupCam(W, H, s) {
  // diamante do salão: largura 43*tw, altura ~13,9*tw
  const fitTw = (W - 10) / 43;
  let tw = fitTw;
  if (H > W * 0.9) tw = Math.min(34, Math.max(fitTw, H * 0.78 / 13.86)); // retrato: zoom + segue
  CAM.tw = tw; U = Math.max(0.55, Math.min(1.1, tw / 34));
  const me = s.thieves[s.you];
  const dp = (me && disp.get('t' + me.id)) || me || { x: 13, y: 8.5 };
  const th = tw * 0.52;
  // centro do diamante / posição do jogador em coordenadas sem câmera
  const px = (dp.x - dp.y - 4.5) * tw, py = (dp.x + dp.y) * th * 0.62;
  const diaW = 43 * tw, diaH = 13.86 * tw;
  let cx = W / 2, cy = Math.max(64, (H - diaH) / 2);
  if (diaW > W) cx = Math.max(W - diaW / 2, Math.min(diaW / 2, W / 2 - px));
  if (diaH > H - 90) cy = Math.max(H - 70 - diaH, Math.min(58, H * 0.46 - py));
  CAM.cx = cx; CAM.cy = cy;
}
function poly(c, pts, fill, stroke) {
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.stroke(); }
}
function box(c, x, y, w, h, z, W, H, top, side) { z *= U;
  const a = iso(x, y, W, H), b = iso(x + w, y, W, H), d = iso(x + w, y + h, W, H), e = iso(x, y + h, W, H);
  const up = p => [p[0], p[1] - z];
  poly(c, [e, d, up(d), up(e)], side);
  poly(c, [b, d, up(d), up(b)], shade(side, -18));
  poly(c, [up(a), up(b), up(d), up(e)], top, 'rgba(212,176,106,.55)');
  return up([(a[0] + d[0]) / 2, (a[1] + d[1]) / 2]);
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function draw(c, W, H, t) {
  const s = S; if (!s) return;
  setupCam(W, H, s);
  // fundo / paredes
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1230'); bg.addColorStop(0.45, '#12204d'); bg.addColorStop(1, '#0a0f26');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  // janelas arqueadas com noite + quadros + arandelas na parede do fundo
  for (let i = 0; i < 5; i++) {
    const x = W * (0.08 + i * 0.2), y = W < 640 ? 46 : 34;
    c.fillStyle = '#0d2a5e'; c.beginPath();
    c.moveTo(x, y + 92); c.lineTo(x, y + 26); c.quadraticCurveTo(x + 26, y - 12, x + 52, y + 26);
    c.lineTo(x + 52, y + 92); c.closePath(); c.fill();
    c.strokeStyle = '#c9a24f'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ffe9a8';
    for (let k = 0; k < 6; k++) c.fillRect(x + 6 + (k * 37 + i * 13) % 42, y + 14 + (k * 23) % 62, 2, 2);
    // quadro
    const qx = x + 62;
    c.fillStyle = '#3a2a16'; c.fillRect(qx, y + 16, 54, 66);
    const gq = c.createLinearGradient(qx, y, qx, y + 82);
    gq.addColorStop(0, '#7a5a30'); gq.addColorStop(1, '#2c1e3e');
    c.fillStyle = gq; c.fillRect(qx + 5, y + 21, 44, 56);
    c.strokeStyle = '#d4b06a'; c.strokeRect(qx + 2, y + 18, 50, 62);
    // arandela
    const glow = c.createRadialGradient(qx + 27, y + 96, 2, qx + 27, y + 96, 42);
    glow.addColorStop(0, 'rgba(255,196,86,.85)'); glow.addColorStop(1, 'rgba(255,196,86,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(qx + 27, y + 96, 42, 0, 7); c.fill();
  }
  // banner
  c.fillStyle = '#16295e'; c.fillRect(W * 0.185, 52, 64, 104);
  c.strokeStyle = '#d4b06a'; c.strokeRect(W * 0.185, 52, 64, 104);
  c.fillStyle = '#e8cf96'; c.font = 'bold 13px Georgia'; c.textAlign = 'center';
  c.fillText('🏛️', W * 0.185 + 32, 84); c.fillText('MUSEU', W * 0.185 + 32, 108);
  c.fillText('NACIONAL', W * 0.185 + 32, 126);

  // piso xadrez azul/branco mármore
  for (let gx = 0; gx < s.w; gx++) for (let gy = 0; gy < s.h; gy++) {
    const a = iso(gx, gy, W, H), b = iso(gx + 1, gy, W, H), d = iso(gx + 1, gy + 1, W, H), e = iso(gx, gy + 1, W, H);
    poly(c, [a, b, d, e], (gx + gy) % 2 ? '#27407e' : '#cfd8ea');
  }
  // tapetes azuis com borda dourada
  for (const [rx, ry, rw, rh] of [[0.4, 9, 3.4, 7], [19, 13.6, 6.4, 3], [9.4, 0.4, 7, 2.4]]) {
    const a = iso(rx, ry, W, H), b = iso(rx + rw, ry, W, H), d = iso(rx + rw, ry + rh, W, H), e = iso(rx, ry + rh, W, H);
    poly(c, [a, b, d, e], 'rgba(18,38,96,.88)', '#c9a24f');
  }
  // saída
  const ex = s.exit;
  const ea = iso(ex.x, ex.y, W, H), eb = iso(ex.x + ex.w, ex.y, W, H), ed = iso(ex.x + ex.w, ex.y + ex.h, W, H), ee = iso(ex.x, ex.y + ex.h, W, H);
  poly(c, [ea, eb, ed, ee], s.stolen === 5 ? 'rgba(46,255,140,.5)' : 'rgba(46,255,140,.18)', '#2eff8c');
  c.fillStyle = '#0c2'; c.font = 'bold 15px Arial';
  const eTop = iso(ex.x + ex.w / 2, ex.y, W, H);
  c.fillStyle = '#123d24'; c.fillRect(eTop[0] - 34, eTop[1] - 66, 68, 24);
  c.fillStyle = '#2eff8c'; c.fillText('SAÍDA', eTop[0], eTop[1] - 49);

  // cones de visão dos guardas (sob os objetos)
  for (const g of s.guards) {
    const gp = disp.get('g' + s.guards.indexOf(g)) || g;
    const o = iso(gp.x, gp.y, W, H);
    const pts = [o];
    for (let i = -6; i <= 6; i++) {
      const a = g.ang + i * 0.105;
      pts.push(iso(gp.x + Math.cos(a) * 6.2, gp.y + Math.sin(a) * 6.2, W, H));
    }
    const grad = c.createRadialGradient(o[0], o[1], 8, o[0], o[1], W * 0.24);
    grad.addColorStop(0, g.mode === 'chase' ? 'rgba(255,60,60,.55)' : 'rgba(255,214,64,.5)');
    grad.addColorStop(1, 'rgba(255,214,64,0)');
    poly(c, pts, grad);
  }

  // objetos ordenados por profundidade
  const items = [];
  for (const o of s.obst) items.push({ d: o[0] + o[1], kind: 'obst', o });
  for (const r of s.relics) if (!r.taken) items.push({ d: r.x + r.y, kind: 'relic', r });
  s.thieves.forEach((th, i) => { if (!th.escaped) items.push({ d: th.x + th.y + 0.4, kind: 'thief', th, i }); });
  s.guards.forEach((g, i) => items.push({ d: g.x + g.y + 0.4, kind: 'guard', g, i }));
  items.sort((a, b) => a.d - b.d);

  for (const it of items) {
    if (it.kind === 'obst') {
      const [x, y, w, h, tipo] = it.o;
      if (tipo === 'vitrine') {
        const top = box(c, x, y, w, h, 30, W, H, 'rgba(140,210,255,.28)', '#4a2f18');
        c.strokeStyle = 'rgba(212,176,106,.9)'; c.lineWidth = 2;
        const a = iso(x, y, W, H), b = iso(x + w, y, W, H), d = iso(x + w, y + h, W, H), e = iso(x, y + h, W, H);
        for (const p of [a, b, d, e]) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 30*U); c.stroke(); }
        c.font = Math.round(20*U) + 'px Arial'; c.fillText('🏺', top[0], top[1] + 16*U);
      } else if (tipo === 'pedestal') {
        box(c, x, y, w, h, 16, W, H, '#1c2c5e', '#101c40');
        box(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, 44, W, H, '#24366e', '#16244e');
        c.strokeStyle = '#d4b06a'; c.lineWidth = 3;
        const cc = iso(x + w / 2, y + h / 2, W, H);
        c.beginPath(); c.ellipse(cc[0], cc[1] + 4*U, W * 0.085, W * 0.032, 0, 0, 7); c.stroke();
      } else if (tipo === 'estatua') {
        const top = box(c, x, y, w, h, 20, W, H, '#8d94a8', '#5d6378');
        c.fillStyle = '#d8dce8';
        c.beginPath(); c.arc(top[0], top[1] - 52*U, 9, 0, 7); c.fill();           // cabeça
        c.beginPath();                                                          // corpo drapeado
        c.moveTo(top[0] - 13*U, top[1] + 2*U); c.quadraticCurveTo(top[0] - 8*U, top[1] - 44*U, top[0], top[1] - 44*U);
        c.quadraticCurveTo(top[0] + 10*U, top[1] - 40*U, top[0] + 13*U, top[1] + 2*U); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(90,96,120,.7)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(top[0] - 5*U, top[1] - 38*U); c.quadraticCurveTo(top[0], top[1] - 16*U, top[0] - 6*U, top[1]); c.stroke();
      } else { // planta
        const p = iso(x + w / 2, y + h / 2, W, H);
        c.fillStyle = '#8a5a20'; c.beginPath(); c.ellipse(p[0], p[1], 17, 8, 0, 0, 7); c.fill();
        c.fillStyle = '#1e6b34';
        for (let k = 0; k < 7; k++) {
          const a = k / 7 * Math.PI * 2;
          c.beginPath(); c.ellipse(p[0] + Math.cos(a) * 13, p[1] - 18*U + Math.sin(a) * 7, 13, 7, a, 0, 7); c.fill();
        }
      }
    } else if (it.kind === 'relic') {
      const r = it.r, p = iso(r.x, r.y, W, H);
      const bob = Math.sin(t / 380 + r.x) * 4;
      const glow = c.createRadialGradient(p[0], p[1] - 44*U + bob, 3, p[0], p[1] - 44*U + bob, 52);
      glow.addColorStop(0, 'rgba(80,220,255,.85)'); glow.addColorStop(1, 'rgba(80,220,255,0)');
      c.fillStyle = glow; c.beginPath(); c.arc(p[0], p[1] - 44*U + bob, 52, 0, 7); c.fill();
      c.font = Math.round(34*U) + 'px Arial'; c.fillText(r.emoji, p[0], p[1] - 30*U + bob);
      if (r.prog > 0) {
        c.fillStyle = '#000a'; c.fillRect(p[0] - 30*U, p[1] - 78*U, 60, 9);
        c.fillStyle = '#35c4ff'; c.fillRect(p[0] - 28*U, p[1] - 76*U, 56 * r.prog, 5);
      }
      // prompt E Roubar p/ quem está perto
      const me = s.thieves[s.you];
      if (me && Math.hypot(me.x - r.x, me.y - r.y) < 1.6) {
        c.fillStyle = '#0b1533ee'; roundRect(c, p[0] - 52*U, p[1] - 118*U + bob, 104, 34, 9); c.fill();
        c.strokeStyle = '#d4b06a'; c.stroke();
        c.fillStyle = '#fff'; c.font = 'bold ' + Math.round(16*U) + 'px Arial';
        c.fillText('E  Roubar', p[0], p[1] - 96*U + bob);
      }
    } else if (it.kind === 'thief') {
      const th = it.th, dp = disp.get('t' + th.id) || th;
      const p = iso(dp.x, dp.y, W, H);
      const col = COLORS[th.id % 4];
      c.strokeStyle = col; c.lineWidth = 3;
      c.beginPath(); c.ellipse(p[0], p[1] + 3*U, 20, 8, 0, 0, 7); c.stroke();
      const crouch = th.crouch ? 10 : 0;
      const bobA = th.moving ? Math.abs(Math.sin(t / 110 + th.id * 2)) * 4 : 0;
      // corpo encapuzado
      c.fillStyle = '#14161f';
      c.beginPath();
      c.moveTo(p[0] - 14*U, p[1] - crouch);
      c.quadraticCurveTo(p[0] - 15*U, p[1] - 38*U + crouch, p[0], p[1] - 46*U + crouch - bobA);
      c.quadraticCurveTo(p[0] + 15*U, p[1] - 38*U + crouch, p[0] + 14*U, p[1] - crouch);
      c.closePath(); c.fill();
      c.fillStyle = '#f2c79b'; c.beginPath(); c.arc(p[0], p[1] - 34*U + crouch - bobA, 8.5, 0, 7); c.fill();
      c.fillStyle = '#14161f'; c.fillRect(p[0] - 8.5*U, p[1] - 32*U + crouch - bobA, 17, 6); // máscara
      c.fillStyle = col; c.font = 'bold ' + Math.round(13*U) + 'px Arial';
      c.fillText((th.id === s.you ? 'Você' : th.name) + (th.bot ? ' 🤖' : ''), p[0], p[1] - 56*U + crouch);
      if (th.caught > 0) { c.font = Math.round(26*U) + 'px Arial'; c.fillText('🚔' + th.caught, p[0], p[1] - 70*U); }
      if (th.seen > 0.05 && th.caught <= 0) {
        c.fillStyle = '#000a'; c.fillRect(p[0] - 18*U, p[1] - 66*U + crouch, 36, 6);
        c.fillStyle = th.seen > 0.7 ? '#ff4040' : '#ffd640';
        c.fillRect(p[0] - 17*U, p[1] - 65*U + crouch, 34 * th.seen, 4);
        c.font = 'bold ' + Math.round(18*U) + 'px Arial'; c.fillText('👁️', p[0], p[1] - 72*U + crouch);
      }
    } else if (it.kind === 'guard') {
      const g = it.g, dp = disp.get('g' + it.i) || g;
      const p = iso(dp.x, dp.y, W, H);
      const bobA = Math.abs(Math.sin(t / 130 + it.i * 3)) * 3;
      c.fillStyle = '#1b2a52'; // uniforme
      c.beginPath();
      c.moveTo(p[0] - 12*U, p[1]); c.lineTo(p[0] - 10*U, p[1] - 34*U - bobA);
      c.lineTo(p[0] + 10*U, p[1] - 34*U - bobA); c.lineTo(p[0] + 12*U, p[1]); c.closePath(); c.fill();
      c.fillStyle = '#f2c79b'; c.beginPath(); c.arc(p[0], p[1] - 42*U - bobA, 9, 0, 7); c.fill();
      c.fillStyle = '#101c40'; c.fillRect(p[0] - 11*U, p[1] - 54*U - bobA, 22, 7); // quepe
      c.fillStyle = '#d4b06a'; c.fillRect(p[0] - 11*U, p[1] - 48*U - bobA, 22, 2.5);
      if (g.mode === 'chase') {
        c.fillStyle = '#ffd640'; roundRect(c, p[0] - 13*U, p[1] - 92*U - bobA, 26, 30, 7); c.fill();
        c.fillStyle = '#20160a'; c.font = 'bold ' + Math.round(22*U) + 'px Arial'; c.fillText('!', p[0], p[1] - 69*U - bobA);
      } else if (g.mode === 'hunt') { c.font = Math.round(20*U) + 'px Arial'; c.fillText('❓', p[0], p[1] - 66*U - bobA); }
    }
  }

  // lasers vermelhos com brilho e emissores
  for (const L of s.lasers) {
    const a = iso(L[0], L[1], W, H), b = iso(L[2], L[3], W, H);
    const flick = 0.75 + Math.sin(t / 90 + L[0]) * 0.25;
    c.strokeStyle = `rgba(255,30,50,${0.28 * flick})`; c.lineWidth = 7;
    c.beginPath(); c.moveTo(a[0], a[1] - 22); c.lineTo(b[0], b[1] - 22); c.stroke();
    c.strokeStyle = `rgba(255,70,80,${flick})`; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(a[0], a[1] - 22); c.lineTo(b[0], b[1] - 22); c.stroke();
    for (const p of [a, b]) {
      c.fillStyle = '#1a1d2b'; c.fillRect(p[0] - 9*U, p[1] - 26*U, 18, 26);
      c.fillStyle = '#ff2038'; c.beginPath(); c.arc(p[0], p[1] - 22*U, 4.5, 0, 7); c.fill();
    }
  }
  if (s.alarm && Math.floor(t / 350) % 2) {
    c.fillStyle = 'rgba(255,30,40,.13)'; c.fillRect(0, 0, W, H);
  }
  drawHUD(c, W, H, s, t);
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function drawHUDCompact(c, W, H, s, t) {
  const mm = String(Math.floor(s.time / 60)).padStart(2, '0'), ss = String(s.time % 60).padStart(2, '0');
  // barra superior única: tempo | relíquias | alerta
  c.fillStyle = 'rgba(8,16,40,.92)'; roundRect(c, 6, 6, W - 12, 42, 12); c.fill();
  c.strokeStyle = 'rgba(90,160,255,.55)'; c.lineWidth = 1.5; c.stroke();
  c.textAlign = 'center';
  c.fillStyle = s.time < 30 ? '#ff6060' : '#fff'; c.font = '900 20px Arial';
  c.fillText('🕐 ' + mm + ':' + ss, W * 0.2, 35);
  c.fillStyle = '#fff'; c.fillText('💎 ' + s.stolen + '/5', W * 0.5, 35);
  c.font = 'bold 11px Arial'; c.fillText('👁️ ALERTA', W * 0.82, 20);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = s.alert / 100 * 8 > i ? (i > 5 ? '#ff4040' : '#ffd640') : '#2a3a66';
    c.fillRect(W * 0.82 - 40 + i * 10.5, 27, 8.5, 8);
  }
  // jogadores: chips pequenos sob a barra
  c.textAlign = 'left'; let chipX = 6;
  s.thieves.forEach(th => {
    const label = '🥷 ' + (th.id === s.you ? 'Você' : th.name) + (th.escaped ? ' ✅' : th.caught > 0 ? ' 🚔' : '');
    c.font = 'bold 11px Arial';
    const w = c.measureText(label).width + 16;
    c.fillStyle = 'rgba(8,16,40,.85)'; roundRect(c, chipX, 54, w, 22, 8); c.fill();
    c.strokeStyle = COLORS[th.id % 4]; c.stroke();
    c.fillStyle = '#fff'; c.fillText(label, chipX + 8, 69);
    chipX += w + 6;
  });
  // minimapa pequeno no canto superior direito, sob a barra
  const mr = 40, mx = W - mr - 8, my = 54 + mr;
  c.save(); c.beginPath(); c.arc(mx, my, mr, 0, 7); c.clip();
  c.fillStyle = '#0d1c44'; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  const sx = x => mx - mr + 5 + x / s.w * (mr * 2 - 10);
  const sy = y => my - mr + 5 + y / s.h * (mr * 2 - 10);
  c.fillStyle = '#2eff8c'; c.fillRect(sx(s.exit.x), sy(s.exit.y), 8, 6);
  for (const r of s.relics) if (!r.taken) { c.font = '9px Arial'; c.fillText('💎', sx(r.x) - 4, sy(r.y)); }
  for (const g of s.guards) { c.fillStyle = '#ff4040'; c.beginPath(); c.arc(sx(g.x), sy(g.y), 3, 0, 7); c.fill(); }
  s.thieves.forEach(th => { c.fillStyle = COLORS[th.id % 4]; c.beginPath(); c.arc(sx(th.x), sy(th.y), 4, 0, 7); c.fill(); });
  c.restore();
  c.strokeStyle = '#d4b06a'; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.stroke();
  // mensagem acima dos controles
  c.textAlign = 'center'; c.fillStyle = 'rgba(8,16,40,.85)';
  const mw = Math.min(W - 16, 420);
  roundRect(c, W / 2 - mw / 2, H - 118, mw, 28, 10); c.fill();
  c.fillStyle = '#ffe9a8'; c.font = 'bold 13px Arial';
  c.fillText(s.msg, W / 2, H - 99);
  const me = s.thieves[s.you];
  if (me && !me.escaped) {
    const oculto = me.seen < 0.05;
    c.fillStyle = oculto ? 'rgba(10,50,30,.9)' : 'rgba(80,16,16,.9)';
    roundRect(c, W / 2 - 52, H - 84, 104, 30, 15); c.fill();
    c.strokeStyle = oculto ? '#2eff8c' : '#ff6060'; c.stroke();
    c.fillStyle = oculto ? '#2eff8c' : '#ff8080'; c.font = 'bold 13px Arial';
    c.fillText(oculto ? '👁️ OCULTO' : '👁️ VISTO!', W / 2, H - 64);
  }
  if (s.phase !== 'play') {
    c.fillStyle = 'rgba(4,8,24,.72)'; c.fillRect(0, 0, W, H);
    c.fillStyle = s.phase === 'win' ? '#2eff8c' : '#ff6060';
    c.font = '900 34px Georgia'; c.textAlign = 'center';
    c.fillText(s.phase === 'win' ? '🏆 FUGA PERFEITA!' : '🚔 PEGOS!', W / 2, H / 2 - 10);
    c.fillStyle = '#fff'; c.font = '16px Arial';
    c.fillText(s.phase === 'win' ? `5/5 relíquias com ${mm}:${ss} de sobra` : `Vocês pegaram ${s.stolen}/5 relíquias`, W / 2, H / 2 + 22);
  }
}

function drawHUD(c, W, H, s, t) {
  if (W < 640) return drawHUDCompact(c, W, H, s, t);
  // título
  c.textAlign = 'left';
  c.fillStyle = '#f5f0e6'; c.font = '900 30px Georgia';
  c.fillText('FUGA DO', 18, 42);
  c.fillStyle = '#e8b93e'; c.font = '900 40px Georgia';
  c.fillText('MUSEU', 18, 82);
  c.fillStyle = '#cfe0ff'; c.font = 'bold 11px Arial';
  c.fillText('• CO-OP DE LADRÕES • MUSEU NACIONAL •', 18, 100);
  // objetivo
  c.fillStyle = 'rgba(8,16,40,.88)'; roundRect(c, 14, 112, 196, 74, 12); c.fill();
  c.strokeStyle = 'rgba(212,176,106,.6)'; c.stroke();
  c.fillStyle = '#e8b93e'; c.font = 'bold 13px Arial'; c.fillText('🎯 OBJETIVO', 26, 134);
  c.fillStyle = '#eef2ff'; c.font = '14px Arial';
  c.fillText(s.stolen === 5 ? 'Fuja pela SAÍDA verde!' : 'Roube as relíquias e fuja', 26, 156);
  c.fillText(s.stolen === 5 ? 'Todos precisam sair!' : 'pela saída!', 26, 174);
  // barra central: tempo | relíquias | alerta
  const bw = Math.min(520, W * 0.52), bx = W / 2 - bw / 2;
  c.fillStyle = 'rgba(8,16,40,.92)'; roundRect(c, bx, 12, bw, 62, 16); c.fill();
  c.strokeStyle = 'rgba(90,160,255,.55)'; c.lineWidth = 1.5; c.stroke();
  const mm = String(Math.floor(s.time / 60)).padStart(2, '0'), ss = String(s.time % 60).padStart(2, '0');
  c.textAlign = 'center';
  c.fillStyle = s.time < 30 ? '#ff6060' : '#fff'; c.font = '900 30px Arial';
  c.fillText('🕐 ' + mm + ':' + ss, bx + bw * 0.2, 46);
  c.fillStyle = '#7fd4ff'; c.font = 'bold 10px Arial'; c.fillText('TEMPO RESTANTE', bx + bw * 0.2, 64);
  c.fillStyle = '#fff'; c.font = '900 28px Arial';
  c.fillText('💎 ' + s.stolen + '/5', bx + bw * 0.52, 44);
  c.fillStyle = '#7fd4ff'; c.font = 'bold 10px Arial'; c.fillText('RELÍQUIAS', bx + bw * 0.52, 64);
  c.fillStyle = '#fff'; c.font = 'bold 14px Arial'; c.fillText('👁️ ALERTA', bx + bw * 0.82, 34);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = s.alert / 100 * 8 > i ? (i > 5 ? '#ff4040' : '#ffd640') : '#2a3a66';
    c.fillRect(bx + bw * 0.82 - 52 + i * 14, 44, 11, 9);
  }
  // jogadores topo direito
  c.textAlign = 'left';
  s.thieves.forEach((th, i) => {
    const x = W - 196, y = 14 + i * 34;
    c.fillStyle = 'rgba(8,16,40,.88)'; roundRect(c, x, y, 182, 30, 9); c.fill();
    c.strokeStyle = COLORS[th.id % 4]; c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 13px Arial';
    c.fillText('🥷 ' + (th.id === s.you ? 'Você' : th.name) + (th.escaped ? ' ✅' : th.caught > 0 ? ' 🚔' : ''), x + 10, y + 20);
  });
  // mensagem
  c.textAlign = 'center'; c.fillStyle = 'rgba(8,16,40,.85)';
  const mw = Math.min(W - 30, 560);
  roundRect(c, W / 2 - mw / 2, H - 96, mw, 32, 10); c.fill();
  c.fillStyle = '#ffe9a8'; c.font = 'bold 15px Arial';
  c.fillText(s.msg, W / 2, H - 74);
  // controles rodapé
  c.fillStyle = 'rgba(8,16,40,.88)'; roundRect(c, 14, H - 52, 392, 40, 11); c.fill();
  c.fillStyle = '#dbe6ff'; c.font = '13px Arial'; c.textAlign = 'left';
  c.fillText('⌨️ WASD Mover   C Agachar   E Roubar   Shift Correr', 26, H - 27);
  const me = s.thieves[s.you];
  if (me && !me.escaped) {
    const oculto = me.seen < 0.05;
    c.fillStyle = oculto ? 'rgba(10,50,30,.9)' : 'rgba(80,16,16,.9)';
    roundRect(c, W / 2 - 62, H - 52, 124, 40, 20); c.fill();
    c.strokeStyle = oculto ? '#2eff8c' : '#ff6060'; c.stroke();
    c.fillStyle = oculto ? '#2eff8c' : '#ff8080'; c.font = 'bold 15px Arial'; c.textAlign = 'center';
    c.fillText(oculto ? '👁️ OCULTO' : '👁️ VISTO!', W / 2, H - 27);
  }
  // minimapa circular
  const mx = W - 86, my = H - 96, mr = 72;
  c.save();
  c.beginPath(); c.arc(mx, my, mr, 0, 7); c.clip();
  c.fillStyle = '#0d1c44'; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  const sx = x => mx - mr + 8 + x / s.w * (mr * 2 - 16);
  const sy = y => my - mr + 14 + y / s.h * (mr * 2 - 30);
  c.fillStyle = '#27407e';
  for (const o of s.obst) c.fillRect(sx(o[0]), sy(o[1]), o[2] / s.w * (mr * 2 - 16), o[3] / s.h * (mr * 2 - 30));
  c.fillStyle = '#2eff8c'; c.fillRect(sx(s.exit.x), sy(s.exit.y), 12, 9);
  for (const r of s.relics) if (!r.taken) { c.font = '11px Arial'; c.fillText('💎', sx(r.x), sy(r.y)); }
  for (const g of s.guards) { c.fillStyle = '#ff4040'; c.beginPath(); c.arc(sx(g.x), sy(g.y), 4, 0, 7); c.fill(); }
  s.thieves.forEach(th => {
    c.fillStyle = COLORS[th.id % 4]; c.beginPath(); c.arc(sx(th.x), sy(th.y), 5, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 9px Arial'; c.fillText('P' + (th.id + 1), sx(th.x), sy(th.y) - 7);
  });
  c.restore();
  c.strokeStyle = '#d4b06a'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(mx, my, mr, 0, 7); c.stroke();
  c.fillStyle = '#dbe6ff'; c.font = 'bold 10px Arial'; c.textAlign = 'center';
  c.fillText('SALÃO PRINCIPAL', mx, my + mr - 6);
  // fim de jogo
  if (s.phase !== 'play') {
    c.fillStyle = 'rgba(4,8,24,.72)'; c.fillRect(0, 0, W, H);
    c.fillStyle = s.phase === 'win' ? '#2eff8c' : '#ff6060';
    c.font = '900 54px Georgia'; c.textAlign = 'center';
    c.fillText(s.phase === 'win' ? '🏆 FUGA PERFEITA!' : '🚔 PEGOS!', W / 2, H / 2 - 16);
    c.fillStyle = '#fff'; c.font = '20px Arial';
    c.fillText(s.phase === 'win'
      ? `5/5 relíquias com ${mm}:${ss} de sobra`
      : `Vocês pegaram ${s.stolen}/5 relíquias`, W / 2, H / 2 + 24);
  }
}

function sendInput() {
  if (!ctxRef) return;
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  // WASD em tela isométrica: cima na tela = -x-y no mundo
  let wx = dx - dy, wy = dx + dy;
  if (joy.on) { wx = joy.x - joy.y; wy = joy.x + joy.y; }
  const m = Math.hypot(wx, wy); if (m > 1) { wx /= m; wy /= m; }
  const run = !!(keys.shift || btn.run);
  const crouch = !!(keys.c || btn.crouch);
  const interact = !!(keys.e || btn.interact);
  const key = [wx.toFixed(2), wy.toFixed(2), run, crouch, interact].join('|');
  if (key !== lastSent) { lastSent = key; ctxRef.act('input', +wx.toFixed(2), +wy.toFixed(2), run, crouch, interact); }
}

function mount(el) {
  document.body.classList.add('fullplay');
  el.innerHTML = `
  <style>
    .fm-wrap{position:relative;color:#eef2ff;height:calc(100dvh - 132px);min-height:340px;
      -webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    .fm-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;border-radius:14px;
      border:1px solid #2a3a66;background:#0a1230;touch-action:none}
    .fm-touch{position:absolute;left:0;right:0;bottom:10px;display:flex;justify-content:space-between;
      align-items:flex-end;padding:0 12px;pointer-events:none}
    .fm-joy{width:96px;height:96px;border-radius:50%;background:rgba(10,20,50,.4);
      border:2px solid rgba(160,190,255,.45);position:relative;pointer-events:auto;touch-action:none}
    .fm-knob{width:42px;height:42px;border-radius:50%;background:rgba(220,232,255,.8);
      position:absolute;left:27px;top:27px}
    .fm-btns{display:flex;gap:8px;pointer-events:auto}
    .fm-btn{width:60px;height:60px;border-radius:50%;border:2px solid rgba(212,176,106,.75);
      background:rgba(10,20,50,.55);color:#ffe9a8;font-family:inherit;font-weight:bold;font-size:10px;
      touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;padding:0}
    .fm-btn.on{background:rgba(212,176,106,.85);color:#20160a}
    .fm-rotate{display:none;position:absolute;top:82px;left:50%;transform:translateX(-50%);
      background:rgba(8,16,40,.75);color:#cfe0ff;border:1px solid rgba(212,176,106,.5);
      border-radius:99px;padding:4px 12px;font-size:12px;pointer-events:none;white-space:nowrap}
    @media(orientation:portrait) and (pointer:coarse){.fm-rotate{display:block}}
    @media(hover:hover) and (pointer:fine){.fm-touch{display:none}}
  </style>
  <div class="fm-wrap">
    <canvas class="fm-canvas"></canvas>
    <div class="fm-rotate">↻ Vire o celular pra ver o salão inteiro</div>
    <div class="fm-touch">
      <div class="fm-joy"><div class="fm-knob"></div></div>
      <div class="fm-btns">
        <button type="button" class="fm-btn" data-b="crouch">AGACHAR</button>
        <button type="button" class="fm-btn" data-b="run">CORRER</button>
        <button type="button" class="fm-btn" data-b="interact">ROUBAR</button>
      </div>
    </div>
  </div>`;
  const canvas = el.querySelector('.fm-canvas');
  const c = canvas.getContext('2d');
  const view = { w: 1280, h: 720 };
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = r.width; view.h = r.height;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit(); window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const loop = t => {
    if (!canvas.isConnected) return;
    // interpolação suave entre estados do servidor (5 Hz)
    if (S) {
      S.thieves.forEach(th => {
        const d = disp.get('t' + th.id) || { x: th.x, y: th.y };
        d.x += (th.x - d.x) * 0.22; d.y += (th.y - d.y) * 0.22;
        if (Math.hypot(th.x - d.x, th.y - d.y) > 3) { d.x = th.x; d.y = th.y; }
        disp.set('t' + th.id, d);
      });
      S.guards.forEach((g, i) => {
        const d = disp.get('g' + i) || { x: g.x, y: g.y };
        d.x += (g.x - d.x) * 0.22; d.y += (g.y - d.y) * 0.22;
        disp.set('g' + i, d);
      });
      draw(c, view.w, view.h, t || 0);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  // teclado
  const kd = e => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    keys[k] = true; sendInput();
  };
  const ku = e => { keys[e.key.toLowerCase()] = false; sendInput(); };
  document.addEventListener('keydown', kd);
  document.addEventListener('keyup', ku);
  // joystick
  const joyEl = el.querySelector('.fm-joy'), knob = el.querySelector('.fm-knob');
  const joyMove = e => {
    const r = joyEl.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joy = { x: dx, y: dy, on: true };
    knob.style.left = (27 + dx * 24) + 'px'; knob.style.top = (27 + dy * 24) + 'px';
    sendInput();
  };
  joyEl.addEventListener('pointerdown', e => { e.preventDefault(); joyEl.setPointerCapture(e.pointerId); joyMove(e); });
  joyEl.addEventListener('contextmenu', e => e.preventDefault());
  joyEl.addEventListener('pointermove', e => { if (joy.on) joyMove(e); });
  const joyEnd = () => { joy = { x: 0, y: 0, on: false }; knob.style.left = '27px'; knob.style.top = '27px'; sendInput(); };
  joyEl.addEventListener('pointerup', joyEnd);
  joyEl.addEventListener('pointercancel', joyEnd);
  el.querySelectorAll('.fm-btn').forEach(b => {
    const name = b.dataset.b;
    b.addEventListener('pointerdown', e => { e.preventDefault(); btn[name] = true; b.classList.add('on'); sendInput(); });
    const off = () => { btn[name] = false; b.classList.remove('on'); sendInput(); };
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });
  setInterval(sendInput, 400); // heartbeat
}

window.NOVOS.register('fuga-do-museu', {
  title: 'Fuga do Museu',
  desc: 'Co-op de ladrões no Museu Nacional: roube as 5 relíquias desviando de lasers e do cone de visão dos guardas, e fuja pela saída antes de o museu abrir.',
  howto: 'WASD/setas move · Shift corre (faz barulho!) · C agacha (passa sob o laser e some do cone) · segure E perto da relíquia para roubar. No celular: joystick + botões. Solo você ganha parceiros bots; multiplayer por código até 4.',
  soloBots: 1,
  render(el, state, ctx) {
    S = state; ctxRef = ctx;
    if (!el.dataset.init) { el.dataset.init = '1'; mount(el); }
  },
});
})();
