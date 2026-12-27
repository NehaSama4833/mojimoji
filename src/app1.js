
// =====================================================================
// screens: two doors -> set it up -> making it -> the editor -> saving
// =====================================================================
const TABS = ['trend', 'cap', 'style', 'meme', 'sound', 'look'], SIDE = ['vlog', 'set', 'make', 'save'], DOOR_TABS = { vlog: ['meme', 'sound', 'cap', 'style', 'look'], trend: ['trend', 'cap', 'sound', 'look'] };
const BEHIND_MORE = ['cap', 'style', 'look']; // a quick meme opens with memes and sound only
let more = false;
const wideQ = matchMedia('(min-width:760px),(min-width:560px) and (max-height:480px) and (orientation:landscape)'), phone = matchMedia('(pointer:coarse)').matches;
let vw = 'start', tab = '';
const isTrend = () => S.door === 'trend', allOpen = () => isTrend() || more || (words.length > 0 && !S.capOff);
const tabsNow = () => (DOOR_TABS[S.door] || DOOR_TABS.vlog).filter(k => allOpen() || !BEHIND_MORE.includes(k));
function show(v) {
  if (P.playing) pause();
  vw = v; document.body.dataset.view = v; $('toast').hidden = true;
  $('shome').hidden = v !== 'start'; $('squick').hidden = v !== 'quick'; $('sline').hidden = v !== 'line'; $('sideas').hidden = v !== 'ideas'; $('sfriend').hidden = v !== 'friend'; $('sbook').hidden = v !== 'book';
  if (v === 'line') lineStart();
  for (const k of SIDE) $('p-' + k).hidden = k !== v;
  if (v !== 'save') { $('outv').pause(); $('outv').hidden = true; }
  setDoor(); setTab(v === 'edit' ? tab : ''); $('egtag').hidden = !(v === 'set' && !ready());
  if (v === 'start') demo.go();
  if (v === 'start' || v === 'set') live();
  if (v === 'trends') { needSprites(); moveTiles(); }
  if (v === 'edit') { needSprites(); Promise.all([needWords(), needMine()]).then(() => { if (vw === 'edit') { renderMemes(); redraw(); } }); }
}
// the two doors have their own tools: nothing about trends shows up in a vlog, and no subtitles or memes in a trend
function setDoor() {
  const t = isTrend(); document.body.dataset.door = S.door; $('doorname').textContent = vw === 'start' || vw === 'quick' ? '' : t ? 'Trend' : 'Quick meme'; $('capname').textContent = t ? 'Words' : 'Captions';
  $(t ? 'capsome' : 'p-style').insertBefore($('placebox'), t ? $('lookhome') : $('placehome')); (t ? $('capsome') : $('p-style')).insertBefore($('wordlook'), t ? $('lookhome') : $('p-style').firstChild);
  $('placeh').textContent = t ? 'Where the words sit' : 'Place and size'; $('moreh').textContent = t ? 'More word tools' : 'More caption tools'; $('wordlookh').textContent = t ? 'How your words look' : 'How your captions look';
}
// on a phone the tools stay closed until one is tapped, so the video is big; on a wide screen one is always open
function setTab(t) {
  const ed = vw === 'edit'; if (ed && !isTrend() && BEHIND_MORE.includes(t)) more = true; // something asked for captions or looks
  const have = tabsNow(); $('t-more').hidden = !ed || allOpen();
  if (ed) { if (t && !have.includes(t)) t = ''; if (!t && wideQ.matches) t = have[0]; tab = t; }
  for (const k of TABS) { const on = ed && k === t; $('t-' + k).hidden = !have.includes(k); $('t-' + k).setAttribute('aria-selected', String(on)); $('p-' + k).hidden = !on; }
  document.body.classList.toggle('open', vw !== 'start' && vw !== 'quick' && vw !== 'line' && vw !== 'ideas' && vw !== 'friend' && vw !== 'book' && vw !== 'trends' && (!ed || !!t));
  $('panels').scrollTop = 0; fitCanvas(); if (pick && (!ed || t !== 'meme')) closePick();
  if (!ed) return;
  if (t === 'cap') renderLines();
  if (t === 'meme') renderMemes();
  if (t === 'trend') { needSprites(); moveTiles(); }
  sync(); thumbs();
}
$('t-more').addEventListener('click', () => { hint(''); setTab('cap'); });
for (const k of TABS) $('t-' + k).addEventListener('click', () => { if (tab !== k) hint(''); setTab(tab === k && !wideQ.matches ? '' : k); });
wideQ.addEventListener('change', () => setTab(tab));
// what to do next, under the big video. It can offer one button (on a wide screen it is a short note instead)
function hint(s, label, act) {
  const [p, b] = $('donehint').children; p.textContent = s; b.hidden = !label; b.textContent = label || ''; b.onclick = act ? () => { hint(''); act(); } : null;
  if (s && wideQ.matches) status(s, label, act);
}

let busyStop = null;
function busy(text, f, stop) { // progress on top of the video
  const b = $('busy');
  if (text == null) { b.hidden = true; busyStop = null; $('busybar').style.width = '0%'; return; }
  b.hidden = false; $('busytext').textContent = text; $('busybar').style.width = `${Math.round((f || 0) * 100)}%`;
  if (stop !== undefined) busyStop = stop;
  $('busystop').hidden = !busyStop;
}
$('busystop').addEventListener('click', () => busyStop?.());
function ask(text, yes) {
  return new Promise(res => {
    const d = $('ask'), end = v => { d.close(); res(v); };
    $('asktext').textContent = text; $('askyes').textContent = yes;
    $('askyes').onclick = () => end(true); $('askno').onclick = () => end(false); d.oncancel = () => res(false);
    d.showModal();
  });
}
async function keepAwake() { try { return await navigator.wakeLock?.request('screen'); } catch (e) { return null; } }
function redraw() { if (!P.playing && !exporting) renderStill(); }

// =====================================================================
// adding a video, photos or a song
// =====================================================================
document.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => $(b.dataset.pick).click()));
const isVid = f => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|mkv|3gp)$/i.test(f.name);
const isImg = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name);
function clearMedia() {
  if (P.playing) pause();
  vOK = false; vFile = null; srcKey = ''; vSound = null; vSoundKey = ''; srcW = srcH = srcDur = 0; pics = []; stills = []; stillsKey = '';
  for (const v of [vA, vB]) { v.removeAttribute('src'); v.load(); }
  outBlob = null; shots = []; dur = 0; P.t = 0; resetTrendState();
}
function clearSong() { aOK = false; songFile = null; songDur = 0; env = ons = beatEnv = null; audio.removeAttribute('src'); audio.load(); }
function openVideo(f) {
  return new Promise((res, rej) => {
    if (vURL) URL.revokeObjectURL(vURL);
    vURL = URL.createObjectURL(f); vFile = f; vOK = false; srcKey = `${f.name}|${f.size}`;
    const t = setTimeout(() => bad(), 20000);
    const off = () => { clearTimeout(t); vA.removeEventListener('loadedmetadata', good); vA.removeEventListener('error', bad); };
    const bad = () => { off(); rej(new Error('video')); };
    const good = async () => {
      off();
      if (!isFinite(vA.duration)) { // some recordings only know their length after a jump to the end
        await new Promise(r => { const d = () => { if (isFinite(vA.duration)) { vA.removeEventListener('durationchange', d); r(); } }; vA.addEventListener('durationchange', d); vA.currentTime = 1e7; setTimeout(r, 4000); });
      }
      srcW = vA.videoWidth; srcH = vA.videoHeight; srcDur = vA.duration;
      if (!srcW || !srcH || !isFinite(srcDur) || srcDur < 0.2) { rej(new Error('video')); return; }
      // phones only load the picture after a play, so play for a moment without sound
      for (const v of [vA, vB]) { v.muted = true; try { await Promise.race([v.play(), sleep(1200)]); } catch (e) {} v.pause(); }
      vA.currentTime = 0; vOK = true; res();
    };
    vA.addEventListener('loadedmetadata', good); vA.addEventListener('error', bad);
    for (const v of [vA, vB]) { v.src = vURL; v.load(); }
  });
}
async function loadPic(f) {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const iw = img.naturalWidth, ih = img.naturalHeight; if (!iw || !ih) throw new Error('empty');
    const k = Math.min(1, 1440 / Math.max(iw, ih)), c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(iw * k)); c.height = Math.max(2, Math.round(ih * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { c, w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}
async function loadPics(fs) {
  const use = fs.slice(0, 30), out = [];
  for (const f of use) { busy('Opening your photos…', out.length / use.length); try { out.push(await loadPic(f)); } catch (e) {} }
  busy(null);
  if (!out.length) status('These photos can\'t be opened here. Try JPG or PNG.');
  else if (fs.length > 30) status('I took the first 30 photos.');
  else if (out.length < use.length) status(`${use.length - out.length} of your photos couldn't be opened.`);
  return out;
}
// ---- the two doors ----
$('dmeme').addEventListener('click', () => show('quick'));
$('qback').addEventListener('click', () => show('start'));
$('qvideo').addEventListener('click', () => { S = startOver('vlog'); parse(); $('fvlog').click(); });
$('dtrend').addEventListener('click', () => { S = startOver('trend'); clearMedia(); clearSong(); parse(); show('trends'); });
$('galback').addEventListener('click', () => show('start'));
const startOver = door => (more = false, blankS({ door, style: door === 'vlog' ? 'karaoke' : 'none', lang: S.lang, tapLag: S.tapLag, snap: S.snap, script: S.script }));
for (const id of ['fvlog', 'fmedia']) $(id).addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; if (e.target.id === 'fmedia' && vw === 'set' && multi()) addMore(fs); else addPicked(fs); });
async function addMedia(fs, fresh) {
  const trend = isTrend(), back = trend || vw === 'quick' ? vw : 'start', vids = fs.filter(isVid), vid = vids[0], ph = fs.filter(f => isImg(f) && !isVid(f));
  if (!vid && !trend) { status(ph.length ? 'A quick meme needs a video. For photos, go to Trends.' : 'Pick a video.'); return; }
  if (!vid && !ph.length) { status('Pick a video or photos.'); return; }
  const key = vid ? `${vid.name}|${vid.size}` : `photos|${ph.length}|${ph.reduce((a, f) => a + f.size, 0)}`, kept = loadSaved(S.door);
  const again = !fresh && kept && kept.made && kept.forKey === key && (!trend || kept.recipe === S.recipe) && vw !== 'edit', old = S, name = vid ? vid.name : `${ph.length} photo${ph.length === 1 ? '' : 's'}`;
  clearMedia();
  S = again ? fromSaved(kept) : trend ? { ...S, forKey: key, forName: name, shots: null, shotsKey: '', switchAt: null, afterAt: null, revealAt: null, gate: [], filmCuts: [] } : { ...startOver('vlog'), forKey: key, forName: name }; if (!trend && !again && songFile) clearSong();
  parse(); if (!trend) { show('vlog'); $('p-vlog').hidden = true; } busy('Opening…', 0.3);
  try {
    if (ph.length && trend) pics = await loadPics(ph);
    if (vid) { busy('Opening your video…', 0.5); await openVideo(vid); }
    if (!ready()) throw new Error('photos');
  } catch (err) {
    busy(null); clearMedia(); S = old; parse(); show(back);
    if (vid) status('This video can\'t be opened in this browser. Try another one, or save it as an mp4 first.');
    return;
  }
  busy(null); geom(); undoHold = true; if (again) await refreshTrend(); else { rebuildTimeline(); geom(); seekOut(Math.min(1, dur / 3)); } undoHold = false; persist(); forgetUndo();
  if (vids.length > 1) status('One video at a time for now, so I took the first one.');
  if (again) { tab = ''; show('edit'); hint(S.sound !== 'video' && !aOK ? 'Your reel is back. Add your song again under Sound.' : 'Your reel is back, just as you left it.'); }
  else if (trend) { show('set'); syncSet(); } else askVlog();
}
$('fphotos').addEventListener('change', async e => {
  const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
  if (P.playing) pause();
  const got = await loadPics(fs); if (got.length) { pics = got; recipeCuts(); persist(); refreshTrend(); }
});
$('nophotos').addEventListener('click', () => { pics = []; recipeCuts(); persist(); refreshTrend(); });

let analysing = Promise.resolve(), wantSound = '';
$('fsong').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) takeSong(f); });
function takeSong(f) {
  if (P.playing) pause();
  if (hearing) audio.pause();
  if (aURL) URL.revokeObjectURL(aURL);
  aURL = URL.createObjectURL(f); aOK = false; songFile = f; audio.src = aURL; audio.load();
  if (S.songName !== f.name) { const d = S.songStart; S.songName = f.name; S.songStart = 0; if (d) S.times = S.times.map(t => t == null ? null : r3(t - d)); }
  if (wantSound) S.sound = wantSound; else if (S.sound === 'video') S.sound = S.capFrom === 'voice' ? 'both' : 'song'; // a talking video keeps its voice
  wantSound = ''; analysing = analyse(); persist(); sync(); syncSet();
}
audio.addEventListener('loadedmetadata', () => { songDur = audio.duration || 0; aOK = true; if (S.songStart > songDur) S.songStart = 0; sync(); drawTL(); });
audio.addEventListener('error', () => { if (!songFile) return; status('This song can\'t be opened. Try another file.'); songFile = null; aOK = false; if (vOK) S.sound = 'video'; sync(); syncSet(); });

// after a new video, photos or trend: rebuild the edit, and do any slow work the trend needs
let refreshing = 0;
async function refreshTrend() {
  const my = ++refreshing;
  if (P.playing) pause();
  resetTrendState(); rebuildTimeline(); geom(); seekOut(0); sync();
  if (vOK && S.trend === 'nest' && !pics.length && stillsKey !== srcKey) {
    await grabStills(); if (my !== refreshing) return;
    rebuildTimeline(); seekOut(0); sync();
  } else if (vOK && S.trend === 'switch' && !usePhotos() && S.afterAt == null) {
    await autoAfter(); if (my !== refreshing) return;
    rebuildTimeline(); seekOut(0); sync();
  } else if (videoCuts() && S.mode === 'auto' && !(S.shots && S.shotsKey === shotsKeyNow())) await autoCut(false);
  if (my === refreshing) thumbs();
}

// =====================================================================
// making it: a few steps that run by themselves
// =====================================================================
// what the language list shows: Hinglish is Hindi written in English letters
const langPick = () => S.lang === 'hi' && S.script !== 'deva' ? 'hinglish' : S.lang;
function askVlog() { $('lang1').value = langPick(); syncVlog(); show('vlog'); }
function syncVlog() { $('onceMB').textContent = earMB(); $('oncenote').hidden = earsReady(); }
$('vloggo').addEventListener('click', () => makeReel());
$('vlogself').addEventListener('click', () => { S.made = true; S.aspect = 'orig'; geom(); persist(); forgetUndo(); tab = ''; show('edit'); seekOut(0); hint('Pick a tool below to start.'); });
// ---- setting up a trend: pick it, then add what it needs ----
let filled = ''; // words a trend put in the box itself: another trend takes them out again, your own words stay
function fillWords(R) { const box = $('songwords'); if (box.value === filled) box.value = ''; filled = ''; if (R.fill && !box.value.trim()) box.value = filled = R.fill.replace('~', yearNow()).split('|').join('\n'); }
function pickTrendTile(k) { // clips and a song you added before stay in
  const { forKey, forName, songName, songStart } = S; S = startOver('trend'); if (ready()) Object.assign(S, { forKey, forName }); if (songFile) Object.assign(S, { songName, songStart, sound: 'song' });
  applyRecipe(k); S.minShots = RECIPES[k].shots || 0; fillWords(RECIPES[k]); parse(); if (ready()) { rebuildTimeline(); geom(); } show('set'); syncSet(); if (ready()) seekOut(Math.min(1, dur / 3)); }
function syncSet() { // what is in, and what is still missing
  if (vw !== 'set') return; sync(); const k = S.recipe, R = RECIPES[k], T = TRENDS[k], has = ready();
  $('seth').textContent = R.label; $('sethow').textContent = R.how || T.how; const one = /^A video/.test(R.need), ph = /hoto/.test(R.need);
  ideaShots(); syncFilm(); $('nmt').textContent = has ? S.forName : k === 'switch' ? 'Add 2 photos, or a video' : k === 'months' ? 'Add 12 photos, or a video' : one ? 'Add your video' : ph ? 'Add photos or a video' : 'Add a video or photos'; $('nms').textContent = has ? 'Tap to change it' : k === 'months' ? 'January first' : k === 'switch' ? 'The first is before, the second is after' : 'From your phone or computer'; $('nmedia').classList.toggle('ok', has);
  $('nss').textContent = songFile ? 'Tap to change it' : k === 'songgag' ? 'This trend needs one' : T && T.pair ? T.pair : 'A song, or a video with the song'; $('nsong').classList.toggle('ok', !!songFile);
  $('nwt').textContent = R.words ? 'Your words, one line at a time' : 'Words on top, if you want some'; $('songwords').placeholder = (R.say || 'wait for it|there it is').replace('~', yearNow()).split('|').join('\n'); $('egtag').hidden = has; $('setgo').disabled = !has || (k === 'songgag' && !songFile); syncPick(); if (!has) live();
}
$('setback').addEventListener('click', () => show('trends'));
$('setgo').addEventListener('click', () => {
  const rows = $('songwords').value.split('\n').map(s => s.trim()).filter(Boolean);
  if (rows.length) { S.capFrom = 'typed'; setLines(rows.map(r => ({ ws: r.split(/\s+/).map(w => ({ w })) }))); } else if (words.length) setLines([]);
  makeReel().then(() => { if (words.length && songFile && vw === 'edit') status('Words not on the beat?', 'Match them', () => { setTab('cap'); startTap(null, 'word'); }); });
});
let making = false, skipNow = null;
// ---- files dropped on the page, on a computer: they go where they belong, and the browser never opens them instead ----
const hasFiles = e => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files'), dropMark = on => document.body.classList.toggle('drop', on);
addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); dropMark(['start', 'quick', 'vlog', 'set', 'edit'].includes(vw)); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) dropMark(false); });
addEventListener('drop', e => {
  if (!hasFiles(e)) return; e.preventDefault(); dropMark(false); if (making || !$('busy').hidden) return;
  const fs = [...e.dataTransfer.files], seen = fs.filter(f => isVid(f) || isImg(f)), song = fs.find(f => !seen.includes(f) && (/^audio\//.test(f.type) || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name)));
  if (vw === 'start' || vw === 'quick') { if (seen.some(isVid)) { S = startOver('vlog'); parse(); addMedia(seen); } else status(seen.length ? 'A quick meme needs a video. For photos, go to Trends.' : 'Pick Trends or Quick meme first.'); }
  else if (vw === 'vlog') { if (seen.length) addMedia(seen); }
  else if (vw === 'trends') status('Pick a trend first, then drop your files.');
  else if (vw === 'set' || vw === 'edit') { if (song) takeSong(song); if (seen.length && vw === 'set') addMedia(seen); else if (seen.length) status('Press New to start with another video.'); else if (!song) status('This file can\'t be used here.'); }
});
async function makeReel() {
  if (making || !ready()) return;
  making = true; undoHold = true; const trend = isTrend(), R = RECIPES[S.recipe], cap = $('gcap').checked, cut = $('gcut').checked;
  S.made = true; S.aspect = '9:16'; if (!trend) { S.capOff = !cap; more = false; S.trend = 'none'; S.posAll = null; S.posMine = false; S.linePos = []; S.sound = 'video'; S.mode = 'asis'; }
  const plan = (!trend
    ? [['Listen to your voice', async () => { geom(); const r = await writeFromVoice(); if (r === true) { S.style = 'karaoke'; S.pos = 'bottom'; S.kChunk = 'line'; } return r; }],
      cut && ['Cut out the pauses', async () => { if (!S.talk.length) return 'No talking found, so nothing was cut.'; const q = pausesOut(); if (q < 0.7) return 'You hardly pause, so nothing was cut.'; S.mode = 'tight'; rebuildTimeline(); await sleep(350); return true; }],
      ['Look for your reactions', async () => { S.reactMemes = true; return srcDur > 180 ? 'Skipped, because your video is longer than 3 minutes.' : findReactions(); }],
      ['Add memes and zooms', async () => { S.memeLevel = 'lots'; await Promise.all([needWords(), needMine(), sleep(300)]); return true; }]]
    : [songFile && ['Listen for the beat', async () => { prog('', 0.3); await analysing; return beatEnv ? true : 'No clear beat found, so it uses a steady one.'; }],
      [vOK && !pics.length ? (R.cut ? 'Pick your best moments' : 'Put your video in') : 'Put your photos in', async () => { S.sound = songFile ? 'song' : vOK ? 'video' : 'song'; recipeCuts(); await refreshTrend(); await sleep(300); return true; }],
      words.length && ['Put your words on the beat', async () => { spreadAll(true); await sleep(300); return true; }]]).filter(Boolean);
  const ol = $('msteps'); ol.textContent = '';
  const rows = plan.map(([t]) => { const li = document.createElement('li'); li.append(t, document.createElement('small')); li.lastChild.hidden = true; ol.append(li); return li; });
  $('makebar').style.width = '0%'; show('make'); seekOut(0);
  const lock = await keepAwake(); let missed = '';
  for (let i = 0; i < plan.length; i++) {
    const li = rows[i], small = li.lastChild; li.className = 'now'; let live = true;
    const note = s => { small.hidden = !s; small.textContent = s || ''; }, skip = new Promise(r => { skipNow = () => r('Skipped.'); });
    prog = (text, f) => { if (!live) return; if (text) note(text); if (f != null) $('makebar').style.width = `${(i + clamp(f, 0, 1)) / plan.length * 100}%`; };
    let r; try { r = await Promise.race([plan[i][1](), skip]); } catch (e) { console.warn('step failed', e); r = 'This didn\'t work this time.'; }
    live = false; stopEars(); scanStop = true;
    li.className = r === true ? 'ok' : 'no'; note(r === true ? '' : r); if (r !== true && !missed) missed = r;
    $('makebar').style.width = `${(i + 1) / plan.length * 100}%`;
  }
  prog = (text, f) => busy(text, f); skipNow = null;
  try { await lock?.release(); } catch (e) {}
  if (missed) await sleep(900);
  rebuildTimeline(); geom(); undoHold = false; persist(); forgetUndo(); making = false;
  tab = ''; show('edit'); seekOut(0);
  const m = trend ? 0 : memeEvents().filter(e => e.how !== 'mini').length, bits = [words.length && !S.capOff ? `${nLines} caption${nLines === 1 ? '' : 's'}` : '', m ? `${m} meme${m === 1 ? '' : 's'}` : ''].filter(Boolean);
  if (trend) hint(R.words && !words.length ? 'This trend needs your words.' : 'Done. Press play to watch it.', R.words && !words.length ? 'Add words' : '', R.words && !words.length ? () => setTab('cap') : null);
  else hint(!words.length && missed ? missed : `Done${bits.length ? `, with ${bits.join(' and ')}` : ''}. Press play to watch it.`);
}
$('makeskip').addEventListener('click', () => skipNow?.());

// =====================================================================
// captions from the voice in the video
// =====================================================================
const here = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
// two sizes of the caption maker: 'small' is good at Hinglish (169 MB, once). 'base' (43 MB) is only for a phone with little memory, or when the
// good one made this page crash before: the 'trying' note is still there then, because a page that closes normally takes it away
const store1 = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
if (store1.get('mojimoji-ears-trying')) { store1.set('mojimoji-ears-trying', null); store1.set('mojimoji-ears-max', 'base'); }
addEventListener('pagehide', () => store1.set('mojimoji-ears-trying', null));
const earSize = () => store1.get('mojimoji-ears-max') === 'base' || (navigator.deviceMemory && navigator.deviceMemory < 4) ? 'base' : 'small';
const earsReady = () => store1.get('mojimoji-ears') === (earSize() === 'small' ? '2' : '1'), earMB = () => earSize() === 'small' ? 170 : 43;
let ear = null;
function stopEars() { ear?.(); }
function listen(pcm, lang, letters, size, onState) { // runs beside the page, so the page stays smooth; the memory is given back at the end
  return new Promise((res, rej) => {
    const w = new Worker(here + 'speech/worker.js', { type: 'module' });
    const end = (f, v) => { if (!ear) return; ear = null; w.terminate(); f(v); };
    ear = () => end(res, null);
    w.onmessage = e => { const m = e.data; if (m.type === 'done') end(res, m); else if (m.type === 'error') end(rej, new Error(m.message)); else onState(m); };
    w.onerror = e => { e.preventDefault?.(); end(rej, new Error(e.message || 'start')); };
    w.postMessage({ type: 'run', pcm, language: lang, letters, size }, [pcm.buffer]);
  });
}
async function to16k(ab) { // one channel at 16 kHz, the way the caption maker wants it
  const n = Math.max(1, Math.ceil(ab.duration * 16000));
  try {
    const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, n, 16000), s = o.createBufferSource();
    s.buffer = ab; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0).slice();
  } catch (e) { // some browsers don't offer that speed: average the samples by hand
    const r = ab.sampleRate / 16000, out = new Float32Array(n), C = ab.numberOfChannels;
    for (let c = 0; c < C; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) { const a = Math.floor(i * r), b = Math.max(a + 1, Math.floor((i + 1) * r)); let x = 0; for (let j = a; j < b; j++) x += d[j] || 0; out[i] += x / (b - a) / C; } }
    return out;
  }
}
async function writeFromVoice() { // true when the captions are in, or a sentence that says why not
  prog('Getting the sound out of your video…', 0.02);
  const ab = await decodeVideoSound();
  if (!ab) return 'This video has no sound I can read, so there are no memes on words.';
  const pcm = await to16k(ab), mb = x => Math.round(x / 1e6); let base = 0.06, m, size = earSize();
  const hear = () => listen(pcm.slice(), S.lang, S.script, size, st => {
      if (st.type === 'download') { base = 0.45; prog(`Getting the caption maker, only this once: ${mb(st.done)} of ${mb(st.total)} MB`, 0.04 + 0.38 * st.done / st.total); }
      else if (st.type === 'prepare') { prog('Getting ready to listen…', base); store1.set('mojimoji-ears', size === 'small' ? '2' : '1'); if (size === 'small') store1.set('mojimoji-ears-trying', '1'); }
      else if (st.type === 'listen') prog(st.text ? `“${st.text.split(/\s+/).slice(-8).join(' ')}…”` : 'Listening to you…', base + (1 - base) * st.p);
  });
  try {
    try { m = await hear(); }
    catch (e) { // not enough memory for the good one: the light one still works
      if (size === 'base' || /old-browser|download|fetch|network|load failed|cut off/i.test(String(e && e.message))) throw e;
      console.warn('trying the light caption maker', e); store1.set('mojimoji-ears-max', 'base'); size = 'base'; base = 0.06; m = await hear();
    } finally { store1.set('mojimoji-ears-trying', null); }
  } catch (e) {
    console.warn('captions failed', e); const s = String(e && e.message);
    if (/old-browser/.test(s)) return 'This browser is too old for the caption maker. Update it, or type the words under More.';
    if (/download|fetch|network|load failed|cut off/i.test(s)) return 'The caption maker didn\'t download. Check your internet, then try again under More.';
    return 'The caption maker couldn\'t start on this device. You can type the words under More instead.';
  }
  if (!m) return 'Stopped. You can do this later under More.';
  for (const x of m.words) if (x.hi && !/[\u0900-\u097f]/.test(x.w)) { x.w = respell(x.w, x.p); x.p = Math.min(1, x.p * 1.7); } // Hinglish has many right spellings, so it always sounds less sure
  const L = toLines(m.words);
  if (!L.length) return 'I didn\'t hear any talking, so there are no memes on words.';
  const seg = [];
  for (const x of m.words) { const l = seg[seg.length - 1]; if (l && x.t0 - l[1] < 0.45) l[1] = Math.max(l[1], r3(x.t1)); else seg.push([r3(x.t0), r3(x.t1)]); }
  for (const x of L.flat()) if (/[\u0900-\u097f]/.test(x.w)) { x.o = x.w; if (S.script === 'latin') x.w = respell(hinglish(x.w), 0.5); }
  S.talk = seg; S.capFrom = 'voice'; S.linePos = []; setLines(L.map(ws => ({ ws })));
  return true;
}
// words -> short captions: a new one at every pause and full stop, and long sentences split where it reads well
const WEAK = new Set('a an the to of in on at for and or but my your his her our their is are was were i you he she it we they this that with if so as be aur ki lekin agar jo phir ye yeh wo woh mera meri mere apna apni apne ek bahut toh main'.split(' '));
function toLines(ws) {
  const out = []; let cur = [];
  ws.forEach((x, i) => { cur.push(x); const nx = ws[i + 1]; if (!nx || /[.!?…。！？।]["”’)]*$/.test(x.w) || nx.t0 - x.t1 > 0.45) { out.push(...splitLong(cur)); cur = []; } });
  const bare = s => s.replace(/^["“”‘(\[–—-]+(?=\S)/, '').replace(/[.,;:"”)\]–—。，।-]+$/, '');
  // how sure it is of each word. The first word of a sentence and little words always score low, so those don't count
  const sure = x => { const i = ws.indexOf(x); return i === 0 || /[.!?]$/.test(ws[i - 1].w) || WEAK.has(clean(x.w)) ? 1 : r3(x.p); };
  return out.map(l => l.map(x => ({ w: bare(x.w), vt: r3(x.t0), vd: r3(Math.max(0.08, x.t1 - x.t0)), c: sure(x) })).filter(x => x.w)).filter(l => l.length);
}
function splitLong(l) {
  const n = l.length, best = [0], from = [0];
  for (let i = 1; i <= n; i++) {
    best[i] = 1e9; const end = l[i - 1], gap = i < n ? l[i].t0 - end.t1 : 1;
    const brk = i < n ? (/[,;:]$/.test(end.w) ? -0.35 : 0) + (gap > 0.2 ? -0.3 : 0) + (WEAK.has(clean(end.w)) ? 0.3 : 0) : 0;
    for (let j = i - 1, ch = 0; j >= 0 && i - j <= 6; j--) {
      ch += l[j].w.length + 1; if (ch > 32 && i - j > 1) break;
      const c = best[j] + ((ch - 20) / 20) ** 2 + (i - j === 1 && n > 1 ? 0.7 : 0) + brk;
      if (c < best[i]) { best[i] = c; from[i] = j; }
    }
  }
  const out = []; for (let i = n; i > 0; i = from[i]) out.unshift(l.slice(from[i], i));
  return out;
}

// =====================================================================
// the words: each caption is a line of words, and every word has its time
// =====================================================================
function parse() {
  const ls = S.lyrics.split('\n').map(s => s.trim()).filter(Boolean);
  words = []; ls.forEach((l, li) => l.split(/\s+/).forEach(w => words.push({ w, line: li }))); nLines = ls.length;
  const fit = (a, d) => Array.from({ length: words.length }, (_, i) => typeof a[i] === 'number' && isFinite(a[i]) ? a[i] : d);
  S.times = fit(S.times, null); S.vt = fit(S.vt, null); S.vd = fit(S.vd, null); S.conf = fit(S.conf, 1);
  S.orig = Array.from({ length: words.length }, (_, i) => typeof S.orig[i] === 'string' ? S.orig[i] : '');
  if (selI >= words.length) selI = -1;
}
function getLines() {
  const L = [];
  words.forEach((x, i) => { (L[x.line] || (L[x.line] = { ws: [], pos: S.linePos[x.line] || null })).ws.push({ w: x.w, t: S.times[i], vt: S.vt[i], vd: S.vd[i], c: S.conf[i], o: S.orig[i] }); });
  return L;
}
function setLines(L) {
  L = L.filter(l => l.ws.length); const f = L.flatMap(l => l.ws);
  S.lyrics = L.map(l => l.ws.map(x => x.w).join(' ')).join('\n');
  S.times = f.map(x => x.t ?? null); S.vt = f.map(x => x.vt ?? null); S.vd = f.map(x => x.vd ?? null); S.conf = f.map(x => x.c ?? 1); S.orig = f.map(x => x.o || '');
  S.linePos = L.map(l => l.pos || null);
  if (!f.length) { S.capFrom = ''; S.linePos = []; }
  parse(); retime();
}
function putTime(i, st) { // word i starts at this moment of the song
  S.times[i] = st == null ? null : r3(st);
  if (st == null || S.vt[i] == null || !shots.length) return;
  const t = st - S.songStart, sh = shots[shotAt(clamp(t, 0, dur))]; if (!isPic(sh)) S.vt[i] = r3(srcTime(sh, t));
}
function lineFirst(li) { return words.findIndex(w => w.line === li); }
function lineIdx(li) { const a = []; words.forEach((w, i) => { if (w.line === li) a.push(i); }); return a; }
function lineText(li) { const t = lineIdx(li).map(i => words[i].w).join(' '); return S.lower ? t.toLowerCase() : t; }
// where a caption starts and ends in the edit (null when that moment was cut out)
function lineSpan(li) {
  const T = lineIdx(li).filter(i => S.times[i] != null); if (!T.length) return null;
  const a = Math.min(...T.map(i => S.times[i])), k = T.reduce((p, q) => S.times[q] >= S.times[p] ? q : p);
  return [a - S.songStart, S.times[k] - S.songStart, staysOn(k) ? Math.max(dur, S.times[k] - S.songStart + 0.3) : S.times[k] - S.songStart + holdFor(k)];
}
// changed text keeps its timing: words that stay keep their time, new ones share the gap they were put in
function remap(old, toks, room = 1e9) {
  const n = old.length, m = toks.length, V = old.some(x => x.vt != null), T = x => V ? x.vt : x.t;
  const give = (w, t, d) => ({ w, t: V ? null : t, vt: V ? t : null, vd: V ? d : null, c: 1 });
  if (n === m) return toks.map((w, i) => ({ ...old[i], w, c: w === old[i].w ? old[i].c : 1, o: w === old[i].w ? old[i].o : '' }));
  const A = old.map(x => clean(x.w)), B = toks.map(clean), D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = A[i] === B[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  const out = new Array(m); let gi = 0, gj = 0;
  const fill = (i1, j1) => {
    const c = j1 - gj; if (!c) return;
    if (c === i1 - gi) { for (let k = 0; k < c; k++) out[gj + k] = { ...old[gi + k], w: toks[gj + k], c: 1, o: '' }; return; }
    const before = gi > 0 ? old[gi - 1] : null, nx = i1 < n ? old[i1] : null, last = gi < i1 ? old[i1 - 1] : null;
    let a = gi < i1 ? T(old[gi]) : before && T(before) != null ? T(before) + (before.vd ?? 0.3) : null, b = nx ? T(nx) : null;
    if (a == null && b == null) { for (let k = 0; k < c; k++) out[gj + k] = give(toks[gj + k], null, null); return; }
    if (a == null) a = Math.max(0, b - c * 0.3);
    if (b == null) b = Math.min(room, Math.max(last && T(last) != null ? T(last) + (last.vd ?? 0.3) : a, a + c * 0.28));
    if (b - a < c * 0.12 && before && T(before) != null) a = T(before) + (b - T(before)) / (c + 1); // no room: share the time of the word before
    const st = Math.max(0.05, (b - a) / c); for (let k = 0; k < c; k++) out[gj + k] = give(toks[gj + k], r3(a + k * st), r3(st));
  };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { fill(i, j); out[j] = { ...old[i], w: toks[j] }; i++; j++; gi = i; gj = j; }
    else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++;
  }
  fill(n, m); return out;
}

// ---- the list of captions ----
let selL = -1, nowL = -1, typing = false;
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function renderLines() {
  if (vw !== 'edit' || tab !== 'cap') return;
  const has = words.length > 0;
  $('capnone').hidden = has || typing; $('typebox').hidden = !typing; $('capsome').hidden = !has || typing;
  const tr = isTrend(); $('hearme').hidden = !vOK || tr; $('typeme').classList.toggle('go', !vOK || tr); $('typeme').lastChild.textContent = tr ? 'Type your words' : 'Type them myself'; $('capnote').textContent = tr ? 'Tap a line to fix it.' : 'Tap a caption to fix it.';
  for (const el of document.querySelectorAll('[data-typed]')) el.hidden = S.capFrom === 'voice'; $('wordlook').hidden = tr && !!RECIPES[S.recipe]?.style;
  $('hearnote').textContent = tr ? 'One line at a time. After that you can tap along with the song.' : vOK ? (earsReady() ? 'It listens on your device. Nothing is uploaded.' : `The first time, it downloads a caption maker of about ${earMB()} MB. It listens on your device, so nothing is uploaded.`) : 'Captions from your voice need a video.';
  $('voicerow').hidden = !vOK || tr; $('scriptrow').hidden = !S.orig.some(Boolean); $('fixrow').hidden = tr || S.capFrom !== 'voice'; $('timenote').hidden = S.capFrom === 'voice'; $('timeq').textContent = useSong() ? 'Words not on time with the song?' : 'Words not on time?';
  const box = $('lines'), tools = $('ltools'); $('capsome').append(tools); tools.hidden = true; box.textContent = ''; nowL = -1;
  if (selL >= nLines) selL = -1;
  if (!has || typing) return;
  getLines().forEach((l, li) => {
    const row = mk('div', 'cl'), sp = lineSpan(li), time = mk('button', 'ct', sp ? fmt(Math.floor(sp[0]), 0) : 'cut'), inp = mk('input');
    time.setAttribute('aria-label', `Go to caption ${li + 1}`); time.addEventListener('click', () => { pickLine(li); });
    inp.value = l.ws.map(x => x.w).join(' '); inp.setAttribute('aria-label', `Caption ${li + 1}`); inp.autocomplete = 'off'; inp.enterKeyHint = 'done';
    inp.addEventListener('focus', () => pickLine(li));
    inp.addEventListener('change', () => editLine(li, inp));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    row.append(time, inp);
    if (l.ws.some(x => x.c < 0.35)) { // words it wasn't sure about: tap to hear them
      const ck = mk('button', 'ck'); ck.append(mk('span', '', 'check')); ck.setAttribute('aria-label', `Not sure about caption ${li + 1}. Tap to hear it`);
      ck.addEventListener('click', () => { const L = getLines(); L[li].ws.forEach(x => { x.c = 1; }); setLines(L); ck.remove(); pickLine(li); if (sp) peek(sp[0] - 0.15, sp[2]); });
      row.append(ck);
    }
    box.append(row);
  });
  if (selL >= 0) { box.children[selL].append(tools); tools.hidden = false; }
  markLine(P.t);
}
function pickLine(li) {
  selL = li; const row = $('lines').children[li]; if (!row) return;
  row.append($('ltools')); $('ltools').hidden = false;
  if (P.playing) pause();
  const sp = lineSpan(li); if (sp) seekOut(sp[1] + 0.06);
}
function editLine(li, inp) {
  const L = getLines(), l = L[li]; if (!l) return;
  const toks = inp.value.trim().split(/\s+/).filter(Boolean);
  if (toks.join(' ') === l.ws.map(x => x.w).join(' ')) return;
  if (!toks.length) { lineTool('del'); return; }
  const nx = L[li + 1] && L[li + 1].ws[0]; l.ws = remap(l.ws, toks, nx ? (nx.vt ?? nx.t ?? 1e9) - 0.05 : 1e9);
  setLines(L); persist(); redraw(); inp.closest('.cl').querySelector('.ck')?.remove();
}
$('ltools').addEventListener('click', e => {
  const b = e.target.closest('[data-l]'); if (!b || selL < 0) return;
  const inp = $('lines').children[selL]?.querySelector('input'), caret = inp ? inp.selectionStart : 0; if (inp) editLine(selL, inp);
  lineTool(b.dataset.l, inp ? inp.value.slice(0, caret).trim().split(/\s+/).filter(Boolean).length : 0);
});
function lineTool(a, caret) {
  const L = getLines(), l = L[selL]; if (!l) return;
  if (a === 'play') { const sp = lineSpan(selL); if (sp) peek(sp[0] - 0.15, sp[2]); else status('This part of the video was cut out.'); return; }
  if (a === 'early' || a === 'late') { const d = a === 'early' ? -0.1 : 0.1; for (const x of l.ws) { if (x.vt != null) x.vt = Math.max(0, r3(x.vt + d)); if (x.t != null) x.t = r3(x.t + d); } }
  else if (a === 'split') {
    if (l.ws.length < 2) { status('This caption is only one word.'); return; }
    const n = caret > 0 && caret < l.ws.length ? caret : Math.ceil(l.ws.length / 2);
    L.splice(selL, 1, { ws: l.ws.slice(0, n), pos: l.pos }, { ws: l.ws.slice(n), pos: l.pos });
  } else if (a === 'join') { if (!L[selL + 1]) { status('There is no caption after this one.'); return; } l.ws.push(...L[selL + 1].ws); L.splice(selL + 1, 1); }
  else if (a === 'del') { L.splice(selL, 1); status('Caption deleted.', 'Undo', undo); }
  setLines(L); if (a === 'del') selL = -1;
  persist(); renderLines(); sync();
  const sp = selL >= 0 && lineSpan(selL); if (sp) seekOut(sp[1] + 0.06); else redraw();
}
function markLine(t) { // the caption being said lights up in the list
  if (vw !== 'edit' || tab !== 'cap') return;
  const st = t + S.songStart, k = curWord(st), li = k >= 0 && !overAt(k, st) ? words[k].line : -1; if (li === nowL) return;
  const rows = $('lines').children; rows[nowL]?.classList.remove('now'); rows[li]?.classList.add('now'); nowL = li;
  if (P.playing && rows[li] && !$('p-cap').contains(document.activeElement)) rows[li].scrollIntoView({ block: 'nearest' });
}
$('addline').addEventListener('click', () => {
  if (P.playing) pause();
  const L = getLines(), t = P.t + S.songStart, sh = shots[shotAt(P.t)], V = S.capFrom === 'voice' && sh && !isPic(sh);
  const ws = ['new', 'caption'].map((w, k) => ({ w, t: r3(t + k * 0.3), vt: V ? r3(srcTime(sh, P.t + k * 0.3)) : null, vd: V ? 0.4 : null, c: 1 }));
  let at = L.findIndex(l => { const x = l.ws.find(q => q.t != null); return x && x.t > t; }); if (at < 0) at = L.length;
  L.splice(at, 0, { ws }); selL = at; setLines(L); persist(); renderLines(); sync(); seekOut(P.t + 0.35);
  const inp = $('lines').children[at].querySelector('input'); inp.focus({ preventScroll: false }); inp.select();
});
const openTyping = () => { typing = true; $('lyrics').value = S.lyrics; renderLines(); $('lyrics').focus(); };
$('typeme').addEventListener('click', openTyping); $('typeagain').addEventListener('click', openTyping);
$('typeno').addEventListener('click', () => { typing = false; renderLines(); });
$('typedone').addEventListener('click', () => {
  typing = false;
  const rows = $('lyrics').value.split('\n').map(s => s.trim()).filter(Boolean).map(s => s.split(/\s+/)), old = getLines().flatMap(l => l.ws), pos = S.linePos.slice();
  if (!rows.length) { clearCaps(); return; }
  if (old.some(x => x.t != null || x.vt != null)) { const f = remap(old, rows.flat()); let i = 0; setLines(rows.map((r, li) => ({ ws: r.map(() => f[i++]), pos: pos[li] }))); }
  else { S.capFrom = 'typed'; S.capOff = false; setLines(rows.map(r => ({ ws: r.map(w => ({ w })) }))); spreadAll(true); }
  persist(); renderLines(); sync(); redraw(); thumbs();
});
$('capshow').addEventListener('change', e => { S.capOff = !e.target.checked; persist(); sync(); redraw(); thumbs(); });
function clearCaps() { setLines([]); S.posAll = null; selL = -1; persist(); renderLines(); sync(); redraw(); }
$('clearcaps').addEventListener('click', () => { clearCaps(); status('All captions removed.', 'Undo', undo); });
async function hearNow() {
  if (!vOK || making || ear) return;
  if (P.playing) pause();
  busy('Getting started…', 0, stopEars); const lock = await keepAwake(), r = await writeFromVoice(); busy(null); try { await lock?.release(); } catch (e) {}
  if (r === true) {
    S.capOff = false;
    if (S.style === 'none') { S.style = 'karaoke'; if (!S.posMine) S.pos = 'bottom'; }
    status(`${nLines} caption${nLines === 1 ? '' : 's'} written. Tap one to fix it.`);
  } else status(r);
  persist(); renderLines(); sync(); redraw(); thumbs();
}
$('hearme').addEventListener('click', hearNow); $('hearagain').addEventListener('click', hearNow);
(() => {
  const LANGS = 'en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt haw ln ha ba su'.split(' ');
  let dn = null; try { dn = new Intl.DisplayNames(['en'], { type: 'language' }); } catch (e) {}
  const name = c => { if (c === 'hinglish') return 'Hinglish (Hindi in English letters)'; if (c === 'hi') return 'Hindi (हिंदी letters)'; try { return dn.of(c) || c; } catch (e) { return c; } }, sels = [$('lang'), $('lang1')];
  const add = (v, t) => { for (const sel of sels) { const o = mk('option', '', t); o.value = v; sel.append(o); } };
  const mine = [...new Set([...(navigator.languages || []).map(l => l.slice(0, 2)), 'en', 'hi', 'mr'])].filter(c => LANGS.includes(c));
  add('auto', 'Find it by itself'); mine.splice(0, mine.length, 'hinglish', 'en', 'hi', ...mine.filter(c => c !== 'en' && c !== 'hi')); mine.forEach(c => add(c, name(c)));
  LANGS.filter(c => !mine.includes(c)).map(c => [c, name(c)]).sort((a, b) => a[1].localeCompare(b[1])).forEach(([c, n]) => add(c, n));
  for (const sel of sels) sel.addEventListener('change', () => { const v = sel.value; S.lang = v === 'hinglish' ? 'hi' : v; S.script = v === 'hi' ? 'deva' : 'latin'; persist(); sync(); });
})();
