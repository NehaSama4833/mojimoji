// =====================================================================
// year recap templates. Each one makes a list of short scenes { len, clips, draw(g, t, live) } on a 720 x 1280 screen
// =====================================================================
const RW = 720, RH = 1280;
let BEAT = 0; // seconds between beats of the song, 0 when there is none
const onBeat = d => { if (!BEAT) return d; let s = BEAT; while (s > d * 1.4) s /= 2; return Math.max(1, Math.round(d / s)) * s; };
function findBeat(buf) { // how far apart the beats are: the gap at which the loud moments repeat best
  const x = buf.getChannelData(0), hop = Math.round(buf.sampleRate / 100), n = Math.min(Math.floor(x.length / hop), 6000), e = new Float32Array(n), on = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = i * hop; k < (i + 1) * hop; k += 4) s += x[k] * x[k]; e[i] = Math.sqrt(s); if (i) on[i] = Math.max(0, e[i] - e[i - 1]); }
  let best = 0, gap = 0; for (let L = 30; L <= 85; L++) { let s = 0; for (let i = L; i < n; i++) s += on[i] * on[i - L]; s /= n - L; if (s > best) { best = s; gap = L; } }
  return gap / 100;
}
const WARM = 'sepia(0.35) saturate(1.3) contrast(1.05)';
const CAN_FILTER = 'filter' in CanvasRenderingContext2D.prototype; // Safari has none
// the same colours without it: a brown wash for sepia, grey for less colour, the picture laid softly on itself for more
function tone(g, f, draw, x, y, w, h) {
  const n = k => +(f.match(new RegExp(k + '\\(([\\d.]+)'))?.[1] ?? (k === 'sepia' ? 0 : 1));
  const wash = (mode, a, col) => { if (a <= 0) return; g.globalCompositeOperation = mode; g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.fillRect(x, y, w, h); };
  g.save();
  wash('color', n('sepia'), '#a8763e');
  wash('saturation', 1 - n('saturate'), '#808080');
  const more = Math.max(0, n('saturate') - 1) + 2 * Math.max(0, n('contrast') - 1);
  if (more) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = Math.min(1, more); draw(); }
  g.restore();
}
function fill(g, im, x, y, w, h, zoom = 1, filter) { // a picture filling a box, a little closer when zoom is above 1
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (filter && CAN_FILTER) g.filter = filter;
  const draw = () => { g.save(); g.translate(x + w / 2, y + h / 2); g.scale(zoom, zoom); drawCover(g, im, im.videoWidth || im.width, im.videoHeight || im.height, -w / 2, -h / 2, w, h); g.restore(); };
  draw(); if (filter && !CAN_FILTER) tone(g, filter, draw, x, y, w, h);
  g.restore();
}
function text(g, s, x, y, size, font, col = '#fff', max = RW - 60, weight = 700) { g.save(); g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = size * 0.25; g.fillStyle = col; g.fillText(s, x, y, max); g.restore(); }
const flat = (g, col) => { g.fillStyle = col; g.fillRect(0, 0, RW, RH); };
// one scene for one photo or video. Very short ones show a still of the video
function scene(x, len, draw) {
  const play = x.vid && len >= 0.6;
  return { len, clips: play ? [{ key: 0, url: x.url, start: Math.max(0, x.dur / 2 - len / 2) }] : [], draw: (g, t, live) => { const v = live?.get(0); draw(g, t, v && v.readyState > 1 ? v : x.img); } };
}
const still = (len, draw) => ({ len, clips: [], draw });

// ---- the templates ----
function tDigicam(L, title) {
  const cam = (g, show) => { flat(g, '#ece7da'); g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 20; g.fillStyle = '#b9bcc0'; rrect(g, 30, 340, 660, 560, 40); g.fill(); g.restore(); g.fillStyle = '#17181a'; rrect(g, 56, 372, 480, 496, 14); g.fill(); if (show) show(); for (const [y, r] of [[430, 34], [520, 26], [700, 56], [820, 24]]) { dot(g, 612, y, r, '#54585e'); dot(g, 612, y, r * 0.66, '#2b2e33'); } text(g, 'MENU', 612, 610, 24, BOLD, '#222'); };
  return [still(onBeat(1.6), (g, t) => { cam(g, () => { g.fillStyle = '#fff'; g.fillRect(70, 386, 452, 468); text(g, title, 296, 620, 66, TYPE, '#333', 420); }); }),
    ...L.map((x, i) => { const len = onBeat(0.45); return scene(x, len, (g, t, im) => { cam(g, () => { fill(g, im, 70, 386, 452, 468, 1.02 + 0.04 * Math.exp(-t / 0.08), 'saturate(0.85) contrast(1.1)'); text(g, `${String(i + 1).padStart(3, '0')}/${L.length}`, 450, 830, 26, TYPE, '#ffd23f'); }); text(g, title, RW / 2, 1000, 56, HW, '#333'); }); })];
}
function tTV(L, title) {
  const tv = (g, show) => { flat(g, '#161210'); g.fillStyle = '#5a3d28'; rrect(g, 20, 250, 680, 700, 46); g.fill(); g.fillStyle = '#2a1c12'; rrect(g, 46, 280, 628, 540, 60); g.fill(); g.save(); rrect(g, 66, 300, 588, 500, 70); g.clip(); show(); g.globalAlpha = 0.18; g.fillStyle = '#000'; for (let y = 300; y < 800; y += 7) g.fillRect(66, y, 588, 2); g.restore(); for (const x of [140, 240]) { dot(g, x, 885, 34, '#cdb892'); g.fillStyle = '#5a3d28'; g.fillRect(x - 4, 855, 8, 34); } for (let k = 0; k < 9; k++) { g.fillStyle = '#2a1c12'; g.fillRect(400 + k * 28, 855, 14, 62); } };
  return [still(onBeat(2), g => tv(g, () => { g.fillStyle = '#5c6b73'; g.fillRect(66, 300, 588, 500); text(g, 'this was', 360, 500, 44, TYPE); text(g, title, 360, 590, 100, TYPE, '#fff', 560); })),
    ...L.map(x => scene(x, onBeat(0.9), (g, t, im) => tv(g, () => { fill(g, im, 66, 300, 588, 500, 1.05, 'sepia(0.25) saturate(1.2)'); if (t < 0.07) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(66, 300, 588, 500); } })))];
}
function tPopups(L, title) {
  return L.map((x, i) => scene(x, onBeat(0.35), (g, t, im) => {
    fill(g, im, 0, 0, RW, RH, 1.04, WARM); const r = mulberry32(i * 91 + 5), n = L[(i + 3) % L.length].img, w = 250 + r() * 130, h = w * (0.8 + r() * 0.45), pop = 1 + 0.12 * Math.exp(-t / 0.05);
    g.save(); g.translate(150 + r() * (RW - 300), 220 + r() * 780); g.scale(pop, pop); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24; g.fillStyle = '#fff'; g.fillRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14); g.shadowColor = 'transparent'; fill(g, n, -w / 2, -h / 2, w, h, 1, WARM); g.restore();
    text(g, title, 140, RH / 2, 46, SERIF, '#fff', 240); text(g, 'in pictures', RW - 140, RH / 2, 46, SERIF, '#fff', 240); for (const [sx, sy] of [[50, 60], [RW - 50, 60], [50, RH - 60], [RW - 50, RH - 60]]) starShape(g, sx, sy, 30, 13, 5, '#ff8fb1');
  }));
}
function tPile(L, title) {
  const put = (g, im, i, pop) => { const r = mulberry32(i * 331 + 7); g.save(); g.translate(360 + (r() - 0.5) * 50, 640 + (r() - 0.5) * 50); g.rotate((r() - 0.5) * 0.3); g.scale(pop, pop); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 26; g.fillStyle = '#fff'; g.fillRect(-222, -282, 444, 564); g.shadowColor = 'transparent'; fill(g, im, -206, -266, 412, 532); g.restore(); };
  return L.map((x, i) => scene(x, onBeat(0.55), (g, t, im) => {
    flat(g, '#f6f2ea'); for (const [sx, sy, R] of [[90, 140, 36], [640, 220, 24], [110, 1120, 26], [630, 1080, 40]]) starShape(g, sx, sy, R, R * 0.42, 5, '#f5d547');
    text(g, title, 360, 210, 92, HW, '#2b2118'); text(g, 'recap', 360, 1085, 92, HW, '#2b2118'); for (let k = Math.max(0, i - 5); k < i; k++) put(g, L[k].img, k, 1); put(g, im, i, 1 + 0.25 * Math.exp(-t / 0.06));
  }));
}
function tCollage(L, title) { // the pictures land one by one around a memory card, eight to a screen
  const AT = [[20, 40, 300, 340], [380, 70, 320, 260], [10, 420, 260, 380], [450, 380, 260, 340], [40, 840, 340, 300], [400, 760, 300, 380], [250, 240, 230, 240], [230, 900, 250, 340]];
  const card = g => { g.save(); g.translate(360, 640); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.fillStyle = '#17171c'; g.beginPath(); g.moveTo(-120, -160); g.lineTo(70, -160); g.lineTo(120, -110); g.lineTo(120, 160); g.lineTo(-120, 160); g.closePath(); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#d9b24c'; for (let k = -100; k < 50; k += 30) g.fillRect(k, -148, 18, 46); text(g, 'MY MEMORY', 0, -20, 34, BOLD); text(g, title, 0, 40, 44, HW, '#fff', 210); g.restore(); };
  return L.map((x, i) => scene(x, onBeat(0.5), (g, t, im) => {
    flat(g, '#2b1d16'); const base = i - i % 8; for (let k = base; k <= i; k++) { const [px, py, w, h] = AT[k % 8], r = mulberry32(k + 3), pop = k === i ? 1 + 0.2 * Math.exp(-t / 0.07) : 1; g.save(); g.translate(px + w / 2, py + h / 2); g.rotate((r() - 0.5) * 0.12); g.scale(pop, pop); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 20; g.fillStyle = '#f3ead8'; g.fillRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16); g.shadowColor = 'transparent'; fill(g, k === i ? im : L[k].img, -w / 2, -h / 2, w, h, 1, WARM); g.restore(); }
    card(g);
  }));
}
function tDiary(L, title) { // white pages: one big picture, then three, then two
  const sets = [1, 3, 1, 2, 1], pages = []; for (let i = 0, k = 0; i < L.length; k++) { const n = Math.min(sets[k % sets.length], L.length - i); pages.push(L.slice(i, i + n)); i += n; }
  const BOX = { 1: [[80, 250, 560, 780]], 2: [[120, 110, 480, 520], [120, 660, 480, 520]], 3: [[140, 70, 440, 360], [140, 460, 440, 360], [140, 850, 440, 360]] };
  const out = pages.map(p => { const draw = (g, t, im) => { flat(g, '#fdfcfa'); p.forEach((x, j) => { const [a, b, c, d] = BOX[p.length][j], z = 1 + 0.06 * Math.exp(-t / 0.1); fill(g, j === 0 && im ? im : x.img, a, b, c, d, z); }); }; return p.length === 1 ? scene(p[0], onBeat(1), draw) : still(onBeat(1.2), (g, t) => draw(g, t)); });
  return [still(onBeat(1.8), g => { flat(g, '#fdfcfa'); fill(g, L[0].img, 80, 250, 560, 780); text(g, title, 360, 590, 110, SERIF, '#f4c6dc', 520, 400); text(g, 'recap', 360, 690, 80, SERIF, '#f4c6dc', 520, 400); }), ...out, still(onBeat(1.6), g => { flat(g, '#fdfcfa'); fill(g, L[L.length - 1].img, 80, 250, 560, 780); text(g, 'bye <3', 360, 640, 84, SERIF, '#f4c6dc', 520, 400); })];
}
function tGlobe(L, title) {
  const tiles = L.map(x => { const c = mk('canvas'); c.width = 150; c.height = 190; const g = c.getContext('2d'); g.save(); rrect(g, 0, 0, 150, 190, 18); g.clip(); fill(g, x.img, 0, 0, 150, 190); g.restore(); return c; }), rows = 6, cols = 12, R = 430;
  const len = onBeat(clamp(L.length * 0.22, 7, 14));
  return [still(len, (g, t) => {
    flat(g, '#0e1210'); const spin = t * 0.55, grow = clamp(t / 1.4, 0.05, 1) * (t > len - 1 ? clamp(len - t, 0.05, 1) : 1), all = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const lon = c / cols * TAU + spin + (r % 2) * 0.26, lat = (r - (rows - 1) / 2) * 0.42, z = Math.cos(lon) * Math.cos(lat); if (z < 0.05) continue; all.push([z, Math.sin(lon) * Math.cos(lat), Math.sin(lat), tiles[(r * cols + c) % tiles.length]]); }
    all.sort((a, b) => a[0] - b[0]); for (const [z, x, y, tile] of all) { const k = (0.55 + 0.45 * z) * grow, w = 150 * k * Math.max(0.2, Math.sqrt(1 - x * x)), h = 190 * k; g.globalAlpha = 0.35 + 0.65 * z; g.drawImage(tile, 360 + x * R * grow - w / 2, 640 + y * R * 1.25 * grow - h / 2, w, h); } g.globalAlpha = 1;
    text(g, 'rewind', 360, 615, 96, SERIF); text(g, title, 360, 700, 64, HW, '#f5d547');
  })];
}
const STORY = ['a year to remember', 'days i’ll never forget', 'it all happened so fast', 'somedays felt like forever', 'but time never stood still', 'so much to be grateful for', 'and just like that', 'another chapter ends', 'until we meet again'];
function tStory(L) { // wide pictures with black above and below, one line at a time
  return L.map((x, i) => scene(x, onBeat(1.4), (g, t, im) => { flat(g, '#000'); fill(g, im, 0, 330, RW, 620, 1.02 + 0.05 * t / 1.4, 'contrast(1.08) saturate(1.15)'); const line = STORY[Math.min(STORY.length - 1, Math.floor(i * STORY.length / L.length))]; text(g, line, 360, 900, 36, SERIF, '#fff', 660, 400); }));
}
function tOneLine(L, title) {
  return L.map(x => scene(x, onBeat(0.7), (g, t, im) => { fill(g, im, 0, 0, RW, RH, 1.03 + 0.08 * Math.exp(-t / 0.09)); text(g, 'maybe', 360, 560, 46, BOLD, '#fff'); text(g, String(title).replace(/^my /i, ''), 360, 640, 100, BOLD); text(g, 'wasn’t that bad', 360, 725, 46, BOLD, '#fff'); }));
}
function tCredits(L, title) {
  const roll = ['STARRING', 'me', 'my favourite people', 'DIRECTED BY', 'bad decisions', 'MUSIC', 'that one song on repeat', 'LOCATIONS', 'my room', 'every food place', 'SPECIAL THANKS', 'mom and dad', 'the group chat', 'whoever took the photos', 'NO', 'sleep was found', 'THE END'];
  const each = onBeat(0.9), total = each * L.length;
  return L.map((x, i) => scene(x, each, (g, t, im) => {
    flat(g, '#000'); fill(g, im, 30, 390, 420, 500, 1.04, 'contrast(1.05)'); const y0 = RH + 40 - (i * each + t) / total * (RH + roll.length * 70 + 80);
    roll.forEach((s, k) => { const y = y0 + k * 70; if (y > -40 && y < RH + 40) text(g, s, 585, y, s === s.toUpperCase() ? 24 : 30, SERIF, s === s.toUpperCase() ? '#bbb' : '#fff', 250, 400); });
    text(g, `end of story ${String(title).replace(/^my /i, '')}`, 240, 340, 38, BOLD, '#ffd23f', 420);
  }));
}
function tHundred(L, title) {
  const n = L.length, head = (k, s) => still(onBeat(k), g => { flat(g, '#fff'); text(g, s, 360, 590, 200, BOLD, '#111'); });
  const word = String(title).replace(/^my /i, '');
  return [head(0.35, word.slice(0, 1)), head(0.35, word.slice(0, 3)), still(onBeat(1.2), g => { flat(g, '#fff'); text(g, word, 360, 580, 200, BOLD, '#111'); text(g, `IN ${n} PHOTOS`, 360, 730, 56, BOLD, '#111'); }),
    ...L.map((x, i) => scene(x, onBeat(0.22), (g, t, im) => { fill(g, im, 0, 0, RW, RH, 1.02); text(g, String(i + 1), 360, 1180, 70, BOLD); }))];
}
function tArchive(L, title) { // a maroon title, then pairs side by side
  const back = g => { flat(g, '#3d0c1c'); g.strokeStyle = 'rgba(255,220,190,.09)'; g.lineWidth = 3; for (let y = 60; y < RH; y += 150) for (let x = 40; x < RW; x += 150) mandala(g, x, y, 56, 'rgba(255,220,190,.1)'); };
  const pairs = []; for (let i = 0; i < L.length; i += 2) pairs.push(L.slice(i, i + 2));
  return [still(onBeat(0.4), g => { back(g); text(g, 'arch', 360, 640, 110, SERIF); }), still(onBeat(0.4), g => { back(g); text(g, 'iving', 360, 640, 110, SERIF); }), still(onBeat(1.6), g => { back(g); text(g, 'archiving', 360, 590, 100, SERIF, '#f6e7d4'); text(g, title, 360, 710, 120, HW, '#f6e7d4'); }),
    ...pairs.map(p => still(onBeat(1.1), (g, t) => { flat(g, '#000'); p.forEach((x, j) => fill(g, x.img, p.length === 1 ? 0 : j * 362, 190, p.length === 1 ? RW : 358, 900, 1.02 + 0.04 * t)); text(g, title.toUpperCase(), 360, 130, 34, SERIF); text(g, 'THROUGH MY LENS', 360, 1150, 34, SERIF); }))];
}
// name, how many it needs at least, how many look best, a song that would suit it (the person adds it themselves)
const RECAPS = [
  { id: 'brutal', name: 'Brutalist', min: 4, best: '20 to 30', song: '“360” by Charli xcx', build: tBrutal },
  { id: 'scrap', name: 'Scrapbook frames', min: 2, best: '15 to 30', song: '“Iktara” from Wake Up Sid' },
  { id: 'digicam', name: 'Digicam', min: 6, best: '15 to 25', song: '“Teenage Dream” by Katy Perry', build: tDigicam },
  { id: 'tv', name: 'Old TV', min: 6, best: '15 to 20', song: '“Purani Jeans” by Ali Haider', build: tTV },
  { id: 'popups', name: 'Photo pop-ups', min: 12, best: '40 to 60', song: '“As It Was” by Harry Styles', build: tPopups },
  { id: 'pile', name: 'Photo pile', min: 6, best: '20 to 30', song: '“Ilahi” from Yeh Jawaani Hai Deewani', build: tPile },
  { id: 'collage', name: 'Memory card', min: 8, best: '24 or 32', song: '“Yaadein” title song', build: tCollage },
  { id: 'diary', name: 'White diary', min: 8, best: '25 to 35', song: '“Kho Gaye Hum Kahan” from Baar Baar Dekho', build: tDiary },
  { id: 'globe', name: 'Spinning globe', min: 12, best: '40 or more', song: '“Blinding Lights” by The Weeknd', build: tGlobe },
  { id: 'story', name: 'Movie story', min: 9, best: '18 to 27', song: '“Experience” by Ludovico Einaudi', build: tStory },
  { id: 'oneline', name: 'Maybe it wasn’t bad', min: 8, best: '18 to 25', song: '“Good Days” by SZA', build: tOneLine },
  { id: 'credits', name: 'End credits', min: 8, best: '30 to 45', song: '“Yaaron” by KK', build: tCredits },
  { id: 'hundred', name: 'In 100 photos', min: 30, best: '100', song: '“Dog Days Are Over” by Florence + The Machine', build: tHundred },
  { id: 'archive', name: 'Archiving', min: 8, best: '20 to 30', song: '“Kabira” from Yeh Jawaani Hai Deewani', build: tArchive }
];
let recapId = 'brutal';
const recapNow = () => RECAPS.find(r => r.id === recapId);
