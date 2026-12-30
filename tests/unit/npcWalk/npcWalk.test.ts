import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { EventEmitter } from "node:events";
import {
  ARENA_POS,
  BLACKSMITH_POS,
  buildLevel,
  DUNGEON_PEDDLER_POS,
  FOREST_PEDDLER_POS,
  FOREST_POS,
  GAMBLER_POS,
  HUNTER_POS,
  MONSTER_ZONES,
  NPC_POS,
  SHOP_POS,
  SNOW_PEDDLER_POS,
  T_GRASS,
  T_PATH,
  T_TREE,
  TILE,
  VOLCANO_PEDDLER_POS,
} from "../../../src/levels";
import type { NpcLife } from "../../../src/npcSheets";
import { HEED_REACH, NpcStrolls } from "../../../src/npcWalk";
import { keeperStands, leavesWay, type Offset, pacing, type Route, strollRoutes } from "../../../src/strollGround";
import { framesMs, STROLL_SPEED, sheetWalk } from "../../../src/villagerSheets";

const at = (tx: number, ty: number): { x: number; y: number } => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });
const ends = (routes: Route[]): string[] => routes.map((r) => `${r[r.length - 1].dx},${r[r.length - 1].dy}`).sort();

describe("where a keeper may stroll", () => {
  test("each place once, by its shortest way, and along the row alone when it has no other", () => {
    const all = strollRoutes(() => true, 2, false);
    expect(all.length).toBe(12);
    expect(new Set(ends(all)).size).toBe(12);
    for (const r of all) expect(r.length).toBe(Math.abs(r[r.length - 1].dx) + Math.abs(r[r.length - 1].dy));
    expect(ends(strollRoutes(() => true, 2, true))).toEqual(["-1,0", "-2,0", "1,0", "2,0"]);
  });

  test("never through what is shut", () => {
    expect(ends(strollRoutes(({ dx }) => dx !== 1, 2, true))).toEqual(["-1,0", "-2,0"]);
  });

  // a 9x7 lawn, the keeper in the middle of it
  const lawn = (): number[][] => Array.from({ length: 7 }, () => Array<number>(9).fill(T_GRASS));
  const home = at(4, 3);
  const free = { avoid: [], zones: [], labels: [] };

  test("on its own ground, off the map's edge, walls, zones, tags, props and the other spots", () => {
    const to = at(5, 3);
    const stands = (o: Partial<Parameters<typeof keeperStands>[3]>): boolean =>
      keeperStands(to.x, to.y, home, { level: lawn(), ...free, ...o });
    expect(stands({})).toBe(true);
    for (const tile of [T_PATH, T_TREE]) {
      const level = lawn();
      level[3][5] = tile;
      expect(stands({ level })).toBe(false);
    }
    expect(stands({ avoid: [at(6, 3)] })).toBe(false);
    expect(stands({ avoid: [at(7, 3)] })).toBe(true);
    expect(stands({ zones: [{ cx: 7 * TILE, cy: 3 * TILE, w: 2 * TILE, h: 2 * TILE, count: 1 }] })).toBe(false);
    expect(stands({ labels: [{ x: to.x - 40, y: to.y - 30, w: 80, h: 24 }] })).toBe(false);
    expect(stands({ solid: [{ x: to.x + 30, y: to.y + 16, width: 40, height: 32 }] })).toBe(false);
    expect(keeperStands(at(0, 3).x, to.y, home, { level: lawn(), ...free })).toBe(false);
  });

  test("its own tag two glyphs off the next on the line", () => {
    const to = at(5, 3);
    const tag = { x: -50, y: -60, w: 100, h: 26 };
    const next = (gap: number) => [{ x: to.x + 50 + gap, y: to.y - 60, w: 100, h: 26 }];
    expect(keeperStands(to.x, to.y, home, { level: lawn(), ...free, tag, labels: next(39) })).toBe(false);
    expect(keeperStands(to.x, to.y, home, { level: lawn(), ...free, tag, labels: next(41) })).toBe(true);
  });

  test("the town's seven have a place to go to at their own spots", () => {
    const level = buildLevel();
    // the GUARD four tiles in from the FOREST's way out (TownScene create)
    const guard = { x: FOREST_POS.x - 4 * TILE, y: FOREST_POS.y };
    const spots = [NPC_POS, SHOP_POS, guard, HUNTER_POS, GAMBLER_POS, ARENA_POS, BLACKSMITH_POS];
    for (const spot of spots) {
      const avoid = spots.filter((s) => s !== spot);
      const routes = strollRoutes(
        ({ dx, dy }: Offset) =>
          keeperStands(spot.x + dx * TILE, spot.y + dy * TILE, spot, { level, avoid, zones: MONSTER_ZONES, labels: [] }),
        2,
        false,
      );
      expect(routes.length).toBeGreaterThan(0);
    }
  });

  test("the PEDDLER paces a tile in every field", () => {
    // not east in the cave: his tag went under the touch menu on the way in
    expect(ends(pacing("dungeon", DUNGEON_PEDDLER_POS, false))).toEqual(["-1,0", "0,-1", "0,1"]);
    expect(ends(pacing("forest", FOREST_PEDDLER_POS, false))).toEqual(["-1,0", "0,-1", "0,1", "1,0"]);
    expect(ends(pacing("snow", SNOW_PEDDLER_POS, false))).toEqual(["-1,0", "0,-1", "0,1"]);
    expect(ends(pacing("volcano", VOLCANO_PEDDLER_POS, false))).toEqual(["0,1"]);
    // half of one where no whole one is open: along his row alone there
    expect(ends(pacing("volcano", VOLCANO_PEDDLER_POS, true))).toEqual(["-0.5,0"]);
  });

  test("a solid keeper never shuts a way", () => {
    // two rooms joined by a door one tile wide, then by one of two
    const rooms = lawn();
    for (let y = 0; y < 7; y++) rooms[y][4] = T_TREE;
    rooms[3][4] = T_GRASS;
    expect(leavesWay(rooms, [[4, 3]])).toBe(false);
    expect(leavesWay(rooms, [[2, 3]])).toBe(true);
    rooms[4][4] = T_GRASS;
    expect(leavesWay(rooms, [[4, 3]])).toBe(true);
    expect(
      leavesWay(rooms, [
        [4, 3],
        [4, 4],
      ]),
    ).toBe(false);
  });
});

describe("a stroll", () => {
  // the scene's update stepped by hand, the life's pictures noted, every die at its middle
  const TALK = 120;
  let events: EventEmitter;
  let hero: { x: number; y: number };
  let busy: boolean;
  let acting: boolean;
  let rested: boolean;
  let shown: string | null;
  let sprite: { x: number; y: number; flipX: boolean };
  let shadow: { x: number; y: number };
  let strolls: NpcStrolls;
  let dice: ReturnType<typeof spyOn>;
  let still: boolean;
  const had = Object.getOwnPropertyDescriptor(globalThis, "window");
  const FAR = { x: 9999, y: 9999 };
  const run = (ms: number, each?: () => void): void => {
    for (let t = 0; t < ms; t += 16) {
      events.emit("update", t, 16);
      each?.();
    }
  };

  beforeEach(() => {
    dice = spyOn(Math, "random").mockReturnValue(0.5);
    events = new EventEmitter();
    still = false;
    Object.defineProperty(globalThis, "window", { configurable: true, value: { matchMedia: () => ({ matches: still }) } });
    hero = { ...FAR };
    busy = false;
    acting = false;
    rested = true;
    shown = null;
    sprite = { x: 500, y: 300, flipX: false };
    shadow = { x: 500, y: 328 };
    const moving = Object.assign(sprite, {
      setPosition: (x: number, y: number) => Object.assign(sprite, { x, y }),
      setFlipX: (flipX: boolean) => Object.assign(sprite, { flipX }),
    });
    const life = {
      walk: (_: unknown, step: { texture: string } | null) => {
        shown = step?.texture ?? null;
      },
      acting: () => acting,
      rested: () => rested,
    };
    strolls = new NpcStrolls(
      { events } as unknown as Phaser.Scene,
      life as unknown as NpcLife,
      () => hero,
      () => busy,
    );
    const names = ["down", "up", "left"].flatMap((way) => [0, 1, 2, 3, 4, 5, 6].map((i) => `${way}${i}`));
    const walk = sheetWalk("elderWalk", names, [48, 72], 8, framesMs(8));
    if (!walk) throw new Error("no walk");
    strolls.add(moving as unknown as Phaser.GameObjects.Sprite, {
      walk: { ...walk, speed: STROLL_SPEED },
      talk: TALK,
      carried: [shadow],
      routes: () => [
        [
          { dx: 1, dy: 0 },
          { dx: 2, dy: 0 },
        ],
      ],
    });
  });
  afterEach(() => {
    dice.mockRestore();
    if (had) Object.defineProperty(globalThis, "window", had);
    else Reflect.deleteProperty(globalThis, "window");
  });

  // the first wait is 3.3s at the dice's middle
  const outTo = (x: number): void => {
    for (let i = 0; i < 2000 && sprite.x < x; i++) run(16);
    expect(sprite.x).toBeGreaterThanOrEqual(x);
  };

  test("waits, walks out in its steps, stands, and comes back to its very place, its shadow with it", () => {
    run(2000);
    expect(sprite.x).toBe(500);
    outTo(540);
    expect(shown).toMatch(/^elderWalk-left[1-6]$/);
    expect(sprite.flipX).toBe(true);
    // the rest of the way out, 2.1s there and the way back, short of the next stroll
    let far = 0;
    run(12000, () => {
      far = Math.max(far, sprite.x);
      expect(shadow.x).toBe(sprite.x);
      if (sprite.x > 500 && sprite.x < far && shown) expect(sprite.flipX).toBe(false);
    });
    expect(far).toBe(500 + 2 * TILE);
    expect(sprite.x).toBe(500);
    expect(shown).toBeNull();
  });

  test("goes at the villagers' stroll", () => {
    outTo(510);
    const x = sprite.x;
    run(1000);
    expect(sprite.x - x).toBeCloseTo(STROLL_SPEED * 1.008, 0);
  });

  test("sets out with a foot lifted, its steps in order, and no picture flashes by before it stands", () => {
    const runs: Array<{ key: string | null; frames: number }> = [];
    run(20000, () => {
      const last = runs[runs.length - 1];
      if (last?.key === shown) last.frames++;
      else runs.push({ key: shown, frames: 1 });
    });
    const stands = runs.flatMap((r, i) => (r.key === null ? [i] : []));
    expect(stands.length).toBeGreaterThan(2);
    stands.slice(0, -1).forEach((from, n) => {
      const walked = runs.slice(from + 1, stands[n + 1]);
      expect(walked[0].key).toBe("elderWalk-left3");
      walked.forEach(({ key, frames }, i) => {
        expect(key).toBe(`elderWalk-left${((i + 2) % 6) + 1}`);
        // 8 frames a picture; the last at the least what LAST_STEP_MS spares it
        expect(frames).toBeGreaterThanOrEqual(3);
      });
    });
  });

  test("stopped by a hero, it sets out again from the first picture", () => {
    outTo(540);
    hero = { x: sprite.x - 100, y: 300 };
    run(100);
    hero = { ...FAR };
    for (let i = 0; i < 200 && !shown; i++) run(16);
    expect(shown).toBe("elderWalk-left3");
  });

  test("stops for a hero by it, turned to them, and goes on once they are gone", () => {
    outTo(540);
    const x = sprite.x;
    hero = { x: x - TALK - HEED_REACH + 5, y: 300 };
    run(3000);
    expect(sprite.x).toBe(x);
    expect(shown).toBeNull();
    // to the hero at its left as drawn, to one at its right mirrored
    expect(sprite.flipX).toBe(false);
    hero = { x: x + 100, y: 300 };
    run(100);
    expect(sprite.flipX).toBe(true);
    hero = { ...FAR };
    run(400);
    expect(sprite.x).toBe(x);
    run(2000);
    expect(sprite.x).toBeGreaterThan(x);
  });

  test("is called back by a hero at its place", () => {
    outTo(500 + 2 * TILE);
    hero = { x: 500 - 100, y: 300 };
    run(1000);
    expect(sprite.x).toBeLessThan(500 + 2 * TILE);
    // and no nearer than it heeds them
    run(9000);
    expect(sprite.x).toBeLessThanOrEqual(hero.x + TALK + HEED_REACH);
    expect(sprite.x).toBeGreaterThan(500);
  });

  test("called back half way out, it does not run on to the far end first", () => {
    outTo(520);
    // by its place, over its heed from where it is now
    hero = { x: 500 - 155, y: 300 };
    let far = 0;
    run(600, () => {
      far = Math.max(far, sprite.x);
    });
    expect(far).toBeLessThan(522);
    expect(sprite.x).toBeLessThan(520);
  });

  test("stands still under a panel, a talk or a way out", () => {
    outTo(540);
    const x = sprite.x;
    busy = true;
    run(5000);
    expect(sprite.x).toBe(x);
    expect(shown).toBeNull();
  });

  test("ends its own act before it walks on", () => {
    acting = true;
    run(20000);
    expect(sprite.x).toBe(500);
    acting = false;
    run(5000);
    expect(sprite.x).toBeGreaterThan(500);
  });

  test("sets out, and goes on from a stop, once breathed in", () => {
    rested = false;
    run(20000);
    expect(sprite.x).toBe(500);
    rested = true;
    outTo(540);
    const x = sprite.x;
    // on its feet its life has no breath to wait for
    rested = false;
    run(200);
    expect(sprite.x).toBeGreaterThan(x);
    busy = true;
    run(100);
    busy = false;
    const stopped = sprite.x;
    run(1000);
    expect(sprite.x).toBe(stopped);
    rested = true;
    run(200);
    expect(sprite.x).toBeGreaterThan(stopped);
  });

  test("is put back at its place for the map editor, and lives where that sets it down", () => {
    outTo(540);
    strolls.goHome();
    expect([sprite.x, sprite.y, shadow.x, shadow.y]).toEqual([500, 300, 500, 328]);
    sprite.x = 700;
    shadow.x = 700;
    strolls.settle();
    expect(strolls.spots(sprite as unknown as Phaser.GameObjects.Sprite)).toEqual([
      { x: 700, y: 300 },
      { x: 700 + 2 * TILE, y: 300 },
    ]);
  });

  test("stays at its place where the OS asks for less motion", () => {
    outTo(540);
    still = true;
    run(20000);
    expect(sprite.x).toBe(500);
  });

  test("is gone with its scene", () => {
    events.emit("shutdown");
    expect(events.listenerCount("update")).toBe(0);
  });
});
