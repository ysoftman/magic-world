import Phaser from "phaser";
import { Pad } from "../fxPad";
import { ART_PX, readableCanvas } from "../pixelart";

// The loose pieces of a field's moments (momentFx.ts): coins, twinkles, dust,
// that fly, fall, bounce and home in on a hero who keeps walking, which no
// baked sheet can. A scene has one lot of them: images used over and over, all
// off one small texture, moved by one listener that is there only while any
// are up.

export type BitArt = "coin" | "twinkle" | "mote" | "dust" | "star" | "drop";

export interface BitSpec {
  art: BitArt;
  /** where it is over the ground, and how high off it */
  x: number;
  y: number;
  z?: number;
  /** px a second; `vz` is up */
  vx?: number;
  vy?: number;
  vz?: number;
  /** px a second², pulling `z` down; the ground stops it */
  g?: number;
  /** what the ground gives back of its fall, 0..1 */
  bounce?: number;
  /** the share of its speed over the ground lost a second, as e^-drag */
  drag?: number;
  ms: number;
  /** ms before it shows */
  wait?: number;
  /** ms a frame, over and over from any of them; without it the frames are spread over its life */
  spin?: number;
  /** the last share of its life it fades out over (0.3); 0 keeps it whole */
  fade?: number;
  tint?: number;
  alpha?: number;
  depth?: number;
  /** flown to over its last `homeMs`, `homeUp` px over that point */
  home?: { readonly x: number; readonly y: number };
  homeMs?: number;
  homeUp?: number;
  /** carried along: its place counts from here */
  on?: { readonly x: number; readonly y: number };
  done?: (x: number, y: number) => void;
}

interface Bit extends BitSpec {
  img: Phaser.GameObjects.Image;
  age: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  frames: number;
  first: number;
  // where it set off home from
  fromX: number;
  fromY: number;
  homing: boolean;
}

const KEY = "moment-bits";
// cells a frame, odd: the middle one is the bit's place
const CELL = 11;
const MID = (CELL - 1) / 2;
// past this a new one is let go: a moment on top of a moment, never a hundred images
const MOST = 140;

const COLORS: Record<string, number> = {
  o: 0x4a2c0a,
  d: 0xb8731a,
  g: 0xf0a92b,
  y: 0xffd95c,
  w: 0xfff6c9,
  b: 0x7cc4f5,
  s: 0xe8f6ff,
  n: 0x1e3a5f,
};
const COIN_FACE = ["..ooo..", ".oywgo.", "oywygdo", "oyygygo", "oyyyygo", ".ogggo.", "..ooo.."];
const COIN_TURN = ["..ooo..", ".oywgo.", ".oywgo.", ".oygdo.", ".oyygo.", ".oyggo.", "..ooo.."];
const COIN_EDGE = ["...o...", "..owo..", "..oyo..", "..oyo..", "..oyo..", "..ogo..", "...o..."];
const flip = (rows: readonly string[]): string[] => rows.map((r) => [...r].reverse().join(""));
const STAR = ["....o....", "...owo...", "...oyo...", "ooooyoooo", "owyyyyygo", ".ooyyyoo.", "..oyyyo..", ".oygogyo.", ".ooo.ooo."];
/** The star of the "star" bit laid on another's frame, in its shade as `far`. */
export function drawStar(p: Pad, x: number, y: number, far = false): void {
  STAR.forEach((row, dy) => {
    [...row].forEach((c, dx) => {
      if (c !== ".") p.px(x + dx - 4, y + dy - 4, COLORS[far ? (SHADED[c] ?? c) : c]);
    });
  });
}
const SHADED: Record<string, string> = { y: "g", w: "y", g: "d" };
const DROP = ["..n..", ".nsn.", ".nbn.", "nsbbn", "nbbbn", ".nnn."];

const grid =
  (rows: readonly string[]) =>
  (p: Pad): void => {
    const [dx, dy] = [(rows[0].length - 1) / 2, (rows.length - 1) / 2];
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== ".") p.px(x - dx, y - dy, COLORS[row[x]]);
    });
  };
// a four-pointed glint, its arms `arm` cells long and thinning to their tips
const glint =
  (arm: number, core: number) =>
  (p: Pad): void => {
    for (let i = arm; i > 0; i--)
      for (const [x, y] of [
        [i, 0],
        [-i, 0],
        [0, i],
        [0, -i],
      ])
        p.px(x, y, 0xffffff, i > arm * 0.6 ? 0.55 : 1);
    p.disc(0, 0, core, 0xffffff);
  };
// a puff of a few lumps, each [x, y, radius], lit from the upper left. It ends
// as wisps blown apart: hollowed out instead, several together read as beads
const puff =
  (...lumps: ReadonlyArray<readonly [number, number, number]>) =>
  (p: Pad): void => {
    for (const [x, y, r] of lumps) p.disc(x, y + 0.5, r, 0xb4b4b4);
    for (const [x, y, r] of lumps) if (r > 1) p.disc(x - 0.4, y - 0.3, r - 0.6, 0xffffff);
  };

const ART: Record<BitArt, Array<(p: Pad) => void>> = {
  coin: [grid(COIN_FACE), grid(COIN_TURN), grid(COIN_EDGE), grid(flip(COIN_TURN))],
  // in white, for a tint
  twinkle: [glint(0, 0.6), glint(1, 0.6), glint(3, 1), glint(4, 1), glint(2, 0.6), glint(1, 0.6), glint(0, 0.6)],
  mote: [glint(1, 1), glint(1, 0.6), glint(0, 0.6)],
  dust: [
    puff([0, 0, 1.5]),
    puff([-0.6, 0.4, 2], [1.4, -0.4, 1.5]),
    puff([-1.2, 0.8, 2.3], [1.6, 0.4, 2.1], [0, -1.4, 1.8]),
    puff([-1.8, 0.6, 2], [2, 0, 1.9], [-0.2, -2, 1.6]),
    puff([-2.6, 0.2, 1.4], [2.6, -0.6, 1.5], [-0.2, -2.8, 1.1]),
    puff([-3.2, -0.4, 0.8], [3.2, -1.4, 1], [0, -3.6, 0.6]),
  ],
  star: [grid(STAR)],
  drop: [grid(DROP)],
};

function bake(scene: Phaser.Scene): void {
  if (scene.textures.exists(KEY)) return;
  const all = Object.entries(ART).flatMap(([art, frames]) => frames.map((draw, i) => ({ name: `${art}${i}`, draw })));
  // a clear texel between frames, as a sheet's (fxKit.ts)
  const canvas = readableCanvas(all.length * (CELL + 1), CELL);
  const ctx = canvas.getContext("2d");
  const pad = new Pad(CELL, CELL, MID, MID);
  all.forEach(({ draw }, i) => {
    pad.clear();
    draw(pad);
    ctx?.putImageData(new ImageData(pad.data, CELL, CELL), i * (CELL + 1), 0);
  });
  const tex = scene.textures.addCanvas(KEY, canvas);
  all.forEach(({ name }, i) => {
    tex?.add(name, 0, i * (CELL + 1), 0, CELL, CELL);
  });
}

// onto the map's own cells: what moves slowly would shimmer between them
const snap = (v: number): number => Math.round(v / ART_PX) * ART_PX;

export class Bits {
  private readonly scene: Phaser.Scene;
  private readonly live: Bit[] = [];
  private readonly free: Phaser.GameObjects.Image[] = [];
  private running = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    bake(scene);
  }

  /** Makes `n` images ahead, one a step: the first chest otherwise made all of its own in the frame it opened. */
  *stock(n: number): Generator<void> {
    while (this.free.length < n) {
      this.free.push(this.make().setVisible(false));
      yield;
    }
  }

  private make(): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, KEY).setScale(ART_PX);
  }

  add(spec: BitSpec): void {
    if (this.live.length >= MOST) return;
    const img = this.free.pop() ?? this.make();
    img
      .setFrame(`${spec.art}0`)
      .setTint(spec.tint ?? 0xffffff)
      .setDepth(spec.depth ?? 10.6)
      .setAlpha(spec.alpha ?? 1)
      .setFlipX(spec.art === "dust" && Math.random() < 0.5)
      .setVisible(false);
    this.live.push({
      ...spec,
      img,
      age: -(spec.wait ?? 0),
      z: spec.z ?? 0,
      vx: spec.vx ?? 0,
      vy: spec.vy ?? 0,
      vz: spec.vz ?? 0,
      frames: ART[spec.art].length,
      first: spec.spin ? Math.floor(Math.random() * ART[spec.art].length) : 0,
      fromX: 0,
      fromY: 0,
      homing: false,
    });
    if (this.running) return;
    this.running = true;
    // after the hero has moved, so what it carries or draws in keeps to it
    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.step);
  }

  /** Lets go of everything: the scene's images go with the scene. */
  end(): void {
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.step);
    this.running = false;
    this.live.length = 0;
    this.free.length = 0;
  }

  private readonly step = (_time: number, delta: number): void => {
    // a long frame (a load, a tab come back to) moves them one step, not across the map
    const ms = Math.min(delta, 50);
    const dt = ms / 1000;
    let kept = 0;
    // what a `done` adds lands behind the ones left to look at, and is looked at too
    for (const b of this.live) {
      b.age += ms;
      if (b.age < 0 || this.move(b, dt)) this.live[kept++] = b;
      else {
        this.free.push(b.img.setVisible(false));
        b.done?.(b.img.x, b.img.y);
      }
    }
    this.live.length = kept;
    if (kept > 0) return;
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.step);
    this.running = false;
  };

  // a frame of one that shows; false once its life is over
  private move(b: Bit, dt: number): boolean {
    if (b.age >= b.ms) return false;
    const { img } = b;
    const homeMs = b.home ? (b.homeMs ?? 260) : 0;
    let [x, y] = [0, 0];
    if (b.home && b.age > b.ms - homeMs) {
      if (!b.homing) {
        b.homing = true;
        [b.fromX, b.fromY] = [b.x, b.y - b.z];
      }
      const t = 1 - (b.ms - b.age) / homeMs;
      const k = t * t;
      x = b.fromX + (b.home.x - b.fromX) * k;
      y = b.fromY + (b.home.y - (b.homeUp ?? 0) - b.fromY) * k;
    } else {
      const slow = b.drag ? Math.exp(-b.drag * dt) : 1;
      b.vx *= slow;
      b.vy *= slow;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vz -= (b.g ?? 0) * dt;
      b.z += b.vz * dt;
      if (b.g && b.z < 0) {
        b.z = 0;
        b.vz = Math.abs(b.vz) * (b.bounce ?? 0);
        // it scrapes along where it lands
        b.vx *= 0.6;
        b.vy *= 0.6;
        if (b.vz < 30) b.vz = 0;
      }
      x = b.x + (b.on?.x ?? 0);
      y = b.y - b.z + (b.on?.y ?? 0);
    }
    const u = b.age / b.ms;
    const frame = b.spin ? (b.first + Math.floor(b.age / b.spin)) % b.frames : Math.min(b.frames - 1, Math.floor(u * b.frames));
    const fade = b.fade ?? 0.3;
    img
      .setPosition(snap(x), snap(y))
      .setFrame(`${b.art}${frame}`)
      .setAlpha((b.alpha ?? 1) * (fade > 0 ? Math.min(1, (1 - u) / fade) : 1))
      .setVisible(true);
    return true;
  }
}

/** A cloud of `n` puffs of dust going out along the ground from `spec`'s place, about `speed` px a second, no two alike. */
export function cloud(bits: Bits, n: number, speed: number, spec: Omit<BitSpec, "art" | "vx" | "vy">): void {
  for (let i = 0; i < n; i++) {
    const a = ((i + Math.random() * 0.9) / n) * Math.PI * 2;
    const v = speed * (0.45 + Math.random() * 0.75);
    bits.add({
      drag: 5,
      ...spec,
      art: "dust",
      x: spec.x + Math.cos(a) * 5,
      y: spec.y + Math.sin(a) * 3,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.5,
      vz: (spec.vz ?? 0) * (0.5 + Math.random()),
      ms: spec.ms * (0.75 + Math.random() * 0.5),
    });
  }
}

const lots = new WeakMap<Phaser.Scene, Bits>();

/** The scene's bits, made when first asked for and gone at its end. */
export function bitsOf(scene: Phaser.Scene): Bits {
  let bits = lots.get(scene);
  if (!bits) {
    const made = new Bits(scene);
    lots.set(scene, made);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      made.end();
      lots.delete(scene);
    });
    bits = made;
  }
  return bits;
}
