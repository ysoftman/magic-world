/*! pixelfx (github.com/patch-gg/pixelfx) | MIT License | Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez */
import Phaser from "phaser";
import { clearFrame, composite, createFx, type FxFrame, type FxModule } from "pixelfx";
import * as arcaneOrb from "pixelfx/fx/arcane/arcane-orb";
import * as grenade from "pixelfx/fx/explosions/grenade";
import * as smallExplosion from "pixelfx/fx/explosions/small-explosion";
import * as fireBreath from "pixelfx/fx/fire/fire-breath";
import * as fireRing from "pixelfx/fx/fire/fire-ring";
import * as fireball from "pixelfx/fx/fire/fireball";
import * as healAoe from "pixelfx/fx/holy/heal-aoe";
import * as frostBreath from "pixelfx/fx/ice/frost-breath";
import * as iceLance from "pixelfx/fx/ice/ice-lance";
import * as icicleFall from "pixelfx/fx/ice/icicle-fall";
import * as snowflakeBurst from "pixelfx/fx/ice/snowflake-burst";
import * as critHit from "pixelfx/fx/impacts/crit-hit";
import * as hitSpark from "pixelfx/fx/impacts/hit-spark";
import * as parryClash from "pixelfx/fx/impacts/parry";
import * as shieldBlock from "pixelfx/fx/impacts/shield-block";
import * as zapHit from "pixelfx/fx/lightning/zap-hit";
import * as clawSwipe from "pixelfx/fx/melee/claw-swipe";
import * as hammerSmash from "pixelfx/fx/melee/hammer-smash";
import * as swordSlash from "pixelfx/fx/melee/sword-slash";
import * as thrust from "pixelfx/fx/melee/thrust";
import * as acidSplash from "pixelfx/fx/nature/acid-splash";
import * as rootSnare from "pixelfx/fx/nature/root-snare";
import * as coinSpin from "pixelfx/fx/pickups/coin-spin";
import * as collectBurst from "pixelfx/fx/pickups/collect-burst";
import * as magicMissile from "pixelfx/fx/projectiles/magic-missile";
import * as plasmaShot from "pixelfx/fx/projectiles/plasma-shot";
import * as lifeSteal from "pixelfx/fx/shadow/life-steal";
import * as coinDrop from "pixelfx/fx/spawn/coin-drop";
import * as poof from "pixelfx/fx/spawn/poof";
import { BOSS_SHEETS } from "./bossSheets";
import { PIXEL } from "./config";
import { GameState } from "./gameState";
import { densityOf, finish, hiFrame } from "./hiresPaint";
import { ART_PX, readableCanvas } from "./pixelart";
import { soften } from "./sheetFx";
import { SKILL_SHEETS } from "./skillSheets";
import { TECH_SHEETS } from "./techSheets";

// Camera shake and full-screen flash behind the SCREEN SHAKE / FLASHES
// settings. Call these instead of camera.shake()/camera.flash() so a player
// prone to motion sickness or photosensitive seizures can turn them off.

// With FLASHES off a flash still happens, as a faint wash rather than a
// full-frame white-out: the beat it marks (a crit, an enrage) stays readable,
// and at this alpha and length it is nowhere near a hazardous flash.
export const SOFT_FLASH_ALPHA = 0.2;
export const SOFT_FLASH_MAX_MS = 150;

// The OS-level "reduce motion" setting counts as both switches off, read on
// every call so flipping it mid-game takes effect at once
const reducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** camera.shake(), or nothing at all with SCREEN SHAKE or the OS's reduced motion on. */
export function shake(camera: Phaser.Cameras.Scene2D.Camera, duration: number, intensity: number, force = false): void {
  if (!GameState.screenShake || reducedMotion()) return;
  // `force`: in place of one already running, which Phaser otherwise keeps
  camera.shake(duration, intensity, force);
}

/**
 * camera.flash(), softened to a short faint wash with FLASHES off or the OS's
 * reduced motion on. `strength`: its alpha at full (a hit's 0.5 leaves the
 * damage number readable under it), never over the soft wash's when softened.
 */
export function flash(camera: Phaser.Cameras.Scene2D.Camera, duration: number, red = 255, green = 255, blue = 255, strength = 1): void {
  // Phaser's flash starts from flashEffect.alpha and restores it when done,
  // so it has to be set on every call — a softened flash would otherwise
  // leave every later flash soft too, even after FLASHES is back on
  const full = GameState.flashes && !reducedMotion();
  camera.flashEffect.alpha = full ? strength : Math.min(strength, SOFT_FLASH_ALPHA);
  camera.flash(full ? duration : Math.min(duration, SOFT_FLASH_MAX_MS), red, green, blue);
}

// The mosaic's biggest block. It steps up a whole art pixel (PIXEL) at a time:
// a block size between grid lines would cut the art into slivers.
const MOSAIC_MAX = 32;

/**
 * The fade into a battle, then `done`: the screen breaks into ever bigger
 * blocks as it goes black, so walking into a fight never looks like walking
 * through a door (those keep the plain fade). The whole frame goes, HUD too.
 * With FLASHES off or the OS's reduced motion on, just the plain fade. The
 * filter is never removed: `done` starts the battle, and the shutdown destroys
 * this camera with it.
 */
export function encounterOut(camera: Phaser.Cameras.Scene2D.Camera, ms: number, done: () => void): void {
  if (GameState.flashes && !reducedMotion()) {
    const mosaic = camera.filters.external.addBlocky({ size: PIXEL });
    camera.scene.tweens.addCounter({
      from: PIXEL,
      to: MOSAIC_MAX,
      duration: ms,
      onUpdate: (tw) => {
        const size = Math.round((tw.getValue() ?? PIXEL) / PIXEL) * PIXEL;
        mosaic.size.x = size;
        mosaic.size.y = size;
      },
    });
  }
  camera.fadeOut(ms, 0, 0, 0);
  camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, done);
}

/**
 * Builds the mosaic's shader before the first encounter needs it: its first
 * use stalled a frame for 213ms, most of the 300ms fade. A 1px block changes
 * nothing on screen, and comes off again after the one frame it renders.
 */
export function warmEncounterOut(camera: Phaser.Cameras.Scene2D.Camera): void {
  const warm = camera.filters.external.addBlocky({ size: 1 });
  camera.scene.events.once(Phaser.Scenes.Events.RENDER, () => camera.filters.external.remove(warm));
}

// The battle's effects as pixel-art sprite sheets, drawn here in code on the
// title, a sheet a frame (warmBattleFx), or by a battle that comes first
// (bakeBattleFx): pixelfx effects (PIXEL_SHEETS, below) sampled into frames,
// shown on the battlers' own 4px cell. playFx() steps a
// sheet's frames across a given duration, so an effect fills exactly the time
// the old circle or burst it replaced took, and the battle's pace does not
// change.

// The pixelfx effects (github:patch-gg/pixelfx, MIT, by Patch and Hugo
// Duprez). A pixelfx effect is code drawing into a pixel buffer over time;
// here it is sampled into a sheet's frames at boot. Its pixels are drawn for
// a 24x38 figure, so one is one art cell: shown at ART_PX x the battler's
// scale, 4px, over any foe: a boss or giant is drawn on a bigger grid (48
// cells), not at a bigger scale. A battle sheet is baked at BATTLE_RES texels
// to that cell (hiresPaint.ts), so the shapes the effect draws come out at
// the field's 2px; a sheet elsewhere (the field's, a body's) at one.
export interface PixelSheet {
  /** the effect: `import * as name from "pixelfx/fx/<category>/<name>"` */
  fx: FxModule;
  /** over the effect's own options (its meta.options): palette, seed, knobs */
  opts?: Record<string, unknown>;
  /**
   * the stretch of the effect's own time sampled, in seconds, 0..duration by
   * default: playFx squeezes it into its ms, so a long tail is left off here
   */
  span?: [number, number];
  /** frames sampled evenly across the span; one per 1/meta.fps by default */
  frames?: number;
  /** the point put on the battler's middle, in the effect's pixels from its anchor; 0, 0 by default */
  focus?: [number, number];
  /** drawn facing right: mirrored when the blow goes left, onto the hero */
  directional?: boolean;
  /** the part of the effect's canvas (meta.size) baked, [x0, y0, x1, y1]: a smaller texture, or a stray part left off */
  crop?: [number, number, number, number];
  /** only what goes behind a battler ("back", played under its sprite) or in front ("front"); both by default */
  layer?: "back" | "front";
  /**
   * texels to an effect pixel (hiresPaint.ts): the texture is res x res the
   * size and shown at 1/res the scale, its size, place and frames the same.
   * 1 by default; the battle's tables take BATTLE_RES.
   */
  res?: number;
  /**
   * each frame packed cut to what it draws, shown at its place in the whole
   * frame (sheetBaker): the same sprite, a third to a half the texture for
   * the battle's (theirs by default). Not for a sheet whose frames are
   * cropped by hand on screen (setCrop counts in the frame's own texels).
   */
  trimFrames?: boolean;
  /**
   * its dots, lines and sprite pixels a texel thin (hiresPaint.ts HiOptions,
   * at res 2) and its texture drawn smoothed (LINEAR), so a texel's stair is
   * not a hard 2px one beside a battler drawn a texel a screen pixel. The
   * battle's by default. Its frames stand GAP apart in the texture, or one
   * would show the next one's edge
   */
  smooth?: boolean;
}

// a 32-cell battler's middle to its feet, in art cells: an impact this high
// (its `height`) has its sparks bounce on the ground the battler stands on
const FEET = 16;
// a projectile's sheet: its loop's first 8 frames of 1/30s, one 240ms flight
// at castProjectile's 30ms a frame
const SHOT_SPAN: [number, number] = [0, 8 / 30];
// BOLT's colours as the old sheets had them: indigo edges (0x4338ca,
// 0x6366f1) round a yellow and white core (0xfde047, 0xfef08a). The pixelfx
// lightning blue read as ICE, and an all-yellow one sank into the foe flashed
// BOLT's yellow.
const BOLT_RAMP = ["#120a33", "#2a1b78", "#4338ca", "#6366f1", "#a5b4fc", "#fde047", "#fef08a", "#ffffff"];
// NOVA's magenta to pale pink, from the old sheets' 0xc026d3, 0xf0abfc, 0xfae8ff
const NOVA_RAMP = ["#1a0420", "#3b0a45", "#701a75", "#a21caf", "#c026d3", "#f0abfc", "#fae8ff", "#ffffff"];

// A restore from the bag (BattleScene ringOn): a seed of light sinks at the
// hero's feet and a ring rolls out, plus signs sprouting and floating up
// (holy/heal-aoe), as the bag in the field shows it (ui/InventoryUI.ts HEALS,
// its ramps): HP green, MP blue, gold for both. Its anchor is the floor
// (played at GROUND_Y). Reach 20 of 104 keeps the ring to 57 cells, x
// 206..434 round the hero at 320, clear of the companion (180). Cropped to
// the ring and its plus signs: the seed's beam above 52 cells (y 248, it ran
// up to the hero's window at y 144) is left off. From 0.45s, its glow at half:
// the seed's flash before that, at full, lit a pale box the crop cut square
// over the town's bright field. 16 frames of its 0.45-2.2s, a row of 1088x66.
const restore = (palette: string[]): PixelSheet => ({
  fx: healAoe,
  opts: { palette, reach: 20, light: 0.5 },
  span: [0.45, 2.2],
  frames: 16,
  crop: [94, 52, 162, 118],
});

const PIXEL_SHEETS: Record<string, PixelSheet> = {
  // a blow landing: a lopsided cross flare round a white core, then a cone of
  // sparks that falls and bounces
  "fx-hit": { fx: hitSpark, opts: { height: FEET }, span: [0, 0.45], focus: [0, -FEET], directional: true },
  // a PARRY (BattleScene enemyBlow, bossStrike): two edges flash in an X, a
  // white four-point star rings out, a ring breaks into arcs and gold sparks
  // spray up and rain down, in place of the hurt's sparks: a parried blow
  // read as a hit (critic, 2026-11-27). Its clash 16 cells over its floor at
  // the anchor, as fx-hit's; the sparks' rain after 0.6s left off.
  "fx-parry": { fx: parryClash, opts: { height: FEET }, span: [0, 0.6], focus: [0, -FEET] },
  // a crit: a jagged white starburst, a ring breaking into arcs, a flare,
  // shards to the floor (they lie there past 0.6s, left off). The ring grows
  // to 40 cells (160px).
  "fx-crit": { fx: critHit, opts: { height: FEET }, span: [0, 0.6], focus: [0, -FEET], directional: true },
  // FIGHT: a crescent whipped over the foe, white cooling to blue, sparks off
  // its tip. Radius 30 of 42 fits it to a 32-cell foe, and its arc's centre
  // (6, -26) sits 12 cells left of and 6 under the foe's middle, so the
  // crescent cuts across the body, not round it. From 1/30s, when it shows.
  "fx-slash": { fx: swordSlash, opts: { radius: 30 }, span: [1 / 30, 0.5], focus: [18, -32], directional: true },
  // FIRE's shot: a white-hot head in a corona of flame, a torn tail of flame
  // puffs cooling to smoke. Speed 60 keeps the tail to 44 cells: the default's
  // 92 ran back past the hero at launch.
  "fx-fireball": { fx: fireball, opts: { speed: 60 }, span: SHOT_SPAN, crop: [52, 4, 132, 52] },
  // FIRE's burst: a white flash, a fireball in a shock ring, breaking into
  // burning puffs and smoke; the smoke column and the debris landing after
  // 0.4s are left off. Its ground 12 cells under the foe's middle: the ball
  // covers the body and the debris band keeps to the feet.
  "fx-fire": {
    fx: smallExplosion,
    opts: { size: 0.6 },
    span: [0, 0.4],
    frames: 10,
    focus: [0, -12],
    crop: [98, 122, 206, 224],
  },
  // ICE's shot: a faceted spear, a pulse down its core, rings of cold air
  // shearing off its tip. Length 28 of 40, a little over a foe's width.
  "fx-iceshard": { fx: iceLance, opts: { length: 28 }, span: SHOT_SPAN, crop: [40, 16, 156, 48] },
  // ICE's burst: frost gathers and flashes white in a ring, then six-armed
  // flakes spin out (from just before the flash; their drift down after
  // 0.85s left off). The flakes' middle, 52 cells over its ground, on the foe's.
  "fx-ice": { fx: snowflakeBurst, span: [0.15, 0.85], frames: 10, focus: [-2, -52], crop: [28, 8, 116, 112] },
  // BOLT's shot: a white-hot blob, a corona crackling over it, its tail
  // necking into droplets that tear off
  "fx-spark": { fx: plasmaShot, opts: { palette: BOLT_RAMP }, span: SHOT_SPAN, crop: [30, 6, 130, 56] },
  // BOLT's burst: an arc snaps in from the caster's side onto the foe's
  // middle, which overloads into a knot of crackle and a fern of burn marks
  "fx-bolt": {
    fx: zapHit,
    opts: { palette: BOLT_RAMP },
    span: [0.03, 0.47],
    frames: 10,
    directional: true,
    crop: [2, 18, 118, 94],
  },
  // NOVA's shot: an orb of smoky glass, a swirl round a white heart, two
  // tilted rings round it. Its middle hangs 51 cells over its ground, which
  // is cropped off with the light pooled there: under a shot in flight that
  // lit line rode along the menu row.
  "fx-orb": { fx: arcaneOrb, opts: { palette: NOVA_RAMP }, span: SHOT_SPAN, focus: [0, -51], crop: [32, 22, 106, 78] },
  // NOVA's blasts: a magic missile's landing, a star flare, a white disc, a
  // ring rushing out, sparkles (the missile's flight before 0.83s and the
  // fading sparkles after 1.45s left off; its ribbon's last cells show for a
  // frame or two). It lands at (reach 112, height 26) from its anchor.
  "fx-nova": {
    fx: magicMissile,
    opts: { palette: NOVA_RAMP },
    span: [0.83, 1.45],
    frames: 10,
    focus: [112, -26],
    crop: [86, 36, 172, 110],
  },
  // a foe going down (victory, arenaVictory): a white pop, a ring of smoke
  // balls, little stars, the cloud lifting away. Its anchor is the floor, so
  // BattleScene plays it on the ground under the foe (GROUND_Y), a flier's
  // too.
  "fx-poof": { fx: poof, span: [0, 1.2], frames: 18 },
  // the foe's gold, with fx-poof: coins spin out of a small puff (lost in the
  // poof's cloud), bounce along the ground, twinkle and wink out. Cropped to
  // what it draws (13, 16, 146, 87) grown just enough that every pixel bakes
  // as before: 146 wide fits 14 frames a row, 2044x234 for 1920x352. After a
  // death of the foe's own (statusFx.ts, from its break-up) the puff shows:
  // pale mist, which reads as frost, steam or light, where the lilac-grey
  // default read as a lump of rock among the ice shards.
  "fx-coins": {
    fx: coinDrop,
    opts: { smoke: ["#9aa6c4", "#c4cee6", "#e6edf8", "#ffffff"] },
    span: [0, 2.8],
    frames: 42,
    crop: [7, 10, 153, 88],
  },
  // a level up, and a TREASURE MAP found: a gold flash and cross, a ring
  // snapping out, twinkles thrown wide; its burst, 30 over its anchor, on the
  // hero's middle. Gold is ui/level-up's ramp.
  "fx-levelup": {
    fx: collectBurst,
    opts: { palette: ["#2a1405", "#5c3008", "#9a5a0e", "#d48e18", "#f5b92c", "#ffde5e", "#fff4bc", "#ffffff"] },
    span: [0, 1.1],
    frames: 17,
    focus: [0, -30],
  },
  // a BOMB going off where it landed (BattleScene lobBomb): a white flash
  // and dome, shrapnel streaks flying wide, sparks that fall and bounce, a
  // small fireball cooling to smoke, a scorch; only its blast (from its BLOW,
  // 1.62s: the lob, bounce and fizzing roll before it are the hero's toss
  // here) to 2.7s, the smoke thinning after left off. The blast is 40 cells
  // right of its anchor, the floor: on the foe's x at GROUND_Y. Cropped 90
  // cells either side and 58 up (y 224: the streaks ran up to y 36, through
  // the foe's window) and 8 under the floor.
  "fx-bomb": { fx: grenade, span: [1.63, 2.7], frames: 15, focus: [40, 0], crop: [110, 112, 290, 178] },
  "fx-restore-hp": restore(["#052e16", "#14532d", "#166534", "#15803d", "#22c55e", "#4ade80", "#bbf7d0", "#ffffff"]),
  "fx-restore-mp": restore(["#0c1a3d", "#172554", "#1e3a8a", "#1d4ed8", "#3b82f6", "#60a5fa", "#bfdbfe", "#ffffff"]),
  "fx-restore-all": restore(["#2a1405", "#5c3008", "#9a5a0e", "#d48e18", "#f5b92c", "#ffde5e", "#fff4bc", "#ffffff"]),
  // a blow caught by DEFEND or BULWARK (BattleScene guardHit): a half-dome
  // springs up on the hero's side toward the foe, its lattice flashing where
  // the blow lands (a white dome and star for its first frame, 64ms), sparks
  // glancing off, then it blinks out cell by cell; the last motes after 0.9s
  // left off. Its anchor is the floor (played at GROUND_Y) and it faces right,
  // at the foe, as drawn: not directional. Steel, DEFEND's label colour, as
  // WARD's blue already means WARD. Cropped to what it draws (21, 26, 127,
  // 103) grown by EDGE_FADE, so every pixel bakes as before.
  "fx-block": {
    fx: shieldBlock,
    opts: { palette: ["#11151f", "#1e2533", "#334155", "#475569", "#94a3b8", "#cbd5e1", "#e2e8f0", "#ffffff"] },
    span: [0, 0.9],
    frames: 14,
    crop: [13, 18, 136, 104],
  },
  // a boss's strike (BattleScene breathOn, BOSS_TELLS): the breath leaves the
  // foe's mouth and streams left over the hero, as drawn mirrored
  // (directional). The sheet's anchor is the mouth and `focus` puts it on the
  // foe's art, off its middle (the mouth at cell (24 + fx, 24 - fy) of 48):
  // the FLAME DRAKE's open jaws, side-on, low at its left at (4, 32), y 396;
  // the GLACIER GOLEM's, under the dark mask its eyes glow in (its sheet's
  // idle draws no mouth), 40px left of its picture's middle and 4 over, y
  // 342 (its grid's mouth was 24 and 24, which on the sheet's golem is the
  // crystals on its brow). The streams are loops, so BattleScene fades them
  // in and out, and tilts the frost down toward the hero (BREATHS); the
  // drake's mouth is level with the hero's middle (y 400), so its fire is not
  // tilted. The crops keep each cone under y 224 (the stat windows end at
  // 200) and over y 488 (the menu rows) all along it, and soften dithers the
  // cut edges so flames thin out instead of ending on a line. Speed 400 (320
  // by default) stretches the fire to about 125 cells (500px), from the mouth
  // to the hero's side across the 560px between them. 18 frames of the
  // loop's first 1.2s, 15fps.
  "fx-breath-fire": {
    fx: soften(fireBreath),
    opts: { speed: 400 },
    span: [0, 1.2],
    frames: 18,
    focus: [-20, -8],
    directional: true,
    // 40 over the mouth (y 236) and 22 under it (y 484), as the spit's
    crop: [0, 32, 160, 94],
  },
  // FLAME SPIT (SALAMANDER), a thinner, shorter jet of the same fire: speed
  // 340 and spread 0.17 keep it to about 110 cells (440px) from its jaws, at
  // the tip of its sheet's snout as it stands at rest: 48px left of its
  // picture's middle and level with it, y 406 (its grid's open jaws were 52
  // and 4 over). Its hero is level with the mouth, so it is not tilted: 19
  // under the mouth is y 482.
  "fx-spit-fire": {
    fx: soften(fireBreath),
    opts: { speed: 340, spread: 0.17 },
    span: [0, 1.2],
    frames: 18,
    focus: [-12, 0],
    directional: true,
    crop: [0, 32, 160, 91],
  },
  // GLACIER GOLEM's FROST BREATH: a cone of icy wind, frost puffs and
  // crystals; it sags as it slows, so it is cropped 28 under the mouth and 24
  // over (the mouth at about y 342: y 246 and, the 0.06 tilt adding 32px at
  // the far end, y 486). It reaches 150 cells of its 184; cut at 135 cells
  // (540px) it ends at the hero.
  "fx-breath-frost": {
    fx: soften(frostBreath),
    span: [0, 1.2],
    frames: 18,
    focus: [-10, 1],
    directional: true,
    crop: [0, 26, 147, 78],
  },
};

// The companion skills' own sheets (companionSkills.ts, BattleScene
// skillFxOn), in place of the plain strike's fx-hit and tint. Only one
// companion fights a battle, so these are not baked on the title: the battle
// warms its companion's (warmFx) over its opening, and the first use bakes
// what is still missing (playFx). Each sits on the foe's feet (its anchor's
// floor on them) or, for what lands on the floor, on the ground under it
// (GROUND_Y, a flier's too). Their tops are cut 46 cells over a flier's feet
// (y 208) and 58 over the ground (y 224), under the foe's window, their floors
// 8 under (y 488, as fx-bomb's).
const PSN_SHEET_RAMP = ["#1a0533", "#3b0764", "#7e22ce", "#a855f7", "#c084fc", "#e9d5ff", "#ffffff"];
// a sheet baked twice, its back and its front, for a battler to stand in
const BLAZE: PixelSheet = { fx: fireRing, opts: { reach: 30 }, span: [0.28, 2.2], frames: 20, crop: [40, 34, 184, 100] };
const WEB: PixelSheet = {
  fx: rootSnare,
  opts: {
    palette: ["#1c1c24", "#2e2e3a", "#4a4a5a", "#6e6e80", "#9a9aac", "#c4c4d2", "#e4e4ee", "#ffffff"],
    glow: ["#3a3a4a", "#8a8aa0", "#d0d0e0", "#ffffff"],
  },
  span: [0, 1.6],
  frames: 20,
  crop: [21, 32, 107, 86],
};
const COMPANION_SHEETS: Record<string, PixelSheet> = {
  // DOUBLE BITE (WOLF), on each bite: three claw marks rake down, white-hot
  // cooling to crimson (no orange or yellow, which are the fire skills'),
  // close up and leave a dotted scar, flecks dropping to the floor. The
  // marks' middle, 36 cells right of its anchor and 19 up, on the foe's x.
  "fx-claw": {
    fx: clawSwipe,
    opts: {
      palette: ["#1a0610", "#3d0a18", "#6e1022", "#a8182c", "#d83a44", "#f08088", "#ffd8dc", "#ffffff"],
      sparks: ["#ffd8dc", "#f08088", "#d83a44", "#8e1a28"],
    },
    span: [0.03, 0.6],
    frames: 9,
    focus: [36, 0],
    directional: true,
    crop: [22, 38, 112, 92],
  },
  // BLOOD SIP (BAT): the foe is struck, a ring snaps out, blood drops fall
  // to the floor and red orbs burst out of it, hang, then whip off as comet
  // streaks toward the hero. Its target 104 cells from its caster (416px):
  // the hero and the foe stand 640px apart, so only the foe's end of it is
  // baked, 80 cells either way (the streaks leave it at x 640), the caster's
  // crimson flush left off. Its target 24 cells over the floor, on the
  // foe's x on the ground.
  "fx-sip": { fx: lifeSteal, span: [0, 0.85], frames: 13, focus: [104, 0], crop: [60, 34, 184, 100] },
  // SMASH (TROLL KING): a hammer of force drops over the foe in a wedge of
  // motion, a white slam with rays, a dome of force, a dent with cracks,
  // rocks thrown up that bounce and settle in dust. The slam 21 cells right
  // of its anchor, on the ground under the foe; from just before the slam
  // (0.12s of its 0.15s, the head coming down, so it lands some 30ms after
  // the blow's number), the dust thinning after 1s left off.
  "fx-smash": { fx: hammerSmash, span: [0.12, 1], frames: 12, focus: [21, 0], crop: [21, 34, 179, 100] },
  // AVALANCHE (YETI), three of them: an icicle drops, stabs the floor under
  // the foe and bursts into skidding shards, splinters and rolling frost.
  // From its fall (0.88s, landing at 0.95s), its frosted root up top (75
  // cells up) cut off, so it falls out of the sky; the last frost melting
  // after 1.6s left off.
  "fx-icicle": { fx: icicleFall, span: [0.88, 1.6], frames: 11, crop: [0, 42, 152, 108] },
  // BLAZE (SALAMANDER), which sets the foe burning: a flash at its feet,
  // then flames race out along the floor in a ring round it (reach 30, 120px
  // out), flare and burn down. Its back half (fx-blaze-back) goes under the
  // foe, so it stands in the ring; the last embers after 2.2s left off.
  "fx-blaze-back": { ...BLAZE, layer: "back" },
  "fx-blaze": { ...BLAZE, layer: "front" },
  // VENOM STING (WASP): a bundle of streaks shoots out to a point, a long
  // four-point star flares at its tip with a pierce ring, sparks and speed
  // lines, in PSN's purple. Reach 40 of 66 (160px) starts it by the wasp at
  // the end of its dash; its tip 20 cells over the foe's feet.
  "fx-sting": {
    fx: thrust,
    opts: { reach: 40, palette: PSN_SHEET_RAMP, sparks: ["#f5d0fe", "#e9d5ff", "#c084fc", "#7e22ce"] },
    span: [0, 0.45],
    frames: 7,
    focus: [49, 0],
    crop: [14, 16, 154, 70],
  },
  // MELT (MAGMA SLIME), which goes through DEF: a molten gob bursts into a
  // crown on the ground under the foe and spatters, eats a glowing pit into
  // the floor and boils down into it, steam curling off. The lava's colours
  // (art/tiles.ts LAVA_PALETTE, as ui/propFx.ts LAVA_BUBBLES); from its drop
  // landing (0.25s), the pit still smoking after 1.5s left off.
  "fx-melt": {
    fx: acidSplash,
    opts: { palette: ["#2a0c06", "#4a1408", "#7c2d12", "#9a3412", "#c2410c", "#ea580c", "#fdba74", "#fff1c2"] },
    span: [0.25, 1.5],
    frames: 15,
    crop: [28, 42, 157, 108],
  },
  // WEB SNARE (SPIDER), which holds the foe a turn: strands burst up and
  // spiral round its legs (round the stand-in's: on a foe they wrap the
  // lower body), cinch tight with a snap and hold. A root snare in silk
  // greys, its glints white; to 1.6s, before it cracks (1.75s). Its back
  // half (fx-web-back) goes under the foe.
  "fx-web-back": { ...WEB, layer: "back" },
  "fx-web": { ...WEB, layer: "front" },
  // PILFER (GOBLIN): a gold coin turning on its edge, a flash sweeping its
  // face, glinting (a loop, BattleScene arcs it from the foe to the goblin);
  // its shadow on the floor left off. Its middle 19 cells over its anchor.
  "fx-coin": { fx: coinSpin, span: [0, 1.6], frames: 24, focus: [0, -19], crop: [6, 3, 50, 44] },
};

// Texels to an effect pixel in the battle's sheets: a 4px cell is two texels
// of 2px, the field's own art cell (hiresPaint.ts). Four times the texels at
// that, so their frames are trimmed (PixelSheet.trimFrames): a Lv30 hero's moves
// took 83MB of texture untrimmed. What a texel still shows beside a battler of
// 1px ones is `smooth`'s to take off, at no texture more: at 4 texels the
// battle's sheets are four times the size and take two to three times as long
// to bake, and leave the dots and lines, whole cells, the 4px they were. A
// sheet's own `res`, `trimFrames` and `smooth` win.
const BATTLE_RES = 2;
const battleRes = (table: Record<string, PixelSheet>): Record<string, PixelSheet> =>
  Object.fromEntries(Object.entries(table).map(([key, sheet]) => [key, { res: BATTLE_RES, trimFrames: true, smooth: true, ...sheet }]));
// the title's, at the battle's density
const BATTLE_SHEETS = battleRes(PIXEL_SHEETS);

// every sheet by key, for playing one
const SHEETS: Record<string, PixelSheet> = battleRes({
  ...PIXEL_SHEETS,
  ...COMPANION_SHEETS,
  ...SKILL_SHEETS,
  ...TECH_SHEETS,
  ...BOSS_SHEETS,
});

// a sheet's frames, the texture point put on (x, y) as a fraction of a frame,
// and whether it turns to face the blow
interface SheetInfo {
  frames: number;
  origin: [number, number];
  directional: boolean;
}

const cropOf = (sheet: PixelSheet): [number, number, number, number] => sheet.crop ?? [0, 0, ...sheet.fx.meta.size];

export function spanOf(sheet: PixelSheet): { from: number; to: number; frames: number } {
  const [from, to] = sheet.span ?? [0, sheet.fx.meta.duration];
  return { from, to, frames: sheet.frames ?? Math.max(1, Math.round((to - from) * sheet.fx.meta.fps)) };
}

const infoOf = (key: string): SheetInfo => sheetInfo(SHEETS[key]);

/** A baked sheet's frame count, the point its origin puts on (x, y), and whether it turns. */
export function sheetInfo(pixel: PixelSheet): SheetInfo {
  const [x0, y0, x1, y1] = cropOf(pixel);
  const [ax, ay] = pixel.fx.meta.origin;
  const [fx, fy] = pixel.focus ?? [0, 0];
  return {
    frames: spanOf(pixel).frames,
    origin: [(ax + fx - x0) / (x1 - x0), (ay + fy - y0) / (y1 - y0)],
    directional: !!pixel.directional,
  };
}

// the widest texture a sheet may be: some mobile GPUs go no further (AGENTS.md)
const MAX_TEXTURE_W = 2048;
// glow fades out over a frame's last pixels (effect pixels: res x the
// texels), so a halo the frame cuts off does not end in a straight edge (as
// pixelfx's own sheet export does)
const EDGE_FADE = 8;

function fadeEdges(frame: FxFrame): void {
  const { w, h, light } = frame;
  const edge = EDGE_FADE * densityOf(frame);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const e = Math.min(x, y, w - 1 - x, h - 1 - y);
      if (e >= edge || !(light[i] & 0xffffff)) continue;
      const u = (e + 0.5) / edge;
      const k = u * u * (3 - 2 * u);
      const l = light[i];
      light[i] =
        (l & 0xff000000) |
        Math.round((l & 255) * k) |
        (Math.round(((l >>> 8) & 255) * k) << 8) |
        (Math.round(((l >>> 16) & 255) * k) << 16);
    }
}

// A frame cut to what it draws (PixelSheet.trimFrames): its box's top-left in the
// frame, and the box's pixels.
interface Cut {
  x: number;
  y: number;
  img: ImageData;
}

// the box round every pixel of `img` with any alpha in it (a clear 1x1 for
// an empty frame)
function cutOf(img: ImageData): Cut {
  const { width: w, height: h } = img;
  const px = new Uint32Array(img.data.buffer);
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0, i = y * w; x < w; x++, i++)
      if (px[i] >>> 24) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = y;
      }
  if (x1 < 0) return { x: 0, y: 0, img: new ImageData(1, 1) };
  const cut = new ImageData(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) cut.data.set(img.data.subarray((y * w + x0) * 4, (y * w + x1 + 1) * 4), (y - y0) * cut.width * 4);
  return { x: x0, y: y0, img: cut };
}

// a clear texel between packed frames, so one shown turned or scaled (a shot
// aimed at the foe, a black hole swelling) never picks up its neighbour's edge
const GAP = 1;

// The cuts on shelves, tallest first, in the narrowest width (by 8s, up to
// MAX_TEXTURE_W) that makes the least texture: its size and each cut's place.
function packCuts(cuts: Cut[]): { w: number; h: number; at: [number, number][] } {
  const order = cuts.map((_, i) => i).sort((a, b) => cuts[b].img.height - cuts[a].img.height);
  const widest = Math.max(...cuts.map((c) => c.img.width));
  let best = { w: 0, h: 0, at: [] as [number, number][] };
  for (let W = widest; W <= MAX_TEXTURE_W; W = W === MAX_TEXTURE_W ? W + 1 : Math.min(MAX_TEXTURE_W, W + 8)) {
    const at: [number, number][] = [];
    let [x, y, shelf] = [0, 0, 0];
    for (const i of order) {
      const { width, height } = cuts[i].img;
      if (x > 0 && x + width > W) [x, y, shelf] = [0, y + shelf + GAP, 0];
      at[i] = [x, y];
      x += width + GAP;
      shelf = Math.max(shelf, height);
    }
    const H = y + shelf;
    const fits = H <= MAX_TEXTURE_W;
    if (!best.w || (fits && (best.h > MAX_TEXTURE_W || W * H < best.w * best.h))) best = { w: W, h: H, at };
  }
  return best;
}

// The frames sit in a grid no wider than MAX_TEXTURE_W, each the effect's own
// canvas (meta.size, or its crop) with its anchor at meta.origin; light (glow) becomes
// colour with alpha, which reads as a glow over the dark battle backdrops.
// A sheet that `trimFrames` packs each frame cut to what it draws instead (Phaser
// shows a trimmed frame at its place in the whole one: same origin, same
// sprite size). `step` draws the sheet's next frames for about `ms` (always
// at least one) and says whether it is done. The canvas is drawn apart and
// only added under `key` with its last frame in, so textures.exists() never
// finds a part-baked sheet, and one given up on (`drop`) leaves nothing behind.
function sheetBaker(scene: Phaser.Scene, key: string, sheet: PixelSheet): { step: (ms: number) => boolean; drop: () => void } {
  const [x0, y0, x1, y1] = cropOf(sheet);
  const res = sheet.res ?? 1;
  const [w, h] = [(x1 - x0) * res, (y1 - y0) * res];
  const [ax, ay] = sheet.fx.meta.origin;
  const { from, to, frames } = spanOf(sheet);
  // whole frames drawn smoothed stand apart, as the cut ones do (packCuts)
  const gap = sheet.smooth ? GAP : 0;
  const cols = Math.min(frames, Math.max(1, Math.floor((MAX_TEXTURE_W + gap) / (w + gap))));
  const rows = Math.ceil(frames / cols);
  const at = (f: number): [number, number] => [(f % cols) * (w + gap), Math.floor(f / cols) * (h + gap)];
  // A read-frequently canvas of its own (readableCanvas, pixelart.ts), not one
  // from Phaser's CanvasPool, which opens it willReadFrequently: false first
  // and so makes a GPU canvas. Put in as a texture (addCanvas), one of those
  // waited on the GPU for however much work was queued there: a 2040x132 sheet
  // took 24-48ms against 1.3-1.6ms, and once the art was off the GPU too
  // (makeTexture) a Lv30 battle's 41 sheets took 232-335ms instead of
  // 140-197ms (headless Chrome; now 24ms). The texture drawn is the same.
  // A trimmed sheet's is made once its frames are cut and packed.
  let canvas = sheet.trimFrames ? undefined : readableCanvas(cols * (w + gap) - gap, rows * (h + gap) - gap);
  const cuts: Cut[] = [];
  // a canvas given up on: its pixels let go now rather than at a collection
  const release = (): void => {
    cuts.length = 0;
    if (!canvas) return;
    canvas.width = 0;
    canvas.height = 0;
  };
  // setFilter in place of refresh(): it uploads the canvas as that does, which
  // puts the game's own filter (pixelArt's NEAREST) back each time
  const upload = (tex: Phaser.Textures.CanvasTexture): void => {
    if (sheet.smooth) tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    else tex.refresh();
  };
  const fx = createFx(sheet.fx, sheet.opts);
  const frame = hiFrame(w, h, (x0 - ax) * res, (y0 - ay) * res, res, { thin: sheet.smooth });
  const img = new ImageData(w, h);
  if (from > 0) fx.update(from);
  let f = 0;
  // how long the last frame took to draw: the next is not started unless it
  // fits in what is left of `ms`, so a step is not stretched by a whole frame
  // past it (a hi-res frame of the battle's dearest sheets takes 5-9ms)
  let last = 0;
  const step = (ms: number): boolean => {
    const end = performance.now() + ms;
    let drew = false;
    while (f < frames && (!drew || performance.now() + last < end)) {
      const t = performance.now();
      if (f > 0) fx.update((to - from) / frames);
      clearFrame(frame);
      fx.draw(frame, sheet.layer);
      finish(frame);
      fadeEdges(frame);
      composite(frame, img.data, null);
      if (sheet.trimFrames) cuts.push(cutOf(img));
      else canvas?.getContext("2d")?.putImageData(img, ...at(f));
      f++;
      drew = true;
      last = performance.now() - t;
    }
    // a trimmed sheet's packing and upload in a step of their own
    if (f < frames || (drew && sheet.trimFrames && ms !== Number.POSITIVE_INFINITY)) return false;
    // baked whole meanwhile by a scene that could not wait: keep that one
    if (scene.textures.exists(key)) {
      release();
      return true;
    }
    if (!sheet.trimFrames) {
      const tex = canvas && scene.textures.addCanvas(key, canvas);
      for (let i = 0; i < frames; i++) tex?.add(i, 0, ...at(i), w, h);
      if (tex) upload(tex);
      return true;
    }
    const pack = packCuts(cuts);
    canvas = readableCanvas(pack.w, pack.h);
    const ctx = canvas.getContext("2d");
    for (const [i, c] of cuts.entries()) ctx?.putImageData(c.img, ...pack.at[i]);
    const tex = scene.textures.addCanvas(key, canvas);
    for (const [i, c] of cuts.entries())
      tex?.add(i, 0, ...pack.at[i], c.img.width, c.img.height)?.setTrim(w, h, c.x, c.y, c.img.width, c.img.height);
    if (tex) upload(tex);
    cuts.length = 0;
    return true;
  };
  return { step, drop: release };
}

/** Bakes the sheet into its own texture here and now, frames numbered 0..n-1. */
export function bakePixelSheet(scene: Phaser.Scene, key: string, sheet: PixelSheet): void {
  if (!scene.textures.exists(key)) sheetBaker(scene, key, sheet).step(Number.POSITIVE_INFINITY);
}

/**
 * The title's sheets it did not get to (a Continue pressed before its warm
 * was through), baked over the battle's first frames (warmSheets) in the
 * title's order, the blows first; one wanted before its turn comes is baked
 * as it is played (fxSprite). All at once in the battle's create they held
 * its first frame for 100-140ms at a texel to a cell, and would for some
 * 1.2s at the battle's density (hiresPaint.ts).
 */
export function bakeBattleFx(scene: Phaser.Scene): void {
  warmSheets(scene, BATTLE_SHEETS);
}

// How much of a frame warmSheets spends baking. A sheet a frame held the
// title's frame for up to 76ms (a butterfly, Critters.ts; headless): its
// frames are split over several now.
const BAKE_BUDGET_MS = 8;

interface Baker {
  /** goes on for about `ms`, a piece at least; true once it is all in */
  step: (ms: number) => boolean;
  /** given up on */
  drop: () => void;
}
interface Waiting {
  /** the texture it bakes, looked for before it starts; none for a work's (warmWork) */
  key?: string;
  baker: () => Baker;
  done?: () => void;
}
// a scene's one queue, so two callers share its budget instead of each taking one
const queues = new WeakMap<Phaser.Scene, Waiting[]>();

/**
 * Bakes `sheets` not yet in, in order after anything `scene` has queued
 * already, BAKE_BUDGET_MS of each of its frames (POST_UPDATE) at a time: a
 * cheap sheet in a frame, a costly one across several, and never two finished
 * in one. A sheet's texture going in (addCanvas, refresh, its GL upload) comes
 * on top of the budget: ten field and panel sheets queued in the town's create
 * finished several to a frame and held it to 32-49ms (headless). `done` hears
 * each key once its texture is in, at once for one that is in already. Should
 * the scene shut down first, the rest, the sheet under way too, are left to
 * whoever needs them next, and `done` hears nothing more: finishing that sheet
 * on the spot put up to 70ms (a butterfly, headless) on the frame a Continue
 * pressed on the title opened the town in, already its longest.
 */
export function warmSheets(scene: Phaser.Scene, sheets: Record<string, PixelSheet>, done?: (key: string) => void): void {
  const fresh: Waiting[] = [];
  for (const [key, sheet] of Object.entries(sheets)) {
    if (scene.textures.exists(key)) done?.(key);
    else fresh.push({ key, baker: () => sheetBaker(scene, key, sheet), done: () => done?.(key) });
  }
  enqueue(scene, fresh);
}

/**
 * Does `work` in the same queue as `scene`'s sheets (warmSheets), as many of
 * its pieces a frame as fit in the budget, and `done` once it is through:
 * the battle's cuts bent out of its fighters' pictures (sheets.ts bakeCuts),
 * a piece one of them, 1-3ms. `next`: before all that waits there. Left where
 * it is should the scene shut down.
 */
export function warmWork(scene: Phaser.Scene, work: Iterator<void>, done: () => void, next = false): void {
  const step = (ms: number): boolean => {
    const end = performance.now() + ms;
    do {
      if (work.next().done) return true;
    } while (performance.now() < end);
    return false;
  };
  enqueue(scene, [{ baker: () => ({ step, drop: () => {} }), done }], next);
}

function enqueue(scene: Phaser.Scene, fresh: Waiting[], next = false): void {
  const queued = queues.get(scene);
  if (queued) {
    if (next) queued.unshift(...fresh);
    else queued.push(...fresh);
    return;
  }
  if (!fresh.length) return;
  const waiting = fresh;
  queues.set(scene, waiting);
  let baking: { item: Waiting; baker: Baker } | undefined;
  const step = (): void => {
    const end = performance.now() + BAKE_BUDGET_MS;
    while (!baking) {
      const item = waiting.shift();
      if (!item) {
        stop();
        return;
      }
      if (item.key && scene.textures.exists(item.key)) item.done?.();
      else baking = { item, baker: item.baker() };
    }
    if (!baking.baker.step(end - performance.now())) return;
    baking.item.done?.();
    // the next one starts next frame, its texture too
    baking = undefined;
  };
  const leave = (): void => {
    baking?.baker.drop();
    stop();
  };
  const stop = (): void => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, step);
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, leave);
    queues.delete(scene);
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, step);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, leave);
}

/**
 * Bakes the sheets ahead of the first battle while `scene` runs (the title,
 * which every game passes through): all at once as that battle started, they
 * held its first frame for some 100-140ms. Textures are the game's, so they
 * outlast the scene; any it leaves unbaked, the battle bakes (bakeBattleFx).
 * `after`'s sheets (the field critters, ui/Critters.ts) come next in the same
 * queue (warmSheets).
 */
export function warmBattleFx(scene: Phaser.Scene, after: Record<string, PixelSheet> = {}): void {
  warmSheets(scene, { ...BATTLE_SHEETS, ...after });
}

/** Bakes the sheets `keys` a battle warms for itself (a companion's, the moves', a boss's) over the next frames of `scene` (warmSheets). */
export function warmFx(scene: Phaser.Scene, keys: string[]): void {
  warmSheets(scene, Object.fromEntries(keys.map((key) => [key, SHEETS[key]])));
}

// the scale battlers are shown at, a boss's and a giant's too
const BATTLER_SCALE = 2;

// A sheet's texture for a battler shown at `scale`, and its res: the sheet's
// own when a texel comes out a whole number of pixels (at 2x, or at the
// companions' 1x, a texel 1px), or else one of its own (key@res) baked here
// at a texel to a pixel: at 1.5x (a cell 3px) 1.5px texels drew 1px and 2px
// columns by turns. Nothing is shown at such a scale now; such a texture is
// not warmed ahead, so one that is should go in warmBattleFx's.
function textureFor(scene: Phaser.Scene, key: string, scale: number): [string, number] {
  let sheet = SHEETS[key];
  let tex = key;
  if (!Number.isInteger((scale * ART_PX) / (sheet.res ?? 1))) {
    sheet = { ...sheet, res: scale * ART_PX };
    tex = `${key}@${sheet.res}`;
  }
  // a sheet its battle's warm has not got to yet (warmFx), or such a texture
  if (!scene.textures.exists(tex)) bakePixelSheet(scene, tex, sheet);
  return [tex, sheet.res ?? 1];
}

// a sheet's sprite at (x, y) on the cell of a battler shown at `scale`; a
// negative scaleX mirrors it round its origin (flipX turns a frame round its
// middle, which would move an off-centre origin)
function fxSprite(scene: Phaser.Scene, key: string, x: number, y: number, scale: number, left: boolean): Phaser.GameObjects.Sprite {
  const [tex, res] = textureFor(scene, key, scale);
  const { origin, directional } = infoOf(key);
  const s = (scale * ART_PX) / res;
  return scene.add
    .sprite(x, y, tex, 0)
    .setOrigin(...origin)
    .setScale(left && directional ? -s : s, s);
}

/**
 * Plays a sheet once at (x, y): its frames stepped evenly across `ms`, then
 * gone. `scale` is the battler's it plays over: 2, the monsters' own, by
 * default. `left`: the blow goes left (onto the hero), so a directional sheet
 * is mirrored. Created at depth 0, so a damage number or label added after it
 * draws on top.
 */
export function playFx(
  scene: Phaser.Scene,
  key: string,
  x: number,
  y: number,
  ms: number,
  scale = BATTLER_SCALE,
  left = false,
): Phaser.GameObjects.Sprite {
  const { frames } = infoOf(key);
  const sprite = fxSprite(scene, key, x, y, scale, left);
  scene.tweens.addCounter({
    from: 0,
    to: frames,
    duration: Math.max(1, ms),
    onUpdate: (tw) => sprite.setFrame(Math.min(frames - 1, Math.floor(tw.getValue() ?? 0))),
    onComplete: () => sprite.destroy(),
  });
  return sprite;
}

/** A sheet's frames over and over, `frameMs` each, until the caller destroys it. */
export function loopFx(
  scene: Phaser.Scene,
  key: string,
  x: number,
  y: number,
  frameMs: number,
  scale = BATTLER_SCALE,
): Phaser.GameObjects.Sprite {
  const { frames } = infoOf(key);
  const sprite = fxSprite(scene, key, x, y, scale, false);
  let f = 0;
  const timer = scene.time.addEvent({
    delay: Math.max(16, frameMs),
    loop: true,
    callback: () => {
      f = (f + 1) % frames;
      sprite.setFrame(f);
    },
  });
  sprite.once("destroy", () => timer.remove());
  return sprite;
}
