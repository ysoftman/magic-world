import { describe, expect, test } from "bun:test";
import packed from "../../../src/assets/sheets/sheets.json";
import {
  BLINK_CLEAR_MS,
  BLINK_GAP_MAX_MS,
  BLINK_GAP_MIN_MS,
  BLINK_MS,
  BLINK_ON,
  BREATH_MAX_MS,
  BREATH_MIN_MS,
  blinkAt,
  breathFrame,
  breathOf,
  NPC_FEET,
  NPC_FRAMES,
  type NpcId,
  type NpcLook,
  nextBlinkGap,
  npcFrameAt,
  npcIdOf,
  npcLook,
  npcSheet,
  PEDDLER_BREATH,
  sheetLook,
} from "../../../src/npcSheets";

// the town's seven, in the town's order (their breaths' places), then the field's PEDDLER
const TOWN: NpcId[] = ["elder", "shop", "guard", "hunter", "gambler", "arena", "blacksmith"];
const IDS: NpcId[] = [...TOWN, "peddler"];
const LABELS = ["ELDER", "SHOP", "GUARD", "HUNTER", "GAMBLER", "ARENA", "BLACKSMITH", "PEDDLER"];
const PACKED = packed as Record<string, { cell: number[]; foot: number; frames: string[] }>;

// where the feet line of a look's texture lands under the sprite's y
const feetUnder = (look: NpcLook, cell: readonly number[], foot: number): number => cell[1] - foot - look.originY * cell[1];

describe("a keeper's look", () => {
  test("a texture each of its four frames", () => {
    const look = sheetLook("elder", ["idle", "idle2", "blink", "talk"], [56, 64], 4);
    expect(look?.frames).toEqual({
      idle: "elderNpc-idle",
      idle2: "elderNpc-idle2",
      blink: "elderNpc-blink",
      talk: "elderNpc-talk",
    });
  });

  test("none where one of the four lacks", () => {
    for (const gone of NPC_FRAMES) {
      expect(
        sheetLook(
          "guard",
          NPC_FRAMES.filter((frame) => frame !== gone),
          [56, 64],
          4,
        ),
      ).toBeNull();
    }
    expect(sheetLook("guard", ["idle", "idle2", "charge", "attack"], [56, 64], 4)).toBeNull();
  });

  test("its feet on the grids' line whatever its cell", () => {
    for (const [cell, foot] of [
      [[56, 64], 4],
      [[48, 72], 8],
      [[60, 80], 12],
      [[40, 100], 22],
    ] as const) {
      const look = sheetLook("shop", NPC_FRAMES, cell, foot);
      expect(look && feetUnder(look, cell, foot)).toBeCloseTo(NPC_FEET, 9);
    }
  });

  test("a keeper whose sheet did not bake keeps its grid", () => {
    for (const id of IDS) expect(npcLook(id)).toBeNull();
  });

  test("a tag's label names its keeper", () => {
    expect(LABELS.map(npcIdOf)).toEqual(IDS);
    expect(npcIdOf("FARMER")).toBeNull();
    expect(npcIdOf("")).toBeNull();
  });
});

describe("its breath", () => {
  test("in for the first half, out for the second", () => {
    expect(breathFrame(0, 4000, 0)).toBe("idle");
    expect(breathFrame(1999, 4000, 0)).toBe("idle");
    expect(breathFrame(2000, 4000, 0)).toBe("idle2");
    expect(breathFrame(3999, 4000, 0)).toBe("idle2");
    expect(breathFrame(4000, 4000, 0)).toBe("idle");
    // its start moved on by the phase
    expect(breathFrame(0, 4000, 2500)).toBe("idle2");
    expect(breathFrame(1600, 4000, 2500)).toBe("idle");
  });

  test("each keeper its own length and start, none breathing as another", () => {
    const breaths = TOWN.map((_, i) => breathOf(i));
    for (const { periodMs, phaseMs } of breaths) {
      expect(periodMs).toBeGreaterThanOrEqual(BREATH_MIN_MS);
      expect(periodMs).toBeLessThanOrEqual(BREATH_MAX_MS);
      expect(phaseMs).toBeGreaterThanOrEqual(0);
      expect(phaseMs).toBeLessThan(periodMs);
    }
    // the seven lengths at least 40ms apart, so no two keep in step
    const lengths = breaths.map((b) => b.periodMs).sort((a, b) => a - b);
    for (let i = 1; i < lengths.length; i++) expect(lengths[i] - lengths[i - 1]).toBeGreaterThanOrEqual(40);
    // and in the town's first minute the seven never all in one half (drifting,
    // they will be one day, for a moment)
    for (let t = 0; t < 60000; t += 50) {
      const out = breaths.filter(({ periodMs, phaseMs }) => breathFrame(t, periodMs, phaseMs) === "idle2").length;
      expect(out).toBeGreaterThan(0);
      expect(out).toBeLessThan(breaths.length);
    }
  });

  test("the same each time the town is built", () => {
    expect(TOWN.map((_, i) => breathOf(i))).toEqual(TOWN.map((_, i) => breathOf(i)));
  });

  test("the PEDDLER's after the seven's, a length none of theirs", () => {
    expect(PEDDLER_BREATH).toBe(TOWN.length);
    const { periodMs, phaseMs } = breathOf(PEDDLER_BREATH);
    expect(periodMs).toBeGreaterThanOrEqual(BREATH_MIN_MS);
    expect(periodMs).toBeLessThanOrEqual(BREATH_MAX_MS);
    expect(phaseMs).toBeGreaterThanOrEqual(0);
    expect(phaseMs).toBeLessThan(periodMs);
    for (const [i] of TOWN.entries()) expect(Math.abs(breathOf(i).periodMs - periodMs)).toBeGreaterThanOrEqual(40);
  });
});

describe("what a keeper shows", () => {
  const at = (o: Partial<Parameters<typeof npcFrameAt>[0]>) =>
    npcFrameAt({ time: 1000, periodMs: 4000, phaseMs: 0, blinkOn: "idle2", blinkUntil: 0, talkUntil: 0, still: false, ...o });

  test("its breath, a blink over it, its talk over both", () => {
    expect(at({ time: 1000 })).toBe("idle");
    expect(at({ time: 3000 })).toBe("idle2");
    expect(at({ time: 3000, blinkUntil: 3000 + BLINK_MS })).toBe("blink");
    expect(at({ time: 3000, blinkUntil: 3000 + BLINK_MS, talkUntil: 3200 })).toBe("talk");
    expect(at({ time: 3200, talkUntil: 3200 })).toBe("idle2");
  });

  test("a blink only in the breath it was drawn on", () => {
    expect(at({ time: 1000, blinkUntil: 1000 + BLINK_MS })).toBe("idle");
    expect(at({ time: 1000, blinkOn: "idle", blinkUntil: 1000 + BLINK_MS })).toBe("blink");
    expect(at({ time: 3000, blinkOn: "idle", blinkUntil: 3000 + BLINK_MS })).toBe("idle2");
    // a blink run past its half's end is cut there
    expect(at({ time: 3990, blinkUntil: 4050 })).toBe("blink");
    expect(at({ time: 4010, blinkUntil: 4050 })).toBe("idle");
    // either breath
    expect(at({ time: 1000, blinkOn: null, blinkUntil: 1000 + BLINK_MS })).toBe("blink");
    expect(at({ time: 3000, blinkOn: null, blinkUntil: 3000 + BLINK_MS })).toBe("blink");
  });

  test("still under reduced motion but for its talk", () => {
    expect(at({ time: 3000, still: true })).toBe("idle");
    expect(at({ time: 3000, blinkUntil: 3100, still: true })).toBe("idle");
    expect(at({ time: 3000, talkUntil: 3100, still: true })).toBe("talk");
  });

  test("its blinks 2.5-6s apart", () => {
    expect(nextBlinkGap(0)).toBe(BLINK_GAP_MIN_MS);
    expect(nextBlinkGap(1)).toBe(BLINK_GAP_MAX_MS);
    expect(nextBlinkGap(0.5)).toBe((BLINK_GAP_MIN_MS + BLINK_GAP_MAX_MS) / 2);
    // a blink shut for less than the shortest gap, so two never run together
    expect(BLINK_MS).toBeLessThan(BLINK_GAP_MIN_MS);
  });
});

describe("where a blink falls", () => {
  // a 4s breath from 0: in for 0..2000, out for 2000..4000; a blink may start
  // 100..1750 into a half, so it ends 100 before the turn
  const last = 2000 - BLINK_CLEAR_MS - BLINK_MS;

  test("when due, if it falls clear of its breath's turns", () => {
    expect(blinkAt(500, 4000, 0, "idle", 0.5)).toBe(500);
    expect(blinkAt(BLINK_CLEAR_MS, 4000, 0, "idle", 0.5)).toBe(BLINK_CLEAR_MS);
    expect(blinkAt(last, 4000, 0, "idle", 0.5)).toBe(last);
    expect(blinkAt(2500, 4000, 0, "idle2", 0.5)).toBe(2500);
  });

  test("else that far along where it may in the next half of its own", () => {
    expect(blinkAt(2500, 4000, 0, "idle", 0)).toBe(4000 + BLINK_CLEAR_MS);
    expect(blinkAt(2500, 4000, 0, "idle", 1)).toBe(4000 + last);
    expect(blinkAt(500, 4000, 0, "idle2", 0)).toBe(2000 + BLINK_CLEAR_MS);
    // too near its own half's end: the next one; too near its start: on in it
    expect(blinkAt(last + 1, 4000, 0, "idle", 0)).toBe(4000 + BLINK_CLEAR_MS);
    expect(blinkAt(2050, 4000, 0, "idle2", 0)).toBe(2000 + BLINK_CLEAR_MS);
    expect(blinkAt(2050, 4000, 0, "idle2", 1)).toBe(2000 + last);
  });

  test("in either half, clear of its turns, where its breath is either", () => {
    expect(blinkAt(500, 4000, 0, null, 0.5)).toBe(500);
    expect(blinkAt(2500, 4000, 0, null, 0.5)).toBe(2500);
    expect(blinkAt(last + 1, 4000, 0, null, 0)).toBe(2000 + BLINK_CLEAR_MS);
    expect(blinkAt(2050, 4000, 0, null, 0)).toBe(2000 + BLINK_CLEAR_MS);
    expect(blinkAt(3990, 4000, 0, null, 1)).toBe(4000 + last);
  });

  test("never sooner than due, never near a turn of the breath", () => {
    for (const i of [...TOWN.keys(), PEDDLER_BREATH]) {
      const { periodMs, phaseMs } = breathOf(i);
      for (const on of ["idle", "idle2", null] as const) {
        for (let due = 0; due < 20000; due += 37) {
          for (const roll of [0, 0.3, 0.999]) {
            const at = blinkAt(due, periodMs, phaseMs, on, roll);
            expect(at).toBeGreaterThanOrEqual(due);
            expect(at - due).toBeLessThan(on ? periodMs : periodMs / 2);
            // one breath from a beat before it to a beat after, its own where it has one
            const breath = breathFrame(at, periodMs, phaseMs);
            if (on) expect(breath).toBe(on);
            expect(breathFrame(at - BLINK_CLEAR_MS, periodMs, phaseMs)).toBe(breath);
            expect(breathFrame(at + BLINK_MS + BLINK_CLEAR_MS - 1, periodMs, phaseMs)).toBe(breath);
          }
        }
      }
    }
  });
});

describe("the breath a keeper blinks in", () => {
  test("the BLACKSMITH's and the PEDDLER's breath out alone, the rest either", () => {
    expect(BLINK_ON).toEqual({
      elder: null,
      shop: null,
      guard: null,
      hunter: null,
      gambler: null,
      arena: null,
      blacksmith: "idle2",
      peddler: "idle2",
    });
    expect(sheetLook("blacksmith", NPC_FRAMES, [56, 64], 4)?.blinkOn).toBe("idle2");
    expect(sheetLook("peddler", NPC_FRAMES, [48, 72], 8)?.blinkOn).toBe("idle2");
    expect(sheetLook("elder", NPC_FRAMES, [56, 64], 4)?.blinkOn).toBeNull();
  });
});

describe("the packed sheets", () => {
  const sheets = IDS.map(npcSheet).filter((sheet) => sheet in PACKED);

  test("every packed one has its four frames, its feet on the grids' line", () => {
    expect(sheets).toContain("elderNpc");
    expect(sheets).toContain("peddlerNpc");
    for (const sheet of sheets) {
      const { cell, foot, frames } = PACKED[sheet];
      const id = IDS[IDS.map(npcSheet).indexOf(sheet)];
      const look = sheetLook(id, frames, cell, foot);
      expect(look).not.toBeNull();
      if (look) expect(feetUnder(look, cell, foot)).toBeCloseTo(NPC_FEET, 9);
    }
  });
});
