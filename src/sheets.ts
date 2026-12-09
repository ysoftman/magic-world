import type Phaser from "phaser";
import flameDrakeUrl from "./assets/sheets/flameDrake.png";
import heroUrl from "./assets/sheets/hero.png";
import kingUrl from "./assets/sheets/king.png";
import mossGolemUrl from "./assets/sheets/mossGolem.png";
import packed from "./assets/sheets/sheets.json";
import trollUrl from "./assets/sheets/troll.png";
import { ART_PX, readableCanvas } from "./pixelart";

// The supplied sprite sheets, loaded as the pictures they are: every frame a
// PNG cell (scripts/pack-sheets.py cuts them out of art-src/sheets and sets
// them on their feet; nothing is redrawn on a grid or cut to a palette).
// A texel of a cell is a screen pixel in battle, so nothing scales it again.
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

const sourceKey = (sheet: string): string => `sheet:${sheet}`;

/** Queue the sheets on a scene's loader (BootScene preload). */
export function preloadSheets(scene: Phaser.Scene): void {
  for (const [sheet, url] of Object.entries(URLS)) scene.load.image(sourceKey(sheet), url);
}

// A texture of `canvas` under `key` (in place of what was baked there), drawn
// at 1/res of its texels
function put(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement, res = 1): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.addCanvas(key, canvas);
  if (!texture || res === 1) return;
  hiRes(texture, res);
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

/** A sheet's frame `name` cut out on a canvas of its own, or null where the sheet has none. */
function frameOf(scene: Phaser.Scene, sheet: string, name: string): HTMLCanvasElement | null {
  const at = SHEETS[sheet]?.frames.indexOf(name) ?? -1;
  if (at < 0 || !scene.textures.exists(sourceKey(sheet))) return null;
  const { cell, cols } = SHEETS[sheet];
  const [cw, ch] = cell;
  const canvas = readableCanvas(cw, ch);
  const source = scene.textures.get(sourceKey(sheet)).getSourceImage() as HTMLImageElement;
  canvas.getContext("2d")?.drawImage(source, (at % cols) * cw, Math.floor(at / cols) * ch, cw, ch, 0, 0, cw, ch);
  return canvas;
}

// one battle picture and the body read for it
function putFighter(scene: Phaser.Scene, sheet: string, name: string, picture: string, body: string): void {
  const frame = frameOf(scene, sheet, name);
  if (!frame) return;
  put(scene, picture, frame, SHEET_RES);
  put(scene, body, bodyOf(frame));
}

/**
 * The battle textures of every fighter that has a sheet, in place of the
 * grids' (after they baked, BootScene): a foe's "<key>@hd" and its poses
 * "<key>@hd-<pose>" with their bodies ("<key>@body", "<key>@body-<pose>"),
 * and the hero's under SHEET_HERO.
 */
export function bakeSheets(scene: Phaser.Scene): void {
  for (const sheet of Object.keys(SHEETS)) {
    if (sheet === "hero") {
      for (const name of SHEETS.hero.frames) {
        if (name === HERO_REST) putFighter(scene, sheet, name, `${SHEET_HERO}@hd`, SHEET_HERO);
        else putFighter(scene, sheet, name, `${SHEET_HERO}@hd-${name}`, `${SHEET_HERO}@body-${name}`);
      }
      continue;
    }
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
