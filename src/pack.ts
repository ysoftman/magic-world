// PACK: an ordinary fight met in the open of the cave, the forest, the snow
// field or the volcano (the grass's roll, a roamer touched) brings one or two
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
import type { EliteKind } from "./elite";
import { ENEMIES } from "./monsters";

/**
 * How many a pack is, the leader counted, by weight (they need not sum to 1).
 * Initial values, to be tuned with sim:battle against the pack's aim: won as
 * surely as a lone fight, at most 1.3x the HP lost per foe felled. 2.4 foes a
 * fight on average, the pair the rule and the three the spike, so a field's
 * hour is not every fight its hardest.
 */
export const PACK_SIZE_WEIGHTS: Readonly<Record<number, number>> = { 2: 0.6, 3: 0.4 };

/**
 * By pack size, what each foe's ATB fill time (ms) is multiplied by. Initial
 * values, to be tuned with sim:battle as PACK_SIZE_WEIGHTS is. A pack of n at
 * the lone pace would land n blows in one foe's time while the hero's gauge
 * stays as it was; at x1.5 a pair lands 1.33 of them and at x2 three land 1.5,
 * so the pressure grows with the pack but slower than its count.
 */
export const PACK_FILL_MULT: Readonly<Record<number, number>> = { 2: 1.5, 3: 2 };

/**
 * How far behind, in gauges, the i-th foe of a pack (from 0) starts its ATB
 * (atb.ts createAtb's `stagger`: FOE_START - i x this). An initial value, to
 * be checked with sim:battle. Without it a pack's first blows land on one
 * frame as one triple hit; a quarter gauge apart they come and read one by
 * one.
 */
export const PACK_STAGGER = 0.25;

/** The most a pack is, the leader counted: the ATB clock's foe slots (atb.ts FOE_ACTORS). */
export const PACK_MAX = 3;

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
 * The rest of a pack led by `lead` in `region`'s open field: 0 to 2 species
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
