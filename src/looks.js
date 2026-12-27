// =====================================================================
// brat: your video stays as it is, with small soft lowercase words written straight on it, spread across, one after another
// =====================================================================
const bratC = document.createElement('canvas'), bratSoft = document.createElement('canvas');
function drawBrat(st, w, h) {
  const vis = visible(st); if (!vis || !vis.length) return;
  const fs = Math.min(w, h) * 0.075 * S.size / 8, lh = fs * 1.18, boxW = w * 0.86;
  const g = sizeTo(bratC, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.font = `400 ${fs}px Arial, "Helvetica Neue", sans-serif`;
  const sp = g.measureText(' ').width, rows = [[]]; let used = 0;
  for (const v of vis) { const s = v.w.toLowerCase(), wd = g.measureText(s).width; if (rows[rows.length - 1].length && used + sp + wd > boxW) { rows.push([]); used = 0; } used += (used ? sp : 0) + wd; rows[rows.length - 1].push({ s, wd, age: v.age }); }
  const totalH = rows.length * lh, lp = placeOf(vis.li), custom = lp && typeof lp === 'object', x0 = custom ? lp.x * w : (w - boxW) / 2, y0 = custom ? lp.y * h : S.pos === 'top' ? h * 0.1 : S.pos === 'bottom' ? h * 0.82 - totalH : (h - totalH) / 2;
  lastCap = { li: vis.li, x0, y0, boxW, totalH };
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  rows.forEach((r, i) => {
    const sum = r.reduce((a, b) => a + b.wd, 0), gap = r.length > 1 ? Math.max(sp, (boxW - sum) / (r.length - 1)) : 0; let x = r.length > 1 ? x0 : x0 + (boxW - sum) / 2;
    for (const it of r) { g.globalAlpha = clamp((it.age + 0.02) / 0.14, 0, 1); g.fillText(it.s, x, y0 + i * lh + lh / 2); x += it.wd + gap; }
  });
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = fs * 0.22; if ('filter' in ctx) { ctx.filter = `blur(${Math.max(0.5, fs * 0.018)}px)`; ctx.drawImage(bratC, 0, 0); }
  else { const s = sizeTo(bratSoft, Math.round(w * 0.6), Math.round(h * 0.6)); s.clearRect(0, 0, w, h); s.drawImage(bratC, 0, 0, bratSoft.width, bratSoft.height); ctx.drawImage(bratSoft, 0, 0, w, h); } // no filter in Safari: shrunk and stretched back
  ctx.restore();
}

// =====================================================================
// scrapbook dressing: bright paper pages, striped tape and stickers that wobble
// =====================================================================
const FUNK = [['#ff6fae', '#ffd3e6', 'dots'], ['#8ace00', '#e4ffb0', 'checks'], ['#ffd400', '#fff3a6', 'stripes'], ['#7c5cff', '#cfc2ff', 'dots'], ['#35c6f4', '#c9f0ff', 'checks'], ['#ff7a1a', '#ffd5ad', 'stripes']];
const STICK = [['💖', '✨', '🎀', '🌸'], ['⭐', '🔥', '😎', '⚡'], ['🌈', '🍒', '🦋', '💫'], ['🪩', '💜', '✨', '🎧'], ['🫧', '🐚', '🌊', '💙'], ['🍕', '🧃', '🌼', '🧡']];
function funkPage(i, w, h) {
  const [c, light, kind] = FUNK[i % FUNK.length], m = Math.min(w, h), s = m * 0.11;
  ctx.fillStyle = c; ctx.fillRect(0, 0, w, h); ctx.fillStyle = light; ctx.globalAlpha = 0.45;
  if (kind === 'dots') for (let y = 0, r = 0; y < h + s; y += s, r++) for (let x = r % 2 ? s / 2 : 0; x < w + s; x += s) { ctx.beginPath(); ctx.arc(x, y, s * 0.17, 0, TAU); ctx.fill(); }
  else if (kind === 'checks') for (let y = 0, r = 0; y < h; y += s, r++) for (let x = (r % 2) * s; x < w; x += s * 2) ctx.fillRect(x, y, s, s);
  else { ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-0.6); for (let x = -h; x < h; x += s * 1.6) ctx.fillRect(x, -h, s * 0.7, h * 2); ctx.restore(); }
  ctx.globalAlpha = 1;
}
function tape(x, y, rot, m, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = 0.85; ctx.fillStyle = col; ctx.fillRect(-m * 0.1, -m * 0.028, m * 0.2, m * 0.056); ctx.fillStyle = 'rgba(255,255,255,.65)'; for (let k = -0.09; k < 0.08; k += 0.045) ctx.fillRect(m * k, -m * 0.028, m * 0.016, m * 0.056); ctx.restore(); }
function sticker(e, x, y, size, rot, g = ctx) { const ctx = g; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = size * 0.12; ctx.shadowOffsetY = size * 0.05; ctx.fillStyle = '#000'; ctx.fillText(e, 0, 0); ctx.restore(); }

// =====================================================================
// flash edit: no words. On every beat the picture punches in, doubles for a moment and flashes, in warm night colours
// the video itself runs on uncut, so lips stay on the song
// =====================================================================
const dreamC = document.createElement('canvas');
function dreamBeat(t) { // [how long ago the last hit was, which hit]
  const beats = aOK ? hardBeats() : [];
  if (beats.length > 3) { let n = -1; for (const b of beats) if (b.t <= t + 1e-4) n++; else break; if (n >= 0) return [t - beats[n].t, n]; }
  return [t % 1.15, Math.floor(t / 1.15)];
}
function dreamFx(t, w, h) {
  const [u, n] = dreamBeat(t), g = sizeTo(dreamC, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.drawImage(cv, 0, 0);
  const zoom = (z, dx, dy, a) => { ctx.globalAlpha = a; ctx.drawImage(dreamC, (w - w * z) / 2 + dx * w, (h - h * z) / 2 + dy * h, w * z, h * z); ctx.globalAlpha = 1; };
  const punch = Math.exp(-u / 0.16), base = [1, 1.12, 1.04, 1.2][n % 4];
  zoom(base + 0.1 * punch + 0.015 * Math.min(u, 2), 0, 0, 1);
  if (u < 0.35) zoom(base + 0.22, (n % 2 ? 1 : -1) * 0.04 * (1 - u / 0.35), 0, 0.4 * (1 - u / 0.35)); // the double picture
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,135,70,.75)'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,225,190,${u < 0.12 ? 0.55 * (1 - u / 0.12) : 0})`; ctx.fillRect(0, 0, w, h); ctx.restore();
  const v = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7); v.addColorStop(0, 'rgba(20,5,30,0)'); v.addColorStop(1, 'rgba(20,5,30,.6)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}
