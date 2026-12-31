import { type FrameArt, grid } from "./townFrame";

// The frames of the town's streets (townFxArt.ts has the buildings'): the
// pond's fish and rings, the sparrows and doves, the note on the board, and
// what people say without words.

const WHITE = 0xffffff;

// A ring going out on the water, seen as flat as the map is: whole at first,
// then broken where it thins.
export const RINGS = 5;
const ring = (stage: number): FrameArt => {
  const r = 3 + stage * 2.4;
  const [w, h] = [Math.ceil(r) * 2 + 1, Math.ceil(r * 0.4) * 2 + 1];
  return {
    name: `ring-${stage}`,
    w,
    h,
    draw: (put) => {
      const steps = Math.ceil(r * 8);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        if (stage > 1 && Math.sin(a * 5 + stage) > 1.5 - stage * 0.3) continue;
        // the near half catches the light
        put(Math.round((w - 1) / 2 + Math.cos(a) * r), Math.round((h - 1) / 2 + Math.sin(a) * r * 0.4), WHITE, Math.sin(a) > 0 ? 1 : 0.6);
      }
    },
  };
};

const FISH = { d: 0x4d6a8c, f: 0x8fb0cc, F: 0xc4dcec, w: 0xf2f8ff, e: 0x121a28 };
// seen through the water, from over it: a dark shape, its tail to either side
const SHADE = { s: 0x0a1440 };

const DOVE = { b: 0x8e97b4, B: 0xe4e8f4, w: 0xffffff, e: 0x1a1028, k: 0xe8904a, l: 0xc86a4a, n: 0x4a5272 };
// the winter's, darker than the snow
const ROBIN = { b: 0x5a4034, B: 0x86604a, w: 0xe0633a, e: 0x1a1028, k: 0xd8a040, l: 0x4a3430, n: 0x3a2a28 };
const bird = (kind: string, palette: Readonly<Record<string, number>>): FrameArt[] => [
  grid(`${kind}-stand`, ["....bb..", "...bBek.", "nbbBBw..", ".nbBww..", "...l.l.."], palette),
  grid(`${kind}-peck`, ["........", "..bbb...", "nbbBBbb.", ".nbBwBe.", "...l.lk."], palette),
  grid(`${kind}-up`, ["..n.b...", "..bbb.b.", "...bbBek", "nbbBBw..", "........"], palette),
  grid(`${kind}-down`, ["........", "......b.", "nbbbBBek", "...bbw..", "..bbn...", "..n....."], palette),
];

const PAPER = { k: 0x2a1c18, p: 0xf6ead0, q: 0xd8c39a, l: 0x8a6f58, r: 0xd03a3a };
const BADGE = { k: 0x12301c, g: 0x3fae5a, G: 0x6fd884, w: 0xffffff };

// A bubble over a head, 13x13 with its tail, and the 7x7 picture in it
const BUBBLE = { k: 0x1a1028, w: 0xfaf6ff, s: 0xd6d0e6 };
const BUBBLE_ROWS = [
  "..kkkkkkkkk..",
  ".kwwwwwwwwwk.",
  "kwwwwwwwwwwwk",
  "kwwwwwwwwwwwk",
  "kwwwwwwwwwwwk",
  "kwwwwwwwwwwwk",
  "kwwwwwwwwwwwk",
  "kwwwwwwwwwwwk",
  "ksswwwwwwwssk",
  ".kssssssssskk",
  "..kkkssskkk..",
  "....kssk.....",
  ".....kk......",
].map((row) => row.slice(0, 13));
/** What a bubble may hold. */
export const MOODS = {
  note: [["..nnnnn", "..n...n", "..n...n", ".nn..nn", "nnn.nnn", ".n...n."], { n: 0x6a4ad0 }],
  heart: [[".hh.hh.", "hHhhhhh", "hhhhhhh", ".hhhhh.", "..hhh..", "...h..."], { h: 0xe84a6a, H: 0xffb0c0 }],
  dots: [[".......", ".......", "dd.dd.d", "dd.dd.d"], { d: 0x4a4460 }],
  drop: [["...b...", "..bbb..", "..bBb..", ".bBbbb.", ".bbbbb.", "..bbb.."], { b: 0x3a8ae0, B: 0xb0dcff }],
  snow: [["...c...", ".c.c.c.", "..ccc..", "ccccccc", "..ccc..", ".c.c.c.", "...c..."], { c: 0x4aa0dc }],
  moon: [["..mmm..", ".mm....", "mm.....", "mm.....", "mmm...m", ".mmmmm.", "..mmm.."], { m: 0xd89a20 }],
  sun: [["...s...", ".s...s.", "..SSS..", "s.SSS.s", "..SSS..", ".s...s.", "...s..."], { s: 0xe88a1a, S: 0xf8b830 }],
  fish: [["..fff.f", ".fffff.", "fefffff", ".fffff.", "..fff.f"], { f: 0x3a80c0, e: 0xffffff }],
  sprout: [["gg...gg", "ggg.ggg", ".gg.gg.", "...G...", "...G...", "..GGG.."], { g: 0x3aa84a, G: 0x1f7a34 }],
  coin: [["..yyy..", ".yYYYy.", "yYYyYYy", "yYYyYYy", "yYYyYYy", ".yYYYy.", "..yyy.."], { y: 0xb87a10, Y: 0xf8c838 }],
  hammer: [[".iiiii.", ".iIIIi.", ".iiiii.", "...w...", "...w...", "...w..."], { i: 0x4a5266, I: 0x98a4bc, w: 0x9a6034 }],
  sword: [[".....iI", "....iI.", "...iI..", "w.iI...", ".wI....", ".ww....", "w..w..."], { i: 0x6a7690, I: 0xa8b4cc, w: 0x9a6034 }],
  star: [["...y...", "...y...", "yyyYyyy", ".yYYYy.", "..yyy..", ".yy.yy.", ".y...y."], { y: 0xe09a18, Y: 0xffd860 }],
  shield: [
    ["rrrrrrr", "rRRyaar", "ryyyyyr", "raayRRr", ".aayRr.", "..ryr..", "...r..."],
    { r: 0x3a4a7a, R: 0x6a8ad0, a: 0x4a68b0, y: 0xf0c850 },
  ],
  book: [
    [".ppppp.", "pPPPPPp", "pPllPPp", "pPPPPPp", "pPllPPp", "pPPPPPp", ".wwwww."],
    { p: 0x6a3a8a, P: 0x9a60c0, l: 0xf0d080, w: 0xc8b890 },
  ],
  arrow: [["....aaa", ".....aa", "....w.a", "...w...", "..w....", "ff.....", "f......"], { a: 0x5a6680, w: 0x9a6034, f: 0x3a9a4a }],
  map: [["mm.mm.m", "mMmMMmM", "mMmrMmM", "mMrMrmM", "mMmMMmM", "m.mm.mm"], { m: 0xb08848, M: 0xf0d8a0, r: 0xd04030 }],
} as const satisfies Record<string, readonly [readonly string[], Readonly<Record<string, number>>]>;
export type Mood = keyof typeof MOODS;
const said = (mood: Mood): FrameArt => {
  const [rows, palette] = MOODS[mood];
  const [bubble, picture] = [grid("", BUBBLE_ROWS, BUBBLE), grid("", rows, palette)];
  return {
    name: `say-${mood}`,
    w: 13,
    h: 13,
    draw: (put) => {
      bubble.draw(put);
      const [left, top] = [3, 2 + Math.floor((7 - rows.length) / 2)];
      picture.draw((x, y, rgb) => put(left + x, top + y, rgb));
    },
  };
};

export const STREET_FRAMES: readonly FrameArt[] = [
  ...Array.from({ length: RINGS }, (_, i) => ring(i)),
  grid("fish-up", [".....FF", "...dFFe", "..dfFFw", ".dffFw.", ".dfFw..", "ddf....", "dd....."], FISH),
  grid("fish-level", ["...dd....", "d.dffffd.", "ddfFFFFFe", "d.FFwwww.", "...ww...."], FISH),
  grid("fish-down", ["dd.....", "ddf....", ".Ffd...", ".wFfd..", "..wFffd", "...wFFe", ".....FF"], FISH),
  grid("fish-shade-0", ["s...sss..", ".sssssss.", ".ssssssss", "....sss.."], SHADE),
  grid("fish-shade-1", ["....sss..", ".ssssssss", ".sssssss.", "s...sss.."], SHADE),
  ...bird("dove", DOVE),
  ...bird("robin", ROBIN),
  {
    name: "bird-shade",
    w: 5,
    h: 2,
    draw: (put) => {
      for (let i = 0; i < 10; i++) if (i !== 0 && i !== 4) put(i % 5, Math.floor(i / 5), 0x101820);
    },
  },
  grid("paper", [".kkkkkk.", "kpprrppk", "kpplllpk", "kppppppk", "kpllllqk", "kppppqqk", "kplllqqk", ".kkkkkk."], PAPER),
  grid(
    "badge",
    ["..kkkkk..", ".kGGGGgk.", "kGGgggwgk", "kGgggwwgk", "kgwgwwggk", "kgwwwgggk", "kggwggggk", ".kgggggk.", "..kkkkk.."],
    BADGE,
  ),
  ...(Object.keys(MOODS) as Mood[]).map(said),
  // it opens from this
  grid("say-", ["..kkk..", ".kwwwk.", "kwwwwwk", ".kwwwk.", "..kkk.."], BUBBLE),
];
