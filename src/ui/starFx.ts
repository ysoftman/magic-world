import type Phaser from "phaser";
import { dice } from "../fxPad";
import { calm, FxPool, warmOwn } from "./fxKit";
import type { NightOverlay } from "./NightOverlay";
import { bakeBits, burst, eachFrame, FLOOR, flash, flow, follow, HERO_FEET, isBaked, OVER_HERO } from "./spotFx";
import { STARFALL, starPop, wink } from "./spotSheets";

// The star shards' light (ui/StarShards.ts). One in sight throws small
// twinkles, as strong as it is in sight itself and never before: where the
// others lie is for the hero to find. Taken, it bursts and flies to the hero;
// a field's third has the three circle overhead and run together into one
// star, and the twelfth brings stars down all round.

const POP = starPop("spot-pop-star", "star", 19);
const WHOLE = starPop("spot-pop-whole", "star", 34);
// over the shards themselves (StarShards.ts SHARD_DEPTH 4.5)
const TWINKLE_DEPTH = 4.6;
const TWINKLE_MS = 420;
// the three, over the hero's head
const ORBIT_MS = 1150;
const ORBIT_UP = 58;
const LIGHT = 0x8ecbff;

export class StarFx {
  private readonly scene: Phaser.Scene;
  private readonly hero: { x: number; y: number };
  private readonly shard: string;
  private readonly last: boolean;
  private readonly night: () => NightOverlay | undefined;
  private readonly twinkle: ReturnType<typeof wink>;
  private readonly pool: FxPool;
  private readonly still = calm();
  private next = 0;
  private count = 0;

  /**
   * `shard` its picture here; `last`, whether one more would be the last of
   * them all; `night` asked for late, as a field makes its overlay after this.
   */
  constructor(
    scene: Phaser.Scene,
    hero: { x: number; y: number },
    opts: { shard: string; snowy: boolean; last: boolean; night: () => NightOverlay | undefined },
  ) {
    this.scene = scene;
    this.hero = hero;
    this.shard = opts.shard;
    this.last = opts.last;
    this.night = opts.night;
    // white light is lost on snow: there it twinkles as its shard is, dark
    this.twinkle = wink(opts.snowy ? "deep" : "star", 3);
    this.pool = new FxPool(scene, this.twinkle, 4, { depth: TWINKLE_DEPTH });
    bakeBits(scene);
    warmOwn(scene, this.twinkle, wink("star", 7), POP, WHOLE, ...(this.last && !this.still ? [STARFALL] : []));
  }

  /** A shard at (x, y) this much in sight (0..1). */
  seen(x: number, y: number, near: number, time: number): void {
    if (this.still || near < 0.15 || time < this.next || !isBaked(this.scene, this.twinkle)) return;
    this.next = time + TWINKLE_MS * (0.6 + 0.8 * dice(this.count, 41));
    const g = dice(this.count, 42) * Math.PI * 2;
    const far = 8 + 14 * dice(this.count, 43);
    this.count++;
    this.pool.play(Math.round(x + Math.cos(g) * far), Math.round(y + Math.sin(g) * far))?.setAlpha(near);
  }

  /** The one at `from` taken: `whole`, its field's third; `all`, the last of the twelve. */
  taken(from: { x: number; y: number }, whole: boolean, all: boolean): void {
    const { scene, hero } = this;
    // less motion asked for: one star over the hero is all, so not this one under it
    if (!this.still || !whole) burst(scene, POP, from.x, from.y, OVER_HERO);
    flash(scene, this.night(), from.x, from.y, LIGHT, 900);
    const land = (): void => {
      follow(burst(scene, wink("star", 7), hero.x, hero.y - 6, OVER_HERO), hero, -6);
    };
    flow(scene, { from, to: () => hero, ramp: "star", n: whole ? 6 : 9, wide: 34, ms: 520, land });
    if (whole)
      this.join(() => {
        flash(scene, this.night(), hero.x, hero.y - ORBIT_UP / 2, LIGHT, all ? STARFALL.ms : 1500);
        if (all && !this.still) follow(burst(scene, STARFALL, hero.x, hero.y + HERO_FEET, OVER_HERO), hero);
      });
  }

  private join(then: () => void): void {
    const { scene, hero } = this;
    const pop = (): void => {
      follow(burst(scene, WHOLE, hero.x, hero.y - ORBIT_UP, OVER_HERO), hero, -ORBIT_UP);
      then();
    };
    if (this.still) {
      pop();
      return;
    }
    const three = [0, 1, 2].map(() => scene.add.image(hero.x, hero.y, this.shard).setVisible(false));
    let began: number | undefined;
    eachFrame(scene, (time) => {
      began ??= time + 260;
      const u = (time - began) / ORBIT_MS;
      if (u < 0) return undefined;
      if (u >= 1) {
        for (const s of three) s.destroy();
        pop();
        return true;
      }
      three.forEach((s, i) => {
        // round and round, quicker as they close
        const g = (i / 3 + 0.4 * u + 1.7 * u ** 2.4) * Math.PI * 2;
        const r = 46 * Math.min(1, u * 5) * (1 - Math.max(0, (u - 0.55) / 0.45) ** 1.6);
        s.setPosition(Math.round(hero.x + Math.cos(g) * r), Math.round(hero.y - ORBIT_UP + Math.sin(g) * r * 0.38))
          // behind its head on the far side of the ring
          .setDepth(Math.sin(g) < 0 ? FLOOR + 1 : OVER_HERO)
          .setAlpha(Math.min(1, u * 6))
          .setVisible(true);
      });
      return undefined;
    });
  }
}
