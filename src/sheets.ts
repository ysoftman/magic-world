import type Phaser from "phaser";
import auroraMothCutsUrl from "./assets/cuts/auroraMoth.png";
import batCutsUrl from "./assets/cuts/bat.png";
import cursedGoblinCutsUrl from "./assets/cuts/cursedGoblin.png";
import cutNames from "./assets/cuts/cuts.json";
import fireImpCutsUrl from "./assets/cuts/fireImp.png";
import flameDrakeCutsUrl from "./assets/cuts/flameDrake.png";
import frostMothCutsUrl from "./assets/cuts/frostMoth.png";
import gildedImpCutsUrl from "./assets/cuts/gildedImp.png";
import goblinCutsUrl from "./assets/cuts/goblin.png";
import goldSlimeCutsUrl from "./assets/cuts/goldSlime.png";
import heroCutsUrl from "./assets/cuts/hero.png";
import iceGolemCutsUrl from "./assets/cuts/iceGolem.png";
import kingCutsUrl from "./assets/cuts/king.png";
import magmaSlimeCutsUrl from "./assets/cuts/magmaSlime.png";
import mossGolemCutsUrl from "./assets/cuts/mossGolem.png";
import orcCutsUrl from "./assets/cuts/orc.png";
import salamanderCutsUrl from "./assets/cuts/salamander.png";
import silverWaspCutsUrl from "./assets/cuts/silverWasp.png";
import slimeCutsUrl from "./assets/cuts/slime.png";
import spiderCutsUrl from "./assets/cuts/spider.png";
import trollCutsUrl from "./assets/cuts/troll.png";
import waspCutsUrl from "./assets/cuts/wasp.png";
import wispCutsUrl from "./assets/cuts/wisp.png";
import wolfCutsUrl from "./assets/cuts/wolf.png";
import yetiCutsUrl from "./assets/cuts/yeti.png";
import auroraMothUrl from "./assets/sheets/auroraMoth.png";
import batUrl from "./assets/sheets/bat.png";
import cursedGoblinUrl from "./assets/sheets/cursedGoblin.png";
import fireImpUrl from "./assets/sheets/fireImp.png";
import flameDrakeUrl from "./assets/sheets/flameDrake.png";
import frostMothUrl from "./assets/sheets/frostMoth.png";
import gildedImpUrl from "./assets/sheets/gildedImp.png";
import goblinUrl from "./assets/sheets/goblin.png";
import goldSlimeUrl from "./assets/sheets/goldSlime.png";
import heroUrl from "./assets/sheets/hero.png";
import heroFieldUrl from "./assets/sheets/heroField.png";
import heroWalkUrl from "./assets/sheets/heroWalk.png";
import iceGolemUrl from "./assets/sheets/iceGolem.png";
import kingUrl from "./assets/sheets/king.png";
import magmaSlimeUrl from "./assets/sheets/magmaSlime.png";
import mossGolemUrl from "./assets/sheets/mossGolem.png";
import orcUrl from "./assets/sheets/orc.png";
import salamanderUrl from "./assets/sheets/salamander.png";
import packed from "./assets/sheets/sheets.json";
import silverWaspUrl from "./assets/sheets/silverWasp.png";
import slimeUrl from "./assets/sheets/slime.png";
import spiderUrl from "./assets/sheets/spider.png";
import trollUrl from "./assets/sheets/troll.png";
import waspUrl from "./assets/sheets/wasp.png";
import wispUrl from "./assets/sheets/wisp.png";
import wolfUrl from "./assets/sheets/wolf.png";
import yetiUrl from "./assets/sheets/yeti.png";
import { beaten, beatsOf, cutOf, cutsOf, HERO_CUTS, type Stance } from "./battleBends";
import { type FoePose, poseBody, poseTexture, SHEET_POSES } from "./foePoses";
import { ART_PX, readableCanvas, texelsOf } from "./pixelart";

// The supplied sprite sheets, loaded as the pictures they are: every frame a
// PNG cell (scripts/pack-sheets.py cuts them out of art-src/sheets and sets
// them on their feet; nothing is redrawn on a grid or cut to a palette).
// A texel of a cell is a screen pixel in battle, so nothing scales it again.
// The hero's frames for a map are sheets of their own ("heroWalk", its walks
// a row a way, and "heroField", the battle's pictures at the size the maps
// draw a character, where that one did not load), a texture each.
//
// The battle draws its fighters at 2x a texture the size of their art
// (battleHd.ts), so a frame goes in as a texture of twice that resolution:
// its source's `resolution` 2 and its frame's size halved (hiRes), which
// Phaser draws at half its texels (TexturerImage). A sprite's width, origin
// and scale then read as they always did, and every texel is still drawn.
// What reads a body cell by cell (a fighter's footing, statusFx.ts) reads
// "<key>@body" as before: the frame at a quarter, on the ART_PX grid.

/** A cell's texels, four bytes each. */
export interface Texels {
  data: Uint8ClampedArray;
  w: number;
  h: number;
}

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
  heroWalk: heroWalkUrl,
  king: kingUrl,
  troll: trollUrl,
  mossGolem: mossGolemUrl,
  flameDrake: flameDrakeUrl,
  iceGolem: iceGolemUrl,
  slime: slimeUrl,
  goblin: goblinUrl,
  cursedGoblin: cursedGoblinUrl,
  bat: batUrl,
  wasp: waspUrl,
  silverWasp: silverWaspUrl,
  wolf: wolfUrl,
  spider: spiderUrl,
  orc: orcUrl,
  wisp: wispUrl,
  frostMoth: frostMothUrl,
  auroraMoth: auroraMothUrl,
  fireImp: fireImpUrl,
  gildedImp: gildedImpUrl,
  goldSlime: goldSlimeUrl,
  magmaSlime: magmaSlimeUrl,
  yeti: yetiUrl,
  salamander: salamanderUrl,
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

/** The loaded sheet's own texture (preloadSheets, sheetMonsters.ts). */
export const sourceKey = (sheet: string): string => `sheet:${sheet}`;

/** A way the hero walks on a map. */
export type WalkWay = "down" | "up" | "right" | "left";
// The map hero's sheets. "heroWalk": its walk sheet, a row a way (toward
// the camera, away from it, to the right), each a stand and a walk of six
// (the foot coming down, the weight on it, the other foot leaving the
// ground, and the same on the other foot; to a side a run), 71px tall on a
// map. Its left is the right mirrored: the sheet's own left row stands 5%
// taller (pack-sheets.py WALK). "heroField": the hero's first sheet at the maps' size,
// where the walk sheet did not load: its walk to a side a run, the frame it
// stands in to a side the battle's ready stance, the left's those mirrored.
const FIELD_SHEET = "heroField";
const WALK_SHEET = "heroWalk";
// A way's walk: the sheet it is on, its frames in the order they play, how
// many a second, and the frame it stands in.
interface FieldWalk {
  sheet: string;
  frames: readonly string[];
  rate: number;
  idle: string;
}
type FieldWalks = Readonly<Record<"down" | "up" | "side", FieldWalk>>;
const STEPS = [1, 2, 3, 4, 5, 6];
// Every way at 12 a second, two steps in half a second: the pace the walks
// had (the first walk sheet's four at 8, the run to a side two steps in
// 0.58s). At 8 the six took 0.75s, 180px of ground for two steps at the
// walk's 240px a second, the feet sliding the more.
const FIELD_WALKS: FieldWalks = {
  down: { sheet: WALK_SHEET, frames: STEPS.map((i) => `down${i}`), rate: 12, idle: "down0" },
  up: { sheet: WALK_SHEET, frames: STEPS.map((i) => `up${i}`), rate: 12, idle: "up0" },
  side: { sheet: WALK_SHEET, frames: STEPS.map((i) => `right${i}`), rate: 12, idle: "right0" },
};
// Where the walk sheet did not load, or cannot wear the looks
// (walkDressed): the first sheet's own walks. That sheet steps with the same
// foot in all four of its frames down and in two of its three up, so the
// hero hopped along on it: here the second step is the first's with the
// body turned under the head (TURNED), the feet, the arms and the cape's
// sway on the other side.
const TURNED = "~";
const FIRST_WALKS: FieldWalks = {
  down: { sheet: FIELD_SHEET, frames: ["down0", "down3", `down0${TURNED}`, `down3${TURNED}`], rate: 8, idle: "down0" },
  up: { sheet: FIELD_SHEET, frames: ["up0", "up1", `up0${TURNED}`, `up1${TURNED}`], rate: 8, idle: "up0" },
  side: { sheet: FIELD_SHEET, frames: ["run0", "run1", "run2", "run3", "run4", "run5", "run6"], rate: 12, idle: "atk0" },
};
// The row of a "heroField" cell the body is turned from: the scarf, under
// the chin and the ears, where the two halves' outlines meet within a px in
// all four frames (from 42 to 48 of 100).
const NECK_ROW = 46;
// the walks the map hero has: set when its frames bake (bakeFieldHero)
let fieldWalks: FieldWalks = FIELD_WALKS;
// Whether the walk sheet's frames take a look as the first sheet's do
// (sheetLooks.ts, which has a map of each sheet's parts). Where they do not
// the first sheet's walks: the hero went from a look's colours to BLUE's
// each time it turned to the camera.
let walkDressed: (scene: Phaser.Scene) => boolean = () => true;
/** Set what tells whether the walk sheet's frames are repainted as the first sheet's are (sheetLooks.ts). */
export function setWalkDressed(dressed: (scene: Phaser.Scene) => boolean): void {
  walkDressed = dressed;
}
const walkOf = (way: WalkWay): FieldWalk => fieldWalks[way === "down" || way === "up" ? way : "side"];
const fieldKey = (sheet: string, way: WalkWay, frame: string): string => `${sheet}-${way === "left" ? "left" : "right"}-${frame}`;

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

/**
 * Repaints a sheet's frame `name`, cut out on `frame` from (x, y) of the
 * sheet, in place (sheetLooks.ts). False: it should have been and could not
 * (its map did not load), so it is in the wrong colours.
 */
export type SheetTint = (sheet: string, name: string, frame: HTMLCanvasElement, x: number, y: number) => boolean;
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

// one battle picture and the body read for it; whether both are the sheet's now
function putFighter(scene: Phaser.Scene, sheet: string, name: string, picture: string, body: string): boolean {
  const frame = frameOf(scene, sheet, name);
  if (!frame) return false;
  put(scene, picture, frame, SHEET_RES);
  put(scene, body, bodyOf(frame));
  return [picture, body].every((key) => scene.textures.exists(key) && scene.textures.get(key) === made.get(key));
}

// The foes whose plain battle picture a sheet drew (bakeSheets). Each one's
// body is the sheet's too, under "<key>@body", whatever its grids were. For
// a species given a sheet whose grids keep no body of their own
// (art/monsters.ts BATTLE_BODIES): the battle reads such a one's body off
// its field art, and with a sheet that is the map's cell, another size at
// another scale (the WASP's feet stood 10px off, before its grid had a
// body). Every sheet's species is in BATTLE_BODIES too by now.
const sheetFoes = new Set<string>();

/** Whether `key`'s plain battle picture is a sheet's frame, its body under "<key>@body" (battleHd.ts battleSource). */
export const sheetBody = (key: string): boolean => sheetFoes.has(key);

// `frame` mirrored left to right
function mirrored(frame: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = readableCanvas(frame.width, frame.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  // The flip off again after: put() keeps this canvas as the texture and draws
  // the next look over it, which a flip left on mirrored back to the right.
  ctx.save();
  ctx.translate(frame.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(frame, 0, 0);
  ctx.restore();
  return canvas;
}

// `frame` in the middle of a canvas `w` x `h` (itself where it is that size)
function centred(frame: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  if (frame.width === w && frame.height === h) return frame;
  const canvas = readableCanvas(w, h);
  canvas.getContext("2d")?.drawImage(frame, Math.round((w - frame.width) / 2), Math.round((h - frame.height) / 2));
  return canvas;
}

// `frame` moved sideways so its head (the top 40% of the figure) is over the
// canvas's middle. The first sheet's frames down and up are packed on their
// feet, and its heads went 5px from side to side between two steps up.
function headCentred(frame: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = frame;
  const data = texelsOf(frame, 0, 0, w, h);
  if (!data) return frame;
  const solid = (i: number): boolean => data[i * 4 + 3] >= 128;
  let top = -1;
  let foot = -1;
  for (let i = 0; i < w * h; i++) {
    if (!solid(i)) continue;
    foot = Math.floor(i / w);
    if (top < 0) top = foot;
  }
  let sum = 0;
  let count = 0;
  for (let i = Math.max(0, top) * w; i < (top + Math.floor((foot - top + 1) * 0.4)) * w; i++) {
    if (!solid(i)) continue;
    sum += (i % w) + 0.5;
    count++;
  }
  const dx = count ? Math.round(w / 2 - sum / count) : 0;
  if (!dx) return frame;
  const canvas = readableCanvas(w, h);
  canvas.getContext("2d")?.drawImage(frame, dx, 0);
  return canvas;
}

// `frame` with what is under its neck mirrored left to right, the head as it is
function turnedBody(frame: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = frame;
  const canvas = readableCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx?.drawImage(frame, 0, 0, w, NECK_ROW, 0, 0, w, NECK_ROW);
  ctx?.drawImage(mirrored(frame), 0, NECK_ROW, w, h - NECK_ROW, 0, NECK_ROW, w, h - NECK_ROW);
  return canvas;
}

// A frame of the map hero's walk `way` as its walk names it (FieldWalks),
// or null where the sheet has none.
function walkFrame(scene: Phaser.Scene, sheet: string, way: string, name: string): HTMLCanvasElement | null {
  const turned = name.endsWith(TURNED);
  const frame = frameOf(scene, sheet, turned ? name.slice(0, -TURNED.length) : name);
  if (!frame || sheet !== FIELD_SHEET || way === "side") return frame;
  const straight = headCentred(frame);
  return turned ? turnedBody(straight) : straight;
}

// The map hero's frames, a texture each as they are and, of the side's, one
// mirrored: those its walks show (fieldWalks), the walk sheet's where it
// loaded and the first sheet's without it.
// Every texture one size, the larger of the two sheets' cells' sides (of
// those loaded; 80x100 with both): a sprite's body is set from its
// texture's size once (sceneCommon setHeroBody) and Phaser places it by
// the frame's, so a narrower frame in a walk moved the body under the hero.
// Both sheets have the feet as far under a cell's middle (pack-sheets.py
// `feet`) and the body on its middle column, so a frame in the middle of
// the larger canvas stands where the others do, whichever sheet it is of.
// The walk sheet's walks only where the packing has every frame they name:
// one packed from another layout (the first walk sheet's 5x2) has others.
function bakeFieldHero(scene: Phaser.Scene): void {
  const loaded = (sheet: string): boolean => scene.textures.exists(sourceKey(sheet)) && sheet in SHEETS;
  const packed = Object.values(FIELD_WALKS).every((walk) =>
    [...walk.frames, walk.idle].every((name) => SHEETS[walk.sheet]?.frames.includes(name)),
  );
  const walks = loaded(WALK_SHEET) && packed && walkDressed(scene) ? FIELD_WALKS : loaded(FIELD_SHEET) ? FIRST_WALKS : null;
  if (!walks) return;
  fieldWalks = walks;
  const cells = [FIELD_SHEET, WALK_SHEET].filter(loaded).map((sheet) => SHEETS[sheet].cell);
  const [w, h] = [0, 1].map((side) => Math.max(...cells.map((cell) => cell[side])));
  for (const [way, walk] of Object.entries(fieldWalks)) {
    for (const name of new Set([...walk.frames, walk.idle])) {
      const frame = walkFrame(scene, walk.sheet, way, name);
      if (!frame) continue;
      const cell = centred(frame, w, h);
      put(scene, fieldKey(walk.sheet, "right", name), cell);
      if (way === "side") put(scene, fieldKey(walk.sheet, "left", name), mirrored(cell));
    }
  }
}

/** Whether one of the hero's map sheets is loaded (its frames baked): the walk sheet's, or the first sheet's without it. */
export const fieldHeroOn = (scene: Phaser.Scene): boolean => scene.textures.exists(fieldHeroIdle("down"));

/** The map hero's texture stood facing `way`. */
export function fieldHeroIdle(way: WalkWay): string {
  const walk = walkOf(way);
  return fieldKey(walk.sheet, way, walk.idle);
}

/** The map hero's walk `way`: its frames' textures in order, and how many a second. */
export function fieldHeroWalk(way: WalkWay): { frames: string[]; rate: number } {
  const walk = walkOf(way);
  return { frames: walk.frames.map((name) => fieldKey(walk.sheet, way, name)), rate: walk.rate };
}

/**
 * The hero's battle pictures under SHEET_HERO and its map frames
 * (bakeFieldHero), in the look frameOf paints them (bakeSheets, and again
 * on a new look, sheetLooks.ts: each texture drawn over in place, put).
 */
export function bakeHeroSheets(scene: Phaser.Scene): void {
  bakeFieldHero(scene);
  // its cuts baked anew in this look by the next battle
  forget(scene, SHEET_HERO);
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
    // and not the monsters' map and bestiary sheets, which sheetMonsters.ts loads
    if (sheet === "hero" || sheet === FIELD_SHEET || sheet === WALK_SHEET || !(sheet in URLS)) continue;
    // listed with both baked, and struck off by a bake that has not
    if (putFighter(scene, sheet, FOE_REST, `${sheet}@hd`, `${sheet}@body`)) sheetFoes.add(sheet);
    else sheetFoes.delete(sheet);
    for (const pose of SHEET_POSES) putFighter(scene, sheet, pose, `${sheet}@hd-${pose}`, `${sheet}@body-${pose}`);
  }
}

/** Whether the hero's sheet is loaded (its battle pictures baked). */
export const heroSheetOn = (scene: Phaser.Scene): boolean => scene.textures.exists(`${SHEET_HERO}@hd`);

/** The battle hero's picture in the sheet's frame `name`, or its rest where there is none. */
export function heroFrame(scene: Phaser.Scene, name: string): string {
  const key = `${SHEET_HERO}@hd-${name}`;
  return scene.textures.exists(key) ? key : `${SHEET_HERO}@hd`;
}

// ---- the cuts between the poses a sheet draws

// Put together from the sheet's own drawings, their arms, heads and legs
// turned (scripts/battle-cuts.py): in cells of the sheet's, so many a row, the
// ones cuts.json names. Some 200-900KB a fighter, so they are no part of what
// the game loads at its start: a battle asks for its fighters' (wantCuts).
const CUT_URLS: Readonly<Record<string, string>> = {
  auroraMoth: auroraMothCutsUrl,
  bat: batCutsUrl,
  cursedGoblin: cursedGoblinCutsUrl,
  fireImp: fireImpCutsUrl,
  flameDrake: flameDrakeCutsUrl,
  frostMoth: frostMothCutsUrl,
  gildedImp: gildedImpCutsUrl,
  goblin: goblinCutsUrl,
  goldSlime: goldSlimeCutsUrl,
  hero: heroCutsUrl,
  iceGolem: iceGolemCutsUrl,
  king: kingCutsUrl,
  magmaSlime: magmaSlimeCutsUrl,
  mossGolem: mossGolemCutsUrl,
  orc: orcCutsUrl,
  salamander: salamanderCutsUrl,
  silverWasp: silverWaspCutsUrl,
  slime: slimeCutsUrl,
  spider: spiderCutsUrl,
  troll: trollCutsUrl,
  wasp: waspCutsUrl,
  wisp: wispCutsUrl,
  wolf: wolfCutsUrl,
  yeti: yetiCutsUrl,
};
const CUTS_ACROSS = 6;
const CUT_NAMES = cutNames as Readonly<Record<string, string>>;
const cutsNamed = (sheet: string): readonly string[] => CUT_NAMES[sheet]?.split(" ") ?? [];
const sheetOf = (who: string): string => (who === SHEET_HERO ? "hero" : who);

// the textures bakeCuts made, by whose they are, and the pictures it takes
// them from, on their way or here (null: it did not load)
const cuts = new Map<string, Set<string>>();
const pictures = new Map<string, Promise<HTMLImageElement | null>>();

/**
 * The cuts of `who` (a foe's sheet, or SHEET_HERO), fetched and decoded: null
 * for one with none, or whose did not load. Asked for as a field fades out on
 * a foe they are here when the battle opens; kept till dropCuts. Not on a
 * scene's loader, which stops with its scene.
 */
export function wantCuts(who: string): Promise<HTMLImageElement | null> {
  const sheet = sheetOf(who);
  const url = CUT_URLS[sheet];
  if (!url || !cutsNamed(sheet).length) return Promise.resolve(null);
  const had = pictures.get(sheet);
  if (had) return had;
  const picture = new Image();
  picture.src = url;
  const here = picture.decode().then(
    () => picture,
    () => {
      // asked for again by the next battle
      pictures.delete(sheet);
      return null;
    },
  );
  pictures.set(sheet, here);
  return here;
}

/**
 * The battle pictures of `who` between those its sheet draws: a texture and
 * its body each, under the keys a sheet's own would have, so whoever asks for
 * a pose finds them there. Cut out of `picture` (wantCuts) or, one that is not
 * in it, bent out of the sheet's drawings (battleBends.ts). A step each, for a
 * warm to spread (fx.ts warmWork). Kept till dropCuts; none twice.
 */
export function* bakeCuts(scene: Phaser.Scene, who: string, picture: HTMLImageElement | null): Generator<void> {
  const { textures } = scene;
  const hero = who === SHEET_HERO;
  const sheet = SHEETS[sheetOf(who)];
  if (!sheet || !(hero ? heroSheetOn(scene) : sheetBody(who))) return;
  const rest = hero ? HERO_REST : FOE_REST;
  const keyOf = (name: string): string => (name === rest ? `${who}@hd` : poseTexture(who, name));
  const own = cuts.get(who) ?? new Set<string>();
  cuts.set(who, own);
  const wanted = (name: string): boolean => !sheet.frames.includes(name) && !textures.exists(keyOf(name));
  const bake = (name: string, canvas: HTMLCanvasElement): void => {
    const [key, body] = [keyOf(name), poseBody(who, name)];
    put(scene, key, canvas, SHEET_RES);
    put(scene, body, bodyOf(canvas));
    own.add(key).add(body);
  };
  const [cw, ch] = sheet.cell;
  for (const [i, name] of (picture ? cutsNamed(sheetOf(who)) : []).entries()) {
    if (!picture || !wanted(name)) continue;
    const [x, y] = [(i % CUTS_ACROSS) * cw, Math.floor(i / CUTS_ACROSS) * ch];
    const canvas = readableCanvas(cw, ch);
    canvas.getContext("2d")?.drawImage(picture, x, y, cw, ch, 0, 0, cw, ch);
    // in the look the hero wears, by a map of their own (sheetLooks.ts); without it, bent below out of the painted poses
    if (sheetTint?.(`${sheetOf(who)}Cuts`, name, canvas, x, y) === false) continue;
    bake(name, canvas);
    yield;
  }
  const beats = hero ? [] : beatsOf(who);
  const recipes = Object.entries(hero ? HERO_CUTS : cutsOf(who));
  if (![...beats, ...recipes.map(([name]) => name)].some(wanted)) return;
  // a picture to bend by its name, the sheet's or a beat's: never a cut of a cut
  const read = new Map<string, Texels | null>();
  const drawn = (name: string): Texels | null => {
    if (read.has(name)) return read.get(name) ?? null;
    const there = (sheet.frames.includes(name) || beats.includes(name as FoePose)) && textures.exists(keyOf(name));
    const from = there ? (textures.get(keyOf(name)).getSourceImage() as HTMLCanvasElement) : null;
    const data = from && texelsOf(from, 0, 0, from.width, from.height);
    const texels = from && data ? { data, w: from.width, h: from.height } : null;
    read.set(name, texels);
    return texels;
  };
  const stances = new Map<string, Stance>();
  const idle = drawn(rest);
  if (!idle) return;
  const bends: (readonly [string, () => Texels | null])[] = [
    ...beats.map((pose) => [pose, () => beaten(who, pose, idle)] as const),
    ...recipes.map(([name, cut]) => [name, () => cutOf(cut, who, drawn, sheet.foot, stances)] as const),
  ];
  for (const [name, bent] of bends) {
    if (!wanted(name)) continue;
    const cut = bent();
    if (!cut) continue;
    const canvas = readableCanvas(cut.w, cut.h);
    canvas.getContext("2d")?.putImageData(new ImageData(cut.data as Uint8ClampedArray<ArrayBuffer>, cut.w, cut.h), 0, 0);
    bake(name, canvas);
    yield;
  }
}

/** Whether `who`'s sheet itself draws `pose` (none of it bent). */
export const sheetDraws = (who: string, pose: FoePose): boolean => !!SHEETS[who]?.frames.includes(pose);

/** The cuts of every fighter but `keep`'s let go, 2MB each and a boss's 6: a battle's start, of the last one's (none is on the screen between). */
export function dropCuts(scene: Phaser.Scene, keep: readonly string[]): void {
  for (const who of [...cuts.keys()]) if (!keep.includes(who)) forget(scene, who);
  const kept = keep.map(sheetOf);
  for (const sheet of [...pictures.keys()]) if (!kept.includes(sheet)) pictures.delete(sheet);
}

function forget(scene: Phaser.Scene, who: string): void {
  for (const key of cuts.get(who) ?? []) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    made.delete(key);
  }
  cuts.delete(who);
}
