import type Phaser from "phaser";
import { dice } from "../fxPad";
import { GameState } from "../gameState";
import { type Air, between, centre, pictureOf, type TownLayers } from "./townAir";
import { type LampHours, type LampKind, lampHours, litAt } from "./townHours";
import { paneOf } from "./townParts";

// The town's lights through the evening. The buildings' drawings have their
// windows and lanterns lit at every hour, so by day each is put out (a dark
// pane over it, townParts.ts paneOf), and after 18:00 they come on one by one,
// each at an hour of its own; past midnight the windows go dark again as the
// town sleeps, while the lanterns burn on till dawn. A rainy day lights some
// of them, a storm all.
//
// A light that is on glows (a halo in the air), and lies on the ground before
// its wall: under everybody's feet, so nobody's face is washed by it. At
// night a moth or two finds each lantern.

export interface TownLamp {
  kind: LampKind;
  /** where its building's (or sign's) middle is now: the map editor moves it */
  at: () => { x: number; y: number };
  /** the lamp, from there */
  dx: number;
  dy: number;
  /** the drawing its pane is found on, now */
  key?: () => string;
  /** NightOverlay's glows for it, and their colour */
  glows?: readonly Phaser.GameObjects.Image[];
  color?: number;
}

// the ground a building's light falls on, from its middle: its wall's foot
const FOOT = 64;
const WARM = 0xffb45c;
// redder than the flame: added to the grass's green, the flame's own gold came out lime
const ON_GROUND = 0xff8436;
// how bright a light lies on the ground at full dark
const POOL_ALPHA = { window: 0.62, lantern: 0.5, hearth: 0.6, sign: 0.45 } as const;
const HALO = { window: ["halo-15", 0.2], lantern: ["halo-15", 0.42], hearth: ["halo-22", 0.3], sign: ["halo-15", 0.4] } as const;

// a lamp catching: on, off and on again, ms from the first
const CATCH_MS = [70, 170] as const;

interface Lit {
  lamp: TownLamp;
  hours: LampHours;
  /** rolls under this on a rainy day are lit too */
  rainy: number;
  on: boolean;
  /** when it was lit, on the effects' clock; long ago for one lit as the town was built */
  since: number;
  pane?: Phaser.GameObjects.Image;
  paneKey?: string;
  lantern?: Phaser.GameObjects.Bob;
  halo: Phaser.GameObjects.Bob;
  pool?: Phaser.GameObjects.Bob;
  moths: Array<{ bob: Phaser.GameObjects.Bob; phase: number; speed: number; size: number }>;
}

export class TownLights {
  private readonly lit: Lit[] = [];
  private readonly scene: Phaser.Scene;
  private readonly layers: TownLayers;

  constructor(scene: Phaser.Scene, layers: TownLayers) {
    this.scene = scene;
    this.layers = layers;
  }

  add(lamp: TownLamp, air: Air): void {
    const index = this.lit.length;
    const { kind } = lamp;
    const l: Lit = {
      lamp,
      hours: lampHours(kind, index),
      rainy: dice(index, 4),
      on: false,
      since: Number.NEGATIVE_INFINITY,
      halo: this.layers.bob("glow", HALO[kind][0]),
      moths: [],
    };
    l.halo.tint = lamp.color ?? WARM;
    // the upstairs windows throw nothing on the ground a map can show
    if (kind !== "window" || lamp.dy > 0) {
      l.pool = this.layers.bob("pool", kind === "window" ? "pool-window" : kind === "hearth" ? "pool-hearth" : "pool-lamp");
      l.pool.tint = ON_GROUND;
    }
    if (kind === "sign") l.lantern = this.layers.bob("stand", "lantern");
    if (kind === "lantern" || kind === "sign")
      for (let i = 0; i < 2; i++)
        l.moths.push({ bob: this.layers.bob("air", "moth-0"), phase: between(0, 40), speed: between(0.8, 1.25), size: between(9, 15) });
    this.lit.push(l);
    l.on = this.isLit(l, air);
    this.turn(l);
  }

  private isLit(l: Lit, air: Air): boolean {
    if (l.lamp.kind === "hearth" || air.weather === "storm" || (air.weather === "rain" && l.rainy < 0.6)) return true;
    return litAt(air.hour, l.hours);
  }

  // NightOverlay's own glows go with the lamp: black, added, is nothing
  private turn(l: Lit): void {
    for (const glow of l.lamp.glows ?? []) glow.setTint(l.on ? (l.lamp.color ?? WARM) : 0);
  }

  /** A few times a second: what is lit, where it is, and what of it is in view. */
  look(air: Air): void {
    for (const l of this.lit) {
      const { lamp } = l;
      const on = this.isLit(l, air);
      if (on !== l.on) {
        l.on = on;
        l.since = air.time;
        this.turn(l);
      }
      const { x, y } = lamp.at();
      const seen = air.sees(x, y, 110);
      this.dressPane(l, x + lamp.dx, y + lamp.dy, seen, air);
      if (l.lantern) {
        centre(l.lantern, x + lamp.dx, y + lamp.dy);
        l.lantern.setFrame(this.layers.frame(this.burns(l, air) ? "lantern-lit" : "lantern"));
        l.lantern.visible = seen;
      }
      centre(l.halo, x + lamp.dx, y + lamp.dy);
      if (l.pool) centre(l.pool, x + lamp.dx, y + (lamp.kind === "sign" ? 34 : FOOT + pictureOf(l.pool).height / 2 - 3));
      const shines = seen && l.on && (air.dusk > 0 || lamp.kind === "hearth");
      l.halo.visible = shines;
      if (l.pool) l.pool.visible = shines;
      const out = shines && air.dusk > 0.7 && !air.wet && air.season !== "winter" && !air.still;
      for (const m of l.moths) m.bob.visible = out;
    }
  }

  // caught, or still catching
  private burns(l: Lit, air: Air): boolean {
    const since = air.time - l.since;
    return l.on && (air.still || since < CATCH_MS[0] || since > CATCH_MS[1]);
  }

  private dressPane(l: Lit, x: number, y: number, seen: boolean, air: Air): void {
    const { kind, key, dx, dy } = l.lamp;
    if (!key || (kind !== "window" && kind !== "lantern")) return;
    const drawing = key();
    // the house builds on: its windows are looked for on the drawing that is up
    if (drawing !== l.paneKey) {
      l.paneKey = drawing;
      const texture = paneOf(this.scene, drawing, { dx, dy }, kind);
      l.pane?.destroy();
      l.pane = texture ? this.scene.add.image(0, 0, texture).setDepth(PANE_DEPTH) : undefined;
    }
    l.pane?.setPosition(x + 0.5, y + 0.5).setVisible(seen && !this.burns(l, air));
  }

  /** Every frame: the flames' flicker, and the moths. */
  step(air: Air): void {
    const t = air.time / 1000;
    const soft = GameState.flashes ? 1 : 0.6;
    for (const [i, l] of this.lit.entries()) {
      if (!l.halo.visible) continue;
      const { kind, dx, dy } = l.lamp;
      const fire = kind === "hearth";
      // a flame's breath, three slow waves that never quite meet; a fire's is wider
      const wave = Math.sin(t * 5.1 + i) * 0.5 + Math.sin(t * 8.3 + i * 2.7) * 0.3 + Math.sin(t * 2.3 + i * 4.1) * 0.4;
      const flicker = air.still || kind === "window" ? 1 : 1 + wave * (fire ? 0.16 : 0.09) * soft;
      const level = fire ? 0.25 + 0.75 * air.dusk : air.dusk;
      const burns = this.burns(l, air) ? 1 : 0;
      l.halo.alpha = HALO[kind][1] * level * flicker * burns;
      if (l.pool) l.pool.alpha = POOL_ALPHA[kind] * level * flicker * burns;
      const { x, y } = l.lamp.at();
      for (const m of l.moths) {
        if (!m.bob.visible) continue;
        const a = t * m.speed + m.phase;
        // round the light, now near and now off, in a path that does not close
        const r = m.size * (0.85 + 0.25 * Math.sin(a * 1.3));
        centre(m.bob, x + dx + Math.cos(a * 2.9) * r, y + dy + 3 + Math.sin(a * 3.7 + m.phase) * r * 0.62);
        m.bob.setFrame(this.layers.frame(`moth-${Math.floor(t * 14 + m.phase) % 3}`));
      }
    }
  }
}
// a pane over its wall, under the parts that move and the light (townAir.ts)
const PANE_DEPTH = 3.15;

/** The sparks of a fire or a hammer: hot, then red, then out. */
export const SPARK_TINTS = [0xfff2b0, 0xffc648, 0xff8a2e, 0xd8451c] as const;
