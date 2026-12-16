import type Phaser from "phaser";
import auroraMothFieldUrl from "./assets/sheets/auroraMothField.png";
import auroraMothIconUrl from "./assets/sheets/auroraMothIcon.png";
import batFieldUrl from "./assets/sheets/batField.png";
import batIconUrl from "./assets/sheets/batIcon.png";
import cursedGoblinFieldUrl from "./assets/sheets/cursedGoblinField.png";
import cursedGoblinIconUrl from "./assets/sheets/cursedGoblinIcon.png";
import fireImpFieldUrl from "./assets/sheets/fireImpField.png";
import fireImpIconUrl from "./assets/sheets/fireImpIcon.png";
import flameDrakeFieldUrl from "./assets/sheets/flameDrakeField.png";
import flameDrakeIconUrl from "./assets/sheets/flameDrakeIcon.png";
import frostMothFieldUrl from "./assets/sheets/frostMothField.png";
import frostMothIconUrl from "./assets/sheets/frostMothIcon.png";
import gildedImpFieldUrl from "./assets/sheets/gildedImpField.png";
import gildedImpIconUrl from "./assets/sheets/gildedImpIcon.png";
import goblinFieldUrl from "./assets/sheets/goblinField.png";
import goblinIconUrl from "./assets/sheets/goblinIcon.png";
import goldSlimeFieldUrl from "./assets/sheets/goldSlimeField.png";
import goldSlimeIconUrl from "./assets/sheets/goldSlimeIcon.png";
import iceGolemFieldUrl from "./assets/sheets/iceGolemField.png";
import iceGolemIconUrl from "./assets/sheets/iceGolemIcon.png";
import kingFieldUrl from "./assets/sheets/kingField.png";
import kingIconUrl from "./assets/sheets/kingIcon.png";
import magmaSlimeFieldUrl from "./assets/sheets/magmaSlimeField.png";
import magmaSlimeIconUrl from "./assets/sheets/magmaSlimeIcon.png";
import mossGolemFieldUrl from "./assets/sheets/mossGolemField.png";
import mossGolemIconUrl from "./assets/sheets/mossGolemIcon.png";
import orcFieldUrl from "./assets/sheets/orcField.png";
import orcIconUrl from "./assets/sheets/orcIcon.png";
import salamanderFieldUrl from "./assets/sheets/salamanderField.png";
import salamanderIconUrl from "./assets/sheets/salamanderIcon.png";
import packed from "./assets/sheets/sheets.json";
import silverWaspFieldUrl from "./assets/sheets/silverWaspField.png";
import silverWaspIconUrl from "./assets/sheets/silverWaspIcon.png";
import slimeFieldUrl from "./assets/sheets/slimeField.png";
import slimeIconUrl from "./assets/sheets/slimeIcon.png";
import spiderFieldUrl from "./assets/sheets/spiderField.png";
import spiderIconUrl from "./assets/sheets/spiderIcon.png";
import trollFieldUrl from "./assets/sheets/trollField.png";
import trollIconUrl from "./assets/sheets/trollIcon.png";
import waspFieldUrl from "./assets/sheets/waspField.png";
import waspIconUrl from "./assets/sheets/waspIcon.png";
import wispFieldUrl from "./assets/sheets/wispField.png";
import wispIconUrl from "./assets/sheets/wispIcon.png";
import wolfFieldUrl from "./assets/sheets/wolfField.png";
import wolfIconUrl from "./assets/sheets/wolfIcon.png";
import yetiFieldUrl from "./assets/sheets/yetiField.png";
import yetiIconUrl from "./assets/sheets/yetiIcon.png";
import { ENEMIES } from "./monsters";
import { frameOf, put, sourceKey } from "./sheets";

// The monsters that have a sprite sheet, off the battle too: on a map and in
// the bestiary. Their battle pictures are sheets.ts's; these are the same
// sheets packed again (scripts/pack-sheets.py "<key>Field", "<key>Icon"):
//
// - On a map a monster is drawn as its EnemyDef texture "<key>", and a
//   roamer of it is turned by sceneCommon's faceRoamer: "<key>" walking down
//   and stood (its front, the sheet's idle), "<key>-up" walking up (its
//   back), "<key>-side" walking sideways (the sheet's side, which faces left
//   as the grids do; mirrored walking right). Put in place of the grids'
//   "<key>" and "<key>-up", so everything that draws it does with no change
//   where it is made: the roamers of the fields, the town's meadows and the
//   ABYSS, the one an OVERRUN knocks out of the grass, the companion behind
//   the hero and beside it in battle. A grid's "<key>-down" goes (the
//   GOBLIN's): the sheet's front is "<key>", which mirrors to the way it
//   walks, where a "-down" would not.
// - A cell is not the grid's size. A boss's is bigger than its 96px (5/16,
//   the map hero's scale); an ordinary monster's, at half its battle scale,
//   comes out about its 64px but not on it. Its feet are where the
//   grid's were about its middle, and what was sized by the texture (a
//   roamer's hit box, a companion's shadow and its gap, an OVERRUN's puff)
//   reads fieldStance: the grid it stands in for and its feet line, so the
//   box, the hop and the feet stay put. A flier's picture hangs over that
//   line, as its grid did: its ground is the grid's bottom row (`flies`).
// - In the bestiary "<key>@icon", its idle packed small (a boss's at 1/8, an
//   ordinary monster's at half its map picture, as the grids' icons
//   are; BestiaryUI draws it a texel a pixel, not the map picture shrunk).
//
// Nothing is baked where a sheet did not load or lacks a frame: the grids'
// pictures stay, and the monster walks and shows as it always did. The
// variants that share a grid with one (the golden and magma slimes, the
// cursed goblin, the silver wasp, the aurora moth, the gilded imp) have
// sheets of their own too, drawn at their kind's size and packed at its
// ratio; the shared grid, in each one's palette, is what stays where theirs
// did not load.

const FIELD_URLS: Readonly<Record<string, string>> = {
  king: kingFieldUrl,
  troll: trollFieldUrl,
  mossGolem: mossGolemFieldUrl,
  flameDrake: flameDrakeFieldUrl,
  iceGolem: iceGolemFieldUrl,
  slime: slimeFieldUrl,
  goblin: goblinFieldUrl,
  cursedGoblin: cursedGoblinFieldUrl,
  bat: batFieldUrl,
  wasp: waspFieldUrl,
  silverWasp: silverWaspFieldUrl,
  wolf: wolfFieldUrl,
  spider: spiderFieldUrl,
  orc: orcFieldUrl,
  wisp: wispFieldUrl,
  frostMoth: frostMothFieldUrl,
  auroraMoth: auroraMothFieldUrl,
  fireImp: fireImpFieldUrl,
  gildedImp: gildedImpFieldUrl,
  goldSlime: goldSlimeFieldUrl,
  magmaSlime: magmaSlimeFieldUrl,
  yeti: yetiFieldUrl,
  salamander: salamanderFieldUrl,
};
const ICON_URLS: Readonly<Record<string, string>> = {
  king: kingIconUrl,
  troll: trollIconUrl,
  mossGolem: mossGolemIconUrl,
  flameDrake: flameDrakeIconUrl,
  iceGolem: iceGolemIconUrl,
  slime: slimeIconUrl,
  goblin: goblinIconUrl,
  cursedGoblin: cursedGoblinIconUrl,
  bat: batIconUrl,
  wasp: waspIconUrl,
  silverWasp: silverWaspIconUrl,
  wolf: wolfIconUrl,
  spider: spiderIconUrl,
  orc: orcIconUrl,
  wisp: wispIconUrl,
  frostMoth: frostMothIconUrl,
  auroraMoth: auroraMothIconUrl,
  fireImp: fireImpIconUrl,
  gildedImp: gildedImpIconUrl,
  goldSlime: goldSlimeIconUrl,
  magmaSlime: magmaSlimeIconUrl,
  yeti: yetiIconUrl,
  salamander: salamanderIconUrl,
};
const fieldSheet = (monster: string): string => `${monster}Field`;
const iconSheet = (monster: string): string => `${monster}Icon`;
// a map texture's suffix for the sheet's frame
const FIELD_FRAMES: Readonly<Record<string, string>> = { idle: "", back: "-up", side: "-side" };
// a packed sheet's cell and the empty rows under its feet (sheets.json)
const PACKED = packed as Readonly<Record<string, { cell: number[]; foot: number }>>;
// the side of an ordinary monster's grid art (32 cells at ART_PX)
const GRID_PX = 64;

/** How a monster's map picture stands in its texture (fieldStance). */
export interface FieldStance {
  /** the side of the grid art it is or stands in for, in px: 64, a boss's 96 */
  size: number;
  /** its feet line, in px under the texture's middle; a flier's the ground it hovers over, under its picture */
  feet: number;
}
// those drawn from a sheet
const stances = new Map<string, FieldStance>();

/** Queue the monsters' map and bestiary sheets on a scene's loader (BootScene preload). */
export function preloadMonsterSheets(scene: Phaser.Scene): void {
  for (const [monster, url] of Object.entries(FIELD_URLS)) scene.load.image(sourceKey(fieldSheet(monster)), url);
  for (const [monster, url] of Object.entries(ICON_URLS)) scene.load.image(sourceKey(iconSheet(monster)), url);
}

/** The monsters' map pictures over the grids' and their bestiary icons (BootScene, after the grids). */
export function bakeMonsterSheets(scene: Phaser.Scene): void {
  for (const monster of Object.keys(FIELD_URLS)) {
    // all three or none: a front and a back of two sizes would not turn
    // (faceRoamer keeps the front for a picture not its size)
    const frames = Object.keys(FIELD_FRAMES).map((name) => [name, frameOf(scene, fieldSheet(monster), name)] as const);
    if (frames.every(([, frame]) => frame)) {
      // the grid it stands in for, read before its picture goes
      const size = stances.get(monster)?.size ?? gridSize(scene, monster);
      for (const [name, frame] of frames) if (frame) put(scene, `${monster}${FIELD_FRAMES[name]}`, frame);
      if (scene.textures.exists(`${monster}-down`)) scene.textures.remove(`${monster}-down`);
      const { cell, foot } = PACKED[fieldSheet(monster)];
      // A flier's cell is packed about its picture's lowest row, which is not
      // where it stands: its grid hung over its texture's bottom row, and the
      // ground under it (a companion's shadow, an OVERRUN's puff) stays there.
      stances.set(monster, { size, feet: flies(monster) ? size / 2 : cell[1] / 2 - foot });
    }
    const icon = frameOf(scene, iconSheet(monster), "idle");
    if (icon) put(scene, `${monster}@icon`, icon);
  }
}

// whether the monster drawn under `texture` flies (monsters.ts `flying`)
const flies = (texture: string): boolean => Object.values(ENEMIES).some((e) => e.texture === texture && e.flying);

const gridSize = (scene: Phaser.Scene, texture: string): number =>
  scene.textures.exists(texture) ? scene.textures.getFrame(texture).realHeight : GRID_PX;

/**
 * How the map picture `texture` (an EnemyDef's) stands. A grid's is its
 * texture: its side, and its feet on the bottom row. One drawn from a sheet
 * is a cell of another size: the grid it took the place of, and the feet
 * line the cell was packed about.
 */
export function fieldStance(scene: Phaser.Scene, texture: string): FieldStance {
  const known = stances.get(texture);
  if (known) return known;
  const size = gridSize(scene, texture);
  return { size, feet: size / 2 };
}

/** The bestiary icon baked off `texture`'s sheet (drawn at 1x), or null where it has none. */
export function sheetIcon(scene: Phaser.Scene, texture: string): string | null {
  const key = `${texture}@icon`;
  return scene.textures.exists(key) ? key : null;
}
