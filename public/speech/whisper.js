// Speech to words, with a start and end time for every word.
// Runs OpenAI's Whisper speech model ("small", or "base" on a phone with little memory) on this device through ONNX Runtime Web. Nothing is uploaded.
// Follows the reference method in github.com/openai/whisper (MIT): log-mel sound picture -> text with
// timestamps -> word times from the model's attention.

const SR = 16000, N_FFT = 400, HOP = 160, MELS = 80, FRAMES = 3000;
const EOT = 50257, SOT = 50258, LANG0 = 50259, NLANG = 99, TRANSCRIBE = 50359, NOSPEECH = 50362, NO_TS = 50363, TS0 = 50364;
const HDIM = 64, PREV = 50361, MAX_NEW = 200;
// the two sizes. timers = how many of its listeners follow the word times. many = it can read several text pieces at once
const SIZES = {
  small: { layers: 12, heads: 12, dim: 768, timers: 10, scale: 0.0024797029327601194, zero: 128, many: true },
  base: { layers: 6, heads: 8, dim: 512, timers: 8, scale: 0.002391620771959424, zero: 127, many: false }
};
let LAYERS, HEADS, DIM, TIMERS, SCALE, ZERO, MANY;
function use(size) { const c = SIZES[size]; LAYERS = c.layers; HEADS = c.heads; DIM = c.dim; TIMERS = c.timers; SCALE = c.scale; ZERO = c.zero; MANY = c.many; }
// for Hindi and Hinglish: a sentence in Hinglish that it "just heard". It then goes on in the same way, in English letters
const NUDGE = [4064, 282, 281, 71, 2478, 289, 11, 257, 1805, 2135, 257, 569, 4093, 7362, 6908, 1106, 266, 6315, 3859, 10777, 350, 3016, 2137, 64, 13, 376, 4579, 675, 12913, 325, 463, 2394, 257, 4427, 11, 5560, 3565, 261, 21436, 264, 19145, 1484, 716, 7168, 836, 4773, 473, 259, 6315, 13, 2623, 347, 1484, 290, 5854, 40079, 9049, 68, 13];
export const LANGS = 'en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt haw ln ha ba jw su'.split(' ');
// symbols and sound notes the model shouldn't write in captions (OpenAI's own list)
const SUPPRESS = [1, 2, 7, 8, 9, 10, 14, 25, 26, 27, 28, 29, 31, 58, 59, 60, 61, 62, 63, 90, 91, 92, 93, 359, 503, 522, 542, 873, 893, 902, 918, 922, 931, 1350, 1853, 1982, 2460, 2627, 3246, 3253, 3268, 3536, 3846, 3961, 4183, 4667, 6585, 6647, 7273, 9061, 9383, 10428, 10929, 11938, 12033, 12331, 12562, 13793, 14157, 14635, 15265, 15618, 16553, 16604, 18362, 18956, 20075, 21675, 22520, 26130, 26161, 26435, 28279, 29464, 31650, 32302, 32470, 36865, 42863, 47425, 49870, 50254, 50258, 50358, 50359, 50360, 50361, 50362];

// ---------------------------------------------------------------------
// sound -> log-mel picture (80 bands, 100 columns a second)
// ---------------------------------------------------------------------
function makeFFT(N) {
  const cos = new Float64Array(N), sin = new Float64Array(N);
  for (let i = 0; i < N; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
  const rec = (ir, ii, io, st, or, oi, oo, n) => {
    if (n & 1) {
      const step = N / n;
      for (let k = 0; k < n; k++) {
        let sr = 0, si = 0;
        for (let j = 0, a = 0; j < n; j++) { const c = cos[a * step], s = sin[a * step], xr = ir[io + j * st], xi = ii[io + j * st]; sr += xr * c + xi * s; si += xi * c - xr * s; a += k; if (a >= n) a -= n; }
        or[oo + k] = sr; oi[oo + k] = si;
      }
      return;
    }
    const h = n >> 1, step = N / n;
    rec(ir, ii, io, st * 2, or, oi, oo, h); rec(ir, ii, io + st, st * 2, or, oi, oo + h, h);
    for (let k = 0; k < h; k++) {
      const c = cos[k * step], s = sin[k * step], r = or[oo + h + k], i = oi[oo + h + k], tr = r * c + i * s, ti = i * c - r * s, ar = or[oo + k], ai = oi[oo + k];
      or[oo + k] = ar + tr; oi[oo + k] = ai + ti; or[oo + h + k] = ar - tr; oi[oo + h + k] = ai - ti;
    }
  };
  return (ir, ii, or, oi) => rec(ir, ii, 0, 1, or, oi, 0, N);
}
export function melFilters() { // the "slaney" mel scale used to train Whisper
  const toMel = f => f < 1000 ? f / (200 / 3) : 15 + Math.log(f / 1000) / (Math.log(6.4) / 27);
  const toHz = m => m < 15 ? m * (200 / 3) : 1000 * Math.exp((m - 15) * (Math.log(6.4) / 27));
  const top = toMel(SR / 2), pts = Array.from({ length: MELS + 2 }, (_, i) => toHz(top * i / (MELS + 1)));
  const out = [];
  for (let m = 0; m < MELS; m++) {
    const a = pts[m], b = pts[m + 1], c = pts[m + 2], norm = 2 / (c - a), w = []; let first = -1;
    for (let k = 0; k <= N_FFT / 2; k++) {
      const f = k * SR / N_FFT, v = Math.max(0, Math.min((f - a) / (b - a), (c - f) / (c - b))) * norm;
      if (v > 0) { if (first < 0) first = k; w.push(v); }
    }
    out.push({ first: Math.max(0, first), w: Float64Array.from(w) });
  }
  return out;
}
export function logMel(pcm) { // returns { data: Float32Array(80 * n), n }, padded with 30 s of silence
  const n = Math.floor(pcm.length / HOP) + FRAMES, half = N_FFT / 2, K = half + 1;
  const fft = makeFFT(N_FFT), filt = melFilters(), win = new Float64Array(N_FFT);
  for (let i = 0; i < N_FFT; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N_FFT);
  const L = pcm.length, at = i => { if (i < 0) i = -i; return i < L ? pcm[i] : 0; };
  const re = new Float64Array(N_FFT), im = new Float64Array(N_FFT), or = new Float64Array(N_FFT), oi = new Float64Array(N_FFT);
  const pa = new Float64Array(K), pb = new Float64Array(K), out = new Float32Array(MELS * n);
  let max = -Infinity;
  const live = Math.min(n, Math.ceil((L + half) / HOP) + 1);
  const put = (p, f) => { for (let m = 0; m < MELS; m++) { const { first, w } = filt[m]; let s = 0; for (let k = 0; k < w.length; k++) s += w[k] * p[first + k]; const v = Math.log10(Math.max(1e-10, s)); out[m * n + f] = v; if (v > max) max = v; } };
  out.fill(-10);
  for (let f = 0; f < live; f += 2) { // two real frames in one complex FFT
    const s0 = f * HOP - half, s1 = s0 + HOP;
    for (let i = 0; i < N_FFT; i++) { re[i] = at(s0 + i) * win[i]; im[i] = at(s1 + i) * win[i]; }
    fft(re, im, or, oi);
    for (let k = 0; k < K; k++) {
      const j = (N_FFT - k) % N_FFT, ar = (or[k] + or[j]) / 2, ai = (oi[k] - oi[j]) / 2, br = (oi[k] + oi[j]) / 2, bi = (or[j] - or[k]) / 2;
      pa[k] = ar * ar + ai * ai; pb[k] = br * br + bi * bi;
    }
    put(pa, f); if (f + 1 < n) put(pb, f + 1);
  }
  if (max === -Infinity) max = -10;
  for (let i = 0; i < out.length; i++) out[i] = (Math.max(out[i], max - 8) + 4) / 4;
  return { data: out, n };
}

// loudness every 10 ms, and a level that separates voice from the quiet parts
export function loudness(pcm) {
  const h = SR / 100, n = Math.floor(pcm.length / h), e = new Float32Array(n);
  for (let j = 0; j < n; j++) { let s = 0; for (let i = j * h; i < (j + 1) * h; i++) s += pcm[i] * pcm[i]; e[j] = Math.sqrt(s / h); }
  const sorted = Float32Array.from(e).sort(), q = p => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0;
  const lo = q(0.1), hi = q(0.95);
  return { e, thr: Math.max(0.0015, Math.min(lo * 3, lo + (hi - lo) * 0.12)), hi };
}

// ---------------------------------------------------------------------
// the model
// ---------------------------------------------------------------------
// the table of all text pieces: 51,865 rows of 768 (or 512) small numbers. The model needs one row of it to read a piece, and all of
// it to score which piece comes next. The scoring runs in a tiny program of its own (head.wat), because the general engine
// sorts the whole table again for every word.
const HEAD = 'AGFzbQEAAAABCgFgBn9/f39/fQADAgEABQMBAAEHDwIDbWVtAgAFc2NvcmUAAAr3AQH0AQICfwR7A0D9DAAAAAAAAAAAAAAAAAAAAAAhCP0MAAAAAAAAAAAAAAAAAAAAACEJIAEhByABQYAMaiEGA0AgAP0ABAAhCiAA/QAEECELIAggCv2JASAH/QAEAP26Af2uASEIIAkgCv2KASAH/QAEEP26Af2uASEJIAggC/2JASAH/QAEIP26Af2uASEIIAkgC/2KASAH/QAEMP26Af2uASEJIABBIGohACAHQcAAaiIHIAZJDQALIAggCf2uASEIIAIgBSAI/RsAIAj9GwFqIAj9GwIgCP0bA2pqIARrspQ4AgAgAkEEaiECIANBAWsiAw0ACws=';
class Table {
  constructor(bytes, scale, zero) {
    const bin = atob(HEAD), code = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) code[i] = bin.charCodeAt(i); if (DIM === 512) { const k = code.findIndex((x, i) => x === 0x41 && code[i + 1] === 0x80 && code[i + 2] === 0x0c); code[k + 2] = 0x08; } // the length of a row, in bytes: 1536 or 1024
    const x = new WebAssembly.Instance(new WebAssembly.Module(code)).exports; this.n = bytes.length / DIM; this.scale = scale; this.zero = zero;
    this.at = (2048 + this.n * 4 + 63) & ~63; x.mem.grow(Math.ceil((this.at + bytes.length) / 65536) - 1);
    this.h = new Int16Array(x.mem.buffer, 0, DIM); this.out = new Float32Array(x.mem.buffer, 2048, this.n); this.w = new Uint8Array(x.mem.buffer, this.at, bytes.length); this.w.set(bytes); this.run = x.score;
  }
  row(ids) { const r = new Float32Array(DIM * ids.length); ids.forEach((id, k) => { const o = id * DIM; for (let i = 0; i < DIM; i++) r[k * DIM + i] = (this.w[o + i] - this.zero) * this.scale; }); return r; }
  score(v) {
    let m = 1e-9, sum = 0; for (let i = 0; i < DIM; i++) m = Math.max(m, Math.abs(v[i]));
    const q = 16383 / m; for (let i = 0; i < DIM; i++) sum += this.h[i] = Math.round(v[i] * q);
    this.run(this.at, 0, 2048, this.n, sum * this.zero, this.scale / q); return this.out.slice();
  }
}
export class Whisper {
  // open(name) starts one part of the model: 'encoder' (listens), 'cross' and 'words' (write). The two halves are never
  // open at the same time, which keeps the memory low. file(name) gives raw bytes: the 'table'
  // tokens: Uint8Array of [length, bytes...] for each text piece the model knows
  constructor(ort, open, file, tokens, size = 'small', now) {
    use(size);
    this.ort = ort; this.open = open; this.file = file; this.now = now || (() => performance.now());
    this.tok = []; for (let p = 0; p < tokens.length;) { const l = tokens[p]; this.tok.push(tokens.subarray(p + 1, p + 1 + l)); p += 1 + l; }
    this.utf = new TextDecoder('utf-8');
    this.mask = new Uint8Array(TS0 + 1501); for (const t of SUPPRESS) this.mask[t] = 1; for (let t = EOT + 1; t < TS0; t++) this.mask[t] = 1; // no marks (language and so on) in the middle of a text either
    this.stats = { enc: 0, dec: 0, align: 0, steps: 0 };
  }
  text(ids) { let n = 0; for (const t of ids) if (t < EOT) n += this.tok[t].length; const b = new Uint8Array(n); n = 0; for (const t of ids) if (t < EOT) { b.set(this.tok[t], n); n += this.tok[t].length; } return this.utf.decode(b); }
  async encode(mel, a, b, F = FRAMES) { // the sound from a to b, then silence
    const x = new Float32Array(MELS * F);
    for (let m = 0; m < MELS; m++) { x.fill(mel.data[(m + 1) * mel.n - 1], m * F, (m + 1) * F); x.set(mel.data.subarray(m * mel.n + a, m * mel.n + Math.min(b, a + F)), m * F); }
    const t0 = this.now(), r = await this.enc.run({ input_features: new this.ort.Tensor('float32', x, [1, MELS, F]) });
    this.stats.enc += this.now() - t0; return r.last_hidden_state;
  }
  // the text pieces that aren't allowed: other alphabets than English letters (or, for Hindi letters, than those two)
  only(deva) {
    const key = deva ? 'deva' : 'latin'; if (this[key]) return this[key];
    const out = new Uint8Array(EOT), dec = new TextDecoder('utf-8', { fatal: true });
    for (let i = 0; i < EOT; i++) {
      const b = this.tok[i]; let s = null; if (!b.some(x => x > 127)) continue; try { s = dec.decode(b); } catch (e) {}
      if (s === null) { let k = 0; while (b[k] === 32) k++; out[i] = !deva || (b[k] >= 0xc2 && b[k] !== 0xe0) ? 1 : 0; } // half a letter
      else for (const c of s) { const o = c.codePointAt(0); if (o > 127 && o !== 0x2019 && !(deva && o >= 0x900 && o <= 0x97f)) out[i] = 1; }
    }
    return this[key] = out;
  }
  ids(a) { return new this.ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, a.length]); }
  // what was heard in one piece -> what the text half looks at while it writes
  async look(audio) {
    const r = await this.cross.run({ encoder_hidden_states: audio }), kv = {};
    for (let l = 0; l < LAYERS; l++) for (const k of ['key', 'value']) kv[`past_key_values.${l}.encoder.${k}`] = r[`present.${l}.encoder.${k}`];
    return kv;
  }
  // text pieces in -> scores for the next one (d) and where it was listening (at). hid = the raw answer for every piece given
  async step(ids, kv, past) {
    if (!MANY && ids.length > 1) { const hid = new Float32Array(DIM * ids.length); let r = { past }; for (let i = 0; i < ids.length; i++) { r = await this.step([ids[i]], kv, r.past); hid.set(r.hid, i * DIM); } return { ...r, hid }; }
    const T = this.ort.Tensor, n = ids.length, had = past ? past['past_key_values.0.decoder.key'].dims[2] : 0, all = had + n, mask = new Float32Array(n * all), names = ['hidden', 'align'], next = {};
    for (let i = 0; i < n; i++) for (let j = had + i + 1; j < all; j++) mask[i * all + j] = -1e9; // a piece can't look at the ones after it
    const f = { input_ids: this.ids(ids), embed: new T('float32', this.table.row(ids), [1, n, DIM]), ...kv }; if (MANY) f.mask = new T('float32', mask, [1, n, all]);
    for (let l = 0; l < LAYERS; l++) for (const k of ['key', 'value']) { const m = `${l}.decoder.${k}`; f['past_key_values.' + m] = past ? past['past_key_values.' + m] : new T('float32', new Float32Array(0), [1, HEADS, 0, HDIM]); names.push('present.' + m); }
    const t0 = this.now(), r = await this.dec.run(f, names), hid = r.hidden.data, d = this.table.score(hid.subarray((n - 1) * DIM, n * DIM)); this.stats.dec += this.now() - t0; this.stats.steps++;
    for (let l = 0; l < LAYERS; l++) for (const k of ['key', 'value']) next[`past_key_values.${l}.decoder.${k}`] = r[`present.${l}.decoder.${k}`];
    const S = r.align.dims[2], a = r.align.data, at = new Float32Array(TIMERS * S); for (let h = 0; h < TIMERS; h++) at.set(a.subarray((h * n + n - 1) * S, (h * n + n) * S), h * S);
    return { d, V: d.length, at, S, hid, past: next };
  }
  language({ d }) { // which language is spoken?
    let best = 0, sum = 0; for (let i = 0; i < NLANG; i++) { const p = Math.exp(d[LANG0 + i] - d[LANG0]); sum += p; if (d[LANG0 + i] > d[LANG0 + best]) best = i; }
    // spoken Hindi and Urdu sound the same to it. Unless Urdu was picked by hand, a close call counts as Hindi
    const hi = LANGS.indexOf('hi'); if (LANGS[best] === 'ur' && d[LANG0 + hi] > d[LANG0 + best] - 4) best = hi;
    return { code: LANGS[best], p: Math.exp(d[LANG0 + best] - d[LANG0]) / sum };
  }
  // write the text of one piece. start = the state after the opening marks
  async write(kv, start, temp, rnd, onStep, ban) {
    const out = [], rows = [], prob = []; let r = start, lp = 0, last = null;
    for (let n = 0; n < MAX_NEW; n++) {
      const { d, V } = r;
      // the reference rules for timestamps: they come in pairs, never go back, and the text starts with one
      const L = out.length, lastTs = L >= 1 && out[L - 1] >= TS0, penTs = L < 2 || out[L - 2] >= TS0;
      let lo = 0, hi = V, tsLo = TS0, tsHi = V;
      if (L === 0) { lo = TS0; tsHi = Math.min(V, TS0 + 51); }
      else if (lastTs) { if (penTs) tsLo = V; else lo = EOT; }
      let seen = -1; for (let i = L - 1; i >= 0; i--) if (out[i] >= TS0) { seen = out[i]; break; }
      if (seen >= 0) tsLo = Math.max(tsLo, lastTs && !penTs ? seen : seen + 1);
      const ok = i => i >= TS0 ? (i >= tsLo && i < tsHi) : (i >= lo && i < hi && i !== NO_TS && !this.mask[i] && !(ban && i < EOT && ban[i]) && !(L === 0 && (i === 220 || i === EOT)));
      let m = -Infinity; for (let i = 0; i < V; i++) if (ok(i) && d[i] > m) m = d[i];
      let z = 0, zt = 0, bt = -1, bx = -1; for (let i = 0; i < V; i++) if (ok(i)) { const e = Math.exp(d[i] - m); z += e; if (i >= TS0) { zt += e; if (bt < 0 || d[i] > d[bt]) bt = i; } else if (bx < 0 || d[i] > d[bx]) bx = i; }
      const onlyTs = bx < 0 || (bt >= 0 && zt > Math.exp(d[bx] - m));
      let pick = onlyTs ? bt : (bt >= 0 && d[bt] > d[bx] ? bt : bx);
      if (temp > 0) { let zz = 0; const w = i => Math.exp((d[i] - m) / temp); for (let i = onlyTs ? TS0 : 0; i < V; i++) if (ok(i)) zz += w(i); let u = rnd() * zz; for (let i = onlyTs ? TS0 : 0; i < V; i++) if (ok(i)) { u -= w(i); if (u <= 0) { pick = i; break; } } }
      lp += Math.log(Math.exp(d[pick] - m) / (onlyTs ? zt : z));
      if (pick < EOT) { // a piece of text: remember where it was listening, and how sure it was
        let q = -Infinity, y = 0; for (let i = 0; i < EOT; i++) if (d[i] > q) q = d[i]; for (let i = 0; i < EOT; i++) y += Math.exp(d[i] - q);
        rows.push(r.at); prob.push(Math.exp(d[pick] - q) / y); last = null;
      } else if (!last) last = r.at; // just after the last word
      if (pick === EOT) break;
      out.push(pick); onStep?.(pick);
      if (looping(out)) break;
      r = await this.step([pick], kv, r.past);
    }
    rows.push(last || r.at);
    return { ids: out, rows, prob, S: r.S, avg: lp / (out.length + 1), loop: looping(out) };
  }
  // when is each word said? follow where the model was listening while it wrote
  align({ ids, rows, prob, S: F }, lang, frames) {
    const t9 = this.now(), text = ids.filter(t => t < EOT); if (!text.length) return [];
    const H = TIMERS, N = rows.length, W = Math.max(1, Math.min(F, frames >> 1)), cost = new Float64Array(N * W);
    const row = new Float64Array(W), med = new Float64Array(7), hm = new Float64Array(N * W);
    for (let h = 0; h < H; h++) {
      for (let n = 0; n < N; n++) {
        const a = rows[n], o = h * F; let m = -Infinity;
        for (let x = 0; x < W; x++) { for (let q = 0; q < 7; q++) { let y = x + q - 3; if (y < 0) y = -y; if (y >= W) y = 2 * W - 2 - y; med[q] = a[o + Math.min(W - 1, Math.max(0, y))]; } med.sort(); row[x] = med[3]; if (row[x] > m) m = row[x]; }
        let z = 0; for (let x = 0; x < W; x++) z += row[x] = Math.exp(row[x] - m);
        for (let x = 0; x < W; x++) hm[n * W + x] = row[x] / z;
      }
      for (let x = 0; x < W; x++) { let s = 0; for (let n = 0; n < N; n++) s += hm[n * W + x] ** 2; s = Math.sqrt(s) || 1; for (let n = 0; n < N; n++) cost[n * W + x] -= hm[n * W + x] / s / H; }
    }
    // the cheapest path from the first piece at the start to the last one at the end (dynamic time warping)
    const R = N, D = new Float64Array((R + 1) * (W + 1)).fill(Infinity), step = new Uint8Array((R + 1) * (W + 1)); D[0] = 0;
    const at = (i, j) => i * (W + 1) + j;
    for (let j = 1; j <= W; j++) for (let i = 1; i <= R; i++) {
      const c0 = D[at(i - 1, j - 1)], c1 = D[at(i - 1, j)], c2 = D[at(i, j - 1)]; let c, t;
      if (c0 < c1 && c0 < c2) { c = c0; t = 0; } else if (c1 < c0 && c1 < c2) { c = c1; t = 1; } else { c = c2; t = 2; }
      D[at(i, j)] = cost[(i - 1) * W + j - 1] + c; step[at(i, j)] = t;
    }
    const start = new Float64Array(R).fill(-1);
    for (let i = R, j = W; i > 0 || j > 0;) {
      if (i > 0) start[i - 1] = Math.max(0, j - 1);
      const t = i === 0 ? 2 : j === 0 ? 1 : step[at(i, j)];
      if (t === 0) { i--; j--; } else if (t === 1) i--; else j--;
    }
    // start[k] = when the model starts listening for text[k]; the last one is the end
    // pieces -> words
    const noSpace = ['zh', 'ja', 'th', 'lo', 'my', 'yue'].includes(lang), words = []; let buf = [], b0 = 0;
    const flush = (k) => {
      const s = this.text(buf); if (s.includes('\ufffd') && k < text.length) return;
      const p = prob.slice(b0, k), punct = /^\s*[\p{P}\p{S}]+$/u.test(s), t0 = start[b0] / 50, t1 = start[Math.min(R - 1, k)] / 50;
      if (!words.length || noSpace || s.startsWith(' ') && !punct) words.push({ w: s, t0, t1, p: p.reduce((x, y) => x + y, 0) / p.length, n: p.length });
      else { const L = words[words.length - 1]; L.w += s; if (!punct) L.t1 = t1; }
      buf = []; b0 = k;
    };
    text.forEach((t, k) => { buf.push(t); flush(k + 1); });
    this.stats.align += this.now() - t9;
    return words.map(x => ({ ...x, w: x.w.trim() })).filter(x => x.w);
  }
  // the whole recording. onProgress(0..1, text so far)
  async run(pcm, { language = 'auto', letters = 'latin', onProgress, cancelled, pad = 400, max = 2600 } = {}) {
    const mel = logMel(pcm), total = Math.max(1, Math.floor(pcm.length / HOP)), vol = loudness(pcm), rnd = lcg(7), words = [], heard = [];
    let lang = language === 'auto' ? null : language, langP = 1, soFar = ''; const seen = {};
    // first half: listen to every piece that isn't silent (a piece doesn't need the full 30 s window, a few seconds of silence after it are enough)
    const todo = pieces(vol, total, max).filter(([a, b]) => { let c = 0; for (let j = a; j < b && j < vol.e.length; j++) if (vol.e[j] > vol.thr) c++; return c >= 12; });
    if (!todo.length) return { language: lang || 'en', sure: 0, words };
    this.enc = await this.open('encoder');
    for (const [a, b] of todo) {
      if (cancelled?.()) return null;
      const F = Math.min(FRAMES, Math.ceil((b - a + pad) / 100) * 100);
      heard.push(await this.encode(mel, a, b, F)); onProgress?.(0.45 * heard.length / todo.length, soFar);
    }
    await this.enc.release?.(); this.enc = null;
    // second half: write down what was said
    this.cross = await this.open('cross'); this.dec = await this.open('words'); this.table = new Table(await this.file('table'), SCALE, ZERO);
    for (let i = 0; i < todo.length; i++) {
      const [seek, end] = todo[i], frames = end - seek, kv = await this.look(heard[i]); heard[i] = null;
      const at = x => onProgress?.(0.45 + 0.55 * (i + x) / todo.length, soFar);
      if (language === 'auto' && (!lang || lang === 'en' || lang === 'hi')) { // people switch between English and Hindi, so ask again for every piece
        const g = this.language(await this.step([SOT], kv, null)); if (!lang) { lang = g.code; langP = g.p; } else if ((g.code === 'en' || g.code === 'hi') && g.p > 0.6) lang = g.code; seen[lang] = (seen[lang] || 0) + frames;
      }
      // Hindi is written in English letters (Hinglish), or in Hindi letters. Without this it drifts into Urdu letters, or into an English translation
      const deva = lang === 'hi' && letters === 'deva', nudge = lang === 'hi' && !deva ? [PREV, ...NUDGE] : [], ban = lang === 'hi' ? this.only(deva) : null;
      const s0 = await this.step([...nudge, SOT, LANG0 + LANGS.indexOf(lang), TRANSCRIBE], kv, null), q = this.table.score(s0.hid.subarray(nudge.length * DIM, (nudge.length + 1) * DIM));
      let mx = -Infinity, zs = 0; for (let j = 0; j < q.length; j++) if (q[j] > mx) mx = q[j]; for (let j = 0; j < q.length; j++) zs += Math.exp(q[j] - mx);
      const nospeech = Math.exp(q[NOSPEECH] - mx) / zs;
      let best = null;
      for (const temp of [0, 0.4, 0.8]) {
        if (cancelled?.()) return null;
        const r = await this.write(kv, s0, temp, rnd, t => { if (t >= TS0) at(0.9 * Math.min(1, (t - TS0) * 2 / frames)); }, ban);
        if (!best || (best.loop && !r.loop) || (best.loop === r.loop && r.avg > best.avg)) best = r;
        if (!r.loop && r.avg > -1) break;
        if (nospeech > 0.6 && r.avg < -1) break;
      }
      if (nospeech > 0.6 && best.avg < -1) { at(1); continue; }
      const got = tidy(this.align(best, lang, frames), vol, seek * HOP / SR);
      for (const w of got) if (!words.length || w.t1 > words[words.length - 1].t0) words.push(lang === 'hi' ? { ...w, hi: 1 } : w);
      soFar = words.map(w => w.w).join(' '); at(1);
    }
    return { language: Object.keys(seen).sort((a, b) => seen[b] - seen[a])[0] || lang, sure: langP, words };
  }
}
// cut the recording into pieces of up to 26 s, each at the quietest moment, so no word is cut in half
function pieces(vol, total, MAX) {
  const { e, hi } = vol, out = [], MIN = Math.round(MAX * 0.45), W = 24; let a = 0;
  while (total - a > MAX) {
    let sum = 0, best = Infinity, cut = a + MAX; for (let j = a + MIN; j < a + MIN + W; j++) sum += e[j] || 0;
    for (let j = a + MIN; j + W < a + MAX; j++) { const c = sum / W / (hi || 1) + 0.12 * (a + MAX - j) / (MAX - MIN); if (c < best) { best = c; cut = j + (W >> 1); } sum += (e[j + W] || 0) - (e[j] || 0); }
    out.push([a, cut]); a = cut;
  }
  if (total - a > 10) out.push([a, total]);
  return out;
}
// the model sometimes gets stuck repeating itself
function looping(ids) {
  const t = ids.filter(x => x < EOT), n = t.length; if (n < 12) return false;
  for (let p = 1; p <= Math.min(16, n >> 2); p++) { let k = 0; while (k < p * 3 && t[n - 1 - k] === t[n - 1 - k - p]) k++; if (k >= p * 3 && k >= 9) return true; }
  return false;
}
function lcg(s) { return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
// fix the word times with the real loudness: a word can't start or end in silence, or last very long
function tidy(ws, vol, off) {
  const { e, thr } = vol, loud = j => j >= 0 && j < e.length && e[j] > thr, out = [];
  const voice = (j, d) => { let c = 0; for (let q = 0; q < 6; q++) if (loud(j + q * d)) c++; return c > 3; }; // really speaking, not a click
  const d = ws.map(w => w.t1 - w.t0).filter(x => x > 0).sort((a, b) => a - b), med = Math.min(0.7, d.length ? d[d.length >> 1] : 0.3), longest = Math.max(0.6, med * 2.5);
  for (const w of ws) {
    let a = Math.round((w.t0 + off) * 100), b = Math.max(a + 3, Math.round((w.t1 + off) * 100)), any = 0;
    for (let j = a - 8; j < b + 8; j++) if (loud(j)) any++;
    if (any < 3 && w.p < 0.5) continue; // made up over silence
    while (a < b - 6 && !voice(a, 1)) a++;
    while (b > a + 6 && !voice(b - 1, -1)) b--;
    if ((b - a) / 100 > longest) { // too long: keep the end that has a pause before it
      let gap = -1, run = 0; for (let j = a; j < b - 6; j++) { if (!loud(j)) run++; else { if (run >= 12) gap = j; run = 0; } }
      if (gap > 0) a = gap; else b = a + Math.round(longest * 100);
    }
    const prev = out[out.length - 1]; if (prev && a / 100 < prev.t0 + 0.04) a = Math.round((prev.t0 + 0.04) * 100);
    if (prev && prev.t1 > a / 100) prev.t1 = a / 100;
    out.push({ w: w.w, t0: +(a / 100).toFixed(2), t1: +(Math.max(b, a + 3) / 100).toFixed(2), p: +w.p.toFixed(3) });
  }
  return out;
}
