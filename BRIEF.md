# mojimoji: what to build next

mojimoji helps people make a good reel or scrapbook without knowing how to edit. It is not an editing app. It runs in the browser, in plain JavaScript with no framework, and videos and photos never leave the device.

## Rules
- The first screen must stay simple. One question and a few big buttons. Test every screen at 360 px wide, and on a computer screen (1900 x 920), where it should fill the window, not sit in a narrow middle column.
- One job on each screen: pick a style (every choice shows what it looks like), add your things, save.
- Look: brutalist. Black borders, hard offset shadows, flat blocks of colour, big uppercase headings. Archivo Black for headings, Space Grotesk for the rest (both in public/fonts, OFL). Colours are the variables at the top of `style.css`.
- No meme features on screen. Removed on 2026-12-27; do not bring them back unless asked.
- Simple words on screen. Buttons at least 44 px tall, text at least 13 px, light and dark.
- No AI credit lines, "generated with" lines or co-authors in commits, files or history.
- Do one step at a time. Stop after each step so it can be tried before the next one.

## Save tokens
- Never open `public/index.html` (it is built from `src/`), `public/words.json`, or anything in `public/mp`, `public/models`.
- The voice listening files (`public/speech`) were deleted on 2026-12-27: nothing on screen used them. The old code for them in `app1.js` can't be reached. Take the files back from git history before bringing voice captions back.
- The big files are `src/engine.js` (1,560 lines) and `src/app1.js` (532). Search in them, then read only the lines you need.
- Build and run: `node build.mjs serve`, then open http://localhost:8080

## Which file does what
| File | What is in it |
|---|---|
| `ui.html` | Every screen |
| `style.css` | All the styles, light and dark. The build puts it into the page |
| `home.js` | The first screen, picking a recap or page style, all the moving previews |
| `app1.js` | Which screen is shown (`show(v)`, `startOver(door)`), adding files, one-tap make, captions from the voice |
| `app2.js` | Styles, looks, the timeline, undo |
| `app3.js` | Sound mix, face finder, saving the video |
| `engine.js` | Draws every frame (`renderAt`), song beats, choosing the cuts |
| `gallery.js` | `RECIPES`: the 15 trends and their moving examples |
| `speed.js` | The speed curve for slow motion |
| `meme.js` | Finds a meme for a word, own memes, the meme picker |
| `ideas.js` | "What happened today?": the hand-written ideas, their topic words, asking Claude |
| `files.js` | joining several videos, and saving the sound out of a video |
| `looks.js` | Brat words on the video, scrapbook dressing, the flash edit |
| `pick.js` | adding several photos and videos, plain steps, the speed curve you drag (and its four ready shapes), matching words to a song |
| `art.js` | our own drawings for the collage designs; font in public/fonts (Parisienne, OFL) |
| `scrap.js` | what the scrapbook pages are made of: paper, tape, stickers, photo frames, titles, layouts |
| `themes.js` | the 26 scrapbook page designs |
| `recap.js` | the year recap templates |
| `cards.js` | For a friend: the words, and three looks of its own (poster, letter, chat). Also the brutalist recap |
| `tools/paint-demo.js` | paints the 12 sample pictures in `public/demo` used by every preview |
| `tools/make-icons.js` | draws the app icons in `public/icons` and `public/preview.jpg`, the picture a shared link shows. The tags are at the top of `ui.html` |
| `book.js` | scrapbook pages for Instagram (up to 80 photos), the page screen (swipe, change the design, tap a photo to move or remove it) and the year recap video |
| `film.js` | "Film it now": shots per trend, countdown, recording, the camera-app way and joining |
| `draw.js` | Our own character `moji(g, mood, t)`, joke cards `CARDS`, scenes and effects `FXS` |
| `snd.js` | 16 sounds made in code |
| `hinglish.js`, `spell.js` | Hindi to Hinglish letters, spelling help |
| `subs.js`, `extra.js` | Subtitle styles; title, progress bar, song level, cutting repeats |
| `ai.js` | Buttons that ask Claude (`window.claude`). They only show up when the page is opened inside Claude |

## Step 1: first screen
- "What are we making?" with four things to tap: **Reel** (the trends), **Year recap**, **Scrapbook**, **For a friend**. Each shows a moving example.
- Under them two quiet rows: "Not sure what to post?" (ideas) and "Get the sound from a video".
- At the very bottom a small "Report a bug" link to a Google Form. No email or name of the maker goes on the page.

## Step 2: meme from one line (no AI)
- Type "me before viva". Pick the mood and card with the word finder in `meme.js`, draw with `moji()` and `CARDS`, and show 4 choices.
- Save as a picture, as a 512 x 512 sticker with a see-through background, or as a 3 second video with a sound.

## Step 3: What do I post today?
- One line in, 3 reel ideas out. Each one has: a title, up to 4 shots to film, the words for the screen, and a key from `RECIPES`.
- Tapping an idea opens that trend with the words filled in.
- Inside Claude: use the same way of asking as in `ai.js`. Check that the trend key exists, and show answers as text, never as HTML.
- On an own website there is no `window.claude`, and a paid AI needs a small server so the key stays secret. Start there with a free list of about 60 ideas written by hand, picked by words like exam, hostel, food, friends, late, rain, money.

## Step 4: reels for friends
- Pick birthday or farewell, type a name, pick a look, add photos. The looks are its own (poster, letter, chat), not the trends. The words are ready and can be changed (one line is one screen, `~` is the name). No AI.

## Step 5: film inside the trend
- First a 10 line test page: does `getUserMedia` give a camera, in Chrome, on a phone, and inside Claude? If not, use `<input type="file" accept="video/*" capture>`.
- Then: each shot shows what to do, counts down 3-2-1, records the right length, and goes to the next. When all are filmed, open the finished trend.

## iPhone (Safari)
- No canvas `filter`: give every filter a stand-in (`tone` in recap.js).
- A video shows no picture until it is played: open it with `loadFrames` in engine.js.
- Sound starts only from a tap. The silent switch mutes the Web Audio mixer, so playing must not go through it: `wireSound` is only for recording the preview and for a quieter song where `audio.volume` does nothing.

## Still to test
- The captions with a real Hinglish voice, and everything on a real phone. So far it was tested with computer voices and simulated phones.
- `public/index.html` needs the AI files from the second zip only for captions, memes from the voice, and face reactions. Trends work without them.
