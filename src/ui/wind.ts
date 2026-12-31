import type Phaser from "phaser";

// The one wind of an outdoor field: its trees, its undergrowth, its leaves and
// its snow all read it, so they bow together and in turn. It blows leftward, the
// way the rain and the snowfall already slant (Ambient.ts): a light breath that
// comes and goes, and gusts, each a front that crosses the view from the right,
// so the trees bend one after another as it reaches them.

// how a gust stands behind its front, in px: up over RISE, held for a while
// (longer in rough weather), then dying away
const RISE = 190;
const HOLD: readonly [number, number] = [160, 620];
const FALL = 330;
// a front sets out this far right of the view, and is forgotten once the view
// is this far behind it
const LEAD = 80;
const GONE = 2600;

interface Gust {
  front: number;
  speed: number;
  strength: number;
  hold: number;
}

/** What a gust's front passed over since the last step: the world's x from `to` up to `from`. */
export interface Sweep {
  from: number;
  to: number;
  strength: number;
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

export class Wind {
  /** the fronts' passage in the last step, for what a gust shakes loose */
  readonly sweeps: Sweep[] = [];
  /** seconds the wind has blown, which the sway's own small motion runs on */
  clock = Math.random() * 60;
  private readonly gusts: Gust[] = [];
  private readonly mood: () => number;
  /** no wind at all: the player asked for less motion */
  readonly calm: boolean;
  private wait = 2.5;
  // the breath now, the same all over the field: worked out once a step, as
  // every leaf, tree and tuft asks for the wind where it stands
  private breath = 0;

  /** `mood`: how rough the weather is now, 0 (a calm day) to 1 (a storm); `calm`: no wind at all (reduced motion). */
  constructor(mood: () => number, calm = false) {
    this.mood = mood;
    this.calm = calm;
    this.breathe();
  }

  /** `dt` in seconds; the view's edges in the world. */
  step(dt: number, left: number, right: number): void {
    this.sweeps.length = 0;
    if (this.calm) return;
    this.clock += dt;
    this.breathe();
    for (const g of this.gusts) {
      const from = g.front;
      g.front -= g.speed * dt;
      this.sweeps.push({ from, to: g.front, strength: g.strength });
    }
    while (this.gusts.length && this.gusts[0].front < left - GONE) this.gusts.shift();
    this.wait -= dt;
    if (this.wait > 0) return;
    this.blow(right + LEAD);
  }

  private breathe(): void {
    this.breath = lerp(0.12, 0.42, this.mood()) * (1 + 0.5 * Math.sin(this.clock * 0.21) * Math.cos(this.clock * 0.13));
  }

  /** A gust from world x `from` on, now; the next a while after. */
  blow(from: number, strength?: number): void {
    const mood = this.mood();
    const roll = Math.random();
    this.gusts.push({
      front: from,
      speed: lerp(500, 780, mood),
      strength: strength ?? lerp(0.5, 0.85, mood) + 0.15 * roll,
      hold: lerp(HOLD[0], HOLD[1], mood),
    });
    this.wait = lerp(8, 2.6, mood) + lerp(7, 2.4, mood) * Math.random();
  }

  /** The gusts alone at world x, 0..1. */
  gustAt(x: number): number {
    let s = 0;
    for (const g of this.gusts) {
      const behind = x - g.front;
      if (behind <= 0) continue;
      const k = behind < RISE ? behind / RISE : 1;
      s = Math.max(s, g.strength * k * k * (3 - 2 * k) * (behind > RISE + g.hold ? Math.exp(-(behind - RISE - g.hold) / FALL) : 1));
    }
    return s;
  }

  /** The wind at world x, 0..1: the breath, slowly coming and going, and any gust over it. */
  at(x: number): number {
    return this.calm ? 0 : Math.min(1, Math.max(this.breath, this.gustAt(x)));
  }
}

const winds = new WeakMap<Phaser.Scene, Wind>();

/** Starts `scene`'s wind, gone with it (Ambient.ts, which knows the weather). */
export function raiseWind(scene: Phaser.Scene, mood: () => number): Wind {
  const wind = new Wind(mood, window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  winds.set(scene, wind);
  const step = (_time: number, delta: number): void => {
    const view = scene.cameras.main.worldView;
    // none before the camera has a view; a tab back from the background hands
    // over seconds at once
    if (view.width) wind.step(Math.min(delta, 100) / 1000, view.x, view.right);
  };
  scene.events.on("update", step);
  scene.events.once("shutdown", () => {
    scene.events.off("update", step);
    winds.delete(scene);
  });
  return wind;
}

/** The wind `scene` has, if it has one. */
export const windIn = (scene: Phaser.Scene): Wind | undefined => winds.get(scene);
