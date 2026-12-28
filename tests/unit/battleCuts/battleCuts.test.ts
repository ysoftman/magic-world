import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import cutNames from "../../../src/assets/cuts/cuts.json";
import packed from "../../../src/assets/sheets/sheets.json";
import { HERO_CUTS } from "../../../src/battleBends";
import { FINE_POSES, POSED_FOES } from "../../../src/foePoses";

// The cuts put together between a fighter's battle poses (scripts/battle-cuts.py),
// as sheets.ts bakeCuts takes them apart: in cells of the sheet's, so many a row,
// in the order cuts.json names them.
const ACROSS = 6;
const FOLDER = `${import.meta.dir}/../../../src/assets/cuts`;
const NAMES = cutNames as Record<string, string>;
const SHEETS = packed as Record<string, { cell: number[]; frames: string[] }>;
const BEATING = ["bat", "wasp", "silverWasp", "frostMoth", "auroraMoth", "wisp"];
const FOE_CUTS = [
  ..."idle1 idle3 ready ready2 draw coil push lunge swing follow recover settle gather uncurl flung reel steady blink".split(" "),
  ...FINE_POSES,
];
// one that beats its wings where it hangs does not crouch, and its strokes have no idle2
const HANGS = ["gather", "uncurl", "gather2", "uncurl2", "idle12", "idle23"];
// the hero's half ways, which nothing bends (BattleScene leaves out what is not there)
const HERO_FINE = "breath01 breath12 dip2 coil2 swing2 reach recoil steady2".split(" ");

// what a generator drew between two of them besides (scripts/battle_cuts/drawn.py)
const DRAWN: Readonly<Record<string, string>> = {
  troll: "drawA drawB swingA swingB",
  mossGolem: "drawA drawB pushA pushB",
  flameDrake: "dashA dashB attackA attackB",
  goblin: "lungeA lungeB followA followB",
  cursedGoblin: "lungeA lungeB followA followB",
  orc: "lungeA lungeB followA followB",
  wolf: "lungeA lungeB attackA attackB",
  yeti: "drawA drawB pushA pushB",
  iceGolem: "pushA pushB attackB",
  fireImp: "drawA drawB attackA attackB",
  gildedImp: "pushA attackA attackB",
  king: "dashA attackA attackB",
  spider: "pushA pushB recoverA recoverB",
  slime: "coilA coilB followA followB",
  goldSlime: "coilA coilB attackA attackB",
  magmaSlime: "coilA coilB attackA attackB",
  salamander: "coilA coilB followA followB",
  wisp: "pushA pushB followA followB",
  bat: "coilA coilB attackA attackB",
  frostMoth: "coilA coilB attackA attackB",
  auroraMoth: "coilA coilB attackA attackB",
  wasp: "coilA coilB followA followB",
  silverWasp: "coilA coilB followA followB",
};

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

    test(`${who}: every cut its sheet does not draw`, () => {
      const own = SHEETS[who].frames;
      const all = who === "hero" ? [...Object.keys(HERO_CUTS), ...HERO_FINE] : FOE_CUTS;
      const wanted = all.filter((n) => !own.includes(n) && !(BEATING.includes(who) && HANGS.includes(n)));
      expect(list.split(" ").sort()).toEqual([...wanted, ...(DRAWN[who]?.split(" ") ?? [])].sort());
    });
  }
});
