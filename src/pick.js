// =====================================================================
// setting up a trend: several photos and videos added a few at a time, plain steps for the confusing ones,
// the speed curve you can drag, and matching your words to the song
// =====================================================================
let picked = [], pickedUrls = [];
const MANY = ['nest', 'months', 'year']; // these need more than one thing
const STEPS = {
  switch: ['Add 2 photos or 2 videos. The first is “before”, the second is “after”.', 'Add a song.', 'Tap Make it. It shows “before”, then cuts to “after” on the beat.'],
  negative: ['Add a video or photos.', 'Add a song and type your words.', 'Tap Make it. Each new word flips the colours, like a photo negative.'],
  window: ['Add a video.', 'Tap Make it. Your video plays inside a window on a wall.', 'You can change the wall colour after.'],
  songgag: ['Add a video and a song.', 'Tap Make it. The song plays only in the middle, then stops.', 'To choose when, tap “Tap where the song plays” after.'],
  nest: ['Add 2 or more photos or videos.', 'Tap Make it. The screen zooms into the next one, again and again.'],
  months: ['Add 2 or more photos or videos, oldest first. 12 is perfect, one a month.', 'Tap Make it.'],
  year: ['Add 2 or more photos or videos, in order.', 'Change the words to yours, then tap Make it.'],
  dream: ['Add a video of you singing or moving to a song.', 'Add that song.', 'Tap Make it. It zooms and flashes on the beat.'],
  slowmo: ['Add a video and a song.', 'Tap Make it.', 'Drag the curve to choose where it slows down.']
};
const multi = () => /hoto/.test(RECIPES[S.recipe].need);
async function addMore(fs) {
  const list = [...(ready() ? picked : []), ...fs.filter(f => isVid(f) || isImg(f))].slice(0, 12); if (!list.length) return;
  await addPicked(list); if (ready()) picked = list; syncSet();
}
async function dropPick(i) {
  const list = picked.filter((_, k) => k !== i); picked = [];
  if (list.length) { await addPicked(list); if (ready()) picked = list; } else { clearMedia(); S.filmCuts = []; parse(); }
  syncSet();
}
function syncPick() {
  const k = S.recipe, list = ready() && multi() ? picked : [], box = $('picked'), ol = $('setsteps');
  pickedUrls.forEach(u => URL.revokeObjectURL(u)); pickedUrls = []; box.textContent = ''; box.hidden = !list.length;
  list.forEach((f, i) => {
    const d = mk('div'), url = URL.createObjectURL(f), m = document.createElement(isVid(f) ? 'video' : 'img'), x = mk('button', '', '×'); pickedUrls.push(url);
    m.src = isVid(f) ? `${url}#t=0.1` : url; if (isVid(f)) { m.muted = true; m.playsInline = true; m.preload = 'metadata'; } else m.alt = '';
    x.setAttribute('aria-label', `Remove number ${i + 1}`); x.addEventListener('click', () => dropPick(i));
    d.append(m, mk('span', '', k === 'switch' ? ['Before', 'After'][i] || 'Extra' : k === 'months' && list.length === 12 ? MONTHS[i].slice(0, 3) : String(i + 1)), x); box.append(d);
  });
  if (list.length) { $('nmt').textContent = 'Add more'; $('nms').textContent = `${list.length} added. Pick one or many.`; }
  ol.textContent = ''; for (const s of STEPS[k] || []) ol.append(mk('li', '', s)); ol.hidden = !STEPS[k];
  $('nwords').hidden = k === 'dream';
  if (MANY.includes(k) && list.length === 1) { $('setgo').disabled = true; $('nms').textContent = 'Add at least one more.'; }
}

// ---- the speed curve: [slowest, fastest, part of a clip spent slowing down, part spent speeding up] ----
const CV_LO = 0.15, CV_HI = 3, CV_PAD = 30, CV_TOP = 44, CV_BOT = 56;
const curveNow = () => S.curve && S.curve.length === 4 ? S.curve : [slowest(), slowest() < 0.3 ? 2.6 : slowest() < 0.5 ? 2.2 : 1.8, 0.25, 0.25];
const SHAPES = [['Smooth', [0.4, 2.2, 0.25, 0.25]], ['Quick dip', [0.2, 2.6, 0.42, 0.42]], ['Long hold', [0.35, 2.4, 0.12, 0.12]], ['Late drop', [0.25, 2.2, 0.56, 0.14]]];
let curveGrab = '', curveFrom = null;
const cvX = (u, W) => CV_PAD + u * (W - CV_PAD * 2), cvY = (v, H, top = CV_TOP, bot = CV_BOT) => top + Math.log(CV_HI / v) / Math.log(CV_HI / CV_LO) * (H - top - bot); // slow speeds get as much room as fast ones
const curveHandles = () => { const [lo, hi, a, b] = curveNow(); return [['mid', (a + 1 - b) / 2, lo], ['a', a, lo], ['b', 1 - b, lo], ['hi', 0, hi], ['hi', 1, hi]]; };
function curveLine(g, cu, X, Y) { const sh = { out: 0, dur: 1, cu }; g.beginPath(); for (let i = 0; i <= 96; i++) g.lineTo(X(i / 96), Y(spAt(sh, i / 96))); }
function drawCurve() {
  const c = $('curve'), g = c.getContext('2d'), W = c.width, H = c.height, cu = curveNow(), [lo, hi, a, b] = cu, X = u => cvX(u, W), Y = v => cvY(v, H), base = H - CV_BOT;
  g.clearRect(0, 0, W, H); g.fillStyle = '#17141c'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(90,170,255,.16)'; g.fillRect(X(a), CV_TOP - 16, X(1 - b) - X(a), base - CV_TOP + 16); // the slow part
  const fill = g.createLinearGradient(0, Y(CV_HI), 0, base); fill.addColorStop(0, 'rgba(255,91,46,.85)'); fill.addColorStop(Math.max(0.05, Math.min(0.95, (Y(1) - Y(CV_HI)) / (base - Y(CV_HI)))), 'rgba(255,190,60,.45)'); fill.addColorStop(1, 'rgba(90,170,255,.5)');
  curveLine(g, cu, X, Y); g.lineTo(X(1), base); g.lineTo(X(0), base); g.closePath(); g.fillStyle = fill; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(X(0), Y(1)); g.lineTo(X(1), Y(1)); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.setLineDash([4, 8]); g.beginPath(); for (const u of [0.25, 0.5, 0.75]) { g.moveTo(X(u), CV_TOP - 16); g.lineTo(X(u), base); } g.stroke(); g.setLineDash([]);
  g.font = `700 26px ${GRO}`; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.fillText('normal speed', X(0.5), Y(1) - 18);
  for (let i = 0; i < 4; i++) g.fillText(`beat ${i + 1}`, X(0.125 + i * 0.25), H - 28);
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round'; curveLine(g, cu, X, Y); g.stroke();
  const sh = shots[P.cur]; if (S.recipe === 'slowmo' && sh && sh.cu) { // where the video is now
    const u = clamp((P.t - sh.out) / sh.dur, 0, 1), v = spAt(sh, P.t); g.fillStyle = '#ffd23f'; g.fillRect(X(u) - 2, CV_TOP - 16, 4, base - CV_TOP + 16); g.beginPath(); g.arc(X(u), Y(v), 11, 0, TAU); g.fill(); }
  for (const [k, u, v] of curveHandles()) {
    const x = X(u), y = Y(v), R = k === 'mid' ? 27 : 20; g.fillStyle = curveGrab === k ? '#ffd23f' : '#fff'; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 12; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = '#17141c'; g.lineWidth = 4; g.beginPath();
    const arrow = (dx, dy) => { g.moveTo(x + dx * R * 0.6 - dy * R * 0.22 - dx * R * 0.22, y + dy * R * 0.6 - dx * R * 0.22 - dy * R * 0.22); g.lineTo(x + dx * R * 0.6, y + dy * R * 0.6); g.lineTo(x + dx * R * 0.6 + dy * R * 0.22 - dx * R * 0.22, y + dy * R * 0.6 + dx * R * 0.22 - dy * R * 0.22); };
    if (k === 'mid') { arrow(1, 0); arrow(-1, 0); arrow(0, 1); arrow(0, -1); } else if (k === 'hi') { arrow(0, 1); arrow(0, -1); } else { arrow(1, 0); arrow(-1, 0); }
    g.stroke();
  }
  g.font = `700 28px ${GRO}`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(`slow ${lo.toFixed(2)}×`, CV_PAD - 8, 20); g.textAlign = 'right'; g.fillText(`fast ${hi.toFixed(1)}×`, W - CV_PAD + 8, 20);
  [...$('curveshapes').children].forEach((x, i) => x.setAttribute('aria-pressed', String(SHAPES[i][1].every((v, k) => Math.abs(v - cu[k]) < 0.011))));
}
function curveAt(e) { const c = $('curve'), r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * c.width, y = (e.clientY - r.top) / r.height * c.height;
  return [(x - CV_PAD) / (c.width - CV_PAD * 2), clamp(CV_HI / Math.pow(CV_HI / CV_LO, (y - CV_TOP) / (c.height - CV_TOP - CV_BOT)), CV_LO, CV_HI), x, y]; }
function curveMove(e) {
  if (!curveGrab) return; const [u, v] = curveAt(e), q = curveNow().slice();
  if (curveGrab === 'hi') q[1] = clamp(v, Math.max(1, q[0]), CV_HI);
  else if (curveGrab === 'a') q[2] = clamp(u, 0.05, 0.84 - q[3]);
  else if (curveGrab === 'b') q[3] = clamp(1 - u, 0.05, 0.84 - q[2]);
  else { const d = clamp(u - curveFrom.u, 0.05 - curveFrom.q[2], curveFrom.q[3] - 0.05); q[0] = clamp(v, CV_LO, 1); q[2] = curveFrom.q[2] + d; q[3] = curveFrom.q[3] - d; } // drag the middle: move the slow moment, and how slow it is
  S.curve = q.map(x => Math.round(x * 100) / 100); drawCurve(); curveSay();
}
function curveSay() { const [lo, hi, a, b] = curveNow(), m = (a + 1 - b) / 2; $('curvesay').textContent = `Slows to ${lo.toFixed(2)}× ${m < 0.4 ? 'near the start' : m > 0.6 ? 'near the end' : 'in the middle'} of each clip, and runs ${hi.toFixed(1)}× into the cuts.`; }
async function curveShow() { // what you changed, played once
  persist('curve'); if (!ready()) return drawCurve();
  const at = P.cur; rebuildTimeline(); const sh = shots[Math.min(at, shots.length - 1)]; seekOut(sh.out); sync(); peek(sh.out, sh.out + sh.dur, sh.out);
}
function curveDone() { if (!curveGrab) return; curveGrab = ''; curveShow(); }
$('curve').addEventListener('pointerdown', e => {
  if (P.playing) pause(); const [u, , x, y] = curveAt(e), c = $('curve'); e.preventDefault(); c.setPointerCapture(e.pointerId);
  const near = curveHandles().map(([k, hu, hv]) => [Math.hypot(cvX(hu, c.width) - x, cvY(hv, c.height) - y), k]).sort((p, q) => p[0] - q[0])[0];
  curveGrab = near[1]; curveFrom = { u, q: curveNow().slice() }; curveMove(e);
});
$('curve').addEventListener('pointermove', curveMove); $('curve').addEventListener('pointerup', curveDone); $('curve').addEventListener('pointercancel', curveDone);
$('curvereset').addEventListener('click', () => { S.curve = null; curveShow(); curveSay(); });
for (const [name, cu] of SHAPES) {
  const b = mk('button'), c = mk('canvas'), g = c.getContext('2d'); c.width = 140; c.height = 84; b.append(c, mk('span', '', name));
  g.fillStyle = '#17141c'; g.fillRect(0, 0, 140, 84); g.strokeStyle = '#ff8a5c'; g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; curveLine(g, cu, u => 10 + u * 120, v => cvY(v, 84, 10, 10)); g.stroke();
  b.addEventListener('click', () => { if (P.playing) pause(); S.curve = cu.slice(); curveShow(); curveSay(); }); $('curveshapes').append(b);
}

// ---- words and song ----
$('syncword').addEventListener('click', () => startTap(null, 'word'));
$('syncline').addEventListener('click', () => startTap(null, 'line'));
