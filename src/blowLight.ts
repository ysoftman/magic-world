import Phaser from "phaser";
import { BLOW_CELL } from "./blowFx";
import { warmWork } from "./fx";
import { dice, Pad } from "./fxPad";
import { lumps } from "./fxShapes";
import { ART_PX, readableCanvas } from "./pixelart";
import { type OwnFx, playOwn } from "./ui/fxKit";

// What a blow does to the place it lands in: for a moment its light is on the
// backdrop behind the fighters and on the ground under them, and a heavy one
// leaves a mark in the ground. The light multiplies the picture (a snow slope
// turns brighter snow, a cave wall shows its stones), where a glow drawn over
// it would lie on it as a film of flat colour, over the fighters too.

export type Mark = "crack" | "scorch" | "frost" | "volt";

const LIGHT = "blow-light";
const LIGHT_R = 64;
// a mark's drawing in the backdrop's 2px cells: a flat oval of ground
const [MARK_W, MARK_H] = [92, 22];
const INK = 0x0d0a12;

// the oval's cells, `d` 0 at its middle to 1 at its ragged edge
function patch(seed: number, ink: (x: number, y: number, d: number) => void): void {
  const [rx, ry] = [MARK_W / 2, MARK_H / 2];
  for (let y = -ry; y < ry; y++)
    for (let x = -rx; x < rx; x++) {
      const d = Math.hypot(x / rx, y / ry) + (0.62 - lumps(x / 5 + 40, y / 2.4 + 40, seed)) * 0.75;
      if (d < 1) ink(x, y, Math.max(0, d));
    }
}

// lines running out from its middle, each turning as it goes
function cracks(p: Pad, arms: number, seed: number, ink: (x: number, y: number, u: number) => void): void {
  for (let i = 0; i < arms; i++) {
    const an = ((i + dice(i, seed) * 0.7) / arms) * Math.PI * 2;
    const len = (0.6 + 0.38 * dice(i, seed + 14)) * (p.w / 2);
    let off = 0;
    for (let d = 2; d < len; d += 0.5) {
      // turns every third cell
      off += dice(i * 31 + Math.floor(d / 3), seed + 2) > 0.5 ? 0.16 : -0.16;
      ink(Math.cos(an) * d - Math.sin(an) * off, Math.sin(an) * d * (p.h / p.w) + Math.cos(an) * off * 0.6, d / len);
    }
  }
}

const MARKS: Record<Mark, (p: Pad) => void> = {
  crack: (p) =>
    cracks(p, 9, 3, (x, y, u) => {
      p.px(x, y, INK, 0.9 - 0.45 * u);
      if (u < 0.55) p.px(x, y + 1, INK, 0.8);
      // the lit lip of the ground broken up
      if (u < 0.45) p.px(x, y + 2, 0xffffff, 0.22);
    }),
  // burnt black, embers in it
  scorch: (p) =>
    patch(7, (x, y, d) => {
      p.px(x, y, INK, 0.72 * (1 - d) ** 0.5);
      if (dice(Math.floor(x) * 41 + Math.floor(y) * 7, 9) > 0.86 + 0.1 * d) p.px(x, y, d < 0.45 ? 0xffc247 : 0xe8501a, 0.95);
    }),
  // rime: white, blue at its edge
  frost: (p) => {
    patch(11, (x, y, d) => p.px(x, y, d > 0.78 ? 0x5fb2f2 : d > 0.5 ? 0xa9e2ff : 0xe8f8ff, 0.8 - 0.35 * d));
    cracks(p, 11, 23, (x, y, u) => p.px(x, y, u < 0.7 ? 0xffffff : 0x7cc0ff, 0.9 - 0.4 * u));
  },
  // where the current ran off into the ground
  volt: (p) => {
    cracks(p, 13, 33, (x, y, u) => p.px(x, y + 1, INK, 0.75 - 0.3 * u));
    cracks(p, 13, 33, (x, y, u) => p.px(x, y, u < 0.35 ? 0xfff7b0 : u < 0.7 ? 0xfde047 : 0x6a6af4, 0.95 - 0.3 * u));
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

const place = <T extends Phaser.GameObjects.Image>(o: T, over: Phaser.GameObjects.GameObject): T => {
  o.scene.children.moveTo(o, o.scene.children.getIndex(over) + 1);
  return o;
};

// The picture turned to `color` about (at.x, at.y), under its light: lit alone,
// snow goes white whatever the light's colour.
const stained = (at: { x: number; y: number; scene: Phaser.Scene }, color: number, over: Phaser.GameObjects.GameObject, soft: boolean) =>
  place(at.scene.add.image(at.x, at.y, LIGHT).setTint(color).setBlendMode(Phaser.BlendModes.MULTIPLY), over).setAlpha(soft ? 0.45 : 0.85);

/** A shot's light on the picture and the ground it flies over, with it until it is destroyed. */
export function shotLight(
  shot: Phaser.GameObjects.Sprite,
  ground: number,
  color: number,
  stain: number,
  soft: boolean,
  over: Phaser.GameObjects.GameObject,
): void {
  const { scene } = shot;
  for (const _ of bake(scene));
  const glow = (k: number, flat: number, a: number) =>
    place(scene.add.image(shot.x, shot.y, LIGHT).setTint(color).setBlendMode(litMode(scene)), over)
      .setScale(k, k * flat)
      .setAlpha(a * (soft ? 0.3 : 1));
  const [air, floor] = [glow(2.1, 1, 0.6), glow(2.2, 0.17, 0.75)];
  const hue = stained(shot, stain, over, soft).setScale(2.6);
  const pool = stained(shot, stain, over, soft).setScale(2.8, 0.5);
  for (const o of [hue, pool]) o.setAlpha(o.alpha * 0.7);
  const follow = (): void => {
    for (const o of [air, hue]) o.setPosition(shot.x, shot.y);
    for (const o of [floor, pool]) o.setPosition(shot.x, ground + 2);
  };
  follow();
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
  shot.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow);
    for (const o of [air, hue, floor, pool]) o.destroy();
  });
}

/** Plays a blow's or a spell's sheet over `ms`, BATTLE SPEED already in. */
export function playBlow(scene: Phaser.Scene, fx: OwnFx, x: number, y: number, ms: number, left = false): Phaser.GameObjects.Sprite {
  const shown = playOwn(scene, fx, x, y, { scale: BLOW_CELL, left });
  shown.anims.timeScale = fx.ms / ms;
  return shown;
}

export interface BlowLight {
  x: number;
  y: number;
  /** the ground's y under it, null for a flier: no pool of light there and no mark */
  ground: number | null;
  color: number;
  /** 1 a crit or a wound-up strike, about 0.3 a plain blow */
  power: number;
  /** the colour it turns the picture, as well */
  stain?: number;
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
  const fade = (o: Phaser.GameObjects.Image, delay: number, duration: number, to = {}): void => {
    scene.tweens.add({ targets: o, ...to, alpha: 0, delay, duration, ease: "Quad.easeOut", onComplete: () => o.destroy() });
  };
  const glow = (r: number, flat: number, y: number, a: number): void => {
    const k = r / LIGHT_R;
    const o = place(scene.add.image(b.x, y, LIGHT).setTint(b.color).setBlendMode(litMode(scene)), b.over);
    o.setScale(k * 0.8, k * 0.8 * flat).setAlpha(Math.min(1, a) * (b.soft ? 0.3 : 1));
    fade(o, 0, b.ms, { scaleX: k * 1.15, scaleY: k * 1.15 * flat });
  };
  const r = 110 + 170 * b.power;
  if (b.mark && b.ground !== null)
    fade(place(scene.add.image(b.x, b.ground + 4, markKey(b.mark)).setScale(ART_PX), b.over), b.ms * 2.2, b.ms * 2);
  glow(r, 1, b.y, 0.55 + 0.45 * b.power);
  if (b.power >= 0.8) glow(r * 0.6, 1, b.y, 0.8);
  if (b.ground !== null) glow(r * 0.9, 0.2, b.ground + 2, 0.5 + 0.5 * b.power);
  if (b.stain !== undefined)
    fade(stained({ scene, x: b.x, y: b.y }, b.stain, b.over, b.soft).setScale((r / LIGHT_R) * 1.3), 60, b.ms * 1.3);
}
