// =====================================================================
// home, and picking a style: everything you can choose shows what it looks like
// =====================================================================
const demoBook = n => Array.from({ length: n }, (_, i) => ({ img: demoPics()[i % 12].c, at: Date.UTC(2026, i % 12, 10), name: `demo ${i}` }));

// ---- a recap style, playing ----
const SAMPLE = {}; let mine = null; // the previews with sample photos, and the one with yours
function buildRecap(id, list, title) {
  const R = RECAPS.find(r => r.id === id), beat = BEAT; BEAT = 0;
  const items = R.build ? R.build(list, title) : recapReel(list, title); BEAT = beat;
  return { items, total: items.reduce((a, x) => a + x.len, 0) };
}
const sampleRecap = id => SAMPLE[id] ||= buildRecap(id, demoBook(id === 'hundred' ? 100 : id === 'globe' ? 30 : id === 'scrap' ? 8 : 12), 'my 2026');
function myRecap() { // what you are about to make, with your own photos (videos show one still moment)
  const key = `${recapId}|${book.length}|${bookTitle()}|${bookStyle}`;
  if (mine?.key !== key) mine = { key, ...buildRecap(recapId, [...book].sort((a, b) => a.at - b.at), bookTitle()) };
  return mine;
}
function drawRecap(c, P, T) {
  const g = c.getContext('2d'), k = c.width / RW; let t = T % P.total, it;
  for (it of P.items) { if (t < it.len) break; t -= it.len; }
  g.setTransform(k, 0, 0, k, 0, (c.height - RH * k) / 2); it.draw(g, Math.min(t, it.len), new Map()); g.setTransform(1, 0, 0, 1, 0, 0);
}

// ---- a page design ----
function drawDesign(c, i, list = demoBook(4)) { // one page in this design
  const keep = [book, bookStyle, PH]; book = list; bookStyle = i; PH = 1350;
  try {
    const plan = bookPlan(), page = plan.find(p => !p.cover && p.list.length > 1) || plan[plan.length - 1], full = mk('canvas'); full.width = PW; full.height = PH;
    bookPage(full, page, 1); c.getContext('2d').drawImage(full, 0, 0, c.width, c.height);
  } finally { [book, bookStyle, PH] = keep; }
}

// ---- the four pictures on the first screen ----
const RECAP_SHOW = ['pile', 'popups', 'digicam', 'globe', 'collage'], BOOK_SHOW = [1, 14, 3, 25, 0];
const bookPages = []; let madeNow = false; // at most one little picture is made in each turn of the clock
function drawStrip(c, k, T) { // a frame from a trend's little moving picture
  let p = SPR[k]; if (!p) { if (madeNow) return false; madeNow = true; try { p = SPR[k] = drawSprite(k); } catch (e) { console.warn('example', k, e); return false; } }
  const n = Math.floor(T * 6) % SN;
  c.getContext('2d').drawImage(p, (n % 4) * SW, (n >> 2) * SH, SW, SH, 0, 0, c.width, c.height); return true;
}
function drawReel(c, T) { // words hitting on the beat over a moving picture
  const g = c.getContext('2d'), W = c.width, H = c.height, beat = 0.55, n = Math.floor(T / beat), u = T / beat - n, WORDS = ['main', 'character', 'energy'], pic = demoPics()[[11, 1, 6, 9][Math.floor(n / 3) % 4]].c;
  fill(g, pic, 0, 0, W, H, 1.04 + 0.1 * Math.exp(-u * 5)); const flash = n % 3 === 2; if (flash) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ff5fb0'; g.fillRect(0, 0, W, H); g.restore(); }
  g.save(); g.translate(W / 2, H / 2); const z = 1 + 0.3 * Math.exp(-u * 9); g.scale(z, z); g.font = `400 ${n % 3 === 1 ? 70 : 104}px Anton, "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 16; g.fillText(WORDS[n % 3].toUpperCase(), 0, 0, W - 40); g.restore();
}
function drawBirthday(c, T) {
  const g = c.getContext('2d'), W = c.width, H = c.height, P = demoPics(), n = Math.floor(T / 2.4) % 3; g.fillStyle = ['#f6c7b6', '#cfe0c3', '#d9cdee'][n]; g.fillRect(0, 0, W, H);
  const r = mulberry32(5); for (let i = 0; i < 40; i++) { const x = r() * W, y = (r() * H + T * (20 + r() * 30)) % H; g.save(); g.translate(x, y); g.rotate(r() * TAU + T); g.fillStyle = ['#bd3a1e', '#2f6f86', '#e0a12c', '#fffaf0'][i % 4]; g.fillRect(-5, -2.5, 10, 5); g.restore(); }
  g.save(); g.translate(W / 2, H * 0.43); g.rotate([-0.05, 0.04, -0.02][n]); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 18; g.fillStyle = '#fffcf6'; g.fillRect(-120, -150, 240, 300); g.shadowColor = 'transparent'; fill(g, P[[3, 0, 9][n]].c, -106, -136, 212, 234); g.restore();
  g.save(); g.font = `52px ${HW}`; g.textAlign = 'center'; g.fillStyle = '#201b15'; g.fillText('happy birthday!', W / 2, H * 0.89, W - 24); g.restore();
}
function drawHome(T) {
  drawReel($('hreel'), T);
  drawRecap($('hrecap'), sampleRecap(RECAP_SHOW[Math.floor(T / 4) % RECAP_SHOW.length]), T);
  const n = Math.floor(T / 2) % BOOK_SHOW.length; if (!bookPages[n]) { const c = bookPages[n] = mk('canvas'); c.width = 360; c.height = 450; drawDesign(c, BOOK_SHOW[n]); }
  $('hbook').getContext('2d').drawImage(bookPages[n], 0, 0);
  drawBirthday($('hfriend'), T);
}

// ---- one clock moves whatever is on screen ----
let homeT = 0, turn = 0, stylesDrawn = 0; // how many page designs have their picture
const onScreen = c => { const r = c.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; };
function homeTick() {
  if (vw !== 'start' && vw !== 'friend' && vw !== 'book') { clearInterval(homeT); homeT = 0; return; }
  if (document.hidden || bookBusy || !demoDone) return;
  madeNow = false;
  const T = stillQ.matches ? 1.3 : performance.now() / 1000;
  if (vw === 'start') return drawHome(T);
  if (vw === 'friend') { for (const b of $('flook').children) drawStrip(b.firstChild, b.dataset.f, T); return; }
  if (bookStep === 'make') { if (bookMode === 'recap' && !$('bhero').hidden) drawRecap($('bprev'), book.length ? myRecap() : sampleRecap(recapId), T); return; }
  if (bookMode !== 'recap') { const all = $('bstyles').children; for (let k = 0; k < 3 && stylesDrawn < all.length; k++, stylesDrawn++) drawDesign(all[stylesDrawn].firstChild, stylesDrawn); return; }
  const seen = [...$('btpl').children].filter(b => onScreen(b.firstChild)); // a few each time, so the phone stays quick
  for (let k = 0; k < Math.min(4, seen.length); k++) { const b = seen[turn++ % seen.length]; drawRecap(b.firstChild, sampleRecap(b.dataset.id), T); }
}
function moveHome() {
  if (!homeT) homeT = setInterval(homeTick, 90);
}

// ---- opening the recap or the scrapbook, and choosing a style ----
const toTop = () => { $('sbook').closest('.start').scrollTop = 0; };
function openBook(mode) {
  bookMode = mode; bookStep = 'pick'; show('book'); bookShow(); toTop();
  Promise.all([needHand(), loadDemo(), document.fonts?.load('700 40px "Archivo Narrow"')]).then(() => { if (vw !== 'book' || bookBusy) return; stylesDrawn = 0; bookShow(); }).catch(() => {});
}
function pickedStyle() { bookStep = 'make'; bookShow(); toTop(); }
$('drecap').addEventListener('click', () => openBook('recap'));
$('dbook').addEventListener('click', () => openBook('pages'));
$('dideas').addEventListener('click', () => { show('ideas'); $('today').focus(); });
RECAPS.forEach(R => {
  const b = mk('button'), c = mk('canvas'); c.width = 270; c.height = 480; b.dataset.id = R.id; b.append(c, mk('b', '', R.name), mk('small', '', `${R.min} or more photos`));
  b.addEventListener('click', () => { if (bookBusy) return; recapId = R.id; pickedStyle(); }); $('btpl').append(b);
});
BOOKS.forEach((B, i) => {
  const b = mk('button'), c = mk('canvas'); c.width = 270; c.height = 338; b.append(c, mk('b', '', B.name));
  b.addEventListener('click', () => { if (bookBusy) return; bookStyle = i; pickedStyle(); }); $('bstyles').append(b);
});

// the trends, sorted by what you need to have
for (const [name, keys] of [['Words on your video', ['wordflash', 'brat', 'hardedit', 'paper', 'negative', 'typewriter', 'xmastree']], ['With your photos', ['scrap', 'switch', 'nest', 'months', 'wrapped', 'year']], ['With your video', ['dream', 'reveal', 'window', 'songgag', 'slowmo']]]) {
  $('gtiles').append(mk('h3', '', name)); for (const k of keys) $('gtiles').append($('gtiles').querySelector(`[data-t="${k}"]`));
}
loadDemo(); needHand();
