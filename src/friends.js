// =====================================================================
// for a friend: pick the day, type the name, add photos. An existing trend gets ready words in Hinglish. No AI
// =====================================================================
// ~ is the friend's name. trend: the one that's picked at first, you can change it
const FRIEND = {
  birthday: { trend: 'scrap', words: ['happy birthday ~', 'ek saal aur bade', 'akal utni hi hai', 'party kab hai', 'cake pehle drama baad mein', 'chal love you'] },
  farewell: { trend: 'months', words: ['bye bye ~', 'ab proxy kaun lagayega', 'mere 200 rupaye wapas kar', 'canteen wale bhi royenge', 'busy hone ka natak mat karna', 'bas kar rula diya'] },
  fest: { trend: 'wrapped', words: ['~ ka fest', 'vibe ke liye aaye the', 'free food ke liye ruk gaye', 'dance kisi ne bola nahi tha', 'ek chappal gayab', 'poora paisa vasool'] }
};
let friendDay = 'birthday', friendTrend = 'scrap';
function friendPress() {
  for (const b of $('fday').children) b.setAttribute('aria-pressed', String(b.dataset.f === friendDay));
  for (const b of $('flook').children) b.setAttribute('aria-pressed', String(b.dataset.f === friendTrend));
}
for (const b of $('fday').children) b.addEventListener('click', () => { friendDay = b.dataset.f; friendTrend = FRIEND[friendDay].trend; friendPress(); });
for (const b of $('flook').children) b.addEventListener('click', () => { friendTrend = b.dataset.f; friendPress(); });
const friendName = () => $('fname').value.trim().replace(/\s+/g, ' ');
$('dfriend').addEventListener('click', () => { friendPress(); show('friend'); });
$('fback').addEventListener('click', () => show('start'));
$('fgo').addEventListener('click', () => { if (!friendName()) { status('Type your friend\'s name first.'); $('fname').focus(); return; } $('ffriend').click(); });
$('ffriend').addEventListener('change', async e => {
  const fs = [...e.target.files].filter(isImg); e.target.value = ''; if (!fs.length) return;
  const name = friendName(), words = FRIEND[friendDay].words.map(s => s.replace('~', () => name)).join('\n');
  S = startOver('trend'); clearMedia(); clearSong(); parse(); ideaNow = null;
  pickTrendTile(friendTrend); $('songwords').value = words; S.minShots = { scrap: 6, months: 12, wrapped: 10 }[friendTrend]; // enough time for six lines, however few the photos
  await addMedia(fs, true); // true: a new reel, even if these photos were used before
});
(() => { // the picture on the first screen's button
  const c = $('demo3'), g = c.getContext('2d'); g.fillStyle = VIO; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height * 0.56); g.scale(1.1, 1.1); moji(g, 'party', 0.4, '🎂');
})();
