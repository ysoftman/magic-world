// Load order: after common.js, before the units. The ids of the cards whose
// sheet has come and is kept in art-src/sheets, but is not in the game yet
// (P.CAME). Such a card is no longer one to draw: ../cards.js shows its sheet
// beside its pictures and says the game does not have it.
//
// An id is added in the commit that keeps its sheet, and goes when the sheet is
// in the game: its card says so itself then (`done` in its unit's file).
//
// And the cards no one is to draw (P.MADE): a script puts that sheet together
// from the pictures the game has, or from the ways of a foe or an NPC that came
// (its `-map` or `-walk` card), or an NPC's standing sheet from its first and the
// cells that came to fill it out. A card's id and its script, which names its
// sheet as itself without "-sheet" (P.madeSheet), or as NAMED has it: by the
// script where the first sheet that came has that name, by the card where the
// script makes more than one sheet. Such an id stays when the sheet is in the
// game. P.REFUSED: why one of a way was not drawn, as its note says it.
//
// And the cards with no sheet to show that no one is to draw either (P.COVERED):
// a card's id and why, as its note says it. Other cards ask for the same
// drawings, or the game's do. The card stays, for its prompt.
//
// P.WALKED: the townsfolk whose three ways a script has put together, and the
// sheet it makes of them, as those ways' cards say (people-ways.js).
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
    "magmaSlime",
    "wisp",
    "frostMoth",
    "silverWasp",
    "auroraMoth",
    "spider",
    "yeti",
    "fireImp",
    "gildedImp",
    "goblin-motion",
    "orc-motion",
    "wasp-motion",
    "wolf-motion",
    "slime-motion",
    "cursedGoblin-motion",
    "flameDrake-motion",
    "mossGolem-motion",
    "silverWasp-motion",
    "troll-motion",
    "auroraMoth-motion",
    "goldSlime-motion",
    "salamander-motion",
    "king-motion",
    "spider-motion",
    "magmaSlime-motion",
    "fireImp-motion",
    "bat-motion",
    "wisp-motion",
    "gildedImp-motion",
    "iceGolem-motion",
    "yeti-motion",
    "frostMoth-motion",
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
    "king-map",
    "goldSlime-map",
    "magmaSlime-map",
    "silverWasp-map",
    "frostMoth-map",
    "auroraMoth-map",
    "wisp-map",
    "farmer-way-front",
    "traveler-way-front",
    "traveler-way-back",
    "peddler-way-front",
    "blacksmith-way-front",
    "arena-way-front",
    "fisher-way-side",
    "elder-way-back",
    "shop-way-back",
    "hunter-way-back",
    "gambler-way-back",
    "arena-way-back",
    "blacksmith-way-back",
    "peddler-way-back",
    "gambler-way-front",
    "shop-way-front",
    "elder-way-front",
    "arena-way-side",
    "shop-way-side",
    "peddler-way-side",
    "gambler-way-side",
    "blacksmith-way-side",
    "guard-way-side",
    "elder-way-side",
  ]);
  const SPIDER = "scripts/spider-walk-sheet.py";
  const FARMER = "scripts/farmer-walk-sheet.py";
  const FISHER = "scripts/fisher-walk-sheet.py";
  const TWO_LEGS = "scripts/two-legs-walk-sheets.py";
  const NPC_WALKS = "scripts/npc-walk-sheets.py";
  // the NPCs who stand
  const STANDS = [
    "elder",
    "shop",
    "guard",
    "hunter",
    "gambler",
    "arena",
    "blacksmith",
    "peddler",
  ];
  // by the ids of a card of each: the standing sheet's, or `kind` after it
  const each = (of, kind = "") =>
    Object.fromEntries(STANDS.map((id) => [id + kind, of(id)]));
  const WALKED = {
    farmer: "farmer-walk-ways.png",
    fisher: "fisher-walk-ways.png",
    traveler: "traveler-walk-ways.png",
    ...each((id) => `npc-${id}-walk.png`),
  };
  const NAMED = {
    [FARMER]: WALKED.farmer,
    [FISHER]: WALKED.fisher,
    "salamander-map": "salamander-walk.png",
    "orc-map": "orc-walk.png",
    "yeti-map": "yeti-walk.png",
    "troll-map": "troll-king-walk.png",
    "mossGolem-map": "moss-golem-walk.png",
    "cursedGoblin-map": "cursed-goblin-walk.png",
    ...each((id) => `npc-${id}-motion.png`),
    ...each((id) => WALKED[id], "-walk"),
    "hunter-way-front": WALKED.hunter,
    "hunter-way-side": WALKED.hunter,
  };
  const MADE = {
    "spider-map": SPIDER,
    "spider-way-front": SPIDER,
    "spider-way-back": SPIDER,
    // its side came (spider-walk-side.png), with no step of use in it
    "spider-way-side": SPIDER,
    // each of its three ways, which are in P.CAME
    "fireImp-map": "scripts/fire-imp-walk-sheet.py",
    "gildedImp-map": "scripts/gilded-imp-walk-sheet.py",
    "salamander-map": TWO_LEGS,
    "orc-map": TWO_LEGS,
    "yeti-map": TWO_LEGS,
    "troll-map": TWO_LEGS,
    "mossGolem-map": TWO_LEGS,
    "iceGolem-map": "scripts/glacier-golem-walk-sheet.py",
    "cursedGoblin-map": TWO_LEGS,
    "farmer-way-back": FARMER,
    "fisher-way-front": FISHER,
    "fisher-way-back": FISHER,
    ...each(() => "scripts/npc-stand-sheets.py"),
    // each of its three ways, which are in P.CAME
    ...each(() => NPC_WALKS, "-walk"),
    // but for these two (REFUSED), out of his first sheet
    "hunter-way-front": NPC_WALKS,
    "hunter-way-side": NPC_WALKS,
  };
  const REFUSED = {
    "hunter-way-front": "Gemini 가 거절해서 다시 보내지 않습니다.",
    "hunter-way-side":
      "Gemini 가 거절해서 다시 보내지 않습니다. 옆얼굴 그림이 없어, 앞으로 선 몸에 왼쪽으로 걷는 다리만 단 대역입니다.",
  };
  const madeSheet = (id) =>
    NAMED[id] ??
    NAMED[MADE[id]] ??
    MADE[id].replace(/^scripts\/(.+)-sheet\.py$/, "$1.png");
  const BY_WAY = "앞·뒤·옆을 한 방향씩 받는 카드 셋이 대신합니다.";
  const COVERED = {
    "slime-map": "지금 게임의 네 칸(slime-map.png)이 맞게 돕니다.",
    farmer: BY_WAY,
    fisher: BY_WAY,
    traveler: BY_WAY,
  };
  Object.assign(window.SPRITE_PACK, {
    MADE,
    madeSheet,
    REFUSED,
    COVERED,
    WALKED,
  });
})();
