import { describe, expect, test } from "bun:test";
import {
  BREATH_AHEAD_MS,
  blowPoses,
  breathShows,
  type FoePose,
  flashTakes,
  POSED_FOES,
  type PoseState,
  poseBody,
  poseNow,
  poseSourceOf,
  poseTexture,
} from "../../../src/foePoses";

const ALL: readonly FoePose[] = ["idle2", "charge", "attack", "hurt", "rage"];
const every = (): boolean => true;
const only =
  (...poses: FoePose[]) =>
  (p: FoePose): boolean =>
    poses.includes(p);
const still: PoseState = { held: null, flash: null, charging: false, breathOut: false };

describe("pose keys", () => {
  test("a pose's battle texture and its body grid", () => {
    expect(poseTexture("king", "charge")).toBe("king@hd-charge");
    expect(poseBody("king", "charge")).toBe("king@body-charge");
  });

  test("the body grid read for a pose's battle texture", () => {
    for (const pose of ALL) expect(poseSourceOf(poseTexture("king", pose))).toBe(poseBody("king", pose));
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
    expect(blowPoses("king")).toEqual({ cue: null, dash: "attack", contact: "attack" });
  });

  test("the TROLL KING's club raised from the cue through the dash, brought down on contact", () => {
    expect(POSED_FOES.troll?.poses).toEqual(ALL);
    expect(POSED_FOES.troll?.blow).toBe("contact");
    expect(blowPoses("troll")).toEqual({ cue: "charge", dash: "charge", contact: "attack" });
  });

  test("the GLACIER GOLEM's punch as the MOSS GOLEM's, its twin: its fist back through the dash, thrown on contact", () => {
    expect(POSED_FOES.iceGolem?.poses).toEqual(ALL);
    expect(POSED_FOES.iceGolem?.blow).toBe("contact");
    expect(blowPoses("iceGolem")).toEqual(blowPoses("mossGolem"));
  });

  test("the SLIME gathers itself for the draw-back alone, thrown from the dash on", () => {
    expect(POSED_FOES.slime?.blow).toBe("leap");
    expect(blowPoses("slime")).toEqual({ cue: "charge", dash: "attack", contact: "attack" });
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
});

describe("poseNow", () => {
  test("its plain picture with nothing on", () => {
    expect(poseNow(still, every)).toBeNull();
  });

  test("the action's hold over a moment's, the wind-up's and the breath's", () => {
    expect(poseNow({ held: "attack", flash: "hurt", charging: true, breathOut: true }, every)).toBe("attack");
    expect(poseNow({ held: "charge", flash: "rage", charging: false, breathOut: false }, every)).toBe("charge");
  });

  test("a hit's flinch over the wind-up, which comes back after it", () => {
    expect(poseNow({ ...still, flash: "hurt", charging: true }, every)).toBe("hurt");
    expect(poseNow({ ...still, charging: true }, every)).toBe("charge");
  });

  test("the wind-up over the breath, the breath's fall alone idle2", () => {
    expect(poseNow({ ...still, charging: true, breathOut: true }, every)).toBe("charge");
    expect(poseNow({ ...still, breathOut: true }, every)).toBe("idle2");
  });

  test("a pose the species isn't drawn in passes to the next", () => {
    expect(poseNow({ held: "attack", flash: "hurt", charging: true, breathOut: true }, only("charge", "idle2"))).toBe("charge");
    expect(poseNow({ ...still, flash: "hurt", breathOut: true }, only("idle2"))).toBe("idle2");
    expect(poseNow({ held: "attack", flash: "hurt", charging: true, breathOut: true }, only())).toBeNull();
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
