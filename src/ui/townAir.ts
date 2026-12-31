import Phaser from "phaser";
import { eventToday, type TownEventKind } from "../events";
import { econDay, GameState } from "../gameState";
import { reducedMotion } from "../npcSheets";
import { type Season, seasonToday } from "../season";
import { type Weather, weatherToday } from "../weather";
import { ON_PROP, stand } from "./standing";
import { TOWN_FX_SHEET } from "./townFxArt";
import type { Rect } from "./Villagers";

// What the town's effects (townFx.ts) share: the layers they are drawn in, the
// hour, wind and view they go by, and the motes (smoke, sparks, leaves) most of
// them are made of.
//
// All of them are Bobs of a few Blitters over one sheet, a Blitter a depth:
// each is one object to the scene and one batch to the renderer however many
// Bobs it shows, where a Sprite or an emitter each would cost the town, the
// scene with the most objects, a slice of every frame. What is out of view is
// hidden or not made at all (Air.sees).

// Over the ground and the buildings' shadows; a window's light on the ground
// (added, so before the night's multiply, which it then keeps its warmth
// under); over the walls; over the cave and the gate (9), under whoever stands
// in the line (standing.ts, 10 up); over everybody, under the name tags (11);
// and light in the air, over the night (90) with NightOverlay's own (90.4). What
// is on a sign or the anvil goes with it (TownLayers.onProp).
const LAYERS = {
  wall: { depth: 3.25 },
  pool: { depth: 3.3, add: true },
  floor: { depth: 3.6 },
  low: { depth: 9.95 },
  air: { depth: 10.9 },
  glow: { depth: 90.45, add: true },
} as const satisfies Record<string, { depth: number; add?: boolean }>;
export type LayerName = keyof typeof LAYERS;

type Bob = Phaser.GameObjects.Bob;

/** The layers' Blitters over the sheet (townFxArt.ts bakeTownFx, painted by now), gone with the scene. */
export class TownLayers {
  private readonly blitters: Record<LayerName, Phaser.GameObjects.Blitter>;
  private readonly frames = new Map<string, Phaser.Textures.Frame>();
  private readonly texture: Phaser.Textures.Texture;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.texture = scene.textures.get(TOWN_FX_SHEET);
    const layer = ({ depth, add }: { depth: number; add?: boolean }): Phaser.GameObjects.Blitter => {
      const blitter = scene.add.blitter(0, 0, TOWN_FX_SHEET).setDepth(depth);
      return add ? blitter.setBlendMode(Phaser.BlendModes.ADD) : blitter;
    };
    this.blitters = Object.fromEntries(Object.entries(LAYERS).map(([name, l]) => [name, layer(l)])) as typeof this.blitters;
  }

  frame(name: string): Phaser.Textures.Frame {
    let frame = this.frames.get(name);
    if (!frame) {
      frame = this.texture.get(name);
      this.frames.set(name, frame);
    }
    return frame;
  }

  /** A hidden Bob of `layer`, to place, show and change. */
  bob(layer: LayerName, frame: string): Bob {
    return this.blitters[layer].create(0, 0, this.frame(frame), false);
  }

  /** A hidden picture drawn on a prop whose middle is `at`, to place and show: over the prop, under who stands before it (standing.ts). */
  onProp(at: () => { y: number }, frame: string): Phaser.GameObjects.Image {
    const image = this.scene.add.image(0, 0, this.texture, frame).setOrigin(0).setVisible(false);
    return stand(this.scene, image, () => at().y + ON_PROP);
  }

  /** Once a frame, after the Bobs: a layer with nothing to show is left out, an added one's change of blend mode with it. */
  tidy(): void {
    for (const blitter of Object.values(this.blitters)) blitter.visible = this.shown && blitter.children.list.some((bob) => bob.visible);
  }

  /** For the measuring scripts: every layer off or on. */
  show(on: boolean): void {
    this.shown = on;
    this.tidy();
  }
  private shown = true;
}

/** A Bob's picture: Phaser's types keep it to the Bob. */
export const pictureOf = (bob: Bob | Phaser.GameObjects.Image): Phaser.Textures.Frame =>
  (bob as unknown as { frame: Phaser.Textures.Frame }).frame;

/** Puts a Bob's (or onProp's picture's) middle on (x, y), on whole px. */
export function centre(bob: Bob | Phaser.GameObjects.Image, x: number, y: number): void {
  const { width, height } = pictureOf(bob);
  bob.x = Math.round(x - width / 2);
  bob.y = Math.round(y - height / 2);
}

// the HUD, and a toast of two lines under it (y 100..152)
const HUD_BAND = 160;

/** The town as the effects read it, brought up to date once a frame. */
export class Air {
  /** ms the effects have run, their own clock: it stands still when they do */
  time = 0;
  /** s since the last frame, at most a twentieth; to a part, since its own last turn (townFx.ts TURN) */
  dt = 0;
  /** the hour, 0..24 */
  hour = 12;
  weather: Weather = "clear";
  season: Season = "spring";
  /** the town's event today */
  festival: TownEventKind | null = null;
  /** the econDay the weather and the festivals go by */
  day = 0;
  /** px a second to the right: a breeze that swells and drops, stronger in a storm */
  wind = 0;
  /** the OS asks for less motion: what only repeats stands still */
  still = false;
  private view = { x: 0, y: 0, right: 0, bottom: 0 };

  step(scene: Phaser.Scene, delta: number): void {
    const ms = Math.min(delta, 50);
    this.time += ms;
    this.dt = ms / 1000;
    this.hour = (GameState.minutes / 60) % 24;
    const { scrollX, scrollY, width, height } = scene.cameras.main;
    this.view.x = scrollX;
    this.view.y = scrollY;
    this.view.right = scrollX + width;
    this.view.bottom = scrollY + height;
    const t = this.time / 1000;
    const storm = this.weather === "storm" ? 2.2 : this.weather === "rain" ? 1.4 : 1;
    this.wind = storm * (9 + 5 * Math.sin(t / 5.3) + 4 * Math.sin(t / 2.1 + 1));
  }

  /** What changes by the day, read now and then (the season and the weather are worked out from the clock each time). */
  look(): void {
    this.season = seasonToday();
    this.weather = weatherToday("town");
    this.day = econDay();
    this.festival = eventToday()?.kind ?? null;
    this.still = reducedMotion();
  }

  /** Whether anything within `r` px of (x, y) is on the screen. */
  sees(x: number, y: number, r = 0): boolean {
    const v = this.view;
    return x + r > v.x && x - r < v.right && y + r > v.y && y - r < v.bottom;
  }

  /** Whether y is up where the HUD and the toasts under it are: nothing is to be looked for there. */
  underHud(y: number): boolean {
    return y - this.view.y < HUD_BAND;
  }

  get wet(): boolean {
    return this.weather === "rain" || this.weather === "storm";
  }

  /** How far the evening's lights have come up over the daylight, 0..1: from 18:00 to 20:00, and out by 06:20. */
  get dusk(): number {
    const h = this.hour;
    if (h >= 18) return Math.min(1, (h - 18) / 2);
    return h < 5.2 ? 1 : Math.max(0, 1 - (h - 5.2) / 1.1);
  }
}

/** A mote as it sets out. */
export interface MoteSpec {
  x: number;
  y: number;
  /** px a second, and what they gain a second */
  vx?: number;
  vy?: number;
  ax?: number;
  ay?: number;
  /** s */
  life: number;
  /** its pictures, in turn over its life */
  frames: readonly string[];
  /** its colours, in turn over its life (white: the picture's own) */
  tints?: readonly number[];
  /** its alpha at its fullest, and the shares of its life it comes up and goes out over */
  alpha?: number;
  fade?: readonly [number, number];
  /** px it sways to either side, and how many times over its life */
  sway?: readonly [number, number];
  /** the ground: it bounces there once and lies still */
  floor?: number;
  flip?: boolean;
  /** the share of its alpha it keeps behind a name tag */
  behind?: number;
}

interface Mote extends Required<Omit<MoteSpec, "frames" | "floor" | "flip">> {
  bob: Bob;
  pictures: Phaser.Textures.Frame[];
  floor: number;
  age: number;
  /** the share a name tag before it leaves it, looked at again every few steps */
  shade: number;
  looked: number;
}
const NO_TINT: readonly number[] = [0xffffff];
const SOFT: readonly [number, number] = [0.15, 0.4];
const NO_SWAY: readonly [number, number] = [0, 0];

/** The motes of a layer, at most `cap` at once: one past that is not made. */
export class Motes {
  private readonly alive: Mote[] = [];
  private readonly spare: Bob[] = [];
  private readonly layers: TownLayers;
  private readonly layer: LayerName;
  private readonly cap: number;
  /** boxes (the name tags') a mote goes faint behind */
  private readonly shy: readonly Rect[];

  constructor(layers: TownLayers, layer: LayerName, cap: number, shy: readonly Rect[] = []) {
    this.layers = layers;
    this.layer = layer;
    this.cap = cap;
    this.shy = shy;
  }

  add(spec: MoteSpec): void {
    if (this.alive.length >= this.cap) return;
    const bob = this.spare.pop() ?? this.layers.bob(this.layer, spec.frames[0]);
    bob.setFlipX(spec.flip ?? false);
    this.alive.push({
      vx: 0,
      vy: 0,
      ax: 0,
      ay: 0,
      tints: NO_TINT,
      alpha: 1,
      fade: SOFT,
      sway: NO_SWAY,
      ...spec,
      behind: spec.behind ?? SHY_ALPHA,
      floor: spec.floor ?? Number.POSITIVE_INFINITY,
      bob,
      pictures: spec.frames.map((name) => this.layers.frame(name)),
      age: 0,
      shade: 1,
      looked: 0,
    });
  }

  /** Moves every mote on; `wind` px a second carries them all. */
  step(dt: number, wind = 0): void {
    for (let i = this.alive.length - 1; i >= 0; i--) {
      const m = this.alive[i];
      m.age += dt;
      const t = m.age / m.life;
      if (t >= 1) {
        m.bob.visible = false;
        this.spare.push(m.bob);
        this.alive[i] = this.alive[this.alive.length - 1];
        this.alive.pop();
        continue;
      }
      m.vx += m.ax * dt;
      m.vy += m.ay * dt;
      m.x += (m.vx + wind) * dt;
      m.y += m.vy * dt;
      if (m.y > m.floor) {
        m.y = m.floor;
        m.vy *= -0.35;
        m.vx *= 0.5;
      }
      const { bob } = m;
      bob.setFrame(m.pictures[Math.floor(t * m.pictures.length)]);
      bob.tint = m.tints[Math.floor(t * m.tints.length)];
      const [up, down] = m.fade;
      const alpha = m.alpha * Math.min(1, up > 0 ? t / up : 1, down > 0 ? (1 - t) / down : 1);
      if (m.looked++ % 4 === 0)
        m.shade = this.shy.some((r) => m.x > r.x - 5 && m.x < r.x + r.w + 5 && m.y > r.y - 5 && m.y < r.y + r.h + 5) ? m.behind : 1;
      bob.alpha = alpha * m.shade;
      centre(bob, m.x + (m.sway[0] ? Math.sin(t * m.sway[1] * Math.PI * 2) * m.sway[0] : 0), m.y);
      bob.visible = true;
    }
  }
}
// a mote behind a name tag, at this share of its alpha: the letters stay the brightest there
const SHY_ALPHA = 0.3;

/** Waits drawn anew from `ms` each time: true on the frame one is up. */
export class Now {
  private left: number;
  private readonly ms: readonly [number, number];

  constructor(ms: readonly [number, number], first = Math.random()) {
    this.ms = ms;
    this.left = ms[1] * first;
  }

  /** `rate` quickens (or slows) the wait. */
  due(dt: number, rate = 1): boolean {
    this.left -= dt * 1000 * rate;
    if (this.left > 0) return false;
    this.left = this.ms[0] + Math.random() * (this.ms[1] - this.ms[0]);
    return true;
  }
}
/** A roll between two numbers. */
export const between = (min: number, max: number): number => min + Math.random() * (max - min);
