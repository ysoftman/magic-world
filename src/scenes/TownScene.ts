import Phaser from "phaser";
import { abyssOpen } from "../abyss";
import { ARENA_RECOVER_PCT, type ArenaRun, arenaLineup, arenaOpen } from "../arena";
import { OVERWORLD_THEME, Sfx } from "../audio";
import { boardRankLines, nextBoardRank, takeBoardRank } from "../boardRank";
import { GAME_HEIGHT, GAME_WIDTH, MAX_GOLD, PIXEL } from "../config";
import { canDeliver, deliver, deliveryFits, deliveryReward, materialName, rollDeliveryIfStale } from "../delivery";
import { eventToday } from "../events";
import {
  acceptFavor,
  completeFavor,
  favorProgress,
  favorStatus,
  favorStep,
  giveRewardItems,
  materialNameOf,
  type RewardItems,
} from "../favors";
import { encounterOut } from "../fx";
import {
  type BountyState,
  cropProgress,
  type DeliveryState,
  econDay,
  FARM_PLOTS,
  FIRE_BEASTS,
  GameState,
  isNight,
  type VillagerKey,
} from "../gameState";
import { BEDS_LEVEL, houseTexture } from "../home";
import type { CappedItem } from "../itemCaps";
import {
  ABYSS_GATE_POS,
  ARENA_POS,
  BLACKSMITH_POS,
  BOUNTY_BOARD_POS,
  buildLevel,
  CAVE_POS,
  EDITABLE_POS,
  escapeFromZones,
  FARM_POS,
  FARM_SIGN_POS,
  FISH_POS,
  FISH_SIGN_POS,
  FOREST_POS,
  farmPlots,
  GAMBLER_POS,
  HOUSE_POS,
  HUNTER_POS,
  hasMapOverride,
  LANDMARK_TILES,
  MAP_H,
  MAP_W,
  MONSTER_ZONES,
  NPC_POS,
  PLAYER_SPAWN,
  RANK_BOARD_POS,
  rollZoneCount,
  SHOP_POS,
  SNOW_POS,
  T_GRASS,
  T_PATH,
  TALL_GRASS,
  TILE,
  VOLCANO_POS,
  WORKPLACE_LANDMARKS,
  zoneSpots,
} from "../levels";
import { allSpeciesCaught, CATCHABLE } from "../monsters";
import { NPC_FEET, NpcLife, npcIdOf, npcLook, npcWalk, turnTo } from "../npcSheets";
import { NpcStrolls } from "../npcWalk";
import { objectiveLine } from "../objective";
import { PERKS, type PerkKey, perkDue } from "../perks";
import { addGroundShadow, retroStyle, shadeTagsUnder, showToast, toastShowing } from "../pixelart";
import type { PixelText } from "../pixelText";
import { practiceEnemy, startPracticeRun } from "../practice";
import {
  addExitArrow,
  addRoamer,
  askAbyssDive,
  askCuts,
  boundCameraToMap,
  buildTileLayers,
  createWalkAnimations,
  drainFightGrace,
  FieldKeys,
  FieldPanels,
  FieldToasts,
  firstStrike,
  HeroWalk,
  heroIdleTexture,
  holdFightsForToast,
  hopUnlessWalking,
  isLandingCell,
  isWalkableCell,
  meetFoe,
  OBJECT_LAYER_DEPTH,
  type Opening,
  paintTile,
  type Roamer,
  saveAndQuit,
  saveOnShutdown,
  setHeroBody,
  startWaterAnimation,
  type TileLayers,
  walkOut,
  wanderRoamers,
  whilePanelUp,
} from "../sceneCommon";
import { addFieldProps } from "../sceneryField";
import { houseCover, landmarkMarks, seenThrough, workplaceTexture } from "../sceneryLandmarks";
import { type Season, seasonLook, seasonNews, seasonToday } from "../season";
import { fieldStance } from "../sheetMonsters";
import { SHOP_ITEMS } from "../shopItems";
import { keeperStands, type Rect, type Route, strollRoutes } from "../strollGround";
import { AchievementsUI } from "../ui/AchievementsUI";
import { addAmbient } from "../ui/Ambient";
import { addAbyssRift, GATE_RIFT } from "../ui/abyssRift";
import { BestiaryUI } from "../ui/BestiaryUI";
import { BlacksmithUI } from "../ui/Blacksmith";
import { CompanionSprite } from "../ui/CompanionSprite";
import { addCritters } from "../ui/Critters";
import { DialogueBox, dialogueFrame } from "../ui/DialogueBox";
import { drawTalkPlate } from "../ui/dialogueFx";
import { FarmUI } from "../ui/Farm";
import { FishingUI } from "../ui/Fishing";
import { addFootsteps } from "../ui/Footsteps";
import { bindKeyHint, keyHint, usingPad } from "../ui/Gamepad";
import { addGuideArrow } from "../ui/GuideArrow";
import { addHelpPopup } from "../ui/HelpPopup";
import { HomeUI } from "../ui/HomeUI";
import { InventoryUI } from "../ui/InventoryUI";
import { KitchenUI } from "../ui/Kitchen";
import { LookPicker } from "../ui/LookPicker";
import { LuckyWheel } from "../ui/LuckyWheel";
import { MapEditor } from "../ui/MapEditor";
import { Minimap } from "../ui/Minimap";
import { NIGHT_ENCOUNTER_MULT, type NightLight, NightOverlay } from "../ui/NightOverlay";
import { panelFrame } from "../ui/panelFrame";
import { addProp, HEARTH } from "../ui/propFx";
import { QuestLog } from "../ui/QuestLog";
import { RankingUI } from "../ui/RankingUI";
import { SettingsUI } from "../ui/SettingsUI";
import { ShopUI } from "../ui/Shop";
import { STATUS_HUD_HEIGHT, STATUS_HUD_TOAST_Y, StatusHud } from "../ui/StatusHud";
import { HERO_FEET, stand } from "../ui/standing";
import { isTouchDevice, TouchControls } from "../ui/TouchControls";
import { TreasureDigger } from "../ui/TreasureDig";
import { TownFx } from "../ui/townFx";
import type { LampKind } from "../ui/townHours";
import type { TownLamp } from "../ui/townLights";
import { Villagers } from "../ui/Villagers";
import { WARP_IN_MS, warmWarp, warpIn } from "../ui/warpFx";
import { bakeHero, seasonSkin } from "./BootScene";
import type { EndingData } from "./EndingScene";

// The last day whose town event (events.ts) was announced. Module scope, so
// it outlives a Town restart — every battle and field trip ends in one, and
// the toast would otherwise repeat after each fight — but not a page load.
let announcedDay = -1;
// lets the arrival and rest-until-morning fades finish before it shows
const EVENT_TOAST_DELAY = 600;

const ENCOUNTER_RATE = 0.18;
const ENCOUNTER_COOLDOWN = 600;
const ENTRY_GRACE = 1200;
const MAX_COOLDOWN_STEP = 50;
const TROLL_KING_SPAWN_CHANCE = 0.35;
// the fade out to the town built again for a new season, a fight's length
const SEASON_FADE = 300;
// Exits to another map are marked in the world rather than with a box: FOREST,
// SNOW PASS and VOLCANO are roads running off the map's edge with a signpost
// beside them (addMapExit), the CAVE is its mouth art with the name over it.
const EXIT_LABEL_COLOR = "#9f9fd0";
// gap between the top of the cave art and its name
const EXIT_LABEL_GAP = 20;
// A person's name tag shows only as the hero comes close: full within
// NPC_TAG_NEAR, gone past NPC_TAG_FAR, by distance alone, so it never blinks.
// A town tagged end to end was noise. The places keep theirs up — signs,
// exits, HOME, and every keeper with a building (WORKPLACES), which names it.
const NPC_TAG_NEAR = 2.5 * TILE;
const NPC_TAG_FAR = 3.5 * TILE;
// The HOME hint (buildHomeHint), by the door: a box in the dialogue box's
// frame (DialogueBox's dialogueFrame: its foot at y 680 inside an 8px white
// border, the same navy) with HOME on its speaker plate, and the lines in
// retroStyle(6), 24px a glyph, 10px apart (retro has no leading of its own),
// starting 24px in as the keyboard dialogue's text does. Its box is as tall
// as its lines and 16px over and under them.
// Keyboard: as wide as the dialogue box, x 196..1084 (border 188..1092,
// right of the minimap's x 12..176). The widest line, "R: REST, OR SLEEP
// AFTER 20:00" (29 glyphs, 696px), runs x 220..916, 168px inside its right
// edge; "Z: COOK, BUILD   N: NEW LOOK" is 672px and the night's "R: SLEEP
// UNTIL MORNING" 528. The three key groups on one line, 38 glyphs (912px),
// would pass the box's 840px of text room. A pad's lone "A: COOK, BUILD"
// takes one line (24px, box y 624..680).
// Two lines (58px): box y 590..680, border 582..688, the plate's
// retroStyle(4) HOME at x 212..292, y 562..582.
// Touch keeps its d-pad, Z and ESC up beside it (the dialogue box hides the
// d-pad and spans them), so the box is 528px wide, centred: x 376..904,
// border 368..912, 110px right of the d-pad's > (x <= 258) and 48px left
// of ESC (x >= 960); Z (x >= 1076) and the MENU column's band (x >= 1196,
// y <= 476) are further off, and the minimap there ends at y 450. That fits
// a line of 20 glyphs, 480px at x 400..880, 24px in either side: "Z: REST,
// COOK, BUILD", the rest's note under it ("REST OR SLEEP 20:00+", at night
// "REST: SLEEP TO 06:00", 480px each) and "TAP HERE: NEW LOOK" (432px).
// Three lines (92px): box y 556..680, border 548..688, the plate's
// retroStyle(6) HOME at x 392..504, y 520..548.
const HOME_HINT_SIZE = 6;
const HOME_HINT_LINE_GAP = 10;
const HOME_HINT_PAD_X = 24;
const HOME_HINT_PAD_Y = 16;
const HOME_HINT_TOUCH_W = 528;
// over the night shade (90), the area title (95) and the HUD (111), under
// the panels it gives way to
const HOME_HINT_DEPTH = 120;
// The town's dressing, as tiles: flower patches and a stone in the open grass
// of the gardens between the streets and of the meadow south of them. Nothing
// collides with them, a spot the map editor has turned into something other
// than grass is skipped, and the flowers sleep under the winter snow. None is
// under a tag.
const MEADOW_DECOR: ReadonlyArray<readonly ["flowers" | "stones", number, number]> = [
  ["flowers", 1, 2],
  ["flowers", 20, 3],
  ["flowers", 3, 6],
  ["flowers", 7, 6],
  ["flowers", 12, 6],
  ["flowers", 18, 6],
  ["flowers", 1, 8],
  ["flowers", 4, 8],
  ["flowers", 20, 8],
  ["flowers", 8, 9],
  ["flowers", 13, 9],
  ["flowers", 1, 11],
  ["stones", 16, 12],
  ["flowers", 22, 12],
  ["flowers", 8, 13],
  ["flowers", 1, 14],
  ["flowers", 13, 15],
];
const GOLDEN_SLIME_CHANCE = 0.08;
// The house art and its shadow, one step above the object layer so neither the
// transition overlay (1) nor the object layer (2) can paint over the building.
const HOUSE_DEPTH = OBJECT_LAYER_DEPTH + 1;
// Each keeper's workplace (BootScene draws them, levels.ts says where): its
// texture; its roofline, px down from the top of the 128px art (the apex,
// awning beam, palisade points or eaves, not a chimney or pennant poking
// above), where the keeper's tag sits; and its lamps at night as offsets from
// the building's centre -- the windows and lanterns in its art, and the
// forge's hearth with a slow flicker.
const WORKPLACES: Record<
  (typeof WORKPLACE_LANDMARKS)[number],
  {
    key: string;
    roof: number;
    // what gives its lamps' light (townLights.ts)
    lamp: LampKind;
    lights: ReadonlyArray<{ dx: number; dy: number; radius: number; color?: number; pulseMs?: number }>;
    // a fire burning in its art (propFx.ts HEARTH), its anchor as an offset
    // from the building's centre, and in a drawing the opening it is cut to
    hearth?: { dx: number; dy: number; opening?: readonly number[] };
  }
> = {
  NPC_POS: {
    key: "hut-elder",
    roof: 8,
    lamp: "window",
    lights: [
      { dx: 26, dy: 22, radius: 32 },
      { dx: 0, dy: -32, radius: 16 },
    ],
  },
  SHOP_POS: { key: "stall-shop", roof: 20, lamp: "lantern", lights: [{ dx: -46, dy: -4, radius: 32 }] },
  // the hearth fire's anchor, its logs' line, 6px over the opening's foot
  // (x +4..+52, y +12..+56 of the art's centre), in the middle of it
  BLACKSMITH_POS: {
    key: "forge",
    roof: 36,
    lamp: "hearth",
    lights: [{ dx: 28, dy: 48, radius: 44, color: 0xff8a3d, pulseMs: 900 }],
    hearth: { dx: 28, dy: 50 },
  },
  ARENA_POS: { key: "gate-arena", roof: 24, lamp: "lantern", lights: [{ dx: -2, dy: -2, radius: 32 }] },
  GAMBLER_POS: { key: "tent-gambler", roof: 12, lamp: "lantern", lights: [{ dx: -30, dy: 35, radius: 32 }] },
  HUNTER_POS: { key: "lodge-hunter", roof: 32, lamp: "lantern", lights: [{ dx: -10, dy: 24, radius: 32 }] },
};
// A workplace as it is up: where its art is a drawing (sceneryLandmarks.ts),
// the roofline, the lamps and the fire where the drawing has them, each lamp
// still the table's own light.
function workplaceOf(landmark: (typeof WORKPLACE_LANDMARKS)[number]) {
  const place = WORKPLACES[landmark];
  const marks = landmarkMarks(place.key);
  return {
    ...place,
    roof: marks?.roof ?? place.roof,
    lights: marks?.lights?.map((at, i) => ({ ...(place.lights[i] ?? place.lights[0]), ...at })) ?? place.lights,
    hearth: marks?.hearth ?? place.hearth,
  };
}
// ...the texture it is drawn with this season, and its art's centre, now
const drawingOf = (landmark: (typeof WORKPLACE_LANDMARKS)[number]): string =>
  workplaceTexture(WORKPLACES[landmark].key, seasonLook("town"));
const centreOf = (landmark: (typeof WORKPLACE_LANDMARKS)[number]): { x: number; y: number } => ({
  x: EDITABLE_POS[landmark].x + TILE / 2,
  y: EDITABLE_POS[landmark].y - TILE * 1.5,
});
const houseCentre = (): { x: number; y: number } => ({ x: HOUSE_POS.x + TILE, y: HOUSE_POS.y + TILE });
// half a retroStyle(5) tag's height (5 x 4 x 1.3 = 26px) plus a 2px gap
const TAG_CLEAR = 15;
// how near (px) the hero has to be for Z to reach a spot, a keeper or a villager
const TALK_RADIUS = 120;
// how many tiles a keeper strolls from its place at most (npcWalk.ts): at two
// it is still in sight of its workplace, and Z at the counter still opens it
const KEEPER_REACH = 2;

// One step from an exit back into the map, in tiles: away from the edge it
// sits on. The CAVE, on no edge, steps out south of its mouth.
const inwardOf = (pos: { x: number; y: number }): { dx: number; dy: number } => {
  const tx = Math.floor(pos.x / TILE);
  const ty = Math.floor(pos.y / TILE);
  if (tx === 0) return { dx: 1, dy: 0 };
  if (tx === MAP_W - 1) return { dx: -1, dy: 0 };
  if (ty === MAP_H - 1) return { dx: 0, dy: -1 };
  return { dx: 0, dy: 1 };
};
// where a hero coming back through an exit is set down: two tiles in, off
// the trigger
const stepIn = (pos: { x: number; y: number }): { x: number; y: number } => {
  const { dx, dy } = inwardOf(pos);
  return { x: pos.x + dx * TILE * 2, y: pos.y + dy * TILE * 2 };
};
// The CAVE's, half a tile further: in the middle of the map its mouth is
// 1.5 tiles tall with the high street right under it, and this sets the hero
// down past the street, on the road south. 205px from the ABYSS gate's talk
// spot (levels.ts ABYSS_GATE_POS).
const caveStepOut = (): { x: number; y: number } => ({ x: CAVE_POS.x, y: CAVE_POS.y + TILE * 2.5 });

// where a hero warped home (W in a field) is set down: on the tile row under
// the house's door, in line with it (the HOME hint and N reach from here),
// read from HOUSE_POS each time so a map editor move carries over. Clear of
// every talk spot by far (the nearest, the HUNTER, is 258px off) and
// walkable on the shipped map; create() falls back to the spawn if not.
const homeDoor = (): { x: number; y: number } => ({ x: HOUSE_POS.x + TILE, y: HOUSE_POS.y + 2 * TILE + TILE / 2 });

// a display object's world-space box, in the shape Villagers takes
const rectOf = (obj: { getBounds(): Phaser.Geom.Rectangle }): Rect => {
  const b = obj.getBounds();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
};

type TownKind = "slime" | "troll" | "wolf" | "goldSlime" | "wisp";

// the perk tier the town last announced (create), this page load
let perkToldAt = 0;

export class TownScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private companionFollower!: CompanionSprite;
  private treasure!: TreasureDigger;
  private layers!: TileLayers;
  private panels!: FieldPanels;
  private dialogue!: DialogueBox;
  private shop!: ShopUI;
  private rankBoard!: RankingUI;
  private fishing!: FishingUI;
  private farm!: FarmUI;
  private blacksmith!: BlacksmithUI;
  private kitchen!: KitchenUI;
  private home!: HomeUI;
  // the house as built so far (home.ts), and its winter snow or autumn leaves
  private houseImage!: Phaser.GameObjects.Image;
  private houseCover?: Phaser.GameObjects.Image;
  private cropSprites: Phaser.GameObjects.Sprite[] = [];
  private mapEditor!: MapEditor;
  // every object drawn relative to an editable landmark, with the offset it
  // was drawn at, so the map editor can move a landmark and its whole set of
  // sprites/labels together without waiting for a scene restart
  private landmarkParts: Array<{ name: string; obj: { x: number; y: number }; dx: number; dy: number }> = [];
  // world-space boxes of every fixed name tag (NPCs, signs, exits, HOME, zone
  // warnings), so the villagers can keep their own tags and bodies clear of them
  private fixedLabels: Rect[] = [];
  // the fixed NPCs by their tags' labels, turned to face the hero who talks
  // to them, and whether each is drawn from its sheet
  private keepers = new Map<string, { sprite: Phaser.GameObjects.Sprite; onSheet: boolean; tagBox?: Rect }>();
  // their breath, blinks and talk where they stand in a sheet's frames
  // (npcSheets.ts), and the few steps they take from their places (npcWalk.ts)
  private npcLife!: NpcLife;
  private strolls!: NpcStrolls;
  // what the hero bumps into besides the tilemap: the SHOP's crate, the
  // anvil, the keepers' workplaces and the farm's fence (static bodies, see
  // addBlocker)
  private blockers: Phaser.GameObjects.Zone[] = [];
  // the workplaces' lamps, lit once the night overlay exists
  private workplaceLights: Array<{ landmark: (typeof WORKPLACE_LANDMARKS)[number]; light: NightLight }> = [];
  // smoke, lit windows, cloth in the wind (townFx.ts), and the signposts it
  // hangs its lanterns on
  private townFx!: TownFx;
  private flowers: Phaser.GameObjects.Image[] = [];
  private signs: Phaser.GameObjects.Image[] = [];
  private workplaceImages = new Map<(typeof WORKPLACE_LANDMARKS)[number], Phaser.GameObjects.Image>();
  // the name tags that fade with the hero's distance (NPC_TAG_NEAR)
  private npcTags: Array<{ tag: PixelText; sprite: Phaser.GameObjects.Sprite }> = [];
  // every signpost's spot (addSign: the boards and the exits'), for the
  // hero set down after a fight (escapeMonsterZone)
  private signSpots: Array<{ x: number; y: number }> = [];
  private villagers!: Villagers;
  private level: number[][] = [];
  private editorQueued = false;
  private luckyWheel!: LuckyWheel;
  private questLog!: QuestLog;
  private lookPicker!: LookPicker;
  private roamerGroup!: Phaser.Physics.Arcade.Group;
  private roamers: Roamer<TownKind>[] = [];
  private wispRoamer?: Roamer<TownKind>;
  private wasNight = false;
  // a town-event toast is scheduled but not yet shown (see announceEvent)
  private eventToastPending = false;
  private encounterCooldown = 0;
  private night!: NightOverlay;
  private touch?: TouchControls;
  private homeLabel!: PixelText;
  // the HOME hint (buildHomeHint): its frame, plate and lines, the text its
  // box was last sized to (layoutHomeHint), and whether it is up
  private homeHint!: {
    border: Phaser.GameObjects.Rectangle;
    box: Phaser.GameObjects.Rectangle;
    plate: Phaser.GameObjects.Rectangle;
    trim: Phaser.GameObjects.Graphics;
    plateText: PixelText;
    text: PixelText;
  };
  private homeHintLaid = "";
  private homeHintShown = false;
  private resting = false;
  private enteringDungeon = false;
  private enteringForest = false;
  private enteringSnow = false;
  private enteringVolcano = false;
  // true while overlapping the forest/snow/volcano zone; reset a full tile
  // away so the sealed-entrance dialogue doesn't restart every overlap frame
  private forestOverlapActive = false;
  private snowOverlapActive = false;
  private volcanoOverlapActive = false;
  private zQueued = false;
  private gCheatQueued = false;
  private nQueued = false;
  private rQueued = false;
  private quitting = false;
  // the season the town was built in, and the fade out to building it again
  // once the clock moves it into another look (turnSeason)
  private season: Season = "spring";
  private turningSeason = false;
  private toasts!: FieldToasts;

  private walk!: HeroWalk;
  private keyZ!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyG!: Phaser.Input.Keyboard.Key;
  private fieldKeys!: FieldKeys;

  private hud!: StatusHud;
  private minimap!: Minimap;
  private guardPos = { x: 0, y: 0 };

  constructor() {
    super("Town");
  }

  create(data?: {
    fromDungeon?: boolean;
    fromBattle?: boolean;
    fromForest?: boolean;
    fromSnow?: boolean;
    fromVolcano?: boolean;
    // W in a field (sceneCommon's askWarpHome): set down at HOME's door, blinking in
    fromWarp?: boolean;
    mapOpen?: boolean;
    rested?: boolean;
  }): void {
    // Every entry (back from a fight, quit and continue, a new season) runs this same
    // instance again, fields and all: a key queued while the last run faded
    // out would otherwise act on this run's first frame (FieldKeys: the rest).
    this.editorQueued = this.zQueued = this.gCheatQueued = this.nQueued = this.rQueued = false;
    Sfx.playBgm(OVERWORLD_THEME);
    // the title bakes the save's look before it starts the town; this covers
    // any other way in (a no-op when that look is already baked)
    bakeHero(this, GameState.heroLook);
    this.roamers = [];
    // Every entry gets a grace period, not just a return from battle: nothing
    // locked encounters when walking into the cave or forest, and their entry
    // tiles sit near a monster zone, so at night a fight fired immediately.
    this.encounterCooldown = ENTRY_GRACE;
    this.resting = false;
    this.enteringDungeon = false;
    this.enteringForest = false;
    this.enteringSnow = false;
    this.enteringVolcano = false;
    this.forestOverlapActive = false;
    this.snowOverlapActive = false;
    this.volcanoOverlapActive = false;
    this.quitting = false;
    this.turningSeason = false;
    this.wispRoamer = undefined;
    this.landmarkParts = [];
    this.fixedLabels = [];
    this.keepers.clear();
    this.npcTags = [];
    // the keepers drawn from their sheets kept alive (the talk box is made
    // further down; it is read only on the updates after create)
    this.npcLife = new NpcLife(this, () => ({ name: this.dialogue.speaker(), typing: this.dialogue.isTyping() }));
    // and on their feet, stood still under a panel, a talk or a way out
    this.strolls = new NpcStrolls(
      this,
      this.npcLife,
      () => this.player,
      () => this.uiBlocking() || this.quitting || this.turningSeason || this.fieldKeys.leaving(),
    );
    this.signSpots = [];
    this.blockers = [];
    this.workplaceLights = [];
    this.signs = [];
    this.flowers = [];
    this.wasNight = isNight();
    this.eventToastPending = false;

    // SAVED, the achievements and the town's unlock tips, under the HUD; the
    // first SHUTDOWN listener (FieldToasts). SAVED is held back over a panel
    // as in the fields — its line here (y 100..124) met the shop, the bag and
    // the forge, which hang from y 28 on touch screens and have their titles
    // at y 85..139 on a keyboard — but not over a talk: the dialogue box (from
    // y 452 with its name tab, 496 on a keyboard) is clear of it, so a save made while talking (a bounty paid, a
    // favor taken) still shows.
    this.toasts = new FieldToasts(this, {
      toastY: STATUS_HUD_TOAST_Y,
      tip: "town",
      blocked: () => this.uiBlocking(),
      savedHeld: () => this.uiBlocking() && !this.dialogue.isActive(),
    });

    const level = buildLevel();
    this.level = level;
    // the season's skin (seasonSkin in art/tilesets.ts): green, autumn or snowed in
    this.season = seasonToday();
    this.layers = buildTileLayers(this, level, { skin: seasonSkin("town") });

    this.physics.world.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);

    // The building covers its own tiles, so it has to clear both the
    // transition overlay (depth 1) and the object layer (depth 2) — the map
    // editor can drop the house on the road, and the overlay is opaque. The
    // shadow shares the depth and is added first, so it stays under the house.
    this.track(
      "HOUSE_POS",
      addGroundShadow(this, { x: HOUSE_POS.x + TILE, y: HOUSE_POS.y + TILE }, { w: 120, h: 24, yOffset: 66, depth: HOUSE_DEPTH }),
    );
    this.houseImage = this.track(
      "HOUSE_POS",
      this.add
        .image(HOUSE_POS.x + TILE, HOUSE_POS.y + TILE, houseTexture(GameState.houseLevel))
        .setOrigin(0.5, 0.5)
        .setDepth(HOUSE_DEPTH),
    );
    // in the snow skin, snow on the roof, the chimney and the dormer
    const cover = houseCover(GameState.houseLevel, seasonLook("town"));
    if (cover) {
      this.houseCover = this.track("HOUSE_POS", this.add.image(HOUSE_POS.x + TILE, HOUSE_POS.y + TILE, cover).setDepth(HOUSE_DEPTH + 0.01));
    }
    this.homeLabel = this.track(
      "HOUSE_POS",
      this.add
        .pixelText(HOUSE_POS.x + TILE, HOUSE_POS.y + TILE - 80, "HOME", retroStyle(5, "#9f9fd0"))
        .setStroke("#1a1028", 4)
        .setOrigin(0.5)
        .setDepth(11),
    );
    this.fixedLabels.push(rectOf(this.homeLabel));
    this.buildHomeHint();

    this.addNpc("NPC_POS", NPC_POS, "ELDER", 0xffffff, "#9f9fd0");
    this.addNpc("SHOP_POS", SHOP_POS, "SHOP", 0xffd166);
    // the keeper's produce, a tile east of her by the north-south road
    this.addProp("SHOP_POS", { x: SHOP_POS.x + TILE, y: SHOP_POS.y }, "produce-crate");

    this.track("CAVE_POS", addGroundShadow(this, CAVE_POS, { w: 104, h: 24, yOffset: 56 }));
    this.track("CAVE_POS", this.add.image(CAVE_POS.x, CAVE_POS.y, "cave").setDepth(9));
    // the cave mouth is 128px tall and centred on the entrance tile, so its
    // name clears the art (1.25 tiles: half the art plus half the tag);
    // flipped under it at the top of the map (labelY)
    const caveTag = this.track(
      "CAVE_POS",
      this.add
        .pixelText(CAVE_POS.x, this.labelY(CAVE_POS.y, TILE * 1.25 + EXIT_LABEL_GAP), "CAVE", retroStyle(6, EXIT_LABEL_COLOR))
        .setStroke("#1a1028", 4)
        .setOrigin(0.5)
        .setDepth(11),
    );
    this.fixedLabels.push(rectOf(caveTag));
    if (abyssOpen(GameState.quest, GameState.ngPlus)) this.addAbyssGate();

    this.addSign("RANK_BOARD_POS", RANK_BOARD_POS, "RANK BOARD", "#c084fc");
    this.addSign("BOUNTY_BOARD_POS", BOUNTY_BOARD_POS, "BOUNTY BOARD", "#facc15");
    // fishing dock: signpost on the pond's bank, one tile from the cast spot
    this.addSign("FISH_SIGN_POS", FISH_SIGN_POS, "FISHING", "#38bdf8");
    // farm field: signpost on the grass west of the fence, by the street the
    // hero farms from
    this.addSign("FARM_SIGN_POS", FARM_SIGN_POS, "FARM", "#a3e635");

    // the tilled rows and their fence over the 3x2 soil; FARM_POS is the
    // middle of the field's south row, where the fence stays open
    this.track("FARM_POS", this.add.image(FARM_POS.x, FARM_POS.y - TILE / 2, "farm-field").setDepth(OBJECT_LAYER_DEPTH - 0.5));
    this.addBlocker("FARM_POS", FARM_POS.x, FARM_POS.y - TILE * 1.5 + 8, TILE * 3, 16);
    this.addBlocker("FARM_POS", FARM_POS.x - TILE * 1.5 + 4, FARM_POS.y - TILE / 2, 8, TILE * 2);
    this.addBlocker("FARM_POS", FARM_POS.x + TILE * 1.5 - 4, FARM_POS.y - TILE / 2, 8, TILE * 2);

    this.cropSprites = farmPlots().map((pos) =>
      this.track("FARM_POS", this.add.sprite(pos.x, pos.y, "crop-sprout").setDepth(8).setVisible(false)),
    );

    // the eastern lane into the woods
    this.addMapExit("FOREST_POS", FOREST_POS, "FOREST");

    // gatekeeper who lets nobody through until the KING SLIME falls: on the
    // signpost's side of the lane, three tiles further in. Across the lane his
    // tag hung over the hero walking out; this keeps it off the lane and
    // clear of the sign's. Two tiles in, the tags shared a line 18px apart
    // (under a glyph, a word space) and read as one: "GUARD FOREST".
    const gate = inwardOf(FOREST_POS);
    this.guardPos = {
      x: Phaser.Math.Clamp(FOREST_POS.x + gate.dx * 4 * TILE - (gate.dy ? TILE : 0), TILE, (MAP_W - 1) * TILE),
      y: Phaser.Math.Clamp(FOREST_POS.y + gate.dy * 4 * TILE - (gate.dx ? TILE : 0), TILE * 1.5, (MAP_H - 1) * TILE - TILE * 0.5),
    };
    this.addNpc("FOREST_POS", this.guardPos, "GUARD", 0x67e8f9);

    // the mountain pass to the snow field, off the north edge
    this.addMapExit("SNOW_POS", SNOW_POS, "SNOW PASS");

    // the crater road, the last exit: marked like the others even while
    // sealed, so the GLACIER GOLEM's reward has somewhere visible to point to
    this.addMapExit("VOLCANO_POS", VOLCANO_POS, "VOLCANO");

    this.addNpc("HUNTER_POS", HUNTER_POS, "HUNTER", 0x86efac);
    this.addNpc("GAMBLER_POS", GAMBLER_POS, "GAMBLER", 0xf472b6);
    // runs the boss gauntlet (arena.ts); stands even before it opens, so the
    // KING SLIME has something to unlock
    this.addNpc("ARENA_POS", ARENA_POS, "ARENA", 0xfbbf24);
    // forges monster materials into gear (ui/Blacksmith.ts); steel grey, a
    // tint no other NPC or minimap dot uses
    this.addNpc("BLACKSMITH_POS", BLACKSMITH_POS, "BLACKSMITH", 0xcbd5e1);
    this.addProp("BLACKSMITH_POS", { x: BLACKSMITH_POS.x + TILE, y: BLACKSMITH_POS.y }, "anvil");
    for (const landmark of WORKPLACE_LANDMARKS) this.addWorkplace(landmark);

    const winter = seasonLook("town") === "winter";
    MEADOW_DECOR.forEach(([key, tx, ty], i) => {
      if (level[ty]?.[tx] !== T_GRASS || (winter && key === "flowers")) return;
      const image = this.add
        .image(tx * TILE + TILE / 2, ty * TILE + TILE / 2, key)
        .setDepth(4)
        .setFlipX(i % 2 === 1);
      if (key === "flowers") this.flowers.push(image);
    });

    addFieldProps(this, "town", level, this.layers.objects);

    const respawn = GameState.pos ?? PLAYER_SPAWN;
    // Position-based fallback for old saves / any other path that lands here
    // without the explicit flag. The real signal is `data.fromDungeon`, set
    // by DungeonScene.exitDungeon() — inferring "near the cave" from raw
    // coordinates undercounts the actual overlap-trigger radius (player body
    // half-width extends it further than this box), so it can't be trusted
    // alone.
    const nearCave = Math.abs(respawn.x - CAVE_POS.x) <= TILE / 2 && Math.abs(respawn.y - CAVE_POS.y) <= TILE / 2;
    const fromDungeon = !!data?.fromDungeon || nearCave;
    // the same for an exit: another road's tile in the town the save was made
    // in, and the hero walked straight out of this one
    const underfoot = [FOREST_POS, SNOW_POS, VOLCANO_POS].find(
      (p) => Math.abs(respawn.x - p.x) < TILE / 2 + 20 && Math.abs(respawn.y + 16 - p.y) < TILE / 2 + 16,
    );
    const fromForest = !!data?.fromForest;
    const fromSnow = !!data?.fromSnow;
    const fromVolcano = !!data?.fromVolcano;
    const fromWarp = !!data?.fromWarp;
    const spawn = fromWarp
      ? homeDoor()
      : fromDungeon
        ? caveStepOut()
        : fromForest
          ? stepIn(FOREST_POS)
          : fromSnow
            ? stepIn(SNOW_POS)
            : fromVolcano
              ? stepIn(VOLCANO_POS)
              : underfoot
                ? stepIn(underfoot)
                : respawn;
    // just walked out of the cave/forest/snow/volcano: hold off re-triggering
    // it in case the player is still holding the walk-in key
    if (fromDungeon || fromForest || fromSnow || fromVolcano || fromWarp)
      this.encounterCooldown = Math.max(this.encounterCooldown, ENCOUNTER_COOLDOWN);
    // the map editor can paint a tree (or water) over wherever the hero was
    // standing, and a town laid out anew since the save can have one there, or
    // a building — drop them back at the town spawn rather than inside a wall.
    // The 40x32 body, its top at the sprite's middle, less 8px a side: a hero
    // saved hard against a wall stays there.
    const clear =
      [-12, 12].every((dx) =>
        [8, 24].every((dy) => isWalkableCell(level, Math.floor((spawn.x + dx) / TILE), Math.floor((spawn.y + dy) / TILE))),
      ) && !this.meetsBlocker(spawn.x, spawn.y, 8);
    const safeSpawn = clear ? spawn : PLAYER_SPAWN;
    this.player = this.physics.add.sprite(safeSpawn.x, safeSpawn.y, heroIdleTexture(this, "down"));
    this.player.setCollideWorldBounds(true);
    stand(this, this.player, HERO_FEET);
    setHeroBody(this.player);
    // Both layers: the trees and the house block moved off the terrain layer
    // and carry their collision on the object layer now.
    this.physics.add.collider(this.player, this.layers.terrain);
    this.physics.add.collider(this.player, this.layers.objects);
    this.physics.add.collider(this.player, this.blockers);

    // a chevron on each edge exit's last tile, pointing off the map
    for (const [landmark, pos] of [
      ["FOREST_POS", FOREST_POS],
      ["SNOW_POS", SNOW_POS],
      ["VOLCANO_POS", VOLCANO_POS],
    ] as const) {
      const { dx, dy } = inwardOf(pos);
      this.track(landmark, addExitArrow(this, this.player, pos.x, pos.y, Phaser.Math.RadToDeg(Math.atan2(-dy, -dx))));
    }
    // No tag under a talk or a panel (the talk's name plate sat right on
    // them, a panel let them show through), and toasts wait for it to close —
    // but not under the map editor, which is all about where things stand.
    // The people's tags fade with distance while the rest are up (a tag
    // under a touch button steps back there, as in every field).
    whilePanelUp(
      this,
      () => this.uiBlocking() && !this.mapEditor.isActive(),
      () => {
        for (const { tag, sprite } of this.npcTags) {
          const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
          tag.setAlpha(Phaser.Math.Clamp((NPC_TAG_FAR - d) / (NPC_TAG_FAR - NPC_TAG_NEAR), 0, 1));
        }
      },
    );

    // A battle just ended on this spot, which is inside a monster zone —
    // step out to the nearest walkable tile outside it so the encounter
    // lock expiring here doesn't trigger another fight immediately.
    if (data?.fromBattle) this.escapeMonsterZone();

    const shadow = addGroundShadow(this, this.player);
    this.companionFollower = new CompanionSprite(this, this.player.x, this.player.y);
    this.treasure = new TreasureDigger(this, "town", this.player, {
      toastY: STATUS_HUD_TOAST_Y,
      dug: () => this.holdFights(),
      night: () => this.night,
    });

    const weapon = this.add.sprite(this.player.x, this.player.y, "equip-sword").setDepth(11).setVisible(false);
    const shield = this.add.sprite(this.player.x, this.player.y, "equip-shield").setDepth(11).setVisible(false);

    createWalkAnimations(this);

    addFootsteps(this, this.player, level, "town");
    addGuideArrow(this, this.player, "town", () => this.quitting || this.uiBlocking());

    // petals by day, fireflies at night; this replaces the town's own
    // player-following fireflies, which would double up with it
    addAmbient(this, "town", { level });

    this.spawnMonsters();

    // after every fixed tag exists (spawnMonsters adds the zone warnings), and
    // kept off the same spots tryTalk() answers, a keeper's wherever it
    // strolls to, plus the map exits and the workplaces (their centres:
    // AVOID_RADIUS covers all four tiles)
    const strolled = [...this.keepers.values()].map((k) => ({ ...k, spots: this.strolls.spots(k.sprite) }));
    // and every place the tag over the GUARD's head goes to is a tag's
    for (const { tagBox, spots } of strolled) {
      if (!tagBox) continue;
      const xs = spots.map((p) => p.x - spots[0].x);
      const ys = spots.map((p) => p.y - spots[0].y);
      tagBox.x += Math.min(...xs);
      tagBox.y += Math.min(...ys);
      tagBox.w += Math.max(...xs) - Math.min(...xs);
      tagBox.h += Math.max(...ys) - Math.min(...ys);
    }
    const keepClear = [
      ...this.talkSpots(),
      ...strolled.flatMap((k) => k.spots),
      CAVE_POS,
      FOREST_POS,
      SNOW_POS,
      VOLCANO_POS,
      ...WORKPLACE_LANDMARKS.map((k) => ({ x: EDITABLE_POS[k].x + TILE / 2, y: EDITABLE_POS[k].y - TILE * 1.5 })),
    ];
    this.villagers = new Villagers(this, level, keepClear, MONSTER_ZONES, this.fixedLabels);

    // butterflies, a bird going over, frogs by the pond; here, not by
    // addAmbient, for the same fixed tags and spots the villagers keep off
    addCritters(this, "town", { level, avoid: keepClear, labels: this.fixedLabels });

    this.physics.add.overlap(this.player, this.roamerGroup, (_p, roamer) => {
      if (this.encounterCooldown > 0) return;
      // nor on the way to the title, which would then race the battle's fade
      if (this.uiBlocking() || this.quitting) return;
      // the monster zones are cramped enough that a slime can overlap the
      // player at the same moment as the troll; always let the rare one win
      // the tie instead of whichever roamer the physics engine happened to
      // report first
      const troll = this.roamers.find((r) => r.kind === "troll");
      const golden = this.roamers.find((r) => r.kind === "goldSlime");
      const r =
        troll && this.physics.overlap(this.player, troll.sprite)
          ? troll
          : golden && this.physics.overlap(this.player, golden.sprite)
            ? golden
            : this.roamers.find((r) => r.sprite === roamer);
      // BattleScene.runBattle() already plays the boss fanfare for boss/giant
      // enemies; playing it here too would sound it twice.
      // who gets the first blow in, by how the two met (sceneCommon firstStrike)
      this.startBattle(r?.kind ?? "slime", r ? firstStrike(this.walk, r) : null);
    });

    const cave = this.add.zone(CAVE_POS.x, CAVE_POS.y, TILE, TILE).setDepth(1);
    this.physics.add.existing(cave);
    this.physics.add.overlap(this.player, cave, () => {
      if (this.enteringDungeon || this.encounterCooldown > 0) return;
      if (this.uiBlocking()) return;
      this.enterDungeon();
    });

    const forest = this.add.zone(FOREST_POS.x, FOREST_POS.y, TILE, TILE).setDepth(1);
    this.physics.add.existing(forest);
    this.physics.add.overlap(this.player, forest, () => {
      if (this.enteringForest || this.enteringDungeon || this.encounterCooldown > 0) return;
      if (this.uiBlocking()) return;
      // overlap fires every frame while the body stays in the zone, so only
      // act on the entry edge and reset on exit (see updateForestGate)
      if (this.forestOverlapActive) return;
      this.forestOverlapActive = true;
      if (!GameState.quest.bossDefeated) {
        this.dialogue.start(["The forest is sealed.", "Defeat the KING SLIME first!"], "GUARD");
        return;
      }
      this.enterForest();
    });

    const snowPass = this.add.zone(SNOW_POS.x, SNOW_POS.y, TILE, TILE).setDepth(1);
    this.physics.add.existing(snowPass);
    this.physics.add.overlap(this.player, snowPass, () => {
      if (this.enteringSnow || this.enteringDungeon || this.enteringForest || this.encounterCooldown > 0) return;
      if (this.uiBlocking()) return;
      // overlap fires every frame while the body stays in the zone, so only
      // act on the entry edge and reset on exit (see updateSnowGate)
      if (this.snowOverlapActive) return;
      this.snowOverlapActive = true;
      // the third region: the pass only thaws once the forest's MOSS GOLEM
      // falls (fieldGates.ts), and the line names it, as the forest's and the
      // seals' do. A whole sentence a piece, so a page turns between them.
      if (!GameState.quest.forestBoss) {
        this.dialogue.start([
          "The northern pass is choked with eternal snow...",
          "Something ancient stirs beyond the ice.",
          "Not yet: fell the MOSS GOLEM first.",
        ]);
        return;
      }
      this.enterSnow();
    });

    const volcano = this.add.zone(VOLCANO_POS.x, VOLCANO_POS.y, TILE, TILE).setDepth(1);
    this.physics.add.existing(volcano);
    this.physics.add.overlap(this.player, volcano, () => {
      if (this.enteringVolcano || this.enteringDungeon || this.enteringForest || this.enteringSnow || this.encounterCooldown > 0) return;
      if (this.uiBlocking()) return;
      // overlap fires every frame while the body stays in the zone, so only
      // act on the entry edge and reset on exit (see updateVolcanoGate)
      if (this.volcanoOverlapActive) return;
      this.volcanoOverlapActive = true;
      // the last gate: the crater stays shut until the GLACIER GOLEM falls,
      // and the line says so, as the pass's does
      if (!GameState.quest.snowBoss) {
        this.dialogue.start([
          "A crust of black ice seals the crater.",
          "Its frost comes from the far snow field...",
          "Not yet: fell the GLACIER GOLEM first.",
        ]);
        return;
      }
      this.enterVolcano();
    });

    startWaterAnimation(this, this.layers.terrain);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    // On touch, past the foot and the east edge: three of the four ways out
    // are roads off the south, east and west edges, and with the camera
    // stopped at the map the FOREST exit's tile and tag lay under the menu
    // column and the VOLCANO's sign and tag under the Z disc. With both
    // strips no exit's tile, sign or tag is under a disc from any cell within
    // two tiles of it.
    boundCameraToMap(this, MAP_W * TILE, MAP_H * TILE, true, true);

    const kb = this.input.keyboard!;
    this.walk = new HeroWalk(this, this.player, { shadow, companion: this.companionFollower, weapon, shield });
    // ignore e.repeat on keys the title screen also uses (Z/SPACE/C): holding
    // one through the scene switch delivers repeat keydowns to the fresh Keys
    // here, instantly triggering talk/rest or the bestiary on entry
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyZ.on(Phaser.Input.Keyboard.Events.DOWN, (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
      if (!e.repeat) this.zQueued = true;
    });
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keySpace.on(Phaser.Input.Keyboard.Events.DOWN, (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
      if (!e.repeat) this.zQueued = true;
    });
    this.fieldKeys = new FieldKeys(this, { toastY: STATUS_HUD_TOAST_Y });
    // CTRL+G, +100 gold: a dev server's test key only. A build leaves it out
    // (scripts/build.ts sets NODE_ENV to production), or anyone could buy
    // their way up the RANK BOARD and into TYCOON.
    if (process.env.NODE_ENV !== "production") {
      this.keyG = kb.addKey(Phaser.Input.Keyboard.KeyCodes.G);
      this.keyG.on(Phaser.Input.Keyboard.Events.DOWN, () => {
        if (this.keyG.ctrlKey) this.gCheatQueued = true;
      });
    }
    // N at HOME: a new look (the HOME hint says so; on touch the hint is tapped)
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.N).on(Phaser.Input.Keyboard.Events.DOWN, (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
      if (!e.repeat) this.nQueued = true;
    });
    // R at HOME: rest (the HOME hint says so), the HOME panel's REST row's
    // way in, which the panel keeps on touch alone (HomeUI's ROWS). The map
    // editor's R (back to the shipped map) acts only while the editor is
    // open, and then uiBlocking() drops this one: a press never does both.
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.R).on(Phaser.Input.Keyboard.Events.DOWN, (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
      if (!e.repeat) this.rQueued = true;
    });
    // dev tool: paint tiles and drag landmarks around, then export the result.
    // On a Mac this needs "F1, F2 as standard function keys" (or fn+F2); the
    // ?edit URL below opens the editor without any key at all.
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.F2).on(
      Phaser.Input.Keyboard.Events.DOWN,
      (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
        if (!e.repeat) this.editorQueued = true;
      },
    );
    this.panels = new FieldPanels(this, this.fieldKeys);
    // every talk, and the quit question (askQuitToTitle)
    this.dialogue = this.panels.add(new DialogueBox(this, []));
    this.shop = this.panels.add(new ShopUI(this));
    this.panels.add(new InventoryUI(this), "I");
    this.panels.add(new BestiaryUI(this), "B");
    this.rankBoard = this.panels.add(new RankingUI(this));
    this.fishing = this.panels.add(new FishingUI(this));
    this.farm = this.panels.add(new FarmUI(this));
    this.blacksmith = this.panels.add(new BlacksmithUI(this));
    this.kitchen = this.panels.add(new KitchenUI(this));
    this.home = this.panels.add(
      new HomeUI(this, {
        rest: () => this.rest(),
        cook: () => this.kitchen.open(),
        built: (level) => this.houseBuilt(level),
      }),
    );
    this.mapEditor = this.panels.add(new MapEditor(this, this.layers, level, (name, x, y) => this.moveLandmark(name, x, y)));
    // ?edit in the URL opens the editor without a keypress — a way in that
    // survives whatever swallows the hotkey (a Mac's F-keys, an IME holding
    // keydown, a stale tab from an older bundle)
    if (new URLSearchParams(window.location.search).has("edit")) this.editorQueued = true;
    this.luckyWheel = this.panels.add(new LuckyWheel(this));
    this.panels.add(new AchievementsUI(this), "A");
    this.questLog = this.panels.add(new QuestLog(this), "Q");
    this.lookPicker = this.panels.add(new LookPicker(this));
    // touch has no :q: the settings' QUIT chip runs the same save-and-quit as YES
    this.panels.add(new SettingsUI(this, () => this.quit()), "CTRL+O");

    const help = addHelpPopup(
      this,
      [
        ["HJKL", "MOVE"],
        // global keys only: one that works in one spot (the door's look key) is named by that spot's hint
        ["Z", "TALK/OK"],
        ["I", "ITEMS"],
        ["B", "BESTIARY"],
        ["A", "ACHIEVE"],
        ["Q", "QUEST"],
        ["CTRL+O", "SETTINGS"],
        ["M", "MAP"],
        ["S", "HUD STATUS"],
        ["CTRL+M", "MUTE"],
        ["ESC", "SKIP"],
        ["F2", "MAP EDIT"],
        ["CTRL+S", "SAVE"],
        [":q", "QUIT"],
        ["?", "HELP"],
      ],
      // the chain's current step, read when the popup opens: the ELDER pays
      // out and the HUNTER hires without the scene restarting
      () => objectiveLine(GameState.quest),
      () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
    );

    // key landmarks in world px, drawn over the tile map, each kind in its
    // own mark (Minimap MARKS): the four yellows (HOME, SHOP, BOUNTY BOARD,
    // ARENA) are a diamond, a square, a plus and an x
    this.minimap = new Minimap(this, level, this.player, [
      { x: HOUSE_POS.x + TILE, y: HOUSE_POS.y + TILE, color: 0xffd166, shape: "diamond" },
      { x: SHOP_POS.x, y: SHOP_POS.y, color: 0xfde047 },
      { x: NPC_POS.x, y: NPC_POS.y, color: 0x8ecbff },
      { x: CAVE_POS.x, y: CAVE_POS.y, color: 0xff5555, shape: "ring" },
      { x: RANK_BOARD_POS.x, y: RANK_BOARD_POS.y, color: 0xc084fc, shape: "plus" },
      { x: BOUNTY_BOARD_POS.x, y: BOUNTY_BOARD_POS.y, color: 0xfacc15, shape: "plus" },
      { x: GAMBLER_POS.x, y: GAMBLER_POS.y, color: 0xf472b6 },
      // in his tag's green, a square as the ELDER's, the other who hands out
      // jobs: the one keeper the map left off, though the guide sends a hero
      // to him to take a job and be paid for it (objective.ts)
      { x: HUNTER_POS.x, y: HUNTER_POS.y, color: 0x86efac },
      { x: ARENA_POS.x, y: ARENA_POS.y, color: 0xfbbf24, shape: "x" },
      { x: BLACKSMITH_POS.x, y: BLACKSMITH_POS.y, color: 0xcbd5e1 },
      { x: FOREST_POS.x, y: FOREST_POS.y, color: 0x4ade80, shape: "ring" },
      { x: SNOW_POS.x, y: SNOW_POS.y, color: 0xa5f3fc, shape: "ring" },
      { x: VOLCANO_POS.x, y: VOLCANO_POS.y, color: 0xf97316, shape: "ring" },
      { x: FISH_POS.x, y: FISH_POS.y, color: 0x38bdf8, shape: "dot" },
      { x: FARM_POS.x, y: FARM_POS.y, color: 0xa3e635 },
      // violet as the cave's stair is, in its glow's shade: the stair dot's
      // 0xc084fc is the RANK BOARD's here
      ...(abyssOpen(GameState.quest, GameState.ngPlus)
        ? [{ x: ABYSS_GATE_POS.x, y: ABYSS_GATE_POS.y, color: 0x8b5cf6, shape: "ring" as const }]
        : []),
    ]);

    // open ground: no ambient shade, full night range
    this.night = new NightOverlay(this);
    // the house's two windows light up at night and move with it in the map
    // editor: 36px either side of its centre, 8px below, in the grids' 128px
    // art, or where its drawing has them
    const drawn = landmarkMarks(houseTexture(GameState.houseLevel))?.lights;
    const windows = [-36, 36].map((dx, i) => ({
      x: HOUSE_POS.x + TILE + (drawn?.[i]?.dx ?? dx),
      y: HOUSE_POS.y + TILE + (drawn?.[i]?.dy ?? 8),
      radius: 36,
      color: 0xffc861,
      strength: 0.6,
      lamp: true,
    }));
    const lamps: TownLamp[] = windows.map((light) => this.houseLamp(light));
    for (const { landmark, light } of this.workplaceLights) {
      const { x, y } = centreOf(landmark);
      const glows = this.night.addLights([light]).map((glow) => this.track(landmark, glow));
      lamps.push({
        kind: WORKPLACES[landmark].lamp,
        at: () => centreOf(landmark),
        dx: light.x - x,
        dy: light.y - y,
        key: () => drawingOf(landmark),
        glows,
        color: light.color,
      });
    }
    this.townFx = new TownFx(this, {
      labels: this.fixedLabels,
      buildings: [
        { key: () => houseTexture(GameState.houseLevel), at: houseCentre, image: this.houseImage, smokes: "house" },
        ...[...this.workplaceImages].map(([landmark, image]) => ({
          key: () => drawingOf(landmark),
          at: () => centreOf(landmark),
          image,
          smokes: landmark === "NPC_POS" ? ("house" as const) : landmark === "BLACKSMITH_POS" ? ("forge" as const) : undefined,
        })),
      ],
      lamps,
      signs: this.signs,
      forge: {
        hearth: () => {
          const { dx, dy } = workplaceOf("BLACKSMITH_POS").hearth ?? { dx: 0, dy: 0 };
          const { x, y } = centreOf("BLACKSMITH_POS");
          return { x: x + dx, y: y + dy };
        },
        anvil: () => ({ x: BLACKSMITH_POS.x + TILE, y: BLACKSMITH_POS.y }),
        smith: this.keepers.get("BLACKSMITH")?.sprite,
      },
      level,
      roads: {
        cave: () => CAVE_POS,
        gate: abyssOpen(GameState.quest, GameState.ngPlus) ? () => ABYSS_GATE_POS : undefined,
        exits: (
          [
            ["forest", FOREST_POS],
            ["snow", SNOW_POS],
            ["volcano", VOLCANO_POS],
          ] as const
        ).map(([to, pos]) => ({ to, at: () => pos, ...inwardOf(pos) })),
      },
      board: () => BOUNTY_BOARD_POS,
      crops: this.cropSprites,
      flowers: this.flowers,
      folk: {
        keepers: this.keepers,
        villagers: () => this.villagers.talkTargets(),
        hero: this.player,
        quiet: () => this.uiBlocking() || this.fieldKeys.leaving(),
      },
    });
    if (GameState.houseLevel >= BEDS_LEVEL) this.lightBeds();

    this.hud = new StatusHud(this);
    // on the first visit of a new season, after the arrival fade like the
    // town event's toast, queued with it
    this.announceSeason(EVENT_TOAST_DELAY);
    // built again for a new season (turnSeason, or a night slept into one):
    // the map as the hero left it, and the waking a rest ends in
    if (data?.mapOpen) this.minimap.toggle();
    if (data?.rested) {
      this.cameras.main.fadeIn(400, 0, 0, 0);
      this.restedNote();
    }

    // An edited map silently outranks the code, which reads as "my changes
    // didn't deploy" — say so on screen instead, and say how to undo it.
    if (hasMapOverride()) {
      const note = this.add
        // top right, under the HUD: the bottom left is the minimap's and the
        // bottom middle the HOME hint's (the dialogue box's place).
        // Below a two-line toast (y 100..152): level with the toast line, a
        // long one ran into it ("MARKET DAY! SHOP PRICES ..." over "MAP
        // EDITED"). Clear of the touch menu strip (x >= 1222), outlined like
        // the other text over the map.
        .pixelText(GAME_WIDTH - 70, STATUS_HUD_TOAST_Y + 60, "MAP EDITED - F2 THEN R TO RESTORE", retroStyle(4, "#ffd166"))
        .setStroke("#1a1028", 4)
        .setOrigin(1, 0)
        .setScrollFactor(0)
        .setDepth(120);
      // A burst of achievements wraps to three lines or more (y 100..172 for
      // three, past this line's top at 160), with no bound on how many, so
      // it steps aside while a toast is up (1.3s, news 1.3s to 4.4s by its
      // length: pixelart.ts toastHold).
      const stepAside = () => note.setVisible(!toastShowing(this));
      this.events.on(Phaser.Scenes.Events.UPDATE, stepAside);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, stepAside));
    }

    if (isTouchDevice()) this.touch = new TouchControls(this);

    // a perk tier owed (perks.ts): said once a tier, not on every return
    // from a fight in the fields. 29 glyphs at the toast's 20px, 580px.
    const owed = perkDue(GameState.perks, GameState.player.level);
    if (owed && owed.level !== perkToldAt) {
      perkToldAt = owed.level;
      showToast(this, "A PERK AWAITS: SEE THE ELDER!", STATUS_HUD_TOAST_Y);
    }

    // where the hero stands, for the save the shutdown makes next
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      GameState.pos = { x: this.player.x, y: this.player.y };
    });
    saveOnShutdown(this, [this.panels, this.villagers, this.minimap, this.night, this.companionFollower, help, this.touch]);

    // Warped home: the hero blinks in (warpFx.ts), the entry grace running on
    // past it, and the keys are dropped meanwhile (FieldKeys.leaving).
    if (fromWarp) {
      this.encounterCooldown += WARP_IN_MS;
      warpIn(this, this.walk);
    }
  }

  // One place decides how an exit to another map is drawn, so the three
  // openings can't drift apart again (they had three different offsets, two
  // colours, and the CAVE's name sat below its entrance instead of above).
  // A name tag above its spot hides under the status HUD when the spot is
  // near the top of the map: the camera clamps there, so it can never scroll
  // clear. Flip the tag below the spot in that band instead. (The camera can
  // rise to show row 0 under the HUD now, but a tag there sat in the toast
  // line just under it: FARM and FISHING read into "MARKET DAY! SHOP ...".)
  private labelY(y: number, offset: number): number {
    return y - offset < STATUS_HUD_HEIGHT + 20 ? y + offset : y - offset;
  }

  private track<T extends { x: number; y: number }>(landmark: string, obj: T): T {
    const pos = EDITABLE_POS[landmark];
    this.landmarkParts.push({ name: landmark, obj, dx: obj.x - pos.x, dy: obj.y - pos.y });
    return obj;
  }

  // called by the map editor: move the landmark, everything drawn from it, and
  // the patch of ground it owns (the house block, the pond, the tilled field)
  moveLandmark(landmark: string, x: number, y: number): void {
    const pos = EDITABLE_POS[landmark];
    const footprint = LANDMARK_TILES[landmark];
    if (footprint) this.paintFootprint(footprint, pos, T_GRASS);
    pos.x = x;
    pos.y = y;
    if (footprint) this.paintFootprint(footprint, pos, footprint.tile);
    for (const part of this.landmarkParts) {
      if (part.name !== landmark) continue;
      part.obj.x = x + part.dx;
      part.obj.y = y + part.dy;
      // a static body (a prop's, the fence's) stays where it was unless told
      const body = (part.obj as { body?: unknown }).body;
      if (body instanceof Phaser.Physics.Arcade.StaticBody) body.updateFromGameObject();
    }
    // the keepers (at home while the editor is open) live where it set them down
    this.strolls.settle();
    const guard = this.keepers.get("GUARD")?.sprite;
    if (guard) this.guardPos = { x: guard.x, y: guard.y };
  }

  private paintFootprint(footprint: { cells: Array<[number, number]> }, pos: { x: number; y: number }, tile: number): void {
    const ox = Math.floor(pos.x / TILE);
    const oy = Math.floor(pos.y / TILE);
    for (const [dx, dy] of footprint.cells) {
      const tx = ox + dx;
      const ty = oy + dy;
      if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) continue;
      this.level[ty][tx] = tile;
      paintTile(this.layers, tx, ty, tile);
    }
  }

  // sprite + shadow + name tag, the shape every town NPC shares. A role with
  // a sheet (npcSheets.ts) stands in its frames, alive (it breathes, blinks
  // and talks: npcLife; and strolls: keeperRoutes), its feet NPC_FEET under
  // `pos` where its shadow is; one with art of its own (`npc-<label>`, e.g.
  // npc-elder) is drawn as it is; the rest share the plain "npc" figure (the
  // farm boy's, pale), told apart by tint.
  private addNpc(landmark: string, pos: { x: number; y: number }, label: string, tint: number, labelColor?: string): void {
    const id = npcIdOf(label);
    const look = id && npcLook(id);
    const walk = id && npcWalk(id);
    const key = `npc-${label.toLowerCase()}`;
    const own = this.textures.exists(key);
    const sprite = this.track(landmark, stand(this, this.add.sprite(pos.x, pos.y, look ? look.frames.idle : own ? key : "npc"), NPC_FEET));
    if (look) {
      sprite.setOrigin(0.5, look.originY);
      this.npcLife.add(sprite, label, look, this.keepers.size);
    } else if (!own) sprite.setTint(tint);
    const shadow = this.track(landmark, addGroundShadow(this, pos, { yOffset: NPC_FEET }));
    const at = this.tagAt(landmark, pos);
    const tag = this.track(
      landmark,
      this.add
        .pixelText(at.x, at.y, label, retroStyle(5, labelColor ?? `#${tint.toString(16).padStart(6, "0")}`))
        .setStroke("#1a1028", 4)
        .setOrigin(0.5)
        .setDepth(11),
    );
    const box = rectOf(tag);
    this.fixedLabels.push(box);
    // a tag over their own head goes with them, one on a workplace stays
    const over = !(landmark in WORKPLACES);
    if (over) this.npcTags.push({ tag: tag.setAlpha(0), sprite });
    this.keepers.set(label, { sprite, onSheet: !!look, tagBox: over ? box : undefined });
    if (!walk) return;
    const carriedTag = over ? { ...box, x: box.x - pos.x, y: box.y - pos.y } : undefined;
    this.strolls.add(sprite, {
      walk,
      talk: TALK_RADIUS,
      carried: over ? [shadow, tag] : [shadow],
      routes: (home) => this.keeperRoutes(label, home, box, carriedTag),
    });
  }

  // The ways a keeper may stroll from `home` (npcWalk.ts), read as the town
  // is now: 2 tiles off every other spot Z answers to, the exits and the
  // signposts, and clear of the workplaces, the props and the fixed tags
  // (its own, `box`, aside). East of the GUARD the FOREST sign's tag is a
  // word's space from his, so he goes west alone.
  private keeperRoutes(label: string, home: { x: number; y: number }, box: Rect, tag?: Rect): Route[] {
    const bounds = {
      level: this.level,
      avoid: [...this.talkSpots().filter((s) => s.who !== label), CAVE_POS, FOREST_POS, SNOW_POS, VOLCANO_POS, ...this.signSpots],
      zones: MONSTER_ZONES,
      labels: this.fixedLabels.filter((l) => l !== box),
      solid: this.blockers,
      tag,
    };
    return strollRoutes(({ dx, dy }) => keeperStands(home.x + dx * TILE, home.y + dy * TILE, home, bounds), KEEPER_REACH);
  }

  // Where a person's tag goes: over their head; for a keeper with a workplace
  // (WORKPLACES), centred over the building as HOME's is, just above its
  // roofline -- over the front of the art, the hearth and the counter, it
  // covered what they keep. Where the row above the building is road, it
  // drops onto the building's empty top edge instead, off the road.
  private tagAt(landmark: string, pos: { x: number; y: number }): { x: number; y: number } {
    if (!(landmark in WORKPLACES)) return { x: pos.x, y: this.labelY(pos.y, 48) };
    const place = workplaceOf(landmark as (typeof WORKPLACE_LANDMARKS)[number]);
    const top = pos.y - TILE * 2.5;
    const tx = Math.floor(pos.x / TILE);
    const above = Math.floor(top / TILE) - 1;
    const roadAbove = [tx, tx + 1].some((x) => this.level[above]?.[x] === T_PATH);
    const y = top + place.roof - TAG_CLEAR;
    return { x: pos.x + TILE / 2, y: roadAbove ? Math.max(y, top + TAG_CLEAR) : y };
  }

  // a keeper's prop on its own ground shadow, carried with them in the
  // editor; solid at its foot, like a tree trunk, so the hero walks round it
  private addProp(landmark: string, pos: { x: number; y: number }, key: string): void {
    this.track(landmark, addGroundShadow(this, pos, { w: 52, h: 16 }));
    this.track(landmark, stand(this, this.add.image(pos.x, pos.y, key)));
    this.addBlocker(landmark, pos.x, pos.y + 12, 48, 24);
  }

  // A keeper's workplace behind them (levels.ts WORKPLACE_LANDMARKS): 2x2
  // tiles on the two rows north of their tile, its left column over theirs.
  // Solid over that footprint as HOME's tiles are, not just at its foot like
  // a prop: two tiles tall, a hero walking in under its roof would stand on
  // the art. Carried with the keeper in the map editor; snowed in the winter
  // skin, its lamps lit at night.
  private addWorkplace(landmark: (typeof WORKPLACE_LANDMARKS)[number]): void {
    const { lights, hearth } = workplaceOf(landmark);
    const { x, y } = centreOf(landmark);
    this.track(landmark, addGroundShadow(this, { x, y }, { w: 120, h: 20, yOffset: 60, depth: HOUSE_DEPTH }));
    this.workplaceImages.set(landmark, this.track(landmark, this.add.image(x, y, drawingOf(landmark)).setDepth(HOUSE_DEPTH)));
    // at the art's depth, added after it so over it, under the hero (10)
    if (hearth) {
      const fire = this.track(landmark, addProp(this, HEARTH, x + hearth.dx, y + hearth.dy, HOUSE_DEPTH));
      if (hearth.opening) seenThrough(fire, hearth.opening);
    }
    this.addBlocker(landmark, x, y, TILE * 2, TILE * 2);
    for (const l of lights) {
      const light = {
        x: x + l.dx,
        y: y + l.dy,
        radius: l.radius,
        color: l.color ?? 0xffc861,
        strength: 0.55,
        lamp: true,
        pulseMs: l.pulseMs,
      };
      this.workplaceLights.push({ landmark, light });
    }
  }

  // whether a hero at (x, y), its 40x32 body's top at the sprite's middle,
  // stands more than `slack` px into one of the boxes below
  private meetsBlocker(x: number, y: number, slack = 0): boolean {
    return this.blockers.some((b) => Math.abs(x - b.x) < b.width / 2 + 20 - slack && Math.abs(y + 16 - b.y) < b.height / 2 + 16 - slack);
  }

  // an invisible static box the hero collides with (create() adds the
  // collider once the hero exists), moved along with its landmark
  private addBlocker(landmark: string, x: number, y: number, w: number, h: number): void {
    const zone = this.track(landmark, this.add.zone(x, y, w, h));
    this.physics.add.existing(zone, true);
    this.blockers.push(zone);
  }

  // The ABYSS's gate (abyss.ts) beside the cave, once the ABYSS is open: a Z
  // there asks what the cave's stair asks (askAbyssDive, in talkSpots), so a
  // dive starts from town without the walk through the cave. Its vortex
  // breathes. Solid over the whole tile as a workplace is, not just at its
  // foot as a prop is: the hero is drawn over it (10 to its 9), so one
  // behind the ring would stand on it. No lamp at night: a violet one turns
  // the faces in it violet.
  private addAbyssGate(): void {
    const pos = ABYSS_GATE_POS;
    this.track("ABYSS_GATE_POS", addGroundShadow(this, pos, { w: 56, h: 16 }));
    this.track("ABYSS_GATE_POS", this.add.image(pos.x, pos.y, "abyss-gate").setDepth(9));
    const glow = this.track("ABYSS_GATE_POS", this.add.image(pos.x, pos.y, "abyss-gate-glow").setDepth(9));
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    // the rift turning in the ring (abyssRift.ts), its middle on the vortex's:
    // over the drawn gate (9), under the hero who passes in front of it (10)
    this.track("ABYSS_GATE_POS", addAbyssRift(this, GATE_RIFT, pos.x, pos.y - 3, 9.5));
    this.addBlocker("ABYSS_GATE_POS", pos.x, pos.y, 48, TILE);
    // the cave stair's tag, in the signs' place
    const tag = this.track(
      "ABYSS_GATE_POS",
      this.add
        .pixelText(pos.x, this.labelY(pos.y, 48), "ABYSS", retroStyle(5, "#c084fc"))
        .setStroke("#1a1028", 4)
        .setOrigin(0.5)
        .setDepth(11),
    );
    this.fixedLabels.push(rectOf(tag));
    // the hero's blink out through it, and in on B1 (warpFx.ts)
    warmWarp(this);
  }

  // signpost + name tag, the shape every interactive spot shares
  // `endsAtSign`: the tag runs left from the sign's right edge rather than
  // centred over it (addMapExit)
  private addSign(landmark: string, pos: { x: number; y: number }, label: string, color: string, endsAtSign = false): void {
    const sign = this.track(landmark, stand(this, this.add.image(pos.x, pos.y, "sign")));
    // outlined like the snow field's tags: winter's snow (season.ts) is as
    // pale as the field's, and the bare colours sank into it (contrast ~1.3)
    const tag = this.track(
      landmark,
      this.add
        .pixelText(endsAtSign ? pos.x + sign.displayWidth / 2 : pos.x, this.labelY(pos.y, 48), label, retroStyle(5, color))
        .setStroke("#1a1028", 4)
        .setOrigin(endsAtSign ? 1 : 0.5, 0.5)
        .setDepth(11),
    );
    this.fixedLabels.push(rectOf(tag));
    this.signSpots.push(pos);
    this.signs.push(sign);
  }

  // An exit on the map's edge, on the last tile of the road running off it:
  // a signpost a tile in, beside the road (north of an east-west road, west
  // of a north-south one), and a chevron on the edge tile once the hero is
  // close. The arrow needs the hero, so it is added after the hero is. By a
  // north-south road the tag ends at the sign's right edge, off the road:
  // centred, the VOLCANO's (140px over a 64px sign) reached 38px over the
  // road, onto the head of a hero set down there (stepIn).
  private addMapExit(landmark: string, pos: { x: number; y: number }, name: string): void {
    const { dx, dy } = inwardOf(pos);
    const sign = { x: pos.x + dx * TILE - (dy ? TILE : 0), y: pos.y + dy * TILE - (dx ? TILE : 0) };
    this.addSign(landmark, sign, name, EXIT_LABEL_COLOR, dy !== 0);
  }

  // Two lines on a keyboard: R, then the panel's two and the look. R is one
  // act that rest() makes a rest by day and a night's sleep after 20:00 (the
  // only rest that moves the clock), so its line says it as one ("R: REST
  // SLEEP AFTER 20:00", the two set apart as a key's groups are, read as two
  // things), the comma keeping "after 20:00" off REST; at night R only
  // sleeps. Three on touch (HOME_HINT_TOUCH_W), which has no R and keeps REST
  // in the panel (HomeUI's ROWS): the same note sits under the panel's line,
  // shorter, and N is a tap on the hint itself. With a pad in use each key
  // names its button and R and N drop out, as no button sends them, R's line
  // with them (a pad on a keyboard can't rest there).
  private homeHintLines(): string {
    const night = isNight();
    return [
      keyHint(night ? "R: SLEEP UNTIL MORNING" : "R: REST, OR SLEEP AFTER 20:00", "Z: REST, COOK, BUILD"),
      ...(isTouchDevice() && !usingPad() ? [night ? "REST: SLEEP TO 06:00" : "REST OR SLEEP 20:00+"] : []),
      keyHint("Z: COOK, BUILD   N: NEW LOOK", "TAP HERE: NEW LOOK"),
    ]
      .filter((line) => line !== "")
      .join("\n");
  }

  // What the door offers, in the dialogue box's place and frame at the foot
  // of the screen while the hero stands by it (nearHouse), with HOME on the
  // box's speaker plate. It was a bubble over the house, which had to dodge
  // the HUD, the toast line and the hero's head as the camera followed the
  // hero down; fixed to the screen it dodges none of them. It takes no keys,
  // so the hero walks on with it up, and it goes while a talk (which opens in
  // its place) or a panel is up, or the town is fading out (updateHomeHint).
  private buildHomeHint(): void {
    const fixed = <T extends Phaser.GameObjects.Rectangle | PixelText>(o: T, depth: number): T => {
      o.setScrollFactor(0)
        .setDepth(HOME_HINT_DEPTH + depth)
        .setVisible(false);
      return o;
    };
    const frame = dialogueFrame();
    const border = fixed(this.add.rectangle(0, 0, 0, 0, 0x1a1028).setOrigin(0), 0);
    const box = fixed(panelFrame(this.add.rectangle(0, 0, 0, 0, 0x0b0b2b).setOrigin(0)), 1);
    const plate = fixed(this.add.rectangle(0, 0, 0, 0, 0x0b0b2b).setOrigin(0), 1);
    const trim = this.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(HOME_HINT_DEPTH + 1)
      .setVisible(false);
    const plateText = fixed(this.add.pixelText(0, 0, "HOME", retroStyle(frame.nameSize, "#ffd166")), 2);
    const text = fixed(this.add.pixelText(0, 0, "", retroStyle(HOME_HINT_SIZE, "#f5f5f5")).setLineSpacing(HOME_HINT_LINE_GAP), 2);
    // a tap on it is touch's N (nearHouse: the hint is only up there), and
    // like C is dropped under a panel and once the town is leaving
    // (FieldKeys.leaving). The frame's box, sized in layoutHomeHint.
    border
      .setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, 0, 0, 0),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      })
      .on("pointerdown", () => {
        if (this.homeHintShown && !this.uiBlocking() && !this.fieldKeys.leaving()) this.openLookPicker();
      });
    // a map tag the lines come over steps back, as under the toast
    shadeTagsUnder(this, text);
    shadeTagsUnder(this, plateText);
    this.homeHint = { border, box, plate, trim, plateText, text };
    // Phaser reuses the scene: a restart by the door (a season's turn, back
    // from the title) kept the last town's "up" and left this one hidden
    this.homeHintShown = false;
    bindKeyHint(text, () => this.homeHintLines());
    this.layoutHomeHint();
  }

  // the box sized to its lines (two; three on touch with no pad in use), its
  // foot on the dialogue box's, the plate on its top edge
  private layoutHomeHint(): void {
    const { border, box, plate, trim, plateText, text } = this.homeHint;
    const frame = dialogueFrame();
    const b = frame.border;
    const w = isTouchDevice() ? HOME_HINT_TOUCH_W : frame.right - frame.left;
    const left = GAME_WIDTH / 2 - w / 2;
    const h = text.height + 2 * HOME_HINT_PAD_Y;
    const top = frame.bottom - h;
    const textX = left + HOME_HINT_PAD_X;
    box.setPosition(left, top).setSize(w, h);
    border.setPosition(left - b, top - b).setSize(w + 2 * b, h + 2 * b);
    (border.input?.hitArea as Phaser.Geom.Rectangle | undefined)?.setTo(0, 0, w + 2 * b, h + 2 * b);
    text.setPosition(textX, top + HOME_HINT_PAD_Y);
    const plateY = top - b - frame.nameSize * PIXEL - frame.namePadTop;
    plate.setPosition(textX - frame.namePadX, plateY).setSize(plateText.width + 2 * frame.namePadX, plateText.height + frame.namePadTop);
    plateText.setPosition(textX, plateY + frame.namePadTop);
    trim.clear();
    drawTalkPlate(trim, plate.x, plate.y, plate.width, plate.height);
    this.homeHintLaid = text.text;
  }

  private openLookPicker(): void {
    this.player.setVelocity(0, 0);
    this.lookPicker.open(GameState.heroLook, (look) => {
      if (look === null || look === GameState.heroLook) return;
      GameState.heroLook = look;
      bakeHero(this, look);
      GameState.save();
    });
  }

  private nearHouse(): boolean {
    const dx = this.player.x - (HOUSE_POS.x + TILE);
    const dy = this.player.y - (HOUSE_POS.y + 2 * TILE);
    return dx * dx + dy * dy <= 144 * 144;
  }

  private updateHomeHint(): void {
    const shown = this.nearHouse() && !this.uiBlocking() && !this.fieldKeys.leaving();
    const { text } = this.homeHint;
    if (shown) {
      // dusk or dawn can pass while the hero stands by the door (a pad's
      // press rewrites the keys on its own: bindKeyHint)
      if (text.text !== this.homeHintLines()) bindKeyHint(text, () => this.homeHintLines());
      if (text.text !== this.homeHintLaid) this.layoutHomeHint();
    }
    if (shown === this.homeHintShown) return;
    this.homeHintShown = shown;
    const parts = Object.values(this.homeHint);
    this.tweens.killTweensOf(parts);
    for (const part of parts) part.setVisible(shown).setAlpha(shown ? 0 : 1);
    if (shown) this.tweens.add({ targets: parts, alpha: 1, duration: 160 });
  }

  private enterDungeon(): void {
    if (this.enteringDungeon) return;
    this.enteringDungeon = true;
    walkOut(this, this.player, () => this.scene.start("Dungeon"));
  }

  private enterForest(): void {
    if (this.enteringForest) return;
    this.enteringForest = true;
    // {} rather than nothing: Phaser keeps the last start's data when the
    // next passes none, and a forest last built for a season's turn would
    // set the hero back where they stood then, untitled
    walkOut(this, this.player, () => this.scene.start("Forest", {}));
  }

  private enterSnow(): void {
    if (this.enteringSnow) return;
    this.enteringSnow = true;
    walkOut(this, this.player, () => this.scene.start("Snow"));
  }

  private enterVolcano(): void {
    if (this.enteringVolcano) return;
    this.enteringVolcano = true;
    walkOut(this, this.player, () => this.scene.start("Volcano"));
  }

  // resets forestOverlapActive once the player is a full tile clear of the
  // entrance, so stepping back in re-triggers the forest zone
  private updateForestGate(): void {
    if (!this.forestOverlapActive) return;
    if (Math.abs(this.player.x - FOREST_POS.x) > TILE || Math.abs(this.player.y - FOREST_POS.y) > TILE) {
      this.forestOverlapActive = false;
    }
  }

  // Growth is shown on the field itself: a sprout first, then the young plant
  // (green, smaller), then the ripe one, each its own texture drawn at the
  // size it shows at 1x (art/props.ts), so a cell stays 2px; the town once
  // scaled one texture to 0.7 and 0.85 and tinted it. Cheap enough to redo
  // every frame — four sprites, and Phaser skips a setTexture to the texture
  // already set.
  private updateCrops(): void {
    for (let i = 0; i < FARM_PLOTS; i++) {
      const plot = GameState.farm[i];
      const sprite = this.cropSprites[i];
      if (!plot) {
        sprite.setVisible(false);
        continue;
      }
      const grown = cropProgress(plot);
      sprite.setVisible(true);
      const picture = grown < 0.4 ? "crop-sprout" : grown < 1 ? `crop-${plot.crop}-young` : `crop-${plot.crop}`;
      // its own picture only as it changes: the wind has it lean in others (townPlants.ts)
      if (sprite.getData("picture") !== picture) sprite.setTexture(picture).setData("picture", picture);
    }
  }

  // same fix as updateForestGate, for the snow pass's sealed-entrance dialogue
  private updateSnowGate(): void {
    if (!this.snowOverlapActive) return;
    if (Math.abs(this.player.x - SNOW_POS.x) > TILE || Math.abs(this.player.y - SNOW_POS.y) > TILE) {
      this.snowOverlapActive = false;
    }
  }

  // and again for the volcano's
  private updateVolcanoGate(): void {
    if (!this.volcanoOverlapActive) return;
    if (Math.abs(this.player.x - VOLCANO_POS.x) > TILE || Math.abs(this.player.y - VOLCANO_POS.y) > TILE) {
      this.volcanoOverlapActive = false;
    }
  }

  // true while a modal panel owns input — every place that checks this must
  // use this method instead of listing the panels itself, and every panel
  // goes in through this.panels.add(), or a newly added panel silently stops
  // blocking (this happened once already: overlap callbacks kept a stale copy
  // of this check and missed BestiaryUI).
  private uiBlocking(): boolean {
    return this.panels.blocking();
  }

  // The day only counts as announced once the toast is handed over: a Town
  // restart during the delay (a battle) drops this timer, and update() then
  // schedules it again. showToast queues it behind any toast already up (an
  // achievement claimed on arrival) rather than cutting that off.
  private announceEvent(day: number, text: string): void {
    this.eventToastPending = false;
    // a panel opened during the delay; update() retries once it closes
    if (this.uiBlocking()) return;
    announcedDay = day;
    showToast(this, text, STATUS_HUD_TOAST_Y);
  }

  update(_time: number, delta: number): void {
    GameState.minutes += (delta / 1000) * GameState.timeSpeed;

    // A town event is announced once a day (econDay, the day the event itself
    // goes by): on the first arrival that day, or when the clock (or a rest)
    // turns the day over here. Held back while a panel is up so it doesn't
    // land on one. Its longest line, "FISHING DERBY! POND CATCHES PAY x1.5
    // TODAY", is 42 x 20 = 840px (x 220..1060) under the HUD, clear of the
    // touch menu strip (x>=1222). Not before the first win: a new game has
    // 0 G, so a sale, a derby, a harvest or a kinder wheel is nothing to it
    // yet, and every new game is day 0, a MARKET DAY, said in its first two
    // seconds over the goal (SLIMES 0/5). Held, it comes on the walk back
    // from that fight, the same day.
    const day = econDay();
    if (day !== announcedDay && GameState.battles > 0 && !this.eventToastPending && !this.uiBlocking()) {
      const event = eventToday();
      if (!event) {
        announcedDay = day;
      } else {
        this.eventToastPending = true;
        this.time.delayedCall(EVENT_TOAST_DELAY, () => this.announceEvent(day, event.toast));
      }
    }

    const night = isNight();
    if (night !== this.wasNight) {
      this.wasNight = night;
      if (night) this.spawnNightWisp(true);
      else this.removeNightWisp();
    }
    this.updateStatus();
    this.updateDayNight();
    this.updateHomeHint();
    this.updateForestGate();
    this.updateSnowGate();
    this.updateVolcanoGate();
    this.updateCrops();
    if (this.editorQueued) {
      this.editorQueued = false;
      // F2 is handled ahead of the uiBlocking() gate, so it would otherwise
      // open the editor right over the journal
      if (this.questLog.isActive()) this.questLog.close();
      // everyone at their places, where the editor finds and moves them
      this.strolls.goHome();
      this.mapEditor.toggle();
    }
    this.minimap.update();

    if (process.env.NODE_ENV !== "production" && this.gCheatQueued) {
      this.gCheatQueued = false;
      const gained = GameState.gainGold(100);
      GameState.save();
      this.flashNote(`+${gained}G (CHEAT)`);
    }

    this.toasts.update(delta);

    this.fieldKeys.takeSystemKeys(this.hud);

    // saved and on the way to the title (quit), or fading out to the new
    // season (turnSeason): nothing else moves. The roamers are kept to their
    // boxes, as under a panel: left on their last velocity they walked off
    // across the map until the title came
    if (this.quitting || this.turningSeason) {
      wanderRoamers(this.roamers, delta);
      return;
    }

    this.fieldKeys.takeQuitKey(
      this.dialogue,
      () => this.uiBlocking(),
      () => this.quit(),
    );

    this.fieldKeys.takeMapKey(this.minimap, () => this.uiBlocking());

    if (this.uiBlocking()) {
      // (N too: one pressed inside the look picker reopened it as it shut;
      // and R, the map editor's own key while it is open)
      this.zQueued = this.nQueued = this.rQueued = false;
      this.walk.halt();
      this.panels.update();
      wanderRoamers(this.roamers, delta);
      // the town keeps living behind a panel; whoever is talking stands still
      this.villagers.update(delta, this.player, this.dialogue.isActive());
      return;
    }

    // The clock moved the town into a new season while the hero stood in it:
    // not under a panel or a talk (above), nor while a fight, a rest or
    // another map is already fading the screen out (encounterCooldown covers
    // the fight's fade, and the entry grace). A new look of the ground
    // (seasonLook) builds the town again; spring into summer, the same
    // ground, only brings the news.
    const leaving = this.resting || this.enteringDungeon || this.enteringForest || this.enteringSnow || this.enteringVolcano;
    const season = seasonToday();
    if (season !== this.season && !leaving && this.encounterCooldown <= 0) {
      if (seasonLook("town", season) !== seasonLook("town", this.season)) {
        this.turnSeason();
        return;
      }
      this.season = season;
      this.announceSeason();
    }

    if (this.panels.takeOpenKey()) return;

    // N, R and Z are dropped once the town is leaving, as :q is
    // (FieldKeys.leaving): in a fight's fade they opened the look picker or a
    // talk under the battle
    if (this.nQueued) {
      this.nQueued = false;
      if (this.nearHouse() && !this.fieldKeys.leaving()) {
        this.openLookPicker();
        return;
      }
    }
    if (this.rQueued) {
      this.rQueued = false;
      if (this.nearHouse() && !this.fieldKeys.leaving()) {
        this.rest();
        return;
      }
    }

    if (this.zQueued) {
      this.zQueued = false;
      if (!this.fieldKeys.leaving() && this.tryTalk()) return;
    }

    const moving = this.walk.step();
    wanderRoamers(this.roamers, delta);
    this.villagers.update(delta, this.player, this.dialogue.isActive());
    this.checkEncounter(delta, moving);
  }

  private flashNote(text: string): void {
    const n = this.add
      .pixelText(this.player.x, this.player.y - 52, text, retroStyle(6, "#ffd166"))
      .setOrigin(0.5)
      .setDepth(120);
    this.tweens.add({
      targets: n,
      y: n.y - 40,
      alpha: 0,
      duration: 900,
      onComplete: () => n.destroy(),
    });
  }

  // YES to the quit question, or the settings' QUIT chip on touch
  private quit(): void {
    this.quitting = true;
    // same pos the SHUTDOWN handler would record, so what SAVED reports is
    // already the complete state
    GameState.pos = { x: this.player.x, y: this.player.y };
    saveAndQuit(this);
  }

  private updateDayNight(): void {
    this.night.update();
  }

  private updateStatus(): void {
    this.hud.update();
  }

  // Every fixed spot Z answers to. Also what the villagers steer clear of, so
  // the two can't drift apart. `who`: the keeper whose place it is, by its
  // tag's label.
  private talkSpots(): Array<{ x: number; y: number; who?: string; run: () => void }> {
    return [
      { x: NPC_POS.x, y: NPC_POS.y, who: "ELDER", run: () => this.startElderDialogue() },
      {
        who: "SHOP",
        x: SHOP_POS.x,
        y: SHOP_POS.y,
        run: () => {
          Sfx.buy();
          this.shop.open();
        },
      },
      {
        who: "GUARD",
        x: this.guardPos.x,
        y: this.guardPos.y,
        run: () => {
          const q = GameState.quest;
          this.dialogue.start(
            q.bossDefeated
              ? ["The path to the forest is open.", "Its keeper, the MOSS GOLEM, went mad.", "Be wary, hero!"]
              : ["The forest is sealed.", "Defeat the KING SLIME first!"],
            "GUARD",
          );
        },
      },
      { x: HUNTER_POS.x, y: HUNTER_POS.y, who: "HUNTER", run: () => this.startHunterDialogue() },
      { x: HOUSE_POS.x + TILE, y: HOUSE_POS.y + 2 * TILE, run: () => this.homeChoice() },
      {
        x: RANK_BOARD_POS.x,
        y: RANK_BOARD_POS.y,
        run: () => {
          Sfx.buy();
          this.rankBoard.open();
        },
      },
      { x: BOUNTY_BOARD_POS.x, y: BOUNTY_BOARD_POS.y, run: () => this.startBountyDialogue() },
      {
        x: FISH_POS.x,
        y: FISH_POS.y,
        run: () => {
          Sfx.buy();
          this.fishing.open();
        },
      },
      {
        x: FARM_POS.x,
        y: FARM_POS.y,
        run: () => {
          Sfx.buy();
          this.farm.open();
        },
      },
      {
        who: "GAMBLER",
        x: GAMBLER_POS.x,
        y: GAMBLER_POS.y,
        run: () => {
          Sfx.buy();
          this.luckyWheel.open();
        },
      },
      { x: ARENA_POS.x, y: ARENA_POS.y, who: "ARENA", run: () => this.startArenaDialogue() },
      {
        who: "BLACKSMITH",
        x: BLACKSMITH_POS.x,
        y: BLACKSMITH_POS.y,
        run: () => {
          Sfx.buy();
          this.blacksmith.open();
        },
      },
      ...(abyssOpen(GameState.quest, GameState.ngPlus)
        ? [
            {
              x: ABYSS_GATE_POS.x,
              y: ABYSS_GATE_POS.y,
              run: () =>
                askAbyssDive(this, this.walk, this.dialogue, () => {
                  this.enteringDungeon = true;
                }),
            },
          ]
        : []),
    ];
  }

  // The keeper explains the gauntlet and asks under the last page (the
  // dialogue's choices: FIGHT, or LEAVE — which ESC also picks). Every piece
  // is a whole sentence, so wherever the box turns the page it turns between
  // them (a touch page ended on "The TRAINING YARD: endless foes," once); the
  // question gets a page of its own on touch, where it keeps to one row over
  // the choices.
  private startArenaDialogue(): void {
    if (!arenaOpen()) {
      this.dialogue.ask(
        [
          "The ARENA is shut.",
          "Beat the KING SLIME, then come back!",
          "The TRAINING YARD is open: endless foes, infinite HP/MP.",
          "TRAIN?",
        ],
        "ARENA",
        ["TRAIN", "LEAVE"],
        (i) => {
          if (i === 0) this.startPractice();
        },
      );
      return;
    }
    const lineup = arenaLineup();
    this.dialogue.ask(
      [
        `${lineup.length} ${lineup.length === 1 ? "boss" : "bosses"} you've beaten, back to back.`,
        "No running!",
        `Items are allowed, and you heal ${Math.round(ARENA_RECOVER_PCT * 100)}% between bouts.`,
        `Your best run: ${GameState.arenaBest} won.`,
        "The TRAINING YARD: endless foes, infinite HP/MP, no loot.",
        "ARENA OR TRAINING?",
      ],
      "ARENA",
      ["ARENA", "TRAIN"],
      (i) => {
        if (i === 0) this.startArena();
        else if (i === 1) this.startPractice();
      },
      // ESC leaves: the picks are 0 and 1
      2,
    );
  }

  // the keeper's yes: straight into the first bout behind the same fade an
  // encounter uses; BattleScene carries the run from there (see arena.ts)
  private startArena(): void {
    // No encounterCooldown check: that grace is for random encounters, and
    // here it silently swallowed an explicit FIGHT picked within the first
    // seconds in town. It's still raised below, so nothing ambushes the fade.
    const run: ArenaRun = { lineup: arenaLineup(), round: 0, purse: 0 };
    this.player.setVelocity(0, 0);
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    Sfx.boss();
    askCuts(run.lineup[0]);
    encounterOut(this.cameras.main, 300, () => {
      this.scene.start("Battle", { enemy: run.lineup[0], from: "Town", arena: run });
    });
  }

  // the keeper's TRAIN: foes without end, picked by the player's EXIT alone
  // (practice.ts); the same fade as the arena's
  private startPractice(): void {
    this.player.setVelocity(0, 0);
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    Sfx.boss();
    const run = startPracticeRun();
    askCuts(practiceEnemy(0));
    encounterOut(this.cameras.main, 300, () => {
      this.scene.start("Battle", { enemy: practiceEnemy(0), from: "Town", practice: run });
    });
  }

  // NPCs on the main road sit 3 tiles (192px) apart, closer than 2x the 120px
  // talk radius (240px) — their radii overlap in a ~24px band. Picking the
  // nearest candidate (instead of the first one whose radius contains the
  // player) makes standing in that band resolve to whichever NPC is actually
  // closest, not whichever happens to be checked first. The villagers join
  // the same pick at wherever they are walking right now, and a keeper off on
  // a stroll (npcWalk.ts) answers both there and at its place, whichever is
  // nearer: a hero at the counter is served, and turned to, all the same.
  // A villager's favor comes first (favors.ts): offered with a YES/NO, its
  // progress with a hint while it's open, paid when it's met — handing over
  // pieces from the bag asks first. Otherwise, or once the chain is done or
  // waits on a region, just a hint. villagers.talk() also stops the walker
  // and turns it to the hero. Lines stay within the touch box's 42 glyphs.
  private talkToVillager(index: number, key: VillagerKey, name: string): void {
    const hint = this.villagers.talk(index, this.player.x);
    const step = favorStep(key);
    const status = favorStatus(key);
    if (!step || status === "done" || status === "locked") {
      this.dialogue.start(hint, name);
      return;
    }
    if (status === "offer") {
      this.dialogue.ask([...step.talk, "Will you help me?"], name, ["YES", "NO"], (i) => {
        if (i !== 0) return;
        acceptFavor(key);
        GameState.save();
        this.dialogue.start(["Thank you, hero!", "Come see me by day when it's done."], name);
      });
      return;
    }
    const { have, need } = favorProgress(key);
    if (status === "open") {
      this.dialogue.start([`How is it going? ${Math.min(have, need)}/${need}`, ...hint], name);
      return;
    }
    const pay = () => {
      const paid = completeFavor(key);
      if (!paid) return;
      if (paid === "full") {
        this.dialogue.start(["Your purse is too full.", "Come back with room."], name);
        return;
      }
      Sfx.buy();
      GameState.save();
      // the chain's last ELIXIR is handed over as the ELDER's are, and a bag
      // at its cap says what came instead (bagLines)
      this.dialogue.start(
        [
          "Thank you, hero!",
          `Take ${paid.gold} gold.`,
          ...(paid.elixir ? ["And this ELIXIR.", "That's all I needed.", "Thanks!"] : []),
          ...this.bagLines(paid.bag),
        ],
        name,
      );
    };
    if (step.takes) {
      const pieces = `${step.need} ${materialNameOf(step.takes)}`;
      this.dialogue.ask([`You have ${pieces}!`, "Will you hand it over?"], name, ["YES", "NO"], (i) => {
        if (i === 0) pay();
      });
      return;
    }
    pay();
  }

  private tryTalk(): boolean {
    // a treasure map's X (ui/TreasureDig.ts) first: spots keep 2 tiles clear
    // of every talk spot, but a villager can wander up to one
    if (this.treasure.tryDig()) return true;
    const dist2 = (x: number, y: number): number => {
      const dx = this.player.x - x;
      const dy = this.player.y - y;
      return dx * dx + dy * dy;
    };
    const candidates: ReturnType<TownScene["talkSpots"]> = [
      ...this.talkSpots(),
      ...this.villagers.talkTargets().map((v) => ({
        x: v.x,
        y: v.y,
        run: () => this.talkToVillager(v.index, v.key, v.name),
      })),
    ];
    let best: { d: number; keeper?: { sprite: Phaser.GameObjects.Sprite; onSheet: boolean }; run: () => void } | null = null;
    for (const c of candidates) {
      const keeper = c.who ? this.keepers.get(c.who) : undefined;
      const d = Math.min(dist2(c.x, c.y), keeper ? dist2(keeper.sprite.x, keeper.sprite.y) : Number.POSITIVE_INFINITY);
      if (d <= TALK_RADIUS * TALK_RADIUS && (!best || d < best.d)) best = { d, keeper, run: c.run };
    }
    if (!best) return false;
    // a fixed NPC turns to the hero, the way a villager does
    if (best.keeper) turnTo(best.keeper.sprite, this.player.x, best.keeper.onSheet);
    best.run();
    return true;
  }

  // HOME's Z: its panel (ui/HomeUI.ts) — rest, the kitchen, or build on
  private homeChoice(): void {
    this.home.open();
  }

  // a new extension (home.ts): the house redrawn as it now stands, its snow
  // or leaves with it, and the dormer lit at night once there is one
  private houseBuilt(level: number): void {
    this.houseImage.setTexture(houseTexture(level));
    // the season the town was built in: a new one's comes with the next build
    const cover = houseCover(level, seasonLook("town", this.season));
    if (cover) this.houseCover?.setTexture(cover);
    if (level === BEDS_LEVEL) this.lightBeds();
  }

  // what the FEATHER BEDS' house has more to light: its dormer window, 24px
  // above the house's centre or where its drawing has it (the last of its
  // lamps), and the lanterns by the door, which only the drawing has
  private lightBeds(): void {
    const { lights, lanterns = [] } = landmarkMarks(houseTexture(BEDS_LEVEL)) ?? {};
    const { x, y } = houseCentre();
    const light = { color: 0xffc861, lamp: true };
    const { dx, dy } = lights?.[2] ?? { dx: 0, dy: -24 };
    this.townFx.addLamp(this.houseLamp({ x: x + dx, y: y + dy, radius: 24, strength: 0.5, ...light }));
    for (const at of lanterns)
      this.townFx.addLamp(this.houseLamp({ x: x + at.dx, y: y + at.dy, radius: 20, strength: 0.45, ...light }, "lantern"));
  }

  // a lamp of the house, its glow in the night and its light in the town's own (townFx.ts)
  private houseLamp(light: NightLight, kind: LampKind = "window"): TownLamp {
    const { x, y } = houseCentre();
    return {
      kind,
      at: houseCentre,
      dx: light.x - x,
      dy: light.y - y,
      key: () => houseTexture(GameState.houseLevel),
      glows: this.night.addLights([light]).map((glow) => this.track("HOUSE_POS", glow)),
      color: light.color,
    };
  }

  private rest(): void {
    if (this.resting) return;
    this.resting = true;
    this.player.setVelocity(0, 0);
    Sfx.night();
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      GameState.player.hp = GameState.effMaxHp();
      GameState.player.mp = GameState.player.maxMp;
      // the FEATHER BEDS (home.ts): the next battle opens with WARD up
      if (GameState.houseLevel >= BEDS_LEVEL) GameState.rested = true;
      // Only a night's sleep moves the clock: to the next 06:00, which past
      // midnight is the same day's. A daytime rest used to jump to the next
      // dawn as well, and with crops timed on GameState.minutes that made
      // plant -> rest -> harvest a ~15s loop worth ~150k G an hour. A night
      // slept through still grows the night crops (cropGrowth counts it).
      if (isNight()) {
        const dawn = Math.floor(GameState.minutes / 1440) * 1440 + 360;
        GameState.minutes = GameState.minutes < dawn ? dawn : dawn + 1440;
      }
      GameState.save();
      // slept into a new season's look: the screen is dark already, so wake
      // in the town built again for it (create() fades in and says RESTED)
      if (seasonLook("town") !== seasonLook("town", this.season)) {
        this.scene.restart({ mapOpen: this.minimap.isVisible(), rested: true });
        return;
      }
      this.hud.forceRefresh();
      this.cameras.main.fadeIn(400, 0, 0, 0);
      this.resting = false;
      this.restedNote();
    });
  }

  // "AUTUMN HAS COME!" (16 x 20 = 320px) once per season (seasonNews), and
  // saved on the spot: the season last announced rides in the save, and one
  // shown after the last save came round again on a reload. Without the
  // SAVED toast, as for an achievement's save.
  private announceSeason(delay = 0): void {
    const news = seasonNews();
    if (!news) return;
    this.toasts.quietSave();
    this.time.delayedCall(delay, () => showToast(this, news, STATUS_HUD_TOAST_Y));
  }

  private restedNote(): void {
    const note = this.add
      .pixelText(GAME_WIDTH / 2, GAME_HEIGHT / 2, "RESTED! HP/MP FULL", retroStyle(8, "#ffd166"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(120);
    this.tweens.add({
      targets: note,
      y: GAME_HEIGHT / 2 - 60,
      alpha: 0,
      delay: 800,
      duration: 600,
      onComplete: () => note.destroy(),
    });
  }

  // Everything the season changes is picked in create(): the ground's skin,
  // the snow on the house and the workplaces, the meadow's flowers, the
  // footprints, the air (Ambient) and the minimap's colours. So rather than
  // repaint each, fade out and build the town again where the hero stands
  // (GameState.pos, saved on shutdown), which also brings the season's news.
  // The roamers are rolled afresh, as after any fight.
  private turnSeason(): void {
    this.turningSeason = true;
    // the roamers still wander (update) and would start a fight on contact
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    this.walk.idle();
    this.cameras.main.fadeOut(SEASON_FADE, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      // never without data: a restart with none replays the last, and a town
      // entered { fromForest } would set the hero back at the lane
      this.scene.restart({ mapOpen: this.minimap.isVisible() });
    });
  }

  // A perk tier the hero is owed (perks.ts), asked before anything else the
  // ELDER has to say: the pair on one row ("TAMER: BONDING x2. PACK: ALLY
  // ATK+20%." is 38 of a touch question's 42 glyphs), then a YES/NO on the
  // one picked, since it is for good and ESC takes a question's last choice
  // ("TAKE VIGOR FOR GOOD?" is 20). More than one owed (an old save, a hero
  // who stayed away) are asked one after another.
  // The asking ends at the last tier taken or at a NO, and the talk then goes
  // straight on to a reward still owed (elderOwes): the perks come due at Lv4, 8,
  // ... and the bosses are meant for Lv6, 12, 18, 24, so a hero back from a
  // boss was nearly always asked a perk alone and had to talk again, under a
  // SEE ELDER, for the boss's gold and where to go next. Not through
  // startElderDialogue(), which would ask a NO'd tier again, and not to a talk
  // with nothing to give (it would tack the RECALL question on to a perk).
  // The "PERK: X!" toast waits under the talk (the box never shuts between).
  private offerPerk(): boolean {
    const tier = perkDue(GameState.perks, GameState.player.level);
    if (!tier) return false;
    const [a, b] = tier.pair.map((k) => PERKS[k]);
    const intro = "You have grown, hero. Choose your path.";
    const done = () => {
      if (this.elderOwes()) this.elderReport();
    };
    this.dialogue.ask([intro, `${a.name}: ${a.effect}. ${b.name}: ${b.effect}.`], "ELDER", [a.name, b.name], (i) => {
      const key: PerkKey = tier.pair[i === 0 ? 0 : 1];
      this.dialogue.ask([`TAKE ${PERKS[key].name} FOR GOOD?`], "ELDER", ["YES", "NO"], (yes) => {
        if (yes !== 0) {
          done();
          return;
        }
        GameState.takePerk(key);
        this.toasts.quietSave();
        Sfx.levelup();
        // "PERK: VIGOR!" is 12 glyphs
        showToast(this, `PERK: ${PERKS[key].name}!`, STATUS_HUD_TOAST_Y);
        if (!this.offerPerk()) done();
      });
    });
    return true;
  }

  private startElderDialogue(): void {
    if (this.offerPerk()) return;
    this.elderReport();
  }

  // Whether elderReport() would hand something over: the same tests in the
  // same order as its reward branches, stopping where a talk with no reward
  // comes first (before the KING SLIME, before the MOSS GOLEM). A new reward
  // there goes here too.
  private elderOwes(): boolean {
    const q = GameState.quest;
    if (!q.slimeReward && q.slimes >= 5) return true;
    if (!q.bossDefeated) return false;
    if (!q.finalReward) return true;
    if (!q.forestBoss) return false;
    if (!q.forestReward) return true;
    if (!q.snowReward && q.snowBoss) return true;
    if (!q.volcanoReward && q.volcanoBoss) return true;
    return !q.bestiaryReward && allSpeciesCaught(GameState.caught);
  }

  // What the ELDER says once no perk is owed: a reward with the next errand,
  // or else where the quest stands.
  private elderReport(): void {
    const q = GameState.quest;
    if (!q.slimeReward && q.slimes >= 5) {
      q.slimeReward = true;
      const gained = GameState.gainGold(30);
      Sfx.buy();
      // and the next errand with it, so the reward isn't a dead end
      const next = q.bossDefeated ? [] : ["They came fleeing the cave.", "A KING SLIME swells there, down the road!"];
      this.dialogue.start(["Well done, hero!", "That thins the swarm.", `Take these ${gained} gold!`, ...next], "ELDER");
      return;
    }
    if (!q.bossDefeated) {
      // on HARD MODE the ELDER knows the hero, and warns the beasts have grown
      // (GameState.enemyScale) before the same first errand as ever. A first
      // talk can be a first meeting, so no "welcome back"
      const greeting =
        GameState.ngPlus > 0 ? ["You again, hero?", "The beasts have grown fiercer since your last journey."] : ["Welcome, hero!"];
      // the slime hunt only until it's reported
      const errand = q.slimeReward
        ? ["The cave runs warm.", "A KING SLIME feeds on it.", "Fell it, down the road!"]
        : ["The ground grows warm, and slimes swarm the grass.", "Hunt 5 of them.", "Then face the KING SLIME in the cave down the road!"];
      this.dialogue.start([...greeting, ...errand], "ELDER");
      return;
    }
    if (!q.finalReward) {
      q.finalReward = true;
      const gained = GameState.gainGold(100);
      Sfx.buy();
      // the TROLL KING (TownScene's roaming giant) walks the meadows from
      // the KING SLIME's fall on (spawnMonsters), and hits harder than it did
      // Every string here is a whole sentence, so wherever the box turns the
      // page (4 rows of 60 glyphs, 42 on touch) it turns between sentences.
      const troll = q.trollDefeated ? [] : ["A TROLL KING fled here.", "RUN until you're strong!"];
      this.dialogue.start(
        [
          "You are our hero!",
          "The KING SLIME is gone.",
          `Take this ${gained} gold!`,
          "Yet a heat below fed it.",
          "Now that heat creeps east.",
          "The woods' keeper is mad.",
          ...troll,
          "Ask the GUARD out east.",
        ],
        "ELDER",
      );
      return;
    }
    if (!q.forestBoss) {
      this.dialogue.start(["The heat creeps east.", "The woods' keeper is mad.", "Ask the GUARD out east."], "ELDER");
      return;
    }
    if (!q.forestReward) {
      q.forestReward = true;
      // The MYTHRIL SWORD is the shop's from the KING SLIME on (320G), and a
      // HARD MODE hero keeps theirs, so one already owned (worn counts: the
      // inventory holds what is worn) makes way for the EMBER RING the snow's
      // freezing calls for, the shop's from this fall on; one owned too, for
      // the ring's price in gold.
      const inv = GameState.inventory;
      const gear = inv.mythrilSword === 0 ? "mythrilSword" : inv.emberRing === 0 ? "emberRing" : null;
      if (gear) GameState.gainItem(gear);
      const ringPrice = SHOP_ITEMS.find((s) => s.invKey === "emberRing")?.price ?? 0;
      const gained = GameState.gainGold(gear ? 200 : 200 + ringPrice);
      Sfx.buy();
      // Whole sentences, so a page turns between them; the longest take,
      // "Take this 200 gold and a MYTHRIL SWORD!", is 39 of a touch row's 42.
      // The pass thaws with this fall (the town's snow gate), and the ending
      // has just said a cold wind blows from it.
      const take =
        gear === "mythrilSword"
          ? `Take this ${gained} gold and a MYTHRIL SWORD!`
          : gear === "emberRing"
            ? `Take this ${gained} gold and an EMBER RING!`
            : `Take this ${gained} gold!`;
      this.dialogue.start(
        [
          "The forest is at peace!",
          "Its keeper can rest now.",
          take,
          "The snow pass has thawed, yet a cold wind blows.",
          "Its GLACIER GOLEM wakes.",
          ...(gear === "emberRing" ? ["Wear the ring against its frost."] : []),
          "Go north, hero!",
        ],
        "ELDER",
      );
      return;
    }
    if (!q.snowReward && q.snowBoss) {
      q.snowReward = true;
      const gained = GameState.gainGold(300);
      const full = this.giveItems("elixir", 2);
      Sfx.buy();
      this.dialogue.start(
        [
          "The GLACIER GOLEM, fallen?",
          "No hero did more for us.",
          `${gained} gold and 2 ELIXIRS!`,
          // its frost was what held the crater shut (see the volcano gate)
          "But its frost held a fire.",
          "Now the VOLCANO wakes.",
          "A FLAME DRAKE rises there.",
          "Go south-east. Quench it!",
          ...full,
        ],
        "ELDER",
      );
      return;
    }
    // fifth and last step of the main chain; it sits ahead of the bestiary so
    // a finished drake hunt is paid before the long catch-them-all goal
    if (!q.volcanoReward && q.volcanoBoss) {
      q.volcanoReward = true;
      const gained = GameState.gainGold(400);
      const full = this.giveItems("elixir", 3);
      Sfx.buy();
      this.dialogue.start(
        [
          "The FLAME DRAKE is slain and the mountain sleeps.",
          "No hero will ever match your legend!",
          `${gained} gold and 3 ELIXIRS!`,
          // the ABYSS opens on this fall (abyss.ts abyssOpen)
          "But the pit it rose from lies open by the cave.",
          "They call it the ABYSS.",
          ...full,
        ],
        "ELDER",
      );
      return;
    }
    if (!q.bestiaryReward && allSpeciesCaught(GameState.caught)) {
      q.bestiaryReward = true;
      const gained = GameState.gainGold(500);
      const full = this.giveItems("elixir", 3);
      // Caught out only once the volcano's beasts are, by when a hero all but
      // surely holds a MYTHRIL SHIELD or the GLACIER MAIL past it, and a second
      // sells for 160G. Owned (worn counts), it makes way for the snow's pieces
      // both of those refine with (drops.ts REFINE_MATS): a +1 (2 and 1) and a
      // start on the +2. Never a DRAKE SCALE, which keeps the DRAKE BLADE the
      // FLAME DRAKE's.
      const shield = GameState.inventory.mythrilShield === 0;
      if (shield) {
        GameState.gainItem("mythrilShield");
      } else {
        GameState.gainItem("frostScale", 3);
        GameState.gainItem("yetiFur", 2);
      }
      Sfx.buy();
      // Whole sentences, so a page turns between them; the longest,
      // "500 gold, 3 ELIXIRS and a MYTHRIL SHIELD!", is 41 of a touch row's
      // 42. A full bag's line follows the ELIXIRS it is about.
      const take = shield
        ? [`${gained} gold, 3 ELIXIRS and a MYTHRIL SHIELD!`, ...full]
        : [`${gained} gold and 3 ELIXIRS!`, ...full, "Plus 3 FROST SCALES and 2 YETI FURS!", "Let the BLACKSMITH REFINE your armor."];
      this.dialogue.start(["You caught every beast in the realm!", "A feat no hero has matched.", ...take], "ELDER");
      return;
    }
    if (!q.bestiaryReward) {
      const caught = GameState.caughtSpecies();
      this.elderTalk([
        "The forest is at peace.",
        `You have caught ${caught} of ${CATCHABLE.length} beasts.`,
        "Catch them all and I will reward you!",
      ]);
      return;
    }
    this.elderTalk(["The realm owes you everything, hero."]);
  }

  // The talks that carry no reward, once the hero has seen the ending: they
  // end by offering to recall it, the only way back to a screen that comes
  // once. Before the MOSS GOLEM falls it is the plain talk.
  private elderTalk(lines: string[]): void {
    if (!GameState.quest.forestBoss) {
      this.dialogue.start(lines, "ELDER");
      return;
    }
    this.dialogue.ask([...lines, "RECALL YOUR DEEDS?"], "ELDER", ["RECALL", "BYE"], (i) => {
      if (i !== 0) return;
      // the true end only once it has been earned; ESC takes the forest's
      if (!GameState.quest.volcanoBoss) return this.watchEnding(false);
      this.dialogue.ask(["WHICH TALE?"], "ELDER", ["FOREST", "VOLCANO"], (j) => this.watchEnding(j === 1), 0);
    });
  }

  // The ending again, from the saved run as it stands (EndingScene { replay }:
  // nothing is rewarded or saved, and it comes back here). Held like a season's
  // fade, so nothing moves while the screen goes out.
  private watchEnding(epilogue: boolean): void {
    this.turningSeason = true;
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    this.walk.idle();
    this.cameras.main.fadeOut(SEASON_FADE, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start("Ending", { epilogue, replay: true } satisfies EndingData);
    });
  }

  private startHunterDialogue(): void {
    const q = GameState.quest;
    if (!q.hunterBatsAccepted) {
      q.hunterBatsAccepted = true;
      this.dialogue.start(
        ["Psst, hero!", "The BATS in the north cave are wild of late.", "Slay 4 of them and I will pay you well."],
        "HUNTER",
      );
      return;
    }
    if (!q.hunterBatsReward) {
      if (q.batsSlain < 4) {
        this.dialogue.start([`You have felled ${q.batsSlain} of 4 bats.`, "The cave is north — keep going!"], "HUNTER");
        return;
      }
      q.hunterBatsReward = true;
      const gained = GameState.gainGold(40);
      const full = this.giveItems("potion", 2);
      Sfx.buy();
      this.dialogue.start(["4 bats down!", `Take ${gained} gold and 2 POTIONS.`, ...full], "HUNTER");
      return;
    }
    if (!q.hunterCatchAccepted) {
      q.hunterCatchAccepted = true;
      q.caughtAtAccept = GameState.caught.length;
      this.dialogue.start(
        ["Now a different job: catch any 3 beasts with CANDY.", "Fresh catches only!", "Weaken one first, then throw it."],
        "HUNTER",
      );
      return;
    }
    if (!q.hunterCatchReward) {
      const caught = Math.min(GameState.caught.length - q.caughtAtAccept, 3);
      if (caught < 3) {
        this.dialogue.start([`${caught} of 3 beasts caught.`, "Throw CANDY at a hurt one to fill the order!"], "HUNTER");
        return;
      }
      q.hunterCatchReward = true;
      const gained = GameState.gainGold(80);
      const full = this.giveItems("ether", 2);
      Sfx.buy();
      this.dialogue.start(["A fine haul!", `Take ${gained} gold and 2 ETHERS.`, ...full], "HUNTER");
      return;
    }
    if (this.silkJob()) return;
    if (!q.forestBoss) {
      this.dialogue.start(["The wilds are quieter thanks to you, hero."], "HUNTER");
      return;
    }
    if (!q.hunterYetiAccepted) {
      q.hunterYetiAccepted = true;
      this.dialogue.start(["One more job, hero: the thaw sent YETIS down the north pass.", "Slay 3 and I'll pay handsomely."], "HUNTER");
      return;
    }
    if (!q.hunterYetiReward) {
      if (q.yetisSlain < 3) {
        this.dialogue.start([`${q.yetisSlain} of 3 yetis felled.`, "The pass is north of the village."], "HUNTER");
        return;
      }
      q.hunterYetiReward = true;
      const gained = GameState.gainGold(150);
      const full = this.giveItems("hiPotion", 2);
      Sfx.buy();
      this.dialogue.start(["3 yetis down!", `Take ${gained} gold and 2 HI-POTIONS.`, ...full], "HUNTER");
      return;
    }
    // fourth job, once the GLACIER GOLEM falls and opens the volcano: a catch
    // job again, since catches are already on record (GameState.caught) and
    // a kill count would need a new BattleScene counter
    if (!q.snowBoss) {
      this.dialogue.start(["The wilds are quieter thanks to you, hero."], "HUNTER");
      return;
    }
    if (!q.hunterFireAccepted) {
      q.hunterFireAccepted = true;
      q.fireCaughtAtAccept = GameState.caught.length;
      this.dialogue.start(
        [
          "Last job, the big one: the VOLCANO's beasts fetch a fortune alive.",
          "Catch one MAGMA SLIME, FIRE IMP and SALAMANDER.",
          "Fresh catches only!",
        ],
        "HUNTER",
      );
      return;
    }
    if (!q.hunterFireReward) {
      const got = GameState.fireBeastsCaught();
      if (got.length < FIRE_BEASTS.length) {
        const missing = FIRE_BEASTS.filter((name) => !got.includes(name));
        this.dialogue.start(
          [`${got.length} of ${FIRE_BEASTS.length} fire beasts caught.`, `Still missing: ${missing.join(", ")}.`],
          "HUNTER",
        );
        return;
      }
      q.hunterFireReward = true;
      // the reward line reports what gainGold() actually credited, so a purse
      // at MAX_GOLD isn't promised gold it never got (see 6105867)
      const gained = GameState.gainGold(250);
      const full = this.giveItems("elixir", 1);
      Sfx.buy();
      this.dialogue.start(["The full set!", `Take ${gained} gold and an ELIXIR.`, "Best hunter I've ever known.", ...full], "HUNTER");
      return;
    }
    this.dialogue.start(["The wilds are quieter thanks to you, hero."], "HUNTER");
  }

  // The HUNTER's SPIDER SILK job, the forest stretch's (Lv6-12) between the
  // CATCH job and the YETIs: once the KING SLIME opens the forest, 3 SILK
  // brought in — the TALISMAN's own thread, so it asks before taking any.
  // A save that took the YETI job before this one existed gets it once that
  // chain has nothing running or due (objective.ts reads the same). Taken on,
  // it's what the HUNTER talks about until it's handed in. True when it spoke.
  private silkJob(): boolean {
    const q = GameState.quest;
    if (!q.bossDefeated || q.hunterSilkReward) return false;
    if (!q.hunterSilkAccepted) {
      if (q.hunterYetiAccepted && (!q.hunterYetiReward || (q.snowBoss && !q.hunterFireReward))) return false;
      q.hunterSilkAccepted = true;
      this.dialogue.start(
        ["A new job, hero: the forest's SPIDERS spin a fine SILK.", "Bring me 3 SPIDER SILK and I'll pay well."],
        "HUNTER",
      );
      return true;
    }
    const have = GameState.inventory.spiderSilk;
    if (have < 3) {
      this.dialogue.start([`${have} of 3 SPIDER SILK.`, "The forest's SPIDERS drop it.", "Bring 3!"], "HUNTER");
      return true;
    }
    this.dialogue.ask([`${have} SPIDER SILK!`, "Will you hand 3 over?"], "HUNTER", ["YES", "NO"], (i) => {
      // re-read: nothing should move it behind the talk, but never take
      // what isn't there
      if (i !== 0 || GameState.inventory.spiderSilk < 3) {
        this.dialogue.start(["Bring it when you're ready, hero."], "HUNTER");
        return;
      }
      GameState.inventory.spiderSilk -= 3;
      q.hunterSilkReward = true;
      const gained = GameState.gainGold(110);
      const full = this.giveItems("hiPotion", 2);
      GameState.save();
      Sfx.buy();
      this.dialogue.start(["Fine silk!", `Take ${gained} gold and 2 HI-POTIONS.`, ...full], "HUNTER");
    });
    return true;
  }

  // The board's two jobs on one talk. The kill bounty rerolls once a new
  // in-game day starts (or on first read), then shows progress, pays out a
  // finished bounty once, or says it's already been claimed — no streak or
  // partial credit, same as every other day-based gate. Then the delivery
  // (delivery.ts): materials are the BLACKSMITH's too, so they're only taken
  // on a YES under the last page (NO, or ESC, keeps them). Every line is at
  // most 42 glyphs (the touch box's row) and the delivery starts on a row of
  // its own; the longest talk — a bounty still open plus a delivery ready —
  // fills four rows ("BOUNTY: FROST MOTH 5/6 REWARD: 342 GOLD." 1 row, 2
  // with the omen's "THE OMEN FAVORS IT."; "DELIVER 4 FROST SCALE FOR 1120
  // GOLD + A BOMB. YOU HAVE 5." 2) and the question gets a page of its own
  // over the choices.
  //
  // A job done is a step up the board's ranks (boardRank.ts): the talk that
  // pays a bounty or takes a delivery says how far the next rank is, or
  // hands it over, on a row of its own after the job's lines. A rank that
  // was already waiting (a save from before the ranks) is handed over by
  // any talk, one a talk.
  //
  // A job whose gold won't all fit under MAX_GOLD asks first (purseAsk):
  // YES pays what fits and counts the job, NO leaves it as it was. Refused
  // outright, as they were, a purse at its cap stopped the ranks dead — the
  // bounty stayed up unclaimed past every day's turn (rollBountyIfStale), so
  // no new one came, and every delivery was turned away — when the ranks are
  // there for that purse (boardRank.ts "Why").
  private startBountyDialogue(): void {
    GameState.rollBountyIfStale();
    const b = GameState.bounty;
    if (!b) return;
    const d = rollDeliveryIfStale();
    const lines: string[] = [];
    // a rank already waiting comes first, before today's jobs
    const waiting = this.boardRankUp(false);
    if (b.claimed) {
      lines.push("BOUNTY CLAIMED TODAY.");
    } else if (b.have < b.need) {
      lines.push(`BOUNTY: ${b.target} ${b.have}/${b.need}`, `REWARD: ${b.reward} GOLD.`);
      // the day's omen suits it (bounties.ts OMEN_FAVOR): said in the same
      // run, 19 glyphs, a second row at most
      if (GameState.omenFavors(b)) lines.push("THE OMEN FAVORS IT.");
    } else if (GameState.gold + b.reward > MAX_GOLD) {
      // the question, then the rest of the talk (the waiting rank, the
      // delivery) as a talk of its own. NO keeps it up, past the day's turn
      // too, until there's room or a YES
      this.dialogue.ask(["BOUNTY COMPLETE!", ...this.purseAsk("CLAIM IT")], "BOUNTY BOARD", ["YES", "NO"], (i) => {
        const said = i === 0 ? this.claimBounty(b, waiting) : ["THE BOUNTY STAYS UP."];
        this.boardDelivery(d, [...said, ...waiting]);
      });
      return;
    } else {
      lines.push("BOUNTY COMPLETE!", ...this.claimBounty(b, waiting));
    }
    lines.push(...waiting);
    this.boardDelivery(d, lines);
  }

  // Pays a finished bounty, what fits under MAX_GOLD, and marks it claimed:
  // its lines, the gold and (unless a waiting rank was this talk's) how far
  // the next rank is. At the cap a YES gets no gold at all: "BOUNTY CLAIMED."
  private claimBounty(b: BountyState, waiting: string[]): string[] {
    const gained = GameState.gainGold(b.reward);
    b.claimed = true;
    const rank = waiting.length > 0 ? [] : this.boardRankUp(true);
    GameState.save();
    return [gained > 0 ? `TAKE ${gained} GOLD.` : "BOUNTY CLAIMED.", ...rank];
  }

  // The talk's delivery after `lines` (the bounty's): materials are the
  // BLACKSMITH's too, so they're only taken on a YES under the last page (NO,
  // or ESC, keeps them). Pay that won't all fit asks as the bounty does.
  private boardDelivery(d: DeliveryState, lines: string[]): void {
    if (d.done) {
      lines.push("\nDELIVERY DONE TODAY.");
    } else {
      const name = materialName(d.material);
      const reward = deliveryReward(d.material, d.need);
      // one string, so the page breaks before it, never inside it: with a
      // rank's rows ahead of it "YOU HAVE 0." was left alone on a second page
      lines.push(
        `\nDELIVER ${d.need} ${name} FOR ${reward.gold} GOLD${reward.bomb ? " + A BOMB" : ""}. YOU HAVE ${GameState.inventory[d.material]}.`,
      );
      if (canDeliver(d)) {
        const fits = deliveryFits(d);
        lines.push(...(fits ? [`HAND IN ${d.need} ${name}?`] : this.purseAsk(`HAND IN ${name}`)));
        this.dialogue.ask(lines, "BOUNTY BOARD", ["YES", "NO"], (i) => {
          if (i === 0) this.handInDelivery(d, !fits);
        });
        return;
      }
    }
    this.dialogue.start(lines, "BOUNTY BOARD");
  }

  // A job's question when its gold won't all fit: what the purse still takes,
  // then whether to do it for the BOUNTY RANK (not "RANK" alone, AGENTS.md
  // "게시판 등급"), or just "ANYWAY" at LEGEND. Touch rows (42): "YOUR PURSE
  // TAKES ONLY 9998G." 28, "YOUR PURSE TAKES NO MORE GOLD." 30, "HAND IN
  // SPIDER SILK FOR YOUR BOUNTY RANK?" 41 (a material name of 11 glyphs, the
  // longest; no count, which the DELIVER row has). The question is a page of
  // its own on touch, and can be on a keyboard too, so it names the pieces:
  // "HAND THEM IN" was left with nothing to point at.
  private purseAsk(verb: string): string[] {
    const room = Math.max(0, MAX_GOLD - GameState.gold);
    return [
      room > 0 ? `YOUR PURSE TAKES ONLY ${room}G.` : "YOUR PURSE TAKES NO MORE GOLD.",
      `${verb} ${nextBoardRank(GameState) ? "FOR YOUR BOUNTY RANK" : "ANYWAY"}?`,
    ];
  }

  // A one-time reward's items into the bag (favors.ts giveRewardItems, what
  // the bag turns away paid at the SHOP's price), and the line its talk ends on
  // when the bag was at that item's cap (itemCaps.ts).
  private giveItems(key: CappedItem, n: number): string[] {
    return this.bagLines(giveRewardItems(key, n));
  }

  // One sentence, so a page turns before it, never inside it: "BAG FULL: +300G
  // INSTEAD." 24 glyphs (25 at 4 digits), "BAG AND PURSE FULL: THE REST IS
  // LOST." 37 ("...: NONE OF IT FIT." 35 when nothing went in), all inside the
  // touch row's 42. The gold is what landed, short of the price where the
  // purse hit MAX_GOLD.
  private bagLines(r: RewardItems | null): string[] {
    if (!r || r.over === 0) return [];
    if (r.gold > 0) return [`BAG FULL: +${r.gold}G INSTEAD.`];
    return [r.added > 0 ? "BAG AND PURSE FULL: THE REST IS LOST." : "BAG AND PURSE FULL: NONE OF IT FIT."];
  }

  // the board's YES: paid first, then the pieces go (delivery.ts deliver());
  // `force` when it was the purse's question (purseAsk)
  private handInDelivery(d: DeliveryState, force: boolean): void {
    const name = materialName(d.material);
    const paid = deliver(d, { force });
    if (!paid) {
      this.dialogue.start(["YOUR PURSE IS TOO FULL.", "COME BACK WITH ROOM."], "BOUNTY BOARD");
      return;
    }
    const rank = this.boardRankUp(true);
    GameState.save();
    // at the cap the gold line goes, or says the BOMB alone
    const bomb = paid.bomb ? " AND A BOMB" : "";
    const take = paid.gold > 0 ? [`TAKE ${paid.gold} GOLD${bomb}.`] : paid.bomb ? ["TAKE A BOMB."] : [];
    this.dialogue.start([`DELIVERED ${d.need} ${name}!`, ...take, ...rank], "BOUNTY BOARD");
  }

  // The board's rank lines (boardRank.ts), each on a row of its own:
  // the next rank handed over if its jobs are done, and with `paid` (a job
  // was just paid) how far it is otherwise. Sounds the talk either way: the
  // level-up's jingle for a rank, the purse's for a job paid.
  private boardRankUp(paid: boolean): string[] {
    const promoted = takeBoardRank(GameState);
    if (promoted) Sfx.levelup();
    else if (paid) Sfx.buy();
    if (promoted) GameState.save();
    const lines = promoted || paid ? boardRankLines(GameState, promoted) : [];
    // a row each and one string (a page can't break inside it): run on, the
    // LEGEND's 64 glyphs broke as "BOUNTIES PAY / +50%." on a keyboard and
    // "ATK +2 DEF / +2." on touch
    return lines.length > 0 ? [`\n${lines.join("\n")}`] : [];
  }

  // A treasure map's dig gets the grace a fight's return does, so a roamer
  // can't drag the hero into a fight before the toast that says what came
  // out has been read (the fields' holdFights, for their chests too): the
  // grace, then while a toast is up (sceneCommon holdFightsForToast).
  private holdFights(): void {
    this.encounterCooldown = Math.max(this.encounterCooldown, ENTRY_GRACE);
    holdFightsForToast(this);
  }

  private checkEncounter(delta: number, moving: boolean): void {
    if (this.encounterCooldown > 0) {
      // A scene transition hands the first frame a delta as large as the whole
      // load (~1.2s), which drained the entry grace in a single tick and
      // dropped the player straight into a fight. Clamp it to one frame.
      this.encounterCooldown = drainFightGrace(this, this.encounterCooldown, Math.min(delta, MAX_COOLDOWN_STEP));
      return;
    }
    // only while the hero walks, as in the fields: stood in the tall grass
    // (over a treasure map, deciding the way) a fight still came every ~6s
    if (!moving) return;
    // Off the logical grid, not the rendered index: the render layer paints a
    // variation frame (8..22) wherever a terrain has one, so an index compare
    // there only works while tall grass happens to have none — and it would
    // start silently returning early (encounters just stop) the day it gains
    // some. `level` only ever holds base indexes.
    const cell = this.level[Math.floor(this.player.y / TILE)]?.[Math.floor(this.player.x / TILE)];
    if (cell !== TALL_GRASS) return;
    const rate = ENCOUNTER_RATE * (isNight() ? NIGHT_ENCOUNTER_MULT : 1) * (delta / 1000);
    if (Math.random() < rate) {
      this.startBattle();
    }
  }

  // Out of the zone a fight began in (levels.ts escapeFromZones), onto a cell
  // clear of the keepers' and the signposts' tiles (talkSpots, signSpots), of
  // whatever is solid without being a tile (the blockers: workplaces, props,
  // the fence), as the fields keep their stones and stalls (isLandingCell),
  // and of every fixed tag. By tiles alone a fight in the west meadow set
  // the hero down on the BLACKSMITH, one in its old box at (4,12) inside the
  // forge's walls, and one by the GAMBLER on him; then, kept off those, on
  // the SNOW PASS sign or under the BOUNTY BOARD's tag (a third of the west
  // meadow's fights), and from the north-east wolves under the CAVE's (a
  // quarter). Off them all a hero lands 0-6px further on average.
  private escapeMonsterZone(): void {
    const spots = [...this.talkSpots(), ...this.signSpots];
    const clear = (tx: number, ty: number): boolean => {
      if (!isLandingCell(this.level, tx, ty, spots)) return false;
      const x = tx * TILE + TILE / 2;
      const y = ty * TILE + TILE / 2;
      if (this.meetsBlocker(x, y)) return false;
      // and its 64px frame under no tag
      return !this.fixedLabels.some(
        (l) => Math.min(x + 32, l.x + l.w) > Math.max(x - 32, l.x) && Math.min(y + 32, l.y + l.h) > Math.max(y - 32, l.y),
      );
    };
    const spot = escapeFromZones(MONSTER_ZONES, this.player.x, this.player.y, clear);
    if (spot) this.player.setPosition(spot.x, spot.y);
  }

  private spawnMonsters(): void {
    this.roamerGroup = this.physics.add.group();
    // No warning signpost by each zone any more: the clump of tall grass and
    // the monsters wandering in it say it, and the slime hunt's meadows are
    // on the minimap and the guide arrow.
    // A pack's size is rolled and its roamers start spread over the box, as
    // in the fields (levels.ts rollZoneCount, zoneSpots); the TROLL KING and
    // the NIGHT WISP below keep a spot of their own.
    for (const zone of MONSTER_ZONES) {
      const kind: "slime" | "wolf" = zone.kind === "wolf" ? "wolf" : "slime";
      const n = rollZoneCount(zone);
      const spots = zoneSpots(zone, n);
      for (let i = 0; i < n; i++) {
        const golden = kind === "slime" && Math.random() < GOLDEN_SLIME_CHANCE;
        const roamerKind: TownKind = golden ? "goldSlime" : kind;
        const roamer = addRoamer(this, this.roamerGroup, zone, roamerKind, roamerKind);
        const at = spots[i];
        roamer.sprite.setPosition(at.x, at.y);
        roamer.targetX = at.x;
        roamer.targetY = at.y;
        this.roamers.push(roamer);
      }
    }

    // Only once the KING SLIME is down: sim:battle --boss TROLL has a new
    // hero (Lv1-3, no gear, no companion) winning 0-3% (90% takes Lv4 with a
    // WOLF, Lv6 alone), and the giant could stand in the slime hunt's own
    // meadows, so a first hour could neither dodge it nor win and lost half
    // its gold.
    if (GameState.quest.bossDefeated && Math.random() < TROLL_KING_SPAWN_CHANCE) {
      const zone = MONSTER_ZONES[Math.floor(Math.random() * MONSTER_ZONES.length)];
      const x = zone.cx + (Math.random() - 0.5) * zone.w * 0.6;
      const y = zone.cy + (Math.random() - 0.5) * zone.h * 0.6;
      // 96px art (48 cells) at 1x, in the field's 2px cells: it was 64px art
      // at 1.6x (3.2px cells, 102px), a little bigger and much coarser. Its
      // sprite sheet's frames where they loaded (sheetMonsters.ts), a bigger
      // cell: the hit box about its middle, as addRoamer sets a boss's
      const sprite = this.roamerGroup.create(x, y, "troll") as Phaser.Physics.Arcade.Sprite;
      stand(this, sprite, fieldStance(this, "troll").feet);
      sprite.body?.setSize(60, 36).setOffset(sprite.width / 2 - 30, sprite.height / 2);
      this.roamers.push({
        sprite,
        minX: zone.cx - zone.w / 2 + 8,
        maxX: zone.cx + zone.w / 2 - 8,
        minY: zone.cy - zone.h / 2 + 8,
        maxY: zone.cy + zone.h / 2 - 8,
        targetX: x,
        targetY: y,
        wait: 300 + Math.random() * 800,
        speed: 44 + Math.random() * 24,
        kind: "troll",
        headX: 0,
        headY: 0,
      });
      // it walks as every map monster does; its squash drew its cells uneven
      hopUnlessWalking(this, sprite);
    }

    if (isNight()) this.spawnNightWisp();
  }

  // the NIGHT WISP is the overworld's night-exclusive jackpot: one roamer that
  // exists only while isNight(), withdrawn again at dawn
  private spawnNightWisp(toast = false): void {
    if (this.wispRoamer) return;
    const zone = MONSTER_ZONES[Math.floor(Math.random() * MONSTER_ZONES.length)];
    const roamer = addRoamer<TownKind>(this, this.roamerGroup, zone, "wisp", "wisp");
    this.roamers.push(roamer);
    this.wispRoamer = roamer;
    if (toast) showToast(this, "A NIGHT WISP EMERGES!", STATUS_HUD_TOAST_Y);
  }

  private removeNightWisp(): void {
    const wisp = this.wispRoamer;
    if (!wisp) return;
    this.wispRoamer = undefined;
    const i = this.roamers.indexOf(wisp);
    if (i >= 0) this.roamers.splice(i, 1);
    this.tweens.killTweensOf(wisp.sprite);
    wisp.sprite.destroy();
  }

  private startBattle(enemy?: "slime" | "goblin" | "troll" | "wolf" | "goldSlime" | "wisp", opening: Opening | null = null): void {
    if (this.encounterCooldown > 0) return; // already fading into a battle
    const roll = Math.random();
    const kind = enemy ?? (roll < 0.4 ? "slime" : roll < 0.75 ? "goblin" : "wolf");
    // far under the hero it falls here, no battle (overrun.ts); else the
    // elite roll made for the meeting goes to the battle with it
    const met = meetFoe(this, this.toasts, kind, this.player, this.roamers);
    if (met === "overrun") {
      this.encounterCooldown = ENCOUNTER_COOLDOWN;
      return;
    }
    this.player.setVelocity(0, 0);
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    askCuts(kind);
    encounterOut(this.cameras.main, 300, () => {
      this.scene.start("Battle", { enemy: kind, from: "Town", elite: met, opening });
    });
  }
}
