import type Phaser from "phaser";
import packed from "./assets/sheets/sheets.json";
import { bent, MONSTER_STEPS, pressed, STEPS, type Texels, WAYS, type Way } from "./monsterSteps";
import { readableCanvas } from "./pixelart";
import { frameOf, sourceKey } from "./sheets";

// How a monster is drawn as it goes about a map: the roamers (sceneCommon
// wanderRoamers), the runner (ui/Runner.ts) and the companion behind the hero
// (ui/CompanionSprite.ts), all by the same rules here.
//
// Its picture is by the way it goes (faceByHeading), and as it goes it is one
// of that way's frames (stepOn). Those are, by what its map sheet has:
//
// - "sheet": the sheet's own walks (down1..6 up1..6 side1..6, or 1..4 as the
//   SLIME's came, with a stand a way, idle back side, and `alert` for the
//   moment it sees the hero). A round of six covers the ground of a round of
//   four in its time. The front is drawn square to the camera and never
//   mirrored; the side faces left and is mirrored to go right.
// - "bent": a sheet with one picture a way, bent into four (monsterSteps.ts).
//   Its front is three quarters turned, so it mirrors to the way it goes.
// - "none": no steps. Its one picture a way, hopping (sceneCommon
//   hopUnlessWalking): the grids, where a sheet did not load, and a sheet
//   packed to another cell than its bends were read off.
//
// The frame names in sheets.json alone tell the first from the second: a
// monster given a sheet with walks is on them with nothing changed here.
//
// Legs and hops go by the ground covered, so the feet keep to it at any
// speed, from a stroll (56px a second) to a flight (320); wings and flames go
// by the clock, and go on while it hangs in the air where it is. Under the
// OS's reduced-motion setting only legs step.

/** What a monster's steps are drawn from. */
export type WalkArt = "sheet" | "bent" | "none";

interface PackedSheet {
  cell: readonly number[];
  foot: number;
  cols: number;
  frames: readonly string[];
}
const PACKED = packed as Readonly<Record<string, PackedSheet>>;
const fieldSheet = (monster: string): string => `${monster}Field`;
// a map sheet's frame for each way a monster stands
const STANDS: Readonly<Record<Way, string>> = { down: "idle", up: "back", side: "side" };
const stepNames = (way: Way, count: number): string[] => Array.from({ length: count }, (_, i) => `${way}${i + 1}`);
const STEP_NAME = new RegExp(`^(${WAYS.join("|")})\\d$`);

/**
 * The steps a way a map sheet of these frames draws, 0 where a way lacks one
 * of them: the rest are no round (a walk of six on its first four limps).
 */
export function stepsDrawn(frames: readonly string[]): number {
  const count = frames.filter((name) => STEP_NAME.test(name)).length / WAYS.length;
  return Number.isInteger(count) && WAYS.every((way) => stepNames(way, count).every((name) => frames.includes(name))) ? count : 0;
}

/** What `monster` (its EnemyDef texture) steps with, by the sheets as packed. */
export function walkArt(monster: string, sheets: Readonly<Record<string, PackedSheet>> = PACKED): WalkArt {
  const sheet = sheets[fieldSheet(monster)];
  if (!sheet) return "none";
  const has = (name: string): boolean => sheet.frames.includes(name);
  if (!WAYS.every((way) => has(STANDS[way]))) return "none";
  if (stepsDrawn(sheet.frames) > 0) return "sheet";
  const cell = MONSTER_STEPS[monster]?.cell;
  return cell && cell[0] === sheet.cell[0] && cell[1] === sheet.cell[1] ? "bent" : "none";
}

/**
 * How fast a round of its frames goes by: the px it covers in one (two steps
 * on legs; a hop, which `bounces`), or the ms of a quarter of one (wings, a
 * flame), a frame of four's.
 */
export type Pace = { px: number; bounces?: true } | { ms: number };
const legs = (px: number): Pace => ({ px });
const hops = (px: number): Pace => ({ px, bounces: true });
const beats = (ms: number): Pace => ({ ms });
// Legs: about 0.8 of the monster's height, a boss's 0.6 (its short legs'
// step): a roamer's two steps take about half a second, a boss's a whole one.
export const PACES: Readonly<Record<string, Pace>> = {
  slime: hops(40),
  goldSlime: hops(40),
  magmaSlime: hops(40),
  king: hops(56),
  // the goblin's and the wolf's: what the side's feet cover on the ground in their sheets' two steps
  goblin: legs(37),
  cursedGoblin: legs(42),
  orc: legs(46),
  yeti: legs(48),
  fireImp: legs(44),
  gildedImp: legs(44),
  wolf: legs(42),
  salamander: legs(44),
  spider: legs(40),
  troll: legs(62),
  mossGolem: legs(58),
  iceGolem: legs(58),
  flameDrake: legs(60),
  // its sheet's six at 50ms each, three frames of a 60Hz screen: at 85 they went by in 50 and 67 by turns
  bat: beats(75),
  wasp: beats(50),
  silverWasp: beats(50),
  frostMoth: beats(115),
  auroraMoth: beats(115),
  wisp: beats(150),
};
const PLAIN_PACE = legs(44);
// No quarter of a round goes by in less: a chase or a companion at the hero's
// heels would have its legs a blur, so it strides longer than it is drawn
// instead.
export const MIN_STEP_MS = 70;

/** Where in its round, in quarters (0 up to STEPS) whatever its frames, one at `phase` is after `px` and `ms`. */
export function nextPhase(phase: number, pace: Pace, px: number, ms: number): number {
  const steps = "ms" in pace ? ms / pace.ms : Math.min((px * STEPS) / pace.px, ms / MIN_STEP_MS);
  return (phase + steps) % STEPS;
}

/** Which of the `count` frames of a round is shown at `phase`. */
export const stepAt = (phase: number, count: number): number => Math.floor((phase * count) / STEPS);

// Between the side and the front or back the other axis must lead by this
// (about 8 degrees either side of the diagonal), so one going near 45 degrees
// keeps what it has.
const TURN = 0.2;
// a heading's sideways part under this does not mirror, so straight up or
// down does not flicker
const FLIP_X = 0.2;

/** The way one going (x, y), a unit vector, is drawn, `was` the way it was drawn. */
export function wayOf(x: number, y: number, was: Way | null): Way {
  // > 0: more up or down than sideways
  const lead = Math.abs(y) - Math.abs(x);
  const upright = was === "side" ? lead > TURN : was ? lead >= -TURN : lead > 0;
  if (!upright) return "side";
  return y > 0 ? "down" : "up";
}

// A monster's pictures, one of these for all of its kind. Frames, not their
// names: what is worn is set and compared every frame of the game.
interface Pictures {
  monster: string;
  art: WalkArt;
  pace: Pace;
  stand: Readonly<Record<Way, Phaser.Textures.Frame>>;
  /** whether a way's pictures turn by mirroring */
  mirrors: Readonly<Record<Way, boolean>>;
  /** a way's round, once it has gone that way; empty where there is none */
  steps: Partial<Record<Way, readonly Phaser.Textures.Frame[]>>;
  alert: Phaser.Textures.Frame | null;
}
const pictures = new Map<string, Pictures>();

/** One sprite's walk, kept by whoever moves it (mapLook). */
export interface MapLook {
  readonly of: Pictures;
  /** the way it is drawn; null before it has gone anywhere */
  way: Way | null;
  phase: number;
  /** reduced motion: no hops, wings or flames */
  readonly calm: boolean;
}

const reducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** A walk for a sprite drawn as `monster`, its wings at a beat of their own (a pack would flap as one). */
export function mapLook(scene: Phaser.Scene, monster: string): MapLook {
  return { of: picturesOf(scene, monster), way: null, phase: Math.random() * STEPS, calm: reducedMotion() };
}

/** Whether `monster` has steps of its own on a map, and so does not hop (sceneCommon hopUnlessWalking). */
export const walksOnMap = (scene: Phaser.Scene, monster: string): boolean => picturesOf(scene, monster).art !== "none";

function picturesOf(scene: Phaser.Scene, monster: string): Pictures {
  const known = pictures.get(monster);
  if (known) return known;
  const art = loaded(scene, monster) ? walkArt(monster) : "none";
  const names: Record<Way, string> = {
    down: standing(scene, monster, "down"),
    up: standing(scene, monster, "up"),
    side: standing(scene, monster, "side"),
  };
  const frame = (way: Way): Phaser.Textures.Frame => scene.textures.getFrame(names[way]);
  // a picture that is not its own way's is its front, which mirrors
  const turns = (way: Way): boolean => way === "side" || (names[way] === monster && art !== "sheet");
  const made: Pictures = {
    monster,
    art,
    pace: PACES[monster] ?? PLAIN_PACE,
    stand: { down: frame("down"), up: frame("up"), side: frame("side") },
    mirrors: { down: turns("down"), up: turns("up"), side: true },
    steps: {},
    alert: art === "sheet" ? (sheetFrames(scene, monster, ["alert"])[0] ?? null) : null,
  };
  pictures.set(monster, made);
  return made;
}

// The sheets its steps are drawn from: the map's, and for a slime's the
// battle's, which is pressed for them.
function loaded(scene: Phaser.Scene, monster: string): boolean {
  if (!scene.textures.exists(sourceKey(fieldSheet(monster)))) return false;
  const steps = walkArt(monster) === "bent" ? MONSTER_STEPS[monster] : null;
  return !steps || !WAYS.some((way) => "press" in steps.walks[way]) || scene.textures.exists(sourceKey(monster));
}

// The texture `monster` stands in facing `way`: "<monster>-down", "-up" or
// "-side" where there is one the size of "<monster>" (the hit box, the hop's
// lift and the feet are set by it), else "<monster>".
function standing(scene: Phaser.Scene, monster: string, way: Way): string {
  const key = `${monster}-${way}`;
  const textures = scene.textures;
  if (!textures.exists(key)) return monster;
  const [a, b] = [textures.getFrame(key), textures.getFrame(monster)];
  if (a.realWidth === b.realWidth && a.realHeight === b.realHeight) return key;
  if (process.env.NODE_ENV !== "production")
    console.error(`[monsterWalk] ${key} is ${a.realWidth}x${a.realHeight}, ${monster} ${b.realWidth}x${b.realHeight}: kept ${monster}`);
  return monster;
}

// Frames of `monster`'s own map sheet, cut on the loaded texture itself: its
// cells are "<monster>"'s size, so nothing is baked.
function sheetFrames(scene: Phaser.Scene, monster: string, names: readonly string[]): Phaser.Textures.Frame[] {
  const { cell, cols, frames } = PACKED[fieldSheet(monster)];
  const [w, h] = cell;
  const texture = scene.textures.get(sourceKey(fieldSheet(monster)));
  return names.flatMap((name) => {
    const at = frames.indexOf(name);
    if (at < 0) return [];
    if (!texture.has(name)) texture.add(name, 0, (at % cols) * w, Math.floor(at / cols) * h, w, h);
    return [texture.get(name)];
  });
}

// a sheet's frame as texels
function cellOf(scene: Phaser.Scene, sheet: string, name: string): Texels | null {
  const canvas = frameOf(scene, sheet, name, null);
  const data = canvas?.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
  return canvas && data ? { data, w: canvas.width, h: canvas.height } : null;
}

// A way's four bent out of `monster`'s pictures, a row on a texture of their
// own "<monster>@walk-<way>" (1-4ms, the KING SLIME's up to 12), or none
// where a picture is missing
function bendFrames(scene: Phaser.Scene, monster: string, way: Way): Phaser.Textures.Frame[] {
  const key = `${monster}@walk-${way}`;
  const walk = MONSTER_STEPS[monster].walks[way];
  const { cell, foot } = PACKED[fieldSheet(monster)];
  const [w, h] = cell;
  if (!scene.textures.exists(key)) {
    const canvas = readableCanvas(w * STEPS, h);
    const ctx = canvas.getContext("2d");
    const plain = "press" in walk ? null : cellOf(scene, fieldSheet(monster), STANDS[way]);
    for (let i = 0; i < STEPS; i++) {
      let step: Texels | null = null;
      if ("press" in walk) {
        const from = cellOf(scene, monster, walk.press[i].of);
        step = from && pressed(from, PACKED[monster].foot, w, h, foot, walk.press[i]);
      } else step = plain && bent(plain, walk, walk.steps[i]);
      const image = step && ctx?.createImageData(w, h);
      if (!step || !image) return [];
      image.data.set(step.data);
      ctx?.putImageData(image, i * w, 0);
    }
    scene.textures.addCanvas(key, canvas);
  }
  const texture = scene.textures.get(key);
  return stepNames(way, STEPS).map((name, i) => {
    if (!texture.has(name)) texture.add(name, 0, i * w, 0, w, h);
    return texture.get(name);
  });
}

// the game frame a row was last bent in: one a frame, so a pack setting out
// at once does not hold it up (the rest stand a frame longer)
let bentAt = -1;

function stepsOf(scene: Phaser.Scene, of: Pictures, way: Way): readonly Phaser.Textures.Frame[] {
  const known = of.steps[way];
  if (known) return known;
  const { monster, art } = of;
  if (art === "bent") {
    const frame = scene.game.loop.frame;
    if (frame === bentAt) return [];
    bentAt = frame;
  }
  let steps: readonly Phaser.Textures.Frame[] = [];
  if (art === "sheet") steps = sheetFrames(scene, monster, stepNames(way, stepsDrawn(PACKED[fieldSheet(monster)].frames)));
  else if (art === "bent") steps = bendFrames(scene, monster, way);
  of.steps[way] = steps;
  return steps;
}

// every one of a monster's frames is the size of "<monster>", so the display
// origin (and a hop's lift in it) stays put
function wear(s: Phaser.GameObjects.Sprite, frame: Phaser.Textures.Frame): void {
  if (s.frame !== frame) s.setFrame(frame, true, false);
}

/** Turns `s` to the way it goes, (x, y) a unit vector; (0, 0) leaves it as it is. stepOn draws it. */
export function faceByHeading(s: Phaser.GameObjects.Sprite, look: MapLook, x: number, y: number): void {
  if (x === 0 && y === 0) return;
  look.way = wayOf(x, y, look.way);
  if (!look.of.mirrors[look.way]) s.setFlipX(false);
  else if (Math.abs(x) > FLIP_X) s.setFlipX(x > 0);
}

/** A frame of `s` going (`px` of ground in `ms`) or stood where it is: its step, or its stand. */
export function stepOn(s: Phaser.GameObjects.Sprite, look: MapLook, going: boolean, px: number, ms: number): void {
  const { of } = look;
  const way = look.way ?? "down";
  const timed = "ms" in of.pace;
  const steps = (going || timed) && !(look.calm && (timed || "bounces" in of.pace)) ? stepsOf(s.scene, of, way) : [];
  if (steps.length === 0) {
    if (!timed) look.phase = 0;
    wear(s, of.stand[way]);
    return;
  }
  wear(s, steps[stepAt(look.phase, steps.length)]);
  look.phase = nextPhase(look.phase, of.pace, px, ms);
}

/**
 * `s` as it has just seen the hero, `x` the sideways part of where it looks:
 * false, and nothing done, where its sheet draws no such picture.
 */
export function startled(s: Phaser.GameObjects.Sprite, look: MapLook, x: number): boolean {
  const { alert } = look.of;
  if (!alert) return false;
  wear(s, alert);
  // drawn as its side is, to the left
  if (Math.abs(x) > FLIP_X) s.setFlipX(x > 0);
  return true;
}
