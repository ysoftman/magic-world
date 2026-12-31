import Phaser from "phaser";
import {
  cinderKey,
  VOLCANO_DECOR_DEPTH,
  VOLCANO_DECOR_KEYS,
  VOLCANO_FLOOR_DEPTH,
  VOLCANO_SLAB_KEYS,
  type VolcanoDecorKind,
} from "../art/volcanoDecor";
import { Sfx, VOLCANO_THEME } from "../audio";
import { GAME_WIDTH } from "../config";
import { encounterOut } from "../fx";
import { GameState, isNight } from "../gameState";
import {
  buildVolcano,
  escapeFromZones,
  rollZoneCount,
  T_ASH,
  T_LAVA_A,
  T_LAVA_B,
  TILE,
  VOLCANO_ENTRY,
  VOLCANO_H,
  VOLCANO_PEDDLER_POS,
  VOLCANO_SHRINE_POS,
  VOLCANO_TREASURE_POS,
  VOLCANO_W,
  VOLCANO_ZONES,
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
  addTownExitSign,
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
import { cellCentre, type KeeperBout, SEALS } from "../seals";
import { AchievementsUI } from "../ui/AchievementsUI";
import { addAmbient } from "../ui/Ambient";
import { BestiaryUI } from "../ui/BestiaryUI";
import { CompanionSprite } from "../ui/CompanionSprite";
import { DialogueBox } from "../ui/DialogueBox";
import { addVolcanoFx } from "../ui/deepFx";
import { addFootsteps } from "../ui/Footsteps";
import { addGuideArrow } from "../ui/GuideArrow";
import { addHelpPopup } from "../ui/HelpPopup";
import { InventoryUI } from "../ui/InventoryUI";
import { Minimap } from "../ui/Minimap";
import { chestLoot, watchChest } from "../ui/momentFx";
import { Nest } from "../ui/Nest";
import { lightsOverTiles, NIGHT_ENCOUNTER_MULT, NightOverlay } from "../ui/NightOverlay";
import { Peddler } from "../ui/Peddler";
import { addProp, LAVA_BUBBLES } from "../ui/propFx";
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
import { tipTold } from "../unlockTips";
import { weatherToday } from "../weather";

type VolcanoKind = "magmaSlime" | "fireImp" | "gildedImp" | "salamander" | "flameDrake";

const ENCOUNTER_COOLDOWN = 600;
const ENTRY_GRACE = 1200;
const MAX_COOLDOWN_STEP = 50;
const EXIT_SAFE_RADIUS_X = TILE * 2;
const EXIT_SAFE_RADIUS_Y = TILE * 2.5;
// lava churns slower than water ripples (WATER_ANIM_DELAY is 400)
const LAVA_ANIM_DELAY = 700;
const LAVA = new Set([T_LAVA_A, T_LAVA_B]);
// The bubbles (propFx.ts) over the lava and its rounded shore (the transition
// overlay, 1), under the basalt and the border's boulders (2 and up), which
// the vapour rising off them goes behind.
const LAVA_BUBBLE_DEPTH = 1.5;

// Where lava bubbles: tiles with lava on three sides or more, so the domes and
// their spatter stay on lava, picked row by row three tiles or more apart, one
// in each stretch of the volcano's lava (six). The anchor, the floor line the
// domes rise from, 12px under the tile's middle puts them round its middle.
function lavaVents(level: readonly (readonly number[])[]): Array<{ x: number; y: number }> {
  const lava = (x: number, y: number): boolean => LAVA.has(level[y]?.[x] ?? -1);
  const picked: Array<[number, number]> = [];
  level.forEach((row, y) => {
    row.forEach((_, x) => {
      const sides = [lava(x, y - 1), lava(x, y + 1), lava(x - 1, y), lava(x + 1, y)].filter(Boolean).length;
      if (lava(x, y) && sides >= 3 && picked.every(([px, py]) => Math.max(Math.abs(px - x), Math.abs(py - y)) >= 3)) picked.push([x, y]);
    });
  });
  return picked.map(([x, y]) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE + 12 }));
}

// The ash's dressing (art/volcanoDecor.ts), [kind, tx, ty]: gravel, a crack
// and obsidian in turn, on ash cells taken in the order of a hash of the
// cell, three cells apart, from those that keep off what a walk here has to
// read: two cells off every point (the way out and the cell it sets the hero
// down on, the sign, the chests, the shrine, the stall, the seal's stone and
// plates, the nest, the star shards, the bridge) and so off their tags, 24px
// and more off every monster zone with no scorch beside them (the roamers
// are drawn up to 24px past their box), off the walks a bot takes from the
// way in to each point (one that keeps a tile off the chasers' boxes and one
// that does not), and out from under the touch discs from every cell within
// two of them. The middle, between the pools and round the seal, is someone's
// way somewhere and is left bare. The ash read as one wide grey sheet: a
// floor of one frame, and six basalt outcrops on it.
const ASH_DECOR: ReadonlyArray<readonly [VolcanoDecorKind, number, number]> = [
  ["pebbles", 14, 1],
  ["crack", 6, 1],
  ["obsidian", 4, 14],
  ["pebbles", 16, 7],
  ["crack", 20, 6],
  ["obsidian", 7, 7],
  ["pebbles", 22, 11],
  ["crack", 1, 10],
  ["obsidian", 3, 1],
  ["pebbles", 16, 14],
];
// The crater's floor inside its moat (levels.ts buildVolcano), cinders a step
// darker than the ash with a rim of the ash round them, and the two cells of
// the bridge into it, the tops of basalt columns across them. Its floor was
// the ash outside it and its bridge a gap in the lava, so the crater did not
// read as one. The minimap still shows it as ash: the FLAME DRAKE's crater is
// left off the map on purpose.
const CRATER = { x0: 9, y0: 11, x1: 14, y1: 14 };
const BRIDGE: ReadonlyArray<readonly [number, number]> = [
  [11, 10],
  [12, 10],
];

// The last region, past the GLACIER GOLEM: same skeleton as SnowScene (roamer
// zones, chests, an exit back to town, a boss that roams its own corner) on
// the volcano's own ash/lava/basalt tiles rather than tinted grass.
// what stands in the field with a body (the runner's walls), and with the
// seal's plates where a fight's return must not set the hero down
const SOLIDS = [VOLCANO_SHRINE_POS, VOLCANO_PEDDLER_POS, cellCentre(SEALS.volcano.at), cellCentre(NESTS.volcano.at)];
const KEEP_OFF = [...SOLIDS, ...SEALS.volcano.plates.map(cellCentre)];

export class VolcanoScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private companionFollower!: CompanionSprite;
  private level: number[][] = [];
  private layer!: Phaser.Tilemaps.TilemapLayer;
  private objectLayer!: Phaser.Tilemaps.TilemapLayer;
  private roamerGroup!: Phaser.Physics.Arcade.Group;
  private roamers: Roamer<VolcanoKind>[] = [];
  private runner: FieldRunner | null = null;
  private encounterCooldown = 0;
  private exitingVolcano = false;

  private walk!: HeroWalk;
  private fieldKeys!: FieldKeys;
  private quitting = false;
  private toasts!: FieldToasts;

  private hud!: StatusHud;
  private minimap!: Minimap;
  private panels!: FieldPanels;
  private dialogue!: DialogueBox;
  private night!: NightOverlay;
  private touch?: TouchControls;

  constructor() {
    super("Volcano");
  }

  create(data?: { fromBattle?: boolean }): void {
    // back from a fight (takeFightSpot): where it began, and none of an
    // arrival's title, caption or wait for the TOWN tag
    const back = takeFightSpot(this, data);
    Sfx.playBgm(VOLCANO_THEME);
    this.roamers = [];
    // same entry grace as every other area, so a zone near the entry can't
    // start a fight on the first frame
    this.encounterCooldown = ENTRY_GRACE;
    this.exitingVolcano = false;
    this.quitting = false;

    // SAVED and the achievements; the first SHUTDOWN listener (FieldToasts)
    this.toasts = new FieldToasts(this, { blocked: () => this.uiBlocking() });

    const level = buildVolcano();
    this.level = level;
    // ash under the basalt boulders, not grass; no tint, the tiles carry
    // their own colour
    const layers = buildTileLayers(this, level, { ground: T_ASH });
    addBorderDressing(this, level, undefined, [VOLCANO_ENTRY, { x: VOLCANO_ENTRY.x - 2 * TILE, y: VOLCANO_ENTRY.y }]);
    this.layer = layers.terrain;
    this.objectLayer = layers.objects;
    // out of step with each other, so the field never bubbles as one
    const vents = lavaVents(level);
    for (const [i, v] of vents.entries()) addProp(this, LAVA_BUBBLES, v.x, v.y, LAVA_BUBBLE_DEPTH, i / vents.length);
    // the crater's floor and bridge, and the ash's dressing (art/volcanoDecor.ts)
    for (let ty = CRATER.y0; ty <= CRATER.y1; ty++) {
      for (let tx = CRATER.x0; tx <= CRATER.x1; tx++) {
        const at = cellCentre([tx, ty]);
        const sides = (ty === CRATER.y0 ? "n" : ty === CRATER.y1 ? "s" : "") + (tx === CRATER.x0 ? "w" : tx === CRATER.x1 ? "e" : "");
        this.add.image(at.x, at.y, cinderKey(sides)).setDepth(VOLCANO_FLOOR_DEPTH);
      }
    }
    BRIDGE.forEach(([tx, ty], i) => {
      const at = cellCentre([tx, ty]);
      this.add.image(at.x, at.y, VOLCANO_SLAB_KEYS[i]).setDepth(VOLCANO_FLOOR_DEPTH);
    });
    for (const [kind, tx, ty] of ASH_DECOR) {
      const at = cellCentre([tx, ty]);
      this.add.image(at.x, at.y, VOLCANO_DECOR_KEYS[kind]).setDepth(VOLCANO_DECOR_DEPTH);
    }

    this.physics.world.setBounds(0, 0, VOLCANO_W * TILE, VOLCANO_H * TILE);

    if (!back) {
      const title = this.add
        .pixelText(GAME_WIDTH / 2, STATUS_HUD_HEIGHT + 24, "VOLCANO", retroStyle(8, "#fb923c"))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(95);
      fadeAreaTitle(this, title, "volcano");
    }

    const at = back ?? { x: VOLCANO_ENTRY.x, y: VOLCANO_ENTRY.y + TILE * 2 };
    this.player = this.physics.add.sprite(at.x, at.y, heroIdleTexture(this, "down"));
    this.player.setCollideWorldBounds(true);
    stand(this, this.player, HERO_FEET);
    setHeroBody(this.player);
    // lava collides on the terrain layer, the basalt on the object layer
    this.physics.add.collider(this.player, this.layer);
    this.physics.add.collider(this.player, this.objectLayer);

    // Step clear of every monster zone on entry, the same as the cave.
    this.escapeMonsterZone();

    const shadow = addGroundShadow(this, this.player);
    this.companionFollower = new CompanionSprite(this, this.player.x, this.player.y);
    // treasure maps to this region: the glint over each X, and Z to dig
    new TreasureDigger(this, "volcano", this.player, {
      toastY: FIELD_TOAST_Y,
      ownKey: true,
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      dug: () => this.holdFights(),
      night: () => this.night,
    });

    const weapon = this.add.sprite(this.player.x, this.player.y, "equip-sword").setDepth(11).setVisible(false);
    const shield = this.add.sprite(this.player.x, this.player.y, "equip-shield").setDepth(11).setVisible(false);

    createWalkAnimations(this);

    addFootsteps(this, this.player, level, "volcano");
    addGuideArrow(this, this.player, "volcano", () => this.quitting || this.uiBlocking());

    // embers and ash on the crater's updraft with a faint heat shimmer, and
    // ash raining down on ashfall days; caption names the day's weather
    addAmbient(this, "volcano", { caption: true, since: back?.weather });
    addVolcanoFx(this, level, {
      hero: this.player,
      cracks: ASH_DECOR.flatMap(([kind, tx, ty]) => (kind === "crack" ? [cellCentre([tx, ty])] : [])),
      busy: () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
    });

    this.spawnMonsters();
    // now and then the volcano's jackpot out in the open, to be run down
    // (ui/Runner.ts): the only way a GILDED IMP is met
    this.runner = FieldRunner.roll(this, this.player, level, ENEMIES.gildedImp.texture, {
      region: "volcano",
      back: !!back,
      walls: SOLIDS,
      exits: [VOLCANO_ENTRY],
      zones: VOLCANO_ZONES,
      paused: () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
      // run down, so no grace holds it off (a find's, a fight's return): the
      // touch is the fight, as the seal's call is
      caught: (fleeing) => {
        this.encounterCooldown = 0;
        return this.startBattle("gildedImp", undefined, fleeing ? "hero" : null);
      },
    });

    this.spawnTreasures();
    // the field's three hidden star shards (shards.ts), taken by walking onto them
    new StarShards(this, "volcano", this.player, {
      found: () => this.holdFights(),
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      night: () => this.night,
    });

    this.physics.add.overlap(this.player, this.roamerGroup, (_p, roamer) => {
      // nor on the way to the title, which would then race the battle's fade
      if (this.encounterCooldown > 0 || this.uiBlocking() || this.quitting) return;
      const r = this.roamers.find((r) => r.sprite === roamer);
      // BattleScene.runBattle() already plays the boss fanfare for the boss
      // enemy; playing it here too would sound it twice.
      // who gets the first blow in, by how the two met (sceneCommon firstStrike)
      this.startBattle(r?.kind ?? "magmaSlime", undefined, r ? firstStrike(this.walk, r) : null);
    });

    const exit = this.add.zone(VOLCANO_ENTRY.x, VOLCANO_ENTRY.y, TILE * 2, TILE * 2);
    this.physics.add.existing(exit);
    this.physics.add.overlap(this.player, exit, () => {
      if (!this.exitingVolcano) this.exitVolcano();
    });
    addTownExitSign(this, this.player, VOLCANO_ENTRY.x, VOLCANO_ENTRY.y, !back);

    startWaterAnimation(this, this.layer, [[T_LAVA_A, T_LAVA_B]], LAVA_ANIM_DELAY);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    boundCameraToMap(this, VOLCANO_W * TILE, VOLCANO_H * TILE, true);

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
      // the drake, until it falls; then the chain's current step, as the
      // cave's popup does (objectiveLine). Read when the popup opens
      () => (!GameState.quest.volcanoBoss ? "BEWARE THE FLAME DRAKE!" : objectiveLine(GameState.quest)),
      () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
    );

    // exit, shrine, nest, seal, PEDDLER + unopened chests; the drake's crater is deliberately not marked
    this.minimap = new Minimap(this, level, this.player, [
      { x: VOLCANO_ENTRY.x, y: VOLCANO_ENTRY.y, color: 0xffd166, shape: "ring" },
      { ...VOLCANO_SHRINE_POS, color: 0x7dd3fc, shape: "diamond" },
      { ...cellCentre(NESTS.volcano.at), color: 0xfbbf24, shape: "x" },
      // the seal until it's broken, once the town has told of it (as
      // areaLeft's SEAL), and the PEDDLER on his day here
      ...(tipTold("seals") && GameState.seals.volcano !== "done"
        ? [{ ...cellCentre(SEALS.volcano.at), color: 0xf87171, shape: "pillar" as const }]
        : []),
      ...(Peddler.here("volcano") ? [{ ...VOLCANO_PEDDLER_POS, color: 0x4fd1c0 }] : []),
      ...VOLCANO_TREASURE_POS.filter((t) => !GameState.openedTreasures.includes(t.id)).map((t) => ({
        x: t.x,
        y: t.y,
        color: 0xfde047,
        shape: "plus" as const,
      })),
    ]);

    // a smoke haze by day, a full night on top of it
    this.night = new NightOverlay(this, 0.12, 0.4);
    // the lava glows red into the dark, swelling slowly with its own churn
    this.night.addLights(lightsOverTiles(level, LAVA, { radius: 136, color: 0xff5a1f, strength: 0.36, pulseMs: LAVA_ANIM_DELAY * 4 }));

    this.panels = new FieldPanels(this, this.fieldKeys);
    this.panels.add(new InventoryUI(this), "I");
    this.panels.add(new BestiaryUI(this), "B");
    this.panels.add(new AchievementsUI(this), "A");
    this.panels.add(new QuestLog(this), "Q");
    // the quit question (askQuitToTitle)
    this.dialogue = this.panels.add(new DialogueBox(this, []));
    // the field's shrine (shrine.ts): Z beside it offers gold for a blessing
    new Shrine(this, "volcano", VOLCANO_SHRINE_POS, this.player, this.dialogue, {
      ownKey: true,
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      prayed: () => this.holdFights(),
      night: this.night,
    });
    // the field's seal (seals.ts): its stone, its three rune plates, its keeper
    new Seal(this, "volcano", this.player, this.dialogue, {
      back: !!back,
      // asked for, so no grace holds it off (a find's, an arrival's): a call
      // that started no fight would leave the seal waiting on the next win
      fight: () => {
        this.encounterCooldown = 0;
        this.startBattle(SEALS.volcano.enemy as VolcanoKind, SEALS.volcano.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the field's nest (nest.ts): three fights back to back, once a day
    new Nest(this, "volcano", this.player, this.dialogue, {
      back: !!back,
      // asked for, as the seal's keeper is
      fight: (f) => {
        this.encounterCooldown = 0;
        this.startBattle(f.enemy as VolcanoKind, f.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the PEDDLER, on the days this field is his (peddler.ts)
    if (Peddler.here("volcano")) {
      new Peddler(this, VOLCANO_PEDDLER_POS, this.player, this.dialogue, {
        ownKey: true,
        blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
        bought: () => this.holdFights(),
      });
    }
    // touch has no :q: the settings' QUIT chip runs the same save-and-quit as YES
    this.panels.add(new SettingsUI(this, () => this.quit()), "CTRL+O");

    // under a panel, the quit question or the help the map's tags go and toasts wait
    whilePanelUp(this, () => this.uiBlocking());

    this.hud = new StatusHud(this);

    if (isTouchDevice()) this.touch = new TouchControls(this);

    saveOnShutdown(this, [this.minimap, this.panels, this.night, this.companionFollower, help, this.touch]);
  }

  update(_time: number, delta: number): void {
    GameState.minutes += (delta / 1000) * GameState.timeSpeed;
    this.hud.update();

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
      () => this.uiBlocking() || this.exitingVolcano,
      () => this.warpHome(),
    );

    if (this.uiBlocking()) {
      this.walk.halt();
      this.panels.update();
      wanderRoamers(this.roamers, delta);
      return;
    }

    if (this.panels.takeOpenKey()) return;

    // stood still through a scene change's fade: walked on, the fight's spot
    // could land on the exit, which took the hero back to town the moment the
    // battle returned
    const moving = this.walk.step(this.exitingVolcano);
    // the roamers with a temper (temper.ts) look out for a hero free to walk
    const hunted = !this.exitingVolcano && !this.fieldKeys.leaving();
    wanderRoamers(this.roamers, delta, hunted ? { hero: this.player, level: this.level, haven: VOLCANO_ENTRY } : undefined);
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
    if (this.exitingVolcano) return;
    askWarpHome(this, this.walk, this.dialogue, () => {
      this.exitingVolcano = true;
    });
  }

  // YES to the quit question, or the settings' QUIT chip on touch
  private quit(): void {
    this.quitting = true;
    saveAndQuit(this);
  }

  private exitVolcano(): void {
    if (this.exitingVolcano) return;
    this.exitingVolcano = true;
    walkOut(this, this.player, () => this.scene.start("Town", { fromVolcano: true }));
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
      Math.abs(this.player.x - VOLCANO_ENTRY.x) < EXIT_SAFE_RADIUS_X && Math.abs(this.player.y - VOLCANO_ENTRY.y) < EXIT_SAFE_RADIUS_Y;
    if (nearExit) return;
    // (half on the field's CALM DAY, omen.ts)
    const rate = 0.06 * (isNight() ? NIGHT_ENCOUNTER_MULT : 1) * omenFightRate() * (delta / 1000);
    if (Math.random() < rate) {
      this.startBattle();
    }
  }

  private escapeMonsterZone(): void {
    const spot = escapeFromZones(VOLCANO_ZONES, this.player.x, this.player.y, (tx, ty) => isLandingCell(this.level, tx, ty, KEEP_OFF));
    if (spot) this.player.setPosition(spot.x, spot.y);
  }

  private spawnMonsters(): void {
    this.roamerGroup = this.physics.add.group();
    for (const zone of VOLCANO_ZONES) {
      const isBoss = zone.count === 1;
      const n = rollZoneCount(zone);
      // the drake keeps addRoamer's spot; a pack starts spread over its box
      const spots = isBoss ? [] : zoneSpots(zone, n);
      for (let i = 0; i < n; i++) {
        const kind: VolcanoKind = isBoss ? "flameDrake" : (zone.kind ?? "magmaSlime");
        const roamer = addRoamer(this, this.roamerGroup, zone, kind, ENEMIES[kind].texture, isBoss);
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
    for (const t of VOLCANO_TREASURE_POS) {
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

  // richer than the snow field's chests, as the last region's should be:
  // more gold, and a HI-POTION where those give a POTION
  private openTreasure(id: string, chest: Phaser.GameObjects.Image): void {
    if (GameState.openedTreasures.includes(id)) return;
    GameState.openedTreasures.push(id);
    chest.setTexture("chest-open");
    this.holdFights();
    Sfx.chest();
    const gold = GameState.gainGold(25 + Math.floor(Math.random() * 26));
    let loot = "";
    const r = Math.random();
    if (r < 0.35) {
      if (GameState.gainItem("hiPotion") > 0) loot = " HI-POTION!";
    } else if (r < 0.6) {
      if (GameState.gainItem("candy") > 0) loot = " CANDY!";
    }
    if (loot) Sfx.pickup();
    chestLoot(this, chest, this.player, gold, loot);
    GameState.save();
  }

  // True when the fight begins; false when a fade is already under way or the
  // grace after a find or a fight still holds (then nothing happens).
  private startBattle(enemy?: VolcanoKind, keeper?: KeeperBout, opening: Opening | null = null): boolean {
    // A fade out either way is a scene change: the exit reached while a
    // battle fades, or a roamer met while the exit fades, started both scenes
    // at once and left the town running under the battle.
    if (this.encounterCooldown > 0 || this.exitingVolcano) return false; // already fading into a battle
    const roll = Math.random();
    const kind = enemy ?? fieldFoe("volcano", roll);
    // far under the hero it falls here, no battle (overrun.ts); else the
    // elite roll made for the meeting goes to the battle with it
    const met = keeper ? null : meetFoe(this, this.toasts, kind, this.player, this.roamers);
    if (met === "overrun") {
      this.encounterCooldown = ENCOUNTER_COOLDOWN;
      return true;
    }
    // an ordinary fight brings one or two more out of the rock (pack.ts);
    // a boss, the gilded one, an elite or the seal's or nest's keeper comes alone
    const pack = rollPack("volcano", { kind, elite: met, keeper: !!keeper });
    this.player.setVelocity(0, 0);
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    this.exitingVolcano = true;
    askCuts(kind, ...pack);
    encounterOut(this.cameras.main, 300, () => {
      noteFightSpot(this, { x: this.player.x, y: this.player.y, weather: weatherToday("volcano") });
      this.scene.start("Battle", { enemy: kind, from: "Volcano", keeper, elite: met, opening, pack });
    });
    return true;
  }
}
