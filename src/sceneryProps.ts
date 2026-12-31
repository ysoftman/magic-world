import type Phaser from "phaser";
import packed from "./assets/scenery/props.json";
import propsUrl from "./assets/scenery/props.png";
import { bakeScenery, type PackedScenery, preloadScenery } from "./scenerySheet";

// The maps' props as pictures, a texel a screen pixel like the hero beside
// them, in the place of the 2px grids: the chests, the shrine and the SEAL
// with its plates, the nest, the crops, the town's crate, anvil, flowers and
// stones, what lies in the cave, the ABYSS's stairs. scripts/pack-props.py cuts
// them from the drawn sheets into the grids' own boxes, on their bottom row, so
// what bumps into one, is written over it or opens it knows nothing of this.
//
// By texture key, so a new one is a line of the packer's. What is not packed,
// or all of it with the sheet not loaded, keeps its grid. The nest, the plates
// and the stairs bake theirs when a map first has them, and only where no
// texture is there: a drawing put up at boot is what they find.

const SHEET = "props";
const PACKED: PackedScenery = packed;

/** Queue the props' sheet on a scene's loader (BootScene preload). */
export function preloadProps(scene: Phaser.Scene): void {
  preloadScenery(scene, SHEET, propsUrl, PACKED);
}

/** The drawn props over the grids' textures, if their sheet loaded (BootScene, after bakeProps and bakeCaveDecor). */
export function bakeSceneryProps(scene: Phaser.Scene): void {
  bakeScenery(scene, SHEET, PACKED);
}
