// joins src/ into public/index.html:  node build.mjs      (add "serve" to also open it on http://localhost:8080)
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), R = f => fs.readFileSync(path.join(here, 'src', f), 'utf8');
const FILES = ['engine', 'looks', 'speed', 'hinglish', 'spell', 'snd', 'draw', 'subs', 'app1', 'gallery', 'app2', 'meme', 'extra', 'ai', 'ideas', 'film', 'files', 'pick', 'art', 'scrap', 'themes', 'dump', 'recap', 'cards', 'book', 'home', 'app3']; // the order matters
const head = `
<script>
// when this page runs inside Claude, "Save" goes through Claude's own download
window.mojimojiSaveHook = async (blob, name) => {
  const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
  if (!dl) return false;
  await dl.save({ filename: name, data: blob });
  return true;
};
</script>
<script src="mp4-muxer.js"></script>
<script>
{
`;
const code = FILES.map(f => R(f + '.js')).join('\n'); new Function('{' + code.slice(0, code.lastIndexOf('}') + 1)); // stops here if there is a typing mistake
fs.writeFileSync(path.join(here, 'public/index.html'), R('ui.html').replace('/*STYLE*/', () => R('style.css')) + head + code); console.log('public/index.html is ready');
if (process.argv[2] === 'serve') {
  const T = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', wasm: 'application/wasm' }, root = path.join(here, 'public');
  http.createServer((q, s) => { const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); fs.createReadStream(f).pipe(s); }).listen(8080, () => console.log('http://localhost:8080'));
}
