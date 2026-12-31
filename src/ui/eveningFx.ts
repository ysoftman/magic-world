import Phaser from "phaser";
import { dice } from "../fxPad";
import { ART_PX } from "../pixelart";
import { addCells, cellOf, holdsStill, lightK, mix, SHAPES } from "./cells";
import type { Motes } from "./motes";

// What the story's end does to its picture (endingPicture.ts), in step with
// the first two lines: THE FLAME IS QUENCHED, and the last of it cools in the
// volcano's crater; ALL OF MAGIC WORLD IS AT PEACE, and a lamp is lit in each
// of the cottages. Their chimneys smoke from then on. The places are read off
// bg-epilogue.webp, on the screen's own px: another picture has its own.

// the hollow of the crater and the crack down from it, from (1088, 296)
const CRATER = { x: 1088, y: 296, cols: 37, rows: 40 };
const HOLLOW = [
  3, 9, 10, 5, 23, 5, 24, 8, 42, 8, 48, 3, 69, 3, 73, 7, 72, 10, 63, 12, 56, 17, 57, 26, 62, 44, 53, 25, 46, 18, 36, 19, 27, 25, 22, 31, 21,
  39, 17, 46, 13, 52, 12, 59, 8, 62, 8, 78, 5, 78, 5, 60, 10, 57, 11, 46, 16, 38, 16, 26, 11, 19, 5, 14,
];
const FIRE = [0x1c0a10, 0x4a0f14, 0x8f1f18, 0xd8451c, 0xff8a30, 0xffc860, 0xfff2b8];
const COOLS_MS = 3300;

// the lit panes, [x, y, w, h], in the order they are lit
const PANES = [
  [58, 629, 14, 16],
  [1199, 628, 15, 16],
  [172, 628, 16, 16],
  [1084, 628, 15, 16],
] as const;
// with the second line: EndingScene has it in from 1200 to 2100
const LAMPS_AT = 1350;
const LAMP_GAP_MS = 300;
// how a wick takes: its light over the first half second
const TAKES = [0.7, 0.2, 0.45, 0.35, 0.9, 1];

// What rises from the chimneys, and from the crater once there is only ash in
// it: its foot, how many cells it is wide and high, and when it starts
const WISPS = [
  { x: 90, y: 562, cols: 18, rows: 32, at: LAMPS_AT + 100 },
  { x: 168, y: 564, cols: 18, rows: 30, at: LAMPS_AT + 700 },
  { x: 1086, y: 566, cols: 18, rows: 32, at: LAMPS_AT + 1000 },
  { x: 1196, y: 564, cols: 18, rows: 30, at: LAMPS_AT + 400 },
  { x: 1124, y: 298, cols: 32, rows: 64, at: COOLS_MS - 700 },
];
const WISP_STEP_MS = 80;

const between = Phaser.Math.Between;

/** Once the picture is up: `key` is its texture. The crater's sparks are added to the ending's own lights. */
export function wakeEvening(scene: Phaser.Scene, key: string, lights: Motes): (ms: number) => void {
  const still = holdsStill();
  const cool = still ? null : crater(scene);
  const lamp = lamps(scene, key);
  const smoke = wisps(scene);
  if (!still) {
    lights.add({
      from: 0,
      until: 1900,
      gap: [22, 60],
      make: () => ({
        x: CRATER.x + between(14, 62),
        y: CRATER.y + between(2, 10),
        vx: between(-26, 26),
        vy: -between(40, 130),
        ms: between(700, 1700),
        colors: [0xffe08a, 0xff8a30, 0xd8451c, 0x5a1414],
        scale: Phaser.Utils.Array.GetRandom([2, 2, 4]),
        sway: between(2, 8),
        swayMs: between(600, 1300),
      }),
    });
  }
  let clock = 0;
  return (ms) => {
    clock += ms;
    cool?.(clock);
    lamp(still ? 60000 : clock);
    smoke(clock);
  };
}

function crater(scene: Phaser.Scene): (clock: number) => void {
  const { x, y, cols, rows } = CRATER;
  const cells = addCells(scene, "ending-crater", { x, y, cols, rows, depth: -19 });
  const hollow = new Phaser.Geom.Polygon(HOLLOW);
  const heats: Array<[number, number]> = [];
  for (let cy = 0; cy < rows; cy++)
    for (let cx = 0; cx < cols; cx++) {
      if (!hollow.contains((cx + 0.5) * ART_PX, (cy + 0.5) * ART_PX)) continue;
      // hottest where the hollow runs down into the crack, whose end cools first
      const deep = cy < 16 ? cy / 16 : 1 - ((cy - 16) / 24) * 0.45;
      heats.push([cy * cols + cx, 0.5 + deep * 0.5 + (dice(cx, cy) - 0.5) * 0.12]);
    }
  const glow = scene.add
    .image(x + 38, y + 6, SHAPES, "glow")
    .setDepth(-18)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0xff5a22);
  let drawn = -1;
  return (clock) => {
    if (drawn < 0 && clock > COOLS_MS + 200) return;
    const left = Math.max(0, 1 - clock / COOLS_MS);
    // it heaves once more before it goes
    const heave = 1 + 0.1 * Math.sin(clock / 130) * left;
    const come = Math.min(1, clock / 500);
    glow
      .setAlpha(0.6 * lightK() * come * left ** 1.3 * heave)
      .setScale(3.2 * heave, 2.2 * heave)
      .setVisible(left > 0);
    // thirty ms a drawing is as fine as its seven colours show
    const step = Math.floor(clock / 33);
    if (step === drawn) return;
    drawn = left > 0 ? step : -1;
    for (const [i, h] of heats) {
      const now = h * heave - (1 - left) * 1.15;
      const at = Math.min(FIRE.length - 1, Math.max(0, now * FIRE.length));
      cells.px[i] = now <= 0 ? 0 : cellOf(FIRE[Math.floor(at)], come * Math.min(1, now * 5));
    }
    cells.show();
    cells.image.setVisible(left > 0);
  };
}

function lamps(scene: Phaser.Scene, key: string): (clock: number) => void {
  const texture = scene.textures.get(key);
  const lit = PANES.map(([x, y, w, h], i) => {
    const frame = `pane${i}`;
    if (!texture.has(frame)) texture.add(frame, 0, x, y, w, h);
    const light = (cx: number, cy: number, depth: number): Phaser.GameObjects.Image =>
      scene.add.image(cx, cy, SHAPES, "glow").setDepth(depth).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffa040).setAlpha(0);
    return {
      // the pane as it was painted, over the same one in the picture's own dusk
      pane: scene.add.image(x, y, key, frame).setOrigin(0).setDepth(-19).setAlpha(0),
      halo: light(x + w / 2, y + h / 2, -18).setScale(1.25),
      // what falls on the grass before it
      pool: light(x + w / 2, 674, -18).setScale(1.5, 0.45),
      at: LAMPS_AT + i * LAMP_GAP_MS,
    };
  });
  return (clock) => {
    lit.forEach((l, i) => {
      const t = clock - l.at;
      if (t < 0) return;
      const took = TAKES[Math.min(TAKES.length - 1, Math.floor(t / 90))];
      const burn = t < 600 || holdsStill() ? 1 : 0.92 + 0.08 * Math.sin(clock / (310 + i * 47)) * Math.sin(clock / (870 + i * 90));
      l.pane.setAlpha(took).setTint(mix(0xffb070, 0xffffff, burn));
      l.halo.setAlpha(0.42 * took * burn);
      l.pool.setAlpha(0.2 * took * burn);
    });
  };
}

// Each a ribbon that swings wider the higher it is, thick and thin going up it.
// They are drawn in turn, one a step, so no frame has more than one to send.
function wisps(scene: Phaser.Scene): (clock: number) => void {
  const still = holdsStill();
  const all = WISPS.map((w, i) => {
    const { cols, rows } = w;
    const cells = addCells(scene, `ending-wisp-${i}`, { x: w.x - cols, y: w.y - rows * ART_PX, cols, rows, depth: -14 });
    const draw = (ms: number): void => {
      const t = ms / 1000;
      // the taller, the slower
      const pace = 32 / rows;
      const up = (ms / 2600) * rows * pace;
      cells.px.fill(0);
      for (let r = 0; r < Math.min(rows, up); r++) {
        const u = r / rows;
        const bend = r * 0.27 * pace ** 0.5;
        const mid =
          cols / 2 + (0.4 + u * cols * 0.2) * Math.sin(bend - t * 1.7 * pace + i * 2) + u * cols * 0.1 * Math.sin(bend * 0.4 - t * 0.8 + i);
        const half = 0.7 + (cols / 13) * Math.sin(Math.min(1, u * 1.5 + 0.1) * Math.PI) ** 0.8;
        const thick = 0.72 + 0.28 * Math.sin(r * 0.5 - t * 3.2 * pace + i * 3);
        const a = 0.5 * thick * (1 - u) ** 0.9 * Math.min(1, (up - r) / 6);
        for (let x = Math.round(mid - half); x < mid + half; x++) {
          if (x < 0 || x >= cols) continue;
          const core = Math.abs(x + 0.5 - mid) < half * 0.55;
          // in steps, as the rest of the picture is shaded
          cells.px[(rows - 1 - r) * cols + x] = cellOf(core ? 0xc2ccdc : 0xa4b0c6, Math.round(a * (core ? 1 : 0.6) * 14) / 14);
        }
      }
      cells.show();
    };
    if (still) draw(60000);
    return { at: w.at, draw };
  });
  let turn = 0;
  let next = 0;
  return (clock) => {
    if (still || clock < next) return;
    next = clock + WISP_STEP_MS / all.length;
    const w = all[turn++ % all.length];
    if (clock > w.at) w.draw(clock - w.at);
  };
}
