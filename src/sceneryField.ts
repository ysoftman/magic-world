import type Phaser from "phaser";
import packed from "./assets/scenery/field-props.json";
import sheetUrl from "./assets/scenery/field-props.png";
import { FIELD_PROPS, type FieldRegion, isSolid, TREES_FOR } from "./fieldPropSpots";
import { GameState } from "./gameState";
import { T_GRASS, T_TREE, TILE } from "./levels";
import { bakeScenery, type PackedScenery, preloadScenery } from "./scenerySheet";
import { seasonLook } from "./season";
import { stand } from "./ui/standing";

// What grows and lies about in the town's meadows, the forest and the snow:
// drawings only (scripts/pack-field-props.py), laid where fieldPropSpots.ts
// says. With their sheet not loaded nothing is laid, and the trees some of
// them take the place of stand there as before.

const SHEET = "field-props";
const PACKED: PackedScenery = packed;

/** Queue their sheet on a scene's loader (BootScene preload). */
export function preloadFieldProps(scene: Phaser.Scene): void {
  preloadScenery(scene, SHEET, sheetUrl, PACKED);
}

/** Every look of them as a texture, if their sheet loaded (BootScene). */
export function bakeFieldProps(scene: Phaser.Scene): void {
  bakeScenery(scene, SHEET, PACKED);
}

/** A kind's texture in `region` as the season has it. Only what is drawn for the winter is there in snow; else a kind may look the same all year. */
function textureOf(scene: Phaser.Scene, kind: string, region: FieldRegion): string | undefined {
  const season = region === "snow" ? "winter" : seasonLook(region);
  const look = season === "autumn" && region === "forest" ? "forestautumn" : (season ?? region);
  const keys = look === "winter" ? [`field-${kind}-winter`] : [`field-${kind}-${look}`, `field-${kind}`];
  return keys.find((key) => scene.textures.exists(key));
}

/**
 * Lays `region`'s, over its built tile layers. The tree under one that is
 * bumped into stays in `objects`, unseen, and with it the collision; a cell
 * the map no longer has a tree (or open grass) on is passed over, and so is
 * one a held treasure map marks.
 */
export function addFieldProps(
  scene: Phaser.Scene,
  region: FieldRegion,
  level: readonly (readonly number[])[],
  objects: Phaser.Tilemaps.TilemapLayer,
): void {
  for (const [kind, tx, ty] of FIELD_PROPS[region]) {
    const key = textureOf(scene, kind, region);
    if (!key) continue;
    const across = isSolid(kind) ? TREES_FOR[kind] : 1;
    const cells = Array.from({ length: across }, (_, i) => tx + i);
    if (cells.some((x) => level[ty]?.[x] !== (isSolid(kind) ? T_TREE : T_GRASS))) continue;
    let [x, y] = [(tx + across / 2) * TILE, ty * TILE + 60];
    if (isSolid(kind)) for (const cx of cells) objects.getTileAt(cx, ty)?.setVisible(false);
    else {
      if (GameState.treasureMaps.some((m) => m.region === region && m.tx === tx && m.ty === ty)) continue;
      // off the grid the trees are on
      const at = (tx * 7 + ty * 13) % 9;
      x += (at - 4) * 4;
      y -= (at % 4) * 4;
    }
    stand(scene, scene.add.image(x, y, key).setOrigin(0.5, 1), 0);
  }
}
