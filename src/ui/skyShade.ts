import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { GameState } from "../gameState";
import { ART_PX, readableCanvas } from "../pixelart";
import type { Region } from "../weather";
import { weatherToday } from "../weather";
import { daylightAt, lowSunAt, regionOf } from "./sun";

// What a clear day's sky does over the map, apart from the shadows of what
// stands on it (ui/shadeFx.ts):
//
// - clouds: their shade goes slowly over the ground and all on it, in the
//   town, on the snow and over the crater
// - flecks: in the forest, where the leaves are the sky, the sun through them
//   lies on the ground in spots that stir with the leaves
// - low sun: for an hour or so after it is up and before it is down its light
//   comes in long bands from its side
//
// Each is one small picture that repeats, laid over the view in a few images:
// a blended quad or two a frame and nothing drawn again. Under rain or snow
// they fade out (Ambient's overcast is the sky's then).

// over the hero (10), what is worn (10.x) and the rays (10.8), under the map's
// tags (11): a tag never dims
const CLOUD_DEPTH = 10.85;
const LIGHT_DEPTH = 10.84;
// under all that stands and under its shade (ui/shadeFx.ts 1.6)
const FLECK_DEPTH = 1.58;

interface Veil {
  key: string;
  /** its picture's side in texels, and how many px a texel covers */
  size: number;
  px: number;
  /** shaded between texels, or its texels as they are */
  smooth: boolean;
  /** 0..1 for every texel of the picture, which meets itself at the edges */
  paint: () => Float32Array;
  tint: number;
  blend: Phaser.BlendModes;
  depth: number;
  /** how strong it is, 0..1, at hour `h` under a clear sky */
  level: (h: number) => number;
  /** px a second it goes over the map */
  drift: readonly [number, number];
  /** px it goes to and fro, and how long that takes */
  sway?: readonly [number, number];
}

// a repeatable number in 0..1 for a lattice point: the same sky every visit
function hash(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const ease = (t: number): number => t * t * (3 - 2 * t);
const wrap = (v: number, by: number): number => ((v % by) + by) % by;

// value noise over a square of `size` texels, `cells` lattice steps across, round at its edges
function noise(size: number, cells: number, seed: number): Float32Array {
  const out = new Float32Array(size * size);
  const step = cells / size;
  for (let y = 0; y < size; y++) {
    const [fy, ty] = [Math.floor(y * step), ease((y * step) % 1)];
    for (let x = 0; x < size; x++) {
      const [fx, tx] = [Math.floor(x * step), ease((x * step) % 1)];
      const at = (i: number, j: number): number => hash((fx + i) % cells, (fy + j) % cells, seed);
      const top = at(0, 0) + (at(1, 0) - at(0, 0)) * tx;
      out[y * size + x] = top + (at(0, 1) + (at(1, 1) - at(0, 1)) * tx - top) * ty;
    }
  }
  return out;
}

function paintClouds(): Float32Array {
  const size = 128;
  const layers = [noise(size, 3, 11), noise(size, 7, 12), noise(size, 15, 13)];
  return layers[0].map((v, i) => {
    const cover = v * 0.6 + layers[1][i] * 0.28 + layers[2][i] * 0.12;
    return ease(Phaser.Math.Clamp((cover - 0.47) / 0.17, 0, 1));
  });
}

// The spots a gap in the leaves throws are the sun's own round, laid flat;
// they come in drifts, where the leaves are thin
function paintFlecks(): Float32Array {
  const size = 512;
  const out = new Float32Array(size * size);
  const thin = noise(size, 6, 21);
  for (let i = 0; i < 2600; i++) {
    const [x, y] = [Math.floor(hash(i, 0, 31) * size), Math.floor(hash(i, 1, 31) * size)];
    if (thin[y * size + x] < 0.52 + 0.2 * hash(i, 2, 31)) continue;
    const rx = 2 + Math.floor(hash(i, 3, 31) * 5);
    const ry = Math.max(1, Math.round(rx * 0.55));
    const bright = 0.45 + 0.55 * hash(i, 4, 31);
    for (let dy = -ry; dy <= ry; dy++)
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx + 0.5) + (dy * dy) / (ry * ry + 0.5);
        if (d > 1) continue;
        const at = wrap(y + dy, size) * size + wrap(x + dx, size);
        out[at] = Math.max(out[at], bright * (d < 0.45 ? 1 : 0.55));
      }
  }
  return out;
}

// bands two down for one across, as the light falls from the upper left
function paintBands(): Float32Array {
  const size = 128;
  const out = new Float32Array(size * size);
  const patch = noise(size, 3, 41);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const along = ((x * 2 + y) / size) * Math.PI * 2;
      const band = 0.5 + 0.3 * Math.sin(along * 2 + 1) + 0.2 * Math.sin(along * 5);
      out[y * size + x] = ease(Phaser.Math.Clamp((band - 0.42) / 0.5, 0, 1)) * (0.35 + 0.65 * patch[y * size + x]);
    }
  return out;
}

const cloudsOf = (peak: number): Veil => ({
  key: "sky-clouds",
  size: 128,
  px: 12,
  smooth: true,
  paint: paintClouds,
  // laid on as the night is (NightOverlay): it darkens a colour and does not
  // grey it, and leaves an outline as dark as it was
  tint: 0x43568a,
  blend: Phaser.BlendModes.MULTIPLY,
  depth: CLOUD_DEPTH,
  level: (h) => peak * daylightAt(h),
  drift: [13, 4],
});
const FLECKS: Veil = {
  key: "sky-flecks",
  size: 512,
  px: ART_PX,
  smooth: false,
  paint: paintFlecks,
  tint: 0xd8e07c,
  blend: Phaser.BlendModes.ADD,
  depth: FLECK_DEPTH,
  level: (h) => 0.14 * daylightAt(h),
  drift: [0, 0],
  sway: [3, 5200],
};
const bandsOf = (from: "left" | "right", peak: number): Veil => ({
  key: "sky-bands",
  size: 128,
  px: 10,
  smooth: true,
  paint: paintBands,
  // no yellower: a face in the band goes that way, and past 31 degrees of hue it is no longer skin
  tint: from === "left" ? 0xffaa6e : 0xff9250,
  blend: Phaser.BlendModes.ADD,
  depth: LIGHT_DEPTH,
  level: (h) => peak * lowSunAt(h, from),
  drift: [from === "left" ? 2 : -2, 0],
});

const VEILS: Record<Region, readonly Veil[]> = {
  town: [cloudsOf(0.25), bandsOf("left", 0.12), bandsOf("right", 0.13)],
  // the leaves and the rays through them are the forest's own (Ambient)
  forest: [FLECKS],
  snow: [cloudsOf(0.28), bandsOf("left", 0.11), bandsOf("right", 0.12)],
  volcano: [cloudsOf(0.24)],
  dungeon: [],
};

function veilTexture(scene: Phaser.Scene, { key, size, paint, smooth }: Veil): string {
  if (scene.textures.exists(key)) return key;
  const canvas = readableCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const pixels = ctx?.createImageData(size, size);
  if (ctx && pixels) {
    const words = new Uint32Array(pixels.data.buffer);
    paint().forEach((v, i) => {
      words[i] = (Math.round(v * 255) << 24) | 0xffffff;
    });
    ctx.putImageData(pixels, 0, 0);
  }
  const texture = scene.textures.addCanvas(key, canvas);
  if (smooth) texture?.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}

// how long a new day's weather takes to come over (Ambient's RAMP_S)
const EASE_MS = 8000;

/** A clear day's clouds, sun flecks and low light over the map `scene` is making; they go with it. */
export function addSkyShade(scene: Phaser.Scene): void {
  const region = regionOf(scene.sys.settings.key);
  if (VEILS[region].length === 0) return;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const clearNow = (): number => (weatherToday(region) === "clear" ? 1 : 0);
  let clear = clearNow();
  // anywhere in its way over, so no two visits open under the same sky
  let ms = Math.random() * 600000;

  const veils = VEILS[region].map((veil) => {
    const side = veil.size * veil.px;
    const [cols, rows] = [Math.ceil(GAME_WIDTH / side) + 1, Math.ceil(GAME_HEIGHT / side) + 1];
    const key = veilTexture(scene, veil);
    const images = Array.from({ length: cols * rows }, () =>
      scene.add
        .image(0, 0, key)
        .setOrigin(0)
        .setScale(veil.px)
        // the low sun's bands come down from its own side
        .setFlipX(veil.key === "sky-bands" && veil.drift[0] < 0)
        .setTint(veil.tint)
        .setBlendMode(veil.blend)
        .setDepth(veil.depth)
        .setVisible(false),
    );
    return { veil, side, cols, images };
  });

  const step = (_time: number, delta: number): void => {
    if (!still) ms += delta;
    clear += Phaser.Math.Clamp(clearNow() - clear, -delta / EASE_MS, delta / EASE_MS);
    const h = (GameState.minutes / 60) % 24;
    const { x: left, y: top } = scene.cameras.main.worldView;
    for (const { veil, side, cols, images } of veils) {
      const alpha = veil.level(h) * clear;
      const on = alpha > 0.005;
      const swing = veil.sway && !still ? Math.sin((ms / veil.sway[1]) * Math.PI * 2) * veil.sway[0] : 0;
      // an art px at a time where its texels show
      const snap = (v: number): number => (veil.smooth ? v : Math.round(v / veil.px) * veil.px);
      const x0 = left - wrap(left - snap((veil.drift[0] * ms) / 1000 + swing), side);
      const y0 = top - wrap(top - snap((veil.drift[1] * ms) / 1000), side);
      images.forEach((image, i) => {
        const [x, y] = [x0 + (i % cols) * side, y0 + Math.floor(i / cols) * side];
        image.setVisible(on && x < left + GAME_WIDTH && y < top + GAME_HEIGHT);
        if (image.visible) image.setPosition(x, y).setAlpha(alpha);
      });
    }
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, step);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, step));
}
