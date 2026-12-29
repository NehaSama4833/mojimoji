# mojimoji モジモジ

Make a reel or a scrapbook even if you don't know how to edit.

**[Try it here → nehavoc.dev/mojimoji](https://nehavoc.dev/mojimoji/)**

![The first screen, the year recap styles, a scrapbook page and the screen for a friend](docs/screens.jpg)

## What you can make

| Pick | What you get |
|---|---|
| **Reel** | Your clip and a song. 18 trends to pick from, like the brat edit or slow motion. |
| **Year recap** | Your photos and videos in one video. 14 styles. |
| **Scrapbook** | Pages to post. 27 designs, up to 100 photos, and videos keep moving. |
| **For a friend** | A birthday or farewell video with their name in it. |

Not sure what to post? Type one line about your day and get 3 reel ideas. You can also save just the sound from a video.

## Your stuff stays with you

Your photos and videos never leave your device. Everything is made inside your browser. There is no account and nothing to pay.

## How it works

All of it is plain JavaScript. No framework and no server doing the editing.

- Every frame is drawn on a `<canvas>`. A few effects use WebGL.
- Sound goes through the Web Audio API.
- Videos are saved with WebCodecs and [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) or with `MediaRecorder`.

## Run it on your computer

You need [Node.js](https://nodejs.org). There is nothing to install after that.

```bash
git clone --depth 1 https://github.com/NehaSama4833/mojimoji.git
```

```bash
cd mojimoji
```

```bash
node build.mjs serve
```

Then open http://localhost:8080

## Where things are

| Path | What is in it |
|---|---|
| `src/ui.html`, `src/style.css` | The screens and how they look |
| `src/engine.js` | Draws the frames, finds the beat, picks the cuts |
| `src/book.js`, `src/themes.js`, `src/scrap.js`, `src/dump.js` | Scrapbook pages and designs |
| `src/recap.js`, `src/cards.js` | Year recaps and the videos for friends |
| `build.mjs` | Joins `src/` into `public/index.html` |
| `public/` | What goes online. Every push to `main` publishes it |

Edit things in `src/`. `public/index.html` is built from it.

## Found a bug?

[Tell me here](https://forms.gle/xpT4fUAUH25K3npH7). A screenshot helps a lot.

## Thanks

Fonts, the pronunciation data and the other things mojimoji borrows are credited in [NOTICE.txt](public/NOTICE.txt). The sample pictures are drawn by [a script in this repo](public/demo/SOURCES.md).
