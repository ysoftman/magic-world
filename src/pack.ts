// PACK: an ordinary fight met in the open of the cave, the forest, the snow
// field or the volcano (the grass's roll, a roamer touched) brings one to four
// more out of the grass with the one met, all fought at once on the ATB clock
// (atb.ts, a gauge each). No Phaser in here: the field scene rolls the pack as
// its battle opens and hands the rest on as the Battle data's `pack`, the
// leader (the data's `enemy`) not among them; BattleScene stands them.
//
// Who never leads a pack, and is fought alone as before:
// - a boss or a giant: a story's or a showpiece's fight, tuned as one foe;
// - a rare one (a runner run down, a jackpot roamer): the chase or the find
//   is the point, and its HP is a fight already;
// - an elite (overrun.ts meet's roll, the battle's own): the one hard foe is
//   that fight's twist;
// - a seal's keeper or a nest's bout (KeeperBout), each tuned as one foe.
// The town's field (the first fights at Lv1), the ARENA, the ABYSS and the
// yard never ask.
//
// The rest are drawn from the field's own table (FIELD_FOES), in the shares
// the grass already meets them in, so a pack is the field's mix and not a new
// one. Never a rare variant (the scene rolls those on top of a base species,
// not from the table) and never an elite (BattleScene rolls none for them).
// An OVERRUN is judged on the one met, before any of this (sceneCommon
// meetFoe): the rest come out only when there is a fight to come out to.
import { FOE_FILL_MS, FOE_START } from "./atb";
import type { EliteKind } from "./elite";
import { ENEMIES } from "./monsters";

/**
 * How many a pack is, the leader counted, by weight (they need not sum to 1).
 * 2.9 foes a fight on average: three the most often, the pair next, and four
 * or five one fight in five, the spike, so a field's hour is not every fight
 * its hardest. (2.4 when a pack was two or three, 60:40, 2026-11.) Every size
 * is held to the pack's aim (PACK_GAP_MS), so the mix is too: its foe costs
 * x0.90 to x1.13 a lone fight's in that table (the 2.4s clock, 2026-11-28),
 * the cave's +0.1 point.
 */
export const PACK_SIZE_WEIGHTS: Readonly<Record<number, number>> = { 2: 0.35, 3: 0.45, 4: 0.13, 5: 0.07 };

/**
 * By pack size, what each foe's ATB fill time (ms) is multiplied by. A pack
 * of n at the lone pace would land n blows in one foe's time while the hero's
 * gauge stays as it was; at x1.5 a pair lands 1.33 of them, at x2 three 1.5,
 * at x2.8 four 1.43 and at x3.3 five 1.52, so the pressure grows with the
 * pack but slower than its count. A foe's blow every 1.8s on average at two,
 * 1.6s at three, 1.68s at four and 1.58s at five, once all have struck.
 *
 * Four and five are slower than the sim alone asks (x2.5 and x3 gave it 1.6
 * and 1.67): in the game one action plays at a time, each ~1.1s (BattleScene
 * WINDUP_MS and on), and the hero's pick waits out the foe on the stage,
 * which four or five keep busy most of the time, so the hero acts less often
 * than its gauge allows and the foes more for each of its actions. With no
 * companion, a bot picking FIGHT 1s after each READY, foes that can't fall,
 * four and five foes acted 1.78 and 1.74 times a hero's action over 100s at
 * x2.5 and x3 (1.78 and 1.86 over 90s, critic); at x2.8 and x3.3, 1.59 and
 * 1.57, and 1.39 both over two 40s windows from the start, a fight's length,
 * where their staggered first blows still weigh (2026-11-27). With the WOLF
 * they act less again (BattleScene readyAside). sim:battle counts no stage
 * time, so it reads these as easier than they play. (That on the 3s clock;
 * on the 2.4s one, with the actions overlapped to ~0.83s on the stage, a
 * model of the scheduler has five with no companion at 1.66 against the
 * sim's 1.54 and beside the WOLF at 1.50, as before: 2026-11-28.)
 */
export const PACK_FILL_MULT: Readonly<Record<number, number>> = { 2: 1.5, 3: 2, 4: 2.8, 5: 3.3 };

/**
 * When a pack's leader (slot 0) first strikes, in ms of the battle clock: as
 * a lone foe does (atb.ts FOE_START and FOE_FILL_MS, 2.4s), however much
 * slower its pack's gauges fill (PACK_FILL_MULT). Started at FOE_START as a
 * lone foe's are, those slower gauges put (on the 3s clock then) a pair's
 * first blows at 4.5s and 5.6s
 * and a trio's at 6s, 7.5s and 9s: nothing struck the hero for the first 6s
 * of a fight against three, then three blows in 3s (in the game, with the
 * clock running through actions, the third's first came 10.7s in; QA,
 * 2026-11-27).
 */
export const PACK_FIRST_MS = FOE_FILL_MS * (1 - FOE_START);

/**
 * By pack size, how long after the foe before it each other one of a pack
 * first strikes (slot i at PACK_FIRST_MS + i x this): a pair at 2.4s and
 * 5.6s, a trio at 2.4s, 6s and 9.6s, four on to 13.2s and five to 16.8s, then
 * a blow as PACK_FILL_MULT says. Each is x0.8 of the gap first measured below
 * on the 3s clock, with the rest of the clock (atb.ts).
 *
 * The pack's aim: won as surely as a lone fight, and a foe felled costs the
 * hero at most 1.3x the HP lost to a lone fight's foe, or 1 point of max HP
 * more. Measured with sim:battle, WOLF+GEAR, at each field's
 * entry and boss levels in the gear of the last boss at or under the level
 * (sim-battle BOSSES): the cave Lv4/6, the forest Lv8/12, the snow Lv14/18,
 * the volcano Lv18/24. Reproduce one (the knobs to search: --pack-fill and
 * --pack-gap a value a size from 2, --pack-weights 2:W,3:W..):
 *   bun run sim:battle --region snow --level 14 --gear ironSword,ironShield --pack 1,2,3,4,5,mix --n 8000
 *
 * Brought in sooner, the extra early blows cost the hero more than the aim
 * allows, short as these fights are (2-3 of the hero's rounds a foe): a trio
 * at 3s, 6.5s and 10s lost the forest's Lv8 hero 1.39x and the snow's Lv14
 * one 1.55x, and the leader's 0.5 gauge start with a quarter gauge between
 * (a pair at 2.25s and 3.4s) 1.77x and 2.02x. A trio's 4s gap held only 0.1
 * point inside the aim at the snow's Lv14, and a pair's 4.5s put its second
 * foe's first blow on the leader's second. Four and five keep the trio's
 * 4.5s: the snow's Lv14 hero, where a foe costs the most against a lone
 * fight's, loses x1.32 (+0.8 point) at both, every other cell x0.95 to x1.17
 * but the cave's, where a lone fight costs 0.3% of max HP at the most and a
 * pack's foe 0.1 point more (8000 fights a cell, 2026-11-27, at x2.5 and x3;
 * at x2.8 and x3.3, PACK_FILL_MULT, x1.27 and x1.28 there, x1.12 and x1.15 at
 * the forest's Lv8, 4000 fights a cell). Five at 3.5s
 * lost the forest's Lv8 hero x1.49 (+2.0) and the snow's x1.70 (+1.9), four
 * at 4s the snow's x1.44 (+1.2), and five slower still (x3.5) at 4s the
 * snow's x1.44 (+1.2) (4000 fights a cell). The five there cost the hero 18%
 * of max HP with the WOLF and 43% alone, every fight won.
 * All that on the 3s clock with a 1s pick. On the 2.4s one (atb.ts) with
 * these gaps x0.8 and the sim's 0.3s pick, the worst are the forest's Lv12
 * pair at x1.27 (+0.5 point) and the snow's Lv14 pair at x1.24, the rest
 * x0.73 to x1.19 but the cave's, +0.2 point at the most, every fight won
 * (8000 fights a cell, 2026-11-28).
 */
export const PACK_GAP_MS: Readonly<Record<number, number>> = { 2: 3200, 3: 3600, 4: 3600, 5: 3600 };

/**
 * A pack of `n`'s gauges at the fight's start (atb.ts createAtb's `start`,
 * slot 0's share, and `stagger`, each next slot's share below it): its first
 * blows at PACK_FIRST_MS and PACK_GAP_MS apart, its gauges filling in
 * FOE_FILL_MS x PACK_FILL_MULT[n]. `knobs` stand in for those (sim:battle's
 * --pack-fill, --pack-first, --pack-gap). A lone foe's (n under 2) are
 * FOE_START and none.
 */
export function packGauges(n: number, knobs: { fill?: number; firstMs?: number; gapMs?: number } = {}): { start: number; stagger: number } {
  if (n < 2) return { start: FOE_START, stagger: 0 };
  const fillMs = FOE_FILL_MS * (knobs.fill ?? PACK_FILL_MULT[n] ?? 1);
  return { start: 1 - (knobs.firstMs ?? PACK_FIRST_MS) / fillMs, stagger: (knobs.gapMs ?? PACK_GAP_MS[n] ?? 0) / fillMs };
}

/** The most a pack is, the leader counted: the ATB clock's foe slots (atb.ts FOE_ACTORS). */
export const PACK_MAX = 5;

/** The fields whose ordinary fights come as packs. */
export type PackRegion = "dungeon" | "forest" | "snow" | "volcano";

/**
 * Each field's ordinary meeting, in order: a species and the upper bound of
 * its share of one roll in [0, 1) (a roll under 0.35 is the cave's SLIME,
 * under 0.7 its GOBLIN, else its BAT). The scene picks the one met in the
 * grass from it (fieldFoe) and the pack its rest, so the two cannot drift
 * apart. The bounds are the scenes' old inline thresholds as they were and
 * are compared the same way (`roll < bound`), so the grass meets each
 * species exactly as often as before. A field's rare variant is not here:
 * its scene rolls it on top of a base species (the forest's SILVER WASP on a
 * WASP).
 */
export const FIELD_FOES = {
  dungeon: [
    ["slime", 0.35],
    ["goblin", 0.7],
    ["bat", 1],
  ],
  forest: [
    ["wasp", 0.35],
    ["spider", 0.7],
    ["orc", 1],
  ],
  snow: [
    ["frostMoth", 0.5],
    ["yeti", 1],
  ],
  volcano: [
    ["magmaSlime", 0.4],
    ["fireImp", 0.75],
    ["salamander", 1],
  ],
} as const satisfies Record<PackRegion, readonly (readonly [string, number])[]>;

/** A species on `R`'s table. */
export type FieldFoe<R extends PackRegion> = (typeof FIELD_FOES)[R][number][0];

/** The species `region`'s table gives for one roll in [0, 1) (its last for a roll of 1 or more). */
export function fieldFoe<R extends PackRegion>(region: R, roll: number): FieldFoe<R> {
  const table = FIELD_FOES[region] as readonly (readonly [FieldFoe<R>, number])[];
  for (const [kind, bound] of table) if (roll < bound) return kind;
  return table[table.length - 1][0];
}

/**
 * How many a pack is, the leader counted: one draw over `weights` (sizes
 * weighted 0 or less never come), kept within 1..PACK_MAX. 1, a lone fight,
 * when no size weighs anything.
 */
export function packSize(rand: () => number = Math.random, weights: Readonly<Record<number, number>> = PACK_SIZE_WEIGHTS): number {
  const sizes = Object.entries(weights)
    .map(([n, w]) => [Math.min(PACK_MAX, Math.max(1, Math.floor(Number(n)))), w] as const)
    .filter(([, w]) => w > 0);
  if (sizes.length === 0) return 1;
  const total = sizes.reduce((sum, [, w]) => sum + w, 0);
  const roll = rand() * total;
  let upTo = 0;
  for (const [n, w] of sizes) {
    upTo += w;
    if (roll < upTo) return n;
  }
  // a roll the float sum came a hair short of: the last size that weighs anything
  return sizes[sizes.length - 1][0];
}

/** The one met in the field, as the scene hands it to the battle. */
export interface PackLead {
  /** the species met (the battle's `enemy`) */
  kind: string;
  /** the elite roll made for the meeting (sceneCommon meetFoe), null or absent for none */
  elite?: EliteKind | null;
  /** a seal's keeper or a nest's bout (KeeperBout) */
  keeper?: boolean;
}

/**
 * The rest of a pack led by `lead` in `region`'s open field: 0 to 4 species
 * keys from the field's table (FIELD_FOES), the leader not among them (the
 * same species may be). Empty, drawing nothing, for a lead that is fought
 * alone: a boss, a giant, a rare one, an elite, a keeper, or a species not in
 * ENEMIES. Draws the size first (packSize over `weights`), then one roll a foe.
 */
export function rollPack(
  region: PackRegion,
  lead: PackLead,
  rand: () => number = Math.random,
  weights: Readonly<Record<number, number>> = PACK_SIZE_WEIGHTS,
): string[] {
  const def = ENEMIES[lead.kind];
  if (!def || def.boss || def.giant || def.rare || lead.elite || lead.keeper) return [];
  const rest: string[] = [];
  for (let n = packSize(rand, weights); n > 1; n--) rest.push(fieldFoe(region, rand()));
  return rest;
}
