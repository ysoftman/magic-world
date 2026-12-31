import type Phaser from "phaser";
import { dice } from "../fxPad";
import { EDITABLE_POS, FARM_POS, FISH_POS, FISH_SIGN_POS, T_GRASS, T_PATH, T_WATER_A, T_WATER_B, TILE } from "../levels";
import { weatherOn } from "../weather";
import { PROP_FEET } from "./standing";
import { type Air, between, centre, Motes, Now, pictureOf, type TownLayers } from "./townAir";
import type { Building } from "./townBuildings";
import type { FolkOptions } from "./townFolk";
import { texelsOfKey } from "./townParts";
import { PENNANTS, PUDDLE_SHAPES, PUDDLE_SIZES, WIRE_W } from "./townSeasonArt";
import type { Rect } from "./Villagers";

// What the calendar does to the town: after the rain, on a festival's day and
// through the seasons.

type Spot = { x: number; y: number };
type Level = readonly (readonly number[])[];
const pick = <T>(of: readonly T[]): T => of[Math.floor(Math.random() * of.length)];

const PUDDLES = 8;
// how far apart they lie, and how far from a landmark's spot (where somebody stands, a sign, a door)
const APART = TILE * 3.2;
const CLEAR = TILE * 1.2;
// from the middle of whoever walks to their soles
const SOLES = 29;
const WALK_RING = 220;
// drips go on till this hour of the morning after
const DRY_BY = 10;

interface Puddle extends Spot {
  size: number;
  shape: number;
}

/** The same tiles of road every time: by their own numbers, clear of the tags and of where people stand. */
function puddlesOn(level: Level, labels: readonly Rect[]): Puddle[] {
  const roads: Array<Puddle & { rank: number }> = [];
  const keep = Object.values(EDITABLE_POS);
  for (let ty = 1; ty < level.length - 1; ty++)
    for (let tx = 1; tx < level[ty].length - 1; tx++) {
      if (level[ty][tx] !== T_PATH) continue;
      const n = ty * 64 + tx;
      const x = Math.round((tx + 0.5) * TILE + (dice(n, 1) - 0.5) * 14);
      const y = Math.round((ty + 0.5) * TILE + (dice(n, 2) - 0.5) * 16);
      if (labels.some((r) => x + 36 > r.x && x - 36 < r.x + r.w && y + 16 > r.y && y - 16 < r.y + r.h)) continue;
      if (keep.some((p) => Math.hypot(p.x - x, p.y - y) < CLEAR)) continue;
      roads.push({ x, y, size: dice(n, 4) < 0.45 ? 2 : 1, shape: Math.floor(dice(n, 5) * PUDDLE_SHAPES), rank: dice(n, 3) });
    }
  const out: Puddle[] = [];
  for (const p of roads.sort((a, b) => a.rank - b.rank)) {
    if (out.length >= PUDDLES) break;
    if (out.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= APART)) out.push(p);
  }
  return out;
}

export interface PuddleOptions {
  level: Level;
  buildings: readonly Building[];
  folk: FolkOptions;
}

/** After the rain: puddles in the road, rings in them while it falls, splashes off whoever walks through, and drops off the eaves. */
export class TownPuddles {
  private readonly o: PuddleOptions;
  private readonly labels: readonly Rect[];
  private readonly scene: Phaser.Scene;
  private readonly layers: TownLayers;
  private readonly bobs: Phaser.GameObjects.Bob[];
  private readonly gleam: Phaser.GameObjects.Bob;
  private readonly rings: Motes;
  private readonly drops: Motes;
  private readonly drips: Motes;
  private puddles: Puddle[] = [];
  private seen: Puddle[] = [];
  private lookedAt = -9000;
  /** today: rain, the day after it, or neither */
  private state: "wet" | "drying" | "none" = "none";
  private dripping = false;
  private ice = false;
  private readonly rain = new Now([60, 190]);
  private readonly spark = new Now([1400, 3600], 0.3);
  /** ms left of the glint, and where it is */
  private lit = 0;
  private spot: Spot = { x: 0, y: 0 };
  private readonly trod = new Map<string, { x: number; y: number; next: number }>();
  private readonly eaves = new Map<string, Spot[]>();
  private readonly falls: Now[];

  constructor(scene: Phaser.Scene, layers: TownLayers, o: PuddleOptions, labels: readonly Rect[]) {
    this.scene = scene;
    this.layers = layers;
    this.o = o;
    this.labels = labels;
    this.bobs = Array.from({ length: PUDDLES }, () => layers.bob("floor", "puddle-0-0"));
    this.gleam = layers.bob("floor", "glint-0");
    this.rings = new Motes(layers, "floor", 14, labels);
    this.drops = new Motes(layers, "low", 24, labels);
    this.drips = new Motes(layers, "low", 14, labels);
    this.falls = o.buildings.map(() => new Now([900, 2600]));
  }

  look(air: Air): void {
    const yesterday = weatherOn(air.day - 1, "town", air.season);
    const after = yesterday === "rain" || yesterday === "storm";
    this.state = air.wet ? "wet" : after ? "drying" : "none";
    this.dripping = air.wet || (after && air.hour < DRY_BY);
    this.ice = air.season === "winter";
    if (air.time - this.lookedAt > 2000) {
      this.lookedAt = air.time;
      this.puddles = this.state === "none" ? [] : puddlesOn(this.o.level, this.labels);
    }
    if (this.state === "none") this.puddles = [];
    else if (!this.puddles.length) this.lookedAt = -9000;
    this.seen = [];
    for (const [i, bob] of this.bobs.entries()) {
      const p = this.puddles[i];
      bob.visible = !!p && air.sees(p.x, p.y, 30);
      if (!p || !bob.visible) continue;
      // the day after, each has drawn in a size
      const size = this.sizeOf(p);
      bob.setFrame(this.layers.frame(`${this.ice ? "ice" : "puddle"}-${size}-${p.shape}`));
      centre(bob, p.x, p.y);
      this.seen.push(p);
    }
  }

  private sizeOf(p: Puddle): number {
    return this.state === "drying" ? p.size - 1 : p.size;
  }

  step(air: Air): void {
    if (!air.still) {
      this.ripple(air);
      this.tread(air);
      this.drip(air);
    }
    this.glint(air);
    this.rings.step(air.dt);
    this.drops.step(air.dt);
    this.drips.step(air.dt, air.wind * 0.15);
  }

  private ripple(air: Air): void {
    if (this.state !== "wet" || this.ice || !this.seen.length) return;
    if (!this.rain.due(air.dt, this.seen.length / 5)) return;
    const p = pick(this.seen);
    const [w, h] = PUDDLE_SIZES[this.sizeOf(p)];
    this.ring(p.x + between(-w * 0.4, w * 0.4), p.y + between(-h * 0.4, h * 0.4), ["ring-0", w > 16 ? "ring-1" : "ring-0"], 0.7);
  }

  private ring(x: number, y: number, frames: readonly string[], alpha: number): void {
    this.rings.add({ x, y, life: 0.55, frames, tints: [0xd4e8ff], alpha, fade: [0, 0.6] });
  }

  // whoever steps through one: a ring and a few drops thrown up
  private tread(air: Air): void {
    if (this.ice || !this.seen.length) return;
    const { hero, villagers, keepers } = this.o.folk;
    this.walker("", hero.x, hero.y, air);
    for (const v of villagers()) this.walker(v.name, v.x, v.y, air);
    for (const [name, { sprite }] of keepers) this.walker(name, sprite.x, sprite.y, air);
  }
  private walker(name: string, x: number, y: number, air: Air): void {
    let was = this.trod.get(name);
    if (!was) {
      was = { x, y, next: 0 };
      this.trod.set(name, was);
    }
    const moved = Math.abs(x - was.x) + Math.abs(y - was.y) > 0.3;
    was.x = x;
    was.y = y;
    if (!moved || air.time < was.next) return;
    const foot = y + SOLES;
    const inside = this.seen.some((p) => {
      const [w, h] = PUDDLE_SIZES[this.sizeOf(p)];
      return ((x - p.x) / w) ** 2 + ((foot - p.y) / (h + 4)) ** 2 < 1;
    });
    if (!inside) return;
    was.next = air.time + WALK_RING;
    this.ring(x, foot, ["ring-0", "ring-1"], 0.85);
    for (let i = 0; i < 6; i++)
      this.drops.add({
        x: x + between(-10, 10),
        y: foot - 2,
        vx: between(-55, 55),
        vy: between(-100, -40),
        ay: 340,
        life: between(0.3, 0.5),
        frames: [i < 3 ? "dot-2" : "dot"],
        tints: [0xffffff, 0xbcd8f8],
        fade: [0, 0.2],
        floor: foot + 3,
      });
  }

  // one drop at a time off the end of a roof, to the foot of the wall
  private drip(air: Air): void {
    if (!this.dripping) return;
    for (const [i, building] of this.o.buildings.entries()) {
      if (!this.falls[i].due(air.dt, air.wet ? 1 : 0.4)) continue;
      const { x, y } = building.at();
      if (!air.sees(x, y, 80)) continue;
      const key = building.key();
      let ends = this.eaves.get(key);
      if (!ends) {
        ends = eavesOf(this.scene, key);
        this.eaves.set(key, ends);
      }
      if (!ends.length) continue;
      const end = pick(ends);
      const [from, floor] = [y + end.y, y + FOOT];
      const gravity = 460;
      this.drips.add({
        x: x + end.x,
        y: from,
        ay: gravity,
        life: Math.sqrt((2 * (floor - from)) / gravity) + 0.14,
        frames: ["drip"],
        fade: [0.2, 0.1],
        floor,
      });
    }
  }

  // the day after, the sun finds one now and then
  private glint(air: Air): void {
    if (this.state !== "drying" || air.still || !this.seen.length) {
      this.gleam.visible = false;
      return;
    }
    this.lit -= air.dt * 1000;
    if (this.lit <= 0 && this.spark.due(air.dt)) {
      const p = pick(this.seen);
      const [w] = PUDDLE_SIZES[this.sizeOf(p)];
      this.spot = { x: p.x + between(-w * 0.6, w * 0.6), y: p.y + between(-3, 3) };
      this.lit = GLINT_MS;
    }
    this.gleam.visible = this.lit > 0;
    if (this.lit <= 0) return;
    this.gleam.setFrame(this.layers.frame(TWINKLE[Math.floor((1 - this.lit / GLINT_MS) * TWINKLE.length)]));
    centre(this.gleam, this.spot.x, this.spot.y);
  }
}
const TWINKLE = ["glint-0", "glint-1", "glint-2", "glint-1", "glint-0"];
const GLINT_MS = 450;

// a building's drawing is this many px square, on its middle, and stands on its bottom edge
const BOX = 128;
const FOOT = BOX / 2 - 2;

/** Where water runs off a building's roof, from its middle: the two ends of its widest, read off its outline. */
function eavesOf(scene: Phaser.Scene, key: string): Spot[] {
  const px = texelsOfKey(scene, key);
  if (!px) return [];
  const solid = (x: number, y: number): boolean => px[(y * BOX + x) * 4 + 3] > 200;
  return [1, -1].flatMap((way) => {
    const edge = Array.from({ length: 80 }, (_, i) => {
      for (let n = 0; n < BOX / 2; n++) if (solid(way > 0 ? n : BOX - 1 - n, i + 8)) return n;
      return BOX;
    });
    const out = Math.min(...edge);
    if (out === BOX) return [];
    let low = 0;
    for (const [i, n] of edge.entries()) if (n <= out + 3) low = i;
    const n = out + 2;
    return [{ x: (way > 0 ? n : BOX - 1 - n) - BOX / 2, y: low + 8 - BOX / 2 + 2 }];
  });
}

// where each building's string of flags hangs, of those that have one (the ARENA has its banners, the tent its bulbs)
const HUNG = ["house", "hut-elder", "stall-shop", "lodge-hunter", "forge"];
const nameOf = (building: Building): string => building.key().replace(/-(winter|autumn)$/, "");
// the fringe of the tent's roof, from its middle
const FRINGE = -2;
// the foot of the SHOP's awning, from its middle, and how far out its market pennants stand
const AWNING_FOOT = -14;
const STALL_SIDE = 74;
// the pond's pennants: at most this many, this far apart
const STAKES = 7;
const STAKE_APART = TILE * 1.4;
// how far from the water's tiles a stake may stand
const BY_WATER = 30;
const CONFETTI = [0xff6a5a, 0xffd848, 0x6ab8ff, 0x7ad880, 0xffffff];
const BULB_TINT = 0xffc864;

/** A festival's day: strings of flags on the houses, and each festival's own thing by the place it is for. */
export class TownFeast {
  private readonly scene: Phaser.Scene;
  private readonly layers: TownLayers;
  private readonly o: PuddleOptions;
  private readonly labels: readonly Rect[];
  private readonly strings: Phaser.GameObjects.Bob[];
  private readonly lights: Array<{ halo: Phaser.GameObjects.Bob; dot: Phaser.GameObjects.Bob }>;
  private readonly garland: Phaser.GameObjects.Bob;
  private readonly sheaves: Phaser.GameObjects.Bob[];
  private readonly wires: Phaser.GameObjects.Bob[];
  private readonly stars: Phaser.GameObjects.Bob[];
  private readonly shines: Phaser.GameObjects.Bob[];
  private stakes: Array<{ image: Phaser.GameObjects.Image; x: number; y: number; tone: number }> = [];
  private readonly confetti: Motes;
  private readonly toss = new Now([90, 260]);
  private readonly eaves = new Map<string, Spot[]>();
  private shop: Spot | null = null;
  private kind: Air["festival"] = null;
  private lookedAt = -9000;

  constructor(scene: Phaser.Scene, layers: TownLayers, o: PuddleOptions, labels: readonly Rect[]) {
    this.scene = scene;
    this.layers = layers;
    this.o = o;
    this.labels = labels;
    const bobs = (n: number, layer: "wall" | "glow", frame: string): Phaser.GameObjects.Bob[] =>
      Array.from({ length: n }, () => layers.bob(layer, frame));
    this.strings = bobs(HUNG.length, "wall", "bunting-1");
    this.lights = Array.from({ length: HUNG.length * 4 }, () => {
      const halo = layers.bob("glow", "halo-9");
      halo.tint = BULB_TINT;
      return { halo, dot: layers.bob("glow", "dot-2") };
    });
    this.garland = layers.bob("wall", "garland");
    this.sheaves = bobs(2, "wall", "sheaf");
    this.wires = bobs(2, "wall", "wire");
    this.stars = bobs(12, "wall", "star-off");
    this.shines = bobs(12, "glow", "halo-9");
    for (const shine of this.shines) shine.tint = BULB_TINT;
    this.confetti = new Motes(layers, "air", 16, labels);
  }

  look(air: Air): void {
    if (air.festival !== this.kind || air.time - this.lookedAt > 2000) {
      this.lookedAt = air.time;
      this.kind = air.festival;
      this.stake();
    }
    this.hang(air);
    this.farm(air);
    this.tent(air);
    for (const s of this.stakes) s.image.setVisible(air.sees(s.x, s.y, 40));
  }

  // the strings across the houses' fronts, under their roofs
  private hang(air: Air): void {
    let light = 0;
    this.shop = null;
    const night = air.dusk;
    for (const [i, name] of HUNG.entries()) {
      const string = this.strings[i];
      const building = this.kind && this.o.buildings.find((b) => nameOf(b) === name);
      const ends = building ? this.endsOf(building) : [];
      if (!building || ends.length < 2) {
        string.visible = false;
        continue;
      }
      const { x, y } = building.at();
      // the higher of its two eaves; the SHOP's under its awning, clear of the bottles
      const top = y + (name === "stall-shop" ? AWNING_FOOT : Math.min(ends[0].y, ends[1].y) + 2);
      string.visible = air.sees(x, y, 70);
      centre(string, x, top + 10);
      if (name === "stall-shop") this.shop = { x, y };
      // bulbs along the cord, from dusk
      for (let j = 0; j < 4; j++) {
        const { halo, dot } = this.lights[light++];
        halo.visible = dot.visible = string.visible && night > 0;
        if (!dot.visible) continue;
        const u = (j + 0.5) / 4;
        const at = { x: string.x + u * pictureOf(string).width, y: string.y + 2 + Math.round(3 * 4 * u * (1 - u)) * 2 };
        centre(halo, at.x, at.y);
        centre(dot, at.x, at.y);
        halo.alpha = 0.2 * night;
        dot.alpha = 0.85 * night;
        dot.tint = 0xffe8a8;
      }
    }
    for (; light < this.lights.length; light++) this.lights[light].halo.visible = this.lights[light].dot.visible = false;
  }

  private endsOf(building: Building): Spot[] {
    const key = building.key();
    let ends = this.eaves.get(key);
    if (!ends) {
      ends = eavesOf(this.scene, key);
      this.eaves.set(key, ends);
    }
    return ends;
  }

  // the harvest: straw along the field's back rail and a sheaf at each end of it
  private farm(air: Air): void {
    const on = this.kind === "harvest" && air.sees(FARM_POS.x, FARM_POS.y - TILE / 2, 120);
    this.garland.visible = on;
    for (const sheaf of this.sheaves) sheaf.visible = on;
    if (!on) return;
    const rail = FARM_POS.y - TILE * 1.5;
    centre(this.garland, FARM_POS.x, rail + 12);
    for (const [i, sheaf] of this.sheaves.entries()) centre(sheaf, FARM_POS.x + (i ? 1 : -1) * (TILE * 1.5 - 4), rail + 34);
  }

  // the lucky day: star bulbs under the tent's roof and down its two sides
  private tent(air: Air): void {
    const tent = this.kind === "lucky" ? this.o.buildings.find((b) => nameOf(b) === "tent-gambler") : undefined;
    const at = tent?.at();
    const on = !!at && air.sees(at.x, at.y, 80);
    for (const wire of this.wires) wire.visible = false;
    for (const star of this.stars) star.visible = on;
    if (!on || !at) return;
    const wire = this.wires[0];
    wire.visible = true;
    const y = at.y + FRINGE;
    centre(wire, at.x, y + 6);
    for (const [i, star] of this.stars.entries()) {
      if (i < 8) {
        const u = i / 7;
        centre(star, at.x - WIRE_W + u * WIRE_W * 2, y + 1 + 4 * u * (1 - u) * 8);
      } else {
        const [side, n] = [i % 2 ? 1 : -1, (i - 8) >> 1];
        centre(star, at.x + side * (WIRE_W - 1), y + 17 + n * 18);
      }
    }
  }

  // pennants on stakes: round the pond for the derby, either side of the SHOP on market day
  private stake(): void {
    const shop = this.kind === "market" ? this.o.buildings.find((b) => nameOf(b) === "stall-shop")?.at() : undefined;
    const spots = shop
      ? [-1, 1].map((side) => ({ x: shop.x + side * STALL_SIDE, y: shop.y + FOOT }))
      : this.kind === "derby"
        ? stakesOn(this.o.level, this.labels)
        : [];
    while (this.stakes.length < spots.length) {
      const i = this.stakes.length;
      const stake = { x: 0, y: 0, tone: i % PENNANTS, image: null as unknown as Phaser.GameObjects.Image };
      // its foot at the stake's y, sorted with whoever walks by it
      stake.image = this.layers.onProp(() => ({ y: stake.y - PROP_FEET }), `pennant-${stake.tone}-0`);
      this.stakes.push(stake);
    }
    for (const [i, s] of this.stakes.entries()) {
      const spot = spots[i];
      s.x = spot?.x ?? -999;
      s.y = spot?.y ?? -999;
      s.image.setPosition(s.x - 4, s.y - s.image.height);
    }
  }

  step(air: Air): void {
    this.confetti.step(air.dt, air.wind * 0.6);
    if (!this.kind) return;
    const blow = air.still ? 1 : air.time / Math.max(120, 420 - air.wind * 12);
    for (const [i, string] of this.strings.entries())
      if (string.visible) string.setFrame(this.layers.frame(`bunting-${air.still ? 1 : Math.round(Math.sin(blow + i * 1.7)) + 1}`));
    for (const [i, s] of this.stakes.entries()) s.image.setFrame(`pennant-${s.tone}-${air.still ? 0 : Math.floor(blow * 1.5 + i) % 3}`);
    // every other bulb, turn and turn about: under once a second
    const beat = air.still ? 0 : Math.floor(air.time / 700);
    for (const [i, star] of this.stars.entries()) {
      const on = (i + beat) % 2 === 0;
      const shine = this.shines[i];
      shine.visible = star.visible && on && air.dusk > 0;
      if (!star.visible) continue;
      star.setFrame(this.layers.frame(on ? "star-on" : "star-off"));
      if (!shine.visible) continue;
      centre(shine, star.x + 5, star.y + 5);
      shine.alpha = 0.55 * air.dusk;
    }
    if (this.kind === "market" && this.shop && !air.still && this.toss.due(air.dt) && air.sees(this.shop.x, this.shop.y, 90))
      this.confetti.add({
        x: this.shop.x + between(-66, 66),
        y: this.shop.y - between(24, 46),
        vy: between(14, 30),
        life: between(2.4, 3.6),
        frames: ["dot-2"],
        tints: [pick(CONFETTI)],
        fade: [0.1, 0.3],
        sway: [between(4, 9), between(1.5, 3)],
      });
  }
}

/** Grass by the water for the derby's stakes, spread round the pond, clear of the signs, the FISHER's spot and the tags. */
function stakesOn(level: Level, labels: readonly Rect[]): Spot[] {
  const wet = (x: number, y: number): boolean => {
    const tile = level[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
    return tile === T_WATER_A || tile === T_WATER_B;
  };
  const grass = (x: number, y: number): boolean => level[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] === T_GRASS;
  const keep = [FISH_POS, FISH_SIGN_POS];
  const out: Spot[] = [];
  // a step of a third of a tile: on grass, with water a little way off to one side
  for (let y = TILE / 2; y < level.length * TILE; y += TILE / 3)
    for (let x = TILE / 2; x < level[0].length * TILE; x += TILE / 3) {
      if (out.length >= STAKES) return out;
      if (!grass(x, y) || wet(x, y - 12)) continue;
      if (![wet(x + BY_WATER, y), wet(x - BY_WATER, y), wet(x, y + BY_WATER), wet(x, y - BY_WATER)].some(Boolean)) continue;
      if (labels.some((r) => x + 16 > r.x && x - 16 < r.x + r.w && y > r.y && y - 40 < r.y + r.h)) continue;
      if (keep.some((p) => Math.hypot(p.x - x, p.y - y) < CLEAR)) continue;
      if (out.every((q) => Math.hypot(q.x - x, q.y - y) >= STAKE_APART)) out.push({ x, y });
    }
  return out;
}
