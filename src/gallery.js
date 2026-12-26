
// =====================================================================
// trends: each one is a recipe. Pick it, add your clip or photos, a song and your words
// =====================================================================
const RECIPES = {
  wordflash: { label: 'Pink word flash', style: 'wordflash', words: 1, cut: 1, look: 'night', need: 'Words and a song', how: 'Huge words hit one by one, right on the beat, in a flash of colour.', say: 'you|got|me|good', gap: 0.5, from: 0.05 },
  brat: { label: 'Brat edit', style: 'brat', words: 1, cut: 1, need: 'Words and a song', how: 'Small soft lowercase words written straight on your video, one after another, with the song.', say: 'its giving|main character|energy', gap: 0.9, from: 0.1 },
  hardedit: { label: 'Hard edit', style: 'hardedit', words: 1, cut: 1, need: 'Words and a song', how: 'Zooms, shakes and white flashes on every beat, with bold words on top.', say: 'they|never|saw me|coming', gap: 0.45, from: 0.05 },
  dream: { label: 'Flash edit (no words)', trend: 'dream', need: 'A video and a song', from: 0.9 },
  scrap: { label: 'Scrapbook', trend: 'scrap', need: 'Photos or a video', from: 0.9 },
  switch: { label: 'Before and after', trend: 'switch', need: 'Two photos or a video', from: 1.2, pics: [12, 6] },
  paper: { label: 'Cut-out letters', style: 'paper', words: 1, cut: 1, need: 'Words and a song', how: 'Your words in letters cut out of paper, like a ransom note.', say: 'main|character|energy', gap: 0.45, from: 0.2 },
  nest: { label: 'Photo in a photo', trend: 'nest', need: 'Photos or a video', from: 0.3 },
  reveal: { label: 'Zoom-out reveal', trend: 'reveal', need: 'A video', from: 0.9, say: 'wait for it|there it is', gap: 1.4, pics: [0] },
  negative: { label: 'Negative flash', style: 'negative', words: 1, cut: 1, need: 'Words and a song', how: 'The picture flips its colours behind every word.', say: 'lost|in|the|sound', gap: 0.5, from: 0.1 },
  months: { label: 'Month by month', trend: 'months', need: '12 photos or a video', from: 0.2, crop: 0.96 },
  wrapped: { label: 'Recap cards', style: 'wrapped', words: 1, cut: 1, need: 'Words, photos or a video', how: 'Colourful cards slide in, one for each line of your recap.', say: '41 coffees|9 trips|1 best friend', gap: 1, from: 0.2 },
  year: { label: 'My year', style: 'wrapped', words: 1, cut: 1, shots: 12, need: 'Photos or a video', how: 'Your year of memories on bright cards. Add your photos in order and change the words to yours.', say: 'my ~|new people|same chaos', fill: 'my ~|new people|a lot of food|bad decisions|a few good ones|no notes|see you soon', gap: 1, from: 0.2 },
  typewriter: { label: 'Typewriter', style: 'typewriter', words: 1, need: 'Words and a video', how: 'Your words get typed onto the video, letter by letter.', say: 'dear diary|today was good', gap: 1.3, from: 0.1 },
  window: { label: 'Window', trend: 'window', need: 'A video', from: 0.2, pics: [1] },
  songgag: { label: 'Song on and off', trend: 'songgag', need: 'A video and a song', from: 0.2, pics: [8], say: 'song on|song off|song on', gap: 0.75 },
  slowmo: { label: 'Slow motion', trend: 'slowmo', cut: 1, need: 'A video and a song', from: 0.2, pics: [5] },
  xmastree: { label: 'Text tree', style: 'xmastree', words: 1, need: 'Words and a video', how: 'Your words stack up into a Christmas tree.', say: 'merry christmas to my favourite people in the whole wide world', gap: 0.16, from: 0.6 }
};
const yearNow = () => { const d = new Date(); return d.getFullYear() - (d.getMonth() === 0 ? 1 : 0); }; // in January it is still last year you look back on
const recipeOf = s => RECIPES[s.recipe] ? s.recipe : RECIPES[s.trend] ? s.trend : RECIPES[s.style] && RECIPES[s.style].style ? s.style : 'wordflash';
function applyRecipe(k) { // what a trend changes in your reel
  const R = RECIPES[k], T = TRENDS[k]; S.recipe = k; S.trend = R.trend || 'none'; S.stayEnd = !!R.style; S.hold = R.style ? 3 : 1.6; S.posAll = null; S.linePos = [];
  if (R.style) { S.style = R.style; S.pos = STYLE_POS[R.style]; S.posMine = false; } else if (RECIPES[S.style] && RECIPES[S.style].style) S.style = 'none';
  if (!R.style) S.pos = k === 'scrap' ? 'top' : 'bottom'; if (k === 'scrap') S.style = 'paper'; if (R.look && S.look === 'clean' && GL) setLook(R.look); S.size = k === 'xmastree' ? 7 : 8;
  if (k === 'scrap') S.pace = 'calm'; else if (S.pace === 'calm') S.pace = 'normal'; return T;
}
function recipeCuts() { // how the video is cut for this trend
  const k = S.recipe, R = RECIPES[k]; if (!vOK) { S.mode = 'asis'; return; }
  if (S.filmCuts.length) { // filmed here: keep your shots in order, and change where each one ends
    const [a, b] = S.filmCuts; S.mode = 'asis'; if (k === 'switch' && b) { S.switchAt = S.afterAt = a; S.switchKey = `${srcKey}|v`; } if (k === 'songgag' && b) S.gate = [[r3(a), r3(a + b)]]; return;
  }
  S.mode = srcDur > 4 && (R.cut || ((k === 'scrap' || k === 'months') && !pics.length)) ? 'auto' : 'asis'; const n = words.length; S.cutLen = k === 'months' ? 20 : R.words && n && n < 27 ? (n < 7 ? 5 : n < 15 ? 10 : 15) : srcDur > 40 ? 20 : 15; // a few words make a short reel
  if (k === 'songgag' && !S.gate.length && dur) S.gate = [[r3(dur * 0.25), r3(dur * 0.7)]];
}

// ---- little pictures for the examples, drawn here ----
let demoAre = null;
function demoPics() {
  if (demoAre) return demoAre; const W = 432, H = 768;
  const SCENES = [['#6ec8ff', '#ffd98a', 'cool', '🏖️', 'sun'], ['#ff9a5a', '#7a2f6b', 'love', '🌹', 'sun'], ['#1c1b4b', '#ff3d9a', 'party', '🎤', 'city'], ['#f1ddc0', '#8a5a34', 'happy', '☕', 'dots'], ['#8fe0d2', '#2f6f86', 'happy', '🏔️', 'hills'], ['#7d8fb0', '#3b4a6b', 'cry', '☔', 'rain'], ['#ffb3d6', '#7c5cff', 'party', '🎂', 'dots'], ['#c9b8f0', '#6b4fb5', 'sleepy', '📚', 'dots'], ['#8ace00', '#0d0e0a', 'laugh', '🎧', 'rays'], ['#ffd400', '#ff7a1a', 'happy', '🍕', 'rays'], ['#bfe8ff', '#8ace00', 'shock', '✈️', 'hills'], ['#ff5a3c', '#ffd400', 'angry', '🏋️', 'rays'], ['#8b8d85', '#5a5c55', 'palm', '', 'rain']];
  demoAre = SCENES.map(([a, b, mood, e, bg], n) => {
    const c = mk('canvas'), g = c.getContext('2d'), r = mulberry32(n + 11); c.width = W; c.height = H; g.fillStyle = a; g.fillRect(0, 0, W, H);
    if (bg === 'sun') { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(W * 0.72, H * 0.2, 118, 0, TAU); g.fill(); g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(W * 0.72, H * 0.2, 80, 0, TAU); g.fill(); g.fillStyle = '#2f8fc4'; g.fillRect(0, H * 0.62, W, H * 0.12); g.fillStyle = b; g.fillRect(0, H * 0.72, W, H); }
    else if (bg === 'city') { for (let i = 0; i < 9; i++) { const w = 60 + r() * 40, h = 180 + r() * 300, x = i * 52 - 20; g.fillStyle = i % 2 ? '#2b2a66' : '#38357f'; g.fillRect(x, H - h, w, h); g.fillStyle = '#ffd77a'; for (let y = H - h + 18; y < H - 20; y += 34) for (let q = x + 10; q < x + w - 14; q += 24) if (r() < 0.5) g.fillRect(q, y, 11, 15); } g.fillStyle = 'rgba(255,61,154,.35)'; g.beginPath(); g.arc(W / 2, H * 0.4, 190, 0, TAU); g.fill(); }
    else if (bg === 'hills') { for (const [y, col, k] of [[0.58, b, 0.5], [0.7, '#ffffff55', 1.4], [0.78, b, 2.2]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 12) g.lineTo(x, H * y - 60 * Math.sin(x / W * 5 + k) - 30 * Math.sin(x / 40 + k)); g.lineTo(W, H); g.fill(); } }
    else if (bg === 'rain') { g.fillStyle = b; g.fillRect(0, H * 0.7, W, H); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 4; for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y + 34); g.stroke(); } }
    else if (bg === 'rays') { g.fillStyle = b; g.globalAlpha = 0.5; for (let i = 0; i < 12; i += 2) { const q = i * TAU / 12; g.beginPath(); g.moveTo(W / 2, H * 0.46); g.lineTo(W / 2 + Math.cos(q) * 900, H * 0.46 + Math.sin(q) * 900); g.lineTo(W / 2 + Math.cos(q + TAU / 12) * 900, H * 0.46 + Math.sin(q + TAU / 12) * 900); g.fill(); } g.globalAlpha = 1; }
    else { g.fillStyle = b; g.globalAlpha = 0.55; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * W, r() * H, 10 + r() * 34, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    g.save(); g.translate(W / 2, H * 0.44); g.scale(1.42, 1.42); moji(g, mood, 0.9 + n * 0.13, e); g.restore(); return { c, w: W, h: H };
  });
  return demoAre;
}

// ---- examples: the same code that makes your reel makes them, for a moment, with these pictures ----
const EX = {}; let inEx = false, drawnFor = '';
function makeExample(k) {
  const R = RECIPES[k], P0 = demoPics(), X = { S: { ...blankS({}), door: 'trend', recipe: k, trend: R.trend || 'none', style: R.style || 'none', pos: R.style ? STYLE_POS[R.style] : k === 'scrap' ? 'top' : 'bottom', size: k === 'xmastree' ? 7 : R.style ? 9 : 10, look: 'clean', pace: k === 'scrap' ? 'normal' : 'normal', wfFlash: 'all', gate: [[0, 9]], switchAt: 1.7, revealAt: 1.4 }, words: [], nLines: 0 };
  X.pics = (R.pics || (k === 'months' ? [0, 1, 4, 3, 10, 5, 6, 7, 8, 9, 11, 2] : [2, 0, 9, 4, 6, 8])).map(i => P0[i]); const L = (R.say || '').replace('~', yearNow()).split('|').filter(Boolean); let t = 0.35;
  L.forEach((l, li) => { const ws = l.split(' '); ws.forEach((w, j) => { X.words.push({ w, line: li }); X.S.times.push(r3(t + (k === 'xmastree' ? j * R.gap : ws.length > 1 ? j * Math.min(0.24, R.gap / ws.length) : 0))); X.S.vd.push(null); X.S.vt.push(null); }); t += R.gap; });
  X.S.lyrics = L.join('\n'); X.S.hold = R.gap && k !== 'xmastree' ? Math.max(0.5, R.gap * 0.95) : 2; X.nLines = L.length; return X;
}
function withExample(k, W, H, fn) {
  const R = { S, words, nLines, pics, stills, shots, dur, vOK, srcKey, env, ons, beatEnv, aOK, sparks, prevW, prevH, OW, OH, CW, CH, t: P.t, c: lastCap, m: lastMemeCam };
  const X = EX[k] || (EX[k] = makeExample(k));
  S = X.S; words = X.words; nLines = X.nLines; pics = X.pics; stills = []; vOK = false; srcKey = 'example'; env = ons = beatEnv = null; aOK = false; inEx = true;
  try {
    if (!X.shots) { rebuildTimeline(); X.shots = shots; X.dur = dur; X.sparks = sparks; } shots = X.shots; dur = X.dur; sparks = X.sparks; prevW = W; prevH = H;
    if (drawnFor !== k) { resetTrendState(); ghostReset = true; frozenFor = ''; drawnFor = k; } return fn(X);
  } finally {
    ({ S, words, nLines, pics, stills, shots, dur, vOK, srcKey, env, ons, beatEnv, aOK, sparks, prevW, prevH, OW, OH, CW, CH } = R); P.t = R.t; lastCap = R.c; lastMemeCam = R.m; inEx = false; $('scrub').max = dur || 1;
  }
}
// the example for slow motion: jumps that follow the speed curve, with a cut between them, and the curve itself. T = seconds, D = length of a clip
const SLOW_SKY = [['#ff9a5a', '#2f8fc4', '#ffd98a', '#fff3b0', 'cool'], ['#6ec8ff', '#2f6f86', '#8fe0a2', '#fff3b0', 'party'], ['#1c1b4b', '#38357f', '#ff3d9a', '#ffd77a', 'happy']];
function slowArt(g, W, H, T, D = 1.8) {
  const n = Math.floor(T / D), u = T / D - n, sh = { out: 0, dur: 1, cu: [0.3, 2.6, 0.25, 0.25] }, all = srcLen(sh), p = srcOff(sh, u) / all, v = spAt(sh, u), [sky, sea, land, sun, mood] = SLOW_SKY[n % 3], m = Math.min(W, H), zoom = 1 + 0.14 * p;
  const ball = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  g.save(); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2); ball(W * 0.72, H * 0.24, m * 0.25, 'rgba(255,255,255,.3)'); ball(W * 0.72, H * 0.24, m * 0.17, sun); g.fillStyle = sea; g.fillRect(-W, H * 0.6, W * 3, H * 0.16); g.fillStyle = land; g.fillRect(-W, H * 0.73, W * 3, H);
  for (let j = 4; j >= 0; j--) { const q = p - j * 0.018 * v, back = n % 2; if (j && v < 0.6) continue; g.save(); g.globalAlpha = j ? 0.36 - j * 0.07 : 1; const x = 0.02 + 0.96 * q; g.translate(W * (back ? 1 - x : x), H * (0.72 - 1.6 * q * (1 - q))); g.rotate((back ? -1 : 1) * (q - 0.5) * 0.7); const k = m / 180 * 0.4; g.scale(k, k); moji(g, mood, 1 + T * 0.3); g.restore(); }
  g.restore(); // the curve: high = fast, low = slow
  const x0 = W * 0.16, x1 = W * 0.84, y = q => H * 0.93 - H * 0.1 * (spAt(sh, q) - 0.3) / 2.3; g.lineCap = g.lineJoin = 'round'; for (const [w, col] of [[0.05, 'rgba(12,13,8,.55)'], [0.022, '#fff']]) { g.lineWidth = m * w; g.strokeStyle = col; g.beginPath(); for (let q = 0; q <= 1.001; q += 0.04) g.lineTo(x0 + (x1 - x0) * q, y(q)); g.stroke(); }
  ball(x0 + (x1 - x0) * u, y(u), m * 0.042, 'rgba(12,13,8,.55)'); ball(x0 + (x1 - x0) * u, y(u), m * 0.034, '#8ace00');
}
// a strip of 12 small pictures for every trend, so the list can move without much work
const SPR = {}, SN = 12, SW = 180, SH = 225; let sprT = 0;
function drawSprite(k) {
  const c = mk('canvas'); c.width = SW * 4; c.height = SH * 3; const g = c.getContext('2d');
  if (k === 'slowmo') { for (let n = 0; n < SN; n++) { g.save(); g.beginPath(); g.rect((n % 4) * SW, (n >> 2) * SH, SW, SH); g.clip(); g.translate((n % 4) * SW, (n >> 2) * SH); slowArt(g, SW, SH, n / 6, 1); g.restore(); } return c; }
  withExample(k, 360, 640, X => { const span = Math.min(2.2, Math.max(1, X.dur - RECIPES[k].from - 0.05)); for (let n = 0; n < SN; n++) { renderAt(RECIPES[k].from + n / SN * span, null, null, 0, false); const s = cv.width * SH / SW; g.drawImage(cv, 0, (cv.height - s) * (RECIPES[k].crop ?? 0.42), cv.width, s, (n % 4) * SW, (n >> 2) * SH, SW, SH); } }); return c;
}
function needSprites() {
  if (sprT) return; const todo = Object.keys(RECIPES).filter(k => !SPR[k]);
  const step = () => {
    sprT = 0; if (!todo.length) return; if (P.playing || exporting || making || cutting || document.hidden || !$('busy').hidden) { sprT = setTimeout(step, 700); return; }
    const k = todo.shift(); try { SPR[k] = drawSprite(k); } catch (e) { console.warn('example', k, e); } if (vw === 'edit' || (vw === 'set' && ready())) renderStill(); sprT = setTimeout(step, 24);
  }; sprT = setTimeout(step, 24);
}
let moveT = 0;
function moveTiles() { // plays the strips of the trends that are on screen
  if (!moveT) moveT = setInterval(() => {
    const box = vw === 'trends' ? $('gal') : vw === 'edit' && tab === 'trend' ? $('trendtiles') : null; if (!box) { clearInterval(moveT); moveT = 0; return; } if (document.hidden || P.playing) return;
    const now = performance.now() / 1000; for (const b of box.querySelectorAll('[data-t]')) { const p = SPR[b.dataset.t], c = b.firstChild; if (!p) continue; const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || (stillQ.matches && c.dataset.done)) continue; c.dataset.done = 1; const n = stillQ.matches ? 7 : Math.floor(now * 6 + b.dataset.o * 5) % SN; c.getContext('2d').drawImage(p, (n % 4) * SW, (n >> 2) * SH, SW, SH, 0, 0, c.width, c.height); }
  }, 100);
}
// the example that plays big: on the first screen, and while you set up a trend
let liveOn = 0, liveLast = 0;
function live() {
  if (liveOn) return; const order = ['wordflash', 'scrap', 'switch', 'paper', 'nest', 'wrapped'], out = $('demo2'), g = out.getContext('2d');
  const loop = now => {
    liveOn = 0; const set = vw === 'set' && !ready(); if ((!set && vw !== 'start') || document.hidden) return; liveOn = requestAnimationFrame(loop); if (now - liveLast < 45) return; liveLast = now;
    const T = now / 1000, k = set ? S.recipe : order[Math.floor(T / 3) % order.length], R = RECIPES[k]; if (stillQ.matches && live.done === k + vw) return; live.done = k + vw;
    if (set && k === 'slowmo') { if (cv.width !== 540 || cv.height !== 960) { cv.width = 540; cv.height = 960; } slowArt(ctx, 540, 960, stillQ.matches ? 0.9 : T); fitCanvas(); return; }
    try { withExample(k, set ? 540 : 360, set ? 960 : 640, X => { const L = Math.max(1.2, Math.min(X.dur - 0.05, set ? 6 : 3)); renderAt(stillQ.matches ? Math.min(L, R.from + 0.9) : set ? T % L : Math.min(X.dur - 0.05, R.from + T % 3 * 0.9), null, null, 0, false); }); if (!set) g.drawImage(cv, 0, 0, out.width, out.height); else fitCanvas(); } catch (e) { console.warn('example', e); cancelAnimationFrame(liveOn); liveOn = 0; }
  }; liveOn = requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && (vw === 'start' || vw === 'set')) live(); });
