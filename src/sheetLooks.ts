import type Phaser from "phaser";
import heroMapUrl from "./assets/heroRegions/hero.png";
import heroFieldMapUrl from "./assets/heroRegions/heroField.png";
import regions from "./assets/heroRegions/regions.json";
import { readableCanvas, texelsOf } from "./pixelart";
import { bakeHeroSheets, frameOf, heroSheetOn, type SheetTint, setSheetTint } from "./sheets";

// The hero's sprite sheets (sheets.ts) in the look the player wears
// (art/hero.ts HERO_LOOKS). A sheet frame is a painting, every colour kept,
// so a part has no colours of its own to swap: each texel is moved instead,
// as far as a map says it is the part's, from BLUE (the sheet's own look) to
// the look, and keeps its place among the part's shades. The maps
// (src/assets/heroRegions, scripts/hero-regions.py) are a texel for each of
// the sheet's: which part it is and how much of it (a blend round an edge is
// only partly); the outline, the skin, the eyes, the mouth, the gold and the
// white glints are no part and stay as painted.
//
// In OKLab, a part's lightness moves by as much as the look's colour is
// lighter than BLUE's, about the middle of the part's shades: the part's
// darkest and lightest are pressed towards it as far as keeps them inside
// FLOOR..CEIL (a white cape's lit folds would else all be white), never under
// MIN_SPREAD of the spread they had. Its chroma is scaled and its hue turned
// by the look's against BLUE's, then pulled in till the colour is one a
// screen can show. A texel moves its share of the way.
//
// A new look repaints the frames as they are cut from the sheet (frameOf),
// so each battle picture, its body and the map frames are baked again under
// their own keys, drawn over in place (sheets.ts put): what shows the hero,
// and the walks' frames, need nothing else. BLUE is the sheet as it is.

/** A look's five colours (art/hero.ts HERO_LOOKS): hair, armour, leather, trousers, cape. */
export interface LookColours {
  readonly h: number;
  readonly t: number;
  readonly b: number;
  readonly p: number;
  readonly c: number;
}

// the parts in the maps' order (their numbers 1..), and the look's colour each takes
const PARTS = [
  ["hair", "h"],
  ["armour", "t"],
  ["leather", "b"],
  ["trousers", "p"],
  ["cape", "c"],
] as const;
type Part = (typeof PARTS)[number][0];

interface PartColour {
  /** its middle lightness, and its darkest and lightest (3rd and 97th percentile) */
  L: number;
  lo: number;
  hi: number;
}
interface SheetMap {
  size: readonly number[];
  /** each frame's alpha summed: a frame of another packing of the sheet is left as it is */
  ink: Readonly<Record<string, number>>;
}
const META = regions as unknown as {
  parts: readonly string[];
  step: number;
  colours: Readonly<Record<Part, PartColour>>;
  hero: SheetMap;
  heroField: SheetMap;
};
const MAP_URLS: Readonly<Record<string, string>> = { hero: heroMapUrl, heroField: heroFieldMapUrl };
const mapKey = (sheet: string): string => `heroLooks:${sheet}`;

// how far a part's shades may go (OKLab lightness), and how far a spread is pressed at most
const FLOOR = 0.16;
const CEIL = 0.97;
const MIN_SPREAD = 0.15;
// a colour out of the screen's: its chroma times this, up to so many times
const GAMUT_PULL = 0.8;
const GAMUT_TRIES = 6;

/** Queue the maps on a scene's loader (BootScene preload). */
export function preloadHeroLooks(scene: Phaser.Scene): void {
  for (const [sheet, url] of Object.entries(MAP_URLS)) scene.load.image(mapKey(sheet), url);
}

// A map read off its image once: each texel's part (1.., 0 none) and its share (0..255)
interface RegionMap {
  w: number;
  part: Uint8Array;
  share: Uint8Array;
}
const maps = new Map<string, RegionMap | null>();
function mapOf(scene: Phaser.Scene, sheet: string): RegionMap | null {
  const had = maps.get(sheet);
  if (had !== undefined) return had;
  const key = mapKey(sheet);
  const meta = sheet === "hero" || sheet === "heroField" ? META[sheet] : null;
  let map: RegionMap | null = null;
  if (meta && META.parts.join() === PARTS.map(([part]) => part).join() && scene.textures.exists(key)) {
    const image = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const [w, h] = meta.size;
    const data = image.width === w && image.height === h ? texelsOf(image, 0, 0, w, h) : null;
    if (data) {
      map = { w, part: new Uint8Array(w * h), share: new Uint8Array(w * h) };
      for (let i = 0; i < w * h; i++) {
        map.part[i] = Math.round(data[i * 4] / META.step);
        map.share[i] = data[i * 4 + 1];
      }
    }
    // read: no need of it on the GPU
    scene.textures.remove(key);
  }
  maps.set(sheet, map);
  return map;
}

// sRGB bytes to linear light, and linear light (in 65535ths) back
const LINEAR = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
let bytes: Uint8Array | null = null;
function toBytes(): Uint8Array {
  bytes ??= Uint8Array.from({ length: 65536 }, (_, i) => {
    const c = i / 65535;
    return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
  });
  return bytes;
}

// OKLab to linear RGB, into `out`
const rgb = new Float64Array(3);
function fromLab(L: number, a: number, b: number, out: Float64Array): void {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  out[0] = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  out[1] = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  out[2] = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
}
const shown = (c: Float64Array): boolean => Math.min(c[0], c[1], c[2]) >= -1e-4 && Math.max(c[0], c[1], c[2]) <= 1 + 1e-4;

// a hex colour's OKLab lightness, chroma and hue (radians)
function lch(hex: number): [number, number, number] {
  const [r, g, b] = [LINEAR[(hex >> 16) & 255], LINEAR[(hex >> 8) & 255], LINEAR[hex & 255]];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}

// how a part's texels move: lightness about `mid` to about `centre`, the
// lighter side times `up`, the darker times `down`; chroma times `k`, hue turned
interface Shift {
  mid: number;
  centre: number;
  up: number;
  down: number;
  k: number;
  cos: number;
  sin: number;
}
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
function shiftOf(part: Part, slot: keyof LookColours, look: LookColours, base: LookColours): Shift {
  const { L: mid, lo, hi } = META.colours[part];
  const [L0, C0, h0] = lch(base[slot]);
  const [L1, C1, h1] = lch(look[slot]);
  const centre = clamp(mid + L1 - L0, FLOOR, CEIL);
  return {
    mid,
    centre,
    up: clamp((CEIL - centre) / Math.max(hi - mid, 1e-3), MIN_SPREAD, 1),
    down: clamp((centre - FLOOR) / Math.max(mid - lo, 1e-3), MIN_SPREAD, 1),
    k: C1 / Math.max(C0, 1e-4),
    cos: Math.cos(h1 - h0),
    sin: Math.sin(h1 - h0),
  };
}

let misfit = false;
// `frame`, cut from (x0, y0) of a sheet `map` is the map of, in the look: `shifts` by part number
function paint(map: RegionMap, shifts: readonly (Shift | null)[], frame: HTMLCanvasElement, x0: number, y0: number, ink?: number): void {
  const ctx = frame.getContext("2d");
  const { width: w, height: h } = frame;
  if (!ctx || x0 + w > map.w || (y0 + h) * map.w > map.part.length) return;
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  const byte = toBytes();
  let sum = 0;
  for (let y = 0; y < h; y++) {
    const row = (y0 + y) * map.w + x0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      sum += d[i + 3];
      const s = shifts[map.part[row + x]];
      const share = map.share[row + x] / 255;
      if (!s || share === 0 || d[i + 3] === 0) continue;
      const r = LINEAR[d[i]];
      const g = LINEAR[d[i + 1]];
      const b = LINEAR[d[i + 2]];
      const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
      const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
      const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
      const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
      const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
      const Ln = clamp(s.centre + (L - s.mid) * (L >= s.mid ? s.up : s.down), 0, 1);
      let An = s.k * (A * s.cos - B * s.sin);
      let Bn = s.k * (A * s.sin + B * s.cos);
      for (let t = 0; t < GAMUT_TRIES; t++) {
        fromLab(Ln, An, Bn, rgb);
        if (shown(rgb)) break;
        An *= GAMUT_PULL;
        Bn *= GAMUT_PULL;
      }
      fromLab(L + share * (Ln - L), A + share * (An - A), B + share * (Bn - B), rgb);
      d[i] = byte[Math.round(clamp(rgb[0], 0, 1) * 65535)];
      d[i + 1] = byte[Math.round(clamp(rgb[1], 0, 1) * 65535)];
      d[i + 2] = byte[Math.round(clamp(rgb[2], 0, 1) * 65535)];
    }
  }
  if (ink !== undefined && sum !== ink) {
    if (process.env.NODE_ENV !== "production" && !misfit) {
      misfit = true;
      console.error("sheetLooks: a hero sheet was packed again without its map: run scripts/hero-regions.py");
    }
    return;
  }
  ctx.putImageData(image, 0, 0);
}

// what repaints the hero's sheets' frames in `look`, or null without the maps
function painter(scene: Phaser.Scene, look: LookColours, base: LookColours): SheetTint | null {
  if (!mapOf(scene, "hero") && !mapOf(scene, "heroField")) return null;
  const shifts = [null, ...PARTS.map(([part, slot]) => shiftOf(part, slot, look, base))];
  return (sheet, name, frame, x, y) => {
    const map = sheet === "hero" || sheet === "heroField" ? mapOf(scene, sheet) : null;
    if (map) paint(map, shifts, frame, x, y, META[sheet as "hero" | "heroField"].ink[name]);
  };
}

/**
 * The hero's sheets baked again in `look` (null: the sheet's own, `base`'s,
 * BLUE), under the same keys (art/hero.ts bakeHero, on a new look). Where
 * the maps did not load the hero keeps the sheet's colours.
 */
export function paintHeroSheets(scene: Phaser.Scene, look: LookColours | null, base: LookColours): void {
  setSheetTint(look && painter(scene, look, base));
  bakeHeroSheets(scene);
}

/** Whether the hero's battle sheet and its map are loaded: the looks can be shown on the sheet's hero. */
export const sheetLooksOn = (scene: Phaser.Scene): boolean => heroSheetOn(scene) && mapOf(scene, "hero") !== null;

// the frame a look's picture is cut from: facing the player
const PICTURE_FRAME = "down0";

/**
 * A texture `w` x `h` of the sheet's hero in `look` (null: the sheet's own),
 * facing the player, as large as fits, its feet on the bottom edge and its
 * middle on the middle (the save card and the look picker), made the first
 * time it is asked for under `id`; null without the sheet or the maps.
 */
export function lookPicture(
  scene: Phaser.Scene,
  id: string,
  look: LookColours | null,
  base: LookColours,
  w: number,
  h: number,
): string | null {
  const key = `heroLook-${id}-${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const tint = look ? painter(scene, look, base) : null;
  if (look && !tint) return null;
  const frame = frameOf(scene, "hero", PICTURE_FRAME, tint);
  if (!frame) return null;
  const canvas = fitted(frame, w, h);
  return canvas && scene.textures.addCanvas(key, canvas) ? key : null;
}

// `frame`'s picture (its opaque box) in a w x h canvas, as large as fits,
// halved a step at a time while it is twice the size it goes to or more
// (one step's smoothing reads only a few texels round each)
function fitted(frame: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement | null {
  const data = texelsOf(frame, 0, 0, frame.width, frame.height);
  if (!data) return null;
  let [left, top, right, bottom] = [frame.width, frame.height, -1, -1];
  for (let y = 0; y < frame.height; y++)
    for (let x = 0; x < frame.width; x++)
      if (data[(y * frame.width + x) * 4 + 3] > 0)
        [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
  if (right < left) return null;
  let [sw, sh] = [right - left + 1, bottom - top + 1];
  const scale = Math.min(w / sw, h / sh, 1);
  const [dw, dh] = [Math.round(sw * scale), Math.round(sh * scale)];
  let source: HTMLCanvasElement = frame;
  let [sx, sy] = [left, top];
  while (sw >= dw * 2 && sh >= dh * 2) {
    const half = readableCanvas(Math.ceil(sw / 2), Math.ceil(sh / 2));
    const ctx = half.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, half.width, half.height);
    [source, sx, sy, sw, sh] = [half, 0, 0, half.width, half.height];
  }
  const out = readableCanvas(w, h);
  const ctx = out.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, sx, sy, sw, sh, Math.floor((w - dw) / 2), h - dh, dw, dh);
  return out;
}
