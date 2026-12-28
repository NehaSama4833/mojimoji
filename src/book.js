// =====================================================================
// scrapbook pages for Instagram (up to 80 photos), and a year recap video from photos and videos
// =====================================================================
let PH = 1350; // 1350: an Instagram post. 1920: a story
const BOOK_MAX = 100, PW = 1080;
let book = [], bookVids = 0, bookStyle = 0, bookSeed = 1, bookMode = 'pages', bookFiles = null, bookStop = false, bookBusy = false, recapSong = null;

// the paper of a design, painted once and kept
const scPapers = new Map();
function scPaper(B, seed, W, H) {
  const key = `${B.name}|${seed}|${W}|${H}|${bookTitle()}`; let c = scPapers.get(key);
  if (!c) { c = mk('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.scale(W / PW, W / PW); B.back(g, PW, H * PW / W, seed); if (scPapers.size >= 6) scPapers.delete(scPapers.keys().next().value); scPapers.set(key, c); }
  return c;
}
function bookBack(g, B, W, H, seed) { g.drawImage(scPaper(B, seed, W, H), 0, 0, W, H); }
function scFit(kind, asp, bw, bh) { // the biggest print of this shape that fits the box, edges and all
  const boxA = bw / bh, a = clamp(asp, boxA / 1.32, boxA * 1.32), [es, et, eb] = MOUNTS[kind];
  if (a >= 1) { const ph = Math.min(bw / (a + 2 * es), bh / (1 + et + eb)); return { pw: ph * a, ph }; }
  const pw = Math.min(bw / (1 + 2 * es), bh / (1 / a + et + eb)); return { pw, ph: pw / a };
}
function bookCard(g, B, img, x, y, w, h, seed, zoom = 1) { // one photo mounted, inside the box x y w h
  const r = mulberry32(seed * 977 + 3), kind = B.mounts[seed % B.mounts.length], { pw, ph } = scFit(kind, scAsp(img), w * 0.94, h * 0.94);
  scMount(g, B, kind, x + w / 2, y + h / 2, pw, ph, (r() - 0.5) * B.tilt * 1.6, img, seed, zoom);
}
function bookWords(g, B, text, x, y, size, max) {
  g.save(); g.font = `700 ${size}px ${B.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = size * 0.2;
  g.strokeStyle = 'rgba(28,16,8,.8)'; g.lineWidth = size * 0.16; g.strokeText(text, x, y, max); g.fillStyle = '#fffdf6'; g.fillText(text, x, y, max); g.restore();
}
function bookStickers(g, B, W, H, seed) { // a few of the design's stickers down the edges of a video frame
  const r = mulberry32(seed * 389 + 11), u = W / 1080; if (!B.stick.length) return;
  for (let k = 0; k < 3; k++) { const name = B.stick[(seed + k) % B.stick.length], x = (48 + r() * 36) * u; scStick(g, name, k % 2 ? W - x : x, H * (0.12 + 0.34 * k + r() * 0.12), (120 + ((seed + k) % 3) * 16) * u, (r() - 0.5) * 0.6, (B.colors || {})[name]); }
}

// ---- the pages ----
const bookTitle = () => $('btitle').value.trim() || `my ${new Date().getFullYear()}`;
// collages: where the photos go, by how many there are, as parts of the space under the title
const PACK = [
  [[.03, .02, .94, .96]],
  [[.02, .01, .84, .5], [.14, .49, .84, .5]],
  [[.01, .0, .98, .46], [.01, .45, .56, .55], [.45, .48, .54, .52]],
  [[.01, .0, .73, .43], [.51, .23, .48, .34], [.01, .44, .53, .56], [.47, .58, .52, .41]],
  [[.01, .0, .98, .4], [.01, .39, .4, .32], [.4, .38, .59, .31], [.01, .7, .52, .3], [.52, .68, .47, .32]],
  [[.01, .0, .98, .35], [.0, .34, .39, .32], [.38, .33, .62, .31], [.0, .65, .46, .34], [.46, .64, .29, .36], [.74, .66, .26, .31]],
  [[.01, .0, .98, .33], [.0, .32, .35, .3], [.35, .31, .64, .29], [.0, .6, .43, .4], [.43, .59, .26, .33], [.68, .59, .31, .21], [.68, .79, .31, .2]],
  [[.01, .0, .98, .31], [.0, .3, .35, .28], [.35, .29, .63, .28], [.0, .57, .4, .27], [.4, .56, .26, .32], [.66, .56, .33, .23], [.0, .83, .4, .17], [.66, .78, .33, .21]]
];
function bookPlan() { // 20 pages is the most Instagram takes in one post. The first one carries the title
  const B = BOOKS[bookStyle], n = book.length, per = Math.max(B.per || 4, Math.ceil(n / 20));
  if (B.pages) return dumpPlan(n);
  const first = Math.min(n, per), rest = n - first, P = Math.min(19, Math.ceil(rest / per));
  const counts = [first, ...Array.from({ length: P }, (_, i) => Math.floor(rest / P) + (i < rest % P ? 1 : 0))];
  let k = 0; return counts.map((c, i) => ({ title: !i, list: Array.from({ length: c }, () => k++) }));
}
// one page. live: videos that are playing, by the number of the photo. split: keep what lies on top apart, so a video can play under it
function bookPage(cvs, page, i, live, split) {
  if (BOOKS[bookStyle].pages) return dumpPage(cvs, page, i, live, split);
  const g = cvs.getContext('2d'), B = BOOKS[bookStyle], k = cvs.width / PW, seed = bookSeed * 101 + i * 7 + 1, r = mulberry32(seed * 13 + 5);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(scPaper(B, bookSeed + i, cvs.width, cvs.height), 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
  const over = split ? split.over.getContext('2d') : g; if (split) { over.setTransform(1, 0, 0, 1, 0, 0); over.clearRect(0, 0, split.over.width, split.over.height); over.setTransform(k, 0, 0, k, 0, 0); }
  const pics = page.list.map(n => (live && live.get(n)) || book[n].img), count = pics.length, hits = page.hits = [], boxes = [], placed = []; page.videos = [];
  const strips = B.name === 'Brutalist' ? 70 : 0, AX = PW * 0.022, AW = PW - AX * 2, top = page.title ? PH * 0.135 + strips * 0.5 : PH * 0.022 + strips, AH = PH - top - PH * 0.022 - (strips || (B.name === 'Old computer' ? 70 : 0));
  let slots;
  if (B.grid) { const rows = [[1], [1, 1], [1, 2], [2, 2], [2, 1, 2], [2, 2, 2]][Math.min(5, count - 1)], R = (i + bookSeed) % 2 ? [...rows].reverse() : rows; slots = [R.flatMap((c, row) => Array.from({ length: c }, (_, j) => [j / c, row / R.length, 1 / c, 1 / R.length]))]; }
  else if (B.pack || count > PLACES.length) slots = [PACK[Math.min(8, count) - 1]];
  else slots = PLACES[count - 1];
  const flip = (i + bookSeed) % 2 === 1, mirrored = flip ? slots.map(L => L.map(([x, y, w, h]) => [1 - x - w, y, w, h])) : slots;
  const { L, at } = scArrange(mirrored, pics.map(scAsp), AW, AH, bookSeed + i + bookStyle);
  L.forEach(([x, y, w, h], j) => { const n = page.list[at[j]]; placed.push({ j, n, img: pics[at[j]], x: AX + x * AW, y: top + y * AH, w: w * AW, h: h * AH }); });
  placed.sort((a, b) => !!book[a.n].vid - !!book[b.n].vid || a.j - b.j); // videos go on top, so they can be redrawn without covering anything
  const small = B.art ? 0.86 : B.pack || B.grid ? 1.02 : 1.02;
  for (const p of placed) {
    const kind = B.mounts[(p.j + i + bookSeed) % B.mounts.length], fit = B.grid ? { pw: p.w - 14, ph: p.h - 14 } : scFit(kind, scAsp(p.img), p.w * small, p.h * small), { pw, ph } = fit, m = Math.min(pw, ph), [es, et, eb] = MOUNTS[kind];
    const W = pw + es * m * 2, H = ph + (et + eb) * m, rot = B.grid ? 0 : (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.7) * B.tilt * (m > PW * 0.6 ? 0.45 : 1);
    const cx = clamp(p.x + p.w / 2 + (r() - 0.5) * p.w * 0.04, W * 0.47, PW - W * 0.47), cy = p.y + p.h / 2 + (r() - 0.5) * p.h * 0.03, sin = Math.sin(rot), cos = Math.cos(rot), turn = (dx, dy) => [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
    if (B.scraps && r() < 0.55) { const q = B.scraps[Math.floor(r() * B.scraps.length)]; scScrap(g, cx + (r() - 0.5) * m * 0.16, cy + (r() - 0.5) * m * 0.16, W * 1.03, H * 1.03, rot - Math.sign(rot || 1) * (0.04 + r() * 0.07), q.col, seed + p.j, q); }
    const tapes = [];
    if (B.tape && r() < 0.78) {
      const [look, col] = B.tape[Math.floor(r() * B.tape.length)], len = clamp(m * 0.36, 90, 210), wid = len * 0.3, how = r();
      if (how < 0.55) tapes.push([...turn((r() - 0.5) * W * 0.2, -H / 2 + wid * 0.08), len, wid, rot + (r() - 0.5) * 0.2, look, col]);
      else if (how < 0.8) tapes.push([...turn(-W / 2 + len * 0.14, -H / 2 + len * 0.14), len * 0.82, wid * 0.9, rot - 0.78, look, col], [...turn(W / 2 - len * 0.14, H / 2 - len * 0.14), len * 0.82, wid * 0.9, rot - 0.78, look, col]);
      else tapes.push([...turn(W / 2 - len * 0.14, -H / 2 + len * 0.14), len * 0.82, wid * 0.9, rot + 0.78, look, col]);
    }
    const pin = B.pins && r() < 0.45 ? turn((r() - 0.5) * W * 0.12, -H / 2 + m * 0.035) : null; if (pin) tapes.length = 0;
    const num = seed + p.n, draw = (to, img) => { scMount(to, B, kind, cx, cy, pw, ph, rot, img, num); tapes.forEach((t, q) => scTape(to, ...t, num + q)); if (pin) scStick(to, 'pin', ...pin, clamp(m * 0.11, 46, 66), 0, ['#d8402f', '#2f6fb5', '#f2b83b'][num % 3]); };
    draw(g, p.img); if (book[p.n].vid) page.videos.push({ n: p.n, draw });
    hits.push([p.n, cx - W / 2, cy - H / 2, W, H]); boxes.push([cx - W / 2 + 10, cy - H / 2 + 10, W - 20, H - 20]);
    p.at = { kind, cx, cy, W, H, m, rot, turn, es, et, eb };
  }
  if (B.art) for (const [name, x, y, z, a] of [['note', 0.075, 0.85, 120, -0.2], ['note', 0.91, 0.56, 96, 0.2]]) scStick(over, name, (flip ? 1 - x : x) * PW, y * PH, z, a, '#17100c');
  // stickers: in the biggest gaps, then one or two over the corner of a print
  if (B.stick.length) {
    if (page.title) boxes.push([PW * 0.12, 0, PW * 0.76, top]);
    const pickName = q => B.stick[(q + i * 2 + bookSeed) % B.stick.length], put = (name, x, y, size) => scStick(over, name, x, y, size, (r() - 0.5) * 0.7, (B.colors || {})[name]);
    const gaps = scFree(boxes, strips, 4); gaps.forEach((f, q) => put(pickName(q), f.x, f.y, clamp(f.r * 1.6, 80, B.pack ? 120 : 172)));
    const corners = B.pack ? 1 : Math.max(1, 3 - gaps.length);
    for (let q = 0; q < corners; q++) { const p = placed[(q * 2 + i) % placed.length]; if (!p) continue; const sx = (q + i) % 2 ? 1 : -1, sy = q % 2 ? 1 : -1, size = clamp(p.at.m * 0.26, 80, B.pack ? 110 : 134), [x, y] = p.at.turn(sx * p.at.W / 2, sy * p.at.H / 2); put(pickName(gaps.length + q), clamp(x, size * 0.45, PW - size * 0.45), clamp(y, size * 0.45 + strips, PH - size * 0.45 - strips), size); }
  }
  for (const p of placed) if (book[p.n].cap) { // what you wrote
    const a = p.at;
    if (a.kind === 'polaroid') { const [x, y] = a.turn(0, a.H / 2 - a.eb * a.m / 2); over.save(); over.translate(x, y); over.rotate(a.rot); scCaption(over, B, book[p.n].cap, 0, 0, a.W * 0.92, a.eb * a.m * 0.68, true); over.restore(); }
    else { const size = clamp(a.W * 0.11, 42, 76), [x, y] = a.turn(0, a.H / 2 - size * 0.5); over.save(); over.translate(x, clamp(y, size, PH - size - strips)); over.rotate(a.rot); scCaption(over, B, book[p.n].cap, 0, 0, a.W * 0.95, size, false); over.restore(); }
  }
  if (page.title) scTitle(over, B, bookTitle(), PW / 2, PH * 0.07 + strips * 0.8, PW * 0.86, 98, bookSeed);
  return cvs;
}

// ---- adding ----
async function smallPic(f, max) { // photos are made smaller at once, so 80 of them fit in a phone
  const bm = await createImageBitmap(f), s = Math.min(1, max / Math.max(bm.width, bm.height)), c = mk('canvas'); c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close(); return c;
}
const openClip = url => loadFrames(document.createElement('video'), url);
const seekTo = (v, t) => new Promise(r => { const done = () => { v.onseeked = null; r(); }; v.onseeked = done; setTimeout(done, 2500); v.currentTime = t; });
async function bookAdd(files) {
  if (bookBusy) return; bookBusy = true; bookFiles = null; let bad = 0, over = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i], vid = isVid(f); if (!vid && !isImg(f)) continue;
    if (book.length >= BOOK_MAX) { over++; continue; }
    $('bnote').textContent = `Adding ${i + 1} of ${files.length}…`;
    try {
      if (vid) {
        const url = URL.createObjectURL(f), v = await openClip(url), d = isFinite(v.duration) ? v.duration : 0; await seekTo(v, d / 2);
        const c = mk('canvas'); c.width = 800; c.height = Math.round(800 * v.videoHeight / v.videoWidth) || 800; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        v.removeAttribute('src'); v.load(); book.push({ vid: true, url, dur: d, img: c, at: f.lastModified, name: f.name });
      } else book.push({ img: await smallPic(f, 900), file: f, at: f.lastModified, name: f.name });
    } catch (e) { console.warn('book add', e); bad++; }
  }
  bookBusy = false;
  bookShow(); if (bad || over) status(over ? `${BOOK_MAX} is the most. I kept the first ${BOOK_MAX}.` : `${bad} couldn't be opened here.`);
}
function bookClear() { for (const x of book) if (x.url) URL.revokeObjectURL(x.url); book = []; bookFiles = null; bookShow(); }

// ---- the screen: first pick a style, then add your photos ----
let bookStep = 'pick', bookPass = 0, otherPile = [], friendPile = false; // your photos and your friend's are never mixed
function usePile(friend) { if (friend === friendPile) return; [book, otherPile] = [otherPile, book]; friendPile = friend; }
function bookShow() {
  const n = book.length, fixed = bookMode === 'pages' && BOOKS[bookStyle].pages, pages = bookMode === 'pages', friend = bookMode === 'friend', make = bookStep === 'make', R = friend ? { min: 1 } : recapNow(), grid = $('bgrid'), at = grid.scrollLeft, pass = ++bookPass; bookFiles = null; mine = null;
  $('bpick').hidden = make; $('bdo').hidden = !make; $('btpl').hidden = pages; $('bstyles').hidden = !pages; $('btitle').hidden = friend || pages && !n || fixed; $('bshuffle').hidden = !!fixed;
  $('bname').textContent = friend ? `For ${friendName()}` : make ? pages ? BOOKS[bookStyle].name : R.name : pages ? 'Scrapbook' : 'Year recap';
  $('bask').textContent = pages ? 'Pick a design for your pages.' : 'Pick a style. Your photos play oldest first.';
  [...$('btpl').children].forEach(x => x.setAttribute('aria-pressed', x.dataset.id === recapId));
  [...$('bstyles').children].forEach((x, i) => x.setAttribute('aria-pressed', i === bookStyle));
  $('bwrite').hidden = true; writing = null; grid.textContent = ''; $('bsave').hidden = true; $('bout').hidden = true;
  if (!make) return;
  const hero = $('bprev'), tall = pages ? 450 : 640; if (hero.height !== tall) hero.height = tall;
  $('bhero').hidden = pages && n > 0; if (pages && !n && demoDone) drawDesign(hero, bookStyle);
  const chips = pages ? fixed ? [`${DUMP_SIZE} photos fill 6 pages`, 'Videos move', 'Tap words to change them'] : ['Up to 100 photos', 'Videos move', 'Tap a photo to write on it'] : friend ? [FRIEND_LOOKS.find(l => l.id === friendLook).name, `Song idea: ${FRIEND_SONG[friendDay]}`] : [`${R.min} or more photos`, `Best with ${R.best}`, `Song idea: ${R.song}`];
  if (pages && n) $('bsize').before($('btitle')); else $('bmore').before($('btitle'));
  $('binfo').textContent = ''; for (const c of pages && n ? [] : chips) $('binfo').append(mk('span', '', c));
  $('badd').textContent = n ? 'Add more' : 'Add photos and videos'; $('badd').className = !n ? 'go' : pages ? 'wide' : '';
  $('bsong').hidden = pages || !n; $('bsong').textContent = recapSong ? `♪ ${recapSong.name.replace(/\.\w+$/, '').slice(0, 18)}` : 'Add a song';
  $('bmake').hidden = !n; $('bmake').disabled = !pages && n < R.min;
  $('bmake').textContent = pages ? 'Save all pages' : n < R.min ? `Add ${R.min - n} more to make it` : 'Make my video';
  $('bmore').hidden = !(pages && n);
  $('bnote').textContent = n ? `${n} added.${fixed && n < DUMP_SIZE ? ` ${DUMP_SIZE - n} more fill all 6 pages.` : ''}` : pages ? '' : 'Playing with sample photos.';
  $('bthumbs').textContent = ''; if (!pages) for (const x of book.slice(0, 40)) { const c = mk('canvas'); c.width = 108; c.height = 136; drawCover(c.getContext('2d'), x.img, x.img.width, x.img.height, 0, 0, 108, 136); $('bthumbs').append(c); }
  for (const b of $('bsize').children) b.setAttribute('aria-pressed', +b.dataset.h === PH);
  if (pages && n) {
    const plan = bookPlan(), later = [];
    plan.forEach((p, i) => {
      const d = mk('div'), c = mk('canvas'), save = mk('button', 'bsv', p.list.some(k => book[k].vid) ? `Save page ${i + 1} (video)` : `Save page ${i + 1}`); c.width = 540; c.height = Math.round(540 * PH / PW);
      save.hidden = !p.list.length; const paint = () => bookPage(c, p, i); if (i < 2) paint(); else later.push(paint);
      c.addEventListener('click', e => { // which photo was tapped
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * PW, y = (e.clientY - r.top) / r.height * PH, hit = p.hits && [...p.hits].reverse().find(([, a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h);
        if (hit) bookWrite(hit[0], c, p, i);
      });
      save.addEventListener('click', async () => { if (bookBusy) return; const f = await pageFile(p, i); if (f) handOver(f, f.name); });
      d.append(c, save); grid.append(d);
    });
    const next = () => { if (pass === bookPass && later.length) { later.shift()(); setTimeout(next, 0); } }; setTimeout(next, 0); // the other pages follow, so the screen never sticks
    grid.scrollLeft = at; bookCount(); stripShow();
  }
}
function bookCount() { const g = $('bgrid'), d = g.firstElementChild, n = g.childElementCount; if (!d) return; const i = clamp(Math.round(g.scrollLeft / (d.offsetWidth + 14)), 0, n - 1); $('bcount').textContent = n === 1 ? 'Tap a photo to change it.' : g.scrollWidth > g.clientWidth + 4 ? `Page ${i + 1} of ${n}. Swipe for more.` : `${n} pages. Tap a photo to change it.`; }
function stripShow() {
  const s = $('bstrip');
  if (!s.childElementCount) BOOKS.forEach((B, i) => { const b = mk('button'), c = mk('canvas'); c.width = 144; c.height = 180; b.append(c, mk('span', '', B.name)); b.addEventListener('click', () => { if (!bookBusy && bookStyle !== i) { bookStyle = i; bookShow(); } }); s.append(b); });
  [...s.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === bookStyle)));
  const b = s.children[bookStyle]; s.scrollLeft = b.offsetLeft - s.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; moveHome();
}
let writing = null;
function bookWrite(n, c, p, i) { if (bookBusy) return; writing = { n, c, p, i }; $('bwrite').hidden = false; const own = typeof n === 'string'; $('bword').value = (own ? dumpWords[n] : book[n].cap) ?? p.words?.[n] ?? ''; $('bwfirst').hidden = own || !i; $('bwgone').hidden = own; $('bwrite').scrollIntoView({ block: 'nearest' }); }
function bookWrote() { if (!writing) return; const { n, c, p, i } = writing, s = $('bword').value.trim(); if (typeof n === 'string') dumpWords[n] = s; else book[n].cap = s; bookPage(c, p, i); $('bwrite').hidden = true; bookFiles = null; $('bsave').hidden = true; writing = null; }
function bookMove(first) { // to the front, or off the pages (and back with Undo)
  if (!writing || bookBusy) return; const n = writing.n, [x] = book.splice(n, 1);
  if (first) { book.unshift(x); bookShow(); $('bgrid').scrollLeft = 0; return; }
  bookShow(); status('Photo removed.', 'Undo', () => { book.splice(Math.min(n, book.length), 0, x); bookShow(); });
}
async function pageFile(p, i) { // a picture, or a short video if something on the page moves
  const num = String(i + 1).padStart(2, '0');
  if (!p.list.some(k => book[k].vid)) return new File([await pageBlob(p, i)], `mojimoji-${num}.jpg`, { type: 'image/jpeg' });
  const clips = p.list.filter(k => book[k].vid).slice(0, 4).map(k => ({ key: k, url: book[k].url, start: Math.max(0, book[k].dur / 2 - 2.5) })), c = mk('canvas'), over = mk('canvas'); c.width = over.width = PW; c.height = over.height = PH; c.dataset.final = 1;
  await needScFonts(); bookPage(c, p, i, await bigPics(p), { over }); // the still parts are painted once
  const item = { len: 5, clips, draw: (g, t, live) => { g.drawImage(c, 0, 0); for (const v of p.videos) { const el = live?.get(v.n); if (el && el.readyState > 1) v.draw(g, el); } g.drawImage(over, 0, 0); } };
  return bookFilm([item], { w: PW, h: PH, name: `mojimoji-${num}` });
}
async function bigPics(p) { // the saved page is made from your photos at their best, not from the small copies on screen
  const big = new Map();
  for (const n of p.list) if (book[n].file) try { big.set(n, await smallPic(book[n].file, 1700)); } catch (e) {}
  return big;
}
const pageBlob = async (p, i) => { const c = mk('canvas'); c.width = PW; c.height = PH; c.dataset.final = 1; await needScFonts(); bookPage(c, p, i, await bigPics(p)); return new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); };
function zip(files) { // many pictures in one file, for browsers that can't share them all at once
  const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = d => { let c = -1; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const le = list => new Uint8Array(list.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255)));
  const parts = [], dir = []; let at = 0;
  for (const [name, data] of files) {
    const nm = new TextEncoder().encode(name), c = crc(data), same = [[20, 2], [0, 2], [0, 2], [0, 2], [33, 2], [c, 4], [data.length, 4], [data.length, 4], [nm.length, 2], [0, 2]];
    parts.push(le([[0x04034b50, 4], ...same]), nm, data); dir.push(le([[0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), nm); at += 30 + nm.length + data.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0);
  return new Blob([...parts, ...dir, le([[0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]])], { type: 'application/zip' });
}
async function bookReady() { // step 1: make the pages. Step 2 is its own tap, or phones refuse to open the share sheet
  const plan = bookPlan().filter(p => p.list.length), files = [];
  for (let i = 0; i < plan.length; i++) { $('bnote').textContent = `Making page ${i + 1} of ${plan.length}…`; const f = await pageFile(plan[i], i); if (!f) return; files.push(f); await sleep(0); }
  bookFiles = files; $('bnote').textContent = `${files.length} pages are ready.`; $('bsave').hidden = false; $('bsave').textContent = 'Save them to my phone'; $('bsave').scrollIntoView({ block: 'nearest' });
}
async function bookHand() {
  if (!bookFiles) return;
  if (bookFiles.length === 1) return handOver(bookFiles[0], bookFiles[0].name);
  if (navigator.canShare && navigator.canShare({ files: bookFiles })) { try { await navigator.share({ files: bookFiles }); status('Done.'); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  handOver(zip(await Promise.all(bookFiles.map(async f => [f.name, new Uint8Array(await f.arrayBuffer())]))), 'mojimoji-pages.zip');
}

// ---- the video: your pages as a reel, or your year ----
let bookShot = ''; // a picture from the middle of the last recording
async function bookFilm(items, o = {}) { // items: { len, draw(g, t, videos), clips? }. Gives back the video file
  const mime = window.MediaRecorder && MIMES.find(m => MediaRecorder.isTypeSupported(m)), c = $('bcv');
  if (!mime || !c.captureStream) { status('This browser can\'t make videos. Try Chrome or Safari.'); return null; }
  const was = bookBusy, hero = $('bhero').hidden; bookBusy = true; bookStop = false; c.hidden = false; $('bstop').hidden = false; $('bsave').hidden = true; $('bhero').hidden = true; $('bout').hidden = true; $('bout').pause(); c.width = o.w || 720; c.height = o.h || 1280;
  const g = c.getContext('2d'); ensureAC(); await ac.resume(); const out = ac.createMediaStreamDestination(); let song = null;
  const hush = ac.createConstantSource(); hush.offset.value = 0; hush.connect(out); hush.start(); // without any sound going in, some browsers cut the video short
  if (recapSong && bookMode !== 'pages') try { song = ac.createBufferSource(); song.buffer = await ac.decodeAudioData(await recapSong.arrayBuffer()); song.loop = true; song.connect(out); song.connect(ac.destination); } catch (e) { song = null; status('That song can\'t be read here. Making it without.'); }
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  const vs = c.captureStream(30), rec = new MediaRecorder(new MediaStream([...vs.getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: mime, videoBitsPerSecond: 8e6 });
  const parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; const done = new Promise(r => { rec.onstop = r; });
  rec.start(500); rec.pause(); song?.start();
  c.scrollIntoView({ block: 'nearest' });
  let clock = 0;
  for (let i = 0; i < items.length && !bookStop; i++) {
    const it = items[i], live = new Map(), srcs = []; $('bnote').textContent = items.length > 1 ? `Recording ${i + 1} of ${items.length}. Keep this screen open.` : 'Recording. Keep this screen open.';
    if (it.clips?.length) {
      rec.pause(); // the clips load while nothing is being recorded
      for (const [k, clip] of it.clips.entries()) try {
        const v = await openClip(clip.url); v.loop = true; await seekTo(v, clip.start);
        if (!song && !k) { const src = ac.createMediaElementSource(v); src.connect(out); src.connect(ac.destination); srcs.push(src); } else v.muted = true;
        await v.play().catch(() => { v.muted = true; return v.play(); }); live.set(clip.key, v);
      } catch (e) { console.warn('recap clip', e); }
    }
    if (i === items.length >> 1) { it.draw(g, it.len * 0.9, live); bookShot = c.toDataURL('image/jpeg', 0.8); }
    it.draw(g, 0, live); if (rec.state === 'paused') { rec.resume(); clock = performance.now(); } else clock ||= performance.now();
    for (let t = 0; t < it.len && !bookStop; t = (performance.now() - clock) / 1000) { it.draw(g, Math.max(0, t), live); await sleep(Math.max(5, Math.min(30, (it.len - t) * 1000))); }
    clock += it.len * 1000;
    for (const v of live.values()) { v.pause(); v.removeAttribute('src'); v.load(); } for (const x of srcs) x.disconnect();
  }
  rec.stop(); await done; try { song?.stop(); } catch (e) {} hush.stop(); vs.getTracks().forEach(x => x.stop()); bookBusy = was; $('bstop').hidden = true; c.hidden = true; $('bhero').hidden = hero;
  if (bookStop) { $('bnote').textContent = 'Stopped.'; return null; }
  return new File([new Blob(parts, { type: mime.split(';')[0] })], `${o.name || 'mojimoji-video'}.${mime.includes('mp4') ? 'mp4' : 'webm'}`, { type: mime.split(';')[0] });
}
async function bookVideo(items, name) {
  const f = await bookFilm(items, { name }); if (!f) return;
  const v = $('bout'); URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(f); v.poster = bookShot; v.hidden = false; $('bhero').hidden = true;
  bookFiles = [f]; $('bnote').textContent = 'Your video is ready.'; $('bsave').hidden = false; $('bsave').textContent = 'Save the video'; $('bsave').scrollIntoView({ block: 'nearest' });
}
function pagesReel() {
  const B = BOOKS[bookStyle];
  return bookPlan().filter(p => p.list.length).map((p, i) => { const page = mk('canvas'); page.dataset.final = 1; page.width = 720; page.height = B.pages ? 1280 : Math.round(720 * PH / PW); bookPage(page, p, i); // collage pages bring their own paper to the edges
    return { len: 1.6, draw: (g, t) => { const z = 1 + 0.03 * t / 1.6 + 0.05 * Math.exp(-t / 0.09); if (!B.pages) bookBack(g, B, 720, 1280, bookSeed); g.save(); g.translate(360, 640); g.scale(z, z); if (B.pages) { g.drawImage(page, -360, -640); g.restore(); return; } g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 30; const h = Math.min(1240, 680 * PH / PW), w = h * PW / PH; g.drawImage(page, -w / 2, -h / 2, w, h); g.restore(); } }; });
}
function recapReel(list = [...book].sort((a, b) => a.at - b.at), title = bookTitle()) {
  const B = BOOKS[bookStyle].pages ? BOOKS.find(x => !x.pages) : BOOKS[bookStyle], months = new Set(list.map(x => new Date(x.at).toISOString().slice(0, 7))).size > 1;
  const raw = list.reduce((a, x) => a + (x.vid ? 3 : 1.6), 0), k = Math.min(1, 86 / raw); // at most about a minute and a half
  const card = (text, small) => ({ len: 2, draw: (g, t) => { bookBack(g, B, 720, 1280, bookSeed); const z = 1 + 0.12 * Math.exp(-t / 0.15); g.save(); g.translate(360, 640); g.scale(z, z); bookWords(g, B, text, 0, -30, 120, 640); bookWords(g, B, small, 0, 80, 46, 620); g.restore(); bookStickers(g, B, 720, 1280, bookSeed); } });
  const items = list.map((x, i) => {
    const len = Math.max(0.6, (x.vid ? Math.min(3, x.dur || 3) : 1.6) * k), label = months ? new Date(x.at).toLocaleString('en', { month: 'long' }).toLowerCase() : '';
    return { len, clips: x.vid ? [{ key: 0, url: x.url, start: Math.max(0, x.dur / 2 - len / 2) }] : [],
      draw: (g, t, live) => { const v = live?.get(0); bookBack(g, B, 720, 1280, bookSeed + i); bookCard(g, B, v && v.readyState > 1 ? v : x.img, 20, 100, 680, 1030, bookSeed * 31 + i, x.vid ? 1 : 1 + 0.07 * t / len); if (label) bookWords(g, B, label, 360, 1190, 64, 640); bookStickers(g, B, 720, 1280, bookSeed + i); } };
  });
  return [card(title, 'a little recap'), ...items, card('that was it', 'see you next year')];
}

$('bsize').addEventListener('click', e => { const h = +e.target.dataset.h; if (h && !bookBusy) { PH = h; bookShow(); } });
$('bwok').addEventListener('click', bookWrote); $('bwfirst').addEventListener('click', () => bookMove(true)); $('bwgone').addEventListener('click', () => bookMove(false)); $('bgrid').addEventListener('scroll', bookCount, { passive: true }); $('bword').addEventListener('keydown', e => { if (e.key === 'Enter') bookWrote(); });
$('badd').addEventListener('click', () => $('fbook').click());
$('fbook').addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) bookAdd(fs); });
$('bsong').addEventListener('click', () => $('fbsong').click());
$('fbsong').addEventListener('change', e => { recapSong = e.target.files[0] || recapSong; e.target.value = ''; bookShow(); });
$('btitle').addEventListener('change', () => { if (!bookBusy) bookShow(); });
$('bshuffle').addEventListener('click', () => { if (!bookBusy) { bookSeed++; bookShow(); } });
$('bclear').addEventListener('click', () => { if (!bookBusy) bookClear(); });
$('bmake').addEventListener('click', async () => { if (bookBusy || !book.length) return; if (bookMode === 'pages') { bookBusy = true; await bookReady(); bookBusy = false; } else await makeRecap(); });
async function makeRecap() {
  BEAT = 0; bookBusy = true;
  if (recapSong) try { ensureAC(); await ac.resume(); BEAT = findBeat(await ac.decodeAudioData(await recapSong.arrayBuffer())); } catch (e) {}
  await needCardFonts(); bookBusy = false;
  const list = [...book].sort((a, b) => a.at - b.at);
  if (bookMode === 'friend') return bookVideo(friendItems(list), `mojimoji-${friendDay}`);
  const R = recapNow(); await bookVideo(R.build ? R.build(list, bookTitle()) : recapReel(), `mojimoji-${R.id}`);
}
$('breel').addEventListener('click', () => { if (!bookBusy && book.length) bookVideo(pagesReel(), 'mojimoji-scrapbook'); });
$('bstop').addEventListener('click', () => { bookStop = true; });
$('bsave').addEventListener('click', bookHand);
$('bback').addEventListener('click', () => { if (bookBusy) { bookStop = true; return; } $('bout').pause(); if (bookMode === 'friend') show('friend'); else if (bookStep === 'make') { bookStep = 'pick'; bookShow(); toTop(); } else show('start'); });
