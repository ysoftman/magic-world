import type Phaser from "phaser";
import flameDrakeFieldUrl from "./assets/sheets/flameDrakeField.png";
import flameDrakeIconUrl from "./assets/sheets/flameDrakeIcon.png";
import kingFieldUrl from "./assets/sheets/kingField.png";
import kingIconUrl from "./assets/sheets/kingIcon.png";
import mossGolemFieldUrl from "./assets/sheets/mossGolemField.png";
import mossGolemIconUrl from "./assets/sheets/mossGolemIcon.png";
import trollFieldUrl from "./assets/sheets/trollField.png";
import trollIconUrl from "./assets/sheets/trollIcon.png";
import { frameOf, put, sourceKey } from "./sheets";

// The bosses that have a sprite sheet, off the battle too: on a map and in
// the bestiary. Their battle pictures are sheets.ts's; these are the same
// sheets packed again (scripts/pack-sheets.py "<key>Field", "<key>Icon"):
//
// - On a map a boss is a roamer drawn as its EnemyDef texture "<key>" and
//   turned by sceneCommon's faceRoamer: "<key>" walking down and stood (its
//   front, the sheet's idle), "<key>-up" walking up (its back), "<key>-side"
//   walking sideways (the sheet's side, which faces left as the grids do;
//   mirrored walking right). Put in place of the grids' "<key>" and
//   "<key>-up", so every roamer of it (the fields, the town's TROLL KING,
//   the ABYSS's guardians) draws it with no change where it is made. A cell
//   is bigger than the grids' 96px (5/16, the map hero's scale), its feet
//   where theirs were about its middle, and a boss's hit box is set about
//   that middle (addRoamer), so the box, the hop and the feet stay put.
// - In the bestiary "<key>@icon", its idle at 1/8 (BestiaryUI draws it a
//   texel a pixel, not the field art shrunk).
//
// Nothing is baked where a sheet did not load or lacks a frame: the grids'
// pictures stay, and the boss walks and shows as it always did.

const FIELD_URLS: Readonly<Record<string, string>> = {
  king: kingFieldUrl,
  troll: trollFieldUrl,
  mossGolem: mossGolemFieldUrl,
  flameDrake: flameDrakeFieldUrl,
};
const ICON_URLS: Readonly<Record<string, string>> = {
  king: kingIconUrl,
  troll: trollIconUrl,
  mossGolem: mossGolemIconUrl,
  flameDrake: flameDrakeIconUrl,
};
const fieldSheet = (boss: string): string => `${boss}Field`;
const iconSheet = (boss: string): string => `${boss}Icon`;
// a map texture's suffix for the sheet's frame
const FIELD_FRAMES: Readonly<Record<string, string>> = { idle: "", back: "-up", side: "-side" };

/** Queue the bosses' map and bestiary sheets on a scene's loader (BootScene preload). */
export function preloadBossSheets(scene: Phaser.Scene): void {
  for (const [boss, url] of Object.entries(FIELD_URLS)) scene.load.image(sourceKey(fieldSheet(boss)), url);
  for (const [boss, url] of Object.entries(ICON_URLS)) scene.load.image(sourceKey(iconSheet(boss)), url);
}

/** The bosses' map pictures over the grids' and their bestiary icons (BootScene, after the grids). */
export function bakeBossSheets(scene: Phaser.Scene): void {
  for (const boss of Object.keys(FIELD_URLS)) {
    // all three or none: a front and a back of two sizes would not turn
    // (faceRoamer keeps the front for a picture not its size)
    const frames = Object.keys(FIELD_FRAMES).map((name) => [name, frameOf(scene, fieldSheet(boss), name)] as const);
    if (frames.every(([, frame]) => frame)) {
      for (const [name, frame] of frames) if (frame) put(scene, `${boss}${FIELD_FRAMES[name]}`, frame);
    }
    const icon = frameOf(scene, iconSheet(boss), "idle");
    if (icon) put(scene, `${boss}@icon`, icon);
  }
}

/** The bestiary icon baked off `texture`'s sheet (drawn at 1x), or null where it has none. */
export function bossIcon(scene: Phaser.Scene, texture: string): string | null {
  const key = `${texture}@icon`;
  return scene.textures.exists(key) ? key : null;
}
