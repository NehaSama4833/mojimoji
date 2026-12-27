# mojimoji: what to build next

mojimoji helps people make a funny reel or meme without knowing how to edit. It is not an editing app. It runs in the browser, in plain JavaScript with no framework, and videos and photos never leave the device.

## Rules
- The first screen must stay simple. One question and a few big buttons. Test every screen at 360 px wide.
- Trends stay apart from memes and captions.
- Simple words on screen. Buttons at least 44 px tall, text at least 13 px, light and dark.
- No AI credit lines, "generated with" lines or co-authors in commits, files or history.
- Do one step at a time. Stop after each step so it can be tried before the next one.

## Save tokens
- Never open `public/index.html` (it is built from `src/`), `public/words.json`, or anything in `public/speech`, `public/mp`, `public/models`.
- The big files are `src/engine.js` (1,560 lines) and `src/app1.js` (532). Search in them, then read only the lines you need.
- Build and run: `node build.mjs serve`, then open http://localhost:8080

## Which file does what
| File | What is in it |
|---|---|
| `ui.html` | Every screen and all the styles |
| `app1.js` | Which screen is shown (`show(v)`, `startOver(door)`), adding files, one-tap make, captions from the voice |
| `app2.js` | Styles, looks, the timeline, undo |
| `app3.js` | Sound mix, face finder, saving the video |
| `engine.js` | Draws every frame (`renderAt`), song beats, choosing the cuts |
| `gallery.js` | `RECIPES`: the 15 trends and their moving examples |
| `speed.js` | The speed curve for slow motion |
| `meme.js` | Finds a meme for a word, own memes, the meme picker |
| `line.js` | Meme from one line: word table, the 4 choices, picture, sticker, 3 second video |
| `ideas.js` | "What happened today?": the hand-written ideas, their topic words, asking Claude |
| `friends.js` | "For a friend": the three days and their ready Hinglish words |
| `scenes.js` | old-movie scene pack: GIFs listed in public/scenes/scenes.json |
| `files.js` | joining several videos, and saving the sound out of a video |
| `looks.js` | Brat words on the video, scrapbook dressing, the flash edit |
| `pick.js` | adding several photos and videos, plain steps, the speed curve, matching words to a song |
| `art.js` | our own drawings for the collage designs; font in public/fonts (Parisienne, OFL) |
| `themes.js` | twelve more scrapbook designs |
| `book.js` | scrapbook pages for Instagram (12 designs, up to 80 photos) and the year recap video |
| `film.js` | "Film it now": shots per trend, countdown, recording, the camera-app way and joining |
| `draw.js` | Our own character `moji(g, mood, t)`, joke cards `CARDS`, scenes and effects `FXS` |
| `snd.js` | 16 sounds made in code |
| `hinglish.js`, `spell.js` | Hindi to Hinglish letters, spelling help |
| `subs.js`, `extra.js` | Subtitle styles; title, progress bar, song level, cutting repeats |
| `ai.js` | Buttons that ask Claude (`window.claude`). They only show up when the page is opened inside Claude |

## Step 1: new first screen
- Take the Vlog door off the first screen. Keep its code: memes still need the part that listens to the voice.
- On top, one box: "What happened today?" (used in step 3; hide it until then).
- Under it, three buttons: **Trends**, **Quick meme**, **For a friend** (hide each one until it works).
- Quick meme has two choices: "From one line" (step 2) and "On my video". "On my video" is the old Vlog door with only memes and sound open, and captions behind a "More" button.

## Step 2: meme from one line (no AI)
- Type "me before viva". Pick the mood and card with the word finder in `meme.js`, draw with `moji()` and `CARDS`, and show 4 choices.
- Save as a picture, as a 512 x 512 sticker with a see-through background, or as a 3 second video with a sound.

## Step 3: What do I post today?
- One line in, 3 reel ideas out. Each one has: a title, up to 4 shots to film, the words for the screen, and a key from `RECIPES`.
- Tapping an idea opens that trend with the words filled in.
- Inside Claude: use the same way of asking as in `ai.js`. Check that the trend key exists, and show answers as text, never as HTML.
- On an own website there is no `window.claude`, and a paid AI needs a small server so the key stays secret. Start there with a free list of about 60 ideas written by hand, picked by words like exam, hostel, food, friends, late, rain, money.

## Step 4: reels for friends
- Pick birthday, farewell or fest, type a name, add photos. Fill an existing trend (scrap, months, wrapped) with ready funny words in Hinglish. No AI.

## Step 5: film inside the trend
- First a 10 line test page: does `getUserMedia` give a camera, in Chrome, on a phone, and inside Claude? If not, use `<input type="file" accept="video/*" capture>`.
- Then: each shot shows what to do, counts down 3-2-1, records the right length, and goes to the next. When all are filmed, open the finished trend.

## Still to test
- The captions with a real Hinglish voice, and everything on a real phone. So far it was tested with computer voices and simulated phones.
- `public/index.html` needs the AI files from the second zip only for captions, memes from the voice, and face reactions. Trends work without them.
