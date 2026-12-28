// Puts the cards together in the page's order and numbers them (index.html
// reads window.SPRITE_CARDS). A card is written in its unit's file under
// cards/, and what a card asks for and the record of what came of it are in
// the head comment of cards/common.js.
// Load order: last, after common → walk → gaits/*, betweens/*, gaps, ways → foe → bosses, monsters, variants → npcs
// (index.html's script tags). Plain scripts, not modules: the page is also
// opened from disk.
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
  return cards.map((c, i) => ({ ...c, n: i + 1 }));
})();
