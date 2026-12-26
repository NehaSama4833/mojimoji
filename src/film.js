// =====================================================================
// film inside the trend: each shot says what to do, counts 3-2-1, records, and goes on to the next
// =====================================================================
// what to film for each trend. months needs 12 photos, so it isn't filmed
const FILM = {
  dream: ['Sing or move to your song, close to the camera'],
  brat: ['Look at the camera', 'Walk like you own it', 'Your best side'],
  wordflash: ['Your face, close up', 'Something around you', 'You, walking'], hardedit: ['You, looking serious', 'Your hands doing something', 'Walk up to the camera'],
  scrap: ['Your room or your desk', 'What you ate', 'You, or your people'], switch: ['Before: how it was', 'After: how it is now'], paper: ['Your face', 'Something you love', 'Wave bye'],
  nest: ['Your face, close up', 'The place you are in', 'Out of the window'], reveal: ['Start very close on something, then move back slowly'], negative: ['Look at the camera', 'Turn away, then look back'],
  wrapped: ['One thing from today', 'One more thing', 'Your face'], typewriter: ['Anything you did today'], window: ['You, sitting still'], songgag: ['Do your normal thing', 'Now go wild', 'Normal again'],
  slowmo: ['Jump, spin or throw something'], xmastree: ['Smile at the camera']
};
let film = null; // what is being filmed now
const canFilm = () => !!FILM[S.recipe];
function filmPlan() {
  const mine = ideaNow && ideaNow.key === S.recipe ? ideaNow.shots : null, shots = (mine || FILM[S.recipe]).slice(0, S.recipe === 'switch' ? 2 : 4);
  const lines = $('songwords').value.split('\n').filter(s => s.trim()).length, total = clamp(lines * 1.3, 8, 16); // long enough to read your words
  return { shots, len: clamp(Math.round(total / shots.length * 2) / 2, S.recipe === 'songgag' ? 3 : 2.5, 8) };
}
function filmScreen(state) { // ready, count, rec, app (your camera app), busy
  const f = film, n = f.shots.length, i = Math.min(f.i, n - 1); $('film').dataset.state = state;
  $('fnum').textContent = `Shot ${i + 1} of ${n} · ${f.len} seconds`; $('fdo').textContent = f.shots[i];
  $('fstart').hidden = state !== 'ready'; $('fstart').textContent = f.i ? `Film shot ${i + 1}` : 'Start'; $('fapp').hidden = state !== 'app'; $('fapp').textContent = `Film shot ${i + 1}`;
  $('fflip').hidden = !(state === 'ready' && !f.i); $('fagain').hidden = !(f.i && (state === 'ready' || state === 'app')); $('fview').hidden = !f.stream; $('fbig').textContent = ''; $('fbar').style.width = '0%';
}
async function openCamera(f) {
  const want = { facingMode: f.facing, width: { ideal: 720 }, height: { ideal: 1280 } };
  f.stream?.getTracks().forEach(t => t.stop()); f.stream = null;
  try { f.stream = await navigator.mediaDevices.getUserMedia({ video: want, audio: true }); }
  catch (e) { f.stream = await navigator.mediaDevices.getUserMedia({ video: want }); } // no microphone: film without sound
  if (film !== f) { f.stream.getTracks().forEach(t => t.stop()); return; }
  const v = $('fview'); v.srcObject = f.stream; v.classList.toggle('mirror', f.facing === 'user'); await v.play().catch(() => {});
}
const RESUME = 'mojimoji-film';
async function openFilm() {
  if (film) return; const f = film = { ...filmPlan(), i: 0, facing: 'user', durs: [], files: [], parts: [], stream: null, rec: null };
  $('film').hidden = false; filmScreen('busy'); $('fmsg').textContent = 'Opening the camera…';
  // inside Claude, saying yes to the camera reloads the page: keep what you were making
  try { sessionStorage.setItem(RESUME, JSON.stringify({ recipe: S.recipe, words: $('songwords').value, idea: ideaNow })); } catch (e) {}
  let live = false;
  if (window.MediaRecorder && navigator.mediaDevices?.getUserMedia) { try { await openCamera(f); live = true; } catch (e) { console.warn('no camera here', e.name); } }
  try { sessionStorage.removeItem(RESUME); } catch (e) {}
  if (film !== f) return;
  $('fmsg').textContent = live ? 'Set up your shot, then tap.' : 'The camera can\'t open inside this page, so use your camera app. One shot at a time.';
  filmScreen(live ? 'ready' : 'app');
}
function closeFilm() {
  const f = film; film = null; if (!f) return; try { if (f.rec && f.rec.state !== 'inactive') f.rec.stop(); } catch (e) {} f.stream?.getTracks().forEach(t => t.stop()); $('fview').srcObject = null; $('film').hidden = true;
}
async function filmShot() {
  const f = film; if (!f) return; filmScreen('count'); $('fmsg').textContent = 'Get ready…';
  for (const n of [3, 2, 1]) { $('fbig').textContent = n; tryOut('pop'); await sleep(1000); if (film !== f) return; }
  try {
    if (!f.rec) {
      const type = MIMES.find(m => MediaRecorder.isTypeSupported(m)); f.rec = new MediaRecorder(f.stream, type ? { mimeType: type, videoBitsPerSecond: 6e6 } : {});
      f.rec.ondataavailable = e => { if (e.data.size) f.parts.push(e.data); }; f.rec.start();
    } else f.rec.resume(); // one recording, paused between shots, so there is nothing to join afterwards
  } catch (e) { console.warn(e); f.rec = null; $('fmsg').textContent = 'This phone can\'t record here, so use your camera app.'; f.stream.getTracks().forEach(t => t.stop()); f.stream = null; f.i = 0; f.durs = []; filmScreen('app'); return; }
  filmScreen('rec'); $('fmsg').textContent = 'Recording'; const t0 = performance.now(); let t = 0;
  while (t < f.len) { $('fbig').textContent = Math.ceil(f.len - t); $('fbar').style.width = `${t / f.len * 100}%`; await sleep(100); if (film !== f) return; t = (performance.now() - t0) / 1000; }
  f.rec.pause(); f.durs.push(r3(t)); f.i++; tryOut('ding');
  if (f.i < f.shots.length) { $('fmsg').textContent = 'Got it. Next one.'; filmScreen('ready'); return; }
  filmScreen('busy'); $('fmsg').textContent = 'All filmed. Making your reel…';
  const done = new Promise(r => { f.rec.onstop = r; }); f.rec.stop(); await done; if (film !== f) return;
  const type = (f.rec.mimeType || 'video/webm').split(';')[0];
  useFilm(new File(f.parts, `film-${Date.now()}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type }), f.durs);
}
// ---- with the phone's own camera app: one file for each shot, cut to length and joined here ----
const clipLength = file => blobLength(file).then(d => isFinite(d) ? d : 0);
async function gotClip(file) {
  const f = film; if (!f) return; const d = await clipLength(file); if (film !== f) return;
  if (d < 0.5) { $('fmsg').textContent = 'That one didn\'t work. Film it again.'; return; }
  f.files.push(file); f.durs.push(r3(Math.min(d, f.len))); f.i++;
  if (f.i < f.shots.length) { $('fmsg').textContent = 'Got it. Next one.'; filmScreen('app'); return; }
  if (f.files.length === 1) { useFilm(f.files[0], f.durs); return; }
  filmScreen('busy'); $('fmsg').textContent = 'Putting your shots together. Keep this screen open.';
  try { const out = await joinClips(f); if (film === f && out) useFilm(out, f.durs); }
  catch (e) { console.warn('join failed', e); if (film !== f) return; f.i = 0; f.files = []; f.durs = []; filmScreen('app'); $('fmsg').textContent = 'The shots couldn\'t be joined on this phone. Film one video with your camera app and add it instead.'; }
}
async function joinClips(f) {
  const cvs = mk('canvas'); cvs.width = 720; cvs.height = 1280; const g = cvs.getContext('2d');
  ensureAC(); await ac.resume(); const out = ac.createMediaStreamDestination(), type = MIMES.find(m => MediaRecorder.isTypeSupported(m));
  const rec = new MediaRecorder(new MediaStream([...cvs.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 6e6 }), parts = [];
  rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  for (let i = 0; i < f.files.length; i++) {
    const v = document.createElement('video'), url = URL.createObjectURL(f.files[i]); v.playsInline = true; v.src = url;
    try {
      await new Promise((yes, no) => { v.onloadeddata = yes; v.onerror = no; setTimeout(no, 15000); v.load(); });
      try { ac.createMediaElementSource(v).connect(out); await v.play(); } catch (e) { v.muted = true; await v.play(); }
      const draw = () => drawCover(g, v, v.videoWidth, v.videoHeight, 0, 0, 720, 1280); draw();
      if (rec.state === 'inactive') rec.start(); else rec.resume();
      const t0 = performance.now(); while (!v.ended && v.currentTime < f.durs[i] && performance.now() - t0 < f.durs[i] * 1000 + 8000) { draw(); $('fbar').style.width = `${(i + v.currentTime / f.durs[i]) / f.files.length * 100}%`; await sleep(30); if (film !== f) return null; }
      rec.pause(); v.pause();
    } finally { URL.revokeObjectURL(url); }
  }
  const done = new Promise(r => { rec.onstop = r; }); rec.stop(); await done;
  return new File(parts, `film-${Date.now()}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type: type.split(';')[0] });
}
// ---- the filmed video goes into the trend, and the trend opens finished ----
async function useFilm(file, durs) {
  closeFilm(); await addMedia([file], true); if (!vOK || vFile !== file) return;
  S.filmCuts = durs.slice(); persist();
  if ($('setgo').disabled) { syncSet(); status('Filmed. Add your song, then tap Make it.'); } else $('setgo').click();
}
function syncFilm() { $('filmgo').hidden = !canFilm(); }
$('filmgo').addEventListener('click', () => { ensureAC(); openFilm(); });
$('fstart').addEventListener('click', () => { ensureAC(); filmShot(); });
$('fapp').addEventListener('click', () => { ensureAC(); $('fcap').click(); });
$('fcap').addEventListener('change', e => { const x = e.target.files[0]; e.target.value = ''; if (x) gotClip(x); });
$('fflip').addEventListener('click', async () => { const f = film; if (!f) return; f.facing = f.facing === 'user' ? 'environment' : 'user'; try { await openCamera(f); } catch (e) { $('fmsg').textContent = 'The other camera didn\'t open.'; } });
$('fagain').addEventListener('click', () => { closeFilm(); openFilm(); });
$('fclose').addEventListener('click', closeFilm);
document.addEventListener('visibilitychange', () => { if (document.hidden && film && film.stream && ['count', 'rec'].includes($('film').dataset.state)) { closeFilm(); status('Filming stopped, because you left the screen.'); } });
setTimeout(() => { // back after the reload that allowing the camera causes
  let w = null; try { w = JSON.parse(sessionStorage.getItem(RESUME) || 'null'); sessionStorage.removeItem(RESUME); } catch (e) {}
  if (!w || !RECIPES[w.recipe]) return; S = startOver('trend'); ideaNow = w.idea; $('songwords').value = w.words; pickTrendTile(w.recipe); status('Now tap “Film it now” again.');
}, 0);
