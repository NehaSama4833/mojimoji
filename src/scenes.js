// =====================================================================
// old-movie scenes: short GIFs in public/scenes, listed in scenes.json, that pop on their words
// only films that are in the public domain, and without their sound (restorations often add music that isn't)
// =====================================================================
let scenesAsked = null;
function needScenes() {
  return scenesAsked ||= (async () => {
    let list = []; try { const r = await fetch('scenes/scenes.json'); if (r.ok) list = await r.json(); } catch (e) {} // no pack here: the app works without it
    for (const s of list) {
      try {
        const r = await fetch(`scenes/${s.file}`); if (!r.ok) continue; const b = await r.blob(), id = `scene-${s.file.replace(/\.\w+$/, '')}`;
        MY.set(id, { id, name: s.name, at: 0, when: s.words[0], also: s.words.slice(1), stock: true, size: 1.4, orig: null, ...await makeMine(new File([b], s.file, { type: b.type }), false) }); myVer++;
      } catch (e) { console.warn('scene', s.file, e); }
    }
  })();
}
