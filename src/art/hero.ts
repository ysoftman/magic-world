import Phaser from "phaser";
import { lookUnlocked } from "../achievements";
import { ART_PX, buildRamp, makeTexture } from "../pixelart";
import { lookPicture, paintHeroSheets, sheetLooksOn } from "../sheetLooks";
import { EQUIP_SHIELD_64, EQUIP_SWORD_64, HERO_HEAD_64, HERO_LEGS_64, HERO_TORSO_64 } from "./hdHero";

// The hero: its 32-cell frames, the looks it can wear (HERO_LOOKS, bakeHero)
// and the gear in its hands. The villagers have bodies of their own (their
// walk sheets, villagerSheets.ts, and npcs.ts where those did not load).

// The hero's colours. Fixed in every look: the outline (k), the skin and its
// shade (s, S), the iris (i), the white of the chest plate and the glints
// (w), the gold trim (y). A look sets five bases: the hair (h), the armour
// (t), the leather of the belt and the boots (b), the trousers (p) and the
// cape (c); the shades are off buildRamp() of each (heroShades below, which
// bakeHero applies to every look; these literals are BLUE's, and check:art
// holds them to it): the hair's shine (H) and shade (d), the armour's lit (T)
// and shaded (u) sides and its deepest shade (U), which is also the cape's
// lining, the boots' shine (B) and the cape's folds (C). Past them, the
// shades only the battle's 64-cell hero draws (art/hdHero.ts): the hair's
// glint (I), the armour's brightest light (V), the cape's light (R), and,
// fixed, the gold's shade (Y) and the mouth (m).
//
// The outline is one near-black (k) round the whole body in every look, the
// sheet's own, so no look's edge depends on its colours: RGB distance 44 or
// more from every ground the hero walks on, the darkest being the cave path's
// specks (0x26231f) and the volcano's scorch (0x2c2527).
const HERO_PALETTE = {
  k: 0x080610,
  s: 0xf8cdb4,
  S: 0xe39c84,
  i: 0x3a6ad8,
  w: 0xf9f3f0,
  y: 0xf5b448,
  h: 0x734647,
  t: 0x4f5da4,
  b: 0x6e4030,
  p: 0x3a4890,
  c: 0xb23238,
  H: 0x96625b,
  d: 0x503136,
  T: 0x7287b9,
  u: 0x3e407d,
  U: 0x343053,
  B: 0x936243,
  C: 0x832939,
  I: 0xa88b81,
  V: 0x9dafc6,
  R: 0xc95d53,
  Y: 0xc1753c,
  m: 0xc8706a,
};

// The hero on a 32-cell grid, drawn at ART_PX (2px), so its texture is the
// same 64px as every other sprite's: the walking sheet's swordsman (2026-12,
// its frames redrawn on this grid a sheet pixel a cell, the head squashed and
// the body stretched to the game's two-head chibi). 29 rows from the hair's
// tallest spike (row 1) to the soles (row 29, where the battle's footing and
// the shadow read the feet), the head 15 of them (52%) down to the chin's
// outline (row 15): a wild crown of spikes over a face turned three quarters
// to the left, big eyes (two cells wide, three tall: a dark lash over the
// iris), the near one by the ear; a scarf under the chin (rows 16-17),
// pauldrons trimmed in gold, a chest plate and the arms hanging to fists at
// the hips (rows 21-22, cells 10-12 and 19-21, mirror images about the
// texture's middle (cells 15|16): the battle draws this frame flipped with the
// gear unflipped, ui/HeroGear.ts), the belt (row 22), short legs and the
// boots with gold cuffs (26-29). The cape hangs from the shoulders behind it
// all, red outside and lined in the armour's deepest shade, swept to the
// right as the sheet draws it.
// Head, torso and legs stack as 16 + 7 + 9 rows (the legs' last two rows
// empty), so a front or back walk frame swaps the legs alone, one boot up a
// row at a time (stand, left, stand, right): the sheet's front frames stand
// and its back has one straight view. The back is the hair from behind over
// the cape, the near fist at its right, the boots' heels under its hem. The
// side (the left is it mirrored) is the face three quarters to the right over
// a torso and legs of 8 + 8 rows taken from the sheet's run: the fists held
// at the belly and the front, the cape trailing and lifting on the strides.
const HERO_HEAD_32 = [
  "................................",
  "..............kk................",
  ".............khdk....kkk........",
  "............khHhdk..khdk........",
  "........kk.khHHhhdkkhhdk........",
  "........khkhHHhhhhdhhhhdkkk.....",
  "......kkhhHHhhhhhdhhHhhhhdk.....",
  ".......khHHhhhhhdhhHHhhhhdk.....",
  "......kdhHhhhhhdhhhhhhhhhhdk....",
  ".....kddhhhdhhdhhhdhhhdhhddk....",
  "......kdhhdshhsdhhdhhhdhhdk.....",
  ".......kdhkksssskkssSdhhdk......",
  ".......kddkisssikssSSdhdk.......",
  "........kdiisssiissSSddk........",
  ".........kSsssssssSkddk.........",
  "..........kkkkkkkkkkkk..........",
];

const HERO_UP_HEAD_32 = [
  "................................",
  "...........kk...................",
  "..........khdk.......kk.........",
  "..........khhdk...kkkk..........",
  "........kkkhHhhkkkkhhdk.kk......",
  ".........khHHhhhhhhhhhhkkk......",
  ".........khHhhhhhhhHhhhhdk......",
  "......kkkhhhhhhhhHHhhhhhdkk.....",
  ".......kdhhhdhhhhhhhhhhhhddk....",
  "........kdhhhhdhhhhhdhhhhdk.....",
  ".......kddhhdhhhhdhhhhdhhdk.....",
  "........kddhdhhdhhhdhhdhdk......",
  ".........kddhddhhddhhddhdk......",
  "..........kddddhddddhdddk.......",
  "...........kddddddddddSk........",
  "...........kkkkkkkkkkkkk........",
];

const HERO_SIDE_HEAD_32 = [
  "................................",
  "................kk..............",
  "..........kk...khdk.............",
  "..........khk..khhdk..kk........",
  "..........khhkkhHhhdkkhk........",
  ".......kk.khHhhHHhhhhhhhk.......",
  ".......khkhHHhhhhhhhHhhhhk......",
  "........khHHhhhhhhhHHhhhhdkk....",
  ".......kdhHhhhhhdhhhhhhhhdk.....",
  "......kddhhhhdhhhhhdhhhhhdk.....",
  ".......kdhhdhhhdhhsdhhshdk......",
  "........kddhdhdSskkkskksk.......",
  "........kddhSsssskissiksk.......",
  ".........kddSssssiissiisk.......",
  "..........kdSSssssssssSk........",
  "...........kkkkkkkkkkkk.........",
];

const HERO_TORSO_32 = [
  "...........kccccccCkcck.........",
  ".........kkTkCccCkTTkcck........",
  "........kctytuVwwVutytkckk......",
  "........kcTtutTwVttutTkccck.....",
  ".......kccttuttttttuttkUcck.....",
  ".......kcksSSkttttksSSkUcck.....",
  ".......kckSSSkbyybkSSSkUcck.....",
];

const HERO_TORSO_BACK_32 = [
  "..........kcccccCccccck.........",
  ".........ktcccccCcccccTk........",
  ".........ktccccCccCcccytk.......",
  "........kkcccccCccCcccktk.......",
  "........kccccCcccCccccksSk......",
  ".......kCcccCccccCcccckSSk......",
  ".......kccccCcccCccccCkkk.......",
];

const HERO_TORSO_SIDE_32 = [
  "........kkkcckVwTkcccCk.........",
  "....kkkkcccckTVTtkccCk..........",
  "....kccccccUktTttuttTk..........",
  "....kcccccUUkttTtuttTk..........",
  "....kccccUUUkuttkttssk..........",
  "....kcccUUUUkuukssSkSSk.........",
  "....kccUUUkktuukSSSkkk..........",
  "....kkkkUk.kbbbkkkkkkk..........",
];

// the side's strides: the same torso, the cape lifted behind it (two ways,
// so the strides don't repeat each other)
const HERO_TORSO_SIDE_FLY_32 = [
  "........kkkcckVwTkcccCk.........",
  "...kkkkkcccckTVTtkccCk..........",
  "..kccccccccUktTttuttTk..........",
  "..kCccccccUUkttTtuttTk..........",
  "...kkCcccUUUkuttkttssk..........",
  ".....kkkcUUUkuukssSkSSk.........",
  "........kUUktuukSSSkkk..........",
  "........kkkkbbbkkkkykk..........",
];

const HERO_TORSO_SIDE_FLY_B_32 = [
  "........kkkcckVwTkcccCk.........",
  "....kkkkcccckTVTtkccCk..........",
  "..kkcccccccUktTttuttTk..........",
  "..kCcccccCUUkttTtuttTk..........",
  "..kCcccccUUUkuttkttssk..........",
  "...kkkcccUUUkuukssSkSSk.........",
  "......kkkUUktuukSSSkkk..........",
  "........kkkkbbbkkkkykk..........",
];

// standing, and each boot a row up
const HERO_LEGS_32 = [
  ".......kCkkkkppppppkkkkUUcck....",
  "........k.kppppuppppkUUUccCk....",
  "..........kppppkppppkUUUccCk....",
  "..........kyyyykyyyykUUccCk.....",
  "..........kbBbbkbbBbkkUcCk......",
  ".........kbbBbbkbbBbbkkkkk......",
  ".........kkkkkkkkkkkkk..........",
  "................................",
  "................................",
];

const HERO_STEP_A_32 = [
  ".......kCkkkkppppppkkkkUUcck....",
  "........k.kppppuppppkUUUccCk....",
  "..........kyyyykppppkUUUccCk....",
  "..........kbBbbkyyyykUUccCk.....",
  ".........kbbBbbkbbBbkkUcCk......",
  ".........kkkkkkkbbBbbkkkkk......",
  "...............kkkkkkk..........",
  "................................",
  "................................",
];

const HERO_STEP_B_32 = [
  ".......kCkkkkppppppkkkkUUcck....",
  "........k.kppppuppppkUUUccCk....",
  "..........kppppkyyyykUUUccCk....",
  "..........kyyyykbbBbkUUccCk.....",
  "..........kbBbbkbbBbbkUcCk......",
  ".........kbbBbbkkkkkkkkkkk......",
  ".........kkkkkkk................",
  "................................",
  "................................",
];

// from behind: the heels under the cape's hem
const HERO_BACK_LEGS_32 = [
  "......kCcccCccccCccccCcck.......",
  "......kccccCcccccCccccCck.......",
  "......kCCCCCCCCCCCCCCCCCk.......",
  ".......kkkkbBbkkkkbBbkkkk.......",
  "..........kbBbk...kbBbk.........",
  "..........kbbbk...kbbbk.........",
  "..........kkkkk...kkkkk.........",
  "................................",
  "................................",
];

const HERO_BACK_STEP_A_32 = [
  "......kCcccCccccCccccCcck.......",
  "......kccccCcccccCccccCck.......",
  "......kCCCCCCCCCCCCCCCCCk.......",
  ".......kkkkbBbkkkkbBbkkkk.......",
  "..........kbbbk...kbBbk.........",
  "..........kkkkk...kbbbk.........",
  "..................kkkkk.........",
  "................................",
  "................................",
];

const HERO_BACK_STEP_B_32 = [
  "......kCcccCccccCccccCcck.......",
  "......kccccCcccccCccccCck.......",
  "......kCCCCCCCCCCCCCCCCCk.......",
  ".......kkkkbBbkkkkbBbkkkk.......",
  "..........kbBbk...kbbbk.........",
  "..........kbbbk...kkkkk.........",
  "..........kkkkk.................",
  "................................",
  "................................",
];

// side on: standing, then the walk: a stride, the legs passing (the back
// boot lifted behind), the other stride, the other pass
const HERO_SIDE_STAND_32 = [
  "....kk..kpkppkpppppk............",
  "........kpppk.kppppk............",
  ".......kyyyk..kyyyyk............",
  ".......kbBbk..kbbBbk............",
  "......kbbBbk..kbbBbbk...........",
  "......kkkkkk..kkkkkkk...........",
  "................................",
  "................................",
];

const HERO_SIDE_STRIDE_A_32 = [
  "........kpppkkkppppk............",
  ".......kpppk...kppppk...........",
  "......kyyyk.....kyyyyk..........",
  ".....kbBbk......kbbBbk..........",
  "....kbbBbk......kbbBbbk.........",
  "....kkkkkk......kkkkkkk.........",
  "................................",
  "................................",
];

const HERO_SIDE_PASS_A_32 = [
  "........kpkppkppppk.............",
  "........kyyyk.kppppk............",
  ".......kbBbk..kyyyyk............",
  ".......kkkkk..kbbBbk............",
  "..............kbbBbbk...........",
  "..............kkkkkkk...........",
  "................................",
  "................................",
];

const HERO_SIDE_STRIDE_B_32 = [
  "........kpppkkkppppk............",
  ".......kpppk...kppppk...........",
  "......kyyyk.....kyyyyk..........",
  ".....kbbBk......kbBbbk..........",
  "....kbbbBk......kbBbbbk.........",
  "....kkkkkk......kkkkkkk.........",
  "................................",
  "................................",
];

const HERO_SIDE_PASS_B_32 = [
  "........kpkppkppppk.............",
  "........kyyyk.kppppk............",
  ".......kbbBk..kyyyyk............",
  ".......kkkkk..kbBbbk............",
  "..............kbBbbbk...........",
  "..............kkkkkkk...........",
  "................................",
  "................................",
];

// The looks a hero can wear: hair (h), armour (t), leather (b), trousers (p)
// and cape (c) over the same skin, eyes, gold and outline. BLUE restates
// HERO_PALETTE's own bases, so picking it again restores the original. Each
// cape stands apart from its armour and its hair, as the sheet's red does
// from the blue. The last four are earned with achievements (achievements.ts
// LOOK_MILESTONES: 10, 20, 30 and 38), GOLD the showiest. Names stay within
// 7 glyphs, the picker's 144px frames at retroStyle(5).
export const HERO_LOOKS = [
  { name: "BLUE", h: 0x734647, t: 0x4f5da4, b: 0x6e4030, p: 0x3a4890, c: 0xb23238 },
  { name: "RED", h: 0xe0b354, t: 0xd23c3c, b: 0x5a3a20, p: 0x3d2b2b, c: 0x2f4a9a },
  { name: "GREEN", h: 0x9c4a1e, t: 0x34b55e, b: 0x7a5530, p: 0x34402a, c: 0xd9a43a },
  { name: "VIOLET", h: 0xcfd2dc, t: 0x9258dc, b: 0x5b3a6e, p: 0x2c2645, c: 0x2aa198 },
  { name: "TEAL", h: 0x2b2118, t: 0x14b8a6, b: 0x6b4a2a, p: 0x253244, c: 0xe0782a },
  { name: "CRIMSON", h: 0x1c1917, t: 0xb91c3c, b: 0xd4a24c, p: 0x1f2937, c: 0xe8e0d0 },
  { name: "NIGHT", h: 0xe7e5f0, t: 0x3730a3, b: 0xa1a1aa, p: 0x18181b, c: 0x5b2a86 },
  { name: "GOLD", h: 0xfde68a, t: 0xf2b705, b: 0x7f1d1d, p: 0x3b2410, c: 0xa3162b },
] as const;

// a look's hair, armour, leather and cape shading, off its own colours
const heroShades = ({ h, t, b, c }: { h: number; t: number; b: number; c: number }) => {
  const [hair, armour, leather, cape] = [buildRamp(h), buildRamp(t), buildRamp(b), buildRamp(c)];
  return {
    H: hair[3],
    d: hair[1],
    T: armour[3],
    u: armour[1],
    U: armour[0],
    B: leather[3],
    C: cape[1],
    I: hair[4],
    V: armour[4],
    R: cape[3],
  };
};

const heroLookPalette = (look: number) => {
  const { name: _name, ...slots } = HERO_LOOKS[look] ?? HERO_LOOKS[0];
  return { ...HERO_PALETTE, ...heroShades(slots), ...slots };
};

const flipRows = (rows: string[]): string[] => rows.map((r) => [...r].reverse().join(""));

// Every hero frame, drawn with HERO_PALETTE as it stands. A `this` function
// rather than a scene method so bakeHero() can redraw from any scene, and
// still `makeTexture(this, ..., HERO_PALETTE)` so check:art pairs these grids
// with their palette like every other bake (its ALIAS names the legs of
// each walk and the side's torsos below).
function drawHero(this: Phaser.Scene): void {
  const frontWalk = [HERO_LEGS_32, HERO_STEP_A_32, HERO_LEGS_32, HERO_STEP_B_32];
  const backWalk = [HERO_BACK_LEGS_32, HERO_BACK_STEP_A_32, HERO_BACK_LEGS_32, HERO_BACK_STEP_B_32];
  const sideWalk = [HERO_SIDE_STRIDE_A_32, HERO_SIDE_PASS_A_32, HERO_SIDE_STRIDE_B_32, HERO_SIDE_PASS_B_32];
  const sideTorsos = [HERO_TORSO_SIDE_FLY_32, HERO_TORSO_SIDE_32, HERO_TORSO_SIDE_FLY_B_32, HERO_TORSO_SIDE_32];
  for (let i = 0; i < frontWalk.length; i++) {
    const front = frontWalk[i];
    const back = backWalk[i];
    const side = sideWalk[i];
    const sideTorso = sideTorsos[i];
    makeTexture(this, `hero-down-${i}`, [...HERO_HEAD_32, ...HERO_TORSO_32, ...front], HERO_PALETTE, ART_PX);
    makeTexture(this, `hero-up-${i}`, [...HERO_UP_HEAD_32, ...HERO_TORSO_BACK_32, ...back], HERO_PALETTE, ART_PX);
    makeTexture(this, `hero-right-${i}`, [...HERO_SIDE_HEAD_32, ...sideTorso, ...side], HERO_PALETTE, ART_PX);
    makeTexture(this, `hero-left-${i}`, [...flipRows(HERO_SIDE_HEAD_32), ...flipRows(sideTorso), ...flipRows(side)], HERO_PALETTE, ART_PX);
  }

  makeTexture(this, "hero-idle-down", [...HERO_HEAD_32, ...HERO_TORSO_32, ...HERO_LEGS_32], HERO_PALETTE, ART_PX);
  makeTexture(this, "hero-idle-up", [...HERO_UP_HEAD_32, ...HERO_TORSO_BACK_32, ...HERO_BACK_LEGS_32], HERO_PALETTE, ART_PX);
  makeTexture(this, "hero-idle-right", [...HERO_SIDE_HEAD_32, ...HERO_TORSO_SIDE_32, ...HERO_SIDE_STAND_32], HERO_PALETTE, ART_PX);
  makeTexture(
    this,
    "hero-idle-left",
    [...flipRows(HERO_SIDE_HEAD_32), ...flipRows(HERO_TORSO_SIDE_32), ...flipRows(HERO_SIDE_STAND_32)],
    HERO_PALETTE,
    ART_PX,
  );

  // the frame the battle shows, at twice the cells (battleHd.ts), in the same look
  makeTexture(this, "hero-down-0@hd", [...HERO_HEAD_64, ...HERO_TORSO_64, ...HERO_LEGS_64], HERO_PALETTE, 1);
}

// One idle frame per look for the pickers (ui/LookPicker.ts), under keys of
// their own, so showing all of them at once never touches the hero-* textures;
// and the battle's frame at twice the cells in that look ("@hd"), which the
// look picker draws at 2x: its 2px cells, where the idle frame at 2x was 4px.
// Drawn through `scene`, not `this`: check:art reads `makeTexture(this, ...)`
// calls with a named palette, and a computed one would throw its pairing off.
function drawLookPreviews(scene: Phaser.Scene): void {
  HERO_LOOKS.forEach((_, i) => {
    makeTexture(scene, `hero-look-${i}`, [...HERO_HEAD_32, ...HERO_TORSO_32, ...HERO_LEGS_32], heroLookPalette(i), ART_PX);
    makeTexture(scene, `hero-look-${i}@hd`, [...HERO_HEAD_64, ...HERO_TORSO_64, ...HERO_LEGS_64], heroLookPalette(i), 1);
  });
}

/**
 * The sprite sheet's hero in look `look` as a `w` x `h` picture, its feet on
 * the bottom edge (sheetLooks.ts: the save card, the look picker), or null
 * where the sheet or the maps that recolour it did not load: the grid's
 * hero-look-<look> instead, for every look alike (sheetLooksOn).
 */
export function sheetLookPicture(scene: Phaser.Scene, look: number, w: number, h: number): string | null {
  if (!sheetLooksOn(scene)) return null;
  const index = HERO_LOOKS[look] ? look : 0;
  return lookPicture(scene, String(index), index ? HERO_LOOKS[index] : null, HERO_LOOKS[0], w, h);
}

// the look the hero-* textures currently show; BootScene bakes BLUE
let bakedLook = 0;

/**
 * Redraws the hero-* textures in `look` (an index into HERO_LOOKS; anything
 * else is BLUE), under the same keys, so every scene, the walk animations
 * and the battle sprite (hero-down-0@hd, drawn here too) pick it up with no
 * change of their own. Phaser's generateTexture draws onto an existing canvas
 * texture without clearing it, so each one is cleared first; the Texture and
 * Frame objects stay the same, which keeps the walk animations' frame
 * references valid. The villagers have textures of their own, so they're
 * untouched. The sprite sheet's hero (sheets.ts) is baked again in the look
 * too, its textures drawn over in place the same way (sheetLooks.ts).
 * A no-op when that look is already baked. A look the save's achievements
 * haven't earned (lookUnlocked) is BLUE too, though the count never drops.
 */
export function bakeHero(scene: Phaser.Scene, look: number): void {
  const index = HERO_LOOKS[look] && lookUnlocked(look) ? look : 0;
  if (index === bakedLook) return;
  Object.assign(HERO_PALETTE, heroLookPalette(index));
  for (const key of scene.textures.getTextureKeys()) {
    if (!key.startsWith("hero-") || key.startsWith("hero-look-")) continue;
    const tex = scene.textures.get(key);
    if (tex instanceof Phaser.Textures.CanvasTexture) tex.clear();
  }
  drawHero.call(scene);
  paintHeroSheets(scene, index ? HERO_LOOKS[index] : null, HERO_LOOKS[0]);
  bakedLook = index;
}

// The gear in the hero's hands, on the hero's own 32-cell grid at ART_PX,
// each with the hand's grip at the centre cell (16,16): ui/HeroGear.ts puts
// that cell on the hero's hand. The blade rises from the hand up and out at
// 45 degrees, lit along its upper edge (W) and shaded along its lower (v),
// past a cross-guard, with the pommel below the grip; the shield is a small
// heater (8x10 cells, a third of the hero's height) with a lit rim (h)
// and a glint on the boss (w), hung from the hand beside the body.
// (G the guard's shade and B the grip's wrap, the battle's 64-cell blade's
// own, art/hdHero.ts; d its back edge)
const EQUIP_SWORD_PALETTE = { w: 0xd1d5db, d: 0x64748b, g: 0xf59e0b, b: 0x6b4226, W: 0xf8fafc, v: 0xa3aab5, G: 0xb45309, B: 0x9a6a3a };
const EQUIP_SWORD_32 = [
  "................................",
  "................................",
  "................................",
  "............................W...",
  "...........................WW...",
  "..........................Wwv...",
  ".........................Wwv....",
  "........................Wwv.....",
  ".......................Wwv......",
  "......................Wwv.......",
  ".....................Wwv........",
  "....................Wwv.........",
  "...................Wwv..........",
  "...............g..Wwv...........",
  "................gWwv............",
  ".................g..............",
  "...............bb.g.............",
  "..............bb...g............",
  ".............bb.................",
  "............gg..................",
  "............gg..................",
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
];

// the starting shield is wood: a dark rim, a knot for a boss (g the grain
// on the battle's 64-cell shield, art/hdHero.ts)
const EQUIP_SHIELD_PALETTE = { s: 0x5c3a1e, S: 0x9a6a3a, d: 0x6b4423, h: 0xc08a52, w: 0xd6cbb5, g: 0x86592f };
const EQUIP_SHIELD_32 = [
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
  "............ssssssss............",
  "............shhSSSSs............",
  "............shSSSSSs............",
  "............sSSddSSs............",
  "............sSSdwSSs............",
  "............sSSSSSds............",
  ".............sSSSSs.............",
  ".............sSSSds.............",
  "..............sSSs..............",
  "...............ss...............",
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
];

// The tiers read by colour: a wooden shield and a plain blade with a gold
// guard, then IRON in a low-saturation blue-grey steel (a bright rim round a
// dark face), then MYTHRIL in bright cyan. IRON was once blue too and sat
// beside MYTHRIL, and the grey starting shield sat beside IRON.
const EQUIP_IRON_SWORD_PALETTE = { w: 0xb3c0cf, d: 0x334155, g: 0x8a9ab0, b: 0x3a4150, W: 0xe8edf3, v: 0x7a899d, G: 0x5b687c, B: 0x5a6476 };
const EQUIP_IRON_SHIELD_PALETTE = { s: 0xb4c1d0, S: 0x4b6080, d: 0x2e3b4e, h: 0xdbe3ec, w: 0xf4f7fa, g: 0x42566f };
const EQUIP_MYTHRIL_SWORD_PALETTE = {
  w: 0xe0f2fe,
  d: 0x38bdf8,
  g: 0xa5f3fc,
  b: 0x1e3a8a,
  W: 0xffffff,
  v: 0xa9d8f2,
  G: 0x22a5c9,
  B: 0x3b62c4,
};
const EQUIP_MYTHRIL_SHIELD_PALETTE = { s: 0x7dd3fc, S: 0x38bdf8, d: 0x0ea5e9, h: 0xbae6fd, w: 0xf0f9ff, g: 0x2eb0ee };

// BootScene's bake: the hero in BLUE, the look pickers' previews and the
// gear in the hero's hands, wood to MYTHRIL, each with the battle's 64-cell
// copy (art/hdHero.ts; the forged pieces are ui/Blacksmith's, and the battle
// smooths their outline instead, battleHd.ts). Called with the scene as
// `this`, as drawHero is.
export function bakeHeroArt(this: Phaser.Scene): void {
  drawHero.call(this);
  drawLookPreviews(this);

  makeTexture(this, "equip-sword", EQUIP_SWORD_32, EQUIP_SWORD_PALETTE, ART_PX);
  makeTexture(this, "equip-shield", EQUIP_SHIELD_32, EQUIP_SHIELD_PALETTE, ART_PX);
  makeTexture(this, "equip-iron-sword", EQUIP_SWORD_32, EQUIP_IRON_SWORD_PALETTE, ART_PX);
  makeTexture(this, "equip-iron-shield", EQUIP_SHIELD_32, EQUIP_IRON_SHIELD_PALETTE, ART_PX);
  makeTexture(this, "equip-mythril-sword", EQUIP_SWORD_32, EQUIP_MYTHRIL_SWORD_PALETTE, ART_PX);
  makeTexture(this, "equip-mythril-shield", EQUIP_SHIELD_32, EQUIP_MYTHRIL_SHIELD_PALETTE, ART_PX);

  makeTexture(this, "equip-sword@hd", EQUIP_SWORD_64, EQUIP_SWORD_PALETTE, 1);
  makeTexture(this, "equip-shield@hd", EQUIP_SHIELD_64, EQUIP_SHIELD_PALETTE, 1);
  makeTexture(this, "equip-iron-sword@hd", EQUIP_SWORD_64, EQUIP_IRON_SWORD_PALETTE, 1);
  makeTexture(this, "equip-iron-shield@hd", EQUIP_SHIELD_64, EQUIP_IRON_SHIELD_PALETTE, 1);
  makeTexture(this, "equip-mythril-sword@hd", EQUIP_SWORD_64, EQUIP_MYTHRIL_SWORD_PALETTE, 1);
  makeTexture(this, "equip-mythril-shield@hd", EQUIP_SHIELD_64, EQUIP_MYTHRIL_SHIELD_PALETTE, 1);
}
