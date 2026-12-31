import type { Cast } from "./sun";

// What a lamp does besides lighting the ground (ui/NightOverlay.ts): its flame
// wavers, and whoever walks by it throws a shadow away from it, which swings
// round as they pass. No Phaser, so it is tested as it is
// (tests/unit/lamplight).

/** A light on the map as it is now: `level` 0..1, reaching `radius` px. */
export interface Lamp {
  x: number;
  y: number;
  radius: number;
  level: number;
}

/**
 * A flame's waver at `ms`, -1..1: three slow swings that never fall into step,
 * so it is uneven without ever jumping. The fastest is under 3 a second.
 */
export function waver(ms: number, phase: number): number {
  const s = ms / 1000;
  return 0.5 * Math.sin(s * 4.1 + phase) + 0.3 * Math.sin(s * 9.7 + phase * 2.3) + 0.2 * Math.sin(s * 17.3 + phase * 3.1);
}

// A shadow by a lamp is thrown well outside its pool of light: a lantern on a
// wall lights 32px round it, and who walks by its door passes 90 from it.
const reachOf = (radius: number): number => Math.min(240, radius * 2 + 110);
// the most one is as dark as, a little under the sun's
const LAMP_ALPHA = 0.36;
// no lean at all within this of right under it, px
const UNDER = 34;

/**
 * The shadows of who stands at (`x`, `ground`) by every lamp there is and by
 * `sky`'s light: one shadow, each light's pull on it by its strength there. So
 * it never jumps from one lamp to the next, and between two alike it is short.
 * `share`: how much of a lamp's shadow the ground there can take.
 */
export function castBy(lamps: readonly Lamp[], x: number, ground: number, sky: Cast, share = 1): Cast {
  let [sum, lean, rise, most, lit] = [0, 0, 0, 0, 0];
  for (const lamp of lamps) {
    const [dx, dy] = [x - lamp.x, ground - lamp.y];
    const reach = reachOf(lamp.radius);
    if (Math.abs(dx) >= reach || Math.abs(dy) >= reach) continue;
    const d = Math.hypot(dx, dy);
    if (d >= reach) continue;
    const near = Math.min(1, (1 - d / reach) * 2);
    const light = lamp.level * near * near * (3 - 2 * near);
    const alpha = LAMP_ALPHA * share * light;
    // the further off, the lower the light comes in
    const long = 0.45 + 0.9 * (d / reach);
    sum += alpha;
    lean += (alpha * long * dx) / (d + UNDER);
    // down the screen is toward the viewer, the ground foreshortened
    rise -= (alpha * long * 0.7 * dy) / (d + UNDER);
    most = Math.max(most, alpha);
    lit = Math.max(lit, light);
  }
  // a lamp close by drowns what the moon throws
  const moon = sky.alpha * (1 - 0.9 * lit);
  sum += moon;
  lean += sky.lean * moon;
  rise += sky.rise * moon;
  most = Math.max(most, moon);
  return sum > 0 ? { lean: lean / sum, rise: rise / sum, alpha: most } : sky;
}
