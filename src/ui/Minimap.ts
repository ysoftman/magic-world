import type Phaser from "phaser";
import { GAME_HEIGHT } from "../config";
import {
  T_ASH,
  T_GRASS,
  T_HOUSE,
  T_LAVA_A,
  T_LAVA_B,
  T_PATH,
  T_ROCK,
  T_SCORCH,
  T_SOIL,
  T_TALL,
  T_TREE,
  T_WATER_A,
  T_WATER_B,
  TILE,
} from "../levels";
import { guidePoints } from "../objective";
import { readableCanvas } from "../pixelart";
import { type Season, seasonToday } from "../season";
import type { Region } from "../weather";
import { calm, soft } from "./fxKit";
import { easeOut, LiveCells } from "./hudFx";
import { paintMap, pixelGlint, pixelRing } from "./minimapFx";
import { plateFrame } from "./panelFrame";
import { isTouchDevice } from "./TouchControls";

/** A landmark's mark on the minimap, drawn from MARKS. */
export type MarkerShape = "square" | "ring" | "plus" | "x" | "diamond" | "dot" | "pillar";

export interface MinimapMarker {
  x: number;
  y: number;
  color: number;
  /** what kind of place it is (MARKS); `square` when unset */
  shape?: MarkerShape;
}

// Each kind of landmark has its own mark, so a kind never rests on its colour
// alone (WCAG 1.4.1). As 4px squares the exit's, the nest's and the chests'
// yellows (#ffd166 / #fbbf24 / #fde047) were 8.5-18 apart (CIEDE) to a
// red-blind eye, the shrine's and the ice hole's blues 6.3 to a blue-blind
// one, and the town's SHOP and BOUNTY BOARD 6.4. One vocabulary on every map:
// - ring: a way to another area (a field's exit, the ABYSS's stair up, the
//   town's gates)
// - plus: a chest to open; the town's notice boards
// - x: a fight that waits there (a field's nest, the town's ARENA)
// - diamond: a field's shrine; the town's HOME
// - dot (in a dark rim): a fishing spot. On the snow's grey-blue the hole's
//   blue alone was about 1.2:1
// - pillar (4 wide, 8 tall): a field's seal, its red standing stone. Not an
//   x, though its keeper waits there as a nest's fights do: a red x and the
//   nest's amber one were the colours the x had to stop leaning on
// - square: anything else (a shop and the PEDDLER, the ELDER, the ABYSS's
//   stair down)
// Rows of game pixels: "#" the marker's colour, "o" the map's dark ground,
// "." left as it is. Every mark sits inside the quest ring's 10px hole but
// the `ring` mark's four corners, which just touch it, so a goal on a landmark reads
// as the ring around it. Drawn on whole pixels: a fractional 1px step comes
// out uneven.
const MARKS: Record<MarkerShape, readonly string[]> = {
  square: ["####", "####", "####", "####"],
  ring: ["########", "########", "##....##", "##....##", "##....##", "##....##", "########", "########"],
  plus: ["..##..", "..##..", "######", "######", "..##..", "..##.."],
  x: ["##..##", ".####.", "..##..", "..##..", ".####.", "##..##"],
  diamond: ["...##...", "..####..", ".######.", "########", "########", ".######.", "..####..", "...##..."],
  dot: [".oooo.", "o####o", "o####o", "o####o", "o####o", ".oooo."],
  pillar: ["####", "####", "####", "####", "####", "####", "####", "####"],
};
const MARK_RIM = 0x0b0b2b;

const css = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

// a mark centred on (x, y), over a thin dark rim of its own shape: on the
// painted ground a bare 4px square was one more speck
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, color: number, shape: MarkerShape): void {
  const rows = MARKS[shape];
  const left = Math.round(x - rows[0].length / 2);
  const top = Math.round(y - rows.length / 2);
  const each = (put: (px: number, py: number, ch: string) => void): void => {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) if (row[dx] !== ".") put(left + dx, top + dy, row[dx]);
    });
  };
  ctx.fillStyle = css(MARK_RIM);
  each((px, py) => {
    ctx.fillRect(px - 1, py, 3, 1);
    ctx.fillRect(px, py - 1, 1, 3);
  });
  each((px, py, ch) => {
    ctx.fillStyle = css(ch === "o" ? MARK_RIM : color);
    ctx.fillRect(px, py, 1, 1);
  });
}

// Tile index -> minimap color. Tiles the current scene doesn't know about
// (e.g. a future forest's own tile types) fall back to a neutral slate.
const TILE_COLORS: Record<number, number> = {
  [T_GRASS]: 0x1e7a34,
  [T_WATER_A]: 0x2563eb,
  [T_WATER_B]: 0x2563eb,
  [T_TREE]: 0x14532d,
  [T_PATH]: 0xb08968,
  [T_TALL]: 0x3fae49,
  [T_HOUSE]: 0x94a3b8,
  [T_SOIL]: 0x6b4a2f,
  // volcano: lava in the tile's own orange so the moat around the crater
  // reads at a glance; scorched zones a red-brown step off the ash, the way
  // tall grass sits a step off grass above
  [T_ASH]: 0x57534e,
  [T_LAVA_A]: 0xc2410c,
  [T_LAVA_B]: 0xc2410c,
  [T_ROCK]: 0x1c1917,
  [T_SCORCH]: 0x7c2d12,
};

// The snow field's own colours, laid over TILE_COLORS (SnowScene passes this).
// The field is a mid grey-blue rather than white so the white player dot and
// the yellow chest markers still stand out on it.
export const SNOW_TILE_COLORS: Record<number, number> = {
  [T_GRASS]: 0x8fa3b6,
  [T_WATER_A]: 0x2a6690,
  [T_WATER_B]: 0x2a6690,
  [T_TREE]: 0x1d4a3e,
  // the trodden path's warm frozen dirt (art/tilesets.ts SNOW_PATH_PALETTE),
  // darkened as its old cool grey was: the same luma, 110
  [T_PATH]: 0x746c64,
  // the scrub's dry sage (art/tilesets.ts SNOW_TALL_PALETTE), darkened as the
  // rest
  [T_TALL]: 0x7c8174,
};

// The forest's colours (ForestScene passes this): its darker moss, leaf-litter
// path and swamp water, so the map matches the ground it shows.
export const FOREST_TILE_COLORS: Record<number, number> = {
  [T_GRASS]: 0x3a5c3b,
  [T_WATER_A]: 0x1f5a5c,
  [T_WATER_B]: 0x1f5a5c,
  [T_TREE]: 0x0f3a22,
  [T_PATH]: 0x8a6e4c,
  [T_TALL]: 0x2b4a2f,
};

// The cave's colours (DungeonScene and AbyssScene pass this): warm grey stone
// floor, the monster zones' darker floor, lighter cool boulder walls, dark
// pools.
export const CAVE_TILE_COLORS: Record<number, number> = {
  [T_PATH]: 0x4a4540,
  [T_TALL]: 0x2f2b28,
  [T_ROCK]: 0x7a7d85,
  [T_WATER_A]: 0x1d3b5c,
  [T_WATER_B]: 0x1d3b5c,
};

// The town's and the forest's autumn (art/tilesets.ts AUTUMN_SKIN and
// FOREST_AUTUMN_SKIN): olive grass and rust trees, the paths and water as
// they were.
const AUTUMN_TILE_COLORS: Record<number, number> = {
  [T_GRASS]: 0x6f8a36,
  [T_TREE]: 0x9a4418,
  [T_TALL]: 0x5c7334,
};
const FOREST_AUTUMN_TILE_COLORS: Record<number, number> = {
  ...FOREST_TILE_COLORS,
  [T_GRASS]: 0x4f6a36,
  [T_TREE]: 0x6e2a10,
  [T_TALL]: 0x42582f,
};
// Which colours the town and the forest take in each season, after
// art/tilesets.ts seasonSkin(): the autumn sets above, and in winter the snow
// field's. A season left out keeps what the scene passed in.
const SEASON_COLORS: Partial<Record<Region, Partial<Record<Season, Record<number, number>>>>> = {
  town: { autumn: AUTUMN_TILE_COLORS, winter: SNOW_TILE_COLORS },
  forest: { autumn: FOREST_AUTUMN_TILE_COLORS, winter: SNOW_TILE_COLORS },
};

const MAX_W = 160;
const MAX_H = 120;
const PAD = 2;
// the hero's dot, and its dark rim a px round it, the corners off both
const DOT = 5;
const HERO_COLOR = 0xf5f5f5;
// clears the two-line key hint every scene draws along the bottom edge
const BOTTOM_MARGIN = 68;
// On touch the bottom-left corner is the d-pad's (y>=508), so the map sits
// above it instead, its bottom edge also clear of the dialogue box's speaker
// name (y=456) — the map can stay open while you talk to someone.
const TOUCH_BOTTOM = 450;

// The current quest step's marker: a magenta ring, apart from every landmark
// colour (yellow exits and chests, blue fishing, the white player dot) and,
// round, from every mark (MARKS),
// breathing slowly between full and faint rather than blinking.
const GOAL_COLOR = 0xff4fd8;
const GOAL_OUTER = 7;
const GOAL_INNER = 5;
const GOAL_PULSE_MS = 900;
// where it goes when it moves, or as the map comes up: a wide ring that
// closes on the spot
const GOAL_CALL_MS = 620;
const GOAL_CALL_FROM = 26;
// a ring let go of the hero's dot, and again after a rest
const HERO_PULSE_MS = 1100;
const HERO_PULSE_EVERY_MS = 1900;
const HERO_PULSE_TO = 11;
// the map rolls out from its left edge and back
const ROLL_OUT_MS = 150;
const ROLL_IN_MS = 100;
// a mark not on this map the last time it was looked at (the PEDDLER, a seal
// woken) rings in its own colour once the map is up
const FRESH_RINGS = 3;
const FRESH_RING_MS = 700;

// each map's marks as they were last looked at, this session: the first time
// there is nothing to tell apart
const seenMarks = new Map<string, Set<string>>();
const markId = (m: MinimapMarker): string => `${m.shape ?? "square"}:${m.x},${m.y},${m.color}`;

// which region's map each roaming scene is, for guidePoints()
const SCENE_REGION: Record<string, Region> = { Town: "town", Forest: "forest", Snow: "snow", Dungeon: "dungeon", Volcano: "volcano" };

// Small fixed-screen minimap overlay: the scene's tilemap 2D array is painted
// once into a picture (minimapFx.ts), landmarks passed in as world-space
// markers on it, and the player is a moving dot on top. Scroll-locked and
// anchored to the bottom-left corner so it clears the top HUD and the
// bottom-right hint text. Hidden until the scene toggles it (T key).
export class Minimap {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private border: Phaser.GameObjects.Rectangle;
  private map: Phaser.GameObjects.Image;
  // one picture a scene, painted the first time its map is opened (its marks,
  // the season and an ABYSS floor change with each visit)
  private paint: (() => void) | null;
  private hero: Phaser.GameObjects.Graphics;
  private live: LiveCells;
  // the picture's size: the rings on it are cut off at its edges
  readonly w: number;
  readonly h: number;
  private cell: number;
  private player: Phaser.GameObjects.Sprite;
  private goal: Phaser.GameObjects.Graphics;
  private goalKey: string | null = null;
  private goalSpots: { x: number; y: number }[] = [];
  private region: Region | undefined;
  private markers: MinimapMarker[];
  // up or down as asked for; `out` is how far it has rolled out by now
  private up = false;
  private out = 0;
  private sincePulse = 0;

  constructor(
    scene: Phaser.Scene,
    mapData: number[][],
    player: Phaser.GameObjects.Sprite,
    markers: MinimapMarker[] = [],
    tileColors: Record<number, number> = {},
  ) {
    this.scene = scene;
    this.player = player;
    this.markers = markers;
    const mapW = mapData.length > 0 ? mapData[0].length : 0;
    const mapH = mapData.length;
    const cell = mapW > 0 && mapH > 0 ? Math.min(MAX_W / mapW, MAX_H / mapH) : 1;
    this.cell = cell;
    this.w = Math.floor(mapW * cell);
    this.h = Math.floor(mapH * cell);
    const sceneKey = scene.sys.settings.key;
    this.region = SCENE_REGION[sceneKey];
    // the season's colours, read when the map is drawn as the scene's skin is
    const colors = (this.region && SEASON_COLORS[this.region]?.[seasonToday()]) || tileColors;

    this.paint = () => {
      const key = `minimap-${sceneKey}`;
      const canvas = readableCanvas(Math.max(1, this.w), Math.max(1, this.h));
      const ctx = canvas.getContext("2d");
      if (ctx && this.w > 0 && this.h > 0) {
        paintMap(ctx, mapData, (tile) => colors[tile] ?? TILE_COLORS[tile] ?? 0x334155, this.w, this.h, cell);
        for (const m of markers) drawMark(ctx, (m.x / TILE) * cell, (m.y / TILE) * cell, m.color, m.shape ?? "square");
      }
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addCanvas(key, canvas);
      this.map.setTexture(key).setOrigin(0);
    };

    // inside the border's PAD, where the dot is drawn: at the container's
    // corner the map and its markers sat 2px up and left of the hero's dot
    this.map = scene.add.image(PAD, PAD, "__WHITE").setOrigin(0);
    this.goal = scene.add.graphics().setPosition(PAD, PAD);
    if (!calm()) {
      scene.tweens.add({ targets: this.goal, alpha: 0.3, duration: GOAL_PULSE_MS, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    this.live = new LiveCells(scene, 0);
    this.live.layer.setPosition(PAD, PAD);
    const r = (DOT - 1) / 2;
    this.hero = scene.add.graphics();
    this.hero
      .fillStyle(MARK_RIM, 1)
      .fillRect(-r - 1, -r, DOT + 2, DOT)
      .fillRect(-r, -r - 1, DOT, DOT + 2);
    this.hero
      .fillStyle(HERO_COLOR, 1)
      .fillRect(-r, -r + 1, DOT, DOT - 2)
      .fillRect(-r + 1, -r, DOT - 2, DOT);

    this.border = plateFrame(scene.add.rectangle(0, 0, this.w + PAD * 2, this.h + PAD * 2, 0x0b0b2b).setOrigin(0));

    const bottom = isTouchDevice() ? TOUCH_BOTTOM : GAME_HEIGHT - BOTTOM_MARGIN;
    this.container = scene.add
      .container(12, bottom - (this.h + PAD * 2), [this.border, this.map, this.goal, this.live.layer, this.hero])
      .setScrollFactor(0)
      .setDepth(96)
      .setVisible(false);
  }

  toggle(): void {
    this.up = !this.up;
    this.scene.tweens.killTweensOf(this);
    if (this.up) {
      this.paint?.();
      this.paint = null;
      this.container.setVisible(true);
    }
    this.live.clear();
    this.roll();
    this.update();
    if (calm()) {
      this.out = this.up ? 1 : 0;
      this.rolled();
      return;
    }
    this.scene.tweens.add({
      targets: this,
      out: this.up ? 1 : 0,
      duration: this.up ? ROLL_OUT_MS : ROLL_IN_MS,
      ease: this.up ? "Cubic.easeOut" : "Quad.easeIn",
      onUpdate: () => this.roll(),
      onComplete: () => this.rolled(),
    });
  }

  isVisible(): boolean {
    return this.up;
  }

  // as far out as `out`: the picture cut there, the frame closed round it
  private roll(): void {
    const w = Math.round((this.w * Math.max(0.04, this.out)) / 2) * 2;
    this.map.setCrop(0, 0, w, this.h);
    this.border.setSize(w + PAD * 2, this.h + PAD * 2);
    // what lies on it waits for all of it
    const all = this.out >= 1;
    this.goal.setVisible(all);
    this.hero.setVisible(all);
  }

  private rolled(): void {
    this.roll();
    if (!this.up) {
      this.container.setVisible(false);
      return;
    }
    this.sincePulse = HERO_PULSE_EVERY_MS;
    // an ABYSS floor (no region) is a new map each time
    const known = this.region && seenMarks.get(this.region);
    const isFresh = (m: MinimapMarker): boolean => !!known && !known.has(markId(m));
    const fresh = new Set(this.markers.filter(isFresh));
    if (this.region) seenMarks.set(this.region, new Set(this.markers.map(markId)));
    if (calm()) return;
    this.callGoal();
    // the marks light one after another, and one that is new here rings
    const strong = soft() ? 0.5 : 0.95;
    this.markers.forEach((m, i) => {
      const [x, y] = [(m.x / TILE) * this.cell, (m.y / TILE) * this.cell];
      const wait = 40 + i * 35;
      this.live.play(
        260,
        (g, t) => pixelGlint(g.fillStyle(0xffffff, strong * (1 - t * 0.5)), x, y, 7 * Math.sin(Math.PI * t)),
        undefined,
        wait,
      );
      if (!fresh.has(m)) return;
      for (let n = 0; n < FRESH_RINGS; n++) {
        const ring = (g: Phaser.GameObjects.Graphics, t: number): void => {
          const at = 5 + 12 * easeOut(t);
          pixelRing(g.fillStyle(m.color, strong * (1 - t)), x, y, at, at - 2, this);
        };
        this.live.play(FRESH_RING_MS, ring, undefined, wait + 200 + n * FRESH_RING_MS * 0.8);
      }
    });
  }

  // Called every frame by the owning scene; cheap — repositions the dot, runs
  // the rings that are out, and redraws the quest marker only when the step
  // or its spot has moved.
  update(): void {
    if (!this.container.visible) return;
    const x = (this.player.x / TILE) * this.cell;
    const y = (this.player.y / TILE) * this.cell;
    this.hero.setPosition(Math.round(PAD + x), Math.round(PAD + y));
    this.drawGoal();
    if (this.out < 1 || calm()) return;
    const dt = Math.min(50, this.scene.game.loop.delta);
    this.sincePulse += dt;
    if (this.sincePulse >= HERO_PULSE_EVERY_MS) {
      this.sincePulse = 0;
      this.live.play(HERO_PULSE_MS, (g, t) => {
        // about the dot, where it is by now
        const at = 3.5 + (HERO_PULSE_TO - 3.5) * easeOut(t);
        pixelRing(
          g.fillStyle(0xffffff, (soft() ? 0.5 : 0.85) * (1 - t)),
          this.hero.x - PAD + 0.5,
          this.hero.y - PAD + 0.5,
          at,
          at - 1.2,
          this,
        );
      });
    }
    this.live.step(dt);
  }

  // Rings the quest's current goal: the spot itself on this map, or this map's
  // way towards it when it lies in another region (objective.ts), which in the
  // cave before the first dive is the ABYSS stair rather than the way out.
  private drawGoal(): void {
    const points = this.region ? guidePoints(this.region) : [];
    const key = points.map((p) => `${p.x},${p.y}`).join("|");
    if (key === this.goalKey) return;
    this.goalKey = key;
    this.goal.clear().fillStyle(GOAL_COLOR, 1);
    for (const p of points) {
      // on the same spot the landmark dots are drawn at
      const x = Math.round((p.x / TILE) * this.cell);
      const y = Math.round((p.y / TILE) * this.cell);
      pixelRing(this.goal, x, y, GOAL_OUTER, GOAL_INNER);
      this.goal.fillRect(x - 1, y - 1, 2, 2);
    }
    this.goalSpots = points.map((p) => ({ x: (p.x / TILE) * this.cell, y: (p.y / TILE) * this.cell }));
    if (this.up && this.out >= 1) this.callGoal();
  }

  // a wide ring closing on each spot the goal is at
  private callGoal(): void {
    if (calm()) return;
    for (const { x, y } of this.goalSpots) {
      this.live.play(GOAL_CALL_MS, (g, t) => {
        const at = GOAL_CALL_FROM + (GOAL_OUTER - GOAL_CALL_FROM) * easeOut(t);
        pixelRing(g.fillStyle(GOAL_COLOR, (soft() ? 0.5 : 0.9) * Math.min(1, t * 3)), x, y, at, at - 2, this);
      });
    }
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.killTweensOf(this.goal);
    this.container.destroy();
  }
}
