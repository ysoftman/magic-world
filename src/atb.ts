// ATB (Active Time Battle) clock: the hero, the companion and one to five
// foes each fill a gauge 0→1 over time, and a full gauge acts. Pure logic, no
// Phaser: BattleScene advances it every frame, its actions playing out or
// not, draws atbShare, and spends a gauge as its owner's action starts, so it
// fills again while that plays out (a fill time is the time between one
// action's start and the next's, as sim-battle counts it).

/** the foe gauges, pack slots 0 to 4: a one-foe fight uses only "foe" */
export const FOE_ACTORS = ["foe", "foe1", "foe2", "foe3", "foe4"] as const;

/** who has an ATB gauge */
export type AtbActor = "hero" | "companion" | (typeof FOE_ACTORS)[number];

// Fill times, 0→1 at the battle clock's pace. The hero's 2.15s plus its pick
// comes close to the foe's 2.4s, so the turn-based game's one hero action per
// foe action roughly holds: a pick queued while the gauge fills goes the
// moment it is full (BattleScene choose), so the pick is ~0.3s on average
// (sim-battle's --think 300, spread 300). The companion acted once a round
// like the foe, so it fills like the foe. BATTLE SPEED does not touch them:
// it hurries the animations, not the pace of play.
// They were 2s, 3s and 3s with a 1s pick in mind; queued picks took that to
// ~0.3s and made every boss easier (at --think 300, --nobrace beside the
// WOLF 70/69/51/55/34% -> 80/85/78/86/80%, KING to DRAKE). x0.8 with the hero
// held at the foe's less 250ms keeps the old tables within a few points
// (battleRules BOSS_TELLS note) and fills a fifth sooner. Faster runs into
// the stage, one action at a time, ~0.83s each with its rest (BattleScene
// ACTION_REST_MS): beside the WOLF a round is three of them, 2.6s where these
// ask 2.45s, and x0.7 would still be 2.6s, its packs' foes waiting 1.7s in
// the queue (a one-off model of runBattle, 2026-11-28).
export const HERO_FILL_MS = 2150;
/** the hero's fill time at SPD `spd` (attributes.ts): spd% faster than HERO_FILL_MS, never slower */
export const heroFillMs = (spd = 0): number => HERO_FILL_MS / (1 + Math.max(0, Number.isFinite(spd) ? spd : 0) / 100);
export const COMPANION_FILL_MS = 2400;
export const FOE_FILL_MS = 2400;
// a boss or giant foe's fill time multiplier: over 1 slows its gauge, under 1
// hurries it. 1 until the balance pass shows bosses need either.
export const BOSS_FILL_MULT = 1;
// Gauges at a fight's start. The hero acts after 1.08s, the companion after
// 1.8s and a lone foe after 2.4s: the turn-based round's order, hero,
// companion, foe, and the hero never waits long on a fight's first frame. A
// pack's foes start where pack.ts packGauges puts them instead.
export const HERO_START = 0.5;
export const COMPANION_START = 0.25;
export const FOE_START = 0;
// one advance never moves more than this: a tab back from the background
// hands its first frame seconds of delta, and uncapped every gauge would
// fill at once
export const MAX_STEP_MS = 100;
// a gauge this close to full (in ms of clock time) counts as full: float
// noise from summing frame steps, so a hero spent on time still ties the foe
const FILL_EPSILON_MS = 1e-6;

// the order gauges filling at the same moment act in
const ACTORS: readonly AtbActor[] = ["hero", "companion", ...FOE_ACTORS];

/**
 * every actor's gauge and the ms it takes to fill (Infinity: never fills, an
 * absent companion, an unused pack slot or a dropped foe). A gauge runs 0..1,
 * below 0 for a pack foe's staggered start; read it for drawing via atbShare.
 */
export interface AtbClock {
  fill: Record<AtbActor, number>;
  ms: Record<AtbActor, number>;
}

/**
 * The gauge of pack slot `slot`: 0 "foe" (the leader), 1 "foe1" .. 4 "foe4".
 * Throws a RangeError for any other slot: two foes sharing a gauge would act
 * as one.
 */
export function foeActor(slot: number): AtbActor {
  const actor = FOE_ACTORS[slot];
  if (actor === undefined) throw new RangeError(`no ATB gauge for foe slot ${slot}`);
  return actor;
}

/**
 * A fight's clock with each gauge at its START share; an absent companion's
 * never fills.
 * - `boss`: every foe's fill time takes BOSS_FILL_MULT.
 * - `foes`: how many foe gauges fill, 1..5 (FOE_ACTORS; default 1, floored and
 *   clamped to that range); the unused pack slots never fill.
 * - `foeMult`: every foe's fill time multiplier (default 1; a non-finite one
 *   or one not over 0 is taken as 1: a 0ms gauge would fill on every step).
 * - `start`: pack slot 0's start share (default FOE_START; a non-finite one,
 *   or one of 1 or more, is taken as FOE_START: a gauge started at 1 or over
 *   is never seen to fill and never acts), so a pack's slower gauges still
 *   strike early (pack.ts packGauges).
 * - `stagger`: pack slot i starts at start - i * stagger (default 0; a
 *   non-finite or negative one is taken as 0, for the same reason), so a
 *   pack's foes do not all strike at once.
 * - `spd`: the hero's SPD (attributes.ts, default 0), its gauge filling in
 *   heroFillMs(spd); its start share stays HERO_START.
 */
export function createAtb(opts: {
  companion: boolean;
  spd?: number;
  boss?: boolean;
  foes?: number;
  foeMult?: number;
  start?: number;
  stagger?: number;
}): AtbClock {
  const asked = Math.floor(opts.foes ?? 1);
  const foes = asked >= 1 ? Math.min(asked, FOE_ACTORS.length) : 1;
  const foeMult = opts.foeMult !== undefined && Number.isFinite(opts.foeMult) && opts.foeMult > 0 ? opts.foeMult : 1;
  const start = opts.start !== undefined && Number.isFinite(opts.start) && opts.start < 1 ? opts.start : FOE_START;
  const stagger = opts.stagger !== undefined && Number.isFinite(opts.stagger) ? Math.max(0, opts.stagger) : 0;
  const foeMs = FOE_FILL_MS * (opts.boss ? BOSS_FILL_MULT : 1) * foeMult;
  const clock: AtbClock = {
    fill: { hero: HERO_START, companion: opts.companion ? COMPANION_START : 0, foe: 0, foe1: 0, foe2: 0, foe3: 0, foe4: 0 },
    ms: {
      hero: heroFillMs(opts.spd),
      companion: opts.companion ? COMPANION_FILL_MS : Infinity,
      foe: Infinity,
      foe1: Infinity,
      foe2: Infinity,
      foe3: Infinity,
      foe4: Infinity,
    },
  };
  for (let i = 0; i < foes; i++) {
    clock.fill[FOE_ACTORS[i]] = start - i * stagger;
    clock.ms[FOE_ACTORS[i]] = foeMs;
  }
  return clock;
}

/**
 * Advances every gauge not already full by dtMs (clamped to MAX_STEP_MS; a
 * negative or NaN dtMs moves nothing). Returns the actors whose gauge reached
 * 1 in this step, earliest-filled first (by overshoot), ties hero, companion,
 * foe, foe1 .. foe4. Full gauges stay at 1 until spent. An absent companion, an
 * unused pack slot and a dropped foe never fill.
 */
export function advanceAtb(clock: AtbClock, dtMs: number): AtbActor[] {
  const dt = dtMs > 0 ? Math.min(dtMs, MAX_STEP_MS) : 0;
  const filled: { actor: AtbActor; at: number }[] = [];
  for (const actor of ACTORS) {
    if (clock.fill[actor] >= 1) continue;
    // ms into this step the gauge reaches 1
    const at = (1 - clock.fill[actor]) * clock.ms[actor];
    if (at <= dt + FILL_EPSILON_MS) {
      clock.fill[actor] = 1;
      filled.push({ actor, at });
    } else {
      clock.fill[actor] += dt / clock.ms[actor];
    }
  }
  // stable sort: actors filling within FILL_EPSILON_MS keep ACTORS order
  filled.sort((a, b) => (Math.abs(a.at - b.at) <= FILL_EPSILON_MS ? 0 : a.at - b.at));
  return filled.map((f) => f.actor);
}

/** the actor's action starts: its gauge back to 0 */
export function spendAtb(clock: AtbClock, actor: AtbActor): void {
  clock.fill[actor] = 0;
}

/**
 * The actor is out of the fight (a foe felled or fled): its gauge empties and
 * never fills again, even if it was full and waiting to act. Taking it out of
 * a queue of full gauges is the caller's.
 */
export function dropAtb(clock: AtbClock, actor: AtbActor): void {
  clock.fill[actor] = 0;
  clock.ms[actor] = Infinity;
}

/** the actor's gauge for drawing, clamped to 0..1 (a staggered start sits below 0) */
export function atbShare(clock: AtbClock, actor: AtbActor): number {
  return Math.min(1, Math.max(0, clock.fill[actor]));
}
