import Phaser from "phaser";
import { dice } from "../fxPad";
import { GameState } from "../gameState";
import { T_ASH, T_LAVA_A, T_LAVA_B, T_PATH, T_ROCK, TILE } from "../levels";
import { addGlow } from "./deepGlow";
import {
  DARK_SHARD,
  FIRE_LEAP,
  GLINT,
  GRIT_HOP,
  LAVA_JET,
  LAVA_SPARKS,
  LAVA_SPIT,
  ROOF_DUST,
  RUNE,
  RUNE_LOOKS,
  STEAM,
  TORCH_SPARKS,
  WALL_CRYSTAL,
} from "./deepSheets";
import { calm, FxPool, type OwnFx, playOwn, soft, warmOwn } from "./fxKit";

// What makes the cave, the volcano and the abyss three different dangers: the
// light on their floors (deepGlow.ts) and what drips, spits and rises there
// (deepSheets.ts). All of it scenery: nothing here is hit, taken or saved,
// and with less motion asked for only the still light is left.

type Level = readonly (readonly number[])[];
type Spot = { x: number; y: number };

// over the floor's own things, under the hero (10) and every tag (11)
const FLOOR_FX_DEPTH = 9.3;
// what is thrown up keeps this far from the hero, so it never hides them or
// reads as something they set off
const CLEAR = 110;

function cellsOf(level: Level, tiles: readonly number[]): Spot[] {
  return level.flatMap((row, y) => row.flatMap((t, x) => (tiles.includes(t) ? [{ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }] : [])));
}

/** One of `spots` on the screen and clear of the hero, or none. */
function onScreen(scene: Phaser.Scene, spots: readonly Spot[], hero?: Spot, inset = 0): Spot | undefined {
  const v = scene.cameras.main.worldView;
  const seen = spots.filter(
    (s) =>
      s.x > v.x + inset &&
      s.x < v.right - inset &&
      s.y > v.y + inset &&
      s.y < v.bottom - inset &&
      (!hero || Math.hypot(s.x - hero.x, s.y - hero.y) > CLEAR),
  );
  return seen[Math.floor(Math.random() * seen.length)];
}

/** `play` every `lo`..`hi` ms for as long as the scene runs. */
function nowAndThen(scene: Phaser.Scene, lo: number, hi: number, play: () => void): void {
  scene.time.delayedCall(Phaser.Math.Between(lo, hi), () => {
    play();
    nowAndThen(scene, lo, hi, play);
  });
}

/** Sprites off the screen neither drawn nor, the loops among them, stepped: looked over four times a second. */
function restOffScreen(scene: Phaser.Scene, loops: readonly Phaser.GameObjects.Sprite[], reach = 130): void {
  const look = (): void => {
    const v = scene.cameras.main.worldView;
    for (const s of loops) {
      const on = s.x > v.x - reach && s.x < v.right + reach && s.y > v.y - reach && s.y < v.bottom + reach;
      s.setVisible(on).setActive(on && !s.anims.isPaused);
    }
  };
  look();
  scene.time.addEvent({ delay: 250, loop: true, callback: look });
}

/** `then` once the sheet is in, baked over the next frames if it is not yet: a loop put up in create bakes it there. */
export function whenIn(scene: Phaser.Scene, fx: OwnFx, then: () => void): void {
  if (scene.textures.exists(fx.key)) {
    then();
    return;
  }
  warmOwn(scene, fx);
  const look = scene.time.addEvent({
    delay: 60,
    loop: true,
    callback: () => {
      if (!scene.textures.exists(fx.key)) return;
      look.remove();
      then();
    },
  });
}

const TREMOR_PX = 2;
/**
 * The ground shudders: the map a cell to and fro under a HUD that stays put,
 * which camera.shake would throw about with it. The shove is given once the
 * camera has settled where it looks, and taken back once that is drawn: before
 * it, the map's edge took it away, where the volcano's camera mostly is. At an
 * edge the map only goes inwards. Nothing with SCREEN SHAKE off or less motion
 * asked for.
 */
function tremor(scene: Phaser.Scene, ms: number): void {
  if (!GameState.screenShake || calm()) return;
  const cam = scene.cameras.main;
  const from = scene.time.now;
  let given = 0;
  const shove = (): void => {
    const t = (scene.time.now - from) / ms;
    if (t >= 1) {
      off();
      return;
    }
    const beat = Math.floor((scene.time.now - from) / 55);
    // still for one beat in three as it dies away
    if (t > 0.5 && beat % 3 === 2) return;
    given = cam.clampX(cam.scrollX + (beat % 2 ? 1 : -1) * TREMOR_PX) - cam.scrollX;
    // both, so what does not scroll stays where it is (GetCalcMatrix)
    cam.scrollX += given;
    cam.matrixCombined.translate(-given, 0);
  };
  const settle = (): void => {
    cam.scrollX -= given;
    given = 0;
  };
  const off = (): void => {
    cam.off(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE, shove);
    scene.events.off(Phaser.Scenes.Events.RENDER, settle);
  };
  cam.on(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE, shove);
  scene.events.on(Phaser.Scenes.Events.RENDER, settle);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
}

/** The scene's event for the volcano's groan (Ambient.ts), so what is heard is seen. */
export const RUMBLE = "deep-rumble";

/**
 * The volcano: the lava's light rolling over the rock, blisters that spit,
 * sparks winding up, a column of lava now and then, steam out of the cracks
 * (`cracks`, their middles); and with the mountain's groan the light swells,
 * the ground shudders and grit hops. `busy`: a panel or a talk is up.
 */
export function addVolcanoFx(
  scene: Phaser.Scene,
  level: Level,
  { hero, cracks, busy }: { hero: Spot; cracks: readonly Spot[]; busy: () => boolean },
): void {
  const glow = addGlow(scene, "volcano", level);
  if (calm()) return;
  whenIn(scene, STEAM, () => {
    const at = { depth: FLOOR_FX_DEPTH };
    restOffScreen(
      scene,
      cracks.map((c, i) => playOwn(scene, STEAM, c.x, c.y, { ...at, phase: i / cracks.length })),
    );
  });
  warmOwn(scene, LAVA_SPIT, LAVA_SPARKS, GRIT_HOP, LAVA_JET);
  const lava = cellsOf(level, [T_LAVA_A, T_LAVA_B]);
  const isLava = (x: number, y: number): boolean => [T_LAVA_A, T_LAVA_B].includes(level[y]?.[x] ?? -1);
  // a column stands on lava with lava on both sides of it, or its rain falls on ash
  const wide = lava.filter((s) => {
    const [x, y] = [Math.floor(s.x / TILE), Math.floor(s.y / TILE)];
    return isLava(x - 1, y) || isLava(x + 1, y);
  });
  const ash = cellsOf(level, [T_ASH]);
  const scatter = (s: Spot, by: number): [number, number] => [s.x + Phaser.Math.Between(-by, by), s.y + Phaser.Math.Between(-by, by)];

  const spits = new FxPool(scene, LAVA_SPIT, 5, { depth: FLOOR_FX_DEPTH });
  const sparks = new FxPool(scene, LAVA_SPARKS, 7, { depth: FLOOR_FX_DEPTH, add: true });
  const hops = new FxPool(scene, GRIT_HOP, 9, { depth: 2.7 });
  const spit = (): void => {
    const s = onScreen(scene, lava);
    if (s) spits.play(...scatter(s, 14));
  };
  nowAndThen(scene, 350, 1100, spit);
  nowAndThen(scene, 220, 520, () => {
    const s = onScreen(scene, lava);
    if (s) sparks.play(...scatter(s, 26));
  });
  const jet = (): void => {
    const s = onScreen(scene, wide, hero, 30);
    if (!s || busy()) return;
    playOwn(scene, LAVA_JET, s.x, s.y + 10, { depth: FLOOR_FX_DEPTH });
    glow.surge(soft() ? 0.15 : 0.35);
  };
  nowAndThen(scene, 5000, 11000, jet);

  // Ambient's groan comes every 10-22s: every second one is felt as well
  let groans = 0;
  const groan = (): void => {
    glow.surge(soft() ? 0.3 : 0.7);
    if (busy() || groans++ % 2) return;
    tremor(scene, 900);
    for (let i = 0; i < 8; i++)
      scene.time.delayedCall(i * 70, () => {
        const s = onScreen(scene, ash);
        if (s) hops.play(...scatter(s, 24));
        if (i % 2) spit();
      });
    scene.time.delayedCall(450, jet);
  };
  scene.events.on(RUMBLE, groan);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(RUMBLE, groan));
}

/**
 * The faces of the wall that look onto open floor: the rock with floor right
 * under it. About `share` of them, the same ones every visit.
 */
function wallFaces(level: Level, share: number): Array<Spot & { n: number }> {
  return cellsOf(level, [T_ROCK]).flatMap((s, n) => {
    const [x, y] = [Math.floor(s.x / TILE), Math.floor(s.y / TILE)];
    return level[y + 1]?.[x] === T_PATH && dice(n, y) < share ? [{ ...s, n }] : [];
  });
}

/** One frame of a sheet that is never played, put up once the sheet is in. */
function picture(scene: Phaser.Scene, fx: OwnFx, frame: number, x: number, y: number, depth: number): Phaser.GameObjects.Sprite {
  const sprite = playOwn(scene, fx, x, y, { depth });
  sprite.anims.pause(sprite.anims.currentAnim?.frames[frame]);
  return sprite.setActive(false);
}

// a crystal's or a rune's place on the wall: over the rock (2..2.2), under the floor's light (2.6)
const WALL_DEPTH = 2.5;

/**
 * The cave: the pools' light wandering over them and up their banks, the
 * torches' (`torches`, where their flames are) breathing on the floor under
 * the way out and spitting sparks, a mist in the south; crystals in the wall
 * that catch the light with the floor's own (`crystals`), and grit coming
 * off the roof.
 */
export function addCaveFx(
  scene: Phaser.Scene,
  level: Level,
  { hero, torches, crystals, busy }: { hero: Spot; torches: readonly Spot[]; crystals: readonly Spot[]; busy: () => boolean },
): void {
  addGlow(scene, "cave", level, { spots: torches.map((t) => ({ x: t.x, y: t.y + 84, k: 0.75, r: 104 })) });
  const walls = wallFaces(level, 0.3).map((s) =>
    picture(scene, WALL_CRYSTAL, s.n % WALL_CRYSTAL.frames, s.x + (dice(s.n, 1) - 0.5) * 20, s.y + 20, WALL_DEPTH),
  );
  restOffScreen(scene, walls);
  if (calm()) return;
  whenIn(scene, TORCH_SPARKS, () =>
    restOffScreen(
      scene,
      torches.map((t, i) => playOwn(scene, TORCH_SPARKS, t.x, t.y, { depth: 9, phase: i / 2 })),
    ),
  );
  warmOwn(scene, GLINT, ROOF_DUST);
  const glints = new FxPool(scene, GLINT, 3, { depth: 4.4 });
  const facets = [...walls, ...crystals];
  nowAndThen(scene, 700, 2100, () => {
    const s = onScreen(scene, facets);
    if (s) glints.play(s.x + Phaser.Math.Between(-5, 5) * 2, s.y - Phaser.Math.Between(3, 8) * 2);
  });
  const dust = new FxPool(scene, ROOF_DUST, 4, { depth: FLOOR_FX_DEPTH });
  const floor = cellsOf(level, [T_PATH]);
  nowAndThen(scene, 2200, 5200, () => {
    const s = busy() ? undefined : onScreen(scene, floor, hero, 40);
    if (!s) return;
    // a thread of it, or two side by side a moment apart
    dust.play(s.x, s.y);
    if (Math.random() < 0.4) scene.time.delayedCall(260, () => dust.play(s.x + 22, s.y + 10));
  });
}

// A floor's colours, light and mist, by the depth its foes come from
// (abyss.ts TIERS, four floors each): the cave's violet, the forest's rot,
// the snow's ice, the volcano's blood; past those what no field has, and
// round again.
const DEPTHS: ReadonlyArray<readonly [hue: number, deep: number]> = [
  [0x9a6cf0, 0x2c1c50],
  [0x86b84e, 0x1e3018],
  [0x74bdf0, 0x1a3350],
  [0xf0553c, 0x42141a],
  [0xe058b8, 0x3a1038],
  [0xd9ac4c, 0x33260e],
];
const FLOORS_A_DEPTH = 4;

// how fast the runes' light runs out from the stair, and how often it does
const PULSE_PX_S = 260;
const PULSE_MS = 4200;
const RUNE_REST = 0.3;

/**
 * The abyss: a mist of the depth's own colour wound in towards the stair
 * down (`down`, still while a guardian seals it), splinters of the dark that
 * let go of the floor, and runes in the walls lit one after another by a
 * pulse running out from the stair. `pillars` are the guardian's stones: on
 * arrival their fires leap up in turn, `light` called as each has.
 */
export function addAbyssFx(
  scene: Phaser.Scene,
  level: Level,
  {
    floor,
    down,
    sealed,
    pillars,
    light,
  }: { floor: number; down: Spot; sealed: boolean; pillars: readonly Spot[]; light: (i: number) => void },
): void {
  const [hue, deep] = DEPTHS[Math.floor((floor - 1) / FLOORS_A_DEPTH) % DEPTHS.length];
  const glow = addGlow(scene, "abyss", level, { spots: [{ x: down.x, y: down.y, k: sealed ? 0.25 : 1, r: 190 }], hue, deep });

  const lit = Phaser.Display.Color.ValueToColor(hue).lighten(16).color;
  const runes = wallFaces(level, 0.6).map((s) => ({
    sprite: picture(scene, RUNE, s.n % RUNE_LOOKS, s.x, s.y + 6, WALL_DEPTH)
      .setTint(lit)
      .setAlpha(RUNE_REST),
    after: (Math.hypot(s.x - down.x, s.y - down.y) / PULSE_PX_S) * 1000,
  }));
  if (calm()) {
    for (const i of pillars.keys()) light(i);
    return;
  }
  const bright = soft() ? 0.5 : 0.95;
  scene.time.addEvent({
    delay: 80,
    loop: true,
    callback: () => {
      const v = scene.cameras.main.worldView;
      for (const { sprite, after } of runes) {
        const seen = sprite.x > v.x - 40 && sprite.x < v.right + 40 && sprite.y > v.y - 40 && sprite.y < v.bottom + 40;
        sprite.setVisible(seen);
        if (!seen) continue;
        const since = (((scene.time.now - after) % PULSE_MS) + PULSE_MS) % PULSE_MS;
        // up at once, and down over a second and a half
        sprite.setAlpha(RUNE_REST + (bright - RUNE_REST) * Math.max(0, 1 - since / 1500) ** 1.4);
      }
    },
  });

  warmOwn(scene, DARK_SHARD, ...(pillars.length ? [FIRE_LEAP] : []));
  const shards = new FxPool(scene, DARK_SHARD, 8, { depth: FLOOR_FX_DEPTH });
  const ground = cellsOf(level, [T_PATH]);
  nowAndThen(scene, 260, 620, () => {
    const s = onScreen(scene, ground);
    if (s) shards.play(s.x + Phaser.Math.Between(-24, 24), s.y + Phaser.Math.Between(-24, 24))?.setTint(hue);
  });

  // from the hero's end of the hall to the guardian's, a pair at a time
  const order = pillars.map((p, i) => ({ ...p, i })).sort((a, b) => a.y - b.y || a.x - b.x);
  const rows = [...new Set(order.map((p) => p.y))];
  for (const p of order)
    scene.time.delayedCall(700 + rows.indexOf(p.y) * 380, () => {
      playOwn(scene, FIRE_LEAP, p.x, p.y, { depth: 9.1 });
      glow.surge(soft() ? 0.1 : 0.25);
      scene.time.delayedCall(420, () => light(p.i));
    });
}
