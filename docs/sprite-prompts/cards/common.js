// Load order: common → walk → foe → bosses, monsters, variants → npcs → ../cards.js. First: it makes
// window.SPRITE_PACK, which the others take their names from and add theirs to.
//
// Cards of the Sprite Prompt Pack (index.html reads this).
//
// A card asks an image generator for ONE character's sprite sheet in the
// form scripts/pack-sheets.py reads (AGENTS.md "스프라이트 시트"): a flat
// background (the sheet's top-left 16x16 px is taken for it) or a transparent
// one; every frame a figure of its own, clear of the others (the packer cuts
// the frames out by their outlines, the largest first); one scale for every
// frame and the feet of a row on one line; the frames in the packer's order
// (`frames`). Nothing is drawn on a grid or cut to a palette: the packer keeps
// the picture and resizes it once, by the sheet's own ratio (its `scale`), so
// a figure's size in the game is set there and not by its height on the
// sheet. What a flat background leaves of its colour on the figures' rim
// (the outline's blend into it) is the packer's to take out too (its
// `despill`), so a card asks only for a colour the character has none of.
//
// What a generator keeps of a card, by the received sheets: the layout,
// the frames' order, the background, the gaps, the feet line, and how fine
// the figure is drawn (the art pixels it is tall). Not its px: it draws the
// figures to fill the canvas's cells. The first five came about 4 sheet px
// tall to an art px of the character's old battle grid (the hero 221/58, KING
// SLIME 280/76, MOSS GOLEM 327/85, TROLL KING 357/84, FLAME DRAKE 309/72).
// The three asked for at that 4 came at 5 to 6 (the SLIME 220/44 for the 180
// asked, the GOBLIN 269/44 for 180, the hero's first walk sheet, down and
// up, 355/58 for 225), their
// art pixels larger with them (5.5, 6.2 and 5.5 sheet px for the 4 to 5
// asked), so the figures as fine as asked or finer (40, 43 and 64 art pixels
// tall for the 36 to 50 asked). So a card states its sizes by its IMAGE 2, a
// received sheet of the size and the fineness wanted (LIKE below): the
// figure's height beside that sheet's figure (its px a hint), and the art
// pixels it is drawn tall, which hold at whatever size the sheet comes.
// Three were asked for that way, beside the GOBLIN's sheet. The WOLF came
// 277 tall for the 240 asked (asked 0.9 times as tall as that GOBLIN, drawn
// 1.03 times) and 332 wide, its ears and its tail up where its old grid's
// wolf was long and low (61 art px by 39), and on no lattice of art pixels:
// its colour edges are 3 to 8 sheet px apart with no one spacing most met
// (8 of its 84 patches of 160 px keep a lattice), where the GOBLIN's keep
// to 6.2 (61 of 77). The BAT came 216 tall for the 180 asked (asked 0.7
// times as tall as that GOBLIN, drawn 0.8 times) and 359 across its wings,
// drawn stout: its head and body two fifths of its span where its old
// grid's were under a third. It keeps a lattice (5.4 sheet px an art pixel,
// 75 of its 80 patches), so it stands 40 art pixels tall for the 28 asked.
// The WASP came as tall as asked (288 for the 290, asked 1.1 times as tall
// as that GOBLIN) and 299 across, on no lattice either (6 of its 90
// patches), its outline 8 sheet px where the GOBLIN's is 8.6.
// Beside the WASP's sheet, the SPIDER came 226 tall for the 310 asked and
// 334 wide, sat low with its legs spread where its old grid's spider arched
// them over its back, and the ORC 327 for the 300; beside the SLIME's, the
// NIGHT WISP 323 for the 220 asked (1.47 times). Beside the GOBLIN's, the
// FROST MOTH came 284 tall for the 290 asked and the FIRE IMP 279 for the
// 340, its wings spread wide where its old grid's imp folded them behind
// it; the GLACIER GOLEM, asked as the MOSS GOLEM's twin, 334 for its 330.
// Beside the GOBLIN's again, the YETI came 282 tall for the 320 asked and
// the SALAMANDER 233 for the 310, long and low (338 wide) where its old
// grid's lizard stood as tall as it was long; the GOLDEN SLIME, asked as the
// SLIME's twin, 231 for its 220. The other five variants, asked as twins of
// their kinds' sheets, came at their kinds' sizes too: the MAGMA SLIME 224
// tall for its 220, the CURSED GOBLIN 264 for 270 (its limbs and club drawn
// thinner), the SILVER WASP 311 for 290 (its wings drawn higher, its texels
// 0.98 times the WASP's), the AURORA MOTH 287 for 280 and the GILDED IMP 284
// for 280. The hero's walk four ways (the hero-walk card), first asked beside
// the original hero.png at its 225, came smaller, its stands 199 to 202, and
// took the first walk sheet's place; on no lattice found, it was drawn as fine
// as that one: its height and its outline (5 to 6 sheet px for 8 to 11) both
// about 0.56 times that one's, so some 3 sheet px an art pixel, 64 tall.
// Beside that walk sheet, the townsfolk's walks (the walker cards), asked as
// tall as its hero, came as tall: the FARMER 204 for its 200, the FISHER 196
// for its 190 and the TRAVELER 204 for its 200. The hero's walk in the new
// design, asked beside the pose guide's dummy (WALK_H below), came three times
// on 2026-12-27, a tenth larger than that 200: 221 to 225 toward the camera,
// 206 to 209 away from it, 215 to 217 to the right and 226 to 229 to the left,
// the rows 19 to 35 px apart for the 40 asked; on no lattice either, its
// outline 3 to 4 px. The sheet in the game is picked from the three
// (scripts/hero-walk-sheet.py). The town's keepers (the npc
// cards), asked beside it as tall as their old grids, came about twice as
// tall, a row of four across a 1774x887 canvas: the ELDER 379 for its 200,
// the SHOP 425 for 190, the GUARD 458 for 210, the HUNTER 379 for 200, the
// GAMBLER 457 for 210, the ARENA 413 for 200 and the BLACKSMITH 408 for 190.
//
// A card is one prompt for one image: `sheet`, the prompt (an image generator
// that takes attached pictures and follows a layout draws the whole sheet,
// every pose and every way the character walks, at one go; a tool that turns
// one character to eight directions follows neither the layout nor the poses,
// so the page has no second prompt for one), its settings in `smeta`; `ref`,
// the picture attached first (an explicit path: a sheet in art-src/sheets,
// or a picture made for the card in refs/; `refLabel`: what the page calls
// it, where it is not the sheet in the game); `style`, a picture attached
// second, a received sheet for the drawing style, the size and the pixel
// density (`twin`: for the body itself, the card's character the same one
// in other colours; `styleLabel`: what the page calls it, where it is
// attached for something else); `have`, the received sheet already in the
// game (where `ref` is another picture the page shows this one too, to
// compare with and not to attach: a generator copies its wrong frames along
// with its design); `redo`, true where that sheet is to be drawn again (the
// page counts the card as left until it is checked; the line goes when the
// new sheet is in the game); `frames`, the frames' names in the packer's
// order, a row a string.
window.SPRITE_PACK = (() => {
  const SHEETS = "../../art-src/sheets/";
  const HERO_SHEET = `${SHEETS}hero.png`;
  const HERO_WALK_SHEET = `${SHEETS}hero-walk.png`;
  // screen px a sheet px, a sheet's own (scripts/pack-sheets.py `scale`): the
  // first five's NUM/DEN in battle and heroField's on a map
  const BATTLE = 5 / 8;
  const MAP = 5 / 16;
  // the TROLL KING's battle frames (pack-sheets.py TROLL_BATTLE): at 5/8 its
  // raised club went under the foe's window
  const TROLL_BATTLE = 20 / 37;
  // the two that came larger than asked (pack-sheets.py SLIME_BATTLE and
  // GOBLIN_BATTLE): 1.18 times their old grids' 88px in battle.
  // An ordinary monster's map frames are at half its battle's (off_battle).
  const SLIME_BATTLE = 10 / 21;
  const GOBLIN_BATTLE = 5 / 13;
  // the hero's walk sheet's (pack-sheets.py heroWalk): on a map it stands 71px
  // tall toward the camera, 66 away from it and 69 to a side
  const HERO_WALK_MAP = 10 / 31;
  // the townsfolk's walk sheets' (pack-sheets.py farmerWalk, fisherWalk and
  // travelerWalk): their figures are 196 to 204 sheet px tall, which at the
  // hero's ratio would be 63 to 66px; at 2/7 they stand 56 to 58px on a map,
  // their old grids' height, 0.79 to 0.82 times the hero's 71
  const VILLAGER_MAP = 2 / 7;
  // How tall a standing figure is asked on a sheet of 7x4: as the pose guide's
  // dummy, and as the hero on HERO_SCALE. Four rows of it leave some 45 px
  // between them; four of the 220 the hero's walk came at would leave 20.
  const WALK_H = 200;
  // The hero's walk sheet drawn at that height on the cards' own canvas
  // (scripts/sprite-prompt-refs.py hero_scale): the sheet itself is 1792x1024,
  // its hero taller, and a generator takes both from a picture.
  const HERO_SCALE = "refs/hero-walk-scale.png";
  // the WOLF's (pack-sheets.py WOLF_BATTLE), the GOBLIN's ratio: set by its
  // area and not its height. Its old grid's wolf was long and low (122px by
  // 78 in battle) and the sheet's stands 332 sheet px by 277, so 1.18 times
  // the grid's height (1/3) would be 0.91 times its width; at 5/13 it is
  // 1.42 times its area, 1.19 a side, 107px tall and 128 wide.
  const WOLF_BATTLE = 5 / 13;
  // the BAT's (pack-sheets.py BAT_BATTLE): not by its height either. The
  // sheet's bat is stout, so at 1.18 times its old grid's height (20/63) its
  // span would be 0.92 times the grid's; at 1/3 it is the map grid's size on
  // a map (36px tall and 60 across) and 72px tall and 120 across in battle,
  // 1.24 and 0.97 times the battle grid's.
  const BAT_BATTLE = 1 / 3;
  // the WASP's (pack-sheets.py WASP_BATTLE), short of the others' 1.18: 1.04
  // times its old grid's height, 100px tall and 104 across. A flier's lowest
  // px hangs at one height whatever its size, so it grows upward only, and
  // this is the largest ratio that keeps its wings out from under the plate
  // a pack hangs over its head (at 20/51, the 1.18, the plate is 14px down
  // on them and the wasp 11px into each neighbour).
  const WASP_BATTLE = 10 / 29;
  // the SPIDER's (pack-sheets.py SPIDER_BATTLE): by what it draws and not its
  // height, as the WOLF's, its old grid's legs arched up over its back and
  // the sheet's spread low; short of the others' 1.19 a side (5/11, 152px
  // across) so two in a pack of five keep their bodies apart: 139px across
  // and 94 tall.
  const SPIDER_BATTLE = 5 / 12;
  // the ORC's (pack-sheets.py ORC_BATTLE): 1.19 times its old grid's height,
  // 119px tall.
  const ORC_BATTLE = 4 / 11;
  // the NIGHT WISP's (pack-sheets.py WISP_BATTLE): a flier never in a pack,
  // so no plate holds it; 1.22 times its old grid's height, 108px tall.
  const WISP_BATTLE = 1 / 3;
  // the FROST MOTH's (pack-sheets.py FROST_MOTH_BATTLE), the WASP's ratio
  // and for its reason, a flier of the snow field's packs: 1.02 times its old
  // grid's height, 98px tall and 100 across.
  const FROST_MOTH_BATTLE = 10 / 29;
  // the FIRE IMP's (pack-sheets.py FIRE_IMP_BATTLE): by what it draws, as
  // the WOLF's, its wings spread where its old grid's were folded: 1.43
  // times its old grid's texels, 141px across and 124 tall.
  const FIRE_IMP_BATTLE = 4 / 9;
  // the YETI's (pack-sheets.py YETI_BATTLE): 1.18 times its old grid's
  // height, 123px tall.
  const YETI_BATTLE = 10 / 23;
  // the SALAMANDER's (pack-sheets.py SALAMANDER_BATTLE): by what it draws,
  // and held to the SPIDER's room in a pack of five: 1.2 times its old
  // grid's texels, 141px long and 97 tall.
  const SALAMANDER_BATTLE = 5 / 12;
  const CANVAS = "1536x1024";
  const onScreen = (h, k) => `${Math.round(h * k)}px`;

  // ---- the received sheets a new card's IMAGE 2 is. `h`: its standing
  // figure's height on the sheet (pack-sheets.py's cut of its idle or its
  // down0, top to lowest solid px); `art`: that character's old height in art
  // px of the battle grid; `fine`: the art pixels the sheet draws it tall (`h`
  // by the sheet's art pixel); `k`: screen px its sheet px.
  const LIKE = {
    slime: {
      src: `${SHEETS}slime.png`,
      name: "SLIME",
      h: 220,
      art: 44,
      fine: 40,
      k: SLIME_BATTLE,
    },
    goblin: {
      src: `${SHEETS}goblin.png`,
      name: "GOBLIN",
      h: 270,
      art: 44,
      fine: 43,
      k: GOBLIN_BATTLE,
    },
    // The SILVER WASP was asked as its twin. On no lattice, so its `fine` is
    // the 47 it was asked for (its outline as wide as the GOBLIN's, the head
    // comment).
    wasp: {
      src: `${SHEETS}wasp.png`,
      name: "WASP",
      h: 290,
      art: 48,
      fine: 47,
      k: WASP_BATTLE,
    },
    golem: {
      src: `${SHEETS}moss-golem.png`,
      name: "MOSS GOLEM",
      h: 330,
      k: BATTLE,
    },
    // The AURORA MOTH and the GILDED IMP were asked as their twins
    moth: {
      src: `${SHEETS}frost-moth.png`,
      name: "FROST MOTH",
      h: 280,
      k: FROST_MOTH_BATTLE,
    },
    imp: {
      src: `${SHEETS}fire-imp.png`,
      name: "FIRE IMP",
      h: 280,
      k: FIRE_IMP_BATTLE,
    },
    // the hero's walk four ways, toward the camera (221). On no lattice, so its
    // `fine` is the 64 it was asked for (the head comment). What is asked
    // beside it is WALK_H tall.
    walk: {
      src: HERO_WALK_SHEET,
      name: "hero",
      h: 220,
      art: 58,
      fine: 64,
      k: HERO_WALK_MAP,
    },
  };
  // A character beside its IMAGE 2's figure, by their old heights (`art`: art
  // px of the battle grid; a map grid's px are two of them): the art pixels it
  // is drawn tall, and the words for its height.
  // An art pixel in sheet px: the hero's 2.7 (the original hero.png's 4.5 to
  // 5), the BAT's 5.4, the SLIME's 5.5, the GOBLIN's 6.2, the KING SLIME's
  // about 6, the FLAME DRAKE's 7 to 8, the TROLL KING's and the MOSS GOLEM's 10
  // (the hero's walk, the WOLF's and the WASP's sheets keep to none). A
  // generator sets the px (the head comment), so a card names the art pixels
  // its standing figure is tall instead, by its IMAGE 2's: a SLIME drawn as coarsely as the bosses (32 to
  // 46 art pixels for the 72 to 85 of their old grids) would be some 20 tall
  // beside the original hero's 48.
  const fineness = (art, like) => Math.round((art / like.art) * like.fine);
  const times = (r) =>
    Math.abs(r - 1) < 0.05
      ? "as tall as"
      : `about ${r.toFixed(1)} times as tall as`;

  const IMAGE1_GAME =
    "IMAGE 1 (attached) is this character as the game draws it now: a small low-resolution picture with its main colours as swatches under it. Keep its design (silhouette, body plan, face, props and colour identity) and draw it anew at a much higher resolution, with more detail and shading. The swatches name its colours; they are no limit.";
  const image1Sheet = (what) =>
    `IMAGE 1 (attached) is this character's sprite sheet in the game. ${what}`;
  const bodyPlan = (p) =>
    `BODY PLAN: ${p} Add no limbs, clothes, weapons or parts the design does not have.`;
  const ROW_VIEW =
    "VIEW: slightly turned (3/4), the way each row below says. Not top-down, not isometric.";
  const sheetLine = (layout) =>
    `SHEET: a ${CANVAS} canvas (or larger in the same proportions), ${layout}, in reading order. No grid lines, borders, labels or numbers.`;
  // `beside`: the figure of an attached sheet it is as tall as. The px alone
  // were not kept (the head comment); beside a sheet they agree with, they
  // are a hint.
  const sizeLine = (h, beside) =>
    `SIZE: one scale for every frame, never zoomed in or out. Standing, the character is ${beside}: about ${h} px tall on a ${CANVAS} canvas (top to lowest point; scale it up with a larger canvas). A pose may reach higher or lower (a raised arm, a crouch) while the body keeps its size.`;
  const AS_IMAGE1 = "as tall as in IMAGE 1";
  // The size is what gives way: the received figures came 22 to 58% taller
  // than asked, and the bosses' as close as 8 px to each other.
  const SPACING =
    "SPACING: each frame is one figure on its own: no two figures touch or overlap (tails, wings, capes and weapons included), with a clear gap of 40 px or more between them and from the canvas edge. If a wide or tall pose would not leave that gap, draw every frame smaller, never closer. A small mark that belongs to a frame (a sweat drop over a hurt head) sits right next to its own figure.";
  // A card's `bg` is picked by the character's own colours only. Not by its
  // outline: the generators draw that next to black on any background (on
  // green 2 to 7 of 255 a channel; on blue and on magenta a navy, its blue
  // about 20), and no line asks for a harder edge: the rim that blends into
  // the background came on all thirty-four sheets that have one (pack-sheets.py
  // takes its colour out, `despill`).
  // The gaps: `despill` reaches 2 px in from the empty, and a gap inside a
  // figure that came in another green than the background's stays in the
  // game. The WASP's sheet drew a far wing's sliver between its two wings and
  // the gaps between its legs so (23 texels of its battle frames); the
  // WOLF's kept 81 sheet px of green further in than the 2, in 12 places.
  // And a background is not always the one asked for: the GAMBLER, the ARENA
  // and the BLACKSMITH, asked on green, came on magenta, and the key took
  // part of the GAMBLER's violet eyes, near it (pack-sheets.py `refill` takes
  // them back).
  const background = (bg) =>
    `BACKGROUND: one flat colour ${bg} everywhere outside the figures, the top-left corner included: no gradient, texture, floor, shadow, frame or vignette, and nothing on the character in that colour or close to it. Every gap inside a figure (between its wings, between its legs, under an arm) is that same flat ${bg} right up to the outline, never a darker or mixed shade of it. A truly transparent background (real alpha, not a drawn checkerboard) works as well.`;
  const NO_EFFECTS =
    "NO EFFECTS: no slash trails, fire, breath, sparks, magic, dust, speed lines, ground shadows, text or watermark.";

  // A guide's dummy lends its build with its steps. The GOBLIN's first map
  // sheet (2026-12-26, Antigravity's generator) stepped as asked but slim on
  // long legs, and only its stands in the goblin's own build. Said as the
  // hero's cape is (walk.js wornLines), which that generator then kept; this
  // line is not tried yet. `moving`: the frames the guide poses, `stand`: the
  // ones that stand.
  const bodyKept = (frames, moving, stand) =>
    `THE BODY IS IMAGE 1's IN ALL ${frames} FRAMES. The dummy of IMAGE 2 is slimmer and longer in the leg than this character: in ${moving} the head is as large, the body as wide and the legs as short and as thick as in IMAGE 1 and in ${stand}, the head's share of the height the same. A walking frame slimmer or longer in the leg than the standing ones is wrong.`;

  // ---- the hero
  const HERO_LOOK =
    "a young two-head-tall chibi fighter: big feathery brown hair, big blue eyes, a red scarf, a red cape lined in dark navy, silver shoulder plates edged in gold, a dark navy coat with gold trim and a short flared skirt over a white chest plate, a red belt with a gold buckle, dark grey-brown trousers, brown boots with gold straps, bare hands (no sword, no shield)";
  const HERO_PLAN =
    "A two-head-tall chibi: the head about half the height, short body and legs.";

  return {
    SHEETS,
    HERO_SHEET,
    HERO_WALK_SHEET,
    BATTLE,
    MAP,
    TROLL_BATTLE,
    SLIME_BATTLE,
    GOBLIN_BATTLE,
    HERO_WALK_MAP,
    VILLAGER_MAP,
    WALK_H,
    HERO_SCALE,
    WOLF_BATTLE,
    BAT_BATTLE,
    WASP_BATTLE,
    SPIDER_BATTLE,
    ORC_BATTLE,
    WISP_BATTLE,
    FROST_MOTH_BATTLE,
    FIRE_IMP_BATTLE,
    YETI_BATTLE,
    SALAMANDER_BATTLE,
    CANVAS,
    onScreen,
    LIKE,
    fineness,
    times,
    IMAGE1_GAME,
    image1Sheet,
    bodyPlan,
    ROW_VIEW,
    sheetLine,
    sizeLine,
    AS_IMAGE1,
    SPACING,
    background,
    NO_EFFECTS,
    bodyKept,
    HERO_LOOK,
    HERO_PLAN,
  };
})();
