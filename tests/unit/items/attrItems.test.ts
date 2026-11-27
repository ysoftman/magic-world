import { beforeEach, describe, expect, test } from "bun:test";
import { ATTR_KEYS, BASE_ATTRS, BOOST_MAX, BOOST_STEP, levelAttrs } from "../../../src/attributes";
import { isRefinable, MATERIALS, MAX_REFINE, RECIPES, rollEliteTonic, TONIC_LOOT } from "../../../src/drops";
import { EQUIP_SLOT, type EquipmentKey, GameState, type InventoryState, TONIC_ATTR, TONIC_KEYS } from "../../../src/gameState";
import { capNote, itemCap } from "../../../src/itemCaps";
import { itemInfo } from "../../../src/itemInfo";
import { SHOP_ITEMS, tonicSetGold } from "../../../src/shopItems";

// The attribute items (attributes.ts): the three accessories, the tonics that
// raise an attribute for good (GameState.useTonic), what the save keeps of
// them (GameState.boosts) and the lines that name them.

// save() and load() go through localStorage, which bun has none of
const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
} as Storage;

/** a save from before the tonics: no boosts, none of the new keys in the bag */
function oldSave(): Record<string, unknown> {
  GameState.reset();
  const data = JSON.parse(JSON.stringify({ player: GameState.player, inventory: GameState.inventory, gold: 50 }));
  for (const k of ["swiftRing", "luckyCharm", "vitalRing", ...TONIC_KEYS]) delete data.inventory[k];
  return data;
}

function loadRaw(data: unknown): boolean {
  localStorage.setItem(`magic-world-save-${GameState.saveSlot}`, JSON.stringify(data));
  return GameState.load();
}

beforeEach(() => {
  store.clear();
  GameState.saveSlot = 1;
  GameState.reset();
});

describe("boosts in the save", () => {
  test("a save from before the tonics loads with none drunk and none of the new items", () => {
    // whatever a game played earlier this session held must not leak into it
    GameState.boosts.spd = BOOST_MAX.spd;
    GameState.inventory.swiftTonic = 2;
    expect(loadRaw(oldSave())).toBe(true);
    expect(GameState.boosts).toEqual({ spd: 0, crit: 0, regen: 0 });
    for (const k of ["swiftRing", "luckyCharm", "vitalRing", ...TONIC_KEYS] as const) expect(GameState.inventory[k]).toBe(0);
    expect(GameState.attrs()).toEqual(levelAttrs(GameState.player.level));
  });

  test("save and load keep what was drunk", () => {
    GameState.boosts = { spd: BOOST_STEP.spd * 2, crit: BOOST_STEP.crit, regen: 0 };
    GameState.inventory.vitalTonic = 1;
    expect(GameState.save()).toBe(true);
    GameState.reset();
    expect(GameState.load()).toBe(true);
    expect(GameState.boosts).toEqual({ spd: BOOST_STEP.spd * 2, crit: BOOST_STEP.crit, regen: 0 });
    expect(GameState.inventory.vitalTonic).toBe(1);
  });

  test("a hand-edited save's boosts keep whole numbers from 0 to BOOST_MAX, the rest read as 0", () => {
    const data = oldSave();
    data.boosts = { spd: 999, crit: -3, regen: 1.5 };
    expect(loadRaw(data)).toBe(true);
    expect(GameState.boosts).toEqual({ spd: BOOST_MAX.spd, crit: 0, regen: 0 });
    // not rounded to a multiple of BOOST_STEP: a whole number under the cap stays as it is
    data.boosts = { spd: 7, crit: 0, regen: 0 };
    expect(loadRaw(data)).toBe(true);
    expect(GameState.boosts.spd).toBe(7);
    data.boosts = "junk";
    expect(loadRaw(data)).toBe(true);
    expect(GameState.boosts).toEqual({ spd: 0, crit: 0, regen: 0 });
  });

  test("reset and HARD MODE drop what was drunk; HARD MODE keeps the tonics and rings held", () => {
    GameState.boosts = { ...BOOST_MAX };
    GameState.reset();
    expect(GameState.boosts).toEqual({ spd: 0, crit: 0, regen: 0 });

    GameState.boosts = { ...BOOST_MAX };
    GameState.inventory.luckTonic = 2;
    GameState.inventory.swiftRing = 1;
    GameState.setEquipped("accessory", "swiftRing");
    GameState.beginNewGamePlus();
    expect(GameState.boosts).toEqual({ spd: 0, crit: 0, regen: 0 });
    expect(GameState.inventory.luckTonic).toBe(2);
    expect(GameState.inventory.swiftRing).toBe(1);
    expect(GameState.equipped.accessory).toBe("swiftRing");
  });
});

describe("useTonic", () => {
  test("each raises its attribute by BOOST_STEP for good and takes one from the bag", () => {
    for (const key of TONIC_KEYS) {
      const attr = TONIC_ATTR[key];
      GameState.inventory[key] = 2;
      const before = GameState.attrs()[attr];
      expect(GameState.useTonic(key)).toBe(BOOST_STEP[attr]);
      expect(GameState.inventory[key]).toBe(1);
      expect(GameState.boosts[attr]).toBe(BOOST_STEP[attr]);
      expect(GameState.attrs()[attr]).toBe(before + BOOST_STEP[attr]);
    }
  });

  test("stops at BOOST_MAX, and a refused one is not spent", () => {
    for (const key of TONIC_KEYS) {
      const attr = TONIC_ATTR[key];
      GameState.inventory[key] = 999;
      let drunk = 0;
      while (GameState.useTonic(key) > 0) drunk += 1;
      expect(GameState.boosts[attr]).toBe(BOOST_MAX[attr]);
      expect(drunk).toBe(Math.ceil(BOOST_MAX[attr] / BOOST_STEP[attr]));
      expect(GameState.boostRoom(attr)).toBe(0);
      expect(GameState.inventory[key]).toBe(999 - drunk);
    }
  });

  test("none in the bag: nothing happens", () => {
    for (const key of TONIC_KEYS) {
      GameState.inventory[key] = 0;
      expect(GameState.useTonic(key)).toBe(0);
      expect(GameState.boosts[TONIC_ATTR[key]]).toBe(0);
      expect(GameState.inventory[key]).toBe(0);
    }
  });

  test("a Lv1 hero with nothing worn or drunk has the battle as it was", () => {
    expect(GameState.attrs()).toEqual({ ...BASE_ATTRS });
  });
});

describe("the attribute accessories", () => {
  test("each takes the accessory slot and shows up in attrs() while worn", () => {
    for (const key of ["swiftRing", "luckyCharm", "vitalRing"] as EquipmentKey[]) {
      expect(EQUIP_SLOT[key]).toBe("accessory");
      GameState.reset();
      GameState.inventory[key] = 1;
      const bare = GameState.attrs();
      GameState.equipToggle(key);
      expect(GameState.isEquipped(key)).toBe(true);
      // what it adds, if attributes.ts gives it any yet, and never less
      for (const k of ATTR_KEYS) expect(GameState.attrs()[k]).toBeGreaterThanOrEqual(bare[k]);
    }
  });
});

describe("tonic prices", () => {
  // shopItems.ts sizes the sink against REFINE's 36,000 by this sum: a new
  // BOOST_STEP, BOOST_MAX or price there means its comment wants redoing
  test("all of them to every BOOST_MAX cost the 32,500G the shop's comment says", () => {
    expect(tonicSetGold()).toBe(32500);
  });

  test("the strongest per tonic, REGEN's, is the dearest", () => {
    const price = (key: string): number => SHOP_ITEMS.find((s) => s.invKey === key)?.price ?? 0;
    expect(price("vitalTonic")).toBeGreaterThan(price("swiftTonic"));
    expect(price("swiftTonic")).toBeGreaterThan(price("luckTonic"));
  });
});

describe("elite tonics", () => {
  test("a roll under the chance gives a tonic, one of the three by the second roll", () => {
    expect(rollEliteTonic(() => 0)?.key).toBe(TONIC_LOOT[0].key);
    const draws = [0, 0.99];
    expect(rollEliteTonic(() => draws.shift() ?? 0)?.key).toBe(TONIC_LOOT[TONIC_LOOT.length - 1].key);
    expect(rollEliteTonic(() => 0.5)).toBeNull();
  });
});

// The panels' "NAME: INFO" line (Shop, InventoryUI): 55 glyphs of
// bodyStyle(22) at most, its cap note and a +5 REFINE included (itemInfo.ts).
const INFO_MAX = 55;

describe("info lines", () => {
  const names = new Map<string, string>([
    ...SHOP_ITEMS.map((s): [string, string] => [s.invKey, s.name]),
    ...RECIPES.map((r): [string, string] => [r.key, r.name]),
    ...Object.entries(MATERIALS).map(([k, m]): [string, string] => [k, m.name]),
  ]);

  test("every item has a name, and every line fits at its longest", () => {
    for (const key of Object.keys(GameState.inventory) as (keyof InventoryState)[]) {
      const name = names.get(key);
      expect(name, key).toBeDefined();
      if (isRefinable(key)) GameState.refine[key] = MAX_REFINE;
      if (Number.isFinite(itemCap(key))) GameState.inventory[key] = itemCap(key);
      const line = `${name}: ${itemInfo(key)}${capNote(GameState.inventory, key)}`;
      expect(line.length, line).toBeLessThanOrEqual(INFO_MAX);
    }
  });
});
