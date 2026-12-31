import type Phaser from "phaser";
import packed from "./assets/scenery/fishing.json";
import fishingUrl from "./assets/scenery/fishing.png";
import { bakeScenery, type PackedScenery, preloadScenery } from "./scenerySheet";
import { seasonLook } from "./season";

// The FISHING panel's water as a picture (ui/Fishing.ts), a texel a screen
// pixel: the village's pond, in autumn its own look, the snow field's lake,
// and the float on them. scripts/pack-fishing.py cuts them from the drawn
// sheet. With it not loaded, or not packed, the panel draws its ellipse.

const SHEET = "fishing";
const PACKED: PackedScenery = packed;

/** The float's texture. */
export const FLOAT_KEY = "fishing-float";

/** Queue the panel's pictures on a scene's loader (BootScene preload). */
export function preloadFishing(scene: Phaser.Scene): void {
  preloadScenery(scene, SHEET, fishingUrl, PACKED);
}

/** The pictures as textures, if their sheet loaded (BootScene). */
export function bakeFishing(scene: Phaser.Scene): void {
  bakeScenery(scene, SHEET, PACKED);
}

/**
 * The view over the water a hero fishes in today, as a texture that is there,
 * or null for the ellipse: the lake on the snow field, and at the village's
 * pond in winter too, whose banks lie under the same snow then.
 */
export function fishingView(scene: Phaser.Scene, arctic: boolean): string | null {
  const look = arctic ? "winter" : seasonLook("town");
  const view = look === "winter" ? "fishing-lake" : look === "autumn" ? "fishing-pond-autumn" : "fishing-pond";
  return scene.textures.exists(view) && scene.textures.exists(FLOAT_KEY) ? view : null;
}
