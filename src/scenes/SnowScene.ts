import Phaser from "phaser";
import { Sfx, SNOW_THEME } from "../audio";
import { GAME_WIDTH } from "../config";
import { encounterOut } from "../fx";
import { GameState, isNight } from "../gameState";
import {
  buildSnow,
  escapeFromZones,
  rollZoneCount,
  SNOW_ENTRY,
  SNOW_FISH_POS,
  SNOW_H,
  SNOW_PEDDLER_POS,
  SNOW_SHRINE_POS,
  SNOW_TREASURE_POS,
  SNOW_W,
  SNOW_ZONES,
  TILE,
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
  justBackFromFight,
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
import { addFieldProps } from "../sceneryField";
import { cellCentre, type KeeperBout, SEALS } from "../seals";
import { AchievementsUI } from "../ui/AchievementsUI";
import { addAmbient } from "../ui/Ambient";
import { BestiaryUI } from "../ui/BestiaryUI";
import { CompanionSprite } from "../ui/CompanionSprite";
import { addCritters } from "../ui/Critters";
import { DialogueBox } from "../ui/DialogueBox";
import { FishingUI } from "../ui/Fishing";
import { addFootsteps } from "../ui/Footsteps";
import { addGuideArrow } from "../ui/GuideArrow";
import { addHelpPopup } from "../ui/HelpPopup";
import { InventoryUI } from "../ui/InventoryUI";
import { Minimap, SNOW_TILE_COLORS } from "../ui/Minimap";
import { chestLoot, watchChest } from "../ui/momentFx";
import { Nest } from "../ui/Nest";
import { NIGHT_ENCOUNTER_MULT, NightOverlay } from "../ui/NightOverlay";
import { addOutdoor } from "../ui/outdoorFx";
import { Peddler } from "../ui/Peddler";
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
import { SNOW_SKIN } from "./BootScene";

// Floating text over the snow gets the same dark rim as the TOWN marker: the
// field is light enough that the light blue and green labels lost their edges.
const TEXT_STROKE = "#1a1028";

const ENCOUNTER_COOLDOWN = 600;
// the share of frost moths that are the snow field's jackpot, AURORA MOTH
// (monsters.ts), roaming or met in the snow alike
const AURORA_MOTH_CHANCE = 0.035;
const ENTRY_GRACE = 1200;
const MAX_COOLDOWN_STEP = 50;
const EXIT_SAFE_RADIUS_X = TILE * 2;
const EXIT_SAFE_RADIUS_Y = TILE * 2.5;

type SnowKind = "frostMoth" | "auroraMoth" | "yeti" | "iceGolem";

// what stands in the field with a body (the runner's walls), and with the
// seal's plates where a fight's return must not set the hero down
const SOLIDS = [SNOW_SHRINE_POS, SNOW_PEDDLER_POS, cellCentre(SEALS.snow.at), cellCentre(NESTS.snow.at)];
const KEEP_OFF = [...SOLIDS, ...SEALS.snow.plates.map(cellCentre)];

export class SnowScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private companionFollower!: CompanionSprite;
  private treasure!: TreasureDigger;
  private shrine!: Shrine;
  private peddler: Peddler | null = null;
  private level: number[][] = [];
  private layer!: Phaser.Tilemaps.TilemapLayer;
  private objectLayer!: Phaser.Tilemaps.TilemapLayer;
  private roamerGroup!: Phaser.Physics.Arcade.Group;
  private roamers: Roamer<SnowKind>[] = [];
  private runner: FieldRunner | null = null;
  private encounterCooldown = 0;
  private exitingSnow = false;

  private walk!: HeroWalk;
  private fieldKeys!: FieldKeys;
  private keyZ!: Phaser.Input.Keyboard.Key;
  private zQueued = false;
  private quitting = false;
  private toasts!: FieldToasts;

  private hud!: StatusHud;
  private minimap!: Minimap;
  private panels!: FieldPanels;
  private dialogue!: DialogueBox;
  private fishing!: FishingUI;
  private night!: NightOverlay;
  private touch?: TouchControls;

  constructor() {
    super("Snow");
  }

  create(data?: { fromBattle?: boolean }): void {
    // Every entry (back from a fight, quit and continue) runs this same
    // instance again, fields and all: a Z queued while the last run faded
    // out would otherwise act on this run's first frame (FieldKeys: the rest).
    this.zQueued = false;
    // back from a fight (takeFightSpot): where it began, and none of an
    // arrival's title, caption or wait for the TOWN tag
    const back = takeFightSpot(this, data);
    Sfx.playBgm(SNOW_THEME);
    this.roamers = [];
    // Every entry gets a grace period, not just a return from battle: nothing
    // locked encounters when walking into the cave or forest, and their entry
    // tiles sit near a monster zone, so at night a fight fired immediately.
    this.encounterCooldown = ENTRY_GRACE;
    this.exitingSnow = false;
    this.quitting = false;

    // SAVED, the achievements and the snow's unlock tips; the first SHUTDOWN
    // listener (FieldToasts)
    this.toasts = new FieldToasts(this, { tip: "snow", blocked: () => this.uiBlocking() });

    const level = buildSnow();
    this.level = level;
    // snow-palette copies of the shared tilesets (SNOW_SKIN in art/tilesets.ts),
    // not a tint over the green ones: a tint can only darken, so the field stayed
    // green
    const layers = buildTileLayers(this, level, { skin: SNOW_SKIN });
    addBorderDressing(this, level, SNOW_SKIN, [SNOW_ENTRY, { x: SNOW_ENTRY.x - 2 * TILE, y: SNOW_ENTRY.y }]);
    this.layer = layers.terrain;
    this.objectLayer = layers.objects;
    addFieldProps(this, "snow", level, layers.objects);

    this.physics.world.setBounds(0, 0, SNOW_W * TILE, SNOW_H * TILE);

    if (!back) {
      const title = this.add
        .pixelText(GAME_WIDTH / 2, STATUS_HUD_HEIGHT + 24, "SNOW FIELD", retroStyle(8, "#a5f3fc"))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(95);
      fadeAreaTitle(this, title, "snow");
    }

    const at = back ?? { x: SNOW_ENTRY.x, y: SNOW_ENTRY.y + TILE * 2 };
    this.player = this.physics.add.sprite(at.x, at.y, heroIdleTexture(this, "down"));
    this.player.setCollideWorldBounds(true);
    stand(this, this.player, HERO_FEET);
    setHeroBody(this.player);
    // Both layers: every tree — the whole map border included — moved to the
    // object layer and carries its collision there, not on the ground.
    this.physics.add.collider(this.player, this.layer);
    this.physics.add.collider(this.player, this.objectLayer);

    // Step clear of every monster zone on entry, the same as the cave.
    this.escapeMonsterZone();

    const shadow = addGroundShadow(this, this.player);
    this.companionFollower = new CompanionSprite(this, this.player.x, this.player.y);
    this.treasure = new TreasureDigger(this, "snow", this.player, {
      toastY: FIELD_TOAST_Y,
      dug: () => this.holdFights(),
      night: () => this.night,
    });

    const weapon = this.add.sprite(this.player.x, this.player.y, "equip-sword").setDepth(11).setVisible(false);
    const shield = this.add.sprite(this.player.x, this.player.y, "equip-shield").setDepth(11).setVisible(false);

    createWalkAnimations(this);

    addFootsteps(this, this.player, level, "snow");
    addGuideArrow(this, this.player, "snow", () => this.quitting || this.uiBlocking());

    // snowfall swept by the odd gust: heavier on blizzard days, none on clear
    // ones; caption names the day's weather under the area title. No
    // fireflies: they followed the hero over the snow every night, a summer
    // meadow's light in a winter's; the night has the aurora and the
    // shooting stars on a clear one (NightSky), the snowfall on the rest.
    addAmbient(this, "snow", { caption: true, since: back?.weather });
    // its wind in the trees and over the snow, and what it shakes loose
    addOutdoor(this, "snow", { layers, level, skin: SNOW_SKIN, hero: this.player, faces: () => this.walk.faces() });
    // a bird over the snow now and then by day (ui/Critters.ts)
    addCritters(this, "snow");

    this.spawnMonsters();
    // now and then the field's jackpot out in the open, to be run down (ui/Runner.ts)
    this.runner = FieldRunner.roll(this, this.player, level, ENEMIES.auroraMoth.texture, {
      region: "snow",
      back: !!back,
      walls: SOLIDS,
      exits: [SNOW_ENTRY],
      zones: SNOW_ZONES,
      paused: () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
      // run down, so no grace holds it off (a find's, a fight's return): the
      // touch is the fight, as the seal's call is
      caught: (fleeing) => {
        this.encounterCooldown = 0;
        return this.startBattle("auroraMoth", undefined, fleeing ? "hero" : null);
      },
    });

    this.spawnTreasures();
    // the field's three hidden star shards (shards.ts), taken by walking onto them
    new StarShards(this, "snow", this.player, {
      found: () => this.holdFights(),
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      night: () => this.night,
    });

    stand(this, this.add.image(SNOW_FISH_POS.x, SNOW_FISH_POS.y - TILE, "sign"));
    this.add
      .pixelText(SNOW_FISH_POS.x, SNOW_FISH_POS.y - TILE - 48, "ICE FISHING", retroStyle(5, "#38bdf8"))
      .setOrigin(0.5)
      .setStroke(TEXT_STROKE, 4)
      .setDepth(11);
    this.fishing = new FishingUI(this, true);

    this.physics.add.overlap(this.player, this.roamerGroup, (_p, roamer) => {
      // nor on the way to the title, which would then race the battle's fade
      if (this.encounterCooldown > 0 || this.uiBlocking() || this.quitting) return;
      const r = this.roamers.find((r) => r.sprite === roamer);
      // BattleScene.runBattle() already plays the boss fanfare for the boss
      // enemy; playing it here too would sound it twice.
      // who gets the first blow in, by how the two met (sceneCommon firstStrike)
      this.startBattle(r?.kind ?? "frostMoth", undefined, r ? firstStrike(this.walk, r) : null);
    });

    const exit = this.add.zone(SNOW_ENTRY.x, SNOW_ENTRY.y, TILE * 2, TILE * 2);
    this.physics.add.existing(exit);
    this.physics.add.overlap(this.player, exit, () => {
      if (!this.exitingSnow) this.exitSnow();
    });
    addTownExitSign(this, this.player, SNOW_ENTRY.x, SNOW_ENTRY.y, !back);

    startWaterAnimation(this, this.layer);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    boundCameraToMap(this, SNOW_W * TILE, SNOW_H * TILE);

    const kb = this.input.keyboard!;
    this.walk = new HeroWalk(this, this.player, { shadow, companion: this.companionFollower, weapon, shield });
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyZ.on(Phaser.Input.Keyboard.Events.DOWN, (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
      if (!e.repeat) this.zQueued = true;
    });
    this.fieldKeys = new FieldKeys(this, { warp: true });
    const help = addHelpPopup(
      this,
      [
        ["HJKL", "MOVE"],
        // the ice hole, and the shrine, seal, nest, PEDDLER and a map's X as
        // in the other fields; 17 glyphs, under HelpPopup's COL_W
        ["Z", "FISH/CHECK"],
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
      // the golem, until it falls; then the chain's current step, as the
      // cave's popup does (objectiveLine). Read when the popup opens
      () => (!GameState.quest.snowBoss ? "BEWARE THE GLACIER GOLEM!" : objectiveLine(GameState.quest)),
      () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
    );

    // exit, ice hole, shrine, nest, seal, PEDDLER + unopened chests; the golem's basin is deliberately not marked
    this.minimap = new Minimap(
      this,
      level,
      this.player,
      [
        { x: SNOW_ENTRY.x, y: SNOW_ENTRY.y, color: 0xffd166, shape: "ring" },
        { x: SNOW_FISH_POS.x, y: SNOW_FISH_POS.y, color: 0x38bdf8, shape: "dot" },
        { ...SNOW_SHRINE_POS, color: 0x7dd3fc, shape: "diamond" },
        { ...cellCentre(NESTS.snow.at), color: 0xfbbf24, shape: "x" },
        // the seal until it's broken, once the town has told of it (as
        // areaLeft's SEAL), and the PEDDLER on his day here
        ...(tipTold("seals") && GameState.seals.snow !== "done"
          ? [{ ...cellCentre(SEALS.snow.at), color: 0xf87171, shape: "pillar" as const }]
          : []),
        ...(Peddler.here("snow") ? [{ ...SNOW_PEDDLER_POS, color: 0x4fd1c0 }] : []),
        ...SNOW_TREASURE_POS.filter((t) => !GameState.openedTreasures.includes(t.id)).map((t) => ({
          x: t.x,
          y: t.y,
          color: 0xfde047,
          shape: "plus" as const,
        })),
      ],
      SNOW_TILE_COLORS,
    );

    // thin highland shade by day, a proper night on top of it
    this.night = new NightOverlay(this, 0.1, 0.45);

    this.panels = new FieldPanels(this, this.fieldKeys);
    this.panels.add(new InventoryUI(this), "I");
    this.panels.add(new BestiaryUI(this), "B");
    this.panels.add(new AchievementsUI(this), "A");
    this.panels.add(new QuestLog(this), "Q");
    // the quit question (askQuitToTitle)
    this.dialogue = this.panels.add(new DialogueBox(this, []));
    // the field's shrine (shrine.ts): Z beside it (update) offers gold for a blessing
    // (no ownKey: the scene's Z prays, so `blocked` only hides the stone's Z
    // cue, ui/reachCue.ts, through the exits' and the fights' fades)
    this.shrine = new Shrine(this, "snow", SNOW_SHRINE_POS, this.player, this.dialogue, {
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      prayed: () => this.holdFights(),
      night: this.night,
    });
    // the field's seal (seals.ts): its stone, its three rune plates, its keeper
    new Seal(this, "snow", this.player, this.dialogue, {
      back: !!back,
      // asked for, so no grace holds it off (a find's, an arrival's): a call
      // that started no fight would leave the seal waiting on the next win
      fight: () => {
        this.encounterCooldown = 0;
        this.startBattle(SEALS.snow.enemy as SnowKind, SEALS.snow.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the field's nest (nest.ts): three fights back to back, once a day
    new Nest(this, "snow", this.player, this.dialogue, {
      back: !!back,
      // asked for, as the seal's keeper is
      fight: (f) => {
        this.encounterCooldown = 0;
        this.startBattle(f.enemy as SnowKind, f.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the PEDDLER, on the days this field is his (peddler.ts)
    this.peddler = Peddler.here("snow")
      ? new Peddler(this, SNOW_PEDDLER_POS, this.player, this.dialogue, {
          // (as the shrine's: only his Z cue reads it)
          blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
          bought: () => this.holdFights(),
        })
      : null;
    // touch has no :q: the settings' QUIT chip runs the same save-and-quit as YES
    this.panels.add(new SettingsUI(this, () => this.quit()), "CTRL+O");
    this.panels.add(this.fishing);

    // under a panel, the fishing hole's, the quit question or the help the
    // map's tags go, toasts wait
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
      () => this.uiBlocking() || this.exitingSnow,
      () => this.warpHome(),
    );

    // Items and the bestiary are reachable here too now; without them a low-HP
    // run through the cave or forest had no way to drink a potion outside of a
    // battle.
    if (this.uiBlocking()) {
      this.zQueued = false;
      this.walk.halt();
      this.panels.update();
      wanderRoamers(this.roamers, delta);
      return;
    }

    if (this.panels.takeOpenKey()) return;

    // dropped once the scene is leaving, as :q is (FieldKeys.leaving): in a
    // fight's fade a dig saved and the ice hole opened under the battle
    const zPressed = this.zQueued && !this.fieldKeys.leaving();
    this.zQueued = false;
    if (zPressed) {
      // a treasure map's X (ui/TreasureDig.ts) before the ice hole: it is the
      // nearer, smaller target and is kept 2 tiles clear of the hole
      if (this.treasure.tryDig()) return;
      // ...and the shrine, at the field's other end
      if (this.shrine.tryPray()) return;
      if (this.peddler?.tryTalk()) return;
      const dx = this.player.x - SNOW_FISH_POS.x;
      const dy = this.player.y - SNOW_FISH_POS.y;
      // (not on the Z that was skipping the fight's lines: justBackFromFight)
      if (dx * dx + dy * dy <= 120 * 120 && !justBackFromFight(this)) {
        Sfx.buy();
        this.fishing.open();
        return;
      }
    }

    // stood still through a scene change's fade: walked on, the fight's spot
    // could land on the exit, which took the hero back to town the moment the
    // battle returned
    const moving = this.walk.step(this.exitingSnow);
    // the roamers with a temper (temper.ts) look out for a hero free to walk
    const hunted = !this.exitingSnow && !this.fieldKeys.leaving();
    wanderRoamers(this.roamers, delta, hunted ? { hero: this.player, level: this.level, haven: SNOW_ENTRY } : undefined);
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
    if (this.exitingSnow) return;
    askWarpHome(this, this.walk, this.dialogue, () => {
      this.exitingSnow = true;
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

  private exitSnow(): void {
    if (this.exitingSnow) return;
    this.exitingSnow = true;
    walkOut(this, this.player, () => this.scene.start("Town", { fromSnow: true }));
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
      Math.abs(this.player.x - SNOW_ENTRY.x) < EXIT_SAFE_RADIUS_X && Math.abs(this.player.y - SNOW_ENTRY.y) < EXIT_SAFE_RADIUS_Y;
    if (nearExit) return;
    // (half on the field's CALM DAY, omen.ts)
    const rate = 0.06 * (isNight() ? NIGHT_ENCOUNTER_MULT : 1) * omenFightRate() * (delta / 1000);
    if (Math.random() < rate) {
      this.startBattle();
    }
  }

  private escapeMonsterZone(): void {
    const spot = escapeFromZones(SNOW_ZONES, this.player.x, this.player.y, (tx, ty) => isLandingCell(this.level, tx, ty, KEEP_OFF));
    if (spot) this.player.setPosition(spot.x, spot.y);
  }

  private spawnMonsters(): void {
    this.roamerGroup = this.physics.add.group();
    for (const zone of SNOW_ZONES) {
      const isBoss = zone.count === 1;
      const n = rollZoneCount(zone);
      // the golem keeps addRoamer's spot; a pack starts spread over its box
      const spots = isBoss ? [] : zoneSpots(zone, n);
      for (let i = 0; i < n; i++) {
        const base: SnowKind = isBoss ? "iceGolem" : (zone.kind ?? "frostMoth");
        const kind: SnowKind = base === "frostMoth" && Math.random() < AURORA_MOTH_CHANCE ? "auroraMoth" : base;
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
    for (const t of SNOW_TREASURE_POS) {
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
  private startBattle(enemy?: SnowKind, keeper?: KeeperBout, opening: Opening | null = null): boolean {
    // A fade out either way is a scene change: the exit reached while a
    // battle fades, or a roamer met while the exit fades, started both scenes
    // at once and left the town running under the battle.
    if (this.encounterCooldown > 0 || this.exitingSnow) return false; // already fading into a battle
    const roll = Math.random();
    const rolled = fieldFoe("snow", roll);
    const kind = enemy ?? (rolled === "frostMoth" && Math.random() < AURORA_MOTH_CHANCE ? "auroraMoth" : rolled);
    // far under the hero it falls here, no battle (overrun.ts); else the
    // elite roll made for the meeting goes to the battle with it
    const met = keeper ? null : meetFoe(this, this.toasts, kind, this.player, this.roamers);
    if (met === "overrun") {
      this.encounterCooldown = ENCOUNTER_COOLDOWN;
      return true;
    }
    // an ordinary fight brings one or two more out of the snow (pack.ts);
    // a boss, the aurora one, an elite or the seal's or nest's keeper comes alone
    const pack = rollPack("snow", { kind, elite: met, keeper: !!keeper });
    this.player.setVelocity(0, 0);
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    this.exitingSnow = true;
    askCuts(kind, ...pack);
    encounterOut(this.cameras.main, 300, () => {
      noteFightSpot(this, { x: this.player.x, y: this.player.y, weather: weatherToday("snow") });
      this.scene.start("Battle", { enemy: kind, from: "Snow", keeper, elite: met, opening, pack });
    });
    return true;
  }
}
