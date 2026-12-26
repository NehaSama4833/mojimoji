// Background helper that turns sound into words, so the page stays smooth while it listens.
// Send { pcm, language, letters, size }. The first time, it downloads the speech model, which is then kept in this browser.
// size 'small' is the good one (169 MB). 'base' (43 MB) is for a phone with little memory.
import * as ort from './ort.wasm.bundle.min.mjs';
import { Whisper } from './whisper.js';

const here = new URL('.', import.meta.url).href;
const say = (type, more = {}) => self.postMessage({ type, ...more });

// ---------------------------------------------------------------------
// keep the model in the browser, so it only downloads once
// ---------------------------------------------------------------------
let dir = '';
const store = (mode, fn) => new Promise((res, rej) => {
  const o = indexedDB.open('mojimoji-speech', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('files');
  o.onerror = () => rej(o.error);
  o.onsuccess = () => {
    const db = o.result, tx = db.transaction('files', mode), rq = fn(tx.objectStore('files'));
    tx.oncomplete = () => { db.close(); res(rq.result); }; tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); };
  };
});
async function kept(key, size) { try { const b = await store('readonly', s => s.get(key)); return b && b.length === size ? b : null; } catch (e) { return null; } }
async function keep(key, bytes) { try { await store('readwrite', s => s.put(bytes, key)); } catch (e) {} }

const fromB64 = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function getText(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error(`download ${r.status}`);
  if (!r.body || !r.body.getReader) { const t = await r.text(); onBytes(t.length); return t; }
  const rd = r.body.getReader(), td = new TextDecoder('latin1'), out = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; onBytes(value.length); out.push(td.decode(value, { stream: true })); }
  return out.join('');
}
async function getBytes(p, onBytes) { // a part in a .wasm wrapper: the first p.skip bytes are the wrapper
  const r = await fetch(dir + p.file); if (!r.ok) throw new Error(`download ${r.status}`);
  if (!r.body || !r.body.getReader) { const b = new Uint8Array(await r.arrayBuffer()); onBytes(b.length); return b.subarray(p.skip); }
  const rd = r.body.getReader(), out = new Uint8Array(p.bytes); let at = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; if (at + value.length > p.bytes) throw new Error('download changed'); out.set(value, at); at += value.length; onBytes(value.length); }
  if (at !== p.bytes) throw new Error('the download was cut off'); return out.subarray(p.skip);
}
async function getFile(info, onBytes) {
  const gz = new DecompressionStream('gzip'), w = gz.writable.getWriter(), out = new Uint8Array(info.bytes); let at = 0;
  const reading = (async () => { const rd = gz.readable.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) return; out.set(value, at); at += value.length; } })();
  const get = p => p.skip ? getBytes(p, onBytes) : getText(dir + p.file, onBytes); let next = get(info.parts[0]); next.catch(() => {});
  for (let i = 0; i < info.parts.length; i++) { // unpack one part while the next one downloads
    const got = await next; if (i + 1 < info.parts.length) { next = get(info.parts[i + 1]); next.catch(() => {}); }
    if (typeof got === 'string') for (const line of JSON.parse(got)) await w.write(fromB64(line)); else await w.write(got);
  }
  await w.close(); await reading;
  if (at !== info.bytes) throw new Error('the download was cut off');
  return out;
}
// get the parts that aren't in this browser yet. files[name] is the part itself, or null when the browser keeps it for us
async function fetchAll() {
  if (typeof DecompressionStream === 'undefined') throw new Error('old-browser');
  const man = await (await fetch(dir + 'manifest.json')).json(), key = n => `${man.name}-${man.version}-${n}`, names = Object.keys(man.files), files = {}, need = [];
  for (const n of names) { if (await kept(key(n), man.files[n].bytes)) files[n] = null; else need.push(n); }
  if (need.length) {
    const total = need.reduce((a, n) => a + man.files[n].parts.reduce((x, p) => x + p.bytes, 0), 0); let got = 0, told = 0;
    const onBytes = k => { got += k; if (got - told > 400000 || got >= total) { told = got; say('download', { done: Math.min(got, total), total }); } };
    say('download', { done: 0, total });
    for (const n of need) { const b = await getFile(man.files[n], onBytes); await keep(key(n), b); files[n] = await kept(key(n), b.length) ? null : b; }
  }
  return async n => { const b = files[n] || await kept(key(n), man.files[n].bytes); if (!b) throw new Error('download lost'); return b; };
}
async function run(m) {
  const size = m.size === 'base' ? 'base' : 'small'; dir = here + (size === 'small' ? 'model2/' : 'model/');
  const file = await fetchAll();
  // the smaller one isn't needed any more: give its space back
  if (size === 'small') store('readonly', s => s.getAllKeys()).then(ks => ks.filter(k => String(k).startsWith('whisper-base-')).forEach(k => store('readwrite', s => s.delete(k)).catch(() => {}))).catch(() => {});
  say('prepare');
  ort.env.wasm.wasmPaths = { wasm: here + 'ort-wasm-simd-threaded.wasm' };
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) >> 1)) : 1;
  const open = async n => ort.InferenceSession.create(await file(n), { executionProviders: ['wasm'], graphOptimizationLevel: 'all', logSeverityLevel: 3, enableCpuMemArena: false, enableMemPattern: false });
  const w = new Whisper(ort, open, file, await file('tokens'), size);
  say('listen', { p: 0, text: '' });
  say('done', await w.run(m.pcm, { language: m.language || 'auto', letters: m.letters || 'latin', max: m.max, onProgress: (p, text) => say('listen', { p, text }) }));
}
// one job for each worker: the page closes it afterwards, which gives all the memory back
self.onmessage = e => run(e.data).catch(err => say('error', { message: String(err && err.message || err) }));
