
// =====================================================================
// meme sounds: all made here out of tones and noise, nothing is copied
// =====================================================================
const SNDS = { pop: 'Pop', ding: 'Ding', boom: 'Boom', whoosh: 'Whoosh', boing: 'Boing', tada: 'Ta-da', drum: 'Ba dum tss', womp: 'Womp womp', wrong: 'Wrong', cash: 'Ka-ching', scratch: 'Record scratch', cricket: 'Crickets', tense: 'Suspense', epic: 'Epic', harp: 'Harp', sad: 'Sad bells' };
const SND_LEN = { pop: 0.18, ding: 1.3, boom: 0.9, whoosh: 0.55, boing: 0.9, tada: 1.5, drum: 1.5, womp: 2.0, wrong: 0.75, cash: 1.0, scratch: 0.6, cricket: 1.9, tense: 1.9, epic: 1.9, harp: 1.7, sad: 2.2 };
const sndCache = new Map();
function sndBuffer(name, sr) {
  const key = `${name}@${sr}`, had = sndCache.get(key); if (had) return had;
  const len = SND_LEN[name]; if (!len) return null;
  const n = Math.round(sr * len), v = new Float32Array(n), rnd = mulberry32(9), TAU = Math.PI * 2, ex = (t, k) => Math.exp(-t * k);
  const saw = p => { const x = p / TAU % 1; return 2 * x - 1; }, tri = p => Math.asin(Math.sin(p)) * 0.6366, sq = p => Math.tanh(Math.sin(p) * 4);
  const tone = (t0, d, f, a, shape = Math.sin) => {
    let ph = 0; const i0 = Math.round(t0 * sr), m = Math.min(n - i0, Math.round(d * sr));
    for (let i = 0; i < m; i++) { const t = i / sr; ph += TAU * (typeof f === 'function' ? f(t) : f) / sr; v[i0 + i] += shape(ph) * a(t); }
  };
  const hiss = (t0, d, a, cut, high) => { // noise through a simple filter; cut = how fast it follows (0 dull … 1 bright)
    let y = 0; const i0 = Math.round(t0 * sr), m = Math.min(n - i0, Math.round(d * sr));
    for (let i = 0; i < m; i++) { const t = i / sr, x = rnd() * 2 - 1; y += (typeof cut === 'function' ? cut(t) : cut) * (x - y); v[i0 + i] += (high ? x - y : y) * a(t); }
  };
  const bell = (t0, f, amp, k) => { for (const [m, g, q] of [[1, 1, 1], [2, 0.35, 1.7], [2.76, 0.22, 2.4], [5.4, 0.08, 4]]) tone(t0, len - t0, f * m, t => amp * g * ex(t, k * q) * Math.min(1, t * 500)); };
  const brass = (t0, d, f, amp) => { for (const [m, g] of [[1, 1], [2, 0.6], [3, 0.42], [4, 0.24], [5, 0.12]]) tone(t0, d, typeof f === 'function' ? t => f(t) * m : f * m, t => amp * g * Math.min(1, t / 0.025) * Math.min(1, (d - t) / 0.06)); };
  if (name === 'pop') tone(0, 0.15, t => 380 + 5200 * t, t => ex(t, 22) * Math.min(1, t * 600));
  else if (name === 'ding') { bell(0, 1318.5, 0.6, 3.4); bell(0.09, 1975.5, 0.55, 3.2); }
  else if (name === 'boom') { tone(0, len, t => 38 + 95 * ex(t, 9), t => 1.6 * ex(t, 3.2) * Math.min(1, t * 400)); hiss(0, 0.1, t => 0.8 * ex(t, 60), 1); for (let i = 0; i < n; i++) v[i] = Math.tanh(v[i]); }
  else if (name === 'whoosh') hiss(0, len, t => 2.4 * Math.pow(Math.sin(Math.PI * t / len), 2), t => 0.03 + 0.4 * Math.pow(Math.sin(Math.PI * t / len), 3));
  else if (name === 'boing') tone(0, len, t => 150 + 190 * t + 95 * Math.sin(TAU * 13 * t) * ex(t, 2.6), t => ex(t, 3.6) * Math.min(1, t * 200), tri);
  else if (name === 'tada') { for (const f of [523.25, 659.25, 784]) { brass(0, 0.13, f, 0.22); brass(0.19, 1.2, f, 0.2); } brass(0.19, 1.2, 1046.5, 0.18); for (let i = 0; i < n; i++) v[i] *= ex(Math.max(0, i / sr - 0.3), 2.2); }
  else if (name === 'drum') {
    for (const [t0, f] of [[0, 190], [0.17, 130]]) { tone(t0, 0.3, t => f * (0.75 + 0.7 * ex(t, 22)), t => ex(t, 13)); hiss(t0, 0.05, t => 0.6 * ex(t, 60), 1); }
    hiss(0.44, 1.05, t => 0.9 * ex(t, 4.6), 0.35, true); tone(0.44, 0.2, 180, t => 0.5 * ex(t, 24));
  } else if (name === 'womp') { [[0, 0.32, 311.1], [0.36, 0.32, 293.7], [0.72, 0.32, 277.2]].forEach(([t0, d, f]) => brass(t0, d, t => f * (1 - 0.03 * t / d), 0.3)); brass(1.08, 0.9, t => 261.6 * (1 - 0.09 * t) * (1 + 0.022 * Math.sin(TAU * 6 * t)), 0.32); }
  else if (name === 'wrong') for (const [t0, d] of [[0, 0.22], [0.28, 0.44]]) { tone(t0, d, 148, t => 0.4 * Math.min(1, (d - t) / 0.02), sq); tone(t0, d, 157, t => 0.4 * Math.min(1, (d - t) / 0.02), sq); }
  else if (name === 'cash') { hiss(0, 0.05, t => ex(t, 60), 1); hiss(0.07, 0.04, t => 0.7 * ex(t, 80), 1); bell(0.1, 1568, 0.5, 4.5); bell(0.17, 2093, 0.55, 4); }
  else if (name === 'scratch') { const f = t => 300 + 1500 * Math.abs(Math.sin(TAU * (t < 0.2 ? t * 2.2 : 0.44 + (t - 0.2) * 3.4))); tone(0, 0.56, f, t => 0.35 * Math.min(1, (0.56 - t) / 0.08), saw); hiss(0, 0.56, t => 1.2 * Math.min(1, (0.56 - t) / 0.08), t => 0.08 + 0.5 * f(t) / 1800); }
  else if (name === 'cricket') for (const t0 of [0.05, 0.75, 1.4]) for (let k = 0; k < 3; k++) tone(t0 + k * 0.115, 0.085, 4400, t => 0.5 * Math.sin(Math.PI * t / 0.085) * (0.5 + 0.5 * Math.sin(TAU * 62 * t)));
  else if (name === 'tense') { for (const f of [55, 55.6, 82.4, 110.7]) tone(0, len, t => f * (1 + 0.05 * t), t => 0.4 * Math.pow(t / len, 1.4) * Math.min(1, (len - t) / 0.05), saw); let y = 0; for (let i = 0; i < n; i++) { y += (0.03 + 0.09 * i / n) * (v[i] - y); v[i] = y; } tone(0, len, t => 1240 + 60 * t, t => 0.06 * Math.pow(t / len, 2) * Math.min(1, (len - t) / 0.05)); }
  else if (name === 'epic') { for (const [t0, d] of [[0, 0.75], [0.8, 1.1]]) { for (const f of [73.4, 110, 146.8, 220]) brass(t0, d, f, 0.2); tone(t0, 0.5, t => 45 + 80 * ex(t, 12), t => 0.9 * ex(t, 7)); } for (let i = 0; i < n; i++) v[i] = Math.tanh(v[i] * 1.3); }
  else if (name === 'harp') [523.25, 587.3, 659.25, 784, 880, 1046.5, 1174.7, 1318.5, 1568].forEach((f, i) => bell(i * 0.075, f, 0.3, 3));
  else if (name === 'sad') [[0, 880], [0.42, 659.25], [0.84, 698.5], [1.26, 523.25]].forEach(([t0, f]) => { bell(t0, f, 0.45, 2.2); bell(t0, f / 2, 0.3, 1.8); });
  let pk = 1e-6; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(v[i]));
  const k = 0.8 / pk, R = Math.round(sr * 0.012); for (let i = 0; i < n; i++) v[i] *= k * Math.min(1, (n - i) / R);
  const b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: sr }); b.getChannelData(0).set(v);
  sndCache.set(key, b); return b;
}
// a meme's sound: one of these, or one that you added ("my:…")
function memeSound(name, sr) { return !name ? null : name.startsWith('my:') ? mySound(name.slice(3)) : sndBuffer(name, sr); }
const SND_GAIN = { pop: 0.35, boom: 0.6, wrong: 0.4, cricket: 0.4, tense: 0.6 };
function startSound(cx, name, out, at, extra) { // plays into "out", from the given time
  const b = memeSound(name, cx.sampleRate); if (!b) return null;
  const s = cx.createBufferSource(), g = cx.createGain(); g.gain.value = SND_GAIN[name] ?? 0.55; s.buffer = b; s.connect(g); g.connect(out); if (extra) g.connect(extra); s.start(at); return s;
}
let testSnd = null;
function tryOut(name) { ensureAC(); try { testSnd?.stop(); } catch (e) {} testSnd = null; if (ac && name) try { testSnd = startSound(ac, name, ac.destination, 0); } catch (e) {} }
