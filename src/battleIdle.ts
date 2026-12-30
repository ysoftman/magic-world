// The fighters' idle motion between actions in a battle (BattleScene
// poseIdle): what the gauges filling look like on the stage. Pure numbers, no
// Phaser: BattleScene picks the pose for each fighter from its gauge
// (atb.ts atbShare) and its state, and wears it only while no tween of an
// action is on the fighter, easing from wherever the fighter is.
// Why (QA, 2026-11-28): with the actions overlapped, a lone foe's fight went
// "strike, answer at once, then 0.8-1.9s of nothing" round after round, the
// stage empty of actions 45-63% of the time with only the breathing (y) on
// it, the gauges filling in a window no one watched. Each pose here is x,
// lean and the scale's shape off the fighter's rest (the breathing and a
// boss's throb keep y and a throb of their own), and none of it touches the
// game: no gauge, no roll, no timing.
// What a fighter holds still is only x and the hero's weapon: a body held
// turned or out of its scale is resampled (pixelArt), its 2px cells by turns
// 1px and 3px and its straight edges stepped (the hero held at 3.8 degrees
// and 1.02 x 0.97 through a READY, 2026-11-28). A lean or a shape is worn
// only on the move (a rock, a re-grip, a breath, a tell or a crouch building
// with its gauge), as the actions' own leans are; the one held a moment is
// the foe's tell through its still beat (150-450ms, see foeTell).

/**
 * A pose off a fighter's rest: `dx` along the ground (px, + right), `angle`
 * its lean (degrees, + clockwise), `sx`/`sy` its scale's shape (1 as made),
 * and `tool` the hero's weapon's angle (degrees, the overlay's own).
 */
export interface IdlePose {
  dx: number;
  angle: number;
  sx: number;
  sy: number;
  tool: number;
}

export const REST_POSE: IdlePose = { dx: 0, angle: 0, sx: 1, sy: 1, tool: 0 };

// The foe's tell: past TELL_FROM of its gauge it leans in and takes half a
// step at the hero (a foe faces left: - is toward the hero, as BattleScene's
// FOE_LEAN_FWD), all of it by the time the gauge is full, and while it waits
// full in the queue for the stage it rocks on its front foot. Never back:
// the PARRY's cue is the foe drawing back (14 degrees and 40px the other
// way, BattleScene PARRY_BACK_PX), so the tell leans the opposite way and its
// rock stays forward of upright (-4 +- 2, eased to about +-1.4: see
// IDLE_EASE_MS). Half the dash's lean (FOE_LEAN_FWD -8) and two of its 4px
// cells: smaller than the cue in every way, a sign of what comes, not the
// signal to press on. 78%: the last ~0.5s of a lone foe's 2.4s fill (atb.ts
// FOE_FILL_MS), ~0.8s of a pack's slower one; from 50% a foe stood leant
// most of the time and the lean said nothing. The step makes up for the
// lean's turn about the middle carrying the feet 4px back.
export const TELL_FROM = 0.78;
export const TELL_LEAN = -4;
export const TELL_STEP_PX = -8;
export const TELL_ROCK = 2;
export const TELL_ROCK_MS = 420;

// The hero's stance: set at its READY (the menu up for a pick, or a pick
// waiting for the stage), a step in at the foes (HERO_STEP_PX, three of its
// 2px cells) and the blade lifted HERO_TOOL toward its raise (WEAPON_UP -80),
// both held as long as the READY waits: the body upright and at its scale
// (see above). A pick queued while the gauge fills (BattleScene reserve)
// builds it with the gauge from RESERVE_FROM, the hero getting set as its
// turn comes; with none, the last part of the gauge (ANTIC_FROM) brings ANTIC
// of it, a stir before the READY.
export const HERO_STEP_PX = 6;
export const HERO_TOOL = -14;
export const RESERVE_FROM = 0.3;
export const ANTIC_FROM = 0.7;
export const ANTIC = 0.5;

// ...and while the READY waits on the player, a re-grip every REGRIP_MS: the
// body leant in REGRIP_LEAN (LEAN_FWD 8's three eighths) and the blade lifted
// REGRIP_TOOL more, and back, in REGRIP_FLICK_MS, the first REGRIP_FIRST_MS
// after the READY (not on top of the step settling). A choice takes ~1s and
// a long one many: with the stance alone, the hero was one more still
// picture after its first 0.2s.
export const REGRIP_MS = 1800;
export const REGRIP_FIRST_MS = 700;
export const REGRIP_FLICK_MS = 300;
export const REGRIP_TOOL = -12;
export const REGRIP_LEAN = 3;

// The companion's crouch: from PET_FROM of its gauge its head dips (it faces
// right: + is head down), ready to spring, the lean building with the gauge
// (~0.6-0.9s of a 2.4s fill and its spread, atb.ts COMPANION_JITTER: from
// 55% it crept for over a second), and it rocks while it waits full in the
// queue as the foe does. Not squashed: held a second out of its scale, its
// 1x art's 2px cells went 1px by turns (see above; COMPANION_SCALE's note).
// Its own dash (x only) carries the lean through the bite, a pounce, and it
// straightens once home.
export const PET_FROM = 0.75;
export const PET_LEAN = 5;
export const PET_ROCK = 1.5;
export const PET_ROCK_MS = 360;

// A breath out after a fighter's own action, once it is home (its walk home,
// a tail, played out): the body sinks a little and fills back out over
// EXHALE_MS, if it is free within EXHALE_WAIT_MS of the action's end (a blow
// landing on it meanwhile takes it). It opens the wait that followed every
// exchange: the 600ms and over stretches were half the gaps between hits.
export const EXHALE_MS = 520;
export const EXHALE_WAIT_MS = 900;
export const EXHALE_SHAPE: readonly [number, number] = [1.02, 0.965];

// How quickly a fighter follows its pose: each frame closes this much of the
// gap, as 1 - exp(-dt / IDLE_EASE_MS). 70ms: a release from the full tell in
// about 0.2s, and a rock (TELL_ROCK_MS) kept to two thirds of its swing; the
// gauge's own pace moves the pose slower than that anyway.
export const IDLE_EASE_MS = 70;

// A fighter further off its rest than this is in someone else's hands (a run
// off the screen, a catch's arc, a fall) and is left alone, whatever no tween
// is on it now: an idle pose is never more than ~8px, ~7 degrees, ~4%.
const RANGE_PX = 16;
const RANGE_DEG = 12;
const RANGE_SCALE = 0.12;
const RANGE_TOOL = 40;

const smooth = (x: number): number => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

// a share of the way past `from` to a full gauge, eased in and out
const past = (share: number, from: number): number => smooth((share - from) / (1 - from));

/** the foe's tell at its gauge's `share`, `queued` full for the stage, at scene time `now` (ms) */
export function foeTell(share: number, queued: boolean, now: number): IdlePose {
  const t = queued ? 1 : past(share, TELL_FROM);
  if (t <= 0) return REST_POSE;
  const rock = queued ? TELL_ROCK * Math.sin((now / TELL_ROCK_MS) * 2 * Math.PI) : 0;
  return { dx: TELL_STEP_PX * t, angle: TELL_LEAN * t + rock, sx: 1, sy: 1, tool: 0 };
}

/**
 * The hero's stance: `ready` (its READY's menu up, or its pick waiting for
 * the stage) since `readyMs` ago, else built by its gauge's `share` (sooner
 * with a pick `reserved`).
 */
export function heroStance(share: number, ready: boolean, reserved: boolean, readyMs: number): IdlePose {
  const t = ready ? 1 : reserved ? past(share, RESERVE_FROM) : ANTIC * past(share, ANTIC_FROM);
  if (t <= 0) return REST_POSE;
  const flick = ready ? regrip(readyMs) : 0;
  return { dx: HERO_STEP_PX * t, angle: REGRIP_LEAN * flick, sx: 1, sy: 1, tool: HERO_TOOL * t + REGRIP_TOOL * flick };
}

/** the re-grip's weight (0..1) `ms` into the READY: 0 but for REGRIP_FLICK_MS each REGRIP_MS */
export function regrip(ms: number): number {
  if (ms < REGRIP_FIRST_MS) return 0;
  const p = (ms - REGRIP_FIRST_MS) % REGRIP_MS;
  return p < REGRIP_FLICK_MS ? Math.sin((p / REGRIP_FLICK_MS) * Math.PI) : 0;
}

/** the companion's crouch at its gauge's `share`, `queued` full for the stage, at scene time `now` (ms) */
export function petCrouch(share: number, queued: boolean, now: number): IdlePose {
  const t = queued ? 1 : past(share, PET_FROM);
  if (t <= 0) return REST_POSE;
  const rock = queued ? PET_ROCK * Math.sin((now / PET_ROCK_MS) * 2 * Math.PI) : 0;
  return { dx: 0, angle: PET_LEAN * t + rock, sx: 1, sy: 1, tool: 0 };
}

// Come to rest from a beat (a flinch, its way home), the hero keeps that one's
// last cell HERO_REST_WAIT_MS before its breath takes over: its own action may
// start the frame after. With its pick on the way it keeps it for that one's
// crouch, up to HERO_KEPT_MS, as a foe's hurt is kept for its cue (BattleScene
// flashKept): the breath showed for a frame or two between (QA, 2026-12-30:
// about once in four minutes of FIGHTs queued ahead). HERO_SOON_MS: a gauge
// this near full is a moment off, and more is time for a cell of the breath. A
// pick made at READY comes unannounced, and may still cut a breath that short.
export const HERO_REST_WAIT_MS = 40;
export const HERO_KEPT_MS = 200;
export const HERO_SOON_MS = 100;

/** The hero's own next action, as it stands there (BattleScene syncHero). */
export interface HeroNext {
  /** its pick taken off the queue and not begun yet, its leftovers hurried */
  taken: boolean;
  /** its pick waiting for the stage */
  queued: boolean;
  /** ms till its gauge is full, with a pick reserved for that; null with none */
  readyIn: number | null;
}

/** Whether the hero keeps the cell it wears, `rested` ms after its last beat (null once it breathes), over its breath's. */
export function heroKeeps(rested: number | null, { taken, queued, readyIn }: HeroNext): boolean {
  const soon = readyIn !== null && readyIn <= HERO_SOON_MS;
  if (rested === null) return taken || (soon && readyIn > 0);
  return rested < (taken || queued || soon ? HERO_KEPT_MS : HERO_REST_WAIT_MS);
}

/** `pose` breathing out, `p` (0..1) of the way through EXHALE_MS */
export function exhaled(pose: IdlePose, p: number): IdlePose {
  if (p <= 0 || p >= 1) return pose;
  const w = Math.sin(p * Math.PI);
  return { ...pose, sx: pose.sx * (1 + (EXHALE_SHAPE[0] - 1) * w), sy: pose.sy * (1 + (EXHALE_SHAPE[1] - 1) * w) };
}

/** `from` moved `k` (0..1) of the way to `to`, every part of it */
export function easePose(from: IdlePose, to: IdlePose, k: number): IdlePose {
  const step = (a: number, b: number): number => a + (b - a) * k;
  return {
    dx: step(from.dx, to.dx),
    angle: step(from.angle, to.angle),
    sx: step(from.sx, to.sx),
    sy: step(from.sy, to.sy),
    tool: step(from.tool, to.tool),
  };
}

/** the two poses within a hair of each other (a 20th of a pixel, a degree, a scale's percent) */
export function samePose(a: IdlePose, b: IdlePose): boolean {
  return (
    Math.abs(a.dx - b.dx) < 0.05 &&
    Math.abs(a.angle - b.angle) < 0.05 &&
    Math.abs(a.sx - b.sx) < 0.0005 &&
    Math.abs(a.sy - b.sy) < 0.0005 &&
    Math.abs(a.tool - b.tool) < 0.05
  );
}

/** a pose an idle pose could have left (RANGE_*): further off, the fighter is someone else's */
export function idleReach(p: IdlePose): boolean {
  return (
    Math.abs(p.dx) <= RANGE_PX &&
    Math.abs(p.angle) <= RANGE_DEG &&
    Math.abs(p.sx - 1) <= RANGE_SCALE &&
    Math.abs(p.sy - 1) <= RANGE_SCALE &&
    Math.abs(p.tool) <= RANGE_TOOL
  );
}
