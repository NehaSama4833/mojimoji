
// =====================================================================
// the title at the start, the progress bar, and the song going quiet under a voice
// =====================================================================
const TITLE_IDEAS = ['wait for it…', 'POV: ', 'nobody talks about this', '3 things I wish I knew', 'end tak dekhna', 'ek baat batao…'];
const titleOn = t => !!S.title.trim() && (S.titleFor === 'all' || t < 3);
function drawTitle(t, w, h) {
  if (!titleOn(t)) return;
  const D = S.titleFor === 'all' ? 1e6 : 3, m = Math.min(w, h), k = m / 1000, s = inOut(t + 0.12, D), mid = S.titlePos === 'mid', text = S.title.trim(); if (s <= 0) return;
  ctx.save(); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const big = S.titleStyle === 'big', str = big ? text.toUpperCase() : text, f = fitLines(ctx, big ? FONT.big : FONT.bold, str, big ? 880 : 760, 3, big ? 128 : 82, 44), lh = f.px * (big ? 1.14 : 1.16), W = f.L.map(l => ctx.measureText(l).width), bw = Math.max(...W) + 72, bh = f.L.length * lh + 48;
  ctx.translate(w / 2, mid ? h * 0.46 : Math.max(h * 0.155, bh * k / 2 + h * 0.05)); ctx.scale(k * s, k * s); ctx.textAlign = 'center';
  if (big) { ctx.strokeStyle = INK; ctx.lineWidth = f.px * 0.17; f.L.forEach((l, i) => ctx.strokeText(l, 0, (i - (f.L.length - 1) / 2) * lh)); ctx.fillStyle = '#fff'; }
  else { boxPath(ctx, -bw / 2, -bh / 2, bw, bh, 26); ctx.fillStyle = S.titleStyle === 'lime' ? LIME : '#fff'; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18 * k; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = INK; }
  f.L.forEach((l, i) => ctx.fillText(l, 0, (i - (f.L.length - 1) / 2) * lh + (big ? 0 : 4))); ctx.restore();
}
function drawBar(t, w, h) {
  if (S.bar === 'none' || !dur) return; const b = Math.max(3, Math.round(Math.min(w, h) * 0.013)), y = S.bar === 'top' ? 0 : h - b;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, y, w, b); ctx.fillStyle = LIME; ctx.fillRect(0, y, w * clamp(t / Math.max(0.1, dur - 0.05), 0, 1), b);
}
// when somebody talks, in edit time
let talkKey = '', talkIs = [];
function talkOut() {
  const key = `${S.talk.length}|${shots.length}|${dur.toFixed(2)}|${S.talk.length ? S.talk[0][0] : 0}|${shots.length ? shots[shots.length - 1].src : 0}`; if (key === talkKey) return talkIs; const r = [];
  for (const sh of shots) { if (isPic(sh)) continue; for (const [a, b] of S.talk) { const x = Math.max(a, sh.src), y = Math.min(b, sh.src + srcLen(sh)); if (y > x) r.push([outAt(sh, x), outAt(sh, y)]); } }
  r.sort((a, b) => a[0] - b[0]); const o = []; for (const x of r) { const l = o[o.length - 1]; if (l && x[0] - l[1] < 1) l[1] = Math.max(l[1], x[1]); else o.push(x); } talkKey = key; talkIs = o; return o;
}
function songLevel(t) { // how loud the song is: quiet under the voice, and back up when nobody talks
  if (S.sound !== 'both') return 1; const low = S.songVol; if (!S.duck || !S.talk.length) return low; const high = Math.min(1, Math.max(0.45, low * 3)); let k = 0;
  for (const [a, b] of talkOut()) { if (t >= a && t <= b) return low; if (t < a) k = Math.max(k, 1 - (a - t) / 0.35); else k = Math.max(k, 1 - (t - b) / 0.7); } return high + (low - high) * clamp(k, 0, 1);
}
let dg = null, lastLevel = -1; // the song's own volume knob (phones ignore audio.volume)
function setSongLevel(v) { if (Math.abs(v - lastLevel) < 0.004 && dg) return; lastLevel = v; if (dg && ac) { try { audio.volume = 1; dg.gain.setTargetAtTime(v, ac.currentTime, 0.04); return; } catch (e) {} } audio.volume = v; }

// "um", a word said twice by accident, and a sentence that was started again: these can go together with the pauses
const UM = /^(u+m+|u+h+|e+r+m*|h+m+|a+h+m*|m+)$/, STUTTER = new Set('i a an the and but so to of in is it we you he she they that this my your was were are for with if or because like can will mai main mein aur to toh ki ke ka ye yeh woh wo hum tum aap mera meri jo ek'.split(' '));
let slipKey = '', slipsAre = [];
function slips() {
  const key = `${S.lyrics}|${S.vt.length}|${S.vt[0]}|${S.vt[S.vt.length - 1]}`; if (key === slipKey) return slipsAre; const out = [];
  const W = words.map((x, i) => ({ w: plain(x.w), t: S.vt[i] })).filter(x => x.t != null && x.w), n = W.length, eq = (a, b, k) => { if (b + k > n) return false; for (let j = 0; j < k; j++) if (W[a + j].w !== W[b + j].w) return false; return true; };
  for (let i = 0; i < n;) {
    if (UM.test(W[i].w)) { if (i + 1 < n && W[i + 1].t - W[i].t < 3) out.push([W[i].t - 0.03, W[i + 1].t - 0.05]); i++; continue; }
    let L = 0; for (let k = Math.min(7, n - i >> 1); k >= 1; k--) if (eq(i, i + k, k) && W[i + k].t - W[i].t < 5 && (k > 1 ? !eq(i, i + 2 * k, k) : STUTTER.has(W[i].w))) { L = k; break; }
    if (L) { out.push([W[i].t - 0.03, W[i + L].t - 0.05]); i += L; } else i++;
  }
  slipKey = key; slipsAre = out.filter(([a, b]) => b - a > 0.08); return slipsAre;
}

// ---- Hindi speech in English letters, or in Hindi letters ----
function switchLetters() { const L = getLines(); for (const l of L) for (const x of l.ws) if (x.o) x.w = S.script === 'latin' ? respell(hinglish(x.o), 0.5) : x.o; setLines(L); persist(); renderLines(); sync(); showCaption(); }

// ---- captions as a subtitle file, for YouTube and other editors ----
function srtText() {
  const at = t => { const ms = Math.max(0, Math.round(t * 1000)), p = (x, n = 2) => String(x).padStart(n, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; }, rows = [];
  for (let li = 0; li < nLines; li++) { const sp = lineSpan(li); if (sp && sp[2] > sp[0]) rows.push([Math.max(0, sp[0]), sp[2], lineIdx(li).filter(i => S.times[i] != null).map(i => words[i].w).join(' ')]); }
  rows.sort((a, b) => a[0] - b[0]); return rows.map((r, i) => `${i + 1}\n${at(r[0])} --> ${at(Math.min(r[1], dur, rows[i + 1] ? rows[i + 1][0] - 0.01 : 1e9))}\n${r[2]}\n`).join('\n');
}
async function giveFile(blob, name) { // Claude's own download first, then the browser's
  if (typeof window.mojimojiSaveHook === 'function') { try { if (await window.mojimojiSaveHook(blob, name.replace(/\.srt$/, '.srt.txt'))) return 'txt'; } catch (e) { if (e && e.code === 'declined') return ''; } }
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); return 'srt';
}
$('srt').addEventListener('click', async () => { const s = srtText(); if (!s) { status('There are no captions to save yet.'); return; } const how = await giveFile(new Blob([s], { type: 'text/plain' }), 'mojimoji.srt'); status(how === 'txt' ? 'Saved. Take “.txt” off the end of its name to use it on YouTube.' : how ? 'Saved your captions as a subtitle file.' : 'Not saved.'); });
$('title').addEventListener('input', () => { S.title = $('title').value.slice(0, 120); persist('title'); if (!P.playing && P.t > 2.4) seekOut(0.6); else redraw(); $('titleopts').hidden = !S.title.trim(); });
