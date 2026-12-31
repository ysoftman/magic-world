import type { Season } from "../season";

// What grows on an outdoor field's ground: tufts of grass, flowers, ferns,
// mushrooms and fallen leaves in the wood, dry stalks through the snow. Drawn
// here in the field's own cells (ART_PX), a tile of it at a time and once for
// each way the wind bends it, onto copies of the ground's tiles (sway.ts).
//
// It is there to be walked over, so it stays close to its ground: the leaves
// are the ground's own colour a step darker and lighter, within some 20 of its
// brightness, and only the flowers' heads and the mushrooms' caps are colours
// of their own. Flowers stand a clump to a tile: strewn one by one they were
// bright specks, and read as something to pick up.

type Item =
  // blades of grass from one root: `h` cells high, `n` of them
  | { kind: "tuft"; x: number; y: number; h: number; n: number }
  // flowers of one kind over a clump of their own leaves: `n` heads in `tint`
  | { kind: "posy"; x: number; y: number; n: number; tint: number }
  // fronds arching out low to both sides
  | { kind: "fern"; x: number; y: number; h: number }
  // `r`: half its cap's width
  | { kind: "mushroom"; x: number; y: number; r: number; tint: number }
  // a dry stalk, with a seed head
  | { kind: "stalk"; x: number; y: number; h: number }
  // fallen leaves lying flat, `n` of them drifted together
  | { kind: "litter"; x: number; y: number; n: number }
  // a low mound of snow
  | { kind: "drift"; x: number; y: number; w: number };

/** One tile's growth, in cells from its top left. */
export interface Flora {
  items: readonly Item[];
  /** its mushrooms' caps */
  caps?: ReadonlyArray<readonly [number, number]>;
}

export interface FloraKinds {
  /** of a hundred open cells, how many have nothing on them */
  bare: number;
  meadow: Flora[];
  /** where the flowers stand together: two for each colour, in turn */
  bloom: Flora[];
  /** beside a tree */
  shade: Flora[];
  /** the monsters' undergrowth */
  tall: Flora[];
}

const CELLS = 32;

// the same numbers for a seed every time: a tile grows as it did the last visit
function dice(seed: number): (lo: number, hi: number) => number {
  let s = seed * 7919 + 17;
  return (lo, hi) => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return lo + ((s >>> 8) % (hi - lo + 1));
  };
}

// `n` spots over a tile, one to each part of it, clear of its left edge, which
// a blade bent by the wind reaches over
function spots(roll: (lo: number, hi: number) => number, n: number): [number, number][] {
  const rows = Math.ceil(Math.sqrt(n));
  const cols = Math.ceil(n / rows);
  const [w, h] = [(CELLS - 9) / cols, (CELLS - 9) / rows];
  return Array.from({ length: n }, (_, i): [number, number] => [
    Math.round(6 + (i % cols) * w + roll(0, Math.max(0, Math.floor(w) - 2))),
    Math.round(8 + Math.floor(i / cols) * h + roll(0, Math.max(0, Math.floor(h) - 1))),
  ]);
}

const PETALS: Record<Season, readonly number[]> = {
  spring: [0xd994b6, 0xd6d3da, 0xa894cc, 0xd8c274],
  summer: [0xd4bb58, 0x7fa3cc, 0xd6d3da, 0xc97f4c],
  autumn: [0xb08a48, 0x94708c],
  winter: [],
};
// a clump's heads: cells aside of its middle, a stem's height, and whether it is wide open
const HEADS: ReadonlyArray<[number, number, boolean]> = [
  [-1, 6, true],
  [5, 4, true],
  [-6, 3, false],
  [2, 2, false],
  [-4, 7, false],
  [7, 7, false],
];
const HEART = 0xc9a24a;
const CAPS = [0xa8573c, 0xb48a5a, 0x8f4a44];
const LITTER = [0x9c5a26, 0x86401f, 0xa67c30, 0x6f3a1e];

/** What grows in `season` on the ground of tileset `tiles`: the snow's is the same all year. */
export function floraKinds(season: Season, tiles: string): FloraKinds {
  if (tiles.endsWith("-snow")) return snowKinds();
  const petals = PETALS[season];
  const autumn = season === "autumn";
  const tuft = (roll: ReturnType<typeof dice>, [x, y]: [number, number]): Item => ({ kind: "tuft", x, y, h: roll(4, 7), n: roll(4, 6) });
  const meadow = Array.from({ length: autumn ? 6 : 4 }, (_, i): Flora => {
    const roll = dice(i + 3);
    const [a, b, c] = spots(roll, 3);
    if (i > 3) return { items: [tuft(roll, a), { kind: "litter", x: b[0], y: b[1], n: roll(4, 7) }] };
    return { items: i ? [tuft(roll, a), tuft(roll, b), tuft(roll, c)] : [tuft(roll, b)] };
  });
  // two of each colour, not alike, so a clump of them makes no rows
  const bloom = petals.flatMap((tint, i) =>
    [0, 1].map((twin): Flora => {
      const roll = dice(i * 2 + twin + 23);
      const posy = (x: number, y: number, n: number): Item => ({ kind: "posy", x, y, n, tint });
      const [a, b] = [posy(roll(7, 13), roll(11, 17), roll(4, 6)), posy(roll(17, 25), roll(20, 30), roll(3, 5))];
      return {
        items: twin ? [a, tuft(roll, [roll(18, 26), roll(8, 13)])] : [b, tuft(roll, [roll(6, 12), roll(9, 14)]), posy(b.x - 9, b.y - 6, 3)],
      };
    }),
  );
  const shade = Array.from({ length: 5 }, (_, i): Flora => {
    const roll = dice(i + 41);
    const [a, b, c, d] = spots(roll, 4);
    if (i === 0 || (autumn && i === 1)) {
      const tint = CAPS[i % CAPS.length];
      return {
        items: [
          { kind: "tuft", x: a[0], y: a[1], h: 5, n: 4 },
          { kind: "mushroom", x: b[0], y: b[1] + 2, r: 3, tint },
          { kind: "mushroom", x: b[0] - 5, y: b[1] + 5, r: 2, tint },
          { kind: "fern", x: c[0], y: c[1], h: 6 },
        ],
        caps: [
          [b[0], b[1] - 2],
          [b[0] - 5, b[1] + 2],
        ],
      };
    }
    const items: Item[] = [
      { kind: "fern", x: a[0] + 1, y: a[1], h: roll(5, 7) },
      { kind: "tuft", x: b[0], y: b[1], h: roll(4, 6), n: 4 },
      { kind: "fern", x: c[0] + 2, y: c[1], h: roll(5, 7) },
    ];
    if (autumn) items.push({ kind: "litter", x: d[0], y: d[1], n: roll(6, 9) }, { kind: "litter", x: b[0], y: b[1] + 3, n: 4 });
    else items.push({ kind: "tuft", x: d[0], y: d[1], h: 5, n: 3 });
    return { items };
  });
  const tall = Array.from({ length: 5 }, (_, i): Flora => {
    const roll = dice(i + 83);
    return { items: spots(roll, 9).map(([x, y]): Item => ({ kind: "tuft", x, y: y + 1, h: roll(6, 9), n: roll(4, 6) })) };
  });
  return { bare: autumn ? 25 : 30, meadow, bloom, shade, tall };
}

function snowKinds(): FloraKinds {
  const meadow = Array.from({ length: 10 }, (_, i): Flora => {
    const roll = dice(i + 11);
    const [a, b, c] = spots(roll, 3);
    const items: Item[] = [{ kind: "drift", x: a[0] + 3, y: a[1], w: roll(10, 18) }];
    // one, two or three stalks, never the same few again: a pair of them all
    // over the field read as a mark of the ground's
    for (let n = [0, 2, 0, 1, 0, 3, 0, 0, 1, 0][i], x = b[0]; n > 0; n--, x += roll(2, 5))
      items.push({ kind: "stalk", x, y: b[1] + roll(-2, 2), h: roll(3, 7) });
    if (i % 3 === 0) items.push({ kind: "drift", x: c[0], y: c[1], w: roll(7, 11) });
    if (i === 4) items.push({ kind: "tuft", x: c[0], y: c[1], h: 3, n: 3 });
    return { items };
  });
  const tall = Array.from({ length: 5 }, (_, i): Flora => {
    const roll = dice(i + 131);
    return {
      items: spots(roll, 7).map(
        ([x, y], j): Item =>
          j % 3 === 2 ? { kind: "stalk", x, y, h: roll(5, 7) } : { kind: "tuft", x, y: y + 1, h: roll(4, 6), n: roll(3, 4) },
      ),
    };
  });
  return { bare: 60, meadow, bloom: [], shade: meadow, tall };
}

const rgb = (c: number): number => (0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | (c >>> 16)) >>> 0;

const scale = (c: number, k: number): number => {
  const part = (shift: number): number => Math.min(255, Math.round(((c >>> shift) & 255) * k)) << shift;
  return part(16) | part(8) | part(0);
};

// the ground's middle colour with its three channels scaled, as a texel
function tone(ground: Uint32Array, r: number, g = r, b = r): number {
  let [sr, sg, sb] = [0, 0, 0];
  const step = 37;
  let n = 0;
  for (let i = 0; i < ground.length; i += step, n++) {
    sr += ground[i] & 255;
    sg += (ground[i] >>> 8) & 255;
    sb += (ground[i] >>> 16) & 255;
  }
  const c = (sum: number, k: number): number => Math.min(255, Math.round((sum / n) * k));
  return (0xff000000 | (c(sb, b) << 16) | (c(sg, g) << 8) | c(sr, r)) >>> 0;
}

/**
 * Draws `flora` into `out`, `cells` a side and empty where nothing grows, bent
 * by a wind of `lean` (0 none, to 4) leftward, in tones of `ground`'s texels.
 */
export function plant(out: Uint32Array, cells: number, flora: Flora, lean: number, ground: Uint32Array): void {
  const dot = (x: number, y: number, c: number): void => {
    if (x >= 0 && x < cells && y >= 0 && y < cells) out[y * cells + x] = c;
  };
  const pale = ((ground[0] >>> 8) & 255) > 140;
  // over the snow what grows is darker than the ground, in the wood its tips
  // catch the light
  const dark = pale ? tone(ground, 0.7, 0.7, 0.66) : tone(ground, 0.72, 0.76, 0.78);
  const mid = pale ? tone(ground, 0.8, 0.79, 0.72) : tone(ground, 1.18, 1.18, 1.08);
  const light = pale ? tone(ground, 0.9, 0.88, 0.8) : tone(ground, 1.55, 1.42, 1.15);
  // a blade from (x, y) up, its tip `bend` cells aside as it grew; bent over
  // it comes lower and shows its light side. Gives where its tip is
  const blade = (x: number, y: number, h: number, bend: number, base: number, top: number): [number, number] => {
    let tip: [number, number] = [x, y];
    const push = lean * (0.35 + 0.1 * h);
    const tall = Math.round((h - 1) * (1 - 0.055 * lean));
    for (let i = 0; i <= tall; i++) {
      const t = tall ? i / tall : 1;
      tip = [Math.round(x + bend * t * t - push * t ** 1.6), y - i];
      dot(...tip, t < 0.3 ? base : t > 0.72 - 0.07 * lean ? top : mid);
    }
    return tip;
  };
  for (const it of [...flora.items].sort((a, b) => a.y - b.y)) {
    const { x, y } = it;
    if (it.kind === "tuft") {
      for (let i = 0; i < it.n; i++) {
        const side = i - (it.n - 1) / 2;
        blade(x + Math.round(side * 1.4), y, Math.max(2, it.h - Math.round(Math.abs(side))), side * 0.9, dark, i % 2 ? light : mid);
      }
    } else if (it.kind === "fern") {
      for (const [side, long] of [
        [-1, 1],
        [1, 1],
        [-0.45, 1.2],
        [0.5, 1.2],
      ]) {
        const n = Math.round(it.h * long);
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          const fx = Math.round(x + side * it.h * t - 0.45 * lean * t);
          const fy = y - Math.round(it.h * long * 0.85 * Math.sin(t * 2.1));
          dot(fx, fy, i % 2 ? mid : dark);
          if (i % 2 && i > 1) dot(fx, fy + 1, dark);
          if (t > 0.5 && t < 0.8) dot(fx, fy, light);
        }
      }
    } else if (it.kind === "posy") {
      // a low bed of leaves, and heads over it on stems of their own: apart
      // and at different heights, for side by side they ran into a white zigzag
      for (let i = -4; i <= 4; i++) blade(x + i, y + ((i * 3) & 1), 3 - (Math.abs(i) >> 1), i * 0.4, dark, i % 3 ? mid : light);
      const petal = rgb(it.tint);
      const under = rgb(scale(it.tint, 0.66));
      const heart = rgb(HEART);
      HEADS.slice(0, it.n).forEach(([dx, h, open]) => {
        const [hx, hy] = blade(x + Math.round(dx * 0.45), y, h, dx * 0.55, dark, mid);
        if (open) {
          // full face: four petals about a yellow heart, the lowest in shade
          for (const [px, py] of [
            [0, -1],
            [-1, 0],
            [1, 0],
          ])
            dot(hx + px, hy - 1 + py, petal);
          dot(hx, hy, under);
          dot(hx, hy - 1, heart);
        } else {
          // half shut, seen from the side
          dot(hx, hy - 1, petal);
          dot(hx + 1, hy - 1, petal);
          dot(hx, hy, under);
        }
      });
    } else if (it.kind === "mushroom") {
      const cap = rgb(it.tint);
      const rim = rgb(scale(it.tint, 0.62));
      const nod = lean > 2 ? -1 : 0;
      for (let i = 0; i < 3; i++) {
        dot(x, y - i, rgb(0xcdbf9f));
        dot(x - 1, y - i, rgb(0x9d8f73));
      }
      for (let dx = -it.r; dx < it.r; dx++) dot(x + dx + nod, y - 3, rim);
      for (let dx = -it.r; dx < it.r; dx++) dot(x + dx + nod, y - 4, cap);
      for (let dx = -it.r + 1; dx < it.r - 1; dx++) dot(x + dx + nod, y - 5, cap);
      dot(x - it.r + 1 + nod, y - 4, rgb(0xe6d3b0));
      if (it.r > 2) dot(x + nod, y - 5, rgb(0xe6d3b0));
    } else if (it.kind === "stalk") {
      const [hx, hy] = blade(x, y, it.h, 0.8, dark, dark);
      dot(hx, hy - 1, mid);
      dot(hx + 1, hy, mid);
    } else if (it.kind === "litter") {
      const roll = dice(x * 31 + y);
      for (let i = 0; i < it.n; i++) {
        const tint = LITTER[roll(0, LITTER.length - 1)];
        // round the heap in turn, or few of them fall in a line
        const [turn, far] = [i * 2.4 + roll(0, 6) / 6, roll(1, 6)];
        const [lx, ly] = [x + Math.round(Math.cos(turn) * far), y + Math.round(Math.sin(turn) * far * 0.7)];
        dot(lx, ly, rgb(tint));
        dot(lx + 1, ly, rgb(tint));
        dot(lx + (i % 2 ? 0 : 1), ly - 1, rgb(scale(tint, 1.2)));
        dot(lx + 1, ly + 1, dark);
      }
    } else {
      // its lit crest, over its shade on the side away from the light
      const lit = tone(ground, 1.14, 1.12, 1.09);
      const swell = tone(ground, 1.05, 1.04, 1.03);
      const shade = tone(ground, 0.91, 0.93, 0.95);
      for (let i = 0; i < it.w; i++) {
        // steep on the side the wind comes from, long on the other
        const t = (i + 0.5) / it.w;
        const crest = y - Math.round(1.6 * (t < 0.65 ? t / 0.65 : (1 - t) / 0.35));
        for (let up = crest; up <= y; up++) dot(x - (it.w >> 1) + i, up, up === crest ? lit : swell);
        if (i > it.w * 0.3) dot(x - (it.w >> 1) + i, y + 1, shade);
      }
    }
  }
}
