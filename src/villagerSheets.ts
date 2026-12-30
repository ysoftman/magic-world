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
//   mirrored (the sprite flipped, as the grids' side was). Each sheet has one
//   side: a villager's its right, a keeper's its left (npcSheets.ts).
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
/** The picture a walk is set out in, of `steps`: a foot lifted past the other, the nearest a walk comes to a stand (a stride's feet jumped apart from it). */
export const FIRST_STEP = 2;
/** A walk nearer its end than this (three 60Hz frames) keeps its picture: a new one flashed by before the stand. */
export const LAST_STEP_MS = 50;
// How long a picture of each one's walk shows, in 60Hz frames. A step is three
// pictures, in which the ground goes back under the body by STROLL_SPEED and
// the planted foot by its sheet's stride, so the longer the stride the slower
// the feet. How far a side's planted foot goes back on a map, down on its heel
// to off its toe, for the two steps, and what of it the body leaves at 7, 8
// and 9 frames (16.8, 19.2 and 21.6px a step):
//              back        7           8            9
//   FARMER     24.0 22.5   7.2  5.7    4.8  3.3     2.4  0.9
//   FISHER     18.0 16.5   1.2 -0.3   -1.2 -2.7    -3.6 -5.1
//   TRAVELER   21.5 20.5   4.7  3.7    2.3  1.3    -0.1 -1.1
// The 9 that leave the least of the FARMER's and the TRAVELER's slide a picture
// as far as 8 do (4.2 for 4.6px at the most, and 6.2 for 5.6), as a stride's
// three pictures never go back alike, and show 6.7 pictures a second for 7.5.
const WALK_FRAMES: Readonly<Record<VillagerKey, number>> = { farmer: 8, fisher: 7, traveler: 8 };
/** The ms of `frames` of a 60Hz screen. */
export const framesMs = (frames: number): number => (frames * 1000) / 60;
// the grids' two steps, a picture each 200ms (one step a picture)
const GRID_FRAME_MS = 200;

/**
 * A sheet's walks from the names of its packed frames, or null where a way
 * it walks (down, up and a side: a stand and six steps each) lacks one. A
 * side its own row where all seven of it are packed, or else the other side
 * flipped. Its origin from its cell's height and the rows under its feet line;
 * a picture of it shows for `frameMs`.
 */
export function sheetWalk(
  sheet: string,
  frames: readonly string[],
  cell: readonly number[],
  foot: number,
  frameMs: number,
): VillagerWalk | null {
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
    frameMs,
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

/** A walk sheet's walks, a picture `frameMs` long, a texture of every frame they show put for them; null, and none put, where it did not load or lacks one. */
export function bakeWalkSheet(scene: Phaser.Scene, sheet: string, frameMs: number): VillagerWalk | null {
  const meta = PACKED[sheet];
  const walk = meta && sheetWalk(sheet, meta.frames, meta.cell, meta.foot, frameMs);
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
    const walk = bakeWalkSheet(scene, walkSheet(who), framesMs(WALK_FRAMES[who]));
    if (walk) baked.set(who, walk);
  }
}

/** How `who` walks: on its sheet's frames where they baked, else on its grids'. */
export function villagerWalk(who: VillagerKey): VillagerWalk {
  return baked.get(who) ?? gridWalk(who);
}
