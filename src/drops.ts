import type { TonicKey } from "./gameState";
import { ENEMIES, type EnemyDef } from "./monsters";

// Monster materials: what a won battle can leave behind besides gold and EXP,
// and what the town BLACKSMITH forges gear from. One material per region's
// signature beast, so each recipe sends the player back to where it grows.
export const MATERIAL_KEYS = ["slimeGel", "batWing", "wolfFang", "spiderSilk", "yetiFur", "frostScale", "magmaCore", "drakeScale"] as const;
export type MaterialKey = (typeof MATERIAL_KEYS)[number];

// `from` finishes the item-info line ("NAME: SMITHING, FROM <from>") inside
// its 40 glyphs: the longest, "FROST SCALE: SMITHING, FROM FROST MOTHS", is 39
export const MATERIALS: Record<MaterialKey, { name: string; from: string }> = {
  slimeGel: { name: "SLIME GEL", from: "SLIMES" },
  batWing: { name: "BAT WING", from: "CAVE BATS" },
  wolfFang: { name: "WOLF FANG", from: "WOLVES" },
  spiderSilk: { name: "SPIDER SILK", from: "SPIDERS" },
  yetiFur: { name: "YETI FUR", from: "YETIS" },
  frostScale: { name: "FROST SCALE", from: "FROST MOTHS" },
  magmaCore: { name: "MAGMA CORE", from: "VOLCANO FOES" },
  drakeScale: { name: "DRAKE SCALE", from: "FLAME DRAKE" },
};

export interface Drop {
  material: MaterialKey;
  count: number;
}

// Drop odds per species, keyed like ENEMIES. A regular foe leaves one piece
// 15-35% of the time — about one in four kills, so a recipe's 3-6 pieces of
// a material take some 15-25 fights in its region, roughly a region's worth
// of play rather than a grind. The region's boss (and the town's TROLL KING)
// always drops a handful, so beating it is a real step toward the gear; the
// DRAKE SCALE comes from the FLAME DRAKE alone, which is what holds the best
// weapon back until the last fight. Rare jackpots (GOLDEN SLIME, CURSED
// GOBLIN, NIGHT WISP) already pay out in gold and drop nothing; the forest's,
// the snow field's and the volcano's (SILVER WASP, AURORA MOTH, GILDED IMP)
// leave two of their kind's material as well, a sure step toward the
// BLACKSMITH's REFINE. The delivery
// prices (delivery.ts PIECE_GOLD) are worked out from these odds.
const DROP_TABLE: Record<string, { material: MaterialKey; chance: number; count: number }> = {
  slime: { material: "slimeGel", chance: 0.3, count: 1 },
  king: { material: "slimeGel", chance: 1, count: 3 },
  // the cave's GOBLINs and the forest's ORCs carry fang trophies
  goblin: { material: "wolfFang", chance: 0.15, count: 1 },
  bat: { material: "batWing", chance: 0.25, count: 1 },
  wolf: { material: "wolfFang", chance: 0.25, count: 1 },
  troll: { material: "wolfFang", chance: 1, count: 2 },
  orc: { material: "wolfFang", chance: 0.2, count: 1 },
  wasp: { material: "spiderSilk", chance: 0.15, count: 1 },
  silverWasp: { material: "spiderSilk", chance: 1, count: 2 },
  spider: { material: "spiderSilk", chance: 0.3, count: 1 },
  mossGolem: { material: "spiderSilk", chance: 1, count: 3 },
  // The snow field's two at 35%, each half of its mix. At 25% each material
  // came 0.125 a fight, so the armor's 26 FROST SCALE and 16 YETI FUR (the
  // TALISMAN, the GLACIER MAIL and its +5, the FEATHER BEDS) took ~208 and
  // ~128 fights where the weapon's 26 MAGMA CORE take ~107, and a piece's
  // delivery price (49G a fight over that) stood out at 390. At 0.175 a
  // fight: ~149 and ~91 fights, 280 a piece (delivery.ts PIECE_GOLD).
  frostMoth: { material: "frostScale", chance: 0.35, count: 1 },
  auroraMoth: { material: "frostScale", chance: 1, count: 2 },
  yeti: { material: "yetiFur", chance: 0.35, count: 1 },
  iceGolem: { material: "frostScale", chance: 1, count: 3 },
  magmaSlime: { material: "magmaCore", chance: 0.2, count: 1 },
  fireImp: { material: "magmaCore", chance: 0.25, count: 1 },
  gildedImp: { material: "magmaCore", chance: 1, count: 2 },
  salamander: { material: "magmaCore", chance: 0.3, count: 1 },
  flameDrake: { material: "drakeScale", chance: 1, count: 1 },
};

// BattleScene works on a copy of the species (night/HARD rescale it), so the
// name is what still ties a fight back to its ENEMIES entry
const BY_NAME = new Map(Object.entries(ENEMIES).map(([key, def]) => [def.name, DROP_TABLE[key]]));

// WEAK FINISH: a battle won by a spell on the foe's weakness (BattleScene
// castSpell) rolls its material at these odds times the table's, a sure
// drop staying one. It pays for reading the bestiary's WEAK hint and saving
// the MP for the last blow; the KOI FEAST and the ABYSS multiply the count
// on top (BattleScene victory()). x1.25, so a hunt can never gather more
// than a quarter faster: in a sim of these rules hunting each region at its
// intended level and gear, with the WOLF or alone, a hero who casts the
// weakness spell whenever it surely kills gets 7-16% more material a fight
// on the MP the hunt earns back (+2 a win, the odd MPOTION), 8-20% on a full
// bar every fight; x1.5 made it 16-31% and up to 50%. REFINE waits on its
// gold, so it comes no sooner: the snow's FROST SCALE for a +5, the longest
// gather, is ~114 fights at its 35% drop (~104 this way; ~159 and ~145 at
// the 25% it had), its 18,000G ~200 fights there even at the win streak's
// cap. The cave's foes have no weakness a Lv5 hero can cast.
export const WEAK_FINISH_DROP_MULT = 1.25;

/**
 * What a won battle against `enemy` leaves, or null. Pure apart from `rand`
 * (Math.random by default), so the odds can be tested. ARENA bouts drop
 * nothing: the gauntlet replays bosses on demand, and their sure drops would
 * turn it into a material farm.
 */
export function rollDrop(
  enemy: Pick<EnemyDef, "name">,
  inArena = false,
  rand: () => number = Math.random,
  weakFinish = false,
): Drop | null {
  if (inArena) return null;
  const entry = BY_NAME.get(enemy.name);
  if (!entry || rand() >= entry.chance * (weakFinish ? WEAK_FINISH_DROP_MULT : 1)) return null;
  return { material: entry.material, count: entry.count };
}

// ELITE TONICS: an elite's (elite.ts) loot is now and then a tonic
// (GameState.useTonic) in place of what FIELD_LOOT would leave, one of the
// three alike. At ELITE_CHANCE's 8% of fights that is one in some 420
// fights: a first run, some 50 fights past the KING SLIME, seldom sees one,
// the long hunts after it do. A taste of what the shop sells at 2000-5000G
// (shopItems.ts), not a way round it. A hero who sells it gets half, 1583G
// on average, about +4G a fight over a hunt: +17% of the forest's ~23G, +6%
// of the volcano's ~65G, the odd windfall rather than a wage (at 4% the
// forest's was +22%).
export const ELITE_TONIC_CHANCE = 0.03;
export const TONIC_LOOT: ReadonlyArray<{ key: TonicKey; name: string }> = [
  { key: "swiftTonic", name: "a SWIFT TONIC" },
  { key: "luckTonic", name: "a LUCK TONIC" },
  { key: "vitalTonic", name: "a VITAL TONIC" },
];

/** An elite's tonic, or null (nearly always). Pure apart from `rand`, so the odds can be tested. */
export function rollEliteTonic(rand: () => number = Math.random): { key: TonicKey; name: string } | null {
  if (rand() >= ELITE_TONIC_CHANCE) return null;
  return TONIC_LOOT[Math.min(TONIC_LOOT.length - 1, Math.floor(rand() * TONIC_LOOT.length))];
}

export type CraftedKey = "lifeCharm" | "talisman" | "glacierMail" | "drakeBlade";

export interface Recipe {
  key: CraftedKey;
  name: string;
  fee: number;
  needs: Partial<Record<MaterialKey, number>>;
}

// The BLACKSMITH's list, cheapest first. Each wants the materials of the
// region that unlocks it plus a gold fee in the range of that region's shop
// gear, so a recipe is a goal for the region, not a shortcut past it; what
// each piece does lives in gameState's equipment tables (EQUIP_BONUS etc.).
export const RECIPES: Recipe[] = [
  { key: "lifeCharm", name: "LIFE CHARM", fee: 150, needs: { slimeGel: 6, batWing: 4 } },
  { key: "talisman", name: "TALISMAN", fee: 300, needs: { spiderSilk: 4, frostScale: 3 } },
  { key: "glacierMail", name: "GLACIER MAIL", fee: 400, needs: { yetiFur: 4, frostScale: 3, wolfFang: 4 } },
  { key: "drakeBlade", name: "DRAKE BLADE", fee: 500, needs: { drakeScale: 1, magmaCore: 4, wolfFang: 4 } },
];

// REFINE: the BLACKSMITH's +1..+5 on the worn weapon or armor, a sink for the
// gold and materials the late game piles up with nothing left to buy (gold
// stops at MAX_GOLD, the forge and the house are one-time). Each level adds
// REFINE_STEP to the piece's ATK (weapon) or DEF (armor), kept per piece.
// The balance sim set the size (bun run sim:battle --refine N; the deep kit
// is --abyss 45 --level 30 --potions 0 --hipotions 10 --talisman --meal def):
// at +5 a Lv30 hero in the forged kit with a WOLF takes the ABYSS's B45
// GLACIER GOLEM from 59% to 80%, and HARD MODE3 (--forged --ng 3) stays a
// fight, its GLACIER 10% to 26% and its DRAKE 1% to 3%; stacked on a full
// bestiary (+5) and PARTNER (+3), 92%, 50% and 16%. +2 a level made B45 near
// sure (88%) before either bonus. The B50 DRAKE stays at 0% whatever the
// refine (still 0% at +30, and at +5 with both bonuses): that wall is the
// ABYSS's own (abyss.ts).
export type RefineKey = "sword" | "shield" | "ironSword" | "ironShield" | "mythrilSword" | "mythrilShield" | "glacierMail" | "drakeBlade";
export const MAX_REFINE = 5;
export const REFINE_STEP = 1;
// the fee to reach each level, +1 first; the last under MAX_GOLD, so every
// level is one trip's savings at most. 18,000G a piece, 36,000 for the
// weapon and the armor: with the house and the DRAKE BLADE's fee ~50k G,
// ~3.2 hours of the volcano with the win streak (~15.8k an hour, home.ts)
// or ~2.7 of the ARENA's 19k. At 500/1000/2000/3500/5000 (12,000 a piece)
// it was ~2.4 and ~2.0: soon after the DRAKE the purse had nothing left to
// buy. The steep end keeps +5 the last goal, a trip a level.
export const REFINE_FEES = [500, 1000, 2500, 5000, 9000];
// What each piece is refined with: its tier's region, as the shop and the
// forge send the player there. The top weapons take the volcano's MAGMA CORE
// and, for the last two levels, a DRAKE SCALE; the top armor the snow's.
export const REFINE_MATS: Record<RefineKey, [MaterialKey, MaterialKey]> = {
  sword: ["slimeGel", "batWing"],
  shield: ["slimeGel", "batWing"],
  ironSword: ["wolfFang", "spiderSilk"],
  ironShield: ["wolfFang", "spiderSilk"],
  mythrilSword: ["magmaCore", "drakeScale"],
  mythrilShield: ["frostScale", "yetiFur"],
  drakeBlade: ["magmaCore", "drakeScale"],
  glacierMail: ["frostScale", "yetiFur"],
};
// pieces of each material per level, +1 first: 20 and 9 for a piece's +5.
// A DRAKE SCALE comes one to a FLAME DRAKE (three on the ABYSS's B25), so
// only the last two levels ask for one.
const MAIN_PIECES = [2, 3, 4, 5, 6];
const SECOND_PIECES = [1, 1, 2, 2, 3];
const SCALE_PIECES = [0, 0, 0, 1, 1];

export function isRefinable(key: string | null): key is RefineKey {
  // an own key only: an imported "toString" is `in` every object
  return key !== null && Object.keys(REFINE_MATS).includes(key);
}

/** What taking `key` to refine level `to` (1..MAX_REFINE) costs. */
export function refineCost(key: RefineKey, to: number): { fee: number; needs: Partial<Record<MaterialKey, number>> } {
  const i = to - 1;
  const [main, second] = REFINE_MATS[key];
  const needs: Partial<Record<MaterialKey, number>> = { [main]: MAIN_PIECES[i] };
  const n = second === "drakeScale" ? SCALE_PIECES[i] : SECOND_PIECES[i];
  if (n > 0) needs[second] = n;
  return { fee: REFINE_FEES[i], needs };
}
