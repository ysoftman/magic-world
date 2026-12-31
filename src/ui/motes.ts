import Phaser from "phaser";
import { ART_PX } from "../pixelart";
import { bakeShapes, SHAPES } from "./cells";

// Small things that drift through a still screen for as long as it is up: a
// fixed pool of images, and `Source`s that let one go every so often.

export interface Mote {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  ms: number;
  /** its tints from first to last, white if left out */
  colors?: readonly number[];
  /** frames of `key`, over its life; a white cell if left out */
  key?: string;
  frames?: readonly string[];
  /** how long a frame shows if they go round, instead of once over its life */
  frameMs?: number;
  scale?: number;
  alpha?: number;
  /** px it swings to either side, and how long one swing takes */
  sway?: number;
  swayMs?: number;
  /** goes dark and bright again, this long a turn */
  blinkMs?: number;
  /** the share of its life it takes to come and to go */
  fade?: number;
}

export interface Source {
  from: number;
  until?: number;
  /** ms between one and the next */
  gap: readonly [number, number];
  make: (n: number) => Mote;
}

export class Motes {
  private readonly idle: Phaser.GameObjects.Image[];
  private readonly out: Array<{ image: Phaser.GameObjects.Image; m: Mote; age: number; turn: number }> = [];
  private readonly sources: Array<Source & { next: number; n: number }> = [];
  private clock = 0;

  /** `quiet` says how much of its light a mote keeps at a point: less behind a word. */
  constructor(
    scene: Phaser.Scene,
    max: number,
    depth: number,
    blend: "ADD" | "NORMAL",
    private readonly quiet: (x: number, y: number) => number,
  ) {
    bakeShapes(scene);
    this.idle = Array.from({ length: max }, () =>
      scene.add.image(0, 0, SHAPES, "px").setDepth(depth).setBlendMode(blend).setVisible(false),
    );
  }

  add(...sources: Source[]): void {
    for (const s of sources) this.sources.push({ ...s, next: Math.max(s.from, this.clock), n: 0 });
  }

  fly(m: Mote): void {
    const image = this.idle.pop();
    if (!image) return;
    image
      .setTexture(m.key ?? SHAPES, m.frames?.[0] ?? "px")
      .setScale(m.scale ?? ART_PX)
      .setTint(m.colors?.[0] ?? 0xffffff)
      .setAlpha(0)
      .setVisible(true);
    this.out.push({ image, m, age: 0, turn: Math.random() * Math.PI * 2 });
  }

  tick(ms: number): void {
    this.clock += ms;
    for (const s of this.sources)
      while (this.clock >= s.next && s.next < (s.until ?? Number.POSITIVE_INFINITY)) {
        this.fly(s.make(s.n++));
        s.next += Phaser.Math.Between(s.gap[0], s.gap[1]);
        // away a while (another tab): what was missed is not made up for
        if (this.clock - s.next > 1000) s.next = this.clock;
      }
    for (let i = this.out.length - 1; i >= 0; i--) {
      const o = this.out[i];
      const { m, image } = o;
      o.age += ms;
      const u = o.age / m.ms;
      if (u >= 1) {
        this.idle.push(image.setVisible(false));
        this.out[i] = this.out[this.out.length - 1];
        this.out.pop();
        continue;
      }
      const t = o.age / 1000;
      const x = m.x + (m.vx ?? 0) * t + (m.sway ?? 0) * Math.sin((o.age / (m.swayMs ?? 1000)) * Math.PI * 2 + o.turn);
      const y = m.y + (m.vy ?? 0) * t;
      const edge = m.fade ?? 0.2;
      let a = (m.alpha ?? 1) * Math.min(1, u / edge, (1 - u) / edge);
      if (m.blinkMs) a *= Math.max(0, Math.sin((o.age / m.blinkMs) * Math.PI * 2 + o.turn)) ** 0.7;
      image.setPosition(Math.round(x / ART_PX) * ART_PX, Math.round(y / ART_PX) * ART_PX).setAlpha(a * this.quiet(x, y));
      if (m.colors && m.colors.length > 1) image.setTint(m.colors[Math.min(m.colors.length - 1, Math.floor(u * m.colors.length))]);
      if (m.frames && m.frames.length > 1) {
        const n = m.frames.length;
        image.setFrame(m.frames[m.frameMs ? Math.floor(o.age / m.frameMs) % n : Math.min(n - 1, Math.floor(u * n))]);
      }
    }
  }
}
