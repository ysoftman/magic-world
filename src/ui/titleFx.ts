import Phaser from "phaser";
import { ART_PX, readableCanvas, texelsOf } from "../pixelart";
import { addCells, bakeShapes, type Cells, cellOf, GLOW, glintFrame, holdsStill, lightK, SHAPES, Sparks } from "./cells";
import { loosen } from "./titleLift";

// The title's picture brought to life (assets/scenery/bg-title.webp, the only
// backdrop with these things at these places): the stars twinkle and one falls
// now and then, clouds cross the moon and so does something with wings, the
// waterfall runs, the loose rocks under the island bob, the tower's orb turns
// and its windows flicker, the crystals glint, and fireflies drift at the
// trees. The code-drawn backdrop, shown if the picture did not load, has other
// things elsewhere, so over it only the fireflies and the falling stars fly.
//
// Two rules, the reasons nothing moved here before:
// - Nothing lit goes behind a word. The logo is y 168..272, the subtitle x
//   400..880 y 350..432, the cards y 454..554 (opaque), the prompt y 576..608
//   (x 112..1168 at its longest), the menu y 624..699 (x 151..1129), the
//   version x > 1000 y < 44. Lights keep to the sky over the logo, the bands
//   either side of the subtitle, and the bottom's two corners. A cloud may
//   pass behind the version's line only under y 50.
// - The title bakes the battle's sheets meanwhile, a slice of each frame, and
//   the weather's noise only in a frame that has done under 3ms by its
//   POST_UPDATE (BattleWeather.ts), so this runs after that: a listener of its
//   own on POST_UPDATE, added once those are. No canvas here is over 5K cells,
//   and each is drawn 15 to 20 times a second, not a frame.
//
// Under the OS's reduced motion nothing moves; with FLASHES off the lights
// that come and go are a third as strong (cells.ts lightK).

// where the picture's own stars are, brightest first, and clear spots of its
// sky (none under the clouds, the moon's halo or the version) for a few more
const STARS: ReadonlyArray<readonly [number, number]> = [
  [258, 15],
  [391, 36],
  [307, 31],
  [36, 16],
  [440, 59],
  [500, 41],
  [41, 63],
  [1188, 84],
  [893, 152],
  [65, 39],
  [80, 265],
  [676, 69],
];
const FAINT: ReadonlyArray<readonly [number, number]> = [
  [220, 14],
  [312, 66],
  [344, 84],
  [352, 6],
  [352, 44],
  [384, 96],
  [456, 112],
  [490, 82],
  [514, 126],
  [544, 60],
  [580, 28],
  [582, 138],
  [622, 10],
  [626, 128],
  [632, 72],
  [646, 36],
  [718, 24],
  [802, 134],
  [858, 118],
  [958, 150],
  [1056, 116],
  [1132, 80],
  [1234, 78],
  // where the big cloud was, seen as it goes
  [742, 30],
  [790, 84],
  [840, 42],
  [900, 66],
  [962, 28],
  [1012, 84],
];
const STAR_TINTS = [0xffffff, 0xffe9c0, 0xd6ccff];
const MOON = { x: 148, y: 81, r: 47 };

// The thing with wings, seen against the moon: its grid drawn facing left,
// wings up, level and down
const DRAKE_KEY = "title-drake";
const DRAKE = [
  [
    "..................#............",
    ".................##......#.....",
    "................###.....##.....",
    "...............####....###.....",
    "..............######..####.....",
    "..............###########......",
    "..#..........############......",
    ".###.........###########.......",
    "#####........##########........",
    "...####.....###########........",
    "....##################.........",
    "......##################.......",
    ".........#############.####....",
    "............######......####..#",
    "..........................#####",
    "...........................###.",
    "...............................",
    "...............................",
  ],
  [
    "...............................",
    "...............................",
    "...............................",
    "...............................",
    "...............................",
    "....................##.....#...",
    "..#...............####...###...",
    ".###............######.####....",
    "#####.........############.....",
    "...####.....############.......",
    "....##################.........",
    "......##################.......",
    ".........#############.####....",
    "............######......####..#",
    "..........................#####",
    "...........................###.",
    "...............................",
    "...............................",
  ],
  [
    "...............................",
    "...............................",
    "...............................",
    "...............................",
    "...............................",
    "...............................",
    "..#............................",
    ".###...........................",
    "#####..........................",
    "...####......#####.............",
    "....##################.........",
    "......##################.......",
    "........##############.####....",
    ".........###########....####..#",
    ".........##########.......#####",
    "..........########.........###.",
    "..........###.###..............",
    "...........#...#...............",
  ],
];
const DRAKE_FLAP = [0, 1, 2, 1];
const DRAKE_FLAP_MS = 150;
const DRAKE_V = 38;
const DRAKE_FIRST_MS = 5000;
const DRAKE_GAP_MS = [32000, 60000];

// a falling star: down to the left, a cell down for every three along, over
// the logo and off before it
const METEOR_KEY = "title-meteor";
const METEOR = { cols: 60, rows: 20 };
const METEOR_FIRST_MS = 3200;
const METEOR_GAP_MS = [7000, 16000];
const METEOR_MS = 620;

// the waterfall's own columns, from its lip to its foam
const FALL = { x: 295, y: 295, cols: 10, rows: 69 };
const FALL_STEP_MS = 1000 / 15;
const SPLASH = { x: 304, y: 434 };

const ORB = { x: 1040, y: 310, cols: 64, rows: 42 };
const ORB_STEP_MS = 1000 / 20;
const RING_GAP_MS = 5200;
const RING_MS = 1000;

const WINDOWS = [
  { x: 1039, y: 412, s: 0.8 },
  { x: 989, y: 556, s: 0.9 },
  { x: 1090, y: 556, s: 0.9 },
];
// someone goes by in the tower's window now and then: its panes
const PANE = { x: 1034, y: 402, w: 11, h: 21 };
const PASS_GAP_MS = [9000, 21000];
const PASS_MS = 1500;

const CRYSTALS = [
  { x: 48, y: 640, cols: 46, rows: 40, glow: { x: 86, y: 676, s: 2.2 } },
  { x: 316, y: 394, cols: 24, rows: 22, glow: { x: 339, y: 414, s: 1.4 } },
];
const CRYSTAL_GAP_MS = [2600, 5200];
const CRYSTAL_MS = 620;

// the fireflies' homes: a box each, at the trees left and right and the
// bottom's two corners; the first two are the picture's own, which only blink
const FLIES: ReadonlyArray<readonly [number, number, number, number]> = [
  [18, 562, 90, 40],
  [96, 566, 110, 36],
  [150, 564, 96, 40],
  [12, 610, 120, 34],
  [18, 640, 26, 60],
  [1050, 566, 90, 32],
  [1120, 562, 110, 40],
  [1170, 566, 96, 46],
  [1150, 616, 112, 70],
  [1160, 640, 100, 66],
];
const LANTERNS: ReadonlyArray<readonly [number, number]> = [
  [105, 611],
  [1228, 648],
];

const LEAF_GAP_MS = [2200, 4600];

const between = (range: readonly number[]): number => Phaser.Math.Between(range[0], range[1]);
const snap = (v: number): number => Math.round(v / ART_PX) * ART_PX;

type Tick = (ms: number, t: number) => void;

export interface TitleFx {
  /** the sparks anything on the title may throw */
  readonly sparks: Sparks;
  /** run with the rest, after the scene's update */
  also(tick: Tick): void;
}

/** Sets the title's picture going. Called right after the picture is added: all of it lies between that and the words. */
export function addTitleFx(scene: Phaser.Scene): TitleFx {
  bakeShapes(scene);
  const ticks: Tick[] = [];
  const picture = scene.textures.get("title-bg").getSourceImage();
  const still = holdsStill();
  const sparks = new Sparks(scene, 64);
  if (!still) {
    if (picture instanceof HTMLImageElement) {
      ticks.push(loosen(scene, picture, () => ticks.push(addStars(scene), addMoon(scene), addDrake(scene))));
      ticks.push(addWaterfall(scene, sparks), addLeaves(scene), addWindows(scene), addOrb(scene));
      for (const [i, c] of CRYSTALS.entries()) ticks.push(addCrystal(scene, picture, c, i, sparks));
    }
    ticks.push(addMeteors(scene), addFireflies(scene));
  }
  let t = 0;
  const step = (_time: number, delta: number): void => {
    // the frames the sheets are baked in run long: no more than three frames' worth at once
    const ms = Math.min(delta, 50);
    t += ms;
    for (const tick of ticks) tick(ms, t);
    sparks.tick(ms);
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, step);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, step));
  return { sparks, also: (tick) => ticks.push(tick) };
}

const shape = (scene: Phaser.Scene, frame: string, x: number, y: number, tint: number, scale = ART_PX): Phaser.GameObjects.Image =>
  scene.add.image(x, y, SHAPES, frame).setTint(tint).setScale(scale).setBlendMode(Phaser.BlendModes.ADD);

// Each star flares into a cross and out again in its own time, and is dark
// more than it is lit: a sky where all of them glow at once is a string of lamps
function addStars(scene: Phaser.Scene): Tick {
  const stars = [...STARS, ...FAINT].map(([x, y], i) => ({
    image: shape(scene, "glint0", x, y, STAR_TINTS[i % 3]).setVisible(false),
    big: i < STARS.length,
    ms: Phaser.Math.Between(2600, 7200),
    at: Math.random(),
  }));
  return (_ms, t) => {
    const k = lightK();
    for (const s of stars) {
      const u = ((t / s.ms + s.at) % 1) / 0.45;
      if (u >= 1) {
        if (s.image.visible) s.image.setVisible(false);
        continue;
      }
      const lit = Math.sin(Math.PI * u);
      s.image
        .setVisible(true)
        .setFrame(glintFrame(s.big ? lit * 0.95 : lit * 0.35))
        .setAlpha(lit * (s.big ? 0.9 : 0.6) * (0.5 + k / 2));
    }
  };
}

function addMoon(scene: Phaser.Scene): Tick {
  const halo = shape(scene, "glow", MOON.x, MOON.y, 0xffe2a0, 3.2);
  return (_ms, t) => {
    halo.setAlpha(0.2 + 0.12 * Math.sin(t / 1900));
  };
}

// Across the sky from right to left, dark on the moon and all but unseen off it
function addDrake(scene: Phaser.Scene): Tick {
  if (!scene.textures.exists(DRAKE_KEY)) {
    const [w, h] = [DRAKE[0][0].length, DRAKE[0].length];
    const canvas = readableCanvas((w + 1) * DRAKE.length, h);
    const ctx = canvas.getContext("2d");
    const texture = scene.textures.addCanvas(DRAKE_KEY, canvas);
    if (ctx) ctx.fillStyle = "#1a1436";
    DRAKE.forEach((rows, n) => {
      rows.forEach((row, y) => {
        [...row].forEach((c, x) => {
          if (c === "#") ctx?.fillRect(n * (w + 1) + x, y, 1, 1);
        });
      });
      texture?.add(String(n), 0, n * (w + 1), 0, w, h);
    });
    texture?.refresh();
  }
  const image = scene.add.image(0, 0, DRAKE_KEY, "0").setScale(ART_PX).setVisible(false);
  let wait = DRAKE_FIRST_MS;
  let x = 0;
  let y = 0;
  return (ms, t) => {
    if (!image.visible) {
      wait -= ms;
      if (wait > 0) return;
      x = 300;
      y = MOON.y + Phaser.Math.Between(-14, 10);
      wait = between(DRAKE_GAP_MS);
      image.setVisible(true);
    }
    x -= (DRAKE_V * ms) / 1000;
    if (x < -30) {
      image.setVisible(false);
      return;
    }
    const beat = Math.floor(t / DRAKE_FLAP_MS) % DRAKE_FLAP.length;
    image.setFrame(String(DRAKE_FLAP[beat])).setPosition(Math.round(x), snap(y + 5 * Math.sin(t / 900) - (beat === 2 ? ART_PX : 0)));
  };
}

// The meteor's streak is one picture, its head at the lower left; it slides
// along its own slope and burns out
function addMeteors(scene: Phaser.Scene): Tick {
  if (!scene.textures.exists(METEOR_KEY)) {
    const canvas = readableCanvas(METEOR.cols, METEOR.rows);
    const ctx = canvas.getContext("2d");
    const img = ctx?.createImageData(METEOR.cols, METEOR.rows);
    if (ctx && img) {
      const px = new Uint32Array(img.data.buffer);
      for (let x = 0; x < METEOR.cols; x++) {
        const u = x / METEOR.cols;
        const y = METEOR.rows - 1 - Math.floor(x / 3);
        const c = u < 0.12 ? 0xffffff : u < 0.4 ? 0xffe9c0 : u < 0.7 ? 0xd9a6ff : 0x7c5cff;
        px[y * METEOR.cols + x] = cellOf(c, (1 - u) ** 1.4);
        if (x < 14 && y) px[(y - 1) * METEOR.cols + x] = cellOf(c, (1 - x / 14) * 0.8);
      }
      ctx.putImageData(img, 0, 0);
    }
    scene.textures.addCanvas(METEOR_KEY, canvas);
  }
  const image = scene.add.image(0, 0, METEOR_KEY).setOrigin(0, 1).setScale(ART_PX).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  let wait = METEOR_FIRST_MS;
  let age = 0;
  let from = { x: 0, y: 0 };
  return (ms) => {
    if (!image.visible) {
      wait -= ms;
      if (wait > 0) return;
      wait = between(METEOR_GAP_MS);
      age = 0;
      // its foot leaves the logo's top (y 168) well alone: 240px along is 80 down
      from = { x: Phaser.Math.Between(480, 1140), y: Phaser.Math.Between(20, 66) };
      image.setVisible(true).setAlpha(0);
    }
    age += ms;
    const u = age / METEOR_MS;
    if (u >= 1) {
      image.setVisible(false);
      return;
    }
    const d = 80 * u;
    image.setPosition(snap(from.x - d * 3), snap(from.y + d)).setAlpha(Math.min(1, u * 6) * Math.min(1, (1 - u) * 2.2) * lightK());
  };
}

// Streaks of light and of shade slide down the fall, a column at its own
// speed, over the painted water; where it lands it throws drops and a mist
function addWaterfall(scene: Phaser.Scene, sparks: Sparks): Tick {
  const cells = addCells(scene, "title-fall", FALL);
  const mist = [0, 1, 2].map((i) => shape(scene, "glow", SPLASH.x - 14 + i * 14, SPLASH.y, 0xa9dcff, 0.7).setAlpha(0.1));
  const cols = Array.from({ length: FALL.cols }, (_, i) => ({
    v: 44 + ((i * 37) % 23),
    // two light streaks and a dark one, over again every 46 cells
    from: [(i * 17) % 46, (i * 17 + 21 + (i % 3) * 4) % 46],
    dark: (i * 17 + 34) % 46,
    len: 6 + (i % 3) * 3,
  }));
  let wait = 0;
  let drop = 0;
  return (ms, t) => {
    for (const [i, m] of mist.entries())
      m.setAlpha(0.13 + 0.07 * Math.sin(t / 420 + i * 2.1)).setScale(0.7 + 0.12 * Math.sin(t / 610 + i * 1.3));
    drop -= ms;
    if (drop <= 0) {
      drop = 85;
      sparks.fly({
        x: SPLASH.x + Phaser.Math.Between(-15, 15),
        y: SPLASH.y - 2,
        vx: Phaser.Math.Between(-34, 34),
        vy: -Phaser.Math.Between(34, 78),
        gravity: 240,
        ms: Phaser.Math.Between(320, 520),
        color: 0xd9f4ff,
        alpha: 0.75,
      });
    }
    wait -= ms;
    if (wait > 0) return;
    wait = FALL_STEP_MS;
    cells.px.fill(0);
    cols.forEach((c, x) => {
      const at = Math.floor((t / 1000) * c.v);
      for (let y = 0; y < FALL.rows; y++) {
        const p = (((y - at) % 46) + 46) % 46;
        const lit = c.from.some((f) => (p - f + 46) % 46 < c.len);
        if (lit) cells.px[y * FALL.cols + x] = cellOf(0xf2fdff, 0.52);
        else if ((p - c.dark + 46) % 46 < c.len - 2) cells.px[y * FALL.cols + x] = cellOf(0x3f6fc0, 0.42);
      }
    });
    cells.show();
  };
}

// a leaf off the island's edge every few seconds, rocking down past the rocks
function addLeaves(scene: Phaser.Scene): Tick {
  const leaves = Array.from({ length: 3 }, () => ({
    image: scene.add.image(0, 0, SHAPES, "px").setVisible(false),
    x: 0,
    age: 0,
    ms: 0,
  }));
  let wait = 1400;
  return (ms) => {
    wait -= ms;
    if (wait <= 0) {
      const leaf = leaves.find((l) => !l.image.visible);
      if (leaf) {
        // clear of the fall and of the subtitle (from x 400)
        leaf.x = Math.random() < 0.7 ? Phaser.Math.Between(132, 270) : Phaser.Math.Between(328, 346);
        leaf.age = 0;
        leaf.ms = Phaser.Math.Between(4600, 6200);
        leaf.image.setVisible(true).setTint(Phaser.Utils.Array.GetRandom([0x6fbf3f, 0x9bdc55, 0x4c9440]));
      }
      wait = between(LEAF_GAP_MS);
    }
    for (const l of leaves) {
      if (!l.image.visible) continue;
      l.age += ms;
      const u = l.age / l.ms;
      if (u >= 1) {
        l.image.setVisible(false);
        continue;
      }
      const sway = Math.sin(l.age / 420);
      l.image
        .setPosition(snap(l.x + sway * 12), snap(302 + 140 * u + 3 * Math.cos(l.age / 210)))
        // flat as it swings through, on its edge as it turns
        .setScale(Math.abs(sway) > 0.6 ? 2 : 4, Math.abs(sway) > 0.6 ? 4 : 2)
        .setAlpha(Math.min(1, u * 8, (1 - u) * 5));
    }
  };
}

function addWindows(scene: Phaser.Scene): Tick {
  const glows = WINDOWS.map((w, i) => ({ image: shape(scene, "glow", w.x, w.y, 0xffa63d, w.s), at: i * 2.3 }));
  const someone = scene.add.image(0, PANE.y, SHAPES, "px").setOrigin(0).setTint(0x2a1408).setAlpha(0.72).setVisible(false);
  let wait = 7000;
  let age = 0;
  let way = 1;
  return (ms, t) => {
    const k = lightK();
    for (const g of glows) {
      // a candle: slow, with a quicker tremble on it
      const v = Math.sin(t / 530 + g.at) * 0.5 + Math.sin(t / 137 + g.at * 3) * 0.3 + Math.sin(t / 71 + g.at) * 0.2;
      g.image.setAlpha(0.34 + 0.12 * v * k);
    }
    if (!someone.visible) {
      wait -= ms;
      if (wait > 0) return;
      wait = between(PASS_GAP_MS);
      age = 0;
      way = -way;
      someone.setVisible(true);
    }
    age += ms;
    const u = age / PASS_MS;
    if (u >= 1) {
      someone.setVisible(false);
      return;
    }
    // a head and shoulders 6px wide, cut to the pane, stopping halfway to look out
    const eased = u < 0.35 ? u / 0.7 : u < 0.65 ? 0.5 : (u - 0.3) / 0.7;
    const x = PANE.x - 6 + (way > 0 ? eased : 1 - eased) * (PANE.w + 6);
    const from = Math.max(PANE.x, x);
    const to = Math.min(PANE.x + PANE.w, x + 6);
    someone.setPosition(Math.round(from), PANE.y + 5).setScale(Math.max(0, Math.round(to - from)), PANE.h - 5);
  };
}

// The orb: three motes go round it, the far side of their way behind it, a
// ring leaves it every few seconds, and its heart beats
function addOrb(scene: Phaser.Scene): Tick {
  const { x, y, cols, rows } = ORB;
  const heart = shape(scene, "glow", x, y, 0x4fc3f7, 1.7);
  const cells = addCells(scene, "title-orb", { x: x - cols, y: y - rows, cols, rows });
  cells.image.setBlendMode(Phaser.BlendModes.ADD);
  const [cx, cy] = [cols / 2, rows / 2];
  let wait = 0;
  const put = (px: number, py: number, c: number): void => {
    const [u, v] = [Math.round(px), Math.round(py)];
    if (u >= 0 && v >= 0 && u < cols && v < rows) cells.px[v * cols + u] = c;
  };
  return (ms, t) => {
    const k = lightK();
    heart.setAlpha(0.3 + 0.16 * k * Math.sin(t / 640)).setScale(1.7 + 0.12 * Math.sin(t / 640));
    wait -= ms;
    if (wait > 0) return;
    wait = ORB_STEP_MS;
    cells.px.fill(0);
    const u = (t % RING_GAP_MS) / RING_MS;
    if (u < 1) {
      const r = 8 + 13 * (1 - (1 - u) ** 2);
      const n = Math.ceil(r * 7);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        put(cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 0.92, cellOf(0x9be8ff, 0.7 * (1 - u) * k));
      }
    }
    for (let m = 0; m < 3; m++) {
      for (let tail = 22; tail >= 0; tail--) {
        const a = t / 620 + (m * Math.PI * 2) / 3 - tail * 0.036;
        const [ox, oy] = [Math.cos(a) * 25, Math.sin(a) * 7 + Math.cos(a) * (m - 1) * 5];
        // the far half goes behind the orb and its cap
        if (Math.sin(a) < 0 && Math.hypot(ox, oy) < 10) continue;
        const near = 0.55 + 0.45 * Math.sin(a);
        put(cx + ox, cy + oy, cellOf(tail ? 0x6fdcff : 0xffffff, near * (1 - tail / 23)));
        if (tail > 1) continue;
        put(cx + ox, cy + oy + 1, cellOf(0xc9f5ff, near));
      }
    }
    cells.show();
  };
}

// The crystals breathe a pale light, and now and then a gleam runs up them:
// only where the picture's texels are crystal
function addCrystal(scene: Phaser.Scene, picture: HTMLImageElement, at: (typeof CRYSTALS)[number], n: number, sparks: Sparks): Tick {
  const { cols, rows, glow } = at;
  const halo = shape(scene, "glow", glow.x, glow.y, 0x4fd8f7, glow.s);
  const cells: Cells = addCells(scene, `title-crystal-${n}`, at);
  cells.image.setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  // read at the first gleam: the first read of the picture takes 10ms, too much on top of making the scene
  let face: Uint8Array | null = null;
  const faceOf = (): Uint8Array => {
    const data = texelsOf(picture, at.x, at.y, cols * ART_PX, rows * ART_PX);
    return Uint8Array.from({ length: cols * rows }, (_, i) => {
      const p = ((Math.floor(i / cols) * ART_PX + 1) * cols * ART_PX + (i % cols) * ART_PX + 1) * 4;
      return data && data[p + 2] > 165 && data[p + 1] > 130 && data[p + 2] > data[p] + 30 ? 1 : 0;
    });
  };
  let wait = 1500 + n * 1700;
  let gleam = -1;
  let mote = 0;
  return (ms, t) => {
    const k = lightK();
    halo.setAlpha(0.2 + 0.12 * k * Math.sin(t / 1150 + n * 2));
    mote -= ms;
    if (mote <= 0) {
      mote = n ? 900 : 420;
      sparks.fly({
        x: glow.x + Phaser.Math.Between(-15, 15) * glow.s,
        y: glow.y + Phaser.Math.Between(-10, 14),
        vx: Phaser.Math.Between(-5, 5),
        vy: -Phaser.Math.Between(14, 30),
        ms: Phaser.Math.Between(1300, 2400),
        color: 0x8ff0ff,
        alpha: 0.8,
      });
    }
    if (gleam < 0) {
      wait -= ms;
      if (wait > 0) return;
      wait = between(CRYSTAL_GAP_MS);
      gleam = 0;
      face ??= faceOf();
      cells.image.setVisible(true);
    }
    gleam += ms;
    const u = gleam / CRYSTAL_MS;
    if (u >= 1) {
      gleam = -1;
      cells.image.setVisible(false);
      return;
    }
    const mid = -4 + u * (cols + rows + 8);
    for (let i = 0; face && i < face.length; i++) {
      const d = Math.abs((i % cols) + (rows - Math.floor(i / cols)) - mid);
      cells.px[i] = face[i] && d < 4 ? cellOf(0xffffff, (1 - d / 4) * 0.75 * k) : 0;
    }
    cells.show();
  };
}

// Lights that wander round their own patch and go out and on again; two of
// them are the picture's, which only do the last
function addFireflies(scene: Phaser.Scene): Tick {
  const flies = FLIES.map(([x, y, w, h], i) => ({
    glow: shape(scene, "glow", 0, 0, 0xffc53d, 24 / GLOW),
    core: shape(scene, "px", 0, 0, 0xfff1b0, ART_PX),
    x: x + w / 2,
    y: y + h / 2,
    w: w / 2,
    h: h / 2,
    at: i * 3.7,
    ms: 2300 + ((i * 531) % 1700),
  }));
  const lanterns = LANTERNS.map(([x, y]) => shape(scene, "glow", x, y, 0xffb733, 0.8));
  return (_ms, t) => {
    const k = lightK();
    for (const f of flies) {
      const s = t / 1000 + f.at * 10;
      const x = snap(f.x + f.w * (0.6 * Math.sin(s * 0.31 + f.at) + 0.4 * Math.sin(s * 0.83)));
      const y = snap(f.y + f.h * (0.6 * Math.sin(s * 0.43 + f.at * 2) + 0.4 * Math.cos(s * 0.97)));
      const lit = Math.max(0, Math.sin((t / f.ms) * Math.PI + f.at)) ** 1.3;
      f.glow.setPosition(x, y).setAlpha(lit * 0.55 * (0.4 + 0.6 * k));
      f.core.setPosition(x, y).setAlpha(lit);
    }
    for (const [i, l] of lanterns.entries()) l.setAlpha(0.22 + 0.2 * k * Math.sin(t / 700 + i * 2));
  };
}
