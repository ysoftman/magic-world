import type Phaser from "phaser";
import { ART_PX, makeTexture } from "../pixelart";

// The monsters, every one a grid drawn at ART_PX, under the texture keys
// src/monsters.ts gives the enemies. A grid can carry several of them:
// SLIME_32 the green, golden and magma slimes, GOBLIN_32 both goblins,
// MOSS_GOLEM_48 the GLACIER GOLEM, WASP_32 and FROST_MOTH_32 their jackpot
// variants too.
//
// The slimes, the KING SLIME, the goblins, the WOLF, the BAT, the NIGHT WISP,
// the golems and the FLAME DRAKE come from a sprite sheet's row of monsters
// (2026-11): cut at the sheet's dot size, scaled to the battle's grids
// (art/hdMonsters.ts, art/hdBosses.ts) with their palettes cut to a dozen or
// so colours, cleaned by hand (a one-cell outline, the noise and the blur
// gone) and halved into these. They face left, toward the hero, or the
// camera; their outline o is near black, clear of every field floor by RGB
// distance 40 and more (AGENTS.md's ring measure: none of it lost).
//
// The bosses and the giant (KING SLIME, TROLL KING, MOSS GOLEM, GLACIER
// GOLEM, FLAME DRAKE) are 48-cell grids, a 96px texture; the rest are 32
// cells, 64px. The five were 32-cell art drawn at 1.5x in the field (3px
// cells) and 3x in battle (6px), coarser than everything round them. At 96px
// they draw at 1x in the field, as big as they were, on its 2px cells. The
// battle draws every monster from its own grid twice as dense (art/hdMonsters.ts,
// art/hdBosses.ts, under "<key>@hd") at 2x, on 2px cells as well.

// The slimes on a 32-cell grid at ART_PX: a dome whose tip leans right over a
// lobe at each side of its foot, lit from the top left (b c d e f g, the shade
// to the light), a specular blob (h i) and two solid eyes. Every slime palette
// walks the same chars, so the one grid recolours into the golden and magma
// slimes. The golden slime is its own texture rather than the green one
// tinted: a multiply tint over green came out olive. A near-black outline
// loses more of its edge on the dark battle backdrops (the cave, the ABYSS)
// than on the field; the bodies, lighter, read there (screenshots).
export const SLIME_PALETTE = {
  o: 0x04130a,
  b: 0x05401c,
  c: 0x0d622f,
  d: 0x138f43,
  e: 0x26b051,
  f: 0x47d355,
  g: 0x81f157,
  h: 0xbefbab,
  i: 0xfdfefc,
};
export const GOLD_SLIME_PALETTE = {
  o: 0x2a1a04,
  b: 0x5c3a06,
  c: 0x7a4e0a,
  d: 0xa3680f,
  e: 0xc98a17,
  f: 0xe3ad22,
  g: 0xfad643,
  h: 0xfdeea0,
  i: 0xfffdf0,
};
const SLIME_32 = [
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
  "...................ooo..........",
  "..................odgeo.........",
  "................oofgggfo........",
  "............oooodeggggfo........",
  "..........oofgfffgggggdo........",
  ".........oggggggggggffdo........",
  "........ogihiiggggggfdoo........",
  ".......ogiiiiigggggggfdo........",
  "......odgiiiigggggggggfdo.......",
  ".....ofggiiihggggggggggfoo......",
  ".....ogggggigggggggggggffo......",
  "....oegggggggggggggggggffo......",
  "....oegggggggggggggggggfeco.....",
  "....oegoogggggoogggggggfffo.....",
  "....oegoogggggooggggggfefeo.....",
  "....oegoogggggoogggggfffeeeoo...",
  "...oegggggggggggggggffffffedo...",
  "..offggggggfggggggffffffffggbo..",
  "..ofhhgffggggggggfffffffffggco..",
  "..offfffffffffffffffghgggggdoo..",
  "...ooffffffffffffffgiigggedo....",
  ".....oooooooooooooooooooooo.....",
];

// KING SLIME on its own 48-cell grid: the slime's shape and face twice as big
// in red (the same chars and bands), under a gold crown (u y Y) of three
// ball-tipped points over a band set with three blue gems (j J, a glint w).
// The slime's tip shows behind the crown's right point. Its outline o clears
// the cave floor it roams by RGB distance 69.
export const KING_SLIME_PALETTE = {
  o: 0x1f040b,
  b: 0x4c0a18,
  c: 0x6e1022,
  d: 0x93162d,
  e: 0xb81d2c,
  f: 0xd92e36,
  g: 0xef4444,
  h: 0xf9a08a,
  i: 0xfff1e8,
  u: 0xb45309,
  y: 0xfacc15,
  Y: 0xfde68a,
  j: 0x38bdf8,
  J: 0x1d4ed8,
  w: 0xffffff,
};
const KING_SLIME_48 = [
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "......................ooo.......................",
  "......................oYo.......................",
  "...............ooo...oYyuo...ooooo..............",
  "...............oYo...oYyuo...oYoeeo.............",
  "..............oYyuo.oYyyyuo.oYyuoeeo............",
  "..............oYyyuoYyyyyyuoYyyuodeo............",
  "..............oYyyyyyyyyyyyyyyyuoddeo...........",
  ".............ooooooooooooooooooooodeo...........",
  ".............oYYYYYYYYYYYYYYYYYYyodbo...........",
  ".............oyywjyyyywjyyyywjyyuodbo...........",
  ".............oyyjJyyyyjJyyyyjJyyuocbo...........",
  ".............ouuuuuuuuuuuuuuuuuuuodbo...........",
  "...........oooooooooooooooooooooooddo...........",
  "...........oeegiiiiigggggggggggfdddo............",
  "..........oeegiiiiiiigggggggggggfddo............",
  ".........odgghiiiiiigggggggggggggffeoo..........",
  "........oddggiiiiiigggggggggggggggffdo..........",
  "........offggiiiiiigggggggggggggggffffo.........",
  ".......ofgggggiiiigggggggggggggggggffdo.........",
  ".......oggggggggigggggggggggggggggggffbo........",
  "......ogggggggggggggggggggggggggggggffbo........",
  "......odggggggggggggggggggggggggggggffco........",
  "......odgggoogggggggggooggggggggggggfeeco.......",
  "......oeggoooogggggggooooggggggggggffeeco.......",
  ".....oeeggoooogggggggooooggggggggggffffco.......",
  ".....oeeggoooogggggggoooogggggggggfffffco.......",
  "......oeggoooogggggggooooggggggggfffeeecooo.....",
  ".....oeegggoogggggggggooggggggggfffeeeecebbo....",
  "...ooceegggggggggggggggggggggggffffeffddeebbo...",
  "...occdefgggggggggggggggggggggfffffffffefgdco...",
  "..ocefeeffgggggfffggggggggggffffffffffffgggdbo..",
  "..oceggffffgggggfggggggggggfffffffffffffgggfco..",
  "..ocfgggfffffggggggggggggffffffffffffffggggfco..",
  "..oceghhgfffffffggggggfffffffffgggggffggggddco..",
  "...oogggggffffffffffffffffffffgiihggggggdddoo...",
  ".....ogdffffffffffffffffffffggiiiiggggeedoo.....",
  "......oooooooddfffffffffffeefggggggggoooo.......",
  ".............oooooooooooooooooooooooo...........",
];

// The goblin on a 32-cell grid, half turned: a tuft of brown hair, a pale
// left ear and a big right one, angry brows over red eyes (i l), a smirk, a
// leather vest on straps (a b d g j m) over green skin (c e h k n, the shade
// to the light), a club raised in its right hand and bowed legs. The cursed
// goblin is its own violet palette with gold eyes, as the golden slime is: its
// skin's light violet keeps it off the cave floor (luma 54), where an old
// darker purple vanished.
export const GOBLIN_PALETTE = {
  o: 0x040403,
  a: 0x3c2127,
  b: 0x5b3233,
  c: 0x3d4626,
  d: 0x733d39,
  e: 0x48602b,
  f: 0x6b5e41,
  g: 0x9d5843,
  h: 0x608837,
  i: 0xc6694b,
  j: 0xa28644,
  k: 0x83b03a,
  l: 0xd28549,
  m: 0xb3a847,
  n: 0x9fd040,
};
export const CURSED_GOBLIN_PALETTE = {
  o: 0x0c0410,
  a: 0x2e2438,
  b: 0x4d3d5e,
  c: 0x2c1838,
  d: 0x66507a,
  e: 0x4a2a6c,
  f: 0x70668a,
  g: 0x8a73a6,
  h: 0x7a3fb0,
  i: 0xf5c518,
  j: 0xa597c2,
  k: 0xa865dc,
  l: 0xfde68a,
  m: 0xc3b8d8,
  n: 0xc99af0,
};
const GOBLIN_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................oo..............",
  "................ogoo............",
  "...............oggogo...........",
  "............oooekkdbo...........",
  "...........oahnnnnnho...........",
  ".......o..ohhnnnnnnko...........",
  "......ogo.okknnnnnnkhooo........",
  ".....oigo..oknnnnnnnhaneo.......",
  ".....oggdo.ooonnnnoohngggo......",
  "......oddo.okiknnkikhhhho.......",
  "......obbo.onknnnnknhhho........",
  "......obbcohknnnnnokaakho.......",
  ".......onkkkakooonkaanngho......",
  ".......oneccbohheaabaebkno......",
  "........oeoooobbaagdboaknko.....",
  "........oao...obgddbaconnko.....",
  "........obo.ooadilggboenno......",
  ".........o..ogdagggggaoeco......",
  "...........okkbaobobdncoo.......",
  "...........okhco.o.oekco........",
  "...........oeho....oekho........",
  "............oo......oooo........",
  "................................",
  "................................",
  "................................",
  "................................",
];

// TROLL KING on a 48-cell grid: a hulking hunched body built of rounded
// masses (deltoids, pecs, a lit gut, heavy forearms) each shaded on its own
// under one light from the top left, long arms with knuckled fists near the
// ground, a small head sunk between the shoulders under a gold crown (y Y o,
// a red gem g and two small ones), an angry brow ridge over small yellow
// eyes, a broad nose, an underbite with tusks (t) and lower teeth, a
// loincloth and short bowed legs. Its crown reaches the top row: at 2x in
// battle that is y 264, under the enemy window (to 200).
export const TROLL_PALETTE = {
  K: 0x141c14,
  S: 0x4a584c,
  s: 0x6f7f70,
  L: 0x98a598,
  H: 0xc5cdc5,
  e: 0xffd166,
  r: 0x7c2d12,
  R: 0x4a1a0a,
  t: 0xe5e0c8,
  o: 0xb45309,
  y: 0xfacc15,
  Y: 0xfde68a,
  g: 0xdc2626,
  // the battle grid's (art/hdBosses.ts): the tusks' and nails' shaded side,
  // the crown stones' glint
  T: 0xb3ad94,
  G: 0xfecaca,
};
const TROLL_48 = [
  ".................KK....KK....KK.................",
  ".................KYK..KYyK..KyK.................",
  ".................KYK..KYyK..KoK.................",
  ".................KYYKKyyyyKKyoK.................",
  ".................KYYYYyyyyyyyoK.................",
  ".................KYYYYYYYYYYYyK.................",
  ".................KygyyyYgyyygoK.................",
  ".................KyyyyyggyyyooK.................",
  ".................KooooooooooooK.................",
  ".................KKKKKKKKKKKKKK.................",
  ".................KHHHLLLLLLLssK.................",
  ".................KKKKLLLLLsSKKK.................",
  ".................KHSKKKsLLSKKKK.................",
  ".................KLSeeKsLLSKeeK.................",
  "....KKK.........KKLSSSsLLLsSSSKK.........KKK....",
  "..KKHHHKKK....KKHKsssKLLLsSKSSKsKK....KKKsssKK..",
  ".KHHHHHHLLK..KHHHKstsKLsSSSKStKsSSK..KLLsssSSSK.",
  "KHHHHHHLLsKKKHHHSKKtKLKKsKKKKtKssSSKKKLsssSSSSSK",
  "KHHHHHLLLsSKHHHSKHHtKKKKKKKKKtKSsSSSKssssSSSSSSK",
  "KHHHHLLLssSKHHHKLLLKtKtKtKtKtKSKSSSSKsssSSSSSSSK",
  "KHHHLLsssSSKHHHLKsssSKKKKKKKSSKSSSSSKSSSSSSSSSSK",
  "KLLLLsssSSKHLLLLLKKKKSSSSSKKKKSSSSSSSKSSSSSSSSSK",
  ".KLsssSSSSKSLLssssSSSKKSKKSSSSSSSSSSSKSSSSSSSSK.",
  "..KsSSSSSSKHSsssSSSSHHHLLLLsSSSSSSSSSKSSSSSSSK..",
  "..KHSSSLsSKHLSSSHHHHHHHLLLLsssSSSSSSSKsSSSSSSK..",
  "..KHHLLssSKLLLLHHHHHHHLLLLssssSSSSSSSKSSSSSSSK..",
  "..KHLLssSSKLLHHHHHHHHLLLLssssSSSSSSSSKSSSSSSSK..",
  "...KHHHHLKLLLHHHHHHHLLLLsssssSSSSSSSSSKssSSSK...",
  "...KHHHLLsKLHHHHHHLLLLLsssssSSSSSSSSSKssSSSSK...",
  "..KHHHHLLsSKHHHHLLLLLLsssssSSSSSSSSSKssSSSSSSK..",
  "..KHHHLLssSKHHLLLLLLsssssSSSSSSSSSSSKsSSSSSSSK..",
  "..KHHLLssSSKLLLLLLssssssSSSSSSSSSSSSKSSSSSSSSK..",
  "..KLLLsssSSKLLLLssssssSSSSSSSSSSSSSSKSSSSSSSSK..",
  "..KLLsssSSSKSsssssssSSSSSSSSSSSSSSSSKSSSSSSSSK..",
  "..KssssSSSSKSsssssSSSSSSSSSSSSSSSSSSKSSSSSSSSK..",
  "...KHHHHLLLRKKKKSSSSSSSSSSSSSSSSKKKKRKsssSSSK...",
  "...KHHHLLLsRRRRRKKKSSSSSSSSSSKKKRRRRRKssSSSSK...",
  "..KHHHLLssSKrrrrrrrKKKKKKKKKKRRRRRRRKsSSSSSSSK..",
  "..KHSLSsSSSKrrrrrrrrrrrrrrrrRRRRRRRRKSSKSKSKSK..",
  "..KLKsKsKSSKKKKKKKKrrrrrrrrrRKKKKKKKKSSKSKSKSK..",
  "...KssSSSSKLLLsssSSKrrrrrrrrKssssSSSSKSSSSSSK...",
  "....KKKKKKLLLsssSSSKRRRRRRRRKsssSSSSSSKKKKKK....",
  ".........KLLsssSSSSKRRRRRRRRKsSSSSSSSSK.........",
  ".........KssssSSSSSKKKKKKKKKKSSSSSSSSSK.........",
  ".......KKsssSSSSSSK..........KSSSSSSSSSKK.......",
  ".......KSSSSSSSSSSK..........KSSSSSSSSSSK.......",
  ".......KKSSSSSSSSKK..........KKSSSSSSSSKK.......",
  ".........KKKKKKKK..............KKKKKKKK.........",
];

// The wolf on a 32-cell grid, side-on and facing left (the field mirrors it
// walking right, a roamer or a companion): spiky ears and ruff, an amber eye
// (k), a pale muzzle and chest (l m) to a black nose, a grey-violet coat lit
// along its back (b d e f h, the shade to the light), a raised bushy tail and
// four legs mid-stride. Its outline clears the forest's scrub too (a
// companion follows into it).
export const WOLF_PALETTE = {
  o: 0x06030c,
  a: 0x28232f,
  b: 0x352953,
  c: 0x403745,
  d: 0x4a3c70,
  e: 0x5e5081,
  f: 0x756592,
  g: 0x9e7480,
  h: 0x887ba7,
  i: 0xa890ac,
  j: 0xc5988e,
  k: 0xf1a029,
  l: 0xcdb7c7,
  m: 0xf3e6e9,
};
const WOLF_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "..........o.....................",
  "....oo...odo....................",
  "....odo.oaeo....................",
  "....ofdoofjeooo...o.............",
  "..ooodeeffgeodbooodo.....oo.....",
  "..oeeefeffeedooeeedboo..oedoo...",
  "...oeffffffefddeedeeedoodddfdo..",
  "...oefffffffddadeeeffeboeffedo..",
  "..ooffhmmfflihddeffeffebffedddo.",
  ".oaalfhmkfmmlhdddffffffdoeedooo.",
  ".ommcffakmmmmldedffhiiffoddo..o.",
  ".ommhhimmmmmiodfbllliiiiooo.....",
  "..oailmmmmloodffdlfllliio.......",
  "..ooommlllafffffdaoollleo.......",
  "...oooalodeimlffido.ooeflo......",
  ".....oooefbollllifco.ooillo.....",
  ".......ofeo.ooflico..oeollo.....",
  ".......ofo....omlo..oeeollo.....",
  "......oiho...ommmo..ooolmlo.....",
  "......ooo....oooo......ooo......",
  "................................",
  "................................",
  "................................",
  "................................",
];

// NIGHT WISP on a 32-cell grid: a lavender ghost (a b c d e f g, the shade to
// the light) drifting left, its ragged hem trailing off to the right, one dark
// hollow for a face with pale glints, its outline a deep navy.
export const WISP_PALETTE = { o: 0x100852, a: 0x4f3e97, b: 0x876ed2, c: 0x9c83e6, d: 0xb99ff4, e: 0xcfbbfc, f: 0xe3d6fd, g: 0xf4ebfd };
const WISP_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "............oooooo..............",
  "...........obbdaddo.............",
  "..........oddeeeddco............",
  ".........oddffffeedbo...........",
  "........oddffffffeeco...........",
  "........odffffffffedco..........",
  ".......odfffffffffeedcoo........",
  ".......odffoofffffeedccao.......",
  ".......odfooooggoffedccao.......",
  ".......odooooogooffeedcbdoo.....",
  ".....ooddfoooooooffeeeeeddbo....",
  "....oabbdfoooooofffffffdddo.....",
  "....ocbbeffoooofffffddddbo......",
  "....occbfffffoffffffdcbao.......",
  ".....obbdffffffffffeedbo........",
  "......obdeffffffeffeedbo........",
  ".......oddefffffdefeddbo........",
  ".......oaddeeffedeeedbo.........",
  "........oddddefdddeddco.........",
  ".........odcdddddbdccao.........",
  "..........obccddbbocco..........",
  "...........ooobddo.ooo..........",
  "..............oaao..............",
  "...............oo...............",
];

// frost moth on a 32-cell grid: four frosted wings with an eye-spot each, a
// furred body, feathered antennae and red eyes
export const FROST_MOTH_PALETTE = {
  K: 0x1c4f6e,
  d: 0x0369a1,
  b: 0x38bdf8,
  W: 0xbae6fd,
  w: 0xe0f2fe,
  q: 0xf4fbff,
  F: 0x92b5ca,
  f: 0xdaf2fe,
  e: 0xef4444,
  i: 0xffffff,
};
// AURORA MOTH (the snow field's jackpot): the frost moth's wings in the
// northern lights, violet at the edge through green to a pale pink, a lilac
// body, gold eyes, on a deep violet outline that holds against the snow
export const AURORA_MOTH_PALETTE = {
  K: 0x2e1065,
  d: 0x6d28d9,
  b: 0x34d399,
  W: 0xa7f3d0,
  w: 0xf5d0fe,
  q: 0xfdf4ff,
  F: 0x8b7fb5,
  f: 0xe9d5ff,
  e: 0xfde047,
  i: 0xffffff,
};
const FROST_MOTH_32 = [
  "................................",
  "................................",
  "...........F........F...........",
  ".....KKKKKKKF......FKKKKKKK.....",
  "...KKqqqqqqFKF....FKFwwwWWWKK...",
  "..KqqqqqqqqqqKKKKKKwwwwWWWWWWK..",
  "..KqqqqqqqqwwKffffKwwwwWWWWWWK..",
  ".KwwqqqbbbwwwKiefiewwwWbbbWWWWK.",
  ".KwwwwbdddbwwKFFFFKwwWbdddbWWWK.",
  ".KwwwwbdddbwwwFFFFwWWWbdddbWWbK.",
  ".KwwwwbdddbwwKffffKWWWbdddbWbbK.",
  ".KwwwwwbbbwwwKffffKWWWWbbbWbbbK.",
  "..KwwwwwwwwwwKfFFfKWWWWWWWWbbK..",
  "...KwwwwwwwWKKFFFFKKWWWWWbbbK...",
  "....KKWWWWWK.FFFFFF.KWWWbbKK....",
  "......KWWWWWK.KFFK.KWWWbbK......",
  "......KWWWWWWKKfFKKWWbbbbK......",
  ".....KWWWWWWWWKfFKWbbbbbbbK.....",
  ".....KWWWWWWWKfFFFKbbbbbbbK.....",
  ".....KWbbbbbbKFFFFKbbbbbbbK.....",
  ".....KbbbbbbbKFFFFKbbbbbbbK.....",
  ".....KbbbbbbbbKFFKbbbbbbbbK.....",
  "......KbbbbbbKKFFKKbbbbbbK......",
  ".......KKKKKK.KFFK.KKKKKK.......",
  "..............KFFK..............",
  "...............KK...............",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
];

// yeti on a 32-cell grid: a shaggy hunched body (S F f q lit from the top
// left), long arms, a blue face (a/s) with brows, a glint in each eye and the
// flat grumpy mouth it always had -- Scale2x had turned that mouth down, so
// the 16-cell yeti stayed blocky
export const YETI_PALETTE = {
  K: 0x334155,
  S: 0x94a3b8,
  F: 0xcbd5e1,
  f: 0xf1f5f9,
  q: 0xffffff,
  a: 0x60a5fa,
  s: 0x93c5fd,
  e: 0x1e3a8a,
  i: 0xffffff,
  m: 0x475569,
};
const YETI_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  ".............KKKKKKK............",
  ".........KKKKqqqqqqfKKKK........",
  ".........KqqqqqqqqffffK.........",
  ".......KKqqqqqqqqqfffffKK.......",
  "......KqqqqqqqssssfffffffK......",
  "......KqqqqqssssssssfffffK......",
  ".....KqqqqqFFFFssFFFFffffFK.....",
  ".....KqqqqssiessssieaafffFK.....",
  "....KqqqqqsseesssseeaafffFFK....",
  "....KqqqqqsssssssssaaaffFFFK....",
  "...KqqqqqfsssssssaaaaafFFFFFK...",
  "...KffffffsssmmmmmmaaafFFFFFK...",
  "...KfffffffaaaaaaaaaafFFFFFFK...",
  "...KfffffffffaaaaaaffFFFFFFFK...",
  "...KfffffffffffffffFFFFFSSSFK...",
  "...KffffffffffffffFFFFFSSSSSK...",
  "...KffffffffffffFFFFFFSSSSSSK...",
  "...KffffffffffFFFFFFSSSSSSSSK...",
  "...KfffSFFFFFFFFFFFSSSSSSSSSK...",
  "...KffFSSSFFFFFFFSSSSSSSSSSSK...",
  "...KffFSSFFFFFKKKKSSSSSSSSSSK...",
  "...KKKK.KFFFFK....KSSSSK.KKKK...",
  "........KFFFFK....KSSSSK........",
  "........KFFFFK....KSSSSK........",
  "........KFFFFK....KSSSSK........",
  ".......KKKKKKK....KKKKKKK.......",
  "................................",
  "................................",
];

// GLACIER GOLEM: MOSS_GOLEM_48 (below) in ice, its stone a pale blue (a b e h
// j, the shade to the light), its moss glowing crystal (c d f g i) and its
// eyes (k) a dark navy, as the golden slime recolours the slime.
export const ICE_GOLEM_PALETTE = {
  o: 0x07141f,
  a: 0x1e3a5f,
  b: 0x3f6f99,
  c: 0x0e7490,
  d: 0x22d3ee,
  e: 0x7fb3d5,
  f: 0x7dd3e0,
  g: 0x67e8f9,
  h: 0xb9e2f5,
  i: 0xcffafe,
  j: 0xe6f7ff,
  k: 0x0a2540,
};

// Volcano roster. The magma slime is SLIME_32 again in a molten ramp, the
// same one-grid-many-palettes trick as the golden slime; the rest are new shapes.
export const MAGMA_SLIME_PALETTE = {
  o: 0x1a0604,
  b: 0x4a1406,
  c: 0x7c2d12,
  d: 0x9a3412,
  e: 0xc2410c,
  f: 0xea580c,
  g: 0xf97316,
  h: 0xfdba74,
  i: 0xfef3c7,
};
// fire imp on a 32-cell grid: bone horns (pale on their lit side, so they read
// on the ash), slanted glowing eyes, a fanged grin, flame-orange wings on
// their bones and a lit tail tip
export const FIRE_IMP_PALETTE = {
  K: 0x1c0a0a,
  R: 0x991b1b,
  r: 0xdc2626,
  l: 0xef4444,
  h: 0xf87171,
  O: 0xc2410c,
  o: 0xf97316,
  a: 0xfb923c,
  y: 0xfde047,
  Y: 0xfef9c3,
  n: 0x78716c,
  N: 0xd6d3d1,
};
// GILDED IMP (the volcano's jackpot, met only as a runner, ui/Runner.ts): the
// fire imp cast in gold, amber in its shade, pale gold wings, its eyes and
// the flame at its tail's tip aquamarine. The outline and the horns are the fire imp's own, which hold
// on the ash and the scorch.
export const GILDED_IMP_PALETTE = {
  K: 0x1c0a0a,
  R: 0x92400e,
  r: 0xd97706,
  l: 0xf59e0b,
  h: 0xfcd34d,
  O: 0xb45309,
  o: 0xfbbf24,
  a: 0xfde68a,
  y: 0x67e8f9,
  Y: 0xecfeff,
  n: 0x78716c,
  N: 0xd6d3d1,
};
const FIRE_IMP_32 = [
  "................................",
  "................................",
  "........Nn............Nn........",
  "........Nn............Nn........",
  "........Nn............Nn........",
  ".........Nn..........Nn.........",
  "..........Nn.KKKKKK.Nn..........",
  "...........NKhhllllKN...........",
  "...........KhhhlllrrK...........",
  "..........KKKllllrrrKK..........",
  "..........KlYyylrYyyKK..........",
  "..........KllyyrryyrRK..........",
  "..........KrrrrrrrrRRK..........",
  ".KKK......KrKrrrrrRKRK......KKK.",
  "KaaaKK.....KKKKKKKKKK.....KKoooK",
  "KOaaaaKK.....YKKKKY.....KKooooOK",
  "KaOaaOaaKK...KllllK...KKooOoOOOK",
  "KooOooOoooK.KllllrrK.KoooOOOOOOK",
  ".KKooooOoolKlllllrrrKRoOOOOOOKK.",
  ".K.KooooolllllllrrrrRRROOOOOK.K.",
  ".K..KKoorroKllrrrrrrKORROOKK..K.",
  "....K.KOrKK.KrrrrrrK.KKROK.K....",
  "....K..KK...KrrrrrrK...KK..Ky...",
  "............KrrrrrRRK......yyy..",
  "............KrrKKRRRKK.....yYYy.",
  "............KrK..KRK.KK....yYyy.",
  "............KRK..KRK..KKK.KKKy..",
  "............KRK..KRK....KKK.....",
  "...........KKKK..KKKK...........",
  "................................",
  "................................",
  "................................",
];
// side-on fire lizard on a 32-cell grid: flame tongues along its spine (a
// white-hot root, yellow, orange tips), dark spots, a pale belly, an eye with
// a pupil and a tail hooked under it
export const SALAMANDER_PALETTE = {
  K: 0x1c0a0a,
  d: 0x7c2d12,
  O: 0xc2410c,
  o: 0xf97316,
  l: 0xfb923c,
  h: 0xfdba74,
  b: 0xfcd34d,
  y: 0xfde047,
  Y: 0xfef9c3,
  w: 0xfef3c7,
};
const SALAMANDER_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "..............o.................",
  "...........o..y..o..............",
  "...........y.oyo.y..............",
  "........o.oyooyooyo.o...........",
  "........Y.yYyyYyyYy.Y...........",
  ".......yYyyYyyYyyYyyYy..........",
  "..KKKKKKK.KKKKKKKKK.............",
  ".KhhwKlooKhllllddooKKK..........",
  "KKllwwoooOddllooooooOOKK........",
  "KlllloooOOllooooooOddOOOKKK.....",
  "KKKKKooOOOoooooooOOOOOdddoOKK...",
  ".KKoOObOOooooddOOOOOddbKKKKKOK..",
  "...KKKObbbbOOOOOOObbbbK.....KdK.",
  "......dddKKbbbbbbbdddK......KdK.",
  "......Kdd..KKKKKKKddd.......KdK.",
  "......KoK.........KOK.......KdK.",
  "......KOK.........KOK........KK.",
  ".....KKKKK.......KKKKK......KK..",
  "............................KK..",
  "..........................KKK...",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
];
// The volcano's boss on a 48-cell grid, side-on and facing left: a horned head
// with a dark eye (a glint j), its jaws open on teeth (j) over a dark throat,
// spines down its back, a wing raised behind it (a violet membrane c on red
// bones), a gold belly (f i), four clawed legs and a tail curling up. It
// stands (not `flying`, src/monsters.ts). Its mouth's front is low at the
// left, about (3, 32) of 48: BREATHS' focus (fx.ts fx-breath-fire).
export const FLAME_DRAKE_PALETTE = {
  o: 0x0c0306,
  a: 0x471d22,
  b: 0x732334,
  c: 0x70245c,
  d: 0x9a283d,
  e: 0xc0343b,
  f: 0xb15f32,
  g: 0xe34938,
  h: 0xfc6037,
  i: 0xfbad3b,
  j: 0xf7f8fa,
};
const FLAME_DRAKE_48 = [
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  ".......................oooo...oooo..............",
  "......................oaeeo...oaeeooo...........",
  "......................oedo....oaeeeecooo........",
  ".....................ocbbo....ooeccccccco.......",
  ".....................occbeoo...oeceeecccco......",
  ".............oo.....occceeeo...oecceggccccoo....",
  "...........oodo....occcaeeo....oecccdghhgccco...",
  "..........oado....occceeeeo....oeccccghhhoodo...",
  ".........ogddo..oodahgeedo.....oeccdcchho..odo..",
  ".........oedddooeejjhhebboo....oeccedccho...oo..",
  "........oeedddddeijjhdbbeeoo..oeccceddcco....o..",
  "......ooeeggggggggiedooeeedo.oeccceggocco.......",
  "....ooeeeggghhhhgggedggeebo..oeccceoo.oco.......",
  "..ooeeegggghhhhhhhhggegddaaooecccco...oco.......",
  "..oeegggghhhhhoohhhgeddaaaaaeccccco....oo.......",
  ".odhhhhhhhhhhjooohhgeeeoooaeeccaooo.............",
  "oeehhhhhhhhhooooohhggeeoaooeccco................",
  "oeghhohhhhhhhooohhhggeeddocccco.................",
  "oeehhhhhhhhhhhhhhhhgeebooccccbbo...ooo..........",
  ".oeebhhhhhchhehhhhhgeeddcccceeddoooaboo......oo.",
  ".oododhhcccceehhhheeeeedddeeeeeedddddo.......oao",
  "...oojjcccchhhhhheeeeggeeeeggggeedddddo.....oddo",
  "...occdcchhhhhgeaeeeeggggggghhggeddddddo...oeddo",
  "...oehhhhhheeefaaheeehhhggghhhhggeeeedddooobeedo",
  "...oeehhggeaoofhhiigghhhgghhhhhhggeeeeddddbbeedo",
  "....oeddeeooo.ohhiiighhhgghhhhhhhgeeeeeeddeeeeeo",
  ".....oddoo....oahiiiihhedghhhhhhggedeeeeeeeeheo.",
  "......oo.....oddohhiiihddeggghhggeediieeeeehho..",
  ".............odddofhhhhabehggegggeedhhihhhhhho..",
  "..............odddofffffaeeggbeeeeeddhhhhhhoo...",
  ".............oddddbooffffeeggdeeeeddddhhhho.....",
  "............odddddo..oofoeggeddoebbddddooo......",
  "...........odddddo.....oeeggedo.odddddo.........",
  "...........oebegdo....oeeigeeo..oabgdo..........",
  "...........oooooo.....odeiiebo...ooffo..........",
  "............oo........ooooooo.....ooo...........",
  "................................................",
];
// The bat on a 32-cell grid: wings spread on finger bones (outline lines in the
// membrane) and scalloped along their trailing edge, a round body with tall
// ears, angry yellow eyes (h), two fangs (j) and small feet, in purple (a b c,
// the shade to the light, g a rim).
export const BAT_PALETTE = { o: 0x06020d, a: 0x3d1f6d, b: 0x6b3aa2, c: 0x8352c0, g: 0xc096e5, h: 0xf5c542, j: 0xfcf3dd };
const BAT_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  ".......oooo..o.....oo..oo.......",
  ".....ooaaao..ooo..oo..oaaoo.....",
  "....oaaaoao..obboobo..oaoaao....",
  "...oaaboaao..obbbbbo..oaoaaao...",
  "..oabbbabaaooabcccbao.oaaabao...",
  ".oabbbaabaaaabcccccbaoaabobbao..",
  ".ooobbobbbaaaboocoobbaabbaobbao.",
  "o...obabbbaaabchcchcbaabbo.oobo.",
  "....obbooooaabccooccbaoooo.o.obo",
  ".....oo....oaaccjccbbo...o....o.",
  "............ooacccbbo...........",
  "...........oo.oaaaabo...........",
  "............oooabbooo...........",
  "...............ooo..............",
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
];

// wasp on a 32-cell grid: a big yellow head with black visor eyes (a glint
// each) and mandibles, glassy wings (v w W) and a striped abdomen whose black
// bands catch a sheen (j) on the lit side
export const WASP_PALETTE = {
  K: 0x2a1c05,
  O: 0xb06f06,
  Y: 0xe8a20c,
  y: 0xffdd44,
  z: 0xffec95,
  q: 0xfffbe6,
  k: 0x141414,
  j: 0x3d3d3d,
  i: 0xffffff,
  v: 0x8ea2c6,
  w: 0xc7d4ee,
  W: 0xeef3fb,
};
// SILVER WASP (the forest's jackpot): the same wasp in polished steel over
// near-black bands and glassy wings, its outline near black: a blue-grey
// 0x1c1d26 lost 39% of it to the forest's dark green scrub
export const SILVER_WASP_PALETTE = {
  K: 0x141018,
  O: 0x5f6675,
  Y: 0x9aa1ae,
  y: 0xc9ced8,
  z: 0xe3e7ee,
  q: 0xf8fafc,
  k: 0x141414,
  j: 0x3d3d3d,
  i: 0xffffff,
  v: 0x8ea2c6,
  w: 0xc7d4ee,
  W: 0xeef3fb,
};
const WASP_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "..........kk........kk..........",
  "...........k.KKKKKK.k...........",
  "...........KKqqzzzzKK...........",
  "..........KqqqzzzzyyyK..........",
  ".........KkkkzzzzykkkyK.........",
  ".........kkkkkzzyykkkkk.........",
  ".....vv.kikkkkzyyykikkkk.vv.....",
  "...vvWWvkkkkkzyyyyykkkkkvwwvv...",
  "..vWWWWvKkkkyyyyyyyYkkkKvwwwwv..",
  "..vWWWWWvKyyyyyyyYYYYOKvwwwwvv..",
  "..vWWWWWvKyyyyyYYYYYOOKvwwvvvv..",
  "...vwwwWWvKyYKYYYYKOOKvwwvvvv...",
  "....vwwwwv.KKYKYYKOKK.vvvvvv....",
  "....vwwwwwv.KKKKKKKK.vvvvvvv....",
  "....vvwwwvvKzzzyyyyYKvvvvvvv....",
  "......vvv.KzzzyyyyYYOK.vvv......",
  "..........KjjjkkkkkkkK..........",
  "..........KkkkkkkkkkkK..........",
  "..........KyyyYYYOOOOK..........",
  "..........KYYYYOOOOOOK..........",
  "...........KkkkkkkkkK...........",
  "...........kKKkkkkKKk...........",
  "...........k..KkKK..k...........",
  "..........kk...K....kk..........",
  "................................",
  "................................",
];

// spider on a 32-cell grid: legs arched up and out (two cells wide, lit along
// one), a big pair of red eyes over a small pair, fangs and an hourglass on
// its back
export const SPIDER_PALETTE = {
  K: 0x1e0b3d,
  d: 0x5b21b6,
  B: 0x7c3aed,
  b: 0x9d6cf7,
  z: 0xb99cfa,
  q: 0xd8c8fd,
  e: 0xef4444,
  E: 0xb91c1c,
  i: 0xffffff,
  n: 0xf0abfc,
  f: 0xf5f3ff,
};
const SPIDER_32 = [
  "................................",
  "................................",
  "................................",
  "........bd............dd........",
  ".......bbd............ddb.......",
  ".......bdbd..........ddbd.......",
  ".....bbd.bd..........dd.ddb.....",
  ".....bbd..bd.KKKKKK.dd..ddb.....",
  "....bd.bd.bdKqzzzbbKdd.dd.dd....",
  "....bd..bd.KieezbieeK.dd..dd....",
  "....bd...bdKeeebbeeeKbd...dd....",
  "....bd....KzbbbbbBBBdK....dd....",
  "...bd.bd...KbEbBBBEdK...dd.dd...",
  "...bd.bbbd.KBBBBBBddK.ddbb.dd...",
  ".....bd..bbdKKKBdKKKddb..dd.....",
  ".....bd...KKzKfKKfKbKK...dd.....",
  ".....bd...KzzzzbbbbBBK...dd.....",
  ".....bd..KzzzzbbbbbBBBK..dd.....",
  "....bd.bbKzzznnnnnnBBBKbb.dd....",
  "....bd.bdKzzbbnnnnBBBBKdd.dd....",
  "....bd.bKbbbbbbnnBBBBBdKd.dd....",
  ".......bKbbbbbnnnnBBBddKd.......",
  ".......bdKbbbnnnnnnBddKdd.......",
  "......bd.KbbBBBBBBBdddK.dd......",
  "......bd.KBBBBBBBBddddK.dd......",
  "......bd..KBBBBBBddddK..dd......",
  "......bd..KKBBBdddddKK..dd......",
  "......bd....KddddddK....dd......",
  ".............KKKKKK.............",
  "................................",
  "................................",
  "................................",
];

// orc on a 32-cell grid: olive skin (a step off the goblin's mint and the
// forest floor's blue-green), a topknot, a heavy brow over red eyes, tusks, a
// bandolier and a club in its right hand
export const ORC_PALETTE = {
  K: 0x1f2a0c,
  S: 0x5a7a2a,
  s: 0x7fa23a,
  L: 0xa6c65a,
  H: 0xd2e69a,
  h: 0x1f2e24,
  j: 0x3a4d3f,
  e: 0xff5555,
  w: 0xffffff,
  t: 0xf1f5e0,
  r: 0x8b5a2b,
  R: 0x5c3a1a,
  c: 0x9a6b3c,
  C: 0x6b4423,
};
const ORC_32 = [
  "................................",
  "................................",
  "................................",
  "................................",
  "..............KKKK..............",
  ".............KjjjjK.............",
  "...........KKjhhhhhKK...........",
  "..........KKKKKKKKKKKK..........",
  ".........KHHHHHHLLLLssKK........",
  ".........KHHHHHLLLLssssK........",
  "........KHKKKKKLLLsKKKKKK.......",
  "........KLLweeLLLssweeSSK.......",
  "........KLLLeeLSSsseeSSSK.......",
  "........KLLstsssssstSSSSK.......",
  ".........KsstKKKKKKtSSSK...KKK..",
  "..........KKKKKKKKKKKKK...KccCK.",
  ".......KKKLrRLLLsssssSsKK.KccCK.",
  "......KLLLLLrrRssssssSSssKKccK..",
  "......KLLKLLLLrrRsssSSSKSK.KK...",
  "......KssKLsssssrrRSSSSKSK.KK...",
  "......KssKsssssssSrRSSSKssKK....",
  "......KssKsssssSSSSSSSSKsSCK....",
  "......KSK.KrrrrrrrrrrRK.KSCK....",
  "......KKK.KrrrrrrrrRRRK..KKK....",
  "..........KRrRRKKKRRRRK.........",
  "..........KLLLK...KsSSK.........",
  "..........KsssK...KSSSK.........",
  "..........KsssK...KSSSK.........",
  ".........KKKKKK...KKKKKK........",
  "................................",
  "................................",
  "................................",
];

// MOSS GOLEM on a 48-cell grid, head-on: boulders for a head, a chest,
// shoulders, arms with heavy fists and stumpy legs, lit from the top left (a b
// e h j, the shade to the light), moss (c d g, f i where it thins on the
// stone) on the head, the shoulders, the chest and a knee, two dark angry eyes
// (k, its own char so the GLACIER GOLEM can colour them) and a straight mouth.
// The GLACIER GOLEM wears this grid too (ICE_GOLEM_PALETTE above).
export const MOSS_GOLEM_PALETTE = {
  o: 0x060508,
  a: 0x352e37,
  b: 0x725b64,
  c: 0x5d8035,
  d: 0x6d943e,
  e: 0xa9887b,
  f: 0x999860,
  g: 0x82ae3f,
  h: 0xd3b096,
  i: 0xcbc97f,
  j: 0xe8c6a9,
  k: 0x0b0a10,
};
const MOSS_GOLEM_48 = [
  "................................................",
  "................................................",
  "................................................",
  "................................................",
  ".................oooooooo.......................",
  "...............oobbeedddcoo.....................",
  "..............oeebbehdddcbbo....................",
  "..............obhjjjjjggccbbo...................",
  ".............oaehhjjjhhddcbaao..................",
  ".............oaeeeehhhhhdcbaao..................",
  ".............oaehhhhhhhhhdeaaaoooo..............",
  "............obaehhhhhhhhhhebbbcccco.............",
  "...........occahkkhhhkkhhhebbeecccco............",
  "..........occcaekkeaekkhhheehhhedccao...........",
  ".........occccbekkeaekkhheehhhheccbbo...........",
  "........obbccebabbccdahhhehhjjjeccabbo..........",
  "........obbbbebabeceddhheehhhjjefaabbao.........",
  "........obbbhhbaaeeeeeeeehhhhheeaaeebaao.oo.....",
  "........oabbehhhoooooeeejjhhhheeaehheeaaobao....",
  ".......oaaaaehhhhhhhheejjjjjheebbhhheebbabbbo...",
  "......oaaabbeehhfhhhhjjjjjjjheeabhhheebabbbbo...",
  "....oobbbbbbeecdggghhheejjjhheeobbeeeeebeeebbo..",
  "....oababbbbbbcdggggggeeehhhheboobbbbaeeheeebo..",
  "...obbbabbbabbccdgggggggeeeeebbbabbbaabhhheebbo.",
  "...obbccabbaabbcdddgggdgdeeeebbbbabbabbhhhhebbo.",
  "..obbehccabbabbbbcdddddcdeeeebabbboabbbhhhhhdbo.",
  "..oehhhccaaaaaabbbbccccceeeebaaaao.obbbehhbbcbbo",
  ".oaehheebaaaaooabbbbccceeebbaaaao...obbbbbbbbbbo",
  ".oeehhebbbaao..oaaabbcceebbaaaao....oabbehhheaao",
  "obbbbbabbbbo...oaaabbcbbbbbabbao....obbeejhhebao",
  "obbbbbeaaaao...oaabbbbbbbeebbbbo...obbhbehhhhbbo",
  "oabhheeeaao...obbbbbbbeeeeebbaabo..oeeebahhhhbbo",
  "oahhebeebao..oabbaabbbeebbbbbacbbo..obbebbhhhbbo",
  "oeeebboebbo..obbbbbbbbbbbbaacccbbbo..obbbehebbo.",
  "oeehbaoobbo..obccbbabbbbbaacchddbbo...obbeebbao.",
  "oeeheaoooao.obbccbaaaaooobbbehhfebbo...ooaaaao..",
  ".oeehbboao..oabbebaaao...obbehheebbo.....oooo...",
  ".oaehebbo....oabbbaaao...obbeeheebbbo...........",
  "..ooebbao....oabbbbaao....obbeeeeebbo...........",
  "....oooo.....oaabbbaaao...obbbeeeeaao...........",
  "............obbbbbbabbo....obaaaaaaaao..........",
  "...........obbeeebbbbbo...oaaaaaabbbbao.........",
  "...........obbeeebbbbbo..oabbhhhhhcbbbo.........",
  "...........obbaabaabbbo..obbhhhhhhcbbbo.........",
  "............ooaoaaaaoo...obeehhhhebbbbo.........",
  "..............o.oooo.....ooeeeeeebbboo..........",
  "...........................ooooooooo............",
  "................................................",
];

// Called with the scene as `this`, as drawHero is: the form check:art reads
// to pair each grid with its palette.
export function bakeMonsters(this: Phaser.Scene): void {
  makeTexture(this, "slime", SLIME_32, SLIME_PALETTE, ART_PX);
  makeTexture(this, "goldSlime", SLIME_32, GOLD_SLIME_PALETTE, ART_PX);
  makeTexture(this, "king", KING_SLIME_48, KING_SLIME_PALETTE, ART_PX);
  makeTexture(this, "goblin", GOBLIN_32, GOBLIN_PALETTE, ART_PX);
  makeTexture(this, "cursedGoblin", GOBLIN_32, CURSED_GOBLIN_PALETTE, ART_PX);
  makeTexture(this, "troll", TROLL_48, TROLL_PALETTE, ART_PX);
  makeTexture(this, "mossGolem", MOSS_GOLEM_48, MOSS_GOLEM_PALETTE, ART_PX);
  makeTexture(this, "wolf", WOLF_32, WOLF_PALETTE, ART_PX);
  makeTexture(this, "bat", BAT_32, BAT_PALETTE, ART_PX);
  makeTexture(this, "wasp", WASP_32, WASP_PALETTE, ART_PX);
  makeTexture(this, "silverWasp", WASP_32, SILVER_WASP_PALETTE, ART_PX);
  makeTexture(this, "spider", SPIDER_32, SPIDER_PALETTE, ART_PX);
  makeTexture(this, "orc", ORC_32, ORC_PALETTE, ART_PX);
  makeTexture(this, "wisp", WISP_32, WISP_PALETTE, ART_PX);
  makeTexture(this, "frostMoth", FROST_MOTH_32, FROST_MOTH_PALETTE, ART_PX);
  makeTexture(this, "auroraMoth", FROST_MOTH_32, AURORA_MOTH_PALETTE, ART_PX);
  makeTexture(this, "yeti", YETI_32, YETI_PALETTE, ART_PX);
  makeTexture(this, "iceGolem", MOSS_GOLEM_48, ICE_GOLEM_PALETTE, ART_PX);
  makeTexture(this, "magmaSlime", SLIME_32, MAGMA_SLIME_PALETTE, ART_PX);
  makeTexture(this, "fireImp", FIRE_IMP_32, FIRE_IMP_PALETTE, ART_PX);
  makeTexture(this, "gildedImp", FIRE_IMP_32, GILDED_IMP_PALETTE, ART_PX);
  makeTexture(this, "salamander", SALAMANDER_32, SALAMANDER_PALETTE, ART_PX);
  makeTexture(this, "flameDrake", FLAME_DRAKE_48, FLAME_DRAKE_PALETTE, ART_PX);
}
