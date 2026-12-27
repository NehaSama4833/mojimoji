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
const CV_LO = 0.15, CV_HI = 3;
const curveNow = () => S.curve && S.curve.length === 4 ? S.curve : [slowest(), slowest() < 0.3 ? 2.6 : slowest() < 0.5 ? 2.2 : 1.8, 0.25, 0.25];
let curveGrab = '';
function drawCurve() {
  const c = $('curve'), g = c.getContext('2d'), W = c.width, H = c.height, [lo, hi, a, b] = curveNow(), sh = { out: 0, dur: 1, cu: [lo, hi, a, b] };
  const X = u => 24 + u * (W - 48), Y = v => H - 40 - (v - CV_LO) / (CV_HI - CV_LO) * (H - 80);
  g.clearRect(0, 0, W, H); g.fillStyle = '#16180f'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(X(0), Y(1)); g.lineTo(X(1), Y(1)); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.font = '26px Roboto, sans-serif'; g.textAlign = 'left'; g.fillText('fast', 24, 30); g.fillText('slow', 24, H - 12); g.textAlign = 'right'; g.fillText(`slowest ${lo.toFixed(2)}×`, W - 24, H - 12); g.fillText(`fastest ${hi.toFixed(1)}×`, W - 24, 30);
  g.strokeStyle = '#ff7d5c'; g.lineWidth = 8; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 80; i++) g.lineTo(X(i / 80), Y(spAt(sh, i / 80))); g.stroke();
  for (const [u, v] of [[0, hi], [a, lo], [1 - b, lo]]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(u), Y(v), 16, 0, TAU); g.fill(); g.fillStyle = '#bd3a1e'; g.beginPath(); g.arc(X(u), Y(v), 9, 0, TAU); g.fill(); }
}
function curveAt(e) { const c = $('curve'), r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * c.width, y = (e.clientY - r.top) / r.height * c.height; return [clamp((x - 24) / (c.width - 48), 0, 1), clamp(CV_LO + (c.height - 40 - y) / (c.height - 80) * (CV_HI - CV_LO), CV_LO, CV_HI), x, y]; }
function curveMove(e) {
  if (!curveGrab) return; const [u, v] = curveAt(e), q = curveNow().slice();
  if (curveGrab === 'hi') q[1] = clamp(v, Math.max(1, q[0]), CV_HI);
  else { q[0] = clamp(v, CV_LO, 1); if (curveGrab === 'a') q[2] = clamp(u, 0.05, 0.48); else q[3] = clamp(1 - u, 0.05, 0.48); }
  S.curve = q.map(x => Math.round(x * 100) / 100); drawCurve();
}
function curveDone() { if (!curveGrab) return; curveGrab = ''; persist('curve'); if (ready()) { rebuildTimeline(); seekOut(0); sync(); } }
$('curve').addEventListener('pointerdown', e => {
  if (P.playing) pause(); const [u] = curveAt(e), [, , a, b] = curveNow(); e.preventDefault(); $('curve').setPointerCapture(e.pointerId);
  curveGrab = u < a / 2 ? 'hi' : u > 1 - b / 2 ? 'b' : Math.abs(u - a) < Math.abs(u - (1 - b)) ? 'a' : 'b'; curveMove(e);
});
$('curve').addEventListener('pointermove', curveMove); $('curve').addEventListener('pointerup', curveDone); $('curve').addEventListener('pointercancel', curveDone);
$('curvereset').addEventListener('click', () => { S.curve = null; persist('curve'); if (ready()) { rebuildTimeline(); seekOut(0); sync(); } drawCurve(); });

// ---- words and song ----
$('syncword').addEventListener('click', () => startTap(null, 'word'));
$('syncline').addEventListener('click', () => startTap(null, 'line'));
