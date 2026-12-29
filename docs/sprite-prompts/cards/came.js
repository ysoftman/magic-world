// Load order: after common.js, before the units. The ids of the cards whose
// sheet has come and is kept in art-src/sheets, but is not in the game yet
// (P.CAME). Such a card is no longer one to draw: ../cards.js shows its sheet
// beside its pictures and says the game does not have it.
//
// An id is added in the commit that keeps its sheet, and goes when the sheet is
// in the game: its card says so itself then (`done` in its unit's file).
(() => {
  window.SPRITE_PACK.CAME = new Set([
    "orc-way-side",
    "orc-way-back",
    "yeti-way-side",
    "orc-way-front",
    "yeti-way-front",
    "yeti-way-back",
    "orc",
    "wasp",
    "iceGolem",
    "salamander-way-side",
    "troll-way-front",
    "troll-way-back",
    "troll-way-side",
    "mossGolem-way-front",
    "mossGolem-way-back",
    "mossGolem-way-side",
    "iceGolem-way-front",
    "iceGolem-way-side",
    "king",
    "cursedGoblin",
    "guard-way-back",
    "cursedGoblin-way-side",
    "iceGolem-way-back",
    "salamander-way-front",
    "salamander-way-back",
    "troll",
    "mossGolem",
    "flameDrake",
    "slime",
    "wolf",
    "bat",
    "goldSlime",
    "salamander",
    "cursedGoblin-way-front",
    "cursedGoblin-way-back",
    "fireImp-way-side",
    "fireImp-way-front",
    "fireImp-way-back",
    "gildedImp-way-side",
    "gildedImp-way-front",
    "gildedImp-way-back",
    "farmer-way-side",
    "traveler-way-side",
    "guard-way-front",
    "flameDrake-map",
    "wasp-map",
    "spider-way-side",
  ]);
})();
