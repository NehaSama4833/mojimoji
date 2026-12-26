// =====================================================================
// for a friend: pick the day, type the name, add photos. An existing trend gets ready words in ready words. No AI
// =====================================================================
// ~ is the friend's name. Long messages are cut into short lines so they can be read. trend: the one that's picked at first, you can change it
const FRIEND = {
  birthday: { trend: 'scrap', words: [
    "HAPPYYY BIRTHDAYYYYY ~ 😭❤️",
    "Genuinely so grateful to",
    "have you in my",
    "life, even if your",
    "brain sometimes concerns me.",
    "I hope life gives you",
    "all the happiness, love and",
    "success you deserve.",
    "Never change (actually, maybe change",
    "a little). Love you loads,",
    "you absolute menace. ❤️"
  ] },
  farewell: { trend: 'months', words: [
    "I hate that we're at a",
    "point where we have to say",
    "goodbye, but I'm so glad our",
    "paths crossed. 🥹",
    "Thank you for all the",
    "memories, the laughs and the",
    "countless stupid moments I'll probably",
    "never stop talking about.",
    "I hope life takes you",
    "to places you've always dreamed",
    "of and gives you everything",
    "you deserve.",
    "This isn't goodbye, just a",
    "change of location for the",
    "same idiots. Stay in touch,",
    "you have no choice."
  ] }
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
  pickTrendTile(friendTrend); $('songwords').value = words; S.minShots = Math.min(30, Math.round(words.split(/\s+/).length * 0.42 / (friendTrend === 'scrap' ? 1.8 : 1.1))); // long enough to read every word, however few the photos
  await addMedia(fs, true); // true: a new reel, even if these photos were used before
});
(() => { // the picture on the first screen's button
  const c = $('demo3'), g = c.getContext('2d'); g.fillStyle = VIO; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height * 0.56); g.scale(1.1, 1.1); moji(g, 'party', 0.4, '🎂');
})();
