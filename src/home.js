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
function buildFriend(list, id, name) { const beat = BEAT; BEAT = 0; const items = friendItems(list, id, name); BEAT = beat; return { items, total: items.reduce((a, x) => a + x.len, 0) }; }
const sampleFriend = (id, name = friendName() || 'bestie') => SAMPLE[`${id}|${friendDay}|${name}|${$('fwords').value}`] ||= buildFriend(demoBook(6), id, name);
function myRecap() { // what you are about to make, with your own photos (videos show one still moment)
  const friend = bookMode === 'friend', key = friend ? `${friendLook}|${friendDay}|${friendName()}|${$('fwords').value}|${book.length}` : `${recapId}|${book.length}|${bookTitle()}|${bookStyle}`;
  const list = () => [...book].sort((a, b) => a.at - b.at);
  if (mine?.key !== key) mine = { key, ...(friend ? buildFriend(list(), friendLook) : buildRecap(recapId, list(), bookTitle())) };
  return mine;
}
function drawRecap(c, P, T, at = 0.5) { // at: which part shows when the box is shorter than the video
  const g = c.getContext('2d'), k = c.width / RW; let t = T % P.total, it;
  for (it of P.items) { if (t < it.len) break; t -= it.len; }
  g.setTransform(k, 0, 0, k, 0, (c.height - RH * k) * at); it.draw(g, Math.min(t, it.len), new Map()); g.setTransform(1, 0, 0, 1, 0, 0);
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
const RECAP_SHOW = ['brutal', 'pile', 'digicam', 'globe', 'collage'], BOOK_SHOW = [0, 2, 15, 4, 1];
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
function drawHome(T) {
  drawReel($('hreel'), T);
  const R = RECAP_SHOW[Math.floor(T / 4) % RECAP_SHOW.length]; drawRecap($('hrecap'), sampleRecap(R), T, R === 'brutal' ? 0.72 : 0.5);
  const n = Math.floor(T / 2) % BOOK_SHOW.length; if (!bookPages[n]) { const c = bookPages[n] = mk('canvas'); c.width = 360; c.height = 450; drawDesign(c, BOOK_SHOW[n]); }
  $('hbook').getContext('2d').drawImage(bookPages[n], 0, 0);
  const F = [['poster', 0.6], ['letter', 0.4], ['chat', 0.75]][Math.floor(T / 5) % 3]; drawRecap($('hfriend'), sampleFriend(F[0], 'bestie'), T, F[1]);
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
  if (vw === 'friend') { for (const b of $('flook').children) drawRecap(b.firstChild, sampleFriend(b.dataset.f), T + 2.4); return; }
  if (bookStep === 'make') { if (bookMode !== 'pages' && !$('bhero').hidden) drawRecap($('bprev'), book.length ? myRecap() : bookMode === 'friend' ? sampleFriend(friendLook) : sampleRecap(recapId), T); return; }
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
  usePile(false); bookMode = mode; bookStep = 'pick'; show('book'); bookShow(); toTop();
  Promise.all([needHand(), loadDemo(), document.fonts?.load('700 40px "Archivo Narrow"')]).then(() => { if (vw !== 'book' || bookBusy) return; stylesDrawn = 0; bookShow(); }).catch(() => {});
}
function pickedStyle() { bookStep = 'make'; bookShow(); toTop(); }
// ---- for a friend ----
const edited = {}; let pileName = ''; // words you changed, by day. Whose photos are in the friend pile
const friendHas = () => (friendPile ? book : otherPile).length && pileName === friendName();
function friendShow() {
  for (const b of $('fday').children) b.setAttribute('aria-pressed', String(b.dataset.f === friendDay));
  for (const b of $('flook').children) b.setAttribute('aria-pressed', String(b.dataset.f === friendLook));
  $('fwords').value = edited[friendDay] ?? defaultWords(); $('fgo').textContent = friendHas() ? 'Next' : 'Add their photos';
}
function openFriend() { usePile(true); bookMode = 'friend'; bookStep = 'make'; show('book'); bookShow(); toTop(); }
for (const b of $('fday').children) b.addEventListener('click', () => { friendDay = b.dataset.f; friendShow(); });
for (const b of $('flook').children) b.addEventListener('click', () => { friendLook = b.dataset.f; friendShow(); });
$('fname').addEventListener('input', () => { $('fgo').textContent = friendHas() ? 'Next' : 'Add their photos'; });
$('fwords').addEventListener('input', () => { edited[friendDay] = $('fwords').value; });
$('dfriend').addEventListener('click', () => { friendShow(); show('friend'); $('fname').closest('.start').scrollTop = 0; Promise.all([needCardFonts(), loadDemo()]).catch(() => {}); });
$('fback').addEventListener('click', () => show('start'));
$('fgo').addEventListener('click', () => { if (bookBusy) return; if (!friendName()) { status('Type your friend\'s name first.'); $('fname').focus(); return; } if (friendHas()) openFriend(); else $('ffriend').click(); });
$('ffriend').addEventListener('change', e => {
  const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
  usePile(true); if (pileName !== friendName()) { bookClear(); pileName = friendName(); }
  openFriend(); bookAdd(fs);
});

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
loadDemo(); needCardFonts();
