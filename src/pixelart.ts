import type Phaser from "phaser";
import { BODY_FONT, GAME_WIDTH, PIXEL, RETRO_FONT } from "./config";
import type { PixelText } from "./pixelText";

export interface PixelMap {
  [ch: string]: number;
}

// The dimmed text colour: what's empty, locked, out of stock or just a key
// hint. 4.96:1 on the panels' #0b0b2b — WCAG AA for text — and still a third
// as bright as their #f5f5f5, so it reads as greyed out. The #666666 (3.33:1)
// and #444444 (1.97:1) it replaces were the UI's least legible lines.
export const DIM_TEXT = "#808096";

// Text is made with scene.add.pixelText(x, y, text, retroStyle(n) |
// bodyStyle(n)) (pixelText.ts), drawn from the fonts' pixel atlases.
export function retroStyle(size = 8, color = "#ffffff"): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: RETRO_FONT,
    fontSize: `${size * PIXEL}px`,
    color,
    align: "left",
  };
}

// Long text — the dialogue and battle lines, the panels' item info and
// messages, the help keys, achievement and quest details — is in Departure
// Mono; short text (titles, HUD, menus, name tags, toasts) stays in
// retroStyle. Press Start 2P's full-cell glyphs with no leading ran a page
// of talk into one block, and in mixed case its words lost their shape.
// Departure Mono is monospace too, a glyph 7/11 em (BODY_GLYPH_W), so a
// width is still glyphs x width. It's drawn on an 11px grid, so only 22 (2px
// a dot) and 33 (3px) scale it whole; another size would mix dot sizes
// (as retroStyle(5)'s 2.5 does, 2 and 3px). Each is narrower a
// glyph than the retroStyle it replaces (14px for retroStyle(4)/(5)'s 16/20,
// 21px for (6)/(8)'s 24/32) but taller a line: 26 and 39 (13/11 em; the
// caps sit 6 / 9px under the top, room for an accent).
export type BodySize = 22 | 33;
export const BODY_GLYPH_W: Record<BodySize, number> = { 22: 14, 33: 21 };
export function bodyStyle(size: BodySize = 33, color = "#ffffff"): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: BODY_FONT,
    fontSize: `${size}px`,
    color,
    align: "left",
  };
}

const TOAST_NAME = "__toast";

// Where a field scene (forest/snow/volcano/cave) shows its toasts: under the
// area title (STATUS_HUD_HEIGHT + 24 = 112, retroStyle(8) with its outline:
// y 93..131) and the weather caption below it (Ambient's CAPTION_Y = 154,
// retroStyle(5): y 142..166). Both fade out ~3s after entry, but toasts fire
// during that window (achievements claimed on arrival), and the town's
// STATUS_HUD_TOAST_Y (100) sat right on the title. A literal rather than
// read off StatusHud, which imports this file.
export const FIELD_TOAST_Y = 176;
// at most this many wait behind the toast on screen; past that the oldest
// waiting status line is dropped (the oldest news only when all that waits
// is news), so a burst can't trail stale lines for seconds (a status line
// is up 1.3s: 200ms in, 900ms hold, 200ms out; news 1.3s to 4.4s, see
// toastHold)
const TOAST_MAX_WAITING = 3;
// a toast's fade in, and again out, around its hold
const TOAST_FADE_MS = 200;
// A status line's hold (no "!": SAVED, SOUND: OFF), the answer to a key
// just pressed. News is said once and nowhere else (an unlock tip never
// comes again), so it holds for its length: 400ms and 60ms a glyph, about
// 17 a second as subtitles are timed, from 900ms up to 4s (an "ACHIEVEMENTS:
// ..." batch wrapped to three lines). Held 900ms like the rest, "A DAILY OMEN
// MARKS A FIELD: CHECK QUEST (Q)!" (44 glyphs) was at full for 0.9s, 48
// glyphs a second, and the omens' tip was never seen again (2026-11): 3.04s
// now, "PERK: MIGHT!" 1.12s.
const TOAST_HOLD_MS = 900;
const NEWS_HOLD_BASE_MS = 400;
const NEWS_HOLD_PER_GLYPH_MS = 60;
const NEWS_HOLD_MAX_MS = 4000;

interface ToastEntry {
  text: string;
  y?: number;
  // a status line put up under a panel: the answer to what the player just
  // did there (SLOT 1 CODE COPIED, SOUND: OFF), so it shows over the panel
  pinned?: boolean;
  // run as the line goes up (see showToast's `shown`)
  shown?: () => void;
}

interface ToastState {
  showing: boolean;
  // the toast up now, while `showing`, when it went up (scene clock) and
  // how long it holds at full (toastHold)
  current: ToastEntry | null;
  since: number;
  hold: number;
  waiting: ToastEntry[];
}

// News a panel takes down once it has faded in and held at full for this
// share of its hold (toastHold) is not put back in the line: most of it was
// read. Sooner it goes back to the front. Put back however long it had been
// up, one achievement came three times over a nest's end, the shrine's talk
// and the seal's stone, each panel opened while it was up again (2026-11).
// 0.8s for a short line (was 0.6s of a 900ms hold for all); 2.2s for the
// 44-glyph omens tip, which by 1.6s (the old share, 4/9) was some 20 glyphs
// in, and its `shown` has already marked it told, never to come again.
const TOAST_SEEN_SHARE = 2 / 3;

// per toast Text, so a scene restart (which destroys the Text) starts clean
const toastStates = new WeakMap<PixelText, ToastState>();

/** What is drawn behind a scene's toast, by what the toast says (ui/toastFx.ts). */
export interface ToastBacking {
  /** `text` goes up in this box on the screen: `fade` ms in, `hold` at full, `fade` out. */
  show(text: string, x: number, y: number, w: number, h: number, fade: number, hold: number): void;
  /** Taken down with the toast, at once. */
  hide(): void;
}
// Put in by main.ts: toastFx.ts needs Phaser, which this file only knows the
// types of (check-art.mjs reads the art under Bun)
let makeBacking: ((scene: Phaser.Scene) => ToastBacking) | null = null;
export function setToastLook(make: (scene: Phaser.Scene) => ToastBacking): void {
  makeBacking = make;
}
const toastBackings = new WeakMap<PixelText, ToastBacking>();

// News waits while a scene's panel, help or talk is up (holdToastsWhile).
// An unlock tip or an achievement printed over a panel's title covered it
// and was unreadable itself ("THE FOREST GATE IS OPEN!" on ITEMS). News (a
// line with a "!": achievements, tips, "MARKET DAY! ...") comes out in order
// once the panel closes, ahead of any put up after; one already up when a
// panel opens goes back to the front of the line unless it had held
// TOAST_SEEN_SHARE of its hold, when it counts as read and goes. A status
// line already up then (SAVED from just before) is put away, stale. One put up under the
// panel is pinned and shows: it answers a key pressed there. A scene that
// holds must call pumpToasts() every frame.
const toastHolds = new WeakMap<Phaser.Scene, () => boolean>();
const toastsHeld = (scene: Phaser.Scene): boolean => toastHolds.get(scene)?.() === true;
const isNews = (text: string): boolean => text.includes("!");

// how long `text` holds at full between its fades (see TOAST_HOLD_MS)
const toastHold = (text: string): number =>
  isNews(text)
    ? Math.min(NEWS_HOLD_MAX_MS, Math.max(TOAST_HOLD_MS, NEWS_HOLD_BASE_MS + NEWS_HOLD_PER_GLYPH_MS * text.length))
    : TOAST_HOLD_MS;

/** How long `text` is up as a toast, from the start of its fade in to the end of its fade out. */
export function toastUpMs(text: string): number {
  return TOAST_FADE_MS + toastHold(text) + TOAST_FADE_MS;
}

/** The longest any toast is up (news at its longest hold): 4.4s. */
export const TOAST_LONGEST_UP_MS = TOAST_FADE_MS + NEWS_HOLD_MAX_MS + TOAST_FADE_MS;

export function holdToastsWhile(scene: Phaser.Scene, held: () => boolean): void {
  toastHolds.set(scene, held);
}

export function pumpToasts(scene: Phaser.Scene): void {
  const t = scene.children.getByName(TOAST_NAME) as PixelText | null;
  const state = t && toastStates.get(t);
  if (!t || !state) return;
  if (toastsHeld(scene)) {
    if (state.showing && !state.current?.pinned) {
      scene.tweens.killTweensOf(t);
      t.setAlpha(0);
      toastBackings.get(t)?.hide();
      state.showing = false;
      state.waiting = state.waiting.filter((e) => e.pinned || isNews(e.text));
      const seenMs = TOAST_FADE_MS + state.hold * TOAST_SEEN_SHARE;
      if (state.current && isNews(state.current.text) && scene.time.now - state.since < seenMs) state.waiting.unshift(state.current);
      state.current = null;
    }
    const pinned = state.showing ? -1 : state.waiting.findIndex((e) => e.pinned);
    if (pinned >= 0) playToast(scene, t, state, state.waiting.splice(pinned, 1)[0]);
    return;
  }
  const next = state.showing ? undefined : state.waiting.shift();
  if (next) playToast(scene, t, state, next);
}

// whether a toast is up now (fading in, held or fading out), for what would
// share its line: the town's MAP EDITED note steps aside for it
export function toastShowing(scene: Phaser.Scene): boolean {
  const t = scene.children.getByName(TOAST_NAME) as PixelText | null;
  return !!t && toastStates.get(t)?.showing === true;
}

// Screen-fixed lines besides the toast that a map tag steps back from while
// it is under them (sceneCommon's whilePanelUp): a field's title, the line
// of what it still holds under it (areaLeft), the weather caption. Each is
// up for a few seconds on the way in, as the hero walks and the map scrolls
// under it.
const tagShades = new WeakMap<Phaser.Scene, Set<PixelText>>();

/** Marks `line`, fixed to the screen, as one the map's tags step back from while under it, as under the toast. */
export function shadeTagsUnder(scene: Phaser.Scene, line: PixelText): PixelText {
  let lines = tagShades.get(scene);
  if (!lines) {
    lines = new Set();
    tagShades.set(scene, lines);
  }
  const set = lines;
  set.add(line);
  line.once("destroy", () => set.delete(line));
  return line;
}

/** The lines shadeTagsUnder() marked on `scene` that still stand. */
export function tagShadeLines(scene: Phaser.Scene): Iterable<PixelText> {
  return tagShades.get(scene) ?? [];
}

// what a toast is about: "SOUND" for "SOUND: ON", the whole text when there's
// no colon ("SAVED")
const toastTopic = (text: string): string => text.split(":")[0];

// Whether `next` supersedes `prev`, so it can take its place rather than
// wait behind it. A status line (no "!": SOUND: ON, SAVED, COMPANION: X) is
// only ever its latest value, so a newer one on the same topic supersedes
// it. An announcement ends in "!" (an achievement, a town event, A NIGHT
// WISP EMERGES!) and is news each time — two different achievements must
// both be seen — so only the very same line again supersedes it.
const supersedes = (next: string, prev: string): boolean =>
  next === prev || (!next.endsWith("!") && !prev.endsWith("!") && toastTopic(next) === toastTopic(prev));

/**
 * One toast line per scene, near the top of the screen. `y` places this
 * toast; left out, it shows wherever the scene's toast last was (y=8 for
 * the first one), as it always did.
 *
 * Toasts queue rather than cut each other off: an achievement claimed while
 * a town event is being announced waits its turn. One that supersedes the
 * toast up or waiting (see supersedes()) replaces it instead — "SOUND: ON"
 * mashed after "SOUND: OFF", a second "SAVED" — which keeps a mashed toggle
 * instant, while a second, different achievement still queues.
 *
 * Under a held scene's panel (holdToastsWhile) news waits for it to close
 * and a status line shows over it (see toastHolds).
 *
 * `shown` runs as the line goes up on screen, which a line pushed out of
 * the waiting ones (TOAST_MAX_WAITING) or left behind with its scene never
 * does: for news that must not count as told until it was (unlockTips.ts).
 */
export function showToast(scene: Phaser.Scene, text: string, y?: number, shown?: () => void): void {
  // Reuse one toast per scene instead of stacking a new Text on every call —
  // otherwise mashing the key that triggers it (e.g. mute) overlaps garbled
  // text from multiple in-flight instances.
  let t = scene.children.getByName(TOAST_NAME) as PixelText | null;
  if (!t) {
    t = scene.add
      .pixelText(GAME_WIDTH / 2, y ?? 8, "", retroStyle(5, "#8ecbff"))
      .setName(TOAST_NAME)
      .setOrigin(0.5, 0)
      // the same dark outline as the other floating text (the TOWN marker,
      // the weather caption): without it the pale blue sat on the snow
      // field's pale ground (luminance ~193 on ~188) with nothing to read by
      .setStroke("#1a1028", 4)
      .setScrollFactor(0)
      .setDepth(200)
      .setAlpha(0)
      // batched "ACHIEVEMENTS: A, B, C!" toasts can outrun GAME_WIDTH — wrap
      // instead of spilling past the canvas edges.
      .setWordWrapWidth(GAME_WIDTH - 80, true)
      .setAlign("center");
  }
  let state = toastStates.get(t);
  if (!state) {
    state = { showing: false, current: null, since: 0, hold: TOAST_HOLD_MS, waiting: [] };
    toastStates.set(t, state);
    if (makeBacking) toastBackings.set(t, makeBacking(scene));
  }
  const held = toastsHeld(scene);
  const entry: ToastEntry = { text, y, pinned: held && !isNews(text), shown };
  // up at once: one that supersedes the toast up, a status line under a
  // panel (the news waiting there is held), or anything with no line ahead
  // of it. News a panel held is still ahead the frame it closes, before
  // pumpToasts(): a perk taken as the ELDER's talk shut ("PERK: VIGOR!") was
  // put up over the one taken a question earlier ("PERK: MIGHT!"), out of
  // order (2026-11).
  const free = !held || entry.pinned;
  if (free && (state.showing ? supersedes(text, t.text) : entry.pinned || state.waiting.length === 0)) {
    playToast(scene, t, state, entry);
    return;
  }
  const same = state.waiting.findIndex((e) => supersedes(text, e.text));
  if (same >= 0) state.waiting[same] = entry;
  else state.waiting.push(entry);
  // nothing up and nothing holding it: the line's head goes now
  if (!held && !state.showing) playToast(scene, t, state, state.waiting.shift() as ToastEntry);
  // Over the line's length a status line goes first: it is only ever its
  // latest value, while news must be seen. A sweep of overruns puts up a
  // status line a foe ("OVERRUN x2: ...", "OVERRUN x3: ...", topics of their
  // own, so none supersedes another); dropped by age, three of them pushed
  // out the news queued ahead of them (2026-11, a headless test).
  if (state.waiting.length > TOAST_MAX_WAITING) {
    const stale = state.waiting.findIndex((e) => !isNews(e.text));
    // none (-1, all of it news): the oldest
    state.waiting.splice(Math.max(stale, 0), 1);
  }
}

function playToast(scene: Phaser.Scene, t: PixelText, state: ToastState, entry: ToastEntry): void {
  // a killed tween never completes, so a replaced toast doesn't also pull
  // the next one off the queue
  scene.tweens.killTweensOf(t);
  state.showing = true;
  state.current = entry;
  state.since = scene.time.now;
  state.hold = toastHold(entry.text);
  if (entry.y !== undefined) t.setY(entry.y);
  entry.shown?.();
  t.setText(entry.text).setAlpha(0);
  toastBackings.get(t)?.show(entry.text, t.x - t.width / 2, t.y, t.width, t.height, TOAST_FADE_MS, state.hold);
  scene.tweens.add({
    targets: t,
    alpha: 1,
    duration: TOAST_FADE_MS,
    yoyo: true,
    hold: state.hold,
    onComplete: () => {
      state.showing = false;
      state.current = null;
      // under a panel the line waits for pumpToasts() to let it out
      if (toastsHeld(scene)) return;
      const next = state.waiting.shift();
      if (next) playToast(scene, t, state, next);
    },
  });
}

// Every grid is baked through Scale2x and drawn in half-size art pixels
// (ART_PX, 2px), so a texture keeps its size (16 cells x 4px = 64px) while its
// stair steps come out as diagonals. The whole game then reads at one 2px
// density, and art redrawn on a 32-cell grid (drawn at ART_PX as it is, no
// Scale2x) sits beside the rest without a jump in density. keepBlocky() opts a
// grid out where Scale2x bends what it was drawn to say (see its calls in
// src/art). The terrain (art/tiles.ts) is drawn on 32 cells as it stands.
export const ART_PX = PIXEL / 2;

// What Scale2x sees past a grid's edge: nothing for a sprite, so it never
// grows past its outline; the edge cell itself for a tile, so no corner is cut
// toward a neighbour it cannot see (transition tiles don't wrap round).
export type GridEdges = "transparent" | "clamp";

// Scale2x (AdvMAME2x): each cell becomes 2x2, and a corner takes a
// neighbour's colour where the two edges beside it agree, so a step becomes a
// diagonal. It only ever reuses colours already there, never blends.
// `family` limits it to one boundary, between the characters in `family` and
// the rest: a corner only changes where the colour it would take lies across
// it. battleHd.ts gives the empty space ("."), so a fighter's outline rounds
// off while the eyes, mouth and markings inside it keep their blocks.
export function scale2x(rows: readonly string[], edges: GridEdges = "transparent", family?: string): string[] {
  const pick = (p: string, n: string): string => (family === undefined || family.includes(p) !== family.includes(n) ? n : p);
  const at =
    edges === "clamp"
      ? (x: number, y: number): string => {
          const row = rows[Math.min(rows.length - 1, Math.max(0, y))];
          return row[Math.min(row.length - 1, Math.max(0, x))];
        }
      : (x: number, y: number): string => rows[y]?.[x] ?? ".";
  const out: string[] = [];
  rows.forEach((row, y) => {
    let top = "";
    let bottom = "";
    for (let x = 0; x < row.length; x++) {
      const p = at(x, y);
      const a = at(x, y - 1);
      const b = at(x + 1, y);
      const c = at(x - 1, y);
      const d = at(x, y + 1);
      top += (c === a && c !== d && a !== b ? pick(p, a) : p) + (a === b && a !== c && b !== d ? pick(p, b) : p);
      bottom += (d === c && d !== b && c !== a ? pick(p, c) : p) + (b === d && b !== a && d !== c ? pick(p, d) : p);
    }
    out.push(top, bottom);
  });
  return out;
}

const blockyGrids = new WeakSet<readonly string[]>();
// these grids bake as they always did, in full 4px cells
export function keepBlocky(...grids: ReadonlyArray<readonly string[]>): void {
  for (const grid of grids) blockyGrids.add(grid);
}

// The cells `rows` bakes to and their size: Scale2x at ART_PX by default; as
// drawn at `px` when one is given (a grid already at 2px density, or PIXEL
// for a composite kept blocky); as drawn at PIXEL for a keepBlocky() grid.
export function bakedCells(
  rows: readonly string[],
  edges: GridEdges = "transparent",
  px?: number,
): { cells: readonly string[]; px: number } {
  if (px !== undefined) return { cells: rows, px };
  if (blockyGrids.has(rows)) return { cells: rows, px: PIXEL };
  return { cells: scale2x(rows, edges), px: ART_PX };
}

export function drawRows(
  g: Phaser.GameObjects.Graphics,
  rows: readonly string[],
  palette: PixelMap,
  ox: number,
  oy: number,
  { edges = "transparent", px }: { edges?: GridEdges; px?: number } = {},
): void {
  const baked = bakedCells(rows, edges, px);
  const size = baked.px;
  // one rectangle per run of a colour along the row, not per cell: the same
  // pixels for a quarter of the draw calls Scale2x's doubled rows would cost
  baked.cells.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      let end = x + 1;
      while (end < row.length && row[end] === row[x]) end++;
      const color = palette[row[x]];
      if (color !== undefined) {
        g.fillStyle(color, 1);
        g.fillRect(ox + x * size, oy + y * size, (end - x) * size, size);
      }
      x = end;
    }
  });
}

// The art's canvases are read-frequently ones, kept in memory rather than on
// the GPU. Phaser's CanvasPool opens every canvas it hands out with
// willReadFrequently: false (pixelArt switches its smoothing off), and a
// canvas's first getContext fixes what it is, so generateTexture asking for a
// read-frequently one came too late: the art was a GPU canvas, and each read of
// it (battleHd's copy, a fighter's footing, statusFx's body) waited on the GPU,
// 3-30ms a read (headless Chrome): 36-73ms of the first battle's create, up to
// 43ms of a later one's. Read back from one of these (texelsOf) it is about
// 0.5ms. fx.ts bakes its sheets on them too.
export function readableCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (ctx) ctx.imageSmoothingEnabled = false;
  return canvas;
}

// `px` marks a grid drawn at that cell size as it stands (a 32-cell grid at
// ART_PX); without it the grid is a 16-density one and bakes through Scale2x
export function makeTexture(scene: Phaser.Scene, key: string, rows: readonly string[], palette: PixelMap, px?: number): void {
  const w = Math.max(...rows.map((r) => r.length)) * (px ?? PIXEL);
  const h = rows.length * (px ?? PIXEL);
  const g = scene.add.graphics();
  drawRows(g, rows, palette, 0, 0, { px });
  // onto the key's own canvas where it has one (bakeHero's redraw in place),
  // else onto a new read-frequently one
  if (scene.textures.exists(key)) g.generateTexture(key, w, h);
  else {
    const canvas = readableCanvas(w, h);
    g.generateTexture(canvas, w, h);
    scene.textures.addCanvas(key, canvas);
  }
  g.destroy();
}

// a canvas to copy an image's texels through, for a source that is not a canvas
let scratch: CanvasRenderingContext2D | null | undefined;

/**
 * The texels of `source` in (x, y, w, h), RGBA, read off its own context
 * where it is a canvas (makeTexture's art, read-frequently) rather than drawn
 * into another canvas first: a copy reads its source back as well, and a
 * plain new canvas is a GPU one, read back in turn. Else (an image) copied
 * through a read-frequently scratch canvas.
 */
export function texelsOf(
  source: HTMLCanvasElement | HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): Uint8ClampedArray | null {
  const own = source instanceof HTMLCanvasElement ? source.getContext("2d") : null;
  if (own) return own.getImageData(x, y, w, h).data;
  scratch ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!scratch) return null;
  // resizing clears it
  scratch.canvas.width = w;
  scratch.canvas.height = h;
  scratch.drawImage(source, x, y, w, h, 0, 0, w, h);
  return scratch.getImageData(0, 0, w, h).data;
}

// Bakes one horizontal strip of `tileSize` tiles under `key`.
//
// Call this at most ONCE per key per page load. Phaser's generateTexture does
// not replace an existing texture: if the key is already in the Texture Manager
// it draws onto that texture's canvas, and the canvas renderer never clears
// first, so a second call composites on top of the first. There is no warning
// and no error. For an opaque tileset that just redraws the same pixels, but a
// mostly-transparent one (the shore16/road16 transition overlays) keeps the old
// art visible through every transparent pixel.
//
// Safe today because BootScene.buildTextures() runs once per page load --
// MapEditor's scene.restart() restarts its owning scene, not Boot. Moving
// texture baking into a scene that can restart means calling
// scene.textures.remove(key) first.
//
// `px` draws the grids as they stand at that cell size (the 32-cell terrain
// at ART_PX, art/tilesets.ts); without it they are 16-cell ones and bake as
// makeTexture's do (bakedCells).
//
// A new key is drawn onto a read-frequently canvas, as makeTexture's art is:
// a map's first create reads the tiles back (sceneCommon's halfTile), and a
// read of a GPU canvas (generateTexture's own) waited on the GPU, 1-7ms
// against 0.3ms or less. It costs Boot ~20ms more to draw them (36 -> 58ms).
export function makeTilesetTexture(
  scene: Phaser.Scene,
  key: string,
  tiles: Array<{ rows: string[]; palette: PixelMap }>,
  tileSize: number,
  px?: number,
): void {
  const pitch = tileSize * (px ?? PIXEL);
  const g = scene.add.graphics();
  tiles.forEach((t, i) => {
    drawRows(g, t.rows, t.palette, i * pitch, 0, { edges: "clamp", px });
  });
  if (scene.textures.exists(key)) g.generateTexture(key, tiles.length * pitch, pitch);
  else {
    const canvas = readableCanvas(tiles.length * pitch, pitch);
    g.generateTexture(canvas, tiles.length * pitch, pitch);
    scene.textures.addCanvas(key, canvas);
  }
  g.destroy();
}

// Shading ramp: `steps` shades around `baseHex`, dark to light. Hue shifts with
// brightness the way hand-drawn pixel art does -- shadows lean blue/violet,
// highlights lean yellow -- and saturation peaks in the middle of the ramp so
// the ends do not read as washed-out grey. An odd `steps` puts the base
// brightness on the middle entry.
export function buildRamp(baseHex: number, steps = 5, hueShiftDeg = 16): number[] {
  const { h, s, l } = rgbToHsl(baseHex);
  const ramp: number[] = [];
  for (let i = 0; i < steps; i++) {
    // -1 at the dark end, 0 in the middle, +1 at the light end
    const t = steps === 1 ? 0 : (i / (steps - 1)) * 2 - 1;
    const away = Math.abs(t);
    const hue = shiftHueToward(h, t < 0 ? SHADOW_HUE : HIGHLIGHT_HUE, away * hueShiftDeg);
    ramp.push(hslToRgb(hue, clamp01(s * (1 - 0.25 * away) + 0.06 * (1 - away)), clamp01(l + t * 0.22)));
  }
  return ramp;
}

const SHADOW_HUE = 260;
const HIGHLIGHT_HUE = 55;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

function rgbToHsl(hex: number): { h: number; s: number; l: number } {
  const r = ((hex >> 16) & 0xff) / 255;
  const g = ((hex >> 8) & 0xff) / 255;
  const b = (hex & 0xff) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l };
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return { h: h < 0 ? h + 360 : h, s: d / (1 - Math.abs(2 * l - 1)), l };
}

function hslToRgb(hDeg: number, s: number, l: number): number {
  const h = (((hDeg % 360) + 360) % 360) / 60;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h % 2) - 1));
  const m = l - c / 2;
  const sector = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ][Math.floor(h) % 6];
  return sector.reduce((acc, v) => (acc << 8) | Math.round(clamp01(v + m) * 255), 0);
}

// Walks `deg` degrees from `h` toward `target`, taking the short way round and
// never overshooting.
function shiftHueToward(h: number, target: number, deg: number): number {
  const delta = ((target - h + 540) % 360) - 180;
  return h + Math.sign(delta) * Math.min(deg, Math.abs(delta));
}

// The ellipse the scenes already put under the hero and the npcs. Defaults match
// that code exactly, so it can also be dropped under the objects that currently
// have no shadow at all (trees, houses, chests).
export function addGroundShadow(
  scene: Phaser.Scene,
  target: { x: number; y: number },
  opts: { w?: number; h?: number; yOffset?: number; depth?: number; alpha?: number } = {},
): Phaser.GameObjects.Ellipse {
  const { w = 40, h = 16, yOffset = 28, depth = 5, alpha = 0.4 } = opts;
  return stepEllipse(scene.add.ellipse(target.x, target.y + yOffset, w, h, 0x000000, alpha).setDepth(depth));
}

/**
 * Draws `ellipse` in rows of ART_PX, each row's ends on whole ART_PX steps,
 * as the art's 2px cells are (the battle's shadows, BattleScene stand()):
 * a filled ellipse was a 1px curve under 2px art. Still an Ellipse (its
 * size, place and alpha as ever), so what keeps one keeps this; its path is
 * the rows' outline, and a row a pair of triangles. A fill only.
 */
export function stepEllipse(ellipse: Phaser.GameObjects.Ellipse): Phaser.GameObjects.Ellipse {
  const rows = function (this: Phaser.GameObjects.Ellipse): Phaser.GameObjects.Ellipse {
    const { width: w, height: h } = this.geom as Phaser.Geom.Ellipse;
    const spans: [number, number][] = [];
    for (let top = 0; top < h; top += ART_PX) {
      const mid = (top + ART_PX / 2 - h / 2) / (h / 2);
      const half = Math.abs(mid) >= 1 ? 0 : Math.round(((w / 2) * Math.sqrt(1 - mid * mid)) / ART_PX) * ART_PX;
      if (half > 0) spans.push([top, half]);
    }
    // down the right ends, then up the left: row i's right ends are points
    // 2i, 2i+1 and its left ends 2n + 2(n-1-i) (bottom), +1 (top)
    const path: number[] = [];
    for (const [top, half] of spans) path.push(w / 2 + half, top, w / 2 + half, Math.min(h, top + ART_PX));
    for (const [top, half] of [...spans].reverse()) path.push(w / 2 - half, Math.min(h, top + ART_PX), w / 2 - half, top);
    const n = spans.length;
    const triangles: number[] = [];
    spans.forEach((_, i) => {
      const [rt, rb, lb, lt] = [2 * i, 2 * i + 1, 2 * n + 2 * (n - 1 - i), 2 * n + 2 * (n - 1 - i) + 1];
      triangles.push(rt, rb, lb, rt, lb, lt);
    });
    // Phaser types them read-only; the renderers read them each frame
    Object.assign(this, { pathData: path, pathIndexes: triangles });
    return this;
  };
  // setSize and setSmoothness call updateData: they redraw it in rows too
  Object.assign(ellipse, { updateData: rows });
  return rows.call(ellipse);
}

// what gridOutline draws round a rectangle, by rectangle: rendered by the
// rectangle's own fill (outlineBands), so a later call changes it
const outlines = new WeakMap<Phaser.GameObjects.Rectangle, { color: number; alpha: number; width: number }>();

// Phaser's FillRect render node, as RectangleWebGLRenderer runs it
export interface FillRectNode {
  run(
    drawingContext: unknown,
    matrix: unknown,
    submitter: unknown,
    x: number,
    y: number,
    w: number,
    h: number,
    tl: number,
    tr: number,
    bl: number,
    br: number,
    lighting: unknown,
  ): void;
}

// The rectangle's fill, and its outline after it as four bands the outline's
// width across, each texel once: the top and bottom the whole width out to
// the corners, the sides between them. Phaser's stroke drew the four sides
// edge to edge, which left the square at each outer corner, half the width
// across, empty: a 1px notch at every corner of a 2px outline.
function outlineBands(rect: Phaser.GameObjects.Rectangle): FillRectNode {
  const nodes = rect as unknown as { defaultRenderNodes: { FillRect: FillRectNode } };
  return {
    run(dc, matrix, submitter, x, y, w, h, tl, tr, bl, br, lighting): void {
      const fill = nodes.defaultRenderNodes.FillRect;
      fill.run(dc, matrix, submitter, x, y, w, h, tl, tr, bl, br, lighting);
      const o = outlines.get(rect);
      if (!o) return;
      // as Phaser packs a tint: the outline's alpha by the rectangle's
      const tint = (((((o.alpha * rect.alpha * 255) | 0) & 0xff) << 24) | o.color) >>> 0;
      const s = o.width / 2;
      const bands: [number, number, number, number][] = [
        [-s, -s, w + o.width, o.width],
        [-s, h - s, w + o.width, o.width],
        [-s, s, o.width, h - o.width],
        [w - s, s, o.width, h - o.width],
      ];
      for (const [bx, by, bw, bh] of bands)
        if (bw > 0 && bh > 0) fill.run(dc, matrix, submitter, x + bx, y + by, bw, bh, tint, tint, tint, tint, lighting);
    },
  };
}

/** Moves each edge of `rect` whose line, `width` px along it, would be off the screen's 2px grid out a px. */
export function snapToGrid<T extends Phaser.GameObjects.Rectangle>(rect: T, width = 0): T {
  // how far an edge is past the grid, its line `width / 2` either side of it
  const off = (edge: number): number => (((Math.round(edge - width / 2) % ART_PX) + ART_PX) % ART_PX) as number;
  const left = rect.x - rect.originX * rect.width;
  const top = rect.y - rect.originY * rect.height;
  const [l, r, t, b] = [off(left), off(left + rect.width), off(top), off(top + rect.height)];
  if (!l && !r && !t && !b) return rect;
  const [w, h] = [rect.width + l + r, rect.height + t + b];
  rect.setSize(w, h);
  return rect.setPosition(left - l + rect.originX * w, top - t + rect.originY * h);
}

/**
 * Outlines `rect` `width` px thick on the screen's 2px grid, as the art's
 * cells are. Phaser strokes a rectangle along its edges, half in and half
 * out, so a 2px line on an even edge covered odd..odd px, and a 1px line (the
 * battle's windows, the HUD) was half an art cell. An edge whose line would
 * be off the grid moves out a px. In the rectangle's own coordinates: one in
 * a container wants the container on even px. Under WebGL the outline is
 * drawn with the rectangle's fill as solid bands (outlineBands), full at the
 * corners, in place of Phaser's stroke, which is turned off; a rectangle with
 * no fill is given an empty one to carry it. On the canvas renderer, or for a
 * rounded rectangle, it is Phaser's stroke as before.
 */
export function gridOutline<T extends Phaser.GameObjects.Rectangle>(rect: T, color: number, alpha = 1, width = ART_PX): T {
  const custom = (rect as unknown as { customRenderNodes?: { FillRect?: FillRectNode } }).customRenderNodes;
  if (custom && "gl" in rect.scene.sys.renderer && !rect.isRounded) {
    outlines.set(rect, { color, alpha, width });
    custom.FillRect ??= outlineBands(rect);
    rect.setStrokeStyle();
    if (!rect.isFilled) rect.setFillStyle(0x000000, 0);
  } else rect.setStrokeStyle(width, color, alpha);
  return snapToGrid(rect, width);
}
