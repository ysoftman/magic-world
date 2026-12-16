import type Phaser from "phaser";
import arenaNpcUrl from "./assets/sheets/arenaNpc.png";
import blacksmithNpcUrl from "./assets/sheets/blacksmithNpc.png";
import elderNpcUrl from "./assets/sheets/elderNpc.png";
import gamblerNpcUrl from "./assets/sheets/gamblerNpc.png";
import guardNpcUrl from "./assets/sheets/guardNpc.png";
import hunterNpcUrl from "./assets/sheets/hunterNpc.png";
import packed from "./assets/sheets/sheets.json";
import shopNpcUrl from "./assets/sheets/shopNpc.png";
import { texelsOf } from "./pixelart";
import { frameOf, put, sourceKey } from "./sheets";

// The town's fixed keepers (TownScene addNpc), from the sheets they were
// handed over on: "<id>Npc", a row of four, `idle` (a stand), `idle2` (its
// breath out), `blink` and `talk` (the mouth open, the free hand raised). A
// frame a texture, "<id>Npc-<frame>", as the packer cut it
// (scripts/pack-sheets.py): nothing is redrawn on a grid or cut to a palette.
// A keeper with no sheet, or one whose sheet did not load or lacks a frame,
// keeps its grid (art/npcs.ts npc-<id>), still: all of its sheet or none.
//
// - Its feet stand where the grids' did, NPC_FEET under the sprite's middle
//   (its shadow there, addGroundShadow's yOffset): the sprite's origin is set
//   off the packed cell's feet line (sheets.json `foot`), and a keeper's four
//   frames share one cell, so one origin.
// - It lives as it stands (NpcLife): it breathes, idle and idle2 by turns,
//   blinks now and then, in the half of its breath its blink was drawn on
//   (blinkPose), and wears `talk` while the talk that names it on its plate
//   types a page. The OS's reduced-motion setting keeps it still
//   but for that talk, as the battle's fighters keep still (BattleScene
//   idleBob).

/** A keeper of the town with a place of its own (its tag's label, lower case). */
export type NpcId = "elder" | "shop" | "guard" | "hunter" | "gambler" | "arena" | "blacksmith";
/** A keeper's frames, in the sheet's order. */
export const NPC_FRAMES = ["idle", "idle2", "blink", "talk"] as const;
export type NpcFrame = (typeof NPC_FRAMES)[number];

/** The half of a breath, in (idle) or out (idle2). */
export type BreathPose = "idle" | "idle2";

/** The px under a keeper's middle its feet stand on, and its shadow (the grids' bottom row, 29 of 32 cells). */
export const NPC_FEET = 28;

// every keeper's sheet (the PEDDLER, ui/Peddler.ts, has none and is no keeper of the town)
const URLS: Readonly<Record<NpcId, string>> = {
  elder: elderNpcUrl,
  shop: shopNpcUrl,
  guard: guardNpcUrl,
  hunter: hunterNpcUrl,
  gambler: gamblerNpcUrl,
  arena: arenaNpcUrl,
  blacksmith: blacksmithNpcUrl,
};
const PACKED = packed as Readonly<Record<string, { cell: number[]; foot: number; frames: string[] }>>;
const IDS = Object.keys(URLS) as NpcId[];

/** The keeper a tag's label names ("ELDER"), or null for none. */
export const npcIdOf = (label: string): NpcId | null => IDS.find((id) => id === label.toLowerCase()) ?? null;
/** The packed sheet of a keeper. */
export const npcSheet = (id: NpcId): string => `${id}Npc`;
/** The texture of a keeper's frame. */
export const npcTexture = (id: NpcId, frame: NpcFrame): string => `${npcSheet(id)}-${frame}`;

/** A keeper's packed frames: a texture a frame, and the sprite's origin down its texture. */
export interface NpcCut {
  frames: Readonly<Record<NpcFrame, string>>;
  originY: number;
}

/** How a keeper is drawn from its sheet: its cut, and the half of its breath it blinks in (blinkPose). */
export interface NpcLook extends NpcCut {
  blinkOn: BreathPose;
}

/**
 * A keeper's look from the names of its packed frames, or null where one of
 * the four lacks. Its origin from its cell's height and the rows under its
 * feet line.
 */
export function sheetLook(id: NpcId, frames: readonly string[], cell: readonly number[], foot: number): NpcCut | null {
  if (!NPC_FRAMES.every((frame) => frames.includes(frame))) return null;
  const height = cell[1];
  return {
    frames: Object.fromEntries(NPC_FRAMES.map((frame) => [frame, npcTexture(id, frame)])) as Record<NpcFrame, string>,
    // the feet line (`foot` rows over the cell's bottom) NPC_FEET under the sprite's y
    originY: (height - foot - NPC_FEET) / height,
  };
}

// A blink is drawn on one of the two breaths, and shows in that half alone:
// between the other one and it the head would jump. The BLACKSMITH's breath
// out (idle2) and blink crouch, his face 1.4 texels under its idle's at the
// blink (1.0 under the best match of its top half, 0.25 off idle2's), so a
// blink in his idle half dropped his head and raised it in 150ms. The one
// it was drawn on is the one it differs least from: its texels apart over
// BLINK_DIFF in a channel, as packed (idle / idle2, the head's best shift
// against each): ELDER 138 / 121 (both 0.0), SHOP 96 / 199, GUARD 126 / 283
// (both 0.1), HUNTER 647 / 248 (0.4 / 0.0), GAMBLER 384 / 231, ARENA
// 321 / 221 (both 0.0), BLACKSMITH 922 / 530 (1.0 / 0.25). So SHOP and
// GUARD blink in, the rest out. Read off the frames as they bake, so a sheet
// packed again picks its own.
const BLINK_DIFF = 24;

/** The breath a blink frame was drawn on: the one of `idle`, `idle2` (RGBA, one size) with fewer texels apart from `blink`, idle on a tie. */
export function blinkPose(idle: ArrayLike<number>, idle2: ArrayLike<number>, blink: ArrayLike<number>): BreathPose {
  const apart = (pose: ArrayLike<number>): number => {
    let n = 0;
    for (let i = 0; i < blink.length; i += 4) {
      for (let c = 0; c < 4; c++) {
        if (Math.abs(pose[i + c] - blink[i + c]) > BLINK_DIFF) {
          n++;
          break;
        }
      }
    }
    return n;
  };
  return apart(idle2) < apart(idle) ? "idle2" : "idle";
}

// the keepers whose sheet baked (bakeNpcSheets)
const baked = new Map<NpcId, NpcLook>();

/** Queue the keepers' sheets on a scene's loader (BootScene preload). */
export function preloadNpcSheets(scene: Phaser.Scene): void {
  for (const [id, url] of Object.entries(URLS)) scene.load.image(sourceKey(npcSheet(id as NpcId)), url);
}

/** A texture of each of a keeper's four frames, for each keeper whose sheet loaded with them all (BootScene, after the grids). */
export function bakeNpcSheets(scene: Phaser.Scene): void {
  for (const id of IDS) {
    const sheet = npcSheet(id);
    const meta = PACKED[sheet];
    const cut = meta && sheetLook(id, meta.frames, meta.cell, meta.foot);
    if (!cut) continue;
    // not one put unless every one is there
    const canvases = NPC_FRAMES.map((frame) => frameOf(scene, sheet, frame, null));
    if (canvases.some((canvas) => !canvas)) continue;
    const [idle, idle2, blink] = canvases.slice(0, 3).map((canvas) => canvas && texelsOf(canvas, 0, 0, canvas.width, canvas.height));
    NPC_FRAMES.forEach((frame, i) => {
      const canvas = canvases[i];
      if (canvas) put(scene, cut.frames[frame], canvas);
    });
    baked.set(id, { ...cut, blinkOn: idle && idle2 && blink ? blinkPose(idle, idle2, blink) : "idle" });
  }
}

/** How `id` is drawn from its sheet, or null where it keeps its grid. */
export const npcLook = (id: NpcId): NpcLook | null => baked.get(id) ?? null;

// A breath, in (idle) and out (idle2) by halves, a keeper's own between
// BREATH_MIN_MS and BREATH_MAX_MS: 4s on average, 15 a minute, a resting
// adult's 12-20, slower than the battle's fighters (2.8s for the hero, 3.4s
// and over for a foe: BattleScene idleBob), as a keeper waits and does not
// fight. Each its own length and its own start (golden-ratio steps by its
// place in the town's list), so the seven never rise as one, and drift.
export const BREATH_MIN_MS = 3600;
export const BREATH_MAX_MS = 4400;
const GOLDEN = 0.6180339887;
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
 * breath `on` (its own, blinkPose) BLINK_CLEAR_MS clear of both its turns,
 * else `roll` (0..1) along where it would in the next such half (not at its
 * first point each time: the blinks put off would all come with the turn).
 */
export function blinkAt(due: number, periodMs: number, phaseMs: number, on: BreathPose, roll: number): number {
  const half = periodMs / 2;
  // how far into a half of `on` the breath is at `due`, and where in a half a blink may start
  const into = (((due + phaseMs - (on === "idle" ? 0 : half)) % periodMs) + periodMs) % periodMs;
  const [first, last] = [BLINK_CLEAR_MS, half - BLINK_CLEAR_MS - BLINK_MS];
  if (into >= first && into <= last) return due;
  const start = due - into + (into < first ? 0 : periodMs);
  return start + first + roll * (last - first);
}

/** What a keeper's state shows at `time`: `talk` while it speaks, else a blink in its own breath (`blinkOn`), else its breath; still (no breath, no blink) under reduced motion. */
export function npcFrameAt(o: {
  time: number;
  periodMs: number;
  phaseMs: number;
  blinkOn: BreathPose;
  blinkUntil: number;
  talkUntil: number;
  still: boolean;
}): NpcFrame {
  if (o.time < o.talkUntil) return "talk";
  if (o.still) return "idle";
  const breath = breathFrame(o.time, o.periodMs, o.phaseMs);
  // a frame late past its half's end, it is cut short rather than shown on the other breath
  return o.time < o.blinkUntil && breath === o.blinkOn ? "blink" : breath;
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
  shown: NpcFrame;
}

const reducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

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
      shown: "idle",
    };
    this.keepers.push(keeper);
    this.show(keeper, this.frameOf(keeper, now, reducedMotion()));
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
    if (k.shown === frame && k.sprite.texture.key === k.look.frames[frame]) return;
    k.shown = frame;
    // the texture alone: the flip it was turned to the hero with stays
    k.sprite.setTexture(k.look.frames[frame]);
  }
}
