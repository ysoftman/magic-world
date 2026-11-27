import type Phaser from "phaser";
import { ART_PX, makeTexture } from "../pixelart";

// The town's people, redrawn from the character sheet's fifth row (the village
// boy, the apron girl, the old man with a staff, the blacksmith, the cook, the
// hatted traveller) and on its knight and elf archer, in the hero's two-head
// build (art/hero.ts): 32 cells at ART_PX, the head about half the height (a
// 17-wide head down to the chin's outline on row 15, the eyes on rows 11..13 a
// dark lid over two rows of blue), a short body and legs, the feet on row 29
// where the shadow and the talk radius read them. One dark outline (k, the
// hero's) round every figure; where an arm meets the body the boundary is the
// sleeve's own shade, as the hero's is. Each figure is drawn on column 16;
// the ELDER's staff and the BLACKSMITH's hammer push theirs right.

// The shared figure TownScene.addNpc falls back on for a label with no art of
// its own (every label has one now): the village boy in pale colours, so a
// tint reads.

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
  b: 0x8a8a96,
  y: 0xf0f0f0,
  p: 0xc8c8d2,
  P: 0xa0a0ac,
  o: 0x6a6a76,
  O: 0x8a8a96,
};

// FARMER: the village boy (r5c1), green tunic and brown trousers. The walking
// villagers stack a head and torso (rows 0..23, hands included) on one of
// three legs grids (rows 24..31): standing, a stride and a pass with the near
// foot lifted.

const FARMER_PALETTE = {
  k: 0x080610,
  d: 0x6a3635,
  h: 0xab5f4c,
  H: 0xd28165,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  g: 0x80985c,
  G: 0xa3b873,
  n: 0x5a6650,
  b: 0x5a2e22,
  y: 0xe0b060,
  p: 0x84443d,
  P: 0x6a3635,
  o: 0x4d2626,
  O: 0x7a4a36,
};

const FARMER_TOP_32 = [
  "................................",
  "............kk..kkkk............",
  "..........kkhhkkhHHhkk..........",
  ".........khhhhhhHHhhhhkk........",
  "........khhHHhhhhhhhhhhhk.......",
  ".......kkhHhhhhhhhhhhhdhhk......",
  ".......khhhhhhhhhhhhhhhdhk......",
  ".......khhhhdhhhhhhdhhhhdhk.....",
  "........khhdhhhhhdhhhhdhdk......",
  "........khdhhdhhdhhhdhhdhk......",
  "........khdshhsshdsshsdhk.......",
  "........khdskkssssskksdhk.......",
  "........kdhsiisssssiishdk.......",
  ".........kdsiisssssiisdk........",
  "..........kSrsssmsssrSk.........",
  "...........kkkkkkkkkkk..........",
  "..........kgggGSsSGgggk.........",
  ".........kgGgggGsGgggGgk........",
  ".........kgGgggggggggnnk........",
  "........kggngggggggggngnk.......",
  "........kgnngggGggggnngnk.......",
  "........ksskggggggggnkssk.......",
  "........kSskbbbbybbbbkSsk.......",
  ".........kkkpppppppppkkk........",
];

const VILLAGER_LEGS_IDLE_32 = [
  "...........kpppppppppk..........",
  "...........kpppPkpppPk..........",
  "...........kpppPkpppPk..........",
  "..........kOooookOooook.........",
  "..........koooookoooook.........",
  "..........kkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

const VILLAGER_LEGS_STRIDE_32 = [
  "...........kpppppppppk..........",
  "..........kpppPkkpppPk..........",
  ".........kpppPk..kpppPk.........",
  "........kOooook..kOooook........",
  "........koooook..koooook........",
  "........kkkkkkk..kkkkkkk........",
  "................................",
  "................................",
];

const VILLAGER_LEGS_PASS_32 = [
  "...........kpppppppppk..........",
  "...........kpppPkpppPk..........",
  "...........kpppPkOooook.........",
  "..........kOooookoooook.........",
  "..........koooookkkkkkk.........",
  "..........kkkkkkk...............",
  "................................",
  "................................",
];

// FISHER: the cook's (r5c5) old face, white brows, mustache and beard, in a
// fisherman's sou'wester and oilskin

const FISHER_PALETTE = {
  k: 0x080610,
  y: 0xf0c020,
  Y: 0xfde68a,
  u: 0xb08010,
  w: 0xd6d6e2,
  W: 0xffffff,
  s: 0xf6c9a8,
  S: 0xdca080,
  r: 0xf0907a,
  m: 0xa0584a,
  i: 0x3a6ad8,
  p: 0x34405a,
  P: 0x242c40,
  o: 0x1f2430,
  O: 0x3a4458,
};

const FISHER_TOP_32 = [
  "................................",
  "............kkkkkkkkk...........",
  "..........kkyYYYyyyyukk.........",
  ".........kyYYyyyyyyyyyuk........",
  "........kyYyyyyyyyyyyyuuk.......",
  "......kkyyyyyyyyyyyyyyyuukk.....",
  "......kuuuuuuuuuuuuuuuuuuuk.....",
  "........kwwssssssssssswwk.......",
  "........kwWsWWsssssWWsWwk.......",
  "........kwWskkssssskksWwk.......",
  "........kwwskissssskiswwk.......",
  "........kwSSrsssSsssrSSwk.......",
  "........kwSsWWWwmwWWWsSwk.......",
  ".........kwWWWWWWWWWWWwk........",
  "..........kwWWWWWWWWWwk.........",
  "...........kwWWWWWWWwk..........",
  "..........kyYyykWkyyyuk.........",
  ".........kyYyyyykyyyyyuk........",
  ".........kyYyyyykyyyyuuk........",
  "........kyyuyyyykyyyuuyuk.......",
  "........kyuuyyyykyyyuuyuk.......",
  "........ksskyyyykyyyukssk.......",
  "........kSskuuuukuuuukSsk.......",
  ".........kkkpppppppppkkk........",
];

// TRAVELER: a hooded wanderer on the traveller's (r5c7) build, a rust cloak to
// the knees and a cyan scarf; the cloak hides the hands and hips, so it has
// legs of its own

const TRAVELER_PALETTE = {
  k: 0x080610,
  c: 0xa0522d,
  C: 0xc8743c,
  e: 0x6e3418,
  h: 0xc89a5a,
  H: 0xe6c088,
  s: 0xf8cdb4,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  a: 0x22c4e0,
  A: 0x7ae8f6,
  n: 0x0e7490,
  p: 0x57534e,
  P: 0x44403c,
  o: 0x3a2618,
  O: 0x5e3c24,
};

const TRAVELER_TOP_32 = [
  "................................",
  "............kkkkkkkkk...........",
  "..........kkcCCCccccekk.........",
  ".........kcCCcccccccccek........",
  "........kcCccccccccccceek.......",
  "........kcCccccccccccceek.......",
  "........kccccccccccccceek.......",
  "........kccchhhhhhhhhceek.......",
  "........kcchhHhhhhhHhhcek.......",
  "........kccshhshhhshhscek.......",
  "........kccskkssssskkscek.......",
  "........kccsiisssssiiscek.......",
  "........kcesiisssssiiseek.......",
  "........kcekrsssmsssrkeek.......",
  ".........kekAAaaaaaankek........",
  ".......kkcCcknaaaaankceekk......",
  ".......kcCcckAakccecccceek......",
  ".......kcCcckaakccecccceek......",
  ".......kcCccknnkccecccceek......",
  ".......kcCccckkcccecccceek......",
  ".......kcCccccccccecccceek......",
  ".......kcCccccccccecccceek......",
  ".......kcCccccccccecccceek......",
  ".......kcCccccccccecccceek......",
];

const TRAVELER_LEGS_IDLE_32 = [
  ".......kcCccccccccecccceek......",
  ".......kkkkkkkkkkkkkkkkkkk......",
  "...........kpppPkpppPk..........",
  "..........kOooookOooook.........",
  "..........koooookoooook.........",
  "..........kkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

const TRAVELER_LEGS_STRIDE_32 = [
  ".......kcCccccccccecccceek......",
  ".......kkkkkkkkkkkkkkkkkkk......",
  ".........kpppPk..kpppPk.........",
  "........kOooook..kOooook........",
  "........koooook..koooook........",
  "........kkkkkkk..kkkkkkk........",
  "................................",
  "................................",
];

const TRAVELER_LEGS_PASS_32 = [
  ".......kcCccccccccecccceek......",
  ".......kkkkkkkkkkkkkkkkkkk......",
  "...........kpppPkOooook.........",
  "..........kOooookoooook.........",
  "..........koooookkkkkkk.........",
  "..........kkkkkkk...............",
  "................................",
  "................................",
];

// ELDER: the old man with a staff (r5c3): white hair, bushy brows, a long
// beard, a lavender robe under a purple one with gold trim. Centred on column
// 18, the staff down columns 3..5, its crook curling left.

const NPC_ELDER_PALETTE = {
  k: 0x080610,
  w: 0xe6e4f0,
  W: 0xffffff,
  g: 0xb4b2c8,
  s: 0xf6c9a8,
  S: 0xdca080,
  i: 0x3a6ad8,
  p: 0x6e60b0,
  P: 0x8e82cc,
  q: 0x463c80,
  L: 0xa8a2dc,
  l: 0x8c86c4,
  y: 0xd8a848,
  t: 0x6b3f22,
  T: 0x9a6236,
  o: 0x4a2f1a,
  O: 0x6e4a2a,
};

const NPC_ELDER_32 = [
  "................................",
  "..............kkkkkkkkk.........",
  "..kkkk......kkwWWwwwwwgkk.......",
  ".kTttk.....kwWWwwwwwwwwwgk......",
  "kTkkTk.....kwWwwwwwwwwwwgk......",
  "ktkkTk....kwwwgwwwwwwwgwwgk.....",
  "kk.kTk....kwwgsssssssssgwwk.....",
  "...kTk....kwgsWWWsssWWWsgwk.....",
  "...kTk....kwgsskisssikssgwk.....",
  "...kTk....kwgSssssSssssSgwk.....",
  "...kTk....kwgswWWWkWWWwsgwk.....",
  "...kTk...kpPkwWWWWWWWWWgkPpk....",
  "...kTk..kpPpkwWWWWWWWWWgkppqk...",
  "...kTk.kpPppPkwWWWWWWWgkppqqk...",
  "...kTk.kpPppyLkwWWWWWgkLypqqk...",
  "...kTk.kpPppyLLkwWWWgkLLypqqk...",
  "..kssSkkpPppyLLLkwWgkLLLypqqk...",
  "..kSsskkpPppyLLLLkgkLLLLypqqk...",
  "..kkkkkkpPppyLLLLLLLLLLLypqqk...",
  "...kTk.kpPppyLLLLLLLksskypqqk...",
  "...kTk.kpPppyLLLLLLLkSskypqqk...",
  "...kTk.kpPppyLLLLLLLLkkLypqqk...",
  "...kTk.kpPppyLLLlLLLLlLLypqqk...",
  "...kTk.kpPppyLLLlLLLLlLLypqqk...",
  "...kTk.kpPppyLLlLLLLLLlLypqqk...",
  "...kTk.kqPppyLLlLLLLLLlLyppqk...",
  "...kTk.kqqppyLlLLLLLLLLlyppqk...",
  "...kTk.kqqqqyqqqqqqqqqqqyqqqk...",
  "...kTk.....kOook....kOook.......",
  "...kkk.....kkkkk....kkkkk.......",
  "................................",
  "................................",
];

// SHOP: the apron girl (r5c2), wavy brown hair, a blue dress, a white apron

const NPC_SHOP_PALETTE = {
  k: 0x080610,
  d: 0x6b3a28,
  h: 0xa0603f,
  H: 0xc98a5e,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  b: 0x7480c8,
  B: 0x9ea8e4,
  n: 0x4a5498,
  a: 0xf6f2ea,
  A: 0xcdc6bc,
  o: 0x5a3828,
  O: 0x7a5038,
};

const NPC_SHOP_32 = [
  "................................",
  "............kkkkkkkkk...........",
  "..........kkhhHHHhhhhkk.........",
  ".........khhHHhhhhhhhhhk........",
  "........khHHhhhhhhhhhhdhk.......",
  "........khHhhhhhhhhhhhdhk.......",
  ".......khhhhhhhhhhhhhhhdhk......",
  ".......khhhhhhhhdhhhhhhdhk......",
  ".......khhdhhhhdsdhhhhdhhk......",
  ".......khdhhhhdsssdhhhhdhk......",
  ".......khdhhdsssssssdhhdhk......",
  ".......khdhskkssssskkshdhk......",
  ".......khdhsiisssssiishdhk......",
  "......khhdhsiisssssiishdhhk.....",
  "......khhdhkrsssmsssrkhdhhk.....",
  "......kdhdhhkkkkkkkkkhhdhdk.....",
  ".......kdhkbBBbsssbBBbkhdk......",
  ".......kkBbkbbaaaaabbkbnkk......",
  "........kBbnbbaaaaabbnbnk.......",
  "........kbnnbAaaaaaAbnbnk.......",
  "........ksskbaaaaaaabkssk.......",
  "........kSskaaaaaaaaAkSsk.......",
  ".........kkbaaaaaaaaAbkk........",
  "..........kbaaaaaaaaAbk.........",
  "..........kbaaaaaaaaAbk.........",
  "..........kbAaaaaaaaAnk.........",
  "..........kkkkkkkkkkkkk.........",
  "............kssk.kssk...........",
  "...........kOook.kOook..........",
  "...........kkkkk.kkkkk..........",
  "................................",
  "................................",
];

// PEDDLER (peddler.ts): the hatted traveller (r5c7), a brown coat over a blue
// shirt, the sack on his back showing on the left

const NPC_PEDDLER_PALETTE = {
  k: 0x080610,
  h: 0x8a5a30,
  H: 0xb07a44,
  d: 0x5a3820,
  n: 0x3a3448,
  y: 0xc89a5a,
  Y: 0xe6c088,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  c: 0x7a4a2a,
  C: 0x9a6438,
  e: 0x5a3420,
  b: 0x4a5aa0,
  B: 0x6a7ac0,
  z: 0x3a2418,
  a: 0x9a6a3a,
  A: 0xc08a50,
  x: 0x6a4424,
  o: 0x4a2f1a,
  O: 0x6e4a2a,
};

const NPC_PEDDLER_32 = [
  "................................",
  "................................",
  ".............kkkkkkk............",
  "............kHHhhhhhk...........",
  "............kHhhhhhdk...........",
  "............knnnnnnnk...........",
  "......kkHHHhhhhhhhhhhhhhhkk.....",
  ".....khhhhhhhhhhhhhhhhhhhddk....",
  ".....kkkdddyYyyyyyYyyydddkkk....",
  "........kyYyyyYyyyyYyyyyk.......",
  "........kydsyysYydysysdyk.......",
  "........kydskkssssskksdyk.......",
  "........kdysiisssssiisydk.......",
  ".........kdsiisssssiisdk........",
  "..........kSrsssmsssrSk.........",
  "....kkkk...kkkkkkkkkkk..........",
  "...kAAak..kcccCbBbCccek.........",
  "..kAAaaakkcCcckbBbkcccek........",
  "..kAaaaxkkcCccCbbbCccCek........",
  "..kaaaaxkcceccbBbbbccecek.......",
  "..kaaaxxkceeccbbbbbccecek.......",
  "..kaaxxxksskccbbbbbcekssk.......",
  "..kxxxxkkSskzzzzyzzzzkSsk.......",
  "...kkkk..kcckbbbbbbbkcek........",
  ".........kckbbbbkbbbbkek........",
  ".........kckbbbBkbbbBkek........",
  ".........kkkbbbBkbbbBkkk........",
  "..........kOooookOooook.........",
  "..........koooookoooook.........",
  "..........kkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

// GUARD and ARENA share the knight (r4c1): an open helmet with a plume swept
// back to the left, plate, a cape behind on the left. The GUARD wears steel and
// cyan and holds a spear (as the old guard did); the ARENA keeper wears gold
// and red and keeps the knight's shield and sword.

const NPC_GUARD_PALETTE = {
  k: 0x080610,
  m: 0x9aa3b8,
  M: 0xd6dce8,
  n: 0x5c6478,
  c: 0x1aa6c8,
  C: 0x5ad8ee,
  q: 0x0e6a8a,
  s: 0xf8cdb4,
  S: 0xe39c84,
  i: 0x3a6ad8,
  y: 0x1aa6c8,
  Y: 0x5ad8ee,
  z: 0x3a4458,
  T: 0x8b5a2b,
  W: 0xe6eaf2,
  V: 0x9aa3b8,
};

const NPC_GUARD_32 = [
  ".........kkkk...........kk......",
  ".......kkCCCCk.........kWWk.....",
  "......kCCccckkkkkkkkk..kWVk.....",
  ".....kCcccqkMMmmmmmmnk.kWVk.....",
  "....kCccqkkMMmmmmmmmnnk.kk......",
  "....kccqkkMmmmmmmmmmmnnkTk......",
  "...kcqqk.kmmmmmmmmmmmmnkTk......",
  "...kqqk..kmmkkkkkkkkkmnkTk......",
  "....kk...kmksssssssssknkTk......",
  ".........kmkskkssskksknkTk......",
  ".........kmksiisssiisknkTk......",
  ".........kmksiisssiisknkTk......",
  ".........kmmmkSsmsSknnnkTk......",
  "..........kmmmmkkknnnnkkTk......",
  "..........kkkkkkkkkkkkkkTk......",
  "......kkMMmmkMMmmmmnkmmkTk......",
  ".....kCkMmmmkmMyyymnkmmkTk......",
  "....kCcknnnnkmMyYymnknnkTk......",
  "....kCcqkmMkkmmyYymnkmnkTk......",
  "...kCccqkmmkkmmyyymnkmkMnnk.....",
  "...kCcqqkMnkkzzzyzzzkMkMnnk.....",
  "...kccqqkkkkkmmmmmmnkkkMnnk.....",
  "...kccqq....kmmnkmmnk..kTk......",
  "...kcqqq....kmmnkmmnk..kTk......",
  "...kcqqk...kMmmnkMmnnk.kTk......",
  "....kqqk...kmmmnkmmmnk.kTk......",
  "....kkk....knnnnknnnnk.kTk......",
  "..........kMMmmnkMMmmnkkTk......",
  "..........knnnnnknnnnnkkTk......",
  "..........kkkkkkkkkkkkkkkk......",
  "................................",
  "................................",
];

const NPC_ARENA_PALETTE = {
  k: 0x080610,
  m: 0xd8a032,
  M: 0xfde08a,
  n: 0x8a5a14,
  c: 0xd02828,
  C: 0xf86a5a,
  q: 0x7f1414,
  s: 0xe8b088,
  S: 0xc8906a,
  i: 0x3a6ad8,
  y: 0xc02424,
  Y: 0xf06a5a,
  z: 0x7f1414,
  b: 0xc02424,
  e: 0xfde08a,
  f: 0xfde08a,
  W: 0xe6eaf2,
};

const NPC_ARENA_32 = [
  ".........kkkk...................",
  ".......kkCCCCk..................",
  "......kCCccckkkkkkkkk...........",
  ".....kCcccqkMMmmmmmmnk..........",
  "....kCccqkkMMmmmmmmmnnk.........",
  "....kccqkkMmmmmmmmmmmnnk........",
  "...kcqqk.kmmmmmmmmmmmmnk........",
  "...kqqk..kmmkkkkkkkkkmnk........",
  "....kk...kmksssssssssknk........",
  ".........kmkskkssskksknk........",
  ".........kmksiisssiisknk........",
  ".........kmksiisssiisknk........",
  ".........kmmmkSsmsSknnnk........",
  "..........kmmmmkkknnnnk.........",
  "..........kkkkkkkkkkkkk.........",
  "......kkMMmmkMMmmmmkkkkkkk......",
  ".....kCkMmmmkmMyyykeeeeeeek.....",
  "....kCcknnnnkmMyYykebbfbbek.....",
  "....kCcqkmMkkmmyYykbfffffbk.....",
  "...kCccqkmmkkmmyyykebbfbbek.....",
  "...kCcqqkMnkkzzzyzkebbfbbek.....",
  "...kccqqkWkkkmmmmmmkebfbek......",
  "...kccqqkWk.kmmnkmmnkeeek.......",
  "...kcqqqkWk.kmmnkmmnkkek........",
  "...kcqqkkWkkMmmnkMmnnkk.........",
  "....kqqkkWkkmmmnkmmmnk..........",
  "....kkk..k.knnnnknnnnk..........",
  "..........kMMmmnkMMmmnk.........",
  "..........knnnnnknnnnnk.........",
  "..........kkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

// HUNTER: the elf archer (r3c1) with brown hair and human ears: a green hood
// and cloak, a bow in his left hand on the right, fletching over his shoulder

const NPC_HUNTER_PALETTE = {
  k: 0x080610,
  g: 0x4a9a3a,
  G: 0x7cc65a,
  d: 0x2c6228,
  h: 0x7a4a2a,
  H: 0xa06a3a,
  s: 0xf8cdb4,
  S: 0xe39c84,
  r: 0xf59a8a,
  m: 0xc8706a,
  i: 0x3a6ad8,
  w: 0x8b5a2b,
  q: 0xe8e0d0,
  f: 0xe0503a,
  F: 0xf8a070,
  b: 0x8a5a32,
  B: 0xa8743e,
  z: 0x4a2c18,
  y: 0xe0b060,
  p: 0x4a5a32,
  P: 0x36442a,
  o: 0x4a2f1a,
  O: 0x6e4a2a,
};

const NPC_HUNTER_32 = [
  "................................",
  "............kkkkkkkkk...........",
  "..........kkgGGGggggdkk.........",
  ".........kgGGgggggggggdk........",
  "........kgGgggggggggggddk.......",
  "........kgGgggggggggggddk.......",
  "........kgggggggggggggddk.......",
  "........kggghhhhhhhhhgddkk......",
  "........kgghhHhhhhhHhhgdkkwk....",
  ".....kk.kggshhshhhshhsgdkkwk....",
  "....kfFkkggskkssssskksgdkqkwk...",
  "....kfFkkggsiisssssiisgdkqkwk...",
  ".....kfkkgdsiisssssiisddkqkwk...",
  ".....kwkkgdkrsssmsssrkddkq.kwk..",
  "......kkkggdkkkkkkkkkddgkq.kwk..",
  ".......kgGggggdddddggggddq.kwk..",
  "......kgGgggkbBbbbbbkgggdqkkwk..",
  "......kgGggkbBbbbbbbbkggdqkkwk..",
  "......kggkbbbbbbbbbbbbbkdqkkwk..",
  "......kgkbbzbBbbbbbbbzbbkq.kwk..",
  "......kgkbbzbbbbbbbbbzbbkq.kwk..",
  "......kgksskbbbbbbbbbksskq.kwk..",
  "......kdkSskzzzzyzzzzkSskqkwk...",
  "......kk.kkkpppppppppkkk.qkwk...",
  "...........kpppppppppk...qkwk...",
  "...........kpppPkpppPk...kwk....",
  "...........kpppPkpppPk...kwk....",
  "..........kOooookOooook.kk......",
  "..........koooookoooook.........",
  "..........kkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

// GAMBLER: the village boy's build in a top hat with a pink band, slick hair, a
// thin mustache, a pink vest and bow tie, a card in his right hand

const NPC_GAMBLER_PALETTE = {
  k: 0x080610,
  K: 0x1c1626,
  L: 0x3c3450,
  r: 0xec4899,
  R: 0xf9a8d4,
  u: 0x9d174d,
  b: 0xf59a8a,
  g: 0xfacc15,
  h: 0x241a20,
  H: 0x4a3a48,
  d: 0x140c10,
  s: 0xf8cdb4,
  S: 0xe39c84,
  i: 0x3a6ad8,
  x: 0xf5f5f5,
  X: 0xc9ced6,
  p: 0x1f1b2e,
  o: 0x14101c,
  O: 0x3c3450,
};

const NPC_GAMBLER_32 = [
  "............kkkkkkkkk...........",
  "............kLKKKKKKk...........",
  "............kLKKKKKKk...........",
  "............kLKKKKKKk...........",
  "............kRrrrrruk...........",
  ".........kLLKKKKKKKKKKKk........",
  "........kkkkkkkkkkkkkkkkk.......",
  "........khHHhhhhhhhhhhhdk.......",
  "........khHhhhhhhhhhhhhdk.......",
  "........khdsshhhhhhhssddk.......",
  "........khdsssssssssssdhk.......",
  "........khdskkssssskksdhk.......",
  "........kdhsiisssssiishdk.......",
  ".........kdSsskkskkssSdk........",
  "..........kSbsssssssbSk.........",
  "...........kkkkkkkkkkk..........",
  "..........kxxXxrkrxXxxk.........",
  ".........kxXRRrrkrruuxXk........",
  ".........kxXRRrrrrruuxXk........",
  ".....kkkkxxXRRrrgrruuXxXk.......",
  ".....kxxkxXXRRrrrgruuXxXk.......",
  ".....kxrxksskRRrrrrguukssk......",
  ".....kxxxkSskkkkkgkkkkkSsk......",
  ".....kkkkkkkpppppppppkkk........",
  "...........kpppppppppk..........",
  "...........kppppkppppk..........",
  "...........kppppkppppk..........",
  "..........kOooookOooook.........",
  "..........koooookoooook.........",
  "..........kkkkkkkkkkkkk.........",
  "................................",
  "................................",
];

// BLACKSMITH (r5c4): a red bandana, a full beard, steel pauldrons over bare
// arms, a leather apron, a hammer in his right hand on the left and a gloved
// fist on the right. Centred on column 17.

const NPC_BLACKSMITH_PALETTE = {
  k: 0x080610,
  r: 0xc8322c,
  R: 0xe86050,
  q: 0x8a1c1c,
  h: 0x5a3020,
  d: 0x3e2014,
  s: 0xe8a878,
  S: 0xc8845a,
  i: 0x3a6ad8,
  b: 0x40200f,
  B: 0x5e2e16,
  c: 0x7e4222,
  m: 0x8a8f9a,
  M: 0xbcc0ca,
  n: 0x5a5e6a,
  A: 0xa0703f,
  z: 0x6e4826,
  y: 0xc89a48,
  g: 0x6a4030,
  G: 0x8e5a3e,
  T: 0x8b5a2b,
  p: 0x3e3a48,
  P: 0x2c2834,
  o: 0x3e2618,
  O: 0x5e3c24,
};

const NPC_BLACKSMITH_32 = [
  "................................",
  "............kkkkkkkkkkk.........",
  "..........kkrRRRrrrrrrrkk.......",
  ".........krRRrrrrrrrrrrrqk......",
  ".........krrrrrrrrrrrrrrqk......",
  "......kRrkqqqqqqqqqqqqqqqk......",
  ".....krRqkhdsssssssssssdhk......",
  ".....kqk.khdskkkssskkksdhk......",
  ".........khdsskisssikssdhk......",
  ".........khdSssssSssssSdhk......",
  ".........kdBsBBBBkBBBBsBdk......",
  ".........kbBBBBcBBBcBBBBbk......",
  "......kMMmmkbBBBcBBBcBbkmmMnk...",
  ".....kMMmmmkbBBBBBBBBBbkmmmMnk..",
  ".....kmmmnnkAbBBBBBBBbAknnmmnk..",
  ".....kkkssSkAAbBBBBBbAAkSsskkk..",
  ".......kssSkAAAbBBBbAAAkSssk....",
  "kkkkkk.kssSkAAAAbBbAAAAkSssk....",
  "kMMmmk.kssSkAAAAAbAAAAzkggggk...",
  "kmmmnkSssSkkAAAAAAAAAAzkgGggGk..",
  "knnnnkSssskkAAAAAAAAAAzkggggGk..",
  "kkkkkkkkkkkkzzzzzyzzzzzkgggggk..",
  "...kTk.....kAAAAAAAAAAzkkkkkk...",
  "...kTk.....kAAAAAAAAAAzk........",
  "...kTk.....kpppppkpppppk........",
  "...kTk.....kpppppkpppppk........",
  "...kTk.....kppppPkppppPk........",
  "...kTk....kOoooookOoooook.......",
  "...kTk....kooooookooooook.......",
  "...kkk....kkkkkkkkkkkkkkk.......",
  "................................",
  "................................",
];

// Called with the scene as `this`, as drawHero is: the form check:art reads
// to pair each grid with its palette.
export function bakeNpcs(this: Phaser.Scene): void {
  makeTexture(this, "npc", [...FARMER_TOP_32, ...VILLAGER_LEGS_IDLE_32], NPC_PALETTE, ART_PX);
  makeTexture(this, "npc-elder", NPC_ELDER_32, NPC_ELDER_PALETTE, ART_PX);
  makeTexture(this, "npc-shop", NPC_SHOP_32, NPC_SHOP_PALETTE, ART_PX);
  makeTexture(this, "npc-peddler", NPC_PEDDLER_32, NPC_PEDDLER_PALETTE, ART_PX);
  makeTexture(this, "npc-guard", NPC_GUARD_32, NPC_GUARD_PALETTE, ART_PX);
  makeTexture(this, "npc-hunter", NPC_HUNTER_32, NPC_HUNTER_PALETTE, ART_PX);
  makeTexture(this, "npc-gambler", NPC_GAMBLER_32, NPC_GAMBLER_PALETTE, ART_PX);
  makeTexture(this, "npc-arena", NPC_ARENA_32, NPC_ARENA_PALETTE, ART_PX);
  makeTexture(this, "npc-blacksmith", NPC_BLACKSMITH_32, NPC_BLACKSMITH_PALETTE, ART_PX);
  // villagers: two stride frames plus a standing pose each (src/ui/Villagers.ts)
  makeTexture(this, "villager-farmer-0", [...FARMER_TOP_32, ...VILLAGER_LEGS_STRIDE_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-1", [...FARMER_TOP_32, ...VILLAGER_LEGS_PASS_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-farmer-idle", [...FARMER_TOP_32, ...VILLAGER_LEGS_IDLE_32], FARMER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-0", [...FISHER_TOP_32, ...VILLAGER_LEGS_STRIDE_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-1", [...FISHER_TOP_32, ...VILLAGER_LEGS_PASS_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-fisher-idle", [...FISHER_TOP_32, ...VILLAGER_LEGS_IDLE_32], FISHER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-0", [...TRAVELER_TOP_32, ...TRAVELER_LEGS_STRIDE_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-1", [...TRAVELER_TOP_32, ...TRAVELER_LEGS_PASS_32], TRAVELER_PALETTE, ART_PX);
  makeTexture(this, "villager-traveler-idle", [...TRAVELER_TOP_32, ...TRAVELER_LEGS_IDLE_32], TRAVELER_PALETTE, ART_PX);
}
