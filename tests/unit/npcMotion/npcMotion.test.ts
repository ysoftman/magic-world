import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { EventEmitter } from "node:events";
import {
  ACT_GAP_MAX_MS,
  ACT_GAP_MIN_MS,
  ACT_ROW,
  actFrame,
  actMs,
  BREATH_ROW,
  blinkFrame,
  breathHold,
  HAND_MS,
  LID_MS,
  MOUTH_MS,
  motionRows,
  NO_ROWS,
  nextActGap,
  rowFrames,
  TALK_ROW,
  TALK_TAIL_MS,
  talkFrame,
  talkOn,
} from "../../../src/npcMotion";
import {
  BLINK_CLEAR_MS,
  BLINK_GAP_MIN_MS,
  BLINK_MS,
  blinkAt,
  blinkLength,
  breathFrame,
  breathFrom,
  breathOf,
  NPC_FRAMES,
  type NpcId,
  NpcLife,
  npcFrameAt,
  sheetLook,
} from "../../../src/npcSheets";

const IDS: NpcId[] = ["elder", "shop", "guard", "hunter", "gambler", "arena", "blacksmith", "peddler"];
const SIDES = ["side", "side2", "sideBlink", "sideTalk", "sideShut", "back", "back2"];
// the 28 names a full sheet is asked for (docs/sprite-prompts/cards/npcs.js FRAMES)
const FULL = [...BREATH_ROW, ...TALK_ROW, ...ACT_ROW, ...SIDES];
const ALL = { breath: true, talk: true, act: true };

describe("the rows of a sheet", () => {
  test("a full one has all three, the first sheets' four none", () => {
    expect(motionRows(FULL)).toEqual(ALL);
    expect(motionRows(NPC_FRAMES)).toEqual(NO_ROWS);
  });

  test("a row that lacks a frame is not had, the others are", () => {
    expect(motionRows(FULL.filter((f) => f !== "rise"))).toEqual({ ...ALL, breath: false });
    expect(motionRows(FULL.filter((f) => f !== "talk2Shut"))).toEqual({ ...ALL, talk: false });
    expect(motionRows(FULL.filter((f) => f !== "act6"))).toEqual({ ...ALL, act: false });
  });

  test("a look has a texture of each frame its rows play, and of no other", () => {
    const four = sheetLook("elder", NPC_FRAMES, [56, 64], 4);
    expect(Object.keys(four?.frames ?? {}).sort()).toEqual([...NPC_FRAMES].sort());
    const full = sheetLook("elder", FULL, [56, 64], 4);
    expect(Object.keys(full?.frames ?? {}).sort()).toEqual([...rowFrames(ALL)].sort());
    expect(full?.frames.talkShut).toBe("elderNpc-talkShut");
  });
});

describe("a breath in four pictures", () => {
  test("in, going out, out, coming in, and round", () => {
    const seen: string[] = [];
    for (let t = 0; t < 8000; t += 10) {
      const frame = breathFrame(t, 4000, 0, ALL);
      if (seen[seen.length - 1] !== frame) seen.push(frame);
    }
    expect(seen).toEqual(["idle", "fall", "idle2", "rise", "idle", "fall", "idle2", "rise"]);
  });

  test("the same two halves as the first sheets' breath", () => {
    for (let t = 0; t < 4000; t += 10) {
      const half = breathFrame(t, 4000, 0);
      expect(["idle", "fall"].includes(breathFrame(t, 4000, 0, ALL))).toBe(half === "idle");
    }
    expect(breathHold(2000, NO_ROWS)).toBe(2000);
  });

  test("starts breathed in where it is started over", () => {
    for (const t of [0, 1, 1234, 98765]) {
      expect((t + breathFrom(t, 3700)) % 3700).toBe(0);
      expect(breathFrame(t, 3700, breathFrom(t, 3700), ALL)).toBe("idle");
    }
  });
});

describe("a blink through its lids", () => {
  test("half down, shut, half down on the breath in; shut alone on the breath out", () => {
    const length = blinkLength(ALL);
    expect(length).toBe(BLINK_MS + 2 * LID_MS);
    expect([0, LID_MS, length - LID_MS - 1, length - LID_MS].map((t) => blinkFrame(t, BLINK_MS, "idle"))).toEqual([
      "blinkHalf",
      "blink",
      "blink",
      "blinkHalf",
    ]);
    expect([0, LID_MS, length - LID_MS - 1, length - LID_MS].map((t) => blinkFrame(t, BLINK_MS, "idle2"))).toEqual([
      "idle2",
      "blink2",
      "blink2",
      "idle2",
    ]);
  });

  test("always whole while the body is still, never on its way", () => {
    for (let i = 0; i < 8; i++) {
      const { periodMs, phaseMs } = breathOf(i);
      for (let due = 0; due < 12000; due += 41) {
        const at = blinkAt(due, periodMs, phaseMs, 0.7, ALL);
        expect(at).toBeGreaterThanOrEqual(due);
        const pose = breathFrame(at, periodMs, phaseMs, ALL);
        expect(["idle", "idle2"]).toContain(pose);
        expect(breathFrame(at - BLINK_CLEAR_MS, periodMs, phaseMs, ALL)).toBe(pose);
        expect(breathFrame(at + blinkLength(ALL) + BLINK_CLEAR_MS - 1, periodMs, phaseMs, ALL)).toBe(pose);
      }
    }
  });
});

describe("a talk", () => {
  // the pictures of a page that types for `ms`, a 60Hz frame at a time
  const page = (ms: number, blink: [number, number] | null = null): string[] => {
    const seen: string[] = [];
    const end = ms + TALK_TAIL_MS;
    for (let t = 0; t < end; t += 16) seen.push(talkFrame(t, t < ms ? TALK_TAIL_MS : end - t, blink));
    return seen;
  };
  const changes = (seen: string[]): string[] => seen.filter((f, i) => f !== seen[i - 1]);

  test("the hand up first and down last, the mouth shut before it goes down", () => {
    for (const ms of [200, 900, 1700, 3000]) {
      const seen = changes(page(ms));
      expect(seen[0]).toBe("talkUp");
      expect(seen[seen.length - 1]).toBe("talkUp");
      expect(["talkShut", "talk2Shut"]).toContain(seen[seen.length - 2]);
      expect(seen.slice(1, -1)).not.toContain("talkUp");
    }
  });

  test("the mouth opens and shuts while it types, three times a second or more", () => {
    const seen = page(4000).slice(Math.ceil(HAND_MS / 16), Math.floor(4000 / 16));
    const shut = changes(seen).filter((f) => f === "talkShut" || f === "talk2Shut").length;
    expect(shut / 4).toBeGreaterThan(3);
    // a whole number of 60Hz frames a picture
    expect(Number.isInteger((MOUTH_MS * 60) / 1000)).toBe(true);
  });

  test("the hand changes over with the mouth shut, and stays as it was after the last letter", () => {
    const hand = (f: string): number => (f.startsWith("talk2") ? 2 : 1);
    const seen = page(6000).filter((f) => f !== "talkUp");
    expect(new Set(seen.map(hand)).size).toBe(2);
    for (let i = 1; i < seen.length; i++) if (hand(seen[i]) !== hand(seen[i - 1])) expect(seen[i - 1]).toMatch(/Shut$/);
    // typed out at every point of the words, no change of hand in the tail
    for (let ms = 150; ms < 3000; ms += 50) {
      const tail = Array.from({ length: 12 }, (_, i) => talkFrame(ms + i * 20, TALK_TAIL_MS - i * 20 - 1, null));
      expect(new Set(tail.map(hand)).size).toBe(1);
      expect(tail[11]).toMatch(/Shut$/);
    }
  });

  test("a blink under the first gesture alone", () => {
    expect(new Set(page(5000, [0, 6000]))).toEqual(new Set(["talkUp", "talkBlink", "talkShut", "talk2", "talk2Shut"]));
  });

  test("no picture of the mouth cut short, wherever a page ends, its next begins or a blink falls", () => {
    // every picture `seen` has, but the first and the last, for how many 16ms frames
    const least = (seen: string[]): number => {
      const runs: number[] = [];
      seen.forEach((f, i) => {
        if (f === seen[i - 1]) runs[runs.length - 1]++;
        else runs.push(1);
      });
      return Math.min(...runs.slice(1, -1));
    };
    for (let ms = 130; ms < 2600; ms += 30) {
      for (const from of [ms - 90, ms - 40, ms + 60]) expect(least(page(ms, [from, from + BLINK_MS]))).toBeGreaterThanOrEqual(6);
      // the next page `gap` after the last letter, on the same hand
      for (const gap of [16, 64, 112, 200, 240, 300, 360]) {
        const seen = page(ms).slice(0, Math.ceil((ms + gap) / 16));
        const on = talkOn(ms + gap, TALK_TAIL_MS - gap);
        for (let t = 0; t < 600; t += 16) seen.push(talkFrame(on + t, TALK_TAIL_MS, null));
        expect(least(seen)).toBeGreaterThanOrEqual(6);
      }
    }
  });
});

describe("an act", () => {
  test("every keeper's plays all seven columns, the first first and the last last, in 1.5 to 2.6s", () => {
    for (const id of IDS) {
      const seen: string[] = [];
      for (let t = 0; t < actMs(id); t += 5) {
        const frame = actFrame(id, t);
        if (frame && seen[seen.length - 1] !== frame) seen.push(frame);
      }
      expect(new Set(seen)).toEqual(new Set(ACT_ROW));
      expect([seen[0], seen[seen.length - 1]]).toEqual(["act0", "act6"]);
      expect(actMs(id)).toBeGreaterThanOrEqual(1300);
      expect(actMs(id)).toBeLessThanOrEqual(2600);
      expect(actFrame(id, actMs(id))).toBeNull();
    }
  });

  test("seldom", () => {
    expect(nextActGap(0)).toBe(ACT_GAP_MIN_MS);
    expect(nextActGap(1)).toBe(ACT_GAP_MAX_MS);
  });
});

describe("what a keeper on a full sheet shows", () => {
  const at = (o: Partial<Parameters<typeof npcFrameAt>[0]>) =>
    npcFrameAt({ time: 1000, periodMs: 4000, phaseMs: 0, blinkUntil: 0, talkUntil: 0, still: false, rows: ALL, ...o });

  test("its talk over its act, that over its blink and its breath", () => {
    expect(at({ time: 1900 })).toBe("fall");
    expect(at({ blinkUntil: 1000 + blinkLength(ALL) - LID_MS })).toBe("blink");
    expect(at({ act: { id: "elder", from: 990 }, blinkUntil: 1100 })).toBe("act0");
    expect(at({ act: { id: "elder", from: 990 }, talkFrom: 700, talkUntil: 1000 + TALK_TAIL_MS })).toBe("talkSmall");
    // an act run out is the breath again
    expect(at({ act: { id: "elder", from: 1000 - actMs("elder") } })).toBe("idle");
  });

  test("still under reduced motion: the stand, and one picture of the talk", () => {
    expect(at({ time: 1900, still: true })).toBe("idle");
    expect(at({ act: { id: "elder", from: 990 }, still: true })).toBe("idle");
    expect(at({ talkFrom: 0, talkUntil: 1300, still: true })).toBe("talk");
  });
});

describe("a keeper's life", () => {
  let now: number;
  // the scene's own clock, which moves only while the scene runs: not yet in its create()
  let clock: number;
  let shown: string[];
  let events: EventEmitter;
  let speaking: { name: string; typing: boolean };
  let dice: ReturnType<typeof spyOn>;
  let still: boolean;
  const had = Object.getOwnPropertyDescriptor(globalThis, "window");
  type Sprite = Phaser.GameObjects.Sprite;

  // a keeper on `frames`, every die at its middle; run() steps the scene's update and notes each change of picture
  const start = (frames: readonly string[]): { life: NpcLife; sprite: Sprite } => {
    const time = {
      get now() {
        return clock;
      },
    };
    const loop = {
      get time() {
        return now;
      },
    };
    const life = new NpcLife({ events, time, game: { loop } } as unknown as Phaser.Scene, () => speaking);
    const texture = { key: "" };
    const sprite = {
      texture,
      setOrigin: () => sprite,
      setTexture: (key: string) => {
        texture.key = key;
        shown.push(key.replace("shopNpc-", ""));
      },
    } as unknown as Sprite;
    const look = sheetLook("shop", frames, [44, 64], 4);
    if (!look) throw new Error("no look");
    life.add(sprite, "SHOP", look, 1);
    return { life, sprite };
  };
  const run = (ms: number): void => {
    for (const end = now + ms; now < end; ) {
      now += 16;
      clock = now;
      events.emit("update", now, 16);
    }
  };

  beforeEach(() => {
    dice = spyOn(Math, "random").mockReturnValue(0.5);
    events = new EventEmitter();
    [now, clock, shown, speaking, still] = [1000, 1000, [], { name: "", typing: false }, false];
    Object.defineProperty(globalThis, "window", { configurable: true, value: { matchMedia: () => ({ matches: still }) } });
  });
  afterEach(() => {
    dice.mockRestore();
    if (had) Object.defineProperty(globalThis, "window", had);
    else Reflect.deleteProperty(globalThis, "window");
  });

  test("on four frames it shows those four alone, for a minute and a talk", () => {
    start(NPC_FRAMES);
    run(60000);
    speaking = { name: "SHOP", typing: true };
    run(1000);
    speaking = { name: "", typing: false };
    run(5000);
    expect(new Set(shown)).toEqual(new Set(NPC_FRAMES));
  });

  test("on a full sheet it breathes, blinks and has its act, back to the breath in after it", () => {
    start(FULL);
    run(60000);
    const first = shown.indexOf("act0");
    expect(shown[first - 1]).toBe("idle");
    const last = shown.indexOf("act6", first);
    expect(shown.slice(first, last + 2)).toEqual(["act0", "act1", "act2", "act3", "act2", "act3", "act4", "act5", "act6", "idle"]);
    for (const frame of BREATH_ROW) expect(shown).toContain(frame);
    // twice a minute or so
    expect(shown.filter((f) => f === "act0").length).toBe(2);
    // the breath in order wherever the act or a blink is not
    const next: Record<string, string[]> = { fall: ["idle2"], rise: ["idle"] };
    shown.forEach((f, i) => {
      if (next[f] && shown[i + 1]) expect(next[f]).toContain(shown[i + 1]);
    });
  });

  test("in a scene made long after the last look at its clock, no act or blink is due at once", () => {
    now += 60000;
    start(FULL);
    run(BLINK_GAP_MIN_MS - 100);
    const blinks = (): boolean => shown.some((f) => f.startsWith("blink"));
    expect(blinks()).toBe(false);
    run(ACT_GAP_MIN_MS - BLINK_GAP_MIN_MS);
    expect(blinks()).toBe(true);
    expect(shown).not.toContain("act0");
  });

  test("a talk cuts its act, and ends in the breath in", () => {
    const { life, sprite } = start(FULL);
    while (!life.acting(sprite)) run(16);
    run(300);
    speaking = { name: "SHOP", typing: true };
    run(32);
    expect(life.acting(sprite)).toBe(false);
    expect(shown[shown.length - 1]).toBe("talkUp");
    const cut = shown.length;
    run(2000);
    speaking = { name: "SHOP", typing: false };
    run(TALK_TAIL_MS + 32);
    expect(shown.slice(-2)).toEqual(["talkUp", "idle"]);
    // the act cut is not taken up again: its next is as far off as any
    run(ACT_GAP_MIN_MS - 3000);
    expect(shown.slice(cut)).not.toContain("act0");
  });

  test("rested on the breath in alone, out of its blinks and its act", () => {
    const { life, sprite } = start(FULL);
    const pictures = new Set<string>();
    for (let t = 0; t < 60000; t += 16) {
      run(16);
      if (life.rested(sprite) && !life.acting(sprite)) pictures.add(shown[shown.length - 1]);
    }
    expect([...pictures]).toEqual(["idle"]);
  });

  test("walked, it has no act, and stands again in the breath in", () => {
    const { life, sprite } = start(FULL);
    life.walk(sprite, { texture: "shopWalk-left1", originY: 0.5 });
    run(60000);
    expect(shown.filter((f) => f !== "shopWalk-left1")).toEqual([shown[0]]);
    life.walk(sprite, null);
    expect(shown[shown.length - 1]).toBe("idle");
  });

  test("still under reduced motion", () => {
    still = true;
    start(FULL);
    run(60000);
    expect(new Set(shown)).toEqual(new Set(["idle"]));
  });
});
