import Phaser from "phaser";
import { abyssOpen } from "../abyss";
import { CAVE_CRYSTAL_GLOW, CAVE_DECOR_DEPTH, CAVE_DECOR_KEYS, type CaveDecorKind } from "../art/caveDecor";
import { CAVE_ZONE_SHORE } from "../art/tilesets";
import { DUNGEON_THEME, Sfx } from "../audio";
import { buildTransitionLayer } from "../autotile";
import { GAME_WIDTH } from "../config";
import { encounterOut } from "../fx";
import { GameState, isNight } from "../gameState";
import {
  ABYSS_STAIRS_POS,
  buildDungeon,
  DUNGEON_ENTRY,
  DUNGEON_H,
  DUNGEON_PEDDLER_POS,
  DUNGEON_SHRINE_POS,
  DUNGEON_W,
  DUNGEON_ZONES,
  escapeFromZones,
  rollZoneCount,
  T_GRASS,
  T_PATH,
  T_TALL,
  T_WATER_A,
  T_WATER_B,
  TILE,
  TREASURE_POS,
  zoneSpots,
} from "../levels";
import { ENEMIES } from "../monsters";
import { NESTS } from "../nest";
import { objectiveLine } from "../objective";
import { omenFightRate } from "../omen";
import { fieldFoe, rollPack } from "../pack";
import { addGroundShadow, FIELD_TOAST_Y, retroStyle } from "../pixelart";
import {
  addBorderDressing,
  addRoamer,
  addTownExitLabel,
  askAbyssDive,
  askCuts,
  askWarpHome,
  boundCameraToMap,
  buildTileLayers,
  createWalkAnimations,
  drainFightGrace,
  FieldKeys,
  FieldPanels,
  FieldToasts,
  fadeAreaTitle,
  firstStrike,
  HeroWalk,
  heroIdleTexture,
  holdFightsForToast,
  isLandingCell,
  meetFoe,
  noteFightSpot,
  type Opening,
  type Roamer,
  saveAndQuit,
  saveOnShutdown,
  setHeroBody,
  startWaterAnimation,
  takeFightSpot,
  walkOut,
  wanderRoamers,
  whilePanelUp,
} from "../sceneCommon";
import { groundDrawn } from "../sceneryGround";
import { landmarkMarks } from "../sceneryLandmarks";
import { cellCentre, type KeeperBout, SEALS } from "../seals";
import { AchievementsUI } from "../ui/AchievementsUI";
import { addAmbient } from "../ui/Ambient";
import { addAbyssRift, STAIR_RIFT } from "../ui/abyssRift";
import { BestiaryUI } from "../ui/BestiaryUI";
import { CompanionSprite } from "../ui/CompanionSprite";
import { DialogueBox } from "../ui/DialogueBox";
import { addCaveFx } from "../ui/deepFx";
import { addFootsteps } from "../ui/Footsteps";
import { addGuideArrow } from "../ui/GuideArrow";
import { addHelpPopup } from "../ui/HelpPopup";
import { InventoryUI } from "../ui/InventoryUI";
import { CAVE_TILE_COLORS, Minimap } from "../ui/Minimap";
import { chestLoot, watchChest } from "../ui/momentFx";
import { Nest } from "../ui/Nest";
import { lightsOverTiles, NIGHT_ENCOUNTER_MULT, NightOverlay } from "../ui/NightOverlay";
import { Peddler } from "../ui/Peddler";
import { addProp, TORCH } from "../ui/propFx";
import { QuestLog } from "../ui/QuestLog";
import { FieldRunner } from "../ui/Runner";
import { Seal } from "../ui/Seal";
import { SettingsUI } from "../ui/SettingsUI";
import { Shrine } from "../ui/Shrine";
import { StarShards } from "../ui/StarShards";
import { STATUS_HUD_HEIGHT, StatusHud } from "../ui/StatusHud";
import { HERO_FEET, stand } from "../ui/standing";
import { isTouchDevice, TouchControls } from "../ui/TouchControls";
import { TreasureDigger } from "../ui/TreasureDig";
import { warmWarp } from "../ui/warpFx";
import { tipTold } from "../unlockTips";
import { weatherToday } from "../weather";
import { bakeAbyssStairs, STAIRS_DOWN_KEY } from "./AbyssScene";
import { CAVE_SKIN } from "./BootScene";

const ENCOUNTER_COOLDOWN = 600;
const ENTRY_GRACE = 1200;
const MAX_COOLDOWN_STEP = 50;
const EXIT_SAFE_RADIUS_X = TILE * 2;
const EXIT_SAFE_RADIUS_Y = TILE * 2.5;
// same per-roll rarity as TownScene's GOLDEN_SLIME_CHANCE, applied to
// goblin rolls only — a dungeon-exclusive jackpot, the GOBLIN's twin (its own sheet)
const CURSED_GOBLIN_CHANCE = 0.08;

// A torch on each rock face of the way out (propFx.ts), its plate on the
// face's middle column, half a loop apart so the two do not flicker as one.
// At the mouth's 9, added after it and before the TOWN tag (also 9), so over
// the rock and under the tag the smoke rises behind; under the hero (10).
// On a drawn mouth (sceneryLandmarks.ts) where that has its faces.
const exitTorches = () =>
  [-44, 42].map((dx, i) => {
    const at = landmarkMarks("cave")?.torches?.[i] ?? { dx, dy: 28 };
    return { x: DUNGEON_ENTRY.x + at.dx, y: DUNGEON_ENTRY.y + at.dy, phase: i / 2 };
  });

type CaveKind = "slime" | "goblin" | "king" | "bat" | "cursedGoblin";

// The cave floor's dressing (art/caveDecor.ts), [kind, tx, ty]: a stalagmite's
// stump in the north-east corner and against the west wall, crystals on the
// north-east pool's bank and in the south-east hall, bones in the king's
// room and along the south passage, rubble by the north pool and under the
// south wall. All on open floor that blocks nothing, and all off what a walk
// in the cave has to read: 24px and more clear of every monster zone and its
// marked floor (the roamers are drawn up to 24px past their box), two cells
// off every point (the way out, the chests, the stones, plates, nest, stall,
// stair and star shards) and so off their tags, off every way a bot walks
// from the way in to each of them (the shortest and one that keeps its
// distance from the zones), and out from under the touch discs from every
// cell round it. The wide middle hall is left bare: every way across it is
// someone's way somewhere.
const CAVE_DECOR: ReadonlyArray<readonly [CaveDecorKind, number, number]> = [
  ["stalagmite", 22, 1],
  ["crystal", 21, 5],
  ["stones", 13, 2],
  ["stalagmite", 1, 8],
  ["bones", 7, 12],
  ["stones", 6, 14],
  ["bones", 10, 14],
  ["crystal", 18, 12],
];

// what stands in the field with a body (the runner's walls), and with the
// seal's plates where a fight's return must not set the hero down
const SOLIDS = [DUNGEON_SHRINE_POS, DUNGEON_PEDDLER_POS, cellCentre(SEALS.dungeon.at), cellCentre(NESTS.dungeon.at)];
const KEEP_OFF = [...SOLIDS, ...SEALS.dungeon.plates.map(cellCentre)];

/**
 * The pools' shore where a monster zone's darker floor (T_TALL) meets them.
 * buildTileLayers draws the shore on no corner a zone touches (autotile's
 * coversOnlyPaintableGround: its art is opaque and would wipe the zone off),
 * and the packs west and east roam under the north pools, the south-west
 * bats beside their pool: those pools came out with straight sides. Each such
 * corner gets the shore after all, over the frayed edges, its land half the
 * zone's floor (art/tilesets.ts CAVE_ZONE_SHORE) where most of the corner's
 * land is zone and the floor's where most is floor, so a zone stays dark up
 * to its water and the floor beside it plain.
 */
function addZoneShores(scene: Phaser.Scene, view: readonly (readonly number[])[]): void {
  const water = new Set([T_WATER_A, T_WATER_B]);
  const flat = view.map((row) => row.map((tile) => (tile === T_TALL ? T_GRASS : tile)));
  const corner = (img: Phaser.GameObjects.Image): { zone: number; floor: number } => {
    const gx = Math.round((img.x + TILE / 2) / TILE);
    const gy = Math.round((img.y + TILE / 2) / TILE);
    let zone = 0;
    let floor = 0;
    for (const [x, y] of [
      [gx - 1, gy - 1],
      [gx, gy - 1],
      [gx - 1, gy],
      [gx, gy],
    ]) {
      const tile = view[y]?.[x];
      if (tile === T_TALL) zone++;
      else if (tile !== undefined && !water.has(tile)) floor++;
    }
    return { zone, floor };
  };
  const keep = (layer: Phaser.GameObjects.Container, onZone: boolean): void => {
    for (const img of [...layer.list] as Phaser.GameObjects.Image[]) {
      const { zone, floor } = corner(img);
      if (zone === 0 || zone >= floor !== onZone) img.destroy();
    }
  };
  keep(buildTransitionLayer(scene, flat, CAVE_ZONE_SHORE, water), true);
  keep(buildTransitionLayer(scene, flat, CAVE_SKIN.shore, water), false);
}

export class DungeonScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private companionFollower!: CompanionSprite;
  private level: number[][] = [];
  private layer!: Phaser.Tilemaps.TilemapLayer;
  private objectLayer!: Phaser.Tilemaps.TilemapLayer;
  private roamerGroup!: Phaser.Physics.Arcade.Group;
  private roamers: Roamer<CaveKind>[] = [];
  private runner: FieldRunner | null = null;
  private encounterCooldown = 0;
  private exitingDungeon = false;

  private walk!: HeroWalk;
  private fieldKeys!: FieldKeys;
  private quitting = false;
  private toasts!: FieldToasts;

  private hud!: StatusHud;
  private minimap!: Minimap;
  private panels!: FieldPanels;
  // the ABYSS stair's question (checkpoint or B1); nothing else talks here
  private dialogue!: DialogueBox;
  private night!: NightOverlay;
  private touch?: TouchControls;

  constructor() {
    super("Dungeon");
  }

  create(data?: { fromBattle?: boolean }): void {
    // back from a fight (takeFightSpot): where it began, and none of an
    // arrival's title, caption or wait for the TOWN tag
    const back = takeFightSpot(this, data);
    Sfx.playBgm(DUNGEON_THEME);
    this.roamers = [];
    // Every entry gets a grace period, not just a return from battle: nothing
    // locked encounters when walking into the cave or forest, and their entry
    // tiles sit near a monster zone, so at night a fight fired immediately.
    this.encounterCooldown = ENTRY_GRACE;
    this.exitingDungeon = false;
    this.quitting = false;

    // SAVED and the achievements; the first SHUTDOWN listener (FieldToasts)
    this.toasts = new FieldToasts(this, { blocked: () => this.uiBlocking() });

    const level = buildDungeon();
    this.level = level;
    // Drawn from the cave's own palettes (CAVE_SKIN in art/tilesets.ts) rather
    // than a tint over the town's, which left green trees. The floor is T_PATH
    // in the level, but is drawn as T_GRASS, which CAVE_SKIN paints as that
    // same floor: the shore transitions only run between water and grass, so
    // this is what rounds the pools' edges off instead of leaving hard
    // rectangles. Under the rock walls the ground is that floor too.
    // Walkability and the minimap keep reading `level` itself.
    const floorView = level.map((row) => row.map((tile) => (tile === T_PATH ? T_GRASS : tile)));
    const layers = buildTileLayers(this, floorView, { ground: T_GRASS, skin: CAVE_SKIN });
    // the drawn pools' banks take up the zone's floor themselves
    if (!groundDrawn()) addZoneShores(this, floorView);
    // the rock walls, thickened; clear of the cave mouth
    addBorderDressing(this, floorView, CAVE_SKIN, [DUNGEON_ENTRY]);
    this.layer = layers.terrain;
    this.objectLayer = layers.objects;

    this.physics.world.setBounds(0, 0, DUNGEON_W * TILE, DUNGEON_H * TILE);

    if (!back) {
      const title = this.add
        .pixelText(GAME_WIDTH / 2, STATUS_HUD_HEIGHT + 24, "THE CAVE", retroStyle(8, "#ffd166"))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(95);
      fadeAreaTitle(this, title, "dungeon");
    }

    CAVE_DECOR.forEach(([kind, tx, ty], i) => {
      this.add
        .image(tx * TILE + TILE / 2, ty * TILE + TILE / 2, CAVE_DECOR_KEYS[kind])
        .setDepth(CAVE_DECOR_DEPTH)
        .setFlipX(i % 2 === 1);
    });

    addGroundShadow(this, DUNGEON_ENTRY, { w: 104, h: 24, yOffset: 56 });
    this.add.image(DUNGEON_ENTRY.x, DUNGEON_ENTRY.y, "cave").setDepth(9);
    for (const t of exitTorches()) addProp(this, TORCH, t.x, t.y, 9, t.phase);

    const at = back ?? { x: DUNGEON_ENTRY.x, y: DUNGEON_ENTRY.y + TILE * 2 };
    this.player = this.physics.add.sprite(at.x, at.y, heroIdleTexture(this, "down"));
    this.player.setCollideWorldBounds(true);
    stand(this, this.player, HERO_FEET);
    setHeroBody(this.player);
    // Both layers: every tree — the whole map border included — moved to the
    // object layer and carries its collision there, not on the ground.
    this.physics.add.collider(this.player, this.layer);
    this.physics.add.collider(this.player, this.objectLayer);

    // The entry spawn sits inside the bat zone, so step clear of every zone
    // on any entry — not just when coming back from a battle, which is what
    // made walking into the cave start a fight straight away.
    this.escapeMonsterZone();

    const shadow = addGroundShadow(this, this.player);
    this.companionFollower = new CompanionSprite(this, this.player.x, this.player.y);
    // treasure maps to this region: the glint over each X, and Z to dig
    new TreasureDigger(this, "dungeon", this.player, {
      toastY: FIELD_TOAST_Y,
      ownKey: true,
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      dug: () => this.holdFights(),
      night: () => this.night,
    });

    const weapon = this.add.sprite(this.player.x, this.player.y, "equip-sword").setDepth(11).setVisible(false);
    const shield = this.add.sprite(this.player.x, this.player.y, "equip-shield").setDepth(11).setVisible(false);

    createWalkAnimations(this);

    addFootsteps(this, this.player, level, "dungeon");
    addGuideArrow(this, this.player, "dungeon", () => this.quitting || this.uiBlocking());

    // floating dust motes and the odd drip from the ceiling
    addAmbient(this, "dungeon", { level });
    addCaveFx(this, level, {
      hero: this.player,
      torches: exitTorches().map((t) => ({ x: t.x, y: t.y - 60 })),
      crystals: CAVE_DECOR.flatMap(([kind, tx, ty]) => (kind === "crystal" ? [cellCentre([tx, ty])] : [])),
      busy: () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
    });

    this.spawnMonsters();
    // now and then the field's jackpot out in the open, to be run down (ui/Runner.ts)
    this.runner = FieldRunner.roll(this, this.player, level, ENEMIES.cursedGoblin.texture, {
      region: "dungeon",
      back: !!back,
      walls: SOLIDS,
      exits: [DUNGEON_ENTRY],
      zones: DUNGEON_ZONES,
      paused: () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
      // run down, so no grace holds it off (a find's, a fight's return): the
      // touch is the fight, as the seal's call is
      caught: (fleeing) => {
        this.encounterCooldown = 0;
        return this.startBattle("cursedGoblin", undefined, fleeing ? "hero" : null);
      },
    });

    this.spawnTreasures();
    // the field's three hidden star shards (shards.ts), taken by walking onto them
    new StarShards(this, "dungeon", this.player, {
      found: () => this.holdFights(),
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      night: () => this.night,
    });

    // the stair down to the ABYSS (abyss.ts), once the FLAME DRAKE has fallen
    const abyss = abyssOpen(GameState.quest, GameState.ngPlus);
    if (abyss) this.addAbyssStairs();

    this.physics.add.overlap(this.player, this.roamerGroup, (_p, roamer) => {
      // nor on the way to the title, which would then race the battle's fade
      if (this.encounterCooldown > 0 || this.uiBlocking() || this.quitting) return;
      // cramped zones can overlap the player with more than one roamer on
      // the same tick; always let the rare one win the tie instead of
      // whichever roamer the physics engine happened to report first
      // (same fix as TownScene's troll/goldSlime tie-break). Filtered on
      // overlap too, not just kind — more than one cursed goblin can spawn,
      // and a non-overlapping one shouldn't shadow the real match below.
      const cursed = this.roamers.find((r) => r.kind === "cursedGoblin" && this.physics.overlap(this.player, r.sprite));
      const r = cursed ?? this.roamers.find((r) => r.sprite === roamer);
      // BattleScene.runBattle() already plays the boss fanfare for the boss
      // enemy; playing it here too would sound it twice.
      // who gets the first blow in, by how the two met (sceneCommon firstStrike)
      this.startBattle(r?.kind ?? "slime", undefined, r ? firstStrike(this.walk, r) : null);
    });

    const exit = this.add.zone(DUNGEON_ENTRY.x, DUNGEON_ENTRY.y, TILE * 2, TILE * 2);
    this.physics.add.existing(exit);
    this.physics.add.overlap(this.player, exit, () => {
      if (!this.exitingDungeon) this.exitDungeon();
    });
    addTownExitLabel(this, DUNGEON_ENTRY.x, DUNGEON_ENTRY.y, !back);

    startWaterAnimation(this, this.layer);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    boundCameraToMap(this, DUNGEON_W * TILE, DUNGEON_H * TILE, true);

    this.walk = new HeroWalk(this, this.player, { shadow, companion: this.companionFollower, weapon, shield });
    this.fieldKeys = new FieldKeys(this, { warp: true });
    const help = addHelpPopup(
      this,
      [
        ["HJKL", "MOVE"],
        // the shrine, the seal, the nest, the PEDDLER, a treasure map's X
        ["Z", "CHECK"],
        ["I", "ITEMS"],
        ["B", "BESTIARY"],
        ["A", "ACHIEVE"],
        ["Q", "QUEST"],
        ["CTRL+O", "SETTINGS"],
        ["M", "MAP"],
        ["S", "HUD STATUS"],
        ["CTRL+M", "MUTE"],
        ["ESC", "SKIP"],
        ["CTRL+S", "SAVE"],
        ["W", "WARP HOME"],
        [":q", "QUIT"],
        ["?", "HELP"],
      ],
      // the king, until he falls; then the stair down, once the FLAME DRAKE
      // has opened it (abyss.ts), and where: it lies off the entrance's
      // screen; in between, the chain's current step (SEE ELDER, the
      // HUNTER's bats here). Read when the popup opens. The stair's line is
      // 34 glyphs, the goal line at most 39 (objectiveLine): 780px at the
      // popup's retroStyle(5), inside its 860px
      () =>
        !GameState.quest.bossDefeated
          ? "FIND THE KING!"
          : abyssOpen(GameState.quest, GameState.ngPlus)
            ? "ABYSS STAIR: FAR SOUTH-EAST CORNER"
            : objectiveLine(GameState.quest),
      () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
    );

    // exit, shrine, nest, seal, PEDDLER + unopened chests (+ the ABYSS stair); the king's lair is
    // deliberately not marked
    this.minimap = new Minimap(
      this,
      level,
      this.player,
      [
        { x: DUNGEON_ENTRY.x, y: DUNGEON_ENTRY.y, color: 0xffd166, shape: "ring" },
        { ...DUNGEON_SHRINE_POS, color: 0x7dd3fc, shape: "diamond" },
        { ...cellCentre(NESTS.dungeon.at), color: 0xfbbf24, shape: "x" },
        // the seal until it's broken, once the town has told of it (as
        // areaLeft's SEAL), and the PEDDLER on his day here
        ...(tipTold("seals") && GameState.seals.dungeon !== "done"
          ? [{ ...cellCentre(SEALS.dungeon.at), color: 0xf87171, shape: "pillar" as const }]
          : []),
        ...(Peddler.here("dungeon") ? [{ ...DUNGEON_PEDDLER_POS, color: 0x4fd1c0 }] : []),
        ...TREASURE_POS.filter((t) => !GameState.openedTreasures.includes(t.id)).map((t) => ({
          x: t.x,
          y: t.y,
          color: 0xfde047,
          shape: "plus" as const,
        })),
        ...(abyss ? [{ ...ABYSS_STAIRS_POS, color: 0xc084fc }] : []),
      ],
      CAVE_TILE_COLORS,
    );

    // the cave is dim whatever the hour; night just deepens it
    this.night = new NightOverlay(this, 0.35, 0.25);
    // a faint blue light off the pools, shimmering slower than the lava's, and
    // the ABYSS stair glowing violet as the ABYSS's own stair down does
    // (AbyssScene). Unlit, its grey steps read as one more of the pocket's
    // boulders (mean luma 39.6 to their 41.1): a player took it for gone. In
    // the air, as the pools': the lightmap would only give back its near-black
    // pit.
    this.night.addLights([
      ...lightsOverTiles(level, new Set([T_WATER_A, T_WATER_B]), {
        radius: 112,
        color: 0x3b82f6,
        strength: 0.18,
        pulseMs: 4200,
        air: true,
      }),
      ...(abyss ? [{ ...ABYSS_STAIRS_POS, radius: 128, color: 0x8b5cf6, strength: 0.4, pulseMs: 2400, air: true }] : []),
      // the exit torches' flames, lamps in the lightmap (3.7MB the cave did
      // without before them): the mouth's grey rock and whoever stands under
      // them come back to their own colours, its doorway stays black. In the
      // air the glow washed the doorway brown and the TOWN tag orange.
      ...exitTorches().map((t) => ({ x: t.x, y: t.y - 60, radius: 96, color: 0xff9a3c, strength: 0.5, pulseMs: 800 })),
      // the dressing's crystals, faintly
      ...CAVE_DECOR.filter(([kind]) => kind === "crystal").map(([, tx, ty]) => ({
        ...CAVE_CRYSTAL_GLOW,
        x: tx * TILE + TILE / 2,
        y: ty * TILE + TILE / 2,
      })),
    ]);

    this.panels = new FieldPanels(this, this.fieldKeys);
    this.panels.add(new InventoryUI(this), "I");
    this.panels.add(new BestiaryUI(this), "B");
    this.panels.add(new AchievementsUI(this), "A");
    this.panels.add(new QuestLog(this), "Q");
    // the ABYSS stair's question and the quit question (askQuitToTitle)
    this.dialogue = this.panels.add(new DialogueBox(this, []));
    // the field's shrine (shrine.ts): Z beside it offers gold for a blessing
    new Shrine(this, "dungeon", DUNGEON_SHRINE_POS, this.player, this.dialogue, {
      ownKey: true,
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      prayed: () => this.holdFights(),
      night: this.night,
    });
    // the cave's seal (seals.ts): its stone, its three rune plates, its keeper
    new Seal(this, "dungeon", this.player, this.dialogue, {
      back: !!back,
      // asked for, so no grace holds it off (a find's, an arrival's): a call
      // that started no fight would leave the seal waiting on the next win
      fight: () => {
        this.encounterCooldown = 0;
        this.startBattle(SEALS.dungeon.enemy as CaveKind, SEALS.dungeon.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the cave's nest (nest.ts): three fights back to back, once a day
    new Nest(this, "dungeon", this.player, this.dialogue, {
      back: !!back,
      // asked for, as the seal's keeper is
      fight: (f) => {
        this.encounterCooldown = 0;
        this.startBattle(f.enemy as CaveKind, f.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the PEDDLER, on the days this field is his (peddler.ts)
    if (Peddler.here("dungeon")) {
      new Peddler(this, DUNGEON_PEDDLER_POS, this.player, this.dialogue, {
        ownKey: true,
        blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
        bought: () => this.holdFights(),
      });
    }
    // touch has no :q: the settings' QUIT chip runs the same save-and-quit as YES
    this.panels.add(new SettingsUI(this, () => this.quit()), "CTRL+O");

    // under a panel, a question or the help the map's tags (TOWN, ABYSS) go, toasts wait
    whilePanelUp(this, () => this.uiBlocking());

    this.hud = new StatusHud(this);

    if (isTouchDevice()) this.touch = new TouchControls(this);

    saveOnShutdown(this, [this.minimap, this.panels, this.night, this.companionFollower, help, this.touch]);
  }

  update(_time: number, delta: number): void {
    GameState.minutes += (delta / 1000) * GameState.timeSpeed;
    this.updateStatus();

    this.toasts.update(delta);

    this.fieldKeys.takeSystemKeys(this.hud);

    this.fieldKeys.takeMapKey(this.minimap, () => this.uiBlocking());

    // saved and on the way to the title (quit): nothing else moves. The
    // roamers are kept to their boxes, as under a panel: left on their last
    // velocity they walked off across the map until the title came
    if (this.quitting) {
      wanderRoamers(this.roamers, delta);
      return;
    }

    this.fieldKeys.takeQuitKey(
      this.dialogue,
      () => this.uiBlocking(),
      () => this.quit(),
    );

    // W: the warp home question, not over a panel or a way out already begun
    this.fieldKeys.takeWarpKey(
      () => this.uiBlocking() || this.exitingDungeon,
      () => this.warpHome(),
    );

    // Items and the bestiary are reachable here too now; without them a low-HP
    // run through the cave or forest had no way to drink a potion outside of a
    // battle.
    if (this.uiBlocking()) {
      this.walk.halt();
      this.panels.update();
      wanderRoamers(this.roamers, delta);
      return;
    }

    if (this.panels.takeOpenKey()) return;

    // stood still through a scene change's fade: walked on, the fight's spot
    // could land on the exit or the ABYSS stair, which took the hero there
    // (the stair at B1, unasked) the moment the battle returned
    const moving = this.walk.step(this.exitingDungeon);
    // the roamers with a temper (temper.ts) look out for a hero free to walk
    const hunted = !this.exitingDungeon && !this.fieldKeys.leaving();
    wanderRoamers(this.roamers, delta, hunted ? { hero: this.player, level: this.level, haven: DUNGEON_ENTRY } : undefined);
    this.night.update();
    this.minimap.update();
    this.checkEncounter(delta, moving);
  }

  private uiBlocking(): boolean {
    return this.panels.blocking();
  }

  // W: back to HOME in town, blinking out. The exit flag holds off fights and
  // the exits as the walk out's does (the hero is held still meanwhile).
  private warpHome(): void {
    if (this.exitingDungeon) return;
    askWarpHome(this, this.walk, this.dialogue, () => {
      this.exitingDungeon = true;
    });
  }

  // YES to the quit question, or the settings' QUIT chip on touch
  private quit(): void {
    this.quitting = true;
    saveAndQuit(this);
  }

  private updateStatus(): void {
    this.hud.update();
  }

  private exitDungeon(): void {
    if (this.exitingDungeon) return;
    this.exitingDungeon = true;
    walkOut(this, this.player, () => this.scene.start("Town", { fromDungeon: true }));
  }

  // The ABYSS's stair (abyss.ts) under an "ABYSS" tag in the TOWN marker's
  // look; walking onto it starts a dive as the town's gate does
  // (askAbyssDive: at B1, or asked whether to start at the checkpoint or the
  // portal). The dive's own stair up comes out at the town's cave mouth, not
  // back here.
  private addAbyssStairs(): void {
    const { x, y } = ABYSS_STAIRS_POS;
    bakeAbyssStairs(this);
    this.add.image(x, y, STAIRS_DOWN_KEY).setDepth(3);
    // the rift turning flat in its pit (abyssRift.ts), the pit's middle 16px
    // under the stair's: over the steps, under the hero who steps on it (10)
    addAbyssRift(this, STAIR_RIFT, x, y + 16, 3.5);
    // at the map tags' 11, over the guide arrow (10.5), unlike the TOWN
    // marker's 9: from the top of the stair's row the arrow, pointing the way
    // out, sat on the tag's SS
    const label = this.add
      .pixelText(x, y - TILE + 8, "ABYSS", retroStyle(5, "#c084fc"))
      .setOrigin(0.5, 1)
      .setStroke("#1a1028", 4)
      .setDepth(11);
    this.tweens.add({ targets: label, y: label.y - 8, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    const stair = this.add.zone(x, y, TILE, TILE);
    this.physics.add.existing(stair);
    this.physics.add.overlap(this.player, stair, () => {
      if (this.exitingDungeon || this.uiBlocking()) return;
      this.player.setVelocity(0, 0);
      askAbyssDive(this, this.walk, this.dialogue, () => {
        this.exitingDungeon = true;
      });
    });
    // the hero's blink out down it, and in on B1 (warpFx.ts)
    warmWarp(this);
  }

  // A find (a chest, a treasure map's dig) gets the grace a fight's return
  // does, so a roamer can't drag the hero into a fight before the toast that
  // says what came out has been read: the grace, then while a toast is up
  // (sceneCommon holdFightsForToast).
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
    // only while the hero walks: stood still (by a chest, over a map, at the
    // ice hole, deciding the way) a fight still came every ~17s
    if (!moving) return;
    // nor while a runner is being chased (ui/Runner.ts): its fight is the one to win
    if (this.runner?.fleeing()) return;
    const nearExit =
      Math.abs(this.player.x - DUNGEON_ENTRY.x) < EXIT_SAFE_RADIUS_X && Math.abs(this.player.y - DUNGEON_ENTRY.y) < EXIT_SAFE_RADIUS_Y;
    if (nearExit) return;
    // 0.06/s, a third of the town's tall grass (0.18/s), on purpose: the cave
    // is the road to the KING SLIME, not a hunting ground, and three times the
    // fights would only drag the walk. A fight pays about the same (7.3 G to
    // 8.9), so hunting here makes ~0.45x the town's gold an hour, as meant.
    // (half on the field's CALM DAY, omen.ts)
    const rate = 0.06 * (isNight() ? NIGHT_ENCOUNTER_MULT : 1) * omenFightRate() * (delta / 1000);
    if (Math.random() < rate) {
      this.startBattle();
    }
  }

  private escapeMonsterZone(): void {
    const spot = escapeFromZones(DUNGEON_ZONES, this.player.x, this.player.y, (tx, ty) => isLandingCell(this.level, tx, ty, KEEP_OFF));
    if (spot) this.player.setPosition(spot.x, spot.y);
  }

  private spawnMonsters(): void {
    this.roamerGroup = this.physics.add.group();
    for (const zone of DUNGEON_ZONES) {
      const isBoss = zone.count === 1;
      const n = rollZoneCount(zone);
      // the king keeps addRoamer's spot; a pack starts spread over its box
      const spots = isBoss ? [] : zoneSpots(zone, n);
      for (let i = 0; i < n; i++) {
        const kind: Exclude<CaveKind, "cursedGoblin"> = isBoss
          ? "king"
          : zone.kind === "bat"
            ? "bat"
            : Math.random() < 0.5
              ? "slime"
              : "goblin";
        // the rare twin, same pattern as TownScene's GOLDEN SLIME: its
        // own texture plus the bookkeeping "kind" used for battle dispatch
        const cursed = kind === "goblin" && Math.random() < CURSED_GOBLIN_CHANCE;
        const roamerKind: CaveKind = cursed ? "cursedGoblin" : kind;
        const roamer = addRoamer(this, this.roamerGroup, zone, roamerKind, ENEMIES[roamerKind].texture, isBoss);
        const at = spots[i];
        if (at) {
          roamer.sprite.setPosition(at.x, at.y);
          roamer.targetX = at.x;
          roamer.targetY = at.y;
        }
        this.roamers.push(roamer);
      }
    }
  }

  private spawnTreasures(): void {
    for (const t of TREASURE_POS) {
      const opened = GameState.openedTreasures.includes(t.id);
      addGroundShadow(this, t, { w: 40, h: 16, yOffset: 24 });
      const chest = stand(this, this.add.image(t.x, t.y, opened ? "chest-open" : "chest"));
      if (opened) continue;
      watchChest(this, chest, this.player);
      const zone = this.add.zone(t.x, t.y, TILE, TILE);
      this.physics.add.existing(zone);
      this.physics.add.overlap(this.player, zone, () => this.openTreasure(t.id, chest));
    }
  }

  private openTreasure(id: string, chest: Phaser.GameObjects.Image): void {
    if (GameState.openedTreasures.includes(id)) return;
    GameState.openedTreasures.push(id);
    chest.setTexture("chest-open");
    this.holdFights();
    Sfx.chest();
    const gold = GameState.gainGold(15 + Math.floor(Math.random() * 16));
    let loot = "";
    const r = Math.random();
    if (r < 0.4) {
      if (GameState.gainItem("potion") > 0) loot = " POTION!";
    } else if (r < 0.6) {
      if (GameState.gainItem("candy") > 0) loot = " CANDY!";
    }
    if (loot) Sfx.pickup();
    chestLoot(this, chest, this.player, gold, loot);
    GameState.save();
  }

  // True when the fight begins; false when a fade is already under way or the
  // grace after a find or a fight still holds (then nothing happens).
  private startBattle(enemy?: CaveKind, keeper?: KeeperBout, opening: Opening | null = null): boolean {
    // A fade out either way is a scene change: a battle rolled while the exit
    // or the ABYSS stair fades (no safe radius round the stair), or that stair
    // reached while a battle fades, started both scenes at once.
    if (this.encounterCooldown > 0 || this.exitingDungeon) return false; // already fading into a battle
    const roll = Math.random();
    const kind = enemy ?? fieldFoe("dungeon", roll);
    // far under the hero it falls here, no battle (overrun.ts); else the
    // elite roll made for the meeting goes to the battle with it
    const met = keeper ? null : meetFoe(this, this.toasts, kind, this.player, this.roamers);
    if (met === "overrun") {
      this.encounterCooldown = ENCOUNTER_COOLDOWN;
      return true;
    }
    // an ordinary fight brings one or two more out of the grass (pack.ts);
    // a boss, the cursed one, an elite or the seal's or nest's keeper comes alone
    const pack = rollPack("dungeon", { kind, elite: met, keeper: !!keeper });
    this.player.setVelocity(0, 0);
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    this.exitingDungeon = true;
    askCuts(kind, ...pack);
    encounterOut(this.cameras.main, 300, () => {
      noteFightSpot(this, { x: this.player.x, y: this.player.y, weather: weatherToday("dungeon") });
      this.scene.start("Battle", { enemy: kind, from: "Dungeon", keeper, elite: met, opening, pack });
    });
    return true;
  }
}
