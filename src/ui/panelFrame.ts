import type Phaser from "phaser";
import { ART_PX, type FillRectNode, gridOutline, snapToGrid } from "../pixelart";

// The look every panel shares: the frame (panelFrame), a small window's thin
// one (plateFrame), the picked row (pickBand), a box to pick (pickFrame) and
// a button (buttonFrame). Each is drawn by the rectangle's own fill, as
// gridOutline's bands are: no object of its own, so it shows, hides, fades,
// resizes and goes with the rectangle. On the canvas renderer they fall back
// to gridOutline's plain stroke.
//
// The frame grows OUT of the rectangle, never in: the panels' texts were set
// against the rectangle's edge, some 11px from it. FRAME_OUT is all the room
// there is: a panel under the HUD's first row starts at y 40 and that row's
// glyphs end at 34 (StatusHud's PANEL_TOP_UNDER_HUD_ROW1).
export const FRAME_OUT = 6;
/** how far plateFrame reaches past its rectangle */
export const PLATE_OUT = 4;

/** the trims' lit gold, for a line that stays gridOutline's own */
export const FRAME_LINE = 0xf4e2b0;
const LIGHT = FRAME_LINE;
const GOLD = 0xb07d36;
const DARK = 0x1a1028;
const DEEP = 0x6b4119;
// a line just inside the frame, hardly over the ground
const INNER = 0x23234f;
// The ground from the panel's top to its foot, the last the panels' own navy.
// DIM_TEXT, the darkest text there is, keeps 4.64:1 on the first.
export const GROUND: readonly number[] = [0x12123a, 0x101035, 0x0e0e30, 0x0b0b2b];
// The picked row, blue rather than light: DIM_TEXT keeps 4.60:1 on it (a row
// that is sold out or locked is picked too), where a grey-blue as bright to
// the eye left it 3.4.
export const PICK_FILL = 0x0a0a54;
const PICK_EDGE = 0x2e2e78;
const PICK_FADE: readonly number[] = [0x0a0a48, 0x0b0b3d, 0x0b0b33];
const FADE_W = 8;
const IDLE_EDGE = 0x3f3f6e;
const BUTTON_FILL = 0x1b1b4a;
const BUTTON_LIT = 0x3a3a80;
const BUTTON_SHADE = 0x0d0d2c;

/** x, y, width, height from the rectangle's top left, and the colour */
export type Band = readonly [number, number, number, number, number];

// A corner's stud in cells of ART_PX, lit from the upper left like the art,
// so the same at all four corners.
const STUD = ["LLLLLLL", "LGGGGGE", "LGLLLGE", "LGLGEGE", "LGLEEGE", "LGGGGGE", "LEEEEEE"];
const PIN = ["LLL", "LGE", "LEE"];
const INK: Record<string, number> = { L: LIGHT, G: GOLD, E: DEEP };

// a grid's cells as bands, a run of one colour at a time
function runs(grid: readonly string[], x: number, y: number): Band[] {
  const out: Band[] = [];
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; ) {
      let end = c + 1;
      while (row[end] === row[c]) end++;
      out.push([x + c * ART_PX, y + r * ART_PX, (end - c) * ART_PX, ART_PX, INK[row[c]]]);
      c = end;
    }
  });
  return out;
}

// a ring `t` thick whose outer edge is `out` px outside the rectangle, each
// px once: the lit sides (top, left) and the others may differ
function ring(w: number, h: number, out: number, t: number, lit: number, shade = lit): Band[] {
  const [W, H] = [w + 2 * out, h + 2 * out];
  return [
    [-out, -out, W, t, lit],
    [-out, h + out - t, W, t, shade],
    [-out, t - out, t, H - 2 * t, lit],
    [w + out - t, t - out, t, H - 2 * t, shade],
  ];
}

// `grid` at each corner, flush with the trim's outer edge, on a dark square a
// cell wider that shows on the two sides towards the panel
const corners = (grid: readonly string[], w: number, h: number, out: number): Band[] => {
  const s = grid.length * ART_PX;
  const at = (size: number, far: number): [number, number][] => [
    [-out, -out],
    [far - size, -out],
    [-out, h + out - size],
    [far - size, h + out - size],
  ];
  const back = at(s + ART_PX, w + out).map(([x, y]): Band => [x, y, s + ART_PX, s + ART_PX, DARK]);
  return [...back, ...at(s, w + out).flatMap(([x, y]) => runs(grid, x, y))];
};

/** the ground in GROUND's steps, on the 2px grid */
export function groundBands(w: number, h: number): Band[] {
  const at = (i: number): number => (i === GROUND.length ? h : Math.round((h * i) / GROUND.length / ART_PX) * ART_PX);
  return GROUND.map((c, i) => [0, at(i), w, at(i + 1) - at(i), c]);
}

/** panelFrame's trim: two gold lines, a dark one against the ground, a stud at each corner */
export const frameBands = (w: number, h: number): Band[] => [
  ...ring(w, h, FRAME_OUT, 2, LIGHT, GOLD),
  ...ring(w, h, FRAME_OUT - 2, 2, GOLD, LIGHT),
  ...ring(w, h, FRAME_OUT - 4, 2, DARK),
  ...ring(w, h, -2, 2, INNER),
  ...corners(STUD, w, h, FRAME_OUT),
];

/** plateFrame's: a gold line over a dark one, a pin at each corner */
export const plateBands = (w: number, h: number): Band[] => [
  ...ring(w, h, PLATE_OUT, 2, DEEP),
  ...ring(w, h, PLATE_OUT - 2, 2, LIGHT),
  ...corners(PIN, w, h, PLATE_OUT),
];

/** the picked row's: blue, a line over and under it, gold at its left end, its right end fading out */
export function pickBands(w: number, h: number): Band[] {
  const fade = PICK_FADE.length * FADE_W;
  const body = w - fade;
  return [
    [0, 0, body, 2, PICK_EDGE],
    [0, 2, body, h - 4, PICK_FILL],
    [0, h - 2, body, 2, PICK_EDGE],
    ...PICK_FADE.map((c, i): Band => [body + i * FADE_W, 0, FADE_W, h, c]),
    [0, 0, 2, h, LIGHT],
    [2, 0, 2, h, GOLD],
  ];
}

const pickedBoxBands = (w: number, h: number): Band[] => [...ring(w, h, 4, 2, GOLD), ...ring(w, h, 2, 2, LIGHT, GOLD)];
const idleBoxBands = (w: number, h: number): Band[] => ring(w, h, 2, 2, IDLE_EDGE);

/** a button's: raised, its outline in `tone` and open at the corners */
export const buttonBands = (w: number, h: number, tone: number): Band[] => [
  [0, -2, w, 2, tone],
  [0, h, w, 2, tone],
  [-2, 0, 2, h, tone],
  [w, 0, 2, h, tone],
  [0, 0, w, 2, BUTTON_LIT],
  [0, h - 4, w, 4, BUTTON_SHADE],
];

type Bands = (w: number, h: number) => Band[];
interface Look {
  // in place of the rectangle's own fill
  ground?: Bands;
  trim: Bands;
  // made for this size
  size?: string;
  made: [Band[], Band[]];
}
const looks = new WeakMap<Phaser.GameObjects.Rectangle, Look>();

function node(rect: Phaser.GameObjects.Rectangle): FillRectNode {
  const nodes = rect as unknown as { defaultRenderNodes: { FillRect: FillRectNode } };
  return {
    run(dc, matrix, submitter, x, y, w, h, tl, tr, bl, br, lighting): void {
      const fill = nodes.defaultRenderNodes.FillRect;
      const look = looks.get(rect);
      if (!look?.ground) fill.run(dc, matrix, submitter, x, y, w, h, tl, tr, bl, br, lighting);
      if (!look) return;
      if (look.size !== `${w} ${h}`) {
        look.size = `${w} ${h}`;
        look.made = [look.ground?.(w, h) ?? [], look.trim(w, h)];
      }
      look.made.forEach((bands, i) => {
        // as Phaser packs a tint: the ground as clear as the fill it stands for
        const a = (((rect.alpha * (i ? 1 : rect.fillAlpha) * 255) & 0xff) << 24) >>> 0;
        for (const [bx, by, bw, bh, colour] of bands) {
          const tint = (a | colour) >>> 0;
          if (bw > 0 && bh > 0) fill.run(dc, matrix, submitter, x + bx, y + by, bw, bh, tint, tint, tint, tint, lighting);
        }
      });
    },
  };
}

// false on the canvas renderer, which has no render nodes
function dress(rect: Phaser.GameObjects.Rectangle, trim: Bands, ground?: Bands): boolean {
  const custom = (rect as unknown as { customRenderNodes?: { FillRect?: FillRectNode } }).customRenderNodes;
  if (!custom || !("gl" in rect.scene.sys.renderer)) return false;
  if (!looks.has(rect)) custom.FillRect = node(rect);
  looks.set(rect, { trim, ground, made: [[], []] });
  // an empty fill carries the trim of a rectangle with none
  if (!rect.isFilled) rect.setFillStyle(0x000000, 0);
  rect.setStrokeStyle();
  snapToGrid(rect);
  return true;
}

/** A panel's frame and ground: call it once on the panel's rectangle. */
export const panelFrame = <T extends Phaser.GameObjects.Rectangle>(rect: T): T =>
  dress(rect, frameBands, groundBands) ? rect : gridOutline(rect, LIGHT);

/** The same trim round a picture: what lies in the rectangle shows, so it goes over the picture. */
export const pictureFrame = <T extends Phaser.GameObjects.Rectangle>(rect: T): T =>
  dress(rect, frameBands) ? rect : gridOutline(rect, LIGHT);

/** A small window's: the fill stays its own, and the line where gridOutline's was. */
export const plateFrame = <T extends Phaser.GameObjects.Rectangle>(rect: T): T =>
  dress(rect, plateBands) ? rect : gridOutline(rect, LIGHT);

/** A box among others to pick from (a letter, a look, a save): call it again as the pick moves. */
export const pickFrame = <T extends Phaser.GameObjects.Rectangle>(rect: T, picked: boolean): T =>
  dress(rect, picked ? pickedBoxBands : idleBoxBands) ? rect : gridOutline(rect, picked ? LIGHT : IDLE_EDGE);

/** A button's plate, its text on top the caller's: `tone` is the text's colour. */
export function buttonFrame<T extends Phaser.GameObjects.Rectangle>(rect: T, tone: number): T {
  rect.setFillStyle(BUTTON_FILL, 1);
  return dress(rect, (w, h) => buttonBands(w, h, tone)) ? rect : gridOutline(rect, tone);
}

/** What a pickBand follows: the panel's cursor, or the picked row's text. */
interface Mark {
  x: number;
  y: number;
  width: number;
  visible: boolean;
}
/** Where the band lies about its mark: from `left` px before the mark's x to `right` px after it, `h` high. */
export interface PickSpan {
  left: number;
  right: number | ((mark: Mark) => number);
  h: number;
  /** over the panel's ground (151) and under its effects (151.5) and texts (152) unless given */
  depth?: number;
}

/**
 * The band behind the picked row. It follows `mark` (the panel's ">", or the
 * picked row's own text when a panel has none) on every frame drawn, shown
 * and hidden with it, so a panel makes one and forgets it.
 */
export function pickBand(
  scene: Phaser.Scene,
  mark: () => Mark | undefined,
  { left, right, h, depth = 151.2 }: PickSpan,
): Phaser.GameObjects.Rectangle {
  const band = scene.add.rectangle(0, 0, left, h, PICK_FILL).setOrigin(0).setScrollFactor(0).setDepth(depth).setVisible(false);
  dress(band, pickBands, () => []);
  const follow = (): void => {
    const at = mark();
    band.setVisible(!!at?.visible);
    if (!at?.visible) return;
    const w = Math.round((left + (typeof right === "number" ? right : right(at))) / ART_PX) * ART_PX;
    if (band.width !== w) band.setSize(w, h);
    band.setPosition(Math.round((at.x - left) / ART_PX) * ART_PX, Math.round((at.y - h / 2) / ART_PX) * ART_PX);
  };
  scene.events.on("prerender", follow);
  band.once("destroy", () => scene.events.off("prerender", follow));
  return band;
}
