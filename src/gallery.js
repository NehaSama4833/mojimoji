
// =====================================================================
// trends: each one is a recipe. Pick it, add your clip or photos, a song and your words
// =====================================================================
const RECIPES = {
  wordflash: { label: 'Pink word flash', style: 'wordflash', words: 1, cut: 1, look: 'night', need: 'Words and a song', how: 'Huge words hit one by one, right on the beat, in a flash of colour.', say: 'you|got|me|good', gap: 0.5, from: 0.05 },
  brat: { label: 'Brat edit', style: 'brat', words: 1, cut: 1, need: 'Words and a song', how: 'Small soft lowercase words written straight on your video, one after another, with the song.', say: 'its giving|main character|energy', gap: 0.9, from: 0.1 },
  hardedit: { label: 'Hard edit', style: 'hardedit', words: 1, cut: 1, need: 'Words and a song', how: 'Zooms, shakes and white flashes on every beat, with bold words on top.', say: 'they|never|saw me|coming', gap: 0.45, from: 0.05 },
  dream: { label: 'Flash edit (no words)', trend: 'dream', need: 'A video and a song', from: 0.9 },
  scrap: { label: 'Page flip', trend: 'scrap', need: 'Photos or a video', from: 0.9 },
  switch: { label: 'Before and after', trend: 'switch', need: 'Two photos or a video', from: 1.2, pics: [2, 11] },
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

// ---- sample photos for the examples (our own drawings, see public/demo/SOURCES.md) ----
let demoAre = null, demoDone = false, demoAsked = null; const DEMO = [];
const loadDemo = () => demoAsked ||= Promise.all(Array.from({ length: 12 }, (_, i) => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = `demo/${i + 1}.jpg`; })))
  .then(L => { DEMO.push(...L.filter(Boolean)); demoAre = null; demoDone = true; });
function demoPics() {
  if (demoAre) return demoAre; const W = 432, H = 768;
  const list = Array.from({ length: 12 }, (_, n) => {
    const c = mk('canvas'), g = c.getContext('2d'), im = DEMO[n % DEMO.length]; c.width = W; c.height = H;
    if (im) drawCover(g, im, im.width, im.height, 0, 0, W, H); else { g.fillStyle = `hsl(${n * 47},45%,62%)`; g.fillRect(0, 0, W, H); } // the photos did not load
    return { c, w: W, h: H };
  });
  return demoDone ? (demoAre = list) : list;
}

// ---- examples: the same code that makes your reel makes them, for a moment, with these pictures ----
const EX = {}; let inEx = false, drawnFor = '';
function makeExample(k) {
  const R = RECIPES[k], P0 = demoPics(), X = { S: { ...blankS({}), door: 'trend', recipe: k, trend: R.trend || 'none', style: R.style || 'none', pos: R.style ? STYLE_POS[R.style] : k === 'scrap' ? 'top' : 'bottom', size: k === 'xmastree' ? 7 : R.style ? 9 : 10, look: 'clean', pace: k === 'scrap' ? 'normal' : 'normal', wfFlash: 'all', gate: [[0, 9]], switchAt: 1.7, revealAt: 1.4 }, words: [], nLines: 0 };
  X.pics = (R.pics || (k === 'months' ? [0, 1, 4, 3, 10, 5, 6, 7, 8, 9, 11, 2] : [2, 0, 9, 4, 6, 8].map(i => (i + Object.keys(RECIPES).indexOf(k)) % 12))).map(i => P0[i]); const L = (R.say || '').replace('~', yearNow()).split('|').filter(Boolean); let t = 0.35;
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
// the example for slow motion: a picture that moves fast, then slow, with the speed curve under it. T = seconds, D = length of a clip
function slowArt(g, W, H, T, D = 1.8) {
  const n = Math.floor(T / D), u = T / D - n, sh = { out: 0, dur: 1, cu: [0.3, 2.6, 0.25, 0.25] }, p = srcOff(sh, u) / srcLen(sh), m = Math.min(W, H), pic = demoPics()[[4, 1, 7][n % 3]].c, zoom = 1.05 + 0.3 * p;
  const ball = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); drawCover(g, pic, pic.width, pic.height, -W / 2 - W * 0.06 * p, -H / 2, W * 1.06, H); g.restore();
  const x0 = W * 0.16, x1 = W * 0.84, y = q => H * 0.9 - H * 0.12 * (spAt(sh, q) - 0.3) / 2.3; g.lineCap = g.lineJoin = 'round'; for (const [w, col] of [[0.05, 'rgba(20,18,16,.5)'], [0.022, '#fff']]) { g.lineWidth = m * w; g.strokeStyle = col; g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(x0 + (x1 - x0) * i / 60, y(i / 60)); g.stroke(); }
  ball(x0 + (x1 - x0) * u, y(u), m * 0.042, 'rgba(20,18,16,.55)'); ball(x0 + (x1 - x0) * u, y(u), m * 0.034, '#ff7d5c');
}
// a strip of 12 small pictures for every trend, so the list can move without much work
const SPR = {}, SN = 12, SW = 180, SH = 225; let sprT = 0;
function drawSprite(k, c, from = 0, to = SN) { // some or all of the frames
  if (!c) { c = mk('canvas'); c.width = SW * 4; c.height = SH * 3; } const g = c.getContext('2d');
  if (k === 'slowmo') { for (let n = from; n < to; n++) { g.save(); g.beginPath(); g.rect((n % 4) * SW, (n >> 2) * SH, SW, SH); g.clip(); g.translate((n % 4) * SW, (n >> 2) * SH); slowArt(g, SW, SH, n / 6, 1); g.restore(); } return c; }
  withExample(k, 360, 640, X => { const span = Math.min(2.2, Math.max(1, X.dur - RECIPES[k].from - 0.05)); for (let n = from; n < to; n++) { renderAt(RECIPES[k].from + n / SN * span, null, null, 0, false); const s = cv.width * SH / SW; g.drawImage(cv, 0, (cv.height - s) * (RECIPES[k].crop ?? 0.42), cv.width, s, (n % 4) * SW, (n >> 2) * SH, SW, SH); } });
  return c;
}
let half = null; const stilled = new Set(); // the strip being made, and the trends that already have a still picture
function needSprites() {
  if (!demoDone) { loadDemo().then(needSprites); return; }
  if (sprT) return;
  const step = () => {
    sprT = 0; const box = vw === 'trends' ? $('gal') : vw === 'edit' && tab === 'trend' ? $('trendtiles') : null; if (!box) return; // only worked on while the list is up: it makes a phone slow
    if (P.playing || exporting || making || cutting || document.hidden || !$('busy').hidden) { sprT = setTimeout(step, 700); return; }
    const todo = [...box.querySelectorAll('[data-t]')].filter(x => !SPR[x.dataset.t]); if (!todo.length) return;
    const seen = todo.filter(x => { const r = x.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; });
    const bare = seen.find(x => !stilled.has(x.dataset.t)), t0 = performance.now(); // first a still picture for each one you can see, then they start moving
    try {
      if (bare) { stilled.add(bare.dataset.t); const c = bare.firstChild; c.getContext('2d').drawImage(drawSprite(bare.dataset.t, null, 0, 1), 0, 0, SW, SH, 0, 0, c.width, c.height); }
      else {
        if (!half || SPR[half.k] || seen.length && !seen.some(x => x.dataset.t === half.k)) half = { k: (seen[0] || todo[0]).dataset.t, c: null, n: 0 };
        const to = Math.min(SN, half.n + (vw === 'trends' ? 1 : 2)); half.c = drawSprite(half.k, half.c, half.n, to); half.n = to; if (to >= SN) { SPR[half.k] = half.c; half = null; }
      }
    } catch (e) { const k = bare ? bare.dataset.t : half.k; console.warn('example', k, e); SPR[k] = mk('canvas'); half = null; }
    if (vw === 'edit') renderStill(); sprT = setTimeout(step, Math.max(30, performance.now() - t0)); // at least as long resting as working
  }; sprT = setTimeout(step, 24);
}
let moveT = 0;
function moveTiles() { // plays the strips of the trends that are on screen
  if (!moveT) moveT = setInterval(() => {
    const box = vw === 'trends' ? $('gal') : vw === 'edit' && tab === 'trend' ? $('trendtiles') : null; if (!box) { clearInterval(moveT); moveT = 0; return; } if (document.hidden || P.playing) return;
    const now = performance.now() / 1000; for (const b of box.querySelectorAll('[data-t]')) { const p = SPR[b.dataset.t], c = b.firstChild; if (!p) continue; const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || (stillQ.matches && c.dataset.done)) continue; c.dataset.done = 1; const n = stillQ.matches ? 7 : Math.floor(now * 6 + b.dataset.o * 5) % SN; c.getContext('2d').drawImage(p, (n % 4) * SW, (n >> 2) * SH, SW, SH, 0, 0, c.width, c.height); }
  }, 100);
}
// the example that plays big while you set up a trend
let liveOn = 0, liveLast = 0, liveCost = 0, liveDrew = false;
function live() {
  if (liveOn) return; loadDemo();
  const loop = now => {
    liveOn = 0; if (vw !== 'set' || ready() || document.hidden) return; liveOn = requestAnimationFrame(loop); if (liveDrew) { liveCost = now - liveLast; liveDrew = false; } // how long the last picture really took
    if (now - liveLast < clamp(liveCost * 2.5, 45, 320) || !demoDone) return; liveLast = now; liveDrew = true; // a slow phone gets fewer pictures, so taps still answer
    const T = now / 1000, k = S.recipe, R = RECIPES[k]; if (stillQ.matches && live.done === k + vw) return; live.done = k + vw;
    if (k === 'slowmo') { if (cv.width !== 360 || cv.height !== 640) { cv.width = 360; cv.height = 640; } slowArt(ctx, 360, 640, stillQ.matches ? 0.9 : T); fitCanvas(); return; }
    try { withExample(k, 360, 640, X => { const L = Math.max(1.2, Math.min(X.dur - 0.05, 6)); renderAt(stillQ.matches ? Math.min(L, R.from + 0.9) : T % L, null, null, 0, false); }); } catch (e) { console.warn('example', k, e); }
  }; liveOn = requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && vw === 'set') live(); });
