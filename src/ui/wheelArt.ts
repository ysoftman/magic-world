import { Pad } from "../fxPad";

// The LUCKY WHEEL's wheel: where its wedges lie, how it turns, how its needle
// rides the pins, and every pixel of it. No Phaser and no DOM (wheelView.ts
// puts it on the screen), so a unit test can hold what is drawn to the odds.
//
// Angles are in turns (0..1), clockwise from the top. A wedge's place is on
// the wheel itself; turned by `turn`, the wheel shows its place `-turn` under
// the needle.

/** The frame's outer edge, the turning disc's edge and the line its pins stand on, px. */
export const FRAME_R = 164;
export const DISC_R = 138;
const PIN_R = 134;
// the disc's hub, and the line between a wedge's light outer band and its dark inner one
const HUB_R = 30;
const BAND_R = 98;

export interface Share {
  name: string;
  mult: number;
  chance: number;
}

/** One wedge: its outcome's place in the table, where it starts and how wide it is, in turns. */
export interface Wedge {
  kind: number;
  from: number;
  wide: number;
}

// a wedge stands for about this much of the odds: twenty of them
const WEDGE = 0.05;

/**
 * The wheel for `table`: each outcome's wedges add up to its chance exactly,
 * so the wheel can not promise other odds than the roll has. An outcome is cut
 * into as many wedges as come nearest to WEDGE each, then they are dealt round
 * the wheel evenly, no two of a kind side by side.
 */
export function wedgesOf(table: readonly Share[]): Wedge[] {
  const cuts = table.map((o) => (o.chance > 0 ? Math.max(1, Math.round(o.chance / WEDGE)) : 0));
  // whichever kind starts it that leaves no pair where the round closes
  const rounds = cuts.map((_, first) => deal(cuts, first));
  const order = rounds.find((o) => o.every((k, i) => k !== o[(i + 1) % o.length])) ?? rounds[0];
  let from = 0;
  return order.map((kind) => {
    const wedge = { kind, from, wide: table[kind].chance / cuts[kind] };
    from += wedge.wide;
    return wedge;
  });
}

// `cuts[k]` of each kind in a row, `first` first: the one furthest behind its
// even share next, and never the last one's kind while another is left
function deal(cuts: readonly number[], first: number): number[] {
  const total = cuts.reduce((a, b) => a + b, 0);
  const left = [...cuts];
  const order: number[] = [];
  for (let i = 0; i < total; i++) {
    let best = -1;
    let most = Number.NEGATIVE_INFINITY;
    left.forEach((n, k) => {
      if (!n) return;
      const owed = (cuts[k] * (i + 1)) / total - (cuts[k] - n);
      const worth = i ? owed - (k === order[i - 1] ? total : 0) : k === first ? total : 0;
      if (worth > most) [best, most] = [k, worth];
    });
    left[best]--;
    order.push(best);
  }
  return order;
}

const wrap = (turn: number): number => turn - Math.floor(turn);

/** The wedge under the needle with the wheel turned by `turn`. */
export function wedgeAt(wedges: readonly Wedge[], turn: number): Wedge {
  const at = wrap(-turn);
  return wedges.find((w) => at < w.from + w.wide) ?? wedges[wedges.length - 1];
}

// How a pin rides the needle, px along the pins' line: it meets it REACH
// before the middle, pushes it over and lets it slip SLIP past the middle.
const REACH = 6;
const SLIP = 8;
const ROUND = 2 * Math.PI * PIN_R;
// a stop keeps this far off both pins, so the needle hangs free over its wedge
const CLEAR = 2;

/**
 * A turn that stops the wheel with an outcome's wedge under the needle: which
 * of its wedges and where in it by `roll` and `inside` (0..1 each).
 */
export function turnFor(wedges: readonly Wedge[], kind: number, roll: number, inside: number): number {
  const own = wedges.filter((w) => w.kind === kind);
  const w = own[Math.min(own.length - 1, Math.floor(roll * own.length))];
  // the wheel turns clockwise, so a wedge comes in end first: the pin still to come is its start
  const [low, high] = [(REACH + CLEAR) / ROUND, w.wide - (SLIP + CLEAR) / ROUND];
  return wrap(-(w.from + (low < high ? low + (high - low) * inside : w.wide / 2)));
}

// A spin's speed over its time (0..1): up in the first RISE of it, then down on
// a curve that crawls the last half wedge. Its area is what makes the way 1.
const RISE = 0.12;
const FALL = 1.7;
const AREA = RISE / 2 + (1 - RISE) / (FALL + 1);

/** How much of its way a spin has gone at `u` (0..1) of its time. */
export function spinWay(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < RISE) return (u * u) / (2 * RISE) / AREA;
  return 1 - ((1 - RISE) / (FALL + 1)) * ((1 - u) / (1 - RISE)) ** (FALL + 1) * (1 / AREA);
}

/** The way from `from` to `to` clockwise, at least `least` turns of it. */
export const wayTo = (from: number, to: number, least: number): number => least + wrap(to - from - least);

const NEEDLE_LONG = 32;
/** How far the needle leans to each side in its drawings, radians, and how many there are. */
const LEAN: [number, number] = [-0.3, 0.5];
export const NEEDLE_FRAMES = 25;

/** The needle: pushed aside by each pin that comes by, sprung back when it slips. */
export class Needle {
  lean = 0;
  private speed = 0;

  /** The wheel went from `from` to `to` (turns) in `dt` seconds. */
  step(wedges: readonly Wedge[], from: number, to: number, dt: number): void {
    const n = Math.max(1, Math.min(40, Math.ceil(Math.max(Math.abs(to - from) / 0.004, dt / 0.004))));
    const d = dt / n;
    for (let i = 1; i <= n; i++) {
      const pin = this.pinNear(wedges, from + ((to - from) * i) / n);
      if (pin !== undefined && to > from) {
        const lean = Math.asin((pin + REACH) / NEEDLE_LONG);
        if (lean > this.lean) {
          this.lean = lean;
          this.speed = 0;
          continue;
        }
      }
      // a stiff spring, let ring a few times
      this.speed += (-this.lean * 4900 - this.speed * 30) * d;
      this.lean += this.speed * d;
    }
    this.lean = Math.max(LEAN[0], Math.min(LEAN[1], this.lean));
  }

  /** At rest, and staying so. */
  still(): boolean {
    return Math.abs(this.lean) < 0.004 && Math.abs(this.speed) < 0.1;
  }

  rest(): void {
    this.lean = 0;
    this.speed = 0;
  }

  /** Its drawing for how it leans now. */
  frame(): number {
    return Math.round(((this.lean - LEAN[0]) / (LEAN[1] - LEAN[0])) * (NEEDLE_FRAMES - 1));
  }

  // where along the pins' line a pin touching the needle is, px past its middle
  private pinNear(wedges: readonly Wedge[], turn: number): number | undefined {
    for (const w of wedges) {
      const past = (wrap(w.from + turn + 0.5) - 0.5) * ROUND;
      if (past > -REACH && past < SLIP) return past;
    }
    return undefined;
  }
}

/* ---------------------------------------------------------------- colours */

const INK = 0x1a1028;
// light falls from the upper left, as on the rest of the game's art
const [LX, LY] = [-0.6, -0.8];
const GOLD = [0x6b3f14, 0x9a6420, 0xc98f34, 0xeec25a, 0xfff0b8];
const LACQUER = [0x4a1238, 0x64184a, 0x7e2060, 0x9c2e76, 0xbc4490];

const step = (ramp: readonly number[], t: number): number => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t * ramp.length)))];

interface Look {
  /** its outer band, inner band, pattern and the letters on it */
  band: number;
  inner: number;
  mark: number;
  ink: number;
  /** what its landing lights up in */
  light: number;
  /** its picture in the inner band */
  picture: Picture;
}

type Picture = { rows: readonly string[]; colors: Readonly<Record<string, number>> };

const SKULL: Picture = {
  rows: ["..#####..", ".#######.", "#########", "#oo###oo#", "#oo###oo#", "####o####", ".#######.", ".#o#o#o#.", "..#.#.#.."],
  colors: { "#": 0xb6b6d2, o: 0x24243c },
};
const COIN_COLORS = { d: 0x7a4a12, g: 0xe8b23a, h: 0xfff0b8, m: 0xb67a22 };
const COIN: Picture = {
  rows: [
    "...dddd...",
    ".ddhhggdd.",
    ".dhggggmd.",
    "dhggmmgggd",
    "dhgmgggggd",
    "dggmgggggd",
    "dggggmmggd",
    ".dgggggmd.",
    ".ddggmmdd.",
    "...dddd...",
  ],
  colors: COIN_COLORS,
};
// two of them, one above the other
const COINS: Picture = { rows: [...COIN.rows, "..........", ...COIN.rows], colors: COIN_COLORS };
const STAR: Picture = {
  rows: [
    ".....#.....",
    ".....#.....",
    "....###....",
    "....#h#....",
    "####hh#####",
    ".##hhhhh##.",
    "..##hhh##..",
    "..##hhh##..",
    ".###h#h###.",
    ".##.....##.",
    "##.......##",
  ],
  colors: { "#": 0xffffff, h: 0xfff6cc },
};

const LOOKS: Record<string, Look> = {
  BUST: { band: 0x4c4c72, inner: 0x36365a, mark: 0x2b2b49, ink: 0xc9c9e2, light: 0xa9a9cc, picture: SKULL },
  REFUND: { band: 0x3c80de, inner: 0x2660b8, mark: 0x1d4f9c, ink: 0xffffff, light: 0x9cc8ff, picture: COIN },
  DOUBLE: { band: 0x3fb06a, inner: 0x23854c, mark: 0x1a6c3d, ink: 0xffffff, light: 0x9dffbe, picture: COINS },
  JACKPOT: { band: 0xffc94a, inner: 0xe08a1e, mark: 0xffb133, ink: 0x6a1f3c, light: 0xfff0a0, picture: STAR },
};
export const lookOf = (name: string): Look => LOOKS[name] ?? LOOKS.REFUND;

// the multipliers' letters: bold, two cells to a stroke
const GLYPHS: Record<string, readonly string[]> = {
  x: ["......", "......", "##..##", ".####.", "..##..", ".####.", "##..##"],
  "0": [".####.", "##..##", "##..##", "##..##", "##..##", "##..##", ".####."],
  "1": ["..##..", ".###..", "..##..", "..##..", "..##..", "..##..", "######"],
  "2": [".####.", "##..##", "....##", "..###.", ".##...", "##....", "######"],
  "3": [".####.", "##..##", "....##", "..###.", "....##", "##..##", ".####."],
  "5": ["######", "##....", "#####.", "....##", "....##", "##..##", ".####."],
};
/** `text` in rows of cells, a cell between letters. */
const lettered = (text: string): string[] =>
  Array.from({ length: 7 }, (_, y) => [...text].map((c) => (GLYPHS[c] ?? GLYPHS.x)[y]).join("."));

/* ------------------------------------------------------------- the disc */

const mix = (a: number, b: number, t: number): number => {
  let out = 0;
  for (const s of [16, 8, 0]) out |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return out;
};
// 0xRRGGBB as a little-endian canvas texel
const texel = (c: number): number => (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;

/** Steps round the disc its colours are kept in: over two a px at its edge. */
const ROUND_STEPS = 2048;
// The smear of a fast wheel, a level each: how many of those steps wide. The
// smeared ones keep a quarter as many.
const SMEARS = [0, 26, 60, 120, 210];
const COARSE = 4;

// rows of cells laid upright across a wedge's middle, `line` px out; `wide` and `tall` are half its sizes
interface Stamp {
  rows: readonly string[];
  colors: Readonly<Record<string, number>>;
  line: number;
  cell: number;
  wide: number;
  tall: number;
}
interface Cut {
  wedge: Wedge;
  name: string;
  look: Look;
  stamps: Stamp[];
}
const LABEL_R = 115;
const PICTURE_R = 76;

function cutOf(wedge: Wedge, share: Share): Cut {
  const look = lookOf(share.name);
  // as large as the wedge has room for on its line, up to `most` px a cell
  const stamp = ({ rows, colors }: Picture, line: number, most: number, spare: number): Stamp => {
    const cell = Math.min(most, (wedge.wide * 2 * Math.PI * line - spare) / rows[0].length);
    return { rows, colors, line, cell, wide: (rows[0].length * cell) / 2, tall: (rows.length * cell) / 2 };
  };
  const label = { rows: lettered(`x${share.mult}`), colors: { "#": look.ink } };
  return { wedge, name: share.name, look, stamps: [stamp(label, LABEL_R, 2, 8), stamp(look.picture, PICTURE_R, 1.3, 6)] };
}

/**
 * The turning disc. It is painted once unrolled, a row a radius and a column a
 * step round, and each frame looks every px up in that at the angle the wheel
 * has turned to: the px stay square to the screen at any angle, and a fast
 * wheel is looked up in a copy smeared along its rows.
 */
export class Disc {
  /** the picture's size, px */
  readonly size = DISC_R * 2;
  private readonly cuts: Cut[];
  private readonly lucky: boolean;
  private readonly rows: Uint32Array[] = [];
  // each px on the disc: its place in the picture, its step round and its row
  private readonly px: Uint32Array;
  private readonly round: Uint16Array;
  private readonly out: Uint8Array;

  constructor(table: readonly Share[], lucky = false) {
    this.lucky = lucky;
    this.cuts = wedgesOf(table).map((w) => cutOf(w, table[w.kind]));
    const { size } = this;
    const px: number[] = [];
    const round: number[] = [];
    const out: number[] = [];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const [dx, dy] = [x + 0.5 - DISC_R, y + 0.5 - DISC_R];
        const d = Math.hypot(dx, dy);
        if (d >= DISC_R) continue;
        px.push(y * size + x);
        round.push(Math.floor(wrap(Math.atan2(dx, -dy) / (2 * Math.PI)) * ROUND_STEPS) % ROUND_STEPS);
        out.push(Math.floor(d));
      }
    this.px = Uint32Array.from(px);
    this.round = Uint16Array.from(round);
    this.out = Uint8Array.from(out);
  }

  /** Paints it, a piece a `next()`, for a warm-up queue. */
  *paint(): Generator<void, void> {
    const flat = new Uint32Array(ROUND_STEPS * DISC_R);
    for (let r = 0; r < DISC_R; r++) {
      this.paintRow(flat, r);
      if (r % 12 === 11) yield;
    }
    this.rows[0] = flat;
    const small = coarse(flat);
    for (let level = 1; level < SMEARS.length; level++) {
      yield;
      this.rows[level] = smeared(small, SMEARS[level]);
    }
  }

  /** Draws it turned by `turn` into `to` (its picture's texels), smeared as `gone` turns since the last frame ask. */
  draw(to: Uint32Array, turn: number, gone: number): void {
    // a shutter open for half the frame
    const wide = Math.abs(gone) * ROUND_STEPS * 0.5;
    let level = 0;
    while (level + 1 < SMEARS.length && wide > (SMEARS[level] + SMEARS[level + 1]) / 2) level++;
    const from = this.rows[level];
    if (!from) return;
    const { px, round, out } = this;
    const back = ROUND_STEPS - Math.floor(wrap(turn) * ROUND_STEPS);
    if (level) {
      const steps = ROUND_STEPS / COARSE;
      for (let i = 0; i < px.length; i++) to[px[i]] = from[out[i] * steps + (((round[i] + back) & (ROUND_STEPS - 1)) >> 2)];
    } else for (let i = 0; i < px.length; i++) to[px[i]] = from[out[i] * ROUND_STEPS + ((round[i] + back) & (ROUND_STEPS - 1))];
  }

  // the row of px `r` from the middle, all the way round
  private paintRow(to: Uint32Array, r: number): void {
    const at = r * ROUND_STEPS;
    const mid = r + 0.5;
    if (r < HUB_R || r >= DISC_R - 7) {
      for (let a = 0; a < ROUND_STEPS; a++) to[at + a] = texel(r < HUB_R ? hubColor(mid, a / ROUND_STEPS, this.lucky) : rimColor(mid));
      if (r >= DISC_R - 7) this.pins(to, r);
      return;
    }
    for (const { wedge: w, name, look, stamps } of this.cuts) {
      const [a0, a1] = [Math.round(w.from * ROUND_STEPS), Math.round((w.from + w.wide) * ROUND_STEPS)];
      const middle = w.from + w.wide / 2;
      const half = w.wide * Math.PI * mid;
      const here = stamps.filter((m) => Math.abs(mid - m.line) < m.tall + 2);
      for (let a = a0; a < a1; a++) {
        const off = ((a + 0.5) / ROUND_STEPS - middle) * 2 * Math.PI;
        const x = off * mid;
        const edge = half - Math.abs(x);
        let c = INK;
        if (edge >= 1.2) {
          c = r >= BAND_R ? look.band : r === BAND_R - 1 ? INK : patterned(look, name, x, mid);
          if (r === BAND_R) c = mix(c, 0xffffff, 0.35);
          // a lit edge on the side the light would catch
          if (edge < 2.6) c = mix(c, off < 0 ? 0xffffff : 0x000000, 0.18);
          for (const m of here) if (Math.abs(x) < m.wide + 2) c = stamped(c, m, off, mid);
        }
        to[at + a] = texel(c);
      }
    }
  }

  // the pins, one on each line between wedges
  private pins(to: Uint32Array, r: number): void {
    const mid = r + 0.5;
    for (const { wedge: w } of this.cuts) {
      const first = Math.floor((w.from - 0.01) * ROUND_STEPS);
      for (let a = first; a < first + 0.02 * ROUND_STEPS; a++) {
        const off = ((a + 0.5) / ROUND_STEPS - w.from) * 2 * Math.PI * mid;
        const d = Math.hypot(off, mid - PIN_R);
        if (d >= 3.8) continue;
        const c = d > 2.7 ? INK : Math.hypot(off + 0.8, mid - PIN_R - 0.8) < 1.2 ? 0xffffff : 0xf0e2c0;
        to[r * ROUND_STEPS + ((a + ROUND_STEPS) % ROUND_STEPS)] = texel(c);
      }
    }
  }

  /**
   * The landed wedge's light: `shade` darkens the rest of the disc and rims
   * the wedge, `lit` is the wedge itself, white, to be tinted and added.
   */
  spot(shade: Uint32Array, lit: Uint32Array, wedge: Wedge, turn: number): void {
    const middle = wedge.from + wedge.wide / 2;
    const { px, round, out } = this;
    for (let i = 0; i < px.length; i++) {
      const mid = out[i] + 0.5;
      const off = wrap((round[i] + 0.5) / ROUND_STEPS - turn - middle + 0.5) - 0.5;
      const edge = (wedge.wide / 2 - Math.abs(off)) * 2 * Math.PI * mid;
      const inside = edge > 0 && mid > HUB_R && mid < DISC_R - 7;
      const rim = mid > HUB_R - 2 && mid < DISC_R - 5 && edge > -2 && (edge < 1.4 || mid > DISC_R - 8 || mid < HUB_R + 1);
      shade[px[i]] = rim ? 0xffd8f8ff : inside || mid <= HUB_R || mid >= DISC_R - 7 ? 0 : 0xa0200a0a;
      lit[px[i]] = inside ? ((60 + Math.round((mid / DISC_R) * 120)) << 24) | 0xffffff : 0;
    }
  }
}

// the inner band's ground: each kind its own pattern, told apart without its colour
function patterned(look: Look, name: string, x: number, r: number): number {
  if (name === "BUST") return (((x + r) % 9) + 9) % 9 < 2.5 ? look.mark : look.inner;
  if (name === "DOUBLE") return Math.abs(((((r - Math.abs(x)) % 11) + 11) % 11) - 2) < 1.6 ? look.mark : look.inner;
  if (name === "JACKPOT") return Math.abs(x) < (r - HUB_R) * 0.06 || Math.abs(Math.abs(x) - r * 0.105) < 1 ? look.mark : look.inner;
  return Math.floor(r) % 13 < 2 ? look.mark : look.inner;
}

// a stamp's colour over `under`, its px four looks at it averaged, so letters
// turned to any angle keep clean edges
function stamped(under: number, m: Stamp, off: number, r: number): number {
  let c = under;
  for (let k = 0; k < 4; k++) {
    const out = r + (k < 2 ? -0.25 : 0.25);
    const turn = off + (k % 2 ? 0.0008 : -0.0008);
    const x = Math.floor((out * Math.sin(turn) + m.wide) / m.cell);
    const y = Math.floor((m.line - out * Math.cos(turn) + m.tall) / m.cell);
    c = mix(c, m.colors[m.rows[y]?.[x] ?? "."] ?? under, 1 / (k + 1));
  }
  return c;
}

const rimColor = (r: number): number => (r > DISC_R - 1.5 ? INK : r > DISC_R - 6 ? 0x5a3418 : INK);

// the hub's cap turns with the wheel: six ribs and a star, on a LUCKY DAY a
// four-leaf clover (its shine stands still, over it)
function hubColor(r: number, round: number, lucky: boolean): number {
  if (r > HUB_R - 2) return INK;
  if (r > HUB_R - 6) return GOLD[2];
  const rib = Math.abs(wrap(round * 6) - 0.5) * 2;
  if (r > 17) return r < 18.5 ? GOLD[1] : (1 - rib) * r < 3.4 ? GOLD[1] : GOLD[3];
  if (lucky) {
    const leaf = Math.abs(Math.sin(round * 4 * Math.PI));
    const edge = 15 * leaf ** 0.55 - r;
    return edge > 1.6 ? (leaf > 0.97 ? 0x3f9e4e : 0x86e07a) : edge > 0 ? 0x1c5a34 : 0x2a7a4a;
  }
  // five points, their tips 14 out
  const a = (Math.abs(wrap(round * 5) - 0.5) * 2 * Math.PI) / 5;
  const tip = 14 * (0.42 / (0.42 * Math.cos(Math.PI / 5 - a) + 1.25 * Math.sin(Math.PI / 5 - a)));
  return r < tip ? 0xfff6d8 : r < tip + 1.6 ? GOLD[0] : 0xb8336f;
}

// the colours of COARSE steps in one, all the way out
function coarse(from: Uint32Array): Uint32Array {
  const to = new Uint32Array(from.length / COARSE);
  for (let i = 0; i < to.length; i++) {
    let [red, green, blue] = [0, 0, 0];
    for (let k = i * COARSE; k < (i + 1) * COARSE; k++) {
      const c = from[k];
      red += c & 255;
      green += (c >> 8) & 255;
      blue += (c >> 16) & 255;
    }
    to[i] = (0xff000000 | ((blue / COARSE) << 16) | ((green / COARSE) << 8) | (red / COARSE)) >>> 0;
  }
  return to;
}

// a coarse picture's rows averaged over `wide` fine steps round
function smeared(from: Uint32Array, wide: number): Uint32Array {
  const steps = ROUND_STEPS / COARSE;
  const to = new Uint32Array(from.length);
  const half = Math.max(1, Math.round(wide / COARSE / 2));
  const n = half * 2;
  for (let row = 0; row < from.length; row += steps) {
    let [red, green, blue] = [0, 0, 0];
    for (let a = -half; a < half; a++) {
      const c = from[row + ((a + steps) % steps)];
      red += c & 255;
      green += (c >> 8) & 255;
      blue += (c >> 16) & 255;
    }
    for (let a = 0; a < steps; a++) {
      to[row + a] = (0xff000000 | ((blue / n) << 16) | ((green / n) << 8) | (red / n)) >>> 0;
      const c = from[row + ((a + half) % steps)];
      const d = from[row + ((a - half + steps) % steps)];
      red += (c & 255) - (d & 255);
      green += ((c >> 8) & 255) - ((d >> 8) & 255);
      blue += ((c >> 16) & 255) - ((d >> 16) & 255);
    }
  }
  return to;
}

/* ----------------------------------------------- what does not turn */

/** The bulbs round the frame, and the line they stand on. */
export const BULBS = 24;
const BULB_R = 150;
/** Bulb `i`'s middle from the wheel's, clockwise from the needle's right. */
export function bulbAt(i: number): [number, number] {
  const a = ((i + 0.5) / BULBS) * 2 * Math.PI;
  return [Math.round(Math.sin(a) * BULB_R), Math.round(-Math.cos(a) * BULB_R)];
}

/** The frame's picture: `FRAME_R` and a px round it. */
export const FRAME_SIZE = FRAME_R * 2 + 2;

const board = (size: number, h = size): Pad => new Pad(size, h, size / 2, h / 2);

/** The frame the disc turns in: gold, a lacquered band with the bulbs' sockets, gold. A piece a `next()`. */
export function* paintFrame(p: Pad): Generator<void, void> {
  for (let y = -p.oy; y < p.h - p.oy; y++) {
    for (let x = -p.ox; x < p.w - p.ox; x++) {
      const [dx, dy] = [x + 0.5, y + 0.5];
      const d = Math.hypot(dx, dy);
      if (d >= FRAME_R + 1 || d < DISC_R - 2) continue;
      // how much the light faces it: out of a rounded ring's crown, or down its inner side
      const facing = (dx * LX + dy * LY) / d;
      const round = (low: number, high: number): number => 0.5 + facing * ((d - low) / (high - low) - 0.42) * 1.15;
      let c = INK;
      if (d < FRAME_R - 1 && d >= FRAME_R - 7) c = step(GOLD, round(FRAME_R - 7, FRAME_R - 1));
      else if (d < FRAME_R - 8 && d >= DISC_R + 6) c = step(LACQUER, 0.5 - facing * 0.32);
      else if (d < DISC_R + 5 && d >= DISC_R + 1) c = step(GOLD, 0.45 - facing * 0.45);
      p.px(x, y, c);
    }
    if (y % 24 === 0) yield;
  }
  for (let i = 0; i < BULBS; i++) {
    const [bx, by] = bulbAt(i);
    dot(p, bx, by, 6.4, INK);
    dot(p, bx, by, 5.4, GOLD[1]);
    dot(p, bx - 0.5, by - 0.5, 4.8, 0x2c0c22);
  }
}

// a round spot with clean edges, its middle on a corner of cells
function dot(p: Pad, cx: number, cy: number, r: number, color: number, a = 1): void {
  for (let y = Math.floor(cy - r) - 1; y <= cy + r + 1; y++)
    for (let x = Math.floor(cx - r) - 1; x <= cx + r + 1; x++) {
      const cover = Math.max(0, Math.min(1, r - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + 0.5));
      if (cover > 0) p.px(x, y, color, cover * a);
    }
}

/** What stands still over the turning disc: the frame's shadow on it, a sheen, the hub's shine. A piece a `next()`. */
export function* paintSheen(p: Pad): Generator<void, void> {
  for (let y = -p.oy; y < p.h - p.oy; y++) {
    for (let x = -p.ox; x < p.w - p.ox; x++) {
      const [dx, dy] = [x + 0.5, y + 0.5];
      const d = Math.hypot(dx, dy);
      if (d >= DISC_R) continue;
      const facing = (dx * LX + dy * LY) / Math.max(1, d);
      if (d < HUB_R) {
        // a dome: bright where it faces the light, dark round its far foot
        const dome = facing * (d / HUB_R);
        if (Math.hypot(dx + 9, dy + 12) < 4.5) p.px(x, y, 0xffffff, 0.75);
        else if (dome > 0.45) p.px(x, y, 0xffffff, 0.22);
        else if (dome < -0.4) p.px(x, y, INK, dome < -0.7 ? 0.42 : 0.24);
        continue;
      }
      // the hub's own shadow, thrown down and right
      if (Math.hypot(dx - 4, dy - 5) < HUB_R + 1) p.px(x, y, INK, 0.4);
      // the frame's, longest on the side the light comes from
      const deep = 3 + Math.max(0, facing) * 7;
      if (d > DISC_R - deep) p.px(x, y, INK, 0.42);
      else if (facing < -0.86 && d > DISC_R - 14 && d < DISC_R - 9) p.px(x, y, 0xffffff, 0.16);
      // a sheen across the upper left, as on lacquer
      else if (facing > 0.72 && d > 46 && d < DISC_R - 12) p.px(x, y, 0xffffff, facing > 0.9 ? 0.09 : 0.05);
    }
    if (y % 24 === 0) yield;
  }
}

/** The needle's board: its pivot on (0, 0), 158 above the wheel's middle. */
export const NEEDLE_UP = 158;
export const needleBoard = (): Pad => new Pad(58, 54, 26, 16);

/** The needle leaning as drawing `frame` has it: a red drop in gold hung from a gold stud. */
export function paintNeedle(p: Pad, frame: number): void {
  const lean = LEAN[0] + ((LEAN[1] - LEAN[0]) * frame) / (NEEDLE_FRAMES - 1);
  const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
  // px inside the drop's edge at (x, y) of the upright needle: a head of 11 drawn down to a point
  const inside = (x: number, y: number): number => {
    const head = 11 - Math.hypot(x, y);
    const down = y / NEEDLE_LONG;
    const taper = down > 0 && down < 1 ? 11 * (1 - down) ** 0.8 * (1 + down * 0.35) - Math.abs(x) : -9;
    return Math.max(head, taper);
  };
  const looks = 3;
  for (let y = -p.oy; y < p.h - p.oy; y++)
    for (let x = -p.ox; x < p.w - p.ox; x++) {
      let [red, green, blue, on] = [0, 0, 0, 0];
      for (let k = 0; k < looks * looks; k++) {
        const [sx, sy] = [x + ((k % looks) + 0.5) / looks, y + (Math.floor(k / looks) + 0.5) / looks];
        // turned back upright; leaning is the tip going right
        const [ux, uy] = [sx * cos - sy * sin, sx * sin + sy * cos];
        const e = inside(ux, uy);
        if (e < 0) continue;
        let c = INK;
        if (e > 1.3) c = ux + uy * 0.4 < 0 ? GOLD[4] : GOLD[2];
        if (e > 3.2) c = ux < -1.5 ? 0xff7d7d : ux < 2.5 ? 0xf04452 : 0xb4213c;
        const stud = Math.hypot(ux, uy);
        if (stud < 5.6) c = stud > 4.4 ? INK : sx + sy < -2 ? GOLD[4] : GOLD[3];
        red += c >> 16;
        green += (c >> 8) & 255;
        blue += c & 255;
        on++;
      }
      if (on) p.px(x, y, (Math.round(red / on) << 16) | (Math.round(green / on) << 8) | Math.round(blue / on), on / (looks * looks));
    }
}

/* ----------------------------------------------------- the small pieces */

/** The small pieces' sheet: a frame each, `BIT` px square, by name. */
export const BIT = 28;
export const BITS = {
  bulbOff: 0,
  bulbOn: 1,
  coin: 2,
  paper: 8,
  spark: 12,
  puff: 15,
} as const;
export const BIT_FRAMES = 19;

const COIN_WIDE = [8, 6.4, 3.6, 1.2, 3.6, 6.4];

export function paintBit(p: Pad, frame: number): void {
  if (frame === BITS.bulbOff) {
    dot(p, 0, 0, 4.4, 0x7a5a34);
    dot(p, 0.5, 0.5, 3, 0x5c3c22);
    dot(p, -1.5, -1.5, 1.2, 0xd8b888, 0.8);
  } else if (frame === BITS.bulbOn) {
    // white, for a tint; its glow in three soft steps
    for (const [r, a] of [
      [13, 0.1],
      [10, 0.14],
      [7, 0.26],
    ])
      dot(p, 0, 0, r, 0xffffff, a);
    dot(p, 0, 0, 4.6, 0xffffff);
  } else if (frame < BITS.paper) {
    const wide = COIN_WIDE[frame - BITS.coin];
    for (let y = -9; y < 9; y++)
      for (let x = -9; x < 9; x++) {
        const [dx, dy] = [(x + 0.5) / wide, (y + 0.5) / 8];
        const d = Math.hypot(dx, dy);
        if (d >= 1.04) continue;
        const face = dx * -0.6 + dy * -0.8;
        let c = d > 0.86 ? 0x7a4a12 : face > 0.35 ? 0xfff0b8 : face < -0.4 ? 0xb67a22 : 0xeeba42;
        if (wide > 5 && d < 0.44 && d > 0.24) c = 0xb67a22;
        p.px(x, y, c);
      }
  } else if (frame < BITS.spark) {
    // a paper bit turning over: broad, leaning, on edge, its dull back
    const k = frame - BITS.paper;
    const [long, short, slant, tone] = [
      [5, 3, 0, 0xffffff],
      [5, 2, 0.35, 0xe6e6e6],
      [4.5, 0.8, 0.6, 0xc8c8c8],
      [5, 2.4, -0.3, 0xa8a8a8],
    ][k];
    for (let y = -7; y < 7; y++)
      for (let x = -7; x < 7; x++) if (Math.abs(x + 0.5) < long && Math.abs(y + 0.5 + (x + 0.5) * slant) < short) p.px(x, y, tone);
  } else if (frame < BITS.puff) {
    // a four-point glint, large to small
    const long = [11, 7, 4][frame - BITS.spark];
    for (let y = -long; y < long; y++)
      for (let x = -long; x < long; x++) {
        const [ax, ay] = [Math.abs(x + 0.5), Math.abs(y + 0.5)];
        const e = Math.min(ax, ay) * (2.2 + Math.max(ax, ay) * 0.45) + Math.max(ax, ay);
        if (e < long) p.px(x, y, 0xffffff, Math.min(1, (long - e) / (long * 0.45)));
      }
  } else {
    // smoke, thinning as it spreads
    const k = frame - BITS.puff;
    const r = [6, 8.5, 10.5, 12][k];
    const a = [0.7, 0.5, 0.3, 0.14][k];
    dot(p, 0, 1, r * 0.8, 0xffffff, a);
    dot(p, -r * 0.35, -1, r * 0.55, 0xffffff, a * 0.8);
    dot(p, r * 0.4, -r * 0.2, r * 0.5, 0xffffff, a * 0.6);
  }
}

export const frameBoard = (): Pad => board(FRAME_SIZE);
export const sheenBoard = (): Pad => board(DISC_R * 2);
export const bitBoard = (): Pad => board(BIT);

// The rays behind a JACKPOT, two px a cell: twelve of them, a frame a
// twelfth of the way to where the next one stood.
export const RAYS = { w: 196, h: 200, frames: 8, ox: 92, oy: 100 };
export function paintRays(p: Pad, frame: number): void {
  for (let y = -p.oy; y < p.h - p.oy; y++)
    for (let x = -p.ox; x < p.w - p.ox; x++) {
      const [dx, dy] = [x + 0.5, y + 0.5];
      const d = Math.hypot(dx, dy);
      if (d < FRAME_R / 2 - 3) continue;
      const ray = wrap((Math.atan2(dx, -dy) / (2 * Math.PI)) * 12 - frame / RAYS.frames);
      const near = Math.abs(ray - 0.5) * 2;
      // no harder edge than the board's: gone before its sides
      const side = Math.min(1, Math.min(x + p.ox, p.w - p.ox - 1 - x, y + p.oy, p.h - p.oy - 1 - y) / 12);
      const out = (d - FRAME_R / 2) / 44;
      const a = (near < 0.3 ? 0.8 : near < 0.5 ? 0.5 : near < 0.62 ? 0.25 : 0.1) * Math.max(0, 1 - out) * side;
      if (a > 0.03) p.px(x, y, near < 0.3 ? 0xffb72e : near < 0.5 ? 0xd97a12 : 0x9a4a10, Math.round(a * 16) / 16);
    }
}
