import Phaser from "phaser";
import { FOREST_THEME, Sfx } from "../audio";
import { GAME_WIDTH } from "../config";
import { encounterOut } from "../fx";
import { econDay, GameState, isNight } from "../gameState";
import {
  buildForest,
  escapeFromZones,
  FOREST_ENTRY,
  FOREST_H,
  FOREST_PEDDLER_POS,
  FOREST_SHRINE_POS,
  FOREST_TREASURE_POS,
  FOREST_W,
  FOREST_ZONES,
  rollZoneCount,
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
import { type Season, seasonLook, seasonToday } from "../season";
import { AchievementsUI } from "../ui/AchievementsUI";
import { addAmbient } from "../ui/Ambient";
import { BestiaryUI } from "../ui/BestiaryUI";
import { CompanionSprite } from "../ui/CompanionSprite";
import { addCritters } from "../ui/Critters";
import { DialogueBox } from "../ui/DialogueBox";
import { addFootsteps } from "../ui/Footsteps";
import { addGuideArrow } from "../ui/GuideArrow";
import { addHelpPopup } from "../ui/HelpPopup";
import { InventoryUI } from "../ui/InventoryUI";
import { FOREST_TILE_COLORS, Minimap } from "../ui/Minimap";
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
import { type Weather, weatherOn, weatherToday } from "../weather";
import { seasonSkin } from "./BootScene";

const ENCOUNTER_COOLDOWN = 600;
// the share of wasps that are the forest's jackpot, SILVER WASP (monsters.ts),
// roaming or met in the grass alike
const SILVER_WASP_CHANCE = 0.035;
const ENTRY_GRACE = 1200;
const MAX_COOLDOWN_STEP = 50;
const EXIT_SAFE_RADIUS_X = TILE * 2;
const EXIT_SAFE_RADIUS_Y = TILE * 2.5;
// the fade out to the forest built again for a new season, a fight's length
const SEASON_FADE = 300;

type ForestKind = "wasp" | "silverWasp" | "spider" | "orc" | "mossGolem";

// what stands in the field with a body (the runner's walls), and with the
// seal's plates where a fight's return must not set the hero down
const SOLIDS = [FOREST_SHRINE_POS, FOREST_PEDDLER_POS, cellCentre(SEALS.forest.at), cellCentre(NESTS.forest.at)];
const KEEP_OFF = [...SOLIDS, ...SEALS.forest.plates.map(cellCentre)];

export class ForestScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private companionFollower!: CompanionSprite;
  private level: number[][] = [];
  private layer!: Phaser.Tilemaps.TilemapLayer;
  private objectLayer!: Phaser.Tilemaps.TilemapLayer;
  private roamerGroup!: Phaser.Physics.Arcade.Group;
  private roamers: Roamer<ForestKind>[] = [];
  private runner: FieldRunner | null = null;
  private encounterCooldown = 0;
  private exitingForest = false;

  private walk!: HeroWalk;
  private fieldKeys!: FieldKeys;
  private quitting = false;
  // the season the forest was built in (or last turned to in place), and
  // the fade out to building it again once the clock moves it into another
  // look (turnSeason)
  private season: Season = "spring";
  private turningSeason = false;
  private toasts!: FieldToasts;

  private hud!: StatusHud;
  private minimap!: Minimap;
  private panels!: FieldPanels;
  private dialogue!: DialogueBox;
  private night!: NightOverlay;
  private touch?: TouchControls;

  constructor() {
    super("Forest");
  }

  // `turn`: built again for a new season (turnSeason) round a hero who never
  // left: where they stood, the map as they left it and the sky they saw, and
  // none of an arrival's title, caption or step out of the monster zones
  create(data?: { turn?: { at: { x: number; y: number }; mapOpen: boolean; weather: Weather }; fromBattle?: boolean }): void {
    const turn = data?.turn;
    // back from a fight (takeFightSpot): the same, where the fight began
    const back = takeFightSpot(this, data);
    Sfx.playBgm(FOREST_THEME);
    this.roamers = [];
    // Every entry gets a grace period, not just a return from battle: nothing
    // locked encounters when walking into the cave or forest, and their entry
    // tiles sit near a monster zone, so at night a fight fired immediately.
    this.encounterCooldown = ENTRY_GRACE;
    this.exitingForest = false;
    this.quitting = false;
    this.turningSeason = false;

    // SAVED and the achievements; the first SHUTDOWN listener (FieldToasts)
    this.toasts = new FieldToasts(this, { blocked: () => this.uiBlocking() });

    const level = buildForest();
    this.level = level;
    // forest-palette copies of the shared tilesets (FOREST_SKIN in
    // art/tilesets.ts) rather than a tint over the town's grass, which only
    // ever darkened it; in autumn and winter the season's (seasonSkin)
    this.season = seasonToday();
    const layers = buildTileLayers(this, level, { skin: seasonSkin("forest") });
    // the wall of trees round the glade, thickened; clear of the way out and its sign
    addBorderDressing(this, level, seasonSkin("forest"), [FOREST_ENTRY, { x: FOREST_ENTRY.x - 2 * TILE, y: FOREST_ENTRY.y }]);
    this.layer = layers.terrain;
    this.objectLayer = layers.objects;
    addFieldProps(this, "forest", level, layers.objects);

    this.physics.world.setBounds(0, 0, FOREST_W * TILE, FOREST_H * TILE);

    if (!turn && !back) {
      const title = this.add
        .pixelText(GAME_WIDTH / 2, STATUS_HUD_HEIGHT + 24, "THE FOREST", retroStyle(8, "#4ade80"))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(95);
      fadeAreaTitle(this, title, "forest");
    }

    const at = turn?.at ?? back ?? { x: FOREST_ENTRY.x, y: FOREST_ENTRY.y + TILE * 2 };
    this.player = this.physics.add.sprite(at.x, at.y, heroIdleTexture(this, "down"));
    this.player.setCollideWorldBounds(true);
    stand(this, this.player, HERO_FEET);
    setHeroBody(this.player);
    // Both layers: every tree — the whole map border included — moved to the
    // object layer and carries its collision there, not on the ground.
    this.physics.add.collider(this.player, this.layer);
    this.physics.add.collider(this.player, this.objectLayer);

    // Step clear of every monster zone on entry, the same as the cave
    if (!turn) this.escapeMonsterZone();

    const shadow = addGroundShadow(this, this.player);
    this.companionFollower = new CompanionSprite(this, this.player.x, this.player.y);
    // treasure maps to this region: the glint over each X, and Z to dig
    new TreasureDigger(this, "forest", this.player, {
      toastY: FIELD_TOAST_Y,
      ownKey: true,
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      dug: () => this.holdFights(),
      night: () => this.night,
    });

    const weapon = this.add.sprite(this.player.x, this.player.y, "equip-sword").setDepth(11).setVisible(false);
    const shield = this.add.sprite(this.player.x, this.player.y, "equip-shield").setDepth(11).setVisible(false);

    createWalkAnimations(this);

    addFootsteps(this, this.player, level, "forest");
    addGuideArrow(this, this.player, "forest", () => this.quitting || this.uiBlocking());

    // falling leaves by day, fireflies by night, rain on wet days; caption
    // names the day's weather under the area title (on a season's turn only
    // if the sky changed with it)
    addAmbient(this, "forest", { caption: true, since: turn?.weather ?? back?.weather, level });
    // its wind in the trees and the undergrowth, and what it shakes loose
    addOutdoor(this, "forest", { layers, level, skin: seasonSkin("forest"), hero: this.player, faces: () => this.walk.faces() });
    // butterflies and birds by day, frogs by the ponds
    addCritters(this, "forest", { level, avoid: [FOREST_ENTRY, FOREST_SHRINE_POS, ...FOREST_TREASURE_POS] });

    this.spawnMonsters();
    // now and then the field's jackpot out in the open, to be run down (ui/Runner.ts)
    this.runner = turn
      ? null
      : FieldRunner.roll(this, this.player, level, ENEMIES.silverWasp.texture, {
          region: "forest",
          back: !!back,
          walls: SOLIDS,
          exits: [FOREST_ENTRY],
          zones: FOREST_ZONES,
          paused: () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
          // run down, so no grace holds it off (a find's, a fight's return): the
          // touch is the fight, as the seal's call is
          caught: (fleeing) => {
            this.encounterCooldown = 0;
            return this.startBattle("silverWasp", undefined, fleeing ? "hero" : null);
          },
        });

    this.spawnTreasures();
    // the field's three hidden star shards (shards.ts), taken by walking onto them
    new StarShards(this, "forest", this.player, {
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
      this.startBattle(r?.kind ?? "wasp", undefined, r ? firstStrike(this.walk, r) : null);
    });

    const exit = this.add.zone(FOREST_ENTRY.x, FOREST_ENTRY.y, TILE * 2, TILE * 2);
    this.physics.add.existing(exit);
    this.physics.add.overlap(this.player, exit, () => {
      if (!this.exitingForest) this.exitForest();
    });
    addTownExitSign(this, this.player, FOREST_ENTRY.x, FOREST_ENTRY.y, !turn && !back);

    startWaterAnimation(this, this.layer);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    boundCameraToMap(this, FOREST_W * TILE, FOREST_H * TILE);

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
      // the golem, until it falls; then the chain's current step, as the
      // cave's popup does (objectiveLine). Read when the popup opens
      () => (!GameState.quest.forestBoss ? "FIND THE MOSS GOLEM!" : objectiveLine(GameState.quest)),
      () => this.uiBlocking() || this.quitting || this.fieldKeys.leaving(),
    );

    // exit, shrine, nest, seal, PEDDLER + unopened chests; the golem's clearing is deliberately not marked
    this.minimap = new Minimap(
      this,
      level,
      this.player,
      [
        { x: FOREST_ENTRY.x, y: FOREST_ENTRY.y, color: 0xffd166, shape: "ring" },
        { ...FOREST_SHRINE_POS, color: 0x7dd3fc, shape: "diamond" },
        { ...cellCentre(NESTS.forest.at), color: 0xfbbf24, shape: "x" },
        // the seal until it's broken, once the town has told of it (as
        // areaLeft's SEAL), and the PEDDLER on his day here
        ...(tipTold("seals") && GameState.seals.forest !== "done"
          ? [{ ...cellCentre(SEALS.forest.at), color: 0xf87171, shape: "pillar" as const }]
          : []),
        ...(Peddler.here("forest") ? [{ ...FOREST_PEDDLER_POS, color: 0x4fd1c0 }] : []),
        ...FOREST_TREASURE_POS.filter((t) => !GameState.openedTreasures.includes(t.id)).map((t) => ({
          x: t.x,
          y: t.y,
          color: 0xfde047,
          shape: "plus" as const,
        })),
      ],
      FOREST_TILE_COLORS,
    );
    if (turn?.mapOpen) this.minimap.toggle();

    // canopy shade all day, and a proper night on top of it
    this.night = new NightOverlay(this, 0.15, 0.4);

    this.panels = new FieldPanels(this, this.fieldKeys);
    this.panels.add(new InventoryUI(this), "I");
    this.panels.add(new BestiaryUI(this), "B");
    this.panels.add(new AchievementsUI(this), "A");
    this.panels.add(new QuestLog(this), "Q");
    // the quit question (askQuitToTitle)
    this.dialogue = this.panels.add(new DialogueBox(this, []));
    // the field's shrine (shrine.ts): Z beside it offers gold for a blessing
    new Shrine(this, "forest", FOREST_SHRINE_POS, this.player, this.dialogue, {
      ownKey: true,
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      prayed: () => this.holdFights(),
      night: this.night,
    });
    // the field's seal (seals.ts): its stone, its three rune plates, its keeper
    new Seal(this, "forest", this.player, this.dialogue, {
      // (a season's turn rebuilds the forest about a hero who never left: the
      // runes lit so far stay lit, as over a fight)
      back: !!back || !!turn,
      // asked for, so no grace holds it off (a find's, an arrival's): a call
      // that started no fight would leave the seal waiting on the next win
      fight: () => {
        this.encounterCooldown = 0;
        this.startBattle(SEALS.forest.enemy as ForestKind, SEALS.forest.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the field's nest (nest.ts): three fights back to back, once a day
    new Nest(this, "forest", this.player, this.dialogue, {
      back: !!back,
      // asked for, as the seal's keeper is
      fight: (f) => {
        this.encounterCooldown = 0;
        this.startBattle(f.enemy as ForestKind, f.bout);
      },
      blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
      found: () => this.holdFights(),
      night: this.night,
    });
    // the PEDDLER, on the days this field is his (peddler.ts)
    if (Peddler.here("forest")) {
      new Peddler(this, FOREST_PEDDLER_POS, this.player, this.dialogue, {
        ownKey: true,
        blocked: () => this.quitting || this.fieldKeys.leaving() || this.uiBlocking(),
        bought: () => this.holdFights(),
      });
    }
    // touch has no :q: the settings' QUIT chip runs the same save-and-quit as YES
    this.panels.add(new SettingsUI(this, () => this.quit()), "CTRL+O");

    // under a panel, the quit question or the help the map's tags go, toasts wait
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

    // W: the warp home question, not over a panel or a way out already begun
    this.fieldKeys.takeWarpKey(
      () => this.uiBlocking() || this.exitingForest,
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

    // The clock moved the forest into a new season while the hero was in it:
    // not under a panel (above), nor on the way out or into a fight
    // (encounterCooldown covers its fade, and the entry grace). A new look of
    // the ground (seasonLook) builds the forest again; spring into summer,
    // the same ground, needs nothing (the air turns its sky itself).
    const season = seasonToday();
    if (season !== this.season && !this.exitingForest && this.encounterCooldown <= 0) {
      if (seasonLook("forest", season) !== seasonLook("forest", this.season)) {
        this.turnSeason();
        return;
      }
      this.season = season;
    }

    if (this.panels.takeOpenKey()) return;

    // stood still through a scene change's fade: walked on, the fight's spot
    // could land on the exit, which took the hero back to town the moment the
    // battle returned
    const moving = this.walk.step(this.exitingForest);
    // the roamers with a temper (temper.ts) look out for a hero free to walk
    const hunted = !this.exitingForest && !this.fieldKeys.leaving();
    wanderRoamers(this.roamers, delta, hunted ? { hero: this.player, level: this.level, haven: FOREST_ENTRY } : undefined);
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
    if (this.exitingForest) return;
    askWarpHome(this, this.walk, this.dialogue, () => {
      this.exitingForest = true;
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

  // The skin, the border trees, the footprints, the air (Ambient) and the
  // minimap's colours are all picked in create(), so rather than repaint each,
  // fade out and build the forest again with the hero where they stand. The
  // roamers are rolled afresh, as after any fight.
  private turnSeason(): void {
    this.turningSeason = true;
    // the roamers still wander (update) and would start a fight on contact
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    this.walk.idle();
    this.cameras.main.fadeOut(SEASON_FADE, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.restart({
        // the sky as it was under the old season's odds: weatherToday() has
        // already turned with the clock
        turn: {
          at: { x: this.player.x, y: this.player.y },
          mapOpen: this.minimap.isVisible(),
          weather: weatherOn(econDay(), "forest", this.season),
        },
      });
    });
  }

  private exitForest(): void {
    if (this.exitingForest) return;
    this.exitingForest = true;
    walkOut(this, this.player, () => this.scene.start("Town", { fromForest: true }));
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
    // only while the hero walks: stood still (by a chest, over a map,
    // deciding the way) a fight still came every ~17s
    if (!moving) return;
    // nor while a runner is being chased (ui/Runner.ts): its fight is the one to win
    if (this.runner?.fleeing()) return;
    const nearExit =
      Math.abs(this.player.x - FOREST_ENTRY.x) < EXIT_SAFE_RADIUS_X && Math.abs(this.player.y - FOREST_ENTRY.y) < EXIT_SAFE_RADIUS_Y;
    if (nearExit) return;
    // (half on the field's CALM DAY, omen.ts)
    const rate = 0.06 * (isNight() ? NIGHT_ENCOUNTER_MULT : 1) * omenFightRate() * (delta / 1000);
    if (Math.random() < rate) {
      this.startBattle();
    }
  }

  private escapeMonsterZone(): void {
    const spot = escapeFromZones(FOREST_ZONES, this.player.x, this.player.y, (tx, ty) => isLandingCell(this.level, tx, ty, KEEP_OFF));
    if (spot) this.player.setPosition(spot.x, spot.y);
  }

  private spawnMonsters(): void {
    this.roamerGroup = this.physics.add.group();
    for (const zone of FOREST_ZONES) {
      const isBoss = zone.count === 1;
      const n = rollZoneCount(zone);
      // the golem keeps addRoamer's spot; a pack starts spread over its box
      const spots = isBoss ? [] : zoneSpots(zone, n);
      for (let i = 0; i < n; i++) {
        const base: ForestKind = isBoss ? "mossGolem" : (zone.kind ?? "wasp");
        const kind: ForestKind = base === "wasp" && Math.random() < SILVER_WASP_CHANCE ? "silverWasp" : base;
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
    for (const t of FOREST_TREASURE_POS) {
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
  private startBattle(enemy?: ForestKind, keeper?: KeeperBout, opening: Opening | null = null): boolean {
    // A fade out either way is a scene change: the exit reached while a
    // battle fades, or a roamer met while the exit fades, started both scenes
    // at once and left the town running under the battle.
    if (this.encounterCooldown > 0 || this.exitingForest) return false; // already fading into a battle
    const roll = Math.random();
    const rolled = fieldFoe("forest", roll);
    const kind = enemy ?? (rolled === "wasp" && Math.random() < SILVER_WASP_CHANCE ? "silverWasp" : rolled);
    // far under the hero it falls here, no battle (overrun.ts); else the
    // elite roll made for the meeting goes to the battle with it
    const met = keeper ? null : meetFoe(this, this.toasts, kind, this.player, this.roamers);
    if (met === "overrun") {
      this.encounterCooldown = ENCOUNTER_COOLDOWN;
      return true;
    }
    // an ordinary fight brings one or two more out of the grass (pack.ts);
    // a boss, the silver one, an elite or the seal's or nest's keeper comes alone
    const pack = rollPack("forest", { kind, elite: met, keeper: !!keeper });
    this.player.setVelocity(0, 0);
    this.encounterCooldown = ENCOUNTER_COOLDOWN;
    this.exitingForest = true;
    askCuts(kind, ...pack);
    encounterOut(this.cameras.main, 300, () => {
      noteFightSpot(this, { x: this.player.x, y: this.player.y, weather: weatherToday("forest") });
      this.scene.start("Battle", { enemy: kind, from: "Forest", keeper, elite: met, opening, pack });
    });
    return true;
  }
}
