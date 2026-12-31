import Phaser from "phaser";
import { warmWork } from "../fx";
import { Pad } from "../fxPad";
import { readableCanvas } from "../pixelart";
import { calm, soft } from "./fxKit";
import {
  BIT_FRAMES,
  BITS,
  BULBS,
  bitBoard,
  bulbAt,
  DISC_R,
  Disc,
  FRAME_R,
  frameBoard,
  lookOf,
  NEEDLE_FRAMES,
  NEEDLE_UP,
  Needle,
  needleBoard,
  paintBit,
  paintFrame,
  paintNeedle,
  paintRays,
  paintSheen,
  RAYS,
  type Share,
  sheenBoard,
  spinWay,
  turnFor,
  type Wedge,
  wayTo,
  wedgeAt,
  wedgesOf,
} from "./wheelArt";

// The LUCKY WHEEL's wheel on the screen: the frame, the disc redrawn at the
// angle it has turned to (wheelArt.ts Disc), the needle, the bulbs, and what
// flies when it lands. LuckyWheel.ts rolls the outcome; this only shows it.

// Between the panel's fill (151) and its words (152), as every panel's effects.
const DEPTH = {
  rays: 151.5,
  frame: 151.6,
  disc: 151.61,
  shade: 151.62,
  lit: 151.63,
  sheen: 151.64,
  bulb: 151.65,
  needle: 151.66,
  bit: 151.7,
};

const KEYS = { frame: "wheel-frame", sheen: "wheel-sheen", needle: "wheel-needle", bits: "wheel-bits", rays: "wheel-rays" };
const LIVE = { disc: "wheel-disc", shade: "wheel-shade", lit: "wheel-lit" };

// a spin's way, at least, in turns: up to one more to reach its wedge
const LEAST_WAY = 1.2;
// the wheel rolls in to rest as the panel opens
const ROLL_MS = 700;
const ROLL_WAY = 0.3;
const SETTLE_MS = 200;

const WARM = 0xffdc80;
const CLOVER = 0x9df08a;
const RAINBOW = [0xff7b9c, 0xffb347, 0xfff27a, 0x8cf08a, 0x7ad0ff, 0xc79bff];
const PAPER = [0xf472b6, 0xffd166, 0x5fd38a, 0x6fb1ff, 0xffffff];
/** When a win's first coin reaches the purse, and how far apart they come, ms. */
export const COIN_MS = 420;
export const COIN_GAP = 30;
/** The coins a win throws, by its multiplier. */
export const coinsFor = (mult: number): number => (mult >= 5 ? 24 : mult > 1 ? 9 : 3);

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
type Point = { x: number; y: number };

// one small piece in flight: `move` puts it where it is at `t` (0..1) of its life
interface Bit {
  image: Phaser.GameObjects.Image;
  born: number;
  life: number;
  move: (image: Phaser.GameObjects.Image, t: number) => void;
  done?: () => void;
}

interface Parts {
  frame: Phaser.GameObjects.Image;
  disc: Phaser.GameObjects.Image;
  shade: Phaser.GameObjects.Image;
  lit: Phaser.GameObjects.Image;
  sheen: Phaser.GameObjects.Image;
  needle: Phaser.GameObjects.Image;
  bulbs: Phaser.GameObjects.Image[];
  rays?: Phaser.GameObjects.Image;
}

// A sheet of `frames` drawings on boards like `make`'s, a piece a next(); in once all are drawn.
function* bakeSheet(
  scene: Phaser.Scene,
  key: string,
  make: () => Pad,
  frames: number,
  paint: (p: Pad, frame: number) => Iterable<void> | void,
): Generator<void, void> {
  if (scene.textures.exists(key)) return;
  const p = make();
  // a clear texel between frames
  const canvas = readableCanvas(frames * (p.w + 1), p.h);
  const ctx = canvas.getContext("2d");
  for (let f = 0; f < frames; f++) {
    p.clear();
    const work = paint(p, f);
    if (work) yield* work;
    ctx?.putImageData(new ImageData(p.data, p.w, p.h), f * (p.w + 1), 0);
    yield;
  }
  const texture = scene.textures.addCanvas(key, canvas);
  for (let f = 0; f < frames; f++) texture?.add(f, 0, f * (p.w + 1), 0, p.w, p.h);
}

// a picture redrawn as it changes: its texels, and the upload that shows them
interface Live {
  texels: Uint32Array;
  show: () => void;
}
const lives = new Map<string, Live>();
function liveOf(scene: Phaser.Scene, key: string, size: number): Live {
  const known = lives.get(key);
  if (known && scene.textures.exists(key)) return known;
  const canvas = readableCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const image = new ImageData(size, size);
  const texture = scene.textures.addCanvas(key, canvas);
  const live = {
    texels: new Uint32Array(image.data.buffer),
    show: () => {
      ctx?.putImageData(image, 0, 0);
      texture?.refresh();
    },
  };
  lives.set(key, live);
  return live;
}

// the disc last painted, kept from one visit to town to the next
let painted: { table: readonly Share[]; disc: Disc } | undefined;

export class WheelView {
  private readonly scene: Phaser.Scene;
  private readonly x: number;
  private readonly y: number;
  private readonly box: Box;
  private table: readonly Share[] = [];
  private lucky = false;
  private wedges: Wedge[] = [];
  private disc?: Disc;
  private parts?: Parts;
  private open = false;
  // the table a disc is being painted for now
  private baking?: readonly Share[];

  private turn = 0;
  private readonly needle = new Needle();
  // under way: from where, how far, since when and how long; a spin or the roll in
  private run?: { from: number; way: number; start: number; ms: number; spin: boolean };
  private landed?: { mult: number; light: number; at: number; over?: number };
  private last = 0;
  private stale = true;
  private sparkAt = 0;
  private glintAt = 0;
  private bits: Bit[] = [];
  private readonly spare: Phaser.GameObjects.Image[] = [];

  /** The wheel's middle on (x, y); what flies stays inside `box`, the panel. */
  constructor(scene: Phaser.Scene, x: number, y: number, box: Box) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.box = box;
  }

  show(table: readonly Share[], lucky: boolean): void {
    this.open = true;
    this.last = this.scene.time.now;
    this.landed = undefined;
    this.needle.rest();
    this.use(table, lucky);
    if (!calm()) this.run = { from: this.turn - ROLL_WAY, way: ROLL_WAY, start: this.last, ms: ROLL_MS, spin: false };
    this.stale = true;
    this.reveal();
  }

  hide(): void {
    this.open = false;
    this.run = undefined;
    for (const b of this.bits) this.retire(b.image);
    this.bits = [];
    this.setVisible(false);
  }

  destroy(): void {
    this.hide();
    if (this.parts) for (const p of this.all()) p.destroy();
    for (const s of this.spare) s.destroy();
    this.spare.length = 0;
    this.parts = undefined;
  }

  /** The place in the table of the outcome under the needle. */
  under(): number {
    return wedgeAt(this.wedges, this.turn).kind;
  }

  /**
   * Turns the wheel to stop on `kind` in `ms`, `coins` flying from `from` into
   * its hub; returns how long it takes: nothing at all where less motion is
   * asked for, the wheel standing at its wedge at once.
   */
  spin(table: readonly Share[], lucky: boolean, kind: number, ms: number, from: Point, coins: number): number {
    this.use(table, lucky);
    this.landed = undefined;
    const to = turnFor(this.wedges, kind, Math.random(), Math.random());
    this.stale = true;
    if (calm()) {
      this.run = undefined;
      this.turn = to;
      return 0;
    }
    this.run = { from: this.turn, way: wayTo(this.turn, to, LEAST_WAY), start: this.scene.time.now, ms, spin: true };
    for (let i = 0; i < coins; i++) this.toss(from, { x: this.x, y: this.y }, i * 45, 200, 34, i === coins - 1);
    return ms;
  }

  /** The wheel has stopped on `kind`: its wedge lit, and what a `mult` win or bust throws; coins go to `purse`. */
  land(kind: number, purse: Point): void {
    const { name, mult } = this.table[kind];
    if (this.run) this.turn = this.run.from + this.run.way;
    this.run = undefined;
    this.landed = { mult, light: lookOf(name).light, at: this.scene.time.now };
    this.spot();
    if (calm() || !this.parts) return;
    if (!mult) {
      this.smoke();
      return;
    }
    for (let i = 0; i < coinsFor(mult); i++) {
      const start = { x: this.x + spread(22), y: this.y - 96 + spread(34) };
      this.toss(
        start,
        { x: purse.x + spread(40), y: purse.y + spread(8) },
        i * COIN_GAP,
        COIN_MS + Math.random() * 90,
        36 + Math.random() * 26,
        i % 3 === 0,
      );
    }
    if (mult > 1) this.burst(mult >= 5 ? 26 : 14);
    if (mult >= 5) {
      this.fountain();
      this.poppers();
    }
  }

  // the landed wedge's light drawn where it stopped; again from bake(), for a
  // spin that was over before the wheel was painted
  private spot(): void {
    const { scene, disc, parts, landed } = this;
    if (!disc || !parts || !landed) return;
    const [shade, lit] = [liveOf(scene, LIVE.shade, disc.size), liveOf(scene, LIVE.lit, disc.size)];
    disc.spot(shade.texels, lit.texels, wedgeAt(this.wedges, this.turn), this.turn);
    shade.show();
    lit.show();
    parts.lit.setTint(landed.light);
  }

  /** The result has been read: the wheel back to waiting. */
  settle(): void {
    if (this.landed) this.landed.over = this.scene.time.now;
  }

  update(now: number): void {
    if (!this.open) return;
    const dt = Math.min(100, Math.max(0, now - this.last)) / 1000;
    this.last = now;
    const before = this.turn;
    if (this.run) {
      const { from, way, start, ms, spin } = this.run;
      const u = Math.min(1, (now - start) / ms);
      this.turn = from + way * (spin ? spinWay(u) : 1 - (1 - u) ** 3);
      if (u >= 1) {
        this.run = undefined;
        this.turn -= Math.floor(this.turn);
      }
    }
    if (!this.parts) return;
    const gone = this.run ? this.turn - before : 0;
    // the first frame of a roll or a spin starts where it stood
    const going = gone > 0 && gone < 0.5;
    const lean = this.needle.lean;
    if (going || !this.needle.still()) this.needle.step(this.wedges, this.turn - (going ? gone : 0), this.turn, dt);
    else this.needle.rest();
    this.parts.needle.setFrame(this.needle.frame());
    if (this.run?.spin && lean - this.needle.lean > 0.12 && now > this.sparkAt) this.strike(now);
    if (this.disc && (gone || this.stale)) {
      const live = liveOf(this.scene, LIVE.disc, this.disc.size);
      this.disc.draw(live.texels, this.turn, going ? gone : 0);
      live.show();
      // once more when it stops, sharp
      this.stale = gone !== 0;
    }
    this.light(now);
    this.fly(now);
  }

  /* ------------------------------------------------------------ the parts */

  private use(table: readonly Share[], lucky: boolean): void {
    if (table !== this.table) {
      this.table = table;
      this.lucky = lucky;
      this.wedges = wedgesOf(table);
      this.disc = painted?.table === table ? painted.disc : undefined;
      this.setVisible(false);
    }
    if (this.disc && this.parts) return;
    if (this.baking !== table) this.bake(table);
  }

  // Painted over the next frames of the panel's opening, not in the town's
  // create: a panel never opened paints nothing. The panel is up and works
  // meanwhile, and the wheel fades in where it has turned to by then.
  private bake(table: readonly Share[]): void {
    this.baking = table;
    const { scene, lucky } = this;
    let disc = this.disc;
    const work = function* (): Generator<void, void> {
      yield* bakeSheet(scene, KEYS.frame, frameBoard, 1, paintFrame);
      yield* bakeSheet(scene, KEYS.sheen, sheenBoard, 1, paintSheen);
      yield* bakeSheet(scene, KEYS.needle, needleBoard, NEEDLE_FRAMES, paintNeedle);
      yield* bakeSheet(scene, KEYS.bits, bitBoard, BIT_FRAMES, paintBit);
      if (disc) return;
      const fresh = new Disc(table, lucky);
      yield;
      yield* fresh.paint();
      disc = fresh;
    };
    warmWork(
      scene,
      work(),
      () => {
        this.baking = undefined;
        if (disc) painted = { table, disc };
        // the day turned over meanwhile: another table's is on its way
        if (this.table !== table) return;
        this.disc = disc;
        this.parts ??= this.build();
        this.stale = true;
        this.spot();
        this.reveal(true);
      },
      true,
    );
    warmWork(
      scene,
      bakeSheet(scene, KEYS.rays, () => new Pad(RAYS.w, RAYS.h, RAYS.ox, RAYS.oy), RAYS.frames, paintRays),
      () => {},
    );
  }

  private build(): Parts {
    const { scene, x, y } = this;
    for (const key of Object.values(LIVE)) liveOf(scene, key, DISC_R * 2);
    const part = (key: string, depth: number, frame?: number): Phaser.GameObjects.Image =>
      scene.add.image(x, y, key, frame).setScrollFactor(0).setDepth(depth).setVisible(false);
    const board = needleBoard();
    return {
      frame: part(KEYS.frame, DEPTH.frame),
      disc: part(LIVE.disc, DEPTH.disc),
      shade: part(LIVE.shade, DEPTH.shade).setAlpha(0),
      lit: part(LIVE.lit, DEPTH.lit).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD),
      sheen: part(KEYS.sheen, DEPTH.sheen),
      needle: part(KEYS.needle, DEPTH.needle, this.needle.frame())
        .setPosition(x, y - NEEDLE_UP)
        .setOrigin(board.ox / board.w, board.oy / board.h),
      bulbs: Array.from({ length: BULBS }, (_, i) => {
        const [bx, by] = bulbAt(i);
        return part(KEYS.bits, DEPTH.bulb, BITS.bulbOff).setPosition(x + bx, y + by);
      }),
    };
  }

  private all(): Phaser.GameObjects.Image[] {
    const p = this.parts;
    if (!p) return [];
    return [p.frame, p.disc, p.shade, p.lit, p.sheen, p.needle, ...p.bulbs, ...(p.rays ? [p.rays] : [])];
  }

  private setVisible(on: boolean): void {
    for (const p of this.all()) p.setVisible(on);
  }

  // shown once painted; `fade` for a panel that was up before its wheel
  private reveal(fade = false): void {
    if (!this.open || !this.disc || !this.parts) return;
    this.setVisible(true);
    const { frame, disc, sheen, needle, bulbs, shade, lit, rays } = this.parts;
    // light() brings these up; one shut away in mid-win would show for a frame
    for (const p of [shade, lit, rays]) p?.setAlpha(0);
    if (!fade || calm()) return;
    const targets = [frame, disc, sheen, needle, ...bulbs];
    for (const t of targets) t.setAlpha(0);
    this.scene.tweens.add({ targets, alpha: 1, duration: 160 });
  }

  /* ------------------------------------------------------------ its lights */

  private light(now: number): void {
    const p = this.parts;
    if (!p) return;
    const { landed, run } = this;
    // how much of the landing's light is left, and how long it has been on
    const left = !landed ? 0 : landed.over === undefined ? 1 : Math.max(0, 1 - (now - landed.over) / SETTLE_MS);
    const t = landed ? now - landed.at : 0;
    if (landed && !left) this.landed = undefined;
    p.shade.setAlpha(left * (calm() ? 1 : Math.min(1, t / 140)));
    p.lit.setAlpha(left * this.pulse(t));
    const jackpot = landed && landed.mult >= 5;
    if (jackpot && !p.rays && this.scene.textures.exists(KEYS.rays))
      p.rays = this.scene.add
        .image(this.x, this.y, KEYS.rays, 0)
        .setOrigin(RAYS.ox / RAYS.w, RAYS.oy / RAYS.h)
        .setScale(2)
        .setScrollFactor(0)
        .setDepth(DEPTH.rays)
        .setBlendMode(Phaser.BlendModes.ADD);
    if (p.rays) {
      p.rays.setVisible(!!jackpot).setAlpha(jackpot ? left * Math.min(1, t / 200) * (soft() ? 0.45 : 0.9) : 0);
      if (jackpot && !calm()) p.rays.setFrame(Math.floor(t / 70) % RAYS.frames);
    }
    const u = run?.spin ? spinWay((now - run.start) / run.ms) : 0;
    p.bulbs.forEach((b, i) => {
      const tint = this.bulb(i, now, landed?.over === undefined ? t : -1, u);
      if (tint) b.setFrame(BITS.bulbOn).setTint(tint);
      else b.setFrame(BITS.bulbOff).clearTint();
    });
    if (!landed && !run && now > this.glintAt && !calm()) {
      // now and then a glint: on the JACKPOT's star, or the frame's gold
      const first = !this.glintAt;
      this.glintAt = now + 900 + Math.random() * 900;
      if (!first) this.idleGlint();
    }
  }

  // the landed wedge's own light, `t` ms on
  private pulse(t: number): number {
    const mult = this.landed?.mult ?? 0;
    if (!mult) return 0;
    if (soft()) return 0.35;
    if (mult === 1) return 0.8 * Math.max(0, 1 - t / 500);
    // under three a second
    const beat = 0.5 + 0.5 * Math.cos((t / 420) * 2 * Math.PI);
    return mult >= 5 ? 0.3 + 0.55 * beat : Math.max(0.2, 0.75 * beat * (1 - t / 1500));
  }

  // bulb `i`'s colour, 0 for out: `t` ms into a landing (-1 with it over), `u` of the way through a spin
  private bulb(i: number, now: number, t: number, u: number): number {
    const own = this.lucky && i % 2 ? CLOVER : WARM;
    const landed = t >= 0 ? this.landed : undefined;
    // how far from the needle, either way round
    const far = Math.min(i, BULBS - 1 - i);
    if (landed) {
      const { mult, light } = landed;
      if (!mult) return !calm() && t < far * 32 ? own : 0;
      if (mult === 1) return calm() || t > far * 22 ? light : own;
      // colours change places rather than bulbs go dark and light
      const beat = calm() ? 0 : Math.floor(t / (mult >= 5 ? 90 : 190));
      return mult >= 5 ? RAINBOW[(i + RAINBOW.length * 99 - beat) % RAINBOW.length] : (i + beat) % 2 ? light : WARM;
    }
    if (calm()) return i % 2 ? 0 : WARM;
    // lights running round: with the wheel, or slowly while it waits
    const at = u > 0 && !soft() ? Math.floor(u * 22) : Math.floor(now / 420);
    return (i + 300 - (at % 300)) % 3 ? 0 : own;
  }

  /* --------------------------------------------------------- what flies */

  private bit(frame: number, delay: number, life: number, move: Bit["move"], tint = 0xffffff, done?: () => void): void {
    const image = this.spare.pop() ?? this.scene.add.image(0, 0, KEYS.bits).setScrollFactor(0).setDepth(DEPTH.bit);
    image.setFrame(frame).setTint(tint).setAlpha(1).setFlip(false, false).setVisible(false);
    this.bits.push({ image, born: this.scene.time.now + delay, life, move, done });
  }

  private retire(image: Phaser.GameObjects.Image): void {
    this.spare.push(image.setVisible(false));
  }

  private fly(now: number): void {
    const { left, top, right, bottom } = this.box;
    const over: Bit[] = [];
    this.bits = this.bits.filter((b) => {
      if (now < b.born) return true;
      const t = (now - b.born) / b.life;
      if (t >= 1) {
        over.push(b);
        return false;
      }
      b.move(b.image, t);
      const { x, y } = b.image;
      b.image.setPosition(Math.round(x), Math.round(y)).setVisible(x > left && x < right && y > top && y < bottom);
      return true;
    });
    for (const b of over) {
      this.retire(b.image);
      b.done?.();
    }
  }

  // a coin thrown from one place to another in a bow `high` over the line between them
  private toss(from: Point, to: Point, delay: number, ms: number, high: number, glints: boolean): void {
    if (!this.parts) return;
    const spin = Math.floor(Math.random() * 6);
    this.bit(
      BITS.coin,
      delay,
      ms,
      (image, t) => {
        const e = t * t * (3 - 2 * t);
        image
          .setPosition(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e - Math.sin(Math.PI * e) * high)
          .setFrame(BITS.coin + ((spin + Math.floor((t * ms) / 45)) % 6))
          .setAlpha(Math.min(1, (1 - t) * 6));
      },
      0xffffff,
      glints ? () => this.glint(to.x, to.y, 0xfff0b8, 0) : undefined,
    );
  }

  private glint(x: number, y: number, tint: number, delay: number): void {
    const shape = [2, 1, 0, 0, 1, 2];
    this.bit(
      BITS.spark,
      delay,
      300,
      (image, t) => image.setPosition(x, y).setFrame(BITS.spark + shape[Math.floor(t * shape.length)]),
      tint,
    );
  }

  // a place on the wheel, `r` px out at `turn`
  private at(turn: number, r: number): Point {
    const a = turn * 2 * Math.PI;
    return { x: this.x + Math.sin(a) * r, y: this.y - Math.cos(a) * r };
  }

  private idleGlint(): void {
    const best = this.wedges.find((w) => this.table[w.kind].mult >= 5);
    const p = best && Math.random() < 0.5 ? this.at(this.turn + best.from + best.wide / 2, 84) : this.at(Math.random(), FRAME_R - 4);
    this.glint(p.x, p.y, 0xfff6d0, 0);
  }

  // the needle snaps off a pin: a spark off it
  private strike(now: number): void {
    this.sparkAt = now + 45;
    const [vx, vy] = [40 + Math.random() * 90, -30 - Math.random() * 70];
    this.bit(
      BITS.spark + 2,
      0,
      260,
      (image, t) => {
        const s = t * 0.26;
        image.setPosition(this.x + 8 + vx * s, this.y - DISC_R + 6 + vy * s + 420 * s * s).setAlpha(1 - t * t);
      },
      0xffe9a8,
    );
  }

  // a BUST: grey smoke off its wedge, no more
  private smoke(): void {
    for (let i = 0; i < 7; i++) {
      const from = { x: this.x + spread(26), y: this.y - 92 + spread(50) };
      const side = spread(26);
      this.bit(
        BITS.puff,
        i * 45,
        620 + Math.random() * 200,
        (image, t) => image.setPosition(from.x + side * t, from.y - 34 * t).setFrame(BITS.puff + Math.min(3, Math.floor(t * 4))),
        0x9a9ab8,
      );
    }
  }

  // glints thrown off the needle, and more round the frame
  private burst(n: number): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI + spread(0.3);
      const far = 46 + Math.random() * 46;
      const from = { x: this.x, y: this.y - DISC_R + 26 };
      this.bit(
        BITS.spark,
        0,
        420 + Math.random() * 220,
        (image, t) => {
          const e = 1 - (1 - t) ** 3;
          image
            .setPosition(from.x + Math.cos(a) * far * e, from.y + Math.sin(a) * far * e + 26 * t * t)
            .setFrame(BITS.spark + Math.min(2, Math.floor(t * 3)));
        },
        i % 2 ? 0xffe08a : 0xffffff,
      );
      const rim = this.at(Math.random(), FRAME_R - 4 - Math.random() * 20);
      this.glint(rim.x, rim.y, 0xfff6d0, 120 + Math.random() * (n > 20 ? 1900 : 700));
    }
  }

  // a JACKPOT's coins spilling off the wedge and down over the wheel
  private fountain(): void {
    for (let i = 0; i < 26; i++) {
      const [vx, vy] = [spread(190), -110 - Math.random() * 130];
      const from = { x: this.x + spread(16), y: this.y - 84 };
      const life = 1000 + Math.random() * 400;
      const spin = Math.floor(Math.random() * 6);
      this.bit(BITS.coin, Math.random() * 520, life, (image, t) => {
        const s = (t * life) / 1000;
        image
          .setPosition(from.x + vx * s, from.y + vy * s + 260 * s * s)
          .setFrame(BITS.coin + ((spin + Math.floor(s * 20)) % 6))
          .setAlpha(Math.min(1, (1 - t) * 4));
      });
    }
  }

  // two poppers in the panel's lower corners: paper up over the whole of it, fluttering down
  private poppers(): void {
    const { left, right, bottom, top } = this.box;
    for (let i = 0; i < 96; i++) {
      const west = i % 2 === 0;
      const from = { x: west ? left + 14 : right - 14, y: bottom - 14 };
      // where it would hang at the top of its flight
      const reach = { x: (west ? 1 : -1) * (30 + Math.random() * (right - left) * 0.62), y: (bottom - top) * (0.35 + Math.random() * 0.6) };
      const life = 1700 + Math.random() * 700;
      const sway = 6 + Math.random() * 12;
      const beat = Math.random() * 6;
      const fall = 90 + Math.random() * 110;
      this.bit(
        BITS.paper,
        (i % 6) * 22,
        life,
        (image, t) => {
          const s = (t * life) / 1000;
          // thrown hard, stopped by the air, then down
          const e = 1 - Math.exp(-s * 4.2);
          const down = Math.max(0, s - 0.35);
          image
            .setPosition(
              from.x + reach.x * e + Math.sin(beat + s * 5) * sway * e,
              from.y - reach.y * e + fall * down * Math.min(1, down * 2),
            )
            .setFrame(BITS.paper + (Math.floor(beat + s * 11) % 4))
            .setFlipX(Math.floor(beat + s * 5.5) % 2 === 1)
            .setAlpha(Math.min(1, (1 - t) * 5));
        },
        PAPER[i % PAPER.length],
      );
    }
  }
}

/** Up to `half` either way. */
const spread = (half: number): number => (Math.random() * 2 - 1) * half;
