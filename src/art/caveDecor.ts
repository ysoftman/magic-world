import type Phaser from "phaser";
import { ART_PX, makeTexture } from "../pixelart";

// The cave's and the ABYSS's floor dressing (DungeonScene CAVE_DECOR, abyss.ts
// decor): low things lying on the open floor that block nothing, drawn at
// ART_PX like the town's flowers and stones (art/props.ts), whose "stones"
// joins them as the loose rubble. Each sits low in its 64px texture, its foot
// on row 27 as the stones' is, so it stands on the floor of the cell it is
// put on and under the hero who walks over it. Baked at boot with the
// rest (bakeCaveDecor, BootScene), not in the cave's or the ABYSS's create on
// the first visit: that create is a frame the hero waits on, and with the
// bake in it a touch first entry's longest frame was 50ms on two runs of
// four (2026-11-27, 33ms before; not seen again since the move, nor the boot
// any longer for it).

// the stump of a broken stalagmite and a knob of rock beside it, in the
// cave's own boulder stone (art/tilesets.ts CAVE_ROCK_PALETTE), lit from the
// top left as the boulders are
const CAVE_STALAGMITE_PALETTE = { b: 0x141518, S: 0x2a2c31, D: 0x3c3f45, c: 0x55585f, H: 0x737780 };
const CAVE_STALAGMITE_TILE = [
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
  "...........bb.b.................",
  "..........bHcbDb................",
  "..........bHccDb................",
  ".........bHHcDSb................",
  ".........bHccDSSb...............",
  "........bHHccDDSb...............",
  "........bHcccDDSSb..............",
  ".......bHHcccDDSSb......bbb.....",
  ".......bHccccDDSSSb....bHcDb....",
  "......bHHccccDDSSSb...bHccDSb...",
  ".....bHHcccccDDSSSSb..bHccDSb...",
  "....bbccccccDDDSSSSSbbbcccDSSb..",
  "...bSSDDDDDDDSSSSSSSSbSSDDSSSb..",
  "....bbbbbbbbbbbbbbbbbbbbbbbbb...",
  "................................",
  "................................",
  "................................",
  "................................",
];

// Three crystals in a bed of rubble. A muted teal, not a blue: the star
// shards (ui/StarShards.ts) are pale blue and white splinters, and a blue
// crystal by a shard's spot would be taken for it; nor the violet of the
// ABYSS stair's glow. A faint light of their own in the gloom
// (CAVE_CRYSTAL_GLOW in the scenes).
const CAVE_CRYSTAL_PALETTE = { k: 0x0c2624, d: 0x1f5c58, m: 0x2f8a80, l: 0x5fc4b5, w: 0xb8f0e6, r: 0x1b1c20, R: 0x3c3f45 };
const CAVE_CRYSTAL_TILE = [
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
  "..................k.............",
  ".................kwk............",
  "................kwlk............",
  "................klmk............",
  "...............kwlmdk...........",
  "...............klmmdk...........",
  ".......k.......klmmdk...........",
  "......kwk......kwlmdk.....k.....",
  "......klmk.....klmmdk....kwk....",
  "......klmdk....klmmdk...kwlk....",
  ".......klmdk...klmmdk...klmdk...",
  ".......klmmdk..klmmdk..kwlmdk...",
  "........klmdk..klmmdk..klmdk....",
  "........klmmdk.klmmdk.kwlmdk....",
  ".......rrklmdkrklmmdkrrklmdk....",
  "......rRRrkkkkrrkkkkrRRrkkkr....",
  "......rRRRrrrrRRRrrrRRRRrrRr....",
  ".......rrrrrrrrrrrrrrrrrrrr.....",
  "................................",
  "................................",
  "................................",
  "................................",
];

// Two old bones and a chip of one, dim and dusty. Lying apart, never
// crossed: an X on the ground is the treasure maps' "dig here" (TreasureDig).
const CAVE_BONES_PALETTE = { b: 0x2a2520, d: 0x7d7464, m: 0xa39a86, h: 0xc6bea8 };
const CAVE_BONES_TILE = [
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
  "..................bb............",
  ".................bhhb...........",
  ".................bhmhb..........",
  "..................bmmhb.........",
  "...................bmmhb........",
  "....................bmmhb.......",
  ".....................bmmdbb.....",
  "......................bmmhhb....",
  "......................bhmmdb....",
  ".......................bddb.....",
  "....bb..................bb......",
  "...bhhbbbbbbbbbbbbbbbb..........",
  "...bhmhhhhhhhhhhhhhhmhb.........",
  "...bmmmmmmmmmmmmmmmmmdb.........",
  "...bmdbbbbbbbbbbbbbbmdb...bbb...",
  "....bb..............bb...bhmdb..",
  ".........................bbbb...",
  "................................",
  "................................",
  "................................",
];

export type CaveDecorKind = "stalagmite" | "crystal" | "bones" | "stones";

// On the floor with the town's dressing (TownScene MEADOW_DECOR): over the
// ground and the pools' ripples (3.5), under the hero's shadow (5), the
// roamers and the hero (10).
export const CAVE_DECOR_DEPTH = 4;
// A crystal's own faint light in the gloom (NightOverlay.addLights): in the
// air, as the pools' and the stairs' are, since the lightmap has only the
// near-black floor to give back; teal as the crystal is, and a breath slower
// than the pools'.
export const CAVE_CRYSTAL_GLOW = { radius: 72, color: 0x2dd4bf, strength: 0.14, pulseMs: 5200, air: true } as const;

// the texture each kind draws with ("stones" is the town's, baked at boot)
export const CAVE_DECOR_KEYS: Record<CaveDecorKind, string> = {
  stalagmite: "cave-stalagmite",
  crystal: "cave-crystal",
  bones: "cave-bones",
  stones: "stones",
};

// Called with the scene as `this`, as the other bakes are: the form
// check:art reads to pair each grid with its palette.
export function bakeCaveDecor(this: Phaser.Scene): void {
  makeTexture(this, "cave-stalagmite", CAVE_STALAGMITE_TILE, CAVE_STALAGMITE_PALETTE, ART_PX);
  makeTexture(this, "cave-crystal", CAVE_CRYSTAL_TILE, CAVE_CRYSTAL_PALETTE, ART_PX);
  makeTexture(this, "cave-bones", CAVE_BONES_TILE, CAVE_BONES_PALETTE, ART_PX);
}
