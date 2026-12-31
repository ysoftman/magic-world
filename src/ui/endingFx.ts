import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { dice } from "../fxPad";
import { ART_PX, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { type Season, seasonToday } from "../season";
import { addCells, cellOf, glintFrame, holdsStill, lightK, SHAPES, Sparks } from "./cells";
import { bakeDrift, DRIFT } from "./endingArt";
import { type EndingPicture, layEndingPicture } from "./endingPicture";
import { wakeEvening } from "./eveningFx";
import { dressLogo, GOLD, type Logo } from "./logoFx";
import { type Mote, Motes } from "./motes";
import { RISE_MS, type ShellKind, Shells } from "./shells";

// What moves on the endings, in step with their lines (EndingScene.ts), and
// goes on after the last of them for as long as the screen is up. The forest's:
// the golem's light goes back into the ground it was taken from, sun comes in
// under the trees, flowers open along the ground from where it fell, and with
// the last line snow blows in from the pass. The story's end: the drake's fire
// dies in its crater and its embers turn to gold, lamps are lit in the cottages
// (eveningFx.ts), the road is lit a land at a time, then lanterns go up among
// the fireworks while evening turns to night. Nothing bright is put
// behind a word: the shells keep to the columns beside the summary, and what
// drifts across a line gives up most of its light there.

/** When each line begins to show, ms: the scene's tweens and what is timed to them. */
export const ENDING_AT = { headline: 400, sub: 1200, summary: 2000, last: 3000, hint: 3600 };
export const EPILOGUE_AT = { headline: 400, sub: 1200, summary: 2000, road: 3000, last: 3800, note: 5000 };
// the last line, gilded from one end to the other
const GILD_MS = 1200;

// The columns beside the summaries, [x, y, w, h], the right ones their mirrors:
// under the sub, over the last line, 10px off every word. The forest's to
// x 278 (its widest summary row, a 12-glyph name, from 288) and y 216..478; the
// epilogue's to 330 (340) and 176..492.
const COLUMN = { ending: [0, 216, 278, 262], epilogue: [0, 176, 330, 316] } as const;
// how far a shell's grains go from where it breaks, px (shells.ts KINDS reach)
const SHELL_REACH = 92;
// Over the epilogue's columns, in the screen's two corners, is room for a small
// one: x 7..123 of the headline's 132, and under the version tag
const CORNER = { x: [62, 68], y: [100, 150], size: 0.6, share: 0.35, above: 136 } as const;
const SHELL_GAP_MS = { ending: [1900, 3600], epilogue: [900, 2000] } as const;

type Two = readonly [number, number];
const NIGHT_SHELLS: ReadonlyArray<readonly [ShellKind, Two]> = [
  ["peony", [0xff8a3c, 0xffd76a]],
  ["peony", [0xf53cd1, 0x8ee8ff]],
  ["willow", [0xffb648, 0xffb648]],
  ["ring", [0x33c4f2, 0xffe27a]],
  ["peony", [0x62d93a, 0xffffff]],
  ["ring", [0x9b5cf6, 0xff9ec4]],
  ["heart", [0xff5c8a, 0xff5c8a]],
];
// under the trees no shell goes up: seed heads come open among the ferns, in
// the colours of the ending's lines
const SEED_COLORS: readonly Two[] = [
  [0x7af0a0, 0xe8ffc0],
  [0x7fdcff, 0xe0fbff],
  [0xc4a6ff, 0xf2e6ff],
];

const between = Phaser.Math.Between;
const float = Phaser.Math.FloatBetween;
const pick = Phaser.Utils.Array.GetRandom as <T>(a: readonly T[]) => T;

export interface EndingFx {
  /** The words on the screen, for what drifts to go dim behind them. */
  words(lines: PixelText[]): void;
  /** `line` cast in gold, run in from its left at `at`: the last line of each ending. */
  gild(line: PixelText, key: string, at: number): void;
  /** The road travelled, lit a land at a time from `at`, each in its own colour. */
  road(line: PixelText, at: number): void;
}

export function addEndingFx(scene: Phaser.Scene, epilogue: boolean, popped: () => void): EndingFx {
  bakeDrift(scene);
  const still = holdsStill();
  const season = seasonToday();
  const ticks: Array<(ms: number) => void> = [];
  const boxes: Phaser.Geom.Rectangle[] = [];
  // Most of its light gone behind a word, and the way there eased
  const quiet = (x: number, y: number): number => {
    let k = 1;
    for (const b of boxes) {
      const d = Math.max(b.left - x, x - b.right, b.top - y, y - b.bottom);
      k = Math.min(k, Phaser.Math.Clamp(0.15 + d / 16, 0.15, 1));
    }
    return k;
  };

  const lights = new Motes(scene, 110, -6, "ADD", quiet);
  const things = new Motes(scene, 90, -5, "NORMAL", quiet);
  const sparks = new Sparks(scene, 60, 1);
  const picture = layEndingPicture(scene, epilogue, (key) => {
    if (epilogue) {
      ticks.push(wakeEvening(scene, key, lights));
      return;
    }
    ticks.push(...wakeForest(scene, season));
    if (!still) lightForest(lights, season);
  });
  ticks.push((ms) => {
    picture.tick(ms);
    lights.tick(ms);
    things.tick(ms);
    sparks.tick(ms);
  });
  if (!still) {
    if (epilogue) lightEvening(lights, things, picture);
    else blowSnow(things, season);
    ticks.push(addShells(scene, epilogue, picture, popped));
  }

  const tick = (_time: number, delta: number): void => {
    const ms = Math.min(delta, 100);
    for (const t of ticks) t(ms);
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, tick));

  return {
    words(lines) {
      for (const l of lines) {
        const b = l.getBounds();
        boxes.push(new Phaser.Geom.Rectangle(b.x - 6, b.y - 6, b.width + 12, b.height + 12));
      }
    },
    gild(line, key, at) {
      let logo: Logo | null = null;
      scene.time.delayedCall(at, () => {
        logo = dressLogo(scene, line, key, GOLD, [7000, 13000]);
        if (!logo) {
          scene.tweens.add({ targets: line, alpha: 1, duration: GILD_MS });
          return;
        }
        logo.reveal(GILD_MS, (x, y) => {
          // gold dust off the light's edge, up and back the way it came
          sparks.fly({
            x,
            y,
            vx: -between(10, 90),
            vy: -between(20, 110),
            gravity: 150,
            ms: between(350, 800),
            color: pick([0xffd166, 0xfff3c4, 0xff9f43]),
          });
        });
      });
      ticks.push((ms) => logo?.tick(ms));
    },
    road(line, at) {
      lightRoad(scene, line, at, sparks, still);
    },
  };
}

// ---- the forest -------------------------------------------------------------

// where the golem stood in the fight that led here (BattleScene's foe)
const FELL = { x: 960, y: 446 };
const FLOWERS: Record<Season, readonly string[]> = {
  spring: ["rose", "white", "gold"],
  summer: ["gold", "blue", "white"],
  autumn: ["gold", "red", "white"],
  winter: ["white", "blue", "white"],
};
const SUN: Record<Season, number> = { spring: 0xffeeb0, summer: 0xffe59a, autumn: 0xffd09a, winter: 0xd6ecff };

function lightForest(lights: Motes, season: Season): void {
  // what the golem was made of, let go: up from where it fell, then along the ground both ways
  lights.add(
    {
      from: 100,
      until: 2600,
      gap: [18, 42],
      make: () => ({
        x: FELL.x + between(-70, 70),
        y: FELL.y + between(-10, 8),
        vx: between(-16, 16),
        vy: -between(40, 130),
        ms: between(900, 1900),
        colors: [0xf2ffd0, 0x9dffb0, 0x4ade80, 0x1f8a55],
        scale: pick([2, 2, 4]),
        sway: between(3, 10),
        swayMs: between(700, 1400),
      }),
    },
    {
      from: 1300,
      until: 3000,
      gap: [16, 34],
      make: (n) => ({
        x: FELL.x + (n % 2 ? 1 : -1) * between(0, 60),
        y: between(442, 466),
        vx: (n % 4 === 1 ? 1 : -1) * between(260, 620),
        vy: -between(0, 8),
        ms: between(700, 1500),
        colors: [0xe8ffc0, 0x7af0a0],
        scale: 2,
      }),
    },
    // pollen in the light, and the fireflies that stay
    { from: 1600, gap: [160, 380], make: () => drifting(season === "winter" ? [0xe6f4ff] : [0xfff0b0, 0xffe27a]) },
    { from: 2400, gap: [300, 700], make: () => firefly(between(380, 640)) },
  );
}

// The wind off the pass: a gust with the line that tells of it, then what it leaves blowing
function blowSnow(things: Motes, season: Season): void {
  const flake = (fast: boolean): Mote => {
    const big = Math.random() < 0.3;
    return {
      x: GAME_WIDTH + between(0, 60),
      y: between(-60, GAME_HEIGHT - 60),
      vx: -(fast ? between(420, 900) : between(150, 320)),
      vy: fast ? between(40, 130) : between(30, 70),
      ms: fast ? between(1500, 2600) : between(4200, 7600),
      key: big ? DRIFT : SHAPES,
      frames: [big ? "flake" : "px"],
      scale: big ? ART_PX : pick([2, 2, 4]),
      colors: [0xeef9ff],
      alpha: float(0.45, 0.95),
      sway: between(4, 16),
      swayMs: between(900, 2200),
      fade: 0.08,
    };
  };
  things.add(
    { from: 3300, until: 5600, gap: [18, 46], make: () => flake(true) },
    { from: 5000, gap: [170, 420], make: () => flake(false) },
  );
  const leaf = season === "autumn" ? "amber" : season === "winter" ? null : "green";
  if (leaf)
    things.add(
      { from: 3400, until: 5400, gap: [60, 150], make: () => blown(leaf, between(500, 820)) },
      { from: 6500, gap: [2600, 6000], make: () => blown(leaf, between(180, 300)) },
    );
}

const blown = (leaf: string, speed: number): Mote => ({
  x: GAME_WIDTH + 20,
  y: between(40, 560),
  vx: -speed,
  vy: between(10, 90),
  ms: (1400 * 1000) / speed,
  key: DRIFT,
  frames: [0, 1, 2, 3].map((i) => `${leaf}-leaf${i}`),
  frameMs: between(70, 130),
  sway: between(8, 26),
  swayMs: between(500, 1100),
  fade: 0.05,
});

const drifting = (colors: readonly number[]): Mote => ({
  x: between(0, GAME_WIDTH),
  y: between(220, 640),
  vx: between(-14, 14),
  vy: -between(4, 16),
  ms: between(3600, 7000),
  colors,
  alpha: float(0.35, 0.8),
  sway: between(6, 18),
  swayMs: between(2400, 5200),
});

const firefly = (y: number): Mote => ({
  // either side of the words
  x: between(0, 1) ? between(20, 300) : between(980, 1260),
  y,
  vx: between(-12, 12),
  vy: between(-10, 6),
  ms: between(4000, 8000),
  key: DRIFT,
  frames: ["fly"],
  scale: ART_PX,
  colors: [0xf4ff9a],
  sway: between(10, 34),
  swayMs: between(2600, 5200),
  blinkMs: between(1500, 2800),
});

/** What the picture of the woods needs under it to come alive: sun through its gaps, its flowers, the frost at its edge. */
function wakeForest(scene: Phaser.Scene, season: Season): Array<(ms: number) => void> {
  const still = holdsStill();
  const ticks: Array<(ms: number) => void> = [];
  let clock = still ? 60000 : 0;

  // three shafts, leaning as the wood's own light does; drawn once, breathing
  const shafts = [
    { x: 150, w: 74, at: 1100, pace: 5200 },
    { x: 330, w: 40, at: 1500, pace: 4100 },
    { x: 860, w: 90, at: 1300, pace: 6100 },
  ].map((s, i) => {
    const [cols, rows, lean] = [s.w / ART_PX + 110, 226, 110];
    const cells = addCells(scene, `ending-shaft-${i}`, { x: s.x, y: 0, cols, rows, depth: -12 });
    for (let y = 0; y < rows; y++) {
      const left = lean * (1 - y / rows);
      for (let x = 0; x < s.w / ART_PX; x++) {
        const u = (x + 0.5) / (s.w / ART_PX);
        // soft at its sides, thin toward its foot, in steps with a dithered edge between
        const a = Math.sin(u * Math.PI) ** 0.8 * (1 - (y / rows) ** 2) * (0.75 + 0.25 * Math.sin(u * 17 + i));
        const step = Math.floor(a * 6 + ((x + y) & 1 ? 0.25 : 0.75)) / 6;
        if (step > 0) cells.px[y * cols + Math.round(left + x)] = cellOf(SUN[season], step);
      }
    }
    cells.show();
    cells.image.setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    return { image: cells.image, ...s };
  });
  const most = 0.17 * (0.5 + 0.5 * lightK());
  ticks.push((ms) => {
    clock += ms;
    for (const s of shafts) {
      const k = Phaser.Math.Clamp((clock - s.at) / 1800, 0, 1);
      s.image.setAlpha(most * k * (still ? 0.8 : 0.78 + 0.22 * Math.sin((clock / s.pace) * Math.PI * 2)));
    }
  });

  // flowers along the ground, coming open as the golem's light runs past them
  const kinds = FLOWERS[season];
  const flowers = Array.from({ length: 84 }, (_, i) => {
    // in clumps, each mostly of one kind
    const clump = Math.floor(dice(i, 1) * 17);
    const x = Math.round((30 + (clump + dice(clump, 5) * 0.8) * 74 + (dice(i, 6) + dice(i, 7) - 1) * 62) / ART_PX) * ART_PX;
    const y = 454 + Math.round(dice(i, 2) * 14) * ART_PX;
    const kind = kinds[Math.floor(dice(dice(i, 8) < 0.75 ? clump + 200 : i, 3) * kinds.length)];
    const image = scene.add.image(x, y, DRIFT, `${kind}-bud`).setOrigin(0.5, 1).setScale(ART_PX).setDepth(-11).setVisible(false);
    return { image, kind, at: 1350 + Math.abs(x - FELL.x) * 1.5 + dice(i, 4) * 260, stage: -1 };
  }).sort((a, b) => a.at - b.at);
  ticks.push(() => {
    for (const f of flowers) {
      if (clock < f.at || f.stage === 2) continue;
      const stage = Math.min(2, Math.floor((clock - f.at) / 170));
      if (stage === f.stage) continue;
      f.stage = stage;
      f.image
        .setVisible(true)
        .setFrame(`${f.kind}-${["bud", "half", "open"][stage]}`)
        .setTint(0xd8d8d0);
    }
  });

  ticks.push(growFrost(scene, () => clock));
  return ticks;
}

// Frost off the pass, in from the screen's right edge with the last line's
// wind: needles that branch, each cell with the moment it forms
function growFrost(scene: Phaser.Scene, now: () => number): (ms: number) => void {
  // under the version tag, over the ground
  const [x, y, cols, rows] = [GAME_WIDTH - 104, 48, 52, 310];
  const cells = addCells(scene, "ending-frost", { x, y, cols, rows, depth: -9 });
  const born = new Map<number, { at: number; a: number }>();
  const at0 = ENDING_AT.hint + 300;
  const needle = (sx: number, sy: number, turn: number, length: number, from: number, deep: number): void => {
    let [px, py] = [sx, sy];
    for (let i = 0; i < length; i++) {
      px += Math.cos(turn);
      py += Math.sin(turn);
      const [cx, cy] = [Math.round(px), Math.round(py)];
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return;
      const key = cy * cols + cx;
      if (!born.has(key)) born.set(key, { at: from + i * 34, a: (deep ? 0.85 : 0.5) * (1 - (i / length) * 0.6) });
      // barbs, shorter toward the tip, all leaning the way it grows
      if (deep && i > 1 && i % 5 === 0)
        for (const side of [-1, 1]) needle(px, py, turn + side * (Math.PI / 4), (length - i) * 0.4, from + i * 34, deep - 1);
    }
  };
  for (let i = 0; i < 34; i++) {
    const sy = (i + dice(i, 7)) * (rows / 34);
    // a long one, then two short
    const length = i % 3 ? 6 + dice(i, 9) * 10 : 20 + dice(i, 9) * 26;
    needle(cols, sy, Math.PI + (dice(i, 8) - 0.5) * 1.7, length, at0 + dice(i, 10) * 1500, i % 3 ? 1 : 2);
  }
  const order = [...born].sort((a, b) => a[1].at - b[1].at);
  let n = 0;
  return () => {
    const from = n;
    while (n < order.length && order[n][1].at <= now()) {
      const [i, { a }] = order[n++];
      cells.px[i] = cellOf(a > 0.6 ? 0xf4fcff : 0xa9d8f4, a);
    }
    if (n > from) cells.show();
  };
}

// ---- the story's end --------------------------------------------------------

function lightEvening(lights: Motes, things: Motes, picture: EndingPicture): void {
  // beside the words, and thickest at the screen's own edges
  const side = (): number => {
    const x = between(0, 320) * float(0.3, 1);
    return between(0, 1) ? x : GAME_WIDTH - x;
  };
  const ember = (colors: readonly number[], rise: readonly [number, number]): Mote => ({
    x: side(),
    y: GAME_HEIGHT + 6,
    vx: between(-10, 10),
    vy: -between(rise[0], rise[1]),
    ms: between(3000, 5600),
    colors,
    scale: pick([2, 4, 4]),
    sway: between(4, 18),
    swayMs: between(1200, 2800),
  });
  lights.add(
    // the drake's last embers, which its peace turns to gold
    { from: 0, until: EPILOGUE_AT.sub + 300, gap: [22, 60], make: () => ember([0xffc46b, 0xff7a2e, 0xef4444, 0x8a1f1f], [120, 260]) },
    { from: EPILOGUE_AT.sub, until: 6000, gap: [70, 150], make: () => ember([0xff8a3c, 0xffb648, 0xffe08a, 0xffe9b0], [60, 130]) },
    { from: 6000, gap: [420, 900], make: () => ember([0xffd166, 0xffe9b0], [30, 70]) },
    { from: 5200, gap: [420, 1000], make: () => firefly(between(560, 700)) },
    // a falling star, now and then, over the headline or down a column
    {
      from: 8000,
      gap: [6000, 13000],
      make: () => {
        const left = between(0, 1) === 1;
        const speed = between(620, 900);
        return {
          x: left ? between(20, 300) : between(1000, 1240),
          y: between(8, 40),
          vx: left ? -speed * 0.3 : speed * 0.3,
          vy: speed * 0.16,
          ms: 620,
          key: SHAPES,
          frames: ["glint1", "glint2", "glint1"],
          scale: ART_PX,
          alpha: 0.8,
        };
      },
    },
  );
  const lantern = (n: number): Mote => {
    const x = n % 2 ? between(30, 270) : between(1010, 1250);
    const near = n % 3 === 0;
    // from the cottages, or from past the meadow
    const from = Math.min(picture.landY() + (near ? 84 : -8), 620);
    const vy = near ? between(24, 34) : between(14, 22);
    // up past the words' columns and out of sight before the sub's line
    const ms = ((from - 200) / vy) * 1000;
    const sizes = near ? ["L", "M", "S"] : ["M", "S", "S"];
    return {
      x,
      y: from,
      vx: (n % 2 ? -1 : 1) * float(0, 3),
      vy: -vy,
      ms,
      key: DRIFT,
      frames: sizes.flatMap((s) => Array.from({ length: 24 }, (_, i) => `lantern${s}${(i * 7) % 5 < 2 ? 1 : 0}`)),
      scale: ART_PX,
      sway: between(3, 9),
      swayMs: between(3600, 6800),
      fade: 0.09,
    };
  };
  things.add(
    { from: EPILOGUE_AT.last + 300, until: EPILOGUE_AT.last + 4300, gap: [160, 340], make: lantern },
    { from: EPILOGUE_AT.last + 5000, gap: [900, 2100], make: lantern },
  );
}

// each land in the colour its own screens are lit in; the arrows between stay the line's
const LANDS: Record<string, number> = { TOWN: 0xffdf9a, CAVE: 0xb9c6f0, FOREST: 0x86e89a, "SNOW FIELD": 0xdff5ff, VOLCANO: 0xffb27a };
const ROAD_STEP_MS = 170;

function lightRoad(scene: Phaser.Scene, line: PixelText, at: number, sparks: Sparks, still: boolean): void {
  const words = line.text;
  const glyph = line.width / words.length;
  const [left, top] = [line.x - line.width * line.originX, line.y - line.height * line.originY];
  let n = 0;
  for (const m of words.matchAll(/>|[A-Z]+(?: [A-Z]+)*/g)) {
    const word = scene.add
      .pixelText(left + m.index * glyph, top, m[0], retroStyle(5, "#8ecbff"))
      .setStroke("#0b0b1a", 4)
      .setAlpha(0);
    // the outline sits outside the glyphs: the word stays where the line had it
    word.x -= (word.width - m[0].length * glyph) / 2;
    word.y -= (word.height - line.height) / 2;
    const color = LANDS[m[0]];
    if (color !== undefined) word.setColor(color);
    const from = at + n++ * (still ? 0 : ROAD_STEP_MS);
    scene.tweens.add({ targets: word, alpha: 1, duration: still ? 900 : 260, delay: from });
    if (still || color === undefined) continue;
    scene.time.delayedCall(from, () => {
      const w = m[0].length * glyph;
      for (let i = 0; i < 9; i++) {
        const x = left + m.index * glyph + Math.random() * w;
        sparks.fly({ x, y: top - 4, vx: between(-20, 20), vy: -between(16, 70), gravity: 60, ms: between(350, 750), color });
      }
      const star = scene.add
        .image(left + m.index * glyph + w, top, SHAPES, "glint0")
        .setScale(ART_PX)
        .setTint(color)
        .setDepth(1)
        .setBlendMode(Phaser.BlendModes.ADD);
      scene.tweens.addCounter({
        from: 0,
        to: Math.PI,
        duration: 480,
        onUpdate: (t) => {
          const k = Math.sin(t.getValue() ?? 0);
          star.setFrame(glintFrame(k)).setAlpha(k * lightK());
        },
        onComplete: () => star.destroy(),
      });
    });
  }
  line.setVisible(false);
}

// ---- the shells beside the words --------------------------------------------

function addShells(scene: Phaser.Scene, epilogue: boolean, picture: EndingPicture, popped: () => void): (ms: number) => void {
  const which = epilogue ? "epilogue" : "ending";
  const [x0, y0, w, h] = COLUMN[which];
  const among = (): boolean => !epilogue && picture.here();
  // in the woods they come open before the trees, not over a skyline
  const floor = (x: number): number => (among() ? 470 : picture.skyAt(x));
  const above = epilogue ? CORNER.above : 0;
  const sides = [x0, GAME_WIDTH - x0 - w].map(
    (x, i) => new Shells(scene, `ending-shells-${i}`, { x, y: y0 - above, w, h: h + above }, -7, floor, popped),
  );

  let side = between(0, 1);
  let last = -1;
  const launch = (at: number, kind?: ShellKind): void => {
    const placed = (x: number): number => (at ? GAME_WIDTH - x : x);
    // of three, where the most of it is over the hills
    const x = [0, 0, 0]
      .map(() => placed(between(x0 + SHELL_REACH, x0 + w - SHELL_REACH)))
      .reduce((best, one) => (picture.skyAt(one) > picture.skyAt(best) ? one : best));
    if (among()) {
      sides[at].launch("seed", x, between(y0 + 90, y0 + 150), pick(SEED_COLORS));
      return;
    }
    // no two alike in a row
    let n = between(0, NIGHT_SHELLS.length - 1);
    if (n === last) n = (n + 1) % NIGHT_SHELLS.length;
    last = n;
    const [is, colors] = NIGHT_SHELLS.find(([k]) => k === kind) ?? NIGHT_SHELLS[n];
    if (epilogue && !kind && Math.random() < CORNER.share) {
      sides[at].launch(is, placed(between(...CORNER.x)), between(...CORNER.y), colors, CORNER.size);
      return;
    }
    // its whole ball over the hills, or going up from behind them
    const foot = Math.min(y0 + h, picture.skyAt(x)) - SHELL_REACH * 0.8;
    sides[at].launch(is, x, Math.max(y0 + SHELL_REACH, between(y0 + SHELL_REACH, Math.max(y0 + SHELL_REACH, foot))), colors);
  };

  // two as the headline comes, a side each; then turn about, mostly
  const due: Array<[number, () => void]> = [
    [250, () => launch(side)],
    [650, () => launch(1 - side)],
  ];
  if (epilogue) {
    // and with THE TRUE END gilded, one after another on both sides
    const at = EPILOGUE_AT.last + GILD_MS - RISE_MS;
    (["peony", "ring", "heart", "peony", "willow", "willow"] as const).forEach((kind, i) => {
      due.push([at + i * 210, () => launch(i % 2, kind)]);
    });
  }
  const [least, longest] = SHELL_GAP_MS[which];
  let next = 1300 + between(least, longest);
  let clock = 0;
  return (ms) => {
    clock += ms;
    while (due.length && due[0][0] <= clock) (due.shift() as [number, () => void])[1]();
    if (clock >= next) {
      if (Math.random() < 0.75) side = 1 - side;
      launch(side);
      next = clock + between(least, longest);
    }
    for (const s of sides) s.tick(ms);
  };
}
