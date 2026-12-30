import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import cutNames from "../../../src/assets/cuts/cuts.json";
import packed from "../../../src/assets/sheets/sheets.json";
import { HERO_CUTS } from "../../../src/battleBends";
import { BETWEEN_POSES, blowCells, DRAWN_POSES, FINE_POSES, type FoePose, hasFine, MOVE_POSES, POSED_FOES } from "../../../src/foePoses";

// The cuts put together between a fighter's battle poses (scripts/battle-cuts.py),
// as sheets.ts bakeCuts takes them apart: in cells of the sheet's, so many a row,
// in the order cuts.json names them.
const ACROSS = 6;
const FOLDER = `${import.meta.dir}/../../../src/assets/cuts`;
const NAMES = cutNames as Record<string, string>;
const SHEETS = packed as Record<string, { cell: number[]; frames: string[] }>;
const BEATING = ["bat", "wasp", "silverWasp", "frostMoth", "auroraMoth", "wisp"];
// what every foe has, its sheet's or a cut: left out, it would be bent again
const FOE_CUTS = [...MOVE_POSES, ...BETWEEN_POSES];
// what the game goes on without: which of them a foe has is its own file's to
// say (scripts/battle_cuts/<key>.py)
const MAY_LACK = [...FINE_POSES, ...DRAWN_POSES];
// one that beats its wings where it hangs does not crouch, and its strokes have no idle2
const HANGS = ["gather", "uncurl", "gather2", "uncurl2", "idle12", "idle23"];
// the hero's half ways, which nothing bends (BattleScene leaves out what is not there)
const HERO_FINE = "breath01 breath12 dip2 coil2 swing2 reach recoil steady2".split(" ");

// the half ways of a breath, and of a wing's stroke
const BREATH = "idle01 idle12 idle23 idle30".split(" ");
const STROKE = "idle01 idle30".split(" ");

// a PNG's width and height, from its header
const sizeOf = (file: string): [number, number] => {
  const png = readFileSync(`${FOLDER}/${file}`);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

describe("the cuts between battle poses", () => {
  test("every posed foe and the hero has a picture of its own", () => {
    const pictures = readdirSync(FOLDER)
      .filter((f) => f.endsWith(".png"))
      .map((f) => f.slice(0, -4))
      .sort();
    expect(pictures).toEqual([...Object.keys(POSED_FOES), "hero"].sort());
    expect(Object.keys(NAMES).sort()).toEqual(pictures);
  });

  for (const [who, list] of Object.entries(NAMES)) {
    test(`${who}: whole cells of its sheet's, one a name`, () => {
      const names = list.split(" ");
      const [cw, ch] = SHEETS[who].cell;
      expect(sizeOf(`${who}.png`)).toEqual([ACROSS * cw, Math.ceil(names.length / ACROSS) * ch]);
      expect(new Set(names).size).toBe(names.length);
    });

    if (who === "hero") {
      test("hero: every cut its sheet does not draw", () => {
        const all = [...Object.keys(HERO_CUTS), ...HERO_FINE];
        expect(list.split(" ").sort()).toEqual(all.filter((n) => !SHEETS.hero.frames.includes(n)).sort());
      });
      continue;
    }

    test(`${who}: every cut its sheet does not draw, and none the game has no use for`, () => {
      const names = list.split(" ");
      const own = SHEETS[who].frames;
      const [hangs, all] = [BEATING.includes(who), [...own, ...names]];
      const wanted = FOE_CUTS.filter((n) => !(hangs && HANGS.includes(n)));
      expect(wanted.filter((n) => !all.includes(n))).toEqual([]);
      const may: string[] = [...wanted, ...MAY_LACK.filter((n) => !(hangs && HANGS.includes(n)))];
      expect(names.filter((n) => own.includes(n) || !may.includes(n))).toEqual([]);
      // some half ways, or it stands still as it waits for the stage
      expect(hasFine((p) => names.includes(p))).toBe(true);
      // a breath goes through all of its own or through none (foePoses breathOf, beatOf)
      const quarters = (hangs ? STROKE : BREATH).filter((n) => names.includes(n));
      expect([0, (hangs ? STROKE : BREATH).length]).toContain(quarters.length);
    });

    test(`${who}: a blow goes through every frame drawn for it`, () => {
      const names = list.split(" ") as FoePose[];
      const has = (p: FoePose): boolean => names.includes(p) || SHEETS[who].frames.includes(p);
      const { cue, dash, home } = blowCells(who, has);
      const beats = [cue, dash, home].flatMap((beat) => (beat ?? []).map(([, pose]) => pose));
      expect(names.filter((p) => DRAWN_POSES.includes(p) && !beats.includes(p))).toEqual([]);
    });
  }
});
