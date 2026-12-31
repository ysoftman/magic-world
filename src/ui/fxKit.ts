import Phaser from "phaser";
import { warmWork } from "../fx";
import type { Pad } from "../fxPad";
import { Pad as Board } from "../fxPad";
import { GameState } from "../gameState";
import { ART_PX, readableCanvas } from "../pixelart";

// Effects drawn by this game's own code, no library: an `OwnFx` is a draw
// function called once a frame on a board of cells (fxPad.ts), baked into a
// sheet and played as a Phaser animation.
//
//   const PUFF: OwnFx = {
//     key: "step-puff", w: 16, h: 10, ox: 8, oy: 9, frames: 8, ms: 320,
//     draw: (p, t) => { for (let i = 0; i < 6; i++) p.px((dice(i) - 0.5) * 14 * t, -dice(i, 1) * 6 * t, 0xd8c8a8, 1 - t); },
//   };
//   warmOwn(scene, PUFF);                                // in create()
//   playOwn(scene, PUFF, x, y, { depth: 9 });            // once, then gone
//   const loop = playOwn(scene, GLOW, x, y, { add: true }); // a loop: destroy it, or leave it to the scene
//   const puffs = new FxPool(scene, PUFF, 6, { depth: 9 }); puffs.play(x, y); // often: six sprites, used again
//
// A particle's traits come from dice(i, k), never Math.random: it is the same
// particle in every frame. Keys are the game's, so start them with the file's
// own word ("step-", "town-"). A cell is ART_PX (2px) on the map; a panel may
// pass `scale: 1`.

export interface OwnFx {
  /** its texture and animation */
  key: string;
  /** a frame's size in cells, and the anchor's cell in it */
  w: number;
  h: number;
  ox: number;
  oy: number;
  frames: number;
  /** one run, in ms */
  ms: number;
  /** over and over: `t` never reaches 1, which is the first frame again */
  loop?: boolean;
  /** `t` 0..1 over the run (a run played once ends on 1), `frame` its number */
  draw: (p: Pad, t: number, frame: number) => void;
}

export interface OwnPlay {
  /** screen px a cell (ART_PX) */
  scale?: number;
  depth?: number;
  /** drawn as light (ADD) */
  add?: boolean;
  /** stays put on the screen, like a panel */
  fixed?: boolean;
  /** mirrored about its anchor */
  left?: boolean;
  /** a loop's start, 0..1, so two side by side do not move as one */
  phase?: number;
}

/** The system asks for less motion: what repeats should rest or stay away. */
export const calm = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
/** FLASHES off, or less motion asked for: what blinks or bursts should be faint. */
export const soft = (): boolean => !GameState.flashes || calm();

// the least GL_MAX_TEXTURE_SIZE a phone may have
const MAX_TEXTURE = 2048;
// a clear texel between frames, so one shown turned or scaled never picks up its neighbour's edge
const GAP = 1;

// Draws the sheet, a frame a piece; its texture goes in once all are drawn, so
// textures.exists never tells of half a sheet.
function* bake(scene: Phaser.Scene, fx: OwnFx): Generator<void, void> {
  if (scene.textures.exists(fx.key)) return;
  const { w, h, frames } = fx;
  const cols = Math.min(frames, Math.floor(MAX_TEXTURE / (w + GAP)));
  const rows = Math.ceil(frames / cols);
  if (!cols || rows * (h + GAP) > MAX_TEXTURE) throw new Error(`${fx.key}: its sheet is over ${MAX_TEXTURE}px`);
  const canvas = readableCanvas(cols * (w + GAP), rows * (h + GAP));
  const ctx = canvas.getContext("2d");
  const pad = new Board(w, h, fx.ox, fx.oy);
  const at = (f: number): [number, number] => [(f % cols) * (w + GAP), Math.floor(f / cols) * (h + GAP)];
  for (let f = 0; f < frames; f++) {
    pad.clear();
    fx.draw(pad, f / Math.max(1, fx.loop ? frames : frames - 1), f);
    ctx?.putImageData(new ImageData(pad.data, w, h), ...at(f));
    yield;
  }
  // baked whole meanwhile by a play that could not wait: keep that one
  if (scene.textures.exists(fx.key)) return;
  const tex = scene.textures.addCanvas(fx.key, canvas);
  for (let f = 0; f < frames; f++) tex?.add(f, 0, ...at(f), w, h);
}

/** Bakes the sheets over `scene`'s next frames, in its one queue (fx.ts warmWork); `done` once they are in. */
export function warmOwn(scene: Phaser.Scene, ...fx: OwnFx[]): void {
  for (const f of fx) if (!scene.textures.exists(f.key)) warmWork(scene, bake(scene, f), () => {});
}

// the animation, the game's like its texture; the sheet baked here and now if no warm-up got to it
function animOf(scene: Phaser.Scene, fx: OwnFx): string {
  for (const _ of bake(scene, fx));
  if (!scene.anims.exists(fx.key))
    scene.anims.create({
      key: fx.key,
      frames: Array.from({ length: fx.frames }, (_, frame) => ({ key: fx.key, frame })),
      duration: fx.ms,
      repeat: fx.loop ? -1 : 0,
    });
  return fx.key;
}

function spriteOf(scene: Phaser.Scene, fx: OwnFx, x: number, y: number, how: OwnPlay): Phaser.GameObjects.Sprite {
  const scale = how.scale ?? ART_PX;
  const sprite = scene.add
    .sprite(x, y, "__DEFAULT")
    // the middle of the anchor's cell
    .setOrigin((fx.ox + 0.5) / fx.w, (fx.oy + 0.5) / fx.h)
    .setScale(how.left ? -scale : scale, scale)
    .setDepth(how.depth ?? 0);
  if (how.add) sprite.setBlendMode(Phaser.BlendModes.ADD);
  if (how.fixed) sprite.setScrollFactor(0);
  return sprite;
}

/** Plays `fx` with its anchor on (x, y): once and gone, or a loop until it is destroyed. */
export function playOwn(scene: Phaser.Scene, fx: OwnFx, x: number, y: number, how: OwnPlay = {}): Phaser.GameObjects.Sprite {
  const sprite = spriteOf(scene, fx, x, y, how).play(animOf(scene, fx));
  if (how.phase) sprite.anims.setProgress(how.phase);
  if (!fx.loop) sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.destroy());
  // a tween its caller put on it, cut short with it
  sprite.once(Phaser.GameObjects.Events.DESTROY, () => scene.tweens.killTweensOf(sprite));
  return sprite;
}

/** A few sprites used over and over for an effect that comes often; none free, a play is let go. */
export class FxPool {
  private readonly scene: Phaser.Scene;
  private readonly fx: OwnFx;
  private readonly most: number;
  private readonly how: OwnPlay;
  private readonly free: Phaser.GameObjects.Sprite[] = [];
  private made = 0;

  constructor(scene: Phaser.Scene, fx: OwnFx, most: number, how: OwnPlay = {}) {
    if (fx.loop) throw new Error(`${fx.key}: a loop never frees its sprite`);
    this.scene = scene;
    this.fx = fx;
    this.most = most;
    this.how = how;
  }

  play(x: number, y: number): Phaser.GameObjects.Sprite | undefined {
    let sprite = this.free.pop();
    if (!sprite) {
      if (this.made >= this.most) return undefined;
      this.made++;
      const fresh = spriteOf(this.scene, this.fx, x, y, this.how);
      fresh.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.free.push(fresh.setVisible(false)));
      sprite = fresh;
    }
    return sprite.setPosition(x, y).setVisible(true).play(animOf(this.scene, this.fx));
  }
}
