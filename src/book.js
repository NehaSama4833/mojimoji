// =====================================================================
// scrapbook pages for Instagram (up to 80 photos), and a year recap video from photos and videos
// =====================================================================
let PH = 1350; // 1350: an Instagram post. 1920: a story
const BOOK_MAX = 100, PW = 1080;
// bg: what the page is made of. frame: how each photo sits on it
const BOOKS = [
  { name: 'Folk night', bg: 'folk', c: ['#a8322b', '#d9c48f'], frame: 'bare', ink: '#141010', font: HW, st: [], per: 5 },
  { name: 'Purple collage', bg: 'team', c: ['#1b0f4a', '#2b1670'], frame: 'mat', ink: '#ffffff', font: BOLD, st: [], per: 7 },
  { name: 'Polaroid wall', bg: 'plain', c: ['#e9dfd0', '#d8cab4'], frame: 'polaroid', ink: '#2b2118', font: HAND, st: ['📌', '✨'] },
  { name: 'Pink washi', bg: 'dots', c: ['#ff8fbf', '#ffd3e6'], frame: 'tape', ink: '#3a0a22', font: HAND, st: ['🎀', '💖', '🌸'] },
  { name: 'Newspaper', bg: 'news', c: ['#efe9dc', '#55504744'], frame: 'white', ink: '#161512', font: SERIF, st: [] },
  { name: 'Film roll', bg: 'plain', c: ['#111111', '#222222'], frame: 'film', ink: '#f4e7b0', font: TYPE, st: [] },
  { name: 'Cork board', bg: 'cork', c: ['#b98552', '#8a5c33'], frame: 'pin', ink: '#fff8ea', font: HAND, st: [] },
  { name: 'Notebook', bg: 'grid', c: ['#fbfaf5', '#9db8e8'], frame: 'tape', ink: '#1f2a6b', font: HAND, st: ['⭐', '✏️', '💭'] },
  { name: 'Y2K sparkle', bg: 'glow', c: ['#b7a6ff', '#8fe3ff', '#ffb3ea'], frame: 'round', ink: '#2a1459', font: BOLD, st: ['🦋', '💿', '✨', '💜'] },
  { name: 'Postcards', bg: 'stripes', c: ['#f3e3c3', '#e7d0a4'], frame: 'stamp', ink: '#7a2d14', font: SERIF, st: ['✈️', '📮'] },
  { name: 'Kraft paper', bg: 'speck', c: ['#c9a77a', '#8f6f47'], frame: 'torn', ink: '#2b1a08', font: TYPE, st: ['🌿', '🍂'] },
  { name: 'Midnight', bg: 'stars', c: ['#14163a', '#ffffff'], frame: 'white', ink: '#fff1b8', font: HAND, st: ['🌙', '⭐'] },
  { name: 'Picnic', bg: 'checks', c: ['#fff7ee', '#e8574855'], frame: 'polaroid', ink: '#8c1c13', font: HAND, st: ['🍓', '🍒', '🌼'] },
  { name: 'Magazine', bg: 'plain', c: ['#ffffff', '#f1f1f1'], frame: 'none', ink: '#111111', font: BOLD, st: [] }
];
// where the photos go on a page, by how many there are: x, y, width, height as parts of the page
const CELLS = [
  [[.08, .1, .84, .8]],
  [[.07, .05, .72, .44], [.21, .51, .72, .44]],
  [[.07, .04, .86, .45], [.04, .52, .45, .43], [.51, .54, .45, .42]],
  [[.04, .05, .46, .43], [.51, .08, .45, .42], [.05, .52, .45, .43], [.5, .54, .46, .42]],
  [[.04, .04, .48, .33], [.52, .06, .44, .31], [.12, .37, .76, .29], [.04, .67, .46, .29], [.5, .68, .46, .28]],
  [[.04, .04, .45, .3], [.51, .05, .45, .3], [.05, .355, .45, .3], [.5, .365, .45, .3], [.04, .67, .45, .29], [.51, .68, .45, .28]]
];
BOOKS.unshift(MORE_BOOKS.shift()); BOOKS.push(...MORE_BOOKS); // the brutalist page is listed first
let book = [], bookVids = 0, bookStyle = 1, bookSeed = 1, bookMode = 'pages', bookFiles = null, bookStop = false, bookBusy = false, recapSong = null;

function bookBack(g, B, W, H, seed) {
  if (B.bg === 'folk') { folkBack(g, W, H, seed); return; }
  if (B.back) { g.save(); B.back(g, W, H, seed); g.restore(); return; }
  const [a, b, c] = B.c, r = mulberry32(seed * 131 + 7), u = W / 1080; g.fillStyle = a; g.fillRect(0, 0, W, H);
  if (B.bg === 'team') { g.fillStyle = b; g.font = `700 ${150 * u}px ${BOLD}`; g.textBaseline = 'middle'; const t = `${bookTitle()}  `.repeat(6); for (let y = 70 * u, i = 0; y < H; y += 150 * u, i++) g.fillText(t, -(i % 4) * 170 * u, y); return; }
  if (B.bg === 'plain' || B.bg === 'glow') { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, a); q.addColorStop(B.bg === 'glow' ? 0.5 : 1, b); if (c) q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  g.fillStyle = b; g.strokeStyle = b;
  if (B.bg === 'dots') for (let y = 0, k = 0; y < H + 90 * u; y += 90 * u, k++) for (let x = k % 2 ? 45 * u : 0; x < W + 90 * u; x += 90 * u) { g.beginPath(); g.arc(x, y, 14 * u, 0, TAU); g.fill(); }
  if (B.bg === 'checks') for (let k = 0; k < W; k += 160 * u) { g.fillRect(k, 0, 80 * u, H); } if (B.bg === 'checks') for (let y = 0; y < H; y += 160 * u) g.fillRect(0, y, W, 80 * u);
  if (B.bg === 'stripes') { g.save(); g.translate(W / 2, H / 2); g.rotate(-0.7); for (let x = -H; x < H; x += 120 * u) g.fillRect(x, -H, 50 * u, H * 2); g.restore(); }
  if (B.bg === 'grid') { g.lineWidth = 2 * u; g.beginPath(); for (let x = 0; x < W; x += 54 * u) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += 54 * u) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); }
  if (B.bg === 'speck' || B.bg === 'cork') for (let i = 0; i < (B.bg === 'cork' ? 2600 : 900); i++) { g.globalAlpha = 0.15 + r() * 0.5; g.fillStyle = r() < 0.7 ? b : '#f2dcb8'; g.beginPath(); g.ellipse(r() * W, r() * H, (1 + r() * (B.bg === 'cork' ? 7 : 3)) * u, (1 + r() * 3) * u, r() * 3, 0, TAU); g.fill(); }
  if (B.bg === 'stars') for (let i = 0; i < 160; i++) { g.globalAlpha = 0.2 + r() * 0.8; g.beginPath(); g.arc(r() * W, r() * H, (1 + r() * 3.5) * u, 0, TAU); g.fill(); }
  if (B.bg === 'news') for (let x = 40 * u; x < W; x += 345 * u) for (let y = 30 * u; y < H; y += 22 * u) g.fillRect(x, y, (200 + r() * 105) * u, r() < 0.06 ? 14 * u : 7 * u);
  g.globalAlpha = 1;
}
// one photo, in its frame, inside the box x y w h
function bookCard(g, B, img, x, y, w, h, seed, zoom = 1) {
  const r = mulberry32(seed * 977 + 3), m = Math.min(w, h), iw = img.videoWidth || img.width, ih = img.videoHeight || img.height;
  const rot = B.frame === 'none' ? 0 : (r() - 0.5) * (B.frame === 'film' ? 0.06 : 0.13), side = m * (B.frame === 'none' ? 0 : B.frame === 'brut' ? 0.026 : B.frame === 'film' ? 0.035 : 0.045);
  const top = B.frame === 'film' ? m * 0.11 : B.frame === 'win' ? m * 0.13 : side, bot = B.frame === 'polaroid' || B.frame === 'pin' ? m * 0.15 : top;
  if (B.frame === 'mat' || B.frame === 'bare') { // collages: the photo fills its place
    const b = B.frame === 'mat' ? Math.max(8, m * 0.028) : 0; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(B.frame === 'mat' ? (r() - 0.5) * 0.06 : 0);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = m * 0.06; g.shadowOffsetY = m * 0.02; g.fillStyle = '#f6efe0'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
    g.beginPath(); g.rect(-w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b); g.clip(); g.scale(zoom, zoom); drawCover(g, img, iw, ih, -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b); g.restore(); return;
  }
  // the frame takes the shape of the photo, as far as the box allows
  const fit = clamp((w * 0.95 - side * 2) / (h * 0.95 - top - bot), 0.55, 1.8), shape = clamp(iw / ih, fit * 0.82, fit * 1.22); let pw = w * 0.95 - side * 2, ph = pw / shape; if (ph > h * 0.95 - top - bot) { ph = h * 0.95 - top - bot; pw = ph * shape; }
  const W = pw + side * 2, H = ph + top + bot, x0 = -W / 2, y0 = -H / 2;
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = m * 0.05; g.shadowOffsetY = m * 0.02; g.fillStyle = B.frame === 'film' ? '#050505' : B.frame === 'comic' ? '#111' : B.frame === 'win' ? '#c3c7cb' : '#fdfbf6';
  if (B.frame === 'brut') { g.shadowColor = 'transparent'; g.fillStyle = '#111'; g.fillRect(x0 + m * 0.045, y0 + m * 0.045, W, H); g.fillRect(x0, y0, W, H); } else if (B.frame === 'arch') { archPath(g, x0, y0, W, H); g.fill(); } else if (B.frame === 'torn') { tornPath(g, x0 - side, y0 - side, W + side * 2, H + side * 2, seed * 53 + 7); g.fill(); } else if (B.frame === 'round' || B.frame === 'none') { rrect(g, x0, y0, W, H, m * (B.frame === 'round' ? 0.09 : 0.015)); g.fill(); } else g.fillRect(x0, y0, W, H);
  g.shadowColor = 'transparent';
  if (B.frame === 'stamp') { g.fillStyle = B.c[0]; const d = m * 0.022; for (let px = x0; px <= -x0 + 1; px += d * 2.6) for (const py of [y0, -y0]) { g.beginPath(); g.arc(px, py, d, 0, TAU); g.fill(); } for (let py = y0; py <= -y0 + 1; py += d * 2.6) for (const px of [x0, -x0]) { g.beginPath(); g.arc(px, py, d, 0, TAU); g.fill(); } }
  if (B.frame === 'film') { g.fillStyle = '#e8e2d0'; for (let px = x0 + m * 0.03; px < -x0 - m * 0.04; px += m * 0.085) for (const py of [y0 + m * 0.03, -y0 - m * 0.08]) { rrect(g, px, py, m * 0.04, m * 0.05, m * 0.008); g.fill(); } }
  g.save(); if (B.frame === 'arch') { archPath(g, x0 + side, y0 + top, pw, ph); } else if (B.frame === 'round') rrect(g, x0 + side, y0 + top, pw, ph, m * 0.06); else { g.beginPath(); g.rect(x0 + side, y0 + top, pw, ph); } g.clip();
  g.translate(x0 + side + pw / 2, y0 + top + ph / 2); g.scale(zoom, zoom); if (B.tone) g.filter = B.tone; drawCover(g, img, iw, ih, -pw / 2, -ph / 2, pw, ph); g.restore();
  if (B.frame === 'arch') { g.strokeStyle = '#e6b450'; g.lineWidth = m * 0.014; archPath(g, x0, y0, W, H); g.stroke(); }
  if (B.frame === 'comic') { g.strokeStyle = '#fff'; g.lineWidth = m * 0.012; g.strokeRect(x0 + side * 0.5, y0 + side * 0.5, W - side, H - side); }
  if (B.frame === 'win') { g.fillStyle = '#10247a'; g.fillRect(x0 + side, y0 + side, pw, top - side * 1.6); g.fillStyle = '#fff'; g.font = `700 ${m * 0.055}px ${TYPE}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('memory.jpg', x0 + side * 1.6, y0 + side + (top - side * 1.6) / 2, pw * 0.6); g.textAlign = 'right'; g.fillText('_ □ ×', -x0 - side * 1.5, y0 + side + (top - side * 1.6) / 2, pw * 0.35); }
  if (B.frame === 'corners') for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [-x0, y0, -1, 1], [x0, -y0, 1, -1], [-x0, -y0, -1, -1]]) { g.fillStyle = '#c9a66b'; g.beginPath(); g.moveTo(cx - sx * side * 0.3, cy - sy * side * 0.3); g.lineTo(cx + sx * m * 0.16, cy - sy * side * 0.3); g.lineTo(cx - sx * side * 0.3, cy + sy * m * 0.16); g.closePath(); g.fill(); }
  if (B.frame === 'tape') for (const s of [-1, 1]) { g.save(); g.translate(s * W * 0.4, y0); g.rotate(-s * 0.6); g.globalAlpha = 0.82; g.fillStyle = FUNK[(seed + s + 7) % FUNK.length][0]; g.fillRect(-m * 0.11, -m * 0.03, m * 0.22, m * 0.06); g.restore(); }
  if (B.frame === 'pin') { g.fillStyle = FUNK[seed % FUNK.length][0]; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = m * 0.02; g.shadowOffsetY = m * 0.012; g.beginPath(); g.arc(0, y0 + m * 0.03, m * 0.032, 0, TAU); g.fill(); }
  g.restore();
}
function archPath(g, x, y, w, h) { const r = w / 2, up = Math.min(r, h * 0.45); g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + up); g.ellipse(x + r, y + up, r, up, 0, Math.PI, TAU); g.lineTo(x + w, y + h); g.closePath(); }
function bookWords(g, B, text, x, y, size, max) {
  g.save(); g.font = `700 ${size}px ${B.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (B.name !== 'Magazine') { g.strokeStyle = B.ink[1] === 'f' ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.85)'; g.lineWidth = size * 0.18; g.strokeText(text, x, y, max); }
  g.fillStyle = B.ink; g.fillText(text, x, y, max); g.restore();
}
function bookStickers(g, B, W, H, seed) {
  const r = mulberry32(seed * 389 + 11), u = W / 1080; if (!B.st.length) return;
  for (let k = 0; k < 3; k++) sticker(B.st[(seed + k) % B.st.length], k % 2 ? W - (30 + r() * 50) * u : (30 + r() * 50) * u, H * (0.12 + 0.34 * k + r() * 0.12), (90 + r() * 60) * u, (r() - 0.5) * 0.6, g);
}

// what makes each design its own: a label on every page and a few drawn things
const SAYS = ['core memory', 'no notes', 'we were here', 'peak era', 'the good days', 'main character', 'ok but this', 'never forgetting', 'my people', 'unreal', 'again pls', 'that one time'];
function bookTag(g, B, text, x, y, size, rot) { // words on a strip: torn paper, tape or a black label, by design
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `700 ${size}px ${B.font}`; const w = Math.min(PW * 0.8, g.measureText(text).width) + size * 1.1, h = size * 1.55;
  const dark = B.frame === 'film' || B.name === 'Magazine', fill = dark ? '#111' : B.name === 'Midnight' ? '#ffd94a' : B.name === 'Pink washi' || B.name === 'Y2K sparkle' ? '#fff36b' : '#fffdf5';
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = size * 0.25; g.shadowOffsetY = size * 0.1; g.fillStyle = fill; tornPath(g, -w / 2, -h / 2, w, h, text.length * 37 + 5); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = dark ? '#fff' : '#17130d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, size * 0.04, w - size * 0.6); g.restore();
}
function starShape(g, x, y, R, r, n, col) { g.save(); g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, d = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); g.restore(); }
function bookExtra(g, B, seed) { // drawn on top of the photos, mostly near the edges
  const r = mulberry32(seed * 613 + 1), side = () => r() < 0.5 ? 40 + r() * 70 : PW - 40 - r() * 70, up = () => 90 + r() * (PH - 180), col = () => FUNK[Math.floor(r() * FUNK.length)][0];
  g.save(); g.lineCap = 'round';
  if (B.name === 'Y2K sparkle') for (let i = 0; i < 7; i++) starShape(g, side(), up(), 34 + r() * 46, 9, 4, i % 2 ? '#fff' : '#ff3fb4');
  if (B.name === 'Pink washi' || B.name === 'Picnic') for (let i = 0; i < 4; i++) { const x = side(), y = up(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); for (let a = 0; a < 17; a++) g.lineTo(x - 70 + a * 9, y + Math.sin(a * 1.2) * 18); g.stroke(); }
  if (B.name === 'Notebook') { g.strokeStyle = '#e2453c'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, PH); g.stroke(); for (let i = 0; i < 4; i++) { const x = side(), y = up(); g.strokeStyle = '#2540b8'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, 46, 30, r() * 3, 0, TAU * 1.1); g.stroke(); } }
  if (B.name === 'Cork board') { g.strokeStyle = '#c62828'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, up()); for (let i = 1; i < 4; i++) g.lineTo(PW * i / 3, up()); g.stroke(); }
  if (B.name === 'Postcards') for (let i = 0; i < 2; i++) { const x = side(), y = up(); g.strokeStyle = 'rgba(122,45,20,.7)'; g.lineWidth = 4; for (const d of [62, 48]) { g.beginPath(); g.arc(x, y, d, 0, TAU); g.stroke(); } for (let k = -1; k < 2; k++) { g.beginPath(); for (let a = 0; a < 20; a++) g.lineTo(x + 40 + a * 8, y + k * 18 + Math.sin(a) * 7); g.stroke(); } }
  if (B.name === 'Midnight') for (let i = 0; i < 9; i++) { g.shadowColor = '#ffe680'; g.shadowBlur = 24; starShape(g, side(), up(), 14 + r() * 26, 7, 5, '#ffe680'); }
  if (B.name === 'Polaroid wall' || B.name === 'Kraft paper') for (let i = 0; i < 3; i++) { g.save(); g.translate(side(), up()); g.rotate(r() * 3 - 1.5); g.globalAlpha = 0.8; g.fillStyle = col(); g.fillRect(-85, -22, 170, 44); g.restore(); }
  if (B.name === 'Film roll') { g.fillStyle = '#f4e7b0'; g.font = `700 28px ${TYPE}`; g.fillText(`▸ ${String(seed % 36 + 1).padStart(2, '0')}A   mojimoji 400`, 30, PH - 14); }
  g.restore();
}
// a newspaper's name, a magazine's edge-to-edge pictures
function bookMast(g) {
  g.fillStyle = '#efe9dc'; g.fillRect(40, 30, PW - 80, 170); g.fillStyle = '#161512'; g.fillRect(40, 30, PW - 80, 7); g.fillRect(40, 193, PW - 80, 7);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 92px ${SERIF}`; g.fillText('THE DAILY MEMORY', PW / 2, 100, PW - 140); g.font = `italic 34px ${SERIF}`; g.fillText('special edition  •  everything that happened  •  priceless', PW / 2, 166, PW - 140);
}
function bookBleed(g, page, i, pic, hits) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH);
  const n = page.list.length, flip = (i + bookSeed) % 2, rows = n === 1 ? [1] : n === 2 ? [1, 1] : n === 3 ? [1, 2] : n === 4 ? [2, 2] : n === 5 ? [2, 1, 2] : [2, 2, 2], R = flip ? [...rows].reverse() : rows; let k = 0;
  R.forEach((c, row) => { for (let j = 0; j < c; j++, k++) { const im = pic(page.list[k]), x = j * PW / c, y = row * PH / R.length; drawCover(g, im, im.videoWidth || im.width, im.videoHeight || im.height, x + 7, y + 7, PW / c - 14, PH / R.length - 14); hits.push([page.list[k], x, y, PW / c, PH / R.length]); } });
}

// ---- the pages ----
const bookTitle = () => $('btitle').value.trim() || `my ${new Date().getFullYear()}`;
// collages: where the photos go, by how many there are
const PACK = [
  [[.05, .07, .9, .84]],
  [[.03, .03, .82, .48], [.15, .49, .82, .48]],
  [[.02, .02, .96, .44], [.02, .45, .55, .53], [.46, .49, .52, .48]],
  [[.02, .02, .72, .42], [.52, .24, .46, .34], [.02, .45, .52, .53], [.47, .58, .51, .39]],
  [[.02, .015, .96, .39], [.02, .4, .39, .31], [.41, .39, .57, .3], [.02, .71, .5, .27], [.52, .69, .46, .29]],
  [[.02, .015, .96, .34], [.015, .36, .37, .3], [.39, .35, .595, .3], [.015, .665, .45, .32], [.47, .655, .28, .33], [.75, .66, .235, .28]],
  [[.02, .015, .96, .315], [.015, .335, .34, .28], [.365, .33, .62, .275], [.015, .62, .42, .365], [.44, .61, .235, .3], [.68, .61, .305, .19], [.68, .805, .305, .175]],
  [[.02, .012, .96, .295], [.015, .312, .34, .27], [.365, .308, .62, .265], [.015, .59, .39, .25], [.415, .58, .24, .3], [.665, .58, .32, .21], [.015, .845, .39, .14], [.67, .8, .315, .185]]
];
const FOLK = [ // folk night: smaller photos, so the drawings show
  [[.13, .2, .74, .58]],
  [[.04, .09, .62, .38], [.34, .52, .62, .38]],
  [[.03, .08, .5, .31], [.45, .36, .52, .31], [.06, .65, .55, .27]],
  [[.03, .08, .46, .3], [.53, .15, .44, .3], [.04, .52, .47, .28], [.5, .62, .46, .3]],
  [[.02, .03, .4, .26], [.6, .07, .37, .27], [.5, .39, .4, .25], [.05, .59, .5, .23], [.56, .72, .38, .22]],
  [[.02, .03, .4, .25], [.6, .07, .37, .25], [.06, .34, .38, .24], [.53, .39, .4, .24], [.04, .62, .46, .23], [.56, .68, .39, .24]]
];
function bookPlan() { // 20 pages is the most Instagram takes in one post. Collages put photos on the cover too
  const B = BOOKS[bookStyle], packed = !!B.per, first = packed ? 0 : 1, rest = book.length - first, per = B.per || 3;
  const P = Math.min(20 - first, Math.ceil(rest / per)), pages = packed ? [] : [{ cover: true, list: [0] }];
  const counts = Array.from({ length: P }, (_, i) => Math.floor(rest / P) + (i < rest % P ? 1 : 0));
  let n = first; for (const c of counts) pages.push({ list: Array.from({ length: c }, () => n++) });
  if (packed && pages[0]) pages[0].title = true;
  return pages;
}
function bookPage(cvs, page, i, live) { // live: videos that are playing, by the number of the photo
  const g = cvs.getContext('2d'), B = BOOKS[bookStyle]; g.setTransform(cvs.width / PW, 0, 0, cvs.height / PH, 0, 0); bookBack(g, B, PW, PH, bookSeed + i);
  const hits = page.hits = [], pic = n => (live && live.get(n)) || book[n].img, flip = (i + bookSeed) % 2;
  const put = (n, x, y, w, h) => { bookCard(g, B, pic(n), x, y, w, h, bookSeed * 31 + n); hits.push([n, x, y, w, h]); };
  const words = () => { for (const [n, x, y, w, h] of hits) if (book[n].cap) bookCaption(g, book[n].cap, x + w / 2, y + h - Math.min(70, h * 0.16), w * 0.92, Math.min(84, Math.max(46, w * 0.13))); };
  if (B.pack) {
    page.list.forEach((n, k) => { const [x, y, w, h] = PACK[page.list.length - 1][k]; put(n, (flip ? 1 - x - w : x) * PW, y * PH, w * PW, h * PH); });
    g.save(); B.front(g, PW, PH, bookSeed + i); g.restore(); bookStickers(g, B, PW, PH, bookSeed + i); words(); if (page.title) bookTag(g, B, bookTitle(), PW / 2, PH * 0.94, 100, -0.04);
  } else if (B.name === 'Folk night') {
    folkArt(g, PW, PH, bookSeed + i);
    page.list.forEach((n, k) => { const [x, y, w, h] = FOLK[Math.min(5, page.list.length - 1)][k % 6]; put(n, (flip ? 1 - x - w : x) * PW, y * PH, w * PW, h * PH); });
    folkFront(g, PW, PH, bookSeed + i); words();
    if (page.title) bookTag(g, B, bookTitle(), PW / 2, PH - 72, 96, -0.03);
  } else if (B.name === 'Purple collage') {
    page.list.forEach((n, k) => { const [x, y, w, h] = PACK[page.list.length - 1][k]; put(n, (flip ? 1 - x - w : x) * PW, y * PH, w * PW, h * PH); });
    const at = hits.length > 2 ? hits[1] : hits[0];
    ticket(g, (flip ? 0.84 : 0.16) * PW, at[2] - 6, 250, 96, flip ? 0.08 : -0.08, '#d9ccff'); ticket(g, (flip ? 0.12 : 0.88) * PW, PH * 0.6, 170, 70, flip ? -0.5 : 0.5, '#f4eeda');
    starShape(g, (flip ? 0.06 : 0.94) * PW, at[2] + 8, 62, 34, 8, '#fff'); starShape(g, (flip ? 0.06 : 0.94) * PW, at[2] + 8, 34, 16, 8, '#2b1670');
    words(); if (page.title) bookTag(g, B, bookTitle(), PW / 2, at[2], 92, -0.04);
  } else if (B.name === 'Magazine') {
    if (page.cover) { const im = pic(0); drawCover(g, im, im.videoWidth || im.width, im.videoHeight || im.height, 0, 0, PW, PH); hits.push([0, 0, 0, PW, PH]); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 210px ${BOLD}`; g.fillText(bookTitle().toUpperCase(), PW / 2, 190, PW - 60); g.restore(); bookTag(g, B, 'THE PHOTO ISSUE', PW / 2, PH - 110, 60, 0); }
    else { bookBleed(g, page, i, pic, hits); words(); }
  } else if (page.cover) {
    if (B.name === 'Newspaper') { put(0, 40, 340, PW - 80, PH - 370); bookMast(g); bookTag(g, B, bookTitle().toUpperCase(), PW / 2, 290, 96, -0.02); }
    else { put(0, 70, 280, PW - 140, PH - 330); bookExtra(g, B, bookSeed); if (B.front) { g.save(); B.front(g, PW, PH, bookSeed); g.restore(); } bookTag(g, B, bookTitle(), PW / 2, 170, 140, -0.04); }
    words(); bookStickers(g, B, PW, PH, bookSeed + i);
  } else {
    page.list.forEach((n, k) => { const [x, y, w, h] = CELLS[page.list.length - 1][k]; put(n, (flip ? 1 - x - w : x) * PW, y * PH, w * PW, h * PH); });
    bookExtra(g, B, bookSeed + i); if (B.front) { g.save(); B.front(g, PW, PH, bookSeed + i); g.restore(); } words(); bookStickers(g, B, PW, PH, bookSeed + i);
  }
  return cvs;
}
function bookCaption(g, text, x, y, max, size) { // handwriting across the photo, readable on light and dark
  g.save(); g.font = `${size}px ${HW}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width; if (w > max) g.font = `${size * max / w}px ${HW}`;
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = size * 0.25; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(30,14,10,.55)'; g.lineWidth = size * 0.07; g.strokeText(text, x, y); g.fillText(text, x, y); g.restore();
}

// ---- adding ----
async function smallPic(f, max) { // photos are made smaller at once, so 80 of them fit in a phone
  const bm = await createImageBitmap(f), s = Math.min(1, max / Math.max(bm.width, bm.height)), c = mk('canvas'); c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close(); return c;
}
function openClip(url) {
  return new Promise((ok, no) => { const v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => ok(v); v.onerror = () => no(new Error('video')); v.src = url; setTimeout(() => no(new Error('slow video')), 15000); v.load(); });
}
const seekTo = (v, t) => new Promise(r => { const done = () => { v.onseeked = null; r(); }; v.onseeked = done; setTimeout(done, 2500); v.currentTime = t; });
async function bookAdd(files) {
  if (bookBusy) return; bookBusy = true; bookFiles = null; let bad = 0, over = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i], vid = isVid(f); if (!vid && !isImg(f)) continue;
    if (book.length >= BOOK_MAX) { over++; continue; }
    $('bnote').textContent = `Adding ${i + 1} of ${files.length}…`;
    try {
      if (vid) {
        const url = URL.createObjectURL(f), v = await openClip(url), d = isFinite(v.duration) ? v.duration : 0; await seekTo(v, d / 2);
        const c = mk('canvas'); c.width = 800; c.height = Math.round(800 * v.videoHeight / v.videoWidth) || 800; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        v.removeAttribute('src'); v.load(); book.push({ vid: true, url, dur: d, img: c, at: f.lastModified, name: f.name });
      } else book.push({ img: await smallPic(f, 900), at: f.lastModified, name: f.name });
    } catch (e) { console.warn('book add', e); bad++; }
  }
  bookBusy = false;
  bookShow(); if (bad || over) status(over ? `${BOOK_MAX} is the most. I kept the first ${BOOK_MAX}.` : `${bad} couldn't be opened here.`);
}
function bookClear() { for (const x of book) if (x.url) URL.revokeObjectURL(x.url); book = []; bookFiles = null; bookShow(); }

// ---- the screen: first pick a style, then add your photos ----
let bookStep = 'pick', otherPile = [], friendPile = false; // your photos and your friend's are never mixed
function usePile(friend) { if (friend === friendPile) return; [book, otherPile] = [otherPile, book]; friendPile = friend; }
function bookShow() {
  const n = book.length, pages = bookMode === 'pages', friend = bookMode === 'friend', make = bookStep === 'make', R = friend ? { min: 1 } : recapNow(), grid = $('bgrid'); bookFiles = null; mine = null;
  $('bpick').hidden = make; $('bdo').hidden = !make; $('btpl').hidden = pages; $('bstyles').hidden = !pages; $('btitle').hidden = pages || friend;
  $('bname').textContent = friend ? `For ${friendName()}` : make ? pages ? BOOKS[bookStyle].name : R.name : pages ? 'Scrapbook' : 'Year recap';
  $('bask').textContent = pages ? 'Pick a design for your pages.' : 'Pick a style. Your photos play oldest first.';
  [...$('btpl').children].forEach(x => x.setAttribute('aria-pressed', x.dataset.id === recapId));
  [...$('bstyles').children].forEach((x, i) => x.setAttribute('aria-pressed', i === bookStyle));
  grid.after($('bwrite')); $('bwrite').hidden = true; grid.textContent = ''; $('bsave').hidden = true; $('bout').hidden = true;
  if (!make) return;
  const hero = $('bprev'), tall = pages ? 450 : 640; if (hero.height !== tall) hero.height = tall;
  $('bhero').hidden = pages && n > 0; if (pages && !n && demoDone) drawDesign(hero, bookStyle);
  const chips = pages ? ['Up to 100 photos', 'Videos move', 'Tap a photo to write on it'] : friend ? [FRIEND_LOOKS.find(l => l.id === friendLook).name, `Song idea: ${FRIEND_SONG[friendDay]}`] : [`${R.min} or more photos`, `Best with ${R.best}`, `Song idea: ${R.song}`];
  $('binfo').textContent = ''; for (const c of chips) $('binfo').append(mk('span', '', c));
  $('badd').textContent = n ? 'Add more' : 'Add photos and videos'; $('badd').className = !n ? 'go' : pages ? 'wide' : '';
  $('bsong').hidden = pages || !n; $('bsong').textContent = recapSong ? `♪ ${recapSong.name.replace(/\.\w+$/, '').slice(0, 18)}` : 'Add a song';
  $('bmake').hidden = !n; $('bmake').disabled = !pages && n < R.min;
  $('bmake').textContent = pages ? 'Save all pages' : n < R.min ? `Add ${R.min - n} more to make it` : 'Make my video';
  $('bmore').hidden = !(pages && n);
  $('bnote').textContent = n ? `${n} added.` : pages ? '' : 'Playing with sample photos.';
  $('bthumbs').textContent = ''; if (!pages) for (const x of book.slice(0, 40)) { const c = mk('canvas'); c.width = 108; c.height = 136; drawCover(c.getContext('2d'), x.img, x.img.width, x.img.height, 0, 0, 108, 136); $('bthumbs').append(c); }
  for (const b of $('bsize').children) b.setAttribute('aria-pressed', +b.dataset.h === PH);
  if (pages && n) bookPlan().forEach((p, i) => {
    const d = mk('div'), c = mk('canvas'), save = mk('button', 'bsv', p.list.some(k => book[k].vid) ? `Save page ${i + 1} (video)` : `Save page ${i + 1}`); c.width = 540; c.height = Math.round(540 * PH / PW); bookPage(c, p, i);
    c.addEventListener('click', e => { // which photo was tapped
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * PW, y = (e.clientY - r.top) / r.height * PH, hit = [...p.hits].reverse().find(([, a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h);
      if (hit) bookWrite(hit[0], c, p, i);
    });
    save.addEventListener('click', async () => { if (bookBusy) return; const f = await pageFile(p, i); if (f) handOver(f, f.name); });
    d.append(c, save); grid.append(d);
  });
}
let writing = null;
function bookWrite(n, c, p, i) { if (bookBusy) return; writing = { n, c, p, i }; $('bwrite').hidden = false; $('bword').value = book[n].cap || ''; c.parentNode.after($('bwrite')); $('bword').focus(); }
function bookWrote() { if (!writing) return; const { n, c, p, i } = writing; book[n].cap = $('bword').value.trim(); bookPage(c, p, i); $('bwrite').hidden = true; bookFiles = null; $('bsave').hidden = true; writing = null; }
async function pageFile(p, i) { // a picture, or a short video if something on the page moves
  const num = String(i + 1).padStart(2, '0');
  if (!p.list.some(k => book[k].vid)) return new File([await pageBlob(p, i)], `mojimoji-${num}.jpg`, { type: 'image/jpeg' });
  const clips = p.list.filter(k => book[k].vid).slice(0, 4).map(k => ({ key: k, url: book[k].url, start: Math.max(0, book[k].dur / 2 - 2.5) })), c = mk('canvas'); c.width = PW; c.height = PH;
  bookPage(c, p, i); // the still parts are painted once
  const item = { len: 5, clips, draw: (g, t, live) => { bookPage(c, p, i, live); g.drawImage(c, 0, 0); } };
  return bookFilm([item], { w: PW, h: PH, name: `mojimoji-${num}` });
}
const pageBlob = (p, i) => { const c = mk('canvas'); c.width = PW; c.height = PH; bookPage(c, p, i); return new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); };
function zip(files) { // many pictures in one file, for browsers that can't share them all at once
  const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = d => { let c = -1; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const le = list => new Uint8Array(list.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255)));
  const parts = [], dir = []; let at = 0;
  for (const [name, data] of files) {
    const nm = new TextEncoder().encode(name), c = crc(data), same = [[20, 2], [0, 2], [0, 2], [0, 2], [33, 2], [c, 4], [data.length, 4], [data.length, 4], [nm.length, 2], [0, 2]];
    parts.push(le([[0x04034b50, 4], ...same]), nm, data); dir.push(le([[0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), nm); at += 30 + nm.length + data.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0);
  return new Blob([...parts, ...dir, le([[0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]])], { type: 'application/zip' });
}
async function bookReady() { // step 1: make the pages. Step 2 is its own tap, or phones refuse to open the share sheet
  const plan = bookPlan(), files = [];
  for (let i = 0; i < plan.length; i++) { $('bnote').textContent = `Making page ${i + 1} of ${plan.length}…`; const f = await pageFile(plan[i], i); if (!f) return; files.push(f); await sleep(0); }
  bookFiles = files; $('bnote').textContent = `${files.length} pages are ready.`; $('bsave').hidden = false; $('bsave').textContent = 'Save them to my phone'; $('bsave').scrollIntoView({ block: 'nearest' });
}
async function bookHand() {
  if (!bookFiles) return;
  if (bookFiles.length === 1) return handOver(bookFiles[0], bookFiles[0].name);
  if (navigator.canShare && navigator.canShare({ files: bookFiles })) { try { await navigator.share({ files: bookFiles }); status('Done.'); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  handOver(zip(await Promise.all(bookFiles.map(async f => [f.name, new Uint8Array(await f.arrayBuffer())]))), 'mojimoji-pages.zip');
}

// ---- the video: your pages as a reel, or your year ----
let bookShot = ''; // a picture from the middle of the last recording
async function bookFilm(items, o = {}) { // items: { len, draw(g, t, videos), clips? }. Gives back the video file
  const mime = window.MediaRecorder && MIMES.find(m => MediaRecorder.isTypeSupported(m)), c = $('bcv');
  if (!mime || !c.captureStream) { status('This browser can\'t make videos. Try Chrome or Safari.'); return null; }
  const was = bookBusy, hero = $('bhero').hidden; bookBusy = true; bookStop = false; c.hidden = false; $('bstop').hidden = false; $('bsave').hidden = true; $('bhero').hidden = true; $('bout').hidden = true; $('bout').pause(); c.width = o.w || 720; c.height = o.h || 1280;
  const g = c.getContext('2d'); ensureAC(); await ac.resume(); const out = ac.createMediaStreamDestination(); let song = null;
  const hush = ac.createConstantSource(); hush.offset.value = 0; hush.connect(out); hush.start(); // without any sound going in, some browsers cut the video short
  if (recapSong && bookMode !== 'pages') try { song = ac.createBufferSource(); song.buffer = await ac.decodeAudioData(await recapSong.arrayBuffer()); song.loop = true; song.connect(out); song.connect(ac.destination); } catch (e) { song = null; status('That song can\'t be read here. Making it without.'); }
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  const vs = c.captureStream(30), rec = new MediaRecorder(new MediaStream([...vs.getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: mime, videoBitsPerSecond: 8e6 });
  const parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; const done = new Promise(r => { rec.onstop = r; });
  rec.start(500); rec.pause(); song?.start();
  c.scrollIntoView({ block: 'nearest' });
  let clock = 0;
  for (let i = 0; i < items.length && !bookStop; i++) {
    const it = items[i], live = new Map(), srcs = []; $('bnote').textContent = items.length > 1 ? `Recording ${i + 1} of ${items.length}. Keep this screen open.` : 'Recording. Keep this screen open.';
    if (it.clips?.length) {
      rec.pause(); // the clips load while nothing is being recorded
      for (const [k, clip] of it.clips.entries()) try {
        const v = await openClip(clip.url); v.loop = true; await seekTo(v, clip.start);
        if (!song && !k) { const src = ac.createMediaElementSource(v); src.connect(out); src.connect(ac.destination); srcs.push(src); } else v.muted = true;
        await v.play().catch(() => { v.muted = true; return v.play(); }); live.set(clip.key, v);
      } catch (e) { console.warn('recap clip', e); }
    }
    if (i === items.length >> 1) { it.draw(g, it.len * 0.9, live); bookShot = c.toDataURL('image/jpeg', 0.8); }
    it.draw(g, 0, live); if (rec.state === 'paused') { rec.resume(); clock = performance.now(); } else clock ||= performance.now();
    for (let t = 0; t < it.len && !bookStop; t = (performance.now() - clock) / 1000) { it.draw(g, Math.max(0, t), live); await sleep(Math.max(5, Math.min(30, (it.len - t) * 1000))); }
    clock += it.len * 1000;
    for (const v of live.values()) { v.pause(); v.removeAttribute('src'); v.load(); } for (const x of srcs) x.disconnect();
  }
  rec.stop(); await done; try { song?.stop(); } catch (e) {} hush.stop(); vs.getTracks().forEach(x => x.stop()); bookBusy = was; $('bstop').hidden = true; c.hidden = true; $('bhero').hidden = hero;
  if (bookStop) { $('bnote').textContent = 'Stopped.'; return null; }
  return new File([new Blob(parts, { type: mime.split(';')[0] })], `${o.name || 'mojimoji-video'}.${mime.includes('mp4') ? 'mp4' : 'webm'}`, { type: mime.split(';')[0] });
}
async function bookVideo(items, name) {
  const f = await bookFilm(items, { name }); if (!f) return;
  const v = $('bout'); URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(f); v.poster = bookShot; v.hidden = false; $('bhero').hidden = true;
  bookFiles = [f]; $('bnote').textContent = 'Your video is ready.'; $('bsave').hidden = false; $('bsave').textContent = 'Save the video'; $('bsave').scrollIntoView({ block: 'nearest' });
}
function pagesReel() {
  const B = BOOKS[bookStyle];
  return bookPlan().map((p, i) => { const page = mk('canvas'); page.width = 720; page.height = Math.round(720 * PH / PW); bookPage(page, p, i);
    return { len: 1.6, draw: (g, t) => { bookBack(g, B, 720, 1280, bookSeed); const z = 1 + 0.03 * t / 1.6 + 0.05 * Math.exp(-t / 0.09); g.save(); g.translate(360, 640); g.scale(z, z); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 30; const h = Math.min(1240, 680 * PH / PW), w = h * PW / PH; g.drawImage(page, -w / 2, -h / 2, w, h); g.restore(); } }; });
}
function recapReel(list = [...book].sort((a, b) => a.at - b.at), title = bookTitle()) {
  const B = BOOKS[bookStyle], months = new Set(list.map(x => new Date(x.at).toISOString().slice(0, 7))).size > 1;
  const raw = list.reduce((a, x) => a + (x.vid ? 3 : 1.6), 0), k = Math.min(1, 86 / raw); // at most about a minute and a half
  const card = (text, small) => ({ len: 2, draw: (g, t) => { bookBack(g, B, 720, 1280, bookSeed); const z = 1 + 0.12 * Math.exp(-t / 0.15); g.save(); g.translate(360, 640); g.scale(z, z); bookWords(g, B, text, 0, -30, 120, 640); bookWords(g, B, small, 0, 80, 46, 620); g.restore(); bookStickers(g, B, 720, 1280, bookSeed); } });
  const items = list.map((x, i) => {
    const len = Math.max(0.6, (x.vid ? Math.min(3, x.dur || 3) : 1.6) * k), label = months ? new Date(x.at).toLocaleString('en', { month: 'long' }).toLowerCase() : '';
    return { len, clips: x.vid ? [{ key: 0, url: x.url, start: Math.max(0, x.dur / 2 - len / 2) }] : [],
      draw: (g, t, live) => { const v = live?.get(0); bookBack(g, B, 720, 1280, bookSeed + i); bookCard(g, B, v && v.readyState > 1 ? v : x.img, 20, 100, 680, 1030, bookSeed * 31 + i, x.vid ? 1 : 1 + 0.07 * t / len); if (label) bookWords(g, B, label, 360, 1190, 64, 640); bookStickers(g, B, 720, 1280, bookSeed + i); } };
  });
  return [card(title, 'a little recap'), ...items, card('that was it', 'see you next year')];
}

$('bsize').addEventListener('click', e => { const h = +e.target.dataset.h; if (h && !bookBusy) { PH = h; bookShow(); } });
$('bwok').addEventListener('click', bookWrote); $('bword').addEventListener('keydown', e => { if (e.key === 'Enter') bookWrote(); });
$('badd').addEventListener('click', () => $('fbook').click());
$('fbook').addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) bookAdd(fs); });
$('bsong').addEventListener('click', () => $('fbsong').click());
$('fbsong').addEventListener('change', e => { recapSong = e.target.files[0] || recapSong; e.target.value = ''; bookShow(); });
$('btitle').addEventListener('change', () => { if (!bookBusy) bookShow(); });
$('bshuffle').addEventListener('click', () => { if (!bookBusy) { bookSeed++; bookShow(); } });
$('bclear').addEventListener('click', () => { if (!bookBusy) bookClear(); });
$('bmake').addEventListener('click', async () => { if (bookBusy || !book.length) return; if (bookMode === 'pages') { bookBusy = true; await bookReady(); bookBusy = false; } else await makeRecap(); });
async function makeRecap() {
  BEAT = 0; bookBusy = true;
  if (recapSong) try { ensureAC(); await ac.resume(); BEAT = findBeat(await ac.decodeAudioData(await recapSong.arrayBuffer())); } catch (e) {}
  await needCardFonts(); bookBusy = false;
  const list = [...book].sort((a, b) => a.at - b.at);
  if (bookMode === 'friend') return bookVideo(friendItems(list), `mojimoji-${friendDay}`);
  const R = recapNow(); await bookVideo(R.build ? R.build(list, bookTitle()) : recapReel(), `mojimoji-${R.id}`);
}
$('breel').addEventListener('click', () => { if (!bookBusy && book.length) bookVideo(pagesReel(), 'mojimoji-scrapbook'); });
$('bstop').addEventListener('click', () => { bookStop = true; });
$('bsave').addEventListener('click', bookHand);
$('bback').addEventListener('click', () => { if (bookBusy) { bookStop = true; return; } $('bout').pause(); if (bookMode === 'friend') show('friend'); else if (bookStep === 'make') { bookStep = 'pick'; bookShow(); toTop(); } else show('start'); });
