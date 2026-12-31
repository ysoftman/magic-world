import Phaser from "phaser";
import { econDay, GameState } from "../gameState";
import { type MonsterZone, TILE } from "../levels";
import { faceByHeading, type MapLook, mapLook, stepOn } from "../monsterWalk";
import { omenRunner } from "../omen";
import { FIELD_TOAST_Y, retroStyle, showToast } from "../pixelart";
import { hopUnlessWalking, isWalkableCell } from "../sceneCommon";
import { fieldStance } from "../sheetMonsters";
import { bitsOf } from "./bits";
import { calm, soft } from "./fxKit";
import { burst, markUp, setOff } from "./momentFx";
import { stand } from "./standing";

// A runner: now and then a field's jackpot monster (the cave's CURSED GOBLIN,
// the forest's SILVER WASP, the snow field's AURORA MOTH, the volcano's GILDED
// IMP, which is met no other way) stands out in the
// open, away from the monster zones, where the hero can see it. It idles
// until the hero comes within NOTICE, then runs — "!" over its head — and
// the hero has FLEE_MS to run it down before it is gone. Touching it is the
// fight (the scene's own startBattle), the jackpot's ordinary one.
//
// The chase. It runs cell to cell over the same walkable grid the hero
// walks, always to the neighbour farthest from the hero, at its field's speed: faster
// than the hero along a row or a column (240) and slower than the hero's
// diagonal (339), so it is not caught by following it but by cutting its
// corners and by the walls it has to turn along. It knows nothing of dead
// ends, so it can be driven into one. The monster zones are open to it and
// their roamers still start their own fights, which ends the chase (the
// field is built again after a fight): the short way to it is not always the
// one to take. No random fight starts while it runs (fleeing(), the scenes'
// checkEncounter): a chase lost to a dice roll was nobody's fault.
//
// The speed was set by a bot that only ever walks straight at it, from 5
// cells off (headless, the cave, the forest and the snow field in turn): at
// 200-270 it caught every one within 1.2-4.4s of the "!", at 310 four of
// nine, at 290 six of eleven in 1.1-4.9s, the rest gone at the 10s. A player
// who heads it off does better than the bot. The volcano's lava leaves fewer
// ways to run: at 290 the bot caught eleven of twelve there, at 320 six of
// nine, so the volcano's runs at 320 (RUNNER_FIELDS).
//
// How often, and what it pays. On arrival RUNNER_ARRIVAL_CHANCE, the same
// everywhere (a field is entered a few times an hour); back from a fight the
// field's own `back`, set so that every runner caught is about 15% on top of
// the field's hunt, half of them caught 7-8%. At ~132 fights an hour, the
// grass's average fight (no win streak) and ~0.3 arrivals' runners an hour:
//   cave     7.3G x 132 =  960G an hour, CURSED GOBLIN 108G, 0.8% -> 1.4 an hour, 150G (15%)
//   forest  22.8G        = 3010G,         SILVER WASP   168G, 1.8% -> 2.7,          450G (15%)
//   snow      49G        = 6470G,         AURORA MOTH   456G, 1.3% -> 2.0,          920G (14%)
//   volcano 62.3G        = 8220G,         GILDED IMP    528G, 1.5% -> 2.3,         1200G (15%)
// One chance for all (2.5%) paid 37% in the cave and, with the GILDED IMP at
// the other jackpots' x12 gold (792G), 30% in the volcano. Worked out, not run
// through the balance sim. The jackpots' own 3.5% among their kind's roamers
// stays as it was.
export const RUNNER_ARRIVAL_CHANCE = 0.12;
// ...and while the BOUNTY BOARD's CATCH A RUNNER is still open (bounties.ts):
// at 12% the bounty was best done by walking in and out of a field's gate
// (eight times on average) until one stood there. At 50% it is two. It ends
// with the catch, so it is one runner more on the day in fourteen that posts
// the bounty: under 1% on the table above.
export const RUNNER_WANTED_CHANCE = 0.5;
// A field's CALM DAY (omen.ts OMEN_CALM_RUNNER) brings one on 30% of the walks
// in, that day and that field only: one day in four in one field of those
// open, about +0.2 runners a walk in there, against a day's hunt halved by
// the same omen. Under the table's 15% either way.
const runnerWanted = (): boolean => {
  const b = GameState.bounty;
  return !!b && b.kind === "runner" && !b.claimed && b.day === econDay() && GameState.runnersCaught - (b.snap ?? 0) < b.need;
};
export type RunnerRegion = "dungeon" | "forest" | "snow" | "volcano";
// `back`: the chance on a return from a fight; `speed`: its run, px a second
export const RUNNER_FIELDS: Record<RunnerRegion, { back: number; speed: number }> = {
  dungeon: { back: 0.008, speed: 290 },
  forest: { back: 0.018, speed: 290 },
  snow: { back: 0.013, speed: 290 },
  volcano: { back: 0.015, speed: 320 },
};

const NOTICE = 3 * TILE;
const IDLE_SPEED = 60;
const FLEE_MS = 10000;
// spawned this many cells or more (either axis) from the hero, so it is
// found by walking, and its own 3 from a way out
const SPAWN_CLEAR = 6;
const EXIT_CLEAR = 3;
const ALARM_MS = 700;
// It shines, in its kind's own colour: a twinkle off it now and then while it
// idles, so it catches the eye across the field, a trail of them as it runs,
// and over its last LATE_MS it blinks, the chase about to be lost.
const SHINE: Record<RunnerRegion, number> = { dungeon: 0xd3a6ff, forest: 0xdcecff, snow: 0x8ff5d6, volcano: 0xffdf6b };
const IDLE_SHINE_MS = 620;
const TRAIL_MS = 48;
const LATE_MS = 2500;
// under three blinks a second
const BLINK_MS = 180;

// Its picture follows the same facing rule as roamers (sceneCommon.faceByHeading):
// down/up/side frames when present and same-sized, otherwise mirrored base.

type Point = { x: number; y: number };
type Cell = [number, number];

const cellOf = (p: Point): Cell => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];
const centre = ([tx, ty]: Cell): Point => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });
const STEPS: Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export interface RunnerOpts {
  // which field's odds and speed (RUNNER_FIELDS)
  region: RunnerRegion;
  // back from a fight rather than arriving
  back: boolean;
  // cells solid without being solid tiles (the shrine)
  walls: readonly Point[];
  // the ways out: it neither spawns near one nor runs onto its cell
  exits: readonly Point[];
  // it spawns outside these (and a tile round them); it may run through
  zones: readonly MonsterZone[];
  // a panel, a talk or a scene change: it stands
  paused: () => boolean;
  // the hero has run it down: the scene starts its fight, true if it began.
  // `fleeing`: it had seen the hero and was running (an AMBUSH's opening)
  caught: (fleeing: boolean) => boolean;
}

export class FieldRunner {
  private scene: Phaser.Scene;
  private hero: Point;
  private sprite: Phaser.Physics.Arcade.Sprite;
  // where it may run, and where it idles: clear of the monster zones, so it
  // never strolls into a pack or a boss's lair before anyone has seen it
  private open: (tx: number, ty: number) => boolean;
  private calm: (tx: number, ty: number) => boolean;
  private paused: () => boolean;
  private runSpeed: number;
  private target: Point;
  private wait = 800;
  private alarmed = false;
  private fleeMs = 0;
  private gone = false;
  private tagged = false;
  private readonly shine: number;
  private shineIn = 300;
  // its picture (turn): same rule/state as field roamers
  private look: MapLook;

  /** A runner drawn as `texture`, by its field's odds and if the field has a place for one; else null. */
  static roll(
    scene: Phaser.Scene,
    hero: Phaser.Physics.Arcade.Sprite,
    level: readonly (readonly number[])[],
    texture: string,
    opts: RunnerOpts,
  ): FieldRunner | null {
    // the bounty's odds or a CALM DAY's (omen.ts), whichever is more: they
    // are two reasons one runner should be there, not two runners
    const arrival = Math.max(runnerWanted() ? RUNNER_WANTED_CHANCE : RUNNER_ARRIVAL_CHANCE, omenRunner());
    if (Math.random() >= (opts.back ? RUNNER_FIELDS[opts.region].back : arrival)) return null;
    const blocked = new Set([...opts.walls, ...opts.exits].map((p) => cellOf(p).join(",")));
    const open = (tx: number, ty: number): boolean => isWalkableCell(level, tx, ty) && !blocked.has(`${tx},${ty}`);
    // every cell the hero can walk to
    const [hx, hy] = cellOf(hero);
    const reached = new Set([`${hx},${hy}`]);
    const queue: Cell[] = [[hx, hy]];
    const spots: Cell[] = [];
    const inZone = (p: Point): boolean =>
      opts.zones.some((z) => Math.abs(p.x - z.cx) <= z.w / 2 + TILE && Math.abs(p.y - z.cy) <= z.h / 2 + TILE);
    while (queue.length > 0) {
      const [x, y] = queue.pop() as Cell;
      const far = Math.max(Math.abs(x - hx), Math.abs(y - hy)) >= SPAWN_CLEAR;
      const byExit = opts.exits.some((p) => Math.max(Math.abs(cellOf(p)[0] - x), Math.abs(cellOf(p)[1] - y)) <= EXIT_CLEAR);
      if (far && !byExit && !inZone(centre([x, y]))) spots.push([x, y]);
      for (const [dx, dy] of STEPS) {
        const k = `${x + dx},${y + dy}`;
        if (!reached.has(k) && open(x + dx, y + dy)) {
          reached.add(k);
          queue.push([x + dx, y + dy]);
        }
      }
    }
    if (spots.length === 0) return null;
    const calm = (tx: number, ty: number): boolean => open(tx, ty) && !inZone(centre([tx, ty]));
    return new FieldRunner(scene, hero, texture, centre(spots[Math.floor(Math.random() * spots.length)]), open, calm, opts);
  }

  private constructor(
    scene: Phaser.Scene,
    hero: Phaser.Physics.Arcade.Sprite,
    texture: string,
    at: Point,
    open: (tx: number, ty: number) => boolean,
    calm: (tx: number, ty: number) => boolean,
    opts: RunnerOpts,
  ) {
    this.scene = scene;
    this.hero = hero;
    this.open = open;
    this.calm = calm;
    this.paused = opts.paused;
    this.runSpeed = RUNNER_FIELDS[opts.region].speed;
    this.shine = SHINE[opts.region];
    this.target = at;
    this.look = mapLook(scene, texture);
    // a roamer in every way but where it goes: its depth, hit box and walk
    this.sprite = stand(scene, scene.physics.add.sprite(at.x, at.y, texture), fieldStance(scene, texture).feet);
    // about the texture's middle, as addRoamer sets it: 12, 32 on the 64px
    // grids, and where a sprite sheet's cell of another size would have it
    this.sprite.body?.setSize(40, 24).setOffset(this.sprite.width / 2 - 20, this.sprite.height / 2);
    hopUnlessWalking(scene, this.sprite);
    scene.physics.add.overlap(hero, this.sprite, () => {
      if (this.gone || this.paused()) return;
      // run down: the BOUNTY BOARD's CATCH A RUNNER counts it (bounties.ts),
      // once, whatever becomes of the fight, but only when the fight began.
      // The scene may refuse (it is already fading out): counted first, a
      // touch in the grace after a chest or a prayer filled the bounty with
      // no fight, and the runner ran on.
      // One caught as it flees is caught from behind: the fight opens on the
      // hero's FIRST STRIKE (sceneCommon firstStrike's AMBUSH), the chase's
      // own prize. One walked into before it has noticed is met as any foe.
      if (!opts.caught(this.alarmed) || this.tagged) return;
      this.tagged = true;
      GameState.runnersCaught += 1;
      this.scatter(14, 210);
      burst(scene, (this.sprite.x + hero.x) / 2, (this.sprite.y + hero.y) / 2 - 4, 1);
    });
    const onUpdate = (_time: number, delta: number): void => {
      this.step(delta);
      this.draw(delta);
      this.sparkle(delta);
    };
    scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate));
  }

  /** Running from the hero: the scene rolls no random fight meanwhile. */
  fleeing(): boolean {
    return this.alarmed && !this.gone;
  }

  // its picture for the way it is going this frame, as a roamer's is
  private draw(delta: number): void {
    const s = this.sprite;
    const v = s.body?.velocity;
    if (this.gone || !v) return;
    const speed = Math.hypot(v.x, v.y);
    if (speed > 0) faceByHeading(s, this.look, v.x / speed, v.y / speed);
    stepOn(s, this.look, speed > 0, (speed * delta) / 1000, delta);
  }

  private sparkle(delta: number): void {
    const s = this.sprite;
    if (this.gone || this.tagged || this.paused()) return;
    s.setAlpha(this.alarmed && FLEE_MS - this.fleeMs < LATE_MS && !soft() && Math.floor(this.fleeMs / BLINK_MS) % 2 ? 0.45 : 1);
    this.shineIn -= delta;
    if (this.shineIn > 0 || !this.scene.cameras.main.worldView.contains(s.x, s.y)) return;
    const running = this.alarmed && !calm();
    this.shineIn = running ? TRAIL_MS : IDLE_SHINE_MS * (calm() ? 3 : 0.7 + Math.random() * 0.6);
    const white = Math.random() < 0.35;
    bitsOf(this.scene).add({
      art: "twinkle",
      x: s.x + (Math.random() - 0.5) * (running ? 26 : 44),
      y: s.y + (running ? 12 : 0),
      z: Math.random() * 30,
      vz: running ? 14 : 0,
      ms: running ? 560 : 460,
      tint: white ? 0xffffff : this.shine,
      fade: 0,
      // a trail lies behind it and the hero; a gleam sits on it
      depth: running ? 9.9 : 10.6,
    });
  }

  // twinkles thrown off it all round
  private scatter(n: number, speed: number): void {
    const s = this.sprite;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      bitsOf(this.scene).add({
        art: "twinkle",
        x: s.x,
        y: s.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed * 0.8,
        drag: 4.5,
        ms: 420 + (i % 3) * 80,
        tint: i % 3 ? this.shine : 0xffffff,
        fade: 0,
      });
    }
  }

  private step(delta: number): void {
    if (this.gone) return;
    const s = this.sprite;
    if (this.paused()) {
      s.setVelocity(0, 0);
      return;
    }
    if (!this.alarmed && Math.hypot(this.hero.x - s.x, this.hero.y - s.y) < NOTICE) this.alarm();
    if (this.alarmed) {
      this.fleeMs += delta;
      if (this.fleeMs >= FLEE_MS) {
        this.escape();
        return;
      }
    }
    const dx = this.target.x - s.x;
    const dy = this.target.y - s.y;
    const dist = Math.hypot(dx, dy);
    const speed = this.alarmed ? this.runSpeed : IDLE_SPEED;
    if (dist > Math.max(2, (speed * delta) / 1000)) {
      s.setVelocity((dx / dist) * speed, (dy / dist) * speed);
      return;
    }
    // on its cell: the next one, at once when running, after a pause when not
    s.setPosition(this.target.x, this.target.y).setVelocity(0, 0);
    if (!this.alarmed) {
      this.wait -= delta;
      if (this.wait > 0) return;
      this.wait = 600 + Math.random() * 1200;
    }
    this.target = this.next();
    // off at once: a frame stood on every cell was a fifteenth of its speed
    const [nx, ny] = [this.target.x - s.x, this.target.y - s.y];
    const n = Math.hypot(nx, ny);
    if (n > 0) s.setVelocity((nx / n) * speed, (ny / n) * speed);
  }

  // The neighbour cell farthest from the hero when running (its own when
  // every way is nearer: cornered), any neighbour when idling
  private next(): Point {
    const [tx, ty] = cellOf(this.sprite);
    const around = STEPS.map(([dx, dy]): Cell => [tx + dx, ty + dy]);
    if (!this.alarmed) {
      const strolls = around.filter(([x, y]) => this.calm(x, y));
      return centre(strolls[Math.floor(Math.random() * strolls.length)] ?? [tx, ty]);
    }
    const ways = around.filter(([x, y]) => this.open(x, y));
    const from = (c: Cell): number => Math.hypot(centre(c).x - this.hero.x, centre(c).y - this.hero.y);
    let best: Cell = [tx, ty];
    // a little noise breaks ties, so it doesn't always turn the same way
    let far = from(best);
    for (const c of ways) {
      const d = from(c) + Math.random() * 8;
      if (d > far) {
        far = d;
        best = c;
      }
    }
    return centre(best);
  }

  private alarm(): void {
    this.alarmed = true;
    const s = this.sprite;
    const mark = this.scene.add
      .pixelText(s.x, s.y - 40, "!", retroStyle(6, "#fde047"))
      .setOrigin(0.5, 1)
      .setStroke("#1a1028", 4)
      .setDepth(11);
    markUp(this.scene, mark, "shy");
    const [dx, dy] = [s.x - this.hero.x, s.y - this.hero.y];
    const d = Math.hypot(dx, dy) || 1;
    setOff(this.scene, s.x, s.y + 24, dx / d, dy / d, "shy", false);
    const follow = (): void => {
      mark.setPosition(s.x, s.y - 40);
    };
    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
    const drop = (): void => {
      this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow);
      mark.destroy();
    };
    const timer = this.scene.time.delayedCall(ALARM_MS, drop);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      timer.remove();
      this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow);
    });
  }

  // out of time: it is gone, and says so (a status line: no "!")
  private escape(): void {
    this.gone = true;
    const s = this.sprite;
    s.setVelocity(0, 0);
    if (s.body) s.body.enable = false;
    // up and away, a puff where it stood
    this.scene.tweens.add({
      targets: s,
      alpha: 0,
      y: s.y - 34,
      duration: 300,
      ease: "Quad.easeOut",
      onComplete: () => s.setVisible(false),
    });
    this.scatter(10, 130);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      bitsOf(this.scene).add({
        art: "dust",
        x: s.x + Math.cos(a) * 6,
        y: s.y + 16 + Math.sin(a) * 4,
        vx: Math.cos(a) * 95,
        vy: Math.sin(a) * 50,
        vz: 24,
        drag: 4.5,
        ms: 520,
        depth: 10.55,
      });
    }
    showToast(this.scene, "IT GOT AWAY", FIELD_TOAST_Y);
  }
}
