import type Phaser from "phaser";
import arenaNpcUrl from "./assets/sheets/arenaNpc.png";
import arenaWalkUrl from "./assets/sheets/arenaWalk.png";
import blacksmithNpcUrl from "./assets/sheets/blacksmithNpc.png";
import blacksmithWalkUrl from "./assets/sheets/blacksmithWalk.png";
import elderNpcUrl from "./assets/sheets/elderNpc.png";
import elderWalkUrl from "./assets/sheets/elderWalk.png";
import gamblerNpcUrl from "./assets/sheets/gamblerNpc.png";
import gamblerWalkUrl from "./assets/sheets/gamblerWalk.png";
import guardNpcUrl from "./assets/sheets/guardNpc.png";
import guardWalkUrl from "./assets/sheets/guardWalk.png";
import hunterNpcUrl from "./assets/sheets/hunterNpc.png";
import hunterWalkUrl from "./assets/sheets/hunterWalk.png";
import peddlerNpcUrl from "./assets/sheets/peddlerNpc.png";
import peddlerWalkUrl from "./assets/sheets/peddlerWalk.png";
import packed from "./assets/sheets/sheets.json";
import shopNpcUrl from "./assets/sheets/shopNpc.png";
import shopWalkUrl from "./assets/sheets/shopWalk.png";
import {
  actFrame,
  actMs,
  blinkFrame,
  breathHold,
  LID_MS,
  type MotionFrame,
  type MotionRows,
  motionRows,
  NO_ROWS,
  nextActGap,
  rowFrames,
  TALK_TAIL_MS,
  talkFrame,
  talkOn,
} from "./npcMotion";
import { frameOf, put, sourceKey } from "./sheets";
import { bakeWalkSheet, framesMs, STROLL_SPEED, type VillagerWay, type WayFrames } from "./villagerSheets";

// The town's fixed keepers (TownScene addNpc), and the PEDDLER who stands in
// a field (ui/Peddler.ts), from the sheets put together for them: "<id>Npc",
// a stand that breathes and blinks, a talk and an act of its own (npcMotion.ts),
// and "<id>Walk", its walks. A frame a texture, "<id>Npc-<frame>", as the
// packer cut it (scripts/pack-sheets.py): nothing is redrawn on a grid or cut
// to a palette. A keeper whose sheet did not load, or lacks one of NPC_FRAMES,
// keeps its grid (art/npcs.ts npc-<id>), still: all of its sheet or none.
//
// - Its feet stand where the grids' did, NPC_FEET under the sprite's middle
//   (its shadow there, addGroundShadow's yOffset): the sprite's origin is set
//   off the packed cell's feet line (sheets.json `foot`), one for a stand's
//   frames and one for a walk's, as each sheet has one cell.
// - It lives as it stands (NpcLife): it breathes, blinks now and then, moves
//   its mouth under a raised hand while the talk that names it on its plate
//   types a page, and has its act now and then, each by the row of the sheet it
//   has whole. The OS's reduced-motion setting keeps it still but for one
//   picture of that talk, as the battle's fighters keep still (BattleScene
//   idleBob).
// - Now and then it takes a few steps from its place and back (npcWalk.ts),
//   in the pictures of its walk sheet (npcWalk). One whose walk sheet did not
//   load, or that is on its grid, stays where it is.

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
// and its walks, the villagers' layout (villagerSheets.ts sheetWalk): down, up
// and to the left, a stand and six steps each
const WALK_URLS: Readonly<Record<NpcId, string>> = {
  elder: elderWalkUrl,
  shop: shopWalkUrl,
  guard: guardWalkUrl,
  hunter: hunterWalkUrl,
  gambler: gamblerWalkUrl,
  arena: arenaWalkUrl,
  blacksmith: blacksmithWalkUrl,
  peddler: peddlerWalkUrl,
};
const PACKED = packed as Readonly<Record<string, { cell: number[]; foot: number; frames: string[] }>>;
const IDS = Object.keys(URLS) as NpcId[];

/** The keeper a tag's label names ("ELDER"), or null for none. */
export const npcIdOf = (label: string): NpcId | null => IDS.find((id) => id === label.toLowerCase()) ?? null;
/** The packed sheet of a keeper. */
export const npcSheet = (id: NpcId): string => `${id}Npc`;
/** The texture of a keeper's frame. */
export const npcTexture = (id: NpcId, frame: NpcFrame | MotionFrame): string => `${npcSheet(id)}-${frame}`;

/** How a keeper is drawn from its sheet: a texture a frame, the rows it has whole (npcMotion.ts), and the sprite's origin down its texture. */
export interface NpcLook {
  id: NpcId;
  frames: Readonly<Record<NpcFrame, string> & Partial<Record<MotionFrame, string>>>;
  rows: MotionRows;
  originY: number;
}

/**
 * A keeper's look from the names of its packed frames, or null where one of
 * the four lacks. Its origin from its cell's height and the rows under its
 * feet line.
 */
export function sheetLook(id: NpcId, frames: readonly string[], cell: readonly number[], foot: number): NpcLook | null {
  if (!NPC_FRAMES.every((frame) => frames.includes(frame))) return null;
  const height = cell[1];
  const rows = motionRows(frames);
  return {
    id,
    frames: Object.fromEntries([...NPC_FRAMES, ...rowFrames(rows)].map((frame) => [frame, npcTexture(id, frame)])) as NpcLook["frames"],
    rows,
    // the feet line (`foot` rows over the cell's bottom) NPC_FEET under the sprite's y
    originY: (height - foot - NPC_FEET) / height,
  };
}

/** How a keeper walks: its pictures each way it can go, how long each shows, how fast it goes, and the sprite's origin down them. */
export interface NpcWalk {
  ways: Readonly<Partial<Record<VillagerWay, WayFrames>>>;
  frameMs: number;
  /** px a second */
  speed: number;
  originY: number;
}

/** The packed walk sheet of a keeper. */
export const npcWalkSheet = (id: NpcId): string => `${id}Walk`;
// the keepers whose sheet baked (bakeNpcSheets), and the walks they have
const baked = new Map<NpcId, NpcLook>();
const walks = new Map<NpcId, NpcWalk>();

/** Queue the keepers' sheets on a scene's loader (BootScene preload). */
export function preloadNpcSheets(scene: Phaser.Scene): void {
  for (const [id, url] of Object.entries(URLS)) scene.load.image(sourceKey(npcSheet(id as NpcId)), url);
  for (const [id, url] of Object.entries(WALK_URLS)) scene.load.image(sourceKey(npcWalkSheet(id as NpcId)), url);
}

// How long a picture of a walk shows, in 60Hz frames: 8 for each of them. Three
// pictures are a step, in which the body goes on 19.2px at STROLL_SPEED and a
// side's planted foot goes back under it, down on its heel to off its toe, in
// the two steps on a map:
//   ELDER      20.5 20.0     GAMBLER    20.0 20.0
//   SHOP       20.0 19.5     ARENA      19.5 17.5
//   GUARD      19   22       BLACKSMITH 19.0 21.0
//   HUNTER     17   19       PEDDLER    20.5 20.0
// (the GUARD's and the HUNTER's read by eye, his spear and his bow standing on
// the feet's row). At 7 frames the body goes 16.8 and at 9 21.6, further from
// all but the HUNTER's first and the GUARD's second.
const WALK_FRAME_MS = framesMs(8);

/** A texture of each of a keeper's frames, and of its walk's, for each keeper whose sheet loaded with them all (BootScene, after the grids). */
export function bakeNpcSheets(scene: Phaser.Scene): void {
  for (const id of IDS) {
    const sheet = npcSheet(id);
    const meta = PACKED[sheet];
    const look = meta && sheetLook(id, meta.frames, meta.cell, meta.foot);
    if (!look) continue;
    // not one put unless every one is there
    const frames = Object.entries(look.frames).map(([frame, key]) => [key, frameOf(scene, sheet, frame, null)] as const);
    if (frames.some(([, canvas]) => !canvas)) continue;
    for (const [key, canvas] of frames) if (canvas) put(scene, key, canvas);
    baked.set(id, look);
    const walk = bakeWalkSheet(scene, npcWalkSheet(id), WALK_FRAME_MS);
    if (walk) walks.set(id, { ...walk, speed: STROLL_SPEED });
  }
}

/** How `id` is drawn from its sheet, or null where it keeps its grid. */
export const npcLook = (id: NpcId): NpcLook | null => baked.get(id) ?? null;
/** How `id` walks, or null where it stays where it is: on its grid, or its walk sheet not there. */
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
export function breathFrame(time: number, periodMs: number, phaseMs: number): BreathPose;
/** The same, each half ending on its way to the other (fall, rise) where its sheet draws that. */
export function breathFrame(time: number, periodMs: number, phaseMs: number, rows: MotionRows): BreathPose | "fall" | "rise";
export function breathFrame(time: number, periodMs: number, phaseMs: number, rows = NO_ROWS): BreathPose | "fall" | "rise" {
  const half = periodMs / 2;
  const at = (((time + phaseMs) % periodMs) + periodMs) % periodMs;
  const held = at % half < breathHold(half, rows);
  if (at < half) return held ? "idle" : "fall";
  return held ? "idle2" : "rise";
}
/** The phase of a breath that starts, breathed in, at `time`. */
export const breathFrom = (time: number, periodMs: number): number => (periodMs - (time % periodMs)) % periodMs;
/** A blink's length from its first lid to its last: its eyes shut, and the lids' way there and back where a sheet draws it. */
export const blinkLength = (rows: MotionRows): number => (rows.breath ? BLINK_MS + 2 * LID_MS : BLINK_MS);

/** The time to a keeper's next blink, from a roll in 0..1. */
export const nextBlinkGap = (roll: number): number => BLINK_GAP_MIN_MS + (BLINK_GAP_MAX_MS - BLINK_GAP_MIN_MS) * roll;

/**
 * When a blink due at `due` starts: then, if it falls in a half of the breath
 * BLINK_CLEAR_MS clear of both its turns, else `roll` (0..1) along where it
 * would in the next half (not at its first point each time: the blinks put off
 * would all come with the turn). Where the sheet draws the breath's ways
 * between, a half is the part its body is still for.
 */
export function blinkAt(due: number, periodMs: number, phaseMs: number, roll: number, rows = NO_ROWS): number {
  const half = periodMs / 2;
  // how far into its half the breath is at `due`, and where in a half a blink may start
  const into = (((due + phaseMs) % half) + half) % half;
  const [first, last] = [BLINK_CLEAR_MS, breathHold(half, rows) - BLINK_CLEAR_MS - blinkLength(rows)];
  if (into >= first && into <= last) return due;
  const start = due - into + (into < first ? 0 : half);
  return start + first + roll * (last - first);
}

/**
 * What a keeper's state shows at `time`: `talk` while it speaks, else its act,
 * else a blink, else its breath; still (no breath, no blink, no act, the mouth
 * as `talk` has it) under reduced motion. With the rows of a full sheet, each in its pictures:
 * the talk from `talkFrom`, the act of `act.id` from `act.from`.
 */
export function npcFrameAt(o: {
  time: number;
  periodMs: number;
  phaseMs: number;
  blinkUntil: number;
  talkUntil: number;
  still: boolean;
  rows?: MotionRows;
  talkFrom?: number;
  act?: { id: NpcId; from: number } | null;
}): NpcFrame | MotionFrame {
  const { time, rows = NO_ROWS } = o;
  const blinking = time < o.blinkUntil;
  if (time < o.talkUntil) {
    if (!rows.talk || o.still) return "talk";
    const from = o.talkFrom ?? time;
    return talkFrame(time - from, o.talkUntil - time, [o.blinkUntil - BLINK_MS - from, o.blinkUntil - from]);
  }
  if (o.still) return "idle";
  const act = rows.act && o.act ? actFrame(o.act.id, time - o.act.from) : null;
  if (act) return act;
  const breath = breathFrame(time, o.periodMs, o.phaseMs, rows);
  // a frame late past its half's end, it is cut short rather than shown on the other breath
  if (!blinking || breath === "fall" || breath === "rise") return breath;
  return rows.breath ? blinkFrame(time - (o.blinkUntil - blinkLength(rows)), BLINK_MS, breath) : "blink";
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
  talkFrom: number;
  talkUntil: number;
  // whether its page was typing a frame ago
  typing: boolean;
  // when its own act is next due, and when the one it is in began (null in none)
  nextAct: number;
  actFrom: number | null;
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
      nextBlink: blinkAt(now + nextBlinkGap(Math.random()), periodMs, phaseMs, Math.random(), look.rows),
      blinkUntil: 0,
      talkFrom: 0,
      talkUntil: 0,
      typing: false,
      nextAct: now + nextActGap(Math.random()),
      actFrom: null,
      step: null,
    };
    this.keepers.push(keeper);
    this.show(keeper, this.frameOf(keeper, now, reducedMotion()));
  }

  /** Puts `sprite` in a picture of its walk (npcWalk.ts), to stay in till the next, or with null back in its breath. */
  walk(sprite: Phaser.GameObjects.Sprite, step: { texture: string; originY: number } | null): void {
    const keeper = this.keepers.find((k) => k.sprite === sprite);
    if (!keeper || (!step && !keeper.step)) return;
    const now = this.scene.time.now;
    keeper.step = step?.texture ?? null;
    if (!step) this.breatheIn(keeper, now);
    sprite.setOrigin(0.5, step?.originY ?? keeper.look.originY);
    this.show(keeper, this.frameOf(keeper, now, reducedMotion()));
  }

  /** Whether `sprite` is in its own act, not to be walked off out of it (npcWalk.ts). */
  acting(sprite: Phaser.GameObjects.Sprite): boolean {
    return this.keepers.some((k) => k.sprite === sprite && k.actFrom !== null);
  }

  /** Whether `sprite` stands breathed in, its eyes open: what its steps are set out from (npcWalk.ts). */
  rested(sprite: Phaser.GameObjects.Sprite): boolean {
    return this.keepers.some((k) => k.sprite === sprite && this.rests(k, this.scene.time.now));
  }

  // A beat into its breath in and in no blink: the picture its walk's and its
  // act's first go on from. Off the breath out the head rose 1.5px in one.
  private rests(k: Keeper, time: number): boolean {
    if (time < k.blinkUntil) return false;
    return [time - BLINK_CLEAR_MS, time].every((t) => breathFrame(t, k.periodMs, k.phaseMs, k.look.rows) === "idle");
  }

  // Its breath started over from in, as its walk, its talk and its act leave
  // it: each ends by the stand's first picture, and on the breath out the
  // body dropped there in one.
  private breatheIn(k: Keeper, time: number): void {
    k.phaseMs = breathFrom(time, k.periodMs);
    k.blinkUntil = 0;
    k.nextBlink = blinkAt(Math.max(k.nextBlink, time), k.periodMs, k.phaseMs, Math.random(), k.look.rows);
  }

  private update(time: number): void {
    if (this.keepers.length === 0) return;
    const still = reducedMotion();
    const { name, typing } = this.speaking();
    for (const k of this.keepers) {
      const { rows, id } = k.look;
      const types = typing && name === k.label;
      if (types) {
        if (time >= k.talkUntil) k.talkFrom = time;
        else if (!k.typing) k.talkFrom = time - talkOn(time - k.talkFrom, k.talkUntil - time);
        k.talkUntil = time + (rows.talk ? TALK_TAIL_MS : TALK_HOLD_MS);
      }
      k.typing = types;
      const talks = time < k.talkUntil;
      if (!talks && k.talkFrom > 0) {
        k.talkFrom = 0;
        this.breatheIn(k, time);
      }
      this.act(k, time, talks || still, actMs(id));
      if (time >= k.nextBlink) {
        // none while it talks, but where the sheet drew one there: the blink's
        // hand is down and its mouth shut. To its end as placed, a frame late
        // or not, so it stays clear of the turn
        if (!talks || rows.talk) k.blinkUntil = k.nextBlink + blinkLength(rows);
        k.nextBlink = blinkAt(time + nextBlinkGap(Math.random()), k.periodMs, k.phaseMs, Math.random(), rows);
      }
      this.show(k, this.frameOf(k, time, still));
    }
  }

  // Its act begun where one is due and it rests; never in a talk or on its feet
  // (`held`, `step`), where the act due waits for it to stand again. Over, or
  // cut by a talk, the next one's time is drawn.
  private act(k: Keeper, time: number, held: boolean, ms: number): void {
    if (!k.look.rows.act) return;
    if (k.actFrom !== null) {
      if (!held && !k.step && time < k.actFrom + ms) return;
      k.actFrom = null;
      k.nextAct = time + nextActGap(Math.random());
      if (!held) this.breatheIn(k, time);
      return;
    }
    if (!held && !k.step && time >= k.nextAct && this.rests(k, time)) k.actFrom = time;
  }

  private frameOf(k: Keeper, time: number, still: boolean): NpcFrame | MotionFrame {
    const { periodMs, phaseMs, blinkUntil, talkFrom, talkUntil } = k;
    const { id, rows } = k.look;
    const act = k.actFrom === null ? null : { id, from: k.actFrom };
    return npcFrameAt({ time, periodMs, phaseMs, blinkUntil, talkFrom, talkUntil, still, rows, act });
  }

  private show(k: Keeper, frame: NpcFrame | MotionFrame): void {
    const key = k.step ?? k.look.frames[frame] ?? k.look.frames.idle;
    // the texture alone: the flip it was turned to the hero with stays
    if (k.sprite.texture.key !== key) k.sprite.setTexture(key);
  }
}
