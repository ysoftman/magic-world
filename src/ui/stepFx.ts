import Phaser from "phaser";
import { nightFactor } from "../gameState";
import { T_ASH, T_GRASS, T_PATH, T_SCORCH, T_SOIL, T_TALL, T_WATER_A, T_WATER_B, TILE } from "../levels";
import { ART_PX, readableCanvas } from "../pixelart";
import { seasonLook, seasonToday } from "../season";
import { fieldStance } from "../sheetMonsters";
import { watchSteps } from "../stepWatch";
import { isWet, type Region, weatherToday } from "../weather";
import { type BitName, type ClipName, type PrintName, packPictures, STEP_CLIPS, stepPictures, TONE_LUMA } from "./stepSprites";

// What the ground does under whoever walks on it: dust off a path, blades
// bent and thrown in the grass, prints in the snow and the ash, splashes on a
// wet day, rings along a pond's edge; the hero, the townsfolk, the companion
// and every monster by its weight and its gait (TREADS).
//
// A walk goes on all day, so all of it is small, short and in the ground's
// own colour, and nothing is made as it goes: each layer is one Blitter whose
// bobs are used over and over (Pool), and a step sets a few of them going.
// Off the camera's view nothing starts. Under the OS's reduced-motion setting
// there are the prints alone, which only fade.

// Prints and rings on the ground under every shadow (5), what is kicked up
// just over it, both under every actor (9-11); the tall grass the hero wades
// through over its boots, under the guide arrow (10.5) and the name tags (11); a spark or a firefly over
// the night shade (90) as Ambient's are.
const GROUND_DEPTH = 4;
const LOW_DEPTH = 6;
const ACTOR_DEPTH = 10;
const OVER_DEPTH = 10.2;
const GLOW_DEPTH = 90.5;
const STRIP = "step-fx";
const STRIP_CELLS = 250;
// px past the view's edge a step still counts
const VIEW_MARGIN = 48;

// ---- the ground ------------------------------------------------------------

interface Ground {
  /** what its dust is tinted, and how much of it shows */
  dust?: readonly number[];
  thick?: number;
  /** what flies off it: pictures, tints and how many a step */
  bits?: { of: readonly BitName[]; tints: readonly number[]; n: number };
  /** blades to wade through (`deep`: the tall grass), and their tint */
  blades?: { tint: number; deep?: boolean };
  print?: { tint: number; alpha: number; ms: number };
  /** sparks under the crust */
  embers?: boolean;
}

const CLODS: readonly BitName[] = ["grit", "grit", "chip"];
const BLADES: readonly BitName[] = ["blade-a", "blade-b", "blade-c"];
const FALLEN: readonly BitName[] = ["blade-a", "leaf", "leaf", "blade-b"];
// Fresh snow covers a print sooner, a blizzard's wind in a moment
const SNOW_PRINT_MS: Record<string, number> = { snow: 4000, blizzard: 1600 };

/** The grounds of `region` as the season has them, by tile. */
function groundsOf(region: Region): Map<number, Ground> {
  const look = seasonLook(region);
  const at = new Map<number, Ground>();
  if (region === "volcano") {
    at.set(T_ASH, { dust: [0x8a8480, 0x787270], thick: 0.75, print: { tint: 0x1c171a, alpha: 0.5, ms: 4500 } });
    at.set(T_SCORCH, { dust: [0x6a6260, 0x5a5250], thick: 0.7, print: { tint: 0x120d0e, alpha: 0.5, ms: 3000 }, embers: true });
    return at;
  }
  if (region === "dungeon") {
    const bits = { of: CLODS, tints: [0x7a736a, 0x5e5850], n: 0.5 };
    at.set(T_PATH, { dust: [0x6f685f], thick: 0.5, bits });
    at.set(T_TALL, { dust: [0x625b56], thick: 0.5, bits: { ...bits, n: 1 } });
    return at;
  }
  if (region === "snow" || look === "winter") {
    const print = { tint: 0x7f93a6, alpha: 0.85, ms: SNOW_PRINT_MS[weatherToday(region)] ?? 6000 };
    const powder = {
      dust: [0xf4faff, 0xe6f0fa],
      thick: 0.85,
      bits: { of: ["grit", "grit", "flake"] as BitName[], tints: [0xffffff], n: 1 },
    };
    at.set(T_GRASS, { ...powder, print });
    at.set(T_TALL, {
      ...powder,
      thick: 0.6,
      bits: { of: BLADES, tints: [0x98a388, 0xaab296], n: 1 },
      blades: { tint: 0xc6cdb2, deep: true },
      print,
    });
    at.set(T_PATH, { dust: [0xc4b8aa], thick: 0.45, print: { tint: 0x6f655b, alpha: 0.35, ms: 1800 } });
    return at;
  }
  const wood = region === "forest";
  const autumn = look === "autumn";
  const [short, tall] = autumn ? (wood ? [0x7c8a40, 0x7a8840] : [0x8a9a4a, 0x86944a]) : wood ? [0x5f8f54, 0x56864e] : [0x4fa070, 0x469a64];
  const tints = autumn ? [short, 0xc8883a, 0xb4502e] : [short, wood ? 0x7aa860 : 0x6ab884];
  const of = autumn ? FALLEN : BLADES;
  const print = { tint: wood ? 0x46331d : 0x4c3b26, alpha: 0.4, ms: 2200 };
  at.set(T_GRASS, { bits: { of, tints, n: 1 }, blades: { tint: short } });
  at.set(T_TALL, { bits: { of, tints: [tall, ...tints.slice(1)], n: 1.5 }, blades: { tint: tall, deep: true } });
  at.set(T_PATH, {
    dust: wood ? [0x9a7c58, 0x8a6e4c] : [0xac9674, 0xa08a6a],
    thick: 0.75,
    bits: { of: CLODS, tints: [wood ? 0xa08460 : 0xb8a27e], n: 0.6 },
    print,
  });
  at.set(T_SOIL, { dust: [0x9a7450], thick: 0.75, bits: { of: CLODS, tints: [0xa8825c, 0x7a5636], n: 1 }, print });
  return at;
}

// a splash on a wet path or in wet grass
const SPLASH_TINT = 0xb4cde2;
// each water's own light (Ambient's POND_RAMPS): the rings along its edge
const waterTint = (region: Region): number =>
  region === "dungeon"
    ? 0x6a8fb0
    : region === "snow" || seasonLook(region) === "winter"
      ? 0xc4e6f5
      : region === "forest"
        ? 0x8db8a0
        : 0x9ad6f4;
const EARTH_TINT = 0x94825c;

// ---- who walks -------------------------------------------------------------

type Weight = "soft" | "light" | "heavy" | "giant";
interface Tread {
  gait: "legs" | "hop" | "wings";
  weight: Weight;
  print?: PrintName;
  /** what a slime is made of, and the mark it leaves */
  goo?: number;
  mark?: number;
  hot?: boolean;
}
const legs = (weight: Weight, print?: PrintName): Tread => ({ gait: "legs", weight, print });
// (a mark in the gold's or the magma's own colour was a coin on the ground)
const slime = (goo: number, mark: number, weight: Weight = "light", hot = false): Tread => ({
  gait: "hop",
  weight,
  print: "blot",
  goo,
  mark,
  hot,
});
const wings = (weight: Weight): Tread => ({ gait: "wings", weight });
const FOLK = legs("soft", "boot-v");
const HERO = legs("light", "boot-v");
const TREADS: Readonly<Record<string, Tread>> = {
  folk: FOLK,
  slime: slime(0x86f05a, 0x4f9a3a),
  goldSlime: slime(0xffd85a, 0x4a3c1c),
  magmaSlime: slime(0xff9a3c, 0x140a0a, "light", true),
  king: slime(0x5aa8ff, 0x3a6aa8, "giant"),
  goblin: legs("light", "boot-v"),
  cursedGoblin: legs("light", "boot-v"),
  wolf: legs("light", "paw"),
  spider: legs("light", "dots"),
  salamander: legs("light", "paw"),
  fireImp: legs("light", "paw"),
  gildedImp: legs("light", "paw"),
  orc: legs("heavy", "heavy"),
  yeti: legs("heavy", "heavy"),
  troll: legs("giant", "giant"),
  mossGolem: legs("giant", "giant"),
  iceGolem: legs("giant", "giant"),
  flameDrake: legs("giant", "giant"),
  bat: wings("soft"),
  wasp: wings("soft"),
  silverWasp: wings("soft"),
  frostMoth: wings("light"),
  auroraMoth: wings("light"),
  // the wisp has no feet and no wings: the ground never knows
};

/** Whether picture `step` of a round of `count` sets a foot (or a slime) down. */
export function lands(gait: Tread["gait"], count: number, step: number): boolean {
  if (gait === "wings") return step === 0;
  // a hop's fourth picture is the one that comes down
  if (gait === "hop") return step === Math.min(3, count - 1);
  // a round is two steps: the first and the fourth of six (the sheets'
  // contacts), both of the grids' two, the second and fourth of the drake's
  if (count === 4) return step % 2 === 1;
  return step === 0 || step === Math.floor(count / 2);
}

// how fast it must go (px a second) for its steps to be a run's, over every
// roamer's stroll (96) and walk home (100)
const RUN_SPEED = 125;
// a walker's round changes picture at least this often; longer, it had stood
const STOOD_MS = 450;
// how often wings stir the ground, and how much later at random
const WASH_MS = 620;

interface Gone {
  /** a companion's sprite turns into another kind's */
  who: string;
  tread: Tread | null;
  /** its feet line under its middle */
  feet: number;
  step: number;
  x: number;
  y: number;
  at: number;
  side: 1 | -1;
  running: boolean;
  wash: number;
}

// ---- the bobs --------------------------------------------------------------

interface Mote {
  bob: Phaser.GameObjects.Bob;
  frames: readonly Phaser.Textures.Frame[];
  shown: number;
  age: number;
  life: number;
  alpha: number;
  /** the part of its life before it fades */
  hold: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  /** the y it comes down on and lies at */
  floor: number;
  // from (x, y) to its picture's top left
  ox: number;
  oy: number;
}

// One layer's bobs. The oldest is taken over when all are out, and at rest a
// bob is clear (alpha 0), which the Blitter passes over: shown and hidden,
// its render list was built anew each time.
class Pool {
  private readonly blitter: Phaser.GameObjects.Blitter;
  private readonly motes: Mote[];
  private next = 0;
  private live = 0;

  constructor(scene: Phaser.Scene, depth: number, count: number, blend?: Phaser.BlendModes) {
    this.blitter = scene.add.blitter(0, 0, STRIP).setDepth(depth).setVisible(false);
    if (blend !== undefined) this.blitter.setBlendMode(blend);
    this.motes = Array.from({ length: count }, () => {
      const bob = this.blitter.create(0, 0);
      bob.setAlpha(0);
      return { bob, frames: [], shown: 0, age: 0, life: 0, alpha: 0, hold: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, floor: 0, ox: 0, oy: 0 };
    });
  }

  put(frames: readonly Phaser.Textures.Frame[], x: number, y: number, tint: number, alpha: number, life: number, low = true): Mote {
    const m = this.motes[this.next];
    this.next = (this.next + 1) % this.motes.length;
    if (m.life === 0) this.live++;
    const { width, height } = frames[0];
    m.frames = frames;
    m.shown = 0;
    m.age = 0;
    m.life = life;
    m.alpha = alpha;
    m.hold = 0.35;
    m.x = x;
    m.y = y;
    m.vx = 0;
    m.vy = 0;
    m.g = 0;
    m.floor = Number.POSITIVE_INFINITY;
    m.ox = -width / 2;
    // stood on the point, or about it
    m.oy = low ? -height : -height / 2;
    m.bob.setFrame(frames[0]);
    m.bob.setFlip(false, false);
    m.bob.setTint(tint);
    this.place(m, 0);
    this.blitter.setVisible(true);
    return m;
  }

  private place(m: Mote, k: number): void {
    // on the field's 2px cells, as everything that stands on it is drawn
    m.bob.x = Math.round((m.x + m.ox) / ART_PX) * ART_PX;
    m.bob.y = Math.round((m.y + m.oy) / ART_PX) * ART_PX;
    m.bob.setAlpha(m.alpha * (k <= m.hold ? 1 : 1 - (k - m.hold) / (1 - m.hold)));
  }

  tick(ms: number): void {
    if (this.live === 0) return;
    const dt = ms / 1000;
    for (const m of this.motes) {
      if (m.life === 0) continue;
      m.age += ms;
      const k = m.age / m.life;
      if (k >= 1) {
        m.life = 0;
        m.bob.setAlpha(0);
        this.live--;
        continue;
      }
      if (m.vx !== 0 || m.vy !== 0 || m.g !== 0) {
        m.vy += m.g * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y >= m.floor && m.vy > 0) {
          m.y = m.floor;
          m.vx = m.vy = m.g = 0;
        }
      }
      if (m.frames.length > 1) {
        const at = Math.floor(k * m.frames.length);
        if (at !== m.shown) {
          m.shown = at;
          m.bob.setFrame(m.frames[at]);
        }
      }
      this.place(m, k);
    }
    if (this.live === 0) this.blitter.setVisible(false);
  }
}

// ---- the scene's steps -----------------------------------------------------

const live = new WeakMap<Phaser.Scene, StepFx>();
watchSteps((s, step, count, who) => live.get(s.scene)?.walked(s, step, count, who));

const pick = <T>(from: readonly T[]): T => from[Math.floor(Math.random() * from.length)];
const between = (min: number, max: number): number => min + Math.random() * (max - min);

export class StepFx {
  private readonly scene: Phaser.Scene;
  private readonly level: readonly (readonly number[])[];
  private readonly region: Region;
  private readonly calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  private readonly grounds: Map<number, Ground>;
  private readonly clips = new Map<ClipName, Phaser.Textures.Frame[]>();
  private readonly singles = new Map<string, Phaser.Textures.Frame[]>();
  private readonly seen = new WeakMap<Phaser.GameObjects.Sprite, Gone>();
  // the hero's own and everybody else's, so a meadow full of slimes never
  // takes the hero's dust
  private readonly prints: { mine: Pool; theirs: Pool };
  private readonly low: { mine: Pool; theirs: Pool };
  private readonly over: Pool;
  private readonly glow: Pool;
  private wet = false;
  private wetCheck = 0;
  private readonly warm: boolean;

  constructor(scene: Phaser.Scene, level: readonly (readonly number[])[], region: Region) {
    this.scene = scene;
    this.level = level;
    this.region = region;
    this.grounds = groundsOf(region);
    const season = seasonToday();
    this.warm = (region === "town" || region === "forest") && (season === "spring" || season === "summer");
    const texture = bakeStrip(scene);
    for (const [name, frames] of Object.entries(STEP_CLIPS))
      this.clips.set(
        name as ClipName,
        frames.map((_, i) => texture.get(`${name}:${i}`)),
      );
    this.prints = { mine: new Pool(scene, GROUND_DEPTH, 48), theirs: new Pool(scene, GROUND_DEPTH, 72) };
    this.low = { mine: new Pool(scene, LOW_DEPTH, 40), theirs: new Pool(scene, LOW_DEPTH, 72) };
    this.over = new Pool(scene, OVER_DEPTH, 20);
    this.glow = new Pool(scene, GLOW_DEPTH, 12, Phaser.BlendModes.ADD);
    live.set(scene, this);
    const pools = [this.prints.mine, this.prints.theirs, this.low.mine, this.low.theirs, this.over, this.glow];
    const tickSteps = (_time: number, delta: number): void => {
      // a tab back from the background hands over seconds at once
      const ms = Math.min(delta, 100);
      for (const pool of pools) pool.tick(ms);
      this.wetCheck -= ms;
      if (this.wetCheck <= 0) {
        this.wetCheck = 2000;
        this.wet = isWet(weatherToday(region));
      }
    };
    scene.events.on(Phaser.Scenes.Events.UPDATE, tickSteps);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.UPDATE, tickSteps);
      live.delete(scene);
    });
  }

  private frame(name: string): Phaser.Textures.Frame[] {
    let one = this.singles.get(name);
    if (!one) {
      one = [this.scene.textures.getFrame(STRIP, name)];
      this.singles.set(name, one);
    }
    return one;
  }

  private tileAt(x: number, y: number): number {
    return this.level[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? -1;
  }

  private groundAt(x: number, y: number): Ground | undefined {
    return this.grounds.get(this.tileAt(x, y));
  }

  private inView(x: number, y: number): boolean {
    const v = this.scene.cameras.main.worldView;
    return x > v.x - VIEW_MARGIN && x < v.right + VIEW_MARGIN && y > v.y - VIEW_MARGIN && y < v.bottom + VIEW_MARGIN;
  }

  // one thrown up from (x, y) that comes down by it and lies there a moment
  private toss(pool: Pool, name: BitName, x: number, y: number, tint: number, vx: number, vy: number, alpha = 0.95): Mote {
    const m = pool.put(this.frame(`bit:${name}`), x, y, tint, alpha, between(380, 560));
    m.vx = vx;
    m.vy = vy;
    m.g = 420;
    m.hold = 0.6;
    m.floor = y + between(0, 4);
    return m;
  }

  private bits(pool: Pool, g: Ground, x: number, y: number, hx: number, hy: number, times = 1, speed = 1): void {
    if (!g.bits) return;
    let n = g.bits.n * times;
    for (; n > 0 && Math.random() < n; n--)
      this.toss(
        pool,
        pick(g.bits.of),
        x + between(-6, 6),
        y - 2,
        pick(g.bits.tints),
        (-hx * between(10, 46) + between(-26, 26)) * speed,
        -between(52, 92) * speed - hy * 6,
      );
  }

  private puff(pool: Pool, big: boolean, x: number, y: number, tint: number, alpha: number, vx: number, vy = -5): void {
    const name = (big ? pick(["cloud-a", "cloud-b"] as const) : pick(["puff-a", "puff-b"] as const)) satisfies ClipName;
    const m = pool.put(this.clips.get(name) ?? [], x, y + 2, tint, alpha, big ? 460 : 360);
    m.vx = vx;
    m.vy = vy;
    m.hold = 0.45;
    m.bob.setFlip(Math.random() < 0.5, false);
  }

  private print(pool: Pool, name: PrintName, x: number, y: number, tint: number, alpha: number, ms: number, flip = false): void {
    const m = pool.put(this.frame(`print:${name}`), x, y, tint, alpha, ms, false);
    m.hold = 0.25;
    m.bob.setFlip(flip, false);
  }

  private blades(pool: Pool, deep: boolean, x: number, y: number, tint: number, hx: number, alpha = 1): void {
    const name = (deep ? pick(["tuft-a", "tuft-b"] as const) : pick(["sprig-a", "sprig-b"] as const)) satisfies ClipName;
    const m = pool.put(this.clips.get(name) ?? [], x, y, tint, alpha, deep ? 480 : 380);
    m.hold = 0.7;
    // drawn bent to the right: with whoever pushes through
    m.bob.setFlip(hx < 0 || (hx === 0 && Math.random() < 0.5), false);
  }

  private spark(x: number, y: number, tint: number, ms: number, rise: number): void {
    const m = this.glow.put(this.frame("bit:grit"), x, y, tint, 0.9, ms);
    m.vx = between(-10, 10);
    m.vy = -rise;
    m.hold = 0.5;
  }

  /** A walker's frame (stepWatch.ts): nothing to do till its picture changes. */
  walked(s: Phaser.GameObjects.Sprite, step: number, count: number, who: string): void {
    let st = this.seen.get(s);
    if (!st || st.who !== who) {
      const tread = TREADS[who] ?? null;
      const feet = who === "folk" ? 28 : tread ? fieldStance(this.scene, who).feet : 0;
      st = { who, tread, feet, step: -1, x: s.x, y: s.y, at: 0, side: 1, running: false, wash: Math.random() * WASH_MS };
      this.seen.set(s, st);
    }
    // (not the companion, which sorts itself about the hero by its depth)
    if (s.depth === ACTOR_DEPTH && Math.abs(s.x - this.heroX) < CROWD_PX && Math.abs(s.y - this.heroY) < CROWD_PX)
      this.crowded = this.scene.time.now;
    if (step === st.step || !st.tread) return;
    st.step = step;
    if (step < 0) {
      st.running = false;
      return;
    }
    const { tread } = st;
    if (!lands(tread.gait, count, step)) return;
    const now = this.scene.time.now;
    const [dx, dy] = [s.x - st.x, s.y - st.y];
    const [far, ms] = [Math.hypot(dx, dy), now - st.at];
    st.x = s.x;
    st.y = s.y;
    st.at = now;
    if (!s.visible || !this.inView(s.x, s.y)) return;
    const y = s.y + st.feet;
    if (tread.gait === "wings") {
      if (now < st.wash) return;
      st.wash = now + WASH_MS * between(1, 1.8);
      this.stir(s.x, y, tread);
      return;
    }
    if (far < 1 || far > TILE * 2) return;
    // a companion has no body: it keeps up with the hero, and runs from nobody
    const running = !!s.body && ms < STOOD_MS && (far / ms) * 1000 > RUN_SPEED;
    const off = running && !st.running;
    st.running = running;
    st.side = st.side === 1 ? -1 : 1;
    this.land(s.x, y, dx / far, dy / far, st.side, tread, this.low.theirs, this.prints.theirs, running, off);
  }

  // one foot (or one slime) down at (x, y), going (hx, hy)
  private land(
    x: number,
    y: number,
    hx: number,
    hy: number,
    side: 1 | -1,
    tread: Tread,
    low: Pool,
    prints: Pool,
    running: boolean,
    off: boolean,
  ): void {
    const g = this.groundAt(x, y);
    if (!g) return;
    const { weight } = tread;
    const giant = weight === "giant";
    const heavy = giant || weight === "heavy";
    // the foot itself, either side of the line it goes along
    const wide = giant ? 22 : heavy ? 12 : 6;
    const fx = tread.gait === "hop" ? x : x - hy * side * wide;
    const fy = tread.gait === "hop" ? y : y + hx * side * (wide / 2);
    this.press(prints, tread, g, fx, fy, hx, hy, side);
    if (this.calm) return;
    if (tread.gait === "hop") {
      this.splat(low, tread, g, x, y);
      return;
    }
    if (heavy) {
      const tint = g.dust ? pick(g.dust) : EARTH_TINT;
      const alpha = (g.thick ?? 0.4) * (running ? 1 : 0.8);
      // tall grass keeps its ground down, but under a giant
      if (giant || !g.blades?.deep)
        for (const to of [-1, 1]) this.puff(low, true, fx + to * (giant ? 20 : 9), fy, tint, alpha, to * (giant ? 34 : 20));
      this.bits(low, g, fx, fy, hx, hy, giant ? 3 : 1.5, giant ? 1.25 : 1);
      if (g.blades) for (const to of [-1, 1]) this.blades(low, !!g.blades.deep, fx + to * (giant ? 30 : 16), fy + 2, g.blades.tint, to);
      return;
    }
    if (this.wet && !this.snowy()) {
      if (running || weight !== "soft" || Math.random() < 0.5) this.splash(low, prints, fx, fy, !!g.dust);
      if (g.blades?.deep) this.blades(low, true, fx, fy + 3, g.blades.tint, hx);
      return;
    }
    // a stroll stirs little, and not at every step
    const stroll = weight === "soft" || !running;
    if (g.dust && (running || Math.random() < 0.6)) {
      const alpha = (g.thick ?? 0.6) * (stroll ? 0.7 : 1);
      this.puff(low, false, fx - hx * 6, fy - hy * 3, pick(g.dust), alpha, -hx * (running ? 26 : 12), running ? -9 : -4);
    }
    if (off && g.dust) this.puff(low, true, x - hx * 14, y - hy * 6, pick(g.dust), (g.thick ?? 0.6) * 1.1, -hx * 40);
    if (g.blades) {
      if (g.blades.deep) this.blades(low, true, fx, fy + 3, g.blades.tint, hx);
      else if (running) this.blades(low, false, fx - hx * 4, fy + 2, g.blades.tint, hx, 0.9);
    }
    if (running || Math.random() < 0.3) this.bits(low, g, fx, fy, hx, hy, off ? 3 : 1);
  }

  private snowy(): boolean {
    return this.region === "snow" || seasonLook(this.region) === "winter";
  }

  // the print a foot leaves, for as long as the ground holds one
  private press(pool: Pool, tread: Tread, g: Ground, x: number, y: number, hx: number, hy: number, side: 1 | -1): void {
    if (!tread.print) return;
    if (tread.mark !== undefined) {
      this.print(pool, "blot", x, y - 2, tread.mark, tread.hot ? 0.5 : 0.3, 1100);
      return;
    }
    if (!g.print) return;
    const across = Math.abs(hx) > Math.abs(hy);
    const name = tread.print === "boot-v" && across ? "boot-h" : tread.print;
    const ms = g.print.ms * (this.wet && !this.snowy() ? 1.6 : 1);
    this.print(pool, name, x, y - (across ? 0 : 2), g.print.tint, g.print.alpha, ms, side < 0);
  }

  // a slime comes down: drops of itself thrown out to either side, and a
  // breath of the ground pushed out from under it
  private splat(low: Pool, tread: Tread, g: Ground, x: number, y: number): void {
    const giant = tread.weight === "giant";
    const goo = tread.goo ?? 0xffffff;
    for (const to of [-1, 1]) {
      const m = this.toss(low, "drop", x + to * (giant ? 40 : 20), y - 4, goo, to * between(20, 50), -between(50, 90));
      m.alpha = 0.85;
      if (giant) this.toss(low, "chip", x + to * 34, y - 6, goo, to * between(40, 80), -between(70, 120));
      if (g.dust) this.puff(low, giant, x + to * (giant ? 46 : 24), y, pick(g.dust), (g.thick ?? 0.6) * 0.7, to * 22);
      else if (g.blades) this.blades(low, !!g.blades.deep, x + to * (giant ? 48 : 26), y + 2, g.blades.tint, to);
    }
    if (tread.hot && Math.random() < 0.5) this.spark(x + between(-18, 18), y - 6, 0xffb040, between(420, 700), 34);
  }

  // wings over the ground: a low curl of whatever lies on it either side
  private stir(x: number, y: number, tread: Tread): void {
    const g = this.groundAt(x, y);
    if (!g || this.calm) return;
    const tint = g.dust ? pick(g.dust) : (g.blades?.tint ?? 0xffffff);
    const m = this.low.theirs.put(this.clips.get("wash") ?? [], x, y + 2, tint, tread.weight === "soft" ? 0.45 : 0.6, 460);
    m.hold = 0.4;
    if (g.blades?.deep) this.blades(this.low.theirs, true, x + pick([-1, 1]) * between(10, 22), y + 4, g.blades.tint, pick([-1, 1]), 0.7);
  }

  private splash(low: Pool, prints: Pool, x: number, y: number, bare: boolean): void {
    const m = low.put(this.clips.get("crown") ?? [], x, y + 2, SPLASH_TINT, bare ? 0.8 : 0.6, 260);
    m.hold = 0.6;
    if (bare) prints.put(this.clips.get("ring-s") ?? [], x, y, SPLASH_TINT, 0.45, 420, false).hold = 0.3;
  }

  // ---- the hero ------------------------------------------------------------

  private side: 1 | -1 = 1;
  private waded = 0;
  private lap = 0;
  // the way it goes, 0,0 stood, and for how long it has (ms)
  private hx = 0;
  private hy = 0;
  private gone = 0;
  private lastSkid = 0;
  private heroX = 0;
  private heroY = 0;
  // when somebody was last this near the hero: the grass goes under both, or
  // the blades over the hero's boots were over a wolf's face
  private crowded = Number.NEGATIVE_INFINITY;

  /** The hero's frame: at (x, y) its feet, at (vx, vy) px a second, `down` as a foot of its walk is set down. */
  hero(x: number, y: number, vx: number, vy: number, down: boolean, delta: number): void {
    this.heroX = x;
    this.heroY = y;
    const speed = Math.hypot(vx, vy);
    const [hx, hy] = speed > 0 ? [vx / speed, vy / speed] : [0, 0];
    if (this.gone > 0 && (hx !== this.hx || hy !== this.hy)) this.skid(x, y, hx, hy);
    this.hx = hx;
    this.hy = hy;
    this.gone = speed > 0 ? this.gone + delta : 0;
    this.lap -= delta;
    if (speed === 0) return;
    const g = this.groundAt(x, y);
    if (this.lap <= 0) this.ripple(x, y);
    if (g?.blades?.deep && !this.calm) {
      this.waded += (speed * delta) / 1000;
      // blades either side of the boots by turns, close enough to be one wake
      if (this.waded >= WADE_PX) {
        this.waded = 0;
        this.side = this.side === 1 ? -1 : 1;
        const [tx, ty] = [x + this.side * 10 + hx * 8, y + 5 + (hy > 0 ? 6 : 0)];
        const pool = this.scene.time.now - this.crowded > 100 ? this.over : this.low.mine;
        if (this.groundAt(tx, ty) === g) this.blades(pool, true, tx, ty, g.blades.tint, hx);
      }
    }
    if (!down || !g) return;
    this.side = this.side === 1 ? -1 : 1;
    this.land(x, y, hx, hy, this.side, HERO, this.low.mine, this.prints.mine, true, false);
    if (this.calm) return;
    if (g.embers && Math.random() < 0.6)
      this.spark(x + between(-10, 10), y - 4, pick([0xff9a3a, 0xffc860]), between(500, 850), between(22, 40));
    // something small that slept in the grass goes up with a light
    if (g.blades?.deep && this.warm && nightFactor() > 0.6 && Math.random() < 0.22)
      this.spark(x + between(-16, 16), y - 6, 0xe4f57a, 1300, 26);
  }

  // Stopped, or turned off its way: the feet slide on a little, and what is
  // under them goes ahead of them
  private skid(x: number, y: number, hx: number, hy: number): void {
    const now = this.scene.time.now;
    const [ox, oy] = [this.hx, this.hy];
    // a bend is no skid, and neither is the end of a step or two
    if (this.calm || this.gone < SKID_AFTER_MS || now - this.lastSkid < SKID_GAP_MS || hx * ox + hy * oy > 0.5) return;
    const g = this.groundAt(x, y);
    if (!g) return;
    this.lastSkid = now;
    const [fx, fy] = [x + ox * 12, y + oy * 6];
    if (this.wet && !this.snowy()) this.splash(this.low.mine, this.prints.mine, fx, fy, !!g.dust);
    else if (g.dust) {
      const alpha = (g.thick ?? 0.6) * 1.1;
      this.puff(this.low.mine, true, fx, fy, pick(g.dust), alpha, ox * 44, -3);
      if (hx * ox + hy * oy < -0.5) this.puff(this.low.mine, false, x - oy * 12, y + ox * 6, pick(g.dust), alpha, ox * 30, -6);
    }
    if (g.blades) for (const to of [-1, 1]) this.blades(this.low.mine, !!g.blades.deep, fx + to * 9, fy + 2, g.blades.tint, ox || to);
    this.bits(this.low.mine, g, fx, fy, -ox * 1.4, -oy, 2.5);
  }

  // a ring on the water the hero walks beside
  private ripple(x: number, y: number): void {
    if (this.calm) return;
    for (const [dx, dy] of BESIDE) {
      if (!this.isWater(x + dx * 40, y + dy * 34)) continue;
      const big = this.ringAt(x, y, dx, dy, 30, 12);
      const at = big ?? this.ringAt(x, y, dx, dy, 17, 8);
      if (!at) continue;
      this.lap = LAP_MS * between(0.8, 1.3);
      const m = this.prints.mine.put(
        this.clips.get(big ? "ring" : "ring-s") ?? [],
        at.x,
        at.y,
        waterTint(this.region),
        0.6,
        big ? 900 : 620,
        false,
      );
      m.hold = 0.3;
      return;
    }
    // none near: look again in a moment, not at every frame
    this.lap = 120;
  }

  // where a ring of (rx, ry) lies wholly on the water that way of (x, y), as near as it can
  private ringAt(x: number, y: number, dx: number, dy: number, rx: number, ry: number): { x: number; y: number } | null {
    const cx = dx === 0 ? x : (Math.floor(x / TILE) + (dx > 0 ? 1 : 0)) * TILE + dx * (rx + SHORE_PX);
    const cy = dy === 0 ? y - 6 : (Math.floor(y / TILE) + (dy > 0 ? 1 : 0)) * TILE + dy * (ry + SHORE_PX);
    const clear = this.isWater(cx - rx, cy) && this.isWater(cx + rx, cy) && this.isWater(cx, cy - ry) && this.isWater(cx, cy + ry);
    return clear ? { x: cx, y: cy } : null;
  }

  private isWater(x: number, y: number): boolean {
    const tile = this.tileAt(x, y);
    return tile === T_WATER_A || tile === T_WATER_B;
  }
}

const WADE_PX = 22;
const CROWD_PX = 110;
const SKID_AFTER_MS = 220;
const SKID_GAP_MS = 260;
const LAP_MS = 420;
// the shore's foam runs this far into the water's own tile
const SHORE_PX = 10;
const BESIDE: ReadonlyArray<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

// every picture on one strip, once a session
function bakeStrip(scene: Phaser.Scene): Phaser.Textures.Texture {
  if (!scene.textures.exists(STRIP)) {
    const pictures = stepPictures();
    const { w, h, at } = packPictures(pictures, STRIP_CELLS);
    const canvas = readableCanvas(w * ART_PX, h * ART_PX);
    const ctx = canvas.getContext("2d");
    const texture = scene.textures.addCanvas(STRIP, canvas);
    for (const [name, p] of pictures) {
      const { x: px, y: py } = at.get(name) ?? { x: 0, y: 0 };
      for (let i = 0; ctx && i < p.cells.length; i++) {
        const luma = TONE_LUMA[p.cells[i]];
        if (!luma) continue;
        ctx.fillStyle = `rgb(${luma},${luma},${luma})`;
        ctx.fillRect((px + (i % p.w)) * ART_PX, (py + Math.floor(i / p.w)) * ART_PX, ART_PX, ART_PX);
      }
      texture?.add(name, 0, px * ART_PX, py * ART_PX, p.w * ART_PX, p.h * ART_PX);
    }
    texture?.refresh();
  }
  return scene.textures.get(STRIP);
}
