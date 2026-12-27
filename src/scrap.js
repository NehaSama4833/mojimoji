// =====================================================================
// the scrapbook: paper with grain and folds, photos that sit on it like real prints, tape that goes over
// their edges and stickers cut out with a white rim. Everything is drawn here, nothing is downloaded
// =====================================================================
const MARK = '"Permanent Marker","Segoe Print",cursive', PEN = 'Caveat,"Segoe Print","Bradley Hand",cursive';
let scFontsAsked = null; // the handwriting, asked for before anything is written with it
const needScFonts = () => scFontsAsked ||= Promise.all([needHand(), new FontFace('Caveat', 'url(fonts/caveat.woff2)').load().then(f => { document.fonts.add(f); }),
  document.fonts.load('40px "Permanent Marker"'), document.fonts.load('40px "Archivo Black"')]).catch(() => {});

// ---- paper ----
const scTiles = {};
function scTile(kind) { // a small square of grain or fibres, repeated over everything that is made of paper
  if (scTiles[kind]) return scTiles[kind];
  const S = 360, c = mk('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = mulberry32(kind === 'fibre' ? 7 : 3);
  if (kind === 'fibre') for (let i = 0; i < 700; i++) {
    const x = r() * S, y = r() * S, a = r() * TAU, l = 4 + r() * 11; g.strokeStyle = r() < 0.5 ? `rgba(75,48,22,${0.05 + r() * 0.13})` : `rgba(255,255,255,${0.1 + r() * 0.22})`; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.7) * l * 0.55, y + Math.sin(a + 0.7) * l * 0.55, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  } else {
    const d = g.createImageData(S, S), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const v = r() - 0.5; p[i] = p[i + 1] = p[i + 2] = v < 0 ? 0 : 255; p[i + 3] = Math.abs(v) * (v < 0 ? 66 : 58); }
    g.putImageData(d, 0, 0);
  }
  return scTiles[kind] = c;
}
function scGrain(g, x, y, w, h, a = 1) { g.save(); g.globalAlpha *= a; for (const k of ['grain', 'fibre']) { g.fillStyle = g.createPattern(scTile(k), 'repeat'); g.fillRect(x, y, w, h); } g.restore(); }
function scLight(g, W, H, seed, a = 0.07) { // uneven light and soft folds, and darker towards the edges
  const r = mulberry32(seed * 71 + 5);
  for (let i = 0; i < 8; i++) {
    const x = r() * W, y = r() * H, R = (0.22 + r() * 0.4) * W, c = i % 2 ? '255,250,235' : '40,20,5', q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  const v = g.createRadialGradient(W / 2, H / 2, W * 0.4, W / 2, H / 2, H * 0.75); v.addColorStop(0, 'rgba(30,15,5,0)'); v.addColorStop(1, `rgba(30,15,5,${a * 2.4})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
function scShadow(g, size, k = 1) { // shadows don't follow the drawing's size by themselves, so measure it
  const t = g.getTransform(), z = Math.hypot(t.a, t.b);
  g.shadowColor = `rgba(25,12,2,${0.36 * k})`; g.shadowBlur = size * 0.07 * z; g.shadowOffsetY = size * 0.024 * z; g.shadowOffsetX = size * 0.007 * z;
}
const noShadow = g => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = g.shadowOffsetY = 0; };
function scRip(g, x, y, w, h, seed, amp = 8) { // the outline of a piece torn by hand
  const r = mulberry32(seed * 53 + 11);
  const edge = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(2, Math.round(L / 20)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (let i = 1; i <= n; i++) { const t = i / n, j = i === n ? 0 : (r() - 0.5) * amp * 1.7 + (r() < 0.1 ? (r() - 0.5) * amp * 2.4 : 0); g.lineTo(x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j); }
  };
  g.beginPath(); g.moveTo(x, y); edge(x, y, x + w, y); edge(x + w, y, x + w, y + h); edge(x + w, y + h, x, y + h); edge(x, y + h, x, y); g.closePath();
}
function scScrap(g, cx, cy, w, h, rot, col, seed, o = {}) { // a torn piece of paper, plain, ruled or squared
  g.save(); g.translate(cx, cy); g.rotate(rot); scShadow(g, 190, o.shadow ?? 0.8); g.fillStyle = col; scRip(g, -w / 2, -h / 2, w, h, seed, o.amp ?? 8); g.fill(); noShadow(g); g.clip();
  if (o.ruled) { g.strokeStyle = 'rgba(70,110,190,.35)'; g.lineWidth = 2.5; for (let y = -h / 2 + 62; y < h / 2; y += 46) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); } g.strokeStyle = 'rgba(214,70,70,.5)'; g.beginPath(); g.moveTo(-w / 2 + 70, -h / 2); g.lineTo(-w / 2 + 70, h / 2); g.stroke(); }
  if (o.grid) { g.strokeStyle = 'rgba(80,120,180,.3)'; g.lineWidth = 2; g.beginPath(); for (let x = -w / 2; x < w / 2; x += 40) { g.moveTo(x, -h / 2); g.lineTo(x, h / 2); } for (let y = -h / 2; y < h / 2; y += 40) { g.moveTo(-w / 2, y); g.lineTo(w / 2, y); } g.stroke(); }
  if (o.print) { const r = mulberry32(seed + 9); g.fillStyle = 'rgba(40,34,26,.42)'; for (let y = -h / 2 + 30; y < h / 2 - 20; y += 20) for (let x = -w / 2 + 24; x < w / 2 - 60; x += 250) g.fillRect(x, y, 150 + r() * 80, r() < 0.07 ? 12 : 6); }
  scGrain(g, -w / 2, -h / 2, w, h); g.restore();
}
function scTape(g, x, y, len, wid, ang, kind, col, seed) { // washi tape: see-through, with torn ends
  const r = mulberry32(seed * 19 + 1); g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(-len / 2, -wid / 2); g.lineTo(len / 2, -wid / 2);
  for (let i = 1; i <= 7; i++) g.lineTo(len / 2 + (i % 2 ? -1 : 0.4) * r() * wid * 0.16, -wid / 2 + wid * i / 7);
  g.lineTo(-len / 2, wid / 2); for (let i = 6; i >= 0; i--) g.lineTo(-len / 2 + (i % 2 ? 1 : -0.4) * r() * wid * 0.16, -wid / 2 + wid * i / 7); g.closePath();
  g.globalAlpha = 0.86; scShadow(g, wid, 0.5); g.fillStyle = col; g.fill(); noShadow(g); g.clip();
  g.fillStyle = 'rgba(255,255,255,.5)';
  if (kind === 'stripes') for (let i = -len / 2 - wid; i < len / 2 + wid; i += wid * 0.46) { g.beginPath(); g.moveTo(i, -wid / 2); g.lineTo(i + wid * 0.2, -wid / 2); g.lineTo(i + wid * 0.75, wid / 2); g.lineTo(i + wid * 0.55, wid / 2); g.fill(); }
  if (kind === 'dots') for (let i = -len / 2 + wid * 0.25, k = 0; i < len / 2; i += wid * 0.4, k++) { g.beginPath(); g.arc(i, (k % 2 ? -1 : 1) * wid * 0.2, wid * 0.09, 0, TAU); g.fill(); }
  if (kind === 'check') { for (let i = -len / 2; i < len / 2; i += wid * 0.5) g.fillRect(i, -wid / 2, wid * 0.25, wid); for (const y of [-wid / 2, 0]) g.fillRect(-len / 2, y + wid * 0.12, len, wid * 0.25); }
  if (kind === 'flower') for (let i = -len / 2 + wid * 0.4, k = 0; i < len / 2; i += wid * 0.8, k++) { const cy = (k % 2 ? -1 : 1) * wid * 0.12; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(i + Math.cos(p * TAU / 5) * wid * 0.14, cy + Math.sin(p * TAU / 5) * wid * 0.14, wid * 0.1, 0, TAU); g.fill(); } }
  scGrain(g, -len / 2, -wid / 2, len, wid); g.restore();
}

// ---- stickers: each is drawn around 0,0 to fit a circle of radius R ----
const ell = (g, x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
const shine = (g, R, x = -0.35, y = -0.4) => ell(g, x * R, y * R, R * 0.14, R * 0.08, -0.7, 'rgba(255,255,255,.75)');
function scStar(g, R, col, n = 5, inner = 0.52) { // soft points
  g.fillStyle = col; g.strokeStyle = col; g.lineWidth = R * 0.14; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, d = (i % 2 ? inner : 1) * R * 0.9; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); g.stroke();
}
function petals(g, R, n, petal, mid, fat = 0.19) { for (let i = 0; i < n; i++) { const a = i * TAU / n; ell(g, Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, R * 0.45, R * fat, a, petal); } ell(g, 0, 0, R * 0.27, R * 0.27, 0, mid); }
function leafOne(g, x, y, len, ang, col) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = len * 0.035; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.85, 0); g.stroke(); g.restore(); }
const SC_ART = {
  daisy(g, R, c = '#ffffff') { petals(g, R, 13, c, '#f6b21b', 0.15); ell(g, -R * 0.06, -R * 0.07, R * 0.1, R * 0.08, 0, '#ffd45c'); },
  flower(g, R, c = '#ff8fb1') { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; ell(g, Math.cos(a) * R * 0.48, Math.sin(a) * R * 0.48, R * 0.46, R * 0.4, a, c); } ell(g, 0, 0, R * 0.28, R * 0.28, 0, '#ffd23f'); ell(g, 0, 0, R * 0.12, R * 0.12, 0, '#d9761a'); },
  tulip(g, R, c = '#e8506a') { g.strokeStyle = '#4f7a3a'; g.lineWidth = R * 0.09; g.beginPath(); g.moveTo(0, R * 0.95); g.quadraticCurveTo(R * 0.1, R * 0.4, 0, 0); g.stroke(); leafOne(g, 0, R * 0.75, R * 0.6, -2.3, '#5f8f45'); g.fillStyle = c; g.beginPath(); g.moveTo(-R * 0.45, -R * 0.6); g.lineTo(-R * 0.18, -R * 0.32); g.lineTo(0, -R * 0.72); g.lineTo(R * 0.18, -R * 0.32); g.lineTo(R * 0.45, -R * 0.6); g.bezierCurveTo(R * 0.6, R * 0.25, -R * 0.6, R * 0.25, -R * 0.45, -R * 0.6); g.fill(); shine(g, R, -0.22, -0.22); },
  leaf(g, R, c = '#6f8f4e') { g.strokeStyle = '#5a6f3a'; g.lineWidth = R * 0.055; g.beginPath(); g.moveTo(-R * 0.6, R * 0.8); g.quadraticCurveTo(R * 0.05, R * 0.1, R * 0.5, -R * 0.75); g.stroke(); for (const [x, y, a] of [[-0.34, 0.52, -2.5], [-0.34, 0.52, -0.1], [-0.02, 0.14, -2.35], [-0.02, 0.14, 0.05], [0.24, -0.24, -2.25], [0.24, -0.24, -0.05], [0.47, -0.66, -1.15]]) leafOne(g, x * R, y * R, R * 0.5, a, c); },
  heart(g, R, c = '#e8375a') { g.fillStyle = c; g.beginPath(); g.moveTo(0, R * 0.8); g.bezierCurveTo(-R * 1.35, -R * 0.1, -R * 0.62, -R * 1.02, 0, -R * 0.36); g.bezierCurveTo(R * 0.62, -R * 1.02, R * 1.35, -R * 0.1, 0, R * 0.8); g.fill(); shine(g, R, -0.45, -0.38); },
  star(g, R, c = '#ffcf33') { scStar(g, R, c); shine(g, R, -0.2, -0.3); },
  spark(g, R, c = '#ffffff') { g.fillStyle = c; g.beginPath(); g.moveTo(0, -R); g.quadraticCurveTo(R * 0.12, -R * 0.12, R, 0); g.quadraticCurveTo(R * 0.12, R * 0.12, 0, R); g.quadraticCurveTo(-R * 0.12, R * 0.12, -R, 0); g.quadraticCurveTo(-R * 0.12, -R * 0.12, 0, -R); g.fill(); },
  bow(g, R, c = '#e8667f') { g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = R * 0.04;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -R * 0.1); g.bezierCurveTo(s * R * 0.4, -R * 0.75, s * R * 1.1, -R * 0.55, s * R * 0.9, -R * 0.05); g.bezierCurveTo(s * R * 1.05, R * 0.4, s * R * 0.45, R * 0.35, 0, R * 0.05); g.fill(); g.stroke(); g.beginPath(); g.moveTo(s * R * 0.05, 0); g.quadraticCurveTo(s * R * 0.55, R * 0.45, s * R * 0.62, R * 0.95); g.lineTo(s * R * 0.42, R * 0.75); g.lineTo(s * R * 0.25, R * 0.92); g.quadraticCurveTo(s * R * 0.3, R * 0.4, -s * R * 0.08, R * 0.08); g.fill(); g.stroke(); }
    ell(g, 0, -R * 0.03, R * 0.17, R * 0.2, 0, c); g.stroke(); shine(g, R, -0.55, -0.35); shine(g, R, 0.45, -0.35); },
  cherry(g, R) { g.strokeStyle = '#4f7a3a'; g.lineWidth = R * 0.07; g.beginPath(); g.moveTo(-R * 0.38, R * 0.3); g.quadraticCurveTo(-R * 0.2, -R * 0.4, R * 0.2, -R * 0.75); g.quadraticCurveTo(R * 0.25, -R * 0.2, R * 0.42, R * 0.2); g.stroke(); leafOne(g, R * 0.2, -R * 0.75, R * 0.62, 0.15, '#5f8f45'); for (const [x, y] of [[-0.4, 0.48], [0.42, 0.38]]) { ell(g, x * R, y * R, R * 0.4, R * 0.4, 0, '#c8102e'); ell(g, (x - 0.13) * R, (y - 0.14) * R, R * 0.1, R * 0.07, -0.7, 'rgba(255,255,255,.8)'); } },
  strawberry(g, R) { g.fillStyle = '#e0243c'; g.beginPath(); g.moveTo(0, R * 0.92); g.bezierCurveTo(-R * 1.15, R * 0.15, -R * 0.85, -R * 0.75, 0, -R * 0.48); g.bezierCurveTo(R * 0.85, -R * 0.75, R * 1.15, R * 0.15, 0, R * 0.92); g.fill(); for (const [x, y] of [[-.4, -.15], [0, -.1], [.4, -.15], [-.22, .2], [.22, .2], [0, .5], [-.45, .15], [.45, .15]]) ell(g, x * R, y * R, R * 0.035, R * 0.06, 0, '#ffe08a'); for (let i = -2; i <= 2; i++) leafOne(g, 0, -R * 0.5, R * 0.45, -1.57 + i * 0.75, '#4f8a3c'); },
  butterfly(g, R, c = '#7cc6ff') { for (const s of [-1, 1]) { ell(g, s * R * 0.47, -R * 0.27, R * 0.52, R * 0.4, s * -0.45, c); ell(g, s * R * 0.36, R * 0.35, R * 0.38, R * 0.3, s * 0.6, c); ell(g, s * R * 0.5, -R * 0.3, R * 0.25, R * 0.17, s * -0.45, 'rgba(255,255,255,.6)'); ell(g, s * R * 0.38, R * 0.37, R * 0.13, R * 0.1, 0, 'rgba(255,255,255,.6)'); } ell(g, 0, R * 0.03, R * 0.09, R * 0.55, 0, '#2b1c3d'); g.strokeStyle = '#2b1c3d'; g.lineWidth = R * 0.04; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -R * 0.45); g.quadraticCurveTo(s * R * 0.1, -R * 0.85, s * R * 0.32, -R * 0.85); g.stroke(); } },
  smiley(g, R, c = '#ffd23f') { ell(g, 0, 0, R * 0.9, R * 0.9, 0, c); ell(g, -R * 0.3, -R * 0.2, R * 0.09, R * 0.17, 0, '#2b1c0a'); ell(g, R * 0.3, -R * 0.2, R * 0.09, R * 0.17, 0, '#2b1c0a'); g.strokeStyle = '#2b1c0a'; g.lineWidth = R * 0.09; g.beginPath(); g.arc(0, R * 0.04, R * 0.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); shine(g, R); },
  rainbow(g, R) { ['#ef6a5b', '#f6a14a', '#ffd86b', '#8ec982', '#6fb6e8'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = R * 0.13; g.beginPath(); g.arc(0, R * 0.35, R * 0.92 - i * R * 0.125, Math.PI, TAU); g.stroke(); }); for (const s of [-1, 1]) for (const [x, y, r] of [[0.66, 0.42, 0.2], [0.86, 0.46, 0.15], [0.48, 0.47, 0.15]]) ell(g, s * x * R, y * R, r * R, r * R, 0, '#eef4ff'); },
  cloud(g, R, c = '#ffffff') { for (const [x, y, r] of [[-0.55, 0.15, 0.36], [-0.15, -0.14, 0.48], [0.36, -0.02, 0.42], [0.66, 0.2, 0.3]]) ell(g, x * R, y * R, r * R, r * R, 0, c); g.fillStyle = c; g.fillRect(-R * 0.55, R * 0.12, R * 1.21, R * 0.39); },
  moon(g, R) { artMoon(g, 0, 0, R * 0.9); }, sun(g, R) { artSun(g, 0, 0, R); }, face(g, R) { artStar(g, 0, 0, R * 0.92); }, note(g, R, c = '#14100e') { artNote(g, -R * 0.38, R * 0.55, R * 1.2, 0, c); },
  shell(g, R, c = '#ffd3c2') { g.fillStyle = c; g.beginPath(); g.moveTo(0, R * 0.75); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.08 + i * 0.105), b = Math.PI * (1.08 + (i - 0.5) * 0.105); if (i) g.quadraticCurveTo(Math.cos(b) * R * 1.08, Math.sin(b) * R + R * 0.2, Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.86 + R * 0.2); else g.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.86 + R * 0.2); } g.closePath(); g.fill(); g.strokeStyle = '#d98d7a'; g.lineWidth = R * 0.045; for (let i = 1; i < 8; i++) { const a = Math.PI * (1.08 + i * 0.105); g.beginPath(); g.moveTo(0, R * 0.7); g.lineTo(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.76 + R * 0.2); g.stroke(); } ell(g, 0, R * 0.74, R * 0.3, R * 0.14, 0, c); },
  starfish(g, R, c = '#f08a4b') { scStar(g, R, c, 5, 0.42); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; for (const d of [0.22, 0.42, 0.62]) ell(g, Math.cos(a) * R * d, Math.sin(a) * R * d, R * 0.045, R * 0.045, 0, '#ffd2ac'); } },
  mushroom(g, R) { g.fillStyle = '#f6ead3'; rrect(g, -R * 0.24, -R * 0.05, R * 0.48, R * 0.85, R * 0.2); g.fill(); g.fillStyle = '#d8402f'; g.beginPath(); g.moveTo(-R * 0.85, R * 0.08); g.bezierCurveTo(-R * 0.75, -R * 1.1, R * 0.75, -R * 1.1, R * 0.85, R * 0.08); g.closePath(); g.fill(); for (const [x, y, r] of [[-.4, -.3, .14], [.1, -.55, .12], [.42, -.22, .1], [0, -.14, .08]]) ell(g, x * R, y * R, r * R, r * R * 0.8, 0, '#fff7e8'); },
  camera(g, R, c = '#f08a5d') { g.fillStyle = '#3a3236'; rrect(g, -R * 0.45, -R * 0.66, R * 0.6, R * 0.3, R * 0.08); g.fill(); g.fillStyle = c; rrect(g, -R * 0.92, -R * 0.48, R * 1.84, R * 1.12, R * 0.18); g.fill(); g.fillStyle = '#f7efe3'; g.fillRect(-R * 0.92, -R * 0.2, R * 1.84, R * 0.2); ell(g, 0, R * 0.08, R * 0.42, R * 0.42, 0, '#3a3236'); ell(g, 0, R * 0.08, R * 0.28, R * 0.28, 0, '#7fb4d8'); ell(g, -R * 0.09, 0, R * 0.08, R * 0.08, 0, '#fff'); ell(g, R * 0.66, -R * 0.32, R * 0.1, R * 0.07, 0, '#fff3b0'); },
  disco(g, R) { g.save(); g.beginPath(); g.arc(0, R * 0.08, R * 0.82, 0, TAU); g.clip(); const r = mulberry32(5), s = R * 0.2; for (let x = -R; x < R; x += s) for (let y = -R; y < R * 1.1; y += s) { const v = 110 + r() * 145; g.fillStyle = `rgb(${v - 20},${v},${Math.min(255, v + 30)})`; g.fillRect(x + 1.5, y + 1.5, s - 3, s - 3); } g.restore(); g.strokeStyle = '#6b6f85'; g.lineWidth = R * 0.05; g.beginPath(); g.moveTo(0, -R * 0.74); g.lineTo(0, -R); g.stroke(); shine(g, R, -0.36, -0.3); },
  cup(g, R, c = '#f4b6c2') { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = R * 0.07; for (const x of [-0.22, 0.14]) { g.beginPath(); g.moveTo(x * R, -R * 0.45); g.quadraticCurveTo((x - 0.18) * R, -R * 0.65, x * R, -R * 0.82); g.quadraticCurveTo((x + 0.14) * R, -R * 0.92, (x + 0.02) * R, -R); g.stroke(); } g.strokeStyle = c; g.lineWidth = R * 0.14; g.beginPath(); g.arc(R * 0.56, R * 0.12, R * 0.27, -1.4, 1.5); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(-R * 0.68, -R * 0.3); g.lineTo(R * 0.58, -R * 0.3); g.quadraticCurveTo(R * 0.55, R * 0.72, -R * 0.05, R * 0.72); g.quadraticCurveTo(-R * 0.65, R * 0.72, -R * 0.68, -R * 0.3); g.fill(); ell(g, -R * 0.05, -R * 0.3, R * 0.63, R * 0.12, 0, '#7a4a2a'); ell(g, -R * 0.05, R * 0.82, R * 0.85, R * 0.13, 0, c); },
  plane(g, R, c = '#4d8fd1') { g.fillStyle = c; g.beginPath(); for (const [x, y] of [[0, -.95], [.14, -.6], [.14, -.2], [.95, .25], [.95, .45], [.14, .22], [.1, .62], [.35, .82], [.35, .95], [0, .85], [-.35, .95], [-.35, .82], [-.1, .62], [-.14, .22], [-.95, .45], [-.95, .25], [-.14, -.2], [-.14, -.6]]) g.lineTo(x * R, y * R); g.closePath(); g.fill(); ell(g, 0, -R * 0.62, R * 0.07, R * 0.12, 0, '#cfe6ff'); },
  marigold(g, R, c = '#ff9d0a') { for (let k = 0; k < 4; k++) for (let i = 0; i < 16 - k * 3; i++) { const a = i * TAU / (16 - k * 3) + k * 0.3, d = R * (0.72 - k * 0.2); ell(g, Math.cos(a) * d, Math.sin(a) * d, R * 0.24, R * 0.17, a, k % 2 ? '#ffc414' : c); } ell(g, 0, 0, R * 0.16, R * 0.16, 0, '#d96a00'); },
  diya(g, R) { g.fillStyle = '#b5522a'; g.beginPath(); g.moveTo(-R * 0.9, R * 0.1); g.quadraticCurveTo(0, R * 1.2, R * 0.9, R * 0.1); g.closePath(); g.fill(); ell(g, 0, R * 0.1, R * 0.9, R * 0.17, 0, '#e0843f'); for (let x = -0.45; x <= 0.46; x += 0.3) ell(g, x * R, R * 0.4, R * 0.06, R * 0.06, 0, '#ffd23f'); g.fillStyle = '#ffb21a'; g.beginPath(); g.moveTo(0, -R * 0.9); g.bezierCurveTo(R * 0.45, -R * 0.35, R * 0.25, R * 0.08, 0, R * 0.08); g.bezierCurveTo(-R * 0.25, R * 0.08, -R * 0.45, -R * 0.35, 0, -R * 0.9); g.fill(); ell(g, 0, -R * 0.18, R * 0.09, R * 0.2, 0, '#fff3b0'); },
  umbrella(g, R, c = '#ffd23f') { g.strokeStyle = '#5a4a3a'; g.lineWidth = R * 0.08; g.beginPath(); g.moveTo(0, -R * 0.1); g.lineTo(0, R * 0.65); g.arc(R * 0.18, R * 0.65, R * 0.18, Math.PI, 0, true); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, R * 0.92, Math.PI, TAU); for (let i = 3; i >= 0; i--) g.quadraticCurveTo((i - 2) * R * 0.46 + R * 0.23, -R * 0.24, (i - 2) * R * 0.46, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = R * 0.04; for (const s of [-0.46, 0, 0.46]) { g.beginPath(); g.moveTo(0, -R * 0.92); g.quadraticCurveTo(s * R * 1.1, -R * 0.6, s * R, -R * 0.02); g.stroke(); } },
  popcorn(g, R) { for (const [x, y, r] of [[-.4, -.35, .26], [0, -.55, .3], [.4, -.35, .26], [-.18, -.25, .24], [.2, -.22, .25]]) ell(g, x * R, y * R, r * R, r * R, 0, '#ffedb3'); g.save(); g.beginPath(); g.moveTo(-R * 0.62, -R * 0.2); g.lineTo(R * 0.62, -R * 0.2); g.lineTo(R * 0.45, R * 0.9); g.lineTo(-R * 0.45, R * 0.9); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.clip(); g.fillStyle = '#d62839'; for (let x = -0.62; x < 0.7; x += 0.3) g.fillRect(x * R, -R * 0.2, R * 0.15, R * 1.1); g.restore(); },
  clapper(g, R) { g.fillStyle = '#1c1c20'; rrect(g, -R * 0.85, -R * 0.2, R * 1.7, R * 0.95, R * 0.08); g.fill(); g.save(); g.translate(-R * 0.85, -R * 0.24); g.rotate(-0.22); g.fillRect(0, -R * 0.3, R * 1.7, R * 0.3); g.fillStyle = '#fff'; for (let x = 0.1; x < 1.6; x += 0.45) { g.beginPath(); g.moveTo(x * R, -R * 0.3); g.lineTo((x + 0.2) * R, -R * 0.3); g.lineTo((x + 0.05) * R, 0); g.lineTo((x - 0.15) * R, 0); g.fill(); } g.restore(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = R * 0.035; for (const y of [0.14, 0.42]) { g.beginPath(); g.moveTo(-R * 0.68, y * R); g.lineTo(R * 0.68, y * R); g.stroke(); } },
  rocket(g, R) { g.fillStyle = '#ffb21a'; g.beginPath(); g.moveTo(-R * 0.18, R * 0.5); g.quadraticCurveTo(0, R * 1.15, R * 0.18, R * 0.5); g.fill(); g.fillStyle = '#e0483a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * R * 0.25, 0); g.quadraticCurveTo(s * R * 0.75, R * 0.25, s * R * 0.6, R * 0.72); g.lineTo(s * R * 0.2, R * 0.45); g.fill(); } g.fillStyle = '#eef2ff'; g.beginPath(); g.moveTo(0, -R); g.bezierCurveTo(R * 0.55, -R * 0.55, R * 0.45, R * 0.2, R * 0.25, R * 0.55); g.lineTo(-R * 0.25, R * 0.55); g.bezierCurveTo(-R * 0.45, R * 0.2, -R * 0.55, -R * 0.55, 0, -R); g.fill(); ell(g, 0, -R * 0.25, R * 0.19, R * 0.19, 0, '#3b4a7a'); ell(g, 0, -R * 0.25, R * 0.12, R * 0.12, 0, '#8fd3ff'); },
  planet(g, R, c = '#ff8a5c') { g.strokeStyle = '#ffd9a0'; g.lineWidth = R * 0.1; g.beginPath(); g.ellipse(0, 0, R * 0.98, R * 0.3, -0.35, Math.PI, TAU); g.stroke(); ell(g, 0, 0, R * 0.55, R * 0.55, 0, c); ell(g, -R * 0.15, R * 0.12, R * 0.12, R * 0.09, 0, 'rgba(0,0,0,.14)'); ell(g, R * 0.2, -R * 0.2, R * 0.08, R * 0.06, 0, 'rgba(0,0,0,.14)'); g.beginPath(); g.ellipse(0, 0, R * 0.98, R * 0.3, -0.35, 0, Math.PI); g.stroke(); },
  floppy(g, R, c = '#5a6fd6') { g.fillStyle = c; rrect(g, -R * 0.75, -R * 0.75, R * 1.5, R * 1.5, R * 0.08); g.fill(); g.fillStyle = '#d9dde6'; g.fillRect(-R * 0.4, -R * 0.75, R * 0.8, R * 0.52); g.fillStyle = c; g.fillRect(R * 0.08, -R * 0.66, R * 0.2, R * 0.34); g.fillStyle = '#fff'; g.fillRect(-R * 0.55, R * 0.02, R * 1.1, R * 0.73); g.strokeStyle = '#9aa0b4'; g.lineWidth = R * 0.04; for (const y of [0.22, 0.42, 0.6]) { g.beginPath(); g.moveTo(-R * 0.42, y * R); g.lineTo(R * 0.42, y * R); g.stroke(); } },
  stamp(g, R, c = '#5f8fb0') { // a postage stamp with its little picture and a postmark over it
    const w = R * 1.3, h = R * 1.6; g.fillStyle = '#fbf6e9'; g.fillRect(-w / 2, -h / 2, w, h); g.save(); g.globalCompositeOperation = 'destination-out'; for (let x = -w / 2; x <= w / 2 + 1; x += w / 9) for (const y of [-h / 2, h / 2]) ell(g, x, y, w / 30, w / 30, 0, '#000'); for (let y = -h / 2; y <= h / 2 + 1; y += h / 11) for (const x of [-w / 2, w / 2]) ell(g, x, y, w / 30, w / 30, 0, '#000'); g.restore();
    g.fillStyle = c; g.fillRect(-w * 0.38, -h * 0.4, w * 0.76, h * 0.68); ell(g, w * 0.14, -h * 0.22, R * 0.14, R * 0.14, 0, '#ffe08a'); g.fillStyle = '#31566b'; g.beginPath(); g.moveTo(-w * 0.38, h * 0.28); g.lineTo(-w * 0.1, -h * 0.08); g.lineTo(w * 0.08, h * 0.1); g.lineTo(w * 0.2, 0); g.lineTo(w * 0.38, h * 0.28); g.fill(); g.fillStyle = '#7a2d14'; g.font = `700 ${R * 0.2}px ${TYPE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POST 26', 0, h * 0.38);
    g.strokeStyle = 'rgba(40,30,30,.55)'; g.lineWidth = R * 0.035; for (const d of [0.52, 0.4]) { g.beginPath(); g.arc(-w * 0.34, -h * 0.3, R * d, 0, TAU); g.stroke(); } },
  clip(g, R, c = '#b9bfc9') { g.strokeStyle = c; g.lineWidth = R * 0.12; g.lineCap = 'round'; g.beginPath(); g.moveTo(R * 0.14, -R * 0.45); g.lineTo(R * 0.14, R * 0.55); g.arc(-R * 0.04, R * 0.55, R * 0.18, 0, Math.PI); g.lineTo(-R * 0.22, -R * 0.66); g.arc(R * 0.04, -R * 0.66, R * 0.26, Math.PI, TAU); g.lineTo(R * 0.3, R * 0.62); g.arc(-R * 0.04, R * 0.62, R * 0.34, 0, Math.PI); g.lineTo(-R * 0.38, -R * 0.3); g.stroke(); },
  pin(g, R, c = '#d8402f') { ell(g, R * 0.12, R * 0.18, R * 0.5, R * 0.5, 0, 'rgba(0,0,0,.25)'); ell(g, 0, 0, R * 0.55, R * 0.55, 0, c); ell(g, 0, 0, R * 0.34, R * 0.34, 0, 'rgba(0,0,0,.16)'); ell(g, -R * 0.03, -R * 0.03, R * 0.3, R * 0.3, 0, c); shine(g, R, -0.18, -0.2); }
};
const scCut = new Map();
function scStick(g, name, x, y, size, rot = 0, col) { // pinned and clipped things have no white rim
  const px = Math.round(size / 12) * 12, rim = name !== 'clip' && name !== 'pin' && name !== 'stamp', key = `${name}|${px}|${col || ''}`; let c = scCut.get(key);
  if (!c) {
    const S = Math.round(px * 1.3), art = mk('canvas'); art.width = art.height = S; const a = art.getContext('2d'); a.translate(S / 2, S / 2); a.lineJoin = a.lineCap = 'round'; SC_ART[name](a, px / 2, col);
    if (rim) {
      const sil = mk('canvas'); sil.width = sil.height = S; const s = sil.getContext('2d'); s.drawImage(art, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fffdf6'; s.fillRect(0, 0, S, S);
      c = mk('canvas'); c.width = c.height = S; const k = c.getContext('2d'), w = Math.max(3, px * 0.055); for (let i = 0; i < 12; i++) k.drawImage(sil, Math.cos(i * TAU / 12) * w, Math.sin(i * TAU / 12) * w); k.drawImage(art, 0, 0);
    } else c = art;
    if (scCut.size > 200) scCut.clear(); scCut.set(key, c);
  }
  g.save(); g.translate(x, y); g.rotate(rot); scShadow(g, size * 1.1, 0.8); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
}
function starShape(g, x, y, R, r, n, col) { g.save(); g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, d = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); g.restore(); }
function mandala(g, x, y, R, col) { g.save(); g.strokeStyle = col; g.lineWidth = R * 0.018; for (const d of [1, 0.72, 0.42]) { g.beginPath(); g.arc(x, y, R * d, 0, TAU); g.stroke(); } for (let i = 0; i < 16; i++) { const a = i * TAU / 16; for (const [d, s] of [[0.86, 0.14], [0.57, 0.11], [0.26, 0.09]]) { g.beginPath(); g.ellipse(x + Math.cos(a) * R * d, y + Math.sin(a) * R * d, R * s, R * s * 0.42, a, 0, TAU); g.stroke(); } } g.restore(); }
function archPath(g, x, y, w, h) { const r = w / 2, up = Math.min(r, h * 0.45); g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + up); g.ellipse(x + r, y + up, r, up, 0, Math.PI, TAU); g.lineTo(x + w, y + h); g.closePath(); }

// ---- photos as things: a print, a polaroid, a torn mount, a stamp, film, corners ----
// how wide the edge is on the left and right, the top and the bottom, as parts of the photo's short side
const MOUNTS = { print: [0.042, 0.042, 0.042], polaroid: [0.055, 0.055, 0.21], torn: [0.075, 0.075, 0.075], stamp: [0.085, 0.085, 0.085], film: [0.035, 0.125, 0.125], corners: [0.05, 0.05, 0.05],
  arch: [0.045, 0.045, 0.045], cut: [0.032, 0.032, 0.032], bare: [0, 0, 0], brut: [0.028, 0.028, 0.028], win: [0.03, 0.14, 0.03] };
function scCover(g, src, x, y, w, h) { // fills the box; keeps the upper part, where faces usually are
  const iw = src.videoWidth || src.width, ih = src.videoHeight || src.height, a = w / h; let sw = iw, sh = iw / a; if (sh > ih) { sh = ih; sw = ih * a; }
  g.drawImage(src, (iw - sw) / 2, (ih - sh) * 0.34, sw, sh, x, y, w, h);
}
function scMount(g, B, kind, cx, cy, pw, ph, rot, img, seed, zoom = 1) { // cx, cy: the middle of the whole thing. pw, ph: the photo itself
  const m = Math.min(pw, ph), [es, et, eb] = MOUNTS[kind], s = es * m, t = et * m, b = eb * m, W = pw + s * 2, H = ph + t + b, x = -W / 2, y = -H / 2;
  g.save(); g.translate(cx, cy); g.rotate(rot); scShadow(g, m, 1);
  const paper = B.mount_col || '#fdfbf5';
  g.fillStyle = paper;
  if (kind === 'film') { g.fillStyle = '#0d0b0a'; rrect(g, x, y, W, H, m * 0.012); g.fill(); }
  else if (kind === 'torn') { g.fillStyle = B.torn_col || '#f4ecdb'; scRip(g, x, y, W, H, seed, m * 0.02); g.fill(); }
  else if (kind === 'stamp') { g.beginPath(); const d = m * 0.021, nx = Math.round(W / (d * 2.9)), ny = Math.round(H / (d * 2.9)); g.moveTo(x, y); // a perforated edge, bitten in from all four sides
      for (let i = 0; i < nx; i++) { const u = x + W * (i + 0.5) / nx; g.lineTo(u - d, y); g.arc(u, y, d, Math.PI, 0, true); } g.lineTo(x + W, y);
      for (let i = 0; i < ny; i++) { const v = y + H * (i + 0.5) / ny; g.lineTo(x + W, v - d); g.arc(x + W, v, d, -Math.PI / 2, Math.PI / 2, true); } g.lineTo(x + W, y + H);
      for (let i = nx - 1; i >= 0; i--) { const u = x + W * (i + 0.5) / nx; g.lineTo(u + d, y + H); g.arc(u, y + H, d, 0, Math.PI, true); } g.lineTo(x, y + H);
      for (let i = ny - 1; i >= 0; i--) { const v = y + H * (i + 0.5) / ny; g.lineTo(x, v + d); g.arc(x, v, d, Math.PI / 2, -Math.PI / 2, true); } g.closePath(); g.fill(); }
  else if (kind === 'arch') { archPath(g, x, y, W, H); g.fill(); }
  else if (kind === 'cut') { rrect(g, x, y, W, H, m * 0.07); g.fill(); }
  else if (kind === 'brut') { noShadow(g); g.fillStyle = '#111'; g.fillRect(x + m * 0.045, y + m * 0.045, W, H); g.fillRect(x, y, W, H); }
  else if (kind === 'win') { g.fillStyle = '#c3c7cb'; g.fillRect(x, y, W, H); }
  else if (kind === 'bare') { g.fillStyle = '#000'; g.fillRect(x, y, W, H); }
  else if (kind === 'corners') { g.fillStyle = B.mount_col || '#efe4cd'; g.fillRect(x, y, W, H); }
  else g.fillRect(x, y, W, H);
  noShadow(g);
  if (kind === 'print' || kind === 'polaroid' || kind === 'corners' || kind === 'stamp') { g.save(); g.clip(); if (kind !== 'stamp') { g.beginPath(); g.rect(x, y, W, H); g.clip(); } scGrain(g, x, y, W, H, 0.8); g.restore(); }
  if (kind === 'film') { g.fillStyle = '#e9e2cf'; for (let px = x + m * 0.035; px < -x - m * 0.05; px += m * 0.088) for (const py of [y + m * 0.032, -y - m * 0.084]) { rrect(g, px, py, m * 0.044, m * 0.052, m * 0.01); g.fill(); }
    g.fillStyle = '#e8a23a'; g.font = `700 ${m * 0.028}px ${TYPE}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(`mojimoji 400   ▸ ${seed % 36 + 1}A`, x + m * 0.05, -y - m * 0.022); }
  // the photo
  g.save(); if (kind === 'arch') archPath(g, x + s, y + t, pw, ph); else if (kind === 'cut') rrect(g, x + s, y + t, pw, ph, m * 0.05); else { g.beginPath(); g.rect(x + s, y + t, pw, ph); } g.clip();
  g.translate(x + s + pw / 2, y + t + ph / 2); g.scale(zoom, zoom); scCover(g, img, -pw / 2, -ph / 2, pw, ph);
  if (B.sepia) { g.globalCompositeOperation = 'color'; g.fillStyle = 'rgba(120,82,45,.75)'; g.fillRect(-pw / 2, -ph / 2, pw, ph); g.globalCompositeOperation = 'source-over'; }
  g.restore();
  g.strokeStyle = 'rgba(30,18,8,.16)'; g.lineWidth = m * 0.004; if (kind !== 'arch' && kind !== 'cut' && kind !== 'bare') g.strokeRect(x + s, y + t, pw, ph);
  if (kind === 'arch') { g.strokeStyle = '#d9a441'; g.lineWidth = m * 0.012; archPath(g, x + s * 0.45, y + t * 0.45, W - s * 0.9, H - t * 0.9); g.stroke(); }
  if (kind === 'win') { g.fillStyle = '#10247a'; g.fillRect(x + s, y + s, pw, t - s * 1.6); g.fillStyle = '#fff'; g.font = `700 ${m * 0.058}px ${TYPE}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('memory.jpg', x + s * 1.8, y + s + (t - s * 1.6) / 2); g.textAlign = 'right'; g.fillText('_ ▢ ✕', -x - s * 1.8, y + s + (t - s * 1.6) / 2); }
  if (kind === 'corners') for (const [px, py, dx, dy] of [[x, y, 1, 1], [-x, y, -1, 1], [x, -y, 1, -1], [-x, -y, -1, -1]]) { const d = m * 0.17, o = m * 0.008; g.fillStyle = B.corner || '#1d1712'; scShadow(g, m * 0.3, 0.6); g.beginPath(); g.moveTo(px - dx * o, py - dy * o); g.lineTo(px + dx * d, py - dy * o); g.lineTo(px - dx * o, py + dy * d); g.closePath(); g.fill(); noShadow(g); }
  g.restore();
  return { W, H };
}

// ---- titles and the words you write ----
function scTitle(g, B, text, cx, cy, maxW, size, seed) {
  const r = mulberry32(seed * 41 + text.length); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (B.title === 'ransom') { // every letter cut from somewhere else
    const looks = [['#f7f2e6', '#141414', HEAD], ['#141414', '#f7f2e6', SERIF], ['#d93a2b', '#fff', BOLD], ['#ffd23f', '#141414', TYPE], ['#2f6fb5', '#fff', HEAD], ['#f4c7d4', '#5a1030', SERIF], ['#e9dfc6', '#141414', MARK]];
    const cut = [...text].map(ch => { const L = looks[Math.floor(r() * looks.length)]; g.font = `700 ${size}px ${L[2]}`; return { ch, L, w: ch === ' ' ? size * 0.42 : Math.max(size * 0.62, g.measureText(ch).width + size * 0.26) }; });
    const total = cut.reduce((a, c) => a + c.w + size * 0.05, 0), k = Math.min(1, maxW / total); g.translate(cx - total * k / 2, cy); g.scale(k, k); let x = 0;
    for (const c of cut) { if (c.ch !== ' ') { g.save(); g.translate(x + c.w / 2, (r() - 0.5) * size * 0.16); g.rotate((r() - 0.5) * 0.17); scScrap(g, 0, 0, c.w, size * (1.14 + r() * 0.16), 0, c.L[0], Math.floor(r() * 999), { amp: 4 }); g.fillStyle = c.L[1]; g.font = `700 ${size * (0.84 + r() * 0.14)}px ${c.L[2]}`; g.fillText(c.ch, 0, size * 0.04); g.restore(); } x += c.w + size * 0.05; }
    g.restore(); return;
  }
  const marker = B.title === 'marker', label = B.title === 'label', font = label ? HEAD : marker ? MARK : HW, big = label ? size * 0.78 : marker ? size : size * 1.3, str = label ? text.toUpperCase() : text;
  g.font = `400 ${big}px ${font}`; const w = g.measureText(str).width, k = Math.min(1, (maxW - size) / w); g.translate(cx, cy); g.rotate((r() - 0.5) * 0.07); g.scale(k, k);
  const bw = w + size * 1.1, bh = size * 1.6;
  if (label) { const [bg, ink] = B.label || ['#141414', '#fff']; scShadow(g, 160); g.fillStyle = bg; rrect(g, -bw / 2, -bh / 2, bw, bh, size * 0.1); g.fill(); noShadow(g); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.strokeRect(-bw / 2 + 9, -bh / 2 + 9, bw - 18, bh - 18); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(str, 2, size * 0.09); g.fillStyle = ink; g.fillText(str, 0, size * 0.04); }
  else if (marker) { const [bg, ink] = B.label || ['#ffe14d', '#17120c']; g.globalAlpha = 0.9; g.fillStyle = bg; scRip(g, -bw / 2 + size * 0.2, -size * 0.2, bw - size * 0.4, size * 0.66, seed, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#fffdf6'; g.lineWidth = size * 0.22; g.strokeText(str, 0, 0); g.fillStyle = ink; g.fillText(str, 0, 0); }
  else { const [bg, ink] = B.label || ['#fbf5e6', '#2b1c12']; scScrap(g, 0, 0, bw, bh, 0, bg, seed, { amp: 7 }); g.fillStyle = ink; g.fillText(str, 0, size * 0.02); for (const s of [-1, 1]) scTape(g, s * bw / 2, -bh * 0.3, size * 1.1, size * 0.4, s * 0.7, 'plain', 'rgba(232,214,160,.9)', seed + s); }
  g.restore();
}
function scCaption(g, B, text, cx, cy, maxW, size, onMount, ink) { // what you wrote on a photo
  g.save(); g.font = `700 ${size}px ${PEN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width, k = Math.min(1, maxW / (w + size * 0.9));
  g.translate(cx, cy); g.rotate(((text.length % 5) - 2) * 0.012); g.scale(k, k);
  if (!onMount) scScrap(g, 0, 0, w + size * 0.9, size * 1.25, 0, '#fbf6e8', text.length + 3, { amp: 4 });
  g.fillStyle = ink || '#1f1a2e'; g.fillText(text, 0, size * 0.03); g.restore();
}

// ---- where things go. Each place is x, y, width, height as parts of the space under the title; later ones lie on top ----
const PLACES = [
  [[[.08, .04, .84, .92]], [[.04, .09, .92, .82]]],
  [[[.02, .01, .8, .52], [.19, .47, .79, .52]], [[.01, .08, .55, .74], [.45, .19, .54, .74]], [[.05, .01, .9, .49], [.04, .5, .91, .49]], [[.18, .01, .8, .51], [.01, .46, .81, .53]]],
  [[[.02, .0, .95, .55], [.01, .54, .51, .45], [.49, .57, .5, .42]], [[.01, .02, .64, .68], [.55, .14, .44, .43], [.19, .66, .69, .33]], [[.01, .0, .72, .37], [.26, .31, .73, .37], [.03, .65, .73, .35]], [[.01, .0, .5, .46], [.49, .06, .5, .47], [.08, .5, .84, .49]]],
  [[[.01, .01, .57, .52], [.55, .05, .44, .42], [.02, .52, .44, .46], [.43, .49, .56, .5]], [[.01, .0, .98, .52], [.0, .54, .35, .44], [.33, .56, .34, .43], [.65, .53, .35, .45]], [[.01, .01, .49, .54], [.49, .0, .5, .4], [.01, .55, .53, .44], [.51, .4, .48, .59]], [[.0, .0, .7, .41], [.6, .2, .39, .36], [.01, .41, .4, .35], [.33, .56, .66, .43]]],
  [[[.01, .0, .6, .47], [.59, .03, .4, .31], [.56, .34, .43, .31], [.01, .48, .54, .33], [.3, .66, .69, .34]], [[.0, .0, .5, .34], [.5, .01, .5, .34], [.12, .33, .76, .36], [.0, .68, .5, .32], [.5, .69, .5, .31]], [[.01, .01, .44, .42], [.44, .0, .55, .32], [.46, .31, .53, .36], [.01, .43, .46, .3], [.14, .69, .76, .31]]],
  [[[.0, .0, .5, .34], [.5, .01, .5, .32], [.01, .34, .48, .33], [.5, .33, .5, .34], [.0, .66, .5, .34], [.5, .67, .5, .33]], [[.0, .0, .63, .42], [.62, .01, .38, .27], [.63, .28, .37, .27], [.01, .42, .37, .29], [.37, .54, .63, .31], [.0, .71, .4, .29]]]
];
function scAsp(x) { const w = x.videoWidth || x.width, h = x.videoHeight || x.height; return w && h ? w / h : 0.75; }
function scArrange(slots, shapes, AW, AH, pick) { // the layout that crops these photos least, and which photo goes in which place
  const all = slots.map(L => {
    const boxes = L.map(([x, y, w, h], i) => ({ i, a: (w * AW) / (h * AH), size: Math.sqrt(w * h) })).sort((p, q) => p.a - q.a);
    const pics = shapes.map((a, n) => ({ n, a })).sort((p, q) => p.a - q.a), at = []; let cost = 0;
    boxes.forEach((b, k) => { at[b.i] = pics[k].n; cost += Math.abs(Math.log(pics[k].a / b.a)) * b.size; });
    return { L, at, cost };
  }).sort((p, q) => p.cost - q.cost);
  const good = all.filter(o => o.cost <= all[0].cost * 1.35 + 0.06);
  return good[pick % good.length];
}
function scFree(boxes, top, want) { // the emptiest spots left on the page, for stickers to go
  const C = 45, nx = Math.ceil(PW / C), ny = Math.ceil(PH / C), spots = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { // how far each spot is from the edges, the title and the photos, worked out once
    const x = (i + 0.5) * C, y = (j + 0.5) * C; if (y < top) continue; let d = Math.min(Math.min(x, PW - x, y, PH - y) * 1.9 + 34, y - top + C / 2);
    for (const [bx, by, bw, bh] of boxes) d = Math.min(d, Math.hypot(Math.max(bx - x, 0, x - bx - bw), Math.max(by - y, 0, y - by - bh)) + C / 2);
    spots.push({ x, y, d });
  }
  const found = [];
  for (let k = 0; k < want; k++) {
    let best = null;
    for (const q of spots) {
      let d = q.d; for (const f of found) d = Math.min(d, (Math.hypot(f.x - q.x, f.y - q.y) - f.r) * 0.6);
      if (!best || d > best.r) best = { x: q.x, y: q.y, r: d };
    }
    if (!best || best.r < 46) break;
    found.push(best);
  }
  return found;
}
