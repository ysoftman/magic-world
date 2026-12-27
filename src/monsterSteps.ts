// The steps of a monster whose map sheet draws none: one picture a way (its
// front, its back, its side) came in the first sheets, and it slid about the
// map on it, bobbing. Until a sheet with its walks comes (monsterWalk.ts
// takes the sheet's own then, and nothing here is baked), its pictures are
// bent into four frames a way: a leg slid up behind the body it hangs from, a
// wing's tip raised and lowered, a slime pressed flat and sprung up.
//
// The numbers are px of the packed map cells (assets/sheets/<key>Field.png),
// read off each picture at 8x, so a picture packed again at another scale or
// cell needs them read again (`cell` guards it: a cell of another size is not
// bent, and the monster goes back to its hop).

export type Way = "down" | "up" | "side";
export const WAYS: readonly Way[] = ["down", "up", "side"];
/** frames in a bent walk, a quarter of its round each (monsterWalk.ts nextPhase counts in them) */
export const STEPS = 4;

/** A cell's texels, four bytes each. */
export interface Texels {
  data: Uint8ClampedArray;
  w: number;
  h: number;
}

// A part that moves against the rest of the picture: x0, y0 to x1, y1 (not
// in it). A leg hangs from the top of its box; a wing from its `hinge` side.
type Box = readonly [number, number, number, number];
interface Limb {
  box: Box;
  hinge?: "left" | "right";
}
// How far a limb goes in one frame. A leg's: its foot sideways (none at the
// top of its box, so it swings) and all of it up (-) or down. A wing's: its
// tip up (-) or down (none at the hinge) and how much of its width shows.
type Move = readonly [number, number];
interface Step {
  /** the head sideways (its shoulders half of it, its hips none) and all of the body down */
  body?: Move;
  limbs?: readonly (Move | null)[];
  /** a flame's tip sideways, more the higher over `core`, and how tall it stands there */
  flame?: Move;
}
interface Bend {
  limbs?: readonly Limb[];
  /** a flame's row its tongues rise from */
  core?: number;
  steps: readonly Step[];
}
// A slime's frame: its picture `of` its battle sheet (twice the map's
// texels, so pressing it keeps its edges), as wide and as tall as `size`
// says, `up` px off the ground.
interface Press {
  of: string;
  size: readonly [number, number];
  up?: number;
}
type Walk = Bend | { press: readonly Press[] };
interface Steps {
  cell: readonly [number, number];
  walks: Readonly<Record<Way, Walk>>;
}

const legs = (...boxes: Box[]): Limb[] => boxes.map((box) => ({ box }));

// Two legs from the front or behind: one up, down on both with the body
// sunk, the other up, down again. The head leans over the foot that stands.
const march = (left: Box, right: Box, up: number, sink: number): Walk => ({
  limbs: legs(left, right),
  steps: [
    { body: [sink, 0], limbs: [[0, -up], null] },
    { body: [0, sink] },
    { body: [-sink, 0], limbs: [null, [0, -up]] },
    { body: [0, sink] },
  ],
});
// Two legs from the side, the picture's own the step at its widest: they
// close under the body, the hind foot coming through and then the fore. The
// one farther from the camera first (drawn under the other).
const stride = (far: Box, near: Box, close: number, up: number, sink: number): Walk => {
  const way = far[0] < near[0] ? 1 : -1;
  return {
    limbs: legs(far, near),
    steps: [
      { body: [0, sink] },
      {
        limbs: [
          [way * close, 0],
          [-way * close, -up],
        ],
      },
      { body: [0, sink] },
      {
        limbs: [
          [way * close, -up],
          [-way * close, 0],
        ],
      },
    ],
  };
};
// More legs than two: a set of them up, all down with the body sunk, the
// other set up, down again. `rest`: the first set's where it is down, for a
// foot the picture itself holds up.
const trot = (one: readonly [Box, Move][], other: readonly [Box, Move][], sink: number, rest: readonly Move[] = []): Walk => {
  const down = one.map((_, i) => rest[i] ?? null);
  return {
    limbs: legs(...[...one, ...other].map(([box]) => box)),
    steps: [
      { limbs: one.map(([, move]) => move) },
      { body: [0, sink], limbs: down },
      { limbs: [...down, ...other.map(([, move]) => move)] },
      { body: [0, sink], limbs: down },
    ],
  };
};
// A beat of the wings: level, down, folded on the way up, up
const beat = (limbs: Limb[], down: number, up: number, fold = 0.8): Walk => ({
  limbs,
  steps: [{}, { limbs: limbs.map(() => [down, 1]) }, { limbs: limbs.map(() => [0, fold]) }, { limbs: limbs.map(() => [-up, 1]) }],
});
const wing = (hinge: "left" | "right", ...box: Box): Limb => ({ box, hinge });
const flicker = (core: number): Walk => ({
  core,
  steps: [{}, { flame: [6, 1] }, { flame: [0, 0.85] }, { flame: [-6, 1] }],
});
// A slime's hop: pressed down, sprung up, in the air, down again. `give`: how
// much of its height it gives (a crown on it shows more of it).
const hopOf = (ground: string, air: string, up: number, give: number): Walk => ({
  press: [
    { of: ground, size: [1 + give * 0.45, 1 - give] },
    { of: ground, size: [1 - give * 0.35, 1 + give * 0.55] },
    { of: air, size: [1, 1], up },
    { of: ground, size: [1 + give * 0.25, 1 - give * 0.45] },
  ],
});
const jelly = (cell: readonly [number, number], up: number, give: number): Steps => ({
  cell,
  walks: { down: hopOf("idle", "idle", up, give), up: hopOf("back", "back", up, give), side: hopOf("idle", "side", up, give) },
});

export const MONSTER_STEPS: Readonly<Record<string, Steps>> = {
  goldSlime: jelly([60, 80], 8, 0.18),
  magmaSlime: jelly([70, 80], 8, 0.18),
  king: jelly([110, 120], 8, 0.11),
  goblin: {
    cell: [80, 80],
    walks: {
      down: march([20, 60, 36, 70], [45, 60, 60, 70], 3, 1),
      up: march([30, 60, 37, 70], [37, 60, 49, 70], 3, 1),
      side: stride([43, 61, 57, 70], [23, 60, 38, 70], 4, 2, 1),
    },
  },
  cursedGoblin: {
    cell: [70, 80],
    walks: {
      down: march([18, 60, 32, 70], [40, 60, 52, 70], 3, 1),
      up: march([22, 60, 35, 70], [37, 60, 48, 70], 3, 1),
      side: stride([38, 60, 50, 70], [20, 60, 36, 70], 4, 2, 1),
    },
  },
  orc: {
    cell: [76, 80],
    walks: {
      down: march([18, 55, 34, 67], [44, 55, 60, 67], 3, 1),
      up: march([21, 55, 36, 67], [41, 55, 55, 67], 3, 1),
      side: stride([42, 53, 57, 67], [21, 54, 39, 67], 4, 2, 1),
    },
  },
  yeti: {
    cell: [70, 80],
    walks: {
      down: march([16, 62, 35, 70], [40, 62, 59, 70], 3, 1),
      up: march([20, 61, 35, 70], [35, 61, 51, 70], 3, 1),
      side: stride([39, 60, 52, 70], [19, 60, 39, 70], 4, 2, 1),
    },
  },
  fireImp: {
    cell: [84, 88],
    walks: {
      down: march([20, 64, 37, 75], [46, 65, 61, 75], 3, 1),
      up: march([21, 62, 37, 75], [41, 69, 54, 75], 3, 1),
      side: stride([22, 61, 40, 75], [43, 62, 61, 75], 5, 2, 1),
    },
  },
  gildedImp: {
    cell: [76, 72],
    walks: {
      down: march([16, 56, 31, 67], [38, 58, 51, 67], 3, 1),
      up: march([24, 58, 36, 67], [43, 61, 51, 67], 3, 1),
      side: stride([37, 57, 49, 67], [20, 57, 35, 67], 4, 2, 1),
    },
  },
  troll: {
    cell: [150, 140],
    walks: {
      down: march([35, 98, 71, 121], [82, 104, 115, 121], 5, 2),
      up: march([51, 92, 69, 121], [69, 94, 98, 121], 5, 2),
      side: stride([81, 98, 113, 121], [37, 95, 74, 121], 7, 4, 2),
    },
  },
  mossGolem: {
    cell: [130, 120],
    walks: {
      down: march([25, 93, 64, 111], [73, 95, 105, 111], 5, 2),
      up: march([35, 95, 60, 111], [65, 96, 95, 111], 5, 2),
      side: stride([76, 96, 99, 111], [31, 91, 67, 111], 5, 3, 2),
    },
  },
  iceGolem: {
    cell: [120, 120],
    walks: {
      down: march([20, 94, 57, 111], [65, 95, 100, 111], 5, 2),
      up: march([24, 94, 55, 111], [64, 94, 95, 111], 5, 2),
      side: stride([25, 94, 60, 111], [61, 91, 93, 111], 5, 3, 2),
    },
  },
  wolf: {
    cell: [80, 70],
    walks: {
      down: trot(
        [
          [
            [15, 47, 30, 61],
            [-2, -3],
          ],
          [
            [51, 48, 65, 61],
            [-2, -2],
          ],
        ],
        [
          [
            [30, 49, 50, 61],
            [-2, -3],
          ],
        ],
        1,
      ),
      up: trot(
        [
          [
            [33, 48, 44, 61],
            [0, -3],
          ],
        ],
        [
          [
            [24, 47, 33, 61],
            [0, -3],
          ],
          [
            [46, 48, 57, 61],
            [0, -3],
          ],
        ],
        1,
      ),
      // its far forefoot is drawn up
      side: trot(
        [
          [
            [16, 45, 26, 57],
            [-2, 0],
          ],
          [
            [50, 47, 63, 61],
            [-3, -2],
          ],
        ],
        [
          [
            [23, 48, 38, 61],
            [-3, -3],
          ],
          [
            [38, 47, 50, 61],
            [-2, -2],
          ],
        ],
        1,
        [[-1, 3]],
      ),
    },
  },
  salamander: {
    cell: [90, 80],
    walks: {
      down: trot(
        [
          [
            [20, 44, 33, 58],
            [-2, 0],
          ],
          [
            [54, 50, 71, 61],
            [-2, -2],
          ],
        ],
        [
          [
            [34, 51, 53, 61],
            [-3, -3],
          ],
        ],
        1,
        [[0, 2]],
      ),
      up: march([22, 48, 37, 61], [44, 55, 56, 61], 3, 1),
      side: trot(
        [
          [
            [19, 46, 34, 59],
            [-2, 0],
          ],
          [
            [58, 49, 72, 61],
            [-3, -2],
          ],
        ],
        [
          [
            [33, 50, 47, 61],
            [-3, -3],
          ],
        ],
        1,
        [[0, 2]],
      ),
    },
  },
  flameDrake: {
    cell: [130, 120],
    walks: {
      down: trot(
        [
          [
            [19, 92, 45, 111],
            [-3, -5],
          ],
          [
            [72, 94, 93, 111],
            [-3, -4],
          ],
        ],
        [
          [
            [45, 96, 72, 111],
            [-3, -5],
          ],
        ],
        2,
      ),
      up: march([23, 92, 55, 112], [61, 102, 90, 112], 4, 2),
      side: trot(
        [
          [
            [21, 82, 42, 104],
            [-3, 0],
          ],
          [
            [78, 97, 99, 111],
            [-3, -4],
          ],
        ],
        [
          [
            [43, 95, 73, 111],
            [-3, -4],
          ],
        ],
        2,
        [[-1, 4]],
      ),
    },
  },
  // the legs whose lower halves stand clear of the others; the outer ones stay
  spider: {
    cell: [80, 70],
    walks: {
      down: trot(
        [
          [
            [13, 44, 22, 61],
            [-2, -3],
          ],
          [
            [53, 48, 64, 61],
            [2, -3],
          ],
        ],
        [
          [
            [4, 46, 12, 55],
            [-1, -2],
          ],
          [
            [39, 48, 49, 61],
            [-2, -3],
          ],
        ],
        1,
      ),
      up: trot(
        [
          [
            [28, 45, 36, 61],
            [-1, -3],
          ],
          [
            [59, 45, 67, 61],
            [1, -3],
          ],
        ],
        [
          [
            [14, 45, 22, 61],
            [-1, -3],
          ],
          [
            [46, 45, 55, 61],
            [1, -3],
          ],
        ],
        1,
      ),
      side: trot(
        [
          [
            [4, 46, 14, 57],
            [-2, -2],
          ],
          [
            [42, 48, 52, 61],
            [-3, -3],
          ],
        ],
        [
          [
            [18, 52, 31, 58],
            [-3, 0],
          ],
          [
            [60, 49, 71, 59],
            [-3, -2],
          ],
        ],
        1,
      ),
    },
  },
  bat: {
    cell: [64, 72],
    walks: {
      down: beat([wing("right", 0, 8, 17, 42), wing("left", 38, 8, 64, 42)], 8, 8),
      up: beat([wing("right", 0, 8, 22, 42), wing("left", 40, 8, 64, 42)], 8, 8),
      side: beat([wing("left", 31, 2, 62, 34)], 14, 2),
    },
  },
  wasp: {
    cell: [70, 80],
    walks: {
      down: beat([wing("left", 38, 18, 64, 46)], 9, 3),
      up: beat([wing("right", 4, 22, 29, 48), wing("left", 42, 22, 66, 48)], 7, 6),
      side: beat([wing("left", 36, 18, 66, 44)], 9, 3),
    },
  },
  silverWasp: {
    cell: [60, 80],
    walks: {
      down: beat([wing("left", 29, 14, 60, 44)], 9, 3),
      up: beat([wing("right", 2, 20, 25, 48), wing("left", 36, 20, 60, 48)], 7, 6),
      side: beat([wing("left", 29, 14, 60, 43)], 9, 3),
    },
  },
  frostMoth: {
    cell: [70, 60],
    walks: {
      down: beat([wing("right", 8, 0, 24, 50), wing("left", 35, 0, 62, 50)], 6, 2, 0.7),
      up: beat([wing("right", 4, 0, 29, 50), wing("left", 41, 0, 66, 50)], 6, 2, 0.7),
      side: beat([wing("left", 26, 0, 66, 40)], 10, 1, 0.8),
    },
  },
  auroraMoth: {
    cell: [60, 80],
    walks: {
      down: beat([wing("left", 29, 8, 60, 60)], 8, 3, 0.7),
      up: beat([wing("right", 0, 8, 25, 58), wing("left", 35, 8, 60, 58)], 6, 3, 0.7),
      side: beat([wing("left", 24, 8, 60, 52)], 10, 2, 0.8),
    },
  },
  wisp: { cell: [52, 68], walks: { down: flicker(46), up: flicker(46), side: flicker(48) } },
};

// (r, g, b, a) at `i` of `from` over what is at `o` of `to`
function over(from: Uint8ClampedArray, i: number, to: Uint8ClampedArray, o: number): void {
  const a = from[i + 3];
  if (!a) return;
  const under = (to[o + 3] * (255 - a)) / 255;
  const all = a + under;
  for (let c = 0; c < 3; c++) to[o + c] = (from[i + c] * a + to[o + c] * under) / all;
  to[o + 3] = all;
}

// a piece smaller than this left on its own by a limb's move: a leg's edge
// that lay in the next one's box
const SCRAP_PX = 14;

// Clears the pieces of `out` under SCRAP_PX, corners joining
function sweep({ data, w, h }: Texels): void {
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !data[start * 4 + 3]) continue;
    const piece = [start];
    seen[start] = 1;
    for (let k = 0; k < piece.length; k++) {
      const [x, y] = [piece[k] % w, Math.floor(piece[k] / w)];
      for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
          const n = ny * w + nx;
          if (seen[n] || !data[n * 4 + 3]) continue;
          seen[n] = 1;
          piece.push(n);
        }
      }
    }
    if (piece.length < SCRAP_PX) for (const n of piece) data[n * 4 + 3] = 0;
  }
}

/** `from` with its limbs moved as `step` says, behind the rest of it: what a leg goes up into hides it. */
export function bent(from: Texels, bend: Bend, step: Step): Texels {
  const { data, w, h } = from;
  const out: Texels = { data: new Uint8ClampedArray(data.length), w, h };
  const [lean, sink] = step.body ?? [0, 0];
  const limbs = bend.limbs ?? [];
  // the limb each texel is of, 0 the body's
  const of = new Uint8Array(w * h);
  limbs.forEach(({ box: [x0, y0, x1, y1] }, i) => {
    for (let y = y0; y < Math.min(h, y1); y++) for (let x = x0; x < Math.min(w, x1); x++) of[y * w + x] ||= i + 1;
  });
  const draw = (x: number, y: number, ox: number, oy: number): void => {
    if (ox >= 0 && ox < w && oy >= 0 && oy < h) over(data, (y * w + x) * 4, out.data, (oy * w + ox) * 4);
  };
  limbs.forEach(({ box: [x0, y0, x1, y1], hinge }, i) => {
    const [mx, my] = step.limbs?.[i] ?? [0, hinge ? 1 : 0];
    const wide = x1 - x0;
    if (hinge) {
      // From the hinge out, each column further up or down. Folded, the
      // columns close up, the outer over the inner: it keeps its outline.
      for (let far = 0; far < wide; far++) {
        const at = Math.round(far * my);
        const x = hinge === "left" ? x0 + far : x1 - 1 - far;
        const ox = hinge === "left" ? x0 + at : x1 - 1 - at;
        const dy = Math.round((mx * far) / (wide - 1));
        for (let y = y0; y < Math.min(h, y1); y++) if (x < w && of[y * w + x] === i + 1) draw(x, y, ox, y + dy);
      }
      return;
    }
    // A leg swings from the top of its box to its ankle, the foot under that
    // in one piece. Let down below where it is drawn it is as much longer:
    // its top row again over the gap.
    const ankle = Math.max(1, (y1 - y0) * 0.5);
    for (let oy = Math.max(0, y0 + Math.min(0, my)); oy < Math.min(h, y1 + Math.max(0, my)); oy++) {
      const y = Math.max(y0, oy - my);
      if (y >= Math.min(h, y1)) continue;
      const dx = Math.round(mx * Math.min(1, (y - y0) / ankle));
      for (let x = x0; x < Math.min(w, x1); x++) if (of[y * w + x] === i + 1) draw(x, y, x + dx, oy);
    }
  });
  const hips = limbs.length ? Math.min(...limbs.map(({ box }) => box[1])) : h;
  const { core = 0 } = bend;
  const [tip, tall] = step.flame ?? [0, 1];
  for (let y = 0; y < h; y++) {
    // over the hips the head leans, over a flame's core its tongues bend and sink
    const high = Math.max(0, core - y) / Math.max(1, core);
    const dx = step.flame ? Math.round(tip * high * high * 2) : Math.round(lean * Math.max(0, 1 - y / hips));
    const oy = y < core ? Math.round(core - (core - y) * tall) : y + sink;
    for (let x = 0; x < w; x++) if (!of[y * w + x]) draw(x, y, x + dx, oy);
  }
  if (limbs.length) sweep(out);
  return out;
}

/**
 * A slime's `from` (its battle frame, `per` texels to one of the map's) on a
 * map cell `w` x `h`, pressed to `size` about its feet: `foot` empty rows
 * under them in the map's cell, `fromFoot` in its own, and `up` px off the
 * ground. Each texel is the mean of the four quarters of it.
 */
export function pressed(from: Texels, fromFoot: number, w: number, h: number, foot: number, { size, up = 0 }: Press, per = 2): Texels {
  const out = new Uint8ClampedArray(w * h * 4);
  const [sx, sy] = size;
  const N = 3;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let [r, g, b, a] = [0, 0, 0, 0];
      for (let k = 0; k < N * N; k++) {
        const px = x + ((k % N) + 0.5) / N - w / 2;
        const py = h - foot - up - (y + (Math.floor(k / N) + 0.5) / N);
        const u = Math.floor((px / sx) * per + from.w / 2);
        const v = Math.ceil(from.h - fromFoot - (py / sy) * per) - 1;
        if (u < 0 || u >= from.w || v < 0 || v >= from.h) continue;
        const i = (v * from.w + u) * 4;
        const alpha = from.data[i + 3];
        r += from.data[i] * alpha;
        g += from.data[i + 1] * alpha;
        b += from.data[i + 2] * alpha;
        a += alpha;
      }
      if (!a) continue;
      const o = (y * w + x) * 4;
      out[o] = r / a;
      out[o + 1] = g / a;
      out[o + 2] = b / a;
      out[o + 3] = a / (N * N);
    }
  }
  return { data: out, w, h };
}
