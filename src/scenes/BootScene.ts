import Phaser from "phaser";
import { bakeCaveDecor } from "../art/caveDecor";
import { bakeHdBosses } from "../art/hdBosses";
import { bakeHdMonsters } from "../art/hdMonsters";
import { bakeHeroArt } from "../art/hero";
import { bakeIcons } from "../art/icons";
import { bakeKing } from "../art/king";
import { bakeLandmarks } from "../art/landmarks";
import { bakeMonsters } from "../art/monsters";
import { bakeNpcs } from "../art/npcs";
import { bakeProps } from "../art/props";
import { bakeTilesets } from "../art/tilesets";
import { bakeTroll } from "../art/troll";
import { bakeVolcanoDecor } from "../art/volcanoDecor";
import { makeBattleBgs, makeTitleBg } from "../backdrops";
import { bakeNpcSheets, preloadNpcSheets } from "../npcSheets";
import { bakePixelFonts } from "../pixelText";
import { preloadTitleBackdrop } from "../sceneryBackdrops";
import { bakeFieldProps, preloadFieldProps } from "../sceneryField";
import { bakeFishing, preloadFishing } from "../sceneryFishing";
import { bakeGround, preloadGround } from "../sceneryGround";
import { bakeSceneryIcons, preloadIcons } from "../sceneryIcons";
import { bakeSceneryLandmarks, preloadLandmarks } from "../sceneryLandmarks";
import { bakeNature, preloadNature } from "../sceneryNature";
import { bakeSceneryProps, preloadProps } from "../sceneryProps";
import { preloadHeroLooks } from "../sheetLooks";
import { bakeMonsterSheets, preloadMonsterSheets } from "../sheetMonsters";
import { bakeSheets, preloadSheets } from "../sheets";
import { bakeCraftedGear } from "../ui/Blacksmith";
import { bakeVillagerSheets, preloadVillagerSheets } from "../villagerSheets";

// The art is in src/art/, a file an area: tiles.ts (the terrain) and
// tilesets.ts (the tilesets and their skins), hero.ts, npcs.ts, monsters.ts
// (king.ts and troll.ts the KING SLIME and TROLL KING apart), props.ts, icons.ts and
// landmarks.ts, each with its grids and palettes beside
// the code that bakes them. The names the scenes import from here are
// re-exported, so those imports keep their path.
export { bakeHero, HERO_LOOKS } from "../art/hero";
export {
  AUTUMN_SKIN,
  battleBgKey,
  CAVE_SKIN,
  FOREST_AUTUMN_SKIN,
  FOREST_SKIN,
  SNOW_SKIN,
  seasonSkin,
  TILE_VARIANTS,
} from "../art/tilesets";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    preloadSheets(this);
    preloadMonsterSheets(this);
    preloadVillagerSheets(this);
    preloadNpcSheets(this);
    preloadHeroLooks(this);
    preloadNature(this);
    preloadGround(this);
    preloadTitleBackdrop(this);
    preloadLandmarks(this);
    preloadProps(this);
    preloadFieldProps(this);
    preloadFishing(this);
    preloadIcons(this);
  }

  create(): void {
    this.buildTextures();
    this.scene.start("Title");
  }

  // Every texture, once per page load, in the order they always baked. The
  // grids' Scale2x opt-outs (keepBlocky) are registered as their modules load,
  // before this runs.
  private buildTextures(): void {
    bakeTilesets.call(this);
    bakeHeroArt.call(this);
    // the forged gear too, so the title's save cards can draw it
    bakeCraftedGear(this);
    bakeNpcs.call(this);
    bakeMonsters.call(this);
    bakeHdMonsters.call(this);
    bakeHdBosses.call(this);
    bakeKing.call(this);
    bakeTroll.call(this);
    // the fighters that have a sprite sheet, over the grids' battle pictures
    bakeSheets(this);
    // and their map pictures and bestiary icons, over their grids'
    bakeMonsterSheets(this);
    // and the townsfolk's walks, beside their grids'
    bakeVillagerSheets(this);
    // and the town's keepers' stands, beside theirs
    bakeNpcSheets(this);
    bakeProps.call(this);
    bakeCaveDecor.call(this);
    bakeVolcanoDecor.call(this);
    // the trees and rocks that have a picture, over their grids
    bakeNature(this);
    bakeGround(this);
    bakeIcons.call(this);
    // and the items' drawings, over theirs
    bakeSceneryIcons(this);
    bakeLandmarks.call(this);
    // the buildings that have a drawing, over their grids
    bakeSceneryLandmarks(this);
    // and the props, over theirs
    bakeSceneryProps(this);
    // and what lies about in the fields, which has no grid
    bakeFieldProps(this);
    // the FISHING panel's views, which have no grid
    bakeFishing(this);
    makeBattleBgs(this);
    // drawn where its picture did not load
    if (!this.textures.exists("title-bg")) makeTitleBg(this);
    bakePixelFonts(this);
  }
}
