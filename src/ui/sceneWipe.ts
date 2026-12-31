import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { ART_PX, readableCanvas } from "../pixelart";
import { cellOf, holdsStill, mix } from "./cells";

// The change from one map to the next: the dark draws in on the hero with the
// left map's colour at its edge, and opens again round the hero on the next,
// with that map's. Drawn over everything, as the camera's fade is, and no
// longer than it: closing takes the fade's own time, and opening holds no
// input, the hero being in the clear from its first frame. Under reduced
// motion there is the plain fade alone.

const COLS = GAME_WIDTH / ART_PX;
const ROWS = GAME_HEIGHT / ART_PX;
const KEY = "scene-wipe";
const DEPTH = 100000;
const OPEN_MS = 280;
// how far round the hero is clear at the start, in cells
const CLEAR = 34;
// where the edge's tones give way to one another, in cells out from the hole,
// and how far a cell's own threshold moves them (a dithered edge)
const TONES = [3, 9, 20, 36];
const DITHER = 9;
const BAND = TONES[TONES.length - 1];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n / 16) * DITHER);
// the hole's outline, a radius for each of this many directions
const TURNS = 1024;

interface Look {
  /** the edge's own light, its colour, and the dark beyond */
  rim: number;
  tone: number;
  dark: number;
  /** the hole's radius at `turn` 0..1 of the way round, about 1 */
  shape: (turn: number, ms: number) => number;
}

const wave = (turn: number, times: number, at = 0): number => Math.sin((turn * times + at) * Math.PI * 2);

const LOOKS: Record<string, Look> = {
  // lamplight
  Town: { rim: 0xffdf9a, tone: 0x7a4a5e, dark: 0x120c20, shape: (a) => 1 + 0.012 * wave(a, 9) },
  // broken rock
  Dungeon: {
    rim: 0x9fb0d6,
    tone: 0x38405f,
    dark: 0x090a13,
    shape: (a) => {
      const n = Math.floor(a * 22);
      const at = (i: number): number => 0.93 + 0.14 * ((((i % 22) * 37) % 22) / 21);
      return at(n) + (at(n + 1) - at(n)) * (a * 22 - n);
    },
  },
  // leaves, lobe by lobe
  Forest: { rim: 0xb6e07a, tone: 0x2f6a3a, dark: 0x07130c, shape: (a) => 0.92 + 0.13 * Math.abs(wave(a, 9)) + 0.03 * wave(a, 27) },
  // ice, point by point
  Snow: { rim: 0xf4fcff, tone: 0x5f8fc4, dark: 0x0b1830, shape: (a) => 0.93 + 0.15 * Math.abs(((a * 14) % 1) * 2 - 1) },
  // flames
  Volcano: {
    rim: 0xffd257,
    tone: 0xc2401c,
    dark: 0x190707,
    shape: (a, ms) => 1 + 0.045 * wave(a, 11, ms / 420) + 0.04 * wave(a, 17, -ms / 310) + 0.02 * wave(a, 29, ms / 190),
  },
  Abyss: {
    rim: 0xd9a6ff,
    tone: 0x5b2a96,
    dark: 0x0a0416,
    shape: (a, ms) => 1 + 0.05 * wave(a, 5, ms / 700) + 0.02 * wave(a, 13, -ms / 500),
  },
};
const GILT: Look = {
  rim: 0xfff3c0,
  tone: 0xd98a2b,
  dark: 0x0b0b1e,
  shape: (a, ms) => 1 + 0.02 * wave(a, 7, ms / 600) + 0.012 * wave(a, 19, -ms / 400),
};

const lookOf = (scene: Phaser.Scene): Look => LOOKS[scene.scene.key] ?? LOOKS.Town;

interface Board {
  px: Uint32Array;
  show: () => void;
}
let board: { game: Phaser.Game; made: Board } | null = null;
// what is under way, so one begun over another ends it
let stop: (() => void) | null = null;

// One canvas a game, kept: a map is left and entered too often to make it anew
function theBoard(game: Phaser.Game): Board | null {
  if (board?.game === game && game.textures.exists(KEY)) return board.made;
  const canvas = readableCanvas(COLS, ROWS);
  const ctx = canvas.getContext("2d");
  const texture = game.textures.addCanvas(KEY, canvas);
  if (!ctx || !texture) return null;
  const img = ctx.createImageData(COLS, ROWS);
  const made = {
    px: new Uint32Array(img.data.buffer),
    show: () => {
      ctx.putImageData(img, 0, 0);
      texture.refresh();
    },
  };
  board = { game, made };
  return made;
}

const radius = new Float32Array(TURNS);

// The board with a hole of `r` cells round (cx, cy). Only the edge is worked
// out a cell at a time; each row's ends and its middle are filled.
function draw(px: Uint32Array, look: Look, cx: number, cy: number, r: number, ms: number, beyond: Uint32Array | null): void {
  let low = 2;
  let high = 0;
  for (let i = 0; i < TURNS; i++) {
    const k = look.shape(i / TURNS, ms);
    radius[i] = 1 / k;
    low = Math.min(low, k);
    high = Math.max(high, k);
  }
  const dark = cellOf(look.dark);
  const tones = [look.rim, look.tone, mix(look.tone, look.dark, 0.45), mix(look.tone, look.dark, 0.78)].map((c) => cellOf(c));
  const inner = Math.max(0, r - DITHER) * low;
  const outer = (r + BAND) * high;
  for (let y = 0; y < ROWS; y++) {
    const dy = y - cy;
    const row = y * COLS;
    const reach = Math.sqrt(Math.max(0, outer * outer - dy * dy));
    const x0 = Math.max(0, Math.min(COLS, Math.floor(cx - reach)));
    const x1 = Math.max(x0, Math.min(COLS, Math.ceil(cx + reach)));
    if (beyond) px.set(beyond.subarray(row, row + COLS), row);
    else {
      px.fill(dark, row, row + x0);
      px.fill(dark, row + x1, row + COLS);
    }
    const gap = Math.sqrt(Math.max(0, inner * inner - dy * dy));
    const g0 = Math.max(x0, Math.min(x1, Math.ceil(cx - gap)));
    const g1 = Math.max(g0, Math.min(x1, Math.floor(cx + gap)));
    px.fill(0, row + g0, row + g1);
    for (let x = x0; x < x1; x++) {
      if (x === g0 && g1 > g0) x = g1;
      if (x >= x1) break;
      const dx = x - cx;
      const span = Math.abs(dx) + Math.abs(dy) || 1;
      // which way it lies, 0..4 round the clock, without an arctangent
      const turn = dy >= 0 ? (dx >= 0 ? dy / span : 1 - dx / span) : dx < 0 ? 2 - dy / span : 3 + dx / span;
      const out = Math.sqrt(dx * dx + dy * dy) * radius[((turn * TURNS) / 4) & (TURNS - 1)] - r + BAYER[(y & 3) * 4 + (x & 3)];
      if (out <= DITHER) px[row + x] = 0;
      else if (out <= DITHER + TONES[0]) px[row + x] = tones[0];
      else if (out <= DITHER + TONES[1]) px[row + x] = tones[1];
      else if (out <= DITHER + TONES[2]) px[row + x] = tones[2];
      else if (out <= DITHER + BAND) px[row + x] = beyond ? beyond[row + x] : tones[3];
      else px[row + x] = beyond ? beyond[row + x] : dark;
    }
  }
}

type At = () => { x: number; y: number };

// A thing on the map as the board's cells have it
const onScreen =
  (scene: Phaser.Scene, thing: { x: number; y: number }): At =>
  () => ({ x: thing.x - scene.cameras.main.scrollX, y: thing.y - scene.cameras.main.scrollY });

// the farthest corner of the screen, in cells
const farFrom = (x: number, y: number): number => Math.hypot(Math.max(x, COLS - x), Math.max(y, ROWS - y));

function run(
  scene: Phaser.Scene,
  look: Look,
  at: At,
  ms: number,
  sizeAt: (u: number, far: number) => number,
  beyond: Uint32Array | null,
  each?: (u: number) => void,
): void {
  stop?.();
  const b = theBoard(scene.game);
  if (!b) return;
  const image = scene.add.image(0, 0, KEY).setOrigin(0).setScale(ART_PX).setScrollFactor(0).setDepth(DEPTH);
  let t = 0;
  const paint = (): void => {
    const u = Math.min(1, t / ms);
    const p = at();
    const [x, y] = [Math.round(p.x / ART_PX), Math.round(p.y / ART_PX)];
    draw(b.px, look, x, y, sizeAt(u, farFrom(x, y)), t, beyond);
    b.show();
    each?.(u);
  };
  const step = (_time: number, delta: number): void => {
    // a scene's first frames run long: the opening is not to be lost in one
    t += Math.min(delta, 34);
    if (t >= ms && !each) end();
    else paint();
  };
  const end = (): void => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, step);
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, end);
    image.destroy();
    if (stop === end) stop = null;
  };
  stop = end;
  paint();
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, step);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, end);
}

/**
 * Draws the dark in on `hero` (a point of the map, or of the screen in a
 * scene that never scrolls) over a camera fade of `ms` already begun, whose
 * own veil then waits until the hole has all but closed.
 */
export function wipeOut(scene: Phaser.Scene, hero: { x: number; y: number }, ms: number, gilt = false): void {
  if (holdsStill()) return;
  // the veil's own strength, which Phaser's types leave out
  const fade = scene.cameras.main.fadeEffect as Phaser.Cameras.Scene2D.Effects.Fade & { alpha: number };
  const veil = (): void => {
    if (fade.isRunning) fade.alpha = Phaser.Math.Clamp((fade.progress - 0.75) / 0.25, 0, 1);
  };
  // fast from the corners, slower as it comes in on the hero
  run(
    scene,
    gilt ? GILT : lookOf(scene),
    onScreen(scene, hero),
    ms * 0.88,
    (u, far) => far * 1.12 * (1 - u) ** 1.5 - DITHER * u,
    null,
    veil,
  );
}

/**
 * Has the next scene to be made open out from its hero; `through`, a picture
 * the size of the board (pictureOf), is what it opens in instead of the dark.
 */
export function wipeInNext(scene: Phaser.Scene, through?: Uint32Array | null, ms = OPEN_MS): void {
  if (holdsStill()) return;
  const waiting = scene.scene.manager.scenes.map((next) => {
    const open = (): void => {
      for (const w of waiting) w.next.events.off(Phaser.Scenes.Events.CREATE, w.open);
      // every map's hero is its `player`; the ending has none and opens from its middle
      const hero = (next as unknown as { player?: { x: number; y: number } }).player;
      const at = hero ? onScreen(next, hero) : () => ({ x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 });
      run(next, through ? GILT : lookOf(next), at, ms, (u, far) => CLEAR + (far * 1.12 - CLEAR) * u ** 1.5, through ?? null);
    };
    next.events.once(Phaser.Scenes.Events.CREATE, open);
    return { next, open };
  });
}

/** What of `scene` is pictures (its texts and cards are not), as the board's cells, for wipeInNext. */
export function pictureOf(scene: Phaser.Scene): Uint32Array | null {
  if (holdsStill()) return null;
  const canvas = readableCanvas(COLS, ROWS);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(1 / ART_PX, 1 / ART_PX);
  for (const o of scene.children.list) {
    if (!(o instanceof Phaser.GameObjects.Image) || !o.visible || o.alpha <= 0 || o.blendMode !== Phaser.BlendModes.NORMAL) continue;
    const { cutX, cutY, cutWidth, cutHeight } = o.frame;
    ctx.globalAlpha = o.alpha;
    ctx.drawImage(
      o.frame.source.image as CanvasImageSource,
      cutX,
      cutY,
      cutWidth,
      cutHeight,
      o.x - o.displayOriginX * o.scaleX,
      o.y - o.displayOriginY * o.scaleY,
      cutWidth * o.scaleX,
      cutHeight * o.scaleY,
    );
  }
  return new Uint32Array(ctx.getImageData(0, 0, COLS, ROWS).data.buffer);
}
