import type Phaser from "phaser";
import { T_GRASS, T_PATH, TILE } from "../levels";
import { type Air, between, centre, Now, type TownLayers } from "./townAir";
import type { Rect } from "./Villagers";

// A few doves down on a road or the grass, pecking about, up and away as the
// hero comes near and back somewhere else when it is quiet. A robin or two in
// the winter. By day and in the dry only.

type Spot = { x: number; y: number };
interface Bird {
  bob: Phaser.GameObjects.Bob;
  shade: Phaser.GameObjects.Bob;
  x: number;
  y: number;
  /** over the ground */
  up: number;
  left: boolean;
  /** what it does now, and how long it goes on */
  does: "peck" | "stand" | "hop" | "land" | "leave" | "gone";
  t: number;
  ms: number;
  from: Spot;
  to: Spot;
  high: number;
  wing: number;
}
const FLOCK = 5;
// the hero nearer than this sends them up; no spot of theirs is nearer than the other
const [SCARE, HERO_CLEAR] = [76, 210];
const FLY_MS = 1500;

export class TownBirds {
  private readonly layers: TownLayers;
  private readonly birds: Bird[];
  private readonly level: readonly (readonly number[])[];
  private readonly hero: Spot;
  private readonly keepOff: () => readonly Spot[];
  private readonly labels: readonly Rect[];
  private readonly back = new Now([9000, 26000], 0.12);
  private down = false;

  constructor(
    layers: TownLayers,
    o: { level: readonly (readonly number[])[]; hero: Spot; keepOff: () => readonly Spot[] },
    labels: readonly Rect[],
  ) {
    this.layers = layers;
    this.level = o.level;
    this.hero = o.hero;
    this.keepOff = o.keepOff;
    this.labels = labels;
    this.birds = Array.from({ length: FLOCK }, () => {
      const shade = layers.bob("floor", "bird-shade");
      const spot = { x: 0, y: 0 };
      return {
        bob: layers.bob("low", "dove-stand"),
        shade,
        ...spot,
        up: 0,
        left: false,
        does: "gone",
        t: 0,
        ms: 0,
        from: spot,
        to: spot,
        high: 0,
        wing: Math.random(),
      };
    });
  }

  look(air: Air): void {
    if (!this.down) return;
    const here = this.birds.filter((b) => b.does !== "gone" && b.does !== "leave");
    const home = air.wet || air.hour < 6.3 || air.hour > 18.4;
    if (home || here.some((b) => Math.hypot(b.x - this.hero.x, b.y - this.hero.y) < SCARE))
      for (const [i, b] of here.entries()) this.leave(b, i);
    // the flock's place scrolled well off: it may come down again nearer
    else if (here.length && !here.some((b) => air.sees(b.x, b.y, 220))) for (const b of here) this.away(b);
    if (this.birds.every((b) => b.does === "gone")) this.down = false;
  }

  step(air: Air): void {
    if (!this.down) {
      if (air.still || air.wet || air.hour < 6.6 || air.hour > 18 || !this.back.due(air.dt)) return;
      this.come(air);
      return;
    }
    const kind = air.season === "winter" ? "robin" : "dove";
    for (const b of this.birds) if (b.does !== "gone") this.move(b, air, kind);
  }

  // Out of the sky onto a clear bit of ground in view
  private come(air: Air): void {
    const spot = this.ground(air);
    if (!spot) return;
    this.down = true;
    const flock = air.season === "winter" ? 2 : 3 + Math.floor(Math.random() * (FLOCK - 2));
    const way = Math.random() < 0.5 ? -1 : 1;
    for (const [i, b] of this.birds.slice(0, flock).entries()) {
      const to = { x: spot.x + between(-46, 46), y: spot.y + between(-18, 18) };
      this.fly(b, { x: to.x - way * 330, y: to.y - 20 }, to, 230, 0);
      b.does = "land";
      b.t = -i * between(110, 220);
    }
  }
  private ground(air: Air): Spot | null {
    for (let tries = 0; tries < 24; tries++) {
      const [ty, tx] = [Math.floor(Math.random() * this.level.length), Math.floor(Math.random() * this.level[0].length)];
      // open on both sides, where the flock spreads
      if (![-1, 0, 1].every((d) => [T_GRASS, T_PATH].includes(this.level[ty][tx + d]))) continue;
      const at = { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
      if (!air.sees(at.x, at.y, -70) || air.underHud(at.y - 30) || Math.hypot(at.x - this.hero.x, at.y - this.hero.y) < HERO_CLEAR)
        continue;
      if (this.keepOff().some((s) => Math.abs(s.x - at.x) < 110 && Math.abs(s.y - at.y) < 70)) continue;
      if (this.labels.some((r) => at.x > r.x - 60 && at.x < r.x + r.w + 60 && at.y > r.y - 34 && at.y < r.y + r.h + 34)) continue;
      return at;
    }
    return null;
  }

  private fly(b: Bird, from: Spot, to: Spot, high: number, t: number): void {
    Object.assign(b, { from, to, high, t, ms: FLY_MS, x: from.x, y: from.y, left: to.x < from.x });
  }
  // up and off, away from the hero, one a beat after the other
  private leave(b: Bird, i: number): void {
    const way = b.x < this.hero.x ? -1 : 1;
    this.fly(
      b,
      { x: b.x, y: b.y },
      { x: b.x + way * between(320, 460), y: b.y - between(10, 70) },
      between(220, 300),
      -i * between(20, 70),
    );
    b.does = "leave";
  }
  private away(b: Bird): void {
    b.does = "gone";
    b.bob.visible = false;
    b.shade.visible = false;
  }

  private move(b: Bird, air: Air, kind: "robin" | "dove"): void {
    b.t += air.dt * 1000;
    const flying = b.does === "land" || b.does === "leave";
    let frame = "stand";
    if (flying && b.t < 0) {
      if (b.does === "land") return;
    } else if (flying) {
      const t = Math.min(1, b.t / b.ms);
      // down on a long slope that flattens; up steeply first
      const share = b.does === "land" ? (1 - t) ** 1.7 : 1 - (1 - t) ** 1.5;
      const along = b.does === "land" ? 1 - (1 - t) ** 1.35 : t ** 1.5;
      b.x = b.from.x + (b.to.x - b.from.x) * along;
      b.y = b.from.y + (b.to.y - b.from.y) * along;
      b.up = b.high * share;
      // beats hard off the ground and on to it, glides between
      b.wing += air.dt * (b.does === "leave" || t > 0.7 ? 9 : 5);
      frame = b.wing % 1 < 0.5 ? "up" : "down";
      if (t >= 1) {
        b.up = 0;
        if (b.does === "leave") {
          this.away(b);
          return;
        }
        this.rest(b);
      }
    } else {
      frame = this.potter(b, air.dt);
    }
    b.bob.setFrame(this.layers.frame(`${kind}-${frame}`));
    b.bob.setFlipX(b.left);
    centre(b.bob, b.x, b.y - 5 - b.up);
    centre(b.shade, b.x, b.y + 1);
    b.shade.alpha = 0.34 * (1 - Math.min(1, b.up / 150));
    b.bob.visible = true;
    b.shade.visible = b.shade.alpha > 0.02;
  }

  private rest(b: Bird): void {
    const roll = Math.random();
    b.does = roll < 0.5 ? "peck" : roll < 0.75 ? "stand" : "hop";
    b.t = 0;
    b.ms = b.does === "peck" ? between(700, 1500) : b.does === "stand" ? between(500, 1600) : 170 * Math.ceil(between(1, 3.9));
    if (b.does !== "peck" && Math.random() < 0.4) b.left = !b.left;
  }
  // On the ground: pecks, looks up, hops on a little
  private potter(b: Bird, dt: number): string {
    let frame = "stand";
    b.up = 0;
    if (b.does === "peck") frame = b.t % 260 < 130 ? "peck" : "stand";
    else if (b.does === "hop") {
      b.up = Math.sin(((b.t % 170) / 170) * Math.PI) * 4;
      b.x += (b.left ? -1 : 1) * 34 * dt;
    }
    if (b.t >= b.ms) this.rest(b);
    return frame;
  }
}
