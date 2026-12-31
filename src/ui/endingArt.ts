import type Phaser from "phaser";
import { readableCanvas } from "../pixelart";
import { cellOf } from "./cells";

// The small pictures the endings set adrift, a character a cell: paper lanterns
// (three sizes, each in two flickers), flowers that come open, leaves, snow and
// a firefly. One atlas, made the first time an ending is shown.

export const DRIFT = "ending-drift";

const COLORS: Record<string, number> = {
  o: 0xb8521c,
  y: 0xffae3d,
  w: 0xfff1bd,
  b: 0x6e2a12,
  g: 0x4f9a3f,
  d: 0x2f6a35,
  c: 0xffe27a,
};
// a flower's own colour: "p" its petals, "q" their shaded side
const PETALS: Record<string, readonly [number, number]> = {
  rose: [0xff9ec4, 0xd8608f],
  blue: [0xa9d4ff, 0x6a93e0],
  white: [0xffffff, 0xb9cfe6],
  gold: [0xffd76a, 0xe08f3a],
  red: [0xff8a5c, 0xc9482f],
};

const GRIDS: Record<string, readonly string[]> = {
  lanternL0: ["..ooo..", ".oyyyo.", "oyywyyo", "oywwwyo", "oywwwyo", "oyywyyo", ".oyyyo.", "..bbb..", "...o..."],
  lanternL1: ["..ooo..", ".oyyyo.", "oywwyyo", "oywwwyo", "oywwyyo", "oyyyyyo", ".oyyyo.", "..bbb..", "...o..."],
  lanternM0: [".ooo.", "oywyo", "oywyo", "oyyyo", ".bbb."],
  lanternM1: [".ooo.", "oyyyo", "oywyo", "oywyo", ".bbb."],
  lanternS0: [".y.", "ywy", "yyy", ".o."],
  lanternS1: [".y.", "yyy", "ywy", ".o."],
  bud: [".......", ".......", ".......", "...p...", "..gqg..", "...g...", "..gg...", "...gg..", "...g..."],
  half: [".......", ".......", "..p.p..", "..pqp..", "..gqg..", "...g...", "..gg...", "...gg..", "...g..."],
  open: [".......", "..pp...", ".ppcpp.", ".qpcpq.", "..qpq..", "...g...", ".dgg...", "...ggd.", "...g..."],
  leaf0: ["...pp", ".ppp.", "ppqp.", "qpq..", "q...."],
  leaf1: [".....", ".ppp.", "ppqqp", ".qq..", "....."],
  leaf2: ["pp...", ".ppp.", ".pqpp", "..qpq", "....q"],
  leaf3: ["..p..", ".pp..", ".pq..", ".pq..", "..q.."],
  flake: [".p.", "ppp", ".p."],
};
const LEAVES: Record<string, readonly [number, number]> = { green: [0xa9c45a, 0x5f7f38], amber: [0xf0a050, 0xb3542a] };

// frame name, its grid and its two colours
function* frames(): Generator<[string, readonly string[], readonly [number, number]]> {
  for (const [name, grid] of Object.entries(GRIDS)) {
    if (name === "bud" || name === "half" || name === "open")
      for (const [petal, two] of Object.entries(PETALS)) yield [`${petal}-${name}`, grid, two];
    else if (name.startsWith("leaf")) for (const [leaf, two] of Object.entries(LEAVES)) yield [`${leaf}-${name}`, grid, two];
    else yield [name, grid, [0xffffff, 0xffffff]];
  }
}

// a halo this many cells wide round the lanterns, and the firefly's own size
const HALO = 5;
const FLY = 9;

export function bakeDrift(scene: Phaser.Scene): void {
  if (scene.textures.exists(DRIFT)) return;
  const all = [...frames()];
  const wide = 9 + HALO * 2;
  const canvas = readableCanvas((wide + 1) * 8, (wide + 1) * Math.ceil((all.length + 1) / 8));
  const ctx = canvas.getContext("2d");
  const texture = scene.textures.addCanvas(DRIFT, canvas);
  if (!ctx || !texture) return;
  const img = ctx.createImageData(canvas.width, canvas.height);
  const px = new Uint32Array(img.data.buffer);
  let n = 0;
  const cut = (name: string, w: number, h: number, at: (x: number, y: number) => number): void => {
    const [x0, y0] = [(n % 8) * (wide + 1), Math.floor(n / 8) * (wide + 1)];
    n++;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[(y0 + y) * canvas.width + x0 + x] = at(x, y);
    texture.add(name, 0, x0, y0, w, h);
  };
  for (const [name, grid, [p, q]] of all) {
    const halo = name.startsWith("lantern") ? HALO : 0;
    const [w, h] = [grid[0].length, grid.length];
    cut(name, w + halo * 2, h + halo * 2, (x, y) => {
      const ch = grid[y - halo]?.[x - halo] ?? ".";
      if (ch !== ".") return cellOf(ch === "p" ? p : ch === "q" ? q : COLORS[ch]);
      if (!halo) return 0;
      const r = Math.hypot((x - halo - (w - 1) / 2) / (w / 2 + halo), (y - halo - (h - 1) / 2) / (h / 2 + halo));
      return r < 1 ? cellOf(0xff9a3c, (Math.ceil((1 - r) * 5) / 5) * 0.32) : 0;
    });
  }
  const c = (FLY - 1) / 2;
  cut("fly", FLY, FLY, (x, y) => {
    const r = Math.hypot(x - c, y - c);
    return r < 0.5 ? cellOf(0xffffff) : r < 1.1 ? cellOf(0xffffff, 0.75) : r < c ? cellOf(0xffffff, 0.3 * (1 - r / c)) : 0;
  });
  ctx.putImageData(img, 0, 0);
  texture.refresh();
}
