// =====================================================================
// meme from one line: "me before viva" -> 4 choices -> picture, sticker or short video. No AI
// =====================================================================
// words -> three faces, a thing to hold, a card, a stamp and a sound. The first line that matches wins
const HINTS = [
  ['viva exam exams test paper pariksha interview presentation quiz', 'sweat dead think', '📝', 'load', 'HELP', 'drum'],
  ['result results marks fail failed backlog kt cgpa', 'cry dead palm', '😭', 'news', 'RIP', 'womp'],
  ['assignment deadline submission project homework padhai study syllabus', 'dead sweat palm', '📚', 'error', 'KAL SE', 'wrong'],
  ['salary paisa paise money broke rent udhaar fees shopping', 'cry rich think', '💸', 'error', 'GARIB', 'womp'],
  ['sleep neend alarm sleepy soja nap', 'sleepy dead palm', '😴', 'battery', '5 MIN', 'cricket'],
  ['monday morning class lecture office college late', 'palm sleepy sweat', '⏰', 'battery', 'NAHI', 'wrong'],
  ['food hungry bhook bhukh pizza maggi mess khana biryani chai momos', 'love happy shock', '🍕', 'ach', 'YUM', 'ding'],
  ['crush love date pyaar pyar ex', 'love sweat cry', '❤️', 'news', 'OH NO', 'harp'],
  ['friend friends dost yaar party birthday holiday weekend chutti fest trip farewell', 'party laugh cool', '🎉', 'ach', 'LEGEND', 'tada'],
  ['angry gussa traffic fight', 'angry palm sus', '😡', 'error', 'BAS', 'boom'],
  ['rain rains raining baarish barish', 'happy love sleepy', '🌧️', 'news', 'WAH', 'harp'],
  ['phone wifi net internet battery charger network', 'dead angry cry', '📱', 'battery', 'RIP', 'womp'],
  ['mom mum mummy dad papa boss sir maam teacher prof parents', 'sus sweat shock', '👀', 'news', 'PAKDE GAYE', 'scratch'],
  ['gym diet workout running', 'sweat dead cool', '🏋️', 'ach', 'KAL SE', 'drum']
].map(([w, m, e, card, stamp, snd]) => ({ w: new Set(w.split(' ')), m: m.split(' '), e, card, stamp, snd }));
const SMALL = new Set('a an the me my i we you is am are was be to of in on at for and or but with when before after during se ka ki ke ko mein hai hu hoon main mera meri the'.split(' '));
function moodsFor(line) {
  const ws = plain(line.replace(PICT, ' ')).split(/\s+/).filter(Boolean), typed = line.match(PICT)?.[0];
  const hit = HINTS.find(h => ws.some(w => h.w.has(w)));
  if (hit) return typed ? { ...hit, e: typed } : hit;
  let e = typed; // no line of the table: ask the word list, a word that says a lot first
  if (!e) { const found = ws.filter(w => !SMALL.has(w) && !TOO_COMMON.has(w)).map(lookWord).filter(x => x && x.ok); e = (found.find(x => x.strong) || found[0])?.e[0]; }
  const mood = forEmoji(MOOD_FOR, e), rest = ['shock', 'sus', 'laugh', 'think', 'cool', 'palm']; let n = 0; for (const c of line) n = (n * 31 + c.codePointAt(0)) >>> 0;
  const m = [...new Set([mood, ...rest.map((x, i) => rest[(n + i) % rest.length])].filter(Boolean))].slice(0, 3);
  return { m, e: e || '👀', card: ['news', 'ach', 'load'][n % 3], stamp: ['SAME', 'TRUE', 'BRUH'][n % 3], snd: 'boing' };
}
// the four choices. Each is drawn on a square 1000 wide
const LINE_BG = [PINK, VIO, SUN, INK];
// old-movie scenes for the line: first the ones whose words are in it, then the ones that suit its mood
const MOOD_SCENE = { dead: ['tears', 'drama'], cry: ['crying', 'tears'], sweat: ['hurt', 'drama', 'awkward'], think: ['quiet', 'stare', 'judging'], palm: ['judging', 'stare'], sus: ['sideeye', 'peek', 'awkward'], shock: ['hurt', 'stare', 'blast'], angry: ['glare', 'blast'], love: ['tears', 'cute', 'quiet'], happy: ['hello', 'dance'], party: ['dance', 'hello'], laugh: ['smug', 'dance', 'eating'], cool: ['smug', 'stare'], sleepy: ['quiet', 'waiting'], rich: ['smug', 'dance'] };
function scenesFor(line, hint) {
  const all = [...MY.values()].filter(m => m.stock); if (!all.length) return [];
  const t = ` ${plain(line)} `, hit = all.filter(m => [m.when, ...(m.also || [])].some(w => t.includes(` ${plain(w)} `)));
  const mood = hint.m.flatMap(x => MOOD_SCENE[x] || []).map(n => all.find(m => m.id === `scene-${n}`)).filter(Boolean);
  let n = 0; for (const c of line) n = (n * 31 + c.codePointAt(0)) >>> 0;
  return [...new Set([...hit, ...mood, ...all.map((_, i) => all[(n + i) % all.length])])].slice(0, 4);
}
function sceneArt(g, c, t) { // the classic meme: your line on white, the scene under it
  const M = c.scene, at = M.frames.length > 1 ? Math.max(0, M.ends.findIndex(e => e > t % M.len)) : 0, img = M.frames[at];
  g.save(); g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1000);
  let fs = 84, rows; for (;; fs -= 4) { g.font = `700 ${fs}px "Archivo Narrow", "Arial Narrow", sans-serif`; rows = ['']; for (const w of c.line.split(' ')) { const r = rows[rows.length - 1], x = r ? `${r} ${w}` : w; if (r && g.measureText(x).width > 920) rows.push(w); else rows[rows.length - 1] = x; } if (fs <= 36 || (rows.length <= 3 && rows.every(r => g.measureText(r).width <= 920))) break; }
  const top = Math.max(200, rows.length * fs * 1.1 + 70);
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; rows.forEach((r, i) => g.fillText(r, 500, top / 2 + (i - (rows.length - 1) / 2) * fs * 1.1, 940));
  drawCover(g, img, img.width, img.height, 0, top, 1000, 1000 - top); g.restore();
}
function lineArt(g, c, t, k) { // k: canvas pixels for one unit, for the shadows
  if (c.scene) { sceneArt(g, c, t); return; }
  const face = (mood, x, y, s, e, text) => { g.save(); g.translate(x, y); g.scale(s, s); moji(g, mood, t, e, text); g.restore(); };
  const card = (name, x, y, text, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); CARDS[name].draw(g, 1.2, 60, { text, k, W: 1000, H: 1000 }); g.restore(); };
  const H = c.hint;
  if (c.n === 0) face(H.m[0], 500, 440, 2.1, '', c.line);
  else if (c.n === 1) { face(H.m[1 % H.m.length], 500, 590, 1.9, H.e); card('pov', 500, 170, c.line); }
  else if (c.n === 2) { face(H.m[2 % H.m.length], 500, 330, 1.7); card(H.card, 500, H.card === 'error' ? 730 : 760, c.line); }
  else { face(H.m[0], 500, 540, 1.9); card('pov', 500, 165, c.line); card('stamp', 560, 830, H.stamp, 0.85); }
}
function linePicture(c, t, w, h) { // with its background; taller than wide: the square sits in the middle
  const cvs = mk('canvas'); cvs.width = w; cvs.height = h; drawLine(cvs, c, t); return cvs;
}
function drawLine(cvs, c, t) {
  const g = cvs.getContext('2d'), w = cvs.width, h = cvs.height, k = w / 1000;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c.scene ? INK : LINE_BG[c.n]; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, 0, (h - w) / 2); lineArt(g, c, t, k);
}
function lineSticker(c) { // no background: draw it with room around, cut to what was drawn, and fit that into 512 x 512
  const big = mk('canvas'); big.width = big.height = 1400; const g = big.getContext('2d', { willReadFrequently: true }); g.translate(200, 200); lineArt(g, c, 1.2, 1);
  const d = g.getImageData(0, 0, 1400, 1400).data; let x0 = 1400, y0 = 1400, x1 = 0, y1 = 0;
  for (let y = 0; y < 1400; y++) for (let x = 0; x < 1400; x++) if (d[(y * 1400 + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = 496 / Math.max(bw, bh), out = mk('canvas'); out.width = out.height = 512;
  out.getContext('2d').drawImage(big, x0, y0, bw, bh, (512 - bw * s) / 2, (512 - bh * s) / 2, bw * s, bh * s); return out;
}
const pngOf = c => new Promise((yes, no) => c.toBlob(b => b ? yes(b) : no(new Error('no picture')), 'image/png'));

// ---- the 3 second video ----
function lineSound(name, sr) { // 3 seconds with the sound near the start
  const out = new Float32Array(sr * 3), b = sndBuffer(name, sr); if (b) { const d = b.getChannelData(0), at = Math.round(sr * 0.1); for (let i = 0; i < d.length && at + i < out.length; i++) out[at + i] = d[i] * (SND_GAIN[name] ?? 0.55); } return out;
}
async function lineMp4(c) {
  if (!window.VideoEncoder || !window.AudioEncoder || !window.Mp4Muxer) return null;
  const W = 720, H = 1280, fps = 30; let vcfg = null, acfg = null, amux = '';
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42001f']) { const cfg = { codec, width: W, height: H, bitrate: 4e6, framerate: fps, avc: { format: 'avc' } }; if ((await VideoEncoder.isConfigSupported(cfg)).supported) { vcfg = cfg; break; } }
  for (const [codec, mux, sr] of [['mp4a.40.2', 'aac', 48000], ['mp4a.40.2', 'aac', 44100], ['opus', 'opus', 48000]]) { const cfg = { codec, sampleRate: sr, numberOfChannels: 2, bitrate: 128000 }; if ((await AudioEncoder.isConfigSupported(cfg)).supported) { acfg = cfg; amux = mux; break; } }
  if (!vcfg || !acfg) return null;
  const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: fps }, audio: { codec: amux, sampleRate: acfg.sampleRate, numberOfChannels: 2 }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let bad = null;
  const aenc = new AudioEncoder({ output: (x, m) => muxer.addAudioChunk(x, m), error: e => { bad = e; } }); aenc.configure(acfg);
  const sr = acfg.sampleRate, pcm = lineSound(c.hint.snd, sr);
  for (let o = 0; o < pcm.length; o += 1024) { const part = pcm.subarray(o, o + 1024), n = part.length, d = new Float32Array(n * 2); d.set(part, 0); d.set(part, n); const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / sr * 1e6), data: d }); aenc.encode(ad); ad.close(); }
  await aenc.flush(); aenc.close();
  const venc = new VideoEncoder({ output: (x, m) => muxer.addVideoChunk(x, m), error: e => { bad = e; } }); venc.configure(vcfg);
  const cvs = linePicture(c, 0, W, H);
  for (let i = 0; i < fps * 3 && !bad; i++) { drawLine(cvs, c, i / fps); const f = new VideoFrame(cvs, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); venc.encode(f, { keyFrame: i % fps === 0 }); f.close(); while (venc.encodeQueueSize > 8) await sleep(5); }
  await venc.flush(); venc.close(); if (bad) throw bad;
  muxer.finalize(); return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
}
async function lineRecord(c) { // where mp4 can't be made: record the canvas while it plays
  const mime = window.MediaRecorder && MIMES.find(m => MediaRecorder.isTypeSupported(m)), cvs = linePicture(c, 0, 720, 1280);
  if (!mime || !cvs.captureStream) throw new Error('no video');
  ensureAC(); await ac.resume(); const vs = cvs.captureStream(30), out = ac.createMediaStreamDestination(), rec = new MediaRecorder(new MediaStream([...vs.getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: mime, videoBitsPerSecond: 4e6 });
  const parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; const done = new Promise(r => { rec.onstop = r; });
  rec.start(); startSound(ac, c.hint.snd, out, ac.currentTime + 0.1, ac.destination); const t0 = performance.now();
  for (let t = 0; t < 3; t = (performance.now() - t0) / 1000) { drawLine(cvs, c, t); await sleep(33); }
  rec.stop(); await done; vs.getTracks().forEach(x => x.stop());
  return { blob: new Blob(parts, { type: mime.split(';')[0] }), ext: mime.includes('mp4') ? 'mp4' : 'webm' };
}

// ---- the screen ----
let ownScene = null, lineList = [], linePick = -1, lineVideo = null, lineTimer = 0, lineBusy = false;
const lineCanvases = () => [...$('lgrid').querySelectorAll('canvas')];
function lineTick() { // the faces move a little
  if (vw !== 'line' || !lineList.length) { clearInterval(lineTimer); lineTimer = 0; return; }
  if (!document.hidden && !lineBusy) lineCanvases().forEach((cvs, i) => drawLine(cvs, lineList[i], performance.now() / 1000 % 60 + 1));
}
function lineStart() { if (lineList.length && !lineTimer && !stillQ.matches) lineTimer = setInterval(lineTick, 90); }
async function makeLine() {
  const line = $('line').value.trim().replace(/\s+/g, ' '); if (!line) { status('Type one line first.'); $('line').focus(); return; }
  if (lineBusy) return; lineBusy = true; $('line').blur(); $('lgo').disabled = true;
  await Promise.all([needWords(), document.fonts?.load('400 64px Anton').catch(() => {}), document.fonts?.load('700 40px "Archivo Narrow"').catch(() => {}), needScenes()]);
  const hint = moodsFor(line), sc = scenesFor(line, hint); if (ownScene) sc.splice(0, 0, ownScene); lineList = [0, 1, 2, 3].map(n => ({ n, line, hint, scene: sc[n] })); linePick = -1; lineVideo = null;
  const box = $('lgrid'); box.textContent = '';
  lineList.forEach((c, i) => { const b = mk('button'), cvs = mk('canvas'); cvs.width = cvs.height = 360; b.setAttribute('aria-label', `Choice ${i + 1}: ${line}`); b.setAttribute('aria-pressed', 'false'); b.append(cvs); b.addEventListener('click', () => pickLine(i)); box.append(b); drawLine(cvs, c, 1.2); });
  $('lhint').hidden = false; $('lsave').hidden = true; lineBusy = false; $('lgo').disabled = false; lineStart();
}
function pickLine(i) {
  if (lineBusy) return; linePick = i; lineVideo = null; $('lvideo').textContent = 'Save 3 second video';
  [...$('lgrid').children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
  $('lsave').hidden = false; tryOut(lineList[i].hint.snd); $('lsave').scrollIntoView({ block: 'nearest', behavior: stillQ.matches ? 'auto' : 'smooth' });
}
async function saveStill(sticker) {
  if (lineBusy || linePick < 0) return; const c = lineList[linePick];
  try { await handOver(await pngOf(sticker ? lineSticker(c) : linePicture(c, 1.2, 1080, 1080)), sticker ? 'mojimoji-sticker.png' : 'mojimoji-meme.png'); }
  catch (e) { console.warn(e); status('That didn\'t work. Try again.'); }
}
async function saveLineVideo() {
  if (lineBusy || linePick < 0) return;
  if (lineVideo) { await handOver(lineVideo.blob, `mojimoji-meme.${lineVideo.ext}`); return; }
  lineBusy = true; ensureAC(); const b = $('lvideo'); b.textContent = 'Making the video…';
  const c = lineList[linePick];
  try {
    let got = null; try { got = await lineMp4(c); } catch (e) { console.warn('mp4 failed, recording instead', e); }
    lineVideo = got || await lineRecord(c); b.textContent = 'Tap to save the video'; // a second tap, so that the phone allows the share screen
  } catch (e) { console.warn(e); b.textContent = 'Save 3 second video'; status('The video couldn\'t be made here. Save the picture instead.'); }
  lineBusy = false;
}
$('lgo').addEventListener('click', makeLine);
$('lown').addEventListener('click', () => $('flown').click());
$('flown').addEventListener('change', async e => { // your own meme picture, GIF or clip goes first
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { ownScene = await makeMine(f, false); } catch (err) { console.warn('own meme', err); status('That file can\'t be opened here.'); }
  busy(null); if (ownScene && $('line').value.trim()) await makeLine(); else if (ownScene) status('Got it. Now type your line.');
});
$('line').addEventListener('keydown', e => { if (e.key === 'Enter') makeLine(); });
$('lpicture').addEventListener('click', () => saveStill(false));
$('lsticker').addEventListener('click', () => saveStill(true));
$('lvideo').addEventListener('click', saveLineVideo);
$('qline').addEventListener('click', () => { show('line'); if (!lineList.length) $('line').focus(); });
$('lback').addEventListener('click', () => show('quick'));
