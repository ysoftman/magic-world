import type Phaser from "phaser";
import { warmWork } from "../fx";
import { dice } from "../fxPad";
import { econDay, GameState, nightFactor } from "../gameState";
import { T_TREE, T_WATER_A, T_WATER_B, TILE } from "../levels";
import { ART_PX, readableCanvas } from "../pixelart";
import type { HeroWalk, TileLayers, TileSkin } from "../sceneCommon";
import { BANK_REACH } from "../sceneryGround";
import { type Season, seasonLook, seasonToday } from "../season";
import { isWet, type Weather, weatherOn, weatherToday } from "../weather";
import { type BitKind, Bits } from "./airBits";
import { calm, soft } from "./fxKit";
import { addSway, type Tree } from "./sway";
import { type Wind, windIn } from "./wind";

// The weather of the wood and the snow field that is not in the air already
// (Ambient.ts): what the wind does to the ground and the trees. A gust bends
// the trees one after another (sway.ts) and shakes leaves, petals or snow out
// of each as it reaches it; fallen leaves go round in an eddy; snow runs low
// over the ground and slides off a loaded bough; the wood drips for a day
// after rain and lies in mist at dawn.
//
// All of it happens in the view and nowhere else, and all that flies is in
// one Bits (airBits.ts). With less motion asked for, only the mist is left,
// standing still.

const between = (lo: number, hi: number): number => lo + (hi - lo) * Math.random();
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

// a gust's push on what it carries, px a second
const BLOW = 330;

/** What a season's trees let go of. */
const SHED: Record<Season, readonly BitKind[]> = {
  spring: ["petal", "petal", "petal", "leafA", "leafWide"],
  summer: ["leafA", "leafB", "leafWide", "leafWide", "seed"],
  autumn: ["leafRed", "leafGold", "leafRust", "leafGold"],
  winter: ["flake"],
};

interface Field {
  scene: Phaser.Scene;
  wind: Wind;
  bits: Bits;
  trees: readonly Tree[];
  level: readonly (readonly number[])[];
  season: Season;
  /** snow on the ground and the trees */
  snowy: boolean;
  region: "forest" | "snow";
  /** the hour's light and the day's weather, looked up now and then (SKY_MS) */
  sky: { hour: number; night: number; weather: Weather };
  hero: Phaser.GameObjects.Sprite;
  /** the way the hero looks */
  faces: HeroWalk["faces"];
}

type View = Phaser.Geom.Rectangle;
/** One of the field's doings: called every frame with the ms since the last. */
type Doing = (ms: number, view: View) => void;

const SKY_MS = 300;
const skyOver = (region: Field["region"]): Field["sky"] => ({
  hour: (GameState.minutes / 60) % 24,
  night: nightFactor(),
  weather: weatherToday(region),
});
const inView = (view: View, x: number, y: number, room = 0): boolean =>
  x > view.x - room && x < view.right + room && y > view.y - room && y < view.bottom + room;

// `act` every `lo`..`hi` ms, the first after a share of that
function every(lo: number, hi: number, act: (view: View) => void): Doing {
  let wait = between(0.2, 0.8) * hi;
  return (ms, view) => {
    wait -= ms;
    if (wait > 0) return;
    wait = between(lo, hi);
    act(view);
  };
}

// (what falls from one of the wall's is lost among the rest of it)
const someTree = ({ trees }: Field, view: View): Tree | undefined => {
  const seen = trees.filter((t) => !t.wall && inView(view, t.x, t.y));
  return seen.length ? pick(seen) : undefined;
};

// a spot in `tree`'s crown, and the y its foot stands on
function inCrown(tree: Tree): { x: number; y: number; foot: number } {
  const k = tree.small ? 0.5 : 1;
  return { x: tree.x + between(-20, 20) * k, y: tree.y + between(-24, 8) * k, foot: tree.y + 26 * k };
}

/** Every tree a gust's front reaches lets go of a few leaves, or of its snow. */
function shedding(f: Field): Doing {
  const kinds = SHED[f.season];
  return (_ms, view) => {
    // rough weather gusts one on another, and fills the air by itself: what
    // this adds to it is only seen on the trees
    const rough = f.sky.weather === "blizzard" || f.sky.weather === "storm" ? 0.4 : 1;
    for (const { from, to, strength } of f.wind.sweeps) {
      // a front goes on well past the view before it is forgotten
      if (from < view.x - TILE / 2 || to > view.right + TILE / 2) continue;
      for (const tree of f.trees) {
        if (tree.x > from || tree.x <= to || !inView(view, tree.x, tree.y, TILE / 2)) continue;
        if (f.snowy) {
          powderOff(f, tree, strength, rough);
          continue;
        }
        const n = Math.round((tree.small ? 1.6 : 4.5) * strength * (f.season === "autumn" ? 1.7 : 1) * rough + Math.random());
        for (let i = 0; i < n; i++) {
          const { x, y, foot } = inCrown(tree);
          const kind = pick(kinds);
          f.bits.add({
            kind,
            x,
            y,
            vx: -between(20, 90),
            vy: between(-26, 10),
            fall: kind === "seed" ? 9 : 26,
            light: kind === "seed" ? 0.7 : 0.55,
            life: between(2200, 3800),
            wait: between(0, 420),
            spin: between(6, 11),
            swing: 3,
            floor: foot + between(-6, 46),
          });
        }
      }
    }
  };
}

// powder blown out of a loaded crown: a puff or two, and flakes running before it
function powderOff({ bits }: Field, tree: Tree, strength: number, rough: number): void {
  const k = tree.small ? 0.5 : 1;
  bits.add({ kind: "powder", x: tree.x - 8 * k, y: tree.y - 14 * k, vx: -60, vy: 6, light: 0.3, life: 800, alpha: 0.5 * strength + 0.2 });
  const n = Math.round(5 * strength * k * rough + Math.random());
  for (let i = 0; i < n; i++) {
    const { x, y, foot } = inCrown(tree);
    bits.add({
      kind: "flake",
      x,
      y,
      vx: -between(40, 120),
      vy: between(-12, 18),
      fall: 34,
      light: 0.6,
      life: between(1100, 2000),
      wait: between(0, 300),
      spin: 5,
      floor: foot + between(-4, 40),
    });
  }
}

/**
 * Leaves caught in an eddy: they go round and up together for a few seconds as
 * it wanders off with the wind, then drop. Only on dry days: wet ones lie.
 */
function eddy(f: Field, kinds: readonly BitKind[], n: number): (view: View) => void {
  return (view) => {
    if (isWet(f.sky.weather)) return;
    const spot = openSpot(f, view);
    if (!spot) return;
    const life = between(3400, 4600);
    for (let i = 0; i < n; i++) {
      const lift = (i + 0.5) / n;
      f.bits.add({
        kind: pick(kinds),
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        life: life * between(0.8, 1),
        wait: 500 * lift,
        spin: between(7, 12),
        eddy: { x: spot.x, y: spot.y, turn: between(4.4, 5.6), reach: 6 + 21 * lift, lift: 58 * lift, start: i * 2.4, run: -34 },
      });
    }
  };
}

// open ground in the view, and for as far to its left as an eddy goes
function openSpot(f: Field, view: View, tries = 12): { x: number; y: number } | undefined {
  const open = (x: number, y: number): boolean => {
    const tile = f.level[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
    return tile !== undefined && tile !== T_TREE && tile !== T_WATER_A && tile !== T_WATER_B;
  };
  for (let i = 0; i < tries; i++) {
    const [x, y] = [between(view.x + TILE * 3, view.right - TILE), between(view.y + TILE * 2.5, view.bottom - TILE)];
    if ([0, 1, 2].every((n) => open(x - n * TILE, y) && open(x - n * TILE, y - TILE / 2))) return { x, y };
  }
  return undefined;
}

/** Snow running low over the ground, along with every gust and all through a blizzard. */
function spindrift(f: Field): Doing {
  let owed = 0;
  return (ms, view) => {
    // as much as the wind over the view carries
    const gust = Math.max(f.wind.gustAt(view.x + view.width * 0.25), f.wind.gustAt(view.centerX), f.wind.gustAt(view.right - 160));
    const blizzard = f.sky.weather === "blizzard" ? 0.35 : 0;
    owed += (ms / 1000) * (gust > 0.12 ? gust * 42 : 0) + (ms / 1000) * blizzard * 24;
    for (; owed >= 1; owed--) {
      const [x, y] = [between(view.x, view.right + 120), between(view.y + 90, view.bottom)];
      const push = Math.max(f.wind.gustAt(x), blizzard);
      if (push < 0.12 || isWater(f.level, x, y)) continue;
      f.bits.add({
        kind: Math.random() < 0.5 ? "driftA" : "driftB",
        x,
        y,
        vx: -between(190, 300) * (0.5 + push),
        vy: between(-3, 5),
        life: between(620, 1000),
        alpha: Math.min(1, 0.6 + 0.5 * push),
        low: true,
      });
    }
  };
}

const isWater = (level: Field["level"], x: number, y: number): boolean => {
  const tile = level[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
  return tile === T_WATER_A || tile === T_WATER_B;
};

/** A bough lets its snow go: clods drop, powder bursts at the foot, the tree springs back. */
function thud(f: Field): (view: View) => void {
  return (view) => {
    const tree = someTree(f, view);
    if (!tree) return;
    const k = tree.small ? 0.5 : 1;
    const foot = tree.y + 27 * k;
    const x = tree.x + between(-14, 14) * k;
    tree.kick = 3.4 * k;
    const land = (px: number, py: number): void => {
      // to both sides of the trunk: over its brown the powder went to mud
      for (const way of [-1, 1]) f.bits.add({ kind: "powder", x: px + way * 15 * k, y: py - 3, vx: way * 24, vy: -4, life: 820 });
      for (let i = 0; i < 7; i++) {
        const [vx, vy] = [between(-62, 62), -between(30, 80)];
        f.bits.add({ kind: i % 3 ? "flake" : "dust", x: px, y: py - 3, vx, vy, fall: 210, life: 800, spin: 6, floor: py + between(1, 6) });
      }
    };
    f.bits.add({ kind: "clod", x, y: tree.y - 8 * k, vx: 0, vy: 0, fall: 420, life: 1500, floor: foot, lands: land });
    for (let i = 0; i < 3; i++)
      f.bits.add({
        kind: i ? "flake" : "clod",
        x: x + between(-9, 9) * k,
        y: tree.y - between(0, 16) * k,
        vx: 0,
        vy: 0,
        fall: 380,
        life: 1300,
        wait: 60 + i * 70,
        floor: foot + between(-3, 3),
      });
  };
}

const splash =
  (f: Field) =>
  (x: number, y: number): void =>
    f.bits.add({ kind: "splash", x, y: y - 2, vx: 0, vy: 0, life: 200, low: true });

/** A drop off a tree's edge, where the last rain or the sun on its snow has left it wet. */
function dripping(f: Field): (view: View) => void {
  const lands = splash(f);
  return (view) => {
    const tree = someTree(f, view);
    if (!tree) return;
    const k = tree.small ? 0.5 : 1;
    f.bits.add({
      kind: "drop",
      x: tree.x + between(-19, 19) * k,
      y: tree.y + between(4, 12) * k,
      vx: 0,
      vy: 0,
      fall: 520,
      life: 1200,
      floor: tree.y + (27 + between(-3, 5)) * k,
      lands,
    });
  };
}

/** The sun on the snow: a cell of light here and there, more of them as the eye moves over it. */
function glints(f: Field): Doing {
  const key = "outdoor-glint";
  bakeGlint(f.scene, key);
  const seats = Array.from({ length: 12 }, () => ({
    image: f.scene.add.image(0, 0, key, 0).setDepth(5).setVisible(false),
    age: 0,
    life: 0,
  }));
  const bright = soft() ? 0.45 : 1;
  let owed = 0;
  let last = { x: 0, y: 0 };
  return (ms, view) => {
    const moved = Math.hypot(view.x - last.x, view.y - last.y);
    last = { x: view.x, y: view.y };
    const sunny = f.sky.weather === "clear" ? 1 - f.sky.night : 0;
    owed = Math.min(3, owed + sunny * ((ms / 1000) * 5 + (moved < 60 ? moved * 0.03 : 0)));
    for (const seat of seats) {
      if (!seat.life) {
        if (owed < 1) continue;
        owed--;
        const [x, y] = [between(view.x, view.right), between(view.y + 90, view.bottom)];
        if (f.level[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] !== 0) continue;
        seat.life = between(320, 620);
        seat.age = 0;
        seat.image.setPosition(Math.round(x), Math.round(y)).setVisible(true);
      }
      seat.age += ms;
      const t = seat.age / seat.life;
      if (t >= 1) {
        seat.life = 0;
        seat.image.setVisible(false);
      } else seat.image.setFrame(t > 0.3 && t < 0.65 ? 1 : 0).setAlpha(Math.sin(Math.PI * t) * bright);
    }
  };
}

// a cell, and a cell with four fainter about it: never as big as a star shard's
function bakeGlint(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const canvas = readableCanvas(12 * ART_PX, 5 * ART_PX);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dot = (x: number, y: number, a: number): void => {
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(x * ART_PX, y * ART_PX, ART_PX, ART_PX);
  };
  dot(2, 2, 0.95);
  dot(8, 2, 1);
  for (const [x, y] of [
    [7, 2],
    [9, 2],
    [8, 1],
    [8, 3],
  ])
    dot(x, y, 0.6);
  const texture = scene.textures.addCanvas(key, canvas);
  texture?.add(0, 0, 0, 0, 5 * ART_PX, 5 * ART_PX);
  texture?.add(1, 0, 6 * ART_PX, 0, 5 * ART_PX, 5 * ART_PX);
}

/** The sun runs over the ice of a pond, corner to corner. */
function iceLight(f: Field): (view: View) => void {
  const { level } = f;
  // each cell of the pond as far as its bank lets it be seen, and a gleam's half in from there
  const open: { x: number; y: number; left: number; right: number; top: number; foot: number }[] = [];
  level.forEach((row, y) => {
    row.forEach((_, x) => {
      const wet = (dx: number, dy: number): boolean => isWater(level, (x + dx) * TILE, (y + dy) * TILE);
      if (!wet(0, 0)) return;
      // a bank at a corner reaches in from both of its sides
      const dry = (dx: number, dy: number): boolean =>
        !wet(dx, dy) || (dx === 0 ? !wet(-1, dy) || !wet(1, dy) : !wet(dx, -1) || !wet(dx, 1));
      const [side, half] = [BANK_REACH.sides, 5 * ART_PX];
      open.push({
        x: (x + 0.5) * TILE,
        y: (y + 0.5) * TILE,
        left: x * TILE + (dry(-1, 0) ? side + half : 0),
        right: (x + 1) * TILE - (dry(1, 0) ? side + half : 0),
        top: y * TILE + (dry(0, -1) ? BANK_REACH.north + half : 0),
        foot: (y + 1) * TILE - (dry(0, 1) ? BANK_REACH.south + half : 0),
      });
    });
  });
  const bright = soft() ? 0.4 : 0.9;
  return (view) => {
    if (f.sky.weather !== "clear" || f.sky.night > 0.2) return;
    const seen = open.filter((c) => inView(view, c.x, c.y));
    const first = Math.min(...seen.map((c) => c.x + c.y));
    for (const { left, right, top, foot } of seen)
      for (let i = 0; i < 2; i++) {
        const [px, py] = [between(left, right), between(top, foot)];
        f.bits.add({
          kind: "gleam",
          x: px,
          y: py,
          vx: 0,
          vy: 0,
          life: 420,
          wait: Math.max(0, px + py - first) * 1.9,
          alpha: bright,
          low: true,
        });
      }
  };
}

/** The hero's breath in the cold of the night. */
function breath(f: Field): Doing {
  let wait = 1800;
  return (ms) => {
    wait -= ms;
    if (wait > 0 || f.sky.night < 0.5 || !f.hero.visible) return;
    wait = between(2600, 3400);
    // out of the mouth: off to the side the hero looks, or down before the
    // face; nothing of it shows from behind
    const way = f.faces();
    if (way === "up") return;
    const side = way === "left" ? -1 : way === "right" ? 1 : 0;
    const [x, y] = [f.hero.x + (side || -0.7) * 16, f.hero.y - 3];
    for (let i = 0; i < 2; i++)
      f.bits.add({ kind: "breath", x, y: y + i * 3, vx: (side || -0.8) * 15, vy: -6, light: 0.1, life: 1500, wait: i * 220, alpha: 0.9 });
  };
}

/** Spores off the mushrooms at night, over a glow no wider than their own clump. */
function mushroomLight(f: Field, caps: ReadonlyArray<{ x: number; y: number }>): Doing {
  const key = "outdoor-glow";
  bakeGlow(f.scene, key);
  // over the night's shade (90), which would put it out, and under the name tags (90.2)
  const glows = caps.map(({ x, y }) => f.scene.add.image(x, y, key).setDepth(90.1).setBlendMode("ADD").setVisible(false));
  const spores = every(500, 1100, (view) => {
    const near = caps.filter((c) => inView(view, c.x, c.y));
    if (!near.length || f.sky.night < 0.5) return;
    const { x, y } = pick(near);
    f.bits.add({ kind: "spore", x: x + between(-6, 6), y, vx: 0, vy: -between(9, 17), light: 0.12, life: 2400, spin: 1, swing: 4 });
  });
  let clock = 0;
  return (ms, view) => {
    clock += ms / 1000;
    const { night } = f.sky;
    glows.forEach((glow, i) => {
      const seen = night > 0.05 && inView(view, glow.x, glow.y, 20);
      if (glow.visible !== seen) glow.setVisible(seen);
      if (seen) glow.setAlpha(night * (0.4 + 0.12 * Math.sin(clock * 1.3 + i)));
    });
    spores(ms, view);
  };
}

function bakeGlow(scene: Phaser.Scene, key: string): void {
  if (scene.textures.exists(key)) return;
  const r = 9;
  const canvas = readableCanvas(r * 2 * ART_PX, r * 2 * ART_PX);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  for (let y = -r; y < r; y++)
    for (let x = -r; x < r; x++) {
      const step = Math.floor((1 - Math.hypot(x + 0.5, (y + 0.5) * 1.25) / r) * 4);
      if (step < 0) continue;
      ctx.fillStyle = `rgba(110,220,170,${[0.1, 0.18, 0.28, 0.36][step]})`;
      ctx.fillRect((x + r) * ART_PX, (y + r) * ART_PX, ART_PX, ART_PX);
    }
  scene.textures.addCanvas(key, canvas);
}

const [MIST_W, MIST_H, MISTS] = [250, 52, 4];

// The wood's mist, and the cold's over the snow: twice as thick and all white,
// or on that ground, under the night's shade, there was nothing to see.
const MIST = {
  damp: { rgb: "222,234,246", alphas: [0.05, 0.1, 0.15, 0.2, 0.24] },
  cold: { rgb: "255,255,255", alphas: [0.1, 0.2, 0.3, 0.4, 0.48] },
} as const;

// Banks of mist: long, flat, uneven along the top, in five steps of alpha
// close enough together that where two lie over each other no edge stands out.
function* bakeMist(scene: Phaser.Scene, key: string, { rgb, alphas }: (typeof MIST)[keyof typeof MIST]): Generator<void> {
  if (scene.textures.exists(key)) return;
  const canvas = readableCanvas(MIST_W * ART_PX, MIST_H * MISTS * ART_PX);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  for (let n = 0; n < MISTS; n++) {
    for (let x = 0; x < MIST_W; x++) {
      const across = Math.sin((Math.PI * (x + 0.5)) / MIST_W);
      // three waves of its own for each bank's top and foot
      const wave = (k: number): number =>
        Math.sin(x * 0.05 + dice(n, k) * 9) * 0.5 +
        Math.sin(x * 0.13 + dice(n, k + 1) * 9) * 0.3 +
        Math.sin(x * 0.31 + dice(n, k + 2) * 9) * 0.2;
      const half = MIST_H * 0.5 * across ** 0.8 * (0.6 + 0.4 * wave(1));
      const mid = MIST_H / 2 + 5 * wave(5);
      for (let y = 0; y < MIST_H; y++) {
        const d = 1 - Math.abs(y - mid) / Math.max(1, half);
        const step = Math.min(4, Math.floor(d * 5 * (0.35 + 0.65 * across) + 0.3 * wave(9)));
        if (d <= 0 || step < 0) continue;
        ctx.fillStyle = `rgba(${rgb},${alphas[step]})`;
        ctx.fillRect(x * ART_PX, (n * MIST_H + y) * ART_PX, ART_PX, ART_PX);
      }
    }
    yield;
  }
  const texture = scene.textures.addCanvas(key, canvas);
  for (let n = 0; n < MISTS; n++) texture?.add(n, 0, 0, n * MIST_H * ART_PX, MIST_W * ART_PX, MIST_H * ART_PX);
}

/** Banks of mist lying over the ground, under everyone who walks there: `thick` says how much, 0..1. */
function mist(f: Field, of: keyof typeof MIST, thick: () => number): Doing {
  const key = `outdoor-mist-${of}`;
  const banks: { image: Phaser.GameObjects.Image; run: number; own: number }[] = [];
  warmWork(f.scene, bakeMist(f.scene, key, MIST[of]), () => {
    for (let i = 0; i < 13; i++)
      banks.push({
        image: f.scene.add
          .image(0, 0, key, i % MISTS)
          .setDepth(6.5)
          .setFlipX(i % 2 > 0)
          .setVisible(false),
        run: between(5, 13),
        own: between(0.55, 0.95),
      });
    laid = false;
    shown = false;
  });
  let laid = false;
  let shown = false;
  return (ms, view) => {
    const now = thick();
    if (!laid && banks.length) {
      laid = true;
      for (const [i, { image }] of banks.entries())
        image.setPosition(view.x + ((i * 0.618) % 1) * view.width, view.y + 110 + (i * (view.height - 130)) / banks.length);
    }
    if (now > 0.02 !== shown) {
      shown = now > 0.02;
      for (const { image } of banks) image.setVisible(shown);
    }
    if (!shown) return;
    const [wide, high] = [view.width + MIST_W * ART_PX, view.height + MIST_H * ART_PX];
    for (const { image, run, own } of banks) {
      image.setAlpha(now * own);
      if (f.wind.calm) continue;
      image.x -= ((run + 60 * f.wind.gustAt(image.x)) * ms) / 1000;
      // out at one side of the view, in at the other
      const [dx, dy] = [image.x - view.centerX, image.y - view.centerY];
      if (Math.abs(dx) > wide / 2) image.x -= Math.sign(dx) * wide;
      if (Math.abs(dy) > high / 2) image.y -= Math.sign(dy) * high;
    }
  };
}

// how much of a mist hour it is: in from `from`, whole between `full` and
// `less`, gone by `to`
const spell = (hour: number, from: number, full: number, less: number, to: number): number =>
  Math.max(0, Math.min(1, (hour - from) / (full - from), (to - hour) / (to - less)));

/**
 * Sets a field's weather going, over the wind Ambient.ts raised in it. After
 * the map, its dressing and the hero are up: `layers` and `level` are the
 * map's, `skin` its tiles.
 */
export function addOutdoor(
  scene: Phaser.Scene,
  region: "forest" | "snow",
  {
    layers,
    level,
    skin,
    hero,
    faces,
  }: {
    layers: TileLayers;
    level: readonly (readonly number[])[];
    skin: TileSkin | undefined;
    hero: Phaser.GameObjects.Sprite;
    faces: HeroWalk["faces"];
  },
): void {
  const wind = windIn(scene);
  if (!wind || !skin) return;
  const snowy = region === "snow" || seasonLook(region) === "winter";
  const season = seasonToday();
  const { trees, mushrooms } = addSway(scene, wind, { layers, level, tiles: skin.tiles, season, laden: snowy });
  const bits = new Bits(scene, (x) => -BLOW * wind.at(x));
  const f: Field = { scene, wind, bits, trees, level, season, snowy, region, sky: skyOver(region), hero, faces };

  // what must see every frame (a gust's front, a drift of mist), and the rest,
  // every other
  const doings: Doing[] = [];
  const slow: Doing[] = [];
  const wetOut = isWet(weatherOn(econDay() - 1, region));
  // (a blizzard leaves none of the cold's lying)
  if (snowy) doings.push(mist(f, "cold", () => (f.sky.weather === "blizzard" ? 0 : 0.8 * f.sky.night)));
  else {
    const damp = wetOut || isWet(f.sky.weather) ? 1 : 0.75;
    doings.push(mist(f, "damp", () => damp * spell(f.sky.hour, 3.5, 5, 7, 9)));
  }
  if (!calm()) {
    doings.push(shedding(f));
    if (snowy) {
      const drip = dripping(f);
      slow.push(
        spindrift(f),
        every(5000, 11000, thud(f)),
        glints(f),
        breath(f),
        every(20000, 38000, eddy(f, ["dust", "flake", "dust"], 20)),
        every(7000, 13000, iceLight(f)),
        // by a clear day's sun
        every(700, 1600, (view) => {
          if (f.sky.weather === "clear" && f.sky.hour > 9 && f.sky.hour < 17) drip(view);
        }),
      );
    } else {
      if (season === "autumn") slow.push(every(11000, 22000, eddy(f, SHED.autumn, 14)));
      if (season === "spring") slow.push(every(22000, 40000, eddy(f, ["petal"], 12)));
      if (mushrooms.length) slow.push(mushroomLight(f, mushrooms));
      const drip = dripping(f);
      slow.push(
        every(90, 260, (view) => {
          if (isWet(f.sky.weather) || (wetOut && Math.random() < 0.4)) drip(view);
        }),
      );
    }
  }

  let looked = 0;
  let owed = 0;
  let odd = false;
  const step = (_time: number, delta: number): void => {
    const view = scene.cameras.main.worldView;
    if (!view.width) return;
    const ms = Math.min(delta, 100);
    looked += ms;
    if (looked > SKY_MS) {
      looked = 0;
      f.sky = skyOver(region);
    }
    for (const doing of doings) doing(ms, view);
    owed += ms;
    odd = !odd;
    if (odd) {
      for (const doing of slow) doing(owed, view);
      owed = 0;
    }
    bits.step(ms);
  };
  scene.events.on("update", step);
  scene.events.once("shutdown", () => scene.events.off("update", step));
}
