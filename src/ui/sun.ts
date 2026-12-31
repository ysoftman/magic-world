import type { Region, Weather } from "../weather";

// Where the light comes from on a map, by the hour: what the ground shadows
// (ui/shadeFx.ts) are cast by. No Phaser, so it is tested as it is
// (tests/unit/sun).
//
// The sun comes up on the left and goes over to the right, in front of the
// map, so a shadow lies behind what casts it, up the screen, and swings from
// the right in the morning to the left in the evening. It is overhead at
// 14:30, not noon: every picture is lit from the top left (AGENTS.md), so for
// most of the day the shadow falls on the side the picture has its own shade.

/** What a thing's shadow is: a point `h` px up it falls `lean * h` px to the right and `rise * h` px up the screen, at `alpha`. */
export interface Cast {
  lean: number;
  rise: number;
  alpha: number;
}

type Stop = readonly [hour: number, lean: number, rise: number, alpha: number];
// Long and faint at both ends of the day, short and dark over noon. By night
// the moon's, on a clear one: a short one to the right, half as dark, gone
// across dusk and dawn while the one light hands over to the other.
const DAY: readonly Stop[] = [
  [5.6, 1.35, 0.26, 0],
  [6.6, 1.2, 0.28, 0.24],
  [8, 0.92, 0.33, 0.36],
  [11, 0.52, 0.4, 0.4],
  [14.5, 0, 0.42, 0.4],
  [17, -0.62, 0.36, 0.38],
  [18.5, -1.02, 0.3, 0.28],
  [19.6, -1.35, 0.26, 0],
];
const NIGHT: readonly Stop[] = [
  [20, 0.75, 0.3, 0],
  [21, 0.6, 0.34, 0.18],
  [28, 0.3, 0.36, 0.18],
  [29.2, 0.2, 0.36, 0],
];

function between(stops: readonly Stop[], h: number): Cast | null {
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i], stops[i + 1]];
    if (h < a[0] || h >= b[0]) continue;
    const t = (h - a[0]) / (b[0] - a[0]);
    const mix = (k: 1 | 2 | 3): number => a[k] + (b[k] - a[k]) * t;
    return { lean: mix(1), rise: mix(2), alpha: mix(3) };
  }
  return null;
}

const NO_CAST: Cast = { lean: 0.6, rise: 0.34, alpha: 0 };

/** The shadows of a clear sky at hour `h` (0..24, fractions of one too). */
export function castAt(h: number): Cast {
  return between(DAY, h) ?? between(NIGHT, h < 12 ? h + 24 : h) ?? NO_CAST;
}

// How much of the sun gets through, a hundredth of the clear sky's: a shadow
// has soft edges under cloud and none in a storm. The cave has no sky.
const THROUGH: Record<Weather, number> = { clear: 1, rain: 0.22, storm: 0, snow: 0.45, blizzard: 0.12, ashfall: 0.4, none: 0 };
// under the forest's leaves, and through the crater's smoke
const UNDER: Record<Region, number> = { town: 1, forest: 0.85, snow: 0.85, volcano: 0.7, dungeon: 0 };

/** The share of castAt's alpha the shadows of `region` have under `weather`. */
export const sunThrough = (region: Region, weather: Weather): number => THROUGH[weather] * UNDER[region];

/** Whose sky the scene `key` is under: the two caves have none. */
export const regionOf = (key: string): Region => (key === "Dungeon" || key === "Abyss" ? "dungeon" : (key.toLowerCase() as Region));

const ramp = (h: number, from: number, to: number): number => Math.min(1, Math.max(0, (h - from) / (to - from)));

/** How much of the day's light there is at hour `h`, 0..1: the shade a cloud gives needs a sun. */
export const daylightAt = (h: number): number => ramp(h, 6.6, 8.4) * (1 - ramp(h, 16.8, 18.6));

/** How much of the low sun's long light comes in from the left (morning) or the right (evening) at hour `h`, 0..1. */
export const lowSunAt = (h: number, from: "left" | "right"): number =>
  from === "left" ? ramp(h, 5.7, 6.5) * (1 - ramp(h, 7.6, 9.2)) : ramp(h, 16, 17.6) * (1 - ramp(h, 18.4, 19.4));

/** How much of the moon there is at hour `h`, 0..1. */
export const moonAt = (h: number): number => (h < 12 ? 1 - ramp(h, 4.4, 5.4) : ramp(h, 20, 21));
