import type Phaser from "phaser";
import type { NestRegion } from "../nest";
import { ART_PX } from "../pixelart";
import { seasonLook } from "../season";
import { calm, type OwnFx, playOwn, warmOwn } from "./fxKit";
import type { NightOverlay } from "./NightOverlay";
import {
  bakeBits,
  burst,
  eachFrame,
  flow,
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
import { NEST_DUST, nestBreath, starPop, wink } from "./spotSheets";
import { STAND_STEP } from "./standing";

// A field's nest (ui/Nest.ts), lived in: its eyes blink at whoever comes, and
// while it will still be fought today they shine and its breath rolls out of
// the mouth. Between two fights it is roused: eyes red, breath quick, the
// whole mound trembling. Cleared, its gold flies to the hero; still for the
// day, there is nothing, not even eyes.

export type NestMood = "shut" | "awake" | "roused" | "still";

// the breath, dark to pale: cave damp, wood mist, frost (kept dark enough to
// be seen on snow), and the volcano's smoke with its sparks
const BREATHS: Record<NestRegion, OwnFx> = {
  dungeon: nestBreath("dungeon", [0x565a72, 0x7d829c, 0xa9aec6]),
  forest: nestBreath("forest", [0x58705e, 0x84a088, 0xb6ccb4]),
  snow: nestBreath("snow", [0x5b7da6, 0x86a6ca, 0xd2e4f4]),
  volcano: nestBreath("volcano", [0x3a3034, 0x5a4a4a, 0x86685a], 0xffa03c),
};
const CLEARED = starPop("spot-pop-gold", "gold", 26);
const EYES = { awake: 0xffb347, roused: 0xff4a3a };
// the eyes in the 64x48 mound, for their light on the ground by night
const EYES_DOWN = 9;
// ...and its mouth's sill
const SILL_DOWN = 19;
// shut for this long, each so often (the gap by the count, never the same twice running)
const BLINK_MS = 130;
const BLINK_GAPS = [3100, 4700, 380, 5600, 2600, 4100, 420, 6300];
// what a fight's return shows waits for the field to have faded in
const RETURN_MS = 600;

export class NestFx {
  private readonly scene: Phaser.Scene;
  private readonly mound: Phaser.GameObjects.Image;
  private readonly hero: { x: number; y: number };
  private readonly breath: OwnFx;
  private mood: NestMood = "still";
  private readonly lamp: SpotLamp;

  constructor(
    mound: Phaser.GameObjects.Image,
    hero: { x: number; y: number },
    opts: { region: NestRegion; eyes: [string, string]; night?: NightOverlay },
  ) {
    const scene = mound.scene;
    this.scene = scene;
    this.mound = mound;
    this.hero = hero;
    // the wood under snow breathes frost too: its mist is lost there
    this.breath = BREATHS[seasonLook(opts.region) === "winter" ? "snow" : opts.region];
    const [open, shut] = opts.eyes;
    const eyes = litImage(mound, litTexture(scene, "spot-eyes", open, shut, 5));
    this.lamp = new SpotLamp(opts.night, mound.x, mound.y + EYES_DOWN, 96, 0.5);
    const { breath } = this;
    const still = calm();
    const x = mound.x;
    let out: Phaser.GameObjects.Sprite | null = null;
    let level = 0;
    let blinks = 0;
    let nextBlink = 0;
    eachFrame(scene, (time, dt) => {
      const { mood } = this;
      const live = mood === "awake" || mood === "roused";
      level = Math.max(0, Math.min(1, level + (live ? dt / 700 : -dt / 400)));
      if (!inView(scene, mound.x, mound.y, LAMP_VIEW)) {
        this.lamp.set(0, 0);
        shine(eyes, false, 0, 0);
        loopOn(out, false, 0, 0);
        return undefined;
      }
      if (!nextBlink || time > nextBlink + BLINK_MS) nextBlink = time + BLINK_GAPS[blinks++ % BLINK_GAPS.length];
      const blinking = !still && time >= nextBlink;
      if (mood !== "still") {
        const now = blinking ? shut : open;
        if (mound.texture.key !== now) mound.setTexture(now);
      }
      const color = mood === "roused" ? EYES.roused : EYES.awake;
      const k = blinking ? 0 : level * (mood === "roused" ? 0.85 : 0.42 + (still ? 0 : 0.14 * Math.sin(time / 520)));
      // (the eyes' own light is small: the lamp is wide for the gold's)
      this.lamp.set(color, k * 0.6);
      shine(eyes, k > 0, mound.depth + STAND_STEP * 0.1, k, color);
      if (!still && mood === "roused") mound.setX(x + (Math.floor(time / 60) % 3 === 0 ? ART_PX / 2 : 0));
      else if (mound.x !== x) mound.setX(x);
      const up = level > 0 && !still;
      if (up && !out && isBaked(scene, breath)) out = playOwn(scene, breath, x, mound.y + SILL_DOWN);
      loopOn(out, up, mound.depth + STAND_STEP * 0.2, level);
      if (out) out.anims.timeScale = mood === "roused" ? 1.9 : 1;
      return undefined;
    });
  }

  stand(mood: NestMood): void {
    this.mood = mood;
    if (mood !== "awake" && mood !== "roused") return;
    bakeBits(this.scene);
    warmOwn(this.scene, this.breath, NEST_DUST, ...(mood === "roused" ? [CLEARED, wink("gold", 6)] : []));
  }

  /** The hero gone in. */
  entered(): void {
    burst(this.scene, NEST_DUST, this.mound.x, this.mound.y + SILL_DOWN, this.mound.depth + STAND_STEP * 0.3);
  }

  /** The run over with `wins` of its fights won; `whole`, all of them. `back`: as the field comes back from the last. */
  over(wins: number, whole: boolean, back: boolean): void {
    const { scene, mound, hero } = this;
    warmOwn(scene, ...(whole ? [CLEARED] : []), wins > 0 ? wink("gold", 6) : NEST_DUST);
    scene.time.delayedCall(back ? RETURN_MS : 0, () => {
      if (wins <= 0) {
        this.entered();
        return;
      }
      const from = { x: mound.x, y: mound.y + EYES_DOWN - 4 };
      this.lamp.flare(0xffd977, whole ? 2000 : 1300);
      if (whole) burst(scene, CLEARED, from.x, from.y, mound.depth + STAND_STEP * 0.3);
      flow(scene, {
        from,
        to: () => hero,
        ramp: "gold",
        shape: "coin",
        n: whole ? 16 : 7,
        delay: whole ? 160 : 0,
        land: () => burst(scene, wink("gold", 6), hero.x, hero.y - 6, OVER_HERO),
      });
    });
  }
}
