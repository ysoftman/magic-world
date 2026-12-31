import { dice } from "../fxPad";

// When the town's lights are lit and its hearths burn (townLights.ts,
// townBuildings.ts). No Phaser here, so a unit test can go round the clock.

/** A lamp of a building or a sign, by what gives the light. */
export type LampKind = "window" | "lantern" | "hearth" | "sign";

/** When a lamp is lit: from `on` till `off` (past 24: into the next morning), and again from `up` till daylight, in hours. */
export interface LampHours {
  on: number;
  off: number;
  up: number;
}
const MORNING = 6.4;
/** A lamp's own hours, by its place in the town's list. */
export function lampHours(kind: LampKind, index: number): LampHours {
  const [a, b, c] = [dice(index, 1), dice(index, 2), dice(index, 3)];
  // someone goes round with a taper: the lanterns first, within the half hour
  if (kind !== "window") return { on: 18 + a * 0.6, off: 24 + MORNING, up: 0 };
  return { on: 18.3 + a * 1.5, off: 22.7 + b * 2.4, up: 4.9 + c * 1.2 };
}
export function litAt(hour: number, { on, off, up }: LampHours): boolean {
  if (hour >= 12) return hour >= on && hour < off;
  return hour + 24 < off || (hour >= up && hour < MORNING);
}

/** How hard a hearth is burning at `hour`, 0..1: up for the three meals, banked at night. */
export function hearthAt(hour: number, winter: boolean): number {
  const meal = (at: number, wide: number): number => Math.max(0, 1 - Math.abs(hour - at) / wide);
  const banked = hour >= 22.5 || hour < 5 ? 0.12 : 0.35;
  return Math.min(1, Math.max(banked, meal(7, 1.8), meal(12, 1.6), meal(18.8, 2.6)) + (winter ? 0.35 : 0));
}
