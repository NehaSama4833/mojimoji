// =====================================================================
// basics
// =====================================================================
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = (t, d = 1) => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(d).padStart(d ? 3 + d : 2, '0')}`; };
const FPS = 30, XF = 5, HOP = 0.01;
const cv = $('cv'), ctx = cv.getContext('2d');
const tl = $('tl'), tctx = tl.getContext('2d');
const screenEl = $('screen');

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const phases = new Map();
function noise(seed, t) { // smooth wobble, roughly -1..1
  let ph = phases.get(seed);
  if (!ph) { const r = mulberry32(seed * 7919 + 13); ph = [r() * 6.283, r() * 6.283, r() * 6.283]; phases.set(seed, ph); }
  return (Math.sin(3.456 * t + ph[0]) + 0.45 * Math.sin(8.17 * t + ph[1]) + 0.2 * Math.sin(13.2 * t + ph[2])) / 1.65;
}

let toastT = 0;
function status(s, label, act) { // a short note at the top, sometimes with one button
  const t = $('toast'), b = t.lastElementChild;
  t.firstElementChild.textContent = s; b.hidden = !label; b.textContent = label || ''; b.onclick = act ? () => { t.hidden = true; act(); } : null;
  t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, label ? 7000 : 4000);
}

// =====================================================================
// looks
// lift/gain map black/white to these colours; soft < 1 renders the picture smaller first (blur)
// =====================================================================
const C = v => v / 255;
const LOOKS = {
  clean: { label: 'None', lift: [0, 0, 0], gain: [1, 1, 1], gamma: 1, contrast: 1, sat: 1, tint: [1, 1, 1], bw: 0, soft: 1, glow: 0, glowThr: .7, glowTint: [1, 1, 1], chroma: 0, wobble: 0, vig: 0, grain: 0, scan: 0, flick: 0, spark: [1, 1, 1], motion: { zoom: 0, shake: 0, ghost: 0, sparkles: false, stamp: false } },
  night: { label: 'Night cam', lift: [C(26), C(13), C(29)], gain: [C(236), C(220), C(203)], gamma: .86, contrast: 1, sat: 1, tint: [1.03, 1, .97], bw: 0, soft: .64, glow: .55, glowThr: .47, glowTint: [1.05, .86, .72], chroma: 0, wobble: 0, vig: .45, grain: .16, scan: 0, flick: .035, spark: [.8, 1, .84], motion: { zoom: 1, shake: 1, ghost: 1, sparkles: true, stamp: false } },
  vhs: { label: 'VHS tape', lift: [.07, .04, .08], gain: [.96, .9, .93], gamma: .95, contrast: .92, sat: .78, tint: [1.03, .98, 1.02], bw: 0, soft: .5, glow: .25, glowThr: .6, glowTint: [1, .9, .95], chroma: 3, wobble: 1, vig: .3, grain: .09, scan: .22, flick: .03, spark: [1, 1, 1], motion: { zoom: .4, shake: .5, ghost: .5, sparkles: false, stamp: true } },
  bw: { label: 'B&W film', lift: [.03, .03, .03], gain: [.97, .97, .97], gamma: 1, contrast: 1.35, sat: 0, tint: [1, 1, 1], bw: 1, soft: .8, glow: .2, glowThr: .65, glowTint: [1, 1, 1], chroma: 0, wobble: 0, vig: .6, grain: .24, scan: 0, flick: .06, spark: [1, 1, 1], motion: { zoom: .8, shake: .6, ghost: .3, sparkles: false, stamp: false } },
  y2k: { label: 'Dreamy', lift: [.16, .09, .18], gain: [1, .91, .98], gamma: .85, contrast: .9, sat: 1.1, tint: [1.02, .94, 1.04], bw: 0, soft: .55, glow: .9, glowThr: .4, glowTint: [1, .75, .95], chroma: 1, wobble: 0, vig: .2, grain: .06, scan: 0, flick: .02, spark: [1, .86, 1], motion: { zoom: 1, shake: .6, ghost: 1.3, sparkles: true, stamp: false } },
  acid: { label: 'Acid green', lift: [.02, .03, 0], gain: [.96, 1, .78], gamma: .92, contrast: 1.12, sat: .85, tint: [1, 1.02, .88], bw: 0, soft: .75, glow: .4, glowThr: .55, glowTint: [.95, 1, .62], chroma: 0, wobble: 0, vig: .4, grain: .1, scan: 0, flick: .025, spark: [.92, 1, .7], motion: { zoom: .6, shake: .8, ghost: .4, sparkles: false, stamp: false } },
  cool: { label: 'Cool blue', lift: [0, .06, .09], gain: [.88, .97, 1], gamma: 1.05, contrast: 1.15, sat: .9, tint: [.95, 1, 1.06], bw: 0, soft: 1, glow: .3, glowThr: .6, glowTint: [.7, .9, 1.1], chroma: 0, wobble: 0, vig: .35, grain: .07, scan: 0, flick: .02, spark: [.85, .95, 1], motion: { zoom: .8, shake: .6, ghost: .3, sparkles: false, stamp: false } }
};
const ASPECT = { orig: 0, '9:16': 9 / 16, '4:5': 4 / 5, '1:1': 1, '4:3': 4 / 3 };

// =====================================================================
// state (kept on this device)
// =====================================================================
const DEF = {
  lyrics: '', times: [], songStart: 0, tapLag: 0.06, snap: true,
  pos: 'bottom', posMine: false, posAll: null, oneAtATime: false, linePos: [],
  color: 'white', size: 8, width: 64, fuzz: 1, hold: 1.6, fade: true, ghost: true, lower: false,
  zoom: 5, tapSpeed: 1,
  mode: 'asis', modeWas: '', cutLen: 15, pace: 'normal', aspect: '9:16', look: 'clean', strength: 1,
  mZoom: 0, mShake: 0, mGhost: 0, sparkles: false, stamp: false, seed: 1, shots: null, shotsKey: '',
  style: 'none', trend: 'none', nestPace: 'normal', revealAt: null, revealFocus: 'center', wall: 'cream', slow: 0.4, curve: [],
  switchAt: null, afterAt: null, switchKey: '', flash: true, gate: [],
  wfColor: 'pink', wfFlash: 'alt', wfStar: true, wfGlitch: true,
  capOff: false, minShots: 0, filmCuts: [],
  negMode: 'all', twStyle: 'white', kColor: 'yellow', kChunk: 'line', heFlash: true, treeBg: 'video',
  sound: 'video', songVol: 0.2, duck: true, memeLevel: 'off', reactMemes: false, memeSound: true,
  title: '', titleStyle: 'box', titlePos: 'top', titleFor: '3', bar: 'none', cutRepeats: true, script: 'latin',
  reacts: [], reactKey: '', faceTrack: [], faceKey: '', faceFrame: true, memeOff: [], memeAdd: [],
  capFrom: '', vt: [], vd: [], conf: [], orig: [], talk: [], lang: 'auto',
  songName: '', forKey: '', forName: '', made: false, door: 'vlog', recipe: '', stayEnd: false
};
let S = { ...DEF };
const KEYS = { vlog: 'mojimoji-vlog', trend: 'mojimoji-trend' }, LISTS = ['times', 'linePos', 'gate', 'reacts', 'faceTrack', 'memeOff', 'memeAdd', 'filmCuts', 'curve', 'vt', 'vd', 'conf', 'orig', 'talk'];
// every change is saved here, and the step before it is kept for Undo
// (moving one slider counts as one step)
let undoList = [], lastSnap = '', lastPush = 0, lastWhat = '', undoHold = false;
function persist(what = '') {
  const now = JSON.stringify(S);
  if (now === lastSnap) return;
  const at = performance.now();
  if (lastSnap && !undoHold) { if (!what || what !== lastWhat || at - lastPush > 900) { undoList.push(lastSnap); if (undoList.length > 60) undoList.shift(); } lastPush = at; lastWhat = what; }
  lastSnap = now; $('undo').disabled = !undoList.length;
  try { localStorage.setItem(KEYS[S.door] || KEYS.vlog, now); } catch (e) {}
}
const blankS = o => fromSaved({ style: 'none', ...o });
function loadSaved(door) { // the last vlog, or the last trend
  try {
    const v = JSON.parse(localStorage.getItem(KEYS[door]) || 'null'); if (v) return v;
    const old = JSON.parse(localStorage.getItem('mojimoji-v2') || 'null'); if (!old) return null; // from before there were two doors
    const trendy = (old.trend && old.trend !== 'none') || (RECIPES[old.style] && old.style !== 'typewriter'); return (trendy ? 'trend' : 'vlog') === door ? { ...old, door, recipe: trendy ? recipeOf(old) : '' } : null;
  } catch (e) { return null; }
}
function forgetUndo() { undoList = []; lastSnap = JSON.stringify(S); lastPush = 0; $('undo').disabled = true; }
function fromSaved(v) {
  const s = { ...DEF, ...(v || {}) };
  for (const k of LISTS) s[k] = Array.isArray(s[k]) ? s[k].slice() : [];
  if (STYLE_POS[s.trend] && !(v && v.style)) { s.style = s.trend; s.trend = 'none'; } // word styles used to be in the trend list
  if (!STYLE_POS[s.style]) s.style = 'none';
  if (!TRENDS[s.trend]) s.trend = 'none';
  if (!['song', 'video', 'both'].includes(s.sound)) s.sound = 'video';
  s.gate = mergeGate(s.gate);
  if (v && v.memeLevel == null && v.wordMemes) s.memeLevel = 'few';
  s.memeAdd = s.memeAdd.map(a => a.fx === 'burst' ? { ...a, fx: '', how: 'burst' } : a.e && !a.how && !a.moji && !a.card && !a.my ? { ...a, how: 'few' } : a); // from before the picker
  if (![0.6, 0.4, 0.25].includes(+s.slow)) s.slow = 0.4; // from before the speed curve
  if (typeof s.title !== 'string') s.title = '';
  if (s.door !== 'trend') { s.door = 'vlog'; s.trend = 'none'; s.recipe = ''; } else s.recipe = recipeOf(s);
  return s;
}

let words = [], nLines = 0;
let tapI = -1, selI = -1, onEnd = null, exporting = false, cutting = false;
// slow work tells its progress here: on the "making" screen, or on top of the video
let prog = (text, f) => busy(text, f);

// =====================================================================
// media
// =====================================================================
function mkVideo() {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.className = 'srcv';
  screenEl.prepend(v); return v;
}
const vA = mkVideo(), vB = mkVideo();
const audio = document.createElement('audio'); audio.preload = 'auto';
audio.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none'; document.body.appendChild(audio);
let vOK = false, srcW = 0, srcH = 0, srcDur = 0, srcKey = '', vURL = null;
let aOK = false, songDur = 0, songFile = null, aURL = null, env = null, ons = null, beatEnv = null;
let ac = null, msd = null, gn = null;
let outBlob = null, outExt = 'mp4', oURL = null;
let pics = [], stills = [], stillsKey = ''; // photos you added, and moments grabbed from the video

// output geometry
let OW = 540, OH = 960, CW = 540, CH = 960, prevW = 540, prevH = 960;
function geom() {
  if (!ready()) return;
  if (vOK) {
    const ar = ASPECT[S.aspect] || srcW / srcH;
    let cw = srcW, ch = srcW / ar;
    if (ch > srcH) { ch = srcH; cw = srcH * ar; }
    CW = cw; CH = ch;
  } else { // photos only: full HD in the chosen shape
    const ar = ASPECT[S.aspect] || pics[0].w / pics[0].h;
    if (ar < 1) { CH = 1920; CW = 1920 * ar; } else { CW = 1920; CH = 1920 / ar; }
  }
  // full HD, also for small videos, so the words are sharp. H.264 encoders take at most about 1080×1920 pixels
  const k = Math.min(Math.max(1, 1080 / Math.min(CW, CH)), 1920 / Math.max(CW, CH), Math.sqrt(1920 * 1080 / (CW * CH)));
  OW = Math.max(2, Math.round(CW * k / 2) * 2); OH = Math.max(2, Math.round(CH * k / 2) * 2);
  const ps = Math.min(1, 960 / Math.max(OW, OH));
  prevW = Math.max(2, Math.round(OW * ps / 2) * 2); prevH = Math.max(2, Math.round(OH * ps / 2) * 2);
  fitCanvas();
}
function fitCanvas() {
  const ar = OW / OH, w = Math.min(screenEl.clientWidth || 360, (screenEl.clientHeight || 320) * ar);
  cv.style.width = `${Math.round(w)}px`; cv.style.height = `${Math.round(w / ar)}px`;
}
new ResizeObserver(fitCanvas).observe(screenEl);
// =====================================================================
// shots (the edit timeline)
// =====================================================================
let shots = [], dur = 0;
// a shot is part of the video (src = where it starts in the video, sp = speed), or a picture (pic = which one)
function ready() { return vOK || pics.length > 0; }
const isPic = sh => !!sh && sh.pic != null;
function usePhotos() {
  if (!pics.length) return false;
  if (!vOK) return true;
  if (S.trend === 'switch') return pics.length >= 2;
  return ['nest', 'scrap', 'months', 'dream'].includes(S.trend);
}
function nestPics() { return pics.length ? pics : (stillsKey === srcKey ? stills : []); }
function picOf(sh) { const L = sh.nest ? nestPics() : pics; return L.length ? L[sh.pic % L.length] : null; }
function dimsOf(sh) { if (isPic(sh)) { const p = picOf(sh); return p ? [p.w, p.h] : [1, 1]; } return [srcW, srcH]; }
function spOf(sh) { return (sh && sh.sp) || 1; }
function srcTime(sh, t) { return sh.src + srcOff(sh, t - sh.out); }
function planName() { return S.trend === 'months' ? 'm' : S.trend === 'slowmo' ? 's' : 'b'; }
function shotsKeyNow() { return `${srcKey}|${planName()}`; }
function videoCuts() { return vOK && !usePhotos() && !['nest', 'switch'].includes(S.trend); }
function asisShots() { return [{ src: 0, dur: srcDur, out: 0, z: 1, cx: .5, cy: .5, push: 1 }]; }
// the song's beats in video time
function songBeats(L) {
  const grid = aOK ? beatGrid(S.songStart, S.songStart + L + 1) : null;
  if (grid && grid.beats.length > 3) return { P0: grid.period, beats: grid.beats.map(b => b - S.songStart).filter(b => b > 0.05) };
  return { P0: 0.5, beats: [] };
}
// n pieces of about `per` seconds, each cut moved onto a nearby beat
function beatCuts(n, per) {
  const { beats } = songBeats(n * per + 2), cuts = [0];
  for (let k = 1; k <= n; k++) {
    let c = k * per;
    if (beats.length) { let best = c, bd = per * 0.34; for (const b of beats) { const d = Math.abs(b - c); if (d < bd) { bd = d; best = b; } } c = best; }
    cuts.push(Math.max(cuts[k - 1] + Math.min(0.3, per * 0.5), c));
  }
  return cuts;
}
function beatLen(want) { const { P0 } = songBeats(30); return Math.max(0.3, Math.round(want / P0) * P0 || want); }
function photoShots() {
  const n = Math.max(pics.length, S.minShots || 0), cuts = beatCuts(n, beatLen({ calm: 1.8, normal: 1.1, fast: 0.6 }[S.pace] || 1.1)); // a few photos go round again, so the words can be read
  return Array.from({ length: n }, (_, k) => ({ pic: k % pics.length, src: 0, out: +cuts[k].toFixed(3), dur: +(cuts[k + 1] - cuts[k]).toFixed(3), z: 1, cx: .5, cy: .5, push: k % 2 ? 1 : -1 }));
}
function nestShots() {
  const per = +beatLen({ slow: 1.7, normal: 1.15, fast: 0.75 }[S.nestPace] || 1.15).toFixed(3);
  const L = nestPics(); if (!L.length) return []; return Array.from({ length: Math.max(6, L.length) }, (_, k) => ({ pic: k % L.length, nest: 1, src: 0, out: +(k * per).toFixed(3), dur: per, z: 1, cx: .5, cy: .5, push: 1 }));
}
// filmed here: a cut where each of your shots ends
function filmShots() {
  const out = []; let o = 0;
  S.filmCuts.forEach((d, k) => { const left = srcDur - o, len = k === S.filmCuts.length - 1 ? Math.min(left, d + 0.3) : Math.min(left, d); if (len > 0.1) { out.push({ src: r3(o), dur: r3(len), out: r3(o), z: 1, cx: .5, cy: .5, push: k % 2 ? -1 : 1 }); o += len; } });
  return out.length ? out : asisShots();
}
// before -> after: the strongest beat 1.5-6 s in, so the switch lands on the drop
function autoSwitchAt(maxT) {
  let at = Math.min(3, maxT * 0.45);
  if (beatEnv && aOK) {
    let best = -1;
    for (let x = 1.5; x < Math.min(6, maxT - 0.3); x += HOP) { const j = Math.round((x + S.songStart) / HOP); if (j > 0 && j < beatEnv.length && beatEnv[j] > best) { best = beatEnv[j]; at = x; } }
  }
  return Math.round(at * 100) / 100;
}
function switchShots() {
  const key = `${srcKey}|${usePhotos() ? 'p' : 'v'}`;
  if (S.switchKey !== key) { S.switchAt = null; S.afterAt = null; S.switchKey = key; }
  if (usePhotos()) {
    const D = clamp(S.switchAt ?? autoSwitchAt(8), 0.5, 20);
    return [{ pic: 0, src: 0, out: 0, dur: D, z: 1, cx: .5, cy: .5, push: 1 }, { pic: 1, src: 0, out: D, dur: +Math.max(3, D * 1.5).toFixed(2), z: 1, cx: .5, cy: .5, push: -1 }];
  }
  const A = clamp(S.afterAt ?? srcDur * 0.5, 0, Math.max(0, srcDur - 0.5));
  const D = clamp(S.switchAt ?? autoSwitchAt(srcDur), 0.3, Math.max(0.3, srcDur - 0.05));
  return [{ src: 0, out: 0, dur: D, z: 1, cx: .5, cy: .5, push: 1 }, { src: A, out: D, dur: Math.max(0.5, srcDur - A), z: 1, cx: .5, cy: .5, push: -1 }];
}
// talking video without the pauses: one shot for each stretch of speech, every other one a little closer
const LONG = 4; // a quiet part longer than this is probably something to look at, so it stays
function talkParts() {
  const p = [];
  for (const [a, b] of S.talk) { const s = Math.max(0, a - 0.14), e = Math.min(srcDur, b + 0.24), l = p[p.length - 1], gap = l ? s - l[1] : s; if (l && (gap < 0.3 || gap > LONG)) l[1] = Math.max(l[1], e); else p.push([!l && gap > LONG ? 0 : s, e]); }
  if (p.length && srcDur - p[p.length - 1][1] > LONG) p[p.length - 1][1] = srcDur;
  let r = p.filter(([a, b]) => b - a > 0.3);
  if (S.cutRepeats) for (const [a, b] of slips()) r = r.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, a], [b, y]].filter(([m, n]) => n - m > 0.14));
  return r;
}
function talkShots() {
  let o = 0;
  return talkParts().map(([a, b], k) => { const sh = { src: r3(a), dur: r3(b - a), out: r3(o), z: k % 2 ? 1.13 : 1, cx: .5, cy: .5, push: k % 2 ? -1 : 1 }; o += b - a; return sh; });
}
function pausesOut() { const p = talkParts(); return srcDur - p.reduce((a, [x, y]) => a + y - x, 0); } // seconds of silence that can go
function rebuildTimeline() {
  shots = []; dur = 0;
  if (ready()) {
    const T = S.trend;
    if (T === 'switch' && (vOK || pics.length)) shots = switchShots();
    else if (T === 'nest' && nestPics().length >= 2) shots = nestShots();
    else if (usePhotos()) shots = photoShots();
    else if (T === 'slowmo' && vOK) shots = slowShots();
    else if (vOK && S.filmCuts.length && S.mode === 'asis') shots = filmShots();
    else if (vOK) shots = (S.mode === 'auto' && S.shots && S.shots.length && S.shotsKey === shotsKeyNow()) ? S.shots.map(x => ({ ...x })) : (S.mode === 'tight' && talkParts().length) ? talkShots() : asisShots();
    dur = shots.reduce((a, x) => Math.max(a, x.out + x.dur), 0);
  }
  $('scrub').max = dur || 1;
  buildSparks();
  if (P.t > dur) P.t = 0;
  retime();
}
// words written from the voice belong to a moment of the video: find where that moment is in the edit
const r3 = x => Math.round(x * 1000) / 1000;
function retime() {
  for (let i = 0; i < words.length; i++) { const v = S.vt[i]; if (v == null) continue; const o = outTimes(v); S.times[i] = o.length ? r3(o[0] + S.songStart) : null; }
}
function shotAt(t) { let i = 0; for (let k = 0; k < shots.length; k++) { if (shots[k].out <= t + 1e-6) i = k; else break; } return i; }

// =====================================================================
// GPU look renderer (WebGL)
// =====================================================================
const GL = (() => {
  const c = document.createElement('canvas'); c.width = 2; c.height = 2;
  let gl = null;
  try { gl = c.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false, alpha: false }); } catch (e) { gl = null; }
  if (!gl) return null;
  const hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const PREC = (hp && hp.precision > 0) ? 'precision highp float;\n' : 'precision mediump float;\n';
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}';
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = fs => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, PREC + fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const locs = {}; return { p, loc: k => (k in locs ? locs[k] : (locs[k] = gl.getUniformLocation(p, k))) };
  };
  let pBase, pBright, pBlur, pGrade, pGhost, pOut;
  try {
    // two sources (for crossfades), each with its own crop / zoom / shake
    pBase = prog(`varying vec2 v;uniform sampler2D tA,tB;uniform float mixB,ar;uniform vec2 cA,sA,cB,sB;uniform float rA,rB;
      vec2 m(vec2 uv,vec2 c,vec2 s,float r){vec2 q=uv-0.5;q.x*=ar;float cs=cos(r),sn=sin(r);q=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);q.x/=ar;return c+q*s;}
      void main(){vec3 a=texture2D(tA,m(v,cA,sA,rA)).rgb;vec3 b=a;if(mixB>0.001)b=texture2D(tB,m(v,cB,sB,rB)).rgb;gl_FragColor=vec4(mix(a,b,mixB),1.0);}`);
    pBright = prog(`varying vec2 v;uniform sampler2D t;uniform float thr;void main(){vec3 c=texture2D(t,v).rgb;float l=dot(c,vec3(.299,.587,.114));gl_FragColor=vec4(c*smoothstep(thr,1.0,l),1.0);}`);
    pBlur = prog(`varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 s=texture2D(t,v).rgb*0.227;s+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*0.316;s+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*0.070;gl_FragColor=vec4(s,1.0);}`);
    pGrade = prog(`varying vec2 v;uniform sampler2D t,tg;uniform vec3 lift,gain,tint,gtint;uniform float gam,con,sat,bw,glow,chroma,wob,time,flick,str;uniform vec2 res;
      void main(){vec2 uv=v;uv.x+=wob*(sin(uv.y*90.0+time*9.0)*0.0012+sin(uv.y*6.0+time*1.7)*0.0025);
      vec2 o=vec2(chroma/res.x,0.0);
      vec3 c=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);vec3 orig=texture2D(t,v).rgb;
      c*=flick;float l=dot(c,vec3(.299,.587,.114));c=mix(c,vec3(l),bw);
      c=clamp((c-0.5)*con+0.5,0.0,1.0);c=pow(c,vec3(gam));l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);
      c=lift+(gain-lift)*c;c*=tint;c+=texture2D(tg,v).rgb*glow*gtint;
      gl_FragColor=vec4(clamp(mix(orig,c,str),0.0,1.0),1.0);}`);
    pGhost = prog(`varying vec2 v;uniform sampler2D t,tp;uniform float g;void main(){gl_FragColor=vec4(mix(texture2D(t,v).rgb,texture2D(tp,v).rgb,g),1.0);}`);
    pOut = prog(`varying vec2 v;uniform sampler2D t;uniform float vig,grain,scan,seed,str;uniform vec2 res;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec3 c=texture2D(t,v).rgb;vec2 q=(v-0.5)*2.0;float r=length(q);c*=1.0-vig*str*0.6*pow(max(r-0.5,0.0),1.5);
      vec2 f=gl_FragCoord.xy*(1080.0/res.y);float n=(h(floor(f/2.0)+seed)-0.5)*0.7+(h(floor(f)+seed*1.7)-0.5)*0.3;c+=n*grain*str;
      c*=1.0-scan*str*0.5*mod(floor(v.y*res.y*240.0/res.y),2.0);
      gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}`);
  } catch (e) { console.warn('looks need WebGL; falling back', e); return null; }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const mkTex = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w || 1, h || 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  };
  const mkFbo = (w, h) => { const t = mkTex(w, h), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb, w, h }; };
  const tA = mkTex(1, 1), tB = mkTex(1, 1);
  let F = {}, key = '', flip = 0;
  function ensure(w, h, soft) {
    const k = `${w}x${h}@${soft}`; if (k === key) return false;
    for (const o of Object.values(F)) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); }
    c.width = w; c.height = h;
    const bw = Math.max(2, Math.round(w * soft)), bh = Math.max(2, Math.round(h * soft));
    const sw = Math.max(2, Math.round(w / 6)), sh = Math.max(2, Math.round(h / 6));
    F = { base: mkFbo(bw, bh), b1: mkFbo(sw, sh), b2: mkFbo(sw, sh), cur: mkFbo(w, h), p0: mkFbo(w, h), p1: mkFbo(w, h) };
    key = k; return true;
  }
  function upload(t, src) {
    if (src instanceof HTMLVideoElement && src.readyState < 2) return;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (e) {}
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }
  function pass(pr, target, u) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : c.width, target ? target.h : c.height);
    gl.useProgram(pr.p);
    let unit = 0;
    for (const k in u) {
      const loc = pr.loc(k); if (loc == null) continue;
      const val = u[k];
      if (val && val.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, val.tex); gl.uniform1i(loc, unit); unit++; }
      else if (typeof val === 'number') gl.uniform1f(loc, val);
      else if (val.length === 2) gl.uniform2fv(loc, val);
      else if (val.length === 3) gl.uniform3fv(loc, val);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function draw(o) {
    const L = o.L, fresh = ensure(o.w, o.h, L.soft);
    upload(tA, o.A); if (o.B && o.mixB > 0) upload(tB, o.B);
    const cb = o.cb || o.ca;
    pass(pBase, F.base, { tA: { tex: tA }, tB: { tex: tB }, mixB: o.B ? o.mixB : 0, ar: o.w / o.h, cA: o.ca.c, sA: o.ca.s, rA: o.ca.r, cB: cb.c, sB: cb.s, rB: cb.r });
    if (L.glow > 0) {
      pass(pBright, F.b1, { t: { tex: F.base.t }, thr: L.glowThr });
      pass(pBlur, F.b2, { t: { tex: F.b1.t }, d: [1 / F.b1.w, 0] });
      pass(pBlur, F.b1, { t: { tex: F.b2.t }, d: [0, 1 / F.b1.h] });
    }
    pass(pGrade, F.cur, { t: { tex: F.base.t }, tg: { tex: F.b1.t }, lift: L.lift, gain: L.gain, tint: L.tint, gtint: L.glowTint, gam: L.gamma, con: L.contrast, sat: L.sat, bw: L.bw, glow: L.glow, chroma: L.chroma * o.h / 960, wob: L.wobble, time: o.time, flick: o.flick, str: o.str, res: [o.w, o.h] });
    const src = flip ? F.p1 : F.p0, dst = flip ? F.p0 : F.p1; flip ^= 1;
    pass(pGhost, dst, { t: { tex: F.cur.t }, tp: { tex: src.t }, g: (o.reset || fresh) ? 0 : o.ghost });
    pass(pOut, null, { t: { tex: dst.t }, vig: L.vig, grain: L.grain, scan: L.scan, seed: o.seed, str: o.str, res: [o.w, o.h] });
  }
  return { canvas: c, draw };
})();

// =====================================================================
// camera: crop to the chosen shape, shot zoom, slow push, handheld shake
// returns centre (texture coords, y up), size of the visible area and roll
// =====================================================================
function camera(sh, local, idx, t, iw, ih) {
  iw = iw || srcW; ih = ih || srcH;
  const ar = CW / CH;
  let bx = 1, by = 1; // fill the frame, cutting off what doesn't fit
  if (iw / ih > ar) bx = ar * ih / iw; else by = iw / (ar * ih);
  const z0 = sh.z || 1, amt = S.mZoom + (isPic(sh) ? 0.7 : 0), sk = S.mShake, id = idx + (S.seed % 1000);
  let zm = 1;
  if (shots.length === 1 && !isPic(sh) && !sh.cu) zm = 1 + 0.045 * amt * (0.5 - 0.5 * Math.cos(2 * Math.PI * t / 9));
  else if (sh.run) zm = 1;
  else if (sh.cu) zm = 1 + 0.12 * srcOff(sh, clamp(local, 0, sh.dur)) / Math.max(0.01, srcLen(sh)); // the camera moves in with the same curve
  else { const f = clamp(local / Math.max(0.3, sh.dur), 0, 1); zm = 1 + 0.06 * amt * (sh.push > 0 ? f : 1 - f); }
  let zr = 1, fy = .5, rp = 1;
  if (S.trend === 'reveal') { const r = revealState(t); zr = r.z; rp = r.p; fy = { top: .3, center: .5, bottom: .7 }[S.revealFocus] ?? .5; }
  const hk = hardKick(t), mc = memeCam(t), z = z0 * zm * zr * (1 + 0.028 * sk) * wfPunch(t) * (1 + 0.09 * hk) * (mc ? mc.z : 1);
  const sx = bx / z, sy = by / z;
  const ms = mc ? mc.sh : 0;
  const dx = 0.010 * sk * noise(id * 3 + 1, t) + 0.035 * hk * noise(501, t * 9) + 0.02 * ms * noise(701, t * 14), dy = 0.008 * sk * noise(id * 3 + 2, t) + 0.028 * hk * noise(502, t * 9) + 0.016 * ms * noise(702, t * 14);
  const rot = (0.6 * sk * noise(id * 3 + 3, t * 0.8) + 3 * hk * noise(503, t * 7)) * Math.PI / 180;
  const m = 1.015;
  let bcx = sh.cx ?? .5, bcy = sh.cy ?? .5;
  const ff = isPic(sh) ? null : faceFrameAt(srcTime(sh, t));
  if (ff) { bcx = ff.x; if (by < 1 || z0 > 1) bcy = ff.y + 0.1 * sy; }
  let ccy = fy + (bcy - fy) * rp;
  if (mc && mc.x != null && !isPic(sh)) { bcx += (mc.x - bcx) * mc.k; ccy += (mc.y - ccy) * mc.k; }
  const cx = clamp(bcx + dx * sx, sx * m / 2, 1 - sx * m / 2), cy = clamp(ccy + dy * sy, sy * m / 2, 1 - sy * m / 2);
  return { c: [cx, 1 - cy], s: [sx, sy], r: rot };
}
// keep the face in the picture: follow it slowly, and only when it really moves
function faceFrameAt(st) {
  const tr = S.faceFrame && S.faceKey === srcKey ? S.faceTrack : null; if (!tr || tr.length < 3) return null;
  let a = 0, x = 0, y = 0;
  for (const f of tr) { const d = Math.abs(f[0] - st); if (d > 1.6) continue; const w = 1 - d / 1.7; a += w; x += f[1] * w; y += f[2] * w; }
  const m = faceMid(tr); if (!a) return m;
  const calm = (v, c) => { const d = v - c; return c + Math.sign(d) * Math.max(0, Math.abs(d) - 0.05); };
  return { x: calm(x / a, m.x), y: calm(y / a, m.y) };
}
let midOf = null, midIs = null;
function faceMid(tr) { if (midOf !== tr) { const q = k => tr.map(f => f[k]).sort((a, b) => a - b)[tr.length >> 1]; midOf = tr; midIs = { x: q(1), y: q(2) }; } return midIs; }
// zoom-out reveal: close up until the reveal, then pull back
const REV_Z = 2.6, REV_D = 0.75;
function revealT() {
  if (S.revealAt != null) return clamp(S.revealAt, 0, Math.max(0, dur - 0.2));
  if (nLines >= 2) { const i = lineFirst(1); if (i >= 0 && S.times[i] != null) { const x = S.times[i] - S.songStart; if (x > 0.3 && x < dur - 0.5) return Math.round(x * 100) / 100; } }
  return Math.round(dur * 0.4 * 100) / 100;
}
function revealState(t) {
  const u = clamp((t - revealT()) / REV_D, 0, 1);
  const e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  return { z: Math.pow(REV_Z, 1 - e), p: e };
}

// =====================================================================
// sparkles: little star flares on strong beats, placed on a bright spot
// =====================================================================
let sparks = [];
const sparkPos = new Map(), spriteCache = new Map();
function buildSparks() {
  sparks = []; sparkPos.clear();
  if (!S.sparkles || !ready() || !dur) return;
  const rnd = mulberry32(S.seed + 77), step = 3.2;
  for (let w0 = 0.4; w0 < dur - 0.6; w0 += step) {
    let tc = Math.min(dur - 0.4, w0 + step / 2);
    if (beatEnv && aOK) {
      let best = -1;
      for (let x = w0; x < Math.min(dur - 0.4, w0 + step); x += HOP) { const j = Math.round((x + S.songStart) / HOP); if (j > 0 && j < beatEnv.length && beatEnv[j] > best) { best = beatEnv[j]; tc = x; } }
    }
    sparks.push({ t: tc + 0.12, d: 0.35 + rnd() * 0.25, size: 0.22 + rnd() * 0.25 });
  }
}
function sprite(col) {
  const key = col.join(','); if (spriteCache.has(key)) return spriteCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const rgb = (a) => `rgba(${Math.round(col[0] * 255)},${Math.round(col[1] * 255)},${Math.round(col[2] * 255)},${a})`;
  g.translate(128, 128); g.lineCap = 'round';
  for (const [ang, len, wdt] of [[0, 124, 3], [90, 96, 3], [35, 56, 2], [-35, 46, 2]]) {
    g.save(); g.rotate(ang * Math.PI / 180);
    const gr = g.createLinearGradient(-len, 0, len, 0);
    gr.addColorStop(0, rgb(0)); gr.addColorStop(0.5, rgb(1)); gr.addColorStop(1, rgb(0));
    g.strokeStyle = gr; g.lineWidth = wdt; g.shadowColor = rgb(.9); g.shadowBlur = 10;
    g.beginPath(); g.moveTo(-len, 0); g.lineTo(len, 0); g.stroke(); g.restore();
  }
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 46);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.18, rgb(.85)); rg.addColorStop(1, rgb(0));
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 46, 0, 6.283); g.fill();
  spriteCache.set(key, c); return c;
}
const spotC = document.createElement('canvas'); spotC.width = 48; spotC.height = 48;
function brightSpot(w, h) {
  // prefer small points of light (lamps, reflections) away from the middle, not a big bright face
  const sw = 48, sh = Math.max(8, Math.round(48 * h / w));
  spotC.height = sh;
  const g = spotC.getContext('2d', { willReadFrequently: true });
  g.drawImage(cv, 0, 0, sw, sh);
  const d = g.getImageData(0, 0, sw, sh).data, L = new Float32Array(sw * sh);
  for (let i = 0; i < L.length; i++) L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  let best = -1e9, bx = 0.18, by = 0.22;
  for (let y = Math.floor(sh * 0.06); y < sh * 0.8; y++) for (let x = Math.floor(sw * 0.05); x < sw * 0.95; x++) {
    let m = 0, n = 0;
    for (let yy = Math.max(0, y - 3); yy <= Math.min(sh - 1, y + 3); yy++) for (let xx = Math.max(0, x - 3); xx <= Math.min(sw - 1, x + 3); xx++) { m += L[yy * sw + xx]; n++; }
    m /= n;
    const l = L[y * sw + x], dx = x / sw - 0.5, dy = y / sh - 0.45;
    const score = (l - 0.85 * m) * 1.5 + l * 0.15 + 60 * Math.min(1, Math.hypot(dx * 1.4, dy) / 0.45);
    if (score > best) { best = score; bx = x / sw; by = y / sh; }
  }
  return { x: bx, y: by };
}
function drawSparkles(t, w, h, L) {
  if (!S.sparkles) return;
  sparks.forEach((s, k) => {
    const u = (t - (s.t - s.d / 2)) / s.d; if (u < 0 || u > 1) return;
    const env = Math.pow(Math.sin(Math.PI * u), 1.5);
    let p = sparkPos.get(k); if (!p) { p = brightSpot(w, h); sparkPos.set(k, p); }
    const sz = s.size * Math.min(w, h) * 1.5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = env * Math.min(1, S.strength * 1.2);
    ctx.drawImage(sprite(L.spark), p.x * w - sz / 2, p.y * h - sz / 2, sz, sz); ctx.restore();
  });
}
function drawStamp(w, h) {
  const fs = Math.round(h * 0.06), d = new Date();
  const mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()];
  ctx.save(); ctx.font = `${fs}px VT323, "Courier New", monospace`; ctx.fillStyle = '#f4f4f4';
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = fs * 0.15;
  ctx.textBaseline = 'top'; ctx.fillText('PLAY ▶', w * 0.05, h * 0.05);
  ctx.textBaseline = 'bottom'; ctx.fillText(`${mon}. ${String(d.getDate()).padStart(2, '0')} ${d.getFullYear()}`, w * 0.05, h * 0.95);
  ctx.restore();
}

// =====================================================================
// captions
// =====================================================================
// the word being said now: the latest one that has started
function curWord(st) { let k = -1, b = -1e9; for (let i = 0; i < words.length; i++) { const t = S.times[i]; if (t != null && t <= st && t >= b) { b = t; k = i; } } return k; }
function lastOfLine(k) { for (let j = k + 1; j < words.length && words[j].line === words[k].line; j++) if (S.times[j] != null && S.times[j] >= S.times[k]) return false; return true; }
// how long a caption stays after its last word: until the voice stops, or the time you set
function holdFor(k) { return S.vd[k] != null ? Math.max(0.5, S.vd[k] + 0.35) : S.hold; }
// in a trend the last words stay up to the very end
function staysOn(k) { return S.stayEnd && !S.times.some(t => t != null && t > S.times[k]); }
function overAt(k, st) { return lastOfLine(k) && st - S.times[k] > holdFor(k) && !staysOn(k); }
function visible(st) {
  const k = curWord(st); if (k < 0 || overAt(k, st)) return null;
  const li = words[k].line, out = [];
  for (let i = k; i >= 0 && words[i].line === li; i--) { const t = S.times[i]; if (t != null && t <= st) out.unshift({ w: words[i].w, age: st - t }); }
  out.li = li;
  return out;
}
// where a caption sits: its own place, the place you dragged them all to, or the spot you picked
const placeOf = li => S.linePos[li] || S.posAll || null;
const spotOf = li => { const p = placeOf(li); return p && typeof p === 'object' ? 'custom' : (p || S.pos); };
let lastCap = null;
const off = document.createElement('canvas');
const FUZZ = [1, 0.62, 0.45, 0.34, 0.26];
function drawCaps(c, st, w, h) {
  const vis = visible(st);
  if (!vis || !vis.length) return;
  const fs = Math.round(S.size / 100 * Math.min(h, w * 1.34)), lh = fs * 1.13;
  const font = `500 ${fs}px Roboto, "Helvetica Neue", Arial, sans-serif`;
  const lp = placeOf(vis.li), pos = spotOf(vis.li);
  const corner = ['ul', 'ur', 'll', 'lr'].includes(pos);
  const boxW = Math.min(S.width / 100 * w, corner ? w * 0.5 : w);
  c.save(); c.font = font;
  const sp = c.measureText(' ').width;
  const items = vis.map(v => { const s = S.lower ? v.w.toLowerCase() : v.w; return { s, age: v.age, wd: c.measureText(s).width }; });
  c.restore();
  const rows = []; let cur = [], cw = 0;
  for (const it of items) {
    const need = cur.length ? cw + sp + it.wd : it.wd;
    if (cur.length && need > boxW) { rows.push(cur); cur = [it]; cw = it.wd; } else { cur.push(it); cw = need; }
  }
  if (cur.length) rows.push(cur);
  const totalH = rows.length * lh;
  const m = w * 0.06, top = h * 0.08, bot = h * 0.82 - totalH;
  let x0 = (w - boxW) / 2, y0 = top, align = 'center';
  if (pos === 'center') y0 = (h - totalH) / 2;
  else if (pos === 'bottom') y0 = bot;
  else if (pos === 'left') { x0 = m; y0 = h * 0.36; align = 'left'; }
  else if (pos === 'right') { x0 = w - m - boxW; y0 = h * 0.36; align = 'right'; }
  else if (pos === 'ul') { x0 = m; align = 'left'; }
  else if (pos === 'ur') { x0 = w - m - boxW; align = 'right'; }
  else if (pos === 'll') { x0 = m; y0 = bot; align = 'left'; }
  else if (pos === 'lr') { x0 = w - m - boxW; y0 = bot; align = 'right'; }
  else if (pos === 'custom') { x0 = lp.x * w; y0 = lp.y * h; align = 'left'; }
  if (S.trend === 'window' && pos === 'bottom') y0 = Math.min(h * 0.855, h - totalH - h * 0.02); // on the wall under the window, not on the dark glass
  lastCap = { li: vis.li, x0, y0, boxW, totalH };
  const placed = [];
  rows.forEach((r, ri) => {
    const y = y0 + ri * lh;
    if (r.length === 1) { const it = r[0]; placed.push({ ...it, x: align === 'left' ? x0 : align === 'right' ? x0 + boxW - it.wd : x0 + (boxW - it.wd) / 2, y }); }
    else {
      const sum = r.reduce((a, b) => a + b.wd, 0), gap = Math.max(sp, (boxW - sum) / (r.length - 1));
      let x = x0; for (const it of r) { placed.push({ ...it, x, y }); x += it.wd + gap; }
    }
  });
  const sc = FUZZ[S.fuzz] || 1;
  const col = (S.color === 'white' && (S.trend === 'scrap' || (S.trend === 'window' && S.wall !== 'night'))) ? 'black' : S.color;
  let g = c;
  if (sc < 1) {
    const ow = Math.ceil(w * sc), oh = Math.ceil(h * sc);
    if (off.width !== ow || off.height !== oh) { off.width = ow; off.height = oh; }
    g = off.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ow, oh); g.setTransform(sc, 0, 0, sc, 0, 0);
  }
  g.save();
  if (col === 'lime') { const pad = fs * 0.35; g.fillStyle = '#8ace00'; g.fillRect(x0 - pad, y0 - pad * 0.6, boxW + pad * 2, totalH + pad * 1.2); }
  g.font = font; g.textBaseline = 'top';
  if (col === 'white') { g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = fs * 0.14 * sc; }
  if (col === 'black') { g.shadowColor = 'rgba(255,255,255,.35)'; g.shadowBlur = fs * 0.14 * sc; }
  g.fillStyle = col === 'white' ? '#ffffff' : '#000000';
  for (const p of placed) {
    if (S.ghost && p.age < 0.3) { g.globalAlpha = (0.3 - p.age) / 0.3 * 0.45; g.fillText(p.s, p.x + fs * 0.09, p.y - fs * 0.05); }
    g.globalAlpha = S.fade ? Math.min(1, p.age / 0.09) : 1;
    g.fillText(p.s, p.x, p.y);
  }
  g.restore();
  if (sc < 1) { c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(off, 0, 0, off.width, off.height, 0, 0, w, h); c.restore(); }
}
// =====================================================================
// trends: drawing on top of the picture
// =====================================================================
const IDCAM = { c: [.5, .5], s: [1, 1], r: 0 };
const nestC = document.createElement('canvas'), frameC = document.createElement('canvas');
const pageBuf = document.createElement('canvas'), flipSnap = document.createElement('canvas');
let lastPage = { t: -1, i: -1 }, flipT0 = -1, flipShot = -1;
function resetTrendState() { lastPage = { t: -1, i: -1 }; flipT0 = -1; flipShot = -1; }
function sizeTo(c, w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c.getContext('2d'); }
function grabFrame(w, h) { const g = sizeTo(frameC, w, h); g.drawImage(cv, 0, 0); return frameC; }
function noXfade() { return ['nest', 'scrap', 'switch'].includes(S.trend) || (S.mode === 'tight' && !usePhotos()); }
function drawCover(g, src, iw, ih, x, y, W, H) {
  const a = W / H; let sw = iw, sh = iw / a; if (sh > ih) { sh = ih; sw = ih * a; }
  g.drawImage(src, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, W, H);
}
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// photo inside a photo: each picture holds the next one; the camera zooms through them
const NEST_IN = 0.42;
function nestDraw(g, p, x0, y0, pw, ph, w, h) { // only the part that is on screen
  const a = pw / ph; let sw = p.w, sh = p.w / a; if (sh > p.h) { sh = p.h; sw = p.h * a; }
  const sx = (p.w - sw) / 2, sy = (p.h - sh) / 2;
  const vx0 = Math.max(0, x0), vy0 = Math.max(0, y0), vx1 = Math.min(w, x0 + pw), vy1 = Math.min(h, y0 + ph);
  if (vx1 <= vx0 || vy1 <= vy0) return;
  const kx = sw / pw, ky = sh / ph;
  g.drawImage(p.c, sx + (vx0 - x0) * kx, sy + (vy0 - y0) * ky, (vx1 - vx0) * kx, (vy1 - vy0) * ky, vx0, vy0, vx1 - vx0, vy1 - vy0);
}
function composeNest(t, w, h) {
  const g = sizeTo(nestC, w, h), L = nestPics(), N = L.length, per = shots[0].dur;
  const x = clamp(t / per, 0, shots.length), k = Math.min(shots.length - 1, Math.floor(x)), f = x - k;
  const s0 = Math.pow(1 / NEST_IN, 0.6 * f + 0.4 * f * f * (3 - 2 * f));
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let d = 0; d < 5; d++) {
    const sc = s0 * Math.pow(NEST_IN, d); if (sc * Math.min(w, h) < 6) break;
    const p = L[(k + d) % N], pw = w * sc, ph = h * sc, x0 = (w - pw) / 2, y0 = (h - ph) / 2;
    if (d > 0) {
      const b = Math.min(pw, ph) * 0.03;
      g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = Math.min(pw, ph) * 0.05; g.fillStyle = '#fff';
      g.fillRect(x0 - b, y0 - b, pw + 2 * b, ph + 2 * b); g.restore();
    }
    nestDraw(g, p, x0, y0, pw, ph, w, h);
  }
}

// scrapbook: the clip is a taped photo on a journal page; pages flip up at each cut
const paperCache = { key: '', c: null };
function paper(w, h) {
  const key = `${w}x${h}`; if (paperCache.key === key) return paperCache.c;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const gr = g.createRadialGradient(w * .4, h * .35, 0, w * .5, h * .5, Math.hypot(w, h) * .65);
  gr.addColorStop(0, '#f6eddc'); gr.addColorStop(1, '#d9c9aa'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const rnd = mulberry32(7), n = Math.round(w * h / 900);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '120,90,50' : '255,255,255'},${0.05 + rnd() * 0.08})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
  g.fillStyle = 'rgba(110,90,60,.14)'; const step = Math.min(w, h) / 22, dot = Math.max(1, step * 0.07);
  for (let y = step; y < h; y += step) for (let x = step; x < w; x += step) g.fillRect(x, y, dot, dot);
  paperCache.key = key; paperCache.c = c; return c;
}
function doodle(g, kind, x, y, r, col) {
  g.save(); g.strokeStyle = col; g.lineWidth = Math.max(2, r * 0.13); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  if (kind === 0) { for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } }
  else if (kind === 1) { g.moveTo(x, y + r * .75); g.bezierCurveTo(x - r * 1.3, y - r * .2, x - r * .5, y - r * 1.1, x, y - r * .35); g.bezierCurveTo(x + r * .5, y - r * 1.1, x + r * 1.3, y - r * .2, x, y + r * .75); }
  else { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.moveTo(x - r * Math.cos(a), y - r * Math.sin(a)); g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } }
  g.stroke(); g.restore();
}
function scrapPage(i, w, h) {
  const fr = grabFrame(w, h), m = Math.min(w, h);
  funkPage(i, w, h);
  const pw = w * 0.68, ph = h * 0.64, b = m * 0.028, bb = m * 0.1;
  const rot = (i % 2 ? 1 : -1) * (3.5 + (i * 7 % 3) * 1.2) * Math.PI / 180;
  ctx.save(); ctx.translate(w / 2, h * 0.55); ctx.rotate(rot);
  ctx.shadowColor = 'rgba(60,40,20,.35)'; ctx.shadowBlur = m * 0.03; ctx.shadowOffsetY = m * 0.008;
  ctx.fillStyle = '#fbfaf6'; ctx.fillRect(-pw / 2 - b, -ph / 2 - b, pw + 2 * b, ph + b + bb);
  ctx.shadowColor = 'transparent';
  ctx.drawImage(fr, 0, 0, w, h, -pw / 2, -ph / 2, pw, ph);
  for (const sx of [-1, 1]) tape(sx * pw * 0.42, -ph / 2 - b * 0.4, sx * -0.6, m, FUNK[(i + (sx > 0 ? 2 : 3)) % FUNK.length][0]);
  doodle(ctx, i % 3, (i % 2 ? -1 : 1) * pw * 0.4, ph / 2 + bb * 0.5, bb * 0.28, ['#e0412b', '#3b5bdb', '#2b8a3e', '#c2255c'][i % 4]);
  ctx.restore();
  const st = STICK[i % STICK.length], wob = k => Math.sin(frameNo / 6 + k * 2) * 0.14;
  [[0.14, 0.19], [0.87, 0.3], [0.11, 0.8], [0.86, 0.9]].forEach(([x, y], k) => sticker(st[k], w * x, h * y, m * (k % 2 ? 0.13 : 0.17), (k % 2 ? 0.25 : -0.25) + wob(k)));
}
const FLIP_D = 0.5;
function scrapFlip(t, i, sh, w, h) {
  // keep a copy of each page; when the next page starts, the old one flips up and away
  if (i > 0 && lastPage.i === i - 1 && lastPage.t <= sh.out + 0.001 && lastPage.t > sh.out - 0.3 && t - sh.out < 0.3) {
    sizeTo(flipSnap, w, h).drawImage(pageBuf, 0, 0, w, h); flipT0 = sh.out; flipShot = i;
  }
  sizeTo(pageBuf, w, h).drawImage(cv, 0, 0, w, h);
  lastPage = { t, i };
  if (flipShot !== i || t < flipT0 || t >= flipT0 + FLIP_D) return;
  const u = (t - flipT0) / FLIP_D, e = u * u * (3 - 2 * u), ang = e * Math.PI / 2, k = Math.cos(ang), sn = Math.sin(ang);
  const sg = ctx.createLinearGradient(0, h * k, 0, h * k + h * 0.12);
  sg.addColorStop(0, `rgba(0,0,0,${0.35 * (1 - e)})`); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, h * k, w, h * 0.12);
  if (k > 0.01) {
    const grow = 0.04 * sn * w; // the bottom edge comes toward you a little as it lifts
    ctx.drawImage(flipSnap, 0, 0, w, h, -grow, 0, w + 2 * grow, h * k);
    ctx.fillStyle = `rgba(0,0,0,${0.3 * sn})`; ctx.fillRect(-grow, 0, w + 2 * grow, h * k);
  }
}

// window to my world: the clip shows through an arched window on a plain wall
const WALLS = { cream: ['#efe6d6', '#d6c8ae', '#fbf8f1'], sage: ['#b9c6a7', '#95a681', '#f4f1e8'], lilac: ['#c9b8e3', '#a893cb', '#f7f3fb'], night: ['#1d2233', '#10131d', '#e9e4d8'] };
function windowPage(w, h) {
  const fr = grabFrame(w, h), [wall, wallD, frame] = WALLS[S.wall] || WALLS.cream;
  const bh = h * 0.68, bw = Math.min(w * 0.64, bh * 0.82), x0 = (w - bw) / 2, y0 = (h - bh) / 2 - h * 0.03, r = bw / 2, cx = w / 2;
  const path = () => { ctx.beginPath(); ctx.moveTo(x0, y0 + bh); ctx.lineTo(x0, y0 + r); ctx.arc(cx, y0 + r, r, Math.PI, 0); ctx.lineTo(x0 + bw, y0 + bh); ctx.closePath(); };
  const gr = ctx.createLinearGradient(0, 0, w, h); gr.addColorStop(0, wall); gr.addColorStop(1, wallD);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
  ctx.save(); path(); ctx.clip();
  drawCover(ctx, fr, w, h, x0, y0, bw, bh);
  const gl = ctx.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
  gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(.35, 'rgba(255,255,255,0)'); gl.addColorStop(.5, 'rgba(255,255,255,.09)'); gl.addColorStop(.6, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; ctx.fillRect(x0, y0, bw, bh);
  ctx.lineWidth = bw * 0.05; ctx.strokeStyle = 'rgba(0,0,0,.25)'; path(); ctx.stroke();
  ctx.restore();
  const fw = bw * 0.035;
  ctx.save(); ctx.strokeStyle = frame; ctx.fillStyle = frame; ctx.lineWidth = fw; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = fw;
  path(); ctx.stroke();
  ctx.lineWidth = fw * 0.55; ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y0 + bh);
  const hy = y0 + r + (bh - r) * 0.3; ctx.moveTo(x0, hy); ctx.lineTo(x0 + bw, hy); ctx.stroke();
  ctx.fillRect(x0 - bw * 0.08, y0 + bh - fw * 0.2, bw * 1.16, bh * 0.045);
  ctx.restore();
  const px = x0 + bw * 0.86, py = y0 + bh - fw * 0.2, ps = bw * 0.09;
  ctx.fillStyle = '#c8643b'; ctx.beginPath(); ctx.moveTo(px - ps * .5, py - ps); ctx.lineTo(px + ps * .5, py - ps); ctx.lineTo(px + ps * .38, py); ctx.lineTo(px - ps * .38, py); ctx.fill();
  ctx.fillStyle = '#4f8a3c';
  for (const [dx, dy, rr] of [[-.3, -1.35, .32], [.25, -1.45, .3], [0, -1.72, .34], [-.05, -1.2, .3]]) { ctx.beginPath(); ctx.ellipse(px + dx * ps, py + dy * ps, rr * ps, rr * ps * 0.7, dx, 0, 6.283); ctx.fill(); }
}

// month by month: each part gets its month
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function monthOf(i) { const n = shots.length; if (n >= 12) return Math.min(11, Math.floor(i * 12 / n)); return n < 2 ? 0 : Math.round(i * 11 / (n - 1)); }
function monthLabel(t, i, sh, w, h) {
  const fs = Math.round(Math.min(w, h) * 0.085), same = i > 0 && monthOf(i - 1) === monthOf(i);
  ctx.save(); ctx.globalAlpha = same ? 1 : clamp((t - sh.out) / 0.15, 0, 1);
  ctx.font = `600 ${fs}px "Archivo Narrow", "Arial Narrow", sans-serif`; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = fs * 0.25;
  ctx.fillText(MONTHS[monthOf(i)], w * 0.06, h * 0.93); ctx.restore();
}

// before -> after: lights go out just before the switch, then come back
function switchDip(t, w, h) {
  if (!S.flash || shots.length < 2) return;
  const D = shots[1].out;
  let a = 0;
  if (t < D) a = clamp((t - (D - 0.16)) / 0.13, 0, 1); else if (t < D + 0.12) a = 0.7 * (1 - (t - D) / 0.12);
  if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, w, h); }
}

// recap cards: each caption line becomes a bold colour card with the video in it
const CARD = [['#8ace00', '#0b0c09'], ['#ff4fa3', '#0b0c09'], ['#7c5cff', '#ffffff'], ['#ff7a1a', '#0b0c09'], ['#19d3c5', '#0b0c09'], ['#ffd400', '#0b0c09']];
function drawCard(st, w, h) {
  const vis = visible(st); if (!vis || !vis.length) return;
  const li = vis.li, i0 = lineFirst(li), age = st - (S.times[i0] ?? st);
  const [bg, ink] = CARD[li % CARD.length], m = Math.min(w, h), rnd = mulberry32(li * 31 + 5), wide = w > h * 1.05;
  const fr = grabFrame(w, h);
  const u = clamp(age / 0.3, 0, 1), off = Math.pow(1 - u, 3) * h;
  ctx.save(); ctx.translate(0, off);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.beginPath(); ctx.arc(w * (0.7 + rnd() * 0.25), h * (0.1 + rnd() * 0.2), m * (0.35 + rnd() * 0.2), 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(w * rnd() * 0.3, h * (0.85 + rnd() * 0.1), m * (0.25 + rnd() * 0.15), 0, 6.283); ctx.fill();
  const [bx, by, bw, bh] = wide ? [w * 0.06, h * 0.12, w * 0.46, h * 0.76] : [w * 0.08, h * 0.07, w * 0.84, h * 0.44];
  const rr = m * 0.035, bd = m * 0.008;
  ctx.save(); ctx.translate(bx + bw / 2, by + bh / 2); ctx.rotate((li % 2 ? 1 : -1) * 0.03);
  ctx.fillStyle = ink; rrect(ctx, -bw / 2 - bd, -bh / 2 - bd, bw + 2 * bd, bh + 2 * bd, rr + bd); ctx.fill();
  rrect(ctx, -bw / 2, -bh / 2, bw, bh, rr); ctx.clip(); drawCover(ctx, fr, w, h, -bw / 2, -bh / 2, bw, bh);
  ctx.restore();
  // the words are as big as they fit, so a short line fills its card
  const tx = wide ? w * 0.57 : w * 0.08, maxW = wide ? w * 0.37 : w * 0.84, maxH = h * (wide ? 0.68 : 0.33), all = lineIdx(li).map(i => S.lower ? words[i].w.toLowerCase() : words[i].w);
  let fs = Math.round(Math.min(w * (wide ? 0.1 : 0.2), h * (wide ? 0.2 : 0.13)));
  for (; fs > m * 0.055; fs = Math.floor(fs * 0.93)) {
    ctx.font = `700 ${fs}px "Archivo Narrow", "Arial Narrow", sans-serif`; let rx = 0, rows = 1, ok = true;
    for (const s of all) { const wd = ctx.measureText(s).width; if (wd > maxW) { ok = false; break; } if (rx && rx + wd > maxW) { rx = 0; rows++; } rx += wd + fs * 0.22; }
    if (ok && rows * fs * 1.05 <= maxH) break;
  }
  fs = Math.round(fs * clamp(S.size / 8, 0.5, 1.2)); const lh = fs * 1.05;
  let x = tx, y = wide ? h * 0.18 : h * 0.57;
  ctx.font = `700 ${fs}px "Archivo Narrow", "Arial Narrow", sans-serif`; ctx.textBaseline = 'top'; ctx.fillStyle = ink;
  const sp = ctx.measureText(' ').width;
  for (const v of vis) {
    const s = S.lower ? v.w.toLowerCase() : v.w, wd = ctx.measureText(s).width;
    if (x > tx && x + wd > tx + maxW) { x = tx; y += lh; }
    const k = clamp(v.age / 0.12, 0, 1), sc = 1 + 0.25 * (1 - k);
    ctx.save(); ctx.globalAlpha = Math.min(1, v.age / 0.06 + 0.2); ctx.translate(x, y + fs * 0.5); ctx.scale(sc, sc); ctx.fillText(s, 0, -fs * 0.5); ctx.restore();
    x += wd + sp;
  }
  ctx.restore();
}

// pink word flash: one huge word at a time. Pink letters on the video, or a pink flash with the word cut out,
// and the last word of a line pops in a star. The pink is the video itself screened with the colour,
// so faces and lights still show through it.
const WF = { pink: [255, 28, 170], lime: [150, 232, 0], red: [255, 34, 48], blue: [36, 104, 255] };
const WF_FONT = 'Anton, Impact, "Arial Narrow", sans-serif';
const wfMask = document.createElement('canvas'), wfPink = document.createElement('canvas'), wfTmp = document.createElement('canvas'), wfTint = document.createElement('canvas');
let wfGrit = null;
function grit() { // speckles that nibble the letter outlines, like worn print
  if (wfGrit) return wfGrit;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), rnd = mulberry32(41);
  g.fillStyle = '#000';
  for (let i = 0; i < 300; i++) { const r = 1 + rnd() * rnd() * 4; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, r * (1 + rnd() * 1.5), r, rnd() * 3.14, 0, 6.283); g.fill(); }
  wfGrit = c; return c;
}
// the word that is on screen now: the latest one that has started, until the next one (or the hold time after a line)
function bigWord(st) {
  const k = curWord(st); if (k < 0 || overAt(k, st)) return null;
  return { k, li: words[k].line, last: lastOfLine(k), age: st - S.times[k], s: S.lower ? words[k].w.toLowerCase() : words[k].w.toUpperCase() };
}
// a quick push-in each time a word lands
function wfPunch(t) {
  if (S.style !== 'wordflash') return 1;
  const wb = bigWord(t + S.songStart);
  return wb ? 1 + 0.05 * Math.exp(-wb.age / 0.09) : 1;
}
// size a word so its letters are capH tall, but never wider than maxW
function wfFit(g, s, maxW, capH) {
  g.font = `400 100px ${WF_FONT}`;
  const mt = g.measureText(s);
  const a = mt.actualBoundingBoxAscent || 74, d = Math.max(0, mt.actualBoundingBoxDescent || 0);
  const l = mt.actualBoundingBoxLeft || 0, r = mt.actualBoundingBoxRight || mt.width;
  const k = Math.min(capH / Math.max(1, a + d), maxW / Math.max(1, l + r));
  return { fs: 100 * k, a: a * k, d: d * k, l: l * k, r: r * k };
}
// the letters, centred on cx, cy, with rough edges, drawn white into wfTmp
function wfLetters(s, f, cx, cy, w, h) {
  const g = sizeTo(wfTmp, w, h);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
  g.font = `400 ${f.fs}px ${WF_FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const x = cx - (f.r - f.l) / 2, y = cy + (f.a - f.d) / 2;
  g.fillStyle = '#fff'; g.fillText(s, x, y);
  const pat = g.createPattern(grit(), 'repeat');
  if (pat) {
    const k = Math.max(0.3, f.fs / 380);
    try { pat.setTransform(new DOMMatrix([k, 0, 0, k, (cx * 0.37) % 256, (cy * 0.61) % 256])); } catch (e) {}
    g.globalCompositeOperation = 'destination-out'; g.strokeStyle = pat; g.lineWidth = Math.max(2, f.fs * 0.03); g.lineJoin = 'round';
    g.strokeText(s, x, y);
    g.globalCompositeOperation = 'source-over';
  }
  return wfTmp;
}
function starPath(g, cx, cy, R, rot) {
  g.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + rot + k * Math.PI / 5, r = k % 2 ? R * 0.42 : R; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
  g.closePath();
}
function drawWordFlash(st, w, h) {
  const wb = bigWord(st); if (!wb) return;
  const col = WF[S.wfColor] || WF.pink, m = Math.min(h, w * 1.15) * S.size / 8;
  const star = S.wfStar && wb.last && lineIdx(wb.li).length > 1;
  const flash = !star && (S.wfFlash === 'all' || (S.wfFlash === 'alt' && wb.k % 2 === 0));
  // where it sits: the middle, or where you dragged it (the drag box is the same for every word)
  const capH = Math.min(0.62 * m, h * 0.8), boxW = w * 0.9;
  const lp = placeOf(wb.li), custom = lp && typeof lp === 'object';
  const cx = custom ? lp.x * w + boxW / 2 : w / 2, cy = blockTop(wb.li, capH, h) + capH / 2;
  lastCap = { li: wb.li, x0: cx - boxW / 2, y0: cy - capH / 2, boxW, totalH: capH };
  // mask: where the picture turns pink
  const g = sizeTo(wfMask, w, h);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  g.fillStyle = '#fff';
  let R = 0, fringe = 0;
  if (star) {
    const u = clamp(wb.age / 0.18, 0, 1), c3 = 2.70158, ob = 1 + c3 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
    R = Math.min(0.385 * m, 0.42 * w) * (0.4 + 0.6 * ob);
    starPath(g, cx, cy, R, -0.35 * Math.pow(1 - u, 2)); g.fill();
    const f = wfFit(g, wb.s, R * 1.1, R * 0.34);
    g.globalCompositeOperation = 'destination-out'; g.drawImage(wfLetters(wb.s, f, cx, cy + R * 0.08, w, h), 0, 0);
    if (wb.age > 0.06) fringe = R * 0.028 * (1 + 0.9 * Math.max(0, noise(wb.k * 7 + 3, st * 5)));
  } else {
    const pop = 1 + 0.14 * Math.pow(1 - clamp(wb.age / 0.12, 0, 1), 2);
    const f = wfFit(g, wb.s, boxW * pop, capH * pop);
    const L = wfLetters(wb.s, f, cx, cy, w, h);
    if (flash) { g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; }
    g.drawImage(L, 0, 0);
    if (wb.k % 3 === 1 && wb.age < 0.1) fringe = f.fs * 0.025;
  }
  g.globalCompositeOperation = 'source-over';
  // the pink picture, kept only inside the mask
  const p = sizeTo(wfPink, w, h);
  p.globalAlpha = 1; p.globalCompositeOperation = 'source-over'; p.drawImage(cv, 0, 0, w, h);
  p.globalCompositeOperation = 'screen'; p.fillStyle = `rgb(${col.join(',')})`; p.fillRect(0, 0, w, h);
  if (flash && wb.age < 0.1) { p.fillStyle = `rgba(255,255,255,${0.45 * (1 - wb.age / 0.1)})`; p.fillRect(0, 0, w, h); }
  p.globalCompositeOperation = 'destination-in'; p.drawImage(wfMask, 0, 0);
  p.globalCompositeOperation = 'source-over';
  // colour glitch: red and blue copies of the shape, pushed sideways
  if (S.wfGlitch && fringe > 0.5) {
    const tg = sizeTo(wfTint, w, h);
    for (const [c, dx] of [['rgb(255,20,40)', -fringe], ['rgb(30,70,255)', fringe]]) {
      tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, w, h); tg.drawImage(wfMask, 0, 0);
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = c; tg.fillRect(0, 0, w, h);
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.9; ctx.drawImage(wfTint, dx, 0); ctx.restore();
    }
  }
  ctx.drawImage(wfPink, 0, 0);
  if (star) { // the small word in the star still shows the video, a little darker so it reads
    const tg = sizeTo(wfTint, w, h);
    tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, w, h); tg.drawImage(wfTmp, 0, 0);
    tg.globalCompositeOperation = 'source-in'; tg.fillStyle = 'rgba(30,0,22,.42)'; tg.fillRect(0, 0, w, h);
    tg.globalCompositeOperation = 'source-over'; ctx.drawImage(wfTint, 0, 0);
  }
}

// ---------------------------------------------------------------------
// shared bits for the caption trends below
// ---------------------------------------------------------------------
// the line on screen now, with every word in it (age < 0 means not said yet)
function lineNow(st) {
  const k = curWord(st); if (k < 0 || overAt(k, st)) return null;
  const li = words[k].line;
  const items = lineIdx(li).filter(i => S.times[i] != null || S.vt[i] == null).map(i => ({ i, s: S.lower ? words[i].w.toLowerCase() : words[i].w, t: S.times[i], age: S.times[i] == null || S.times[i] > st ? -1 : st - S.times[i] }));
  return { li, k, items };
}
// split measured items into rows no wider than maxW
function rowsOf(items, maxW, sp) {
  const rows = []; let cur = [], cw = 0;
  for (const it of items) {
    const need = cur.length ? cw + sp + it.wd : it.wd;
    if (cur.length && need > maxW) { rows.push(cur); cur = [it]; cw = it.wd; } else { cur.push(it); cw = need; }
  }
  if (cur.length) rows.push(cur);
  return rows.map(r => ({ items: r, wd: r.reduce((a, x) => a + x.wd, 0) + sp * (r.length - 1) }));
}
// where a caption block goes: the place you dragged it to, or the spot you picked (up, middle, down, and which side)
function blockTop(li, totalH, h) {
  const lp = placeOf(li), pos = spotOf(li);
  if (pos === 'custom') return lp.y * h;
  if (['top', 'ul', 'ur'].includes(pos)) return h * 0.1;
  if (['bottom', 'll', 'lr'].includes(pos)) return h * 0.7 - totalH / 2;
  return (h - totalH) / 2;
}
function boxOf(li, maxW, w) { // left edge and width
  const lp = placeOf(li), pos = spotOf(li);
  if (pos === 'custom') return [lp.x * w, maxW];
  const side = ['ul', 'left', 'll'].includes(pos) ? -1 : ['ur', 'right', 'lr'].includes(pos) ? 1 : 0;
  if (!side) return [(w - maxW) / 2, maxW];
  const b = Math.min(maxW, w * 0.56); return [side < 0 ? w * 0.05 : w * 0.95 - b, b];
}
const alignOf = li => { const p = spotOf(li); return ['ul', 'left', 'll'].includes(p) ? 0 : ['ur', 'right', 'lr'].includes(p) ? 1 : 0.5; };
const easeOut = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

// negative words: big words that flip the colours of the video under them, like a photo negative
function drawNegative(st, w, h) {
  const vis = visible(st); if (!vis || !vis.length) return;
  const fs = Math.round(S.size / 100 * Math.min(h, w * 1.34) * 1.75), lh = fs * 1.02;
  ctx.save(); ctx.font = `400 ${fs}px ${WF_FONT}`; ctx.textBaseline = 'middle';
  const items = vis.map((v, j) => ({ s: S.lower ? v.w.toLowerCase() : v.w.toUpperCase(), age: v.age, lastWord: j === vis.length - 1 }));
  for (const it of items) it.wd = ctx.measureText(it.s).width;
  const sp = fs * 0.22, [x0, boxW] = boxOf(vis.li, w * 0.9, w), rows = rowsOf(items, boxW, sp), totalH = rows.length * lh;
  const y0 = blockTop(vis.li, totalH, h), al = alignOf(vis.li);
  lastCap = { li: vis.li, x0, y0, boxW, totalH };
  const lineDone = vis.length === lineIdx(vis.li).length; // every word of the line is showing
  rows.forEach((r, ri) => {
    let x = x0 + (boxW - r.wd) * al; const y = y0 + ri * lh + lh / 2;
    for (const it of r.items) {
      const flip = S.negMode === 'all' || (it.lastWord && lineDone);
      const sc = 1 + 0.18 * (1 - easeOut(it.age / 0.12));
      ctx.save(); ctx.translate(x + it.wd / 2, y); ctx.scale(sc, sc);
      if (flip) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; }
      else { ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = fs * 0.12; }
      ctx.fillText(it.s, -it.wd / 2, 0); ctx.restore();
      x += it.wd + sp;
    }
  });
  ctx.restore();
}

// typewriter lyrics: each line types itself out, with a blinking cursor
const TW_LETTER = 0.045;
function drawTypewriter(st, w, h) {
  const L = lineNow(st); if (!L) return;
  const fs = Math.round(S.size / 100 * Math.min(h, w * 1.34)), lh = fs * 1.45, paper = S.twStyle === 'paper';
  ctx.save(); ctx.font = `400 ${fs}px "Special Elite", "Courier New", monospace`; ctx.textBaseline = 'alphabetic';
  const items = L.items.map(it => ({ ...it, wd: ctx.measureText(it.s).width }));
  const sp = ctx.measureText(' ').width, [bx, bw] = boxOf(L.li, w * 0.84, w), rows = rowsOf(items, bw, sp);
  const blockW = Math.max(...rows.map(r => r.wd)), totalH = rows.length * lh;
  const x0 = spotOf(L.li) === 'custom' ? bx : bx + (bw - blockW) * alignOf(L.li), y0 = blockTop(L.li, totalH, h);
  const dark = paper || S.trend === 'scrap' || (S.trend === 'window' && S.wall !== 'night');
  lastCap = { li: L.li, x0, y0, boxW: blockW, totalH };
  // how many letters of each word are typed (a word is complete once a later word has started)
  let lastStarted = -1; items.forEach((it, j) => { if (it.age >= 0) lastStarted = j; });
  let typing = false, curX = x0, curY = y0 + lh * 0.75;
  rows.forEach((r, ri) => {
    const y = y0 + ri * lh + lh * 0.75;
    const shown = r.items.filter(it => it.age >= 0);
    if (!shown.length) return;
    if (paper) {
      const rowW = r.wd + fs * 0.7, rx = x0 - fs * 0.35, ry = y - fs * 1.02;
      ctx.save(); ctx.fillStyle = '#f4ecd8'; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = fs * 0.2; ctx.shadowOffsetY = fs * 0.06;
      ctx.fillRect(rx, ry, rowW, fs * 1.38); ctx.restore();
    }
    let x = x0;
    for (const it of r.items) {
      if (it.age < 0) break;
      const j = items.indexOf(it);
      const n = j < lastStarted ? it.s.length : Math.min(it.s.length, Math.floor(it.age / TW_LETTER) + 1);
      if (n < it.s.length) typing = true;
      const part = it.s.slice(0, n);
      ctx.fillStyle = dark ? '#1a1712' : '#fff';
      if (!dark) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = fs * 0.15; }
      ctx.fillText(part, x, y); ctx.shadowColor = 'transparent';
      curX = x + ctx.measureText(part).width; curY = y;
      x += it.wd + sp;
    }
  });
  if (typing || Math.floor(st * 2.2) % 2 === 0) { ctx.fillStyle = dark ? '#1a1712' : '#fff'; ctx.fillRect(curX + fs * 0.06, curY - fs * 0.78, Math.max(2, fs * 0.09), fs * 0.92); }
  ctx.restore();
}

// karaoke captions: the line in bold white with a black outline; each word lights up as it is said
const KCOL = { yellow: '#ffd400', lime: '#8ace00', pink: '#ff4fa3', orange: '#ff7a1a', blue: '#4db8ff' };
function drawKaraoke(st, w, h) {
  const L = lineNow(st); if (!L) return;
  let items = L.items;
  let cur = -1; items.forEach((it, j) => { if (it.age >= 0) cur = j; });
  if (S.kChunk !== 'line') { const n = +S.kChunk || 3, s0 = Math.floor(Math.max(0, cur) / n) * n; items = items.slice(s0, s0 + n); cur -= s0; }
  const fs = Math.round(S.size / 100 * Math.min(h, w * 1.34) * 1.05), lh = fs * 1.12;
  ctx.save(); ctx.font = `700 ${fs}px "Archivo Narrow", "Arial Narrow", sans-serif`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  items = items.map(it => ({ ...it, s: S.lower ? it.s : it.s.toUpperCase() }));
  for (const it of items) it.wd = ctx.measureText(it.s).width;
  const sp = fs * 0.26, [x0, boxW] = boxOf(L.li, w * 0.86, w), rows = rowsOf(items, boxW, sp), totalH = rows.length * lh;
  const y0 = blockTop(L.li, totalH, h), al = alignOf(L.li);
  lastCap = { li: L.li, x0, y0, boxW, totalH };
  const hi = KCOL[S.kColor] || KCOL.yellow;
  rows.forEach((r, ri) => {
    let x = x0 + (boxW - r.wd) * al; const y = y0 + ri * lh + lh / 2;
    for (const it of r.items) {
      const j = items.indexOf(it), now = j === cur;
      const sc = now ? 1 + 0.14 * Math.exp(-Math.max(0, it.age) / 0.14) + 0.04 : 1;
      ctx.save(); ctx.translate(x + it.wd / 2, y); ctx.scale(sc, sc);
      ctx.strokeStyle = '#000'; ctx.lineWidth = fs * 0.16; ctx.strokeText(it.s, -it.wd / 2, 0);
      ctx.fillStyle = now ? hi : '#fff'; ctx.globalAlpha = it.age < 0 ? 0.92 : 1; ctx.fillText(it.s, -it.wd / 2, 0);
      ctx.restore();
      x += it.wd + sp;
    }
  });
  ctx.restore();
}

// hard edit: shake, zoom punch and a colour split on every beat, white flashes on the big ones, words slam in
let hbCache = { key: '', b: [] };
function hardBeats() {
  const key = `${aOK}|${S.songStart}|${dur}|${beatEnv ? beatEnv.length : 0}`;
  if (hbCache.key === key) return hbCache.b;
  const b = songBeats(dur + 1).beats.filter(x => x < dur);
  if (!b.length) for (let x = 0.5; x < dur; x += 0.5) b.push(x);
  const e = b.map(x => { const j = Math.round((x + S.songStart) / HOP); return beatEnv && j >= 0 && j < beatEnv.length ? beatEnv[j] : 1; });
  const sorted = e.slice().sort((p, q) => p - q), cut = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
  let k = 0;
  const out = b.map((t, i) => ({ t, big: sorted[0] === sorted[sorted.length - 1] ? (k++ % 2 === 0) : e[i] >= cut }));
  hbCache = { key, b: out }; return out;
}
function lastBeat(t) { let r = null; for (const b of hardBeats()) { if (b.t <= t + 1e-4) r = b; else break; } return r; }
function hardKick(t) {
  if (S.style !== 'hardedit' || !dur) return 0;
  const b = lastBeat(t); if (!b) return 0;
  const u = t - b.t; if (u > 0.45) return 0;
  return (b.big ? 1 : 0.5) * Math.exp(-u / 0.08);
}
const heC = [0, 1, 2].map(() => document.createElement('canvas'));
function hardFx(t, w, h) {
  const b = lastBeat(t); if (!b) return;
  const u = t - b.t, hk = hardKick(t);
  if (hk > 0.12) { // split the red, green and blue of the picture sideways
    const d = Math.max(1, Math.round(w * 0.016 * hk)), cols = ['#ff0000', '#00ff00', '#0000ff'];
    for (let c = 0; c < 3; c++) { const g = sizeTo(heC[c], w, h); g.globalCompositeOperation = 'source-over'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = cols[c]; g.fillRect(0, 0, w, h); }
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(heC[0], -d, 0); ctx.drawImage(heC[1], 0, 0); ctx.drawImage(heC[2], d, 0); ctx.restore();
  }
  if (S.heFlash && b.big && u < 0.07) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - u / 0.07)})`; ctx.fillRect(0, 0, w, h); }
}
function drawHardWords(st, w, h) {
  const wb = bigWord(st); if (!wb) return;
  const m = Math.min(h, w * 1.15) * S.size / 8, capH = Math.min(0.36 * m, h * 0.5), boxW = w * 0.86;
  const f = wfFit(ctx, wb.s, boxW, capH);
  const lp = placeOf(wb.li), custom = lp && typeof lp === 'object';
  const cx = custom ? lp.x * w + boxW / 2 : w / 2, cy = blockTop(wb.li, capH, h) + capH / 2;
  lastCap = { li: wb.li, x0: cx - boxW / 2, y0: cy - capH / 2, boxW, totalH: capH };
  const u = clamp(wb.age / 0.08, 0, 1), sc = 1 + 1.3 * Math.pow(1 - u, 3), hk = hardKick(st - S.songStart);
  const jx = hk * f.fs * 0.07 * noise(601, st * 11), jy = hk * f.fs * 0.05 * noise(602, st * 11);
  ctx.save(); ctx.translate(cx + jx, cy + jy); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, 0.25 + u);
  ctx.font = `400 ${f.fs}px ${WF_FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = f.fs * 0.08; ctx.fillStyle = '#fff';
  ctx.fillText(wb.s, -(f.r - f.l) / 2, (f.a - f.d) / 2);
  ctx.restore();
}

// paper cut-outs: each word on a torn scrap of paper, collage style, jittering like stop-motion
const PAPERS = [
  ['#f4ecd8', '#141414', '700 {s}px "Archivo Narrow", sans-serif', 0], ['#ffffff', '#141414', '400 {s}px "Special Elite", monospace', 0],
  ['#141414', '#f4ecd8', `400 {s}px ${WF_FONT}`, 1], ['#ff4fa3', '#141414', `400 {s}px ${WF_FONT}`, 1],
  ['#ffd400', '#141414', '700 {s}px "Archivo Narrow", sans-serif', 1], ['#e8dcc0', '#8b1a1a', '400 {s}px "Special Elite", monospace', 0]
];
function tornPath(g, x, y, sw, sh, seed) {
  const rnd = mulberry32(seed), j = Math.min(sw, sh) * 0.07, st = Math.max(3, sh * 0.11);
  g.beginPath();
  for (let p = 0; p < sw; p += st) g.lineTo(x + p, y + (rnd() - 0.5) * j);
  for (let p = 0; p < sh; p += st) g.lineTo(x + sw + (rnd() - 0.5) * j, y + p);
  for (let p = sw; p > 0; p -= st) g.lineTo(x + p, y + sh + (rnd() - 0.5) * j);
  for (let p = sh; p > 0; p -= st) g.lineTo(x + (rnd() - 0.5) * j, y + p);
  g.closePath();
}
function drawPaper(st, w, h) {
  const vis = visible(st); if (!vis || !vis.length) return;
  const base = S.size / 100 * Math.min(h, w * 1.34) * 1.15, tick = Math.floor(st * 8);
  const first = lineFirst(vis.li);
  ctx.save(); ctx.textBaseline = 'middle';
  const items = vis.map((v, j) => {
    const i = first + j, rnd = mulberry32(i * 977 + 13), P = PAPERS[Math.floor(rnd() * PAPERS.length)];
    const fs = base * (0.85 + rnd() * 0.35), s = S.lower ? v.w.toLowerCase() : (P[3] ? v.w.toUpperCase() : v.w);
    const font = P[2].replace('{s}', fs.toFixed(1)); ctx.font = font;
    const tw = ctx.measureText(s).width, pad = fs * 0.28;
    return { i, s, P, fs, font, tw, wd: tw + pad * 2, sh: fs * 1.3, rot: (rnd() - 0.5) * 0.22, dy: (rnd() - 0.5) * fs * 0.25, age: v.age };
  });
  const sp = base * 0.12, [x0, boxW] = boxOf(vis.li, w * 0.88, w), rows = rowsOf(items, boxW, sp), lh = base * 1.45, totalH = rows.length * lh;
  const y0 = blockTop(vis.li, totalH, h), al = alignOf(vis.li);
  lastCap = { li: vis.li, x0, y0, boxW, totalH };
  rows.forEach((r, ri) => {
    let x = x0 + (boxW - r.wd) * al; const y = y0 + ri * lh + lh / 2;
    for (const it of r.items) {
      const jr = mulberry32(it.i * 31 + tick * 7 + 1), jx = (jr() - 0.5) * it.fs * 0.06, jy = (jr() - 0.5) * it.fs * 0.06, jrot = (jr() - 0.5) * 0.03;
      const pop = it.age < 0.125 ? 1.25 : 1; // stop-motion: big for one tick, then settled
      ctx.save(); ctx.translate(x + it.wd / 2 + jx, y + it.dy + jy); ctx.rotate(it.rot + jrot); ctx.scale(pop, pop);
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = it.fs * 0.18; ctx.shadowOffsetY = it.fs * 0.06;
      ctx.fillStyle = it.P[0]; tornPath(ctx, -it.wd / 2, -it.sh / 2, it.wd, it.sh, it.i * 53 + 7); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.font = it.font; ctx.fillStyle = it.P[1]; ctx.fillText(it.s, -it.tw / 2, it.fs * 0.04);
      ctx.restore();
      x += it.wd + sp;
    }
  });
  ctx.restore();
}

// text Christmas tree: the line stacked into a tree, one more letter on each row, star on top
function drawTree(st, w, h) {
  const L = lineNow(st); if (!L) return;
  const chars = [...L.items.map(it => it.s).join('')];
  if (!chars.length) return;
  const rows = []; for (let p = 0, r = 1; p < chars.length; p += r, r++) rows.push(chars.slice(p, p + r));
  const lastRow = rows[rows.length - 1]; while (rows.length > 1 && lastRow.length < rows.length) lastRow.push('•'); // fill the bottom row with baubles so it stays a triangle
  const n = rows.length, times = L.items.map(it => it.t).filter(t => t != null);
  const t0 = Math.min(...times), tEnd = Math.max(...times), D = Math.max(0.8, tEnd - t0 + 0.3), el = st - t0;
  const page = S.treeBg === 'page';
  ctx.save();
  if (page) {
    ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(60,90,140,.12)'; for (let y = h * 0.06; y < h; y += h * 0.045) ctx.fillRect(0, y, w, Math.max(1, h * 0.0015));
  } else { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, w, h); }
  const c = Math.min(w * 0.82 / n, h * 0.7 / (n + 2.2)) * clamp(S.size / 8, 0.5, 1), fs = c * 1.05;
  const treeH = (n + 2.2) * c, x0 = boxOf(L.li, n * c, w)[0], top = spotOf(L.li) === 'custom' ? blockTop(L.li, treeH, h) : (h - treeH) / 2, cx = x0 + n * c / 2;
  lastCap = { li: L.li, x0, y0: top, boxW: n * c, totalH: treeH };
  ctx.font = `700 ${fs}px "Archivo Narrow", "Arial Narrow", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const greens = page ? ['#1f7a3a', '#2d8f46'] : ['#5fd068', '#8ace00'], orn = page ? ['#c62828', '#b8860b'] : ['#ff4f4f', '#ffd400'];
  let k = 0;
  rows.forEach((r, ri) => {
    const at = D * ri / n; if (el < at) { k += r.length; return; }
    const a = clamp((el - at) / 0.12, 0, 1), sc = 1 + 0.3 * (1 - a), y = top + (ri + 1.2) * c + c / 2;
    r.forEach((ch, ci) => {
      const x = cx + (ci - (r.length - 1) / 2) * c;
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = a;
      ctx.fillStyle = ch === '•' || k % 4 === 3 ? orn[(k >> 2) % 2] : greens[k % 2];
      if (!page) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = fs * 0.25; }
      ctx.fillText(ch, 0, 0); ctx.restore(); k++;
    });
  });
  // star on top, trunk once the tree is done
  const tw = 1 + 0.07 * Math.sin(st * 6);
  ctx.save(); ctx.fillStyle = page ? '#e0a800' : '#ffd400'; if (!page) { ctx.shadowColor = '#ffd400'; ctx.shadowBlur = c * 0.5; }
  starPath(ctx, cx, top + c * 0.55, c * 0.55 * tw, 0); ctx.fill(); ctx.restore();
  if (el >= D) { ctx.fillStyle = page ? '#7a4a2a' : '#a8734a'; ctx.fillRect(cx - c * 0.45, top + (n + 1.2) * c, c * 0.9, c * 0.85); }
  ctx.restore();
}

// =====================================================================
// drawing one output frame
// A = current shot's picture, B = previous shot's picture during a crossfade
// =====================================================================
let frameNo = 0, ghostReset = true;
function drawSrc2D(el, cam, w, h, alpha) {
  const iw = el.videoWidth || el.width, ih = el.videoHeight || el.height; if (!iw) return;
  const sw = cam.s[0] * iw, sh = cam.s[1] * ih, sx = cam.c[0] * iw - sw / 2, sy = (1 - cam.c[1]) * ih - sh / 2;
  ctx.globalAlpha = alpha; ctx.drawImage(el, sx, sy, sw, sh, 0, 0, w, h); ctx.globalAlpha = 1;
}
function renderAt(t, A, B, mixB, full, bShot) {
  if (drawnFor && !inEx) { resetTrendState(); ghostReset = true; frozenFor = ''; drawnFor = ''; } // an example was drawn before this
  const w = full ? OW : prevW, h = full ? OH : prevH;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  lastCap = null;
  const L = LOOKS[S.look] || LOOKS.clean, T = S.trend;
  const capsNow = () => { if (S.capOff && S.door !== 'trend') return; if (S.style === 'wrapped') drawCard(t + S.songStart, w, h); else if (SUBS[S.style]) drawSub(t + S.songStart, w, h); else if (CAPDRAW[S.style]) CAPDRAW[S.style](t + S.songStart, w, h); else drawCaps(ctx, t + S.songStart, w, h); };
  const CAPDRAW = { wordflash: drawWordFlash, negative: drawNegative, typewriter: drawTypewriter, karaoke: drawKaraoke, hardedit: drawHardWords, paper: drawPaper, xmastree: drawTree, brat: drawBrat };
  const blank = () => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); capsNow(); };
  if (!ready() || !shots.length) { blank(); return; }
  const i = shotAt(t), sh = shots[i], local = t - sh.out;
  let srcA = null, srcB = null, ca = IDCAM, cb = null;
  if (sh.nest) { composeNest(t, w, h); srcA = nestC; }
  else {
    srcA = isPic(sh) ? (picOf(sh) || {}).c : A;
    if (srcA) ca = camera(sh, local, i, t, ...dimsOf(sh));
    lastMemeCam = isPic(sh) ? null : ca;
    if (srcA && !noXfade()) {
      if (B && mixB > 0) { const j = clamp(bShot ?? i - 1, 0, shots.length - 1), sp = shots[j]; srcB = B; cb = camera(sp, t - sp.out, j, t, ...dimsOf(sp)); }
      else if (i > 0 && isPic(shots[i - 1]) && local < XF / FPS) {
        const sp = shots[i - 1], pb = picOf(sp);
        if (pb) { srcB = pb.c; mixB = clamp(1 - (local * FPS + 1) / (XF + 1), 0, 1); cb = camera(sp, t - sp.out, i - 1, t, ...dimsOf(sp)); }
      }
    }
  }
  if (!srcA) { blank(); return; }
  if (GL) {
    GL.draw({ A: srcA, B: srcB, ca, cb, mixB: cb ? mixB : 0, w, h, L, str: S.strength, time: t, seed: (frameNo++ % 113) * 1.618, flick: 1 + L.flick * noise(999, t * 3.1), ghost: clamp(0.28 * S.mGhost, 0, 0.7), reset: ghostReset });
    ghostReset = false;
    ctx.drawImage(GL.canvas, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    drawSrc2D(srcA, ca, w, h, 1); if (cb) drawSrc2D(srcB, cb, w, h, mixB);
  }
  if (T === 'scrap') { scrapPage(i, w, h); scrapFlip(t, i, sh, w, h); }
  else if (T === 'window') windowPage(w, h);
  else if (T === 'dream') dreamFx(t, w, h);
  else if (T === 'months') monthLabel(t, i, sh, w, h);
  else if (T === 'switch') switchDip(t, w, h);
  memeFreeze(t, w, h); memeUnder(t, w, h);
  drawSparkles(t, w, h, L);
  if (S.look === 'vhs' && S.stamp) drawStamp(w, h);
  capsNow();
  drawTitle(t, w, h); memeOverlay(t, w, h);
  if (S.style === 'hardedit') hardFx(t, w, h);
  drawBar(t, w, h);
}

// =====================================================================
// preview player: plays the edit, switching between two video players at cuts
// =====================================================================
const P = { t: 0, playing: false, rate: 1, active: vA, idle: vB, cur: 0, nextReady: -1, fadeEl: null, fadeShot: 0, fadeEnd: 0, startT: 0, startWall: 0 };
let anc = { el: null, t: -1, p: 0 };
function smooth(el) {
  const ct = el.currentTime, now = performance.now();
  if (el.paused || anc.el !== el || ct !== anc.t) { anc = { el, t: ct, p: now }; return ct; }
  return Math.min(ct + 0.25, anc.t + (now - anc.p) / 1000 * (el.playbackRate || 1));
}
function songPlaying() { return aOK && !audio.paused && !audio.ended; }
function clockT() {
  if (!P.playing) return P.t;
  if (songPlaying()) return smooth(audio) - S.songStart;
  return P.startT + (performance.now() - P.startWall) / 1000 * P.rate;
}
function songNow() { return clockT() + S.songStart; }

// iPhones: without this the ring/silent switch mutes the song
function loudPlease() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} }
function ensureAC(quiet) {
  if (!quiet) loudPlease();
  try {
    if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; ac = new AC(); }
    if (ac.state !== 'running') ac.resume();
  } catch (e) { /* plain playback still works */ }
}
// The song and videos play by themselves: an iPhone's silent switch mutes whatever goes through the mixer. They are
// wired into it only when that is needed: to record the preview, or to turn the song down where audio.volume does nothing
let wired = false;
const FIXED_VOLUME = (() => { const a = document.createElement('audio'); a.volume = 0.5; return a.volume !== 0.5; })();
function wireSound() {
  ensureAC(); if (wired || !ac) return;
  wired = true; lastLevel = -1;
  try {
    const src = ac.createMediaElementSource(audio);
    gn = ac.createGain(); // turns the song on and off for the song on / off trend
    msd = ac.createMediaStreamDestination ? ac.createMediaStreamDestination() : null;
    dg = ac.createGain(); src.connect(gn); gn.connect(dg); dg.connect(ac.destination); if (msd) dg.connect(msd);
    for (const el of [vA, vB]) { try { const vs = ac.createMediaElementSource(el); vs.connect(ac.destination); if (msd) vs.connect(msd); } catch (e) {} }
  } catch (e) { /* plain playback still works */ }
}
// iPhones only let sound start from a tap. Some work starts it later, so it is woken on the tap itself
document.addEventListener('click', () => ensureAC(true), true);

// iPhones don't load a video's picture until it is played, so play it for a moment without sound
function loadFrames(v, url) {
  return new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error('slow video')), 15000);
    v.playsInline = true; v.preload = 'auto'; v.muted = true;
    v.onloadeddata = () => { clearTimeout(t); v.onloadeddata = null; v.pause(); v.muted = false; ok(v); };
    v.onerror = () => { clearTimeout(t); no(new Error('video')); };
    v.src = url; v.load(); v.play()?.catch(() => {});
  });
}
function setPlayBtn() {
  document.body.classList.toggle('playing', P.playing);
  $('play').querySelector('use').setAttribute('href', P.playing ? '#i-pause' : '#i-play'); $('play').setAttribute('aria-label', P.playing ? 'Pause' : 'Play');
}
function prepNext() {
  const j = P.cur + 1; if (!vOK || j >= shots.length || isPic(shots[j])) { P.nextReady = -1; return; }
  P.idle.pause(); P.idle.currentTime = shots[j].src; P.nextReady = j;
}
// song on / off
let gateOpen = null, gateNew = [], gateWas = null;
function mergeGate(g) {
  const a = g.filter(x => Array.isArray(x) && x[1] > x[0]).map(x => [x[0], x[1]]).sort((p, q) => p[0] - q[0]), out = [];
  for (const x of a) { if (out.length && x[0] <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], x[1]); else out.push(x); }
  return out;
}
function gateTapping() { return tapMode === 'gate' && tapI >= 0; }
function gateOn(t) {
  if (S.trend !== 'songgag') return true;
  if (gateTapping()) return (gateOpen != null && t >= gateOpen) || gateNew.some(([a, b]) => t >= a && t < b);
  return S.gate.some(([a, b]) => t >= a && t < b);
}
function setGate(t, force) {
  const on = gateOn(t); if (!force && on === gateWas) return; gateWas = on;
  if (gn && ac) { try { gn.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.012); audio.muted = false; return; } catch (e) {} }
  audio.muted = !on;
}
function gateReset() {
  gateWas = null; audio.muted = false;
  if (gn && ac) { try { gn.gain.cancelScheduledValues(ac.currentTime); gn.gain.setValueAtTime(1, ac.currentTime); } catch (e) {} }
}
async function play(from, rate = 1) {
  if (!ready() || !shots.length) { status('Add a video or photos first.'); return false; }
  ensureAC(); if (FIXED_VOLUME && S.sound === 'both') wireSound();
  let T = from ?? P.t;
  if (T >= dur - 0.05) T = 0;
  T = clamp(T, 0, Math.max(0, dur - 0.05));
  P.rate = rate;
  for (const el of [vA, vB, audio]) { el.playbackRate = rate; try { el.preservesPitch = S.trend !== 'slowmo'; } catch (e) {} }
  const i = shotAt(T), sh = shots[i], vid = vOK && !isPic(sh);
  P.active = vA; P.idle = vB; P.cur = i; P.fadeEl = null;
  if (vid) { vA.currentTime = srcTime(sh, T); vA.playbackRate = rate * spAt(sh, T); }
  prepNext();
  const songAt = T + S.songStart;
  const wantSong = useSong() && songAt < songDur - 0.05;
  setSongLevel(songLevel(T)); vA.muted = !useVid(); vB.muted = true;
  if (vid && useVid() && shots.length > 1) { vB.play()?.catch(() => {}); vB.pause(); } // iPhones: the next clip may only be heard if it was started by a tap too
  if (wantSong) audio.currentTime = Math.max(0, songAt);
  setGate(T, true);
  try { await Promise.all([vid ? vA.play() : Promise.resolve(), wantSong ? audio.play() : Promise.resolve()]); }
  catch (e) { vA.pause(); audio.pause(); setPlayBtn(); return false; }
  P.stopAt = null; P.playing = true; P.startT = T; P.startWall = performance.now(); P.t = T; lastFxT = T; setVidSound();
  ghostReset = true; setPlayBtn();
  requestAnimationFrame(tick);
  return true;
}
// play only a short part, then go back to where it was
async function peek(a, b, back) { const at = clamp(a, 0, Math.max(0, dur - 0.1)); if (P.playing) pause(); if (await play(at)) { P.stopAt = Math.min(b, dur - 0.06); P.backTo = clamp(back ?? at + 0.45, 0, dur); } }
function pause() {
  P.stopAt = null; hushMemes();
  vA.pause(); vB.pause(); audio.pause(); gateReset();
  const was = P.playing; P.playing = false; P.fadeEl = null; setPlayBtn(); setVidSound();
  if (was) seekOut(P.t);
}
function cutTo(i, t) {
  if (P.fadeEl) { P.fadeEl.pause(); P.fadeEl = null; }
  const sh = shots[i], prev = shots[P.cur], prevVid = vOK && prev && !isPic(prev);
  if (isPic(sh)) { // pictures need no player; let the old clip run on for the crossfade
    if (prevVid) { P.fadeEl = P.active; P.fadeShot = P.cur; P.fadeEnd = sh.out + XF / FPS; }
    P.cur = i; P.nextReady = -1; if (!P.fadeEl) prepNext(); return;
  }
  const next = P.idle, want = srcTime(sh, t);
  if (P.nextReady !== i || Math.abs(next.currentTime - want) > 0.3) next.currentTime = want;
  next.playbackRate = P.rate * spAt(sh, t); next.play().catch(() => {});
  if (prevVid) { P.fadeEl = P.active; P.fadeShot = P.cur; P.fadeEnd = sh.out + XF / FPS; } else P.active.pause();
  P.idle = P.active; P.active = next; P.cur = i; P.nextReady = -1;
  setVidSound();
}
function tick() {
  if (!P.playing) return;
  const t = clockT(); P.t = t;
  if (P.stopAt != null && t >= P.stopAt) { const b = P.backTo; pause(); seekOut(b); return; }
  if (t >= dur - 0.03) {
    const tapping = tapI >= 0 && !tapArmed;
    pause(); seekOut(Math.max(0, dur - 0.02));
    if (onEnd) { const f = onEnd; onEnd = null; f(); }
    if (tapping) { if (tapMode !== 'gate') status('The video ended. The rest keeps its old times.'); stopTap(); }
    return;
  }
  const i = shotAt(t);
  if (i !== P.cur) cutTo(i, t);
  if (P.fadeEl && t >= P.fadeEnd) { P.fadeEl.pause(); P.fadeEl = null; prepNext(); }
  const sh = shots[P.cur];
  if (vOK && !isPic(sh)) {
    const want = srcTime(sh, t);
    if (sh.cu) { // follow the speed curve, and catch up softly when the video runs behind
      const v = spAt(sh, t), q = P.rate * clamp(v + clamp((want - P.active.currentTime) * 2.5, -0.5 * v, 0.8), 0.07, 4); if (Math.abs(q - P.active.playbackRate) > 0.05 * q) P.active.playbackRate = q;
    }
    if (!P.active.seeking && Math.abs(P.active.currentTime - want) > (sh.cu ? 0.4 : 0.25)) P.active.currentTime = want;
    if (P.active.paused && !P.active.ended) P.active.play().catch(() => {});
  }
  setGate(t);
  playMemes(lastFxT, t); lastFxT = t; setSongLevel(songLevel(t));
  const mixB = P.fadeEl ? clamp((P.fadeEnd - t) / (XF / FPS), 0, 1) : 0;
  renderAt(t, P.active, P.fadeEl, mixB, false, P.fadeShot);
  drawTL(t); showTime(t); markLine(t); if (S.recipe === 'slowmo') drawCurve();
  requestAnimationFrame(tick);
}
function seekOut(t) {
  P.t = clamp(t || 0, 0, Math.max(0, dur - 0.01));
  if (!ready() || !shots.length) { renderStill(); return; }
  const i = shotAt(P.t), sh = shots[i]; P.cur = i; P.active = vA; P.idle = vB; P.fadeEl = null;
  if (vOK && !isPic(sh)) { const want = srcTime(sh, P.t); if (Math.abs(vA.currentTime - want) > 0.005) vA.currentTime = want; }
  renderStill();
}
function renderStill() {
  if (P.playing) return; // the next frame shows the change anyway
  ghostReset = true;
  renderAt(P.t, vOK ? vA : null, null, 0, false);
  showTime(P.t); drawTL(P.t); markLine(P.t); if (S.recipe === 'slowmo') drawCurve();
}
vA.addEventListener('seeked', () => { if (!P.playing && !exporting) renderStill(); });
vA.addEventListener('loadeddata', () => { if (!P.playing && !exporting) renderStill(); });
let scrubbing = false;
function showTime(t) { const s = `${fmt(Math.floor(t), 0)} / ${fmt(Math.round(dur), 0)}`; if ($('time').textContent !== s) $('time').textContent = s; if (!scrubbing) $('scrub').value = t; document.body.classList.toggle('at0', t < 0.06); }
$('scrub').addEventListener('input', e => { scrubbing = true; if (P.playing) pause(); seekOut(+e.target.value); });
$('scrub').addEventListener('change', () => { scrubbing = false; });

// =====================================================================
// song: decode once, find where sounds start (for snapping, beats, sparkles)
// =====================================================================
async function decodeSong() {
  const AC = window.AudioContext || window.webkitAudioContext;
  const dc = new AC();
  const buf = await songFile.arrayBuffer();
  const ab = await new Promise((res, rej) => { const p = dc.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
  dc.close?.();
  return ab;
}
async function analyse() {
  env = ons = beatEnv = null; drawTL();
  try {
    const ab = await decodeSong();
    const sr = ab.sampleRate, n = ab.length;
    const a = ab.getChannelData(0), b = ab.numberOfChannels > 1 ? ab.getChannelData(1) : a;
    const hp = Math.round(sr * HOP), m = Math.floor(n / hp);
    const e = new Float32Array(m), fl = new Float32Array(m);
    let prev = 0, emax = 1e-9;
    for (let j = 0; j < m; j++) {
      let se = 0, sd = 0; const s0 = j * hp;
      for (let k = s0; k < s0 + hp; k++) { const x = (a[k] + b[k]) * 0.5, d = x - prev; se += x * x; sd += d * d; prev = x; }
      e[j] = Math.sqrt(se / hp); if (e[j] > emax) emax = e[j];
      fl[j] = Math.log(1 + 2000 * sd / hp);
    }
    // o: sharp changes (syllables, hats) for snapping taps; k: loudness jumps (kick, bass) for the beat
    const o = new Float32Array(m), kk = new Float32Array(m);
    for (let j = 1; j < m; j++) { o[j] = Math.max(0, fl[j] - fl[j - 1]); kk[j] = Math.max(0, Math.log(1e-4 + e[j]) - Math.log(1e-4 + e[j - 1])); }
    const norm = arr => { const s = Array.from(arr).filter(v => v > 0).sort((x, y) => x - y); const ref = s.length ? s[Math.floor(s.length * 0.98)] : 1; for (let j = 0; j < m; j++) arr[j] = Math.min(1, arr[j] / (ref || 1)); };
    norm(o); norm(kk);
    const be = new Float32Array(m); for (let j = 0; j < m; j++) be[j] = 0.7 * kk[j] + 0.3 * o[j];
    for (let j = 0; j < m; j++) e[j] /= emax;
    env = e; ons = o; beatEnv = be;
  } catch (err) { env = ons = beatEnv = null; }
  if (usePhotos() || S.trend === 'nest' || S.trend === 'switch') { rebuildTimeline(); if (!P.playing) seekOut(P.t); sync(); }
  buildSparks(); drawTL();
}
function snap(t) {
  if (!ons || !S.snap) return t;
  const c = Math.round(t / HOP), r = Math.round(0.07 / HOP);
  let best = -1, bi = -1;
  for (let i = c - r; i <= c + r; i++) {
    if (i < 1 || i >= ons.length) continue;
    const v = ons[i] * (1 - 0.35 * Math.abs(i - c) / r);
    if (v > best) { best = v; bi = i; }
  }
  return best > 0.2 ? bi * HOP : t;
}
// the beat: strongest repeating gap between sounds (0.3–1.0 s), then where the beats fall
function beatGrid(t0, t1) {
  const ons = beatEnv; if (!ons) return null;
  const a = Math.max(1, Math.floor(t0 / HOP)), b = Math.min(ons.length - 1, Math.ceil(t1 / HOP));
  if (b - a < 200) return null;
  let bestL = 50, best = -1;
  for (let L = 30; L <= 100; L++) { let s = 0; for (let i = a; i + L < b; i++) s += ons[i] * ons[i + L]; s /= (b - a - L); if (s > best) { best = s; bestL = L; } }
  let bestP = 0, bp = -1;
  for (let p = 0; p < bestL; p++) { let s = 0; for (let i = a + p; i < b; i += bestL) s += ons[i]; if (s > bp) { bp = s; bestP = p; } }
  const beats = []; for (let i = a + bestP; i < b; i += bestL) beats.push(i * HOP);
  return { period: bestL * HOP, beats };
}

// =====================================================================
// auto-cut: plan cut lengths on the beat, then pick good moments
// =====================================================================
function planCuts(L, rnd) {
  const grid = aOK ? beatGrid(S.songStart, S.songStart + L + 1) : null;
  let P0 = 0.5, beats = [];
  if (grid && grid.beats.length > 3) { P0 = grid.period; beats = grid.beats.map(b => b - S.songStart).filter(b => b > 0.05 && b < L - 0.2); }
  else for (let b = P0; b < L - 0.2; b += P0) beats.push(b);
  let unit = 1; while (P0 * unit < 0.33) unit *= 2;
  const W = { calm: [[4, .5], [6, .2], [8, .3]], normal: [[1, .12], [2, .45], [3, .1], [4, .33]], fast: [[1, .5], [2, .42], [3, .08]] }[S.pace] || [[2, 1]];
  const pick = () => { let r = rnd(), acc = 0; for (const [k, w] of W) { acc += w; if (r <= acc) return k; } return W[W.length - 1][0]; };
  const cuts = [0]; let bi = -1;
  for (;;) {
    bi += pick() * unit; if (bi >= beats.length) break;
    const b = beats[bi]; if (L - b < 0.35) break;
    if (b - cuts[cuts.length - 1] < 0.3) continue;
    cuts.push(b);
  }
  cuts.push(L);
  const durs = []; for (let i = 0; i < cuts.length - 1; i++) durs.push(cuts[i + 1] - cuts[i]);
  return durs;
}
function seekEl(el, t) {
  return new Promise(res => {
    let done = false; const fin = () => { if (done) return; done = true; el.removeEventListener('seeked', fin); res(); };
    el.addEventListener('seeked', fin); el.currentTime = t; setTimeout(fin, 2500);
  });
}
const scoreCache = new Map();
async function sampleScores(onProg) {
  if (scoreCache.has(srcKey)) return scoreCache.get(srcKey);
  const N = Math.round(clamp(srcDur / 0.4, 10, 150));
  const c = document.createElement('canvas'); c.width = 64; c.height = 48;
  const g = c.getContext('2d', { willReadFrequently: true });
  const out = []; let prev = null;
  vB.pause();
  for (let k = 0; k < N; k++) {
    const t = (k + 0.5) * srcDur / N;
    await seekEl(vB, t);
    g.drawImage(vB, 0, 0, 64, 48);
    const d = g.getImageData(0, 0, 64, 48).data, gray = new Float32Array(64 * 48);
    let br = 0; for (let i = 0; i < gray.length; i++) { const v = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; gray[i] = v; br += v; }
    br /= gray.length;
    let sh = 0; for (let y = 1; y < 47; y++) for (let x = 1; x < 63; x++) { const i = y * 64 + x; sh += Math.abs(4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - 64] - gray[i + 64]); }
    sh /= 62 * 46;
    let mo = 0; if (prev) { for (let i = 0; i < gray.length; i++) mo += Math.abs(gray[i] - prev[i]); mo /= gray.length; }
    prev = gray; out.push({ t, sh, br, mo }); onProg?.((k + 1) / N);
  }
  const ms = Math.max(...out.map(o => o.sh)) || 1, mm = Math.max(...out.map(o => o.mo)) || 1;
  for (const o of out) { o.s = 0.75 * o.sh / ms + 0.25 * Math.min(1, o.mo / mm); if (o.br < 18 || o.br > 240) o.s *= 0.3; }
  scoreCache.set(srcKey, out);
  return out;
}
function pickShots(durs, scores, rnd, inOrder) {
  const order = scores.slice().sort((a, b) => b.s - a.s);
  const used = [], starts = new Array(durs.length);
  const idx = durs.map((d, i) => i).sort((a, b) => durs[b] - durs[a]);
  for (const i of idx) {
    const need = durs[i] + (XF + 2) / FPS;
    let chosen = null;
    for (const o of order) {
      const st = clamp(o.t - need * 0.35, 0, Math.max(0, srcDur - need)), en = st + need;
      if (used.every(([a, b]) => en + 0.25 <= a || st >= b + 0.25)) { chosen = st; break; }
    }
    if (chosen == null) chosen = rnd() * Math.max(0, srcDur - need);
    used.push([chosen, chosen + need]); starts[i] = chosen;
  }
  if (inOrder) starts.sort((a, b) => a - b); // month by month: keep the video's own order
  let out = 0;
  return durs.map((d, i) => {
    const zr = rnd(), z = zr < .35 ? 1 : zr < .75 ? 1.2 : 1.42;
    const sh = { src: +starts[i].toFixed(3), dur: +d.toFixed(3), out: +out.toFixed(3), z, cx: .5, cy: z > 1 ? .44 : .5, push: rnd() < .5 ? 1 : -1 };
    out += d; return sh;
  });
}
async function grayAt(el, t, g) {
  await seekEl(el, t); g.drawImage(el, 0, 0, 64, 48);
  const d = g.getImageData(0, 0, 64, 48).data, out = new Float32Array(64 * 48);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  return out;
}
function grayDist(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }
async function grabStills() {
  while (cutting) await sleep(100);
  if (!vOK || stillsKey === srcKey) return;
  cutting = true;
  try {
    const sc = await sampleScores(f => prog('Picking the best moments…', f));
    const n = 8, gap = srcDur / (n * 1.6), pick = [];
    for (const o of sc.slice().sort((a, b) => b.s - a.s)) { if (pick.every(x => Math.abs(x - o.t) >= gap)) pick.push(o.t); if (pick.length >= n) break; }
    pick.sort((a, b) => a - b);
    const k = Math.min(1, 1280 / Math.max(srcW, srcH)), out = [];
    vB.pause();
    for (const t of pick) {
      await seekEl(vB, t);
      const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(srcW * k)); c.height = Math.max(2, Math.round(srcH * k));
      c.getContext('2d').drawImage(vB, 0, 0, c.width, c.height); out.push({ c, w: c.width, h: c.height });
    }
    stills = out; stillsKey = srcKey;
  } catch (e) { stills = []; }
  finally { cutting = false; prog(null); }
}
async function autoAfter() {
  while (cutting) await sleep(100);
  if (!vOK) return;
  cutting = true;
  try {
    // the biggest jump between two moments is usually where the "after" part was joined on
    const sc = await sampleScores(f => prog('Finding your “after” part…', f));
    let best = -1, bi = Math.floor(sc.length / 2);
    for (let k = 1; k < sc.length; k++) if (sc[k].t > srcDur * 0.12 && sc[k].t < srcDur * 0.92 && sc[k].mo > best) { best = sc[k].mo; bi = k; }
    let lo = sc[bi - 1].t, hi = sc[bi].t;
    const c = document.createElement('canvas'); c.width = 64; c.height = 48;
    const g = c.getContext('2d', { willReadFrequently: true });
    const ga = await grayAt(vB, lo, g), gb = await grayAt(vB, hi, g);
    for (let it = 0; it < 6; it++) { const mid = (lo + hi) / 2, gm = await grayAt(vB, mid, g); if (grayDist(gm, ga) < grayDist(gm, gb)) lo = mid; else hi = mid; }
    S.afterAt = Math.round(Math.min(srcDur - 0.5, hi + 0.04) * 100) / 100; persist();
  } catch (e) { if (S.afterAt == null) S.afterAt = Math.round(srcDur * 50) / 100; }
  finally { cutting = false; prog(null); }
}
async function autoCut(newSeed) {
  if (cutting || !vOK) return;
  cutting = true; if (P.playing) pause();
  if (newSeed) S.seed = 1 + Math.floor(Math.random() * 1e6);
  const rnd = mulberry32(S.seed);
  try {
    const slow = S.trend === 'slowmo', L = Math.min(S.cutLen, aOK ? Math.max(3, songDur - S.songStart) : 600, Math.max(3, srcDur * (slow ? 1.15 : 1.5))), months = S.trend === 'months';
    let durs;
    if (months) { const c = beatCuts(12, L / 12); c[12] = Math.max(c[11] + 0.3, L); durs = []; for (let k = 0; k < 12; k++) durs.push(c[k + 1] - c[k]); }
    else durs = slow ? slowPlan(L) : planCuts(L, rnd);
    const scores = await sampleScores(f => prog('Picking the best moments…', f));
    S.shots = slow ? pickSlow(durs, scores) : pickShots(durs, scores, rnd, months); S.shotsKey = shotsKeyNow();
    rebuildTimeline(); persist(); geom(); seekOut(0); sync();
  } catch (e) { status('Couldn\'t cut this video. Try another one.'); }
  finally { cutting = false; prog(null); }
}
