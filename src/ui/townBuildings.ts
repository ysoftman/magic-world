import type Phaser from "phaser";
import { GameState } from "../gameState";
import type { MarkOffset } from "../sceneryLandmarks";
import { type Air, between, centre, Motes, Now, type TownLayers } from "./townAir";
import { SMOKE_STAGES } from "./townFxArt";
import { hearthAt } from "./townHours";
import { SPARK_TINTS } from "./townLights";
import { chimneyOf, type Part, partsOf, SWAY_FRAMES, stillTexture, WHEEL_FRAMES } from "./townParts";
import type { Rect } from "./Villagers";

// What the town's buildings do through the day: their chimneys smoke, most of
// all round the meals and in the cold, their banners and awning move in the
// wind, the GAMBLER's wheel is given a turn now and then, and the BLACKSMITH
// has a bar on the anvil, struck when he brings his hammer down (npcMotion.ts
// ACTS) and cooling till he does again.

/** A building up in the town. */
export interface Building {
  /** the texture it is drawn with now */
  key: () => string;
  /** its middle now: the map editor moves it */
  at: () => { x: number; y: number };
  /** its picture, which the parts that move come off */
  image: Phaser.GameObjects.Image;
  smokes?: "house" | "forge";
}

// over its wall and its panes, under the light on it (townAir.ts LAYERS)
const PART_DEPTH = 3.2;

const SMOKE_FRAMES = [0, 1].map((seed) => Array.from({ length: SMOKE_STAGES }, (_, i) => `smoke-${seed}-${i}`));
export class TownBuildings {
  private readonly parts: Array<{ part: Part; image: Phaser.GameObjects.Image; at: Building["at"]; phase: number }> = [];
  private readonly chimneys: Array<{ building: Building; key: string; top: MarkOffset | null; puff: Now }> = [];
  private readonly smoke: Motes;
  private wheel = { turn: 0, speed: 0, next: new Now([9000, 17000], 0.3) };
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, layers: TownLayers, buildings: readonly Building[], labels: readonly Rect[]) {
    this.scene = scene;
    this.smoke = new Motes(layers, "air", 44, labels);
    for (const building of buildings) {
      building.image.setTexture(stillTexture(scene, building.key()));
      for (const part of partsOf(scene, building.key())) {
        const image = scene.add.image(0, 0, part.texture, 0).setDepth(PART_DEPTH);
        this.parts.push({ part, image, at: building.at, phase: Math.random() * SWAY_FRAMES });
      }
      if (building.smokes) this.chimneys.push({ building, key: "", top: null, puff: new Now([230, 420]) });
    }
    this.bulbs = Array.from({ length: BULBS }, () => layers.bob("wall", "dot"));
  }

  /** A few times a second: where each is, and whether it is in view. */
  look(air: Air): void {
    for (const { part, image, at } of this.parts) {
      const { x, y } = at();
      image.setPosition(x + part.dx, y + part.dy).setVisible(air.sees(x, y, 90));
    }
    for (const c of this.chimneys) {
      const key = c.building.key();
      if (key === c.key) continue;
      c.key = key;
      c.top = chimneyOf(this.scene, key);
    }
  }

  step(air: Air): void {
    this.stepParts(air);
    this.stepSmoke(air);
  }

  private stepParts(air: Air): void {
    // a gust hurries the cloth along
    const pace = air.still ? 0 : air.dt * (2.4 + air.wind * 0.28);
    for (const p of this.parts) {
      if (!p.image.visible) continue;
      if (p.part.kind === "wheel") {
        this.stepWheel(p.image, air);
        continue;
      }
      p.phase = (p.phase + pace * (p.part.kind === "pennant" ? 1.5 : 1)) % SWAY_FRAMES;
      const frame = Math.floor(p.phase);
      if (p.image.frame.name !== String(frame)) p.image.setFrame(frame, false, false);
    }
  }

  // Someone gives the wheel a turn: it slows of its own weight and stops.
  // Its bulbs run round it while it goes, and all night.
  private readonly bulbs: Phaser.GameObjects.Bob[];
  private stepWheel(image: Phaser.GameObjects.Image, air: Air): void {
    const w = this.wheel;
    if (!air.still && w.speed === 0 && w.next.due(air.dt)) w.speed = between(300, 400);
    if (w.speed > 0) {
      w.turn = (w.turn + w.speed * air.dt) % 90;
      w.speed = w.speed > 14 ? w.speed * Math.exp(-air.dt / 1.5) : 0;
      const frame = Math.floor((w.turn / 90) * WHEEL_FRAMES);
      if (image.frame.name !== String(frame)) image.setFrame(frame, false, false);
    }
    const lit = image.visible;
    // three in a row lit, going round: a step every 130ms on the turn, 400 at rest
    const head = air.still ? 0 : Math.floor(air.time / (w.speed > 60 ? 130 : 400));
    for (const [i, bob] of this.bulbs.entries()) {
      bob.visible = lit;
      if (!lit) continue;
      const a = (i / BULBS) * Math.PI * 2 - Math.PI / 2;
      centre(bob, image.x + Math.cos(a) * BULB_R, image.y + Math.sin(a) * BULB_R);
      const on = (i + BULBS * 1000 - head) % 4 === 0;
      bob.tint = on ? 0xffec9c : 0x9c5a1a;
    }
  }

  private stepSmoke(air: Air): void {
    const winter = air.season === "winter";
    for (const { building, top, puff } of this.chimneys) {
      if (!top || air.still) continue;
      const forge = building.smokes === "forge";
      const rate = forge ? (air.hour >= 6 && air.hour < 22 ? 0.9 : 0.35) : hearthAt(air.hour, winter);
      if (!puff.due(air.dt, rate)) continue;
      const { x, y } = building.at();
      if (!air.sees(x, y, 170)) continue;
      const wet = air.wet ? 0.6 : 1;
      this.smoke.add({
        x: x + top.dx + between(-2, 2),
        y: y + top.dy - 1,
        // off to its own side of the house, out from behind the name tag
        vx: Math.sign(top.dx) * between(7, 13),
        // the rain beats it down
        vy: between(-33, -27) * wet,
        ax: -Math.sign(top.dx) * 3,
        ay: 5,
        life: between(2.6, 3.4),
        frames: SMOKE_FRAMES[Math.random() < 0.5 ? 0 : 1],
        // snow is as pale as smoke: over it the smoke is the darker
        tints: forge ? COAL : [winter ? 0x9298ac : 0xffffff],
        alpha: 0.75,
        fade: [0.08, 0.65],
        // The forge's tag covers its chimney: smoke gone faint there came out
        // of the letters. Coal's is dark enough to be seen on behind them.
        behind: forge ? 0.85 : undefined,
        sway: [between(1, 3), 0.8],
        flip: Math.random() < 0.5,
      });
    }
    this.smoke.step(air.dt, air.wind * 0.8);
  }
}
const COAL = [0x4c4a58, 0x5e5b69, 0x77747f, 0x8e8b96] as const;
const BULBS = 12;
// on its dark rim, not on the cloth round it
const BULB_R = 15.6;

// The bar on the anvil: its foot's middle from the anvil's, and its heat from
// struck to cold
const BAR = { dx: -2, dy: -17 };
const HEAT = [0xfff4b8, 0xffd75a, 0xffa030, 0xf26a1e, 0xc23a14, 0x82281a, 0x5a3230] as const;
// the pictures of the BLACKSMITH's act his hammer comes down in (npcMotion.ts ACTS)
const BLOWS = ["act2", "act4"];

/** The forge at work: sparks off its hearth, the bar on the anvil and the blows on it. */
export class TownForge {
  private readonly bar: Phaser.GameObjects.Image;
  private readonly shine: Phaser.GameObjects.Bob;
  private readonly sparks: Motes;
  private readonly ember = new Now([260, 1100]);
  private struck = -9000;
  private last = "";
  private readonly o: { hearth: () => { x: number; y: number }; anvil: () => { x: number; y: number }; smith?: Phaser.GameObjects.Sprite };

  constructor(layers: TownLayers, o: TownForge["o"]) {
    this.o = o;
    this.bar = layers.onProp(o.anvil, "iron");
    this.shine = layers.bob("glow", "halo-15");
    this.shine.tint = 0xffa040;
    this.sparks = new Motes(layers, "glow", 34);
  }

  look(air: Air): void {
    const { x, y } = this.o.anvil();
    const seen = air.sees(x, y, 60);
    this.bar.visible = seen;
    this.shine.visible = seen;
    centre(this.bar, x + BAR.dx, y + BAR.dy);
    centre(this.shine, x + BAR.dx, y + BAR.dy);
    const heat = this.heat(air);
    this.bar.setTint(HEAT[Math.min(HEAT.length - 1, Math.floor((1 - heat) * HEAT.length))]);
  }

  private heat(air: Air): number {
    return Math.max(0.16, 1 - (air.time - this.struck) / 15000);
  }

  step(air: Air): void {
    if (this.bar.visible) {
      this.strike(air);
      const since = (air.time - this.struck) / 1000;
      // the blow's own light, a third of a second, over the bar's
      const blow = GameState.flashes && !air.still ? Math.max(0, 1 - since * 3) * 0.5 : 0;
      this.shine.alpha = this.heat(air) * (0.16 + 0.22 * air.dusk) + blow;
      const { x, y } = this.o.hearth();
      if (!air.still && this.ember.due(air.dt))
        this.sparks.add({
          x: x + between(-14, 14),
          y: y - between(4, 14),
          vx: between(-9, 9),
          vy: between(-46, -26),
          ay: 16,
          life: between(0.7, 1.3),
          frames: ["dot"],
          tints: SPARK_TINTS,
          fade: [0, 0.3],
          sway: [2, 1.5],
        });
    }
    this.sparks.step(air.dt);
  }

  // The hammer down: sparks off the bar in a fan, and it is hot again. Only
  // where he stands at it; off on a stroll of his he has no act.
  private strike(air: Air): void {
    const { smith } = this.o;
    if (!smith) return;
    const key = smith.texture.key;
    if (key === this.last) return;
    this.last = key;
    if (!BLOWS.some((frame) => key.endsWith(`-${frame}`))) return;
    const { x, y } = this.o.anvil();
    if (Math.hypot(smith.x - x, smith.y - y) > 90) return;
    this.struck = air.time;
    if (air.still) return;
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI / 2 + between(-1.25, 1.25);
      const v = between(60, 150);
      this.sparks.add({
        x: x + BAR.dx + between(-5, 5),
        y: y + BAR.dy,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        ay: 340,
        life: between(0.45, 0.85),
        frames: ["dot"],
        tints: SPARK_TINTS,
        fade: [0, 0.35],
        floor: y + between(18, 30),
      });
    }
  }
}
