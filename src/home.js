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
function drawDesign(c, i, list = demoBook(BOOKS[i].pages ? 7 : 4)) { // one page in this design, painted at the size it is shown: a full-size page takes far too long for a small picture
  const keep = [book, bookStyle, PH]; book = list; bookStyle = i; PH = clamp(Math.round(PW * c.height / c.width), 1350, 1920);
  try {
    const page = mk('canvas'); page.width = c.width; page.height = Math.round(c.width * PH / PW);
    bookPage(page, bookPlan()[0], 0); c.getContext('2d').drawImage(page, 0, Math.round((c.height - page.height) / 2));
  } finally { [book, bookStyle, PH] = keep; }
}
let bookArt = false; // the fonts and sample photos are in, so the design pictures can be painted
function designPic(i) { const c = $('bstyles').children[i].firstChild; if (!c.dataset.done) { drawDesign(c, i); c.dataset.done = 1; } return c; }

// ---- the four pictures on the first screen ----
const RECAP_SHOW = ['brutal', 'pile', 'digicam', 'globe', 'collage'], BOOK_SHOW = [0, 2, 3, 5, 1, 6];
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
function cardPoster(c, T, top, name, texts) { // the brutalist poster, laid out for whatever height the card has
  const g = c.getContext('2d'), k = c.width / RW, n = Math.floor(T / 2), u = T - n * 2;
  g.setTransform(k, 0, 0, k, 0, 0); poster(g, { i: n % 5, k: 0, t: u, tk: u, text: texts[n % texts.length], im: demoPics()[(n * 5 + 2) % 12].c }, top, name, c.height / k); g.setTransform(1, 0, 0, 1, 0, 0);
}
// the cards change shape with the window: draw at the shape they really are, so nothing is cut off
function fitShape(c) { const w = c.clientWidth, h = w && Math.round(c.width * c.clientHeight / w); if (h && Math.abs(c.height - h) > 2) c.height = h; return c; }
function drawHome(T) {
  const [reel, recap, pages, friend] = ['hreel', 'hrecap', 'hbook', 'hfriend'].map(id => fitShape($(id)));
  drawReel(reel, T);
  const fits = recap.height < recap.width * 1.4 ? ['brutal', 'digicam', 'globe', 'collage'] : RECAP_SHOW, R = fits[Math.floor(T / 4) % fits.length]; // a short card leaves out the styles whose title would be cut
  if (R === 'brutal') cardPoster(recap, T, 'MY 2026', 'recap', ['March', 'June', 'October']); else drawRecap(recap, sampleRecap(R), T);
  const n = Math.floor(T / 2) % BOOK_SHOW.length; if (bookPages[n]?.height !== pages.height) { const c = bookPages[n] = mk('canvas'); c.width = pages.width; c.height = pages.height; drawDesign(c, BOOK_SHOW[n]); }
  pages.getContext('2d').drawImage(bookPages[n], 0, 0);
  const F = ['poster', 'letter', 'chat'][Math.floor(T / 5) % 3];
  if (F === 'poster') cardPoster(friend, T, 'HAPPY BIRTHDAY', 'BESTIE', FRIEND.birthday.slice(1)); else drawRecap(friend, sampleFriend(F, 'bestie'), T, F === 'letter' ? 0.4 : 0.75);
}

// ---- one clock moves whatever is on screen ----
let homeT = 0, turn = 0;
const onScreen = c => { const r = c.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; };
function homeTick() {
  if (vw !== 'start' && vw !== 'friend' && vw !== 'book') { clearInterval(homeT); homeT = 0; return; }
  if (document.hidden || bookBusy || !demoDone) return;
  madeNow = false;
  const T = stillQ.matches ? 1.3 : performance.now() / 1000;
  if (vw === 'start') return drawHome(T);
  if (vw === 'friend') { for (const b of $('flook').children) drawRecap(b.firstChild, sampleFriend(b.dataset.f), T + 2.4); return; }
  if (bookStep === 'make') { if (bookMode === 'pages' && bookArt) stripPics(); return; }
  if (bookMode !== 'recap') { // one design picture at a time, the ones you can see first
    if (!bookArt) return; const left = [...$('bstyles').children].map((b, i) => [b.firstChild, i]).filter(([c]) => !c.dataset.done);
    if (left.length) designPic((left.find(([c]) => onScreen(c)) || left[0])[1]); return; }
  const seen = [...$('btpl').children].filter(b => onScreen(b.firstChild)); // a few each time, so the phone stays quick
  for (let k = 0; k < Math.min(4, seen.length); k++) { const b = seen[turn++ % seen.length]; drawRecap(b.firstChild, sampleRecap(b.dataset.id), T); }
}
function stripPics() { // the little designs under your pages are copies of the pictures in the list, at most one new one each time
  let painted = false; const all = [...$('bstrip').children]; if (all.every(b => b.dataset.drawn)) return;
  for (const i of all.map((b, i) => i).sort((a, b) => onScreen(all[b].firstChild) - onScreen(all[a].firstChild))) {
    const b = all[i], fresh = !$('bstyles').children[i].firstChild.dataset.done; if (b.dataset.drawn || fresh && painted) continue; painted ||= fresh;
    b.firstChild.getContext('2d').drawImage(designPic(i), 0, 0, b.firstChild.width, b.firstChild.height); b.dataset.drawn = 1;
  }
}
function moveHome() {
  if (!homeT) homeT = setInterval(homeTick, 90);
}

// ---- opening the recap or the scrapbook, and choosing a style ----
const toTop = () => { $('sbook').closest('.start').scrollTop = 0; };
function openBook(mode) {
  usePile(false); bookMode = mode; bookStep = 'pick'; show('book'); bookShow(); toTop();
  Promise.all([needScFonts(), loadDemo(), document.fonts?.load('700 40px "Archivo Narrow"')]).then(() => { bookArt = true; if (vw !== 'book' || bookBusy) return; bookShow(); }).catch(() => {});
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
