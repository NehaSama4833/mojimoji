
// =====================================================================
// meme drawings: mojimoji's own character, meme cards and movie scenes.
// Everything is drawn by this code, so nothing here belongs to anyone else
// =====================================================================
const INK = '#0d0e0a', LIME = '#8ace00', PINK = '#ff3d9a', SUN = '#ffd400', VIO = '#7c5cff', TAU = Math.PI * 2;
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const backOut = k => { k = clamp(k, 0, 1) - 1; return 1 + 2.9 * k * k * k + 1.9 * k * k; };
const inOut = (u, D) => Math.max(0, backOut(u / 0.24)) * (u > D - 0.16 ? clamp((D - u) / 0.16, 0, 1) : 1);
const fadeInOut = (u, D, a = 0.12, b = 0.25) => clamp(u / a, 0, 1) * clamp((D - u) / b, 0, 1);
// emoji are drawn once, big, and then stamped: much faster than writing them again on every frame
const emoCache = new Map();
function emoPic(e) {
  let c = emoCache.get(e); if (c) return c;
  if (emoCache.size > 40) emoCache.delete(emoCache.keys().next().value);
  c = document.createElement('canvas'); c.width = c.height = 340; const g = c.getContext('2d');
  g.font = `250px ${EMOJI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(e).width, k = Math.min(1, 320 / Math.max(1, w));
  g.translate(170, 182); g.scale(k, k); g.fillStyle = INK; g.fillText(e, 0, 0); emoCache.set(e, c); return c;
}
function emo(g, e, x, y, px, rot = 0, al = 1) { // px: about how tall the emoji is
  if (al <= 0 || px <= 0) return; const s = px * 340 / 285;
  g.save(); g.globalAlpha *= al; g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(emoPic(e), -s / 2, -s / 2, s, s); g.restore();
}
const FONT = { big: p => `400 ${p}px Anton, Impact, "Arial Narrow", sans-serif`, bold: p => `700 ${p}px "Archivo Narrow","Arial Narrow",sans-serif`, plain: p => `500 ${p}px Roboto, Arial, sans-serif`, retro: p => `400 ${p}px VT323, "Courier New", monospace`, type: p => `400 ${p}px "Special Elite", "Courier New", serif` };
function wrapText(g, s, maxW) { const out = []; let cur = ''; for (const w of s.split(/\s+/).filter(Boolean)) { const t = cur ? `${cur} ${w}` : w; if (cur && g.measureText(t).width > maxW) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out.length ? out : ['']; }
function fitLines(g, font, s, maxW, maxL, px, min = 24) { for (;;) { g.font = font(px); const L = wrapText(g, s, maxW); if (px <= min || (L.length <= maxL && L.every(l => g.measureText(l).width <= maxW + 1))) return { L, px }; px = Math.max(min, px * 0.92); } }
function boxPath(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ---- the character: a talking speech bubble. Drawn around 0,0 and about 240 wide ----
const MOODS = {
  laugh: { label: 'Laughing', eyes: 'arc', mouth: 'big', brow: [-4, -8], move: 'bounce', x: 'joy' }, shock: { label: 'Shocked', eyes: 'wide', mouth: 'o', brow: [-22, -20], move: 'shake' },
  cry: { label: 'Crying', eyes: 'wet', mouth: 'wobble', brow: [-14, 4], move: 'slow', x: 'tears' }, angry: { label: 'Angry', eyes: 'dot', mouth: 'grit', brow: [16, -8], move: 'tremble', body: '#ff5a3c', x: 'steam' },
  love: { label: 'In love', eyes: 'heart', mouth: 'smile', brow: [-6, -10], move: 'beat', cheeks: 1, x: 'hearts' }, cool: { label: 'Cool', eyes: 'glass', mouth: 'smirk', brow: null, move: 'nod' },
  dead: { label: 'Dead', eyes: 'x', mouth: 'tongue', brow: null, move: 'fall', body: '#c9d0b8', x: 'soul' }, sus: { label: 'Suspicious', eyes: 'half', mouth: 'flat', brow: [2, -18, 8, 6], move: 'lean' },
  sleepy: { label: 'Sleepy', eyes: 'closed', mouth: 'small', brow: [-2, 0], move: 'slow', body: '#9db7ff', x: 'zzz' }, rich: { label: 'Rich', eyes: 'money', mouth: 'big', brow: [-10, -12], move: 'bounce', body: SUN, x: 'notes' },
  think: { label: 'Thinking', eyes: 'up', mouth: 'side', brow: [-4, -4, -14, -12], move: 'lean', x: 'ask', hands: 'chin' }, party: { label: 'Party', eyes: 'arc', mouth: 'big', brow: null, move: 'dance', body: PINK, x: 'hat', cheeks: 1 },
  sweat: { label: 'Awkward', eyes: 'wide', mouth: 'grit', brow: [-18, -8], move: 'tremble', x: 'drops' }, clap: { label: 'Clapping', eyes: 'arc', mouth: 'smile', brow: [-6, -8], move: 'nod', hands: 'clap', cheeks: 1 },
  palm: { label: 'Facepalm', eyes: 'closed', mouth: 'flat', brow: [4, -2], move: 'slow', hands: 'palm' }, happy: { label: 'Happy', eyes: 'dot', mouth: 'smile', brow: [-6, -8], move: 'nod', cheeks: 1 }
};
function moji(g, mood, t, e = '', text = '') {
  const M = MOODS[mood] || MOODS.happy, body = M.body || LIME, S1 = Math.sin; let dx = 0, dy = 0, rot = 0.03 * S1(t * 2.4), sx = 1, sy = 1;
  if (M.move === 'bounce') { const b = Math.abs(S1(t * 9)); dy = -12 * b; sy = 1 + 0.05 * b; sx = 1 - 0.04 * b; rot = 0.06 * S1(t * 9); }
  else if (M.move === 'shake') { dx = 3.5 * S1(t * 70); dy = 2.5 * Math.cos(t * 61); } else if (M.move === 'tremble') { dx = 2 * S1(t * 84); rot = 0.012 * S1(t * 70); }
  else if (M.move === 'beat') { const b = 0.05 * Math.pow(Math.max(0, S1(t * 8)), 3); sx = sy = 1 + b; } else if (M.move === 'dance') { rot = 0.17 * S1(t * 7); dy = -10 * Math.abs(S1(t * 7)); }
  else if (M.move === 'slow') sy = 1 + 0.02 * S1(t * 2.2); else if (M.move === 'nod') { dy = 5 * S1(t * 6); rot = 0.05 * S1(t * 3); } else if (M.move === 'lean') rot = -0.07 + 0.03 * S1(t * 2.6); else if (M.move === 'fall') rot = 0.26 * backOut(t / 0.5) + 0.02 * S1(t * 3);
  const ell = (x, y, rx, ry, fill, line) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } };
  const pen = (w, ...p) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const heart = (x, y, s, fill, line) => { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } };
  const shape = () => { g.beginPath(); g.moveTo(-70, -92); g.lineTo(70, -92); g.quadraticCurveTo(116, -92, 116, -46); g.lineTo(116, 40); g.quadraticCurveTo(116, 86, 70, 86); g.lineTo(-22, 86); g.lineTo(-74, 132); g.lineTo(-66, 86); g.quadraticCurveTo(-116, 86, -116, 40); g.lineTo(-116, -46); g.quadraticCurveTo(-116, -92, -70, -92); g.closePath(); };
  const hand = (x, y, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); ell(0, 0, 29, 26, '#fff'); ell(0, 0, 22, 19, body, 7); g.restore(); };
  g.save(); g.lineJoin = g.lineCap = 'round'; g.translate(dx, dy); g.rotate(rot); g.scale(sx, sy);
  shape(); g.strokeStyle = '#fff'; g.lineWidth = 27; g.stroke(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); g.fillStyle = body; g.fill();
  g.save(); shape(); g.clip(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-62, -66, 40, 15, -0.35, 0, TAU); g.fill(); g.fillStyle = 'rgba(13,14,10,.1)'; g.fillRect(-130, 62, 260, 40); g.restore();
  if (M.cheeks) { ell(-78, 12, 17, 10, 'rgba(255,61,154,.55)'); ell(78, 12, 17, 10, 'rgba(255,61,154,.55)'); }
  // eyes
  const E = M.eyes, blink = t % 2.6 > 2.5;
  for (const s of [-1, 1]) {
    const x = 42 * s, y = -24;
    if (E === 'dot') { ell(x, y, 14, blink ? 2 : 18, INK); if (!blink) ell(x + 5, y - 7, 5, 5, '#fff'); }
    else if (E === 'wide') { ell(x, y - 2, 27, 29, '#fff', 8); ell(x + 2 * S1(t * 31 + s), y, 8, 8, INK); }
    else if (E === 'arc') { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(x, y + 9, 19, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    else if (E === 'closed') { g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(x, y - 8, 18, Math.PI * 0.14, Math.PI * 0.86); g.stroke(); }
    else if (E === 'heart') heart(x, y, 24 + 5 * Math.pow(Math.max(0, S1(t * 8)), 3), PINK, 7);
    else if (E === 'x') { pen(9, x - 15, y - 15, x + 15, y + 15); pen(9, x + 15, y - 15, x - 15, y + 15); }
    else if (E === 'half') { ell(x, y, 24, 24, '#fff'); ell(x + 11 * clamp(1.6 * S1(t * 2.4), -1, 1), y + 6, 9, 9, INK); g.save(); g.beginPath(); g.arc(x, y, 24, 0, TAU); g.clip(); g.fillStyle = body; g.fillRect(x - 30, y - 30, 60, 29); g.restore(); ell(x, y, 24, 24, null, 7); pen(8, x - 23, y - 1, x + 23, y - 1); }
    else if (E === 'money') { ell(x, y - 2, 27, 28, '#fff', 7); g.fillStyle = '#1d7a2a'; g.font = '700 42px Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₹', x, y + 1); }
    else if (E === 'up') { ell(x, y - 2, 24, 26, '#fff', 7); ell(x + 6, y - 12, 9, 9, INK); }
    else if (E === 'wet') { ell(x, y, 21, 23, INK); ell(x + 6, y - 9, 7, 7, '#fff'); ell(x - 6, y + 7, 5, 5, '#fff'); ell(x, y + 17, 17, 6, '#7fd4ff'); }
  }
  if (E === 'glass') { const d = -150 * (1 - backOut(t / 0.4)); g.save(); g.translate(0, d); g.fillStyle = INK; g.fillRect(-96, -52, 192, 12); for (const s of [-1, 1]) { boxPath(g, s * 46 - 38, -50, 76, 46, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(s * 46 - 22, -42); g.lineTo(s * 46 - 8, -42); g.lineTo(s * 46 - 22, -18); g.lineTo(s * 46 - 30, -18); g.fill(); g.fillStyle = INK; } g.restore(); }
  // eyebrows: [inside, outside] heights, and a second pair when the right one is different
  if (M.brow) { const [a, b, c = a, d = b] = M.brow; pen(9, -26, -60 + a, -62, -62 + b); pen(9, 26, -60 + c, 62, -62 + d); }
  // mouth
  const m = M.mouth, q = (w, x0, y0, cx, cy, x1, y1) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); };
  if (m === 'big') { const o = 30 + 8 * Math.abs(S1(t * 9)); g.beginPath(); g.moveTo(-40, 20); g.quadraticCurveTo(0, 28, 40, 20); g.quadraticCurveTo(36, 24 + o * 1.4, 0, 24 + o * 1.4); g.quadraticCurveTo(-36, 24 + o * 1.4, -40, 20); g.closePath(); g.fillStyle = INK; g.fill(); g.save(); g.clip(); ell(0, 34 + o, 26, 17, body === PINK ? '#ffb3d6' : PINK); g.fillStyle = '#fff'; g.fillRect(-34, 16, 68, 13); g.restore(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); }
  else if (m === 'o') { const o = 1 + 0.08 * S1(t * 24); ell(0, 40, 19 * o, 27 * o, INK); ell(0, 54 * o, 11, 8, PINK); }
  else if (m === 'smile') q(9, -28, 30, 0, 62, 28, 30); else if (m === 'smirk') q(9, -22, 44, 12, 52, 32, 26); else if (m === 'flat') pen(9, -24, 42, 24, 42);
  else if (m === 'small') ell(0, 42, 9 + 2 * S1(t * 2.2), 8 + 3 * S1(t * 2.2), INK);
  else if (m === 'side') q(9, -14, 44, 8, 34, 30, 42);
  else if (m === 'wobble') { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 12; i++) { const x = -32 + i * 5.33, y = 46 - 9 * S1(Math.PI * i / 12) + 4 * S1(i * 1.6 + t * 16); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  else if (m === 'grit') { boxPath(g, -34, 24, 68, 32, 10); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); pen(5, -30, 40, 30, 40); for (const x of [-14, 4, 20]) pen(5, x, 28, x, 52); }
  else if (m === 'tongue') { pen(9, -28, 40, 28, 40); g.beginPath(); g.moveTo(2, 42); g.lineTo(26, 42); g.lineTo(26, 62); g.arc(14, 62, 12, 0, Math.PI); g.closePath(); g.fillStyle = PINK; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); }
  // what's going on around it
  const X = M.x, drop = (x, y, s, c = '#59c4ff') => { g.beginPath(); g.moveTo(x, y - s * 1.5); g.quadraticCurveTo(x + s, y, x + s * 0.8, y + s * 0.3); g.arc(x, y + s * 0.3, s * 0.8, 0, Math.PI); g.quadraticCurveTo(x - s, y, x, y - s * 1.5); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); };
  if (X === 'joy') for (const s of [-1, 1]) { const k = (t * 1.7 + (s > 0 ? 0.5 : 0)) % 1; g.globalAlpha = 1 - k * k; drop(s * (74 + 62 * k), -22 + 46 * k * k, 12); g.globalAlpha = 1; }
  if (X === 'tears') for (const s of [-1, 1]) { g.fillStyle = '#59c4ff'; boxPath(g, s * 44 - 9, -2, 18, 90, 9); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { const y = 4 + (i * 28 + t * 90) % 78; g.beginPath(); g.moveTo(s * 44, y); g.lineTo(s * 44, y + 9); g.stroke(); } }
  if (X === 'steam') for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (t * 1.6 + i * 0.5) % 1; g.globalAlpha = 1 - k; ell(s * (122 + 56 * k), -70 - 22 * k, 13 + 13 * k, 11 + 11 * k, '#fff', 5); g.globalAlpha = 1; }
  if (X === 'hearts') for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i * 0.25) % 1; g.globalAlpha = Math.min(1, (1 - k) * 2); heart([-108, 96, -70, 122][i] + 10 * S1(t * 4 + i), -60 - 100 * k, 10 + i * 2.5, PINK, 5); g.globalAlpha = 1; }
  if (X === 'zzz') { g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1; g.globalAlpha = Math.min(1, k * 5, (1 - k) * 3); g.font = FONT.big(28 + 34 * k); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeText('Z', 92 + 54 * k, -84 - 88 * k); g.fillStyle = INK; g.fillText('Z', 92 + 54 * k, -84 - 88 * k); } g.globalAlpha = 1; }
  if (X === 'soul') { const k = clamp((t - 0.35) / 1.4, 0, 1); if (k > 0) emo(g, '👻', -30 + 14 * S1(t * 5), -110 - 80 * k, 62, 0.15 * S1(t * 4), 0.9 * (1 - k * 0.5)); }
  if (X === 'notes') for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i * 0.25) % 1; emo(g, '💸', [-140, 134, -96, 100][i], -120 + 240 * k, 46, S1(t * 3 + i), Math.min(1, k * 6, (1 - k) * 5)); }
  if (X === 'ask') { g.save(); g.translate(104, -122 + 5 * S1(t * 4)); g.rotate(0.16); g.font = FONT.big(74); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#fff'; g.lineWidth = 16; g.strokeText('?', 0, 0); g.fillStyle = PINK; g.fillText('?', 0, 0); g.restore(); }
  if (X === 'hat') { g.beginPath(); g.moveTo(-40, -92); g.lineTo(6, -178); g.lineTo(46, -96); g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 20; g.stroke(); g.fillStyle = SUN; g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); ell(6, -178, 15, 15, VIO, 7); const r = mulberry32(4); for (let i = 0; i < 12; i++) { const a = r() * TAU, k = (t * 0.9 + r()) % 1; g.save(); g.globalAlpha = 1 - k; g.translate(Math.cos(a) * (100 + 90 * k), -60 + Math.sin(a) * (70 + 80 * k) + 90 * k * k); g.rotate(t * 5 + i); g.fillStyle = [LIME, SUN, VIO, '#fff'][i % 4]; g.fillRect(-7, -4, 14, 8); g.restore(); } }
  if (X === 'drops') for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; g.globalAlpha = 1 - k * k; drop([-92, 88, 66][i], -64 + 60 * k, 9); g.globalAlpha = 1; }
  if (M.hands === 'chin') hand(16, 88, -0.4);
  if (M.hands === 'clap') { const c = Math.pow(Math.abs(S1(t * 10)), 0.7); hand(-16 - 34 * c, 100, 0.5); hand(16 + 34 * c, 100, -0.5); if (c < 0.35) for (const a of [-2.4, -1.57, -0.74]) pen(6, Math.cos(a) * 40, 88 + Math.sin(a) * 36, Math.cos(a) * 58, 88 + Math.sin(a) * 54); }
  if (M.hands === 'palm') { const k = backOut(t / 0.35); g.save(); g.translate(4, 130 * (1 - k)); g.rotate(-0.1); for (const [w, c] of [[34, INK], [20, body]]) { g.strokeStyle = c; g.lineWidth = w; for (const [x, y] of [[-42, -56], [-15, -70], [13, -70], [40, -56]]) { g.beginPath(); g.moveTo(x * 0.8, 0); g.lineTo(x, y); g.stroke(); } g.beginPath(); g.moveTo(46, 14); g.lineTo(72, -8); g.stroke(); } ell(0, 6, 46, 34, body, 7); g.fillStyle = body; g.fillRect(-34, -22, 66, 26); g.restore(); }
  // holding something
  if (e) { const b = 5 * S1(t * 5); emo(g, e, 6, 112 + b, 128, 0.08 * S1(t * 4)); hand(-62, 124 + b, 0.4); hand(74, 124 + b, -0.4); }
  else if (text) {
    const s = text.toUpperCase(); g.save(); g.translate(0, 132); g.rotate(-0.05 + 0.03 * S1(t * 3)); const f = fitLines(g, FONT.big, s, 330, 2, 76, 26), bw = Math.max(170, ...f.L.map(l => g.measureText(l).width)) + 56, bh = f.L.length * f.px * 1.18 + 34;
    boxPath(g, -bw / 2, -bh / 2, bw, bh, 14); g.strokeStyle = '#fff'; g.lineWidth = 24; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; f.L.forEach((l, i) => g.fillText(l, 0, (i - (f.L.length - 1) / 2) * f.px * 1.18 + 3));
    hand(-bw / 2 + 6, 2, 0.3); hand(bw / 2 - 6, 2, -0.3); g.restore();
  }
  g.restore();
}

// ---- meme cards. They draw around 0,0, and the short side of the video is 1000 wide. Each gives back half its size ----
const textBox = (g, u, o, e) => { // a white label, the way people write on top of reels
  g.font = FONT.bold(74); const W0 = e ? 720 : 800, f = fitLines(g, FONT.bold, o.text, W0, 4, 74, 34), lh = f.px * 1.16, tw = Math.max(...f.L.map(l => g.measureText(l).width)), bw = tw + 68 + (e ? f.px * 1.25 : 0), bh = f.L.length * lh + 44;
  boxPath(g, -bw / 2, -bh / 2, bw, bh, 26); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18 * o.k; g.fill(); g.shadowColor = 'transparent'; g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle';
  f.L.forEach((l, i) => g.fillText(l, -bw / 2 + 34, (i - (f.L.length - 1) / 2) * lh + 4)); if (e) emo(g, e, bw / 2 - 34 - f.px * 0.5, (f.L.length - 1) / 2 * lh, f.px * 0.98, 0.12 * Math.sin(u * 9)); return [bw / 2, bh / 2];
};
const CARDS = {
  said: { label: 'Bro really said', d: 2, snd: 'boom', at: 'top', alts: ['bro really said “~”', 'not the “~” 😭', 'bhai ne sach me bola “~”', 'nobody: … me: “~”'], draw: (g, u, D, o) => { const s = inOut(u, D); g.scale(s, s); return textBox(g, u, o, '💀'); } },
  pov: { label: 'POV', d: 3, snd: 'pop', at: 'top', alts: ['POV: you just heard “~”', 'me every time someone says “~”', 'jab koi “~” bole…', 'wait for it…'], draw: (g, u, D, o) => { const s = inOut(u, D); g.scale(s, s); return textBox(g, u, o); } },
  aura: { label: 'Aura', d: 1.8, snd: 'ding', at: 'mid', alts: ['+1000 aura', '-1000 aura', '+100 respect', '+50 IQ'], draw: (g, u, D, o) => {
    const p = o.text.match(/^([+-−–]?)(\d+)(.*)$/), neg = p && /[-−–]/.test(p[1]), n = p ? Math.round(+p[2] * clamp(u / 0.55, 0, 1)) : 0, s = p ? `${neg ? '−' : '+'}${n}${p[3]}` : o.text, k = inOut(u, D) * (1 + 0.08 * Math.max(0, 1 - Math.abs(u - 0.6) / 0.12));
    g.translate(0, (neg ? 60 : -60) * u / D); g.scale(k, k); const f = fitLines(g, FONT.big, s, 880, 1, 180, 60); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = f.px * 0.2; g.strokeText(s, 0, 0); g.shadowColor = neg ? '#ff2b2b' : LIME; g.shadowBlur = 40 * o.k; g.fillStyle = neg ? '#ff4d3d' : '#d9ff66'; g.fillText(s, 0, 0); g.shadowColor = 'transparent';
    const w = g.measureText(s).width / 2; for (let i = 0; i < 6; i++) { const a = i * 1.05 + u * 1.4; emo(g, neg ? '📉' : '✨', Math.cos(a) * (w + 40), Math.sin(a) * 130, 58, 0, clamp(u * 3, 0, 1) * (0.6 + 0.4 * Math.sin(u * 9 + i))); } return [w + 40, f.px * 0.7]; } },
  ach: { label: 'Achievement', d: 2.6, snd: 'ding', at: 'top', alts: ['said “~” out loud', 'did the bare minimum', 'survived Monday', 'padhai ki 5 minute'], draw: (g, u, D, o) => {
    const i = backOut(u / 0.3) * clamp((D - u) / 0.2, 0, 1), k = clamp((u - 0.28) / 0.25, 0, 1) * clamp((D - 0.2 - u) / 0.15, 0, 1); g.font = FONT.bold(58); const f = fitLines(g, FONT.bold, o.text, 600, 2, 58, 34), tw = Math.max(420, ...f.L.map(l => g.measureText(l).width)), full = tw + 230, w = 150 + (full - 150) * k, h = 92 + f.L.length * f.px * 1.08;
    g.translate(0, -340 * (1 - i)); boxPath(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = '#1b1e16'; g.fill(); g.strokeStyle = LIME; g.lineWidth = 7; g.stroke(); g.beginPath(); g.arc(-w / 2 + h / 2, 0, h / 2 - 15, 0, TAU); g.fillStyle = SUN; g.fill(); emo(g, '🏆', -w / 2 + h / 2, 0, h * 0.5, 0.15 * Math.sin(u * 8));
    g.save(); boxPath(g, -w / 2, -h / 2, w, h, h / 2); g.clip(); g.globalAlpha = k; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = FONT.plain(34); g.fillStyle = LIME; const tx = -full / 2 + h + 14; g.fillText('Achievement unlocked', tx, -h / 2 + 56); g.font = FONT.bold(f.px); g.fillStyle = '#fff'; f.L.forEach((l, j) => g.fillText(l, tx, -h / 2 + 62 + (j + 0.86) * f.px * 1.08)); g.restore(); return [w / 2, h / 2]; } },
  later: { label: '2 hours later', d: 1.6, snd: 'boing', full: true, alts: ['2 hours later', '10 saal baad', 'the next day', 'meanwhile'], draw: (g, u, D, o) => {
    const { W, H } = o, R = Math.hypot(W, H), n = 18; g.fillStyle = PINK; g.fillRect(-W / 2, -H / 2, W, H); g.fillStyle = '#ff74b8'; for (let i = 0; i < n; i += 2) { const a = i * TAU / n + u * 0.35; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(Math.cos(a + TAU / n) * R, Math.sin(a + TAU / n) * R); g.fill(); }
    const r = mulberry32(3); for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * W, y = (r() - 0.5) * H, s = 34 + r() * 60; if (Math.abs(y) < H * 0.24 && Math.abs(x) < W * 0.4) continue; g.fillStyle = [SUN, LIME, VIO][i % 3]; g.beginPath(); g.arc(x, y + 12 * Math.sin(u * 3 + i), s, 0, TAU); g.fill(); }
    const ws = o.text.toUpperCase().split(/\s+/).filter(Boolean), rows = ws.length <= 3 ? ws : null; g.font = FONT.big(200); const L = rows || wrapText(g, o.text.toUpperCase(), W * 0.86), k = backOut(u / 0.25), fs = Math.min(300, H * 0.56 / L.length / 1.12, ...L.map(l => 200 * W * 0.82 / Math.max(1, g.measureText(l).width)));
    g.scale(k, k); g.font = FONT.big(fs); g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round'; L.forEach((l, i) => { let x = -g.measureText(l).width / 2; const y = (i - (L.length - 1) / 2) * fs * 1.14; [...l].forEach((c, j) => { const cw = g.measureText(c).width; g.save(); g.translate(x + cw / 2, y + fs * 0.03 * Math.sin(u * 7 + j + i * 2)); g.rotate(0.05 * Math.sin(j * 2.3 + i + u * 4)); g.strokeStyle = INK; g.lineWidth = fs * 0.15; g.strokeText(c, -cw / 2, fs * 0.05); g.strokeText(c, -cw / 2, 0); g.fillStyle = SUN; g.fillText(c, -cw / 2, 0); g.restore(); x += cw; }); }); return [W / 2, H / 2]; } },
  stamp: { label: 'Stamp', d: 1.6, snd: 'boom', at: 'mid', alts: ['REJECTED', 'APPROVED', 'SCAM', 'NAHI', 'LEGEND'], draw: (g, u, D, o) => {
    const k = u < 0.12 ? 2.8 - 1.8 * (u / 0.12) : 1 + 0.05 * Math.max(0, 1 - (u - 0.12) / 0.1), s = o.text.toUpperCase(), good = /APPROV|LEGEND|PASS|WIN|YES|HAAN/.test(s), c = good ? '#19a53a' : '#f0271f'; g.globalAlpha *= clamp(u / 0.08, 0, 1) * clamp((D - u) / 0.2, 0, 1); g.rotate(-0.2 + (u > 0.12 && u < 0.3 ? 0.03 * Math.sin(u * 90) : 0)); g.scale(k, k);
    const f = fitLines(g, FONT.big, s, 720, 2, 190, 60), tw = Math.max(...f.L.map(l => g.measureText(l).width)), w = tw + 90, h = f.L.length * f.px * 1.12 + 50; boxPath(g, -w / 2, -h / 2, w, h, 22); g.fillStyle = 'rgba(255,255,255,.93)'; g.fill(); g.strokeStyle = c; g.lineWidth = 17; g.stroke(); boxPath(g, -w / 2 + 19, -h / 2 + 19, w - 38, h - 38, 12); g.lineWidth = 5; g.stroke();
    g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; f.L.forEach((l, i) => g.fillText(l, 0, (i - (f.L.length - 1) / 2) * f.px * 1.12 + 5)); return [w / 2, h / 2]; } },
  load: { label: 'Brain loading', d: 2.4, snd: 'cricket', at: 'mid', alts: ['Brain loading…', 'Finding motivation…', 'Processing “~”…', 'Dimaag load ho raha hai…'], draw: (g, u, D, o) => {
    const s = inOut(u, D), p = u < 0.7 ? 99 * Math.pow(u / 0.7, 0.6) : 99, f = fitLines(g, FONT.bold, o.text, 700, 2, 66, 36), h = 170 + f.L.length * f.px * 1.15; g.scale(s, s); boxPath(g, -400, -h / 2, 800, h, 34); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 20 * o.k; g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; f.L.forEach((l, i) => g.fillText(l, -350, -h / 2 + 34 + (i + 0.85) * f.px * 1.15)); const y = h / 2 - 82; boxPath(g, -350, y, 590, 40, 20); g.fillStyle = '#dfe3d2'; g.fill(); boxPath(g, -350, y, Math.max(40, 590 * p / 100), 40, 20); g.fillStyle = LIME; g.fill(); g.fillStyle = INK; g.font = FONT.bold(50); g.textAlign = 'right'; g.fillText(`${Math.floor(p)}%`, 352, y + 37); return [400, h / 2]; } },
  error: { label: 'Error pop-ups', d: 1.9, snd: 'wrong', at: 'mid', alts: ['Brain not found', '“~” is not responding', 'Salary not found', 'Dimaag kaam nahi kar raha'], draw: (g, u, D, o) => {
    const n = Math.min(6, 1 + Math.floor(u / 0.13)), f = fitLines(g, FONT.retro, o.text, 440, 3, 66, 40), h = 190 + f.L.length * f.px * 0.95; g.globalAlpha *= clamp((D - u) / 0.12, 0, 1); g.translate(-90, -110);
    for (let i = 0; i < n; i++) { const a = clamp((u - i * 0.13) / 0.06, 0, 1); g.save(); g.translate(i * 38, i * 46); g.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a); g.fillStyle = '#e9e7da'; g.fillRect(-310, -h / 2, 620, h); g.strokeStyle = INK; g.lineWidth = 7; g.strokeRect(-310, -h / 2, 620, h); g.fillStyle = VIO; g.fillRect(-306, -h / 2 + 4, 612, 58); g.fillStyle = '#fff'; g.font = FONT.retro(46); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Uh oh', -286, -h / 2 + 35); g.fillStyle = '#ff5a5a'; g.fillRect(252, -h / 2 + 13, 40, 40); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(262, -h / 2 + 23); g.lineTo(282, -h / 2 + 43); g.moveTo(282, -h / 2 + 23); g.lineTo(262, -h / 2 + 43); g.stroke();
      emo(g, '⚠️', -236, 0, 88); g.fillStyle = INK; g.font = FONT.retro(f.px); f.L.forEach((l, j) => g.fillText(l, -166, -h / 2 + 92 + (j + 0.5) * f.px * 0.95)); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(-60, h / 2 - 76, 120, 54); g.font = FONT.retro(44); g.textAlign = 'center'; g.fillText('OK', 0, h / 2 - 47); g.restore(); } return [420, h / 2 + 150]; } },
  battery: { label: 'Low battery', d: 2.2, snd: 'wrong', at: 'top', alts: ['Social battery 1%', 'Patience 1%', 'Motivation 1%', 'Bank balance 1%'], draw: (g, u, D, o) => {
    const s = inOut(u, D), f = fitLines(g, FONT.bold, o.text, 460, 2, 64, 36), h = 210; g.scale(s, s); boxPath(g, -390, -h / 2, 780, h, 44); g.fillStyle = 'rgba(250,250,246,.97)'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 24 * o.k; g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = INK; g.lineWidth = 10; boxPath(g, -340, -48, 176, 96, 20); g.stroke(); boxPath(g, -158, -20, 16, 40, 6); g.fillStyle = INK; g.fill(); if (u % 0.7 < 0.42) { boxPath(g, -325, -33, 26, 66, 8); g.fillStyle = '#f0271f'; g.fill(); }
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = FONT.bold(f.px); f.L.forEach((l, i) => g.fillText(l, -110, (i - (f.L.length - 1) / 2) * f.px * 1.1 + 4)); return [390, h / 2]; } },
  news: { label: 'Breaking news', d: 3, snd: 'tense', at: 'low', alts: ['Local person says “~”', 'Student opens book for first time', 'Mummy found the marksheet', 'Expert says: “~”'], draw: (g, u, D, o) => {
    const k = 1 - Math.pow(1 - clamp(u / 0.3, 0, 1), 3), x = -1000 * (1 - k) - 1000 * Math.pow(clamp((u - D + 0.25) / 0.25, 0, 1), 2), W = Math.min(o.W, 1100) * 0.94, f = fitLines(g, FONT.bold, o.text, W - 60, 2, 70, 38), h = f.L.length * f.px * 1.14 + 36; g.translate(x, 0);
    g.fillStyle = '#d3140f'; g.fillRect(-W / 2, -h / 2 - 84, 440, 84); g.fillStyle = '#fff'; g.font = FONT.big(56); g.textAlign = 'left'; g.textBaseline = 'middle'; if (u % 0.8 < 0.62) g.fillText('BREAKING NEWS', -W / 2 + 28, -h / 2 - 39, 390); g.fillStyle = '#fff'; g.fillRect(-W / 2, -h / 2, W, h); g.fillStyle = INK; g.font = FONT.bold(f.px); f.L.forEach((l, i) => g.fillText(l, -W / 2 + 28, -h / 2 + 20 + (i + 0.5) * f.px * 1.14));
    g.fillStyle = SUN; g.fillRect(-W / 2, h / 2, W, 50); g.save(); g.beginPath(); g.rect(-W / 2, h / 2, W, 50); g.clip(); g.fillStyle = INK; g.font = FONT.bold(34); const s = 'More at 9   •   Nobody is safe   •   Neighbours are shocked   •   ', tw = g.measureText(s).width; for (let q = -(u * 150 % tw); q < W; q += tw) g.fillText(s, -W / 2 + q, h / 2 + 26); g.restore(); return [W / 2, h / 2 + 70]; } },
  failed: { label: 'Mission failed', d: 2.2, snd: 'womp', full: true, alts: ['Mission failed', 'Diet failed', 'Plan cancelled', 'Exam failed'], draw: (g, u, D, o) => {
    const { W, H } = o, a = fadeInOut(u, D, 0.15, 0.25), z = 1 + 0.07 * u / D; g.save(); g.globalAlpha *= a; g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(-W / 2, -H / 2, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(150,40,40,.55)'; g.fillRect(-W / 2, -H / 2, W, H); g.restore(); g.globalAlpha *= a; g.scale(z, z);
    const s = o.text.toUpperCase(), f = fitLines(g, FONT.big, s, Math.min(W * 0.86, 1100), 2, 200, 60), h = f.L.length * f.px * 1.16 + 60; g.fillStyle = 'rgba(8,8,8,.72)'; g.fillRect(-W, -h / 2, W * 2, h); g.fillStyle = '#ff2f26'; g.textAlign = 'center'; g.textBaseline = 'middle'; f.L.forEach((l, i) => g.fillText(l, 0, (i - (f.L.length - 1) / 2) * f.px * 1.16 + 6)); return [W / 2, H / 2]; } },
  wanted: { label: 'Wanted poster', d: 2.4, snd: 'drum', at: 'mid', pic: true, alts: ['For being too funny', 'For saying “~”', 'Eats and never pays', 'Udhaar nahi chukaya'], draw: (g, u, D, o) => {
    const s = u < 0.14 ? 2.4 - 1.4 * (u / 0.14) : u > D - 0.16 ? clamp((D - u) / 0.16, 0, 1) : 1; g.globalAlpha *= clamp(u / 0.08, 0, 1); g.rotate(0.05 + 0.012 * Math.sin(u * 4)); g.scale(s, s); g.fillStyle = '#ecd6a4'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30 * o.k; g.fillRect(-300, -410, 600, 820); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(110,70,25,.55)'; g.lineWidth = 10; g.strokeRect(-278, -388, 556, 776);
    g.fillStyle = '#3b230c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT.big(140); g.fillText('WANTED', 0, -296, 500); if (o.pic) { g.drawImage(o.pic, -215, -208, 430, 380); g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = '#9a6a2e'; g.globalAlpha *= 0.85; g.fillRect(-215, -208, 430, 380); g.restore(); } g.strokeStyle = '#3b230c'; g.lineWidth = 9; g.strokeRect(-215, -208, 430, 380);
    const f = fitLines(g, FONT.type, o.text, 510, 2, 42, 24); g.fillStyle = '#3b230c'; f.L.forEach((l, i) => g.fillText(l, 0, 222 + i * f.px * 1.08 + (2 - f.L.length) * 18)); g.font = FONT.big(74); g.fillText('REWARD ₹10', 0, 346, 480); return [300, 410]; } },
  judges: { label: 'Judges', d: 2.4, snd: 'tada', at: 'low', alts: ['10 10 10', '10 9 2', '0 0 1', '100 100 100'], draw: (g, u, D, o) => {
    const n = o.text.split(/[\s,]+/).filter(Boolean).slice(0, 3); g.translate(0, 70); n.forEach((s, i) => { const v = parseFloat(s), k = backOut((u - i * 0.16) / 0.3) * clamp((D - u) / 0.18, 0, 1); if (u < i * 0.16) return; g.save(); g.translate((i - (n.length - 1) / 2) * 300, 40 + 420 * (1 - k)); g.save(); g.translate(64, -190); g.rotate(0.1 * Math.sin(u * 6 + i)); g.strokeStyle = '#fff'; g.lineWidth = 32; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 60); g.lineTo(-10, 170); g.stroke(); g.strokeStyle = '#7a4a1c'; g.lineWidth = 18; g.stroke(); g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, 80, 0, TAU); g.fillStyle = v >= 5 ? '#fff' : '#ffd9d6'; g.fill(); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.fillStyle = v >= 5 ? INK : '#d3140f'; g.font = FONT.big(s.length > 2 ? 62 : 92); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 5, 130); g.restore(); g.scale(0.92, 0.92); moji(g, v >= 9 ? ['party', 'love', 'clap'][i] : v >= 5 ? 'happy' : ['sus', 'dead', 'angry'][i], u + i, '', ''); g.restore(); }); return [430, 250]; } }
};

// ---- movie scenes and effects: they change the whole picture. k says how strongly (0…1) ----
const FXS = {
  zoom: { label: 'Zoom in', d: 1.25, snd: 'boom', cam: (u, D, k, ev) => ({ k, z: 1 + (ev.face ? clamp(0.33 / Math.max(0.12, ev.s), 1.4, 2.6) - 1 : 0.6) * k, sh: 0.9 * k }) },
  shake: { label: 'Shake', d: 0.7, snd: 'boom', cam: (u, D, k) => ({ k, z: 1 + 0.06 * k, x: null, y: null, sh: 1.8 * k }) },
  freeze: { label: 'Freeze', d: 1.1, snd: 'scratch' },
  focus: { label: 'Focus lines', d: 1.2, snd: 'whoosh', cam: (u, D, k) => ({ k, z: 1 + 0.45 * k, sh: 0.5 * k }) },
  glitch: { label: 'Glitch', d: 0.8, snd: 'scratch' },
  shades: { label: 'Cool shades', d: 2.2, snd: 'drum', aim: true }, circle: { label: 'Red circle', d: 1.8, snd: 'pop', aim: true }, spot: { label: 'Spotlight', d: 2, snd: 'tense', aim: true },
  confetti: { label: 'Confetti', d: 2, snd: 'tada' },
  hero: { label: 'Hero entry', scene: true, d: 2.6, snd: 'epic', cam: (u, D, k) => ({ k: k * 0.6, z: 1 + 0.08 * k + 0.2 * u / D * k, sh: u < 0.3 ? 1.2 * k : 0 }) },
  romance: { label: 'Love scene', scene: true, d: 2.8, snd: 'harp', cam: (u, D, k) => ({ k: k * 0.5, z: 1 + 0.05 * k + 0.12 * u / D * k, sh: 0 }) },
  sadrain: { label: 'Sad scene', scene: true, d: 2.8, snd: 'sad', cam: (u, D, k) => ({ k: k * 0.5, z: 1 + 0.04 * k + 0.14 * u / D * k, sh: 0 }) },
  villain: { label: 'Villain', scene: true, d: 2.2, snd: 'tense', cam: (u, D, k) => ({ k: k * 0.8, z: 1 + 0.1 * k + 0.35 * u / D * k, sh: 0.25 * k }) },
  horror: { label: 'Horror', scene: true, d: 2.2, snd: 'tense', cam: (u, D, k) => ({ k: k * 0.6, z: 1 + 0.25 * u / D * k, sh: 0.5 * k }) },
  action: { label: 'Action', scene: true, d: 1.7, snd: 'boom', cam: (u, D, k) => ({ k: k * 0.4, z: 1 + 0.12 * k, sh: 3 * k * Math.exp(-u * 2.4) }) },
  oldfilm: { label: 'Old film', scene: true, d: 2.6, snd: '', cam: (u, D, k) => ({ k: 0, z: 1.03, sh: 0.25 * k }) }
};
const fxC = document.createElement('canvas'), fxT = document.createElement('canvas');
const wash = (g, op, col, w, h) => { g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; };
function vignette(g, w, h, rgb, a, r0 = 0.3, cx = w / 2, cy = h / 2) { const R = Math.hypot(w, h) / 2, q = g.createRadialGradient(cx, cy, R * r0, cx, cy, R * 1.05); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(1, `rgba(${rgb},${a})`); g.fillStyle = q; g.fillRect(0, 0, w, h); }
function bars(g, w, h, k, f = 0.105) { const b = h * f * k; g.fillStyle = '#000'; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b + 1); }
// at: where the face is (or where you dragged it), and about how tall it is
function drawFx(g, fx, u, D, w, h, at, src) {
  const k = fadeInOut(u, D, 0.12, 0.25), m = Math.min(w, h), rnd = mulberry32(77); g.save();
  if (fx === 'hero') {
    wash(g, 'soft-light', `rgba(255,140,20,${0.85 * k})`, w, h); wash(g, 'multiply', `rgba(255,190,120,${0.5 * k})`, w, h); vignette(g, w, h, '20,6,0', 0.75 * k, 0.35);
    const x = -w * 0.6 + w * 2.2 * clamp((u - 0.1) / 0.8, 0, 1), q = g.createLinearGradient(x - w * 0.3, 0, x + w * 0.3, h * 0.12); q.addColorStop(0, 'rgba(255,220,150,0)'); q.addColorStop(0.5, `rgba(255,230,170,${0.55 * k})`); q.addColorStop(1, 'rgba(255,220,150,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) { const sp = 0.16 + rnd() * 0.35, p = (rnd() + u * sp) % 1, x2 = (rnd() * 1.2 - 0.1 + 0.05 * Math.sin(u * 3 + i)) * w, r = m * (0.003 + rnd() * 0.007); g.globalAlpha = k * Math.min(1, p * 5, (1 - p) * 2); g.fillStyle = i % 3 ? '#ffb43c' : '#fff0b8'; g.beginPath(); g.arc(x2, h * (1 - p), r, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; bars(g, w, h, k);
  } else if (fx === 'romance') {
    wash(g, 'soft-light', `rgba(255,120,180,${0.8 * k})`, w, h); wash(g, 'screen', `rgba(255,150,190,${0.16 * k})`, w, h); vignette(g, w, h, '255,225,238', 0.8 * k, 0.45);
    for (let i = 0; i < 26; i++) { const sp = 0.2 + rnd() * 0.25, p = (rnd() + u * sp) % 1.1, x = (rnd() + 0.08 * Math.sin(u * 2 + i * 1.7)) * w, s = m * (0.018 + rnd() * 0.022); g.save(); g.globalAlpha = k * 0.95; g.translate(x, (p - 0.05) * h); g.rotate(u * (rnd() * 3 - 1.5) + i); g.scale(1, 0.55 + 0.45 * Math.sin(u * 3 + i)); g.fillStyle = ['#ff8fbb', '#ffc2d9', '#ff5f9e'][i % 3]; g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 1.1, s * 0.2, -s * 0.8, -s, 0, -s * 0.55); g.bezierCurveTo(s * 0.8, -s, s * 1.1, s * 0.2, 0, s); g.fill(); g.restore(); }
  } else if (fx === 'sadrain') {
    wash(g, 'saturation', `rgba(128,128,128,${0.85 * k})`, w, h); wash(g, 'multiply', `rgba(110,140,190,${0.8 * k})`, w, h); vignette(g, w, h, '4,8,20', 0.7 * k, 0.3); g.strokeStyle = `rgba(215,230,255,${0.5 * k})`; g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const z = 0.5 + rnd() * 0.8, p = (rnd() + u * 1.5 * z) % 1.15 - 0.1, x = rnd() * w * 1.1, l = h * 0.055 * z; g.lineWidth = m * 0.0028 * z; g.beginPath(); g.moveTo(x - p * h * 0.06, p * h); g.lineTo(x - p * h * 0.06 - l * 0.06, p * h + l); g.stroke(); } bars(g, w, h, k);
  } else if (fx === 'villain') {
    wash(g, 'saturation', `rgba(128,128,128,${0.45 * k})`, w, h); wash(g, 'multiply', `rgba(200,30,40,${0.72 * k})`, w, h); vignette(g, w, h, '10,0,0', 0.92 * k, 0.22, at[0], at[1]); const f = Math.max(0, 1 - Math.abs(u - 0.4) / 0.07, 1 - Math.abs(u - 0.62) / 0.05) * k;
    if (f > 0) { wash(g, 'screen', `rgba(200,215,255,${0.5 * f})`, w, h); g.strokeStyle = `rgba(240,245,255,${f})`; g.lineJoin = 'round'; let x = w * (u < 0.5 ? 0.2 : 0.8), y = 0; g.lineWidth = m * 0.011; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 8; i++) { x += (rnd() - 0.5) * w * 0.16; y += h * 0.07; g.lineTo(x, y); } g.stroke(); } bars(g, w, h, k);
  } else if (fx === 'horror') {
    const f = 0.85 + 0.15 * Math.sin(u * 47) * Math.sin(u * 13); wash(g, 'saturation', `rgba(128,128,128,${0.8 * k})`, w, h); wash(g, 'multiply', `rgba(95,150,115,${0.85 * k * f})`, w, h); vignette(g, w, h, '0,0,0', 0.96 * k * f, 0.1, at[0], at[1]);
    if ((u * 10 | 0) % 7 === 3) { const y = rnd() * h; g.fillStyle = `rgba(210,255,225,${0.18 * k})`; g.fillRect(0, (y + u * h * 2) % h, w, h * 0.012); }
  } else if (fx === 'action') {
    const f = Math.exp(-u * 6); wash(g, 'overlay', `rgba(255,130,20,${0.6 * k})`, w, h); vignette(g, w, h, '60,12,0', 0.7 * k, 0.4); wash(g, 'screen', `rgba(255,205,120,${0.9 * f})`, w, h); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, sp = m * (0.5 + rnd() * 1.5), x = w / 2 + Math.cos(a) * sp * u, y = h * 0.55 + Math.sin(a) * sp * u + m * 0.75 * u * u, s = m * (0.006 + rnd() * 0.02); g.save(); g.globalAlpha = clamp(1.5 - u, 0, 1); g.translate(x, y); g.rotate(u * 9 * (rnd() - 0.5) + i); g.fillStyle = i % 3 === 0 ? '#ffd35a' : i % 3 === 1 ? '#ff7a1a' : '#2a1a12'; g.beginPath(); g.moveTo(-s, -s * 0.6); g.lineTo(s * 1.2, -s * 0.2); g.lineTo(-s * 0.3, s); g.fill(); g.restore(); }
  } else if (fx === 'oldfilm') {
    const q = Math.floor(u * 14), r = mulberry32(q + 5); wash(g, 'saturation', `rgba(128,128,128,${k})`, w, h); wash(g, 'multiply', `rgba(238,212,160,${k})`, w, h); wash(g, 'screen', `rgba(60,48,30,${0.35 * k})`, w, h); if (r() < 0.5) wash(g, 'multiply', `rgba(190,190,190,${0.35 * k})`, w, h); vignette(g, w, h, '15,8,0', 0.92 * k, 0.4);
    g.globalAlpha = k; for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,250,230,${0.2 + 0.4 * r()})`; g.lineWidth = m * 0.0022; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 6, h); g.stroke(); } for (let i = 0; i < 9; i++) { g.fillStyle = r() < 0.5 ? 'rgba(15,10,0,.7)' : 'rgba(255,250,235,.7)'; g.beginPath(); g.ellipse(r() * w, r() * h, m * 0.004 * (0.4 + r()), m * 0.007 * r(), r() * 3, 0, TAU); g.fill(); }
    const c = clamp((u - D + 0.45) / 0.4, 0, 1); if (c > 0) { g.globalAlpha = 1; g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, w, h); g.arc(at[0], at[1], Math.max(0.1, Math.hypot(w, h) * 0.62 * Math.pow(1 - c, 1.6)), 0, TAU, true); g.fill('evenodd'); }
  } else if (fx === 'focus') {
    const r = mulberry32(Math.floor(u * 16) + 9), R = Math.hypot(w, h); g.globalAlpha = k; g.fillStyle = 'rgba(8,8,8,.92)';
    for (let i = 0; i < 70; i++) { const a = i / 70 * TAU + r() * 0.05, in0 = R * (0.27 + r() * 0.13), b = 0.012 + r() * 0.03; g.beginPath(); g.moveTo(at[0] + Math.cos(a) * in0, at[1] + Math.sin(a) * in0); g.lineTo(at[0] + Math.cos(a - b) * R * 1.4, at[1] + Math.sin(a - b) * R * 1.4); g.lineTo(at[0] + Math.cos(a + b) * R * 1.4, at[1] + Math.sin(a + b) * R * 1.4); g.fill(); } if (u < 0.1) { g.globalAlpha = 0.7 * (1 - u / 0.1); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  } else if (fx === 'glitch') {
    const r = mulberry32(Math.floor(u * 18) + 21), W = Math.max(2, Math.round(w / 2)), H = Math.max(2, Math.round(h / 2)); sizeTo(fxC, W, H).drawImage(src, 0, 0, W, H);
    for (const [col, s] of [['#ff0040', -1], ['#00e5ff', 1]]) { const c = sizeTo(fxT, W, H); c.globalCompositeOperation = 'source-over'; c.drawImage(fxC, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, W, H); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.5 * k; g.drawImage(fxT, s * w * 0.022 * (0.5 + r()), 0, w, h); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; for (let i = 0; i < 8; i++) { const y = r() * H, hh = H * (0.015 + r() * 0.07), d = (r() - 0.5) * w * 0.3 * k; g.drawImage(fxC, 0, y, W, hh, d, y * h / H, w, hh * h / H); if (r() < 0.25) { g.fillStyle = [LIME, PINK, VIO][i % 3]; g.globalAlpha = 0.75 * k; g.fillRect(r() * w, y * h / H, w * r() * 0.4, hh * h / H * 0.4); g.globalAlpha = 1; } }
  } else if (fx === 'spot') { const R = Math.max(at[2] * 0.95, m * 0.2), q = g.createRadialGradient(at[0], at[1], R * 0.8, at[0], at[1], R * 1.25); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, `rgba(0,0,0,${0.86 * k})`); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  else if (fx === 'confetti') for (let i = 0; i < 90; i++) { const sp = 0.45 + rnd() * 0.5, y = -0.25 * rnd() + u * sp - 0.04, x = rnd() + 0.05 * Math.sin(u * 4 + i), s = m * (0.011 + rnd() * 0.013); g.save(); g.globalAlpha = clamp((D - u) / 0.3, 0, 1); g.translate(x * w, y * h); g.rotate(u * 6 * (rnd() - 0.5) + i); g.scale(1, Math.sin(u * 8 + i)); g.fillStyle = [LIME, PINK, SUN, VIO, '#fff', '#19d3c5'][i % 6]; g.fillRect(-s, -s * 0.55, s * 2, s * 1.1); g.restore(); }
  else if (fx === 'circle') {
    const R = Math.max(at[2] * 0.78, m * 0.17), p = clamp(u / 0.38, 0, 1); g.globalAlpha = clamp((D - u) / 0.15, 0, 1); g.lineCap = g.lineJoin = 'round'; const right = at[0] < w * 0.5 ? 1 : -1;
    for (const [col, lw] of [['#fff', 0.034], ['#f0201a', 0.021]]) { g.strokeStyle = col; g.lineWidth = m * lw; g.beginPath(); for (let i = 0; i <= 44 * p; i++) { const a = -2.2 + i / 44 * TAU * 1.06, rr = R * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * i / 44); const x = at[0] + Math.cos(a) * rr * 0.92, y = at[1] + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      const q = clamp((u - 0.4) / 0.18, 0, 1); if (q > 0) { const a = 0.7, x1 = at[0] + right * R * 1.02 * Math.cos(a), y1 = at[1] + R * 1.08 * Math.sin(a), x0 = x1 + right * m * 0.2, y0 = y1 + m * 0.17, b = m * 0.012 * Math.sin(u * 12), ax = x0 + (x1 - x0) * q + right * b, ay = y0 + (y1 - y0) * q + b; g.beginPath(); g.moveTo(x0, y0); g.lineTo(ax, ay); g.moveTo(ax + right * m * 0.075, ay - m * 0.004); g.lineTo(ax, ay); g.lineTo(ax + right * m * 0.008, ay + m * 0.078); g.stroke(); } }
  } else if (fx === 'shades') {
    const W = Math.max(at[2] * 0.72, m * 0.2), p = W / 24, d = clamp(u / 0.55, 0, 1), y = at[1] - at[2] * 0.13 - (1 - d) * h * 0.5, x = at[0] - W / 2; g.globalAlpha = clamp((D - u) / 0.15, 0, 1);
    const px = (c, r, n, t, f) => { g.fillStyle = f; g.fillRect(x + c * p, y + (r - 3) * p, n * p + 0.6, t * p + 0.6); };
    for (const [o, f] of [[0.45, '#fff'], [0, INK]]) { for (const [c, r, n, t] of [[0, 0, 24, 2], [1, 2, 10, 2], [2, 4, 8, 1], [3, 5, 6, 1], [13, 2, 10, 2], [14, 4, 8, 1], [15, 5, 6, 1]]) px(c - o, r - o, n + 2 * o, t + 2 * o, f); }
    for (const c of [3, 15]) { px(c, 2, 2, 1, '#fff'); px(c + 1, 3, 2, 1, '#fff'); px(c + 3, 2, 1, 1, '#c9d0ff'); }
  }
  g.restore();
}

// ---- emoji on the picture: one big one, a burst, or rain ----
function drawEmoji(g, how, e, u, D, w, h, x, y, size, seed) {
  const m = Math.min(w, h), rnd = mulberry32(seed + 3);
  if (how === 'rain') { for (let i = 0; i < 24; i++) { const sp = 0.5 + rnd() * 0.45, p = -0.12 - rnd() * 0.55 + u * sp * 1.25; emo(g, e, (rnd() + 0.03 * Math.sin(u * 4 + i)) * w, p * h, m * size * (0.09 + rnd() * 0.07), Math.sin(u * 3 + i) * 0.5, clamp((D - u) / 0.25, 0, 1)); } return [0, 0]; }
  if (how === 'burst' || how === 'few') {
    const n = how === 'burst' ? 10 : 5; for (let i = 0; i < n; i++) { const wait = rnd() * 0.25, a = -Math.PI / 2 + (rnd() - 0.5) * 2.2, sp = m * (0.5 + rnd() * 0.6), sz = m * size * (0.09 + rnd() * 0.07), spin = (rnd() - 0.5) * 2, k = u - wait; if (k < 0 || k > D) continue; emo(g, e, x + Math.cos(a) * sp * k, y + Math.sin(a) * sp * k + 0.6 * m * k * k, sz * Math.min(1, 0.4 + k * 4), spin * k, Math.min(1, k / 0.08, (D - k) / 0.3, (D - u) / 0.12)); } return [0, 0];
  }
  const px = m * size * (how === 'mini' ? 0.17 : 0.3), s = inOut(u, D); g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = px * 0.08; emo(g, e, x, y - m * 0.01 * Math.sin(u * 5), px * s, 0.1 * Math.sin(u * 7) * (how === 'mini' ? 0.6 : 1)); g.restore(); return [px * 0.55, px * 0.55];
}
