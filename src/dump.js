// =====================================================================
// "Photo dump": six pages laid out like a hand-made collage. Every page has its own paper, photo spots, frames and
// stickers, all drawn here in page pixels (1080 x 1350). A story (1920) gets more paper above and below.
const dpPath = (g, d, fill, stroke, lw) => { const p = new Path2D(d); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } if (fill) { g.fillStyle = fill; g.fill(p); } return p; };
const dpPoly = (g, pts, fill, stroke, lw) => dpPath(g, 'M' + pts + 'Z', fill, stroke, lw);
const dpLine = (g, d, col, lw) => dpPath(g, d, null, col, lw);
const dpRect = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
const dpSoft = (g, on) => { g.shadowColor = on ? 'rgba(0,0,0,.35)' : 'transparent'; g.shadowBlur = on ? 10 : 0; g.shadowOffsetY = on ? 4 : 0; };
function dpText(g, s, x, y, size, col, o = {}) { // words at a spot, turned by o.deg
  g.save(); g.translate(x, y); g.rotate((o.deg || 0) * Math.PI / 180); g.font = `${o.weight || 500} ${size}px ${o.font || 'Roboto,"Helvetica Neue",Arial,sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = o.lw || size * 0.12; g.lineJoin = 'round'; g.strokeText(s, 0, 0, o.max); }
  g.fillStyle = col; g.fillText(s, 0, 0, o.max); g.restore();
}

// ---- the papers ----
// page 1: the stripes, height and colour of each, top to bottom
const DP_STRIPES = '8d5dce4 4d2d4d3 14cecbc2 7b5a993 153f3124 48fa5cc 2880aad0 2453372b 10524040 2095afd4 5212832 15322424 14cbc2bd 5b8c7ce 7aac5e0 20cee0ee 5544238 31583728 21563a2f 8a2bad6 129bc1e6 338aadd3 1288acc4 134c352f 11c3d1d1 89dbfd8 10b2cfdf 10c1d4d8 18b8c2b9 89a9376 436281b 11332e2b 988afd0 128ab0df 1343383c 64d3d30 45503321 2083b0cf 6272733 18272121 15bcb5a5 499adb8 88eb2c8 6acccd7 19bbd0d1 16462d29 2345231a 253a211d 2385a9cb 307699c1 69cbbd7 147697b8 15472a24 6c5c9cc 6b9ccdd 996b0cb 13becee7 6c7d5d8 4c4cac6 28bec2b3 535211a 12251b1c 40809abd 173f2621 153f2212 12472a2c 77c96bb 206d9ac1 4181a27 201e1818 4a8a296 12bab1a2 7abb1b1 108caec9 17b3cada 13b7c4ca 43381f1b 7331f20 83a1e10 1287775e 47d9bb7 227aa1c8 87091ba 266184ac 1089a6b6 126683a5 18271513 7a3abad 4a3b3c0 48ba7bd 107a99b6 22a0b4bf 4a3a39b 19a29c8c 97f7657 9211d14 8111217 45d7c99 245d83a8 16201b21 52b2122'.split(' ').map(s => [parseInt(s.slice(0, -6), 10), '#' + s.slice(-6)]);
function dpStripes(g, H) { // the last six figures of each entry are the colour
  for (let y = 0, i = 0; y < H; i++) { const [h, col] = DP_STRIPES[i % DP_STRIPES.length]; dpRect(g, 0, y, 1080, h + 1, col); y += h; }
}
function dpDoodle(g, H) { // page 2: creased cream paper, ruled, with crayon curls
  dpRect(g, 0, 0, 1080, H, '#d9c6a4'); const r = mulberry32(41);
  for (let i = 0; i < 46; i++) { const x = r() * 1080, y = r() * H, R = 80 + r() * 200, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, r() < 0.6 ? 'rgba(255,244,218,.75)' : 'rgba(120,96,62,.3)'); q.addColorStop(1, 'rgba(255,244,218,0)'); dpRect(g, x - R, y - R, R * 2, R * 2, q); }
  for (let i = 0; i < 70; i++) { const x = r() * 1080, y = r() * H, a = r() * TAU, L = 90 + r() * 170; dpPoly(g, `${x},${y} ${x + Math.cos(a) * L},${y + Math.sin(a) * L} ${x + Math.cos(a + 1) * L * 0.6},${y + Math.sin(a + 1) * L * 0.6}`, r() < 0.5 ? 'rgba(255,248,226,.22)' : 'rgba(96,70,40,.11)'); }
  for (let i = 0; i < 44; i++) { let x = r() * 1080, y = r() * H, a = r() * TAU; const pts = [[x, y]]; for (let j = 0; j < 4; j++) { a += r() - 0.5; x += Math.cos(a) * 55; y += Math.sin(a) * 55; pts.push([x, y]); } const d = o => 'M' + pts.map(q => `${q[0] + o} ${q[1] + o}`).join(' L'); dpLine(g, d(0), 'rgba(255,250,232,.55)', 3); dpLine(g, d(4), 'rgba(92,68,40,.22)', 3); }
  for (let x = 26; x < 1080; x += 103) dpRect(g, x, 0, 4, H, 'rgba(86,116,118,.45)');
  const cols = ['#b8432f', '#3f6f8e', '#c98a2b', '#7a9440', '#a8417a'];
  const curl = (x, y, col, kind) => {
    for (let k = 0; k < 5; k++) {
      g.save(); g.translate(x + (r() - 0.5) * 6, y + (r() - 0.5) * 6); g.strokeStyle = col; g.globalAlpha = 0.34; g.lineWidth = 7 + r() * 6; g.lineCap = 'round'; g.setLineDash([9 + r() * 14, 3 + r() * 5]); g.beginPath();
      if (kind === 0) for (let a = 0; a < 11; a += 0.25) g.lineTo(Math.cos(a) * a * 6, Math.sin(a) * a * 6);
      else if (kind === 1) g.arc(0, 0, 52, 0.5, TAU - 0.9);
      else { g.moveTo(0, -58); g.lineTo(34, 0); g.lineTo(0, 58); g.lineTo(-34, 0); g.closePath(); }
      g.stroke(); g.restore();
    }
  };
  for (let row = 0; row * 200 < H + 100; row++) for (let c = 0; c < 6; c++) curl(c * 206 + (row % 2) * 100 + 20, row * 200 + 60, cols[(row + c * 2) % cols.length], (row + c) % 3);
  for (let i = 0; i < H * 5; i++) dpRect(g, r() * 1080, r() * H, 2.5, 2.5, r() < 0.6 ? 'rgba(255,246,220,.5)' : 'rgba(90,66,38,.2)');
  scGrain(g, 0, 0, 1080, H, 0.9);
}
// page 3: black dots on cream, one tile of 468 x 600 over and over
const DP_DOTS = [[28, [68, 161, 306, 399]], [75, [21, 114, 207, 260, 353, 446]], [123, [68, 161, 306, 399]], [169, [21, 114, 207, 260, 353, 446]], [240, [233]], [263, [21, 114, 207, 260, 353, 446]], [334, [21, 114, 207, 260, 353, 446]], [381, [68, 161, 306, 399]], [428, [21, 114, 207, 260, 353, 446]], [476, [68, 161, 306, 399]], [522, [21, 114, 207, 260, 353, 446]], [570, [68, 161, 306, 399]]];
function dpDots(g, H) {
  dpRect(g, 0, 0, 1080, H, '#f3efe6');
  for (let x = 0; x < 1080; x += 6) dpRect(g, x, 0, 1, H, 'rgba(120,100,60,.05)');
  for (let y = 0; y < H; y += 6) dpRect(g, 0, y, 1080, 1, 'rgba(120,100,60,.05)');
  for (let ty = 0; ty < H + 20; ty += 600) for (let tx = 0; tx < 1100; tx += 468) {
    for (const [y, xs] of DP_DOTS) for (const x of xs) dot(g, tx + x, ty + y, 9.5, '#0e0d0c');
    dpPoly(g, `${tx},${ty - 9} ${tx + 9},${ty} ${tx},${ty + 9} ${tx - 9},${ty}`, '#3f5a24', '#e3e0d0', 3);
  }
}
function dpUpright(g, H) { // page 4: red and gold upright stripes with a woven look
  dpRect(g, 0, 0, 1080, H, '#bbaf5d');
  for (let x = 36 - 98.4; x < 1080; x += 98.4) { dpRect(g, x - 8, 0, 8, H, '#c59861'); dpRect(g, x, 0, 48, H, '#aa4541'); dpRect(g, x + 48, 0, 9, H, '#944c2c'); }
  const r = mulberry32(7); for (let i = 0; i < H * 6; i++) dpRect(g, r() * 1080, r() * H, 3, 5, r() < 0.5 ? 'rgba(255,230,160,.17)' : 'rgba(80,30,10,.14)');
  scGrain(g, 0, 0, 1080, H, 0.7);
}
function dpStarry(g, H) { // page 5: cream stars on olive
  dpRect(g, 0, 0, 1080, H, '#82813c');
  for (let x = 0; x < 1080; x += 5) dpRect(g, x, 0, 2, H, 'rgba(60,60,20,.09)');
  for (let ty = 0; ty < H + 40; ty += 200) for (let k = -10; k < 8; k++) {
    for (const y of [26, 100, 173]) starShape(g, 654 + k * 69.4, ty + y, 13, 6.5, 6, '#ece7d6');
    for (const y of [60, 139]) starShape(g, 620 + k * 69.4, ty + y, 13, 6.5, 6, '#ece7d6');
    starShape(g, 620 + k * 69.4, ty + 200, 6, 2, 4, '#dcd8bd'); dot(g, 654 + k * 69.4, ty + 200, 2.5, '#dcd8bd');
  }
  scGrain(g, 0, 0, 1080, H, 0.6);
}
function dpZigzag(g, H) { // page 6: purple cloth with mirrored zigzags
  dpRect(g, 0, 0, 1080, H, '#54304c'); const r = mulberry32(9);
  for (let i = 0; i < 70; i++) { const x = r() * 1080, y = r() * H, R = 40 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, r() < 0.5 ? 'rgba(140,90,130,.22)' : 'rgba(45,10,35,.3)'); q.addColorStop(1, 'rgba(90,50,80,0)'); dpRect(g, x - R, y - R, R * 2, R * 2, q); }
  g.save(); g.filter !== undefined && (g.filter = 'blur(2px)');
  for (let X = 4; X < 1200; X += 214) {
    for (const s of [-1, 1]) {
      let d = `M${X + s * 130} -57`; for (let n = 0; n * 57 < H + 114; n++) d += ` L${X + s * (n % 2 ? 130 : 73)} ${n * 57}`; dpLine(g, d, 'rgba(124,88,92,.75)', 13);
      for (let y = 0; y < H; y += 114) dpLine(g, `M${X + s * 63} ${y + 10} L${X + s * 37} ${y + 57} L${X + s * 63} ${y + 104}`, 'rgba(128,88,118,.75)', 9);
    }
    for (let y = 114; y < H + 57; y += 114) dpLine(g, `M${X} ${y - 34} L${X + 24} ${y} L${X} ${y + 34} L${X - 24} ${y} Z`, 'rgba(128,88,108,.8)', 9);
  }
  g.restore(); scGrain(g, 0, 0, 1080, H, 1);
}

// ---- the frames: drawn under the photo, which sits at cx, cy and is w x h, turned by deg ----
function dpAt(g, s, fn) { g.save(); g.translate(s.cx, s.cy); g.rotate((s.deg || 0) * Math.PI / 180); fn(-s.w / 2, -s.h / 2, s.w, s.h); g.restore(); }
function dpStarFrame(g, s) { // cream card with little black stars
  const b = s.b || 44;
  dpAt(g, s, (x, y, w, h) => {
    dpSoft(g, true); dpRect(g, x - b, y - b, w + b * 2, h + b * 2, '#efe0bf'); dpSoft(g, false); scGrain(g, x - b, y - b, w + b * 2, h + b * 2, 0.5);
    let n = 0; const put = (px, py) => { const four = n++ % 2; starShape(g, px, py, four ? b * 0.4 : b * 0.32, four ? b * 0.09 : b * 0.14, four ? 4 : 8, '#2c1d12'); };
    const W = w + b, Hh = h + b, nx = Math.round(W / 62), ny = Math.round(Hh / 62), x0 = x - b / 2, y0 = y - b / 2;
    for (let i = 0; i < nx; i++) put(x0 + W * i / nx, y0); for (let i = 0; i < ny; i++) put(x0 + W, y0 + Hh * i / ny);
    for (let i = 0; i < nx; i++) put(x0 + W * (1 - i / nx), y0 + Hh); for (let i = 0; i < ny; i++) put(x0, y0 + Hh * (1 - i / ny));
    dpRect(g, x - 3, y - 3, w + 6, h + 6, '#2a1d14');
  });
}
function dpPaper(g, pts) { dpSoft(g, true); dpPoly(g, pts, '#d9d8d2'); dpSoft(g, false); g.save(); g.clip(new Path2D('M' + pts + 'Z')); scGrain(g, 0, 0, 1080, 1920, 0.9); g.restore(); }
function dpFrog(g, cx, cy, s) {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  for (const side of [-1, 1]) { ell(g, side * 51, 26, 27, 33, side * 0.45, '#47610f'); ell(g, side * 51, 26, 24, 30, side * 0.45, '#93ba26'); for (const [x, y, q] of [[50, 10, 8], [62, 32, 6], [44, 38, 7], [55, 52, 4]]) dot(g, side * x, y, q, '#64891a'); }
  ell(g, 0, 28, 27, 30, 0, '#7da61d'); ell(g, -9, 36, 6, 8, 0, '#64891a'); ell(g, 11, 30, 5, 7, 0, '#64891a');
  ell(g, 0, 0, 33, 30, 0, '#47610f'); ell(g, 0, 0, 30, 27, 0, '#8fb822');
  for (const side of [-1, 1]) { dot(g, side * 18, -24, 14, '#47610f'); dot(g, side * 18, -24, 12, '#a8cc3a'); ell(g, side * 16, -21, 8, 7, 0, '#fff'); dot(g, side * 15, -20, 4.5, '#14180a'); dpLine(g, `M${side * 27} -27 Q${side * 17} -30 ${side * 8} -24`, '#47610f', 4); }
  dpLine(g, 'M-19 -1 q5 -6 10 0 t10 0 t10 0 t8 -2', '#47610f', 3); g.restore();
}
function dpFrogFrame(g, white, outer, inner) { // purple border with spirals and stars, each box as x, y, x2, y2
  const box = ([x, y, a, b], col) => dpRect(g, x, y, a - x, b - y, col);
  dpSoft(g, true); dpPoly(g, white, '#fbfaf5'); dpSoft(g, false);
  box(outer, '#4d7a17'); box([outer[0] + 3, outer[1] + 3, outer[2] - 3, outer[3] - 3], '#86b52b'); box([outer[0] + 9, outer[1] + 9, outer[2] - 9, outer[3] - 9], '#8d4f9e');
  const [x, y, a, b] = outer, [ix, iy, ia, ib] = inner, r = mulberry32(x + 5);
  for (let i = 0; i < 900; i++) dot(g, x + 10 + r() * (a - x - 20), y + 10 + r() * (b - y - 20), 1.5 + r() * 2, r() < 0.5 ? 'rgba(60,20,90,.3)' : 'rgba(210,150,230,.25)');
  const curl = (px, py) => { let d = `M${px} ${py}`; for (let t = 0; t < 13; t += 0.4) d += ` L${px + Math.cos(t) * t * 1.35} ${py + Math.sin(t) * t * 1.35}`; dpLine(g, d, '#c4432a', 4.5); dpLine(g, d, '#f0903a', 1.5); };
  let n = 0; const put = (px, py) => { if (n++ % 2) starShape(g, px, py, 11, 5, 5, '#f4c63a'); else curl(px, py); dot(g, px + 20, py + 14, 3, '#f4c63a'); };
  for (let px = x + 34; px < a - 20; px += 46) { put(px, (y + iy) / 2 + 2); if (b - ib > 24) put(px, (b + ib) / 2); }
  for (let py = y + 70; py < b - 20; py += 46) { put((x + ix) / 2 + 1, py); put((a + ia) / 2 - 1, py); }
  box([ix - 7, iy - 7, ia + 7, ib + 7], '#4d7a17'); box([ix - 4, iy - 4, ia + 4, ib + 4], '#86b52b');
}
function dpLace(g, x, y, a, b) { // a cream lace mat: scalloped edge, curls all over
  const col = '#ddd1b6', r = mulberry32(x * 3 + y);
  dpSoft(g, true); dpRect(g, x + 10, y + 10, a - x - 20, b - y - 20, col); dpSoft(g, false);
  const edge = fn => { const nx = Math.round((a - x - 24) / 25), ny = Math.round((b - y - 24) / 25); for (let i = 0; i <= nx; i++) { const px = x + 12 + i * (a - x - 24) / nx; fn(px, y + 12); fn(px, b - 12); } for (let i = 1; i < ny; i++) { const py = y + 12 + i * (b - y - 24) / ny; fn(x + 12, py); fn(a - 12, py); } };
  edge((px, py) => dot(g, px, py, 13.5, col)); edge((px, py) => { dot(g, px, py, 6, '#efe8d3'); dot(g, px, py, 2.5, 'rgba(110,88,70,.45)'); });
  g.save(); g.beginPath(); g.rect(x + 20, y + 20, a - x - 40, b - y - 40); g.clip(); g.lineCap = 'round';
  for (let py = y + 28; py < b; py += 24) for (let px = x + 28; px < a; px += 24) {
    const cx = px + r() * 14 - 7, cy = py + r() * 14 - 7, t = r() * TAU, R = 6 + r() * 7;
    for (const [o, c, lw] of [[2, 'rgba(120,96,72,.3)', 5], [0, 'rgba(250,245,230,.9)', 4]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(cx + o, cy + o, R, t, t + 4.2); g.stroke(); }
    dot(g, cx, cy, 2, 'rgba(120,96,72,.4)');
  }
  g.restore();
}

// ---- the stickers ----
function dpWaterStar(g) {
  const pts = '973,803 981,803 992,862 1064,874 1004,901 1031,982 974,926 934,967 950,909 893,870 956,861';
  const q = g.createRadialGradient(975, 895, 4, 975, 895, 80); q.addColorStop(0, '#ffe27a'); q.addColorStop(0.55, '#ffcc2e'); q.addColorStop(1, '#e88f14');
  dpPoly(g, pts, q, '#f6efe2', 5); dpPoly(g, pts, null, 'rgba(196,92,10,.85)', 6); dpPoly(g, pts, null, 'rgba(232,140,20,.5)', 14);
}
function dpSwirlStar(g) {
  const pts = '525,779 559,808 614,795 591,834 630,866 578,860 550,899 534,866 493,880 516,842 518,808';
  dpPoly(g, pts, '#9c2a76', '#e9b9d8', 7); g.save(); g.clip(new Path2D('M' + pts + 'Z'));
  let d = 'M556 835'; for (let t = 0; t < 34; t += 0.3) d += ` L${556 + Math.cos(t) * t * 2.5} ${835 + Math.sin(t) * t * 2.5}`; dpLine(g, d, '#ee8a2c', 7); g.restore();
}
function dpBow(g) {
  g.save(); g.translate(212, 743); g.rotate(-0.12);
  for (const s of [-1, 1]) { dpPath(g, `M0 0 L${s * 8} 26 L${s * 14} 18 L${s * 22} 22 Z`, '#e8508f'); dpPath(g, `M0 0 C${s * 8} -16 ${s * 30} -22 ${s * 30} -4 C${s * 32} 12 ${s * 14} 12 0 3 Z`, '#ff6ba8', '#d84a86', 2); }
  ell(g, 0, 1, 7, 9, 0, '#ff85ba'); g.restore();
}
function dpMoonFace(g) { // the orange crescent of page 4
  const pts = '195,760 128,766 58,806 22,865 26,930 65,977 146,1010 213,986 258,948 278,901 242,930 208,946 146,944 105,912 95,862 105,836 128,802 159,782';
  dpPoly(g, pts, '#f2a443'); g.save(); g.clip(new Path2D('M' + pts + 'Z')); scGrain(g, 15, 750, 270, 265, 1); g.restore();
  dpLine(g, 'M195 761 L159 782 L128 802 L105 836 L96 858', '#35160f', 9); dpLine(g, 'M146 944 L208 946 L242 929 L276 903', '#35160f', 8); dpLine(g, 'M190 768 Q120 800 98 858', '#e9d9d2', 2);
  dpLine(g, 'M45 906 Q52 868 92 866', '#8a2f1c', 5); dpLine(g, 'M68 882 Q96 884 90 926 Q80 934 66 926', '#8a2f1c', 3); dpLine(g, 'M76 884 Q66 902 74 924', '#8a2f1c', 2);
  for (const [x, y] of [[90, 926], [97, 928], [104, 930], [111, 932]]) dpLine(g, `M${x} ${y} l-3 9`, '#8a2f1c', 2); dot(g, 81, 861, 3, '#8a2f1c'); dot(g, 118, 947, 3, '#8a2f1c');
}
function dpSunFace(g) {
  let pts = '377,798'; const spot = [[352, 782], [346, 797], [320, 782], [325, 808], [281, 790], [312, 828], [266, 833], [306, 850], [270, 868], [303, 878], [275, 908], [308, 902], [270, 955], [318, 935], [312, 975], [343, 950], [352, 985], [370, 952], [392, 982], [402, 948], [438, 975], [433, 935]];
  pts += ' ' + spot.map(p => p.join(',')).join(' ') + ' 452,916 468,886 377,886';
  dpPoly(g, pts, '#f49a6e', '#dd5a35', 3);
  g.strokeStyle = '#d98a4e'; g.lineWidth = 3; g.beginPath(); g.arc(378, 868, 68, 1.0, 4.7); g.stroke();
  dpLine(g, 'M335 832 Q350 822 372 836', '#cf3f4a', 6); dpLine(g, 'M330 852 Q345 842 362 854', '#c4254f', 5); ell(g, 347, 853, 8, 7, 0, '#e0406a'); dpLine(g, 'M332 861 Q346 868 362 858', '#c96a45', 2);
  dot(g, 331, 882, 13, '#f26478'); dot(g, 412, 900, 17, '#f26478'); dpPath(g, 'M354 884 Q362 892 378 891 Q370 900 358 894 Z', '#e0502e'); dpPath(g, 'M351 910 Q362 898 368 905 Q374 899 383 909 Q367 924 351 910 Z', '#e85a63', '#b93a3f', 2);
}
function dpStarFace(g) {
  const pts = '554,757 598,811 684,819 655,893 685,971 524,971 524,1035 500,1035 485,956 512,893 514,814';
  dpPoly(g, pts, '#cbab77'); g.save(); g.clip(new Path2D('M' + pts + 'Z')); scGrain(g, 485, 757, 200, 280, 1); g.restore();
  const ink = '#3d1d0c'; dpLine(g, 'M666 822 L647 892 L667 962', ink, 5); dpLine(g, 'M592 822 l20 5 M626 826 l18 3 M490 950 L500 1028', ink, 4);
  dpLine(g, 'M594 858 Q620 846 645 862', ink, 8); dpLine(g, 'M516 872 Q532 858 552 862', ink, 8);
  for (const [x, y, k] of [[614, 878, 1], [532, 889, 0.85]]) { dpLine(g, `M${x - 17 * k} ${y - 2} Q${x} ${y - 16 * k} ${x + 18 * k} ${y - 3}`, ink, 4); ell(g, x + 2, y - 1, 9 * k, 8 * k, 0, ink); dpLine(g, `M${x - 14 * k} ${y + 8} Q${x} ${y + 14} ${x + 14 * k} ${y + 6}`, ink, 2.5); }
  dot(g, 634, 908, 8, ink); dot(g, 521, 928, 8, ink); for (const [x, y] of [[572, 916], [586, 912], [580, 924]]) dot(g, x, y, 3, ink);
  dpPath(g, 'M568 941 Q578 930 582 937 Q590 931 596 942 Q582 950 568 941 Z', ink); dpPath(g, 'M572 950 Q583 958 594 950 Q583 954 572 950 Z', ink, ink, 2);
}
function dpClef(g) {
  dpPath(g, 'M632 1070 L664 1070 L682 1120 L682 1132 L633 1132 Z', '#b91518'); ell(g, 621, 1086, 10, 27, -0.2, '#c5181c');
  const clef = 'M668 1282 C662 1240 634 1165 632 1110 C628 1072 648 1064 650 1082 C656 1120 592 1150 596 1200 C598 1248 660 1264 684 1226 C702 1196 684 1160 652 1166 C622 1174 612 1214 644 1232';
  dpLine(g, clef, '#f3ece6', 22); dpLine(g, clef, '#151313', 14);
  const note = 'M626 1292 L668 1274 L682 1332 M626 1292 L644 1340';
  dpLine(g, note, '#f3ece6', 17); dpLine(g, note, '#151313', 9); dpLine(g, 'M626 1293 L668 1275', '#151313', 17); ell(g, 669, 1334, 16, 12, -0.4, '#151313'); ell(g, 637, 1340, 9, 7, -0.4, '#151313');
}
function dpHeartBug(g) { // the glossy red heart with black hearts
  const d = 'M941 555 C968 553 988 575 988 613 C1010 610 1046 622 1046 650 C1046 685 996 712 947 714 C912 714 889 690 889 660 C886 615 908 560 941 555 Z';
  const q = g.createRadialGradient(950, 615, 8, 965, 640, 100); q.addColorStop(0, '#e0463c'); q.addColorStop(0.7, '#b3211f'); q.addColorStop(1, '#6c0d10');
  dpSoft(g, true); dpPath(g, d, q, '#f1e6dd', 4); dpSoft(g, false);
  for (const [x, y, s] of [[926, 622, 1], [981, 618, 1.1], [962, 672, 1.15], [933, 580, 0.55], [1012, 674, 0.7], [920, 698, 0.55], [897, 646, 0.5]]) dpPath(g, `M${x} ${y + 17 * s} C${x - 26 * s} ${y} ${x - 17 * s} ${y - 20 * s} ${x} ${y - 8 * s} C${x + 17 * s} ${y - 20 * s} ${x + 26 * s} ${y} ${x} ${y + 17 * s} Z`, '#17090b');
  ell(g, 966, 580, 7, 17, 0.7, 'rgba(255,255,255,.85)'); ell(g, 901, 665, 5, 20, -0.15, 'rgba(255,255,255,.7)'); ell(g, 912, 695, 5, 9, -0.7, 'rgba(255,255,255,.45)');
}
function dpRecord(g, x, y, rx, ry, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, ry / rx);
  dot(g, 0, 0, rx + 2, '#05070c'); dot(g, 0, 0, rx, '#111a2c');
  g.lineWidth = 2; for (let q = rx - 5; q > 28; q -= 7) { g.strokeStyle = 'rgba(120,140,180,.32)'; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, q, -0.95, -0.72); g.stroke(); g.lineWidth = 2; }
  dot(g, 0, 0, 27, '#caa968'); g.strokeStyle = '#f0e2bd'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.stroke(); dot(g, 0, 0, 7, '#0b0d14'); g.restore();
}
function dpStaff(g) { // a ribbon of music
  const band = 'M712 1352 C716 1290 752 1252 800 1256 C850 1262 872 1290 912 1262 C945 1236 972 1204 1050 1204 L1072 1262 C1015 1260 990 1282 962 1310 C925 1346 882 1362 832 1342 C798 1330 770 1334 762 1352 Z';
  dpPath(g, band, '#fdfdfb'); g.save(); g.clip(new Path2D(band));
  for (let k = 0; k < 5; k++) dpLine(g, `M712 ${1345 + k * 4} C716 ${1284 + k * 17} 752 ${1250 + k * 18} 800 ${1262 + k * 17} C850 ${1272 + k * 17} 875 ${1298 + k * 14} 915 ${1268 + k * 15} C948 ${1240 + k * 15} 975 ${1214 + k * 14} 1062 ${1212 + k * 12}`, '#1b1a19', 2.6);
  g.restore();
  for (const [x, y, flag] of [[801, 1315, 1], [905, 1303, 1], [990, 1275, 0]]) { ell(g, x, y, 15, 10, -0.4, '#161514'); if (!flag) ell(g, x, y, 7, 4, -0.4, '#fdfdfb'); dpLine(g, `M${x + 13} ${y - 3} L${x + 15} ${y - 62}`, '#161514', 3.5); if (flag) dpLine(g, `M${x + 15} ${y - 62} q4 14 18 22 q10 10 2 24`, '#161514', 4); }
}
function dpPatch(g, word) {
  dpSoft(g, true); dpPoly(g, '766,1092 1064,1090 1065,1178 765,1180', '#211c17'); dpSoft(g, false); g.save(); g.clip(new Path2D('M765 1090H1065V1180H765Z')); scGrain(g, 765, 1090, 300, 90, 1); g.restore();
  dpText(g, word, 915, 1137, 52, '#dcbc8c', { font: MARK, max: 280 });
}
function dpCaterpillar(g) {
  const fuzz = (x, y, R, col, seed) => { const r = mulberry32(seed); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 90; i++) { const a = r() * TAU, q = R * (0.75 + r() * 0.45); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); dot(g, x, y, R * 0.7, col); };
  const top = [[950, 884, 29, '#d9384f'], [961, 859, 28, '#2f86c4'], [984, 845, 28, '#f0b32c'], [1008, 842, 29, '#d9486e'], [1027, 857, 28, '#2f86c4'], [1031, 882, 28, '#f0a02c'], [1028, 907, 28, '#d9384f'], [1025, 930, 27, '#2f86c4'], [1044, 944, 23, '#f0902c']];
  for (const [x, y, R] of top) dot(g, x, y, R + 11, '#d8e264'); dot(g, 915, 876, 34, '#d8e264');
  top.forEach(([x, y, R, col], i) => fuzz(x, y, R, col, i + 3));
  fuzz(915, 876, 24, '#f5b027', 20); dot(g, 915, 878, 15, '#ffd05a'); dpLine(g, 'M903 874 q4 4 9 0 M919 874 q4 4 9 0 M909 884 q6 6 13 0', '#7a2a14', 2.5); dot(g, 904, 882, 3, '#e8705a'); dot(g, 927, 882, 3, '#e8705a');
  dpLine(g, 'M908 856 Q902 842 890 852 M922 854 Q924 838 916 846', '#6b3a10', 2.5); starShape(g, 889, 853, 11, 4, 5, '#7a4a12'); starShape(g, 915, 846, 10, 4, 5, '#7a4a12');
  for (const [x, y] of [[913, 909], [937, 920], [950, 921], [1031, 955], [1046, 964]]) { ell(g, x, y, 9, 7, 0, '#cfe6ee'); ell(g, x - 3, y - 6, 4, 7, 0, '#e9f4f7'); }
}
function dpCaterpillarTail(g) { // the bit that peeks over the last screenshot
  for (const [x, y, R] of [[875, 1062, 34], [968, 1066, 40], [975, 1100, 38], [985, 1122, 24]]) { g.save(); g.beginPath(); g.rect(830, 1057, 170, 96); g.clip(); dot(g, x, y, R, '#d8e264'); const r = mulberry32(x); g.lineWidth = 3; for (let i = 0; i < 80; i++) { const a = r() * TAU, q = R * (0.45 + r() * 0.45); g.strokeStyle = ['#d9384f', '#2f86c4', '#f0a02c'][Math.floor((Math.sin(a) + 1) * 1.49)]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); } g.restore(); }
  for (const [x, y] of [[862, 1088], [884, 1094], [900, 1096], [954, 1112], [968, 1128], [986, 1138]]) { ell(g, x, y, 8, 7, 0, '#cfe6ee'); ell(g, x - 3, y - 5, 4, 6, 0, '#e9f4f7'); }
}
function dpGoldStar(g, cx, cy, k, rot) {
  const pts = [[-61, -76], [-1, -45], [53, -81], [42, -20], [93, 27], [23, 34], [2, 94], [-33, 34], [-92, 33], [-49, -11]].map(p => p.join(',')).join(' ');
  g.save(); g.translate(cx, cy); g.scale(k, k); g.rotate(rot); const q = g.createLinearGradient(-60, -70, 60, 80); q.addColorStop(0, '#f1d566'); q.addColorStop(0.45, '#d9b13c'); q.addColorStop(0.75, '#edd16a'); q.addColorStop(1, '#b4861f');
  dpSoft(g, true); dpPoly(g, pts, q, '#e8c95c', 9); dpSoft(g, false); g.clip(new Path2D('M' + pts + 'Z')); scGrain(g, -100, -90, 200, 190, 1); dpLine(g, 'M-61 -72 L-3 -41 L51 -76', 'rgba(255,244,180,.6)', 4); g.restore();
}
function dpFriends(g) { // the star and the heart holding hands
  dpPoly(g, '250,765 305,742 345,775 340,842 302,882 296,830 262,800', '#3f2146'); dpPoly(g, '700,722 782,780 744,797 728,832 702,800', '#3f2146'); dpPoly(g, '420,745 560,750 580,780 430,790', '#4a2850');
  const star = '394,648 421,702 506,691 434,765 461,846 398,806 335,837 344,770 286,720 353,716';
  const heart = 'M632 839 C604 806 542 766 544 705 C548 655 608 645 632 690 C650 646 714 645 712 702 C710 762 660 802 632 839 Z';
  const halo = '#ded7f0', ink = '#22140f';
  const legs = 'M372 828 L368 888 M401 826 L397 888 M617 826 L614 884 M652 820 L662 884', arms = 'M452 766 Q480 772 508 762 Q536 772 566 766 M692 750 Q720 758 744 748';
  dpLine(g, legs, halo, 16); dpLine(g, arms, halo, 18); dpPoly(g, star, halo, halo, 20); dpPath(g, heart, halo, halo, 22);
  dpLine(g, legs, ink, 4); dpLine(g, arms, ink, 4); dpPoly(g, star, '#f8d81c', ink, 5); dpPath(g, heart, '#ff5f88', ink, 5);
  dpPath(g, 'M511 776 C494 764 500 752 511 759 C522 752 528 764 511 776 Z', '#d2202c', ink, 2.5);
  for (const [x, y] of [[376, 728], [407, 728], [611, 718], [649, 718]]) dpLine(g, `M${x - 9} ${y} q9 9 18 0`, ink, 3.5);
  dpLine(g, 'M368 764 Q391 786 415 762 M615 746 Q628 760 642 744', ink, 4); dot(g, 392, 744, 4, ink); dot(g, 630, 732, 4, ink);
  for (const [x, y] of [[361, 747], [414, 746], [602, 741], [657, 740]]) { let d = `M${x} ${y}`; for (let t = 0; t < 9; t += 0.5) d += ` L${x + Math.cos(t) * t} ${y + Math.sin(t) * t}`; dpLine(g, d, '#e0342c', 2.5); }
  for (const [x, col, mark] of [[366, '#e62f55', '#ffd0da'], [396, '#e62f55', '#ffd0da'], [606, '#f8d81c', '#d2202c'], [670, '#f8d81c', '#d2202c']]) { const d = `M${x - 6} 884 L${x + 14} 884 L${x + 14} 920 L${x - 22} 920 Q${x - 24} 904 ${x - 6} 904 Z`; dpPath(g, d, col, ink, 4); starShape(g, x + 3, 897, 8, 3.5, 5, mark); }
}
function dpMoonOld(g) { // the engraved moon of page 6
  const pts = '169,1147 135,1136 77,1149 45,1181 28,1215 23,1251 26,1283 49,1316 83,1339 124,1348 176,1341 210,1322 219,1305 219,1288 203,1298 180,1309 143,1311 101,1294 83,1260 84,1215 101,1181 128,1172 167,1163';
  const q = g.createLinearGradient(30, 1150, 180, 1340); q.addColorStop(0, '#a89d80'); q.addColorStop(0.6, '#8f8469'); q.addColorStop(1, '#655d4b');
  dpPoly(g, pts, q, '#6f6450', 2); g.save(); g.clip(new Path2D('M' + pts + 'Z')); scGrain(g, 20, 1135, 210, 215, 1);
  for (let i = 0; i < 9; i++) dpLine(g, `M${160 - i * 9} ${1150 + i * 4} q-14 ${8 + i} -6 ${20 + i * 2}`, 'rgba(48,32,22,.75)', 3);
  g.restore(); dpLine(g, 'M62 1238 q12 -8 24 2 M70 1248 q8 4 14 0 M82 1262 q-10 10 2 14 M68 1290 q12 -6 24 4', 'rgba(70,55,38,.7)', 3);
}
function dpMonkey(g) {
  const card = '30,990 300,990 320,1140 370,1136 370,1330 30,1330';
  dpPoly(g, card, '#ff7ea8'); g.save(); g.clip(new Path2D('M' + card + 'Z'));
  const r = mulberry32(17); let pts = ''; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, q = i % 2 ? 0.72 + r() * 0.1 : 0.95 + r() * 0.2; pts += `${200 + Math.cos(a) * 140 * q},${1128 + Math.sin(a) * 108 * q} `; } dpPoly(g, pts.trim(), '#ffd329');
  const fur = '#1b1210', skin = '#f6b57e';
  dpLine(g, 'M112 1052 l14 18 M236 1020 l-5 24 M128 1076 l5 6 M229 1055 l-1 5', '#ffe14a', 8); dpLine(g, 'M82 1068 l10 8 l8 -4 l10 8 M262 1048 l12 -10 l4 8 l14 -14 M50 1208 l18 -6 M48 1178 l14 4', '#fff', 5);
  dpLine(g, 'M135 1282 Q85 1290 82 1236 Q82 1216 98 1222', fur, 15);
  dpPath(g, 'M132 1290 Q128 1180 176 1170 L236 1175 Q262 1200 258 1262 Z', fur);
  dpLine(g, 'M150 1200 Q105 1180 90 1136', fur, 24); dpLine(g, 'M242 1192 Q290 1140 292 1088', fur, 24);
  for (const [x, y, s] of [[82, 1122, -1], [296, 1070, 1]]) { dot(g, x, y, 17, skin); for (let f = 0; f < 4; f++) { const a = -Math.PI / 2 + (f - 1.5) * 0.55 + s * 0.3; dpLine(g, `M${x} ${y} l${Math.cos(a) * 34} ${Math.sin(a) * 34}`, fur, 13); dpLine(g, `M${x} ${y} l${Math.cos(a) * 33} ${Math.sin(a) * 33}`, skin, 8); } }
  for (const [x, y] of [[128, 1140], [252, 1112]]) { dot(g, x, y, 22, fur); dot(g, x, y, 13, skin); }
  ell(g, 193, 1138, 62, 60, -0.25, fur); for (let i = 0; i < 16; i++) dpLine(g, `M${150 + r() * 70} ${1090 + r() * 12} l${r() * 10 - 5} -12`, fur, 3);
  ell(g, 208, 1176, 60, 47, -0.18, skin); ell(g, 182, 1124, 23, 26, 0, skin); ell(g, 217, 1116, 23, 26, 0, skin); ell(g, 181, 1118, 17, 20, 0, '#fff'); ell(g, 214, 1110, 18, 21, 0, '#fff'); dot(g, 188, 1122, 5, fur); dot(g, 208, 1116, 5, fur);
  dpLine(g, 'M192 1136 q8 -8 14 0 q6 -6 10 -2', fur, 3); ell(g, 210, 1178, 46, 33, -0.18, '#140808'); ell(g, 207, 1195, 26, 13, -0.15, '#f4788c');
  dpPoly(g, '330,1150 372,1144 366,1262 296,1252', '#77777c', '#26211f', 4); dpPoly(g, '234,1258 342,1238 350,1252 252,1274', '#a9a9ae', '#26211f', 3); ell(g, 208, 1277, 20, 10, 0.2, '#b9b9bd');
  dpLine(g, 'M82 1288 L364 1254', '#fff', 5); dpLine(g, 'M180 1296 L300 1282', 'rgba(255,255,255,.8)', 4); dpLine(g, 'M318 1150 l-20 4 M322 1170 l-24 12 M322 1196 l-18 14', '#fff6d0', 6);
  scGrain(g, 30, 990, 340, 340, 1); g.restore();
}
function dpBeads(g) { dpPath(g, 'M318 266 q12 16 30 14 q12 -8 22 2 q-14 2 -18 14 q-16 -2 -34 -30 Z', '#d6bd98'); dpPoly(g, '312,298 330,294 326,306', '#c9ab80'); dpPoly(g, '334,310 350,308 346,316', '#c9ab80'); dpPoly(g, '420,270 432,274 424,288', '#b99c74'); for (const [x, y, q] of [[237, 209, 11], [263, 196, 11], [221, 197, 4]]) { dot(g, x, y, q, '#1c4fb8'); dot(g, x, y, q * 0.62, '#dff0ff'); dot(g, x, y, q * 0.36, '#4aa8e8'); dot(g, x, y, q * 0.18, '#0c1430'); } }

// ---- the six pages, back to front ----
// pic: a photo spot (middle, size, turn). cap: the words on it to start with. ink: a spot meant for a screenshot
const dpPic = (cx, cy, w, h, o = {}) => ({ pic: true, cx, cy, w, h, ...o });
const dpArt = fn => ({ art: fn });
const dpWord = (key, text, box, draw) => ({ key, text, box, draw }); // words that belong to the page: tap them to change them
const dpScript = (size, col, o = {}) => (g, s, x, y) => {
  if (!s.startsWith('I ')) return dpText(g, s, x, y, size, col, { font: HW, weight: 400, ...o });
  const rest = s.slice(2); g.save(); g.translate(x, y); g.rotate((o.deg || 0) * Math.PI / 180); g.font = `400 ${size}px ${HW}`;
  const lead = size * 0.62, W = lead + Math.min(g.measureText(rest).width, (o.max || 2000) - lead), em = v => v * size, x0 = -W / 2;
  const d = `M${x0 - em(0.04)} ${em(-0.14)} C${x0 + em(0.02)} ${em(-0.4)} ${x0 + em(0.26)} ${em(-0.44)} ${x0 + em(0.47)} ${em(-0.33)} M${x0 + em(0.37)} ${em(-0.36)} C${x0 + em(0.3)} ${em(-0.02)} ${x0 + em(0.18)} ${em(0.26)} ${x0 + em(0.04)} ${em(0.27)} C${x0 - em(0.09)} ${em(0.27)} ${x0 - em(0.07)} ${em(0.11)} ${x0 + em(0.04)} ${em(0.12)}`;
  if (o.edge) dpLine(g, d, o.edge, em(0.05) + (o.lw || em(0.12))); dpLine(g, d, col, em(0.05));
  dpText(g, rest, (lead + x0 * 2 + W) / 2, 0, size, col, { font: HW, weight: 400, edge: o.edge, lw: o.lw, max: W - lead }); g.restore();
};
const dpSans = (size, col, o = {}) => (g, s, x, y) => dpText(g, s, x, y, size, col, o);
const dpClock = (left, top, h) => (g, str) => {
  const w = h * 0.55, t = h * 0.138, gap = h * 0.1, on = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const bar = (x, y, len, flat) => dpPoly(g, (flat ? [[x, y], [x + t / 2, y - t / 2], [x + len - t / 2, y - t / 2], [x + len, y], [x + len - t / 2, y + t / 2], [x + t / 2, y + t / 2]] : [[x, y], [x + t / 2, y + t / 2], [x + t / 2, y + len - t / 2], [x, y + len], [x - t / 2, y + len - t / 2], [x - t / 2, y + t / 2]]).map(q => q.join(',')).join(' '), '#fff');
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.translate(left, top + h); g.transform(1, 0, -0.08, 1, 0, 0); g.translate(0, -h);
  let x = 0;
  for (const ch of str) {
    if (ch === ':') { dot(g, x + t / 2, h * 0.33, t * 0.55, '#fff'); dot(g, x + t / 2, h * 0.7, t * 0.55, '#fff'); x += t + gap; continue; }
    if (on[ch]) { const l = x + t / 2, r = x + w - t / 2, m = h / 2, v = m - t / 2, at = { a: [l, t / 2, r - l, 1], g: [l, m, r - l, 1], d: [l, h - t / 2, r - l, 1], f: [l, t * 0.7, v - t * 0.4], b: [r, t * 0.7, v - t * 0.4], e: [l, m + t * 0.2, v - t * 0.4], c: [r, m + t * 0.2, v - t * 0.4] }; for (const seg of on[ch]) bar(...at[seg]); }
    x += w + gap;
  }
  g.font = `500 ${h * 0.24}px "Helvetica Neue",Roboto,Arial,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText('am', x - gap * 0.4, h); g.restore();
};
const dpOn = (x, y, look) => ({ x, y, look });
const DUMP_PAGES = [
  { paper: dpStripes, items: [
    dpPic(240, 287, 440, 534, { cap: 'Biggest piece of my heart', at: dpOn(249, 460, dpSans(32, '#b4141e', { max: 420 })) }),
    dpPic(627, 270, 305, 390), dpPic(924, 192, 270, 332),
    dpArt(g => { dpRect(g, 925, 410, 130, 362, '#ff559f'); }),
    dpWord('who1', 'who am I without', [950, 440, 50, 300], (g, s) => dpText(g, s, 977, 591, 33, '#15090e', { deg: -90, max: 340 })),
    dpWord('who2', 'my silly awkwardness', [998, 440, 50, 300], (g, s) => dpText(g, s, 1013, 591, 33, '#15090e', { deg: -90, max: 350 })),
    dpArt(g => { dpSoft(g, true); dpRect(g, 495, 521, 415, 377, '#e9e1c4'); dpSoft(g, false); for (let y = 548; y < 830; y += 26) dpRect(g, 497, y, 411, 2, 'rgba(150,130,90,.3)'); dpPoly(g, '495,826 560,812 640,822 720,808 800,818 910,806 910,898 495,898', '#6f7f36'); for (let x = 497; x < 910; x += 6) dpRect(g, x, 824, 2, 74, 'rgba(40,52,14,.22)'); for (let y = 590; y < 790; y += 38) dot(g, 516, y, 7, '#fbfaf2'); dpPoly(g, '772,521 800,521 790,537 774,534', '#eca41f'); dpPoly(g, '838,522 894,522 880,549 862,541 850,546', '#eca41f'); }),
    dpPic(700, 662, 332, 250), dpArt(dpSwirlStar),
    dpWord('wallet', "Picture I'd HIGH-KEY keep in my wallet 🌟", [515, 830, 380, 40], dpSans(20.5, '#fff', { max: 385 }) ),
    { ...dpPic(189, 807, 365, 240, { deg: -35 }), frame: dpStarFrame }, dpArt(dpBow),
    dpArt(g => { dpPoly(g, '147,972 392,946 444,1086 190,1120', '#f0a0a6'); dpPoly(g, '374,968 397,958 446,1096 430,1104', '#8d4f9e'); }),
    { ...dpPic(257, 1146, 324, 248, { deg: -23.5, b: 30 }), frame: dpStarFrame },
    { ...dpPic(742, 1142, 318, 226, { deg: -27, b: 38 }), frame: dpStarFrame },
    dpArt(dpWaterStar)
  ] },
  { paper: dpDoodle, items: [
    dpArt(g => dpPaper(g, '20,20 256,20 263,40 533,21 533,642 20,642')),
    dpPic(276, 286, 453, 458, { cap: '3:41', at: dpOn(0, 0, dpClock(143, 181, 110)) }),
    dpPic(808, 186, 468, 212, { deg: -10.5, ink: true }),
    dpArt(g => dpPaper(g, '640,355 1028,356 1030,820 640,819')),
    dpPic(834, 578, 358, 391, { cap: 'SIRF BACKLOGs 😍', at: dpOn(834, 578, (g, s) => { dpRect(g, 655, 559, 358, 38, 'rgba(10,10,10,.56)'); dpText(g, s, 834, 579, 19, '#fff', { max: 340 }); }) }),
    dpArt(g => dpPoly(g, '640,436 660,433 683,634 646,642', '#141516')),
    dpPic(327, 833, 588, 224, { deg: -10.5, ink: true }),
    dpArt(g => dpFrogFrame(g, '590,884 700,862 1049,850 1049,1190 590,1190', [596, 882, 1045, 1186], [666, 918, 975, 1190])),
    dpPic(820, 1054, 309, 272, { cap: '1:51', at: dpOn(0, 0, dpClock(730, 1037, 64)) }),
    dpArt(g => dpFrog(g, 732, 890, 0.72)), dpArt(dpMonkey),
    dpPic(727, 1258, 675, 145, { ink: true })
  ] },
  { paper: dpDots, items: [
    dpPic(335, 112, 610, 154, { ink: true }), dpPic(872, 285, 364, 509, { ink: true }),
    dpPic(257, 491, 455, 543, { cap: '11/10 song', at: dpOn(283, 650, (g, s, x, y) => { dpRect(g, 122, 605, 323, 90, '#050505'); dpText(g, s, x, y, 51, '#f8dfe2', { max: 300 }); }) }),
    dpPic(580, 430, 150, 430, { ink: true }),
    dpPic(790, 841, 540, 351, { ink: true }),
    dpArt(dpHeartBug),
    dpPic(277, 1050, 494, 530, { ink: true, cap: "I don't play about this song. NEVER.", at: dpOn(270, 1004, dpSans(26, '#f6dcd8', { max: 470 })) }),
    dpArt(g => { g.save(); dpPoly(g, '421,866 452,838 468,783 526,783 526,899 500,892 468,895 448,888', '#f3efe6'); dpLine(g, 'M421 866 L452 838 L468 784 M421 866 L448 888 L468 895 L500 892 L525 899', '#fff', 7); g.restore(); }),
    dpArt(g => { dpRecord(g, 717, 1089, 79, 79, 0); dpRecord(g, 631, 1150, 83, 45, -0.42); }),
    dpArt(g => dpPatch(g, '')), dpWord('band', 'RADIOHEAD', [765, 1090, 300, 90], (g, s) => dpText(g, s, 915, 1137, 52, '#dcbc8c', { font: MARK, max: 280 })),
    dpArt(dpStaff)
  ] },
  { paper: dpUpright, items: [
    { ...dpPic(387, 554, 250, 331, { b: 34, ord: 2 }), frame: dpStarFrame },
    dpArt(g => { dpLine(g, 'M533 402 l14 8 M534 512 l16 6 M529 646 l13 10', '#c9452f', 7); }),
    dpPic(206, 253, 373, 466, { ord: 0 }),
    dpPic(817, 339, 483, 617, { ord: 1, cap: 'Cookeddd', at: dpOn(809, 153, dpScript(87, '#14100f', { max: 440 })) }),
    dpPic(874, 894, 349, 457, { ord: 3, cap: 'I made this', at: dpOn(844, 1036, dpScript(55, '#1a1614', { max: 330 })) }),
    dpArt(dpMoonFace), dpArt(dpSunFace), dpArt(dpStarFace), dpArt(dpClef),
    dpPic(290, 1187, 520, 295, { ord: 4 }), dpPic(947, 1233, 224, 215, { ord: 5 })
  ] },
  { paper: dpStarry, items: [
    dpArt(g => dpFrogFrame(g, '20,20 638,20 638,582 20,582', [28, 66, 636, 578], [64, 104, 590, 533])),
    dpPic(327, 319, 526, 429), dpArt(g => { dpFrog(g, 207, 62, 1); dpFrog(g, 522, 552, 0.55); }),
    dpPic(864, 210, 367, 349),
    dpPic(855, 598, 420, 356, { ink: true }),
    dpPic(320, 719, 600, 258, { ink: true, cap: 'Did that 1009998368 times', at: dpOn(352, 697, dpSans(34, '#a81c22', { deg: -10, max: 520, edge: 'rgba(255,255,255,.7)', lw: 3 })) }),
    dpPic(205, 1098, 370, 491, { cap: 'I love my birthday 🌟', at: dpOn(211, 970, dpScript(34, '#f6c6d4', { deg: 29, max: 360, edge: 'rgba(60,30,40,.55)', lw: 3 })) }),
    dpPic(595, 937, 390, 304, { ink: true }),
    dpPic(820, 1202, 360, 288, { ink: true, cap: 'The kinda patience-test game', at: dpOn(796, 1199, dpSans(20, '#fff', { deg: -10, max: 320 })) }),
    dpWord('phone', 'my phone plays w me 🧘🏻‍♀️', [642, 1206, 320, 40], dpSans(20, '#fff', { deg: -10, max: 300 })),
    dpArt(dpCaterpillar), dpArt(dpCaterpillarTail)
  ] },
  { paper: dpZigzag, items: [
    dpPic(175, 112, 332, 84, { deg: -25.5, ink: true }),
    dpWord('love', 'Best love stories of my life', [225, 205, 740, 100], dpScript(79, '#f4c4d6', { max: 750, edge: 'rgba(120,40,80,.65)', lw: 4 })),
    dpArt(g => { dpBeads(g); dpLine(g, 'M1024 252 C990 230 988 196 1008 192 C1018 190 1024 198 1025 206 C1030 194 1052 188 1057 202 C1064 224 1040 240 1024 252 Z', '#f4c4d6', 5); }),
    dpArt(g => { dpLace(g, 20, 320, 605, 712); dpLace(g, 636, 316, 1064, 836); dpLace(g, 20, 727, 320, 1176); dpLace(g, 355, 836, 1055, 1300); }),
    dpPic(315, 509, 425, 318), dpPic(855, 654, 390, 362),
    dpPic(885, 422, 355, 102, { ink: true }),
    dpPic(177, 949, 250, 402), dpPic(733, 1049, 554, 322),
    dpArt(g => dpGoldStar(g, 598, 345, 1, 0)), dpArt(dpFriends), dpArt(dpMoonOld), dpArt(g => dpGoldStar(g, 355, 1235, 0.8, -0.12)),
    dpPic(770, 1276, 590, 132, { ink: true })
  ] }
];
// photos fill the spots from the top of the page down (ord where the drawing order is different)
DUMP_PAGES.forEach(P => { P.spots = P.items.filter(x => x.pic).sort((a, b) => (a.ord ?? 0) - (b.ord ?? 0)); });
const DUMP_SIZE = DUMP_PAGES.reduce((a, P) => a + P.spots.length, 0);

BOOKS.unshift({ name: 'Photo dump', pages: true, ink: '#2b1c12', font: PEN, mounts: ['print'], mount_col: '#f7f2e4', tilt: 0.04, tape: null, stick: ['star', 'heart'], colors: {}, title: 'label', label: ['#ff559f', '#fff'], back: (g, W, H) => dpStripes(g, H) });

const dumpWords = {}; // page words you changed
const dumpPapers = new Map();
function dumpPaper(t, W, H) { // painted once and kept
  const key = `${t}|${W}|${H}`; let c = dumpPapers.get(key);
  if (!c) { c = mk('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.scale(W / 1080, W / 1080); DUMP_PAGES[t].paper(g, H * 1080 / W); if (dumpPapers.size >= 8) dumpPapers.delete(dumpPapers.keys().next().value); dumpPapers.set(key, c); }
  return c;
}
function dumpPlan(n) { // all six pages show, and they repeat when there are more photos than spots
  const out = []; let k = 0;
  for (let i = 0; i < 20 && (i < DUMP_PAGES.length || k < n); i++) { const t = i % DUMP_PAGES.length, m = Math.min(DUMP_PAGES[t].spots.length, n - k); out.push({ t, title: false, list: Array.from({ length: m }, () => k++) }); }
  return out;
}
function dumpEmpty(g, s, num, final) { // a spot still waiting for its photo
  dpAt(g, s, (x, y, w, h) => {
    dpRect(g, x, y, w, h, s.ink ? '#23272b' : '#d9d2c4'); if (final) return;
    const r = Math.min(30, h * 0.28); dot(g, 0, 0, r, s.ink ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.14)'); dpText(g, String(num), 0, 2, r * 1.1, s.ink ? '#fff' : '#3d372c', { weight: 700 });
  });
}
// one page. live and split are as in bookPage
function dumpPage(cvs, page, i, live, split) {
  const g = cvs.getContext('2d'), k = cvs.width / PW, P = DUMP_PAGES[page.t], off = (cvs.height / k - 1350) / 2, final = !!cvs.dataset.final;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(dumpPaper(page.t, cvs.width, cvs.height), 0, 0); g.setTransform(k, 0, 0, k, 0, off * k);
  let on = g; const over = split?.over.getContext('2d'); if (over) { over.setTransform(1, 0, 0, 1, 0, 0); over.clearRect(0, 0, split.over.width, split.over.height); over.setTransform(k, 0, 0, k, 0, off * k); }
  const hits = page.hits = [], words = page.words = {}; page.videos = [];
  for (const it of P.items) {
    if (it.art) { on.save(); it.art(on); on.restore(); continue; }
    if (it.key) { const s = dumpWords[it.key] ?? it.text; on.save(); it.draw(on, s, it.box[0] + it.box[2] / 2, it.box[1] + it.box[3] / 2); on.restore(); words[it.key] = it.text; hits.push([it.key, it.box[0], it.box[1] + off, it.box[2], it.box[3]]); continue; }
    const at = P.spots.indexOf(it), n = page.list[at], x = book[n];
    if (it.frame) it.frame(on, it);
    if (!x) { dumpEmpty(on, it, at + 1, final); }
    else {
      const src = (live && live.get(n)) || x.img, paint = (to, el) => dpAt(to, it, (bx, by, w, h) => { to.save(); to.beginPath(); to.rect(bx, by, w, h); to.clip(); scCover(to, el, bx, by, w, h); to.restore(); });
      if (split && x.vid) {
        if (on === g) { paint(g, src); on = over; } else dpAt(over, it, (bx, by, w, h) => { over.save(); over.globalCompositeOperation = 'destination-out'; over.fillStyle = '#000'; over.fillRect(bx, by, w, h); over.restore(); });
        page.videos.push({ n, draw: (to, el) => { to.save(); to.translate(0, off); paint(to, el); to.restore(); } });
      } else paint(on, src);
      const r = Math.abs((it.deg || 0) * Math.PI / 180), bw = it.w * Math.cos(r) + it.h * Math.sin(r), bh = it.w * Math.sin(r) + it.h * Math.cos(r);
      words[n] = it.cap || ''; hits.push([n, it.cx - bw / 2, it.cy - bh / 2 + off, bw, bh]);
    }
    const s = x ? x.cap ?? it.cap : it.cap;
    if (s && it.at) { on.save(); it.at.look(on, s, it.at.x, it.at.y); on.restore(); } else if (s && x) { on.save(); dpText(on, s, it.cx, it.cy + it.h * 0.36, 30, '#fff', { max: it.w - 20, edge: 'rgba(0,0,0,.55)' }); on.restore(); }
  }
}
