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
// Per-action jitter: as an actor's action starts (spendAtb) its next fill
// takes its base time x (1 + u), u drawn evenly from -J to +J, so its mean,
// what the exchange of blows rides on, stays the base. The first fill is the
// base's, so a fight's opening order and a pack's staggered first blows
// (pack.ts packGauges) stay as set. Why: with the hero's 2.15s + pick about
// the foe's 2.4s and one stage, each foe blow fell in right behind the
// hero's and the two locked, hero, foe, hero, foe (WOLF, hero, foe beside
// the WOLF), every round (atb-qa, 2026-11-28). The stage takes up a small
// jitter, a foe due early waiting behind the hero's action, so it takes
// this much. A one-off model of runBattle (~0.83s turns, a 0-0.6s pick)
// had the strict round (every other fighter once between two hero moves) at
// 1.00 alone and 0.99-1.00 beside the WOLF up to 0.25; at 0.5, 0.87 alone (a
// foe twice in 8% of rounds, the hero twice in 5%) and 0.82 beside the WOLF,
// its WOLF, hero, foe order last round's in half the rounds, not all. The
// hero's jitter does it with less (0.2 with the foes' 0.35: 0.93 and 0.88),
// but see HERO_JITTER. An announced blow is kept off the jitter
// (announceAtb): at 0.5 a foe's wind-up and its strike came with no hero
// move between in 7% of announced blows alone and 3% beside the WOLF, the
// strike unanswerable (a breath can't be parried either); kept to its base,
// none, the strict round still 0.90 alone and 0.83 beside the WOLF (a fifth
// of the foe's turns announced). sim-battle has no stage, so its order
// drifts with no jitter at all and it runs at its own 0.15 (its SIM_JITTER
// note). Its boss rows, the
// bands' cells (8000 fights), at 0.15 match those with no jitter within 2
// points: beside the WOLF --nobrace 70/68/48/51/37%, the default
// 97/99/79/99/84% (alone 71/60/54/79/53%), the answering hero 100% (alone
// 99/95/99/96/94%), KING to DRAKE; run at 0.5 the default alone is
// 68/61/50/75/52%, harder than the game plays (2026-11-28).
export const FOE_JITTER = 0.5;
export const COMPANION_JITTER = 0.5;
// The hero's bar is the one the player reads and queues a pick against: it
// fills at its own steady pace.
export const HERO_JITTER = 0;
// the most a jitter is taken as: at 1 a fill could take no time at all
const MAX_JITTER = 0.9;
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
 * every actor's gauge, the ms this fill takes (`ms`), its mean (`base`;
 * Infinity in both: never fills, an absent companion, an unused pack slot or
 * a dropped foe), its per-action jitter (`jitter`, J above) and whether this
 * fill's action is announced (`announced`, announceAtb). A gauge runs 0..1,
 * below 0 for a pack foe's staggered start; read it for drawing via
 * atbShare.
 */
export interface AtbClock {
  fill: Record<AtbActor, number>;
  ms: Record<AtbActor, number>;
  base: Record<AtbActor, number>;
  jitter: Record<AtbActor, number>;
  announced: Record<AtbActor, boolean>;
}

// a jitter as taken: a finite one cut to 0..MAX_JITTER, anything else `fallback`
const jitterOf = (j: number | undefined, fallback: number): number =>
  j !== undefined && Number.isFinite(j) ? Math.min(MAX_JITTER, Math.max(0, j)) : fallback;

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
 * - `jitter`: each side's per-action jitter, the hero's, the companion's and
 *   every foe's (default HERO_JITTER, COMPANION_JITTER, FOE_JITTER; cut to
 *   0..0.9, a non-finite one taken as the default).
 */
export function createAtb(opts: {
  companion: boolean;
  spd?: number;
  boss?: boolean;
  foes?: number;
  foeMult?: number;
  start?: number;
  stagger?: number;
  jitter?: { hero?: number; companion?: number; foe?: number };
}): AtbClock {
  const asked = Math.floor(opts.foes ?? 1);
  const foes = asked >= 1 ? Math.min(asked, FOE_ACTORS.length) : 1;
  const foeMult = opts.foeMult !== undefined && Number.isFinite(opts.foeMult) && opts.foeMult > 0 ? opts.foeMult : 1;
  const start = opts.start !== undefined && Number.isFinite(opts.start) && opts.start < 1 ? opts.start : FOE_START;
  const stagger = opts.stagger !== undefined && Number.isFinite(opts.stagger) ? Math.max(0, opts.stagger) : 0;
  const foeMs = FOE_FILL_MS * (opts.boss ? BOSS_FILL_MULT : 1) * foeMult;
  const fill: Record<AtbActor, number> = {
    hero: HERO_START,
    companion: opts.companion ? COMPANION_START : 0,
    foe: 0,
    foe1: 0,
    foe2: 0,
    foe3: 0,
    foe4: 0,
  };
  const ms: Record<AtbActor, number> = {
    hero: heroFillMs(opts.spd),
    companion: opts.companion ? COMPANION_FILL_MS : Infinity,
    foe: Infinity,
    foe1: Infinity,
    foe2: Infinity,
    foe3: Infinity,
    foe4: Infinity,
  };
  for (let i = 0; i < foes; i++) {
    fill[FOE_ACTORS[i]] = start - i * stagger;
    ms[FOE_ACTORS[i]] = foeMs;
  }
  const foeJitter = jitterOf(opts.jitter?.foe, FOE_JITTER);
  const jitter: Record<AtbActor, number> = {
    hero: jitterOf(opts.jitter?.hero, HERO_JITTER),
    companion: jitterOf(opts.jitter?.companion, COMPANION_JITTER),
    foe: foeJitter,
    foe1: foeJitter,
    foe2: foeJitter,
    foe3: foeJitter,
    foe4: foeJitter,
  };
  const announced: Record<AtbActor, boolean> = {
    hero: false,
    companion: false,
    foe: false,
    foe1: false,
    foe2: false,
    foe3: false,
    foe4: false,
  };
  return { fill, ms, base: { ...ms }, jitter, announced };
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

/**
 * The actor's action starts: its gauge back to 0, and its next fill time
 * drawn, its base x (1 + u) for u even in its -jitter..+jitter (`rand`, 0..1,
 * Math.random by default).
 */
export function spendAtb(clock: AtbClock, actor: AtbActor, rand: () => number = Math.random): void {
  clock.fill[actor] = 0;
  clock.announced[actor] = false;
  const j = clock.jitter[actor];
  clock.ms[actor] = j > 0 ? clock.base[actor] * (1 + j * (2 * rand() - 1)) : clock.base[actor];
}

/**
 * The actor's next action is announced (a wind-up's CHG, a `>MOVE`, a boss's
 * blast at its mark): this fill takes its base time from the spend, as if
 * its jitter had drawn u = 0. Never shorter, so the hero gets its turn to
 * answer before the blow; never longer either, so the jitter's mean stays
 * the base (raised only, max(drawn, base), the bosses' announced blows came
 * later on average and every boss got easier, unanswered ones most: sim
 * --nobrace beside the WOLF at 0.5, DRAKE 37 -> 50%). The share filled stays,
 * so the bar never jumps: the rest runs faster or slower to end at the base
 * (the share taken as filled at this fill's pace since the spend; once a
 * fill, so a second call does nothing). One already past its base is left
 * to run. False, and nothing done, for a gauge already full: it waits to act
 * (queued).
 */
export function announceAtb(clock: AtbClock, actor: AtbActor): boolean {
  const fill = clock.fill[actor];
  if (fill >= 1) return false;
  if (clock.announced[actor]) return true;
  clock.announced[actor] = true;
  const base = clock.base[actor];
  const ms = clock.ms[actor];
  if (!Number.isFinite(base) || ms === base) return true;
  const done = Math.max(0, fill);
  const left = base - done * ms;
  if (left > 0) clock.ms[actor] = left / (1 - done);
  return true;
}

/**
 * The actor is out of the fight (a foe felled or fled): its gauge empties and
 * never fills again, even if it was full and waiting to act. Taking it out of
 * a queue of full gauges is the caller's.
 */
export function dropAtb(clock: AtbClock, actor: AtbActor): void {
  clock.fill[actor] = 0;
  clock.ms[actor] = Infinity;
  clock.base[actor] = Infinity;
}

/** the actor's gauge for drawing, clamped to 0..1 (a staggered start sits below 0) */
export function atbShare(clock: AtbClock, actor: AtbActor): number {
  return Math.min(1, Math.max(0, clock.fill[actor]));
}
