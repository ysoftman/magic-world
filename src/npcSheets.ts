import type Phaser from "phaser";
import arenaNpcUrl from "./assets/sheets/arenaNpc.png";
import blacksmithNpcUrl from "./assets/sheets/blacksmithNpc.png";
import elderNpcUrl from "./assets/sheets/elderNpc.png";
import gamblerNpcUrl from "./assets/sheets/gamblerNpc.png";
import guardNpcUrl from "./assets/sheets/guardNpc.png";
import hunterNpcUrl from "./assets/sheets/hunterNpc.png";
import peddlerNpcUrl from "./assets/sheets/peddlerNpc.png";
import packed from "./assets/sheets/sheets.json";
import shopNpcUrl from "./assets/sheets/shopNpc.png";
import { paintSteps, STAND_IN_FRAME_MS, STAND_IN_SPEED, STAND_INS } from "./npcSteps";
import { frameOf, put, sourceKey } from "./sheets";
import { bakeWalkSheet, STROLL_SPEED, type VillagerWay, type WayFrames } from "./villagerSheets";

// The town's fixed keepers (TownScene addNpc), and the PEDDLER who stands in
// a field (ui/Peddler.ts), from the sheets they were handed over on:
// "<id>Npc", a row of four, `idle` (a stand), `idle2` (its breath out),
// `blink` and `talk` (the mouth open, the free hand raised). A frame a
// texture, "<id>Npc-<frame>", as the packer cut it (scripts/pack-sheets.py):
// nothing is redrawn on a grid or cut to a palette. A keeper with no sheet,
// or one whose sheet did not load or lacks a frame, keeps its grid
// (art/npcs.ts npc-<id>), still: all of its sheet or none.
//
// - Its feet stand where the grids' did, NPC_FEET under the sprite's middle
//   (its shadow there, addGroundShadow's yOffset): the sprite's origin is set
//   off the packed cell's feet line (sheets.json `foot`), and a keeper's four
//   frames share one cell, so one origin.
// - It lives as it stands (NpcLife): it breathes, idle and idle2 by turns,
//   blinks now and then, in the half of its breath its blink's face stands
//   at (BLINK_ON), and wears `talk` while the talk that names it on its
//   plate types a page. The OS's reduced-motion setting keeps it still
//   but for that talk, as the battle's fighters keep still (BattleScene
//   idleBob).
// - Now and then it takes a few steps from its place and back (npcWalk.ts),
//   in the pictures of its walk (npcWalk): its walk sheet's ("<id>Walk",
//   WALK_URLS) where that has come, else a walk cut from its stand
//   (npcSteps.ts). A keeper on its grid has none and stays where it is.

/** A keeper of the town with a place of its own, or the field's PEDDLER (its tag's label, lower case). */
export type NpcId = "elder" | "shop" | "guard" | "hunter" | "gambler" | "arena" | "blacksmith" | "peddler";
/** A keeper's frames, in the sheet's order. */
export const NPC_FRAMES = ["idle", "idle2", "blink", "talk"] as const;
export type NpcFrame = (typeof NPC_FRAMES)[number];

/** The half of a breath, in (idle) or out (idle2). */
export type BreathPose = "idle" | "idle2";

/** The px under a keeper's middle its feet stand on, and its shadow (the grids' bottom row, 29 of 32 cells). */
export const NPC_FEET = 28;

// every keeper's sheet, and the PEDDLER's (ui/Peddler.ts, in a field, no keeper of the town)
const URLS: Readonly<Record<NpcId, string>> = {
  elder: elderNpcUrl,
  shop: shopNpcUrl,
  guard: guardNpcUrl,
  hunter: hunterNpcUrl,
  gambler: gamblerNpcUrl,
  arena: arenaNpcUrl,
  blacksmith: blacksmithNpcUrl,
  peddler: peddlerNpcUrl,
};
// Their walk sheets, "<id>Walk", as they come: the villagers' layout
// (villagerSheets.ts sheetWalk: down, up and a side or both, a stand and six
// steps each). A line here is all one needs once it is packed; a keeper
// without one walks to a side alone, in pictures cut from its stand
// (npcSteps.ts).
const WALK_URLS: Readonly<Partial<Record<NpcId, string>>> = {};
const PACKED = packed as Readonly<Record<string, { cell: number[]; foot: number; frames: string[] }>>;
const IDS = Object.keys(URLS) as NpcId[];

/** The keeper a tag's label names ("ELDER"), or null for none. */
export const npcIdOf = (label: string): NpcId | null => IDS.find((id) => id === label.toLowerCase()) ?? null;
/** The packed sheet of a keeper. */
export const npcSheet = (id: NpcId): string => `${id}Npc`;
/** The texture of a keeper's frame. */
export const npcTexture = (id: NpcId, frame: NpcFrame): string => `${npcSheet(id)}-${frame}`;

// The half of its breath a keeper's blink shows in, null for either. A
// blink is drawn on a breath's pose; where the two poses' faces stand apart
// and the blink's with one alone, a blink in the other half drops (or lifts)
// the head and puts it back in 150ms. Its face's height in each packed frame
// (map px, the sprite drawn 1:1): how far down the blink's top half (the head
// and face, the rows over the idle figure's middle) best lies on each pose's,
// the least squares over whole-row shifts, a parabola through the best three.
// Either pose within 0.5px is one it fits. Blink under idle / under idle2,
// then idle2 under idle:
//   ELDER       0.02 /  0.03   (idle2 -0.02)  either
//   SHOP       -0.03 / -0.03   (-0.02)        either
//   GUARD      -0.02 / -0.06   (0.03)         either
//   HUNTER      0.42 /  0.00   (0.41)         either (0.08 inside)
//   GAMBLER     0.04 /  0.00   (0.04)         either
//   ARENA       0.03 /  0.00   (0.03)         either
//   BLACKSMITH  1.03 / -0.25   (1.36)         idle2
//   PEDDLER     0.51 / -0.10   (0.61)         idle2 (0.01 outside)
// The BLACKSMITH's sheet draws the breath out and the blink crouched, the top
// row 1px under idle's in both (4 to 5), so a blink in the idle half sank the
// head 1px for 150ms. The PEDDLER's top row stays (8 in all four), but his
// breath out sinks his head half a px and his blink is drawn on it (0.10
// from it, 0.51 from idle's: 0.01 past the line, so his is the first to
// measure again if his sheet is packed again). The face's skin centroid
// reads blinks low (a shut lid is skin: the GAMBLER's 1.27 / 1.08 under,
// with the top row and head as idle's), so not that. Measured off the packed
// pngs; a keeper's sheet packed again is measured again.
export const BLINK_ON: Readonly<Record<NpcId, BreathPose | null>> = {
  elder: null,
  shop: null,
  guard: null,
  hunter: null,
  gambler: null,
  arena: null,
  blacksmith: "idle2",
  peddler: "idle2",
};

/** How a keeper is drawn from its sheet: a texture a frame, the sprite's origin down its texture, and the half of its breath it blinks in (BLINK_ON). */
export interface NpcLook {
  frames: Readonly<Record<NpcFrame, string>>;
  originY: number;
  blinkOn: BreathPose | null;
}

/**
 * A keeper's look from the names of its packed frames, or null where one of
 * the four lacks. Its origin from its cell's height and the rows under its
 * feet line.
 */
export function sheetLook(id: NpcId, frames: readonly string[], cell: readonly number[], foot: number): NpcLook | null {
  if (!NPC_FRAMES.every((frame) => frames.includes(frame))) return null;
  const height = cell[1];
  return {
    frames: Object.fromEntries(NPC_FRAMES.map((frame) => [frame, npcTexture(id, frame)])) as Record<NpcFrame, string>,
    // the feet line (`foot` rows over the cell's bottom) NPC_FEET under the sprite's y
    originY: (height - foot - NPC_FEET) / height,
    blinkOn: BLINK_ON[id],
  };
}

/** How a keeper walks: its pictures each way it can go (a stand-in's no way up or down), how long each shows, how fast it goes, and the sprite's origin down them. */
export interface NpcWalk {
  ways: Readonly<Partial<Record<VillagerWay, WayFrames>>>;
  frameMs: number;
  /** px a second */
  speed: number;
  originY: number;
}

/** The packed walk sheet of a keeper. */
export const npcWalkSheet = (id: NpcId): string => `${id}Walk`;
/** The texture of a keeper's stand-in step (npcSteps.ts). */
export const stepTexture = (id: NpcId, step: number): string => `${npcSheet(id)}-step${step}`;

/** The walk cut from a keeper's stand, `steps` pictures of it: to the left as its stand is turned, to the right mirrored, on its look's origin (the same cell). */
export function standInWalk(id: NpcId, look: NpcLook, steps: number): NpcWalk {
  const way = (flip: boolean): WayFrames => ({
    stand: look.frames.idle,
    steps: Array.from({ length: steps }, (_, i) => stepTexture(id, i)),
    flip,
  });
  return { ways: { left: way(false), right: way(true) }, frameMs: STAND_IN_FRAME_MS, speed: STAND_IN_SPEED, originY: look.originY };
}

// the keepers whose sheet baked (bakeNpcSheets), and the walks they have
const baked = new Map<NpcId, NpcLook>();
const walks = new Map<NpcId, NpcWalk>();

/** Queue the keepers' sheets on a scene's loader (BootScene preload). */
export function preloadNpcSheets(scene: Phaser.Scene): void {
  for (const [id, url] of Object.entries(URLS)) scene.load.image(sourceKey(npcSheet(id as NpcId)), url);
  for (const [id, url] of Object.entries(WALK_URLS)) scene.load.image(sourceKey(npcWalkSheet(id as NpcId)), url);
}

// The keeper's walk: its walk sheet's where that baked whole, at the
// villagers' stroll, else the pictures cut from its stand.
function bakeWalk(scene: Phaser.Scene, id: NpcId, look: NpcLook): NpcWalk | null {
  const sheet = bakeWalkSheet(scene, npcWalkSheet(id));
  if (sheet) return { ...sheet, speed: STROLL_SPEED };
  const stand = frameOf(scene, npcSheet(id), "idle", null);
  const steps = stand && paintSteps(stand, STAND_INS[id]);
  if (!steps) return null;
  steps.forEach((canvas, i) => {
    put(scene, stepTexture(id, i), canvas);
  });
  return standInWalk(id, look, steps.length);
}

/** A texture of each of a keeper's four frames, and of its walk's, for each keeper whose sheet loaded with them all (BootScene, after the grids). */
export function bakeNpcSheets(scene: Phaser.Scene): void {
  for (const id of IDS) {
    const sheet = npcSheet(id);
    const meta = PACKED[sheet];
    const look = meta && sheetLook(id, meta.frames, meta.cell, meta.foot);
    if (!look) continue;
    // not one put unless every one is there
    const frames = NPC_FRAMES.map((frame) => [look.frames[frame], frameOf(scene, sheet, frame, null)] as const);
    if (frames.some(([, canvas]) => !canvas)) continue;
    for (const [key, canvas] of frames) if (canvas) put(scene, key, canvas);
    baked.set(id, look);
    const walk = bakeWalk(scene, id, look);
    if (walk) walks.set(id, walk);
  }
}

/** How `id` is drawn from its sheet, or null where it keeps its grid. */
export const npcLook = (id: NpcId): NpcLook | null => baked.get(id) ?? null;
/** How `id` walks, or null where it keeps its grid and stays where it is. */
export const npcWalk = (id: NpcId): NpcWalk | null => walks.get(id) ?? null;

// a hero this near a keeper's own line is over or under it: the way it is
// turned stays, or it flipped back and forth under a hero walking down past it
const TURN_DEAD = 6;
/**
 * Turns `sprite` to `x`. Every keeper's sheet is drawn turned to the left
 * (`onSheet`), the grids to the right, so the one is flipped for a hero at
 * its right and the other for one at its left.
 */
export function turnTo(sprite: { x: number; setFlipX(flip: boolean): unknown }, x: number, onSheet: boolean): void {
  if (Math.abs(x - sprite.x) >= TURN_DEAD) sprite.setFlipX(x > sprite.x === onSheet);
}

// A breath, in (idle) and out (idle2) by halves, a keeper's own between
// BREATH_MIN_MS and BREATH_MAX_MS: 4s on average, 15 a minute, a resting
// adult's 12-20, slower than the battle's fighters (2.8s for the hero, 3.4s
// and over for a foe: BattleScene idleBob), as a keeper waits and does not
// fight. Each its own length and its own start (golden-ratio steps by its
// place in the town's list), so the seven never rise as one, and drift.
export const BREATH_MIN_MS = 3600;
export const BREATH_MAX_MS = 4400;
const GOLDEN = 0.6180339887;
/** The PEDDLER's place in that list (ui/Peddler.ts): after the town's seven, a breath of his own though he never stands among them. */
export const PEDDLER_BREATH = 7;
// a blink's eyes shut, 150ms (nine 60Hz frames), as people's 100-400; and the
// time between two drawn from BLINK_GAP_MIN_MS..BLINK_GAP_MAX_MS, 4.25s on
// average (14 a minute, people's 15-20 at rest; a little slower reads calm)
export const BLINK_MS = 150;
export const BLINK_GAP_MIN_MS = 2500;
export const BLINK_GAP_MAX_MS = 6000;
// a blink this far in from either turn of its breath, so its breath shows a
// beat (six 60Hz frames) before and after it and it never meets the turn: a
// blink run into the turn opened on the other breath, the head jumping with it
export const BLINK_CLEAR_MS = 100;
// `talk` held this long after its page has typed (a Z cuts the typing short,
// a short page types in 0.2s), so the hand is not raised and dropped in a
// blink, and drops a beat after the last word
export const TALK_HOLD_MS = 250;

/** A keeper's breath: its length and where in it the town's clock starts, by its place in the list. */
export function breathOf(index: number): { periodMs: number; phaseMs: number } {
  const frac = (n: number): number => n - Math.floor(n);
  const periodMs = Math.round(BREATH_MIN_MS + (BREATH_MAX_MS - BREATH_MIN_MS) * frac(index * GOLDEN));
  return { periodMs, phaseMs: Math.round(periodMs * frac(0.5 + index * GOLDEN * GOLDEN)) };
}

/** Which half of its breath a keeper is in at `time`: in (idle) for the first half, out (idle2) for the second. */
export function breathFrame(time: number, periodMs: number, phaseMs: number): BreathPose {
  const at = (((time + phaseMs) % periodMs) + periodMs) % periodMs;
  return at < periodMs / 2 ? "idle" : "idle2";
}

/** The time to a keeper's next blink, from a roll in 0..1. */
export const nextBlinkGap = (roll: number): number => BLINK_GAP_MIN_MS + (BLINK_GAP_MAX_MS - BLINK_GAP_MIN_MS) * roll;

/**
 * When a blink due at `due` starts: then, if it falls in a half of the
 * breath `on` (its own, BLINK_ON; null for either) BLINK_CLEAR_MS clear of
 * both its turns, else `roll` (0..1) along where it would in the next such
 * half (not at its first point each time: the blinks put off would all come
 * with the turn).
 */
export function blinkAt(due: number, periodMs: number, phaseMs: number, on: BreathPose | null, roll: number): number {
  const half = periodMs / 2;
  // a half of `on` comes once a breath, a half of either each half
  const cycle = on ? periodMs : half;
  // how far into such a half the breath is at `due`, and where in a half a blink may start
  const into = (((due + phaseMs - (on === "idle2" ? half : 0)) % cycle) + cycle) % cycle;
  const [first, last] = [BLINK_CLEAR_MS, half - BLINK_CLEAR_MS - BLINK_MS];
  if (into >= first && into <= last) return due;
  const start = due - into + (into < first ? 0 : cycle);
  return start + first + roll * (last - first);
}

/** What a keeper's state shows at `time`: `talk` while it speaks, else a blink in its own breath (`blinkOn`, null for either), else its breath; still (no breath, no blink) under reduced motion. */
export function npcFrameAt(o: {
  time: number;
  periodMs: number;
  phaseMs: number;
  blinkOn: BreathPose | null;
  blinkUntil: number;
  talkUntil: number;
  still: boolean;
}): NpcFrame {
  if (o.time < o.talkUntil) return "talk";
  if (o.still) return "idle";
  const breath = breathFrame(o.time, o.periodMs, o.phaseMs);
  // a frame late past its half's end, it is cut short rather than shown on the other breath
  return o.time < o.blinkUntil && (o.blinkOn === null || breath === o.blinkOn) ? "blink" : breath;
}

/** The talk open in the town: the name on its plate ("" for none) and whether its page is still typing. */
export type Speaking = () => { name: string; typing: boolean };

interface Keeper {
  sprite: Phaser.GameObjects.Sprite;
  label: string;
  look: NpcLook;
  periodMs: number;
  phaseMs: number;
  nextBlink: number;
  blinkUntil: number;
  talkUntil: number;
  // the picture of its walk it is in (NpcLife.walk), null while it stands
  step: string | null;
}

/** Whether the OS asks for less motion: a keeper stands still then, but for its talk. */
export const reducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * The keepers drawn from their sheets, kept alive on the scene's update: a
 * sprite added (add) is the one the map editor carries, so they live where
 * it sets them down. Gone with the scene.
 */
export class NpcLife {
  private keepers: Keeper[] = [];
  private readonly scene: Phaser.Scene;
  private readonly speaking: Speaking;

  constructor(scene: Phaser.Scene, speaking: Speaking) {
    this.scene = scene;
    this.speaking = speaking;
    // Phaser.Scenes.Events.UPDATE and SHUTDOWN (the type alone imported here)
    const tick = (time: number): void => this.update(time);
    scene.events.on("update", tick);
    scene.events.once("shutdown", () => {
      scene.events.off("update", tick);
      this.keepers = [];
    });
  }

  /** `sprite`, a keeper with a sheet, alive from now: `label` the name its talks have on their plate, `index` its place among the keepers. */
  add(sprite: Phaser.GameObjects.Sprite, label: string, look: NpcLook, index: number): void {
    const now = this.scene.time.now;
    const { periodMs, phaseMs } = breathOf(index);
    const keeper: Keeper = {
      sprite,
      label,
      look,
      periodMs,
      phaseMs,
      nextBlink: blinkAt(now + nextBlinkGap(Math.random()), periodMs, phaseMs, look.blinkOn, Math.random()),
      blinkUntil: 0,
      talkUntil: 0,
      step: null,
    };
    this.keepers.push(keeper);
    this.show(keeper, this.frameOf(keeper, now, reducedMotion()));
  }

  /** Puts `sprite` in a picture of its walk (npcWalk.ts), to stay in till the next, or with null back in its breath. */
  walk(sprite: Phaser.GameObjects.Sprite, step: { texture: string; originY: number } | null): void {
    const keeper = this.keepers.find((k) => k.sprite === sprite);
    if (!keeper || (!step && !keeper.step)) return;
    keeper.step = step?.texture ?? null;
    sprite.setOrigin(0.5, step?.originY ?? keeper.look.originY);
    this.show(keeper, this.frameOf(keeper, this.scene.time.now, reducedMotion()));
  }

  private update(time: number): void {
    if (this.keepers.length === 0) return;
    const still = reducedMotion();
    const { name, typing } = this.speaking();
    for (const k of this.keepers) {
      if (typing && name === k.label) k.talkUntil = time + TALK_HOLD_MS;
      if (time >= k.nextBlink) {
        // none while it talks: the blink's hand is down and its mouth shut. To
        // its end as placed, a frame late or not, so it stays clear of the turn
        if (time >= k.talkUntil) k.blinkUntil = k.nextBlink + BLINK_MS;
        k.nextBlink = blinkAt(time + nextBlinkGap(Math.random()), k.periodMs, k.phaseMs, k.look.blinkOn, Math.random());
      }
      this.show(k, this.frameOf(k, time, still));
    }
  }

  private frameOf(k: Keeper, time: number, still: boolean): NpcFrame {
    const { periodMs, phaseMs, blinkUntil, talkUntil } = k;
    return npcFrameAt({ time, periodMs, phaseMs, blinkOn: k.look.blinkOn, blinkUntil, talkUntil, still });
  }

  private show(k: Keeper, frame: NpcFrame): void {
    const key = k.step ?? k.look.frames[frame];
    // the texture alone: the flip it was turned to the hero with stays
    if (k.sprite.texture.key !== key) k.sprite.setTexture(key);
  }
}
