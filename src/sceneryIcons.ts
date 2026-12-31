import type Phaser from "phaser";
import packed from "./assets/scenery/icons.json";
import iconsUrl from "./assets/scenery/icons.png";
import { bakeScenery, type PackedScenery, preloadScenery } from "./scenerySheet";

// The item icons as pictures, in the place of the grids of art/icons.ts: 64px
// like those and drawn at half that, so their finest dot is a screen pixel.
// scripts/pack-icons.py cuts them from the two drawn sheets, all of them or,
// with a sheet missing, none: a panel lists them side by side.

const SHEET = "icons";
const PACKED: PackedScenery = packed;

/** Queue the icons' sheet on a scene's loader (BootScene preload). */
export function preloadIcons(scene: Phaser.Scene): void {
  preloadScenery(scene, SHEET, iconsUrl, PACKED);
}

/** The drawn icons over the grids' textures, if their sheet loaded (BootScene, after bakeIcons). */
export function bakeSceneryIcons(scene: Phaser.Scene): void {
  bakeScenery(scene, SHEET, PACKED);
}
