// paints the 12 sample pictures used in the app's previews. All original drawings
const { chromium } = require('playwright'); const fs = require('fs');
const out = process.argv[2];
function page() {
  const W = 540, H = 960, TAU = Math.PI * 2;
  const rnd = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let g, r;
  const grad = (y0, y1, stops) => { const G = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => G.addColorStop(i / (stops.length - 1), c)); return G; };
  const sky = (stops, h = H) => { g.fillStyle = grad(0, h, stops); g.fillRect(0, 0, W, H); };
  const blur = (n, fn) => { g.save(); g.filter = `blur(${n}px)`; fn(); g.restore(); };
  const dot = (x, y, R, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
  const oval = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
  const glow = (x, y, R, c, mode = 'screen') => { g.save(); g.globalCompositeOperation = mode; const G = g.createRadialGradient(x, y, 0, x, y, R); G.addColorStop(0, c); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore(); };
  const ridge = (y, amp, c, seed, step = 18) => { const q = rnd(seed); g.fillStyle = c; g.beginPath(); g.moveTo(0, H); let v = 0; for (let x = 0; x <= W + step; x += step) { v += (q() - 0.5) * amp * 0.55; v *= 0.86; g.lineTo(x, y + v + Math.sin(x / W * 4 + seed) * amp * 0.45); } g.lineTo(W, H); g.fill(); };
  const bokeh = (n, colors, y0, y1, r0, r1, a = 0.55) => { g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < n; i++) { const x = r() * W, y = y0 + r() * (y1 - y0), R = r0 + r() * (r1 - r0); g.globalAlpha = a * (0.4 + r() * 0.6); dot(x, y, R, colors[i % colors.length]); g.globalAlpha *= 0.8; g.strokeStyle = colors[i % colors.length]; g.lineWidth = 2; g.stroke(); } g.restore(); };
  const person = (x, y, s, c, arms = 0) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round'; dot(0, -108, 17, c); g.beginPath(); g.moveTo(-20, -86); g.quadraticCurveTo(0, -96, 20, -86); g.lineTo(15, -24); g.lineTo(-15, -24); g.fill(); g.lineWidth = 14; g.beginPath(); g.moveTo(-9, -26); g.lineTo(-13, 34); g.moveTo(9, -26); g.lineTo(14, 34); g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(-17, -80); g.lineTo(-34, arms > 0 ? -130 : -36); g.moveTo(17, -80); g.lineTo(34, arms > 1 ? -132 : -36); g.stroke(); g.restore(); };

  const SCENES = [
    () => { // golden sea
      sky(['#2b3f6e', '#8a6a8e', '#e8946e', '#ffd08a'], H * 0.62); blur(22, () => { for (let i = 0; i < 16; i++) oval(r() * W, 90 + r() * 330, 60 + r() * 110, 9 + r() * 16, i % 2 ? 'rgba(255,190,150,.55)' : 'rgba(92,62,110,.45)'); });
      glow(W * 0.58, H * 0.56, 300, 'rgba(255,196,110,.85)'); dot(W * 0.58, H * 0.565, 56, '#fff1c4');
      g.fillStyle = grad(H * 0.6, H, ['#d9855f', '#6d4a6a', '#1c2547']); g.fillRect(0, H * 0.6, W, H);
      for (let i = 0; i < 520; i++) { const y = H * 0.6 + Math.pow(r(), 1.6) * H * 0.4, k = (y - H * 0.6) / (H * 0.4), near = r() < 0.55, x = near ? W * 0.58 + (r() - 0.5) * (60 + k * 260) : r() * W; g.fillStyle = near ? `rgba(255,224,160,${0.75 - k * 0.45})` : `rgba(20,28,60,${0.18 + k * 0.2})`; g.fillRect(x, y, 8 + r() * 30 * (0.4 + k), 1.5 + k * 3); }
      ridge(H * 0.93, 46, '#141327', 3); person(150, H * 0.9, 0.9, '#141327'); person(208, H * 0.905, 0.82, '#141327', 2);
    },
    () => { // city at night
      sky(['#0b1230', '#24305e', '#6b4a78', '#c4707a'], H * 0.7); glow(W * 0.2, 150, 90, 'rgba(255,240,210,.6)'); dot(W * 0.2, 150, 26, '#fdf3dc');
      for (const [base, col, a, seed] of [[0.66, '#232a52', 0.5, 4], [0.76, '#141a38', 0.95, 9]]) { const q = rnd(seed); for (let x = -20; x < W; x += 52 + q() * 34) { const w = 46 + q() * 54, h = 130 + q() * 300, top = H * base - h; g.fillStyle = col; g.fillRect(x, top, w, H - top); for (let wy = top + 14; wy < H * base; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (q() < 0.34) { g.fillStyle = q() < 0.75 ? `rgba(255,205,120,${a})` : `rgba(150,215,255,${a})`; g.fillRect(wx, wy, 7, 10); } } }
      g.fillStyle = grad(H * 0.76, H, ['#141a38', '#07091a']); g.fillRect(0, H * 0.76, W, H); blur(6, () => { for (let i = 0; i < 80; i++) { g.fillStyle = ['rgba(255,190,110,.45)', 'rgba(255,90,130,.4)', 'rgba(120,200,255,.35)'][i % 3]; g.fillRect(r() * W, H * 0.78 + r() * H * 0.2, 5 + r() * 8, 30 + r() * 90); } });
      blur(4, () => bokeh(46, ['#ffb86b', '#ff6f91', '#8fd3ff', '#ffe3a3'], H * 0.62, H, 10, 46, 0.6));
    },
    () => { // blue hour mountains
      sky(['#31507e', '#7f9fc0', '#e9cdbd', '#f6dcc0'], H * 0.6); glow(W * 0.72, 190, 130, 'rgba(255,245,225,.55)'); dot(W * 0.72, 190, 34, '#fff6e6');
      const cols = ['#9fb1c8', '#7590b2', '#547096', '#395377', '#243a58', '#132338']; cols.forEach((c, i) => { ridge(H * (0.45 + i * 0.085), 150 - i * 8, c, 11 + i * 5, 12); blur(18, () => { g.fillStyle = 'rgba(232,222,225,.34)'; g.fillRect(-20, H * (0.5 + i * 0.085), W + 40, 30); }); });
      g.fillStyle = '#0c1727'; for (let i = 0; i < 70; i++) { const x = r() * W, y = H * 0.9 + r() * 70, h = 40 + r() * 90; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.2, y); g.lineTo(x + h * 0.2, y); g.fill(); } g.fillRect(0, H * 0.96, W, 60);
    },
    () => { // flower field
      sky(['#bcd6e6', '#f3e2c4', '#a8b978', '#4f6b3a']); blur(14, () => { for (let i = 0; i < 260; i++) oval(r() * W, H * 0.34 + r() * H * 0.45, 8 + r() * 16, 8 + r() * 14, ['#f7f1e3', '#f3b6c4', '#e98ba0', '#ffd36e', '#6f8a4a'][i % 5]); });
      glow(W * 0.85, H * 0.18, 340, 'rgba(255,214,150,.7)');
      const flower = (x, y, s, petal, core, soft) => blur(soft, () => { g.strokeStyle = '#43602f'; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * s, y + s * 1.4, x + (r() - 0.5) * s, H + 20); g.stroke(); const a0 = r() * TAU; for (let k = 0; k < 8; k++) { const a = a0 + k / 8 * TAU; oval(x + Math.cos(a) * s * 0.34, y + Math.sin(a) * s * 0.28, s * 0.36, s * 0.17, petal, a); } dot(x, y, s * 0.17, core); });
      for (let i = 0; i < 24; i++) flower(r() * W, H * 0.55 + r() * H * 0.3, 30 + r() * 30, ['#fbf6ea', '#f4aebf', '#e7798f'][i % 3], '#e8a62a', 2.5);
      for (const [x, y, s, c] of [[120, 700, 122, '#fdf8ee'], [392, 640, 104, '#f29db2'], [300, 830, 136, '#fdf8ee'], [66, 880, 96, '#e7798f'], [480, 850, 110, '#f7c3ce']]) flower(x, y, s, c, '#e5991f', 0);
      blur(9, () => { for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(60,92,42,.85)'; g.lineWidth = 14 + r() * 14; const x = r() * W; g.beginPath(); g.moveTo(x, H + 30); g.quadraticCurveTo(x + (r() - 0.5) * 160, H - 160, x + (r() - 0.5) * 260, H - 240 - r() * 140); g.stroke(); } });
    },
    () => { // coffee on a table
      g.fillStyle = '#b88458'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 108) { g.fillStyle = `rgba(${r() < 0.5 ? '255,230,200' : '60,30,10'},${0.07 + r() * 0.08})`; g.fillRect(x, 0, 108, H); g.fillStyle = 'rgba(50,25,10,.35)'; g.fillRect(x, 0, 2, H); }
      g.strokeStyle = 'rgba(70,38,16,.18)'; for (let i = 0; i < 260; i++) { g.lineWidth = 0.6 + r() * 1.6; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 8, y + 60, x + (r() - 0.5) * 6, y + 90 + r() * 80); g.stroke(); }
      g.save(); g.translate(40, 80); g.rotate(-0.22); blur(10, () => { g.fillStyle = 'rgba(40,18,6,.35)'; g.fillRect(12, 16, 250, 330); }); g.fillStyle = '#f1e8d8'; g.fillRect(0, 0, 250, 330); g.fillStyle = '#7b3f3a'; g.fillRect(0, 0, 250, 82); g.fillStyle = 'rgba(70,55,40,.5)'; for (let y = 112; y < 310; y += 20) g.fillRect(24, y, 130 + r() * 70, 4); g.restore();
      const cx = W * 0.56, cy = H * 0.56; blur(18, () => dot(cx + 26, cy + 32, 196, 'rgba(45,20,6,.45)')); dot(cx, cy, 196, '#efe9de'); dot(cx, cy, 150, '#e2dacb'); blur(8, () => dot(cx + 14, cy + 18, 142, 'rgba(60,35,18,.35)')); g.strokeStyle = '#f6f2ea'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.arc(cx + 140, cy - 6, 44, -1.25, 1.25); g.stroke(); dot(cx, cy, 138, '#f8f5ef'); dot(cx, cy, 116, '#8a5631'); glow(cx - 40, cy - 46, 130, 'rgba(255,220,170,.35)');
      g.fillStyle = '#f0d9b8'; g.beginPath(); g.moveTo(cx, cy + 62); g.bezierCurveTo(cx - 108, cy - 10, cx - 52, cy - 82, cx, cy - 30); g.bezierCurveTo(cx + 52, cy - 82, cx + 108, cy - 10, cx, cy + 62); g.fill(); g.strokeStyle = '#8a5631'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy - 20); g.lineTo(cx, cy + 46); g.stroke();
      for (let i = 0; i < 11; i++) { const t = i / 11; oval(90 + t * 90 + (i % 2 ? 34 : -34), 900 - t * 210, 34, 14, i % 3 ? '#5f7a4a' : '#728f56', (i % 2 ? -0.5 : 0.7) - 0.4); } g.strokeStyle = '#4d6238'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 960); g.quadraticCurveTo(110, 790, 190, 680); g.stroke();
      glow(W, 0, 520, 'rgba(255,210,150,.5)');
    },
    () => { // fairy lights
      sky(['#1b0f16', '#3a1d22', '#5b2c22', '#24121a']); blur(30, () => { for (let i = 0; i < 24; i++) dot(r() * W, r() * H, 40 + r() * 80, ['rgba(160,70,40,.35)', 'rgba(90,40,70,.4)', 'rgba(30,60,60,.35)'][i % 3]); });
      blur(5, () => bokeh(60, ['#ffcf7a', '#ffa45c', '#ffe9b8', '#ff7a6b'], 0, H, 8, 40, 0.5));
      for (let s = 0; s < 5; s++) { const y0 = 90 + s * 190 + r() * 40, sag = 60 + r() * 80, tilt = (r() - 0.5) * 140; g.strokeStyle = 'rgba(20,10,8,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, y0); g.quadraticCurveTo(W / 2, y0 + sag * 2, W + 20, y0 + tilt); g.stroke(); for (let i = 1; i < 12; i++) { const t = i / 12, x = (1 - t) * (1 - t) * -20 + 2 * (1 - t) * t * W / 2 + t * t * (W + 20), y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * (y0 + tilt); glow(x, y + 12, 46, 'rgba(255,180,90,.75)'); oval(x, y + 12, 7, 11, '#fff2cc'); } }
    },
    () => { // pink clouds
      sky(['#5a78b8', '#9aa4d4', '#f2b7c6', '#ffd9b8']);
      const cloud = (cx, cy, s, shade, light) => { const q = rnd(Math.round(cx * 7 + cy)); blur(12, () => { for (let i = 0; i < 26; i++) dot(cx + (q() - 0.5) * s * 2.3, cy + (q() - 0.35) * s * 0.6, s * (0.24 + q() * 0.34), shade); }); blur(9, () => { for (let i = 0; i < 20; i++) dot(cx + (q() - 0.5) * s * 1.9, cy - s * 0.16 + (q() - 0.6) * s * 0.55, s * (0.14 + q() * 0.26), light); }); };
      cloud(110, 250, 110, 'rgba(178,130,180,.75)', 'rgba(255,214,218,.8)'); cloud(430, 390, 140, 'rgba(206,126,160,.8)', 'rgba(255,224,205,.85)'); cloud(180, 610, 170, 'rgba(220,130,150,.8)', 'rgba(255,230,200,.9)'); cloud(470, 730, 130, 'rgba(170,110,160,.7)', 'rgba(255,206,196,.85)');
      ridge(H * 0.92, 60, '#2b2340', 21); g.strokeStyle = '#241c36'; g.lineWidth = 2.5; for (const [a, b] of [[150, 196], [188, 236]]) { g.beginPath(); g.moveTo(-10, a); g.quadraticCurveTo(W / 2, (a + b) / 2 + 42, W + 10, b); g.stroke(); } g.fillStyle = '#241c36'; g.fillRect(64, 120, 11, H); g.fillRect(34, 148, 72, 8); for (const x of [210, 244, 372]) { oval(x, 190 + Math.sin(x / 90) * 8, 9, 7, '#241c36'); dot(x + 7, 184 + Math.sin(x / 90) * 8, 4.5, '#241c36'); }
    },
    () => { // sunny window
      sky(['#d9a57c', '#c98a66', '#a9684f']); blur(3, () => { g.fillStyle = 'rgba(255,226,180,.62)'; g.beginPath(); g.moveTo(120, 90); g.lineTo(470, 160); g.lineTo(440, 690); g.lineTo(80, 610); g.fill(); g.strokeStyle = 'rgba(169,104,79,.75)'; g.lineWidth = 16; g.beginPath(); g.moveTo(292, 124); g.lineTo(262, 652); g.moveTo(102, 350); g.lineTo(456, 426); g.stroke(); });
      glow(300, 320, 420, 'rgba(255,214,160,.45)');
      const leaf = (x, y, L, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.3, -L * 0.34, L * 0.75, -L * 0.26, L, 0); g.bezierCurveTo(L * 0.75, L * 0.26, L * 0.3, L * 0.34, 0, 0); g.fill(); g.restore(); };
      blur(7, () => { for (let i = 0; i < 26; i++) leaf(470 + (r() - 0.5) * 60, 330 + r() * 300, 70 + r() * 90, Math.PI * (0.6 + r() * 0.9), 'rgba(92,52,44,.34)'); });
      g.fillStyle = grad(H * 0.74, H, ['#7c4a38', '#4d2c24']); g.fillRect(0, H * 0.76, W, H); g.fillStyle = 'rgba(255,220,180,.25)'; g.fillRect(0, H * 0.76, W, 6);
      for (let i = 0; i < 30; i++) { const a = -Math.PI * (0.08 + r() * 0.84), x = 180 + Math.cos(a) * r() * 70, y = 640 + Math.sin(a) * (30 + r() * 210); g.strokeStyle = '#38492c'; g.lineWidth = 4; g.beginPath(); g.moveTo(180, 700); g.quadraticCurveTo(x, y + 60, x, y); g.stroke(); leaf(x, y, 56 + r() * 56, a + (r() - 0.5), ['#3f5634', '#55703f', '#2f4228'][i % 3]); }
      blur(12, () => oval(206, 858, 110, 20, 'rgba(30,14,10,.5)')); g.fillStyle = '#d96f4c'; g.beginPath(); g.moveTo(112, 690); g.lineTo(250, 690); g.lineTo(228, 856); g.lineTo(134, 856); g.fill(); g.fillStyle = '#e8845e'; g.fillRect(104, 678, 154, 30); g.fillStyle = 'rgba(255,235,205,.3)'; g.fillRect(132, 710, 20, 138);
      dot(400, 800, 58, '#e8a23c'); dot(382, 782, 18, 'rgba(255,240,200,.55)'); oval(412, 742, 24, 10, '#4c6634', -0.6);
    },
    () => { // the road at dusk
      sky(['#283763', '#6d5a8c', '#e28a72', '#ffc27d'], H * 0.6); glow(W / 2, H * 0.57, 280, 'rgba(255,180,100,.8)'); dot(W / 2, H * 0.575, 48, '#ffe6ae');
      blur(16, () => { for (let i = 0; i < 10; i++) oval(r() * W, 120 + r() * 300, 80 + r() * 100, 8 + r() * 10, 'rgba(255,168,150,.45)'); });
      ridge(H * 0.6, 70, '#4a3a60', 31); ridge(H * 0.645, 44, '#2c2442', 44); g.fillStyle = grad(H * 0.66, H, ['#3a2b3e', '#17121f']); g.fillRect(0, H * 0.66, W, H);
      g.fillStyle = grad(H * 0.64, H, ['#5a4658', '#1d1a24']); g.beginPath(); g.moveTo(W / 2 - 16, H * 0.645); g.lineTo(W / 2 + 16, H * 0.645); g.lineTo(W + 130, H); g.lineTo(-130, H); g.fill(); g.fillStyle = '#ffd98a'; for (let k = 0; k < 9; k++) { const t = Math.pow(k / 9, 2), t2 = Math.pow((k + 0.5) / 9, 2), y = H * 0.65 + t * H * 0.36, y2 = H * 0.65 + t2 * H * 0.36, w = 1.5 + t * 13, w2 = 1.5 + t2 * 13; g.beginPath(); g.moveTo(W / 2 - w / 2, y); g.lineTo(W / 2 + w / 2, y); g.lineTo(W / 2 + w2 / 2, y2); g.lineTo(W / 2 - w2 / 2, y2); g.fill(); }
      g.strokeStyle = '#1a1426'; for (const t of [0.12, 0.3, 0.55, 0.9]) { for (const side of [-1, 1]) { const x = W / 2 + side * (30 + t * 300), y = H * 0.65 + t * t * 230, h = 60 + t * 330; g.lineWidth = 2 + t * 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.moveTo(x - h * 0.09, y - h * 0.92); g.lineTo(x + h * 0.09, y - h * 0.92); g.stroke(); } }
    },
    () => { // fireworks
      sky(['#070b22', '#141a44', '#2d2352']); for (let i = 0; i < 150; i++) dot(r() * W, r() * H * 0.7, r() * 1.4, 'rgba(255,255,255,.5)');
      for (const [cx, cy, R, c] of [[160, 250, 150, '#ffc46b'], [390, 170, 120, '#ff6f9c'], [360, 440, 170, '#8fd8ff'], [120, 520, 90, '#c7a4ff']]) { glow(cx, cy, R * 1.3, c + '66'); g.save(); g.globalCompositeOperation = 'screen'; g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU + r() * 0.08, L = R * (0.55 + r() * 0.45), x = cx + Math.cos(a) * L, y = cy + Math.sin(a) * L + L * L / R * 0.18; const G = g.createLinearGradient(cx, cy, x, y); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(1, c); g.strokeStyle = G; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx + Math.cos(a) * L * 0.3, cy + Math.sin(a) * L * 0.3); g.quadraticCurveTo(cx + Math.cos(a) * L * 0.7, cy + Math.sin(a) * L * 0.7, x, y); g.stroke(); dot(x, y, 3, '#fff6e8'); } g.restore(); }
      const q = rnd(77); for (let x = -10; x < W; x += 44 + q() * 30) { const w = 40 + q() * 46, h = 80 + q() * 150; g.fillStyle = '#0a0b1c'; g.fillRect(x, H * 0.86 - h, w, H); for (let wy = H * 0.86 - h + 14; wy < H * 0.9; wy += 22) for (let wx = x + 8; wx < x + w - 8; wx += 15) if (q() < 0.25) { g.fillStyle = 'rgba(255,200,110,.85)'; g.fillRect(wx, wy, 6, 8); } }
      for (const [x, s, a] of [[120, 1.25, 1], [200, 1.05, 0], [360, 1.15, 2], [440, 0.95, 1]]) person(x, H - 26, s, '#05060f', a);
    },
    () => { // birthday cake
      sky(['#3b2140', '#7a3550', '#c4685a']); blur(10, () => bokeh(50, ['#ffd58a', '#ff8fab', '#ffe9c2', '#b39bff'], 0, H * 0.75, 12, 48, 0.55));
      g.fillStyle = grad(H * 0.76, H, ['#8c4a46', '#4a2530']); g.fillRect(0, H * 0.76, W, H); blur(14, () => oval(W / 2, H * 0.8, 230, 34, 'rgba(30,8,14,.55)'));
      oval(W / 2, H * 0.79, 214, 36, '#efe4dc'); const layer = (y, w, h, c, top) => { g.fillStyle = c; g.beginPath(); g.moveTo(W / 2 - w, y); g.lineTo(W / 2 - w, y + h); g.ellipse(W / 2, y + h, w, w * 0.17, 0, Math.PI, 0, true); g.lineTo(W / 2 + w, y); g.fill(); oval(W / 2, y, w, w * 0.17, top); };
      layer(H * 0.66, 160, 112, '#f6c9c4', '#fbe0da'); layer(H * 0.57, 116, 84, '#fff0e2', '#fffaf2'); g.fillStyle = '#d8556a'; for (let x = -112; x <= 112; x += 26) { const y = H * 0.57 + Math.sqrt(1 - (x / 118) ** 2) * 19; dot(W / 2 + x, y + 2, 9, '#d8556a'); g.fillRect(W / 2 + x - 3, y, 6, 14 + r() * 26); dot(W / 2 + x, y + 16 + r() * 16, 4, '#d8556a'); }
      for (const [x, y] of [[-72, 0], [-36, 10], [0, -4], [38, 10], [74, 0]]) { const X = W / 2 + x, Y = H * 0.57 + y - 78; g.fillStyle = ['#8fd8ff', '#ffd58a', '#c7a4ff'][Math.abs(x) % 3]; g.fillRect(X - 6, Y, 12, 74); g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 8; k < 70; k += 18) g.fillRect(X - 6, Y + k, 12, 6); glow(X, Y - 18, 80, 'rgba(255,190,90,.85)'); oval(X, Y - 18, 8, 18, '#ffd36e'); oval(X, Y - 13, 4, 9, '#fff6da'); }
    },
    () => { // golden hour, friends on a hill
      sky(['#6f7fb0', '#d79a8c', '#ffbd6f', '#ffdd99'], H * 0.8); glow(W * 0.46, H * 0.62, 340, 'rgba(255,205,120,.9)'); dot(W * 0.46, H * 0.63, 92, '#fff0bd');
      blur(20, () => { for (let i = 0; i < 12; i++) oval(r() * W, 80 + r() * 320, 70 + r() * 110, 10 + r() * 14, 'rgba(255,214,190,.5)'); });
      ridge(H * 0.72, 66, '#b0604f', 51); ridge(H * 0.8, 50, '#4a2630', 60); g.fillStyle = '#2a1620'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.86); g.quadraticCurveTo(W * 0.45, H * 0.75, W, H * 0.87); g.lineTo(W, H); g.fill();
      person(150, H * 0.785, 1.15, '#2a1620', 1); person(235, H * 0.772, 1.28, '#2a1620', 2); person(325, H * 0.782, 1.1, '#2a1620'); person(398, H * 0.797, 1.0, '#2a1620', 2);
      g.strokeStyle = '#2a1620'; g.lineWidth = 2; for (let i = 0; i < 260; i++) { const x = r() * W, y = H * 0.84 + r() * H * 0.16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y - 8 - r() * 22); g.stroke(); }
    }
  ];

  return SCENES.map((scene, n) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); r = rnd(n + 101); scene();
    // a film finish: warm light leak, soft corners, grain
    glow(n % 2 ? W : 0, H * (0.15 + 0.6 * r()), 380, 'rgba(255,120,60,.17)');
    const V = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.66); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(25,10,6,.34)'); g.fillStyle = V; g.fillRect(0, 0, W, H);
    const d = g.getImageData(0, 0, W, H), p = d.data, q = rnd(n + 7); for (let i = 0; i < p.length; i += 4) { const k = (q() - 0.5) * 16; p[i] = p[i] * 0.97 + 9 + k; p[i + 1] = p[i + 1] * 0.97 + 6 + k; p[i + 2] = p[i + 2] * 0.95 + 8 + k; } g.putImageData(d, 0, 0);
    return c.toDataURL('image/jpeg', 0.8);
  });
}
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const L = await p.evaluate(page); fs.mkdirSync(out, { recursive: true }); L.forEach((u, i) => fs.writeFileSync(`${out}/${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64'))); console.log(L.length, 'pictures'); await b.close(); })();
