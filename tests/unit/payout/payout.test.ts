import { beforeEach, describe, expect, test } from "bun:test";
import { STREAK_CAP, STREAK_MIN } from "../../../src/battleRules";
import { ELITE_TONIC_CHANCE } from "../../../src/drops";
import { GameState } from "../../../src/gameState";
import { ITEM_CAPS } from "../../../src/itemCaps";
import { ENEMIES } from "../../../src/monsters";
import { type PackKill, settleWin, type Win } from "../../../src/payout";

// settleWin with a pack (BattleScene victory, pack.ts): each foe felled pays
// its own gold, EXP, loot and material and counts for the quests; what the
// fight ends on (the streak's step, the battle count, the rest after it) is
// paid once; the streak bonus is a rate on the whole pack's gold.

/** a rand that gives these numbers in order and fails the test if drawn past them */
function seq(...draws: number[]): () => number {
  let i = 0;
  return () => {
    if (i >= draws.length) throw new Error(`rand drawn ${i + 1} times, ${draws.length} given`);
    return draws[i++];
  };
}

// FIELD_LOOT's first slice (a POTION) and past them all (no loot); under and
// over every drop chance in the table (DROP_TABLE: SLIME 0.3, BAT 0.25)
const LOOT_POTION = 0.05;
const NO_LOOT = 0.9;
const DROPS = 0.1;
const NO_DROP = 0.9;

/** an ordinary fight's win against `enemy`, a pack's `rest` beside it */
function win(enemy: Win["enemy"], rest?: Win["enemy"][]): Win {
  const kill = (e: Win["enemy"]): PackKill => ({ enemy: e, weakFinish: false, limitKill: false });
  return {
    enemy,
    rematch: false,
    abyss: null,
    elite: null,
    meal: null,
    blessing: null,
    weakFinish: false,
    limitKill: false,
    ...(rest && { pack: rest.map(kill) }),
  };
}

/** the hero hurt, so the rest after a win shows */
function hurt(): void {
  GameState.player.hp = 1;
  GameState.player.mp = 0;
}

beforeEach(() => {
  GameState.reset();
});

describe("settleWin with a pack", () => {
  test("each foe's gold, EXP and quest count is paid, the streak and battle count step once", () => {
    const { slime, bat } = ENEMIES;
    const p = settleWin(win(slime, [slime, bat]), seq(NO_LOOT, NO_DROP, NO_LOOT, NO_DROP, NO_LOOT, NO_DROP));
    expect(p.gold).toBe(slime.gold * 2 + bat.gold);
    expect(p.exp).toBe(slime.exp * 2 + bat.exp);
    expect([GameState.gold, GameState.player.exp]).toEqual([p.gold, p.exp]);
    expect([GameState.streak, GameState.battles]).toEqual([1, 1]);
    expect([GameState.quest.slimes, GameState.quest.batsSlain]).toEqual([2, 1]);
  });

  test("the rest after a pack's win is a lone win's, not one a foe", () => {
    hurt();
    settleWin(win(ENEMIES.slime), seq(NO_LOOT, NO_DROP));
    const lone = [GameState.player.hp, GameState.player.mp];
    GameState.reset();
    hurt();
    settleWin(win(ENEMIES.slime, [ENEMIES.slime, ENEMIES.bat]), seq(NO_LOOT, NO_DROP, NO_LOOT, NO_DROP, NO_LOOT, NO_DROP));
    expect([GameState.player.hp, GameState.player.mp]).toEqual(lone);
  });

  test("the streak bonus is its rate on the whole pack's gold", () => {
    GameState.streak = STREAK_MIN;
    const { slime, bat } = ENEMIES;
    const p = settleWin(win(slime, [bat]), seq(NO_LOOT, NO_DROP, NO_LOOT, NO_DROP));
    const purse = slime.gold + bat.gold;
    expect(p.streakBonus).toBe(Math.floor(purse * Math.min(STREAK_MIN + 1, STREAK_CAP) * 0.1));
    expect(p.gold).toBe(purse + p.streakBonus);
  });

  test("like loot and materials of a pack are counted together", () => {
    const { slime, bat } = ENEMIES;
    const bag = (): number[] => [GameState.inventory.potion, GameState.inventory.slimeGel, GameState.inventory.batWing];
    const before = bag();
    const p = settleWin(win(slime, [slime, bat]), seq(LOOT_POTION, DROPS, LOOT_POTION, DROPS, NO_LOOT, DROPS));
    expect(p.found).toEqual(["2 POTION", "2 SLIME GEL", "a BAT WING"]);
    expect(bag().map((n, i) => n - before[i])).toEqual([2, 2, 1]);
    expect(p.lost).toBeNull();
  });

  test("loot a full bag leaves is named with its count", () => {
    GameState.inventory.potion = ITEM_CAPS.potion;
    const p = settleWin(win(ENEMIES.slime, [ENEMIES.slime]), seq(LOOT_POTION, NO_DROP, LOOT_POTION, NO_DROP));
    expect(p.found).toEqual([]);
    expect(p.lost).toBe("2 POTION");
  });

  test("a lone foe's loot is worded as it always was", () => {
    const p = settleWin(win(ENEMIES.slime), seq(LOOT_POTION, DROPS));
    expect(p.found).toEqual(["a POTION", "a SLIME GEL"]);
  });

  test("an empty pack settles as a lone fight does", () => {
    const draws = [LOOT_POTION, DROPS];
    hurt();
    const lone = settleWin(win(ENEMIES.slime), seq(...draws));
    const after = JSON.stringify([GameState.gold, GameState.player, GameState.inventory, GameState.quest]);
    GameState.reset();
    hurt();
    const empty = settleWin(win(ENEMIES.slime, []), seq(...draws));
    expect(empty).toEqual(lone);
    expect(JSON.stringify([GameState.gold, GameState.player, GameState.inventory, GameState.quest])).toBe(after);
  });
});

// An elite's loot (drops.ts rollEliteTonic): its tonic roll is drawn after
// the loot roll, the elite's only, and a hit takes FIELD_LOOT's place.
describe("an elite's tonic", () => {
  const elite = (): Win => ({ ...win(ENEMIES.slime), elite: "fierce" });
  const HIT = ELITE_TONIC_CHANCE / 2;
  const MISS = 0.99;
  // the second draw picks one of the three: the last
  const LAST = 0.99;

  test("a hit leaves a tonic in place of the loot", () => {
    const p = settleWin(elite(), seq(LOOT_POTION, HIT, LAST, NO_DROP));
    expect(p.found).toEqual(["a VITAL TONIC"]);
    expect([GameState.inventory.vitalTonic, GameState.inventory.potion]).toEqual([1, 2]);
  });

  test("a miss leaves the loot as before, the elite's material doubled", () => {
    const p = settleWin(elite(), seq(LOOT_POTION, MISS, DROPS));
    expect(p.found).toEqual(["a POTION", "2 SLIME GEL"]);
    expect(GameState.inventory.vitalTonic + GameState.inventory.swiftTonic + GameState.inventory.luckTonic).toBe(0);
  });

  test("a bag full of that tonic leaves it behind, named", () => {
    GameState.inventory.vitalTonic = ITEM_CAPS.vitalTonic;
    const p = settleWin(elite(), seq(NO_LOOT, HIT, LAST, NO_DROP));
    expect(p.found).toEqual([]);
    expect(p.lost).toBe("VITAL TONIC");
  });

  test("a fight with no elite draws no tonic roll", () => {
    // seq throws on a draw past the two given
    expect(settleWin(win(ENEMIES.slime), seq(LOOT_POTION, DROPS)).found).toEqual(["a POTION", "a SLIME GEL"]);
  });

  test("a keeper's bout, an elite by force, draws none either: its draws as before the tonics", () => {
    // a seal's keeper or a nest's bout (Win.keeper): the loot roll then the material, no tonic draw between
    const p = settleWin({ ...elite(), keeper: true }, seq(LOOT_POTION, DROPS));
    expect(p.found).toEqual(["a POTION", "2 SLIME GEL"]);
    expect(GameState.inventory.vitalTonic + GameState.inventory.swiftTonic + GameState.inventory.luckTonic).toBe(0);
  });
});
