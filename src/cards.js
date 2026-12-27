// =====================================================================
// for a friend: three looks of its own (not the trends), with words ready to change. No AI
// =====================================================================
// each piece of text is one screen. ~ is the friend's name
const FRIEND = {
  birthday: ['HAPPYYY BIRTHDAYYYYY ~ 😭❤️', 'Genuinely so grateful to have you in my life,', 'even if your brain sometimes concerns me.', 'I hope life gives you all the happiness, love and success you deserve.', 'Never change (actually, maybe change a little).', 'Love you loads, you absolute menace. ❤️'],
  farewell: ['I hate that we’re at a point where we have to say goodbye,', 'but I’m so glad our paths crossed. 🥹', 'Thank you for all the memories, the laughs', 'and the countless stupid moments I’ll probably never stop talking about.', 'I hope life takes you to places you’ve always dreamed of', 'and gives you everything you deserve.', 'This isn’t goodbye, just a change of location for the same idiots.', 'Stay in touch, you have no choice.']
};
const FRIEND_SONG = { birthday: '“Happy Birthday” by Stevie Wonder', farewell: '“Yaaron” by KK' };
const BLACK = '#111';
const needCardFonts = () => Promise.all([needHand(), document.fonts?.load(`400 60px "Archivo Black"`), document.fonts?.load(`500 40px "Space Grotesk"`), document.fonts?.load(`700 40px "Space Grotesk"`)]).catch(() => {});

// the photos are shared out over the screens of words; with few photos they come round again
function screens(list, texts, draw) {
  const n = list.length, P = texts.length, out = []; let used = 0;
  texts.forEach((text, i) => {
    const take = n >= P ? Math.floor((n - used) / (P - i)) : 1, group = n >= P ? list.slice(used, used + take) : [list[i % n]]; used += take;
    const each = Math.max(0.7, Math.max(2.4, text.split(/\s+/).length * 0.34 + 1) / group.length);
    group.forEach((x, k) => out.push(scene(x, each, (g, t, im) => draw(g, { i, k, t: k * each + t, tk: t, len: each * group.length, text, im, x }))));
  });
  return out;
}

// ---- brutalist poster: flat colour, black borders, hard shadows, a ticker ----
function hardBox(g, x, y, w, h, fill_, edge = 10, drop = 20) { g.fillStyle = BLACK; g.fillRect(x + drop, y + drop, w, h); g.fillRect(x, y, w, h); g.fillStyle = fill_; g.fillRect(x + edge, y + edge, w - edge * 2, h - edge * 2); }
function ticker(g, words, y, h, t, bg, ink, dir = 1) {
  g.save(); g.fillStyle = bg; g.fillRect(0, y, RW, h); g.font = `400 ${h * 0.55}px ${HEAD}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = ink;
  const s = `${words} ✱ `, w = g.measureText(s).width || 400; for (let x = -((t * 140 * dir) % w + w) % w; x < RW; x += w) g.fillText(s, x, y + h / 2 + 3); g.restore();
}
function poster(g, o, top, name, H = RH) {
  const ph = Math.max(260, H - 580);
  const bg = POPS[(o.i + 1) % POPS.length]; flat(g, bg);
  ticker(g, `${top} ✱ ${name.toUpperCase()}`, 0, 110, o.t + o.i * 3, BLACK, bg);
  hardBox(g, 50, 160, 600, ph, BLACK); const z = 1.02 + 0.08 * Math.exp(-o.tk / 0.08); fill(g, o.im, 62, 172, 576, ph - 24, z);
  g.font = `400 58px ${HEAD}`; const F = fitLines(g, px => `400 ${px}px ${HEAD}`, o.text.toUpperCase(), 540, 5, o.size || (o.i ? 52 : 68), 30), lh = F.px * 1.16, h = F.L.length * lh + 70, y = H - 80 - h, pop = o.k ? 1 : 1 + 0.07 * Math.exp(-o.t / 0.09);
  g.save(); g.translate(360, y + h / 2); g.scale(pop, pop); g.rotate((o.i % 2 ? 1 : -1) * 0.012); hardBox(g, -320, -h / 2, 620, h, '#fff'); g.fillStyle = BLACK; g.font = `400 ${F.px}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  F.L.forEach((l, j) => g.fillText(l, -10, -h / 2 + 35 + lh * (j + 0.5), 570)); g.restore();
  g.save(); g.translate(625, 185); g.rotate(o.t * 0.8); starShape(g, 0, 0, 82, 52, 10, BLACK); starShape(g, 0, 0, 68, 44, 10, '#fff'); g.restore(); text(g, String(o.i + 1).padStart(2, '0'), 625, 187, 34, HEAD, BLACK, 90, 400);
}
function cPoster(list, { name, day, texts }) {
  const top = day === 'birthday' ? 'HAPPY BIRTHDAY' : 'BYE FOR NOW';
  return screens(list, texts, (g, o) => poster(g, o, top, name));
}

// the same poster as a year recap: one photo and its month at a time
function tBrutal(L, title) {
  const month = x => new Date(x.at).toLocaleString('en', { month: 'long' });
  return [still(onBeat(1.6), (g, t) => { flat(g, POPS[1]); ticker(g, title.toUpperCase(), 0, 110, t, BLACK, POPS[1]); ticker(g, title.toUpperCase(), RH - 110, 110, t, BLACK, POPS[1], -1); const s = 1 + 0.1 * Math.exp(-t / 0.1); g.save(); g.translate(360, 640); g.scale(s, s); hardBox(g, -310, -230, 600, 440, '#fff'); text(g, 'RECAP', -10, -90, 116, HEAD, BLACK, 540, 400); text(g, title.toUpperCase(), -10, 80, 76, HEAD, BLACK, 540, 400); g.restore(); }),
    ...L.map((x, i) => { const len = onBeat(0.8); return scene(x, len, (g, t, im) => poster(g, { i, k: 0, t, tk: t, len, text: month(x), size: 96, im }, title.toUpperCase(), 'recap')); })];
}

// ---- a letter: an envelope opens, the words get written under a taped photo ----
function paperSheet(g) {
  flat(g, '#b98b63'); g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#fdf8ea'; g.fillRect(36, 50, 648, 1180); g.restore();
  g.strokeStyle = 'rgba(70,110,170,.25)'; g.lineWidth = 2; for (let y = 184; y < 1210; y += 86) { g.beginPath(); g.moveTo(36, y); g.lineTo(684, y); g.stroke(); }
  g.strokeStyle = 'rgba(200,70,70,.45)'; g.beginPath(); g.moveTo(104, 50); g.lineTo(104, 1230); g.stroke();
}
function cLetter(list, { name, day, texts }) {
  const envelope = still(2.2, (g, t) => {
    flat(g, '#b98b63'); const open = clamp((t - 0.7) / 0.7, 0, 1), up = clamp((t - 1.3) / 0.8, 0, 1);
    g.save(); g.translate(360, 700);
    g.fillStyle = '#e4c79a'; g.fillRect(-270, -170, 540, 340);
    if (open >= 0.5) { g.fillStyle = '#d3b283'; g.beginPath(); g.moveTo(-270, -170); g.lineTo(0, -170 - 220 * (open * 2 - 1)); g.lineTo(270, -170); g.fill(); }
    g.fillStyle = '#fdf8ea'; g.fillRect(-235, -140 - up * 300, 470, 290); text(g, `for ${name}`, 0, -96 - up * 300, 76, HW, '#1f2a52', 420, 400);
    g.fillStyle = '#e4c79a'; g.beginPath(); g.moveTo(-270, -170); g.lineTo(0, 40); g.lineTo(270, -170); g.lineTo(270, 170); g.lineTo(-270, 170); g.closePath(); g.fill();
    g.strokeStyle = '#c29c69'; g.lineWidth = 3; g.beginPath(); g.moveTo(-270, 170); g.lineTo(0, 10); g.lineTo(270, 170); g.stroke();
    if (open < 0.5) { g.fillStyle = '#d9b887'; g.beginPath(); g.moveTo(-270, -170); g.lineTo(0, -170 + 210 * (1 - open * 2)); g.lineTo(270, -170); g.fill(); dot(g, 0, 40 * (1 - open * 2) - 10 * open, 34, '#a8261b'); }
    g.restore();
  });
  const pages = screens(list, texts, (g, o) => {
    paperSheet(g); const r = mulberry32(o.i * 71 + 3);
    g.save(); g.translate(384, 390 + (o.k ? 0 : 40 * Math.exp(-o.tk / 0.1))); g.rotate((r() - 0.5) * 0.12); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 20; g.shadowOffsetY = 8; g.fillStyle = '#fff'; g.fillRect(-232, -270, 464, 540); g.shadowColor = 'transparent'; fill(g, o.im, -212, -250, 424, 460, 1 + 0.03 * o.tk); g.fillStyle = 'rgba(245,213,71,.75)'; g.rotate(-0.05); g.fillRect(-90, -298, 180, 52); g.restore();
    g.font = `400 84px ${HW}`; g.fillStyle = '#1f2a52'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const F = fitLines(g, px => `400 ${px}px ${HW}`, o.text, 530, 5, 84, 48), all = F.L.join('').length; let left = Math.ceil(all * clamp(o.t / (o.len * 0.6), 0, 1));
    g.font = `400 ${F.px}px ${HW}`; F.L.forEach((l, j) => { if (left > 0) g.fillText(l.slice(0, left), 126, 776 + j * 86); left -= l.length; });
  });
  const end = still(2.2, (g, t) => { paperSheet(g); text(g, day === 'birthday' ? 'happy birthday,' : 'see you soon,', 376, 520, 76, HW, '#1f2a52', 560, 400); text(g, name, 376, 640, 110, HW, '#1f2a52', 560, 400); const s = 1 + 0.08 * Math.sin(t * 7); g.save(); g.translate(376, 830); g.scale(s, s); text(g, '♥', 0, 0, 120, GRO, '#d5322a'); g.restore(); });
  return [envelope, ...pages, end];
}

// ---- a chat: you send them photos and messages, one after the other ----
function cChat(list, { name, texts }) {
  const past = []; // what has been sent before each screen
  texts.forEach((s, i) => past.push(s));
  const face = list[0].img, pics = []; // the first photo of each screen, to scroll up later
  const items = screens(list, texts, (g, o) => {
    if (!o.k) pics[o.i] = o.x.img;
    flat(g, '#efe6d6'); let y = 1225;
    const bubble = (s, grow = 1) => { g.font = `500 38px ${GRO}`; const L = wrapText(g, s, 470), w = Math.max(...L.map(l => g.measureText(l).width)) + 56, h = L.length * 50 + 40; y -= h; g.save(); g.translate(690, y + h); g.scale(grow, grow); g.translate(-690, -y - h); g.fillStyle = '#c9f59a'; rrect(g, 690 - w, y, w, h, 28); g.fill(); g.strokeStyle = BLACK; g.lineWidth = 4; g.stroke(); g.fillStyle = BLACK; g.textAlign = 'left'; g.textBaseline = 'middle'; L.forEach((l, j) => g.fillText(l, 718 - w, y + 45 + j * 50)); g.restore(); y -= 18; };
    const photo = (im, grow = 1) => { const w = 430, h = 500; y -= h; g.save(); g.translate(690, y + h); g.scale(grow, grow); g.translate(-690, -y - h); g.fillStyle = BLACK; rrect(g, 690 - w, y, w, h, 28); g.fill(); g.save(); rrect(g, 696 - w, y + 6, w - 12, h - 12, 22); g.clip(); fill(g, im, 696 - w, y + 6, w - 12, h - 12); g.restore(); g.restore(); y -= 18; };
    const pop = t => 1 + 0.06 * Math.exp(-t / 0.07), typed = Math.min(0.7, o.len * 0.25);
    if (o.t > typed) bubble(o.text, pop(o.t - typed)); else { y -= 70; g.fillStyle = '#c9f59a'; rrect(g, 560, y, 130, 70, 28); g.fill(); g.strokeStyle = BLACK; g.lineWidth = 4; g.stroke(); for (let d = 0; d < 3; d++) dot(g, 595 + d * 30, y + 35 - Math.max(0, Math.sin(o.t * 12 - d)) * 8, 8, BLACK); y -= 18; }
    photo(o.im, pop(o.tk));
    for (let i = o.i - 1; i >= 0 && y > 130; i--) { bubble(past[i]); photo(pics[i] || list[i % list.length].img); }
    g.fillStyle = '#fff'; g.fillRect(0, 0, RW, 124); g.fillStyle = BLACK; g.fillRect(0, 124, RW, 6);
    g.save(); g.beginPath(); g.arc(86, 62, 42, 0, TAU); g.clip(); fill(g, face, 44, 20, 84, 84); g.restore();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 42px ${GRO}`; g.fillStyle = BLACK; g.fillText(name, 150, 48, 520); g.font = `500 26px ${GRO}`; g.fillStyle = '#4d4a42'; g.fillText('online', 150, 92);
  });
  const end = still(2, g => { flat(g, '#efe6d6'); text(g, '♥', 360, 560, 220, GRO, '#d5322a'); text(g, name, 360, 790, 90, GRO, BLACK, 600); });
  return [...items, end];
}

const FRIEND_LOOKS = [{ id: 'poster', name: 'Poster', build: cPoster }, { id: 'letter', name: 'Letter', build: cLetter }, { id: 'chat', name: 'Chat', build: cChat }];
let friendDay = 'birthday', friendLook = 'poster';
const friendName = () => $('fname').value.trim().replace(/\s+/g, ' ');
const friendTexts = () => $('fwords').value.split('\n').map(s => s.trim()).filter(Boolean);
const defaultWords = () => FRIEND[friendDay].join('\n');
function friendItems(list, id = friendLook, name = friendName() || 'bestie') {
  const texts = friendTexts().length ? friendTexts() : FRIEND[friendDay];
  return FRIEND_LOOKS.find(l => l.id === id).build(list, { name, day: friendDay, texts: texts.map(s => s.replaceAll('~', name)) });
}
