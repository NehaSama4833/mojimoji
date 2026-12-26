
// =====================================================================
// memes: which ones, when, and where
// =====================================================================
const clean = s => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}' ]/gu, '');
const plain = s => clean(hinglish(s)).trim(); // the word the way people type it, also when it's in Hindi letters
// a word -> emoji list for English and Hinglish, made from open data (see words.json). Loaded once, when the editor opens
let WMAP = null, wordsP = null;
function needWords() {
  return wordsP ||= fetch(here + 'words.json').then(r => { if (!r.ok) throw new Error(`words ${r.status}`); return r.json(); }).then(j => {
    const M = new Map(); let part = 0; // three parts: good on its own, good on "every word", and only an idea
    for (const l of j.words.split('\n')) { if (l === '#') { part++; continue; } const i = l.indexOf(':'), e = l.slice(0, i).split(' '); for (const w of l.slice(i + 1).split(',')) M.set(w, { e, strong: part === 0, ok: part < 2 }); }
    WMAP = M; memeCache.key = ''; return true;
  }).catch(e => { wordsP = null; console.warn('word list', e); return false; });
}
const ENDS = [[/ies$/, 'y'], [/es$/, ''], [/s$/, ''], [/(.)\1ing$/, '$1'], [/ing$/, ''], [/ing$/, 'e'], [/(.)\1ed$/, '$1'], [/ed$/, ''], [/ed$/, 'e'], [/ly$/, '']];
function lookWord(w) { // {e: [emoji], strong} for one word (already plain), also for "dogs", "running", "cried"
  if (!WMAP || !w) return null; const q = w.replace(/'s$|'/g, ''), hit = WMAP.get(q); if (hit) return hit;
  if (q.length > 3) for (const [a, b] of ENDS) if (a.test(q)) { const x = WMAP.get(q.replace(a, b)); if (x) return x; }
  return null;
}
const PICT = /\p{Extended_Pictographic}(\uFE0F|\p{Emoji_Modifier})?(\u200d\p{Extended_Pictographic}(\uFE0F|\p{Emoji_Modifier})?)*|[\u{1F1E6}-\u{1F1FF}]{2}/gu;
function emojiFor(s) { // for a word, a few words, or an emoji somebody typed
  const typed = s.match(PICT); if (typed) return [...new Set(typed)].slice(0, 4);
  const w = plain(s), all = lookWord(w); if (all) return all.e; const out = []; for (const p of w.split(/\s+/)) { const x = lookWord(p); if (x) out.push(...x.e); } return [...new Set(out)].slice(0, 4);
}

// w: words that always count. s: everyday words that only count when they stand out ("wait what", "really?")
const WORD_MEMES = [
  { w: ['wait what', 'huh', 'excuse me', 'say what', 'what the', 'kya bol raha', 'kya bol rahe', 'matlab kya', 'are kya'], s: ['what', 'wait', 'kya', 'kyun', 'kay'], fx: 'zoom', e: '❓' },
  { w: ['no way', 'omg', 'oh my god', 'oh no', 'shocked', 'insane', 'baap re', 'hey bhagwan', 'oh teri', 'hadd hai'], fx: 'zoom', e: '😱' },
  { w: ['bro', 'bruh', 'dude', 'arre bhai', 'are bhai', 'oh bhai'], s: ['bhai', 'yaar'], fx: 'zoom', e: '💀' },
  { w: ['lol', 'haha', 'hahaha', 'lmao', 'funny', 'mazaak', 'mazak'], s: ['joke', 'maza', 'mast'], how: 'burst', e: '😂' },
  { w: ['love it', 'so cute', 'love you'], s: ['love', 'cute', 'crush', 'pyaar', 'pyar', 'dil'], how: 'burst', e: '❤️' },
  { w: ['money', 'rich', 'paisa', 'paise'], s: ['paid', 'cash', 'salary'], how: 'burst', e: '💸', snd: 'cash' },
  { w: ['so crazy', 'on fire', 'is crazy', 'is fire', 'aag laga di'], s: ['fire', 'lit', 'crazy', 'paagal', 'pagal'], how: 'burst', e: '🔥' },
  { w: ['crying', 'so sad', 'ro raha', 'ro rahi'], s: ['sad', 'cry', 'rona', 'dukh'], how: 'burst', e: '😭', tint: 1, snd: 'womp' },
  { w: ['boom', 'bang'], fx: 'shake', how: 'few', e: '💥' },
  { w: ['yay', 'let\'s go', 'we won', 'i won', 'jeet gaye', 'shabash'], s: ['finally', 'won', 'yes', 'badhai'], how: 'burst', e: '🎉', snd: 'tada' },
  { w: ['sus', 'suspicious', 'oh really', 'sach mein', 'sach me'], s: ['really', 'accha', 'acha'], fx: 'freeze', e: '🤨' }
];
const REACTS = {
  laugh: { label: 'laugh', fx: 'zoom', e: '😂', big: ['I\'M CRYING', 'DEAD', 'HELP'] },
  shock: { label: 'shocked face', fx: 'zoom', e: '😱', big: ['WAIT WHAT', 'NAH', 'BRO WHAT'] },
  brow: { label: 'raised eyebrows', fx: 'freeze', e: '🤨', big: ['SUS', 'OH REALLY?', 'HMM'] }
};
// which face the character makes, and which movie scene fits, for some emoji
const MOOD_FOR = Object.fromEntries('laugh 😂🤣😆,shock 😱😮😲🤯😳,cry 😭😢💔🥲😔,angry 😡😠🤬😤👊🥊,love ❤️😍🥰😘💕💍👰,cool 😎🕶️🧊,dead 💀☠️👻⚰️🔪,sus 🤨👀🙄😒🚩🐍🤥,sleepy 😴💤🛏️🥱,rich 💸💰🤑💵🏦,think 🤔❓🧠💡🧮📚,party 🎉🥳🎂🏆💃🎊,sweat 😬😰😅📝📊⏰,clap 👏🙌🫡,palm 🤦😩😫🙅,happy 👍✅😊☀️🌸👌'.split(',').flatMap(x => { const [m, es] = x.split(' '); return [...es.matchAll(PICT)].map(y => [y[0].replace(/\uFE0F/g, ''), m]); }));
const SCENE_FOR = Object.fromEntries('romance ❤️😍🥰😘💕👰💍🌹,sadrain 😢😭💔🥲😔🌧️☔,horror 👻😨🎃🕷️,hero 👑💪🦸😎🦁🐐🥇,villain 😡🦹🤬😈🐍,action 🔥💥🥊👊💣🚀,confetti 🎉🥳🏆🎂🎊'.split(',').flatMap(x => { const [m, es] = x.split(' '); return [...es.matchAll(PICT)].map(y => [y[0].replace(/\uFE0F/g, ''), m]); }));
const forEmoji = (T, e) => T[(e || '').replace(/\uFE0F/g, '')];

// where the face is at a moment of the video (from the face scan), in video-picture coordinates
function faceAt(st) {
  const tr = S.faceKey === srcKey ? S.faceTrack : null; if (!tr || !tr.length) return null;
  let best = null, bd = 0.8;
  for (const f of tr) { const d = Math.abs(f[0] - st); if (d < bd) { bd = d; best = f; } }
  return best ? { x: best[1], y: best[2], s: best[3] } : null;
}
// video time -> edit time(s) where that moment is on screen
function outTimes(st) {
  const r = [];
  for (const sh of shots) { if (isPic(sh)) continue; if (st >= sh.src && st < sh.src + srcLen(sh)) r.push(outAt(sh, st)); }
  return r;
}
// every word gets a name that stays the same when captions move: the word, and the how-manieth time it's said
let idsKey = null, idsAre = [];
function wordIds() { if (idsKey === S.lyrics && idsAre.length === words.length) return idsAre; const n = {}; idsKey = S.lyrics; idsAre = words.map(x => { const w = plain(x.w) || x.w; n[w] = (n[w] || 0) + 1; return `${w}:${n[w]}`; }); return idsAre; }
const wordOut = i => { const t = S.times[i]; if (t == null) return null; const o = t - S.songStart; return o < -0.01 || o > dur ? null : Math.max(0, o); };
// words that have an emoji, but that people say all the time: these don't get a meme by themselves in "Lots"
const TOO_COMMON = new Set('who what why how where when no yes nahi haan one two three first say said see look go over sit stand time wait stop log bas kya kyun kaise kahan theek ok okay think talk today new naya big small late kaam work people life world home ghar jaldi chalo start end run walk day like bolo suno dekho saw hear here speak open close last high low long cut write read best new'.split(' '));

// fills in everything a meme needs to be drawn
function memeOf(a, t, more) {
  const c = a.card && CARDS[a.card], f = a.fx && FXS[a.fx], mine = a.my && MY.get(a.my), how = a.how;
  const d = a.d || Math.max(c ? c.d : 0, f ? f.d : 0, a.moji ? 2 : 0, a.my ? (mine && mine.len > 0.4 ? Math.min(mine.len, 5) : 1.9) : 0, how === 'rain' ? 2 : how ? 1.4 : 0, a.big ? 1.25 : 0) || 1.3;
  const snd = !S.memeSound ? '' : a.snd != null ? a.snd : c ? c.snd : f ? f.snd : mine && mine.pcm ? `my:${a.my}` : how === 'mini' ? '' : 'pop';
  const st = a.vt ?? (vOK && shots.length && !isPic(shots[shotAt(t)]) ? srcTime(shots[shotAt(t)], t) : null), F = st != null ? faceAt(st) : null;
  return { ...a, t, d, snd, size: a.size || 1, x: F ? F.x : 0.5, y: F ? F.y : 0.42, s: F ? F.s : 0.35, face: !!F, ...more };
}
let memeCache = { key: '', list: [] };
function memeEvents() {
  const tsum = S.times.reduce((a, x) => a + (x || 0), 0);
  const key = [S.memeLevel, S.reactMemes, S.memeSound, tsum.toFixed(3), S.songStart, (S.reacts || []).length, S.reactKey === srcKey, shots.length, dur.toFixed(2), S.memeOff.join(','), JSON.stringify(S.memeAdd), MY.size, myVer, S.lyrics].join('|');
  if (memeCache.key === key) return memeCache.list;
  const list = [], ids = wordIds(), taken = [], on = new Set(); if (S.door === 'trend') { memeCache = { key, list }; return list; }
  for (const a of S.memeAdd) {
    let t = null; const i = a.on ? ids.indexOf(a.on) : -1;
    if (i >= 0) { t = wordOut(i); on.add(a.on); } else t = a.vt != null ? outTimes(a.vt)[0] ?? null : a.t;
    if (t == null || t > dur) continue;
    list.push(memeOf(a, t, { mine: true, wi: i })); taken.push(t);
  }
  if (S.reactMemes && S.reactKey === srcKey) for (const r of S.reacts || []) {
    const R = REACTS[r.k]; if (!R) continue; const id = `r${Math.round(r.t * 10)}`; if (S.memeOff.includes(id)) continue;
    for (const t of outTimes(r.t)) { list.push(memeOf({ fx: R.fx, e: R.e, how: 'few', big: R.big[Math.round(r.t * 10) % R.big.length], snd: R.fx === 'zoom' ? 'boom' : '' }, t, { id, x: r.x, y: r.y, s: r.s, face: true, label: R.label })); taken.push(t); }
  }
  const lv = S.memeLevel, trig = [...MY.values()].filter(m => m.when && m.kind !== 'snd');
  if (lv !== 'off') {
    const P1 = words.map(x => plain(x.w)), free = (t, gap) => taken.every(x => Math.abs(x - t) >= gap); let n = 0, lastScene = -9; const gap = lv === 'few' ? 2 : lv === 'lots' ? 2.4 : 3;
    words.forEach((wd, i) => {
      const t = wordOut(i), id = `w:${ids[i]}`; if (t == null || on.has(ids[i]) || S.memeOff.includes(id)) return;
      const one = P1[i], two = i + 1 < words.length ? `${one} ${P1[i + 1]}` : '', three = i + 2 < words.length ? `${two} ${P1[i + 2]}` : '', add = a => { list.push(memeOf(a, t, { id, wi: i, label: `“${wd.w}”` })); };
      const own = trig.find(m => !(m.stock && list.some(a => a.my === m.id)) && [m.when, ...(m.also || [])].some(w => [one, two, three].includes(plain(w)))); if (own && free(t, 0.6)) { add({ my: own.id, size: own.size || 1, fill: own.fill }); taken.push(t); return; }
      const alone = lineIdx(wd.line).length <= 2 || /[!?]$/.test(wd.w), m = WORD_MEMES.find(x => x.w.includes(three) || x.w.includes(two) || x.w.includes(one) || (alone && x.s && x.s.includes(one)));
      if (m && free(t, gap)) { add({ fx: m.fx, how: m.how || 'few', e: m.e, tint: m.tint, snd: m.snd ?? (m.fx === 'freeze' ? '' : m.fx ? 'boom' : 'pop') }); taken.push(t); return; }
      if (lv === 'few') return;
      const pair = two && WMAP ? WMAP.get(two) : null, x = pair || lookWord(one); if (!x || !x.strong) { if (lv === 'all' && x && x.ok) add({ e: x.e[0], how: 'mini', d: 0.75 }); return; }
      if (free(t, gap) && (alone || pair || !TOO_COMMON.has(one))) {
        const e = x.e[0], sc = forEmoji(SCENE_FOR, e); n++;
        if (sc && t - lastScene > 7) { lastScene = t; add({ fx: sc, e, how: 'pop', snd: sc === 'confetti' ? 'tada' : FXS[sc].snd }); } else if (n % 4 === 2) add({ moji: forEmoji(MOOD_FOR, e) || 'happy', e }); else if (n % 4 === 0) add({ e, how: 'burst' }); else add({ e, how: 'pop' });
        taken.push(t);
      } else if (lv === 'all') add({ e: x.e[0], how: 'mini', d: 0.75 });
    });
  }
  list.sort((a, b) => a.t - b.t);
  memeCache = { key, list }; return list;
}
function memesOn(t) { const r = []; for (const ev of memeEvents()) { if (ev.t > t) break; if (t < ev.t + ev.d) r.push(ev); } return r; }
// for the camera: pull in on the face, shake, or drift slowly like in a movie
function memeCam(t) {
  let ev = null; for (const x of memesOn(t)) if (x.fx && FXS[x.fx] && FXS[x.fx].cam) ev = x; if (!ev) return null;
  const u = t - ev.t; return { x: ev.face || ev.fx === 'zoom' ? ev.x : null, y: ev.y, ...FXS[ev.fx].cam(u, ev.d, fadeInOut(u, ev.d, 0.1, 0.25), ev) };
}
const freezeC = document.createElement('canvas'); let frozenFor = '';
function memeFreeze(t, w, h) { // holds the picture still for a moment, with a quick flash
  const ev = memesOn(t).filter(x => x.fx === 'freeze').pop(); if (!ev) { frozenFor = ''; return; }
  const u = t - ev.t, k = fadeInOut(u, ev.d, 0.1, 0.25);
  if (frozenFor !== `${ev.id}@${ev.t}` || freezeC.width !== w || freezeC.height !== h) { sizeTo(freezeC, w, h).drawImage(cv, 0, 0); frozenFor = `${ev.id}@${ev.t}`; }
  const [px, py] = faceOnScreen(ev, w, h), z = 1 + 0.35 * k;
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.translate(px, py); ctx.scale(z, z); ctx.translate(-px, -py); ctx.drawImage(freezeC, 0, 0, w, h); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,.55)'; ctx.fillRect(0, 0, w, h); ctx.restore();
  if (u < 0.08) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - u / 0.08)})`; ctx.fillRect(0, 0, w, h); }
}
let lastMemeCam = null;
// the face's spot on screen, through the current camera crop, and about how tall it is
function faceOnScreen(ev, w, h) {
  if (!lastMemeCam || !ev.face) return [w / 2, h * 0.42, h * 0.27];
  const c = lastMemeCam, x = ((ev.x - (c.c[0] - c.s[0] / 2)) / c.s[0]) * w, y = (1 - (((1 - ev.y) - (c.c[1] - c.s[1] / 2)) / c.s[1])) * h;
  return [clamp(x, w * .15, w * .85), clamp(y, h * .15, h * .85), clamp(ev.s / c.s[1], 0.12, 0.7) * h];
}
const aimOf = (ev, w, h) => { const f = faceOnScreen(ev, w, h), k = ev.size || 1; return ev.px != null ? [ev.px * w, ev.py * h, f[2] * k] : [f[0], f[1], f[2] * k]; };
// captions sit high, in the middle or low: memes keep out of their way
function capZone(t) { if (!words.length) return 'low'; const k = curWord(t + S.songStart), li = k < 0 ? 0 : words[k].line, sp = spotOf(li); if (sp === 'custom') { const y = placeOf(li).y; return y < 0.3 ? 'top' : y < 0.55 ? 'mid' : 'low'; } return ['top', 'ul', 'ur'].includes(sp) ? 'top' : ['center', 'left', 'right'].includes(sp) ? 'mid' : 'low'; }
function placeMeme(ev, what, w, h) { // the middle of the sticker
  if (ev.px != null) return [ev.px * w, ev.py * h];
  const z = capZone(ev.t), [fx, fy, fs] = faceOnScreen(ev, w, h), m = Math.min(w, h);
  if (what === 'card') { const at = CARDS[ev.card].at, low = titleOn(ev.t) && S.titlePos === 'top'; return [w / 2, h * (at === 'top' ? (z === 'top' ? 0.76 : low ? 0.36 : 0.17) : at === 'low' ? (z === 'low' ? 0.24 : 0.74) : z === 'mid' ? 0.26 : 0.44)]; }
  if (what === 'moji') return [ev.face && Math.abs(fx - w / 2) > w * 0.06 ? (fx > w / 2 ? w * 0.25 : w * 0.75) : w * 0.74, h * (z === 'low' ? 0.48 : z === 'mid' ? 0.76 : 0.62)];
  if (what === 'my') return [w / 2, h * (z === 'low' ? 0.32 : z === 'mid' ? 0.22 : 0.6)];
  if (what === 'pop') return ev.face ? [clamp(fx + (fx > w * 0.55 ? -1 : 1) * fs * 0.5, w * 0.17, w * 0.83), clamp(fy - fs * 0.45, h * 0.12, h * 0.7)] : [w / 2, h * (z === 'top' ? 0.44 : titleOn(ev.t) && S.titlePos === 'top' ? 0.38 : z === 'mid' ? 0.22 : 0.28)];
  return [fx, fy - m * 0.1]; // a burst starts just above the face
}
const posterC = document.createElement('canvas'); let posterFor = '';
function poster(ev, w, h) { // a photo of the face for the wanted poster, taken at the first moment
  const id = `${ev.id}@${ev.t}@${w}`; if (posterFor === id) return posterC; const [x, y, s] = aimOf({ ...ev, px: null, size: 1 }, w, h), H = clamp(s * 1.35, h * 0.2, h * 0.9), W = Math.min(w, H * 430 / 380), g = sizeTo(posterC, 430, 380);
  g.fillStyle = '#777'; g.fillRect(0, 0, 430, 380); g.drawImage(cv, clamp(x - W / 2, 0, w - W), clamp(y - H * 0.5, 0, h - H), W, H, 0, 0, 430, 380); posterFor = id; return posterC;
}
// everything that lies on the picture but under the captions
function underMeme(g, ev, u, w, h, at, src) {
  if (ev.tint) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(120,150,255,${0.5 * fadeInOut(u, ev.d)})`; g.fillRect(0, 0, w, h); g.restore(); }
  if (ev.fx && !['zoom', 'shake', 'freeze'].includes(ev.fx)) drawFx(g, ev.fx, u, ev.d, w, h, at, src);
  if (ev.my && ev.fill) { const p = myFrame(ev.my, u); if (p) { if (!MY.get(ev.my).cut) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); } drawCover(g, p, p.width, p.height, 0, 0, w, h); } }
}
// stickers on top of everything. Gives back the box it covers
function overMeme(g, ev, u, w, h, pos, pic) {
  const m = Math.min(w, h), D = ev.d; let box = null; const mark = (x, y, a, b, ax = x, ay = y) => { box = [x - a, y - b, x + a, y + b, ax, ay]; };
  if (ev.my && !ev.fill) { const p = myFrame(ev.my, u); if (p) { const [x, y] = pos('my'), k = 0.56 * m * ev.size / Math.max(p.width, p.height), s = inOut(u, D), W = p.width * k, H = p.height * k; g.save(); g.translate(x, y); g.scale(s, s); g.drawImage(p, -W / 2, -H / 2, W, H); g.restore(); mark(x, y, W / 2, H / 2); } }
  if (ev.card) {
    const C = CARDS[ev.card], s = m / 1000 * (C.full ? 1 : ev.size), [x, y] = C.full ? [w / 2, h / 2] : pos('card'); g.save(); g.translate(x, y); g.scale(s, s);
    const [a, b] = C.draw(g, u, D, { text: ev.text || C.alts[0].replace('~', '…'), W: w / s, H: h / s, k: s, pic: C.pic ? pic : null }); g.restore(); if (!C.full) mark(x, y, a * s, b * s);
  }
  if (ev.moji) { const [x, y] = pos('moji'), s = m * 0.00165 * ev.size * inOut(u, D); g.save(); g.translate(x, y); g.scale(s, s); if (s > 0) moji(g, ev.moji, u, ev.e, ev.text); g.restore(); mark(x, y + m * 0.03 * ev.size, m * 0.22 * ev.size, m * (ev.e || ev.text ? 0.27 : 0.21) * ev.size, x, y); }
  else if (ev.how && ev.e) { const how = ev.how, [x, y] = pos(how === 'mini' ? 'mini' : how === 'pop' ? 'pop' : 'burst'), [a, b] = drawEmoji(g, how, ev.e, u, D, w, h, x, y, ev.size, Math.round(ev.t * 1000)); if (a) mark(x, y, a, b); }
  return box;
}
function memeUnder(t, w, h) { const on = memesOn(t); for (const ev of on) { if (ev.card === 'wanted') poster(ev, w, h); underMeme(ctx, ev, t - ev.t, w, h, aimOf(ev, w, h), cv); } }
let memeBoxes = [];
function memeOverlay(t, w, h) {
  memeBoxes = [];
  for (const ev of memesOn(t)) {
    const u = t - ev.t, pos = what => what === 'mini' ? miniSpot(ev, w, h) : placeMeme(ev, what, w, h), b = overMeme(ctx, ev, u, w, h, pos, posterC);
    const f = ev.fx && FXS[ev.fx], a = f && f.aim ? aimOf(ev, w, h) : null, box = b || (a ? [a[0] - a[2] * 0.45, a[1] - a[2] * 0.5, a[0] + a[2] * 0.45, a[1] + a[2] * 0.5] : null);
    if (box && ev.id) memeBoxes.push({ id: ev.id, ev, box, x: b ? b[4] : a[0], y: b ? b[5] : a[1] });
    if (ev.big) bigText(ev, u, w, h);
  }
}
function miniSpot(ev, w, h) { // right above the caption
  const m = Math.min(w, h), c = lastCap, r = m * 0.11, dx = ((Math.round(ev.t * 10) % 5) - 2) * w * 0.05; if (!c) { const z = capZone(ev.t); return [w / 2 + dx, h * (z === 'low' ? 0.6 : z === 'mid' ? 0.36 : 0.32)]; }
  const up = c.y0 - r * 1.1, y = up > h * 0.1 ? up : c.y0 + c.totalH + r * 1.2; return [clamp(c.x0 + c.boxW / 2 + dx, r, w - r), clamp(y, r, h - r)];
}
function bigText(ev, u, w, h) { // meme text for face reactions, top or bottom, away from the captions
  const m = Math.min(w, h), D = ev.d, fs = Math.round(m * 0.12), sc = 1 + 0.3 * Math.pow(1 - clamp(u / 0.12, 0, 1), 2);
  ctx.save(); ctx.globalAlpha = clamp((D - u) / 0.2, 0, 1); ctx.translate(w / 2, capZone(ev.t) === 'top' ? h * 0.84 : h * 0.13); ctx.scale(sc, sc);
  ctx.font = `400 ${fs}px ${WF_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const k = Math.min(1, w * 0.9 / ctx.measureText(ev.big).width); ctx.scale(k, k);
  ctx.strokeStyle = '#000'; ctx.lineWidth = fs * 0.16; ctx.strokeText(ev.big, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(ev.big, 0, 0); ctx.restore();
}
let lastFxT = -1;
function playMemes(t0, t1) { // their sounds, while previewing
  if (!S.memeSound || !ac || t1 <= t0 || t1 - t0 > 0.5) return;
  for (const ev of memeEvents()) if (ev.snd && ev.t > t0 && ev.t <= t1) { try { const s = startSound(ac, ev.snd, ac.destination, 0, msd); if (s) { if (ev.snd.startsWith('my:')) s.stop(ac.currentTime + Math.max(ev.d, 0.3)); livesnd.add(s); s.onended = () => livesnd.delete(s); } } catch (e) {} }
}
const livesnd = new Set();
function hushMemes() { for (const s of livesnd) { try { s.stop(); } catch (e) {} } livesnd.clear(); }

// =====================================================================
// your own memes: pictures, GIFs, clips and sounds, kept in this browser
// =====================================================================
const MY = new Map(); let myDB = null, mineP = null, myVer = 0;
const dbDone = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
async function mineBox(mode) {
  if (!myDB) { const r = indexedDB.open('mojimoji-memes', 1); r.onupgradeneeded = () => r.result.createObjectStore('m', { keyPath: 'id' }); myDB = await dbDone(r); }
  return myDB.transaction('m', mode).objectStore('m');
}
function needMine() {
  return mineP ||= (async () => {
    try { for (const m of (await dbDone((await mineBox('readonly')).getAll())).sort((a, b) => a.at - b.at)) { try { MY.set(m.id, { ...m, frames: await Promise.all((m.frames || []).map(b => createImageBitmap(b))) }); } catch (e) {} } } catch (e) { console.warn('own memes', e); }
    await needScenes(); myVer++; return true;
  })();
}
const toBlob = c => new Promise(r => c.toBlob(b => b && b.type === 'image/webp' ? r(b) : c.toBlob(r, 'image/png'), 'image/webp', 0.9));
async function keepMine(m) { try { const frames = []; for (const f of m.frames) { let c = f; if (!c.toBlob) { c = mk('canvas'); c.width = f.width; c.height = f.height; c.getContext('2d').drawImage(f, 0, 0); } frames.push(await toBlob(c)); } await dbDone((await mineBox('readwrite')).put({ ...m, frames })); return true; } catch (e) { console.warn('keep', e); return false; } }
function myFrame(id, u) { const m = MY.get(id); if (!m || !m.frames.length) return null; if (m.frames.length < 2) return m.frames[0]; const t = ((u % m.len) + m.len) % m.len; let i = 0; while (i < m.ends.length - 1 && m.ends[i] <= t) i++; return m.frames[i]; }
const mySnd = new Map();
function mySound(id) { const m = MY.get(id); if (!m || !m.pcm) return null; let b = mySnd.get(id); if (!b) { b = new AudioBuffer({ length: m.pcm.length, numberOfChannels: 1, sampleRate: 24000 }); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = m.pcm[i] / 32768; mySnd.set(id, b); } return b; }
async function pcmOf(file, max) { // the sound of a clip: one channel, small
  try {
    const AC = window.AudioContext || window.webkitAudioContext, dc = new AC(), ab = await file.arrayBuffer(), b = await new Promise((res, rej) => { const p = dc.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); dc.close?.();
    const n = Math.floor(Math.min(b.duration, max) * 24000), o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.max(1, n), 24000), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); const d = (await o.startRendering()).getChannelData(0);
    let pk = 0; for (const x of d) pk = Math.max(pk, Math.abs(x)); if (pk < 0.004) return null; const k = Math.min(4, 0.9 / pk), out = new Int16Array(d.length); for (let i = 0; i < d.length; i++) out[i] = Math.round(clamp(d[i] * k, -1, 1) * 32767 * Math.min(1, (d.length - i) / 240)); return out;
  } catch (e) { return null; }
}
const MAX_FRAMES = 60;
function shrink(src, iw, ih, side) { const k = Math.min(1, side / Math.max(iw, ih)), c = mk('canvas'); c.width = Math.max(2, Math.round(iw * k)); c.height = Math.max(2, Math.round(ih * k)); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); return c; }
function thin(frames, times) { // too many frames: keep every second or third one
  if (frames.length <= MAX_FRAMES) return [frames, times]; const st = Math.ceil(frames.length / MAX_FRAMES), f = [], t = []; for (let i = 0; i < frames.length; i += st) { f.push(frames[i]); t.push(times.slice(i, i + st).reduce((a, b) => a + b, 0)); } return [f, t];
}
// reads a GIF into full pictures (browsers don't let a page step through the frames of a GIF by itself)
function readGif(buf) {
  const b = new Uint8Array(buf); if (String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') return null;
  let p = 6; const u16 = () => { const v = b[p] | b[p + 1] << 8; p += 2; return v; }, W = u16(), H = u16(), flags = b[p++]; p += 2; if (!W || !H || W * H > 9e6) return null;
  const table = n => { const t = b.subarray(p, p + 3 * n); p += 3 * n; return t; }, G = flags & 128 ? table(2 << (flags & 7)) : null, blocks = () => { const parts = []; let n = 0; while (p < b.length) { const s = b[p++]; if (!s) break; parts.push(b.subarray(p, p + s)); n += s; p += s; } const o = new Uint8Array(n); let q = 0; for (const x of parts) { o.set(x, q); q += x.length; } return o; };
  const c = mk('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), frames = [], times = []; let delay = 0.1, clear = -1, dispose = 0;
  while (p < b.length) {
    const k = b[p++]; if (k === 0x3b) break;
    if (k === 0x21) { const kind = b[p++]; if (kind === 0xf9) { p++; const f = b[p++], d = u16(), ti = b[p++]; p++; delay = d < 2 ? 0.1 : d / 100; clear = f & 1 ? ti : -1; dispose = f >> 2 & 7; } else blocks(); continue; }
    if (k !== 0x2c) break;
    const x0 = u16(), y0 = u16(), w = u16(), h = u16(), f = b[p++], T = f & 128 ? table(2 << (f & 7)) : G, min = b[p++], data = blocks(); if (!T || !w || !h) break;
    // unpack the squeezed pixel list (LZW)
    const px = new Uint8Array(w * h), pre = new Uint16Array(4096), suf = new Uint8Array(4096), st = new Uint8Array(4097), CL = 1 << min, EOI = CL + 1; let size = min + 1, next = CL + 2, old = -1, bits = 0, nb = 0, q = 0, o = 0, first = 0; for (let i = 0; i < CL; i++) suf[i] = i;
    while (o < px.length) {
      while (nb < size && q < data.length) { bits |= data[q++] << nb; nb += 8; } if (nb < size) break; const code = bits & (1 << size) - 1; bits >>>= size; nb -= size;
      if (code === CL) { size = min + 1; next = CL + 2; old = -1; continue; } if (code === EOI) break;
      let cd = code, n = 0; if (old < 0) { px[o++] = first = suf[code]; old = code; continue; } if (code >= next) { st[n++] = first; cd = old; } while (cd >= CL) { st[n++] = suf[cd]; cd = pre[cd]; } first = suf[cd]; st[n++] = first; while (n && o < px.length) px[o++] = st[--n];
      if (next < 4096) { pre[next] = old; suf[next] = first; next++; if (next === 1 << size && size < 12) size++; } old = code;
    }
    const keep = dispose === 3 ? g.getImageData(0, 0, W, H) : null, w2 = Math.min(w, W - x0), h2 = Math.min(h, H - y0); if (w2 < 1 || h2 < 1) continue; const im = g.getImageData(x0, y0, w2, h2), d = im.data, lace = f & 64, rows = []; if (lace) for (const [a, s] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = a; y < h; y += s) rows.push(y);
    for (let r = 0; r < h; r++) { const y = lace ? rows[r] : r; if (y >= h2) continue; for (let x = 0; x < w2; x++) { const v = px[r * w + x]; if (v === clear) continue; const i = (y * w2 + x) * 4; d[i] = T[v * 3]; d[i + 1] = T[v * 3 + 1]; d[i + 2] = T[v * 3 + 2]; d[i + 3] = 255; } }
    g.putImageData(im, x0, y0); frames.push(shrink(c, W, H, 360)); times.push(delay); if (frames.length >= 400) break;
    if (dispose === 2) g.clearRect(x0, y0, w, h); else if (keep) g.putImageData(keep, 0, 0);
  }
  return frames.length ? [frames, times] : null;
}
async function readMoving(file) { // moving WebP and PNG pictures, where the browser can
  if (!window.ImageDecoder || !/webp|png|avif/.test(file.type)) return null;
  try {
    const d = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type }); await d.tracks.ready; const n = Math.min(400, d.tracks.selectedTrack.frameCount); if (n < 2) return null; const frames = [], times = [];
    for (let i = 0; i < n; i++) { const { image } = await d.decode({ frameIndex: i }); frames.push(shrink(image, image.displayWidth, image.displayHeight, 360)); times.push(Math.max(0.02, (image.duration || 1e5) / 1e6)); image.close(); } d.close(); return [frames, times];
  } catch (e) { return null; }
}
async function readClip(file) { // up to 5 seconds of a clip, 12 pictures a second
  const v = document.createElement('video'), url = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  try {
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('clip')); setTimeout(() => rej(new Error('clip')), 12000); });
    const L = Math.min(5, isFinite(v.duration) ? v.duration : 5), frames = [], times = [], n = Math.max(1, Math.min(MAX_FRAMES, Math.floor(L * 12)));
    for (let i = 0; i < n; i++) { await seekEl(v, Math.min(L - 0.02, (i + 0.5) * L / n)); frames.push(shrink(v, v.videoWidth, v.videoHeight, 400)); times.push(L / n); busy('Getting your clip ready…', i / n); }
    return [frames, times];
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
// what's behind the meme: green or blue (a green screen), one flat colour, or a normal picture
function bgOf(c) {
  const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, P2 = []; for (let x = 0; x < w; x += 2) P2.push(x, x + (h - 1) * w); for (let y = 0; y < h; y += 2) P2.push(y * w, y * w + w - 1);
  const px = P2.map(i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]]); if (px.filter(q => q[3] < 40).length > px.length * 0.2) return { kind: 'none' };
  const med = k => px.map(q => q[k]).sort((a, b) => a - b)[px.length >> 1], c0 = [med(0), med(1), med(2)], share = px.filter(q => Math.abs(q[0] - c0[0]) + Math.abs(q[1] - c0[1]) + Math.abs(q[2] - c0[2]) < 90).length / px.length;
  const green = px.filter(q => q[1] > 70 && q[1] > 1.35 * Math.max(q[0], q[2])).length / px.length, blue = px.filter(q => q[2] > 90 && q[2] > 1.45 * Math.max(q[0], q[1])).length / px.length;
  return green > 0.45 ? { kind: 'green', c: c0 } : blue > 0.6 && share > 0.6 ? { kind: 'blue', c: c0 } : share > 0.82 ? { kind: 'flat', c: c0 } : { kind: 'none' };
}
function cutOut(c, bg) {
  const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, w, h), d = im.data;
  if (bg.kind === 'green' || bg.kind === 'blue') {
    const a = bg.kind === 'green' ? 1 : 2, b1 = 0, b2 = bg.kind === 'green' ? 2 : 1, full = Math.max(30, bg.c[a] - Math.max(bg.c[b1], bg.c[b2])), lo = full * 0.18, hi = full * 0.6;
    for (let i = 0; i < d.length; i += 4) { const o = Math.max(d[i + b1], d[i + b2]), k = d[i + a] - o; if (k <= lo) { if (k > 0) d[i + a] = o + k * 0.5; continue; } d[i + 3] = k >= hi ? 0 : d[i + 3] * (hi - k) / (hi - lo); d[i + a] = o + lo * 0.4; }
  } else { // one flat colour: take it away from the edges inwards, so the same colour inside the picture stays
    const [r, q, b] = bg.c, off = i => Math.abs(d[i * 4] - r) + Math.abs(d[i * 4 + 1] - q) + Math.abs(d[i * 4 + 2] - b), seen = new Uint8Array(w * h), st = [], go = i => { if (!seen[i] && off(i) < 60) { seen[i] = 1; st.push(i); } };
    for (let x = 0; x < w; x++) { go(x); go(x + (h - 1) * w); } for (let y = 0; y < h; y++) { go(y * w); go(y * w + w - 1); } while (st.length) { const i = st.pop(), x = i % w; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < w * (h - 1)) go(i + w); }
    for (let i = 0; i < w * h; i++) if (seen[i]) d[i * 4 + 3] = 0; else { const x = i % w; if ((x && seen[i - 1]) || (x < w - 1 && seen[i + 1]) || (i >= w && seen[i - w]) || (i < w * (h - 1) && seen[i + w])) d[i * 4 + 3] = clamp((off(i) - 40) * 2.2, 60, 255); }
  }
  g.putImageData(im, 0, 0); return c;
}
async function makeMine(file, cut) { // cut: true, false, or empty to decide by itself (green screens go, other pictures stay whole)
  if (/^audio\//.test(file.type) || /\.(mp3|m4a|wav|ogg|aac|opus)$/i.test(file.name)) { const pcm = await pcmOf(file, 6); if (!pcm) throw new Error('sound'); return { kind: 'snd', w: 0, h: 0, frames: [], ends: [], len: pcm.length / 24000, pcm, bg: 'none', cut: false }; }
  let got = null, pcm = null; const vid = isVid(file);
  if (vid) { got = await readClip(file); pcm = await pcmOf(file, 5); }
  else { if (/gif$/i.test(file.type) || /\.gif$/i.test(file.name)) got = readGif(await file.arrayBuffer()); got = got || await readMoving(file); if (!got) { const p = await loadPic(file); got = [[shrink(p.c, p.w, p.h, 640)], [0]]; } }
  let [frames, times] = thin(...got); const bg = bgOf(frames[Math.min(frames.length - 1, frames.length >> 1)]), doCut = bg.kind !== 'none' && (cut ?? ['green', 'blue'].includes(bg.kind));
  if (doCut) for (let i = 0; i < frames.length; i++) { cutOut(frames[i], bg); if (i % 8 === 7) await sleep(0); }
  let e = 0; const ends = times.map(t => (e += t)); return { kind: frames.length > 1 ? 'anim' : 'pic', w: frames[0].width, h: frames[0].height, frames, ends, len: frames.length > 1 ? e : 0, pcm, bg: bg.kind, cut: doCut };
}
async function addMine(files) {
  await needMine(); let last = null, bad = 0, unkept = false;
  for (const f of files.slice(0, 12)) {
    busy(files.length > 1 ? 'Getting your memes ready…' : 'Getting your meme ready…', 0.2);
    try { if (f.size > 6e7) throw new Error('big'); const m = { id: `x${Date.now().toString(36)}${MY.size}`, name: f.name.replace(/\.\w{2,5}$/, '').slice(0, 40), at: Date.now() + MY.size, when: '', orig: f.size < 1.2e7 ? new Blob([await f.arrayBuffer()], { type: f.type }) : null, ...await makeMine(f) }; MY.set(m.id, m); myVer++; if (!await keepMine(m)) unkept = true; if (m.kind !== 'snd') last = m; else if (!last) last = m; }
    catch (e) { bad++; console.warn('own meme', e); }
  }
  busy(null); if (!last) { status(bad ? 'That file can\'t be opened here. Try a JPG, PNG, GIF, mp4 or mp3.' : ''); return; }
  if (unkept) status('Added. This browser won\'t keep it after you close the page, though.'); else if (bad) status(`${bad} of the files couldn't be opened.`);
  if (pick) { pickTab = 'my'; if (last.kind !== 'snd') choose({ my: last.id }); else if (pickId()) setMeme({ snd: `my:${last.id}` }); drawPick(); } else renderMemes();
}
$('fmine').addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) addMine(fs); });
document.addEventListener('paste', e => { if (vw !== 'edit' || tab !== 'meme' || !pick) return; const fs = [...(e.clipboardData?.files || [])]; if (fs.length) { e.preventDefault(); addMine(fs); } });

// =====================================================================
// the picker: tap a word, then pick what pops up
// =====================================================================
let pick = null, pickTab = 'ideas', pickTool = '', tiles = [], tileT = 0;
const pickId = () => { const a = pick && S.memeAdd.find(x => x.id === pick.id); return a || null; };
const PTABS = [['ideas', 'Ideas'], ['moji', 'Moji'], ['card', 'Cards'], ['movie', 'Movie'], ['fx', 'Effects'], ['my', 'Mine']];
for (const [k, l] of PTABS) { const b = mk('button', '', l); b.dataset.p = k; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { pickTab = k; pickTool = ''; drawPick(true); }); $('ptabs').append(b); }
function openPick(i, id = '') { // i: which word, or -1 for a moment without a word
  if (P.playing) pause();
  const ids = wordIds(), t = i >= 0 ? wordOut(i) : null; if (i >= 0 && t == null) { status('This word was cut out of the video.'); return; }
  const have = id || (i >= 0 ? (S.memeAdd.find(a => a.on === ids[i]) || {}).id : '') || '', a = S.memeAdd.find(x => x.id === have), auto = i >= 0 ? memeEvents().find(e => e.id === `w:${ids[i]}`) : memeEvents().find(e => e.id === id && !e.mine);
  pick = { i, on: i >= 0 ? ids[i] : a ? a.on || '' : '', id: a ? have : '', auto: auto && !a ? auto.id : '', word: i >= 0 ? words[i].w.replace(/^["“‘(]+|[.,;:!?"”’)]+$/g, '') : '', t: t ?? (a ? (memeEvents().find(e => e.id === have) || { t: P.t }).t : auto ? auto.t : P.t) };
  pickTab = a ? (a.my ? 'my' : a.card ? 'card' : a.fx && !a.how ? (FXS[a.fx]?.scene ? 'movie' : 'fx') : 'ideas') : 'ideas'; pickTool = ''; $('pq').value = '';
  $('mhome').hidden = true; $('mpick').hidden = false; $('panels').scrollTop = 0; drawPick(true); seekOut(Math.min(dur - 0.02, pick.t + (a || auto ? 0.5 : 0.12)));
  Promise.all([needWords(), needMine()]).then(() => { if (pick) drawPick(true); });
}
function closePick() { pick = null; clearInterval(tileT); tileT = 0; tiles = []; $('mpick').hidden = true; $('mhome').hidden = false; renderMemes(); }
$('pback').addEventListener('click', closePick);
$('pq').addEventListener('input', () => { if ($('pq').value) { pickTab = 'ideas'; pickTool = ''; } drawPick(true); });
$('poff').addEventListener('click', () => {
  if (pick.id) S.memeAdd = S.memeAdd.filter(a => a.id !== pick.id); const all = pick.on ? `w:${pick.on}` : pick.auto; if (all && !S.memeOff.includes(all) && S.memeLevel !== 'off') S.memeOff.push(all); else if (pick.auto) S.memeOff.push(pick.auto);
  persist(); closePick(); redraw(); status('Meme taken off.', 'Undo', undo);
});
const fillWord = (s, w) => s.replace('~', w || 'this');
function ideasFor(q, word) { // for a word, or whatever was typed in the search box
  const out = [], es = emojiFor(q), e = es[0], w = plain(q), tx = q.replace(PICT, '').trim() || word, up = tx.toUpperCase(), mood = forEmoji(MOOD_FOR, e), scene = forEmoji(SCENE_FOR, e), hi = S.lang === 'hi' || /[\u0900-\u097f]/.test(S.lyrics) || S.orig.some(Boolean);
  for (const m of MY.values()) if (m.kind !== 'snd' && w && ([m.when, ...(m.also || [])].some(x => plain(x || '') === w) || plain(m.name).split(/[\s_-]+/).includes(w))) out.push({ my: m.id });
  if (e) out.push({ e, how: 'pop', label: 'Pop' }, { moji: mood || 'happy', e, label: 'Moji has it' }, { e, how: 'burst', label: 'Burst' });
  if (scene) out.push({ fx: scene, ...(e ? { e, how: 'pop' } : {}), label: FXS[scene].label });
  if (tx) out.push({ moji: mood || 'happy', text: tx, label: 'Sign' }, { card: 'said', text: fillWord(CARDS.said.alts[hi ? 2 : 0], tx), label: hi ? 'Bhai ne bola' : 'Bro really said' });
  for (const x of es.slice(1)) out.push({ e: x, how: 'pop', label: 'Pop' });
  if (e) out.push({ e, how: 'rain', label: 'Rain' }, { fx: 'zoom', e, how: 'few', label: 'Zoom in' });
  if (!e) out.push({ fx: 'zoom', e: '👀', how: 'few', label: 'Zoom in' }, { fx: 'focus', label: 'Focus lines' });
  if (tx) out.push({ card: 'news', text: fillWord(CARDS.news.alts[0], tx), label: 'Breaking news' }, { card: 'pov', text: fillWord(CARDS.pov.alts[hi ? 2 : 0], tx), label: 'POV' }); if (up.length < 13 && tx) out.push({ card: 'stamp', text: up, label: 'Stamp' });
  return out;
}
function choicesNow() {
  const q = $('pq').value.trim() || pick.word, w = pick.word || q;
  if (pickTab === 'ideas') return q ? ideasFor(q, w) : [{ moji: 'laugh', label: 'Laughing' }, { moji: 'shock', label: 'Shocked' }, { e: '💀', how: 'pop', label: 'Skull' }, { e: '😂', how: 'burst', label: 'Laughing' }, { fx: 'zoom', e: '😱', how: 'few', label: 'Zoom in' }, { fx: 'hero', label: 'Hero entry' }, { fx: 'shades', label: 'Cool shades' }, { card: 'later', text: '2 hours later', label: '2 hours later' }, { fx: 'circle', label: 'Red circle' }, { e: '🔥', how: 'rain', label: 'Fire' }, { e: '❤️', how: 'burst', label: 'Hearts' }, { card: 'aura', text: '+1000 aura', label: 'Aura' }];
  if (pickTab === 'moji') return Object.entries(MOODS).map(([k, m]) => ({ moji: k, label: m.label }));
  if (pickTab === 'card') return Object.entries(CARDS).map(([k, c]) => ({ card: k, text: fillWord(c.alts.find(a => !a.includes('~') || w) || c.alts[1], w), label: c.label }));
  if (pickTab === 'my') return [...MY.values()].reverse().filter(m => m.kind !== 'snd' && !m.stock).map(m => ({ my: m.id, label: m.name || 'Mine' }));
  const out = Object.entries(FXS).filter(([, f]) => !!f.scene === (pickTab === 'movie')).map(([k, f]) => ({ fx: k, label: f.label }));
  return pickTab === 'movie' ? [...[...MY.values()].filter(x => x.stock).map(x => ({ my: x.id, label: x.name })), ...out] : out;
}
const newId = () => `m${Date.now().toString(36)}${Math.floor(Math.random() * 90 + 10)}`;
function whenIs(a, i, t) { const sh = shots[shotAt(t)], v = i >= 0 ? S.vt[i] : null; if (v != null) a.vt = v; else if (isPic(sh)) a.t = r3(t); else a.vt = r3(srcTime(sh, t)); return a; } // the moment it belongs to
function ownMeme(ev) { // a meme that came by itself becomes yours when you move it
  if (ev.mine) return ev.id; const a = whenIs({ id: newId(), ...(ev.wi >= 0 ? { on: wordIds()[ev.wi] } : {}), d: r3(ev.d) }, ev.wi ?? -1, ev.t); for (const k of [...KIND, 'fill']) if (ev[k] != null && ev[k] !== '') a[k] = ev[k];
  if (S.memeSound) a.snd = ev.snd; if (!(ev.wi >= 0)) S.memeOff = [...S.memeOff, ev.id]; S.memeAdd = [...S.memeAdd, a]; return a.id;
}
const KIND = ['fx', 'how', 'e', 'moji', 'card', 'my', 'text', 'tint', 'big'], same = (a, b) => ['fx', 'how', 'e', 'moji', 'card', 'my'].every(k => (a[k] || '') === (b[k] || '')) && (!!a.text === !!b.text);
function choose(c) { // put this meme on the word, instead of what was there
  const spec = {}; for (const k of KIND) if (c[k] != null && c[k] !== '') spec[k] = c[k]; const old = pickId(), T = pick.t, a = { id: newId(), ...(pick.on ? { on: pick.on } : {}), ...spec }, mine = c.my && MY.get(c.my); if (mine && mine.fill) a.fill = true;
  if (old) { if (old.vt != null) a.vt = old.vt; else a.t = old.t; } else whenIs(a, pick.i, T);
  S.memeAdd = S.memeAdd.filter(x => x.id !== pick.id); S.memeAdd.push(a); if (pick.auto && !pick.on && !S.memeOff.includes(pick.auto)) S.memeOff.push(pick.auto); pick.id = a.id; pickTool = ''; persist(); drawPick(); showPicked();
}
function showPicked() { const ev = memeEvents().find(e => e.id === pick?.id); if (!ev) { redraw(); return; } peek(ev.t - 0.35, ev.t + ev.d + 0.15, ev.t + Math.min(0.62, ev.d * 0.5)); }
function setMeme(o, what = '', quiet) { const a = pickId(); if (!a) return; for (const k in o) if (o[k] == null) delete a[k]; else a[k] = o[k]; persist(what); if (!quiet) showPicked(); else redraw(); }
// ---- what's on the picker ----
function drawPick(fresh) {
  if (!pick || vw !== 'edit' || tab !== 'meme') return;
  const a = pickId(), q = $('pq').value.trim(); $('ptitle').textContent = pick.word ? `“${pick.word}”` : `At ${fmt(Math.floor(pick.t), 0)}`; $('poff').hidden = !a && !pick.auto;
  for (const b of $('ptabs').children) b.setAttribute('aria-selected', String(b.dataset.p === pickTab)); $('pmy').hidden = pickTab !== 'my'; $('pnote').hidden = !(pickTab === 'ideas' && (q || pick.word) && WMAP && !emojiFor(q || pick.word).length); $('pmynote').hidden = MY.size > 0;
  const list = choicesNow(), box = $('ptiles'), key = pickTab + JSON.stringify(list);
  if (box.dataset.key !== key || fresh) {
    box.dataset.key = key; box.textContent = ''; tiles = list.map(c => { const b = mk('button', 'tile'), cvs = mk('canvas'); cvs.width = 180; cvs.height = 225; b.append(cvs, mk('span', '', c.label || '')); b.setAttribute('aria-label', [c.label, c.e, c.text].filter(Boolean).join(', ')); b.addEventListener('click', () => choose(c)); box.append(b); return { b, c, cvs }; });
    snapBg(); if (!tileT) tileT = setInterval(drawTiles, 90); drawTiles();
  }
  if (fresh) { const b = $('ptabs').querySelector('[aria-selected=true]'), p = $('ptabs'); if (b) p.scrollLeft = b.offsetLeft - p.offsetLeft - (p.clientWidth - b.offsetWidth) / 2; }
  for (const x of tiles) x.b.setAttribute('aria-pressed', String(!!a && same(a, x.c)));
  // changes to the chosen meme
  $('ptools').hidden = !a; if (!a) { $('pbox').hidden = true; return; }
  const hasText = !!(a.card || (a.moji && a.text)), F = FXS[a.fx], C = CARDS[a.card], sizes = !!(a.my && !a.fill) || (C && !C.full) || !!a.moji || !!a.how || !!(F && F.aim), have = { text: hasText, snd: true, size: sizes, len: true, mine: !!a.my };
  if (pickTool && !have[pickTool]) pickTool = ''; for (const b of $('ptools').children) { b.hidden = !have[b.dataset.o]; b.setAttribute('aria-pressed', String(b.dataset.o === pickTool)); }
  $('pbox').hidden = !pickTool; for (const el of $('pbox').children) el.hidden = el.dataset.o !== pickTool;
  if (pickTool === 'text') { const inp = $('ptext'); if (document.activeElement !== inp) inp.value = a.text || ''; const al = $('palts'); al.textContent = ''; for (const s of (C ? C.alts : []).map(x => fillWord(x, pick.word || 'this'))) { const b = mk('button', '', s); b.addEventListener('click', () => { inp.value = s; setMeme({ text: s }); }); al.append(b); } }
  else if (pickTool === 'snd') { const now = (memeOf(a, 0) || {}).snd, box2 = $('psnd'); box2.textContent = ''; const add = (k, l) => { const b = mk('button', '', l); b.setAttribute('aria-pressed', String((now || '') === k)); b.addEventListener('click', () => { setMeme({ snd: k }, '', true); tryOut(k); drawPick(); }); box2.append(b); }; add('', 'No sound'); for (const m of MY.values()) if (m.pcm) add(`my:${m.id}`, m.name || 'Mine'); for (const [k, l] of Object.entries(SNDS)) add(k, l); }
  else if (pickTool === 'size') $('psize').value = a.size || 1; else if (pickTool === 'len') { const d = memeOf(a, 0).d; $('plen').value = d; $('plenv').textContent = `${d.toFixed(1)} s`; }
  else if (pickTool === 'mine') { const m = MY.get(a.my); if (m) { $('pcut').checked = m.cut; $('pcutrow').hidden = m.bg === 'none' || !m.orig; $('pfill').checked = !!a.fill; if (document.activeElement !== $('pwhen')) $('pwhen').value = m.when || ''; } }
}
for (const b of $('ptools').children) b.addEventListener('click', () => { pickTool = pickTool === b.dataset.o ? '' : b.dataset.o; drawPick(); $('panels').scrollTop = 0; if (pickTool === 'text') $('ptext').focus({ preventScroll: true }); });
$('ptext').addEventListener('input', () => setMeme({ text: $('ptext').value.slice(0, 120) || ' ' }, 'mtext', true));
$('psize').addEventListener('input', () => setMeme({ size: +$('psize').value }, 'msize', true));
$('plen').addEventListener('input', () => { setMeme({ d: +$('plen').value }, 'mlen', true); $('plenv').textContent = `${(+$('plen').value).toFixed(1)} s`; });
$('plen').addEventListener('change', showPicked);
$('pfill').addEventListener('change', () => { const m = MY.get((pickId() || {}).my); if (m) { m.fill = $('pfill').checked; keepMine(m); } setMeme({ fill: $('pfill').checked || null }); drawPick(); });
$('pcut').addEventListener('change', async () => { const a = pickId(), m = a && MY.get(a.my); if (!m || !m.orig) return; busy('Cutting it out…', 0.4); try { Object.assign(m, await makeMine(new File([m.orig], m.name, { type: m.orig.type }), $('pcut').checked)); myVer++; await keepMine(m); } catch (e) { console.warn(e); } busy(null); drawPick(true); showPicked(); });
$('pwhen').addEventListener('change', () => { const m = MY.get((pickId() || {}).my); if (!m) return; m.when = $('pwhen').value.trim().slice(0, 40); myVer++; keepMine(m); if (m.when && S.memeLevel === 'off') { S.memeLevel = 'few'; sync(); } persist(); redraw(); status(m.when ? `Every time you say “${m.when}”, this pops up.` : 'It only shows where you put it.'); });
$('pdel').addEventListener('click', async () => {
  const a = pickId(), id = a && a.my; if (!id || !await ask('Delete this meme from your collection?', 'Delete')) return;
  MY.delete(id); mySnd.delete(id); myVer++; try { await dbDone((await mineBox('readwrite')).delete(id)); } catch (e) {} S.memeAdd = S.memeAdd.filter(x => x.my !== id); pick.id = ''; pickTool = ''; persist(); drawPick(true); redraw();
});
// ---- moving pictures of every choice, on top of your own video ----
const bgC = document.createElement('canvas'); bgC.width = 180; bgC.height = 225;
function snapBg() {
  const g = bgC.getContext('2d'), sh = shots[shotAt(P.t)]; g.fillStyle = '#5d6a55'; g.fillRect(0, 0, 180, 225);
  try { if (isPic(sh)) { const p = picOf(sh); if (p) drawCover(g, p.c, p.w, p.h, 0, 0, 180, 225); } else if (vOK && vA.readyState >= 2) drawCover(g, vA, srcW, srcH, 0, 0, 180, 225); } catch (e) {}
}
vA.addEventListener('seeked', () => { if (pick && !P.playing) snapBg(); });
const stillQ = matchMedia('(prefers-reduced-motion: reduce)');
function drawTiles() {
  if (!pick || vw !== 'edit' || tab !== 'meme' || P.playing || exporting || document.hidden) return; const now = performance.now() / 1000, H = innerHeight;
  tiles.forEach((x, n) => {
    const r = x.b.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || (stillQ.matches && x.done)) return; x.done = true; const c = x.c, g = x.cvs.getContext('2d'), w = 180, h = 225;
    const ev = { ...memeOf(c, 0), id: '', t: 0.4 + n * 0.37, face: false, x: 0.5, y: 0.42, size: c.moji ? 1.75 : c.my ? 1.45 : c.how === 'pop' ? 1.5 : c.how === 'burst' || c.how === 'rain' || c.how === 'few' ? 1.5 : 1 }, u = stillQ.matches ? ev.d * 0.45 : (now + n * 0.21) % (ev.d + 0.25), F = FXS[ev.fx], k = fadeInOut(u, ev.d, 0.1, 0.25), cam = F && F.cam ? F.cam(u, ev.d, k, ev) : ev.fx === 'freeze' ? { z: 1 + 0.35 * k, sh: 0 } : { z: 1, sh: 0 }, z = cam.z, dx = 7 * cam.sh * Math.sin(u * 60), dy = 6 * cam.sh * Math.cos(u * 51);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(bgC, 90 - 90 * z + dx, 95 - 95 * z + dy, w * z, h * z); if (u > ev.d) return; if (ev.fx === 'freeze') wash(g, 'saturation', `rgba(128,128,128,${0.6 * k})`, w, h);
    underMeme(g, ev, u, w, h, [w / 2, h * 0.42, h * 0.42], x.cvs); overMeme(g, ev, u, w, h, what => [w / 2, h * (what === 'moji' ? 0.43 : what === 'burst' ? 0.5 : 0.47)], bgC);
  });
}
// ---- the words of your video, with their memes ----
function renderMemes() {
  if (vw !== 'edit' || tab !== 'meme') return; if (pick) { drawPick(); return; }
  const box = $('mwords'), list = memeEvents(), ids = wordIds(), by = new Map(), loose = []; for (const ev of list) { if (ev.wi >= 0) { if (!by.has(ev.wi)) by.set(ev.wi, ev); } else loose.push(ev); }
  box.textContent = ''; let last = -1, n = 0; const frag = document.createDocumentFragment();
  const chip = (text, on, go, name) => { const b = mk('button', on ? 'mw on' : 'mw', text); if (name) b.setAttribute('aria-label', name); b.addEventListener('click', go); frag.append(b); }, looseBefore = t => { while (n < loose.length && loose[n].t <= t) { const ev = loose[n++]; chip(`${ev.e || ''} ${ev.label || fmt(Math.floor(ev.t), 0)}`.trim(), true, () => openPick(-1, ev.id), `Meme at ${fmt(ev.t)}. Tap to change it`); } };
  words.forEach((w, i) => { const t = wordOut(i); if (w.line !== last) { last = w.line; frag.append(mk('i')); if (t != null) frag.append(mk('span', 'mt', fmt(Math.floor(t), 0))); } if (t != null) looseBefore(t); const ev = by.get(i); chip(`${ev && ev.e ? ev.e + ' ' : ''}${w.w}`, !!ev, () => openPick(i), ev ? `${w.w}, has a meme. Tap to change it` : `Add a meme on ${w.w}`); if (t == null) frag.lastChild.classList.add('cut'); }); looseBefore(1e9);
  box.append(frag); $('mnowords').hidden = words.length > 0; $('mhint').hidden = !words.length; $('memeback').hidden = !S.memeOff.length; const c = list.length; $('memecount').textContent = c ? `${c} in your video now` : '';
}
$('mhere').addEventListener('click', () => { if (ready() && shots.length) openPick(-1); });
$('mcap').addEventListener('click', () => setTab('cap'));
$('memeback').addEventListener('click', () => { S.memeOff = []; persist(); renderMemes(); redraw(); });
// tap or drag a meme on the video
function memeUnderFinger(p) { if (P.playing || tab !== 'meme') return null; const pad = cv.height * 0.015; for (let i = memeBoxes.length - 1; i >= 0; i--) { const m = memeBoxes[i], b = m.box; if (p.x >= b[0] - pad && p.x <= b[2] + pad && p.y >= b[1] - pad && p.y <= b[3] + pad) return m; } return null; }
function dragMeme(id, x, y) { const a = S.memeAdd.find(q => q.id === id); if (!a) return; a.px = r3(clamp(x / cv.width, 0.02, 0.98)); a.py = r3(clamp(y / cv.height, 0.02, 0.98)); renderStill(); }
