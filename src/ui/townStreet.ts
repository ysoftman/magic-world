import type Phaser from "phaser";
import { GameState } from "../gameState";
import { T_WATER_A, T_WATER_B, TILE } from "../levels";
import { BANK_REACH } from "../sceneryGround";
import { type Air, between, centre, Motes, Now, type TownLayers } from "./townAir";
import { boardMark } from "./townHours";
import { RINGS } from "./townStreetArt";
import type { Rect } from "./Villagers";

// What goes on along the town's streets: the pond's fish and its steam at
// dawn (its light and its reflections are waterFx.ts's), the cold out of the cave, what blows in along the roads from
// the lands they lead to, the ABYSS gate drawing the air into its ring, and
// the note on the BOUNTY BOARD.
//
// Where things are is read off the map's tiles and the landmarks themselves,
// again every couple of seconds: the map editor paints and moves them.

type Spot = { x: number; y: number };
type Level = readonly (readonly number[])[];
const isWater = (level: Level, x: number, y: number): boolean => {
  const tile = level[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
  return tile === T_WATER_A || tile === T_WATER_B;
};
/** Open water about (x, y) for something `rx` and `ry` px either way: the banks come this far into the pool's own tiles (sceneryGround.ts). */
const openWater = (level: Level, x: number, y: number, rx: number, ry: number): boolean => {
  const [left, right, top, foot] = [
    x - rx - BANK_REACH.sides,
    x + rx + BANK_REACH.sides,
    y - ry - BANK_REACH.north,
    y + ry + BANK_REACH.south,
  ];
  return isWater(level, left, top) && isWater(level, right, top) && isWater(level, left, foot) && isWater(level, right, foot);
};

const pick = <T>(of: readonly T[]): T => of[Math.floor(Math.random() * of.length)];

const TWINKLE = ["glint-0", "glint-1", "glint-2", "glint-3", "glint-1", "glint-0"];
const RING_FRAMES = Array.from({ length: RINGS }, (_, i) => `ring-${i}`);
// the water's own crests (art/tilesets.ts), and paler
const FOAM = 0xc8ecff;

interface Swimmer {
  bob: Phaser.GameObjects.Bob;
  x: number;
  y: number;
  to: Spot | null;
  rest: number;
  beat: number;
}
const SWIMMERS = 3;
const SWIM_SPEED = 17;

/** The pond. */
export class TownPond {
  private cells: Array<[number, number]> = [];
  private readonly level: Level;
  private readonly layers: TownLayers;
  private readonly rings: Motes;
  private readonly steam: Motes;
  private readonly drops: Motes;
  private readonly fish: Phaser.GameObjects.Bob;
  private readonly swimmers: Swimmer[];
  private leap: { from: Spot; to: Spot; at: number; high: number } | null = null;
  private readonly rise = new Now([16000, 42000], 0.35);
  private steamOwed = 0;
  private lookedAt = -9000;

  constructor(layers: TownLayers, level: Level, labels: readonly Rect[]) {
    this.level = level;
    this.layers = layers;
    this.rings = new Motes(layers, "floor", 8, labels);
    this.drops = new Motes(layers, "low", 20, labels);
    this.steam = new Motes(layers, "low", 36, labels);
    this.swimmers = Array.from({ length: SWIMMERS }, () => ({
      bob: layers.bob("floor", "fish-shade-0"),
      x: 0,
      y: 0,
      to: null,
      rest: between(0, 3),
      beat: Math.random(),
    }));
    this.fish = layers.bob("low", "fish-level");
  }

  look(air: Air): void {
    if (air.time - this.lookedAt > 2000) {
      this.lookedAt = air.time;
      this.cells = [];
      for (const [ty, row] of this.level.entries())
        for (const [tx, tile] of row.entries()) if (tile === T_WATER_A || tile === T_WATER_B) this.cells.push([tx, ty]);
    }
    this.inView = this.cells.filter(([tx, ty]) => air.sees((tx + 0.5) * TILE, (ty + 0.5) * TILE, TILE / 2));
  }
  private inView: Array<[number, number]> = [];

  // somewhere on the water in view, clear of the banks
  private spot(rx: number, ry: number): Spot | null {
    for (let tries = 0; tries < 10 && this.inView.length; tries++) {
      const [tx, ty] = pick(this.inView);
      const at = { x: (tx + Math.random()) * TILE, y: (ty + Math.random()) * TILE };
      if (openWater(this.level, at.x, at.y, rx, ry)) return at;
    }
    return null;
  }

  step(air: Air): void {
    if (this.inView.length && !air.still) {
      this.mist(air);
      if (!this.leap && !air.wet && this.rise.due(air.dt, air.festival === "derby" ? 4 : 1)) this.jump(air);
    }
    this.swim(air);
    this.fly(air);
    this.rings.step(air.dt);
    this.drops.step(air.dt);
    this.steam.step(air.dt, air.wind * 0.5);
  }

  // It steams at dawn: the FISHER says so while the land's heat is up, and a little after.
  private mist(air: Air): void {
    const thick = Math.max(0, 1 - Math.abs(air.hour - 5.9) / 1.9) * (GameState.quest.volcanoBoss ? 0.5 : 1);
    if (!thick) return;
    this.steamOwed += this.inView.length * 0.6 * thick * air.dt;
    for (; this.steamOwed >= 1; this.steamOwed--) {
      const at = this.spot(6, 2);
      if (!at) return;
      this.steam.add({
        ...at,
        vy: between(-9, -4),
        life: between(3, 4.5),
        frames: [`mist-${Math.floor(Math.random() * 4)}`],
        tints: [0xe6eef8],
        alpha: 0.55,
        fade: [0.35, 0.55],
        flip: Math.random() < 0.5,
      });
    }
  }

  // Shapes going about under the surface, a way at a time
  private swim(air: Air): void {
    for (const s of this.swimmers) {
      if (!s.to && !air.still) {
        s.rest -= air.dt;
        if (s.rest <= 0) this.setOut(s, air);
      }
      const seen = s.x > 0 && isWater(this.level, s.x, s.y) && air.sees(s.x, s.y, 12);
      s.bob.visible = seen;
      s.bob.alpha = air.wet ? 0.16 : 0.34;
      if (!s.to || air.still) {
        centre(s.bob, s.x, s.y);
        continue;
      }
      const [dx, dy] = [s.to.x - s.x, s.to.y - s.y];
      const left = Math.hypot(dx, dy);
      const go = SWIM_SPEED * air.dt;
      if (left <= go) {
        s.to = null;
        s.rest = between(0.8, 4);
        continue;
      }
      s.x += (dx / left) * go;
      s.y += (dy / left) * go;
      s.beat = (s.beat + air.dt * 2.4) % 1;
      s.bob.setFrame(this.layers.frame(s.beat < 0.5 ? "fish-shade-0" : "fish-shade-1"));
      s.bob.setFlipX(dx < 0);
      centre(s.bob, s.x, s.y);
    }
  }
  private setOut(s: Swimmer, air: Air): void {
    s.rest = 1;
    const from = s.x > 0 && isWater(this.level, s.x, s.y) ? s : this.spot(9, 4);
    if (!from) return;
    if (from !== s) Object.assign(s, { x: from.x, y: from.y });
    for (let tries = 0; tries < 6; tries++) {
      const to = { x: s.x + between(-110, 110), y: s.y + between(-30, 30) };
      if (Math.abs(to.x - s.x) < 24 || !this.clear(s, to) || !air.sees(to.x, to.y)) continue;
      s.to = to;
      return;
    }
  }
  // open water all the way
  private clear(a: Spot, b: Spot): boolean {
    for (let i = 0; i <= 5; i++) if (!openWater(this.level, a.x + ((b.x - a.x) * i) / 5, a.y + ((b.y - a.y) * i) / 5, 9, 4)) return false;
    return true;
  }

  private jump(air: Air): void {
    const from = this.spot(11, 5);
    if (!from) return;
    const way = Math.random() < 0.5 ? -1 : 1;
    const to = [way, -way].map((d) => ({ x: from.x + d * between(36, 52), y: from.y + between(-4, 8) })).find((p) => this.clear(from, p));
    if (!to) return;
    this.leap = { from, to, at: air.time, high: between(30, 42) };
    this.splash(from);
  }
  private splash(at: Spot, much = 6): void {
    for (const late of [0, 1])
      this.rings.add({
        x: at.x,
        y: at.y,
        life: 0.9 + late * 0.35,
        frames: RING_FRAMES,
        tints: [FOAM],
        alpha: 0.75 - late * 0.3,
        fade: [0, 0.6],
      });
    for (let i = 0; i < much; i++)
      this.drops.add({
        x: at.x + between(-5, 5),
        y: at.y,
        vx: between(-42, 42),
        vy: between(-105, -50),
        ay: 330,
        life: between(0.35, 0.6),
        frames: ["dot"],
        tints: [0xffffff, FOAM],
        fade: [0, 0.2],
        floor: at.y + 4,
      });
  }
  private fly(air: Air): void {
    const { leap, fish } = this;
    fish.visible = !!leap;
    if (!leap) return;
    const t = (air.time - leap.at) / 760;
    if (t >= 1) {
      this.leap = null;
      fish.visible = false;
      this.splash(leap.to, 9);
      return;
    }
    const { from, to } = leap;
    fish.setFrame(this.layers.frame(t < 0.36 ? "fish-up" : t < 0.64 ? "fish-level" : "fish-down"));
    fish.setFlipX(to.x < from.x);
    centre(fish, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - leap.high * 4 * t * (1 - t));
  }
}

// the cave's dark: its middle over the ground at its mouth, from the landmark's
const MOUTH = { dy: 44, half: 20 };
const VIOLETS = [0x6d3ae0, 0x9a5cff, 0xd0b0ff];

export interface Roads {
  cave: () => Spot;
  /** the ABYSS gate's, once it stands */
  gate?: () => Spot;
  /** the roads out, on the map's edge, and the way in from there */
  exits: ReadonlyArray<{ to: "forest" | "snow" | "volcano"; at: () => Spot; dx: number; dy: number }>;
}

/** What comes in from outside: the cave's cold, the roads' air, the gate's pull. */
export class TownDraughts {
  private readonly o: Roads;
  private readonly cold: Motes;
  private readonly drift: Motes;
  private readonly embers: Motes;
  private readonly pull: Motes;
  private readonly well?: Phaser.GameObjects.Bob;
  private readonly puff = new Now([260, 520]);
  private readonly tug = new Now([60, 130]);
  private readonly gusts: Now[];

  constructor(layers: TownLayers, o: Roads, labels: readonly Rect[]) {
    this.o = o;
    this.cold = new Motes(layers, "low", 14, labels);
    this.drift = new Motes(layers, "air", 44, labels);
    this.embers = new Motes(layers, "glow", 16, labels);
    this.pull = new Motes(layers, "low", 18);
    this.gusts = o.exits.map(() => new Now([110, 300]));
    if (o.gate) {
      // on the ground, under everybody: a light over them turned their faces violet
      this.well = layers.bob("pool", "pool-lamp");
      this.well.tint = 0x7c4dff;
    }
  }

  step(air: Air): void {
    if (!air.still) {
      this.breathe(air);
      for (const [i, exit] of this.o.exits.entries()) if (this.gusts[i].due(air.dt)) this.blow(exit, air);
    }
    this.draw(air);
    this.cold.step(air.dt);
    this.drift.step(air.dt, air.wind * 0.3);
    this.embers.step(air.dt, air.wind * 0.3);
    this.pull.step(air.dt);
  }

  private breathe(air: Air): void {
    const { x, y } = this.o.cave();
    if (!air.sees(x, y + MOUTH.dy, 60) || !this.puff.due(air.dt)) return;
    const side = between(-1, 1);
    this.cold.add({
      x: x + side * MOUTH.half,
      y: y + MOUTH.dy + between(-4, 8),
      vx: side * 9 + between(-3, 3),
      vy: between(8, 15),
      ay: -2,
      life: between(2.8, 4.2),
      frames: [`mist-${Math.floor(Math.random() * 4)}`],
      tints: [air.season === "winter" ? 0xa8c4e4 : 0xd4e8fa],
      alpha: 0.52,
      fade: [0.25, 0.6],
      flip: Math.random() < 0.5,
    });
  }

  private blow(exit: Roads["exits"][number], air: Air): void {
    const { x, y } = exit.at();
    if (!air.sees(x, y, 150)) return;
    // along the road's width, from a little off the map
    const across = between(-44, 44);
    const at = { x: x - exit.dx * 36 + exit.dy * across, y: y - exit.dy * 36 + exit.dx * across };
    const pace = between(34, 74);
    const [vx, vy] = [exit.dx * pace, exit.dy * pace];
    if (exit.to === "snow") {
      // its flakes are nothing new to a winter town
      if (air.season === "winter") return;
      this.drift.add({
        ...at,
        vx,
        vy: vy + between(3, 10),
        life: between(3, 5.5),
        frames: [Math.random() < 0.3 ? "glint-1" : "dot"],
        tints: [0xf4faff],
        alpha: 0.95,
        fade: [0.1, 0.5],
        sway: [5, 1.5],
      });
    } else if (exit.to === "volcano") {
      const ember = Math.random() < 0.4;
      (ember ? this.embers : this.drift).add({
        ...at,
        vx,
        vy: vy * 0.8 + (ember ? -8 : 4),
        life: between(2.6, 4.6),
        frames: ["dot"],
        tints: ember ? [0xffc050, 0xff8a30, 0xe85a20, 0x9a3c20] : [Math.random() < 0.5 ? 0xa8a4ae : 0x5c5864],
        alpha: ember ? 1 : 0.8,
        fade: [0.1, 0.5],
        sway: [6, 1.3],
      });
    } else {
      // down off its trees, green or pale
      this.drift.add({
        ...at,
        vx,
        vy: vy + between(-2, 6),
        life: between(3, 5.5),
        frames: ["dot"],
        tints: [Math.random() < 0.5 ? 0xb8e070 : 0xf4f0b0],
        alpha: 0.9,
        fade: [0.2, 0.5],
        sway: [7, 2],
      });
    }
  }

  // Specks off the ground round the gate, drawn in to its middle
  private draw(air: Air): void {
    const { well } = this;
    if (!this.o.gate || !well) return;
    const { x, y } = this.o.gate();
    well.visible = air.sees(x, y, 60);
    if (!well.visible) return;
    well.alpha = (0.3 + 0.35 * air.dusk) * (air.still ? 1 : 0.85 + 0.15 * Math.sin(air.time / 700));
    centre(well, x, y + 28);
    if (air.still || !this.tug.due(air.dt)) return;
    const a = Math.random() * Math.PI * 2;
    const [dx, dy] = [Math.cos(a) * between(34, 50), Math.sin(a) * 26 + 10];
    const life = between(0.9, 1.4);
    // slow off the ground, faster and faster in
    this.pull.add({
      x: x + dx,
      y: y - 3 + dy,
      vx: -dx * 0.2,
      vy: -dy * 0.2,
      ax: (-dx * 1.6) / life ** 2,
      ay: (-dy * 1.6) / life ** 2,
      life,
      frames: ["dot"],
      tints: VIOLETS,
      fade: [0.3, 0.15],
    });
  }
}

/** The note on the BOUNTY BOARD: today's jobs, unread till the hero's first look, and a tick once one is ready to hand in. */
export class TownBoard {
  private readonly note: Phaser.GameObjects.Image;
  private readonly glint: Phaser.GameObjects.Image;
  private readonly at: () => Spot;
  private mark: ReturnType<typeof boardMark> = null;
  /** ms into the glint now on it, and where on it that is */
  private lit = 0;
  private spot: Spot = { x: 0, y: 0 };

  constructor(layers: TownLayers, at: () => Spot) {
    this.at = at;
    this.note = layers.onProp(at, "paper");
    this.glint = layers.onProp(at, TWINKLE[0]);
  }

  look(air: Air): void {
    const { x, y } = this.at();
    const { bounty, delivery, inventory } = GameState;
    this.mark = air.sees(x, y, 50) ? boardMark({ bounty, delivery, inventory: { ...inventory } }, air.day) : null;
    this.note.visible = !!this.mark;
    if (!this.mark) this.glint.visible = false;
    else this.note.setFrame(this.mark === "ready" ? "badge" : "paper");
  }

  step(air: Air): void {
    if (!this.mark) return;
    const { x, y } = this.at();
    // two small hops every couple of seconds
    const t = (air.time % 2200) / 520;
    const hop = !air.still && t < 1 ? Math.abs(Math.sin(t * Math.PI * 2)) * (t < 0.5 ? 5 : 3) : 0;
    centre(this.note, x + NOTE.dx, y + NOTE.dy - hop);
    if (air.still) return;
    this.lit -= air.dt * 1000;
    if (this.lit < -between(200, 900)) {
      this.lit = GLINT_MS;
      this.spot = { x: between(-9, 9), y: between(-9, 6) };
      this.glint.setTint(this.mark === "ready" ? 0xfff0a0 : 0xffffff);
    }
    this.glint.visible = this.lit > 0;
    if (this.lit <= 0) return;
    this.glint.setFrame(TWINKLE[Math.floor((1 - this.lit / GLINT_MS) * TWINKLE.length)]);
    centre(this.glint, x + NOTE.dx + this.spot.x, y + NOTE.dy + this.spot.y);
  }
}
const GLINT_MS = 550;
// pinned at the board's lower left; its lantern hangs at the right
const NOTE = { dx: -21, dy: 0 };
