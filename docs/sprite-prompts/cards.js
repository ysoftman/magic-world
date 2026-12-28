// Puts the cards together in the page's order and numbers them (index.html
// reads window.SPRITE_CARDS). A card is written in its unit's file under
// cards/, and what a card asks for and the record of what came of it are in
// the head comment of cards/common.js.
// Load order: last, after common → came → walk → gaits/*, betweens/*, gaps, ways, people-ways → foe → bosses, monsters,
// variants → npcs (index.html's script tags). Plain scripts, not modules: the
// page is also opened from disk.
window.SPRITE_CARDS = (() => {
  const P = window.SPRITE_PACK;
  const cards = [
    P.hero,
    P.heroWalk,
    ...P.bosses,
    ...P.monsters,
    ...P.variants,
    ...P.npcs,
    ...P.villagers,
  ];
  // A card whose sheet came and is not in the game yet (cards/came.js) shows
  // that sheet and is not one to draw again; one the game has (`have`, and no
  // `redo`) stays as it is. `file`: the sheet's name in art-src/sheets.
  const kept = (c) =>
    c.file && P.CAME.has(c.id) && (c.redo || !c.have)
      ? {
          have: P.SHEETS + c.file,
          haveLabel: "받은 시트(첨부하지 않음)",
          waits: true,
          redo: false,
        }
      : {};
  return cards.map((c, i) => ({ ...c, ...kept(c), n: i + 1 }));
})();
