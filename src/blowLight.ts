import type Phaser from "phaser";
import { warmWork } from "./fx";
import { dice, Pad } from "./fxPad";
import { ART_PX, readableCanvas } from "./pixelart";

// What a blow does to the place it lands in: for a moment its light is on the
// backdrop behind the fighters and on the ground under them, and a heavy one
// leaves a mark in the ground. The light multiplies the picture (a snow slope
// turns brighter snow, a cave wall shows its stones), where a glow drawn over
// it would lie on it as a film of flat colour, over the fighters too.

export type Mark = "crack";

const LIGHT = "blow-light";
const LIGHT_R = 64;
// a mark's drawing in the backdrop's 2px cells: a flat oval of ground
const [MARK_W, MARK_H] = [92, 22];
const INK = 0x0d0a12;

const MARKS: Record<Mark, (p: Pad) => void> = {
  crack: (p) => {
    const arms = 9;
    for (let i = 0; i < arms; i++) {
      const an = ((i + dice(i, 3) * 0.7) / arms) * Math.PI * 2;
      const len = (0.6 + 0.38 * dice(i, 17)) * (MARK_W / 2);
      let off = 0;
      for (let d = 2; d < len; d += 0.5) {
        // turns every third cell
        off += dice(i * 31 + Math.floor(d / 3), 5) > 0.5 ? 0.16 : -0.16;
        const x = Math.cos(an) * d - Math.sin(an) * off;
        const y = Math.sin(an) * d * (MARK_H / MARK_W) + Math.cos(an) * off * 0.6;
        const u = d / len;
        p.px(x, y, INK, 0.9 - 0.45 * u);
        if (u < 0.55) p.px(x, y + 1, INK, 0.8);
        // the lit lip of the ground broken up
        if (u < 0.45) p.px(x, y + 2, 0xffffff, 0.22);
      }
    }
  },
};

const markKey = (mark: Mark): string => `blow-${mark}`;

function add(scene: Phaser.Scene, key: string, w: number, h: number, data: Uint8ClampedArray<ArrayBuffer>, smooth = false): void {
  const canvas = readableCanvas(w, h);
  canvas.getContext("2d")?.putImageData(new ImageData(data, w, h), 0, 0);
  const tex = scene.textures.addCanvas(key, canvas);
  // Phaser.Textures.FilterMode.LINEAR
  if (smooth) tex?.setFilter(0);
}

function* bake(scene: Phaser.Scene): Generator<void, void> {
  if (!scene.textures.exists(LIGHT)) {
    const size = LIGHT_R * 2;
    const data = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let i = 0; i < size * size; i++) {
      const d = Math.hypot((i % size) + 0.5 - LIGHT_R, Math.floor(i / size) + 0.5 - LIGHT_R) / LIGHT_R;
      data[i * 4 + 3] = 255 * Math.max(0, 1 - d) ** 1.7;
    }
    add(scene, LIGHT, size, size, data, true);
    yield;
  }
  for (const mark of Object.keys(MARKS) as Mark[]) {
    if (scene.textures.exists(markKey(mark))) continue;
    const p = new Pad(MARK_W, MARK_H, MARK_W / 2, MARK_H / 2);
    MARKS[mark](p);
    add(scene, markKey(mark), MARK_W, MARK_H, p.data);
    yield;
  }
}

/**
 * The battle's motes (glowBurst, catchBurst: a spell gathered, a PERFECT, a
 * catch), baked at once: a four-pointed twinkle, white to be tinted. The
 * round "glow" tile it replaces was a ringed ball, a heap of bubbles by the
 * dozen, over the hero's face at a PARRY.
 */
export function moteTexture(scene: Phaser.Scene): string {
  const key = "blow-mote";
  if (scene.textures.exists(key)) return key;
  const [size, mid] = [25, 12];
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    const [x, y] = [Math.abs((i % size) - mid) / mid, Math.abs(Math.floor(i / size) - mid) / mid];
    const ray = (along: number, off: number): number =>
      Math.max(0, 1 - along) ** 1.5 * Math.max(0, 1 - (off * mid) / (1 + 2.5 * (1 - along)));
    data[i * 4 + 3] = 255 * Math.min(1, ray(x, y) + ray(y, x) + 0.8 * Math.max(0, 1 - Math.hypot(x, y) * 2.6));
  }
  add(scene, key, size, size, data, true);
  return key;
}

/** Bakes the light and the marks (0.1MB) over `scene`'s next frames. */
export function warmBlowLight(scene: Phaser.Scene): void {
  warmWork(scene, bake(scene), () => {});
}

// the picture times (1 + light): a blend Phaser has none for, added to the
// game's one renderer once
let lit = 0;
function litMode(scene: Phaser.Scene): number {
  const r = scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  if (!lit) {
    r.addBlendMode([r.gl.DST_COLOR, r.gl.ONE], r.gl.FUNC_ADD);
    lit = r.blendModes.length - 1;
  }
  return lit;
}

export interface BlowLight {
  x: number;
  y: number;
  /** the ground's y under it, null for a flier: no pool of light there and no mark */
  ground: number | null;
  color: number;
  /** 1 a crit or a wound-up strike, about 0.3 a plain blow */
  power: number;
  mark?: Mark;
  ms: number;
  /** FLASHES off or less motion: fainter */
  soft: boolean;
  /** goes right over this, so under the fighters */
  over: Phaser.GameObjects.GameObject;
}

/** Throws a blow's light on the picture, and its mark on the ground. */
export function blowLight(scene: Phaser.Scene, b: BlowLight): void {
  for (const _ of bake(scene));
  const place = <T extends Phaser.GameObjects.Image>(o: T): T => {
    scene.children.moveTo(o, scene.children.getIndex(b.over) + 1);
    return o;
  };
  const fade = (o: Phaser.GameObjects.Image, delay: number, duration: number, to = {}): void => {
    scene.tweens.add({ targets: o, ...to, alpha: 0, delay, duration, ease: "Quad.easeOut", onComplete: () => o.destroy() });
  };
  const glow = (r: number, flat: number, y: number, a: number): void => {
    const k = r / LIGHT_R;
    const o = place(scene.add.image(b.x, y, LIGHT).setTint(b.color).setBlendMode(litMode(scene)));
    o.setScale(k * 0.8, k * 0.8 * flat).setAlpha(Math.min(1, a) * (b.soft ? 0.3 : 1));
    fade(o, 0, b.ms, { scaleX: k * 1.15, scaleY: k * 1.15 * flat });
  };
  const r = 110 + 170 * b.power;
  if (b.mark && b.ground !== null) fade(place(scene.add.image(b.x, b.ground + 4, markKey(b.mark)).setScale(ART_PX)), b.ms * 2.2, b.ms * 2);
  glow(r, 1, b.y, 0.55 + 0.45 * b.power);
  if (b.power >= 0.8) glow(r * 0.6, 1, b.y, 0.8);
  if (b.ground !== null) glow(r * 0.9, 0.2, b.ground + 2, 0.5 + 0.5 * b.power);
}
