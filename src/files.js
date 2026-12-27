// =====================================================================
// several videos in one reel, and the sound out of a video
// =====================================================================
// videos (and photos) become one video, in the order they were picked. Returns it with each part's length
async function joinMany(files, most = 30) { // most: seconds taken from each video
  const cvs = mk('canvas'); cvs.width = 720; cvs.height = 1280; const g = cvs.getContext('2d');
  ensureAC(); await ac.resume(); const out = ac.createMediaStreamDestination(), type = MIMES.find(m => MediaRecorder.isTypeSupported(m));
  const rec = new MediaRecorder(new MediaStream([...cvs.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 6e6 }), parts = [], durs = [];
  rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const go = () => { if (rec.state === 'inactive') rec.start(); else rec.resume(); };
  const hold = async (sec, draw, n) => { const t0 = performance.now(); let t = 0; while (t < sec) { draw(); busy(`Joining ${n + 1} of ${files.length}. Keep this screen open.`, (n + t / sec) / files.length); await sleep(30); t = (performance.now() - t0) / 1000; } };
  for (let i = 0; i < files.length; i++) {
    const f = files[i], url = URL.createObjectURL(f);
    try {
      if (!isVid(f)) { // a photo stays for two seconds
        const im = new Image(); im.src = url; await im.decode(); const draw = () => drawCover(g, im, im.naturalWidth, im.naturalHeight, 0, 0, 720, 1280); draw(); go(); await hold(2, draw, i); durs.push(2);
      } else {
        const v = document.createElement('video'); v.playsInline = true; v.src = url;
        await new Promise((yes, no) => { v.onloadeddata = yes; v.onerror = no; setTimeout(no, 15000); v.load(); });
        try { ac.createMediaElementSource(v).connect(out); await v.play(); } catch (e) { v.muted = true; await v.play(); }
        const draw = () => drawCover(g, v, v.videoWidth, v.videoHeight, 0, 0, 720, 1280); draw(); go();
        const t0 = performance.now(); let seen = 0, last = performance.now();
        while (!v.ended && v.currentTime < most && performance.now() - last < 6000) { draw(); if (v.currentTime > seen) { seen = v.currentTime; last = performance.now(); } busy(`Joining ${i + 1} of ${files.length}. Keep this screen open.`, (i + (isFinite(v.duration) ? v.currentTime / Math.min(most, v.duration) : 0.5)) / files.length); await sleep(30); }
        v.pause(); durs.push(r3((performance.now() - t0) / 1000));
      }
      rec.pause();
    } finally { URL.revokeObjectURL(url); }
  }
  const done = new Promise(r => { rec.onstop = r; }); rec.stop(); await done;
  const size = files.reduce((a, f) => a + f.size, 0); // the same picks give the same name, so your work on them is found again
  return { file: new File(parts, `joined-${files.length}-${size}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type: type.split(';')[0] }), durs };
}
async function addPicked(fs) {
  const list = fs.filter(f => isVid(f) || isImg(f)), vids = list.filter(isVid).length;
  if (!vids || list.length < 2 || (!isTrend() && vids < 2)) return addMedia(fs);
  if (!window.MediaRecorder) { status('This phone can\'t join videos. Add one video.'); return; }
  let made = null; busy('Joining your videos…', 0);
  try { made = await joinMany(isTrend() ? list : list.filter(isVid), isTrend() ? (S.recipe === 'switch' ? 8 : 4) : 30); } catch (e) { console.warn('join failed', e); }
  busy(null); if (!made) { status('Those couldn\'t be joined. Add one video.'); return; }
  await addMedia([made.file], true); if (vFile !== made.file) return;
  if (isTrend()) { S.filmCuts = made.durs; persist(); recipeCuts(); rebuildTimeline(); geom(); sync(); } // a cut where each one ends
}
// ---- video to audio ----
function wavBlob(buf) {
  const ch = Math.min(2, buf.numberOfChannels), n = buf.length, v = new DataView(new ArrayBuffer(44 + n * ch * 2)), put = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  put(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const d = [...Array(ch)].map((_, c) => buf.getChannelData(c)); for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) v.setInt16(o, clamp(d[c][i], -1, 1) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}
async function m4aBlob(buf) {
  if (!window.AudioEncoder || !window.AudioData || !window.Mp4Muxer) return null;
  const ch = Math.min(2, buf.numberOfChannels), cfg = { codec: 'mp4a.40.2', sampleRate: buf.sampleRate, numberOfChannels: ch, bitrate: 160000 };
  if (!(await AudioEncoder.isConfigSupported(cfg)).supported) return null;
  const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), audio: { codec: 'aac', sampleRate: buf.sampleRate, numberOfChannels: ch }, fastStart: 'in-memory' });
  let bad = null; const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { bad = e; } }); enc.configure(cfg);
  for (let at = 0; at < buf.length; at += 4096) {
    const n = Math.min(4096, buf.length - at), data = new Float32Array(n * ch); for (let c = 0; c < ch; c++) data.set(buf.getChannelData(c).subarray(at, at + n), c * n);
    const a = new AudioData({ format: 'f32-planar', sampleRate: buf.sampleRate, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(at / buf.sampleRate * 1e6), data }); enc.encode(a); a.close();
  }
  await enc.flush(); enc.close(); if (bad) throw bad; muxer.finalize(); return new Blob([muxer.target.buffer], { type: 'audio/mp4' });
}
let sound = null; // made and waiting to be saved
async function soundFrom(f) {
  sound = null; $('qsave').hidden = true; busy('Getting the sound…', 0.4); status('Getting the sound…'); // the bar above is in the editor, this shows on the first screen
  try {
    ensureAC(); const buf = await ac.decodeAudioData(await f.arrayBuffer());
    let blob = null; try { blob = await m4aBlob(buf); } catch (e) { console.warn(e); }
    const kind = blob ? 'm4a' : 'wav'; blob = blob || wavBlob(buf);
    sound = { blob, name: `${f.name.replace(/\.\w{2,5}$/, '') || 'sound'}.${kind}` };
  } catch (e) { console.warn('no sound', e); }
  busy(null); $('qsave').hidden = !sound;
  status(sound ? 'The sound is ready. Tap “Save the sound”.' : 'No sound could be read from that video.');
}
$('qsound').addEventListener('click', () => { ensureAC(); $('fsound').click(); });
$('fsound').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) soundFrom(f); });
$('qsave').addEventListener('click', () => { if (sound) handOver(sound.blob, sound.name); });
