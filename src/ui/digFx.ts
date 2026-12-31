import type Phaser from "phaser";
import { SOLID, TILE } from "../levels";
import { REGIONS, type TreasureRegion } from "../treasure";
import { calm, FxPool, type OwnFx, playOwn, warmOwn } from "./fxKit";
import type { NightOverlay } from "./NightOverlay";
import { bakeBits, burst, burstLamp, eachFrame, flash, flow, isBaked, OVER_HERO } from "./spotFx";
import { CHEST_LIGHT, digMound, digSoil, goldDust, wink } from "./spotSheets";

// A treasure map's X (ui/TreasureDig.ts). Near it, gold dust drifts up out of
// the ground, more of it within a dig's reach. Dug, the soil flies, the
// fields' own chest shoulders up out of it, rattles, and throws its lid open
// on a fan of light; its gold flies to the hero, and it is gone.

// the soil, dark to pale: what each region stands on
const SOILS: Record<TreasureRegion, readonly [number, number, number]> = {
  town: [0x4a3524, 0x7a5a3c, 0xa98a5e],
  forest: [0x43321f, 0x6e5334, 0x9c7f54],
  dungeon: [0x33323c, 0x55535f, 0x807d8a],
  snow: [0x7f97b5, 0xb9cde2, 0xf2f8ff],
  volcano: [0x2a2328, 0x4a3d40, 0x76625e],
};
const soils = new Map<TreasureRegion, { burst: OwnFx; mound: OwnFx }>();
const soilOf = (region: TreasureRegion): { burst: OwnFx; mound: OwnFx } => {
  const had = soils.get(region) ?? { burst: digSoil(region, SOILS[region]), mound: digMound(region, SOILS[region]) };
  soils.set(region, had);
  return had;
};

// Over the hero and the guide arrow (10.5), so a hero on the X still sees the
// chest; under the name tags (11), which it must not cover.
const CHEST_DEPTH = 10.6;
// the chest's picture is 64px: its feet this far under the picture's middle,
// and its open mouth this far over them
const CHEST_FEET = 24;
const MOUTH_UP = 26;
// where it stands: level with the boots of a hero on the X
const FLOOR_DOWN = 28;
// ...and beside that hero, where the ground there is open: on the very spot
// it stood over all of the hero but the hair
const ON_IT = 46;
const ASIDE = 56;
const BELOW = 48;
const RISE_MS = 220;
const OPEN_MS = 430;
const GOLD_MS = 760;
const GONE_MS = 2150;
const FADE_MS = 380;

/** The dig's sheets, for a field that has a map to it. */
export function warmDig(scene: Phaser.Scene, region: TreasureRegion, snowy: boolean, night: () => NightOverlay | undefined): void {
  bakeBits(scene);
  // (the overlay is made later in create)
  eachFrame(scene, () => {
    burstLamp(scene, night());
    return true;
  });
  const ramp = snowy ? "brass" : "gold";
  warmOwn(scene, goldDust(ramp), wink(ramp, 4), soilOf(region).burst, soilOf(region).mound, CHEST_LIGHT, wink("gold", 6));
}

function besides(region: TreasureRegion, at: { x: number; y: number }, hero: { x: number; y: number }): { x: number; y: number } {
  if (Math.hypot(at.x - hero.x, at.y - hero.y) >= ON_IT) return at;
  const grid = REGIONS[region].grid();
  const free = (x: number, y: number): boolean => !SOLID.has(grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)]);
  const side = at.x < hero.x ? -1 : 1;
  const open = [side, -side].map((s) => hero.x + s * ASIDE).find((x) => free(x, at.y));
  if (open !== undefined) return { x: Math.round(open), y: at.y };
  // between two trees: at the hero's feet, not over the face
  return free(at.x, at.y + TILE) ? { x: at.x, y: at.y + BELOW } : at;
}

/** The dig on the X at (`atX`, `atY`). Only a picture: the find is the toast's. */
export function playDig(
  scene: Phaser.Scene,
  region: TreasureRegion,
  atX: number,
  atY: number,
  hero: { x: number; y: number },
  night: NightOverlay | undefined,
): void {
  const at = besides(region, { x: atX, y: atY }, hero);
  const { x } = at;
  const floor = at.y + FLOOR_DOWN;
  const still = calm();
  const soil = soilOf(region);
  const mound = playOwn(scene, soil.mound, x, floor, { depth: CHEST_DEPTH - 0.02 });
  const chest = scene.add
    .image(x, floor - CHEST_FEET, still ? "chest-open" : "chest")
    .setDepth(CHEST_DEPTH)
    .setVisible(still);
  if (!still) burst(scene, soil.burst, x, floor, CHEST_DEPTH + 0.05);
  const top = chest.height / 2 + CHEST_FEET;
  let began: number | undefined;
  let open = false;
  eachFrame(scene, (time) => {
    began ??= time;
    const t = time - began;
    if (!still && t < RISE_MS) {
      // up out of the ground: only what is over the floor's line is drawn
      const up = 1 - (1 - t / RISE_MS) ** 2;
      const rows = Math.round((top * up) / 2) * 2;
      chest
        .setVisible(rows > 0)
        .setCrop(0, 0, chest.width, rows)
        .setY(floor - CHEST_FEET + top - rows);
    } else if (!still && t < OPEN_MS) {
      chest
        .setCrop()
        .setY(floor - CHEST_FEET - (Math.floor(t / 50) % 3 === 0 ? 2 : 0))
        .setX(x + (Math.floor(t / 35) % 2 ? 1 : -1));
    } else if (!open) {
      open = true;
      chest
        .setCrop()
        .setPosition(x, floor - CHEST_FEET)
        .setTexture("chest-open");
      burst(scene, CHEST_LIGHT, x, floor - MOUTH_UP + 16, CHEST_DEPTH + 0.02);
      flash(scene, night, x, floor - MOUTH_UP, 0xffd977, GONE_MS - OPEN_MS);
      flow(scene, {
        from: { x, y: floor - MOUTH_UP },
        to: () => hero,
        ramp: "gold",
        shape: "coin",
        n: 14,
        delay: GOLD_MS - OPEN_MS,
        depth: CHEST_DEPTH + 0.04,
        land: () => burst(scene, wink("gold", 6), hero.x, hero.y - 6, OVER_HERO),
      });
    }
    if (t < GONE_MS) return undefined;
    const left = 1 - (t - GONE_MS) / FADE_MS;
    chest.setAlpha(Math.max(0, left));
    mound.setAlpha(Math.max(0, left));
    if (left > 0) return undefined;
    chest.destroy();
    mound.destroy();
    return true;
  });
}

/** The dust over one X, and a wink in it now and then. */
export class GoldDust {
  private readonly scene: Phaser.Scene;
  private readonly winks: FxPool;
  private readonly fx: OwnFx;
  private readonly wink: OwnFx;
  private readonly still = calm();
  private dust: Phaser.GameObjects.Sprite | null = null;
  private next = 0;
  private count = 0;

  constructor(scene: Phaser.Scene, snowy: boolean) {
    this.scene = scene;
    this.fx = goldDust(snowy ? "brass" : "gold");
    this.wink = wink(snowy ? "brass" : "gold", 4);
    this.winks = new FxPool(scene, this.wink, 2, { depth: 4.6 });
  }

  /** The X at (x, y), `near` (0..1) in sight and `reach` whether Z would dig it; `near` 0 for none. */
  glow(x: number, y: number, near: number, reach: boolean, time: number): void {
    const up = near > 0 && !this.still;
    if (up && !this.dust && isBaked(this.scene, this.fx)) this.dust = playOwn(this.scene, this.fx, x, y, { depth: 4.55 });
    this.dust
      ?.setVisible(up)
      .setActive(up)
      .setPosition(x, y)
      .setAlpha(near * (reach ? 1 : 0.6));
    if (!up || time < this.next || !isBaked(this.scene, this.wink)) return;
    const i = this.count++;
    this.next = time + (reach ? 340 : 900);
    this.winks.play(x + (((i * 37) % 9) - 4) * 4, y + (((i * 23) % 7) - 4) * 3)?.setAlpha(near);
  }
}
