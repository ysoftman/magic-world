import type Phaser from "phaser";
import { ART_PX, makeTexture } from "../pixelart";

// The town's people, from the second character sheet, the one drawn four ways
// round (front, three quarters, back, side), in the hero's two-head build
// (art/hero.ts): 32 cells at ART_PX, the head about half the height down to
// the chin's outline on row 15, the eyes on rows 11..13 (a dark lid over two
// rows of blue), short body and legs, the feet on row 29 where the shadow and
// the talk radius read them. One dark outline (k, the hero's) round every
// figure; where an arm meets the body the boundary is the sleeve's own shade.
// The standing NPCs face front; the town's seven and the field's PEDDLER stand
// on these only where their sheets did not load (npcSheets.ts: all of a sheet
// or none). The walking villagers (ui/Villagers.ts) have a
// front, a back and a side (to the right; the left is the sprite flipped),
// each a head and torso (rows 0..23) over one of three legs grids (rows
// 24..31): standing, and a walk's two steps. They walk on these only where
// their walk sheets did not load (villagerSheets.ts: all of a sheet or none).

// FARMER: the village boy (r1c1-4), shaggy brown hair, a green tunic laced
// orange at the neck, olive trousers and brown boots. The fallback "npc"
// below is his front in greys.

const FARMER_PALETTE = {
  k: 0x080610,
  d: 0x5d3022,
  h: 0x8a4f33,
  H: 0xb0703f,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  g: 0x7c9a3c,
  G: 0xa3bf5a,
  n: 0x556b2c,
  y: 0xe0a048,
  b: 0x6e4030,
  p: 0x5a4a32,
  P: 0x463a28,
  o: 0x6e3e26,
  O: 0x8e5a3a,
};

const FARMER_TOP_32 = [
  "................................",
  "...........kk...kk..............",
  "..........khHk.khHk.kk..........",
  ".........khHHhdhHHhdhHk.........",
  "........khHHhhhHHhhhhhhk........",
  ".......khHhhhhHhhhhhhhhdk.......",
  ".......khhhhhhhhhhhhhhhdk.......",
  "......kdhhhdhhhhhdhhhhhddk......",
  ".....kdhhhdhhhhhdhhhhdhhhdk.....",
  "......kdhdhhhhhdhhhhdhhdhk......",
  "......kdhdsshhdsshhdsshdhk......",
  "......kdhsskksssssskksshdk......",
  "......kdhsskissssssiksshdk......",
  ".......kdSsiissssssiisSdk.......",
  "........kSrsssssmssssrSk........",
  ".........kkkkkkkkkkkkkk.........",
  "..........kggnySSynggk..........",
  "........kgGggggyyggggGgk........",
  "........kgGnggGggGggnGgk........",
  "........kgnnggggggggnngk........",
  "........ksSnggggggggnSsk........",
  "........ksSkbbbyybbbkSsk........",
  "........kSSkggggggggkSSk........",
  ".........kkkgnggggnnkkk.........",
];

const FARMER_BACK_TOP_32 = [
  "................................",
  "...........kk...kk..............",
  "..........khHk.khHk.kk..........",
  ".........khHHhdhHHhdhHk.........",
  "........khHHhhhHHhhhhhhk........",
  ".......khHhhhdhhhhdhhhhdk.......",
  ".......khhhhdhhhhhhdhhhhk.......",
  "......kdhhhdhhhhhhdhhhhddk......",
  ".....kdhhhdhhhhhhhhdhhhhhdk.....",
  "......kdhdhhhdhhhhdhhhdhhk......",
  "......kdhdhhdhhhhhhdhhdhdk......",
  "......kdhhdhhdhhhhdhhdhhdk......",
  "......kdhdhhdhhhhhhdhhdhdk......",
  ".......kdhdhdhhhhhhdhdhdk.......",
  "........kddhdhdhhdhdhddk........",
  ".........kkkkSSSSSSkkkk.........",
  "..........kggggggggggk..........",
  "........kgGggggggggggGgk........",
  "........kgGnggggggggnGgk........",
  "........kgnnggggggggnngk........",
  "........ksSnggnggnggnSsk........",
  "........ksSkbbbbbbbbkSsk........",
  "........kSSkggggggggkSSk........",
  ".........kkkgnggggngkkk.........",
];

const FARMER_SIDE_TOP_32 = [
  "................................",
  "..............kk.kk.............",
  "...........kkkhHkhHk............",
  ".........kkhhHHhdhHHkk..........",
  "........khhHHhhhhhhhhhk.........",
  ".......khHHhhhhhhhhhhhhk........",
  "......khHhhhhhhhhhhhhhhhk.......",
  ".....kdhhhhdhhhhhhhhhhhhdk......",
  "......kdhhdhhhhdhhhhdhhhhdk.....",
  ".....kddhdhhhhdhhhhdhhhhhhk.....",
  "......kdhhdhhhdhhhhsshhsshk.....",
  ".......kdhhdhhdhhsskksssksk.....",
  ".......kdhdhhdSsssskisssisk.....",
  "........kdhdhdSssssiisssiSk.....",
  ".........kdhdSsssrssssmSk.......",
  "..........kkkkkkkkkkkkkk........",
  "............kgnyySk.............",
  "..........kgGgggggyGk...........",
  ".........kngGggggGnGgk..........",
  ".........knngggggGnggk..........",
  ".........kSnggggggnssk..........",
  ".........kSkbbbbbyksSk..........",
  ".........kkkgggggnkSSk..........",
  "..........kggggnnkkkk...........",
];

// Trousers and boots for the farmer and the fisher (each palette has its own p,
// P, o and O), front and back alike: standing, then a step with one boot a row
// up (the left, then the right). Side on: standing, and a stride.

const VILLAGER_LEGS_32 = [
  "..........kpppPkkPpppk..........",
  "..........kpppPkkPpppk..........",
  "..........kpppPkkPpppk..........",
  ".........kOooookkooooOk.........",
  ".........koooookkoooook.........",
  ".........kkkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

const VILLAGER_STEP_A_32 = [
  "..........kpppPkkPpppk..........",
  "..........kpppPkkPpppk..........",
  ".........kOooookkPpppk..........",
  ".........koooookkooooOk.........",
  ".........kkkkkkkkoooook.........",
  "................kkkkkkk.........",
  "................................",
  "................................",
];

const VILLAGER_STEP_B_32 = [
  "..........kpppPkkPpppk..........",
  "..........kpppPkkPpppk..........",
  "..........kpppPkkooooOk.........",
  ".........kOooookkoooook.........",
  ".........koooookkkkkkkk.........",
  ".........kkkkkkk................",
  "................................",
  "................................",
];

const VILLAGER_SIDE_LEGS_32 = [
  "...........kpppppPk.............",
  "...........kpppppPk.............",
  "...........kppPpppk.............",
  "...........kOooooook............",
  "...........kooooooOok...........",
  "...........kkkkkkkkkk...........",
  "................................",
  "................................",
];

const VILLAGER_SIDE_STRIDE_32 = [
  "...........kpppppPk.............",
  "..........kppPkkppPk............",
  ".........kppPk..kppPk...........",
  "........kOook....kOoook.........",
  "........koooOk...kooooOk........",
  "........kkkkkk...kkkkkkk........",
  "................................",
  "................................",
];

// FISHER: the cook (r2c1-4) in a fisherman's yellow sou'wester for the toque,
// its back brim over the neck: short dark hair, a white mustache, the white
// jacket and red neckerchief, navy trousers.

const FISHER_PALETTE = {
  k: 0x080610,
  y: 0xf0c020,
  Y: 0xfde68a,
  u: 0xb08010,
  h: 0x5a3a2a,
  d: 0x3a2418,
  s: 0xf6c9a8,
  S: 0xdca080,
  r: 0xf0907a,
  m: 0xa0584a,
  i: 0x3a6ad8,
  w: 0xe6e6ee,
  W: 0xffffff,
  a: 0xb8b8cc,
  q: 0xc8322c,
  Q: 0xe8604f,
  p: 0x34405a,
  P: 0x242c40,
  o: 0x4a2f1a,
  O: 0x6e4a2a,
};

const FISHER_TOP_32 = [
  "................................",
  "................................",
  "............kkkkkkkk............",
  "..........kkyYYyyYYykk..........",
  ".........kyYYyyyyyyYYyk.........",
  "........kyYyyyyyyyyyyYyk........",
  "........kyyyyyyyyyyyyyyk........",
  ".....kkkyyyyyyyyyyyyyyyykkk.....",
  "....kuuuuuuuuuuuuuuuuuuuuuuk....",
  ".....kkkhdssssssssssssdhkkk.....",
  ".......khsssssssssssssshk.......",
  ".......khsskksssssskksshk.......",
  ".......khsskissssssiksshk.......",
  ".......kSssiissssssiissSk.......",
  "........kSrsssWWWWsssrSk........",
  ".........kkkkkkkkkkkkkk.........",
  "..........kwwqqQQqqwwk..........",
  "........kwWwwqqQQqqwwWwk........",
  "........kwWawwqwwqwwaWwk........",
  "........kwWawwwwwwwwaWwk........",
  "........kwaawwwwwwwwaawk........",
  "........ksSawwwwwwwwaSsk........",
  "........kSSkwwwwwwwwkSSk........",
  ".........kkkwawwwwaakkk.........",
];

const FISHER_BACK_TOP_32 = [
  "................................",
  "................................",
  "............kkkkkkkk............",
  "..........kkyYYyyYYykk..........",
  ".........kyYYyyyyyyYYyk.........",
  "........kyYyyyyyyyyyyYyk........",
  "........kyyyyyyyyyyyyyyk........",
  ".....kkkyyyyyyyyyyyyyyyykkk.....",
  "....kuuuuuuuuuuuuuuuuuuuuuuk....",
  ".....kkkuyyyyyyyyyyyyyyukkk.....",
  ".......kuyyyyyyyyyyyyyyuk.......",
  ".......kuuyyyyyyyyyyyyuuk.......",
  ".......khuuuuuuuuuuuuuuhk.......",
  ".......khhdhhhhddhhhhdhhk.......",
  "........khhhdhhhhhhdhhhk........",
  ".........kSSSSSSSSSSSSk.........",
  "..........kqqqqQQqqqqk..........",
  "........kwWwwwwwwwwwwWwk........",
  "........kwWawwwwwwwwaWwk........",
  "........kwWawwwwwwwwaWwk........",
  "........kwaawwwwwwwwaawk........",
  "........ksSawwwwwwwwaSsk........",
  "........kSSkwwwwwwwwkSSk........",
  ".........kkkwawwwwawkkk.........",
];

const FISHER_SIDE_TOP_32 = [
  "................................",
  "................................",
  ".............kkkkk..............",
  "...........kkyYYyykk............",
  "..........kyYYyyyyyyk...........",
  ".........kyYyyyyyyyyk...........",
  ".........kyyyyyyyyyyyk..........",
  "......kkkyyyyyyyyyyyykkk........",
  ".....kuuuuuuuuuuuuuuuuuuuuk.....",
  "......kkuyyhhdhssssssssssk......",
  "......kuyyyhhdhsssssssssssk.....",
  ".......kuuuhhdhhssskksssksk.....",
  ".......kdhdhhdSsssskisssisk.....",
  "........kdhdhdSssssiisssiSk.....",
  ".........kdhdSsssrsssWWWk.......",
  "..........kkkkkkkkkkkkkk........",
  "............kwqqqQk.............",
  "..........kwWwwwqqQWk...........",
  ".........kawWwwwwWaWwk..........",
  ".........kaawwwwwWawwk..........",
  ".........kSawwwwwwassk..........",
  ".........kSkwwwwwwksSk..........",
  ".........kkkwwwwwakSSk..........",
  "..........kwwwwaakkkk...........",
];

// TRAVELER: the nun (r2c13-16), a pilgrim on the road: a charcoal veil edged
// white over light-brown hair, a white wimple and front with a gold cross, a
// charcoal habit to the ankles, so her legs are its hem and her shoes. The
// sheet's side view faces left; this one is it turned right like the others.

const TRAVELER_PALETTE = {
  k: 0x080610,
  v: 0x4a4858,
  V: 0x6e6c80,
  x: 0x2e2c3a,
  W: 0xf6f4fa,
  w: 0xe2dfea,
  a: 0xb4b0c4,
  h: 0xc89a5a,
  H: 0xe0b878,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  y: 0xd8a040,
  c: 0x44424f,
  C: 0x5e5c6c,
  n: 0x2a2834,
  o: 0x2a2430,
  O: 0x48404e,
};

const TRAVELER_TOP_32 = [
  "................................",
  "............kkkkkkkk............",
  "..........kkvVVVVVVvkk..........",
  ".........kvVVVvvvvVVVvk.........",
  "........kvVVvvvvvvvvVVvk........",
  ".......kvVvvvvvyyvvvvvVvk.......",
  ".......kvvvvvvvyyvvvvvvvk.......",
  "......kvvvWWWWWWWWWWWWvvvk......",
  "......kvvWhhhHhhhhHhhhWvvk......",
  "......kvWhhhhsssssshhhhWvk......",
  "......kvWhhsssssssssshhWvk......",
  "......kvWhskksssssskkshWvk......",
  "......kvWhskissssssikshWvk......",
  "......kvWhSiissssssiiShWvk......",
  "......kvvWkSrssmmssrSkWvvk......",
  "......kvvWWWaaaaaaaaWWWvvk......",
  "......kvvWWWWWWWWWWWWWWvvk......",
  ".....kvvxccnwwwyywwwnccxvvk.....",
  ".....kvvxcCnwwyyyywwnCcxvvk.....",
  ".....kvvxcCnawwyywwanCcxvvk.....",
  ".....kvvxcCnawwwwwwanCcxvvk.....",
  ".....kvvxsSnawwwwwwanSsxvvk.....",
  ".....kvvxSSkawwwwwwakSSxvvk.....",
  ".....kxxxkkcawwwwwwackkxxxk.....",
];

const TRAVELER_BACK_TOP_32 = [
  "................................",
  "............kkkkkkkk............",
  "..........kkvVVVVVVvkk..........",
  ".........kvVVVvvvvVVVvk.........",
  "........kvVVvvvvvvvvVVvk........",
  ".......kvVvvvvvvvvvvvvVvk.......",
  ".......kvvvvvvvvvvvvvvvvk.......",
  "......kvVVvvvvvvvvvvvvVVvk......",
  "......kvVvvvvvvvvvvvvvvVvk......",
  "......kvVvvvvvvvvvvvvvvVvk......",
  "......kvvvvvvvvvvvvvvvvvvk......",
  "......kvvvvxvvvvvvvvxvvvvk......",
  "......kxvvvxvvvvvvvvxvvvxk......",
  "......kxvvvxvvvvvvvvxvvvxk......",
  "......kxxvvxvvvvvvvvxvvxxk......",
  "......kxxvvxvvvvvvvvxvvxxk......",
  "......kxxvvxvvvvvvvvxvvxxk......",
  ".....kxxvvvxvvvvvvvvxvvvxxk.....",
  ".....kxvvvvxvvvvvvvvxvvvvxk.....",
  ".....kxxcCnkkkkkkkkkknCcxxk.....",
  "......kxcCnawwwyywwwanCcxk......",
  "......kxsSnawwyyyywwanSsxk......",
  "......kxSSkawwwyywwwakSSxk......",
  "......kkkkcawwwyywwwackkkk......",
];

const TRAVELER_SIDE_TOP_32 = [
  "................................",
  ".............kkkkk..............",
  "...........kkvVVVvkk............",
  "..........kvVVVvvvvk............",
  ".........kvVVvvvvvvvk...........",
  "........kvVvvvvvvvvvk...........",
  "........kvvvvvvvvvvvvk..........",
  ".......kvvvvvvWWWWWWWk..........",
  ".......kvvvvvvWhhHhhhhk.........",
  ".......kvvvvvvWhhssssssk........",
  ".......kxvvvvvWhsssssssk........",
  ".......kxvvvvvWhsskksskSk.......",
  ".......kxvvvvvWhsskissisk.......",
  ".......kxxvvvvWhSsiissiSk.......",
  ".......kxxvvvvvWSsrssmSk........",
  ".......kxxvvvvvWWkkkkkkk........",
  ".......kxxvvvvWWWWWWWWk.........",
  "......kxxvvvvkcCCnwywk..........",
  "......kxxvvvvkcCCnyyyk..........",
  "......kxxvvvvkcCCnwywk..........",
  "......kxxvvvvkcCCnwwwk..........",
  "......kxxvvvvksSSnwwak..........",
  "......kxxxvvvkSSSkwwak..........",
  "......kkxxxxvkkkkcwwak..........",
];

const TRAVELER_LEGS_32 = [
  "......kccccnawwwwwwancccck......",
  "......kcccccnawwwwanccccck......",
  "......kcccccccnaanccccccck......",
  "......kkkkkooookkooookkkkk......",
  "..........kOoookkoooOk..........",
  "..........kkkkkkkkkkkk..........",
  "................................",
  "................................",
];

const TRAVELER_STEP_A_32 = [
  "......kccccnawwwwwwancccck......",
  "......kcccccnawwwwanccccck......",
  "......kcccccccnaanccccccck......",
  "......kkkkkooookkooookkkkk......",
  "..........kkkkkkkoooOk..........",
  "................kkkkkk..........",
  "................................",
  "................................",
];

const TRAVELER_STEP_B_32 = [
  "......kccccnawwwwwwancccck......",
  "......kcccccnawwwwanccccck......",
  "......kcccccccnaanccccccck......",
  "......kkkkkooookkooookkkkk......",
  "..........kOoookkkkkkk..........",
  "..........kkkkkk................",
  "................................",
  "................................",
];

const TRAVELER_SIDE_LEGS_32 = [
  "........kcccccccnwwak...........",
  "........kccccccccnwak...........",
  "........kcccccccccnak...........",
  "........kkkkkkkkoooook..........",
  "...............kOooooOk.........",
  "...............kkkkkkkk.........",
  "................................",
  "................................",
];

const TRAVELER_SIDE_STRIDE_32 = [
  "........kcccccccnwwak...........",
  ".......kccccccccnwwak...........",
  ".......kcccccccccnaak...........",
  ".......kkkkkkkkkkkkkkk..........",
  ".........kOook...kOoook.........",
  ".........kkkkk...kkkkkk.........",
  "................................",
  "................................",
];

// The fallback TownScene.addNpc draws for a label with no art of its own (every
// label has one now), tinted: the farm boy in greys.

const NPC_PALETTE = {
  k: 0x080610,
  d: 0xa8a8b4,
  h: 0xd4d4dc,
  H: 0xf0f0f4,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  g: 0xe8e8ee,
  G: 0xffffff,
  n: 0xb8b8c4,
  y: 0xf0f0f0,
  b: 0x8a8a96,
  p: 0xc8c8d2,
  P: 0xa0a0ac,
  o: 0x6a6a76,
  O: 0x8a8a96,
};

// SHOP: the apron girl (r1c5): long wavy brown hair in a lavender band, a blue
// dress with puffed sleeves, a white apron, brown shoes

const NPC_SHOP_PALETTE = {
  k: 0x080610,
  d: 0x6b3a28,
  h: 0xa0603f,
  H: 0xc98a5e,
  w: 0x9a96d8,
  W: 0xd8d4f4,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  b: 0x5c66b8,
  B: 0x8a94d8,
  n: 0x3c4488,
  a: 0xf6f2ea,
  A: 0xcdc6dc,
  y: 0xd07a3a,
  o: 0x5a3828,
  O: 0x7a5038,
};

const NPC_SHOP_32 = [
  "................................",
  "................................",
  "............kkkkkkkk............",
  "..........kkhHwWWwHhkk..........",
  ".........khHwWhhhhWwHhk.........",
  "........khwwhhhhhhhhwwhk........",
  ".......khwhhhhhhhhhhhhwhk.......",
  "......kdwhhhhhhhhhhhhhhwdk......",
  "......kwhhhhhhhddhhhhhhhwk......",
  ".....kdhhhhhhdssssdhhhhhhdk.....",
  ".....kdhhhdhdssssssdhdhhhdk.....",
  ".....khdhhskksssssskkshhdhk.....",
  ".....khdhhskissssssikshhdhk.....",
  ".....khdhSsiissssssiisShdhk.....",
  ".....khdhkSrsssmmsssrSkhdhk.....",
  ".....khdhhkkkkkkkkkkkkhhdhk.....",
  ".....kdhhkbBbbnSSnbbBbkhhdk.....",
  "....kddhkBBbbbbyybbbbBBkhddk....",
  "....kdhdkbBnbbbbbbbbnBbkdhdk....",
  "....kddksSnbbaaaaaabbnSskddk....",
  ".......ksSnbaaaaaaaabnSsk.......",
  ".......kSSkbaaaaaaaabkSSk.......",
  "........kkbbaaaaaaaabbkk........",
  ".......kbBbaaaaaaaaaabBbk.......",
  ".......kbBbaaaaaaaaaabBbk.......",
  "......kbBbbaaaaaaaaaabbBbk......",
  "......kbbbbbbbbbbbbbbbbbbk......",
  ".......kkkkkoookkoookkkkk.......",
  "...........kOookkooOk...........",
  "...........kkkkkkkkkk...........",
  "................................",
  "................................",
];

// PEDDLER (peddler.ts): the bandana boy (r1c9): a red bandana knotted at the
// left, brown hair, a brown tunic, the pack on his back showing on the left, a
// potion in his left hand on the right. His sheet draws him the other way
// round (the potion on the left), so ui/Peddler.ts flips the two on opposite
// sides of the hero.

const NPC_PEDDLER_PALETTE = {
  k: 0x080610,
  r: 0xc8322c,
  R: 0xe8604f,
  q: 0x8a1c1c,
  h: 0x8a5a30,
  d: 0x5a3820,
  s: 0xf8cdb4,
  S: 0xe39c84,
  f: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  c: 0x9a6438,
  C: 0xb88050,
  e: 0x7a4a2a,
  n: 0x5e3a20,
  b: 0x4a2c18,
  y: 0xd8a848,
  Z: 0xb08850,
  z: 0x8a6438,
  x: 0x5e4224,
  g: 0x3cc8a0,
  G: 0xa8f0d8,
  v: 0x4a7ad8,
  O: 0x7a5236,
  o: 0x4e3020,
  p: 0x6a4a34,
  P: 0x54382a,
};

const NPC_PEDDLER_32 = [
  "................................",
  "................................",
  "............kkkkkkkk............",
  "..........kkrRRRRrrrkk..........",
  ".........krRRrrrrrrrrqk.........",
  "........krRrrrrrrrrrrrqk........",
  "........krrrrrrrrrrrrrqk........",
  "...kkk..krrrrrrrrrrrrqqk........",
  "..krRrkkkqqqqqqqqqqqqqqk........",
  "..kqrRqkkhdhhdhhhhdhhhdk........",
  "...kqqk.khdsshsssshssdhk........",
  "....kk..kdskksssssskksdk........",
  "........kdskissssssiksdk........",
  "........kdSiissssssiiSdk........",
  ".........kSfsssmmsssfSk.........",
  "...kkkkk..kkkkkkkkkkkk..........",
  "..kZZzzzkkcCcccSSccccek.........",
  "..kZzzzkkcCnccccccccnCckkk......",
  "..kZzzxkkcCnceccccecnCckOOk.....",
  "..kzzzxkkcnnccccccccnnckgGk.....",
  "..kzzxxkksSkbbbbbybbksskgvk.....",
  "..kxxxxkkSSkcccccccckSSkvgk.....",
  "...kkkkkkkkkcccecccckkkkkkk.....",
  "..........kecccccccek...........",
  "..........kpppPkkpppPk..........",
  "..........kpppPkkpppPk..........",
  "..........kpppPkkpppPk..........",
  ".........kOooookkOooook.........",
  ".........koooookkoooook.........",
  ".........kkkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

// ELDER: the old man with a staff (r1c13): white hair, bushy brows, a long
// beard, a purple robe over a lavender front with bronze trim, the staff in
// his right hand on the left, its head curled

const NPC_ELDER_PALETTE = {
  k: 0x080610,
  w: 0xdcdaea,
  W: 0xffffff,
  g: 0xa8a6c0,
  s: 0xf6c9a8,
  S: 0xdca080,
  i: 0x3a6ad8,
  p: 0x5e52a8,
  P: 0x7e72c4,
  q: 0x3e3478,
  L: 0xa8a2dc,
  l: 0x8c86c4,
  y: 0xc08040,
  T: 0x9a6236,
  t: 0x6b3f22,
  o: 0x4a2f1a,
  O: 0x6e4a2a,
};

const NPC_ELDER_32 = [
  "................................",
  "............kkkkkkkk............",
  "..........kkwWWWwwwwkk..........",
  "..kkk....kwWWwwwwwwwwgk.........",
  ".kTtTk..kwWwwwwwwwwwwwgk........",
  ".ktkkTk.kwwwwwwwwwwwwwgk........",
  ".kk.kTk.kwwwgwwwwwwgwwgk........",
  "...kTk..kwwgSssssssSgwgk........",
  "...kTk..kwgWWWssssWWWgwk........",
  "...kTk..kwgskksssskksgwk........",
  "...kTk..kwgskisSSsiksgwk........",
  "...kTk..kwWwSssSSssSwWwk........",
  "...kTk..kwWWWWwkkwWWWWwk........",
  "...kTk..kwWWWWWwwWWWWWwk........",
  "...kTk.kpkwWWWWWWWWWWwkpk.......",
  "...kTk.kpPkwWWWWWWWWwkPpk.......",
  "..ksSsk.kPpykwWWWWWWwkypPpk.....",
  ".kssSsSkpPpyLkwWWWWwkLypPpk.....",
  "..kSSSkkpPpyLLkwWWwkLLypPpqk....",
  "...kTk.kpPpyLLLkwwkLLLypPpqk....",
  "...kTk.kqPpyLLLLkkLLLLyppsSk....",
  "...kTk.kqppyLLLLLLLLLLyppSSk....",
  "...kTk.kqppyLLLlLLLlLLyppqkk....",
  "...kTk.kqppyLLLlLLLlLLyppqk.....",
  "...kTk.kqppyLLlLLLLLlLyppqk.....",
  "...kTk.kqqpyLLlLLLLLlLyqqqk.....",
  "...kTk.kqqqyLlLLLLLLLlyqqqk.....",
  "...kTk.kkkkkkkkkkkkkkkkkkkk.....",
  "...kTk.....kOook..kOook.........",
  "...kkk.....kkkkk..kkkkk.........",
  "................................",
  "................................",
];

// ARENA: the blond noble (r2c9): fluffy blond hair, a blue cape with gold trim
// and a gold clasp, a blue tunic, dark trousers, brown boots

const NPC_ARENA_PALETTE = {
  k: 0x080610,
  d: 0xb07a30,
  h: 0xe0b050,
  H: 0xf8e08a,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  c: 0x2e4a9a,
  C: 0x4a6ac8,
  q: 0x1e2c6a,
  y: 0xe8b040,
  Y: 0xf8d878,
  t: 0x3a50a8,
  T: 0x5a74c8,
  b: 0x5a3a20,
  p: 0x3a3448,
  P: 0x2c2838,
  o: 0x5a3a24,
  O: 0x7a5236,
};

const NPC_ARENA_32 = [
  "................................",
  "............kkkkkkkk............",
  "..........kkhHHhhHHhkk..........",
  ".........khHHHhhhhHHHhk.........",
  "........khHHhhhhhhhhHHhk........",
  ".......khHhhhhhhhhhhhhHhk.......",
  ".......khhhhhhhhhhhhhhhhk.......",
  "......kdhhhhdhhhhhhdhhhhdk......",
  "......kdhhhdhhhhhhhhdhhhdk......",
  "......kdhhdhhhdhhdhhhdhhdk......",
  "......kdhdsshdssssdhssdhdk......",
  "......kdhsskksssssskksshdk......",
  "......kdhsskissssssiksshdk......",
  ".......kdSsiissssssiisSdk.......",
  "........kSrssssmmssssrSk........",
  ".........kkkkkkkkkkkkkk.........",
  "........kcCCcyyYYyycCCck........",
  ".......kcCCccytTTtyccCCck.......",
  "......kcCCcccytYYtycccCCck......",
  "......kcCccccytTTtyccccCck......",
  "......kcCcsSkbbyybbkSscCck......",
  "......kcCcSSkyttttykSScCck......",
  "......kcCckkcytYYtyckkcCck......",
  "......kyccykttttttttkyccyk......",
  "......kyyyykppPkkPppkyyyyk......",
  "......kkkkkkppPkkPppkkkkkk......",
  "...........kppPkkPppk...........",
  "..........kOoookkoooOk..........",
  "..........koooOkkOoook..........",
  "..........kkkkkkkkkkkk..........",
  "................................",
  "................................",
];

// BLACKSMITH (r3c1): a tan cloth cap, a full red-brown beard, grey sleeves over
// bare forearms, a leather apron to the knees, the hammer's head in his right
// hand on the left and a work glove on the right

const NPC_BLACKSMITH_PALETTE = {
  k: 0x080610,
  c: 0xb07038,
  C: 0xd09050,
  e: 0x7a4a24,
  h: 0x8a4a28,
  d: 0x5a3018,
  s: 0xe8a878,
  S: 0xc8845a,
  i: 0x3a6ad8,
  B: 0xa05a30,
  b: 0x7a3e20,
  g: 0x6a6e7a,
  G: 0x8a8f9a,
  a: 0xb8783c,
  A: 0xd09858,
  z: 0x8a5a2a,
  M: 0xc8ccd4,
  m: 0x9aa0aa,
  n: 0x5a5e6a,
  l: 0x6a4030,
  L: 0x8a5a3a,
  p: 0x3e3a48,
  P: 0x2c2834,
  o: 0x3e2618,
  O: 0x5e3c24,
};

const NPC_BLACKSMITH_32 = [
  "................................",
  "................................",
  "...........kkkkkkkkkk...........",
  ".........kkcCCCccCCCckk.........",
  "........kcCCccccccccCCck........",
  ".......kcCccccccccccccCck.......",
  ".......kcccccccccccccccck.......",
  "......kceeeeeeeeeeeeeeeeck......",
  "......khdSssssssssssssSdhk......",
  "......khdsdddssssssdddsdhk......",
  "......khdsskksssssskkssdhk......",
  "......kddsskissssssikssddk......",
  "......kbdSsiissssssiisSdbk......",
  "......kbBBBBSsSSSSsSBBBBbk......",
  "......kbBBBBBBBkkBBBBBBBbk......",
  "......kbBBBBBBBBBBBBBBBBbk......",
  "....kGGgkkbBBBBBBBBBBbkkgGGk....",
  "...kGGggkaakbbbbbbbbkaakggGGk...",
  "...kGgggkaAaaaaaaaaaaAakgggGk...",
  "...ksSSskaAaaaaaaaaaaAaksSSsk...",
  "...ksSSskaAaaaaaaaaaaAakLllLk...",
  "kkkkkkSkkaAazzzzzzzzaAaklllLk...",
  "kMMMmnkkkaAaaaaaaaaaaAakkkkkk...",
  "kMmmmnkkaAaaaaaaaaaaaaAak.......",
  "kmmmmnkkzaaaaaaaaaaaaaazk.......",
  "kkkkkkk.kkkkkkkkkkkkkkkk........",
  "..........kpppPkkPpppk..........",
  ".........kOoooOkkOoooOk.........",
  ".........koooookkoooook.........",
  ".........kkkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

// GUARD: the knight (r3c5): a crested steel-blue helmet open at the face,
// plate with gold rivets and belt, a short spear in his right hand on the left

const NPC_GUARD_PALETTE = {
  k: 0x080610,
  m: 0x5a6aa8,
  M: 0x8a9ad0,
  W: 0xc0ccf0,
  n: 0x3a4478,
  y: 0xd8b048,
  s: 0xf8cdb4,
  S: 0xe39c84,
  i: 0x3a6ad8,
  T: 0x8b5a2b,
  V: 0xd0d8e8,
  v: 0x8a96b0,
  r: 0xc8706a,
};

const NPC_GUARD_32 = [
  "...............kk...............",
  "..............kWWk..............",
  "...........kkkkMMkkkk...........",
  ".........kkmmmkMMkmmmkk.........",
  "........kmMmmmkMMkmmmMmk........",
  ".......kmMmmmmkMMkmmmmMmk.......",
  ".......kmMmmmmkmmkmmmmMmk.......",
  "......kmMmmmmmkmmkmmmmmMmk......",
  "..k...kmmmmmmmnmmnmmmmmmmk......",
  ".kVk..kmmnkkkkkkkkkkkknmmk......",
  "kVVvk.kmnssssssssssssssnmk......",
  "kVvvk.kmnsskksssssskkssnmk......",
  ".kvk..kmnsskissssssikssnmk......",
  ".kyk..kmnSsiissssssiisSnmk......",
  ".kTk...kmnSssssrrssssSnmk.......",
  ".kTk....kmnkkkkkkkkkknmk........",
  ".kTk.kkmmkMmmmmmmmmmmMkmmkk.....",
  ".kTkkmMMmkmMmmmyymmmMmkmMMmk....",
  ".kTkkmMmmnkmMmmmmmmMmknmmMmk....",
  ".kTkknmmnkkmmmmyymmmmkknmmnk....",
  ".kmMMkmMkkmmmmmmmmmmmmkkMmk.....",
  ".knnnknnkyyyyyyyyyyyyyyknnk.....",
  ".kTk.kkkkmmmmnmmmmnmmmmkkkk.....",
  ".kTk....kmmmnkkkkkknmmmk........",
  ".kTk......kmMmnkknmMmk..........",
  ".kTk......kmMmnkknmMmk..........",
  ".kTk......knmnnkknnmnk..........",
  ".kTk.....kmMmmnkknmmMmk.........",
  ".kkk.....knnnnnkknnnnnk.........",
  ".........kkkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

// HUNTER: the elf archer (r3c9): a green hood and cloak, blond hair, pointed
// ears, a leather tunic, the bow in his left hand on the right

const NPC_HUNTER_PALETTE = {
  k: 0x080610,
  g: 0x4a9a3a,
  G: 0x7cc65a,
  d: 0x2c6228,
  h: 0xe8c060,
  H: 0xf8e08a,
  e: 0xb88a30,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  b: 0x8a5a32,
  B: 0xa8743e,
  z: 0x4a2c18,
  y: 0xe0b060,
  w: 0x8b5a2b,
  W: 0xb07a40,
  p: 0x4a5a32,
  P: 0x36442a,
  o: 0x4a2f1a,
  O: 0x6e4a2a,
};

const NPC_HUNTER_32 = [
  "................................",
  "............kkkkkkkk............",
  "..........kkgGGggGGgkk..........",
  ".........kgGGggggggGGgk.........",
  "........kgGggggggggggGgk........",
  ".......kgGggggggggggggGgk.......",
  ".......kggggggggggggggggk.......",
  "......kdgggghhhhhhhhggggdk......",
  "......kdgghhHhhhhhhHhhggdk......",
  "......kdghhhhehhhhehhhhgdk......",
  "....k.kdhhesshessehssehhdk.k....",
  "....kSkdhsskksssssskksshdkSk....",
  "....ksskhsskissssssiksshkssk....",
  ".....kkkdSsiissssssiisSdkkk.....",
  "........kSrssssmmssssrSk.kk.....",
  ".........kkkkkkkkkkkkkk..kWk....",
  "........kgGgggkSSkgggGgk..kwk...",
  ".......kgGgggkbBBbkgggGgk.kwk...",
  "......kgGggggkbBBbkggggGgkkwk...",
  "......kgGgggdkbbbbkdgggGgkkwk...",
  "......kgGggsSkzyyzkSsggGgksSk...",
  "......kgGggSSkbbbbkSSggGgkkwk...",
  "......kdgggkkkbbbbkkkgggdkkwk...",
  "......kddddkbbbBBbbbkddddkkwk...",
  "......kkkkkkppPkkPppkkkkkkkwk...",
  "...........kppPkkPppk.....kwk...",
  "...........kppPkkPppk.....kwk...",
  "..........kOoookkoooOk...kWk....",
  "..........koooOkkOoook...kk.....",
  "..........kkkkkkkkkkkk..........",
  "................................",
  "................................",
];

// GAMBLER: the witch (r3c13) who keeps the wheel of fortune: a tall purple hat,
// its band pink for the tent, wavy light-brown hair, a purple coat with gold
// trim, a potion in her left hand on the right

const NPC_GAMBLER_PALETTE = {
  k: 0x080610,
  u: 0x7a3aa8,
  U: 0x9a5ac8,
  v: 0x4e2478,
  x: 0xe8509a,
  X: 0xf890c0,
  h: 0xc8945a,
  H: 0xe0b480,
  d: 0x9a6a3a,
  s: 0xf8cdb4,
  S: 0xe39c84,
  f: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  c: 0x6a3aa0,
  C: 0x8a5ac0,
  n: 0x4a2478,
  y: 0xe0a040,
  g: 0x40d0e0,
  G: 0xb0f4f8,
  b: 0x4a2f2a,
  B: 0x6e4a3a,
};

const NPC_GAMBLER_32 = [
  "...................kkk..........",
  "................kkkUuk..........",
  "..............kkUUuuk...........",
  ".............kUUuuuuk...........",
  "............kUUuuuuuvk..........",
  "...........kxXxxxxxxxk..........",
  ".......kkkkkxxxxxxxxxkkkkk......",
  "....kkkUUuuuuuuuuuuuuuuvvkkk....",
  "...kUUuuuuuuuuuuuuuuuuuuuvvk....",
  "....kkkkvvvvvvvvvvvvvvvvkkkk....",
  ".....khhdhsshhsshhsshhdhhk......",
  ".....khdhsskksssssskksshdhk.....",
  ".....khdhsskissssssiksshdhk.....",
  ".....khhdSsiissssssiisSdhhk.....",
  ".....khhdkSfsssmmsssfSkdhhk.....",
  ".....khhhdkkkkkkkkkkkkdhhhk.....",
  "......kdhkcCcccccccccCkhdk......",
  ".....kdhkcCCccyccyccCCckhdk.....",
  ".....kdkcCcnccyccyccncCckdkk....",
  "......kcCcnccccccccccncCckGgk...",
  "......ksSnccccyccyccccnsSkggk...",
  "......kSSkcccccccccccckSSkggk...",
  ".......kkkcccccccccccckkk.kk....",
  "......kcCcccccyccycccccCck......",
  ".....kcCcccccccccccccccccCk.....",
  ".....kyyyyyyyyyyyyyyyyyyyyk.....",
  "......kkkkkkkkkkkkkkkkkkkk......",
  "..........kBbbbkkbbbBk..........",
  "..........kbbbbkkbbbbk..........",
  "..........kkkkkkkkkkkk..........",
  "................................",
  "................................",
];

// Called with the scene as `this`, as drawHero is: the form check:art reads
// to pair each grid with its palette.
export function bakeNpcs(this: Phaser.Scene): void {
  makeTexture(this, "npc", [...FARMER_TOP_32, ...VILLAGER_LEGS_32], NPC_PALETTE, ART_PX);
  // npc-<id>: what a keeper of the town, or the field's PEDDLER, stands in
  // when its sheet did not load (npcSheets.ts npcLook)
  makeTexture(this, "npc-shop", NPC_SHOP_32, NPC_SHOP_PALETTE, ART_PX);
  makeTexture(this, "npc-peddler", NPC_PEDDLER_32, NPC_PEDDLER_PALETTE, ART_PX);
  makeTexture(this, "npc-elder", NPC_ELDER_32, NPC_ELDER_PALETTE, ART_PX);
  makeTexture(this, "npc-arena", NPC_ARENA_32, NPC_ARENA_PALETTE, ART_PX);
  makeTexture(this, "npc-blacksmith", NPC_BLACKSMITH_32, NPC_BLACKSMITH_PALETTE, ART_PX);
  makeTexture(this, "npc-guard", NPC_GUARD_32, NPC_GUARD_PALETTE, ART_PX);
  makeTexture(this, "npc-hunter", NPC_HUNTER_32, NPC_HUNTER_PALETTE, ART_PX);
  makeTexture(this, "npc-gambler", NPC_GAMBLER_32, NPC_GAMBLER_PALETTE, ART_PX);
  // villagers: villager-<who>-<down|up|side>-<idle|0|1> (src/ui/Villagers.ts), what one walks in
  // when its walk sheet did not load (villagerSheets.ts gridWalk)
  makeTexture(this, "villager-farmer-down-idle", [...FARMER_TOP_32, ...VILLAGER_LEGS_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-down-0", [...FARMER_TOP_32, ...VILLAGER_STEP_A_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-down-1", [...FARMER_TOP_32, ...VILLAGER_STEP_B_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-up-idle", [...FARMER_BACK_TOP_32, ...VILLAGER_LEGS_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-up-0", [...FARMER_BACK_TOP_32, ...VILLAGER_STEP_A_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-up-1", [...FARMER_BACK_TOP_32, ...VILLAGER_STEP_B_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-side-idle", [...FARMER_SIDE_TOP_32, ...VILLAGER_SIDE_LEGS_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-side-0", [...FARMER_SIDE_TOP_32, ...VILLAGER_SIDE_STRIDE_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-side-1", [...FARMER_SIDE_TOP_32, ...VILLAGER_SIDE_LEGS_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-down-idle", [...FISHER_TOP_32, ...VILLAGER_LEGS_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-down-0", [...FISHER_TOP_32, ...VILLAGER_STEP_A_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-down-1", [...FISHER_TOP_32, ...VILLAGER_STEP_B_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-up-idle", [...FISHER_BACK_TOP_32, ...VILLAGER_LEGS_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-up-0", [...FISHER_BACK_TOP_32, ...VILLAGER_STEP_A_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-up-1", [...FISHER_BACK_TOP_32, ...VILLAGER_STEP_B_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-side-idle", [...FISHER_SIDE_TOP_32, ...VILLAGER_SIDE_LEGS_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-side-0", [...FISHER_SIDE_TOP_32, ...VILLAGER_SIDE_STRIDE_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-side-1", [...FISHER_SIDE_TOP_32, ...VILLAGER_SIDE_LEGS_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-down-idle", [...TRAVELER_TOP_32, ...TRAVELER_LEGS_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-down-0", [...TRAVELER_TOP_32, ...TRAVELER_STEP_A_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-down-1", [...TRAVELER_TOP_32, ...TRAVELER_STEP_B_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-up-idle", [...TRAVELER_BACK_TOP_32, ...TRAVELER_LEGS_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-up-0", [...TRAVELER_BACK_TOP_32, ...TRAVELER_STEP_A_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-up-1", [...TRAVELER_BACK_TOP_32, ...TRAVELER_STEP_B_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-side-idle", [...TRAVELER_SIDE_TOP_32, ...TRAVELER_SIDE_LEGS_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-side-0", [...TRAVELER_SIDE_TOP_32, ...TRAVELER_SIDE_STRIDE_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-side-1", [...TRAVELER_SIDE_TOP_32, ...TRAVELER_SIDE_LEGS_32], TRAVELER_PALETTE, ART_PX);
}
