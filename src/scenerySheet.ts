import type Phaser from "phaser";
import { readableCanvas } from "./pixelart";
import { put, sourceKey } from "./sheets";

// A packed sheet of drawn scenery (scripts/scenery_cut.py write_sheet) as the
// textures it holds: the buildings (sceneryLandmarks.ts), the props
// (sceneryProps.ts).

/** What a sheet's .json has, by texture key: its box there, x, y, width and height. */
export type PackedScenery = Readonly<Record<string, { at: number[] }>>;

/** Queue a sheet on a scene's loader, unless none is packed yet. */
export function preloadScenery(scene: Phaser.Scene, sheet: string, url: string, packed: PackedScenery): void {
  if (Object.keys(packed).length > 0) scene.load.image(sourceKey(sheet), url);
}

/** Put each picture under its own key, over a grid's texture if there is one. False, and nothing done, with the sheet not loaded. */
export function bakeScenery(scene: Phaser.Scene, sheet: string, packed: PackedScenery): boolean {
  const source = sourceKey(sheet);
  if (!scene.textures.exists(source)) return false;
  const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  for (const [key, { at }] of Object.entries(packed)) {
    const [x, y, w, h] = at;
    const canvas = readableCanvas(w, h);
    canvas.getContext("2d")?.drawImage(image, x, y, w, h, 0, 0, w, h);
    put(scene, key, canvas);
  }
  // each has its own texture now
  scene.textures.remove(source);
  return true;
}
