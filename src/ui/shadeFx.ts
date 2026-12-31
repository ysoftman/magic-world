import Phaser from "phaser";
import { GameState } from "../gameState";
import { T_LAVA_A, T_LAVA_B, TILE } from "../levels";
import { ENEMIES } from "../monsters";
import { NPC_FEET } from "../npcSheets";
import { ART_PX, readableCanvas, texelsOf } from "../pixelart";
import { seasonLook } from "../season";
import { fieldStance } from "../sheetMonsters";
import { type Region, weatherToday } from "../weather";
import { LaidImage } from "./laidImage";
import { castBy, type Lamp } from "./lamplight";
import { type Cast, castAt, regionOf, sunThrough } from "./sun";
import { type Mirrored, WaterFx } from "./waterFx";

// The shadows on the ground of every walkable map: what stands there is a
// drawn picture now, and with nothing under it the trees and the rocks read
// as stuck on. Two kinds, both under everything that stands:
//
// - What does not move (trees, rocks, buildings, stones, chests, signs) is
//   drawn into one layer of 2px cells over the ground, in tiles of CHUNK
//   cells: each thing's own outline laid over by the sun (ui/sun.ts), and a
//   dark patch where it touches the ground, which stays when the sun does
//   not. One layer, so two trees' shadows meet as one shade and not a darker
//   patch. As the sun moves a tile a frame is drawn again, so the shadows
//   creep round through the day at no cost to see.
// - Who walks (the hero, the people, the monsters, the companion) casts its
//   own picture of the moment, black and laid over by the same sun: an Image
//   given a skew as it is drawn, so its legs go as the walker's do. A
//   monster had no shadow at all, and gets the patch at its feet as well,
//   the one the hero and the people have (pixelart.ts addGroundShadow).
//
// Nothing here is told what is on the map: it reads the scene once its
// create() is done, and the few things that change (a chest opened, HOME
// built up, the F2 editor) are found by looking again twice a second.

// over the ground's own overlays (1) and the dug field (1.5), under the wall
// of trees (1.8, 2) and all that stands
const GROUND_DEPTH = 1.6;
// over the shade of what stands and still under all of it: one who walks by a
// tree throws a shadow on the ground behind it, not up its crown
const WALKER_DEPTH = 1.7;
const PATCH_DEPTH = 5;

// The shade's ink, laid on at an alpha: a blue dark, as the sky still lights
// what the sun does not; bluest on snow, no blue over the crater's embers.
const INK: Record<Region, number> = { town: 0x07102a, forest: 0x050d22, snow: 0x1b2f63, volcano: 0x0c0508, dungeon: 0x030408 };
const SNOW_INK = 0x1b2f63;
// the patch where a thing touches the ground, with the sun and without
const TOUCH = 0.26;
// The forest's, the crater's and the cave's floors are near black, and the outlines of what
// stands on them too: any darker under them and those sink in.
const DIM_FLOOR: Partial<Record<Region, number>> = { forest: 0.7, volcano: 0.5, dungeon: 0.75 };

// a shadow thins to its tip: at this many px up what casts it it would be gone
const TIP_PX = 230;

const CHUNK = 256;
const CHUNK_PX = CHUNK * ART_PX;
const TILE_CELLS = TILE / ART_PX;
// lava, by `y * MAP_ROW + x` of its tile
const MAP_ROW = 1024;

/** An outline in ART_PX cells, by whether each is solid. */
interface Outline {
  w: number;
  h: number;
  solid: Uint8Array;
  /** rows down to under its lowest solid one, and that row's and its neighbours' ends */
  foot: number;
  left: number;
  right: number;
}
interface Caster {
  outline: Outline;
  /** its picture, for the pool it may stand at */
  key: string;
  frame: string;
  /** its left column and the row under its foot, in the map's cells */
  x: number;
  y: number;
  /** how much of its picture's height it stands: a building's is mostly roof */
  tall: number;
  /** half the patch it touches the ground with, in cells; 0 for none */
  patch: number;
}

// What casts besides the maps' own tiles (trees, rocks), by texture key.
// `tall` as above; `patch` false where the scene lays one of its own under it.
interface Kind {
  key: RegExp;
  tall?: number;
  patch?: false;
}
const KINDS: readonly Kind[] = [
  // the wall's shrubs and stones, a tileset's tiles (sceneCommon addBorderDressing)
  { key: /^tiles16/ },
  { key: /^(house|hut|stall|forge|gate|tent|lodge)(-\w+)*$/, tall: 0.62, patch: false },
  { key: /^cave$/, tall: 0.55, patch: false },
  { key: /^(anvil|produce-crate|abyss-gate|chest|chest-open)$/, tall: 0.85, patch: false },
  { key: /^field-(log|stump|bush|hedge|rock|fern|mushrooms|reeds)(-\w+)?$/ },
  { key: /^(sign|stones|shrine|shrine-spent|seal|nest|nest-still|cave-stalagmite|cave-crystal|cave-bones)$/ },
];
// of a tile's: a tree's crown is over its foot all round, and shades it
const CROWN = 0.34;

const outlines = new Map<string, Outline | null>();

function outlineOf(frame: Phaser.Textures.Frame, name: string): Outline | null {
  const known = outlines.get(name);
  if (known !== undefined) return known;
  const { cutX, cutY, cutWidth, cutHeight } = frame;
  const texels = texelsOf(frame.source.image as HTMLCanvasElement, cutX, cutY, cutWidth, cutHeight);
  const [w, h] = [Math.ceil(cutWidth / ART_PX), Math.ceil(cutHeight / ART_PX)];
  const solid = new Uint8Array(w * h);
  let foot = 0;
  if (texels)
    for (let y = 0; y < cutHeight; y++)
      for (let x = 0; x < cutWidth; x++) {
        if (texels[(y * cutWidth + x) * 4 + 3] < 128) continue;
        solid[(y >> 1) * w + (x >> 1)] = 1;
        foot = (y >> 1) + 1;
      }
  let [left, right] = [w, 0];
  for (let y = Math.max(0, foot - 4); y < foot; y++)
    for (let x = 0; x < w; x++)
      if (solid[y * w + x]) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
      }
  const made = foot ? { w, h, solid, foot, left, right } : null;
  outlines.set(name, made);
  return made;
}

/** How dark (0..255) `caster`'s shadow is at `up` px over its foot. */
const thinned = (alpha: number, up: number): number => 255 * alpha * Math.max(0, 1 - up / TIP_PX);

// One tile of the ground's shade
class Chunk {
  readonly image: Phaser.GameObjects.Image;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly pixels: ImageData;
  private readonly words: Uint32Array;
  private readonly shade = new Uint8Array(CHUNK * CHUNK);
  private readonly cx: number;
  private readonly cy: number;
  /** which of the shadows' states (GroundShade.state) it shows */
  state = -1;
  /** nothing in it to show */
  bare = true;

  constructor(scene: Phaser.Scene, index: number, cx: number, cy: number) {
    // the game's, not the scene's: every map's are the same size
    const key = `ground-shade-${index}`;
    const had = scene.textures.exists(key);
    this.texture = (
      had ? scene.textures.get(key) : scene.textures.addCanvas(key, readableCanvas(CHUNK, CHUNK))
    ) as Phaser.Textures.CanvasTexture;
    this.pixels = this.texture.context.createImageData(CHUNK, CHUNK);
    this.words = new Uint32Array(this.pixels.data.buffer);
    this.cx = cx * CHUNK;
    this.cy = cy * CHUNK;
    this.image = scene.add
      .image(cx * CHUNK_PX, cy * CHUNK_PX, key)
      .setOrigin(0)
      .setScale(ART_PX)
      .setDepth(GROUND_DEPTH);
  }

  draw(casters: readonly Caster[], molten: ReadonlySet<number>, sun: Cast, touch: number, ink: number): void {
    this.shade.fill(0);
    let any = false;
    for (const c of casters) any = this.cast(c, sun, touch) || any;
    this.bare = !any;
    if (!any) return;
    for (const tile of molten) this.lift((tile % MAP_ROW) * TILE_CELLS - this.cx, Math.floor(tile / MAP_ROW) * TILE_CELLS - this.cy);
    const colour = ((ink & 0xff) << 16) | (ink & 0xff00) | (ink >> 16);
    for (let i = 0; i < this.shade.length; i++) this.words[i] = (this.shade[i] << 24) | colour;
    this.texture.context.putImageData(this.pixels, 0, 0);
    this.texture.refresh();
  }

  // no shade on a tile that is a light itself
  private lift(x: number, y: number): void {
    if (x < 0 || x >= CHUNK || y < 0 || y >= CHUNK) return;
    for (let row = y; row < y + TILE_CELLS; row++) this.shade.fill(0, row * CHUNK + x, row * CHUNK + x + TILE_CELLS);
  }

  /** How dark it is at a cell of the map, 0..1. */
  at(x: number, y: number): number {
    return this.shade[(y - this.cy) * CHUNK + (x - this.cx)] / 255;
  }

  private cast({ outline, x, y, tall, patch }: Caster, sun: Cast, touch: number): boolean {
    const { w, foot, solid, left, right } = outline;
    const [lean, rise] = [sun.lean * tall, sun.rise * tall];
    const reach = Math.ceil(Math.abs(lean) * foot) + patch;
    const [x0, y0] = [x - this.cx, y - this.cy];
    if (x0 + w + reach < 0 || x0 - reach >= CHUNK || y0 + patch < 0 || y0 - Math.max(patch, foot * rise) >= CHUNK) return false;
    if (sun.alpha > 0) {
      const rows = Math.ceil(foot * rise);
      for (let r = 0; r < rows; r++) {
        const row = y0 - 1 - r;
        if (row < 0 || row >= CHUNK) continue;
        // the row of the picture that falls on this row of the ground
        const up = (r + 0.5) / rise;
        const from = (foot - 1 - Math.min(foot - 1, Math.floor(up))) * w;
        const shift = x0 + Math.round(lean * up);
        const dark = thinned(sun.alpha, up * ART_PX);
        const at = row * CHUNK;
        for (let i = Math.max(0, -shift); i < w && i + shift < CHUNK; i++)
          if (solid[from + i] && this.shade[at + i + shift] < dark) this.shade[at + i + shift] = dark;
      }
    }
    if (patch > 0 && touch > 0) {
      const mid = x0 + (left + right) / 2;
      const deep = Math.max(2, Math.round(patch * 0.36));
      // a cell under the foot, so a rim of it shows in front
      const middle = y0 - deep + 2;
      for (let r = -deep; r < deep; r++) {
        const row = middle + r;
        if (row < 0 || row >= CHUNK) continue;
        const v = (r + 0.5) / deep;
        for (let i = Math.max(0, Math.floor(mid - patch)); i < Math.min(CHUNK, mid + patch); i++) {
          const u = (i + 0.5 - mid) / patch;
          const d = u * u + v * v;
          if (d >= 1) continue;
          const dark = 255 * touch * (d < 0.5 ? 1 : 0.6);
          const at = row * CHUNK + i;
          if (this.shade[at] < dark) this.shade[at] = dark;
        }
      }
    }
    return true;
  }
}

interface Walker {
  sprite: Phaser.GameObjects.Sprite;
  /** its own frame, laid over from its feet line */
  shadow: LaidImage;
  /** the patch at its feet, for one the scene gives none */
  patch: Phaser.GameObjects.Image | null;
  /** its feet line, px under its sprite's (x, y) */
  feet: number;
  /** how much of the sun's shadow it casts */
  cast: number;
}

const HERO = /^hero/;
const PEOPLE = /^(npc|\w+Npc-|\w+Walk-)/;
const HERO_FEET = 30;
// Lighter than the 0.4 under the hero and the people, and what it casts than
// theirs: at those a wolf's and a spider's legs, outlined near black, sank into
// them (a sixth more of the outline within 40 of the ground beside it).
const MONSTER_PATCH = 0.2;
const MONSTER_CAST = 0.75;
// a light itself, it throws no shadow; the patch on the ground still says how high it hangs
const ALIGHT = "wisp";
// how far to either side of a walker its shadow may still be in view, px: a boss's at dusk
const REACH = 130;
const MONSTERS: ReadonlySet<string> = new Set(Object.values(ENEMIES).map((e) => e.texture));
// a monster's map sheet or one of its standing pictures, as its kind
const monsterOf = (key: string): string | null => {
  const name = /^sheet:(\w+)Field$/.exec(key)?.[1] ?? key.replace(/-(up|down|side)$/, "");
  return MONSTERS.has(name) ? name : null;
};
const FLIERS: ReadonlySet<string> = new Set(
  Object.values(ENEMIES)
    .filter((e) => e.flying)
    .map((e) => e.texture),
);

// the patch under a monster's feet, addGroundShadow's own ellipse as a
// texture: a batch of the shadows' own rather than a shape between them
function patchTexture(scene: Phaser.Scene, w: number, h: number): string {
  const key = `ground-patch-${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const canvas = readableCanvas(w, h);
  const ctx = canvas.getContext("2d");
  for (let top = 0; top < h; top += ART_PX) {
    const mid = (top + ART_PX / 2 - h / 2) / (h / 2);
    const half = Math.round(((w / 2) * Math.sqrt(1 - mid * mid)) / ART_PX) * ART_PX;
    ctx?.fillRect(w / 2 - half, top, half * 2, ART_PX);
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}

// how long the sky takes to clear or cloud over for the shadows (Ambient's RAMP_S)
const EASE_MS = 8000;
const LOOK_MS = 500;
// the steps the shadows of what stands are drawn again at: a lean moves the
// tip of the tallest a cell, an alpha is a level of the ground's
const LEAN_STEP = 1 / 40;
const ALPHA_STEP = 1 / 64;

const onMap = (o: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite): boolean => o.scrollFactorX === 1 && !o.parentContainer;

class GroundShade {
  private readonly scene: Phaser.Scene;
  private readonly region: Region;
  private readonly ink: number;
  private readonly floor: number;
  private chunks: Chunk[] = [];
  private cols = 0;
  private casters: Caster[] = [];
  private readonly molten = new Set<number>();
  private readonly water: WaterFx;
  private readonly lamps: () => readonly Lamp[];
  private things = "";
  private sun: Cast = castAt(12);
  private through: number;
  private state = 0;
  private drawnFor = "";
  private next = 0;
  private look = 0;
  private readonly walkers = new Map<Phaser.GameObjects.Sprite, Walker>();
  private fresh: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene, lamps: () => readonly Lamp[]) {
    this.scene = scene;
    this.lamps = lamps;
    this.region = regionOf(scene.sys.settings.key);
    this.ink = seasonLook(this.region) === "winter" ? SNOW_INK : INK[this.region];
    this.floor = DIM_FLOOR[this.region] ?? 1;
    this.through = sunThrough(this.region, weatherToday(this.region));

    const { width, height } = scene.physics.world.bounds;
    this.cols = Math.ceil(width / CHUNK_PX);
    for (let cy = 0; cy < Math.ceil(height / CHUNK_PX); cy++)
      for (let cx = 0; cx < this.cols; cx++) this.chunks.push(new Chunk(scene, this.chunks.length, cx, cy));
    this.fresh = [...scene.children.list];
    for (const o of this.fresh)
      if (o instanceof Phaser.Tilemaps.TilemapLayer && o.depth < 1)
        o.forEachTile(({ index, x, y }) => {
          if (index === T_LAVA_A || index === T_LAVA_B) this.molten.add(y * MAP_ROW + x);
        });
    this.water = new WaterFx(scene);
    this.collect();
    this.turn(0);
    for (const chunk of this.chunks) this.drawChunk(chunk);

    const added = (o: Phaser.GameObjects.GameObject): void => void this.fresh.push(o);
    const step = (_time: number, delta: number): void => this.step(delta);
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, added);
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, step);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, added);
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, step);
      // the images go with the scene; the textures stay for the next map
      this.walkers.clear();
      this.fresh = [];
    });
    this.step(0);
  }

  private step(delta: number): void {
    this.look += delta;
    if (this.look >= LOOK_MS) {
      this.look = 0;
      this.collect();
    }
    this.turn(delta);
    // one a frame, those behind in turn
    for (let i = 0; i < this.chunks.length; i++) {
      const chunk = this.chunks[(this.next + i) % this.chunks.length];
      if (chunk.state === this.state) continue;
      this.drawChunk(chunk);
      this.next = (this.next + i + 1) % this.chunks.length;
      break;
    }
    this.walk();
    this.water.step(delta, this.atBanks());
  }

  // who walks, as a pool would show them
  private *atBanks(): Generator<Mirrored, void> {
    for (const { sprite, feet } of this.walkers.values()) {
      if (!sprite.visible || sprite.alpha < 0.5) continue;
      yield {
        key: sprite.texture.key,
        frame: sprite.frame.name,
        left: sprite.x - sprite.displayOriginX,
        top: sprite.y - sprite.displayOriginY,
        w: sprite.frame.realWidth,
        flipX: sprite.flipX,
        ground: sprite.y + feet,
      };
    }
  }

  private drawChunk(chunk: Chunk): void {
    chunk.draw(this.casters, this.molten, this.sun, TOUCH * this.floor, this.ink);
    chunk.state = this.state;
  }

  // the sun of the moment, through today's sky
  private turn(delta: number): void {
    const want = sunThrough(this.region, weatherToday(this.region));
    const most = delta / EASE_MS;
    this.through += Phaser.Math.Clamp(want - this.through, -most, most);
    const cast = castAt((GameState.minutes / 60) % 24);
    const snap = (v: number, by: number): number => Math.round(v / by) * by;
    this.sun = {
      lean: snap(cast.lean, LEAN_STEP),
      rise: snap(cast.rise, LEAN_STEP),
      alpha: snap(cast.alpha * this.through * this.floor, ALPHA_STEP),
    };
    // unlit, it does not matter which way it would have been
    const now = this.sun.alpha > 0 ? `${this.sun.lean} ${this.sun.rise} ${this.sun.alpha}` : "";
    if (now === this.drawnFor) return;
    this.drawnFor = now;
    this.state++;
  }

  // what stands on the map now; a new state for the chunks if it changed
  private collect(): void {
    const casters: Caster[] = [];
    const names: string[] = [];
    const add = (frame: Phaser.Textures.Frame, name: string, left: number, top: number, kind: Kind | null): void => {
      const outline = outlineOf(frame, name);
      if (!outline) return;
      const [x, y] = [Math.round(left / ART_PX), Math.round(top / ART_PX) + outline.foot];
      const foot = (outline.right - outline.left) / 2 + 2;
      const patch = kind?.patch === false ? 0 : Math.max(foot, kind ? 0 : outline.w * CROWN);
      casters.push({ outline, key: frame.texture.key, frame: frame.name, x, y, tall: kind?.tall ?? 1, patch });
      names.push(`${name}@${x},${y}`);
    };
    for (const o of this.scene.children.list) {
      if (o instanceof Phaser.Tilemaps.TilemapLayer) {
        if (o.depth < 1) continue;
        const set = o.tileset[0];
        const texture = set?.image;
        if (!texture) continue;
        o.forEachTile((tile) => {
          // unseen, one a log or a bush lies in the place of (sceneryField.ts)
          if (tile.index < 0 || !tile.visible) return;
          const name = `${texture.key}#${tile.index}`;
          if (!texture.has(name)) texture.add(name, 0, tile.index * TILE, 0, TILE, TILE);
          add(texture.get(name), name, tile.pixelX, tile.pixelY, null);
        });
      } else if (o instanceof Phaser.GameObjects.Image && o.visible && o.depth > 2 && o.depth < 10.5 && onMap(o)) {
        const kind = KINDS.find((k) => k.key.test(o.texture.key));
        if (!kind) continue;
        const name = `${o.texture.key}|${o.frame.name}`;
        add(o.frame, name, o.x - o.displayOriginX, o.y - o.displayOriginY, kind);
      }
    }
    const things = names.join(" ");
    if (things === this.things) return;
    this.things = things;
    this.casters = casters;
    this.state++;
    this.water.stand(
      casters.map(({ key, frame, outline, x, y }) => ({
        key,
        frame,
        left: x * ART_PX,
        top: (y - outline.foot) * ART_PX,
        w: outline.w * ART_PX,
        flipX: false,
        ground: y * ART_PX,
      })),
    );
  }

  /** How dark the shade of what stands is at a point of the map, 0..1. */
  shadeAt(x: number, y: number): number {
    const [col, row] = [Math.floor(x / CHUNK_PX), Math.floor(y / CHUNK_PX)];
    const chunk = col >= 0 && col < this.cols ? this.chunks[row * this.cols + col] : undefined;
    return chunk && !chunk.bare ? chunk.at(Math.floor(x / ART_PX), Math.floor(y / ART_PX)) : 0;
  }

  // the shadows of who walks, each where it is this frame
  private walk(): void {
    for (const o of this.fresh) this.welcome(o);
    this.fresh.length = 0;
    const { sun } = this;
    const lamps = this.lamps();
    const view = this.scene.cameras.main.worldView;
    for (const { bare, image } of this.chunks)
      image.setVisible(
        !bare && image.x < view.right && image.x + CHUNK_PX > view.x && image.y < view.bottom && image.y + CHUNK_PX > view.y,
      );
    for (const [sprite, w] of this.walkers) {
      const ground = sprite.y + w.feet;
      const seen =
        sprite.visible && sprite.x > view.x - REACH && sprite.x < view.right + REACH && ground > view.y - 10 && ground < view.bottom + 40;
      w.patch
        ?.setVisible(seen)
        .setPosition(sprite.x, ground - 4)
        .setAlpha(MONSTER_PATCH * this.floor * sprite.alpha);
      if (!seen || w.cast === 0 || (sun.alpha <= 0 && lamps.length === 0)) {
        w.shadow.setVisible(false);
        continue;
      }
      // in a tree's shade it casts none of its own
      const own = sun.alpha > 0 ? Math.max(0, sun.alpha - this.shadeAt(sprite.x, ground - 2)) : 0;
      const { lean, rise, alpha } = lamps.length
        ? castBy(lamps, sprite.x, ground, { lean: sun.lean, rise: sun.rise, alpha: own }, this.floor)
        : { lean: sun.lean, rise: sun.rise, alpha: own };
      const { shadow } = w;
      shadow.setVisible(alpha > 0.02);
      if (alpha <= 0.02) continue;
      if (shadow.frame !== sprite.frame) shadow.setTexture(sprite.texture.key, sprite.frame.name);
      shadow.setDisplayOrigin(sprite.displayOriginX, sprite.displayOriginY);
      shadow.flipX = sprite.flipX;
      shadow.setPosition(sprite.x, sprite.y).setAlpha(alpha * w.cast * sprite.alpha);
      shadow.lay.setTransform(1, 0, -lean, rise, lean * ground, ground * (1 - rise));
    }
  }

  private welcome(o: Phaser.GameObjects.GameObject): void {
    if (!(o instanceof Phaser.GameObjects.Sprite) || !o.active || this.walkers.has(o)) return;
    if (o.depth < 9.4 || o.depth > 10.6 || !onMap(o)) return;
    const { key } = o.texture;
    const monster = monsterOf(key);
    if (!monster && !HERO.test(key) && !PEOPLE.test(key)) return;
    const stance = monster ? fieldStance(this.scene, monster) : null;
    const shadow = this.scene.add.existing(new LaidImage(this.scene, o.x, o.y, key, o.frame.name));
    shadow.setTint(this.ink).setTintMode(Phaser.TintModes.FILL).setDepth(WALKER_DEPTH).setVisible(false);
    let patch: Phaser.GameObjects.Image | null = null;
    // the companion, the one monster with no body, comes with its own (ui/CompanionSprite.ts)
    if (monster && stance && o.body) {
      const k = stance.size / 64;
      const flies = FLIERS.has(monster);
      patch = this.scene.add.image(o.x, o.y, patchTexture(this.scene, flies ? 24 : 40 * k, flies ? 10 : 16 * k)).setDepth(PATCH_DEPTH);
    }
    this.walkers.set(o, {
      sprite: o,
      shadow,
      patch,
      feet: stance?.feet ?? (HERO.test(key) ? HERO_FEET : NPC_FEET),
      cast: monster === ALIGHT ? 0 : monster ? MONSTER_CAST : 1,
    });
    o.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.walkers.delete(o);
      shadow.destroy();
      patch?.destroy();
    });
  }
}

/**
 * The ground shadows of the map `scene` is making, from the end of its
 * create(): the one call for all of them (NightOverlay's, which every
 * walkable map has one of). They go with the scene.
 */
export function addGroundShade(scene: Phaser.Scene, lamps: () => readonly Lamp[]): void {
  scene.events.once(Phaser.Scenes.Events.CREATE, () => new GroundShade(scene, lamps));
}
