// =====================================================================
// the speed curve of the slow motion trend. Every clip comes in fast, sinks into slow motion around its best moment, and speeds
// up again into the next cut. Clips last 4 beats, so slowing down takes the first beat and speeding up the last one.
// sh.cu = [slowest speed, fastest speed, part of the clip for slowing down, part for speeding up]
// =====================================================================
const cuStep = x => x * x * (3 - 2 * x), cuSum = x => x * x * x * (1 - x / 2); // a soft step, and the area under it
function spAt(sh, t) { // how fast the video runs at this moment of the edit
  if (!sh || !sh.cu) return spOf(sh); const u = clamp((t - sh.out) / sh.dur, 0, 1), [lo, hi, a, b] = sh.cu;
  return lo + (hi - lo) * (u < a ? 1 - cuStep(u / a) : u > 1 - b ? cuStep((u - 1 + b) / b) : 0);
}
function srcOff(sh, d) { // so many seconds into the clip -> so many seconds of video
  if (!sh.cu) return d * spOf(sh); const [lo, hi, a, b] = sh.cu, D = sh.dur, u = d / D;
  if (u < 0) return d * spAt(sh, sh.out); if (u > 1) return srcOff(sh, D) + (d - D) * spAt(sh, sh.out + D);
  const w = (a ? u < a ? u - a * cuSum(u / a) : a / 2 : 0) + (b && u > 1 - b ? b * cuSum((u - 1 + b) / b) : 0); return D * (lo * u + (hi - lo) * w);
}
const srcLen = sh => srcOff(sh, sh.dur);
function outAt(sh, s) { // a moment of the video -> the moment of the edit where it is shown
  const want = s - sh.src; if (!sh.cu) return sh.out + want / spOf(sh); let a = 0, b = sh.dur;
  for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (srcOff(sh, m) < want) a = m; else b = m; } return sh.out + (a + b) / 2;
}
const slowest = () => [0.6, 0.4, 0.25].includes(+S.slow) ? +S.slow : 0.4, cuFor = (last, lo = slowest()) => [lo, lo < 0.3 ? 2.6 : lo < 0.5 ? 2.2 : 1.8, 0.25, last ? 0 : 0.25];
function slowPer(L) { // how long one clip is: 1, 2, 4, 8 or 16 beats, whichever is nearest to about two seconds
  const want = { calm: 3, normal: 2, fast: 1.2 }[S.pace] || 2, { P0 } = songBeats(L); let best = P0 * 4; for (const n of [1, 2, 4, 8, 16]) if (Math.abs(Math.log(P0 * n / want)) < Math.abs(Math.log(best / want))) best = P0 * n; return best;
}
function slowPlan(L) { const per = slowPer(L), c = beatCuts(Math.max(1, Math.round(L / per)), per); return c.slice(1).map((x, k) => x - c[k]); }
// the best moments for slow motion are the ones where something moves. Each one ends up in the middle of its slow part
function pickSlow(durs, scores) {
  const ms = Math.max(...scores.map(o => o.sh)) || 1, mm = Math.max(...scores.map(o => o.mo)) || 1, used = [], N = durs.length;
  const list = scores.map(o => ({ t: o.t, s: (0.4 * o.sh / ms + 0.6 * Math.min(1, o.mo / mm)) * (o.br < 18 || o.br > 240 ? 0.3 : 1) })).sort((a, b) => b.s - a.s), len = srcLen({ dur: durs.reduce((a, b) => a + b, 0) / N, out: 0, cu: cuFor(false) }) + 0.1;
  for (const o of list) { if (used.length >= N) break; const m = clamp(o.t, len / 2, Math.max(len / 2, srcDur - len / 2)); if (used.every(x => Math.abs(x - m) >= len * 0.96)) used.push(m); }
  for (let k = 0; used.length < N; k++) used.push(clamp(srcDur * ((k * 0.618) % 1), len / 2, Math.max(len / 2, srcDur - len / 2))); // a short video: some moments come back
  used.sort((a, b) => a - b); let out = 0;
  return durs.map((d, i) => { const sh = { mid: r3(used[i]), src: 0, dur: r3(d), out: r3(out), z: [1, 1.18, 1.06, 1.3][i % 4], cx: .5, cy: i % 2 ? .46 : .5, push: 1 }; out += d; return sh; });
}
function slowShots() {
  if (S.mode === 'auto' && S.shots && S.shots.length && S.shotsKey === shotsKeyNow() && S.shots[0].mid != null) return S.shots.map((x, i, A) => {
    const sh = { ...x, cu: cuFor(i === A.length - 1) }; let l = srcLen(sh); while (l > srcDur - 0.05 && sh.cu[1] > sh.cu[0]) { sh.cu[1] = Math.max(sh.cu[0], sh.cu[1] - 0.2); l = srcLen(sh); }
    sh.src = r3(clamp(x.mid - l / 2, 0, Math.max(0, srcDur - l - 0.05))); return sh;
  });
  const out = [], per = slowPer(40), c = beatCuts(Math.min(400, Math.ceil(srcDur / per / 0.5) + 2), per); let src = 0; // without cuts: the video runs through, and the curve comes back every 4 beats
  for (let k = 0; k + 1 < c.length; k++) {
    const sh = { src: r3(src), dur: r3(c[k + 1] - c[k]), out: r3(c[k]), z: 1, cx: .5, cy: .5, push: 1, run: 1, cu: cuFor(false) }, l = srcLen(sh), left = srcDur - src;
    if (l >= left - 0.4) { sh.cu = cuFor(true); sh.dur = r3(sh.dur * Math.max(0.05, left / srcLen(sh))); out.push(sh); break; } out.push(sh); src += l;
  }
  return out;
}
