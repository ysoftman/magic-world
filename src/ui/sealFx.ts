import Phaser from "phaser";
import { dice, Pad } from "../fxPad";
import { TILE } from "../levels";
import { leyPath } from "../leyPath";
import { ART_PX, readableCanvas } from "../pixelart";
import { cellCentre, SEALS, type SealRegion } from "../seals";
import { REGIONS } from "../treasure";
import { calm, playOwn, warmOwn } from "./fxKit";
import type { NightOverlay } from "./NightOverlay";
import {
  bakeBits,
  burst,
  burstAlpha,
  eachFrame,
  flow,
  inView,
  isBaked,
  LAMP_VIEW,
  litImage,
  litTexture,
  loopOn,
  SpotLamp,
  shine,
} from "./spotFx";
import { motes, PLATE_REFUSE, PLATE_WAKE, RAMPS, SEAL_BREAK, SEAL_FREE, SEAL_SMOKE, wink } from "./spotSheets";
import { STAND_STEP } from "./standing";

// A field's seal (ui/Seal.ts), alive. Shut, its red stone beats like a heart,
// faster with each plate awake. A plate stepped on in its turn stands up in
// light and sends it along the floor to the stone, and the line it ran stays
// lit; a wrong step runs every line red and out. The third plate's light
// reaching it, the stone bursts, and smokes until its keeper is called out;
// the keeper felled, what is left goes up pale. Then there is nothing.

const EMBERS = motes("spot-motes-red", "red", 9, 46);
// over a 96px stone, as ui/shrineFx.ts
const RUNE_UP = 3;
const FOOT_DOWN = 44;
// a beat, by the plates awake
const BEAT_MS = [2100, 1500, 1050];
const RED = 0xff5a4a;
const AMBER = 0xffa04d;

// ---- the lines on the floor

const LEY_KEY = "spot-ley";
// half a tile, so two to every step from tile to tile; its groove is 2 cells
const DASH = TILE / 2 / ART_PX;
const LEY_H = 7;
// under the plates (3.6) and all that stands
const LEY_DEPTH = 3.5;
// how fast the light runs to the stone: never so long the hero is gone, nor
// so short it is not seen to run
const RUN_MS_PER_DASH = 42;
const RUN_MS = [500, 1100];
const OUT_MS = 620;
const REST = 0.42;
// a dash is as hot as this at the light's head and cools over the next third of its run
const COOL = 3.2;

// one dash across and one down, whole cells both (no turned pixels), at the
// map's scale already: a Blitter's bobs have none of their own
function bakeLey(scene: Phaser.Scene): void {
  if (scene.textures.exists(LEY_KEY)) return;
  const side = DASH * ART_PX;
  const canvas = readableCanvas(side * 3, side);
  const ctx = canvas.getContext("2d");
  const lay = (p: Pad, n: number): void => {
    const out = new ImageData(side, side);
    const [from, to] = [new Uint32Array(p.data.buffer), new Uint32Array(out.data.buffer)];
    to.forEach((_, i) => {
      to[i] = from[Math.floor(Math.floor(i / side) / ART_PX) * DASH + Math.floor((i % side) / ART_PX)];
    });
    ctx?.putImageData(out, n * side, 0);
  };
  for (const down of [false, true]) {
    const p = new Pad(DASH, DASH, 0, DASH >> 1);
    const put = (along: number, off: number, c: number, a: number): void => {
      if (down) p.px((DASH >> 1) + off, along - (DASH >> 1), c, a);
      else p.px(along, off, c, a);
    };
    for (let i = 0; i < DASH; i++) {
      for (let o = -(LEY_H >> 1); o <= LEY_H >> 1; o++) put(i, o, RAMPS.amber[2], [0.42, 0.26, 0.12, 0.05][Math.abs(o)]);
      // cut by hand: a groove that wanders a cell, broken here and there
      if (i % 8 === 7) continue;
      const at = i % 16 < 8 ? 0 : -1;
      put(i, at, RAMPS.amber[4], 0.95);
      put(i, at + 1, RAMPS.amber[2], 0.8);
    }
    lay(p, down ? 1 : 0);
  }
  // where a line turns: a small cut diamond
  const p = new Pad(DASH, DASH, DASH >> 1, DASH >> 1);
  for (let y = -5; y <= 5; y++)
    for (let x = -5; x <= 5; x++) {
      const d = Math.abs(x) + Math.abs(y);
      if (d > 5) continue;
      p.px(x, y, RAMPS.amber[d === 3 || d === 0 ? 4 : 2], d === 3 || d === 0 ? 0.95 : 0.36);
    }
  lay(p, 2);
  const tex = scene.textures.addCanvas(LEY_KEY, canvas);
  ["across", "down", "turn"].forEach((name, n) => {
    tex?.add(name, 0, n * side, 0, side, side);
  });
}

interface Line {
  /** one object for all its dashes: as images of their own two lines cost 30 draws and more */
  strip: Phaser.GameObjects.Blitter;
  dashes: Phaser.GameObjects.Bob[];
  /** where the view was as its dashes were last told which are in it, once it lies still */
  still: { x: number; y: number } | null;
  run: number;
  /** when its light set out, and when it was put out; 0 not yet */
  lit: number;
  out: number;
}

export class SealFx {
  private readonly scene: Phaser.Scene;
  private readonly stone: Phaser.GameObjects.Image;
  private readonly hero: { x: number; y: number };
  private readonly region: SealRegion;
  private readonly plates: readonly Phaser.GameObjects.Image[];
  private readonly lines: (Line | undefined)[] = [];
  private stage: "asleep" | "shut" | "open" | "done" = "asleep";
  private awake = 0;
  // when all three lines surge, and the stone is to burst
  private surge = 0;
  private readonly lamp: SpotLamp;

  constructor(
    stone: Phaser.GameObjects.Image,
    plates: readonly Phaser.GameObjects.Image[],
    hero: { x: number; y: number },
    opts: { region: SealRegion; plate: [string, string]; night?: NightOverlay },
  ) {
    const scene = stone.scene;
    this.scene = scene;
    this.stone = stone;
    this.plates = plates;
    this.hero = hero;
    this.region = opts.region;
    // the shrine's stone in red (art/props.ts), so its rune is the same
    const rune = litImage(stone, litTexture(scene, "spot-rune", "shrine", "shrine-spent"));
    const plateKey = litTexture(scene, "spot-plate", ...opts.plate, 4);
    const glows = plates.map((p) => litImage(p, plateKey)?.setTint(AMBER));
    this.lamp = new SpotLamp(opts.night, stone.x, stone.y - RUNE_UP + 10, 128, 0.5);
    const still = calm();
    let rising: Phaser.GameObjects.Sprite | null = null;
    let risingOf: typeof this.stage = "asleep";
    let phase = 0;
    let level = 0;
    eachFrame(scene, (time, dt) => {
      phase = (phase + dt / BEAT_MS[Math.min(this.awake, BEAT_MS.length - 1)]) % 1;
      // two knocks and a rest
      const knock = still ? 0.45 : Math.exp(-(((phase - 0.12) / 0.07) ** 2)) + 0.65 * Math.exp(-(((phase - 0.34) / 0.09) ** 2));
      const alive = this.stage === "shut" || this.stage === "open";
      level = Phaser.Math.Clamp(level + (alive ? dt / 900 : -dt / 500), 0, 1);
      const shown = inView(scene, stone.x, stone.y, LAMP_VIEW);
      // broken, only what smoulders under the smoke
      const k =
        this.stage === "open"
          ? level * (still ? 0.3 : 0.26 + 0.1 * Math.sin(time / 170) * Math.sin(time / 410))
          : level * (0.22 + 0.13 * this.awake + 0.42 * Math.min(1, knock)) + (this.surge ? 0.5 : 0);
      this.lamp.set(RED, shown ? k : 0);
      shine(rune, shown && k > 0.01, stone.depth + STAND_STEP * 0.1, Math.min(1, k), RED);
      this.drawLines(time, still ? 0 : knock);
      glows.forEach((g, i) => {
        // as its plate is: Seal.ts show() swaps the picture
        const on = alive && plates[i].texture.key === opts.plate[0] && inView(scene, plates[i].x, plates[i].y);
        shine(g, on, plates[i].depth + 0.01, level * (0.4 + 0.35 * Math.min(1, knock)));
      });
      const sheet = this.stage === "open" ? SEAL_SMOKE : EMBERS;
      if (rising && (risingOf !== this.stage || !alive)) {
        rising.destroy();
        rising = null;
      }
      const up = shown && alive && !still;
      if (up && !rising && isBaked(scene, sheet)) {
        rising = playOwn(scene, sheet, stone.x, stone.y + FOOT_DOWN);
        risingOf = this.stage;
      }
      loopOn(rising, up, stone.depth + STAND_STEP * 0.2, level);
      return undefined;
    });
  }

  /** The seal as it stands, `lit` of its plates awake; `asleep` before the seals wake at all. */
  stand(stage: "asleep" | "shut" | "open" | "done", lit: number): void {
    const was = this.stage;
    this.stage = stage;
    this.awake = stage === "shut" ? lit : 0;
    if (stage === was) return;
    const { scene } = this;
    if (stage === "shut") {
      bakeBits(scene);
      warmOwn(scene, EMBERS, PLATE_WAKE, PLATE_REFUSE, SEAL_BREAK, SEAL_SMOKE);
      // the runes a fight kept lit
      for (const i of SEALS[this.region].order.slice(0, lit)) this.lineOf(i).lit = 1;
    }
    if (stage === "open") warmOwn(scene, SEAL_SMOKE);
  }

  /** Plate `i` stepped on in its turn. */
  woke(i: number): void {
    const p = this.plates[i];
    burst(this.scene, PLATE_WAKE, p.x, p.y, 8.8);
    this.lineOf(i).lit = this.scene.time.now;
  }

  /** Plate `i` stepped on out of its turn: every line out. */
  refused(i: number): void {
    const p = this.plates[i];
    burst(this.scene, PLATE_REFUSE, p.x, p.y, 8.8);
    for (const l of this.lines) if (l?.lit && !l.out) l.out = this.scene.time.now;
  }

  /** The third plate woken: `gone` as its light reaches the stone and the stone gives way. */
  broke(gone: () => void): void {
    const { scene, stone } = this;
    if (calm()) {
      for (const l of this.lines) if (l) l.out = scene.time.now;
      gone();
      return;
    }
    const wait = Math.max(...this.lines.map((l) => l?.run ?? 0));
    const at = scene.time.now + wait;
    this.surge = at;
    const x = stone.x;
    // the blow comes a quarter into the sheet
    const blow = at + SEAL_BREAK.ms * 0.24;
    let played = false;
    let fell = false;
    eachFrame(scene, (time) => {
      if (time < at) return undefined;
      if (!played) {
        played = true;
        burst(scene, SEAL_BREAK, x, stone.y + FOOT_DOWN, stone.depth + STAND_STEP * 0.3);
      }
      if (!fell && time >= blow) {
        fell = true;
        this.surge = 0;
        this.lamp.flare(RED, 1100);
        for (const l of this.lines) if (l) l.out = time;
        gone();
      }
      // it strains before it gives, and settles after
      const k = time < blow ? 0.6 : 1 - (time - blow) / 420;
      stone.setX(k > 0 ? x + (Math.floor(time / 45) % 2 ? 1 : -1) * ART_PX * (k > 0.5 ? 1 : 0.5) : x);
      return k <= 0;
    });
  }

  /** The keeper gone: once the field is up, the stone's last light goes out of it, some to the hero. */
  freed(): void {
    const { scene, stone, hero } = this;
    warmOwn(scene, SEAL_FREE);
    bakeBits(scene);
    scene.time.delayedCall(650, () => {
      this.lamp.flare(0x8ecbff, 2000);
      burst(scene, SEAL_FREE, stone.x, stone.y + FOOT_DOWN, stone.depth + STAND_STEP * 0.3);
      flow(scene, {
        from: { x: stone.x, y: stone.y - RUNE_UP },
        to: () => hero,
        ramp: "star",
        n: 12,
        delay: 300,
        land: () => burst(scene, wink("star", 7), hero.x, hero.y - 8, 10.3),
      });
    });
  }

  private lineOf(i: number): Line {
    const had = this.lines[i];
    if (had) {
      had.out = 0;
      return had;
    }
    const { scene } = this;
    bakeLey(scene);
    const def = SEALS[this.region];
    const path = leyPath(REGIONS[this.region].grid(), def.plates[i], def.at);
    const strip = scene.add.blitter(0, 0, LEY_KEY).setDepth(LEY_DEPTH).setVisible(false);
    const dashes: Phaser.GameObjects.Bob[] = [];
    const lay = (x: number, y: number, frame: string): void => {
      dashes.push(strip.create(x - TILE / 4, y - TILE / 4, frame).setAlpha(0));
    };
    for (let s = 1; s < path.length; s++) {
      const [a, b] = [cellCentre(path[s - 1]), cellCentre(path[s])];
      const across = a.y === b.y;
      if (s > 1 && across !== (cellCentre(path[s - 2]).y === a.y)) lay(a.x, a.y, "turn");
      for (const u of [0.25, 0.75]) {
        // the plate's own slab, and the stone's steps, are not written over
        if ((s === 1 && u < 0.5) || (s === path.length - 1 && u > 0.5)) continue;
        lay(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, across ? "across" : "down");
      }
    }
    const line: Line = {
      strip,
      dashes,
      still: null,
      run: Phaser.Math.Clamp(dashes.length * RUN_MS_PER_DASH, RUN_MS[0], RUN_MS[1]),
      lit: 0,
      out: 0,
    };
    this.lines[i] = line;
    return line;
  }

  private drawLines(time: number, knock: number): void {
    const v = this.scene.cameras.main.worldView;
    const seen = (d: Phaser.GameObjects.Bob): boolean => d.x > v.x - TILE && d.x < v.right && d.y > v.y - TILE && d.y < v.bottom;
    for (const l of this.lines) {
      if (!l) continue;
      l.strip.setVisible(l.lit > 0);
      if (!l.lit) continue;
      const n = l.dashes.length;
      if (!l.out && !this.surge && time - l.lit > l.run * (1 + 1 / COOL)) {
        // lit and at rest: the heart's knock is the whole strip's
        l.strip.setAlpha(REST + 0.12 * knock);
        if (l.still?.x === v.x && l.still.y === v.y) continue;
        l.still = { x: v.x, y: v.y };
        for (const d of l.dashes) d.setTint(0xffffff).setAlpha(seen(d) ? 1 : 0);
        continue;
      }
      l.still = null;
      l.strip.setAlpha(1);
      const faint = burstAlpha();
      l.dashes.forEach((d, i) => {
        if (!seen(d)) {
          d.setAlpha(0);
          return;
        }
        if (l.out) {
          // out of it from the stone back, each its own moment, red
          const u = (time - l.out) / OUT_MS - 0.35 * (1 - i / n) - 0.12 * dice(i, 31);
          d.setTint(0xff6a5a).setAlpha(u < 0 ? 0.9 : Math.max(0, 0.9 * (1 - u / 0.5)));
          return;
        }
        // the light's head passing, and what it leaves
        const past = (time - l.lit) / l.run - (i + 1) / n;
        let hot = past > 0 ? Math.max(0, 1 - past * COOL) * faint : 0;
        if (this.surge) hot = Math.max(hot, 0.5 + 0.5 * Math.min(1, 1 - (this.surge - time) / l.run));
        d.setTint(0xffffff).setAlpha(Math.min(1, (past > 0 ? REST : 0) + hot));
      });
      if (l.out && time - l.out > OUT_MS * 1.2) {
        l.lit = 0;
        l.out = 0;
      }
    }
  }
}
