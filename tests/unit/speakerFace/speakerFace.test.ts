import { describe, expect, test } from "bun:test";
import packed from "../../../src/assets/faces/faces.json";
import { TALK_TAIL_MS } from "../../../src/npcMotion";
import { BLINK_ALL_MS, FACE, faceOf, facePlace, Lids, sunk, Voice } from "../../../src/ui/speakerFace";
import { VILLAGERS } from "../../../src/ui/Villagers";

const PICTURES = packed as Record<string, { at: number[]; on?: number[] }>;
const KEYBOARD = { right: 1084, top: 524, bottom: 680, border: 8 };
const TOUCH = { right: 1248, top: 488, bottom: 680, border: 8 };

describe("the sheet", () => {
  test("whoever is packed has every part, each inside the picture it is laid over", () => {
    const whole = Object.keys(PICTURES).filter((key) => /-(face|idle)$/.test(key));
    expect(whole.length).toBeGreaterThan(8);
    for (const key of whole) {
      const who = key.replace(/-(face|idle)$/, "");
      const [, , w, h] = PICTURES[key].at;
      for (const part of ["half", "shut", "open", "small"]) {
        const { at, on } = PICTURES[`${who}-${part}`];
        const [x, y] = on ?? [-1, -1];
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + at[2]).toBeLessThanOrEqual(w);
        expect(y + at[3]).toBeLessThanOrEqual(h);
      }
    }
  });

  test("a keeper has a picture for each of his breath's and his hand's", () => {
    for (const who of ["blacksmith", "shop"]) {
      for (const pose of ["idle", "fall", "idle2", "rise", "raise", "up", "out"]) expect(PICTURES).toHaveProperty(`${who}-stand-${pose}`);
    }
  });

  test("the names a talk is opened with find their face; a board, a stone and no name have none", () => {
    for (const name of ["ELDER", "GUARD", "HUNTER", "ARENA", "PEDDLER", ...VILLAGERS.map((v) => v.name)]) {
      expect(faceOf(name)).toBe(name.toLowerCase());
    }
    for (const name of ["", "BOUNTY BOARD", "SHRINE", "SEAL", "NEST", "RELIC", "CHEST", "ABYSS"]) expect(faceOf(name)).toBeNull();
  });
});

describe("where a face goes", () => {
  test("beside a box the screen has room by, their feet on a line", () => {
    const { x, y } = facePlace(KEYBOARD);
    expect(x - 8).toBeGreaterThanOrEqual(KEYBOARD.right + 8 + 8);
    expect(x + FACE + 8).toBeLessThanOrEqual(1280);
    expect(y + FACE).toBe(KEYBOARD.bottom);
  });

  test("on top of one that has none, clear of the MENU column", () => {
    const { x, y } = facePlace(TOUCH);
    expect(x + FACE + 8).toBeLessThan(1196);
    expect(y + FACE + 8).toBeLessThan(TOUCH.top - 8);
  });

  test("up over a hero it would hide, and only then", () => {
    const usual = facePlace(TOUCH);
    expect(facePlace(TOUCH, { x: 640, y: 360 })).toEqual(usual);
    expect(facePlace(TOUCH, { x: 1100, y: 200 })).toEqual(usual);
    const over = facePlace(TOUCH, { x: 1120, y: 360 });
    expect(over.x).toBe(usual.x);
    expect(over.y + FACE + 8).toBeLessThan(360 - 44);
    expect(over.y).toBeGreaterThan(88);
  });
});

describe("a head", () => {
  test("its mouth goes while a page types and is shut a beat after", () => {
    const voice = new Voice();
    const said: string[] = [];
    for (let t = 0; t < 2000; t += 16) said.push(voice.at(t, true) ?? "");
    expect(new Set(said).has("talk")).toBe(true);
    expect(new Set(said).has("talkSmall")).toBe(true);
    let last = 2000;
    while (voice.at(last, false) !== null) last += 16;
    expect(last - 2000).toBeLessThanOrEqual(TALK_TAIL_MS + 16);
  });

  test("a mouth never shows a picture for a frame alone", () => {
    const voice = new Voice();
    let [was, since] = ["", 0];
    for (let t = 0; t < 6000; t += 1000 / 60) {
      // two pages, and a third a beat after
      const word = voice.at(t, t < 1433 || (t > 1500 && t < 3100) || t > 3900) ?? "";
      if (word !== was) {
        if (was !== "") expect(t - since).toBeGreaterThan(30);
        [was, since] = [word, t];
      }
    }
  });

  test("a blink goes half, shut, half; one that is due waits until it may", () => {
    const lids = new Lids();
    lids.wake(0);
    let t = 0;
    for (; t < 5000; t += 10) expect(lids.at(t, false)).toBeNull();
    const seen: string[] = [];
    for (let into = 0; into < BLINK_ALL_MS + 100; into += 10) {
      const lid = lids.at(t + into) ?? "";
      if (seen.at(-1) !== lid) seen.push(lid);
    }
    expect(seen).toEqual(["half", "shut", "half", ""]);
  });

  test("a breath goes a px at a time", () => {
    for (let t = 0; t < 7000; t += 10) expect(Math.abs(sunk(t + 10) - sunk(t))).toBeLessThanOrEqual(1);
    expect(Math.max(...Array.from({ length: 400 }, (_, i) => sunk(i * 10)))).toBe(2);
  });
});
