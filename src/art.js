// =====================================================================
// our own drawings for the collage designs: a sun, a moon and a star with faces, music notes, folk borders
// =====================================================================
const HW = 'Parisienne,"Dancing Script",cursive', HAND = '"Segoe Print","Bradley Hand","Dancing Script",cursive', BOLD = '"Archivo Narrow","Arial Narrow",sans-serif', TYPE = '"Courier New",monospace', SERIF = 'Georgia,"Times New Roman",serif';
const HEAD = '"Archivo Black","Arial Black",sans-serif', GRO = '"Space Grotesk",system-ui,sans-serif', POPS = ['#ff5b2e', '#ffd23f', '#7fc8ff', '#ff90c2', '#b9f36b'];
let handAsked = null;
const needHand = () => handAsked ||= new FontFace('Parisienne', 'url(fonts/parisienne.woff2)').load().then(f => { document.fonts.add(f); }).catch(() => {});
function artFace(g, s, col) { // closed-lip face with lashes and rosy cheeks, s = size
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.045; g.lineCap = 'round';
  for (const x of [-0.34, 0.34]) { g.beginPath(); g.arc(x * s, -0.2 * s, 0.2 * s, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); g.beginPath(); g.arc(x * s, -0.2 * s, 0.15 * s, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(x * s + k * 0.09 * s, -0.07 * s); g.lineTo(x * s + k * 0.13 * s, 0.02 * s); g.stroke(); } }
  g.beginPath(); g.moveTo(0.02 * s, -0.16 * s); g.quadraticCurveTo(-0.08 * s, 0.14 * s, 0.06 * s, 0.14 * s); g.stroke();
  g.beginPath(); g.moveTo(-0.17 * s, 0.34 * s); g.quadraticCurveTo(-0.06 * s, 0.27 * s, 0, 0.33 * s); g.quadraticCurveTo(0.06 * s, 0.27 * s, 0.17 * s, 0.34 * s); g.quadraticCurveTo(0, 0.48 * s, -0.17 * s, 0.34 * s); g.fillStyle = '#b8342c'; g.fill();
  g.globalAlpha = 0.45; g.fillStyle = '#e8506a'; for (const x of [-0.48, 0.48]) { g.beginPath(); g.arc(x * s, 0.14 * s, 0.13 * s, 0, TAU); g.fill(); } g.restore();
}
function artSun(g, x, y, R) {
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.strokeStyle = '#a63a14'; g.lineWidth = R * 0.025;
  for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * TAU / 16); g.fillStyle = i % 2 ? '#ee7b2d' : '#f4a63a'; g.beginPath(); g.moveTo(-R * 0.13, -R * 0.55); g.quadraticCurveTo(R * (i % 2 ? 0.14 : -0.02), -R * 0.82, 0, -R * (i % 2 ? 0.92 : 1.12)); g.quadraticCurveTo(R * 0.04, -R * 0.78, R * 0.13, -R * 0.55); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = '#f9bd55'; g.beginPath(); g.arc(0, 0, R * 0.58, 0, TAU); g.fill(); g.stroke(); artFace(g, R * 0.55, '#7a2a12'); g.restore();
}
function artMoon(g, x, y, R) {
  g.save(); g.translate(x, y); g.rotate(-0.25); g.fillStyle = '#f6b23c'; g.strokeStyle = '#fff3d6'; g.lineWidth = R * 0.05;
  g.beginPath(); g.arc(0, 0, R, 0.42 * Math.PI, 1.58 * Math.PI); g.bezierCurveTo(-R * 0.45, -R * 0.6, -R * 0.45, R * 0.6, R * Math.cos(0.42 * Math.PI), R * Math.sin(0.42 * Math.PI)); g.closePath(); g.fill(); g.stroke();
  g.translate(-R * 0.67, 0); g.strokeStyle = '#7a2a12'; g.lineWidth = R * 0.028; g.lineCap = 'round';
  g.beginPath(); g.arc(R * 0.04, -R * 0.16, R * 0.14, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); g.beginPath(); g.arc(R * 0.04, -R * 0.2, R * 0.12, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.beginPath(); g.moveTo(R * 0.04, R * 0.18); g.quadraticCurveTo(R * 0.13, R * 0.25, R * 0.22, R * 0.19); g.stroke(); g.globalAlpha = 0.45; g.fillStyle = '#e8506a'; g.beginPath(); g.arc(-R * 0.05, R * 0.04, R * 0.09, 0, TAU); g.fill(); g.restore();
}
function artStar(g, x, y, R) {
  g.save(); g.translate(x, y); g.rotate(0.12); g.fillStyle = '#e9cf8f'; g.strokeStyle = '#6b3b17'; g.lineWidth = R * 0.05; g.lineJoin = 'round';
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? R * 0.58 : R; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); g.stroke(); artFace(g, R * 0.5, '#4a260d'); g.restore();
}
function artNote(g, x, y, s, rot, col = '#14100e') {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = g.strokeStyle = col; g.lineWidth = s * 0.09;
  for (const dx of [0, s * 0.75]) { g.beginPath(); g.ellipse(dx, 0, s * 0.24, s * 0.17, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(dx + s * 0.2, -s * 0.04); g.lineTo(dx + s * 0.2, -s); g.stroke(); }
  g.lineWidth = s * 0.17; g.beginPath(); g.moveTo(s * 0.2, -s); g.lineTo(s * 0.95, -s * 0.94); g.stroke(); g.restore();
}
function artHeart(g, x, y, s, col) { g.save(); g.translate(x, y); g.fillStyle = col; g.strokeStyle = '#f3e6c4'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(0, s * 0.8); g.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.6, -s, 0, -s * 0.3); g.bezierCurveTo(s * 0.6, -s, s * 1.4, -s * 0.2, 0, s * 0.8); g.stroke(); g.fill(); g.restore(); }
function folkBack(g, W, H, seed) {
  const r = mulberry32(seed * 17 + 3), u = W / 1080, stripes = ['#a8322b', '#d9c48f', '#7d8b3f', '#c9735a', '#e8d9b0', '#8e2a24'];
  for (let x = 0, i = 0; x < W; i++) { const w = (i % 3 === 1 ? 34 : 70) * u; g.fillStyle = stripes[(i + seed) % stripes.length]; g.fillRect(x, 0, w + 1, H); x += w; }
  g.globalAlpha = 0.12; g.fillStyle = '#2a0d08'; for (let i = 0; i < 1800; i++) g.fillRect(r() * W, r() * H, 3 * u, (4 + r() * 14) * u); g.globalAlpha = 1; // the weave of cloth
  for (const y of [0, H - 130 * u]) {
    g.fillStyle = '#e9ddb8'; g.fillRect(0, y, W, 130 * u); g.fillStyle = '#2e3f66'; for (let x = 0; x < W; x += 44 * u) { g.fillRect(x, y, 22 * u, 22 * u); g.fillRect(x + 22 * u, y + 108 * u, 22 * u, 22 * u); }
    g.strokeStyle = '#5f7032'; g.lineWidth = 7 * u; g.beginPath(); for (let x = 0; x <= W; x += 12 * u) g.lineTo(x, y + 65 * u + Math.sin(x / (55 * u)) * 20 * u); g.stroke();
    for (let x = 90 * u, i = 0; x < W; x += 180 * u, i++) if (i % 2) artHeart(g, x, y + 66 * u, 30 * u, '#a3283a'); else { g.fillStyle = '#6f8a3a'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * 28 * u, y + 65 * u, 28 * u, 13 * u, d * 0.5, 0, TAU); g.fill(); } }
  }
}
function folkArt(g, W, H, seed) {
  const u = W / 1080, flip = seed % 2;
  const X = v => (flip ? 1 - v : v) * W;
  g.save(); g.fillStyle = '#4a1418'; g.fillRect(W * 0.17, H * 0.19, W * 0.66, H * 0.62); // the night panel with its starry edge
  g.strokeStyle = '#efe2bd'; g.lineWidth = 34 * u; g.strokeRect(W * 0.21, H * 0.215, W * 0.58, H * 0.57); g.fillStyle = '#3a1013';
  for (let x = W * 0.21; x <= W * 0.79; x += 46 * u) for (const y of [H * 0.215, H * 0.785]) starShape(g, x, y, 14 * u, 4 * u, 4, '#3a1013'); for (let y = H * 0.215; y <= H * 0.785; y += 46 * u) for (const x of [W * 0.21, W * 0.79]) starShape(g, x, y, 14 * u, 4 * u, 4, '#3a1013');
  g.restore();
  artSun(g, X(0.68), H * 0.29, 210 * u); artMoon(g, X(0.36), H * 0.5, 190 * u); artStar(g, X(0.66), H * 0.69, 180 * u); artSun(g, X(0.6), H * 0.03, 150 * u);
}
function folkFront(g, W, H, seed) { // drawn over the photos, at the edges
  const u = W / 1080, flip = seed % 2, X = v => (flip ? 1 - v : v) * W;
  artNote(g, X(0.08), H * 0.86, 110 * u, -0.2); artNote(g, X(0.87), H * 0.55, 90 * u, 0.2); artNote(g, X(0.21), H * 0.93, 70 * u, 0.1);
  starShape(g, X(0.1), H * 0.33, 46 * u, 18 * u, 5, '#f3a63b'); artHeart(g, X(0.91), H * 0.84, 34 * u, '#c02b46');
}
function ticket(g, x, y, w, h, rot, col) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = h * 0.25; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(60,30,110,.55)'; g.lineWidth = h * 0.06; g.strokeRect(-w / 2 + h * 0.14, -h / 2 + h * 0.14, w - h * 0.28, h * 0.72); g.fillStyle = col; for (let k = -h / 2; k < h / 2; k += h * 0.25) for (const sx of [-w / 2, w / 2]) { g.beginPath(); g.arc(sx, k + h * 0.12, h * 0.09, 0, TAU); g.fill(); } g.restore(); }
