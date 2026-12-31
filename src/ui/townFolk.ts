import type Phaser from "phaser";
import { type Air, between, centre, Motes, Now, type TownLayers } from "./townAir";
import type { Mood } from "./townStreetArt";
import type { Rect } from "./Villagers";

// What the town's people show without a word: a bubble over a head now and
// then, answered by whoever stands near, the light of what a keeper is doing
// in its own act (npcMotion.ts ACTS), and their breath in the cold.

export interface Person {
  name: string;
  x: number;
  y: number;
}
export interface FolkOptions {
  /** the keepers by their names, in their sheets' frames or their grids' */
  keepers: ReadonlyMap<string, { sprite: Phaser.GameObjects.Sprite }>;
  /** the villagers out now */
  villagers: () => readonly Person[];
  hero: { x: number; y: number };
  /** a panel or a talk is up: nobody makes faces over it */
  quiet: () => boolean;
}

// What each is likely to have in mind, besides the day and the weather
const OWN: Readonly<Record<string, readonly Mood[]>> = {
  ELDER: ["book", "dots"],
  SHOP: ["coin", "heart"],
  GUARD: ["shield", "dots"],
  HUNTER: ["arrow", "note"],
  GAMBLER: ["star", "coin"],
  ARENA: ["sword", "star"],
  BLACKSMITH: ["hammer", "note"],
  FARMER: ["sprout", "note"],
  FISHER: ["fish", "note"],
  TRAVELER: ["map", "dots"],
};
const moodsOf = (name: string, air: Air): Mood[] => {
  const own = OWN[name] ?? ["dots"];
  const day: Mood[] = air.wet
    ? ["drop", "drop"]
    : air.season === "winter"
      ? ["snow", "snow"]
      : air.season === "summer" && air.hour > 10 && air.hour < 17
        ? ["sun", "drop"]
        : ["note"];
  const hour: Mood[] = air.hour >= 21 || air.hour < 5 ? ["moon", "moon", "dots"] : [];
  const feast: Mood[] = air.festival ? ["note", "note", "heart", "star"] : [];
  return [...own, ...own, ...day, ...hour, ...feast];
};
const pick = <T>(of: readonly T[]): T => of[Math.floor(Math.random() * of.length)];

// how near the hero no bubble comes up: the name tag and the Z chip are there
const HERO_CLEAR = 150;
// two who stand this near have something to say to each other
const TOGETHER = 170;
const SAY_MS = 2300;
// a bubble's foot over the middle of who says it
const OVER_HEAD = 36;

interface Said {
  who: string;
  mood: Mood;
  from: number;
  bob: Phaser.GameObjects.Bob;
  /** its middle over who says it */
  up: number;
}

// Where the light of an act is: px from the middle of the frame's cell, as the
// sheets are drawn, facing left
interface Act {
  frame: string;
  dx: number;
  dy: number;
  show: "staff" | "gleam" | "wave" | "cheer";
}
const ACTS: Readonly<Record<string, readonly Act[]>> = {
  ELDER: [{ frame: "act3", dx: -16, dy: -19, show: "staff" }],
  SHOP: [{ frame: "act2", dx: 12, dy: 0, show: "wave" }],
  GUARD: [{ frame: "act2", dx: -15, dy: -23, show: "gleam" }],
  HUNTER: [{ frame: "act3", dx: -30, dy: -2, show: "gleam" }],
  GAMBLER: [
    { frame: "act3", dx: 10, dy: -4, show: "gleam" },
    { frame: "act5", dx: 5, dy: 8, show: "wave" },
  ],
  ARENA: [{ frame: "act3", dx: 13, dy: -3, show: "cheer" }],
};
const TWINKLE = ["glint-0", "glint-1", "glint-2", "glint-3", "glint-2", "glint-1", "glint-0"];
const STAFF = [0xf4ffd0, 0xc8f090, 0x7ec860];
const CHEER = [0xffd860, 0xff7a6a, 0x7ac0ff, 0xffffff];
// where a breath shows, from the middle of the cell: out in front of the face, not on it
const MOUTH = { dx: -15, dy: 0 };

export class TownFolk {
  private readonly o: FolkOptions;
  private readonly layers: TownLayers;
  private readonly labels: readonly Rect[];
  private readonly sparks: Motes;
  private readonly breaths: Motes;
  private readonly next = new Now([3800, 9000], 0.5);
  private said: Said[] = [];
  private readonly spare: Phaser.GameObjects.Bob[] = [];
  private readonly last = new Map<string, string>();
  private readonly puff = new Now([1500, 2600]);
  private folk: Person[] = [];

  constructor(layers: TownLayers, o: FolkOptions, labels: readonly Rect[]) {
    this.o = o;
    this.layers = layers;
    this.labels = labels;
    this.sparks = new Motes(layers, "air", 30, labels);
    this.breaths = new Motes(layers, "air", 12, labels);
  }

  look(air: Air): void {
    this.folk = this.o.villagers().filter((v) => air.sees(v.x, v.y, 20));
    for (const [name, { sprite }] of this.o.keepers)
      if (air.sees(sprite.x, sprite.y, 20)) this.folk.push({ name, x: sprite.x, y: sprite.y });
  }

  step(air: Air): void {
    this.talk(air);
    this.act(air);
    if (air.season === "winter" && !air.still && this.puff.due(air.dt))
      for (const v of this.o.villagers()) if (air.sees(v.x, v.y, 20)) this.breathe(v.x - 15, v.y - 8);
    this.sparks.step(air.dt);
    this.breaths.step(air.dt, air.wind * 0.6);
  }

  private talk(air: Air): void {
    const quiet = this.o.quiet();
    if (!quiet && this.next.due(air.dt, air.festival ? 1.6 : 1)) this.speak(air);
    for (let i = this.said.length - 1; i >= 0; i--) {
      const s = this.said[i];
      const who = this.where(s.who);
      const t = air.time - s.from;
      if (quiet || t > SAY_MS || !who || !this.free(who, air)) {
        s.bob.visible = false;
        this.spare.push(s.bob);
        this.said.splice(i, 1);
        continue;
      }
      s.bob.visible = t >= 0;
      if (t < 0) continue;
      const opening = !air.still && (t < 90 || t > SAY_MS - 90);
      s.bob.setFrame(this.layers.frame(opening ? "say-" : `say-${s.mood}`));
      const hop = air.still || t > 260 ? 0 : Math.sin(((t - 90) / 170) * Math.PI) * 4;
      s.up = OVER_HEAD + (opening ? 4 : 13) + Math.max(0, hop);
    }
  }
  /** Every frame: a bubble goes with whoever says it, at their own pace. */
  each(): void {
    for (const s of this.said) {
      const who = s.bob.visible && this.where(s.who);
      if (who) centre(s.bob, who.x, who.y - s.up);
    }
  }

  private where(name: string): { x: number; y: number } | undefined {
    return this.o.keepers.get(name)?.sprite ?? this.o.villagers().find((p) => p.name === name);
  }
  // nothing to be read where the bubble would be, and the hero not beside
  private free({ x, y }: { x: number; y: number }, air: Air): boolean {
    if (Math.hypot(this.o.hero.x - x, this.o.hero.y - y) < HERO_CLEAR) return false;
    const [left, top] = [x - 13, y - OVER_HEAD - 26];
    return !air.underHud(top) && !this.labels.some((r) => left < r.x + r.w && left + 26 > r.x && top < r.y + r.h && top + 26 > r.y);
  }
  private speak(air: Air): void {
    const free = this.folk.filter((p) => this.free(p, air) && !this.said.some((s) => s.who === p.name));
    if (!free.length) return;
    // whoever has company first
    const near = (p: Person): Person | undefined => free.find((q) => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < TOGETHER);
    const who = free.find((p) => near(p) && Math.random() < 0.6) ?? pick(free);
    this.say(who.name, pick(moodsOf(who.name, air)), air.time);
    const other = near(who);
    if (other) this.say(other.name, pick(moodsOf(other.name, air)), air.time + 1300);
  }
  private say(who: string, mood: Mood, from: number): void {
    this.said.push({ who, mood, from, bob: this.spare.pop() ?? this.layers.bob("air", "say-"), up: OVER_HEAD });
  }

  // A keeper's frame as it changes: its act's light, its breath going out
  private act(air: Air): void {
    for (const [name, { sprite }] of this.o.keepers) {
      const { key } = sprite.texture;
      if (this.last.get(name) === key) continue;
      this.last.set(name, key);
      if (air.still || !air.sees(sprite.x, sprite.y, 30)) continue;
      const frame = key.slice(key.lastIndexOf("-") + 1);
      const side = sprite.flipX ? -1 : 1;
      const middle = sprite.y + (0.5 - sprite.originY) * sprite.height;
      if (frame === "fall" && air.season === "winter") this.breathe(sprite.x + MOUTH.dx * side, middle + MOUTH.dy, side);
      for (const act of ACTS[name] ?? []) if (act.frame === frame) this.show(act, sprite.x + act.dx * side, middle + act.dy, side);
    }
  }

  private breathe(x: number, y: number, side = 1): void {
    for (const i of [0, 1])
      this.breaths.add({
        x: x - side * i * 3,
        y,
        vx: -side * between(5, 10),
        vy: between(-7, -3),
        life: between(0.9, 1.3),
        frames: ["dot-2", "smoke-0-0", "smoke-1-0", "smoke-0-1"],
        tints: [0xffffff],
        alpha: 0.9,
        fade: [0.1, 0.6],
      });
  }

  private show(act: Act, x: number, y: number, side: number): void {
    if (act.show === "gleam") {
      this.sparks.add({ x, y, life: 0.6, frames: TWINKLE, tints: [0xffffff], fade: [0, 0] });
    } else if (act.show === "staff") {
      this.sparks.add({ x, y, life: 0.8, frames: TWINKLE, tints: [STAFF[0]], fade: [0, 0] });
      for (let i = 0; i < 9; i++)
        this.sparks.add({
          x: x + between(-9, 9),
          y: y + between(-4, 10),
          vx: between(-6, 6),
          vy: between(-26, -12),
          life: between(0.8, 1.5),
          frames: ["dot"],
          tints: STAFF,
          fade: [0.2, 0.4],
          sway: [4, 1.2],
        });
    } else if (act.show === "wave") {
      for (let i = 0; i < 3; i++)
        this.sparks.add({
          x: x + between(-4, 10),
          y: y + between(-12, 4),
          vy: -8,
          life: between(0.4, 0.8),
          frames: TWINKLE.slice(i),
          tints: [0xfff2b0],
          fade: [0, 0.2],
        });
    } else {
      for (let i = 0; i < 12; i++) {
        // off the fist, away from the face
        const a = -Math.PI / 2 + side * between(-0.25, 1.4);
        const v = between(40, 95);
        this.sparks.add({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          ay: 130,
          life: between(0.7, 1.2),
          frames: [i % 3 ? "dot" : "dot-2"],
          tints: [CHEER[i % CHEER.length]],
          fade: [0, 0.3],
          sway: [3, 1.5],
        });
      }
    }
  }
}
