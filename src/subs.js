
// =====================================================================
// subtitle styles for vlogs. Colour, size, place and how many words show at once can be changed
// =====================================================================
const SUBS = {
  pop: { label: 'Word pop', font: p => `800 ${p}px Poppins, Arial, sans-serif`, k: 0.86, lh: 1.16, draw(o) {
    for (const [j, it] of o.items.entries()) { if (it.age < 0) continue; const s = 0.55 + 0.45 * backOut(it.age / 0.2), on = j === o.cur; word(it, s, 0, () => { ctx.strokeStyle = '#000'; ctx.lineWidth = o.fs * 0.2; ctx.strokeText(it.s, 0, 0); ctx.fillStyle = on ? o.hi : '#fff'; ctx.fillText(it.s, 0, 0); }); } } },
  box: { label: 'Moving box', font: p => `700 ${p}px Poppins, Arial, sans-serif`, k: 0.72, lh: 1.42, draw(o) {
    const c = o.items[o.cur], p = o.items[o.cur - 1], px = o.fs * 0.2, py = o.fs * 0.6;
    if (c) { const u = p && p.y === c.y ? easeOut(c.age / 0.12) : 1, x = p && u < 1 ? p.x + (c.x - p.x) * u : c.x, wd = p && u < 1 ? p.wd + (c.wd - p.wd) * u : c.wd; boxPath(ctx, x - px, c.y - py - o.fs * 0.03, wd + px * 2, py * 2, o.fs * 0.2); ctx.fillStyle = o.hi; ctx.fill(); }
    for (const [j, it] of o.items.entries()) { if (j !== o.cur) { ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = o.fs * 0.13; ctx.strokeText(it.s, it.x, it.y); } ctx.fillStyle = j === o.cur ? INK : '#fff'; ctx.fillText(it.s, it.x, it.y); } } },
  punch: { label: 'Big word', font: p => `700 ${p}px Poppins, Arial, sans-serif`, k: 0.6, lh: 1.2, own: punchWords },
  bar: { label: 'Subtitles', font: p => `500 ${p}px Roboto, Arial, sans-serif`, k: 0.56, lh: 1.46, whole: 1, draw(o) {
    ctx.globalAlpha = clamp(o.since / 0.08 + 0.2, 0, 1); for (const r of o.rows) { boxPath(ctx, r.x - o.fs * 0.34, r.y - o.lh / 2, r.wd + o.fs * 0.68, o.lh + 1, o.fs * 0.14); ctx.fillStyle = 'rgba(0,0,0,.76)'; ctx.fill(); } ctx.fillStyle = '#fff'; for (const it of o.items) ctx.fillText(it.s, it.x, it.y + o.fs * 0.03); } },
  label: { label: 'White label', font: p => `700 ${p}px "Archivo Narrow", "Arial Narrow", sans-serif`, k: 0.74, lh: 1.34, whole: 1, draw(o) {
    const s = 0.85 + 0.15 * backOut(o.since / 0.2); ctx.translate(o.mx, o.my); ctx.scale(s, s); ctx.translate(-o.mx, -o.my); for (const r of o.rows) { boxPath(ctx, r.x - o.fs * 0.32, r.y - o.lh / 2 - 1, r.wd + o.fs * 0.64, o.lh + 2, o.fs * 0.2); ctx.fillStyle = '#fff'; ctx.fill(); }
    const c = o.items[o.cur]; if (c) { const w = c.wd * easeOut(c.age / 0.12); ctx.fillStyle = o.hi; ctx.fillRect(c.x, c.y + o.fs * 0.3, w, o.fs * 0.15); } ctx.fillStyle = INK; for (const it of o.items) ctx.fillText(it.s, it.x, it.y); } },
  comic: { label: 'Comic', font: p => `400 ${p}px Bangers, Impact, sans-serif`, k: 1.12, lh: 1.12, caps: 1, sp: 0.3, draw(o) {
    for (const [j, it] of o.items.entries()) { if (it.age < 0) continue; const s = 0.4 + 0.6 * backOut(it.age / 0.2), r = ((it.i * 37) % 7 - 3) * 0.018; word(it, s, r, () => { ctx.strokeStyle = '#000'; ctx.lineWidth = o.fs * 0.22; ctx.strokeText(it.s, o.fs * 0.05, o.fs * 0.08); ctx.strokeText(it.s, 0, 0); ctx.fillStyle = j === o.cur || it.i % 3 === 1 ? o.hi : '#fff'; ctx.fillText(it.s, 0, 0); }); } } },
  neon: { label: 'Neon', font: p => `400 ${p}px "Tilt Neon", Poppins, Arial, sans-serif`, k: 0.96, lh: 1.26, draw(o) {
    for (const it of o.items) { const on = it.age >= 0, f = on && it.age < 0.16 ? (Math.floor(it.age * 40) % 2 ? 0.35 : 1) : 1; ctx.save(); ctx.globalAlpha = on ? f : 0.3; if (on) { ctx.shadowColor = o.hi; ctx.shadowBlur = o.fs * 0.55; ctx.fillStyle = o.hi; ctx.fillText(it.s, it.x, it.y); ctx.shadowBlur = o.fs * 0.2; ctx.fillStyle = '#fff'; ctx.fillText(it.s, it.x, it.y); } else { ctx.strokeStyle = o.hi; ctx.lineWidth = o.fs * 0.03; ctx.strokeText(it.s, it.x, it.y); } ctx.restore(); } } },
  hand: { label: 'Handwritten', font: p => `400 ${p}px "Permanent Marker", "Comic Sans MS", cursive`, k: 0.86, lh: 1.24, draw(o) {
    for (const [j, it] of o.items.entries()) { if (it.age < 0) continue; const k = clamp(it.age / 0.14, 0, 1), r = ((it.i * 53) % 5 - 2) * 0.022; ctx.save(); ctx.globalAlpha = k; word(it, 1.12 - 0.12 * k, r, () => { ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = o.fs * 0.16; ctx.shadowOffsetY = o.fs * 0.04; ctx.fillStyle = j === o.cur ? o.hi : '#fff'; ctx.fillText(it.s, 0, 0); ctx.shadowColor = 'transparent'; ctx.fillText(it.s, 0, 0); }); ctx.restore(); } } },
  movie: { label: 'Movie', font: p => `italic 600 ${p}px "Playfair Display", Georgia, serif`, k: 0.6, lh: 1.32, whole: 1, draw(o) {
    ctx.globalAlpha = clamp(o.since / 0.18 + 0.1, 0, 1); ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = o.fs * 0.16; ctx.shadowOffsetY = o.fs * 0.05; ctx.fillStyle = '#ffe9a6'; for (const it of o.items) ctx.fillText(it.s, it.x, it.y); } },
  chat: { label: 'Chat', font: p => `500 ${p}px Roboto, Arial, sans-serif`, k: 0.58, lh: 1.34, whole: 1, w: 0.66, draw(o) {
    const mine = o.al === 0.5 ? o.li % 2 === 0 : o.al > 0.5, wd = Math.max(...o.rows.map(r => r.wd)), pad = o.fs * 0.52, bw = wd + pad * 2, bh = o.totalH + pad * 1.05, x = o.al === 0.5 ? (mine ? o.w * 0.94 - bw : o.w * 0.06) : o.al ? o.x0 + o.boxW - bw : o.x0, y = o.y0 - pad * 0.5, s = 0.6 + 0.4 * backOut(o.since / 0.24), ax = mine ? x + bw : x, ay = y + bh;
    ctx.translate(ax, ay); ctx.scale(s, s); ctx.translate(-ax, -ay); ctx.fillStyle = mine ? o.hi : '#fff'; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = o.fs * 0.25; boxPath(ctx, x, y, bw, bh, o.fs * 0.62); ctx.fill(); ctx.shadowColor = 'transparent'; const d = mine ? 1 : -1, tx = mine ? x + bw : x; ctx.beginPath(); ctx.moveTo(tx - d * o.fs * 0.7, ay - o.fs * 0.55); ctx.quadraticCurveTo(tx, ay - o.fs * 0.1, tx + d * o.fs * 0.26, ay + o.fs * 0.02); ctx.quadraticCurveTo(tx - d * o.fs * 0.4, ay + o.fs * 0.04, tx - d * o.fs * 0.9, ay - o.fs * 0.04); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK; o.rows.forEach(r => { let q = x + pad; for (const it of r.items) { ctx.fillText(it.s, q, it.y); q += it.wd + o.sp; } }); lastCap = { li: o.li, x0: x, y0: y, boxW: bw, totalH: bh }; } }
};
function word(it, s, r, fn) { ctx.save(); ctx.translate(it.x + it.wd / 2, it.y); ctx.rotate(r); ctx.scale(s, s); ctx.translate(-it.wd / 2, 0); fn(); ctx.restore(); }
function drawSub(st, w, h) {
  const D = SUBS[S.style], L = lineNow(st); if (!D || !L) return;
  let items = L.items, cur = -1; items.forEach((it, j) => { if (it.age >= 0) cur = j; });
  const n = D.whole ? 99 : S.kChunk === '1' ? 1 : S.kChunk === '3' ? 3 : 99; if (items.length > n) { const s0 = Math.floor(Math.max(0, cur) / n) * n; items = items.slice(s0, s0 + n); cur -= s0; }
  const since = Math.max(0, ...items.map(it => it.age)), hi = KCOL[S.kColor] || KCOL.yellow, fs = S.size / 100 * Math.min(h, w * 1.34) * D.k, lh = fs * D.lh, sp = fs * (D.sp || 0.27), al = alignOf(L.li);
  ctx.save(); ctx.font = D.font(fs); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round'; items = items.map(it => ({ ...it, s: D.caps && !S.lower ? it.s.toUpperCase() : it.s }));
  if (D.own) { D.own({ items, cur, since, hi, fs, w, h, li: L.li, al }); ctx.restore(); return; }
  for (const it of items) it.wd = ctx.measureText(it.s).width;
  const [x0, boxW] = boxOf(L.li, w * (D.w || 0.86), w), rows = rowsOf(items, boxW, sp), totalH = rows.length * lh, y0 = blockTop(L.li, totalH, h); lastCap = { li: L.li, x0, y0, boxW, totalH };
  rows.forEach((r, ri) => { r.x = x0 + (boxW - r.wd) * al; r.y = y0 + ri * lh + lh / 2; let x = r.x; for (const it of r.items) { it.x = x; it.y = r.y; x += it.wd + sp; } });
  D.draw({ items: rows.flatMap(r => r.items), rows, cur, since, hi, fs, lh, sp, al, li: L.li, x0, y0, boxW, totalH, w, h, mx: x0 + boxW * al, my: y0 + totalH / 2 }); ctx.restore();
}
// the most important word of the caption is huge, the others stand small above and below it
function punchWords(o) {
  const { items, fs, w, h } = o; let key = 0, best = -1; items.forEach((it, j) => { const t = clean(it.s), v = (WEAK.has(t) ? 0 : 1) * (3 + t.length) + j * 0.3; if (v > best) { best = v; key = j; } });
  const [x0, boxW] = boxOf(o.li, w * 0.88, w), small = SUBS.punch.font, rows = [], add = (its, big) => { if (!its.length) return; let px = big ? fs * 3.1 : fs; ctx.font = big ? FONT.big(px) : small(px); const s = its.map(it => big ? it.s.toUpperCase() : it.s), wd = ctx.measureText(s.join(' ')).width; px *= Math.min(1, boxW / wd); ctx.font = big ? FONT.big(px) : small(px); rows.push({ its, s, big, px, wd: ctx.measureText(s.join(' ')).width, h: px * (big ? 1.14 : 1.3) }); };
  add(items.slice(0, key)); add([items[key]], true); add(items.slice(key + 1)); const totalH = rows.reduce((a, r) => a + r.h, 0), y0 = blockTop(o.li, totalH, h); lastCap = { li: o.li, x0, y0, boxW, totalH }; let y = y0;
  for (const r of rows) {
    ctx.font = r.big ? FONT.big(r.px) : small(r.px); let x = x0 + (boxW - r.wd) * o.al; const sp = ctx.measureText(' ').width, my = y + r.h / 2;
    r.its.forEach((it, j) => { const wd = ctx.measureText(r.s[j]).width; if (it.age >= 0) { const s = r.big ? 1 + 0.35 * (1 - backOut(it.age / 0.22)) : 1; ctx.save(); ctx.globalAlpha = clamp(it.age / 0.07 + 0.2, 0, 1); ctx.translate(x + wd / 2, my); ctx.scale(s, s); ctx.strokeStyle = '#000'; ctx.lineWidth = r.px * (r.big ? 0.11 : 0.18); ctx.strokeText(r.s[j], -wd / 2, 0); ctx.fillStyle = r.big ? o.hi : '#fff'; ctx.fillText(r.s[j], -wd / 2, 0); ctx.restore(); } x += wd + sp; }); y += r.h;
  }
}
