import { describe, expect, test } from "bun:test";
import packed from "../../../src/assets/sheets/sheets.json";
import {
  AWAY_POSES,
  atRest,
  BETWEEN_POSES,
  BREATH_AHEAD_MS,
  beatOf,
  blowCells,
  blowPoses,
  breathAt,
  breathOf,
  breathShows,
  breathWorn,
  type Cells,
  cellAt,
  cellsOf,
  DRAWN_POSES,
  FINE_POSES,
  type FoePose,
  flashCell,
  flashTakes,
  gatherCell,
  hasFine,
  MOVE_POSES,
  middleOf,
  type PetCell,
  POSED_FOES,
  type PoseState,
  petCell,
  petCells,
  poseBody,
  poseNow,
  poseSourceOf,
  posesDrawn,
  poseTexture,
  RECOVER_SHARE,
  readyCell,
  SHEET_POSES,
  type SheetCell,
  windUpCell,
  woundUp,
} from "../../../src/foePoses";

const ALL: readonly FoePose[] = ["idle2", "charge", "attack", "hurt", "rage"];
// all a species is given without a generator's
const every = (p: FoePose): boolean => !DRAWN_POSES.includes(p);
const only =
  (...poses: FoePose[]) =>
  (p: FoePose): boolean =>
    poses.includes(p);
const still: PoseState = { held: null, flash: null, charging: false, rest: null };

describe("pose keys", () => {
  test("a pose's battle texture and its body grid", () => {
    expect(poseTexture("king", "charge")).toBe("king@hd-charge");
    expect(poseBody("king", "charge")).toBe("king@body-charge");
  });

  test("the body grid read for a pose's battle texture", () => {
    for (const pose of SHEET_POSES) expect(poseSourceOf(poseTexture("king", pose))).toBe(poseBody("king", pose));
    expect(poseSourceOf("troll@hd-hurt")).toBe("troll@body-hurt");
  });

  test("any other key is no pose's", () => {
    for (const key of ["king", "king@hd", "king@body", "hero-down-0@hd", "fx-slash", "@hd-rage", ""]) expect(poseSourceOf(key)).toBeNull();
  });

  test("every posed species is listed with known poses, once each", () => {
    for (const { poses } of Object.values(POSED_FOES)) {
      expect(new Set(poses).size).toBe(poses.length);
      for (const p of poses) expect(ALL).toContain(p);
    }
  });

  test("a blow that draws back in one pose and lands in another is drawn in both", () => {
    for (const { poses, blow } of Object.values(POSED_FOES))
      if (blow === "contact" || blow === "leap") {
        expect(poses).toContain("charge");
        expect(poses).toContain("attack");
      }
  });

  test("only what enrages is drawn in its rage: a boss or a giant, no ordinary species", () => {
    for (const kind of [
      "slime",
      "goblin",
      "bat",
      "wasp",
      "wolf",
      "spider",
      "orc",
      "wisp",
      "frostMoth",
      "fireImp",
      "goldSlime",
      "yeti",
      "salamander",
    ])
      expect(POSED_FOES[kind]?.poses).not.toContain("rage");
  });
});

describe("blowPoses", () => {
  test("the KING SLIME pounces: what it wears kept to the dash, the attack pose from it", () => {
    expect(blowPoses("king")).toEqual({ cue: null, dash: "attack", contact: "attack", home: null });
  });

  test("the TROLL KING's club raised from the cue through the dash, brought down on contact", () => {
    expect(POSED_FOES.troll?.poses).toEqual(ALL);
    expect(POSED_FOES.troll?.blow).toBe("contact");
    expect(blowPoses("troll")).toEqual({ cue: "charge", dash: "charge", contact: "attack", home: null });
  });

  test("the GLACIER GOLEM's punch as the MOSS GOLEM's, its twin: its fist back through the dash, thrown on contact", () => {
    expect(POSED_FOES.iceGolem?.poses).toEqual(ALL);
    expect(POSED_FOES.iceGolem?.blow).toBe("contact");
    expect(blowPoses("iceGolem")).toEqual(blowPoses("mossGolem"));
  });

  test("the SLIME gathers itself for the draw-back alone, thrown from the dash on", () => {
    expect(POSED_FOES.slime?.blow).toBe("leap");
    expect(blowPoses("slime")).toEqual({ cue: "charge", dash: "attack", contact: "attack", home: null });
  });

  test("the GOBLIN's club as the TROLL KING's: raised through the dash, down on contact", () => {
    expect(POSED_FOES.goblin?.blow).toBe("contact");
    expect(blowPoses("goblin")).toEqual(blowPoses("troll"));
  });

  test("the CURSED GOBLIN's club as the GOBLIN's: raised through the dash, swung on contact, no rage", () => {
    expect(POSED_FOES.cursedGoblin?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.cursedGoblin?.poses).not.toContain("rage");
    expect(POSED_FOES.cursedGoblin?.blow).toBe("contact");
    expect(blowPoses("cursedGoblin")).toEqual(blowPoses("goblin"));
  });

  test("the WASP as the SLIME: drawn up for the draw-back alone, flat and jaws first from the dash on", () => {
    expect(POSED_FOES.wasp?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.wasp?.blow).toBe("leap");
    expect(blowPoses("wasp")).toEqual(blowPoses("slime"));
  });

  test("the SILVER WASP as the WASP, its twin: drawn up for the draw-back alone, its dart from the dash on, no rage", () => {
    expect(POSED_FOES.silverWasp?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.silverWasp?.poses).not.toContain("rage");
    expect(POSED_FOES.silverWasp?.blow).toBe("leap");
    expect(blowPoses("silverWasp")).toEqual(blowPoses("wasp"));
  });

  test("the WOLF as the SLIME: crouched for the draw-back alone, its leap from the dash on", () => {
    expect(POSED_FOES.wolf?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.wolf?.blow).toBe("leap");
    expect(blowPoses("wolf")).toEqual(blowPoses("slime"));
  });

  test("the BAT as the SLIME: its wings thrown up for the draw-back alone, its dive from the dash on", () => {
    expect(POSED_FOES.bat?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.bat?.blow).toBe("leap");
    expect(blowPoses("bat")).toEqual(blowPoses("slime"));
  });

  test("the SPIDER as the SLIME: its front legs raised for the draw-back alone, its pounce from the dash on", () => {
    expect(POSED_FOES.spider?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.spider?.blow).toBe("leap");
    expect(blowPoses("spider")).toEqual(blowPoses("slime"));
  });

  test("the ORC's club as the GOBLIN's: raised through the dash, down on contact", () => {
    expect(POSED_FOES.orc?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.orc?.blow).toBe("contact");
    expect(blowPoses("orc")).toEqual(blowPoses("goblin"));
  });

  test("the NIGHT WISP as the SLIME: shrunk for the draw-back alone, its tongue of flame from the dash on", () => {
    expect(POSED_FOES.wisp?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.wisp?.blow).toBe("leap");
    expect(blowPoses("wisp")).toEqual(blowPoses("slime"));
  });

  test("the FROST MOTH as the SLIME: its wings swept back for the draw-back alone, its dart from the dash on", () => {
    expect(POSED_FOES.frostMoth?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.frostMoth?.blow).toBe("leap");
    expect(blowPoses("frostMoth")).toEqual(blowPoses("slime"));
  });

  test("the AURORA MOTH as its twin the FROST MOTH, and never in a rage", () => {
    expect(POSED_FOES.auroraMoth?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.auroraMoth?.poses).not.toContain("rage");
    expect(POSED_FOES.auroraMoth?.blow).toBe("leap");
    expect(blowPoses("auroraMoth")).toEqual(blowPoses("frostMoth"));
  });

  test("the FIRE IMP as the SLIME: its arms and wings up for the draw-back alone, its swoop from the dash on", () => {
    expect(POSED_FOES.fireImp?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.fireImp?.blow).toBe("leap");
    expect(blowPoses("fireImp")).toEqual(blowPoses("slime"));
  });

  test("the GILDED IMP as its twin the FIRE IMP: its fists up for the draw-back alone, its swoop from the dash on, never its rage", () => {
    expect(POSED_FOES.gildedImp?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.gildedImp?.poses).not.toContain("rage");
    expect(POSED_FOES.gildedImp?.blow).toBe("leap");
    expect(blowPoses("gildedImp")).toEqual(blowPoses("fireImp"));
  });

  test("the GOLDEN SLIME as the SLIME: squashed for the draw-back alone, stretched from the dash on", () => {
    expect(POSED_FOES.goldSlime?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.goldSlime?.blow).toBe("leap");
    expect(blowPoses("goldSlime")).toEqual(blowPoses("slime"));
  });

  test("the MAGMA SLIME as the SLIME: squashed for the draw-back alone, a streak of flame from the dash on", () => {
    expect(POSED_FOES.magmaSlime?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.magmaSlime?.poses).not.toContain("rage");
    expect(POSED_FOES.magmaSlime?.blow).toBe("leap");
    expect(blowPoses("magmaSlime")).toEqual(blowPoses("slime"));
  });

  test("the YETI's punch as the MOSS GOLEM's: its fists up through the dash, thrown on contact", () => {
    expect(POSED_FOES.yeti?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.yeti?.blow).toBe("contact");
    expect(blowPoses("yeti")).toEqual(blowPoses("mossGolem"));
  });

  test("the SALAMANDER as the WOLF: reared for the draw-back alone, its lunge from the dash on", () => {
    expect(POSED_FOES.salamander?.poses).toEqual(["idle2", "charge", "attack", "hurt"]);
    expect(POSED_FOES.salamander?.blow).toBe("leap");
    expect(blowPoses("salamander")).toEqual(blowPoses("wolf"));
  });

  test("a key with no poses as the default (holdPose does nothing for it)", () => {
    // every species has its sheet's poses now: a key that is none, as a new one is before its sheet comes
    expect(POSED_FOES.newFoe).toBeUndefined();
    expect(blowPoses("newFoe")).toEqual(blowPoses("king"));
  });

  test("a blow drawn on its way: a frame for each beat, whatever the species' blow was", () => {
    for (const kind of ["goblin", "slime", "king"])
      expect(blowPoses(kind, every)).toEqual({ cue: "charge", dash: "lunge", contact: "attack", home: "recover" });
    expect(blowPoses("goblin", only("charge", "lunge", "attack")).home).toBeNull();
  });

  test("a 4x2 sheet's frames leave every species' blow as it was", () => {
    for (const kind of Object.keys(POSED_FOES)) expect(blowPoses(kind, only(...ALL))).toEqual(blowPoses(kind));
  });
});

// all but the cuts between two others
const coarse = (p: FoePose): boolean => every(p) && !FINE_POSES.includes(p);
// a 4x3 sheet's frames with no second sheet
const twelve = (p: FoePose): boolean => coarse(p) && !BETWEEN_POSES.includes(p);
const KINDS = Object.keys(POSED_FOES);
const names = (cells: Cells | null): FoePose[] => (cells ?? []).map(([, pose]) => pose);

describe("cells of a beat", () => {
  const three: Cells = [
    [0.4, "draw"],
    [0.75, "charge"],
    [1, "coil"],
  ];

  test("each till its share is gone, the last from its end on", () => {
    expect([0, 0.39, 0.4, 0.74, 0.75, 1, 1.7].map((p) => cellAt(three, p))).toEqual([
      "draw",
      "draw",
      "charge",
      "charge",
      "coil",
      "coil",
      "coil",
    ]);
  });

  test("a missing one's time is the next one's, the last one's the one before", () => {
    expect(cellsOf(three, only("charge", "coil"))).toEqual([
      [0.75, "charge"],
      [1, "coil"],
    ]);
    expect(cellsOf(three, only("draw", "charge"))).toEqual([
      [0.4, "draw"],
      [1, "charge"],
    ]);
    expect(cellsOf(three, only("charge"))).toEqual([[1, "charge"]]);
    expect(cellsOf(three, only())).toBe(three);
  });
});

describe("blowCells", () => {
  test("without a second sheet: a pose a beat, as blowPoses has them", () => {
    for (const has of [only(...ALL), twelve])
      for (const kind of Object.keys(POSED_FOES)) {
        const [poses, cells] = [blowPoses(kind, has), blowCells(kind, has)];
        expect(cells.cue).toEqual(poses.cue && [[1, poses.cue]]);
        expect(cells.dash).toEqual([[1, poses.dash]]);
        expect(cells.contact).toBe(poses.contact);
        expect(cells.home).toEqual(poses.home && [[RECOVER_SHARE, poses.home]]);
      }
  });

  test("with one: nine drawings in a row, none twice, and back before it is home", () => {
    const { cue, dash, contact, home } = blowCells("goblin", coarse);
    const row = [...names(cue), ...names(dash), contact, ...names(home)];
    expect(row).toEqual(["draw", "charge", "coil", "push", "lunge", "swing", "attack", "follow", "recover", "settle"]);
    for (const cells of [cue, dash, home]) {
      const tills = (cells ?? []).map(([till]) => till);
      expect(tills).toEqual([...tills].sort((a, b) => a - b));
    }
    expect(home?.[2][0]).toBeLessThan(1);
  });

  test("a frame that came wrong left out: the others share its time", () => {
    const has = (p: FoePose): boolean => coarse(p) && p !== "settle" && p !== "swing";
    expect(names(blowCells("goblin", has).dash)).toEqual(["push", "lunge"]);
    expect(blowCells("goblin", has).home).toEqual([
      [0.15, "follow"],
      [RECOVER_SHARE, "recover"],
    ]);
  });
});

describe("a wind-up", () => {
  test("a foe whose wind-up is its CHG's word only sets off for it", () => {
    for (const kind of ["king", "flameDrake"]) {
      expect(blowCells(kind, coarse).cue).toEqual([[1, "draw"]]);
      // ...a companion, which has no CHG, goes all the way
      expect(petCells(kind, coarse).cue.map(([, pose]) => pose)).toEqual(["draw", "charge", "coil"]);
    }
    expect(blowCells("orc", coarse).cue?.map(([, pose]) => pose)).toEqual(["draw", "charge", "coil"]);
  });

  test("one already wound up is not drawn back anew", () => {
    const cue = blowCells("troll", coarse).cue as Cells;
    expect(woundUp(cue, "charge").map(([, pose]) => pose)).toEqual(["charge", "coil"]);
    // nothing but the draw to go through: it stays as it is
    expect(woundUp([[1, "draw"]], "coil")).toEqual([[1, "coil"]]);
  });
});

describe("the beat of one that beats by itself", () => {
  test("up, level, down, level; a sheet's own four in a row", () => {
    const cells = (drawn: boolean): FoePose[] => [0.1, 0.35, 0.6, 0.85, 1.1].map((p) => breathAt(beatOf(drawn), p));
    expect(cells(false)).toEqual(["idle3", "idle", "idle1", "idle", "idle3"]);
    expect(cells(true)).toEqual(["idle", "idle1", "idle2", "idle3", "idle"]);
  });

  test("set on the hero it changes with its wings", () => {
    expect([0, 99, 100, 199, 200].map((ms) => readyCell(ms, coarse, 200))).toEqual(["ready", "ready", "ready2", "ready2", "ready"]);
  });
});

describe("the drawings between, by time", () => {
  test("a CHG drawn back once, then rocking on the end of it", () => {
    const seen: FoePose[] = [];
    for (let ms = 0; ms < 900; ms += 10) {
      const pose = windUpCell(ms, coarse);
      if (seen[seen.length - 1] !== pose) seen.push(pose);
    }
    expect(seen).toEqual(["draw", "charge", "coil", "charge", "coil"]);
    for (const ms of [0, 100, 500]) expect(windUpCell(ms, twelve)).toBe("charge");
  });

  test("a hurt thrown further, a reel coming upright, a roar as it is", () => {
    expect([0, 0.6, 1.2].map((p) => flashCell("hurt", p, coarse))).toEqual(["hurt", "flung", "flung"]);
    expect([0, 0.6, 1.2].map((p) => flashCell("reel", p, coarse))).toEqual(["reel", "steady", "steady"]);
    expect(flashCell("rage", 0.9, coarse)).toBe("rage");
    for (const pose of ["hurt", "reel"] as const) expect(flashCell(pose, 0.9, twelve)).toBe(pose);
  });

  test("set on the hero by turns, or in the one it has", () => {
    expect([0, 200, 220, 400, 430].map((ms) => readyCell(ms, coarse))).toEqual(["ready", "ready", "ready2", "ready2", "ready"]);
    for (const ms of [0, 300]) expect(readyCell(ms, only("ready"))).toBe("ready");
  });
});

// what a cell is worn for by time: each pose as it changes, and how long the shortest lasts
const played = (ms: number, at: (ms: number) => FoePose): { row: FoePose[]; least: number } => {
  const row: FoePose[] = [];
  const spans: number[] = [];
  for (let t = 0; t < ms; t += 1) {
    if (row[row.length - 1] !== at(t)) {
      row.push(at(t));
      spans.push(0);
    }
    spans[spans.length - 1] += 1;
  }
  return { row, least: Math.min(...spans.slice(0, -1)) };
};
// two frames of a 60Hz screen: less, and a cut may not be seen at all
const SEEN_MS = 33;

describe("the cuts half way between two others", () => {
  test("a blow's in their places, every one there to be seen", () => {
    const { cue, dash, home } = blowCells("orc", every);
    expect(names(cue)).toEqual(["draw", "draw2", "charge", "coil"]);
    expect(names(dash)).toEqual(["push", "lunge", "swing", "swing2"]);
    // a CHG's word goes no further here either: its draw2 is all but wound up
    expect(names(blowCells("king", every).cue)).toEqual(["draw"]);
    // over BattleScene's PARRY_BACK_MS and FOE_DASH_MS
    for (const [cells, ms] of [
      [cue, 150],
      [dash, 200],
    ] as const)
      expect(played(ms, (t) => cellAt(cells as Cells, t / ms)).least).toBeGreaterThanOrEqual(SEEN_MS);
    expect(names(home)).toEqual(["follow", "recover", "settle"]);
    expect(names(woundUp(cue as Cells, "coil2"))).toEqual(["charge", "coil"]);
  });

  test("no beat ends sooner or later for them", () => {
    for (const kind of KINDS)
      for (const beat of ["cue", "dash", "home"] as const) {
        const [fine, was] = [blowCells(kind, every)[beat], blowCells(kind, coarse)[beat]];
        expect(fine?.[fine.length - 1][0]).toBe(was?.[was.length - 1][0] as number);
      }
  });

  test("a CHG rocks through the half way there and back", () => {
    const { row, least } = played(1200, (ms) => windUpCell(ms, every));
    expect(row.slice(0, 7)).toEqual(["draw", "draw2", "charge", "coil2", "coil", "coil2", "charge"]);
    expect(least).toBeGreaterThanOrEqual(2 * SEEN_MS);
  });

  test("bouncing on its toes, panting and standing up, coming upright", () => {
    expect(played(600, (ms) => readyCell(ms, every)).row).toEqual(["ready", "ready3", "ready2", "ready3", "ready"]);
    const breath = played(700, (ms) => gatherCell(ms, (ms - 180) / 520, every));
    expect(breath.row).toEqual(["gather", "gather2", "gather", "uncurl", "uncurl2"]);
    expect(breath.least).toBeGreaterThanOrEqual(2 * SEEN_MS);
    // however far into a pant it stands up: none it sank into a frame before
    for (let lead = 0; lead < 340; lead += SEEN_MS) {
      let worn: FoePose | null = null;
      let sunk = 0;
      for (let ms = 0; ms < lead + 520; ms += SEEN_MS) {
        const now = gatherCell(ms, (ms - lead) / 520, every, worn);
        if (now === "gather" && worn !== "gather") sunk = ms;
        if (now === "uncurl" && worn === "gather") expect(ms - sunk).toBeGreaterThanOrEqual(3 * SEEN_MS);
        worn = now;
      }
    }
    expect(played(240, (ms) => flashCell("reel", ms / 240, every)).row).toEqual(["reel", "steady", "steady2"]);
    // ...and with none of them, as ever
    expect(played(700, (ms) => gatherCell(ms, (ms - 180) / 520, coarse)).row).toEqual(["gather", "uncurl"]);
  });

  test("a breath of eight, the same way round whatever its heights", () => {
    const breath = breathOf(() => 100, every);
    const row = played(1000, (ms) => breathAt(breath, ms / 1000)).row;
    expect(row).toEqual(["idle2", "idle23", "idle3", "idle30", "idle", "idle01", "idle1", "idle12", "idle2"]);
    // one of them missing: the four
    expect(
      breathOf(
        () => 100,
        (p) => p !== "idle12",
      ).some(([, pose]) => FINE_POSES.includes(pose)),
    ).toBe(false);
  });

  test("a wing's stroke through its half ways, level every other one", () => {
    const beat = beatOf(false, every);
    const row = played(1000, (ms) => breathAt(beat, ms / 1000)).row;
    expect(row).toEqual(["idle3", "idle30", "idle", "idle01", "idle1", "idle01", "idle", "idle30"]);
    expect(breathAt(beat, 1.01)).toBe("idle3");
    expect(beatOf(false, coarse)).toEqual(beatOf(false));
  });

  test("one without a ready3 bounces on its own two, and still goes on moving", () => {
    const has = (p: FoePose): boolean => p !== "ready3" && every(p);
    expect(played(500, (ms) => readyCell(ms, has)).row).toEqual(["ready", "ready2", "ready"]);
    // BattleScene syncPose and restingPose: held in one picture while it waits only with none of them
    expect(hasFine(has)).toBe(true);
    expect(hasFine(coarse)).toBe(false);
  });

  test("one it stands in may wait for another, none it is on its way in", () => {
    const standing = ["idle01", "idle12", "idle23", "idle30", "ready3", "gather2", "uncurl2"];
    expect(FINE_POSES.filter(atRest)).toEqual(standing as FoePose[]);
  });
});

describe("the frames a generator drew between two", () => {
  const with_ =
    (...drawn: FoePose[]) =>
    (p: FoePose): boolean =>
      every(p) || drawn.includes(p);
  // as they came (scripts/battle_cuts/drawn.py)
  const TROLL = with_("drawA", "drawB", "swingA", "swingB");
  const GOLEM = with_("drawA", "drawB", "pushA", "pushB");
  const DRAKE = with_("dashA", "dashB", "attackA", "attackB");
  const ORC = with_("lungeA", "lungeB", "followA", "followB");
  const WASP = with_("coilA", "coilB", "followA", "followB");
  const SPIDER = with_("pushA", "pushB", "recoverA", "recoverB");

  test("each in its place in the blow", () => {
    const [troll, golem, drake] = [blowCells("troll", TROLL), blowCells("mossGolem", GOLEM), blowCells("flameDrake", DRAKE)];
    expect(names(troll.cue)).toEqual(["draw", "drawA", "drawB", "coil"]);
    expect(names(troll.dash)).toEqual(["push", "lunge", "swing", "swingA", "swingB", "swing2"]);
    expect(names(golem.cue)).toEqual(names(troll.cue));
    expect(names(golem.dash)).toEqual(["push", "pushA", "pushB", "lunge", "swing", "swing2"]);
    // a "dash" blow's cue says no more than it did: its wind-up is a CHG's word
    expect(names(drake.cue)).toEqual(["draw"]);
    expect(names(drake.dash)).toEqual(["dashA", "dashB", "push", "lunge", "swing", "swing2"]);
    expect(names(drake.home)).toEqual(["attackA", "attackB", "follow", "recover", "settle"]);
    expect(names(troll.home)).toEqual(["follow", "recover", "settle"]);
    const [orc, wasp, spider] = [blowCells("orc", ORC), blowCells("wasp", WASP), blowCells("spider", SPIDER)];
    expect(names(orc.dash)).toEqual(["push", "lunge", "lungeA", "lungeB", "swing", "swing2"]);
    expect(names(orc.home)).toEqual(["follow", "followA", "followB", "recover", "settle"]);
    expect(names(wasp.dash)).toEqual(["coilA", "coilB", "push", "lunge", "swing", "swing2"]);
    expect(names(spider.home)).toEqual(["follow", "recover", "recoverA", "recoverB", "settle"]);
  });

  test("two frames each at least, and no beat ends sooner or later for them", () => {
    for (const [kind, has] of [
      ["troll", TROLL],
      ["mossGolem", GOLEM],
      ["flameDrake", DRAKE],
      ["orc", ORC],
      ["wasp", WASP],
      ["spider", SPIDER],
    ] as const) {
      const [now, was] = [blowCells(kind, has), blowCells(kind, every)];
      for (const [beat, ms] of [
        ["cue", 150],
        ["dash", 200],
        ["home", 240],
      ] as const) {
        const cells = now[beat] as Cells;
        expect(cells[cells.length - 1][0]).toBe((was[beat] as Cells)[(was[beat] as Cells).length - 1][0]);
        // a dash's first is on a frame before its clock starts
        const lead = beat === "dash" ? 17 : 0;
        const till = lead + ms * cells[cells.length - 1][0];
        if (cells.length > 1) expect(played(till, (t) => cellAt(cells, Math.max(0, t - lead) / ms)).least).toBeGreaterThanOrEqual(SEEN_MS);
      }
    }
  });

  test("a CHG drawn back through them in the time it took, then rocking as ever", () => {
    const { row, least } = played(1200, (ms) => windUpCell(ms, TROLL));
    expect(row.slice(0, 7)).toEqual(["draw", "drawA", "drawB", "draw2", "charge", "coil2", "coil"]);
    expect(least).toBeGreaterThanOrEqual(SEEN_MS);
    for (let ms = 180; ms < 1200; ms += 10) expect(windUpCell(ms, TROLL)).toBe(windUpCell(ms, every));
    expect(names(woundUp(blowCells("troll", TROLL).cue as Cells, "coil2"))).toEqual(["coil"]);
  });

  test("worn on its way out and back, but for those it draws back in", () => {
    for (const pose of DRAWN_POSES) {
      expect(atRest(pose)).toBe(false);
      expect(AWAY_POSES.has(pose)).toBe(!pose.startsWith("draw"));
    }
  });
});

// every posed species' packed sheets, as a companion's blow reads them
const SHEETS: Readonly<Record<string, SheetCell & { frames: readonly string[] }>> = packed;
const framesOf =
  (kind: string) =>
  (pose: FoePose): boolean =>
    SHEETS[kind].frames.includes(pose);
const petCellOf = (kind: string): PetCell => petCell(kind, SHEETS[kind], SHEETS[`${kind}Field`]);

describe("petCells", () => {
  // each beat's poses, a beat of one its pose alone
  const struck = (kind: string, has: (pose: FoePose) => boolean): unknown => {
    const { cue, dash, contact, home } = petCells(kind, has);
    return { back: names(cue).join(" "), dash: names(dash).join(" "), contact, home: home && names(home).join(" ") };
  };

  test("every species draws back, whatever its blow as a foe", () => {
    for (const kind of KINDS) expect(names(petCells(kind, framesOf(kind)).cue)).toContain("charge");
  });

  test("a weapon stays raised through the dash, a body is thrown from it", () => {
    const old = (pose: FoePose): boolean => ["idle2", "charge", "attack", "hurt", "rage"].includes(pose);
    expect(struck("troll", old)).toEqual({ back: "charge", dash: "charge", contact: "attack", home: null });
    expect(struck("wolf", old)).toEqual({ back: "charge", dash: "attack", contact: "attack", home: null });
    expect(struck("king", old)).toEqual({ back: "charge", dash: "attack", contact: "attack", home: null });
  });

  test("a blow drawn in four is struck in four, one with the drawings between in ten", () => {
    expect(struck("goblin", twelve)).toEqual({ back: "charge", dash: "lunge", contact: "attack", home: "recover" });
    const ten = { back: "draw charge coil", dash: "push lunge swing", contact: "attack", home: "follow recover settle" };
    expect(struck("goblin", coarse)).toEqual(ten);
  });

  test("every species' own sheet has the poses its blow asks for", () => {
    for (const kind of KINDS) {
      const { cue, dash, contact, home } = petCells(kind, framesOf(kind));
      for (const pose of [...names(cue), ...names(dash), contact, ...names(home)]) expect(SHEETS[kind].frames).toContain(pose);
    }
  });
});

describe("petCell", () => {
  test("every species has one, a whole even canvas about the sprite's middle", () => {
    expect(KINDS.length).toBe(23);
    for (const kind of KINDS) {
      const cell = petCellOf(kind);
      expect(cell.w % 2).toBe(0);
      expect(cell.h % 2).toBe(0);
      expect(cell.x + cell.drawnW / 2).toBeCloseTo(cell.w / 2, 6);
      // none of it off the canvas
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.y).toBeGreaterThanOrEqual(-1e-6);
      expect(cell.y + cell.drawnH).toBeLessThanOrEqual(cell.h + 1e-6);
    }
  });

  test("its feet on the map picture's line", () => {
    for (const kind of KINDS) {
      const cell = petCellOf(kind);
      const { cell: battle, foot } = SHEETS[kind];
      const { cell: map, foot: under } = SHEETS[`${kind}Field`];
      const line = cell.y + ((battle[1] - foot) * cell.drawnH) / battle[1] - cell.h / 2;
      expect(line).toBeCloseTo(map[1] / 2 - under, 6);
    }
  });

  test("a flier's hung with its wound-up picture's middle on the map picture's, on whole texels", () => {
    for (const [side, charge] of [
      [-14.5, 3],
      [4, -6.5],
      [0, 0],
    ] as const) {
      const cell = petCell("bat", SHEETS.bat, SHEETS.batField, [side, charge]);
      const middle = cell.y + cell.drawnH / 2 + charge / 2 - cell.h / 2;
      expect(Math.abs(middle - side)).toBeLessThanOrEqual(0.5);
      expect(Number.isInteger(cell.y)).toBe(true);
      expect(cell.y).toBeGreaterThanOrEqual(0);
      expect(cell.y + cell.drawnH).toBeLessThanOrEqual(cell.h);
    }
  });

  test("a picture's middle, between the top and the bottom of what is solid in it", () => {
    const picture = (...rows: number[]): Parameters<typeof middleOf>[0] => {
      const data = new Uint8ClampedArray(3 * 10 * 4);
      for (const y of rows) data[(y * 3 + 1) * 4 + 3] = 255;
      data[3] = 40;
      return { data, w: 3, h: 10 };
    };
    expect(middleOf(picture(0, 9))).toBe(0);
    expect(middleOf(picture(2, 5))).toBe(-1);
    expect(middleOf(picture(9))).toBe(4.5);
  });

  test("two texels to one, on whole texels, for all but the TROLL KING", () => {
    for (const kind of KINDS) {
      const cell = petCellOf(kind);
      if (kind === "troll") continue;
      expect(cell.drawnW).toBe(SHEETS[kind].cell[0] / 2);
      expect(Number.isInteger(cell.x)).toBe(true);
      expect(Number.isInteger(cell.y)).toBe(true);
    }
    expect(petCellOf("troll").drawnW / SHEETS.troll.cell[0]).toBeCloseTo(37 / 64, 6);
  });
});

describe("posesDrawn", () => {
  test("a 4x2 sheet: its row's, and its plain picture none of them", () => {
    for (const [kind, { poses }] of Object.entries(POSED_FOES)) expect(posesDrawn(kind, only(...ALL))).toEqual([...poses]);
  });

  test("a 4x3 sheet: its row's and its own, its plain picture a cell of the breath", () => {
    expect(posesDrawn("goblin", twelve)).toEqual(["idle", "idle2", "charge", "attack", "hurt", ...MOVE_POSES]);
  });

  test("a second sheet: the drawings between too, those it has", () => {
    expect(posesDrawn("goblin", coarse).slice(-BETWEEN_POSES.length)).toEqual([...BETWEEN_POSES]);
    expect(posesDrawn("goblin", (p) => p !== "swing")).not.toContain("swing");
  });

  test("no breath of four with a cell of it missing", () => {
    expect(posesDrawn("goblin", (p) => p !== "idle3")).not.toContain("idle");
  });

  test("none baked, or a species that isn't posed: none", () => {
    expect(posesDrawn("goblin", only())).toEqual([]);
    expect(posesDrawn("newFoe", every)).toEqual([]);
  });

  test("every frame a sheet may have is baked once, and none of them the plain one", () => {
    expect(new Set(SHEET_POSES).size).toBe(SHEET_POSES.length);
    expect(SHEET_POSES).not.toContain("idle");
  });
});

describe("a breath of four", () => {
  // heights as drawn: a breath of its own half way up, and the GOBLIN's
  const even = breathOf((p) => ({ idle: 104, idle1: 98, idle2: 94, idle3: 98 })[p as "idle"]);
  const goblin = breathOf((p) => ({ idle: 104, idle1: 98, idle2: 94, idle3: 104 })[p as "idle"]);
  const round = (breath: typeof even): FoePose[] => {
    const seen: FoePose[] = [];
    for (let i = 0; i < 600; i++) {
      const pose = breathAt(breath, i / 600);
      if (seen[seen.length - 1] !== pose) seen.push(pose);
    }
    return seen;
  };

  test("round once a bob: out at its bottom, in at its top, half way between", () => {
    expect(round(even)).toEqual(["idle2", "idle3", "idle", "idle1", "idle2"]);
    expect(breathAt(even, 0)).toBe("idle2");
    expect(breathAt(even, 0.5)).toBe("idle");
  });

  test("an idle3 as tall as the idle opens the top, and the rise goes by the half way that is one", () => {
    expect(round(goblin)).toEqual(["idle2", "idle1", "idle3", "idle", "idle1", "idle2"]);
  });

  test("round again past its end", () => {
    expect(breathAt(even, 1)).toBe("idle2");
    expect(breathAt(even, 1.25)).toBe(breathAt(even, 0.25));
  });

  test("a cell kept to the turn; from another pose, straight to the next about to come", () => {
    expect(breathWorn("idle", "idle", "idle1")).toBe("idle");
    expect(breathWorn("idle", "idle1", "idle1")).toBe("idle1");
    expect(breathWorn("reel", "idle", "idle1")).toBe("idle1");
    expect(breathWorn("idle1", "idle", "idle1")).toBe("idle1");
    expect(breathWorn(null, "idle2", "idle2")).toBe("idle2");
  });
});

describe("where a pose is worn", () => {
  test("standing there: its plain picture, its breath's and itself gathered", () => {
    for (const p of [null, "idle", "idle1", "idle2", "idle3", "gather", "blink", "uncurl", "ready", "ready2"] as const)
      expect(atRest(p)).toBe(true);
    for (const p of ["charge", "lunge", "attack", "recover", "hurt", "reel", "rage", "draw", "coil", "flung", "steady"] as const)
      expect(atRest(p)).toBe(false);
  });

  test("on the way to the hero and back: never one it stands in", () => {
    for (const p of AWAY_POSES) expect(atRest(p)).toBe(false);
    expect([...AWAY_POSES].filter(every)).toEqual(["push", "lunge", "swing", "swing2", "attack", "follow", "recover", "settle"]);
  });
});

describe("poseNow", () => {
  test("its plain picture with nothing on", () => {
    expect(poseNow(still, every)).toBeNull();
  });

  test("the action's hold over a moment's, the wind-up's and the breath's", () => {
    expect(poseNow({ held: "attack", flash: "hurt", charging: true, rest: "idle2" }, every)).toBe("attack");
    expect(poseNow({ held: "charge", flash: "rage", charging: false, rest: null }, every)).toBe("charge");
  });

  test("a hit's flinch over the wind-up, which comes back after it", () => {
    expect(poseNow({ ...still, flash: "hurt", charging: true }, every)).toBe("hurt");
    expect(poseNow({ ...still, charging: true }, every)).toBe("charge");
  });

  test("the wind-up over the breath, the breath's fall alone idle2", () => {
    expect(poseNow({ ...still, charging: true, rest: "idle2" }, every)).toBe("charge");
    expect(poseNow({ ...still, rest: "idle2" }, every)).toBe("idle2");
  });

  test("a pose the species isn't drawn in passes to the next", () => {
    expect(poseNow({ held: "attack", flash: "hurt", charging: true, rest: "idle2" }, only("charge", "idle2"))).toBe("charge");
    expect(poseNow({ ...still, flash: "hurt", rest: "idle2" }, only("idle2"))).toBe("idle2");
    expect(poseNow({ held: "attack", flash: "hurt", charging: true, rest: "idle2" }, only())).toBeNull();
  });
});

describe("breathShows", () => {
  test("idle2 put on as the breath turns to its fall, kept while worn", () => {
    expect(breathShows(true, true, null, null)).toBe(true);
    expect(breathShows(true, true, "hurt", null)).toBe(true);
    expect(breathShows(true, false, "idle2", null)).toBe(true);
  });

  test("not come to mid-fall, nor on the rise", () => {
    expect(breathShows(true, false, null, null)).toBe(false);
    expect(breathShows(true, false, "hurt", null)).toBe(false);
    expect(breathShows(false, true, "idle2", 1700)).toBe(false);
  });

  test("off another pose just before the turn, straight to idle2 and kept to it", () => {
    expect(breathShows(false, false, "hurt", BREATH_AHEAD_MS)).toBe(true);
    expect(breathShows(false, false, "idle2", 16)).toBe(true);
    expect(breathShows(false, false, "hurt", BREATH_AHEAD_MS + 1)).toBe(false);
  });

  test("the plain picture keeps to the turn itself, and nothing goes on with the breath held", () => {
    expect(breathShows(false, false, null, 16)).toBe(false);
    expect(breathShows(false, false, "attack", null)).toBe(false);
  });
});

describe("flashTakes", () => {
  test("any moment over none", () => {
    expect(flashTakes("hurt", null)).toBe(true);
    expect(flashTakes("rage", null)).toBe(true);
  });

  test("a hurt leaves the roar be, the roar cuts a hurt short", () => {
    expect(flashTakes("hurt", "rage")).toBe(false);
    expect(flashTakes("rage", "hurt")).toBe(true);
  });

  test("a second hit starts its hurt over", () => {
    expect(flashTakes("hurt", "hurt")).toBe(true);
  });
});
