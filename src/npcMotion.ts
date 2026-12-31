import type { NpcId } from "./npcSheets";

// How a keeper moves in the frames of its sheet (scripts/npc-stand-sheets.py,
// 7x4), row by row: its breath in four pictures with a blink on either end of
// it, its mouth opened and shut under a hand held up, and an act of its own now
// and then. Rules alone, no Phaser: npcSheets.ts NpcLife plays them. A sheet
// that lacks a row's frames does without that row. The sheet's fourth row, its
// side and its back, nothing shows yet.

/** The first row, by its columns: a breath in, going out, out and coming in, then its blink: the lids half down and shut on the breath in, and shut on the breath out. */
export const BREATH_ROW = ["idle", "fall", "idle2", "rise", "blinkHalf", "blink", "blink2"] as const;
/** The second: the hand on its way up, then up with the mouth open, shut, half open, and shut with the eyes; then a second gesture, open and shut. */
export const TALK_ROW = ["talkUp", "talk", "talkShut", "talkSmall", "talkBlink", "talk2", "talk2Shut"] as const;
/** The third: its own act in seven steps. */
export const ACT_ROW = ["act0", "act1", "act2", "act3", "act4", "act5", "act6"] as const;
export type MotionFrame = (typeof BREATH_ROW)[number] | (typeof TALK_ROW)[number] | (typeof ACT_ROW)[number];

/** The rows a sheet has whole. */
export interface MotionRows {
  breath: boolean;
  talk: boolean;
  act: boolean;
}
export const NO_ROWS: MotionRows = { breath: false, talk: false, act: false };

/** The rows whole among a packed sheet's frames. */
export function motionRows(frames: readonly string[]): MotionRows {
  const whole = (row: readonly string[]): boolean => row.every((frame) => frames.includes(frame));
  return { breath: whole(BREATH_ROW), talk: whole(TALK_ROW), act: whole(ACT_ROW) };
}

/** Every frame of the rows `rows` has. */
export const rowFrames = (rows: MotionRows): MotionFrame[] => [
  ...(rows.breath ? BREATH_ROW : []),
  ...(rows.talk ? TALK_ROW : []),
  ...(rows.act ? ACT_ROW : []),
];

// The share of a half breath its body is on its way, in `fall` or `rise`: a
// third. The four are drawn 0, 2, 3 and 1 art px down, and a breath that goes
// as a sine is nearest `fall` for 61 degrees of its 180 going out, and nearest
// `rise` for as many coming in.
const TURN_SHARE = 1 / 3;
/** How long the breath stays at either end of it, of a half breath `half` long: all of it where the sheet draws no way between. */
export const breathHold = (half: number, rows: MotionRows): number => (rows.breath ? half * (1 - TURN_SHARE) : half);

/** The time the lids are half down, on their way each way (three 60Hz frames). */
export const LID_MS = 50;

/** The picture of a blink `into` ms in, `shut` the time its eyes are: on the breath in the lids half down before and after; on the breath out, which has no such picture, still open. */
export function blinkFrame(into: number, shut: number, breath: "idle" | "idle2"): MotionFrame {
  const closed = into >= LID_MS && into < LID_MS + shut;
  if (breath === "idle") return closed ? "blink" : "blinkHalf";
  return closed ? "blink2" : "idle2";
}

// The hand's way up before the first word, and down after the last.
export const HAND_MS = 120;
/** How long the hand stays up, the mouth shut, once a page has typed, before it goes down. */
export const HUSH_MS = 250;
/** From the last letter to the hand back down. */
export const TALK_TAIL_MS = HUSH_MS + HAND_MS;
// A picture of the mouth: six 60Hz frames, so an open one and a shut one are a
// syllable, five a second, as people speak.
export const MOUTH_MS = 100;
// What it says, over and over: fifteen pictures under the first gesture and
// nine under the second, each ending shut, where the hand changes over.
const FIRST: readonly MotionFrame[] = [
  "talk",
  "talkSmall",
  "talkShut",
  "talkSmall",
  "talk",
  "talkShut",
  "talk",
  "talkSmall",
  "talk",
  "talkShut",
  "talkSmall",
  "talkShut",
  "talk",
  "talkSmall",
  "talkShut",
];
const SECOND: readonly MotionFrame[] = ["talk2", "talk2Shut", "talk2", "talk2", "talk2Shut", "talk2", "talk2Shut", "talk2", "talk2Shut"];
const WORDS = [...FIRST, ...SECOND];

// the picture of the mouth `into` ms into a talk, counted from the first word
const wordAt = (into: number): number => Math.floor(Math.max(0, into - HAND_MS) / MOUTH_MS);
// and at its last letter: `left` is TALK_TAIL_MS while a page types
const lastWord = (into: number, left: number): number => wordAt(into - Math.max(0, TALK_TAIL_MS - left));

/**
 * The picture of a talk `into` ms in that ends in `left` (TALK_TAIL_MS at the
 * least while its page types): the hand up, the mouth going, then shut under
 * the hand it stopped at, and the hand down. `blink` is when its eyes shut and
 * open, in the same ms: they do where the mouth is shut, under the first
 * gesture alone, the one drawn so. The mouth keeps each picture its whole time,
 * the last letter's and a blink's too: cut anywhere, one flashed by.
 */
export function talkFrame(into: number, left: number, blink: readonly [from: number, until: number] | null): MotionFrame {
  if (into < HAND_MS || left <= HAND_MS) return "talkUp";
  const last = lastWord(into, left);
  const word = WORDS[last % WORDS.length];
  const second = SECOND.includes(word);
  if (wordAt(into) > last) return second ? "talk2Shut" : "talkShut";
  const start = HAND_MS + last * MOUTH_MS;
  return !second && blink && blink[0] <= start && start < blink[1] ? "talkBlink" : word;
}

/** How far into a talk its next page takes it up, `into` ms in and `left` of its tail: on from the next word the mouth is shut in, as it is now, or with the hand up anew where it was on its way down. */
export function talkOn(into: number, left: number): number {
  if (left <= HAND_MS) return 0;
  let word = lastWord(into, left);
  if (wordAt(into) === word) return into;
  while (!WORDS[word % WORDS.length].endsWith("Shut")) word++;
  return HAND_MS + word * MOUTH_MS + ((into - HAND_MS) % MOUTH_MS);
}

// Each one's act (row 3 of its sheet): its columns in the order they play, and
// the ms each shows. Hands on their way 110-180, what the act is for held.
const ACTS: Readonly<Record<NpcId, ReadonlyArray<readonly [column: number, ms: number]>>> = {
  // strokes his beard down and nods
  elder: [
    [0, 160],
    [1, 260],
    [2, 320],
    [3, 700],
    [4, 300],
    [5, 180],
    [6, 160],
  ],
  // waves, the wrist over and back twice
  shop: [
    [0, 120],
    [1, 220],
    [2, 150],
    [3, 150],
    [2, 150],
    [3, 150],
    [4, 300],
    [5, 130],
    [6, 120],
  ],
  // salutes, and a nod in it
  guard: [
    [0, 110],
    [1, 110],
    [2, 500],
    [3, 500],
    [4, 160],
    [5, 140],
    [6, 130],
  ],
  // tips his bow over, looks along it, and sets it upright again
  hunter: [
    [0, 160],
    [1, 160],
    [2, 180],
    [3, 800],
    [4, 500],
    [5, 160],
    [6, 150],
  ],
  // flips a coin: slowest at the top of its way, caught with a wink
  gambler: [
    [0, 140],
    [1, 320],
    [2, 90],
    [3, 170],
    [4, 90],
    [5, 600],
    [6, 150],
  ],
  // a fist up in a cheer, pulled down in a nod
  arena: [
    [0, 120],
    [1, 120],
    [2, 140],
    [3, 480],
    [4, 280],
    [5, 140],
    [6, 130],
  ],
  // lays the hammer's head in his glove, twice
  blacksmith: [
    [0, 160],
    [1, 220],
    [2, 380],
    [3, 200],
    [4, 620],
    [5, 180],
    [6, 160],
  ],
  // tips his potion over and back before his eyes
  peddler: [
    [0, 160],
    [1, 380],
    [2, 340],
    [3, 340],
    [4, 560],
    [5, 160],
    [6, 150],
  ],
};

/** How long a keeper's act takes. */
export const actMs = (id: NpcId): number => ACTS[id].reduce((sum, [, ms]) => sum + ms, 0);
/** The picture of a keeper's act `into` ms in, or null once it is over. */
export function actFrame(id: NpcId, into: number): MotionFrame | null {
  let end = 0;
  for (const [column, ms] of ACTS[id]) {
    end += ms;
    if (into < end) return ACT_ROW[column];
  }
  return null;
}

// Between one act and the next: seldom, or a town of seven never stood still.
export const ACT_GAP_MIN_MS = 14000;
export const ACT_GAP_MAX_MS = 34000;
/** The time to a keeper's next act, from a roll in 0..1. */
export const nextActGap = (roll: number): number => ACT_GAP_MIN_MS + (ACT_GAP_MAX_MS - ACT_GAP_MIN_MS) * roll;
