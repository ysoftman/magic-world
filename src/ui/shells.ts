import Phaser from "phaser";
import { ART_PX } from "../pixelart";
import { addCells, bakeShapes, cellOf, lightK, mix, SHAPES } from "./cells";

// Fireworks drawn by hand into one canvas. A cell holds how hot it is (0..15)
// and whose colours it burns in, and cools a little every step: a spark only
// ever marks where it is, and its trail is what the cells behind it have left.

export type ShellKind = "peony" | "ring" | "willow" | "heart" | "seed";

const STEP_MS = 1000 / 30;
const HOT = 15;
/** From the ground to where it breaks. */
export const RISE_MS = 620;

interface Kind {
  grains: number;
  /** how long a grain burns, seconds, give or take a fifth */
  life: number;
  /** cells it is thrown, and how soon the air stops it (per second) */
  reach: number;
  drag: number;
  /** cells a second it comes to fall by */
  fall: number;
  /** heat a cell loses a step */
  cools: number;
}
const KINDS: Record<ShellKind, Kind> = {
  peony: { grains: 92, life: 1.5, reach: 46, drag: 2.5, fall: 13, cools: 1.5 },
  ring: { grains: 64, life: 1.5, reach: 44, drag: 2.6, fall: 11, cools: 1.6 },
  willow: { grains: 54, life: 2.6, reach: 38, drag: 2.2, fall: 26, cools: 0.55 },
  heart: { grains: 60, life: 1.9, reach: 40, drag: 2.8, fall: 7, cools: 1.3 },
  // not a firework: a seed head coming open, its seeds hanging in the air and rising
  seed: { grains: 58, life: 3.1, reach: 36, drag: 3.4, fall: -7, cools: 2.4 },
};

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  ramp: number;
  kind: Kind;
  seed: boolean;
}
interface Rising {
  x: number;
  y: number;
  from: number;
  age: number;
  kind: ShellKind;
  colors: readonly [number, number];
  size: number;
}

/** White-hot down to an ember, in sixteen steps. */
function rampOf(color: number, k: number): Uint32Array {
  return Uint32Array.from({ length: HOT + 1 }, (_, i) => {
    if (!i) return 0;
    const h = i / HOT;
    const c = h > 0.88 ? 0xffffff : h > 0.76 ? mix(color, 0xffffff, 0.4) : color;
    return cellOf(c, Math.min(1, 0.1 + h * 1.25) * k);
  });
}

export class Shells {
  private readonly cells;
  private readonly heat: Float32Array;
  private readonly whose: Uint8Array;
  // each colour as a kind of shell burns it: its ramp, and its KINDS.cools
  private readonly ramps: Array<{ px: Uint32Array; cools: number }> = [];
  private readonly made = new Map<string, number>();
  private readonly k = lightK();
  private readonly glow: Phaser.GameObjects.Image;
  private grains: Grain[] = [];
  private rising: Rising[] = [];
  private lit = false;
  private wait = 0;
  private glowAge = 1;

  /**
   * In the box (x, y, w, h) of the screen, nothing lower than `floorAt` its x:
   * a hill the shells go up from behind. `popped` is told of each one breaking.
   */
  constructor(
    scene: Phaser.Scene,
    key: string,
    private readonly box: { x: number; y: number; w: number; h: number },
    depth: number,
    private readonly floorAt: (x: number) => number,
    private readonly popped: () => void,
  ) {
    bakeShapes(scene);
    this.cells = addCells(scene, key, { x: box.x, y: box.y, cols: box.w / ART_PX, rows: box.h / ART_PX, depth });
    this.cells.image.setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.heat = new Float32Array(this.cells.px.length);
    this.whose = new Uint8Array(this.cells.px.length);
    this.glow = scene.add.image(0, 0, SHAPES, "glow").setDepth(depth).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  }

  private rampFor(color: number, cools: number): number {
    const key = `${color}/${cools}`;
    const known = this.made.get(key);
    if (known !== undefined) return known;
    this.ramps.push({ px: rampOf(color, this.k), cools });
    this.made.set(key, this.ramps.length - 1);
    return this.ramps.length - 1;
  }

  /** One to break at (x, y) of the screen, RISE_MS from now; `size` below 1 is one farther off. */
  launch(kind: ShellKind, x: number, y: number, colors: readonly [number, number], size = 1): void {
    const cx = (x - this.box.x) / ART_PX;
    const from = Math.min(this.box.h, this.floorAt(x) - this.box.y) / ART_PX;
    this.rising.push({ x: cx, y: (y - this.box.y) / ART_PX, from, age: 0, kind, colors, size });
  }

  private mark(x: number, y: number, heat: number, ramp: number): void {
    const cols = this.box.w / ART_PX;
    const cx = Math.round(x);
    const cy = Math.round(y);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= this.box.h / ART_PX) return;
    if (this.box.y + cy * ART_PX >= this.floorAt(this.box.x + cx * ART_PX)) return;
    const i = cy * cols + cx;
    if (this.heat[i] > heat) return;
    this.heat[i] = heat;
    this.whose[i] = ramp;
  }

  private trail(x0: number, y0: number, x1: number, y1: number, heat: number, ramp: number): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 1; i <= n; i++) this.mark(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, heat, ramp);
  }

  private burst(r: Rising): void {
    const kind = KINDS[r.kind];
    const [outer, inner] = r.colors.map((c) => this.rampFor(c, kind.cools));
    const tilt = Phaser.Math.FloatBetween(-0.5, 0.5);
    const grains = Math.round(kind.grains * r.size);
    for (let i = 0; i < grains; i++) {
      let [dx, dy] = [0, 0];
      let ramp = outer;
      const turn = (i / grains) * Math.PI * 2;
      if (r.kind === "heart") {
        dx = (16 * Math.sin(turn) ** 3) / 17;
        dy = -(13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) / 17;
      } else if (r.kind === "ring" && i % 3) {
        // a hoop seen from the side, round a small ball
        const [hx, hy] = [Math.cos(turn), Math.sin(turn) * 0.34];
        dx = hx * Math.cos(tilt) - hy * Math.sin(tilt);
        dy = hx * Math.sin(tilt) + hy * Math.cos(tilt);
      } else {
        // spread evenly over a ball, so its rim is the thickest of it
        const z = 1 - (2 * (i + 0.5)) / grains;
        const flat = Math.sqrt(1 - z * z);
        const a = i * 2.39996;
        const size = r.kind === "ring" ? 0.42 : i % 3 ? 1 : 0.55;
        dx = Math.cos(a) * flat * size;
        dy = z * size;
        if (size < 1) ramp = inner;
      }
      const v = kind.reach * r.size * kind.drag * Phaser.Math.FloatBetween(0.94, 1.04);
      this.grains.push({
        x: r.x,
        y: r.y,
        vx: dx * v,
        vy: dy * v,
        age: 0,
        life: kind.life * Phaser.Math.FloatBetween(0.8, 1.2),
        ramp,
        kind,
        seed: r.kind === "seed",
      });
    }
    // the flash, a small star of four
    for (let d = -4; d <= 4; d++) {
      this.mark(r.x + d, r.y, HOT - Math.abs(d), outer);
      this.mark(r.x, r.y + d, HOT - Math.abs(d), outer);
    }
    this.glow
      .setPosition(this.box.x + r.x * ART_PX, this.box.y + r.y * ART_PX)
      .setTint(r.colors[0])
      .setScale((r.kind === "seed" ? 3.4 : 5) * r.size);
    this.glowAge = 0;
    this.popped();
  }

  private step(dt: number): void {
    const { heat } = this;
    let left = false;
    for (let i = 0; i < heat.length; i++)
      if (heat[i] > 0) {
        heat[i] -= this.ramps[this.whose[i]].cools;
        left = true;
      }
    for (const r of this.rising) {
      const at = (age: number): number => r.from + (r.y - r.from) * (1 - (1 - Math.min(1, age / RISE_MS)) ** 2);
      const y0 = at(r.age);
      r.age += dt * 1000;
      const sway = Math.sin(r.age / 45) * 0.6;
      this.trail(r.x, y0, r.x + sway, at(r.age), 11, this.rampFor(0xffc46b, 1.6));
      if (r.age >= RISE_MS) this.burst(r);
    }
    this.rising = this.rising.filter((r) => r.age < RISE_MS);
    for (const g of this.grains) {
      g.age += dt;
      const slow = Math.exp(-g.kind.drag * dt);
      g.vx *= slow;
      g.vy = g.vy * slow + g.kind.fall * (1 - slow);
      const [x0, y0] = [g.x, g.y];
      g.x += g.vx * dt + (g.seed ? Math.sin(g.age * 2.2 + g.life * 9) * 3 * dt : 0);
      g.y += g.vy * dt;
      const u = g.age / g.life;
      // bright as it is thrown, then its colour, and at the last it sparkles out
      let h = u < 0.12 ? HOT : u < 0.65 ? 11 : 11 - (u - 0.65) * 20;
      if (u > 0.55 && !g.seed && Math.random() < 0.35) h = Math.random() < 0.3 ? HOT : 1;
      if (g.seed && u < 0.35) h = 9;
      if (h > 0.5) this.trail(x0, y0, g.x, g.y, h, g.ramp);
    }
    this.grains = this.grains.filter((g) => g.age < g.life);
    this.lit = left || this.grains.length > 0 || this.rising.length > 0;
  }

  tick(ms: number): void {
    if (this.glowAge < 1) {
      this.glowAge = Math.min(1, this.glowAge + ms / 650);
      this.glow.setVisible(this.glowAge < 1).setAlpha(0.26 * this.k * (1 - this.glowAge) ** 2);
    }
    this.wait += ms;
    if (this.wait < STEP_MS || !(this.lit || this.rising.length)) return;
    const dt = Math.min(this.wait, 100) / 1000;
    this.wait = 0;
    this.step(dt);
    const { px } = this.cells;
    for (let i = 0; i < px.length; i++) px[i] = this.heat[i] > 0 ? this.ramps[this.whose[i]].px[Math.min(HOT, Math.ceil(this.heat[i]))] : 0;
    this.cells.show();
    this.cells.image.setVisible(this.lit);
  }
}
