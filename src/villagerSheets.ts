import type Phaser from "phaser";
import farmerWalkUrl from "./assets/sheets/farmerWalk.png";
import fisherWalkUrl from "./assets/sheets/fisherWalk.png";
import packed from "./assets/sheets/sheets.json";
import travelerWalkUrl from "./assets/sheets/travelerWalk.png";
import { frameOf, put, sourceKey } from "./sheets";

// The townsfolk who stroll the town (ui/Villagers.ts), from the walk sheets
// they were handed over on: "<who>Walk", laid out as the hero's walk sheet
// (scripts/pack-sheets.py WALK), a row a way, each a stand and a walk of six
// (a stride, the weight coming down on the front foot, the passing step, and
// the same on the other foot). A frame a texture, "<who>Walk-<frame>", as
// the packer cut it: nothing is redrawn on a grid or cut to a palette.
//
// - A side is its own row where the packing has it, or else the other side
//   mirrored (the sprite flipped, as the grids' side was): a sheet whose two
//   side rows came drawn unlike each other (at another height, in profile)
//   packs the one that stands as its front and back do (pack-sheets.py).
// - Its feet stand where the grids' did, VILLAGER_FEET under the sprite's
//   middle (its shadow there, Villagers.ts): the sprite's origin is set off
//   the packed cell's feet line (sheets.json `foot`), so a sheet that could
//   not pack its feet on that line still stands on it.
// - A villager with no sheet, or one whose sheet did not load or lacks a
//   frame its walks show, keeps the grids' pictures and their two steps
//   (art/npcs.ts): all of its sheet or none, as a turn between a sheet's
//   frame and a grid's would change its size and its look.

/** A villager that strolls the town (Villagers.ts VillagerDef). */
export type VillagerKey = "farmer" | "fisher" | "traveler";
/** A way a villager faces. */
export type VillagerWay = "down" | "up" | "right" | "left";

/** The pictures of a way: its stand, its steps in the order they play, and whether the sprite is flipped for them. */
export interface WayFrames {
  stand: string;
  steps: readonly string[];
  flip: boolean;
}

/** How a villager walks: its pictures each way, how long a step's picture shows, and the sprite's origin down its texture. */
export interface VillagerWalk {
  ways: Readonly<Record<VillagerWay, WayFrames>>;
  frameMs: number;
  originY: number;
}

/** A slow stroll, px a second: the hero walks at 240, a villager (and a keeper on a walk sheet, npcSheets.ts) at a fifth of that. */
export const STROLL_SPEED = 48;

/** The px under a villager's middle its feet stand on, and its shadow (the grids' bottom row, 29 of 32 cells). */
export const VILLAGER_FEET = 28;

// every villager's walk sheet
const URLS: Readonly<Record<VillagerKey, string>> = {
  farmer: farmerWalkUrl,
  fisher: fisherWalkUrl,
  traveler: travelerWalkUrl,
};
const PACKED = packed as Readonly<Record<string, { cell: number[]; foot: number; frames: string[] }>>;

/** The packed sheet of a villager's walks. */
export const walkSheet = (who: VillagerKey): string => `${who}Walk`;
/** The texture of a sheet's frame. */
export const walkTexture = (sheet: string, frame: string): string => `${sheet}-${frame}`;

// the frames of a way on a sheet: its stand and its six steps
const STEPS = [1, 2, 3, 4, 5, 6];
// The sheets' walks at 12 pictures a second, two steps in half a second. A
// villager strolls at 48px/s (a fifth of the hero's 240), so a step (three
// pictures) carries it 12px. A side's stride sweeps the planted foot back
// about as far on a map: its sole from the front in a stride to the back
// three pictures on, the FISHER's 11.6 and 12.9px, the FARMER's 14.6 and
// 12.4. At 10 a second a step is 14.4px and the FISHER's foot slides 2px
// forward under it; at 8, 18px and 6. At 16, 9px, it slides 3px back, and a
// picture's 62.5ms is no whole number of a 60Hz screen's frames (83ms is 5).
const SHEET_FRAME_MS = 1000 / 12;
// the grids' two steps, a picture each 200ms (one step a picture)
const GRID_FRAME_MS = 200;

/**
 * A sheet's walks from the names of its packed frames, or null where a way
 * it walks (down, up and a side: a stand and six steps each) lacks one. A
 * side its own row where all seven of it are packed, or else the other side
 * flipped. Its origin from its cell's height and the rows under its feet line.
 */
export function sheetWalk(sheet: string, frames: readonly string[], cell: readonly number[], foot: number): VillagerWalk | null {
  const has = (way: string): boolean => [0, ...STEPS].every((i) => frames.includes(`${way}${i}`));
  if (!(has("down") && has("up") && (has("right") || has("left")))) return null;
  const way = (row: string, flip = false): WayFrames => ({
    stand: walkTexture(sheet, `${row}0`),
    steps: STEPS.map((i) => walkTexture(sheet, `${row}${i}`)),
    flip,
  });
  const height = cell[1];
  const right = has("right") ? way("right") : way("left", true);
  return {
    ways: { down: way("down"), up: way("up"), right, left: has("left") ? way("left") : { ...right, flip: true } },
    frameMs: SHEET_FRAME_MS,
    // the feet line (`foot` rows over the cell's bottom) VILLAGER_FEET under the sprite's y
    originY: (height - foot - VILLAGER_FEET) / height,
  };
}

/** A villager's grid walks (art/npcs.ts villager-<who>-<down|up|side>-<idle|0|1>): a side to the right, flipped for the left. */
export function gridWalk(who: VillagerKey): VillagerWalk {
  const way = (row: string, flip = false): WayFrames => ({
    stand: `villager-${who}-${row}-idle`,
    steps: [`villager-${who}-${row}-0`, `villager-${who}-${row}-1`],
    flip,
  });
  return { ways: { down: way("down"), up: way("up"), right: way("side"), left: way("side", true) }, frameMs: GRID_FRAME_MS, originY: 0.5 };
}

// the villagers whose sheet baked (bakeVillagerSheets)
const baked = new Map<VillagerKey, VillagerWalk>();

/** Queue the villagers' walk sheets on a scene's loader (BootScene preload). */
export function preloadVillagerSheets(scene: Phaser.Scene): void {
  for (const [who, url] of Object.entries(URLS)) scene.load.image(sourceKey(walkSheet(who as VillagerKey)), url);
}

/** A walk sheet's walks, a texture of every frame they show put for them; null, and none put, where it did not load or lacks one. */
export function bakeWalkSheet(scene: Phaser.Scene, sheet: string): VillagerWalk | null {
  const meta = PACKED[sheet];
  const walk = meta && sheetWalk(sheet, meta.frames, meta.cell, meta.foot);
  if (!walk) return null;
  // the frames its walks show, its own left row's too where packed; and
  // not one put unless every one is there
  const shown = new Set(Object.values(walk.ways).flatMap((w) => [w.stand, ...w.steps]));
  const names = meta.frames.filter((name) => shown.has(walkTexture(sheet, name)));
  const frames = names.map((name) => [walkTexture(sheet, name), frameOf(scene, sheet, name, null)] as const);
  if (frames.some(([, frame]) => !frame)) return null;
  for (const [key, frame] of frames) if (frame) put(scene, key, frame);
  return walk;
}

/** The walks of each villager whose sheet loaded with all their frames (BootScene, after the grids). */
export function bakeVillagerSheets(scene: Phaser.Scene): void {
  for (const who of Object.keys(URLS) as VillagerKey[]) {
    const walk = bakeWalkSheet(scene, walkSheet(who));
    if (walk) baked.set(who, walk);
  }
}

/** How `who` walks: on its sheet's frames where they baked, else on its grids'. */
export function villagerWalk(who: VillagerKey): VillagerWalk {
  return baked.get(who) ?? gridWalk(who);
}
