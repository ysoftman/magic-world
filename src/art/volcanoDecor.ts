import type Phaser from "phaser";
import { ART_PX, makeTexture } from "../pixelart";

// The volcano's floor dressing (VolcanoScene ASH_DECOR, CRATER): low things
// on the ash that block nothing, and the crater's floor and the bridge into
// it. Drawn at ART_PX as the town's stones and the cave's dressing are
// (art/props.ts, art/caveDecor.ts), each a 64px texture laid on the cell it
// is put on, under the hero who walks over it. Every colour stays within 20
// luma of the ash (art/tiles.ts ASH_PALETTE a, 54) as the terrain's own
// marks do (check:art's calm limit), so the floor gets something to read
// without growing loud, and 40 and more in RGB from the darkest outline of
// anything that walks there (the hero's 0x080610, the FLAME DRAKE's
// 0x0c0306), so none of them sinks into it (AGENTS.md "외곽 링 소실").

// Basalt gravel in the boulders' own stone (art/tiles.ts ROCK_PALETTE D and
// c), its lit top a step under the boulders' H, lit from the top left as
// they are, each pebble's shadow on the ash to its lower right.
const VOLCANO_PEBBLES_PALETTE = { s: 0x2a2426, D: 0x2e2729, c: 0x433a3d, H: 0x4f4649 };
const VOLCANO_PEBBLES_TILE = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "...................Hc...........",
  "..................HccD..........",
  "..................cDDs....D.....",
  "...........HHcc....ss...........",
  "..........HHccccD...............",
  ".........HHcccccDD..............",
  "....Hc...HcccccDDDs......HHc....",
  "...HccD..cccccDDDDs.....HHccD...",
  "...cDDs..ccccDDDDss.....HcccDs..",
  "....ss....cDDDDsss......cDDDDs..",
  "...........ssss..........ssss...",
  ".......D................D.......",
  "................................",
  "................................",
  "................................",
  "................................",
];

// A crack in the ash: its depth k, the lower lip l the light catches, and a
// dull ember e down in its widest part (the boulders' crack is the bright
// 0xea580c). One zigzag that never crosses itself: an X on the ground is a
// treasure map's "dig here" (ui/TreasureDig.ts).
const VOLCANO_CRACK_PALETTE = { k: 0x2a2426, l: 0x4a4144, e: 0x6a3020 };
const VOLCANO_CRACK_TILE = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "...k............................",
  "....kk..........................",
  "....lkk.........................",
  ".....lkkk.......................",
  "......llkk......................",
  "........lkkkek..................",
  ".........llkeekkkk..............",
  "...........lllllkkk.............",
  "................lkkk............",
  ".................lkkk...........",
  "..................llkk..........",
  "....................lkkk........",
  ".....................llkkk......",
  ".......................llkk.....",
  ".........................ll.....",
  "................................",
  "................................",
  "................................",
  "................................",
];

// Obsidian: glassy black splinters, a pale violet edge where the light
// catches them.
const VOLCANO_OBSIDIAN_PALETTE = { s: 0x2b2527, k: 0x2a2329, m: 0x372f39, h: 0x4d4658 };
const VOLCANO_OBSIDIAN_TILE = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "..............h.................",
  ".............hmk................",
  "............hmmk................",
  "...........hmmmkk...............",
  "..........hmmmkkk.......h.......",
  ".........hmmmkkkks.....hmk......",
  "..........kkkkksss....hmmks.....",
  "...........ssss.......hmkkks....",
  "......h................kkss.....",
  ".....hmk................ss......",
  "....hmmks.......................",
  ".....kkss.......................",
  "................................",
  "................................",
  "................................",
  "................................",
];

// The crater's floor (x 9..14, y 11..14 in levels.ts buildVolcano), laid
// over every cell of it: cinders a step darker than the ash, flecked lighter
// on the ash's slant and pitted darker, the marks wrapped at the edges so
// the tile repeats without a seam. Grey on grey, no ember: the scorch's
// embers mark the monster zones, and the drake's crater is left unmarked.
// Its cells on the crater's sides leave a lumpy rim of the ash showing
// (rimmed): laid edge to edge it was a dark box with ruled sides.
const VOLCANO_CINDER_PALETTE = { c: 0x312a2c, g: 0x3b3436, p: 0x2a2426 };
const VOLCANO_CINDER_TILE = [
  "gcccccccccccccgccccccgcccccccccg",
  "ggcccccccccccccccccccccccccccccc",
  "cccccccccccpcccccgccccccccccccpc",
  "ccccccccccccccgcccgccgcccgcccccc",
  "cccccccccccccgcgccccccgcccggcccc",
  "ccccpcccpgccccgcccccccccccccgccc",
  "ccccccccccgccccccccccccccgccgccc",
  "pccccpccccccccpcccccccccccgccgcc",
  "ccccccccccccccccccccgccccccccccg",
  "gcccccccccccccccgccccgcccccccccc",
  "cccccccccppccccccggcgcgccccccccc",
  "cccccccccccccccccgcgcgcccccgcccc",
  "ccgcpcccccccccpcccgpccccccccgccc",
  "cccgcccccccpcccccccgcgccccgcgccc",
  "ccccccccccccccgccccggpgccccgcgcc",
  "cccccccccccccccgccccgccccgcccggc",
  "cccccccccgccccccccccccccccgcccgc",
  "ccccccccccgcccccccccccgcgccccccg",
  "gcccccccccgccccccccccccgcgcccccc",
  "ccccgccccccpcgcccccccccccccccccc",
  "cccccgccccccpcgcccccccgccgcccccc",
  "cccccccccccgcccccpccccggccpccccc",
  "gcccgpcccggcgccccccccccgcccccccc",
  "cgcccpccccggcccccpcccccccccccgcc",
  "ccpcccccccccccpccccccccccccgccgc",
  "ccccgcccccccccccccccpccgccccgccc",
  "cccpcgccccgcccccgcccccccgcgccccc",
  "cccccccccccgcccccgccgccccccgcccc",
  "cccpcccccccccccccccccgcccccggcgc",
  "ccccccccccccccccccccccccccccggcg",
  "ccccccccccccccccccccccccccccgccc",
  "ccccccccccccpgccccccgcccccccpgcc",
];

// The bridge into the crater (11..12, 10): the tops of basalt columns laid
// across its two cells, west and east halves of one picture, each hexagon lit
// on its rims toward the top left, a joint of shadow round them and the ash
// past that. Cut at the sides, where the lava's crust takes over.
const VOLCANO_SLAB_PALETTE = { s: 0x2a2426, D: 0x2e2729, c: 0x433a3d, H: 0x4f4649 };
const VOLCANO_SLAB_W_TILE = [
  "sssssssss.................ssssss",
  "HHHHHHHHss...............ssHHHHH",
  "HHHHHHHHHs..............ssHHHHHH",
  "ccccccccHss.............sHHccccc",
  "ccccccccDDss...........ssHcccccc",
  "cccccccccDDs...........sHHcccccc",
  "ccccccccccDss.........ssHccccDcc",
  "ccccccccccDDs.........sHHccccccc",
  "cccccccccccDsssssssssssHcccccccc",
  "ccccccccccDDsHHHHHHHHHsHHccccccc",
  "cccccccccDDsHHcccccccHssHccccccc",
  "cccccccccDssHcccccccccDsHHcccccc",
  "ccccccccDDsHHcccccccccDDsDcccccc",
  "ccccccccDssHcccccccccccDssDccccc",
  "DDDDDDDDDsHHcccDcccccccDDsDDDDDD",
  "DDDDDDDDsHHcccccDDccccccDssDDDDD",
  "HHHHHHHHsHHcccccccccccccDssHHHHH",
  "HHHHHHHHHsHHcccccccccccDDsHHHHHH",
  "ccccccccHssHcccccccccccDssHccccc",
  "ccccccccDDsHDcccccccccDDsHcccccc",
  "cccccccccDssDcccccccccDsHHcccccc",
  "cccccccccDDsDDcccccccDssHccccccc",
  "ccccccccccDDsDDDDDDDDDsHHccccccc",
  "cccccccccccDsssssssssssHcccccccc",
  "cccccDccccDDs.........sHHccccccc",
  "ccccccccccDss.........ssHccccccc",
  "cccccccccDDs...........sHHcccccc",
  "ccccccccDDss...........ssDcccccc",
  "ccccccccDss.............sDDccccc",
  "DDDDDDDDDs..............ssDDDDDD",
  "DDDDDDDDss...............ssDDDDD",
  "sssssssss.................ssssss",
];
const VOLCANO_SLAB_E_TILE = [
  "ssss................sssssssssss.",
  "HHHss...............sHHHHHHHHHs.",
  "HHHHs..............ssHHHHHHHHHss",
  "cccHss.............sHHcccccccHDs",
  "cccDDs............ssHcccccccccDD",
  "ccccDss..........ssHHccccccccccD",
  "ccccDDss.........sHHcccccccccccD",
  "cccccDss........ssHccccccccccccc",
  "cccccDDssssssssssHHccccccccccccc",
  "cccccDssHHHHHHHHHsHHccccDccccccc",
  "ccccDDsHHcccccccHssHcccccDcccccD",
  "ccccDssHccccccccHDsHHccccccccccD",
  "cccDDsHHcccccccccDssDcccccccccDs",
  "cccDsHHccccccccccDDsDDcccccccDDs",
  "DDDssHccccccccccccDDsDDDDDDDDDss",
  "DDDsHHcccccccccccccDsDDDDDDDDDsH",
  "HHHsHHcccccccccccccDsHHHHHHHHHsH",
  "HHHssHccccccccccccDDsHHHHHHHHHss",
  "cccHsHHcccccDccccDDsHHcccccccHHs",
  "cccDDsHDcccccDcccDssHcccccccccDs",
  "ccccDssDccccccccDDsHHccccccccccD",
  "ccccDDsDDcccccccDssHcccccccccccD",
  "cccccDssDDDDDDDDDsHHcccccccccccc",
  "cccccDDssssssssssHHccccccccccccc",
  "cccccDss........ssHccccccccccccc",
  "cDccDDss.........sHHcccccccccccD",
  "ccccDss..........ssHHccccccccccD",
  "cccDDs............ssDcccccccccDD",
  "cccDss.............sDDcccccccDDs",
  "DDDDs..............ssDDDDDDDDDss",
  "DDDss...............sDDDDDDDDDs.",
  "ssss................sssssssssss.",
];

export type VolcanoDecorKind = "pebbles" | "crack" | "obsidian";

// Over the ground and the ash's crust on the lava's edge (sceneCommon's
// transition overlays, 1), under the lava's bubbles (1.5), the basalt and
// the border's boulders (2), the hero's footprints (4) and shadow (5).
export const VOLCANO_DECOR_DEPTH = 1.2;
// The crater's floor and the bridge's column tops: on the ground itself,
// under the crusts, the dressing and everything else.
export const VOLCANO_FLOOR_DEPTH = 0.5;

export const VOLCANO_DECOR_KEYS: Record<VolcanoDecorKind, string> = {
  pebbles: "volcano-pebbles",
  crack: "volcano-crack",
  obsidian: "volcano-obsidian",
};
export const VOLCANO_SLAB_KEYS = ["volcano-slab-w", "volcano-slab-e"] as const;

// The ash showing in from a side of the crater's floor, in cells, one per
// column (or row) along it: 2 to 6 cells (4 to 12px), lumpy as the ash's
// crust over the lava beside it (sceneCommon CRUST_LUMPS). Each side reads
// it from its own place, so no two sides match.
const RIM = [3, 4, 5, 5, 4, 3, 2, 3, 4, 5, 6, 6, 5, 4, 3, 3, 4, 5, 5, 4, 3, 2, 2, 3, 4, 5, 6, 5, 4, 3, 3, 3];
// a corner between two sides rounds off this far, in cells
const RIM_CORNER = 9;
const RIM_SIDES = ["", "n", "s"].flatMap((ns) => ["", "w", "e"].map((we) => ns + we));

// The crater floor's texture for a cell with the crater's edge on `sides`
// ("n", "s", "w", "e", or two of them at a corner; "" inside).
export function cinderKey(sides: string): string {
  return sides ? `volcano-cinder-${sides}` : "volcano-cinder";
}

// The cinder floor with the ash left showing along `sides` (RIM) and round
// the corner between two of them (RIM_CORNER).
function rimmed(sides: string): string[] {
  const [n, s, w, e] = ["n", "s", "w", "e"].map((side) => sides.includes(side));
  return VOLCANO_CINDER_TILE.map((row, y) =>
    [...row]
      .map((ch, x) => {
        const edge =
          (n && y < RIM[x]) || (s && 31 - y < RIM[(x + 11) % 32]) || (w && x < RIM[(y + 5) % 32]) || (e && 31 - x < RIM[(y + 19) % 32]);
        const cx = w ? x : e ? 31 - x : RIM_CORNER;
        const cy = n ? y : s ? 31 - y : RIM_CORNER;
        const corner = cx < RIM_CORNER && cy < RIM_CORNER && Math.hypot(RIM_CORNER - cx - 0.5, RIM_CORNER - cy - 0.5) > RIM_CORNER;
        return edge || corner ? "." : ch;
      })
      .join(""),
  );
}

// Called with the scene as `this`, as the other bakes are: the form
// check:art reads to pair each grid with its palette. At boot (BootScene).
// The crater's rimmed cells are computed, the cinder's grid with cells cut
// out in its own palette, so check:art (which reads a key written out) leaves
// them alone.
export function bakeVolcanoDecor(this: Phaser.Scene): void {
  makeTexture(this, "volcano-pebbles", VOLCANO_PEBBLES_TILE, VOLCANO_PEBBLES_PALETTE, ART_PX);
  makeTexture(this, "volcano-crack", VOLCANO_CRACK_TILE, VOLCANO_CRACK_PALETTE, ART_PX);
  makeTexture(this, "volcano-obsidian", VOLCANO_OBSIDIAN_TILE, VOLCANO_OBSIDIAN_PALETTE, ART_PX);
  makeTexture(this, "volcano-cinder", VOLCANO_CINDER_TILE, VOLCANO_CINDER_PALETTE, ART_PX);
  makeTexture(this, "volcano-slab-w", VOLCANO_SLAB_W_TILE, VOLCANO_SLAB_PALETTE, ART_PX);
  makeTexture(this, "volcano-slab-e", VOLCANO_SLAB_E_TILE, VOLCANO_SLAB_PALETTE, ART_PX);
  for (const sides of RIM_SIDES) if (sides) makeTexture(this, cinderKey(sides), rimmed(sides), VOLCANO_CINDER_PALETTE, ART_PX);
}
