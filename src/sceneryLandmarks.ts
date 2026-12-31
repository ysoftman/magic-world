import type Phaser from "phaser";
import packed from "./assets/scenery/landmarks.json";
import landmarksUrl from "./assets/scenery/landmarks.png";
import { readableCanvas } from "./pixelart";
import { put, sourceKey } from "./sheets";

// The town's buildings as pictures, a texel a screen pixel like the people in
// front of them, in the place of the grids of art/landmarks.ts (2px cells):
// scripts/pack-landmarks.py cuts them from the drawn sheets into the grids' own
// boxes, on their bottom row, so what stands them up knows nothing of it. Each
// comes with its other look (a workplace's "-winter", HOME's "-snow"), so none
// is ever drawn under the snow of the grid it replaced.
//
// All of them or none: with the sheet not loaded, or with none packed yet
// (landmarks.json empty), every building keeps its grid.
//
// A drawing's roofline, lamps, fire and torches are not quite where the grid
// had them: landmarkMarks gives the drawing's own, and only while it is up.

/** A point of a building, in px from the middle of its box. */
export interface MarkOffset {
  dx: number;
  dy: number;
}
/** Where the things put on a building are on its drawing; what is left out is where the grid has it. */
export interface LandmarkMarks {
  /** px down from the top of the box to the line its tag stands over */
  roof?: number;
  /** its lamps, in the order the scene has them for the grid */
  lights?: readonly MarkOffset[];
  /** its fire's foot, and the opening the fire is seen through: left, top, right and bottom from that foot */
  hearth?: MarkOffset & { opening: readonly number[] };
  /** the feet of the cave's two torches */
  torches?: readonly MarkOffset[];
}
interface PackedLandmark extends LandmarkMarks {
  /** its box on the sheet: x, y, width, height */
  at: number[];
}

const SHEET = "landmarks";
const PACKED: Readonly<Record<string, PackedLandmark>> = packed;
let up = false;

/** Queue the buildings' sheet on a scene's loader (BootScene preload). */
export function preloadLandmarks(scene: Phaser.Scene): void {
  if (Object.keys(PACKED).length > 0) scene.load.image(sourceKey(SHEET), landmarksUrl);
}

/** The drawn buildings over the grids' textures, if their sheet loaded (BootScene, after bakeLandmarks). */
export function bakeSceneryLandmarks(scene: Phaser.Scene): void {
  const source = sourceKey(SHEET);
  if (!scene.textures.exists(source)) return;
  const sheet = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  for (const [key, { at }] of Object.entries(PACKED)) {
    const [x, y, w, h] = at;
    const canvas = readableCanvas(w, h);
    canvas.getContext("2d")?.drawImage(sheet, x, y, w, h, 0, 0, w, h);
    put(scene, key, canvas);
  }
  // each has its own texture now
  scene.textures.remove(source);
  up = true;
}

/** Where the lamps, the fire and the tag go on the drawing of `key`, or null where the grid is up. */
export const landmarkMarks = (key: string): LandmarkMarks | null => (up ? (PACKED[key] ?? null) : null);

/**
 * `fire` (ui/propFx.ts addProp) cut to an opening given from its foot, so no
 * flame stands before the stone round a hearth narrower or lower than the
 * grid's, which the effect was fitted to. From its first frame: until its
 * sheet is in it has none.
 */
export function seenThrough(fire: Phaser.GameObjects.Sprite, [left, top, right, bottom]: readonly number[]): void {
  // Phaser.Animations.Events.ANIMATION_START (the type alone imported here)
  fire.once("animationstart", () => {
    const [x, y] = [fire.originX * fire.frame.realWidth, fire.originY * fire.frame.realHeight];
    const cells = [left, top, right, bottom].map((px) => Math.round(px / fire.scaleX));
    // from the frame's own edges in: a crop's sides are cut to the frame, its width is not
    const [x0, y0] = [Math.max(0, x + cells[0]), Math.max(0, y + cells[1])];
    fire.setCrop(x0, y0, x + cells[2] - x0, y + cells[3] - y0);
  });
}
