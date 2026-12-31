import type Phaser from "phaser";
import type { BlessingKey } from "../shrine";
import { calm, playOwn, warmOwn } from "./fxKit";
import type { NightOverlay } from "./NightOverlay";
import {
  bakeBits,
  burst,
  eachFrame,
  FLOOR,
  flow,
  follow,
  inView,
  isBaked,
  LAMP_VIEW,
  litImage,
  litTexture,
  loopOn,
  OVER_HERO,
  SpotLamp,
  shine,
} from "./spotFx";
import { BLESSED, blessFloor, blessRise, motes, RAMPS, wink } from "./spotSheets";
import { STAND_STEP } from "./standing";

// A shrine (ui/Shrine.ts) that will still hear today's offering breathes: its
// rune glows and dims, motes of its light rise off the steps, and by night it
// lights the ground round it; all of it stronger with the hero beside it. Gold
// on the field's HOLY DAY. Spent, there is nothing: the stone is only a stone.
// An offering made turns the rune the blessing's colour, and its light flies
// to the hero and stands up round it (spotSheets.ts WAYS, a way for each).

const MOTES = { blue: motes("spot-motes-blue", "blue", 13, 58), gold: motes("spot-motes-gold", "gold", 18, 58) };
const LIT = { blue: 0x7dd3fc, gold: 0xffd977 };
// the stone's picture is 96px: its rune's middle this far over the picture's,
// its foot this far under
const RUNE_UP = 3;
const FOOT_DOWN = 42;
const BREATH_MS = 3400;
// the glow reaches its full strength inside this of the stone (Shrine.ts PRAY_RADIUS)
const NEAR = 96;
// the rune in the blessing's colour, then out
const FLARE_MS = 1100;

export class ShrineFx {
  private readonly scene: Phaser.Scene;
  private readonly stone: Phaser.GameObjects.Image;
  private readonly hero: { x: number; y: number };
  private readonly hue: "blue" | "gold";
  private lit = false;
  // the time the offering was made, and the colour it was heard in
  private flare: { at: number; color: number } | null = null;

  constructor(
    stone: Phaser.GameObjects.Image,
    hero: { x: number; y: number },
    opts: { offers: readonly BlessingKey[]; holy: boolean; lit: boolean; night?: NightOverlay },
  ) {
    const scene = stone.scene;
    this.scene = scene;
    this.stone = stone;
    this.hero = hero;
    this.hue = opts.holy ? "gold" : "blue";
    const sheet = MOTES[this.hue];
    if (opts.lit) {
      bakeBits(scene);
      warmOwn(scene, sheet, ...opts.offers.flatMap((k) => [blessFloor(k), blessRise(k)]), wink("blue", 6));
    }
    const rune = litImage(stone, litTexture(scene, "spot-rune", "shrine", "shrine-spent"));
    const lamp = new SpotLamp(opts.night, stone.x, stone.y - RUNE_UP + 10, 128, 0.5);
    const still = calm();
    let rising: Phaser.GameObjects.Sprite | null = null;
    // 0..1, how far it has come up: in over the first second, out with the offering
    let level = 0;
    eachFrame(scene, (time, dt) => {
      level = Math.max(0, Math.min(1, level + (this.lit ? dt / 900 : -dt / 500)));
      const flare = this.flare ? 1 - (time - this.flare.at) / FLARE_MS : 0;
      if (flare <= 0) this.flare = null;
      if (!this.flare && (level === 0 || !inView(scene, stone.x, stone.y, LAMP_VIEW))) {
        lamp.set(0, 0);
        shine(rune, false, 0, 0);
        loopOn(rising, false, 0, 0);
        return undefined;
      }
      const near = Math.max(0, 1 - Math.max(0, Math.hypot(hero.x - stone.x, hero.y - stone.y) - NEAR) / 160);
      const breath = still ? 0.5 : 0.5 + 0.5 * Math.sin((time / BREATH_MS) * Math.PI * 2);
      const glow = level * (0.3 + 0.3 * breath + 0.3 * near);
      const color = this.flare ? this.flare.color : LIT[this.hue];
      // up at once with the offering and down slowly
      const k = Math.max(glow, flare > 0 ? Math.min(1, (1 - flare) * 12) * flare ** 0.7 : 0);
      lamp.set(color, k);
      shine(rune, k > 0, stone.depth + STAND_STEP * 0.1, k, color);
      // no loop under less motion asked for: the rune's steady glow says it
      const up = level > 0 && !still;
      if (up && !rising && isBaked(scene, sheet)) rising = playOwn(scene, sheet, stone.x, stone.y + FOOT_DOWN);
      loopOn(rising, up, stone.depth + STAND_STEP * 0.2, level * (0.65 + 0.35 * near));
      return undefined;
    });
  }

  /** Whether the shrine will still hear today's offering. */
  light(on: boolean): void {
    this.lit = on;
  }

  /** The offering heard: `key`'s light out of the rune and round the hero. */
  bless(key: BlessingKey): void {
    const { ramp, shape } = BLESSED[key];
    const { scene, stone, hero } = this;
    this.flare = { at: scene.time.now, color: RAMPS[ramp][3] };
    const from = { x: stone.x, y: stone.y - RUNE_UP };
    burst(scene, wink("blue", 6), from.x, from.y, stone.depth + STAND_STEP * 0.3);
    flow(scene, {
      from,
      to: () => ({ x: hero.x, y: hero.y - 4 }),
      ramp,
      shape,
      n: 14,
      land: () => {
        follow(burst(scene, blessFloor(key), hero.x, hero.y, FLOOR), hero);
        follow(burst(scene, blessRise(key), hero.x, hero.y, OVER_HERO), hero);
      },
    });
  }
}
