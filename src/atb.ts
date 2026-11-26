// ATB (Active Time Battle) clock: the hero, the companion and the foe each
// fill a gauge 0→1 over time, and a full gauge acts. Pure logic, no Phaser:
// BattleScene advances it every frame, draws atbShare, and spends a gauge
// once its owner's action is done.

/** who has an ATB gauge */
export type AtbActor = "hero" | "companion" | "foe";

// Fill times, 0→1 at the battle clock's pace. The hero's 2s plus about 1s
// picking from the menu comes close to the foe's 3s, so the turn-based game's
// one hero action per foe action roughly holds. The companion acted once a
// round like the foe, so it fills like the foe. BATTLE SPEED does not touch
// them: it hurries the animations, not the pace of play.
export const HERO_FILL_MS = 2000;
export const COMPANION_FILL_MS = 3000;
export const FOE_FILL_MS = 3000;
// a boss or giant foe's fill time multiplier: over 1 slows its gauge, under 1
// hurries it. 1 until the balance pass shows bosses need either.
export const BOSS_FILL_MULT = 1;
// Gauges at a fight's start. The hero acts after 1s, the companion after
// 2.25s and the foe after 3s: the turn-based round's order, hero, companion,
// foe, and the hero never waits long on a fight's first frame.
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

const ACTORS: readonly AtbActor[] = ["hero", "companion", "foe"];

/** every actor's gauge (0..1) and the ms it takes to fill (Infinity: never fills) */
export interface AtbClock {
  fill: Record<AtbActor, number>;
  ms: Record<AtbActor, number>;
}

/** a fight's clock with each gauge at its START share; an absent companion's never fills */
export function createAtb(opts: { companion: boolean; boss?: boolean }): AtbClock {
  return {
    fill: { hero: HERO_START, companion: opts.companion ? COMPANION_START : 0, foe: FOE_START },
    ms: {
      hero: HERO_FILL_MS,
      companion: opts.companion ? COMPANION_FILL_MS : Infinity,
      foe: FOE_FILL_MS * (opts.boss ? BOSS_FILL_MULT : 1),
    },
  };
}

/**
 * Advances every gauge not already full by dtMs (clamped to MAX_STEP_MS; a
 * negative or NaN dtMs moves nothing). Returns the actors whose gauge reached
 * 1 in this step, earliest-filled first (by overshoot), ties hero, companion,
 * foe. Full gauges stay at 1 until spent. An absent companion never fills.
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

/** the actor has acted: its gauge back to 0 */
export function spendAtb(clock: AtbClock, actor: AtbActor): void {
  clock.fill[actor] = 0;
}

/** the actor's gauge, 0..1, for drawing */
export function atbShare(clock: AtbClock, actor: AtbActor): number {
  return clock.fill[actor];
}
