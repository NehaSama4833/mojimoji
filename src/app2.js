
// =====================================================================
// where the song starts
// =====================================================================
function setSS(v) {
  S.songStart = Math.round(clamp(v, 0, Math.max(0, songDur - 1 || 600)) * 100) / 100;
  if (usePhotos() || S.trend === 'nest') rebuildTimeline(); else retime();
  buildSparks(); persist('ss'); sync(); redraw(); drawTL();
}
$('ss').addEventListener('input', e => { if (P.playing) pause(); setSS(+e.target.value); });
document.querySelectorAll('[data-ss]').forEach(b => b.addEventListener('click', () => setSS(S.songStart + +b.dataset.ss)));
let hearing = false;
$('hear').addEventListener('click', async () => {
  if (hearing) { audio.pause(); return; }
  if (P.playing) pause();
  ensureAC(); gateReset(); setSongLevel(1); audio.playbackRate = 1; audio.currentTime = S.songStart;
  try { await audio.play(); } catch (e) { return; }
  hearing = true; $('hear').textContent = 'Stop'; $('setss').hidden = false;
});
$('setss').addEventListener('click', () => { const t = audio.currentTime - 0.15; audio.pause(); setSS(t); });
audio.addEventListener('pause', () => { if (hearing) { hearing = false; $('hear').textContent = 'Listen'; $('setss').hidden = true; } });

// =====================================================================
// timing typed words: spread them out, or tap along
// =====================================================================
let tapMode = 'word', lineT = [], tapArmed = false, tapFrom = 0;
function snapNear(t, r) {
  if (!ons || !S.snap || r <= 0) return t;
  const c = Math.round(t / HOP), n = Math.max(1, Math.round(r / HOP));
  let best = -1, bi = -1;
  for (let i = c - n; i <= c + n; i++) { if (i < 1 || i >= ons.length) continue; const v = ons[i] * (1 - 0.4 * Math.abs(i - c) / n); if (v > best) { best = v; bi = i; } }
  return best > 0.25 ? bi * HOP : t;
}
function layoutLine(li, a, b) {
  const ids = lineIdx(li); if (!ids.length) return;
  const step = b == null ? 0.32 : clamp((b - a) * 0.8 / ids.length, 0.12, 0.55);
  let prev = -Infinity;
  ids.forEach((i, k) => {
    let t = a + k * step;
    if (k > 0) t = snapNear(t, Math.min(0.08, step * 0.4));
    if (t <= prev + 0.06) t = prev + 0.06;
    putTime(i, t); prev = t;
  });
}
function spreadAll(quiet) {
  if (!words.length || !ready()) return;
  const a = 0.3, b = Math.max(a + 1, dur - 0.8), per = (b - a) / nLines;
  for (let li = 0; li < nLines; li++) layoutLine(li, S.songStart + a + li * per, S.songStart + a + (li + 1) * per);
  if (quiet === true) return;
  persist(); renderLines(); sync(); redraw(); status('Your captions are spread over the whole video.', 'Undo', undo);
}
function openTap() { $('tappad').hidden = false; updTap(); $('tapbtn').focus({ preventScroll: true }); }
function startTap(li, mode = 'word') {
  if (!words.length || !ready()) return;
  tapMode = mode; lineT = [];
  let from = 0;
  if (mode === 'line') { tapI = 0; S.times = S.times.map(() => null); }
  else {
    tapI = li == null ? 0 : lineFirst(li);
    if (tapI > 0) { let pt = null; for (let i = tapI - 1; i >= 0; i--) if (S.times[i] != null) { pt = S.times[i]; break; } const at = pt ?? S.times[tapI]; from = at == null ? 0 : Math.max(0, at - S.songStart - 1.2); }
  }
  if (P.playing) pause();
  tapFrom = from; tapArmed = true; seekOut(from); openTap();
}
function tapTotal() { return tapMode === 'line' ? nLines : tapMode === 'gate' ? Infinity : words.length; }
function startGate() {
  if (!ready() || !shots.length) return;
  if (P.playing) pause();
  tapMode = 'gate'; gateOpen = null; gateNew = []; tapI = 0; tapFrom = 0; tapArmed = true; seekOut(0); openTap();
}
function finishGate() {
  if (tapArmed) return; // never started: keep what was there
  if (gateOpen != null) { gateNew.push([gateOpen, Math.max(gateOpen + 0.1, dur)]); gateOpen = null; }
  S.gate = mergeGate(gateNew).map(([a, b]) => [Math.round(a * 100) / 100, Math.round(b * 100) / 100]);
  status(S.gate.length ? `The song now plays in ${S.gate.length} part${S.gate.length === 1 ? '' : 's'}.` : 'Nothing was tapped, so the song stays silent.');
}
function stopTap() {
  if (gateTapping()) finishGate();
  else if (S.times.every(t => t == null)) { retime(); if (S.times.every(t => t == null)) spreadAll(true); } // stopped before the first tap
  tapI = -1; tapArmed = false; $('tappad').hidden = true; pause(); persist(); renderLines(); sync(); redraw();
}
function updTap() {
  if (tapI < 0) return;
  const tw = $('tapword'), say = (a, b, c) => { tw.textContent = a; tw.classList.toggle('long', a.length > 14); $('tapsub').textContent = b; $('tapcount').textContent = c; };
  if (tapMode === 'gate') {
    if (tapArmed) say('Tap to start', 'Then tap each time the song should start or stop', '');
    else say(gateOpen == null ? 'Song on' : 'Song off', gateOpen == null ? 'Tap when the song should start' : 'Tap when the song should stop', `${gateNew.length} part${gateNew.length === 1 ? '' : 's'} so far`);
  } else if (tapArmed) say('Tap to start', tapMode === 'line' ? 'Then tap each time a caption should start' : 'Then tap on every word', tapMode === 'line' ? `${nLines} captions` : `${words.length} words`);
  else if (tapI >= tapTotal()) say('Done', '', '');
  else if (tapMode === 'line') say(lineText(tapI), tapI + 1 < nLines ? `Tap when you hear this. Next: ${lineText(tapI + 1)}` : 'Tap when you hear this. It\'s the last one', `${tapI + 1} of ${nLines}`);
  else { const w = words[tapI], rest = words.filter((x, i) => x.line === w.line && i > tapI).map(x => x.w).slice(0, 4).join(' '); say(S.lower ? w.w.toLowerCase() : w.w, rest ? `Then: ${rest}` : 'Last word of this caption', `${tapI + 1} of ${words.length}`); }
}
function doTap() {
  if (tapI < 0 || tapI >= tapTotal()) return;
  if (tapArmed) { tapArmed = false; updTap(); play(tapFrom, tapMode === 'gate' ? 1 : S.tapSpeed).then(ok => { if (!ok) { tapArmed = true; updTap(); } }); return; }
  if (!P.playing) return;
  if (tapMode === 'gate') {
    const t = clamp(clockT() - S.tapLag * (P.rate || 1), 0, dur);
    if (gateOpen == null) gateOpen = t; else { if (t > gateOpen + 0.05) gateNew.push([gateOpen, t]); gateOpen = null; }
    setGate(clockT(), true); updTap(); return;
  }
  let st = snap(songNow() - S.tapLag * (P.rate || 1));
  if (tapMode === 'line') {
    if (tapI > 0 && lineT[tapI - 1] != null && st <= lineT[tapI - 1] + 0.15) st = lineT[tapI - 1] + 0.15;
    lineT[tapI] = st;
    if (tapI > 0) layoutLine(tapI - 1, lineT[tapI - 1], st);
    layoutLine(tapI, st, null);
  } else {
    for (let i = tapI - 1; i >= 0; i--) if (S.times[i] != null) { if (st <= S.times[i]) st = S.times[i] + 0.03; break; }
    putTime(tapI, st);
  }
  tapI++; updTap();
  if (tapI >= tapTotal()) setTimeout(() => { if (tapI >= tapTotal()) { stopTap(); status('All timed. Press play to check it.'); } }, 900);
}
$('tapbtn').addEventListener('pointerdown', e => { if (tapArmed) return; e.preventDefault(); doTap(); });
$('tapbtn').addEventListener('click', () => { if (tapArmed) doTap(); });
$('tapbtn').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) doTap(); } });
$('tapline').addEventListener('click', () => startTap(null, 'line'));
$('tapgo').addEventListener('click', () => startTap(null, 'word'));
$('spread').addEventListener('click', spreadAll);
$('tapstop').addEventListener('click', stopTap);

// ---- the strip where words can be dragged in time ----
function tlSize() {
  const r = tl.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (tl.width !== w || tl.height !== h) { tl.width = w; tl.height = h; }
  return { w, h, dpr };
}
new ResizeObserver(() => drawTL()).observe(tl);
function drawTL(t) {
  if (!tl.offsetParent) return; // not on screen
  const { w, h, dpr } = tlSize(); if (t === undefined) t = P.t;
  const span = S.zoom, t0 = t - span / 2, px = w / span, css = getComputedStyle(document.documentElement), probe = getComputedStyle($('p-cap'));
  const ink = probe.color, mute = getComputedStyle($('capnote')).color, card = getComputedStyle(tl).backgroundColor;
  tctx.clearRect(0, 0, w, h);
  if (env) {
    tctx.fillStyle = mute; tctx.globalAlpha = 0.45; const mid = h * 0.62, amp = h * 0.3;
    for (let x = 0; x < w; x += 2 * dpr) {
      const vt = t0 + x / px; if (vt < 0 || (dur && vt > dur)) continue;
      const j = Math.round((vt + S.songStart) / HOP); if (j < 0 || j >= env.length) continue;
      const a = Math.max(1 * dpr, env[j] * amp); tctx.fillRect(x, mid - a, 1.4 * dpr, a * 2);
    }
    tctx.globalAlpha = 1;
  }
  tctx.fillStyle = 'rgba(128,128,128,.28)';
  if (t0 < 0) tctx.fillRect(0, 0, -t0 * px, h);
  if (dur && t0 + span > dur) tctx.fillRect((dur - t0) * px, 0, w, h);
  if (shots.length > 1) { tctx.fillStyle = '#d4512f'; for (const s of shots) { const x = (s.out - t0) * px; if (s.out > 0 && x >= 0 && x <= w) tctx.fillRect(x - dpr, h - 24 * dpr, 2 * dpr, 16 * dpr); } }
  tctx.fillStyle = mute; tctx.font = `${13 * dpr}px Roboto, sans-serif`; tctx.textBaseline = 'bottom';
  for (let s = Math.ceil(t0); s <= t0 + span; s++) { if (s < 0) continue; const x = (s - t0) * px; tctx.fillRect(x, h - 6 * dpr, 1 * dpr, 6 * dpr); tctx.fillText(fmt(s, 0), x + 3 * dpr, h - 1 * dpr); }
  tctx.textBaseline = 'top'; tctx.font = `500 ${14 * dpr}px Roboto, sans-serif`;
  words.forEach((wd, i) => {
    const st = S.times[i]; if (st == null) return;
    const x = (st - S.songStart - t0) * px; if (x < -80 * dpr || x > w + 40 * dpr) return;
    const on = i === selI, rowY = (i % 2 ? 26 : 4) * dpr, label = wd.w.length > 10 ? wd.w.slice(0, 9) + '…' : wd.w, lw = tctx.measureText(label).width + 10 * dpr;
    tctx.fillStyle = on ? '#d4512f' : ink; tctx.fillRect(x, rowY, 2 * dpr, h - rowY - 18 * dpr); tctx.fillRect(x, rowY, lw, 20 * dpr);
    tctx.fillStyle = on ? '#0d0e0a' : card; tctx.fillText(label, x + 5 * dpr, rowY + 3 * dpr);
  });
  tctx.fillStyle = '#d4512f'; tctx.fillRect(w / 2 - 1 * dpr, 0, 2 * dpr, h);
}
let drag = null;
tl.addEventListener('pointerdown', e => {
  const r = tl.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr, w = tl.width;
  const t = P.t, span = S.zoom, t0 = t - span / 2, px = w / span; let hit = -1, bd = 16 * dpr;
  words.forEach((wd, i) => {
    const st = S.times[i]; if (st == null) return;
    const mx = (st - S.songStart - t0) * px, rowY = (i % 2 ? 26 : 4) * dpr, lw = (Math.min(wd.w.length, 10) * 8 + 12) * dpr;
    const inLabel = x >= mx && x <= mx + lw && y >= rowY && y <= rowY + 22 * dpr, d = Math.abs(x - mx);
    if (inLabel) { hit = i; bd = -1; } else if (bd > 0 && d < bd) { hit = i; bd = d; }
  });
  if (P.playing) pause();
  tl.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, startX: x, word: hit, t0w: hit >= 0 ? S.times[hit] : 0, vt: t, moved: false, px };
  selI = hit; drawTL();
});
tl.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const r = tl.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, x = (e.clientX - r.left) * dpr, dx = (x - drag.startX) / drag.px;
  if (Math.abs(x - drag.startX) > 3 * dpr) drag.moved = true;
  if (!drag.moved) return;
  if (drag.word >= 0) { putTime(drag.word, drag.t0w + dx); renderStill(); } else seekOut(clamp(drag.vt - dx, 0, dur));
});
const endDrag = e => { if (!drag || e.pointerId !== drag.id) return; if (drag.word >= 0 && drag.moved) { persist(); renderLines(); } drag = null; };
tl.addEventListener('pointerup', endDrag); tl.addEventListener('pointercancel', endDrag);
$('zin').addEventListener('click', () => { S.zoom = Math.max(1.5, S.zoom / 1.5); persist('zoom'); drawTL(); });
$('zout').addEventListener('click', () => { S.zoom = Math.min(30, S.zoom * 1.5); persist('zoom'); drawTL(); });
document.querySelectorAll('[data-all]').forEach(b => b.addEventListener('click', () => {
  const d = +b.dataset.all; S.times = S.times.map(t => t == null ? null : r3(t + d)); S.vt = S.vt.map(t => t == null ? null : r3(Math.max(0, t + d)));
  retime(); persist(); renderLines(); redraw(); drawTL();
}));

// =====================================================================
// on the video: tap to play or stop, drag the words to move them
// =====================================================================
function cvPoint(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; }
let starting = false;
async function toggle() {
  if (starting || !ready() || !shots.length || tapI >= 0 || vw !== 'edit') return;
  if (P.playing) { pause(); return; }
  $('donehint').firstElementChild.textContent = ''; starting = true; try { await play(); } finally { starting = false; }
}
let grab = null;
screenEl.addEventListener('pointerdown', e => {
  if (vw !== 'edit' || !$('busy').hidden || tapI >= 0 || e.button) return;
  const p = cvPoint(e), c = lastCap, pad = cv.height * 0.025, mm = memeUnderFinger(p);
  if (mm) { grab = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, cap: null, meme: { mm, id: mm.id, dx: p.x - mm.x, dy: p.y - mm.y } }; try { screenEl.setPointerCapture(e.pointerId); } catch (err) {} return; }
  const on = c && p.x >= c.x0 - pad && p.x <= c.x0 + c.boxW + pad && p.y >= c.y0 - pad && p.y <= c.y0 + c.totalH + pad;
  grab = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, cap: on ? { li: c.li, dx: p.x - c.x0, dy: p.y - c.y0, boxW: c.boxW, totalH: c.totalH } : null };
  try { screenEl.setPointerCapture(e.pointerId); } catch (err) {}
});
screenEl.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.id) return;
  if (!grab.moved) { if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7) return; grab.moved = true; if (grab.cap && P.playing) pause(); if (grab.meme) grab.meme.id = ownMeme(grab.meme.mm.ev); }
  if (grab.meme) { const p = cvPoint(e); dragMeme(grab.meme.id, p.x - grab.meme.dx, p.y - grab.meme.dy); return; }
  const d = grab.cap; if (!d) return;
  const p = cvPoint(e), W = cv.width, H = cv.height, x = clamp(p.x - d.dx, -d.boxW * 0.3, W - d.boxW * 0.7), y = clamp(p.y - d.dy, 0, Math.max(0, H - d.totalH)), at = { x: r3(x / W), y: r3(y / H) };
  if (S.oneAtATime) S.linePos[d.li] = at; else { S.posAll = at; S.linePos = S.linePos.map(() => null); }
  renderStill();
});
const letGo = e => { if (!grab || e.pointerId !== grab.id) return; const g = grab; grab = null; if (g.meme) { if (g.moved) { persist(); renderMemes(); } else if (e.type === 'pointerup') { const ev = g.meme.mm.ev; if (!pick || pick.id !== ev.id) { if (pick) closePick(); openPick(ev.wi >= 0 ? ev.wi : -1, ev.id); } else toggle(); } return; }
  if (!g.moved) { if (e.type === 'pointerup') toggle(); } else if (g.cap) { persist(); sync(); } };
screenEl.addEventListener('pointerup', letGo); screenEl.addEventListener('pointercancel', letGo);
$('bigplay').addEventListener('click', e => { if (!e.detail) toggle(); }); // keyboard; a tap is handled by the video itself
$('play').addEventListener('click', toggle);
// the nine spots
$('pos').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  if (S.oneAtATime) {
    const k = curWord(P.t + S.songStart), li = selL >= 0 ? selL : k >= 0 ? words[k].line : 0;
    S.linePos[li] = b.dataset.v; status(`Moved “${lineText(li)}”.`);
  } else { S.pos = b.dataset.v; S.posMine = true; S.posAll = null; S.linePos = S.linePos.map(() => null); }
  persist(); sync(); showCaption();
});
function showCaption() { // make sure a caption is on screen, so the change can be seen
  if (P.playing) return;
  if (!visible(P.t + S.songStart) && words.length) { const sp = lineSpan(selL >= 0 ? selL : 0) || lineSpan(0); if (sp) { seekOut(sp[1] + 0.06); return; } }
  renderStill();
}
function sides(fn, s) { S.linePos = Array.from({ length: nLines }, (_, li) => fn(li)); S.posAll = null; persist(); sync(); showCaption(); status(s, 'Undo', undo); }
$('pAlt').addEventListener('click', () => sides(li => li % 2 ? 'ur' : 'll', 'Captions now switch between lower left and upper right.'));
$('pHalf').addEventListener('click', () => sides(li => li < Math.ceil(nLines / 2) ? 'll' : 'ur', 'First half lower left, second half upper right.'));

// =====================================================================
// styles, trends and looks
// =====================================================================
// words on a vlog are subtitles; words on a trend can look any way
const STYLES = { karaoke: 'Karaoke', ...Object.fromEntries(Object.entries(SUBS).map(([k, x]) => [k, x.label])), none: 'Simple', typewriter: 'Typewriter', wordflash: 'Pink flash', brat: 'Brat', paper: 'Cut-out letters', negative: 'Negative' };
const LOOK_LIST = { vlog: ['karaoke', 'pop', 'box', 'punch', 'bar', 'label', 'none', 'comic', 'neon', 'hand', 'typewriter', 'movie', 'chat'], trend: ['none', 'wordflash', 'brat', 'paper', 'negative', 'typewriter', 'pop', 'comic', 'neon', 'hand'] };
const STYLE_POS = { none: 'bottom', karaoke: 'bottom', wordflash: 'center', brat: 'bottom', typewriter: 'center', paper: 'center', negative: 'center', hardedit: 'center', wrapped: 'bottom', xmastree: 'center', ...Object.fromEntries(Object.keys(SUBS).map(k => [k, 'bottom'])) };
const TRENDS = {
  none: { label: 'None', how: '', pair: '' },
  dream: { label: 'Flash edit', how: 'Zooms, double pictures and warm flashes on every beat. No words.', pair: 'The song you are lip syncing to' },
  reveal: { label: 'Zoom-out reveal', how: 'Starts close up, then pulls back to show everything. It zooms out when your second caption starts.', pair: 'Good with a voiceover, or a song with a pause before the beat.' },
  scrap: { label: 'Page flip', how: 'Your clips sit on scrapbook pages that flip. Uses your photos if you add some.', pair: 'Good with “Superfriend” by SOFY.' },
  nest: { label: 'Photo in a photo', how: 'Zooms through pictures that sit inside each other. Uses your photos, or 8 moments from your video.', pair: 'Good with “vintage vuitton” by earfzilla.' },
  months: { label: 'Month by month', how: 'Your year in 12 parts, each with its month. Add your photos in order, starting with January.', pair: 'Good with “Coming Up Roses” by Harry Styles.' },
  switch: { label: 'Before → after', how: 'One hard cut from your “before” to your “after”. With photos, the first is before and the second is after.', pair: 'Good with any song that has a clear drop.' },
  window: { label: 'Window', how: 'Your clip plays inside a window on a plain wall.', pair: 'Good with soft, cosy songs.' },
  slowmo: { label: 'Slow motion', how: 'Cuts on the beat. Every clip comes in fast, slows down at its best moment, and speeds up into the next cut.', pair: 'Good with “I\'m With You” by Avril Lavigne.' },
  songgag: { label: 'Song on / off', how: 'The song only plays in the parts you pick, and it\'s silent in between.', pair: 'Good with a song people know right away.' }
};
function tile(box, k, label, art, pick) { const b = mk('button', 'tile'); b.dataset.v = k; b.append(art, mk('span', '', label)); b.addEventListener('click', () => pick(k)); $(box).append(b); return b; }
const tileArt = () => { const c = mk('canvas'); c.width = 176; c.height = 220; return c; };
function fillWordTiles() { const box = $('wordtiles'); if (box.dataset.door === S.door) return; box.dataset.door = S.door; box.textContent = ''; for (const k of LOOK_LIST[S.door]) tile('wordtiles', k, STYLES[k], tileArt(), pickStyle); }
for (const [k, l] of Object.entries(LOOKS)) tile('looktiles', k, l.label, tileArt(), k => { setLook(k); persist(); sync(); redraw(); });
Object.keys(RECIPES).forEach((k, n) => { // the big list of trends, and the small one in the editor
  const R = RECIPES[k], big = mk('button'), c = tileArt(); big.dataset.t = k; big.dataset.o = n; big.append(c, mk('b', '', R.label), mk('span', '', R.need)); big.addEventListener('click', () => pickTrendTile(k)); $('gtiles').append(big);
  const b = tile('trendtiles', k, R.label, tileArt(), pickTrend); b.dataset.t = k; b.dataset.o = n;
});
function pickStyle(k) {
  S.capOff = false; S.style = k; if (!S.posMine) S.pos = isTrend() ? STYLE_POS[k] : 'bottom'; S.posAll = null; S.linePos = S.linePos.map(p => typeof p === 'string' ? p : null);
  persist(); sync();
  if (!words.length) { redraw(); status('Add captions to see this style.', 'Add captions', () => setTab('cap')); } else showCaption();
}
function pickTrend(k) { // another trend with the same clip, song and words
  if (S.recipe === k) return; if (P.playing) pause();
  applyRecipe(k); setDoor(); recipeCuts(); if (RECIPES[k].style && words.length && S.capFrom === 'typed' && S.times.every(t => t == null)) spreadAll(true);
  persist(); refreshTrend();
  if (k === 'songgag' && !songFile) status('This trend needs a song.', 'Add a song', () => $('fsong').click()); else if (RECIPES[k].words && !words.length) status('This trend needs your words.', 'Add words', () => setTab('cap'));
}
function setLook(k) { const m = LOOKS[k].motion; Object.assign(S, { look: k, mZoom: m.zoom, mShake: m.shake, mGhost: m.ghost, sparkles: m.sparkles, stamp: m.stamp }); buildSparks(); }

// small pictures of your own video in each style and look
let thumbT = 0;
const wordTab = () => tab === 'style' || (tab === 'cap' && isTrend() && words.length > 0 && !RECIPES[S.recipe].style);
function thumbs() { clearTimeout(thumbT); if (vw === 'edit' && (wordTab() || tab === 'look')) thumbT = setTimeout(() => drawThumbs(), 140); }
function drawThumbs(from = 0) { // a few at a time: all of them at once freezes a phone for half a second
  if (vw !== 'edit' || P.playing || exporting || making || cutting || !ready() || !shots.length || !(wordTab() || tab === 'look')) return;
  if (vOK && (vA.readyState < 2 || vA.seeking)) { thumbT = setTimeout(() => drawThumbs(from), 200); return; }
  let i = from; const t0 = performance.now(), list = [...$(wordTab() ? 'wordtiles' : 'looktiles').children], more = () => i < list.length && (i === from || performance.now() - t0 < 30);
  const real = S, rw = words, rn = nLines, still = { ...S, reactMemes: false, memeLevel: 'off', memeAdd: [], title: '', bar: 'none', vt: [], orig: [], linePos: [], posAll: null };
  const toTile = (c, mid) => {
    const g = c.getContext('2d'), a = c.width / c.height; let sw = cv.width, sh = sw / a; if (sh > cv.height) { sh = cv.height; sw = sh * a; }
    g.drawImage(cv, (cv.width - sw) / 2, clamp(mid - sh / 2, 0, cv.height - sh), sw, sh, 0, 0, c.width, c.height);
  };
  try {
    if (wordTab()) {
      const mine = lineIdx(0).slice(0, 3).map(i => rw[i].w), ws = mine.length > 1 && mine.join('').length < 20 ? mine : ['your', 'words', 'here'], now = P.t + real.songStart;
      words = ws.map(w => ({ w, line: 0 })); nLines = 1;
      for (; more(); i++) {
        const b = list[i], k = b.dataset.v, first = k === 'wordflash';
        S = { ...still, style: k, trend: 'none', pos: 'center', size: SUBS[k] || k === 'none' || k === 'karaoke' || k === 'typewriter' ? 10.5 : 8, kChunk: 'line', times: ws.map((_, i) => now - (first ? 0.4 : 1.1) + i * (first ? 1 : 0.35)), vd: ws.map(() => 3) };
        frozenFor = ''; ghostReset = true; renderAt(P.t, vOK ? vA : null, null, 0, false); toTile(b.firstChild, cv.height / 2);
      }
    } else if (GL) {
      words = []; nLines = 0;
      for (; more(); i++) { const b = list[i], k = b.dataset.v; S = { ...still, style: 'none', look: k, strength: 1, sparkles: false, stamp: false, times: [], vd: [] }; ghostReset = true; renderAt(P.t, vOK ? vA : null, null, 0, false); toTile(b.firstChild, cv.height * 0.42); }
    }
  } catch (e) { console.warn('previews', e); i = list.length; }
  S = real; words = rw; nLines = rn; frozenFor = ''; resetTrendState(); renderStill();
  if (i < list.length && (wordTab() || GL)) thumbT = setTimeout(() => drawThumbs(i), 40);
}

// =====================================================================
// every other control: buttons, sliders and boxes named after what they change
// =====================================================================
const pct = v => `${Math.round(v * 100)}%`, times = v => v ? `${v.toFixed(1)}×` : 'off';
const SHOWN = { tapLag: v => `${v.toFixed(2)} s`, hold: v => `${v.toFixed(1)} s`, width: v => `${v}%`, fuzz: v => ['none', 'a little', 'soft', 'more', 'lots'][v], strength: pct, songVol: pct, mZoom: times, mShake: times, mGhost: times };
function showTitle() { if (P.playing) return; if (S.titleFor !== 'all' && P.t > 2.4) seekOut(0.6); else redraw(); }
const fromStart = () => { rebuildTimeline(); geom(); seekOut(0); sync(); }, recut = () => S.mode === 'auto' && videoCuts() ? autoCut(false) : fromStart(), nothing = () => {};
const AFTER = {
  aspect: () => { geom(); redraw(); thumbs(); }, faceFrame: () => { redraw(); thumbs(); }, mode: () => { S.modeWas = ''; refreshTrend(); }, nestPace: fromStart, slow: () => { S.curve = []; drawCurve(); fromStart(); }, cutLen: recut, pace: recut,
  sparkles: () => { buildSparks(); redraw(); }, memeLevel: async () => { if (S.memeLevel !== 'off') await needWords(); renderMemes(); redraw(); }, memeSound: () => renderMemes(),
  script: switchLetters, kColor: showCaption, wfColor: showCaption, wfFlash: showCaption, negMode: showCaption, twStyle: showCaption, treeBg: showCaption, heFlash: nothing, wfStar: showCaption, cutRepeats: () => refreshTrend(), duck: nothing, titleStyle: showTitle, titlePos: showTitle, titleFor: showTitle,
  reactMemes: () => { if (S.reactMemes && S.reactKey !== srcKey) scanNow(); else { renderMemes(); redraw(); } },
  oneAtATime: nothing, snap: nothing, tapLag: nothing, tapSpeed: nothing, size: showCaption, color: showCaption, width: showCaption, kChunk: showCaption
};
function setKey(k, v) {
  if (P.playing && ['aspect', 'mode', 'nestPace', 'slow', 'cutLen', 'pace', 'sound', 'reactMemes'].includes(k)) pause();
  if (k === 'cutRepeats' && P.playing) pause();
  if (k === 'sound' && v !== 'video' && !songFile) { wantSound = v; $('fsong').click(); return; } // nothing to hear yet: pick the song first
  S[k] = v; persist(typeof v === 'number' ? k : ''); sync(); (AFTER[k] || redraw)();
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-key] [data-v]'); if (b) { const k = b.closest('[data-key]').dataset.key; setKey(k, typeof DEF[k] === 'number' ? +b.dataset.v : b.dataset.v); } });
document.addEventListener('input', e => { const k = e.target.dataset?.key; if (k) setKey(k, e.target.type === 'checkbox' ? e.target.checked : +e.target.value); });
$('recut').addEventListener('click', () => autoCut(true));
$('gateTap').addEventListener('click', startGate);
$('gateAll').addEventListener('click', () => { S.gate = [[0, 9999]]; persist(); sync(); });
$('revealAt').addEventListener('input', e => { S.revealAt = +e.target.value; persist('reveal'); sync(); if (!P.playing) seekOut(Math.max(0, S.revealAt - 0.3)); });
$('switchAt').addEventListener('input', e => {
  if (P.playing) pause();
  S.switchAt = Math.round(Math.max(0.3, snapNear(+e.target.value + S.songStart, 0.1) - S.songStart) * 100) / 100;
  persist('switch'); rebuildTimeline(); seekOut(Math.max(0, S.switchAt - 0.05)); sync();
});
$('afterAt').addEventListener('input', e => { if (P.playing) pause(); S.afterAt = Math.round(+e.target.value * 100) / 100; persist('after'); rebuildTimeline(); seekOut((shots[1] ? shots[1].out : 0) + 0.02); sync(); });

function sync() { // make every control show what is true now
  if (S.recipe === 'slowmo') { drawCurve(); curveSay(); }
  $('capshow').checked = !S.capOff; $('capshowrow').hidden = isTrend();
  for (const el of document.querySelectorAll('[data-key]')) {
    const v = S[el.dataset.key];
    if (el.type === 'checkbox') el.checked = !!v; else if (el.type === 'range') el.value = v;
    else for (const b of el.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', String(b.dataset.v === String(v)));
  }
  for (const el of document.querySelectorAll('[data-val]')) el.textContent = SHOWN[el.dataset.val](S[el.dataset.val]);
  const press = (id, v) => { for (const b of $(id).children) b.setAttribute('aria-pressed', String(b.dataset.v === v)); };
  fillWordTiles(); press('wordtiles', S.style); press('trendtiles', S.recipe); press('looktiles', S.look); press('pos', S.posAll || S.linePos.some(Boolean) ? '' : S.pos);
  const only = (id, v) => { let n = 0; for (const el of $(id).querySelectorAll('[data-for]')) { el.hidden = !el.dataset.for.split(' ').includes(v); if (!el.hidden) n++; } return n; };
  $('spanel').hidden = !only('spanel', S.style); if (isTrend()) only('tpanel', S.recipe);
  for (const el of document.querySelectorAll('[data-simple]')) el.hidden = S.style !== 'none';
  // the chosen video trend
  const tr = TRENDS[S.trend] || TRENDS.none; $('thow').textContent = (RECIPES[S.recipe] || {}).how || tr.how; $('tpair').textContent = tr.pair;
  $('pinfo').textContent = pics.length ? `${pics.length} photo${pics.length === 1 ? '' : 's'}` : ''; $('nophotos').hidden = !pics.length || !vOK; $('addphotos').textContent = pics.length ? 'Change photos' : 'Add photos';
  if (S.trend === 'reveal') { const R = revealT(); $('revealAt').max = Math.max(0.5, dur); $('revealAt').value = R; $('revealv').textContent = `${R.toFixed(1)} s`; }
  if (S.trend === 'switch' && shots.length >= 2) {
    const ph = usePhotos(), D = shots[1].out; $('switchAt').max = ph ? 20 : Math.max(0.6, srcDur - 0.05); $('switchAt').value = D; $('switchv').textContent = `${D.toFixed(1)} s`; $('afterRow').hidden = ph;
    if (!ph) { $('afterAt').max = Math.max(0.1, srcDur - 0.5); $('afterAt').value = shots[1].src; $('afterv').textContent = `${shots[1].src.toFixed(1)} s`; }
  }
  const g = mergeGate(S.gate);
  $('gateinfo').textContent = !g.length ? 'The song is silent the whole time.' : g.length === 1 && g[0][0] <= 0.05 && g[0][1] >= dur - 0.05 ? 'The song plays the whole time.' : `It plays ${g.map(([a, b]) => `${a.toFixed(1)}–${Math.min(b, dur).toFixed(1)} s`).join(', ')}.`;
  // sound
  const nm = songFile ? songFile.name.replace(/\.\w{2,4}$/, '') : ''; for (const el of document.querySelectorAll('.songname')) el.textContent = nm ? (nm.length > 34 ? nm.slice(0, 32) + '…' : nm) : 'Add a song';
  $('soundrow').hidden = !vOK; $('songhint').hidden = !!songFile; $('songopts').hidden = !aOK || S.sound === 'video'; $('volrow').hidden = S.sound !== 'both'; $('duckrow').hidden = S.sound !== 'both' || !S.talk.length;
  $('ss').max = Math.max(0, songDur - 1); $('ss').value = S.songStart; $('ssv').textContent = fmt(S.songStart);
  // look and cuts
  $('filterh').hidden = $('looktiles').hidden = !GL; $('stampRow').hidden = S.look !== 'vhs'; $('faceRow').hidden = !(vOK && S.faceKey === srcKey && S.faceTrack.length > 2);
  const cuts = videoCuts(), quiet = vOK && S.capFrom === 'voice' ? pausesOut() : 0, auto = cuts && S.mode === 'auto';
  $('moderow').hidden = !cuts; $('tightbtn').hidden = isTrend() || (quiet < 0.7 && S.mode !== 'tight'); $('cutopts').hidden = !auto && !usePhotos(); $('lenrow').hidden = $('recut').hidden = usePhotos(); $('cutsh').hidden = !cuts && !usePhotos();
  $('cutinfo').textContent = !cuts || !dur ? '' : auto ? `${shots.length} parts, ${dur.toFixed(0)} seconds long${beatEnv ? ', cut on the beat' : ''}.` : S.mode === 'tight' ? `${quiet.toFixed(0)} second${quiet.toFixed(0) === '1' ? '' : 's'} of pauses${S.cutRepeats && slips().length ? ' and repeats' : ''} are cut out. Quiet parts longer than ${LONG} seconds stay.` : quiet >= 0.7 ? `You pause or repeat yourself for about ${quiet.toFixed(0)} second${quiet.toFixed(0) === '1' ? '' : 's'} in total.` : `${dur.toFixed(0)} seconds long.`;
  for (const id of ['lang', 'lang1']) if ($(id).value !== langPick()) $(id).value = langPick();
  $('reprow').hidden = !(cuts && vOK && slips().length); if (document.activeElement !== $('title')) $('title').value = S.title; $('titleopts').hidden = !S.title.trim();
}

function undo() {
  if (!undoList.length || making) return;
  if (P.playing) pause();
  const t = P.t; undoHold = true;
  S = fromSaved(JSON.parse(undoList.pop())); parse(); lastSnap = ''; persist(); undoHold = false; lastPush = 0;
  resetTrendState(); rebuildTimeline(); geom(); seekOut(Math.min(t, Math.max(0, dur - 0.05))); sync(); renderLines(); renderMemes(); thumbs();
}
$('undo').addEventListener('click', undo);
$('fresh').addEventListener('click', async () => {
  if (making) { skipNow?.(); return; }
  if (vw === 'set') { show(setFrom); return; }
  if (vw === 'edit' || vw === 'save') { if (!await ask('Start a new reel? This one will be cleared from the screen.', 'Start new')) return; stopSave = true; }
  $('songwords').value = ''; typing = false; selL = -1; tab = ''; clearMedia(); clearSong(); S = startOver('vlog'); parse(); show('start');
});
