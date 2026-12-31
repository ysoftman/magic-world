import { Pad } from "../fxPad";

// The small pictures of the panels that were text alone: the trophy board's
// medals, the journal's and the ranking's marks, the settings' gauges and
// switches (ui/markArt.ts packs them into one texture and shows them). A cell
// is one screen pixel, as the item icons' and the bestiary's are. Drawn here
// without Phaser, so a unit test can draw them too.
//
// A mark says its state by shape as well as by colour: a medal earned hangs on
// a ribbon and one not yet is a broken ring, a switch's knob changes sides.

// ---- emblems: 16 x 16 cells, "#" the figure and "+" its second tone ----
// Eight columns are a left half, mirrored. Light and shade come from the
// figure's own edges (`emblem`), lit from the top left as the icons are.

const SWORD = [
  "............####",
  "...........##+#.",
  "..........##+#..",
  ".........##+#...",
  "........##+#....",
  ".......##+#.....",
  "......##+#......",
  ".##..##+#.......",
  ".###.#+#........",
  "..#####.........",
  "...###..........",
  "..#####.........",
  ".###.###........",
  "###...##........",
  "##..............",
  "................",
];
const SWORDS = [
  "##......",
  "###.....",
  ".###....",
  "..###...",
  "...###..",
  "....###.",
  ".....###",
  "......##",
  "......##",
  ".....###",
  ".#..###.",
  ".#####..",
  "..###...",
  ".#####..",
  "###..#..",
  "##......",
];
const FLAME = [
  ".......##.......",
  ".......###......",
  "......####......",
  "......#####.....",
  ".....######.....",
  "..#.#######.....",
  "..########..#...",
  ".#########.##...",
  ".####++#######..",
  ".###++++######..",
  ".###+++++#####..",
  ".###++++++####..",
  ".####+++++###...",
  "..####+++####...",
  "...#########....",
  ".....#####......",
];
const HOOK = [
  ".........##.....",
  "........#..#....",
  "........#..#....",
  ".........##.....",
  ".........##.....",
  ".........##.....",
  ".........##.....",
  "..#......##.....",
  ".###.....##.....",
  ".####....##.....",
  "..##.....##.....",
  "..##.....##.....",
  "..###...###.....",
  "...#######......",
  "....#####.......",
  "................",
];
const FISH = [
  "................",
  "................",
  "......####......",
  "....########....",
  "...##########..#",
  "..###########.##",
  ".##.############",
  "###############.",
  "##############..",
  ".####+#########.",
  "..####+#########",
  "...####+####..##",
  ".....######....#",
  ".......##.......",
  "................",
  "................",
];
const MOON = [
  "......####......",
  "....####........",
  "...####.........",
  "..####.......#..",
  "..####......###.",
  ".####........#..",
  ".####...........",
  ".####...........",
  ".####...........",
  ".#####..........",
  "..#####......#..",
  "..########..##..",
  "...##########...",
  "....########....",
  "......####......",
  "................",
];
const BOOK = [
  "........",
  "........",
  "..#####.",
  ".#######",
  ".##+++#+",
  ".######+",
  ".##+++#+",
  ".######+",
  ".##+++#+",
  ".######+",
  ".######+",
  ".#######",
  ".##...##",
  "........",
  "........",
  "........",
];
const SPROUT = [
  "................",
  ".###........###.",
  ".#####....#####.",
  "..#####..#####..",
  "..######.#####..",
  "...##########...",
  ".....######.....",
  ".......##.......",
  ".......##.......",
  ".......##.......",
  ".......##.......",
  "....++++++++....",
  "..++++++++++++..",
  "..++++++++++++..",
  "................",
  "................",
];
const WHEAT = [
  ".......#",
  "......##",
  "......##",
  "..##..##",
  "..###..#",
  "...###.#",
  "....##.#",
  "..##..##",
  "..###..#",
  "...###.#",
  "....##.#",
  "......##",
  ".......+",
  ".......+",
  ".......+",
  "........",
];
const BAG = [
  "........",
  "...#.###",
  "...#####",
  "....####",
  "....++++",
  "....####",
  "...#####",
  "..######",
  ".#####++",
  ".####+++",
  ".#####++",
  ".####+++",
  ".#######",
  "..######",
  "........",
  "........",
];
const CHEST = [
  "........",
  "........",
  "..######",
  ".#######",
  "########",
  "########",
  "########",
  "........",
  "######.+",
  "######.+",
  "######..",
  "########",
  "########",
  "########",
  "........",
  "........",
];
const PAW = [
  "........",
  "....##..",
  "...####.",
  "...####.",
  "...####.",
  ".##.##..",
  "####....",
  "####..##",
  "####.###",
  ".##.####",
  "...#####",
  "..######",
  "..######",
  "..#####.",
  "...###..",
  "........",
];
const CROWN = [
  "........",
  "........",
  ".......#",
  "#......#",
  "##....##",
  "##....##",
  "###..###",
  "###..###",
  "########",
  "########",
  "########",
  "##++###+",
  "########",
  "........",
  "........",
  "........",
];
const SLIME = [
  "........",
  "........",
  ".......#",
  "......##",
  ".....###",
  "...#####",
  "..######",
  ".#######",
  ".###.###",
  "####.###",
  "####.###",
  "########",
  "######++",
  "########",
  ".#######",
  "........",
];
const GHOST = [
  "........",
  "....####",
  "...#####",
  "..######",
  "..###..#",
  "..###..#",
  "..###..#",
  "..######",
  "..######",
  "..######",
  "..######",
  "..######",
  "..##.###",
  "..#...##",
  "........",
  "........",
];
const BOLT = [
  ".........####...",
  "........####....",
  ".......####.....",
  "......####......",
  ".....####.......",
  "....####........",
  "...##########...",
  "....########....",
  "......#####.....",
  "......####......",
  ".....####.......",
  ".....###........",
  "....###.........",
  "....##..........",
  "...##...........",
  "................",
];
const SKULL = [
  "........",
  "...#####",
  "..######",
  ".#######",
  ".#######",
  ".##..###",
  ".#....##",
  ".#....##",
  ".##..##.",
  ".######.",
  "..######",
  "....####",
  "....#.#.",
  "....#.#.",
  "........",
  "........",
];
const FLAKE = [
  ".......#",
  ".....#.#",
  "......##",
  "..#....#",
  "..##...#",
  ".####..#",
  "....##.#",
  "......##",
  "......##",
  "....##.#",
  ".####..#",
  "..##...#",
  "..#....#",
  "......##",
  ".....#.#",
  ".......#",
];
const STAR = [
  ".......#",
  ".......#",
  "......##",
  "......##",
  ".....###",
  "########",
  ".#######",
  "..######",
  "...#####",
  "...#####",
  "..######",
  "..####..",
  ".###....",
  ".#......",
  "........",
  "........",
];
const ANVIL = [
  "................",
  "................",
  "................",
  "...############.",
  "################",
  ".###############",
  "...############.",
  ".....#######....",
  "......#####.....",
  "......#####.....",
  ".....#######....",
  "....#########...",
  "...+++++++++++..",
  "...+++++++++++..",
  "................",
  "................",
];
const CUP = [
  "........",
  "..######",
  "##.#####",
  "#..#####",
  "#..#####",
  "#..#####",
  ".#.#####",
  "..#.####",
  ".....###",
  "......##",
  "......##",
  "......##",
  "....++++",
  "...+++++",
  "........",
  "........",
];
const STAIRS = [
  "................",
  "................",
  ".####...........",
  ".####...........",
  ".++++...........",
  ".++++####.......",
  ".++++####.......",
  ".++++++++.......",
  ".++++++++####...",
  ".++++++++####...",
  ".++++++++++++...",
  ".++++++++++++###",
  ".++++++++++++###",
  ".+++++++++++++++",
  "................",
  "................",
];
const COINS = [
  "................",
  "................",
  "........######..",
  ".......########.",
  ".......++++++++.",
  ".......########.",
  ".#####.++++++++.",
  "#######.#######.",
  "+++++++.+++++++.",
  "#######.#######.",
  "+++++++.+++++++.",
  "#######.#######.",
  "+++++++.+++++++.",
  "................",
  "................",
  "................",
];
const HEART = [
  "........",
  "..####..",
  ".######.",
  "########",
  "########",
  "########",
  "########",
  ".#######",
  "..######",
  "...#####",
  "....####",
  ".....###",
  "......##",
  ".......#",
  "........",
  "........",
];
const CROSS = [
  "........",
  ".####...",
  ".#####..",
  "..#####.",
  "...#####",
  "....####",
  ".....###",
  ".....###",
  "....####",
  "...#####",
  "..#####.",
  ".#####..",
  ".####...",
  "........",
  "........",
  "........",
];
const POT = [
  "....#...",
  ".....#..",
  "....#...",
  "........",
  ".......+",
  "..++++++",
  "........",
  "########",
  "########",
  ".#######",
  ".#######",
  ".#######",
  "..######",
  "...#####",
  "........",
  "........",
];
const HOUSE = [
  ".......#",
  "......##",
  ".....###",
  "....####",
  "...#####",
  "..######",
  ".#######",
  "..++++++",
  "..++++++",
  "..+..+++",
  "..+..+..",
  "..++++..",
  "..++++..",
  "..++++..",
  "........",
  "........",
];
const TARGET = [
  ".....###",
  "...#####",
  "..###...",
  ".###....",
  ".##...##",
  "###..###",
  "##..###+",
  "##..##++",
  "##..##++",
  "##..###+",
  "###..###",
  ".##...##",
  ".###....",
  "..###...",
  "...#####",
  ".....###",
];
const LETTER = [
  "........",
  "........",
  "........",
  ".#######",
  "#.######",
  "##.#####",
  "###.####",
  "####.###",
  "#####.##",
  "######..",
  "########",
  "########",
  "########",
  "........",
  "........",
  "........",
];
const CLOVER = [
  "...###..",
  "..#####.",
  "..######",
  "..######",
  "...#####",
  ".....###",
  "...#####",
  "..######",
  "..######",
  "..#####.",
  "...###.+",
  ".......+",
  ".......+",
  ".......+",
  "........",
  "........",
];
const SHIELD = [
  ".......##.......",
  "..############..",
  ".#######+++++++.",
  ".#######+++++++.",
  ".#######+++++++.",
  ".#######+++++++.",
  ".#######+++++++.",
  ".+++++++#######.",
  ".+++++++#######.",
  "..++++++######..",
  "..++++++######..",
  "...+++++#####...",
  "....++++####....",
  ".....+++###.....",
  "......++##......",
  ".......##.......",
];
const CANDLE = [
  ".......+",
  "......++",
  "......++",
  ".....+++",
  ".....+++",
  "......++",
  "........",
  "......##",
  "......##",
  "......##",
  "......##",
  "......##",
  "......##",
  "...#####",
  "..######",
  "........",
];
const GEM = [
  "........",
  "........",
  "...#####",
  "..##+###",
  ".##+++##",
  "########",
  ".+###+++",
  "..+###++",
  "...+##++",
  "....+##+",
  ".....+##",
  "......+#",
  ".......#",
  "........",
  "........",
  "........",
];
const ARROWS = [
  "........",
  ".......#",
  "......##",
  ".....###",
  "....####",
  "...####.",
  "..####..",
  "..##...+",
  "..#...++",
  ".....+++",
  "....++++",
  "...++++.",
  "..++++..",
  "..++....",
  "..+.....",
  "........",
];
const SEAL = [
  ".....###",
  "...###..",
  "..##...+",
  ".##....+",
  ".#...+++",
  "##..++.+",
  "#...+..+",
  "#......+",
  "#......+",
  "##....++",
  ".#...++.",
  ".##.++..",
  "..##....",
  "...###..",
  ".....###",
  "........",
];
const WHAT = [
  "................",
  ".....######.....",
  "....########....",
  "...####..####...",
  "...###....###...",
  ".........####...",
  "........####....",
  ".......####.....",
  "......####......",
  "......###.......",
  "................",
  "......###.......",
  "......###.......",
  "......###.......",
  "................",
  "................",
];
// a figure on the ranking's medals
const ONE = [
  "................",
  "................",
  ".......###......",
  "......####......",
  ".....#####......",
  ".......###......",
  ".......###......",
  ".......###......",
  ".......###......",
  ".......###......",
  ".......###......",
  ".....#######....",
  ".....#######....",
  "................",
  "................",
  "................",
];
const TWO = [
  "................",
  "................",
  "....########....",
  "...###....###...",
  "...###....###...",
  "..........###...",
  "........####....",
  "......####......",
  "....####........",
  "...###..........",
  "...###..........",
  "...##########...",
  "...##########...",
  "................",
  "................",
  "................",
];
const THREE = [
  "................",
  "................",
  "...##########...",
  "...##########...",
  ".........###....",
  ".......###......",
  "......#####.....",
  ".........####...",
  "..........###...",
  "...###....###...",
  "...###....###...",
  "....########....",
  "................",
  "................",
  "................",
  "................",
];
// the journal's marks, and the look picker's lock
const CHECK = [
  "................",
  "..............##",
  ".............###",
  "............####",
  "...........####.",
  "..........####..",
  "##.......####...",
  "###.....####....",
  "####...####.....",
  ".####.####......",
  "..#######.......",
  "...#####........",
  "....###.........",
  ".....#..........",
  "................",
  "................",
];
const GIFT = [
  "...+++..",
  "..+..++.",
  "...++.++",
  ".....+++",
  ".#####++",
  ".#####++",
  ".#####++",
  "........",
  "..####++",
  "..####++",
  "..####++",
  "..####++",
  "..####++",
  "..####++",
  "........",
  "........",
];
const NEWS = [
  "......##",
  "......##",
  "......##",
  "......##",
  "......##",
  "......##",
  "......##",
  ".......#",
  ".......#",
  "........",
  "......##",
  "......##",
  "......##",
  "........",
  "........",
  "........",
];
const FLAG = [
  "................",
  "...##...........",
  "...#####........",
  "...########.....",
  "...###########..",
  "...#############",
  "...###########..",
  "...########.....",
  "...#####........",
  "...++...........",
  "...++...........",
  "...++...........",
  "...++...........",
  "...++...........",
  "................",
  "................",
];
const LOCK = [
  "........",
  ".....+++",
  "....++..",
  "...++...",
  "...++...",
  "...++...",
  "..######",
  "..######",
  "..#####.",
  "..#####.",
  "..######",
  "..#####.",
  "..######",
  "..######",
  "........",
  "........",
];

export const EMBLEMS = {
  sword: SWORD,
  swords: SWORDS,
  flame: FLAME,
  hook: HOOK,
  fish: FISH,
  moon: MOON,
  book: BOOK,
  sprout: SPROUT,
  wheat: WHEAT,
  bag: BAG,
  chest: CHEST,
  paw: PAW,
  crown: CROWN,
  slime: SLIME,
  ghost: GHOST,
  bolt: BOLT,
  skull: SKULL,
  flake: FLAKE,
  star: STAR,
  anvil: ANVIL,
  cup: CUP,
  stairs: STAIRS,
  coins: COINS,
  heart: HEART,
  cross: CROSS,
  pot: POT,
  house: HOUSE,
  target: TARGET,
  letter: LETTER,
  clover: CLOVER,
  shield: SHIELD,
  candle: CANDLE,
  gem: GEM,
  arrows: ARROWS,
  seal: SEAL,
  what: WHAT,
  one: ONE,
  two: TWO,
  three: THREE,
  check: CHECK,
  gift: GIFT,
  news: NEWS,
  flag: FLAG,
  lock: LOCK,
} as const satisfies Record<string, readonly string[]>;
export type Emblem = keyof typeof EMBLEMS;

export const EMBLEM_SIZE = 16;
/** An emblem's sixteen columns: a half is mirrored. */
export const emblemRows = (name: Emblem): string[] =>
  EMBLEMS[name].map((row) => (row.length === EMBLEM_SIZE ? row : row + [...row].reverse().join("")));

// three tones, light to dark
type Ramp = readonly [number, number, number];
const CREAM: Ramp = [0xffffff, 0xfff0cc, 0xe3bd84];
const TAN: Ramp = [0xf2cf8e, 0xd9a55c, 0xa8713a];
const DIM: Ramp = [0x6c6c98, 0x5c5c86, 0x4c4c74];
const DIM_2: Ramp = [0x4c4c74, 0x42426a, 0x3a3a5e];
const GREEN: Ramp = [0xb8f7c8, 0x4ade80, 0x1f9d55];
const GOLD: Ramp = [0xfff3b8, 0xffd166, 0xc98a2b];
const LILAC: Ramp = [0xe4dcff, 0xb9a7f0, 0x7d68c4];
const ROSE: Ramp = [0xffd0d8, 0xff8a8a, 0xc24a5c];
const STEEL: Ramp = [0xf4f7ff, 0xb9c3da, 0x74809f];
const SKY: Ramp = [0xe0f3ff, 0x8ecbff, 0x4a86c4];
const OUTLINE = 0x05051a;

// The figure about (cx, cy), each cell toned by which of its sides is open:
// the top or left one light, the bottom or right one dark. A shadow a cell
// under it lifts it off the enamel.
function emblem(p: Pad, name: Emblem, cx: number, cy: number, main: Ramp, second: Ramp, shadow?: number): void {
  const rows = emblemRows(name);
  const at = (x: number, y: number): string => rows[y]?.[x] ?? ".";
  const x0 = cx - EMBLEM_SIZE / 2;
  const y0 = cy - EMBLEM_SIZE / 2;
  const each = (paint: (ch: string, x: number, y: number) => void): void => {
    for (let y = 0; y < EMBLEM_SIZE; y++) for (let x = 0; x < EMBLEM_SIZE; x++) if (at(x, y) !== ".") paint(at(x, y), x, y);
  };
  if (shadow !== undefined)
    each((_, x, y) => {
      p.px(x0 + x + 1, y0 + y + 1, shadow);
      p.px(x0 + x, y0 + y + 1, shadow);
    });
  each((ch, x, y) => {
    const ramp = ch === "+" ? second : main;
    const lit = at(x, y - 1) === "." || at(x - 1, y) === ".";
    const dark = at(x, y + 1) === "." || at(x + 1, y) === ".";
    p.px(x0 + x, y0 + y, ramp[lit && !dark ? 0 : dark && !lit ? 2 : 1]);
  });
}

// ---- medals ----

export type Enamel = "red" | "blue" | "green" | "amber" | "violet" | "teal" | "night" | "pink";
// light, field, dark
const ENAMELS: Record<Enamel, Ramp> = {
  red: [0xd9535f, 0xa8323f, 0x6f1d2c],
  blue: [0x4f93dd, 0x2b65b0, 0x1a3f78],
  green: [0x5fb35f, 0x3a7f42, 0x22532e],
  amber: [0xdd8f3a, 0xa9611f, 0x6f3c14],
  violet: [0x9a6be0, 0x6a40ad, 0x432673],
  teal: [0x3fb0a8, 0x20797a, 0x124c52],
  night: [0x6066c4, 0x3a3c8a, 0x232459],
  pink: [0xe070a8, 0xb0427c, 0x742751],
};
export const ENAMEL_NAMES = Object.keys(ENAMELS) as Enamel[];
// a rim's metal, dark to light by how it faces the light
const METALS = {
  gold: [0x8a4f16, 0xc07f25, 0xe6ac3c, 0xffd166, 0xfff3b8],
  silver: [0x4d5878, 0x7f8cab, 0xaab6d0, 0xd5deef, 0xffffff],
  bronze: [0x5c2c16, 0x8c4a24, 0xb56a37, 0xd99055, 0xf7c795],
} as const;

const DISC_R = 15.4;
const RIM = 3;
// the disc's middle in a medal's frame: over the ribbon's tails
const DISC_Y = -4;
export const MEDAL_W = 36;
export const MEDAL_H = 42;

function ribbon(p: Pad, [light, mid, dark]: Ramp): void {
  for (const side of [-1, 1])
    for (let y = 7; y <= 19; y++) {
      const slant = Math.round((y - 7) * 0.35);
      for (let x = 1; x <= 8; x++) {
        // the tail's end is cut to a notch
        if (y > 19 - Math.min(3, Math.abs(x - 4.5))) continue;
        const edge = x === 1 || x === 8 || y + 1 > 19 - Math.min(3, Math.abs(x - 4.5));
        p.px(
          side * (x + slant) - (side < 0 ? 1 : 0),
          y,
          edge ? OUTLINE : x === 4 || x === 5 ? (side < 0 ? light : mid) : side < 0 ? mid : dark,
        );
      }
    }
}

// a disc in a metal rim, lit from the top left
function disc(p: Pad, metal: readonly number[], [light, mid, dark]: Ramp): void {
  for (let y = -16; y <= 16; y++)
    for (let x = -16; x <= 16; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const d = Math.hypot(px, py);
      if (d > DISC_R) continue;
      const facing = -(px + py) / (d || 1) / Math.SQRT2;
      let color: number;
      if (d > DISC_R - 1) color = OUTLINE;
      else if (d > DISC_R - 1 - RIM) {
        // the rim is round: its outer half faces out, its inner half in
        const out = d > DISC_R - 1 - RIM / 2 ? facing : -facing * 0.6;
        color = metal[Math.max(0, Math.min(metal.length - 1, Math.round((out + 1) * 0.5 * (metal.length - 1))))];
      } else if (d > DISC_R - 2 - RIM) color = dark;
      else color = facing > 0.55 && d > 8 ? light : facing < -0.75 && d > 8 ? dark : mid;
      p.px(x, y + DISC_Y, color);
    }
}

// not earned: a broken ring round the figure's dim shape; counted, the ring is
// whole and fills clockwise from the top
export const RING_STEPS = 16;
function socket(p: Pad, r: number, cy: number, wide: number, filled: number | null): void {
  const reach = Math.ceil(r);
  for (let y = -reach; y <= reach; y++)
    for (let x = -reach; x <= reach; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const d = Math.hypot(px, py);
      if (d > r) continue;
      const turn = (Math.atan2(px, -py) / (Math.PI * 2) + 1) % 1;
      if (d <= r - wide) p.px(x, y + cy, 0x15153a);
      else if (filled === null) {
        // eight dashes
        if ((turn * 8 + 0.35) % 1 < 0.7) p.px(x, y + cy, 0x5c5c86);
      } else p.px(x, y + cy, turn * RING_STEPS < filled ? (d > r - 1 ? 0xcfc6ff : 0xa99be8) : 0x46466e);
    }
}

// ---- the settings' ----

export const GAUGE_STEPS = 10;
const GAUGE_STEP_W = 24;
export const GAUGE_W = GAUGE_STEPS * GAUGE_STEP_W;
export const GAUGE_H = 20;
// ten blocks, 21 wide and 3 apart: the light along the top, the shade under it
function gauge(p: Pad, tones: readonly number[] | null): void {
  for (let s = 0; s < GAUGE_STEPS; s++)
    for (let y = 1; y < GAUGE_H - 1; y++)
      for (let x = 0; x < GAUGE_STEP_W - 3; x++) {
        const side = x === 0 || x === GAUGE_STEP_W - 4;
        const cap = y === 1 || y === GAUGE_H - 2;
        if (side && cap) continue;
        const px = s * GAUGE_STEP_W + x;
        if (!tones) p.px(px, y, side || cap ? 0x4a4a72 : y < 5 ? 0x0d0d28 : 0x1a1a40);
        else if (side || cap) p.px(px, y, tones[4]);
        else p.px(px, y, y === 2 || (x === 1 && y < 14) ? tones[0] : y < 7 ? tones[1] : y < 14 ? tones[2] : tones[3]);
      }
}
const GAUGE_BLUE = [0xe6f5ff, 0xaedcff, 0x6db6f2, 0x3f86c9, 0x1f4a80];
const GAUGE_GOLD = [0xfffbe0, 0xffe59a, 0xffc94f, 0xdb962c, 0x84520f];

export const SWITCH_W = 48;
export const SWITCH_H = 22;
// a pill with its knob on the side it is thrown to; null, one that cannot be
function toggle(p: Pad, on: boolean | null): void {
  const r = SWITCH_H / 2 - 1;
  const inPill = (x: number, y: number, by: number): boolean => {
    const cx = Math.max(r + 1, Math.min(SWITCH_W - r - 1, x + 0.5));
    return Math.hypot(x + 0.5 - cx, y + 0.5 - SWITCH_H / 2) <= r - by;
  };
  const [edge, top, field] = on
    ? [0x9af0b8, 0x15693a, 0x25a35a]
    : on === null
      ? [0x3a3a5e, 0x0b0b2b, 0x0b0b2b]
      : [0x6c6c98, 0x14143a, 0x24244e];
  for (let y = 0; y < SWITCH_H; y++)
    for (let x = 0; x < SWITCH_W; x++) if (inPill(x, y, 0)) p.px(x, y, !inPill(x, y, 1.4) ? edge : y < 7 ? top : field);
  if (on === null) {
    for (let x = 16; x < 32; x++) for (let y = 10; y < 12; y++) p.px(x, y, 0x5c5c86);
    return;
  }
  const kx = on ? SWITCH_W - r - 1 : r + 1;
  for (let y = 0; y < SWITCH_H; y++)
    for (let x = 0; x < SWITCH_W; x++) {
      const dx = x + 0.5 - kx;
      const dy = y + 0.5 - SWITCH_H / 2;
      const d = Math.hypot(dx, dy);
      if (d > r - 1.5) continue;
      const tones = on ? [0xffffff, 0xe8fff0, 0xb4dcc4] : [0xc8c8e0, 0xa0a0c0, 0x76769a];
      p.px(x, y, d > r - 2.5 ? OUTLINE : tones[dx + dy < -4 ? 0 : dx + dy > 5 ? 2 : 1]);
    }
}

export const SPEED_STEPS = 3;
// fast-forward heads, as many lit as the speed's place among its three
function speed(p: Pad, lit: number, tones: readonly number[]): void {
  for (let s = 0; s < SPEED_STEPS; s++)
    for (let y = 0; y < 16; y++) {
      const long = Math.floor(8 - Math.abs(y - 7.5)) * 1.5 + 1;
      for (let x = 0; x < long; x++) {
        const edge = x < 1 || x >= long - 2 || y === 0 || y === 15;
        const color =
          s < lit ? (edge ? tones[4] : y < 5 ? tones[0] : y < 8 ? tones[1] : y < 11 ? tones[2] : tones[3]) : edge ? 0x4a4a72 : 0x15153a;
        p.px(s * 16 + x + 1, y + 3, color);
      }
    }
}

// where a name's glyph goes (ui/NameEntry.ts): a tray, darker at the top as cut in
export const TRAY_W = 28;
export const TRAY_H = 44;
function tray(p: Pad, lit: boolean): void {
  const [foot, edge, top, field] = lit ? [0xaebbe6, 0x6f80b5, 0x2f3c66, 0x3b4a75] : [0x8080ac, 0x44446c, 0x07071f, 0x14143a];
  for (let y = 0; y < TRAY_H; y++)
    for (let x = 0; x < TRAY_W; x++) {
      const side = x === 0 || x === TRAY_W - 1;
      const cap = y === 0 || y === TRAY_H - 1;
      if (side && cap) continue;
      p.px(x, y, y >= TRAY_H - 2 ? foot : side || cap ? edge : y < 6 ? top : field);
    }
}

// the wall and floor a hero stands before (ui/LookPicker.ts), fading up into the panel
export const NICHE_W = 140;
export const NICHE_H = 136;
const NICHE_FLOOR = 108;
function niche(p: Pad): void {
  const wall = [0x0d0d30, 0x101037, 0x14143f, 0x181848];
  const inside = (x: number, y: number, rx: number, ry: number): boolean =>
    ((x + 0.5 - NICHE_W / 2) / rx) ** 2 + ((y - 124) / ry) ** 2 <= 1;
  for (let y = 0; y < NICHE_H; y++)
    for (let x = 0; x < NICHE_W; x++) {
      const floor = y >= NICHE_FLOOR;
      const lit = floor && inside(x, y, 58, 11);
      const color = !floor
        ? wall[Math.floor((y / NICHE_FLOOR) * wall.length)]
        : inside(x, y, 34, 6)
          ? 0x10102e
          : lit
            ? 0x34346a
            : y < NICHE_FLOOR + 2
              ? 0x2c2c5c
              : 0x222250;
      p.px(x, y, color);
    }
}

// ---- every frame ----

export interface MarkFrame {
  w: number;
  h: number;
  // drawn from the frame's middle, or from its top left corner
  corner?: boolean;
  draw: (p: Pad) => void;
}

const SMALL = 20;
// drawn into a frame of their own instead
const OFF_MEDALS: ReadonlySet<Emblem> = new Set(["what", "one", "two", "three", "check", "gift", "news", "flag", "lock"]);
const PLAIN: Partial<Record<Emblem, [string, Ramp, Ramp]>> = {
  check: ["done", GREEN, GREEN],
  gift: ["ready", GREEN, CREAM],
  news: ["new", GOLD, GOLD],
  skull: ["boss", LILAC, LILAC],
  heart: ["friend", ROSE, ROSE],
  lock: ["lock", GOLD, STEEL],
  flag: ["me", SKY, STEEL],
};

function frames(): Record<string, MarkFrame> {
  const all: Record<string, MarkFrame> = {};
  for (const name of Object.keys(EMBLEMS) as Emblem[]) {
    if (OFF_MEDALS.has(name)) continue;
    // on a medal, and as the dim shape in an empty ring
    all[`lit-${name}`] = { w: 18, h: 18, draw: (p) => emblem(p, name, 0, 0, CREAM, TAN, OUTLINE) };
    all[`dim-${name}`] = { w: 18, h: 18, draw: (p) => emblem(p, name, 0, 0, DIM, DIM_2) };
  }
  for (const [name, [key, main, second]] of Object.entries(PLAIN))
    all[key] = { w: SMALL, h: SMALL, draw: (p) => emblem(p, name as Emblem, 0, 1, main, second, OUTLINE) };
  // a boss over the hero's level
  all["boss-over"] = { w: SMALL, h: SMALL, draw: (p) => emblem(p, "skull", 0, 1, ROSE, ROSE, OUTLINE) };
  for (const enamel of ENAMEL_NAMES)
    all[`medal-${enamel}`] = {
      w: MEDAL_W,
      h: MEDAL_H,
      draw: (p) => {
        ribbon(p, ENAMELS[enamel]);
        disc(p, METALS.gold, ENAMELS[enamel]);
      },
    };
  const places = [
    ["one", "gold", "red"],
    ["two", "silver", "blue"],
    ["three", "bronze", "green"],
  ] as const;
  places.forEach(([figure, metal, enamel], i) => {
    all[`rank-${i + 1}`] = {
      w: MEDAL_W,
      h: MEDAL_H,
      draw: (p) => {
        ribbon(p, ENAMELS[enamel]);
        disc(p, METALS[metal], ENAMELS[enamel]);
        emblem(p, figure, 0, DISC_Y, CREAM, TAN, OUTLINE);
      },
    };
  });
  // a creature whose shape would give too much away (ui/BestiaryUI.ts)
  all.unknown = {
    w: MEDAL_W,
    h: MEDAL_W,
    draw: (p) => {
      socket(p, DISC_R, 0, 2, null);
      emblem(p, "what", 0, 0, DIM, DIM_2);
    },
  };
  all.socket = { w: MEDAL_W, h: MEDAL_H, draw: (p) => socket(p, DISC_R, DISC_Y, 2, null) };
  for (let n = 0; n < RING_STEPS; n++) {
    all[`socket-${n}`] = { w: MEDAL_W, h: MEDAL_H, draw: (p) => socket(p, DISC_R, DISC_Y, 3, n) };
    all[`ring-${n}`] = { w: SMALL, h: SMALL, draw: (p) => socket(p, 8.4, 0, 3, n) };
  }
  all["gauge-empty"] = { w: GAUGE_W, h: GAUGE_H, corner: true, draw: (p) => gauge(p, null) };
  all["gauge-blue"] = { w: GAUGE_W, h: GAUGE_H, corner: true, draw: (p) => gauge(p, GAUGE_BLUE) };
  all["gauge-gold"] = { w: GAUGE_W, h: GAUGE_H, corner: true, draw: (p) => gauge(p, GAUGE_GOLD) };
  all["switch-on"] = { w: SWITCH_W, h: SWITCH_H, corner: true, draw: (p) => toggle(p, true) };
  all["switch-off"] = { w: SWITCH_W, h: SWITCH_H, corner: true, draw: (p) => toggle(p, false) };
  all["switch-none"] = { w: SWITCH_W, h: SWITCH_H, corner: true, draw: (p) => toggle(p, null) };
  for (let n = 1; n <= SPEED_STEPS; n++) {
    all[`speed-blue-${n}`] = { w: SWITCH_W, h: SWITCH_H, corner: true, draw: (p) => speed(p, n, GAUGE_BLUE) };
    all[`speed-gold-${n}`] = { w: SWITCH_W, h: SWITCH_H, corner: true, draw: (p) => speed(p, n, GAUGE_GOLD) };
  }
  all.niche = { w: NICHE_W, h: NICHE_H, corner: true, draw: niche };
  all.tray = { w: TRAY_W, h: TRAY_H, corner: true, draw: (p) => tray(p, false) };
  all["tray-lit"] = { w: TRAY_W, h: TRAY_H, corner: true, draw: (p) => tray(p, true) };
  return all;
}

export const MARKS: Readonly<Record<string, MarkFrame>> = frames();

/** How far a ring is filled for `have` of `need`: begun shows, and only a finished one is whole. */
export const ringStep = (have: number, need: number): number =>
  have <= 0 ? 0 : Math.max(1, Math.min(RING_STEPS - 1, Math.floor((have / need) * RING_STEPS)));

/** A mark's own board, drawn. */
export function drawMark(name: string): Pad {
  const m = MARKS[name];
  const pad = m.corner ? new Pad(m.w, m.h, 0, 0) : new Pad(m.w, m.h, m.w / 2, m.h / 2);
  m.draw(pad);
  return pad;
}

/** Every mark's place on one sheet `width` wide, a clear cell between them: rows as tall as their tallest. */
export function layMarks(width: number): { height: number; at: Record<string, [number, number]> } {
  const at: Record<string, [number, number]> = {};
  let x = 0;
  let y = 0;
  let row = 0;
  for (const name of Object.keys(MARKS).sort((a, b) => MARKS[b].h - MARKS[a].h)) {
    const { w, h } = MARKS[name];
    if (x + w > width) {
      x = 0;
      y += row + 1;
      row = 0;
    }
    at[name] = [x, y];
    x += w + 1;
    row = Math.max(row, h);
  }
  return { height: y + row, at };
}
