import type Phaser from "phaser";
import flameDrakeUrl from "./assets/sheets/flameDrake.png";
import heroUrl from "./assets/sheets/hero.png";
import heroFieldUrl from "./assets/sheets/heroField.png";
import kingUrl from "./assets/sheets/king.png";
import mossGolemUrl from "./assets/sheets/mossGolem.png";
import packed from "./assets/sheets/sheets.json";
import trollUrl from "./assets/sheets/troll.png";
import { ART_PX, readableCanvas } from "./pixelart";

// The supplied sprite sheets, loaded as the pictures they are: every frame a
// PNG cell (scripts/pack-sheets.py cuts them out of art-src/sheets and sets
// them on their feet; nothing is redrawn on a grid or cut to a palette).
// A texel of a cell is a screen pixel in battle, so nothing scales it again.
// The hero's frames for a map are a sheet of their own ("heroField", the
// same pictures at the size the maps draw a character), a texture each.
//
// The battle draws its fighters at 2x a texture the size of their art
// (battleHd.ts), so a frame goes in as a texture of twice that resolution:
// its source's `resolution` 2 and its frame's size halved (hiRes), which
// Phaser draws at half its texels (TexturerImage). A sprite's width, origin
// and scale then read as they always did, and every texel is still drawn.
// What reads a body cell by cell (a fighter's footing, statusFx.ts) reads
// "<key>@body" as before: the frame at a quarter, on the ART_PX grid.

interface PackedSheet {
  /** a frame's cell, in texels (screen px in battle) */
  cell: number[];
  /** the empty rows under the feet */
  foot: number;
  cols: number;
  frames: string[];
}

const URLS: Readonly<Record<string, string>> = {
  hero: heroUrl,
  heroField: heroFieldUrl,
  king: kingUrl,
  troll: trollUrl,
  mossGolem: mossGolemUrl,
  flameDrake: flameDrakeUrl,
};
const SHEETS = packed as Readonly<Record<string, PackedSheet>>;

/** texels of a sheet frame to a pixel of the texture the battle thinks it has */
export const SHEET_RES = 2;

/** The battle hero's key: its body under it, its picture under "<it>@hd", a pose's under "<it>@hd-<frame>". */
export const SHEET_HERO = "heroSheet";
// the frame the battle hero stands in
const HERO_REST = "atk0";
// a foe's frame that is its plain battle picture; its other battle frames are poses (foePoses.ts)
const FOE_REST = "idle";
const FOE_POSES: readonly string[] = ["idle2", "charge", "attack", "hurt", "rage"];

/** The loaded sheet's own texture (preloadSheets, sheetBosses.ts). */
export const sourceKey = (sheet: string): string => `sheet:${sheet}`;

/** A way the hero walks on a map. */
export type WalkWay = "down" | "up" | "right" | "left";
// The map hero's sheet: the frames of each way's walk in the order they
// play, how many a second, and the frame it stands in. The sheet's side
// frames face right; the left's are those mirrored. Its walk up is three
// frames, the middle one between the two steps.
const FIELD_SHEET = "heroField";
const FIELD_HERO = "heroField";
const FIELD_WALKS: Readonly<Record<"down" | "up" | "side", { frames: readonly string[]; rate: number; idle: string }>> = {
  down: { frames: ["down0", "down1", "down2", "down3"], rate: 8, idle: "down0" },
  up: { frames: ["up0", "up1", "up0", "up2"], rate: 8, idle: "up0" },
  side: { frames: ["run0", "run1", "run2", "run3", "run4", "run5", "run6"], rate: 12, idle: "atk0" },
};
const SIDE_FRAMES: ReadonlySet<string> = new Set([...FIELD_WALKS.side.frames, FIELD_WALKS.side.idle]);
const walkOf = (way: WalkWay): (typeof FIELD_WALKS)["side"] => FIELD_WALKS[way === "down" || way === "up" ? way : "side"];
const fieldKey = (way: WalkWay, frame: string): string => `${FIELD_HERO}-${way === "left" ? "left" : "right"}-${frame}`;

/** Queue the sheets on a scene's loader (BootScene preload). */
export function preloadSheets(scene: Phaser.Scene): void {
  for (const [sheet, url] of Object.entries(URLS)) scene.load.image(sourceKey(sheet), url);
}

// The textures put() made. One put again at the same size is drawn over in
// place (the hero in a new look, sheetLooks.ts), so a sprite showing it and
// an animation's frames (the map hero's walks) keep it.
const made = new Map<string, Phaser.Textures.CanvasTexture>();

/** A texture of `canvas` under `key` (in place of what was baked there), drawn at 1/res of its texels. */
export function put(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement, res = 1): void {
  const own = made.get(key);
  if (own && scene.textures.get(key) === own && own.width === canvas.width && own.height === canvas.height) {
    own.context.clearRect(0, 0, own.width, own.height);
    own.context.drawImage(canvas, 0, 0);
    own.refresh();
    return;
  }
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.addCanvas(key, canvas);
  if (!texture) return;
  made.set(key, texture);
  if (res !== 1) hiRes(texture, res);
}

// The texture's one frame at 1/res its size to everything but the renderer's
// texture lookup: the size a Game Object takes from it (Size.setSizeToFrame
// reads realWidth), its centre, its flip (TransformerImage). Its cut and UVs
// stay the whole canvas, and TexturerImage divides the quad by the source's
// resolution. Phaser 4.2.1: see again when Phaser moves.
function hiRes(texture: Phaser.Textures.Texture, res: number): void {
  const frame = texture.get();
  frame.source.resolution = res;
  const [w, h] = [frame.cutWidth / res, frame.cutHeight / res];
  frame.width = w;
  frame.height = h;
  frame.halfWidth = w / 2;
  frame.halfHeight = h / 2;
  frame.centerX = Math.floor(w / 2);
  frame.centerY = Math.floor(h / 2);
  // realWidth and realHeight read these (not in Phaser's types)
  const { sourceSize, spriteSourceSize } = (
    frame as unknown as { data: Record<"sourceSize" | "spriteSourceSize", { w: number; h: number }> }
  ).data;
  sourceSize.w = spriteSourceSize.w = w;
  sourceSize.h = spriteSourceSize.h = h;
}

// The frame as a body on the art grid: a cell (ART_PX texels of a texture
// half the frame's size) on where half its texels or more are, in their mean
// colour. The battle's footing and the status repaints read this.
function bodyOf(frame: HTMLCanvasElement): HTMLCanvasElement {
  const per = SHEET_RES * ART_PX;
  const [cw, ch] = [frame.width / per, frame.height / per];
  const small = readableCanvas(cw, ch);
  const sctx = small.getContext("2d");
  const body = readableCanvas(cw * ART_PX, ch * ART_PX);
  const bctx = body.getContext("2d");
  if (!sctx || !bctx) return body;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = "high";
  sctx.drawImage(frame, 0, 0, cw, ch);
  const cells = sctx.getImageData(0, 0, cw, ch);
  for (let i = 0; i < cells.data.length; i += 4) cells.data[i + 3] = cells.data[i + 3] >= 128 ? 255 : 0;
  sctx.putImageData(cells, 0, 0);
  bctx.drawImage(small, 0, 0, cw * ART_PX, ch * ART_PX);
  return body;
}

/** Repaints a sheet's frame `name`, cut out on `frame` from (x, y) of the sheet, in place (sheetLooks.ts). */
export type SheetTint = (sheet: string, name: string, frame: HTMLCanvasElement, x: number, y: number) => void;
let sheetTint: SheetTint | null = null;

/** What frameOf repaints every frame with from now on (the hero's look, sheetLooks.ts), or null for none. */
export function setSheetTint(tint: SheetTint | null): void {
  sheetTint = tint;
}

/** A sheet's frame `name` cut out on a canvas of its own, repainted by `tint`, or null where the sheet has none. */
export function frameOf(scene: Phaser.Scene, sheet: string, name: string, tint = sheetTint): HTMLCanvasElement | null {
  const at = SHEETS[sheet]?.frames.indexOf(name) ?? -1;
  if (at < 0 || !scene.textures.exists(sourceKey(sheet))) return null;
  const { cell, cols } = SHEETS[sheet];
  const [cw, ch] = cell;
  const [x, y] = [(at % cols) * cw, Math.floor(at / cols) * ch];
  const canvas = readableCanvas(cw, ch);
  const source = scene.textures.get(sourceKey(sheet)).getSourceImage() as HTMLImageElement;
  canvas.getContext("2d")?.drawImage(source, x, y, cw, ch, 0, 0, cw, ch);
  tint?.(sheet, name, canvas, x, y);
  return canvas;
}

// one battle picture and the body read for it
function putFighter(scene: Phaser.Scene, sheet: string, name: string, picture: string, body: string): void {
  const frame = frameOf(scene, sheet, name);
  if (!frame) return;
  put(scene, picture, frame, SHEET_RES);
  put(scene, body, bodyOf(frame));
}

// `frame` mirrored left to right
function mirrored(frame: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = readableCanvas(frame.width, frame.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.translate(frame.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(frame, 0, 0);
  return canvas;
}

// the map hero's frames, a texture each as they are and one mirrored
function bakeFieldHero(scene: Phaser.Scene): void {
  for (const name of SHEETS[FIELD_SHEET]?.frames ?? []) {
    const frame = frameOf(scene, FIELD_SHEET, name);
    if (!frame) return;
    put(scene, fieldKey("right", name), frame);
    if (SIDE_FRAMES.has(name)) put(scene, fieldKey("left", name), mirrored(frame));
  }
}

/** Whether the hero's map sheet is loaded (its frames baked). */
export const fieldHeroOn = (scene: Phaser.Scene): boolean => scene.textures.exists(fieldKey("right", FIELD_WALKS.down.idle));

/** The map hero's texture stood facing `way`. */
export const fieldHeroIdle = (way: WalkWay): string => fieldKey(way, walkOf(way).idle);

/** The map hero's walk `way`: its frames' textures in order, and how many a second. */
export function fieldHeroWalk(way: WalkWay): { frames: string[]; rate: number } {
  const walk = walkOf(way);
  return { frames: walk.frames.map((name) => fieldKey(way, name)), rate: walk.rate };
}

/**
 * The hero's battle pictures under SHEET_HERO and its map frames
 * (bakeFieldHero), in the look frameOf paints them (bakeSheets, and again
 * on a new look, sheetLooks.ts: each texture drawn over in place, put).
 */
export function bakeHeroSheets(scene: Phaser.Scene): void {
  bakeFieldHero(scene);
  for (const name of SHEETS.hero?.frames ?? []) {
    if (name === HERO_REST) putFighter(scene, "hero", name, `${SHEET_HERO}@hd`, SHEET_HERO);
    else putFighter(scene, "hero", name, `${SHEET_HERO}@hd-${name}`, `${SHEET_HERO}@body-${name}`);
  }
}

/**
 * The battle textures of every fighter that has a sheet, in place of the
 * grids' (after they baked, BootScene): a foe's "<key>@hd" and its poses
 * "<key>@hd-<pose>" with their bodies ("<key>@body", "<key>@body-<pose>"),
 * and the hero's (bakeHeroSheets).
 */
export function bakeSheets(scene: Phaser.Scene): void {
  bakeHeroSheets(scene);
  for (const sheet of Object.keys(SHEETS)) {
    // and not the bosses' map and bestiary sheets, which sheetBosses.ts loads
    if (sheet === "hero" || sheet === FIELD_SHEET || !(sheet in URLS)) continue;
    putFighter(scene, sheet, FOE_REST, `${sheet}@hd`, `${sheet}@body`);
    for (const pose of FOE_POSES) putFighter(scene, sheet, pose, `${sheet}@hd-${pose}`, `${sheet}@body-${pose}`);
  }
}

/** Whether the hero's sheet is loaded (its battle pictures baked). */
export const heroSheetOn = (scene: Phaser.Scene): boolean => scene.textures.exists(`${SHEET_HERO}@hd`);

/** The battle hero's picture in the sheet's frame `name`, or its rest where there is none. */
export function heroFrame(scene: Phaser.Scene, name: string): string {
  const key = `${SHEET_HERO}@hd-${name}`;
  return scene.textures.exists(key) ? key : `${SHEET_HERO}@hd`;
}
