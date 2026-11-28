import type { EquipmentKey } from "./gameState";

// The hero's attributes beside ATK and DEF: SPD, CRIT and REGEN. Pure, no
// Phaser: the battle, the UI and sim-battle read them from here.
// - SPD: the hero's ATB gauge fills that much faster, its fill time
//   HERO_FILL_MS / (1 + spd / 100) (atb.ts heroFillMs). BATTLE SPEED still
//   only hurries the animations.
// - CRIT: the odds (%) of a crit on FIGHT and a one-hit weapon tech, in
//   place of battleRules CRIT_CHANCE for the hero (heroCrit, battleRules
//   edgeOf); KEEN (MYTHRIL SWORD) doubles it, cut to ATTR_CAP.crit. A blow
//   tech's and the foes' and companion's crits stay CRIT_CHANCE.
// - REGEN: at each READY of the hero's in a fight, that share (%) of max HP
//   back (regenHeal, BattleScene regenTick), the poison tick's opposite. Not
//   on the field, not in the TRAINING YARD, not on an AMBUSH's blow.
// They come from the level (levelAttrs: no saved value, so an old save reads
// right), the gear worn (EQUIP_ATTRS) and the tonics drunk (GameState
// boosts, BOOST_STEP each up to BOOST_MAX); attrsFor adds them up and cuts
// each to ATTR_CAP. A Lv1 hero in no gear has SPD 0, CRIT 10 and REGEN 0, the
// battle as it was before.
//
// The numbers, from sim-battle (it gives its hero these, --attrs sets them;
// 2026-11-27). Measured with --think-spread 500: at a fixed 1s pick the hero's
// gauge (2s + 1s) locks to the foe's 3s, one move before each blow, and any
// SPD moved that phase, the FLAME DRAKE's SOLO column 57 -> 76 -> 53% at SPD
// 0, 11, 20; a pick of 0.5-1.5s, as a player's, averages it out (82% at SPD 0,
// the fixed pick's 84%) and the tables run smooth. Each point is worth, at the
// FLAME DRAKE's Lv24, WOLF+GEAR, the default hero: SPD ~0.5 of a win point
// (+15: +10), CRIT next to none (bosses are won by living through the
// strikes, not by damage), REGEN ~5 a point (its heal at every READY of a
// fight of ~8 rounds). On the 2.4s clock with a 0.3s pick (atb.ts, the sim's
// defaults since 2026-11-28) the gauge is more of the hero's round, so SPD
// is worth more: +15 is +16 there (76 -> 92%) where it was +11 (75 -> 86%),
// +30 +19; alone +10 and +27 (40 -> 50 -> 67%, before 43 -> 53 -> 61%).
// - Levels (LEVEL_GAINS): SPD 15, CRIT 17, REGEN 2 at Lv30, a gain a level at most.
//   The boss levels have SPD 3/4/5/8/11, CRIT 10/10/12/14/17, REGEN 0/0/0/1/1
//   (KING Lv6 .. DRAKE Lv24). CRIT stays 10 to Lv9: ICE (Lv9) was on the
//   --skill-table's floor, 1.20 a MP over a FIGHT, and any more CRIT there put
//   it under; and it stops at 17, where FIRE's Lv30 cast is still 1.15 of a
//   FIGHT (1.14 at 18). FROST NOVA (Lv24) fell to 1.12 a MP and went 46 ->
//   48 power; every other move in the 1.2-1.7 band stayed in it, and a blow
//   tech keeps CRIT_CHANCE (VOID went to 1.8 with the hero's CRIT, BLACK HOLE
//   from 1.8 to 1.7). With it the bands of AGENTS.md's boss rule held for
//   the first three bosses and broke for the last two, whose strikes
//   battleRules BOSS_TELLS then raised (its note has the table).
// - Gear: the three rings, each against the AMULET's +10 HP (sim-battle
//   --wear, the five bosses at their levels, 8000 fights, SOLO+GEAR default /
//   WOLF+GEAR --nobrace, the bare hero first): bare 70/60/53/84/53% and
//   70/69/50/56/34%; AMULET 74/55/57/86/65% and 89/71/63/61/47%; SWIFT RING
//   (SPD +15) 78/72/54/96/58% and 75/70/65/65/49%, the AMULET's equal, better
//   in the long fights; VITAL RING (REGEN +2) 69/59/55/97/72% and
//   77/70/62/62/48%, the long fights' ring (GLACIER, DRAKE alone); LUCKY
//   CHARM (CRIT +20) the damage ring, little against a boss (76/62/55/86/55%
//   and 74/69/51/56/35%) but +20% a FIGHT anywhere and +40 with KEEN, up to
//   the cap. The swords and armor carry none: the boss bands were set in
//   them, and each sword's nature already sets it apart. On the 2.4s clock
//   (2026-11-28, the same runs): bare 71/61/55/77/53% and 71/69/49/52/38%;
//   AMULET 74/55/59/80/67% and 90/72/62/56/50%; SWIFT RING 81/76/53/95/66%
//   and 78/74/70/65/53%, past the AMULET in seven cells of ten (not the
//   KING beside the WOLF, nor MOSS or DRAKE alone); VITAL RING
//   69/59/55/97/75% and 77/70/59/58/49%; LUCKY CHARM 77/62/54/80/56% and
//   75/69/49/52/37%.
// - Tonics: SPD +3 to +15, CRIT +2 to +10, REGEN +1 to +2, a ring's worth
//   each, for the 9999G hero (shopItems.ts prices them). ATTR_CAP binds only
//   KEEN's doubled CRIT (Lv30 17 + CHARM 20 + tonics 10 = 47, x2 cut to 50);
//   SPD 50 and REGEN 6 sit just over everything stacked (45, 6).
// - Late game (Lv30, 3 HI-POTIONs, sim-battle's ABYSS and HARD runs): the B20
//   GUARDIAN beside the WOLF 97 -> 100% (alone 46 -> 93%: REGEN 2 alone made
//   it 86%), HARD 1's FLAME DRAKE in the forged kit 89 -> 94% (alone 71 ->
//   81%), B10, B15 and the other HARD 1 bosses 100% as before.
// - FIRST STRIKE (sceneCommon firstStrike; sim-battle has none, so a one-off
//   wrapper put BattleScene openingBlow before its clock: the hero's FIGHT on
//   the leader, or the leader's plain blow), pack.ts's eight cells, --pack 1
//   and mix, 8000 fights, --think-spread 500, before the attributes -> with
//   them (2026-11-28): AMBUSH saves 0.5-1.0 rounds beside the WOLF -> the
//   same to +0.2 (alone 0.7-1.8 -> 0.8-1.9), OFF GUARD costs 2.9-4.2% of max
//   HP more -> the same within 0.2 points, every fight won either way. (The
//   wrapper puts OFF GUARD under AGENTS.md's 6-7% before the attributes too:
//   that gap is the wrapper's, not theirs.)
// - Field packs (pack.ts's cells, --pack 1..5,mix, WOLF+GEAR): a pack's foe
//   costs x0.81 to x1.21 a lone fight's (x0.92 to x1.30 before), every fight
//   won; the cave's x1.8 and over is a tenth of a point of max HP, as before.
//   On the 2.4s clock (2026-11-28) x0.73 to x1.27, the cave's the same.

export type AttrKey = "spd" | "crit" | "regen";
export type Attrs = Record<AttrKey, number>;

export const ATTR_KEYS: readonly AttrKey[] = ["spd", "crit", "regen"];
/** the screen's name for each */
export const ATTR_LABEL: Record<AttrKey, string> = { spd: "SPD", crit: "CRIT", regen: "REGEN" };

/** a Lv1 hero's, before any gear or tonic: the battle as it was */
export const BASE_ATTRS: Readonly<Attrs> = { spd: 0, crit: 10, regen: 0 };

// What each level-up adds, one attribute at most so a LEVEL UP line names
// one gain: LEVEL_GAINS[i] is Lv(i + 2)'s, S SPD +1, C CRIT +1, R REGEN +1,
// "." none.
const LEVEL_GAINS = "S.S.S.S.CSCSRSCSCSCSCSCS.SSSR";
const GAIN_KEY: Record<string, AttrKey> = { S: "spd", C: "crit", R: "regen" };

/** the attributes a level brings, Lv1 BASE_ATTRS */
export function levelAttrs(level: number): Attrs {
  const out = { ...BASE_ATTRS };
  const ups = Math.max(0, Math.min(LEVEL_GAINS.length, Math.floor(level) - 1));
  for (let i = 0; i < ups; i++) {
    const key = GAIN_KEY[LEVEL_GAINS[i]];
    if (key) out[key] += 1;
  }
  return out;
}

/** what a worn piece adds; most add none */
export const EQUIP_ATTRS: Partial<Record<EquipmentKey, Partial<Attrs>>> = {
  swiftRing: { spd: 15 },
  luckyCharm: { crit: 20 },
  vitalRing: { regen: 2 },
};

/** what one tonic (swiftTonic, luckTonic, vitalTonic) adds for good */
export const BOOST_STEP: Readonly<Attrs> = { spd: 3, crit: 2, regen: 1 };
/** the most the tonics add up to */
export const BOOST_MAX: Readonly<Attrs> = { spd: 15, crit: 10, regen: 2 };
/** the most of each, everything added */
export const ATTR_CAP: Readonly<Attrs> = { spd: 50, crit: 50, regen: 6 };

/** a hero's attributes: the level's, the gear's and the tonics' (each up to BOOST_MAX), each cut to ATTR_CAP */
export function attrsFor(level: number, gear: readonly EquipmentKey[], boosts: Attrs): Attrs {
  const sum = levelAttrs(level);
  for (const key of gear) {
    const add = EQUIP_ATTRS[key];
    if (add) for (const k of ATTR_KEYS) sum[k] += add[k] ?? 0;
  }
  for (const k of ATTR_KEYS) sum[k] = Math.min(ATTR_CAP[k], sum[k] + Math.max(0, Math.min(BOOST_MAX[k], boosts[k] ?? 0)));
  return sum;
}

/**
 * What going from level `from` to `to` raised, "SPD +1%", "CRIT +2%" (a LEVEL
 * UP line's), in ATTR_KEYS order; none for a level with no gain. At most
 * "SPD +4%  CRIT +3%  REGEN +1%", 28 glyphs joined, over the most levels one
 * fight can bring.
 */
export function attrGains(from: number, to: number): string[] {
  const a = levelAttrs(from);
  const b = levelAttrs(to);
  return ATTR_KEYS.filter((k) => b[k] > a[k]).map((k) => `${ATTR_LABEL[k]} +${b[k] - a[k]}%`);
}

/** a hero's crit odds (0..1) for FIGHT or a tech: its CRIT, times `mult` (KEEN's 2), cut to ATTR_CAP.crit */
export const heroCrit = (crit: number, mult = 1): number => Math.min(ATTR_CAP.crit, crit * mult) / 100;

/** REGEN's heal at a READY: `regen`% of max HP, at least 1 with any REGEN, never past max */
export function regenHeal(maxHp: number, hp: number, regen: number): number {
  if (regen <= 0 || hp >= maxHp || hp <= 0) return 0;
  return Math.min(maxHp - hp, Math.max(1, Math.round((maxHp * regen) / 100)));
}
