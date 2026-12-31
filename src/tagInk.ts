// The map's name tags by night. Under the dark (NightOverlay, a multiply) a
// colour lost more than the near-black outline it is read against: SEAL's red
// went from 7:1 by day to 2.6 on the snow at 23:00, and a blizzard's veil took
// more. So the tags stand just over it and wear the dark themselves: the same
// multiply, eased toward none only as far as the letters need. They still go
// dark with the map, and keep their hues, which say what a stone or a stall is.
// Two others were tried: a blacker outline got SEAL to 2.7 at most, and letters
// paled under the dark until they read left SEAL mauve and NEST khaki.

/** The tags' depth: over the dark (90) and the weather's veil (89.5), under the lamps' halos (90.4). */
export const TAG_DEPTH = 90.2;
const OUTLINE = 0x1a1028;
// WCAG's 4.5 for text, and a little for the rounding on the way to the screen
const LEAST = 4.6;
const WHITE = 0xffffff;

const each = (a: number, b: number, of: (a: number, b: number) => number): number =>
  [16, 8, 0].reduce((out, shift) => out | (Math.round(of((a >> shift) & 0xff, (b >> shift) & 0xff)) << shift), 0);
const times = (a: number, b: number): number => each(a, b, (x, y) => (x * y) / 255);

function luminance(color: number): number {
  const [r, g, b] = [16, 8, 0].map((shift) => {
    const c = ((color >> shift) & 0xff) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast of a tag drawn in `ink` with its outline, which the ink tints too (PixelText). */
export const tagContrast = (ink: number): number => (luminance(ink) + 0.05) / (luminance(times(OUTLINE, ink)) + 0.05);

/** What a tag of `color` is drawn in while the map is multiplied by `cast`. */
export function tagInk(color: number, cast: number): number {
  const eased = (t: number): number =>
    times(
      color,
      each(cast, WHITE, (dark, light) => dark + (light - dark) * t),
    );
  if (tagContrast(eased(0)) >= LEAST) return eased(0);
  let [no, yes] = [0, 1];
  for (let i = 0; i < 7; i++) {
    const t = (no + yes) / 2;
    if (tagContrast(eased(t)) >= LEAST) yes = t;
    else no = t;
  }
  return eased(yes);
}

interface Tag {
  tintTopLeft: number;
  setTint(color: number): unknown;
}

/** Keeps tags in their ink: call it each frame with what multiplies the map. A colour the scene sets on one is its own from then on. */
export function tagInker(): (tags: readonly Tag[], cast: number) => void {
  const worn = new WeakMap<Tag, { own: number; ink: number }>();
  const inks = new Map<number, number>();
  let under = WHITE;
  return (tags, cast) => {
    if (cast !== under) inks.clear();
    under = cast;
    for (const tag of tags) {
      const last = worn.get(tag);
      const own = last && tag.tintTopLeft === last.ink ? last.own : tag.tintTopLeft;
      let ink = inks.get(own);
      if (ink === undefined) {
        ink = tagInk(own, cast);
        inks.set(own, ink);
      }
      if (ink !== tag.tintTopLeft) tag.setTint(ink);
      if (last?.own !== own || last.ink !== ink) worn.set(tag, { own, ink });
    }
  };
}
