import type Phaser from "phaser";
import { TILE } from "./levels";
import { type NpcLife, type NpcWalk, reducedMotion, turnTo } from "./npcSheets";
import { stepped } from "./stepWatch";
import type { Offset, Route } from "./strollGround";
import { FIRST_STEP, LAST_STEP_MS, type VillagerWay } from "./villagerSheets";

// The keepers' few steps (the town's seven, TownScene addNpc, and the
// field's PEDDLER, ui/Peddler.ts): each stands at its place a while, walks a
// tile or two from it, stands there a moment and walks back the way it came.
// Nothing is saved: a scene built again has them all at their places.
//
// - A hero HEED_REACH past the reach of its talk stops it where it is and
//   turns it to them, so nobody has to run after a keeper to talk; and one
//   near its place while it is off it calls it back there.
// - It stands still under any panel, talk or way out (`busy`), and at its
//   place under the OS's reduced-motion setting.
// - Where it may go is asked again at each stroll (strollGround.ts), so
//   ground painted over in the map editor holds.

// how long a keeper stands at its place between two strolls, and at the far
// end of one; the first after the scene is built sooner, so a town just
// entered has somebody on the move in its first seconds
const HOME_MS = [5000, 12000] as const;
const AWAY_MS = [1200, 3000] as const;
const FIRST_MS = [600, 6000] as const;
// a beat between a hero leaving and its walking on
const RESUME_MS = 700;
// the reach of a keeper's heed past its talk's, and how much further the
// hero has to go to lose it (stood on the line, it started and stopped)
export const HEED_REACH = 40;
const HEED_SLACK = 32;
// a frame no longer than this counts (the scene's first is its whole load)
const MAX_STEP_MS = 50;

const between = ([min, max]: readonly [number, number]): number => min + Math.random() * (max - min);

interface Stroller {
  sprite: Phaser.GameObjects.Sprite;
  walk: NpcWalk;
  /** px from the hero within which its Z reaches it, HEED_REACH on */
  heed: number;
  routes: (home: { x: number; y: number }) => Route[];
  moved?: () => void;
  home: { x: number; y: number };
  // what goes with it (its shadow, a tag of its own), by how far off it stands
  carried: Array<{ obj: { x: number; y: number }; dx: number; dy: number }>;
  // the way it is on, from its place out (the first its place), the point of
  // it last stood on, and which way along it: 0 while it stands
  route: Offset[];
  at: number;
  going: -1 | 0 | 1;
  /** whether it stands, on its way or not, in its life's pictures */
  standing: boolean;
  wait: number;
  heeding: boolean;
  way: VillagerWay;
  frame: number;
  frameMs: number;
}

/** What one keeper strolls with (NpcStrolls.add). */
export interface StrollOptions {
  walk: NpcWalk;
  /** the reach of its talk, px */
  talk: number;
  /** the ways it may take now from its place (strollRoutes) */
  routes: (home: { x: number; y: number }) => Route[];
  /** what is drawn with it and goes with it */
  carried: Array<{ x: number; y: number }>;
  /** run after each move (a body of its own to bring along) */
  moved?: () => void;
}

/** The keepers' strolls, run on the scene's update and gone with the scene; their pictures shown through their life (npcSheets.ts NpcLife). */
export class NpcStrolls {
  private strollers: Stroller[] = [];
  private readonly life: NpcLife;
  private readonly hero: () => { x: number; y: number };
  private readonly busy: () => boolean;

  constructor(scene: Phaser.Scene, life: NpcLife, hero: () => { x: number; y: number }, busy: () => boolean) {
    this.life = life;
    this.hero = hero;
    this.busy = busy;
    const tick = (_time: number, delta: number): void => this.update(Math.min(delta, MAX_STEP_MS));
    scene.events.on("update", tick);
    scene.events.once("shutdown", () => {
      scene.events.off("update", tick);
      this.strollers = [];
    });
  }

  /** `sprite`, a keeper in its place and alive (NpcLife.add), strolls from now. */
  add(sprite: Phaser.GameObjects.Sprite, o: StrollOptions): void {
    this.strollers.push({
      sprite,
      walk: o.walk,
      heed: o.talk + HEED_REACH,
      routes: o.routes,
      moved: o.moved,
      home: { x: sprite.x, y: sprite.y },
      carried: o.carried.map((obj) => ({ obj, dx: obj.x - sprite.x, dy: obj.y - sprite.y })),
      route: [{ dx: 0, dy: 0 }],
      at: 0,
      going: 0,
      standing: true,
      wait: between(FIRST_MS),
      heeding: false,
      way: "left",
      frame: FIRST_STEP,
      frameMs: 0,
    });
  }

  /** Every place a keeper may stand on a stroll of its, its own first, in px. */
  spots(sprite: Phaser.GameObjects.Sprite): Array<{ x: number; y: number }> {
    const s = this.strollers.find((o) => o.sprite === sprite);
    if (!s) return [{ x: sprite.x, y: sprite.y }];
    return [s.home, ...s.routes(s.home).map((route) => this.point(s, route[route.length - 1]))];
  }

  /** Everyone at their place, at once (the map editor opening, which moves them by it). */
  goHome(): void {
    for (const s of this.strollers) this.reset(s);
  }

  /** Where each stands now is its place from now on (the map editor moved some, all of them at home). */
  settle(): void {
    for (const s of this.strollers) s.home = { x: s.sprite.x, y: s.sprite.y };
  }

  private update(delta: number): void {
    if (this.strollers.length === 0) return;
    const still = reducedMotion();
    const busy = this.busy();
    const hero = this.hero();
    for (const s of this.strollers) {
      if (still) {
        if (s.at > 0 || s.going !== 0) this.reset(s);
        continue;
      }
      if (busy) {
        this.stand(s);
        continue;
      }
      const reach = (p: { x: number; y: number }): number => Math.hypot(hero.x - p.x, hero.y - p.y);
      s.heeding = reach(s.sprite) <= s.heed + (s.heeding ? HEED_SLACK : 0);
      if (s.heeding) {
        this.stand(s);
        turnTo(s.sprite, hero.x, true);
        s.wait = Math.max(s.wait, RESUME_MS);
        continue;
      }
      // out of its own act first
      if (this.life.acting(s.sprite)) continue;
      // stopped on its way by a hero now gone: a beat, then on
      if (s.going !== 0 && s.wait > 0) {
        s.wait -= delta;
        continue;
      }
      // someone at its place while it is off it: back, from wherever it is
      if ((s.at > 0 || s.going > 0) && reach(s.home) <= s.heed) this.turnBack(s);
      if (s.going === 0) {
        s.wait -= delta;
        if (s.wait > 0) continue;
      }
      // off from its breath in alone, whose head the walk's is level with
      if (s.standing && !this.life.rested(s.sprite)) continue;
      if (s.going === 0) this.setOut(s);
      if (s.going !== 0) this.step(s, delta);
    }
  }

  // off on a stroll from its place, or back to it from the far end
  private setOut(s: Stroller): void {
    s.wait = 0;
    if (s.at > 0) {
      s.going = -1;
      return;
    }
    const routes = s.routes(s.home);
    const route = routes[Math.floor(Math.random() * routes.length)];
    if (!route) {
      s.wait = between(HOME_MS);
      return;
    }
    s.route = [{ dx: 0, dy: 0 }, ...route];
    s.going = 1;
  }

  private turnBack(s: Stroller): void {
    // on the way out it is short of the next point: that one is behind it now
    if (s.going > 0) s.at++;
    s.going = -1;
    s.wait = 0;
  }

  private step(s: Stroller, delta: number): void {
    const to = this.point(s, s.route[s.at + s.going]);
    const { sprite, walk } = s;
    const [dx, dy] = [to.x - sprite.x, to.y - sprite.y];
    const left = Math.hypot(dx, dy);
    const move = (walk.speed * delta) / 1000;
    const end = s.going < 0 ? 0 : s.route.length - 1;
    // about to stand: the picture it is in to the end
    const ending = s.at + s.going === end && left - move < (walk.speed * LAST_STEP_MS) / 1000;
    if (left > 0) s.way = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
    if (left <= move) {
      this.place(s, to);
      s.at += s.going;
      if (s.at === end) {
        s.going = 0;
        s.wait = between(end === 0 ? HOME_MS : AWAY_MS);
        this.stand(s);
        return;
      }
    } else this.place(s, { x: sprite.x + (dx / left) * move, y: sprite.y + (dy / left) * move });
    const way = walk.ways[s.way];
    s.standing = false;
    this.life.walk(sprite, { texture: way.steps[s.frame % way.steps.length], originY: walk.originY });
    sprite.setFlipX(way.flip);
    stepped(sprite, s.frame % way.steps.length, way.steps.length, "folk");
    s.frameMs += delta;
    for (; !ending && s.frameMs >= walk.frameMs; s.frameMs -= walk.frameMs) s.frame = (s.frame + 1) % way.steps.length;
  }

  // standing, its next steps to set out from the first picture anew
  private stand(s: Stroller): void {
    s.standing = true;
    s.frame = FIRST_STEP;
    s.frameMs = 0;
    this.life.walk(s.sprite, null);
    stepped(s.sprite, -1, 0, "folk");
  }

  private point(s: Stroller, at: Offset): { x: number; y: number } {
    return { x: s.home.x + at.dx * TILE, y: s.home.y + at.dy * TILE };
  }

  private place(s: Stroller, at: { x: number; y: number }): void {
    s.sprite.setPosition(at.x, at.y);
    for (const { obj, dx, dy } of s.carried) {
      obj.x = at.x + dx;
      obj.y = at.y + dy;
    }
    s.moved?.();
  }

  private reset(s: Stroller): void {
    s.at = 0;
    s.going = 0;
    s.wait = between(HOME_MS);
    this.stand(s);
    this.place(s, s.home);
  }
}
