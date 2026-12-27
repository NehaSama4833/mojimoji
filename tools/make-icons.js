// draws the app icons and the picture a shared link shows. The cards on it are painted by the app itself, with our own sample pictures.
// Run:  node build.mjs serve      then, in another window:  node tools/make-icons.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const URL_ = process.argv[2] || 'http://127.0.0.1:8080', root = path.join(__dirname, '..', 'public');
const font = (name, file) => `@font-face{font-family:'${name}';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'fonts', file)).toString('base64')})}`;
const FONTS = font('Head', 'head.woff2') + font('Body', 'sans-500.woff2');

(async () => {
  const browser = await chromium.launch();
  const shot = async (html, width, height, file, extra = {}) => {
    const p = await browser.newPage({ viewport: { width, height } }); await p.setContent(`<style>${FONTS}*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;overflow:hidden}</style>${html}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: path.join(root, file), ...extra }); await p.close(); console.log(file, fs.statSync(path.join(root, file)).size, 'bytes');
  };

  // the icon: a yellow M with the orange shadow of the logo. It stays inside the middle, so phones can cut the corners
  fs.mkdirSync(path.join(root, 'icons'), { recursive: true });
  for (const s of [32, 180, 192, 512]) {
    const size = s * (s < 64 ? 0.74 : 0.6);
    await shot(`<div style="width:${s}px;height:${s}px;background:#111;display:grid;place-items:center"><span style="font:${size}px/1 Head;color:#ffd23f;text-shadow:${s * 0.05}px ${s * 0.05}px 0 #ff5b2e;translate:${-s * 0.025}px ${-s * 0.01}px">M</span></div>`, s, s, `icons/icon-${s}.png`);
  }

  // three things the app makes, painted by the app
  const app = await browser.newPage(); await app.goto(URL_); await app.waitForTimeout(2500);
  await app.click('#dbook'); await app.waitForTimeout(4000); // brings in the fonts and sample pictures
  const cards = await app.evaluate(() => {
    const paint = fn => { const c = document.createElement('canvas'); c.width = 540; c.height = 675; fn(c); return c.toDataURL('image/png'); };
    return [paint(c => drawReel(c, 0.4)), paint(c => drawDesign(c, 2)), paint(c => cardPoster(c, 1.3, 'MY 2026', 'recap', ['March', 'June', 'October']))];
  });
  await app.close();
  const card = (src, x, turn) => `<img src="${src}" style="position:absolute;left:${x}px;top:250px;width:256px;height:320px;rotate:${turn}deg;border:4px solid #111;border-radius:10px;box-shadow:9px 9px 0 #111">`;
  await shot(`<div style="position:relative;width:1200px;height:630px;background:#fdf6e3;overflow:hidden;text-align:center;color:#111">
    <div style="display:inline-block;margin-top:36px;font:38px/1 Head;text-transform:uppercase;background:#111;color:#ffd23f;padding:14px 20px;rotate:-2deg;box-shadow:7px 7px 0 #ff5b2e">mojimoji</div>
    <h1 style="margin-top:34px;font:52px/1 Head;text-transform:uppercase;white-space:nowrap">Make a reel without editing</h1>
    <p style="position:absolute;left:0;right:0;top:590px;font:24px/1 Body">Your photos stay on your phone.</p>
    ${card(cards[0], 176, -4)}${card(cards[1], 472, 1)}${card(cards[2], 768, 4)}
  </div>`, 1200, 630, 'preview.jpg', { type: 'jpeg', quality: 88 });
  await browser.close();
})().catch(e => { console.log('stopped:', e.message); process.exit(1); });
