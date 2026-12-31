import Phaser from "phaser";
import { dice, Pad } from "../fxPad";
import { ART_PX, readableCanvas, texelsOf } from "../pixelart";
import { calm, type OwnFx, playOwn, soft } from "./fxKit";
import type { NightOverlay } from "./NightOverlay";
import { drawShape, drawTwinkle, RAMPS, type RampName, SHAPES, type ShapeName } from "./spotSheets";

// What the field's Z spots (ui/Shrine.ts, Seal.ts, Nest.ts, StarShards.ts,
// Peddler.ts, TreasureDig.ts) share to look alive: a step run once a frame, a
// glow cut from a picture's own rune, a lamp that can go out, and light that
// flies from one place to another. Their sheets are drawn in spotSheets.ts.

/** Over all who stand on the map (standing.ts, 10 to 10.1), under the guide arrow (10.5) and every tag (11). */
export const OVER_HERO = 10.3;
/** On the floor round the hero, under all who stand on it. */
export const FLOOR = 8.9;
/** From the hero's middle to its feet, in px (sheets.ts: the field's frames stand 30 under it). */
export const HERO_FEET = 28;

type Step = (time: number, dt: number) => boolean | undefined;
const running = new WeakMap<Phaser.Scene, Set<Step>>();

/**
 * Runs `step` after each of `scene`'s updates until it answers true, or the
 * scene shuts down: one listener for all of a scene's.
 */
export function eachFrame(scene: Phaser.Scene, step: Step): void {
  let steps = running.get(scene);
  if (!steps) {
    const live = new Set<Step>();
    steps = live;
    running.set(scene, live);
    const tick = (time: number, dt: number): void => {
      for (const s of live) if (s(time, dt)) live.delete(s);
    };
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, tick);
      running.delete(scene);
    });
  }
  steps.add(step);
}

/** Whether (x, y) is on the screen, or within `pad` px of it. */
export function inView(scene: Phaser.Scene, x: number, y: number, pad = 72): boolean {
  const v = scene.cameras.main.worldView;
  return x > v.x - pad && x < v.right + pad && y > v.y - pad && y < v.bottom + pad;
}

/**
 * `o` at `depth`, set only as it changes: any setDepth has Phaser sort the
 * scene's whole display list that frame, and three spots setting theirs every
 * frame kept some 500 objects sorted for nothing.
 */
export function atDepth(o: { depth: number; setDepth: (depth: number) => unknown }, depth: number): void {
  if (o.depth !== depth) o.setDepth(depth);
}

/** This frame of a light laid over a spot: shown or not, and the rest only when it is. */
export function shine(o: Phaser.GameObjects.Image | null | undefined, on: boolean, depth: number, alpha: number, tint?: number): void {
  if (!o) return;
  if (o.visible !== on) o.setVisible(on);
  if (!on) return;
  atDepth(o, depth);
  if (tint !== undefined && o.tintTopLeft !== tint) o.setTint(tint);
  o.setAlpha(alpha);
}

/** ...and of a loop over it, which stands still while it is not. */
export function loopOn(o: Phaser.GameObjects.Sprite | null, on: boolean, depth: number, alpha: number): void {
  if (o && o.active !== on) o.setActive(on);
  shine(o, on, depth, alpha);
}

/** Past the reach of a spot's own light (its lamp's radius is 128): nothing there is worth a step. */
export const LAMP_VIEW = 140;

/** How strongly what bursts is drawn: faint with FLASHES off or less motion asked for. */
export const burstAlpha = (): number => (soft() ? 0.55 : 1);

/** Whether a sheet is in: a loop waits for the warm queue rather than bake where it stands. */
export const isBaked = (scene: Phaser.Scene, fx: OwnFx): boolean => scene.textures.exists(fx.key);

/** One play of a burst, at burstAlpha. */
export function burst(scene: Phaser.Scene, fx: OwnFx, x: number, y: number, depth: number): Phaser.GameObjects.Sprite {
  return playOwn(scene, fx, Math.round(x), Math.round(y), { depth }).setAlpha(burstAlpha());
}

/** Keeps `sprite` on the hero's feet (`dy` px under its middle) while it plays. */
export function follow(sprite: Phaser.GameObjects.Sprite, hero: { x: number; y: number }, dy = HERO_FEET): Phaser.GameObjects.Sprite {
  eachFrame(sprite.scene, () => {
    if (!sprite.active) return true;
    sprite.setPosition(Math.round(hero.x), Math.round(hero.y + dy));
    return undefined;
  });
  return sprite;
}

// ---- a glow cut from the picture itself

// how far a rune's light spreads from it, in art cells, and in how many steps
const SPREAD = 6;
const SPREAD_STEPS = 8;
// a texel of the lit picture this far off the dark one's (RGB summed) is the rune's
const RUNE_DIFF = 70;

function texels(scene: Phaser.Scene, key: string): { data: Uint8ClampedArray; w: number; h: number } | null {
  if (!scene.textures.exists(key)) return null;
  const f = scene.textures.getFrame(key);
  const data = texelsOf(f.source.image as HTMLCanvasElement, f.cutX, f.cutY, f.cutWidth, f.cutHeight);
  return data ? { data, w: f.cutWidth, h: f.cutHeight } : null;
}

/**
 * A white picture of what is lit in `lit` and not in `dark` (a stone's rune,
 * a nest's eyes) with its light spread round it, for an ADD image tinted to
 * taste and laid middle on middle over either. Read off the two pictures, so
 * it fits the drawn scenery and the code's grids alike, and whatever replaces
 * them. Null where they do not differ. Made once a game.
 */
export function litTexture(scene: Phaser.Scene, key: string, lit: string, dark: string, spread = SPREAD): string | null {
  if (scene.textures.exists(key)) return key;
  const [a, b] = [texels(scene, lit), texels(scene, dark)];
  if (!a || !b || a.w !== b.w || a.h !== b.h) return null;
  const [cw, ch] = [Math.ceil(a.w / ART_PX), Math.ceil(a.h / ART_PX)];
  const cells: [number, number][] = [];
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const i = (Math.min(a.h - 1, y * ART_PX) * a.w + Math.min(a.w - 1, x * ART_PX)) * 4;
      if ([0, 1, 2].reduce((n, c) => n + Math.abs(a.data[i + c] - b.data[i + c]), 0) > RUNE_DIFF) cells.push([x, y]);
    }
  if (!cells.length) return null;
  const light = new Float32Array((cw + spread * 2) * (ch + spread * 2));
  const w = cw + spread * 2;
  for (const [cx, cy] of cells)
    for (let dy = -spread; dy <= spread; dy++)
      for (let dx = -spread; dx <= spread; dx++) {
        const d = Math.hypot(dx, dy) / (spread + 1);
        const i = (cy + spread + dy) * w + cx + spread + dx;
        if (d < 1) light[i] = Math.max(light[i], dx || dy ? 0.6 * (1 - d) ** 1.6 : 1);
      }
  const canvas = readableCanvas(w * ART_PX, (ch + spread * 2) * ART_PX);
  const ctx = canvas.getContext("2d");
  light.forEach((k, i) => {
    const step = Math.round(k * SPREAD_STEPS) / SPREAD_STEPS;
    if (!step || !ctx) return;
    ctx.fillStyle = `rgba(255,255,255,${step})`;
    ctx.fillRect((i % w) * ART_PX, Math.floor(i / w) * ART_PX, ART_PX, ART_PX);
  });
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** `litTexture`'s picture over `on`, unlit (alpha 0); null where there is none to light. */
export function litImage(on: Phaser.GameObjects.Image, key: string | null): Phaser.GameObjects.Image | null {
  return key ? on.scene.add.image(on.x, on.y, key).setBlendMode(Phaser.BlendModes.ADD).setDepth(on.depth).setAlpha(0) : null;
}

/** `color` at `k` (0..1) of its strength, in sixteenths. */
export function dimmed(color: number, k: number): number {
  const s = Math.round(Phaser.Math.Clamp(k, 0, 1) * 16) / 16;
  return ((((color >> 16) & 255) * s) << 16) | ((((color >> 8) & 255) * s) << 8) | ((color & 255) * s);
}

/**
 * A lamp by night that can swell and go out: NightOverlay holds its lights'
 * alpha itself, so this one is turned down by its tint. `air` as NightLight's.
 */
export class SpotLamp {
  private images: Phaser.GameObjects.Image[];
  private was = -1;
  private flared: { from: number; ms: number; color: number } | null = null;

  constructor(night: NightOverlay | undefined, x: number, y: number, radius: number, strength: number, air = false) {
    this.images = night?.addLights([{ x, y, radius, color: 0, strength, air }]) ?? [];
  }

  /** Up at once and slowly down, over whatever it is set to: a burst after dark is seen by its own light. */
  flare(color: number, ms: number): void {
    this.flared = { from: performance.now(), ms, color };
  }

  move(x: number, y: number): void {
    for (const i of this.images) i.setPosition(x, y);
  }

  set(color: number, k: number): void {
    let now = dimmed(color, k);
    if (this.flared) {
      const { from, ms, color: hot } = this.flared;
      const left = 1 - (performance.now() - from) / ms;
      const burning = Math.max(0, left) ** 0.7 * burstAlpha();
      if (left <= 0) this.flared = null;
      else if (burning > k) now = dimmed(hot, burning);
    }
    if (now === this.was) return;
    this.was = now;
    for (const i of this.images) i.setTint(now).setVisible(now !== 0);
  }
}

const lamps = new WeakMap<Phaser.Scene, SpotLamp>();

/** The one lamp of a scene for what bursts where the hero is; made ahead, its glow is not baked at the first burst. */
export function burstLamp(scene: Phaser.Scene, night: NightOverlay | undefined): SpotLamp {
  let lamp = lamps.get(scene);
  if (!lamp) {
    lamp = new SpotLamp(night, 0, 0, 128, 0.5);
    lamp.set(0, 0);
    lamps.set(scene, lamp);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => lamps.delete(scene));
  }
  return lamp;
}

/** After dark, a burst at (x, y) lights the ground round it for `ms`. */
export function flash(scene: Phaser.Scene, night: NightOverlay | undefined, x: number, y: number, color: number, ms: number): void {
  const lamp = burstLamp(scene, night);
  lamp.move(Math.round(x), Math.round(y));
  lamp.flare(color, ms);
  const until = performance.now() + ms;
  eachFrame(scene, () => {
    lamp.set(0, 0);
    return performance.now() > until;
  });
}

// ---- light that flies

const BITS_KEY = "spot-bits";
const BIT = 10;
const FRAMES: { name: string; draw: (p: Pad, ramp: RampName) => void }[] = [
  { name: "dot", draw: (p, r) => p.disc(0, 0, 1, RAMPS[r][3]) },
  { name: "speck", draw: (p, r) => p.px(0, 0, RAMPS[r][2]) },
  { name: "mote", draw: (p, r) => drawTwinkle(p, 0, 0, 2, RAMPS[r]) },
  { name: "spark", draw: (p, r) => drawTwinkle(p, 0, 0, 4, RAMPS[r]) },
  ...(Object.keys(SHAPES) as ShapeName[]).flatMap((s) =>
    SHAPES[s].map((_, i) => ({ name: `${s}${i}`, draw: (p: Pad, r: RampName) => drawShape(p, s, i, 0, 0, RAMPS[r]) })),
  ),
];

/** The bits that fly, every shape in every ramp in one small texture, so a stream of them is one draw. */
export function bakeBits(scene: Phaser.Scene): string {
  if (scene.textures.exists(BITS_KEY)) return BITS_KEY;
  const ramps = Object.keys(RAMPS) as RampName[];
  const canvas = readableCanvas(FRAMES.length * BIT, ramps.length * BIT);
  const ctx = canvas.getContext("2d");
  const pad = new Pad(BIT, BIT, BIT / 2, BIT / 2);
  const at: [string, number, number][] = [];
  ramps.forEach((ramp, j) => {
    FRAMES.forEach(({ name, draw }, i) => {
      pad.clear();
      draw(pad, ramp);
      ctx?.putImageData(new ImageData(pad.data, BIT, BIT), i * BIT, j * BIT);
      at.push([`${ramp}-${name}`, i * BIT, j * BIT]);
    });
  });
  const tex = scene.textures.addCanvas(BITS_KEY, canvas);
  for (const [name, x, y] of at) tex?.add(name, 0, x, y, BIT, BIT);
  return BITS_KEY;
}

export interface Flow {
  from: { x: number; y: number };
  /** read every frame: it finds a hero on the move */
  to: () => { x: number; y: number };
  ramp: RampName;
  /** what leads each trail: a light, or one of a blessing's pieces */
  shape?: ShapeName | "mote" | "spark";
  n?: number;
  /** one piece's flight, and the wait between two, in ms */
  ms?: number;
  every?: number;
  /** how far it bursts outward first, in px */
  wide?: number;
  delay?: number;
  depth?: number;
  /** as the first piece arrives */
  land?: () => void;
}

// how far behind its head each of a trail's bits flies, in shares of the flight
const TAIL = [0.05, 0.1, 0.15];

/**
 * Pieces of light out of `from`, thrown outward and then drawn in to `to`,
 * each on its own curve with a short trail. Less motion asked for, nothing
 * flies: `land` comes at once.
 */
export function flow(scene: Phaser.Scene, f: Flow): void {
  if (calm()) {
    f.land?.();
    return;
  }
  const { n = 12, ms = 620, every = 34, wide = 46, delay = 0, depth = OVER_HERO, ramp, shape = "mote" } = f;
  bakeBits(scene);
  const pictures = shape === "mote" || shape === "spark" ? [shape] : SHAPES[shape].map((_, i) => `${shape}${i}`);
  const bit = (name: string, a: number): Phaser.GameObjects.Image =>
    scene.add.image(f.from.x, f.from.y, BITS_KEY, `${ramp}-${name}`).setScale(ART_PX).setDepth(depth).setAlpha(a).setVisible(false);
  const pieces = Array.from({ length: n }, (_, i) => {
    const tail = TAIL.map((_t, k) => bit(k === 2 ? "speck" : "dot", 0.7 - k * 0.2));
    const g = (i / n) * Math.PI * 2 * 0.62 * 5 + dice(i, 21);
    const far = wide * (0.6 + 0.8 * dice(i, 22));
    return { head: bit(pictures[i % pictures.length], 1), tail, x: Math.cos(g) * far, y: Math.sin(g) * far * 0.7 - wide * 0.55 };
  });
  let began: number | undefined;
  let landed = false;
  eachFrame(scene, (time) => {
    began ??= time + delay;
    const to = f.to();
    let left = false;
    pieces.forEach((q, i) => {
      const u = (time - (began ?? 0) - i * every) / ms;
      if (u < 1) left = true;
      else if (!landed) {
        landed = true;
        f.land?.();
      }
      const put = (o: Phaser.GameObjects.Image, v: number): void => {
        o.setVisible(v > 0 && v < 1);
        if (!o.visible) return;
        // out quickly, a breath at the turn, and in ever faster
        const s = v < 0.35 ? 0.42 * (1 - (1 - v / 0.35) ** 2) : 0.42 + 0.58 * ((v - 0.35) / 0.65) ** 2;
        const [a, b, c] = [(1 - s) * (1 - s), 2 * s * (1 - s), s * s];
        o.setPosition(
          Math.round(a * f.from.x + b * (f.from.x + q.x * 1.6) + c * to.x),
          Math.round(a * f.from.y + b * (f.from.y + q.y * 1.6) + c * to.y),
        );
      };
      if (pictures.length > 1 && u > 0 && u < 1) q.head.setFrame(`${ramp}-${pictures[(i + Math.floor(u * 9)) % pictures.length]}`);
      put(q.head, u);
      q.tail.forEach((o, k) => {
        put(o, u - TAIL[k]);
      });
    });
    if (left) return undefined;
    for (const q of pieces) for (const o of [q.head, ...q.tail]) o.destroy();
    return true;
  });
}
