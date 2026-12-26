// =====================================================================
// sound: the song, the video's own sound, or both
// =====================================================================
let vFile = null, vSound = null, vSoundKey = '';
const useSong = () => aOK && !!songFile && S.sound !== 'video';
const useVid = () => vOK && S.sound !== 'song';
function setVidSound() { // only the clip on screen is heard; the others stay quiet
  for (const el of [vA, vB]) el.muted = !(useVid() && P.playing && el === P.active);
  setSongLevel(songLevel(P.t));
}
async function decodeVideoSound() {
  if (vSoundKey === srcKey) return vSound;
  vSoundKey = srcKey; vSound = null;
  if (!vFile) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext, dc = new AC(), buf = await vFile.arrayBuffer();
    vSound = await new Promise((res, rej) => { const p = dc.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
    dc.close?.();
  } catch (e) { vSound = null; } // the video has no sound, or the browser can't read it
  return vSound;
}
// the finished soundtrack: song and/or the video's sound following the cuts, plus meme booms
async function soundPart(sr, withFx = true) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const oac = new OAC(2, Math.max(1, Math.ceil(dur * sr)), sr);
  if (useSong()) {
    const ab = await decodeSong(), src = oac.createBufferSource(), g = oac.createGain();
    let lv = songLevel(0); g.gain.setValueAtTime(lv, 0); // quiet under the voice, louder when nobody talks
    for (let t = 0.05; t < dur; t += 0.05) { const v = songLevel(t); if (Math.abs(v - lv) > 0.002) { g.gain.setValueAtTime(lv, t - 0.05); g.gain.linearRampToValueAtTime(v, t); lv = v; } }
    src.buffer = ab; src.connect(g); g.connect(oac.destination);
    src.start(0, Math.min(S.songStart, ab.duration), dur);
  }
  if (useVid()) {
    const vb = await decodeVideoSound();
    if (vb) for (const sh of shots) {
      if (isPic(sh) || sh.src >= vb.duration) continue;
      const sp = spOf(sh), s = oac.createBufferSource(), g = oac.createGain(), end = sh.out + sh.dur, R = 0.008;
      s.buffer = vb; if (sh.cu) s.playbackRate.setValueCurveAtTime(Float32Array.from({ length: 65 }, (_, i) => spAt(sh, sh.out + sh.dur * i / 64)), sh.out, sh.dur); else s.playbackRate.value = sp; s.connect(g); g.connect(oac.destination);
      if (shots.length > 1) { g.gain.setValueAtTime(0, sh.out); g.gain.linearRampToValueAtTime(1, sh.out + R); g.gain.setValueAtTime(1, Math.max(sh.out + R, end - R)); g.gain.linearRampToValueAtTime(0, end); } // no clicks at the cuts
      s.start(sh.out, sh.src, Math.min(srcLen(sh), vb.duration - sh.src));
    }
  }
  if (withFx) for (const ev of memeEvents()) if (ev.snd && ev.t < dur) { const s = startSound(oac, ev.snd, oac.destination, ev.t); if (s && ev.snd.startsWith('my:')) s.stop(ev.t + Math.max(ev.d, 0.3)); }
  const out = await oac.startRendering();
  if (S.trend === 'songgag') { // silence outside the parts where the song plays, with tiny fades so it doesn't click
    const n = out.length, R = Math.max(1, Math.round(0.012 * sr)), g = new Float32Array(n);
    for (const [a, b] of mergeGate(S.gate)) {
      const i0 = Math.max(0, Math.round(a * sr)), i1 = Math.min(n, Math.round(b * sr));
      for (let i = i0; i < i1; i++) g[i] = Math.min(1, (i - i0) / R, (i1 - i) / R);
    }
    for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= g[i]; }
  }
  return out;
}

let faceTool = null;
async function getFaceTool() {
  if (faceTool) return faceTool;
  const here = location.href.split('#')[0].replace(/[^/]*$/, '');
  const { FilesetResolver, FaceLandmarker } = await import(here + 'mp/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(here + 'mp/wasm');
  const { b64 } = await import(here + 'models/face_landmarker.js'); // the model, packed as text so it loads everywhere
  const bin = atob(b64), model = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) model[i] = bin.charCodeAt(i);
  const opts = d => ({ baseOptions: { modelAssetBuffer: model, delegate: d }, runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: true });
  try { // some devices only find out that their graphics chip can't do this when they try
    faceTool = await FaceLandmarker.createFromOptions(files, opts('GPU'));
    const c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').fillRect(0, 0, 64, 64); faceTool.detect(c);
  } catch (e) { try { faceTool?.close(); } catch (e2) {} faceTool = null; faceTool = await FaceLandmarker.createFromOptions(files, opts('CPU')); }
  return faceTool;
}
let scanning = false, scanStop = false;
async function findReactions() { // true, or a sentence that says why there are none
  if (!vOK || scanning) return 'Add a video first.';
  scanning = true; scanStop = false;
  if (P.playing) pause();
  try {
    prog('Getting the face finder ready…', 0.05);
    const fl = await getFaceTool();
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = vURL;
    await new Promise((res, rej) => { v.addEventListener('loadeddata', res, { once: true }); v.addEventListener('error', rej, { once: true }); setTimeout(res, 8000); });
    const W = 320, H = Math.max(2, Math.round(320 * srcH / srcW)), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    const step = srcDur > 90 ? 0.5 : srcDur > 40 ? 0.33 : 0.25, frames = []; let bad = 0;
    for (let t = 0.05; t < srcDur - 0.05; t += step) {
      if (scanStop) { v.removeAttribute('src'); v.load(); return 'Stopped.'; }
      await seekEl(v, t); g.drawImage(v, 0, 0, W, H);
      let r = null; try { r = fl.detect(c); } catch (e) { if (!frames.length && ++bad > 2) throw e; }
      const bs = r && r.faceBlendshapes && r.faceBlendshapes[0], lm = r && r.faceLandmarks && r.faceLandmarks[0];
      if (bs && lm) {
        const b = {}; for (const k of bs.categories) b[k.categoryName] = k.score;
        let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (const p of lm) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
        frames.push({ t, x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.max(x1 - x0, y1 - y0),
          laugh: ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2,
          jaw: b.jawOpen || 0, wide: Math.max(b.eyeWideLeft || 0, b.eyeWideRight || 0), inner: b.browInnerUp || 0,
          brow: ((b.browOuterUpLeft || 0) + (b.browOuterUpRight || 0)) / 2 });
      }
      prog('Looking at your face through the video…', 0.1 + 0.9 * t / srcDur);
      if (frames.length % 6 === 0) await sleep(0);
    }
    v.removeAttribute('src'); v.load();
    S.faceTrack = frames.map(f => [+f.t.toFixed(2), +f.x.toFixed(3), +f.y.toFixed(3), +f.s.toFixed(3)]); S.faceKey = srcKey;
    // score each moment against how this person usually looks, then keep the clearest peaks
    const med = k => { const a = frames.map(f => f[k]).sort((p, q) => p - q); return a.length ? a[Math.floor(a.length / 2)] : 0; };
    const base = { laugh: med('laugh'), jaw: med('jaw'), brow: med('brow') };
    const score = f => ({
      laugh: f.laugh > 0.55 && f.laugh - base.laugh > 0.25 ? f.laugh - base.laugh : 0,
      shock: f.jaw > 0.4 && f.jaw - base.jaw > 0.25 && (f.wide > 0.2 || f.inner > 0.3) ? f.jaw - base.jaw + 0.3 * f.wide : 0,
      brow: f.brow > 0.45 && f.brow - base.brow > 0.25 && f.jaw < 0.3 && f.laugh < 0.45 ? f.brow - base.brow : 0
    });
    const cands = [];
    for (const k of ['laugh', 'shock', 'brow']) {
      let run = null;
      frames.forEach((f, i) => {
        const v2 = score(f)[k];
        if (v2 > 0) { if (!run || f.t - run.last > step * 1.6) { if (run) cands.push(run); run = { k, best: f, v: v2, last: f.t }; } else { run.last = f.t; if (v2 > run.v) { run.v = v2; run.best = f; } } }
      });
      if (run) cands.push(run);
    }
    cands.sort((a, b) => b.v - a.v);
    const keep = [], cap = Math.max(1, Math.round(srcDur / 5));
    for (const c2 of cands) { if (keep.length >= cap) break; if (keep.every(k => Math.abs(k.best.t - c2.best.t) > 2.5)) keep.push(c2); }
    S.reacts = keep.map(c2 => ({ t: +Math.max(0, c2.best.t - step).toFixed(2), k: c2.k, x: +c2.best.x.toFixed(3), y: +c2.best.y.toFixed(3), s: +c2.best.s.toFixed(3) })).sort((a, b) => a.t - b.t);
    S.reactKey = srcKey;
    return !frames.length ? 'No face found in this video.' : S.reacts.length ? true : 'No big reactions this time. You can add memes yourself under Memes.';
  } catch (e) {
    console.warn('face finder failed', e);
    return 'The face finder couldn\'t start in this browser.';
  } finally { scanning = false; }
}
async function scanNow() {
  busy('Getting the face finder ready…', 0, () => { scanStop = true; });
  const r = await findReactions(); busy(null);
  if (r === true) status(`Found ${S.reacts.length} reaction${S.reacts.length === 1 ? '' : 's'}.`); else status(r);
  if (S.reactKey !== srcKey) S.reactMemes = false;
  persist(); sync(); renderMemes(); redraw();
}

// =====================================================================
// making the video file
// =====================================================================
const MIMES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
let stopSave = false;
// main way: play each shot, draw every frame with its look + captions, encode it
async function exportFrames(progress) {
  if (!window.VideoEncoder || !window.VideoFrame || !window.Mp4Muxer || !('requestVideoFrameCallback' in HTMLVideoElement.prototype)) throw new Error('unsupported');
  let vcfg = null;
  const bitrate = Math.round(clamp(OW * OH * 6, 3e6, 12e6));
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) {
    const cfg = { codec, width: OW, height: OH, bitrate, framerate: FPS, avc: { format: 'avc' } };
    try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) { vcfg = cfg; break; } } catch (e) {}
  }
  if (!vcfg) throw new Error('unsupported');
  let acfg = null, amux = null;
  if (useSong() || useVid() || (S.memeSound && memeEvents().some(e => e.snd))) {
    if (!window.AudioEncoder || !window.AudioData) throw new Error('unsupported');
    for (const [codec, mux, sr] of [['mp4a.40.2', 'aac', 48000], ['mp4a.40.2', 'aac', 44100], ['opus', 'opus', 48000]]) {
      const cfg = { codec, sampleRate: sr, numberOfChannels: 2, bitrate: 192000 };
      try { const r = await AudioEncoder.isConfigSupported(cfg); if (r.supported) { acfg = cfg; amux = mux; break; } } catch (e) {}
    }
    if (!acfg) throw new Error('unsupported');
  }
  const muxer = new Mp4Muxer.Muxer({
    target: new Mp4Muxer.ArrayBufferTarget(),
    video: { codec: 'avc', width: OW, height: OH, frameRate: FPS },
    audio: acfg ? { codec: amux, sampleRate: acfg.sampleRate, numberOfChannels: 2 } : undefined,
    fastStart: 'in-memory', firstTimestampBehavior: 'offset'
  });
  let encErr = null;
  if (acfg) {
    const pcm = await soundPart(acfg.sampleRate);
    const L = pcm.getChannelData(0), R = pcm.numberOfChannels > 1 ? pcm.getChannelData(1) : L;
    const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { encErr = e; } });
    aenc.configure(acfg);
    const sr = acfg.sampleRate, N = pcm.length, CH = 1024;
    for (let o = 0; o < N && !encErr; o += CH) {
      const n = Math.min(CH, N - o), d = new Float32Array(n * 2);
      d.set(L.subarray(o, o + n), 0); d.set(R.subarray(o, o + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / sr * 1e6), data: d });
      aenc.encode(ad); ad.close();
      if (aenc.encodeQueueSize > 50) await sleep(5);
    }
    await aenc.flush(); aenc.close();
    if (encErr) throw encErr;
  }
  const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { encErr = e; } });
  venc.configure(vcfg);
  // the last few frames of each shot are kept for the crossfade into the next one
  const vw = vOK ? srcW : 2, vh = vOK ? srcH : 2;
  const tk = Math.min(1, 1920 / Math.max(vw, vh)), tw = Math.max(2, Math.round(vw * tk)), th = Math.max(2, Math.round(vh * tk));
  const tails = [[], []].map(() => Array.from({ length: XF }, () => { const c = document.createElement('canvas'); c.width = tw; c.height = th; return c; }));
  const inBetween = document.createElement('canvas'); let count = 0, lastOut = -1;
  ghostReset = true; sparkPos.clear(); frameNo = 0;
  // how fast can this device draw a frame? play the video slowly enough that no frame is missed
  if (vOK && !isPic(shots[0])) await seekEl(vA, shots[0].src);
  let ms = 0; for (let n = 0; n < 3; n++) { const t0 = performance.now(); renderAt(0, vA, null, 0, true); ms += performance.now() - t0; }
  ms /= 3; ghostReset = true; sparkPos.clear(); resetTrendState();
  const MIN_RATE = 0.0715; // browsers refuse to play slower than 1/16 speed
  let curSp = 1;
  const setRate = r => { try { vA.playbackRate = Math.max(MIN_RATE, r * curSp); } catch (e) {} };
  const maxRate = clamp(0.8 * 33 / Math.max(ms + 4, 1), MIN_RATE, 0.6);
  let rate = maxRate;
  for (let i = 0; i < shots.length; i++) {
    const sh = shots[i], isLast = i === shots.length - 1;
    const prevTail = tails[(i + 1) % 2], tail = tails[i % 2];
    let tailN = 0, k = 0;
    if (isPic(sh)) { // pictures: just draw every frame
      for (let ot = Math.max(sh.out, lastOut + 1 / FPS); ot < sh.out + sh.dur - 1e-4; ot += 1 / FPS) {
        if (encErr) throw encErr;
        if (stopSave) throw new Error('stopped');
        let B = null, mixB = 0;
        if (i > 0 && k < (prevTail.n || 0)) { B = prevTail[k]; mixB = 1 - (k + 1) / (XF + 1); }
        renderAt(ot, null, B, mixB, true, i - 1);
        const vf = new VideoFrame(cv, { timestamp: Math.round(ot * 1e6), duration: Math.round(1e6 / FPS) });
        venc.encode(vf, { keyFrame: count % FPS === 0 }); vf.close();
        count++; k++; lastOut = ot; progress(ot / dur);
        while (venc.encodeQueueSize > 4 && !encErr) await sleep(5);
        if (k % 8 === 0) await sleep(0);
      }
      tail.n = 0; continue;
    }
    const sp = spOf(sh), end = srcLen(sh), even = sp === 1 && !sh.cu, spEnd = spAt(sh, sh.out + sh.dur); curSp = Math.min(1, spAt(sh, sh.out));
    // slow motion shows more pictures than the video has: the ones in between are a mix of the two around them
    const mixes = !even, was = mixes ? inBetween : null; let wasAt = -1; if (mixes) { was.width = tw; was.height = th; }
    await seekEl(vA, sh.src);
    await new Promise((resolve, reject) => {
      let done = false, fixing = false, lastLocal = -1, okRun = 0, lastPF = null;
      const retried = new Set();
      const fin = () => { if (done) return; done = true; vA.onended = null; vA.pause(); resolve(); };
      const go = () => { setRate(rate); vA.requestVideoFrameCallback(onF); vA.play().catch(reject); };
      const onF = (now, md) => {
        if (done || fixing) return;
        if (encErr || stopSave) { done = true; vA.pause(); reject(encErr || new Error('stopped')); return; }
        const mt = md.mediaTime, local = mt - sh.src;
        const missed = lastPF != null && md.presentedFrames - lastPF > 1;
        lastPF = md.presentedFrames;
        const spot = Math.round(lastLocal * 1000);
        if (missed && lastLocal >= 0 && local < end && local - lastLocal > 1.5 / FPS * Math.max(1, spAt(sh, lastOut)) && !retried.has(spot)) {
          // the browser showed frames we didn't get to draw: slow down, step back and pick them up
          retried.add(spot);
          fixing = true; vA.pause(); rate = Math.max(MIN_RATE, rate * 0.6); okRun = 0;
          seekEl(vA, sh.src + lastLocal + 0.5 / FPS).then(() => { lastPF = null; fixing = false; if (!done) go(); });
          return;
        }
        if (local >= -0.02) {
          if (local < end - 1e-4) {
            const outT = outAt(sh, sh.src + Math.max(0, local)); if (sh.cu) { const q = Math.min(1, spAt(sh, outT)); if (Math.abs(q - curSp) > 0.08 * curSp) { curSp = q; setRate(rate); } }
            lastLocal = Math.max(lastLocal, local);
            if (++okRun > 90 && rate < maxRate) { rate = Math.min(maxRate, rate * 1.2); setRate(rate); okRun = 0; }
            const emit = ot => {
              let B = null, mixB = 0;
              let of = i - 1; if (i > 0 && k < (prevTail.n || 0)) { B = prevTail[k]; mixB = 1 - (k + 1) / (XF + 1); }
              else if (mixes && wasAt >= 0) { const x = srcOff(sh, ot - sh.out); if (x < local - 0.002 && x > wasAt - 0.002) { B = was; of = i; mixB = clamp((local - x) / (local - wasAt), 0, 0.98); } }
              renderAt(ot, vA, B, mixB, true, of);
              const vf = new VideoFrame(cv, { timestamp: Math.round(ot * 1e6), duration: Math.round(1e6 / FPS) });
              venc.encode(vf, { keyFrame: count % FPS === 0 }); vf.close();
              count++; k++; lastOut = ot; progress(ot / dur);
            };
            if (even) { if (outT >= lastOut + 1 / FPS - 0.004) emit(outT); }
            else { // slow motion: each video frame fills more than one frame of the edit
              for (let ot = Math.max(sh.out, lastOut + 1 / FPS); ot <= outT + 0.004 && ot < sh.out + sh.dur - 1e-4; ot += 1 / FPS) emit(ot);
              was.getContext('2d').drawImage(vA, 0, 0, tw, th); wasAt = Math.max(0, local);
            }
          } else if (!isLast && tailN < XF) {
            tail[tailN].getContext('2d').drawImage(vA, 0, 0, tw, th); tailN++;
          }
        }
        if (vA.ended || (isLast && local >= end - spEnd / FPS) || (!isLast && local >= end && tailN >= XF)) { fin(); return; }
        vA.requestVideoFrameCallback(onF);
        if (venc.encodeQueueSize > 4 && !vA.paused) {
          vA.pause();
          (async () => { while (venc.encodeQueueSize > 1 && !encErr) await sleep(10); if (!done) vA.play().catch(() => {}); })();
        }
      };
      vA.onended = fin;
      go();
    });
    tail.n = tailN;
  }
  await venc.flush(); venc.close();
  if (encErr) throw encErr;
  if (count < 2) throw new Error('no frames');
  muxer.finalize();
  return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
}
// backup way: record the preview in real time
async function exportLive(progress) {
  const mime = window.MediaRecorder && MIMES.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } });
  if (!mime || !cv.captureStream) throw new Error('This browser can\'t save videos. Open this page in Chrome or Safari.');
  ensureAC();
  const vs = cv.captureStream(FPS);
  const tracks = [...vs.getVideoTracks()];
  if (msd) tracks.push(...msd.stream.getAudioTracks());
  let rec;
  try { rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 10000000, audioBitsPerSecond: 192000 }); }
  catch (e) { rec = new MediaRecorder(new MediaStream(tracks)); }
  const chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise(r => { rec.onstop = r; });
  seekOut(0);
  const ended = new Promise(r => { onEnd = r; });
  const prog = setInterval(() => { if (dur) progress(P.t / dur); if (stopSave && P.playing) { pause(); if (onEnd) { const f = onEnd; onEnd = null; f(); } } }, 200);
  rec.start();
  const ok = await play(0);
  if (!ok) { onEnd = null; rec.stop(); }
  else await ended;
  await sleep(120);
  if (rec.state !== 'inactive') rec.stop();
  await stopped;
  clearInterval(prog); vs.getTracks().forEach(t => t.stop());
  if (stopSave) throw new Error('stopped');
  if (!ok || !chunks.length) throw new Error('This didn\'t work. Try again.');
  const type = rec.mimeType || mime;
  return { blob: new Blob(chunks, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
}

async function saveVideo() {
  if (exporting || cutting || making || !ready() || !shots.length) return;
  if (tapI >= 0) stopTap();
  if (hearing) audio.pause();
  pause(); ensureAC(); outBlob = null;
  exporting = true; hiddenDuringRec = false; stopSave = false;
  show('save'); $('saveh').textContent = 'Saving your video'; $('savemeter').hidden = false; $('savebar').style.width = '0%';
  $('savetext').textContent = 'Keep this screen open.'; $('saveit').hidden = $('saveagain').hidden = $('postbox').hidden = true; $('postout').hidden = true; $('saveback').textContent = 'Stop';
  const lock = await keepAwake(), t0 = performance.now(); let told = 0;
  const progress = f => {
    f = clamp(f, 0, 1); $('savebar').style.width = `${f * 100}%`; const now = performance.now(), el = (now - t0) / 1000;
    if (el > 4 && f > 0.06 && now - told > 1000) { told = now; const left = el / f * (1 - f); $('savetext').textContent = `Keep this screen open. ${left > 75 ? `About ${Math.round(left / 60)} minutes left.` : left > 4 ? `About ${Math.ceil(left / 5) * 5} seconds left.` : 'Almost done.'}`; }
  };
  let got = null, err = null;
  await Promise.all([needWords(), needMine()]);
  try { got = await exportFrames(progress); }
  catch (e) { if (e && e.message !== 'unsupported' && !stopSave) console.warn('frame export failed, using live recording', e); }
  if (!got && !stopSave) { try { got = await exportLive(progress); } catch (e) { err = e; } }
  try { await lock?.release(); } catch (e) {}
  exporting = false; vA.playbackRate = 1;
  if (stopSave) { stopSave = false; if (vw === 'save') { show('edit'); seekOut(0); status('Stopped. Nothing was saved.'); } return; }
  $('savemeter').hidden = true; $('saveback').textContent = 'Back to editing'; geom(); seekOut(0);
  if (!got) { $('saveh').textContent = 'That didn\'t work'; $('savetext').textContent = err?.message || 'Try again, and keep this screen open.'; $('saveagain').hidden = false; return; }
  outBlob = got.blob; outExt = got.ext;
  if (oURL) URL.revokeObjectURL(oURL);
  oURL = URL.createObjectURL(outBlob); $('outv').src = oURL; $('outv').hidden = false;
  const len = await blobLength(outBlob);
  if (isFinite(len) && Math.abs(len - dur) > 1) {
    $('saveh').textContent = 'It came out too short'; $('savetext').textContent = `It is ${len.toFixed(0)} seconds long instead of ${dur.toFixed(0)}${hiddenDuringRec ? ', because the screen turned off or you left the app' : ''}. Try again and keep this screen open.`;
    $('saveagain').hidden = false; return;
  }
  $('saveh').textContent = 'Your video is ready'; $('savetext').textContent = `${Math.round(isFinite(len) ? len : dur)} seconds, ${(outBlob.size / 1048576).toFixed(1)} MB.`; $('saveit').hidden = $('postbox').hidden = false; $('postabout').hidden = words.length > 2;
}
let hiddenDuringRec = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (exporting) hiddenDuringRec = true; else if (P.playing) pause(); } });
function blobLength(blob) {
  return new Promise(res => {
    const v = document.createElement('video'); let done = false;
    const fin = d => { if (done) return; done = true; URL.revokeObjectURL(v.src); res(d); };
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => { if (v.duration === Infinity || isNaN(v.duration)) { v.ontimeupdate = () => fin(v.duration); v.currentTime = 1e7; } else fin(v.duration); };
    v.onerror = () => fin(NaN);
    setTimeout(() => fin(NaN), 6000);
    v.src = URL.createObjectURL(blob);
  });
}
$('save').addEventListener('click', saveVideo); $('saveagain').addEventListener('click', saveVideo);
$('saveback').addEventListener('click', () => { if (exporting) { stopSave = true; $('savetext').textContent = 'Stopping…'; return; } show('edit'); seekOut(0); });
$('saveit').textContent = phone ? 'Save to my phone' : 'Save to my computer';
$('saveit').addEventListener('click', () => { if (outBlob) handOver(outBlob, `mojimoji.${outExt}`, oURL); });
async function handOver(blob, name, url) {
  const no = 'Not saved. Tap the button to try again.';
  if (typeof window.mojimojiSaveHook === 'function') { // the page this runs in can have its own way to save
    try { if (await window.mojimojiSaveHook(blob, name)) { status('Saved. Now post it!'); return; } }
    catch (e) { if (e && e.code === 'declined') { status(no); return; } }
  }
  let file = null; // phones: the share sheet has "Save video" (iPhone) or Photos and Files (Android)
  try { file = new File([blob], name, { type: blob.type || 'video/mp4' }); } catch (e) { file = null; }
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'mojimoji' }); status('Done.'); return; }
    catch (e) { if (e && e.name === 'AbortError') { status(no); return; } }
  }
  const a = document.createElement('a'), made = url ? '' : URL.createObjectURL(blob);
  a.href = url || made; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  if (made) setTimeout(() => URL.revokeObjectURL(made), 60000);
  status(`Saving ${name}…`);
}

// =====================================================================
// first screen: a little speech bubble that talks
// =====================================================================
function keptNote() { // your last vlog and your last trend are kept in this browser (without the video itself)
  const v = loadSaved('vlog'), t = loadSaved('trend'), a = v && v.made && v.forName ? `Your last quick meme is kept. Add “${v.forName}” again to go on with it.` : '', b = t && t.made && t.forName && RECIPES[t.recipe] ? `Your last trend is kept. Pick “${RECIPES[t.recipe].label}” and add “${t.forName}” again.` : '';
  $('again').textContent = [a, b].filter(Boolean).join(' '); $('again').hidden = !a && !b;
}
const demo = (() => {
  const c = $('demo'), g = c.getContext('2d'), W = 360, H = 640, LOOP = 7.6, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAY = [[0.3, .24, 'so i tried this'], [2.0, .3, 'wait what'], [3.7, .22, 'it edits for me'], [5.6, .28, 'no way']].map(([t, d, s]) => s.split(' ').map((w, i) => ({ w: w.toUpperCase(), t: t + i * d })));
  const bump = (t, a, d) => { const u = t - a; return u < 0 || u > d ? 0 : Math.min(1, u / 0.09, (d - u) / 0.22); };
  const ell = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); };
  function draw(t) {
    let li = -1, k = -1; SAY.forEach((l, i) => l.forEach((x, j) => { if (x.t <= t) { li = i; k = j; } }));
    const line = SAY[Math.max(0, li)], said = li >= 0 && t < line[line.length - 1].t + 0.95, since = li >= 0 ? t - line[k].t : 9;
    const talk = said && since < 0.26 ? Math.abs(Math.sin(since * 22)) : 0, z1 = bump(t, 2.3, 1.15), z2 = bump(t, 5.88, 1.3), z = 1 + 0.42 * z1 + 0.3 * z2, sh = 3 * (z1 + z2);
    const wow = Math.max(z1, z2), up = bump(t, 3.7, 1.5);
    g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    g.fillStyle = '#ff3d9a'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2 + sh * Math.sin(t * 61), 285 + sh * Math.cos(t * 53)); g.scale(z, z); g.translate(-W / 2, -285);
    g.fillStyle = '#ff7cbc'; ell(48, 96, 120, 120); g.fillStyle = '#ffd400'; ell(316, 408, 150, 150); g.fillStyle = '#7c5cff'; g.fillRect(-120, 560, 600, 240);
    // the bubble
    g.save(); g.translate(180, 292 + 5 * Math.sin(t * 3) - 5 * talk); g.rotate(0.035 * Math.sin(t * 2.1)); g.scale(1 + 0.02 * talk, 1 - 0.02 * talk);
    g.lineWidth = 9; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#0d0e0a'; g.fillStyle = '#8ace00';
    g.beginPath(); g.moveTo(-70, -92); g.lineTo(70, -92); g.quadraticCurveTo(116, -92, 116, -46); g.lineTo(116, 40); g.quadraticCurveTo(116, 86, 70, 86); g.lineTo(-22, 86); g.lineTo(-74, 132); g.lineTo(-66, 86); g.quadraticCurveTo(-116, 86, -116, 40); g.lineTo(-116, -46); g.quadraticCurveTo(-116, -92, -70, -92); g.closePath(); g.fill(); g.stroke();
    const blink = t % 2.9 < 0.11 ? 0.12 : 1, ey = 17 + 6 * wow;
    g.fillStyle = '#0d0e0a'; ell(-42, -26, 14, ey * blink); ell(42, -26, 14, ey * blink);
    if (blink === 1) { g.fillStyle = '#fff'; ell(-37, -33, 4.5, 4.5); ell(47, -33, 4.5, 4.5); }
    g.lineWidth = 7; g.beginPath(); g.moveTo(-60, -58 - 12 * Math.max(wow, up)); g.lineTo(-28, -60 - 12 * wow); g.moveTo(28, -60 - 12 * wow); g.lineTo(60, -58 - 12 * wow); g.stroke();
    const mh = 4 + 17 * talk + 20 * wow; g.fillStyle = '#0d0e0a'; g.beginPath(); g.ellipse(0, 34, 26 - 9 * wow, mh, 0, 0, 6.283); g.fill(); if (mh > 10) { g.fillStyle = '#ff3d9a'; ell(0, 34 + mh * 0.5, 14 - 4 * wow, mh * 0.36); }
    g.restore(); g.restore();
    // emoji
    const rnd = mulberry32(li + 5); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [a, e] of [[2.3, '❓'], [5.88, '😱']]) for (let i = 0; i < 6; i++) {
      const u = t - a - rnd() * 0.2, an = -Math.PI / 2 + (rnd() - 0.5) * 2.3, sp = 170 + rnd() * 190, s = 30 + rnd() * 18; if (u < 0 || u > 1.15) continue;
      g.globalAlpha = Math.min(1, u / 0.07, (1.15 - u) / 0.25); g.font = `${s}px ${EMOJI_FONT}`; g.fillText(e, 180 + Math.cos(an) * sp * u, 210 + Math.sin(an) * sp * u + 230 * u * u); g.globalAlpha = 1;
    }
    // captions
    if (said) {
      g.font = '700 44px "Archivo Narrow","Arial Narrow",sans-serif'; g.textAlign = 'left'; g.lineJoin = 'round'; g.lineWidth = 9;
      const sw = 12, rows = [[]]; let x = 0; for (const o of line) { const w = g.measureText(o.w).width; if (x && x + w > 310) { rows.push([]); x = 0; } rows[rows.length - 1].push({ o, w, x }); x += w + sw; }
      rows.forEach((r, ri) => { const w = r[r.length - 1].x + r[r.length - 1].w; for (const q of r) {
        const on = q.o === line[k], s = on ? 1.04 + 0.16 * Math.exp(-since / 0.12) : 1, cx = 180 - w / 2 + q.x + q.w / 2, cy = 500 + ri * 50;
        g.save(); g.translate(cx, cy); g.scale(s, s); g.strokeStyle = '#0d0e0a'; g.strokeText(q.o.w, -q.w / 2, 0); g.fillStyle = on ? '#ffd400' : '#fff'; g.fillText(q.o.w, -q.w / 2, 0); g.restore(); } });
    }
  }
  let on = 0;
  const loop = now => { if (vw !== 'start' || document.hidden) { on = 0; return; } draw(now / 1000 % LOOP); on = requestAnimationFrame(loop); };
  const go = () => { keptNote(); if (still) draw(2.62); else if (!on) on = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && vw === 'start') go(); });
  return { go };
})();

// =====================================================================
// keyboard + start
// =====================================================================
document.addEventListener('keydown', e => {
  if (e.target.closest?.('textarea,input,select,button,summary,dialog') && !(e.key === ' ' && tapI >= 0)) return;
  if (e.key === ' ') { e.preventDefault(); if (tapI >= 0) { if (!e.repeat) doTap(); } else toggle(); }
  else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey) && vw === 'edit') { e.preventDefault(); undo(); }
});
S = blankS({ door: 'vlog' }); parse(); forgetUndo();
if (!GL) console.warn('no WebGL here: filters are off, everything else works');
if (document.fonts && document.fonts.load) Promise.all(['500 64px Roboto', '40px VT323', '400 64px Anton', '400 40px "Special Elite"', '700 40px "Archivo Narrow"'].map(f => document.fonts.load(f))).then(() => { if (vw === 'start') demo.go(); else { redraw(); thumbs(); } }).catch(() => {});
show('start');
}
</script>
</body>
</html>
