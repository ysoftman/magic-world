import Phaser from "phaser";
import { TILE_VARIANTS } from "../art/tilesets";
import { GameState } from "../gameState";
import { TILE } from "../levels";
import { ART_PX } from "../pixelart";
import { weatherToday } from "../weather";
import { calm, FxPool, type OwnFx, playOwn, warmOwn } from "./fxKit";
import { LaidImage } from "./laidImage";
import { DROP, mirrorBox, type Wet } from "./mirror";
import { daylightAt, lowSunAt, moonAt, regionOf } from "./sun";

// What a pool gives back, on every map with water: whoever stands or walks at
// its north bank upside down in it, broken by the ripples; the sun in sparks
// on a clear day; the moon on a clear night.
//
// The pools are found by their tiles' numbers, which hold whatever is drawn on
// them (sceneryGround.ts), and nothing here is on the ground: a picture is cut
// to the water, inside the bank round it (ui/mirror.ts).

// over the drawn pools and their banks (TRANSITION_DEPTH, 1), under the roads' dressing
const MIRROR_DEPTH = 1.05;
const SPARK_DEPTH = 1.06;
// over the night (90), as the fireflies are: under it the moon was a grey smear
const MOON_DEPTH = 90.4;

// the ripples: strips this many px high, each pushed aside in turn, a step at a time
const STRIP = 4;
const STILL_STRIP = 8;
const RIPPLE_MS = 130;
// Any thinner and only its black outline showed, a smudge on the dark water
const MIRROR_ALPHA = 0.55;
const MIRROR_TINT = 0xdce8f6;
// most strips at once: the hero, two more and a bank of trees
const MOST_STRIPS = 120;

/** Something a pool may show: its picture, where its box is and the line it stands on, in map px. */
export interface Mirrored {
  key: string;
  frame: string | number;
  left: number;
  top: number;
  w: number;
  flipX: boolean;
  ground: number;
}

const SPARK: OwnFx = {
  key: "water-spark",
  w: 7,
  h: 7,
  ox: 3,
  oy: 3,
  frames: 7,
  ms: 620,
  draw: (p, t) => {
    const s = Math.sin(t * Math.PI);
    const arm = Math.round(s * 3);
    for (let i = 1; i <= arm; i++) {
      const a = s * (1 - i / 4.5);
      // wider than high, as light on a flat
      for (const [x, y] of [
        [i, 0],
        [-i, 0],
        [0, i],
        [0, -i],
      ])
        if (y === 0 || i < 3) p.px(x, y, 0xdff0ff, a * 0.7);
    }
    p.px(0, 0, 0xffffff, s);
  },
};

// a spark's when the sun is low
const LOW_SPARK = 0xffcf96;

const MOON_ROWS = 13;
// a disc low in the water, its lines sliding on one another, and its light
// coming down to the near bank in shorter and shorter ones
const MOON: OwnFx = {
  key: "water-moon",
  w: 27,
  h: 34,
  ox: 13,
  oy: 7,
  frames: 16,
  ms: 3200,
  loop: true,
  draw: (p, t) => {
    for (let y = -6; y < 26; y++) {
      const disc = y < MOON_ROWS - 6;
      // every third line of the disc is a ripple's dark side
      if (disc ? y % 3 === 0 && y > -4 : y % 2 === 0) continue;
      const turn = (t + y * 0.13) * Math.PI * 2;
      const half = disc ? Math.sqrt(Math.max(0, 42 - y * y)) : 5 * (1 - (y - 6) / 24) * (0.55 + 0.45 * Math.sin(turn * 2 + y));
      const push = Math.round(Math.sin(turn) * (disc ? 1 : 2));
      const a = disc ? 0.85 : 0.5 * (1 - (y - 6) / 22);
      for (let x = -Math.round(half); x <= Math.round(half); x++) p.px(x + push, y, disc ? 0xe8f0ff : 0xb9d0f5, a);
    }
  },
};

// every number a water tile is drawn by
const WATER: ReadonlySet<number> = new Set([...TILE_VARIANTS.waterA, ...TILE_VARIANTS.waterB]);

export class WaterFx {
  private readonly scene: Phaser.Scene;
  private readonly wetCells = new Set<number>();
  private readonly cells: [number, number][] = [];
  private readonly strips: LaidImage[] = [];
  private readonly sparks: FxPool;
  private readonly moons: { sprite: Phaser.GameObjects.Sprite; x: number; y: number }[] = [];
  private readonly clear: () => boolean;
  private still: Mirrored[] = [];
  private ms = 0;
  private spark = 0;
  private lit = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const region = regionOf(scene.sys.settings.key);
    this.clear = () => weatherToday(region) === "clear";
    for (const o of scene.children.list)
      if (o instanceof Phaser.Tilemaps.TilemapLayer && o.depth < 1)
        o.forEachTile(({ index, x, y }) => {
          if (!WATER.has(index)) return;
          this.wetCells.add(y * 1024 + x);
          this.cells.push([x, y]);
        });
    this.sparks = new FxPool(scene, SPARK, 10, { depth: SPARK_DEPTH, add: true });
    if (this.cells.length === 0 || region === "dungeon") return;
    warmOwn(scene, SPARK, MOON);
    this.lit = this.clear() ? 1 : 0;
    for (const [x, y] of this.moonSpots()) {
      const sprite = playOwn(scene, MOON, x, y, { depth: MOON_DEPTH, add: true, phase: ((x * 7 + y) % 10) / 10 }).setVisible(false);
      if (calm()) sprite.stop();
      this.moons.push({ sprite, x, y });
    }
  }

  /** none of it to do on a map without water */
  get dry(): boolean {
    return this.cells.length === 0;
  }

  private readonly wet: Wet = (tx, ty) => this.wetCells.has(ty * 1024 + tx);

  // The middle of each pool that has room for a moon: two cells across and two
  // down in the water all round
  private moonSpots(): [number, number][] {
    const spots: [number, number][] = [];
    const seen = new Set<number>();
    for (const [sx, sy] of this.cells) {
      if (seen.has(sy * 1024 + sx)) continue;
      const pool: [number, number][] = [];
      const open: [number, number][] = [[sx, sy]];
      seen.add(sy * 1024 + sx);
      for (let at = open.pop(); at; at = open.pop()) {
        pool.push(at);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const [nx, ny] = [at[0] + dx, at[1] + dy];
          if (!this.wet(nx, ny) || seen.has(ny * 1024 + nx)) continue;
          seen.add(ny * 1024 + nx);
          open.push([nx, ny]);
        }
      }
      const mx = pool.reduce((sum, [x]) => sum + x + 0.5, 0) / pool.length;
      const my = pool.reduce((sum, [, y]) => sum + y + 0.5, 0) / pool.length;
      const room = pool
        .filter(([x, y]) => this.wet(x + 1, y) && this.wet(x, y + 1) && this.wet(x + 1, y + 1))
        .sort((a, b) => Math.hypot(a[0] + 1 - mx, a[1] + 1 - my) - Math.hypot(b[0] + 1 - mx, b[1] + 1 - my))[0];
      if (room) spots.push([(room[0] + 1) * TILE, (room[1] + 0.75) * TILE]);
    }
    return spots;
  }

  /** What stands on the map now (ui/shadeFx.ts): those at a bank are kept. */
  stand(things: readonly Mirrored[]): void {
    this.still = things.filter((it) => mirrorBox(it, this.wet));
  }

  step(delta: number, walkers: Iterable<Mirrored>): void {
    if (this.dry) return;
    if (!calm()) this.ms += delta;
    const view = this.scene.cameras.main.worldView;
    let used = 0;
    const show = (it: Mirrored, high: number): void => {
      if (it.left > view.right || it.left + it.w < view.x || it.ground < view.y - 100 || it.ground > view.bottom) return;
      const box = mirrorBox(it, this.wet);
      if (box) used = this.mirror(it, box, high, used);
    };
    for (const it of walkers) show(it, STRIP);
    for (const it of this.still) show(it, STILL_STRIP);
    for (let i = used; i < this.strips.length; i++) this.strips[i].setVisible(false);
    this.light(delta, view);
  }

  private mirror(it: Mirrored, box: { x0: number; x1: number; y0: number; y1: number }, high: number, used: number): number {
    const [left, top, ground] = [Math.round(it.left), Math.round(it.top), Math.round(it.ground)];
    const beat = Math.floor(this.ms / RIPPLE_MS);
    // the column of the picture under the water's left edge, from whichever side it faces
    const w = Math.round(box.x1 - box.x0);
    const col = it.flipX ? Math.round(left + it.w - box.x1) : Math.round(box.x0 - left);
    const end = Math.min(box.y1, 2 * ground + DROP - top);
    for (let y = Math.round(box.y0); y < end && used < MOST_STRIPS; y += high) {
      const n = Math.min(high, end - y);
      const row = 2 * ground + DROP - y - n - top;
      if (row < 0) break;
      const deep = y - ground - DROP;
      const strip = this.strips[used] ?? this.newStrip();
      used++;
      if (strip.texture.key !== it.key || strip.frame.name !== `${it.frame}`) strip.setTexture(it.key, it.frame);
      strip.setPosition(left, top).setCrop(col, row, w, n);
      const push = Math.round(Math.sin(beat * 0.55 + y * 0.16) * (0.6 + deep / 45)) * ART_PX;
      strip.setAlpha(MIRROR_ALPHA * Math.max(0.2, 1 - deep / 90)).setVisible(true);
      strip.lay.setTransform(it.flipX ? -1 : 1, 0, 0, -1, (it.flipX ? 2 * left + it.w : 0) + push, 2 * ground + DROP);
    }
    return used;
  }

  private newStrip(): LaidImage {
    const strip = this.scene.add.existing(new LaidImage(this.scene, 0, 0, "__DEFAULT"));
    strip.setOrigin(0).setTint(MIRROR_TINT).setDepth(MIRROR_DEPTH);
    this.strips.push(strip);
    return strip;
  }

  // the sparks by day and the moons by night, both a clear sky's
  private light(delta: number, view: Phaser.Geom.Rectangle): void {
    this.lit = Phaser.Math.Clamp(this.lit + (this.clear() ? delta : -delta) / 8000, 0, 1);
    const h = (GameState.minutes / 60) % 24;
    const moon = moonAt(h) * this.lit;
    for (const { sprite, x, y } of this.moons)
      sprite
        .setVisible(moon > 0.02 && x > view.x - 40 && x < view.right + 40 && y > view.y - 60 && y < view.bottom + 40)
        .setAlpha(moon * 0.42);
    const low = Math.max(lowSunAt(h, "left"), lowSunAt(h, "right"));
    const sun = Math.max(daylightAt(h), low) * this.lit;
    if (sun < 0.1 || this.moons.length + this.cells.length === 0 || calm()) return;
    this.spark -= delta * sun;
    if (this.spark > 0) return;
    this.spark = 90 + Math.random() * 170;
    const [tx, ty] = this.cells[Math.floor(Math.random() * this.cells.length)];
    const [x, y] = [(tx + Math.random()) * TILE, (ty + Math.random()) * TILE];
    const inside = (dx: number, dy: number): boolean => this.wet(Math.floor((x + dx) / TILE), Math.floor((y + dy) / TILE));
    if (!view.contains(x, y) || !inside(-22, 0) || !inside(22, 0) || !inside(0, -28) || !inside(0, 20)) return;
    this.sparks.play(Math.round(x / ART_PX) * ART_PX, Math.round(y / ART_PX) * ART_PX)?.setTint(low > 0.4 ? LOW_SPARK : 0xffffff);
  }
}
