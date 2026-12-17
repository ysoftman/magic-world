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
// for 280. The hero's walk four ways (the hero-walk card), asked beside
// the original hero.png at its 225, came smaller, its stands 199 to 202, and took the
// first walk sheet's place; on no lattice found, it is drawn as fine as that
// one: its height and its outline (5 to 6 sheet px for 8 to 11) both about
// 0.56 times that one's, so some 3 sheet px an art pixel, 64 tall. Beside
// that walk sheet, the townsfolk's walks (the walker cards), asked as tall
// as its hero, came as tall: the FARMER 204 for its 200, the FISHER 196 for
// its 190 and the TRAVELER 204 for its 200. The town's keepers (the npc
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
// the picture attached first (an explicit path to a sheet in art-src/sheets);
// `style`, a received sheet attached second for the drawing
// style, the size and the pixel density (`twin`: for the body itself, the
// card's character the same one in other colours; `styleLabel`: what the page
// calls it, where it is attached for something else); `have`, the received
// sheet already in the game; `frames`, the frames' names in the packer's
// order, a row a string.
window.SPRITE_CARDS = (() => {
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
  // the hero's walk sheet's (pack-sheets.py heroWalk), which came smaller
  // than the original hero.png: its stands 71 to 72px on a map, as heroField's are at 5/16
  const HERO_WALK_MAP = 5 / 14;
  // the townsfolk's walk sheets' (pack-sheets.py farmerWalk, fisherWalk and
  // travelerWalk): they came as tall as the hero's walk sheet, so at its 5/14
  // they would stand as tall as the hero; at 2/7 they stand 56 to 58px on a
  // map, their old grids' height, 0.79 to 0.82 times the hero's 71
  const VILLAGER_MAP = 2 / 7;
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
  const round10 = (v) => Math.round(v / 10) * 10;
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
    // the hero's walk four ways: its stands 199 to 202, as fine as the first
    // walk sheet (the head comment)
    walk: {
      src: HERO_WALK_SHEET,
      name: "hero",
      h: 200,
      art: 58,
      fine: 64,
      k: HERO_WALK_MAP,
    },
  };
  // A character beside its IMAGE 2's figure, by their old heights (`art`: art
  // px of the battle grid; a map grid's px are two of them): its height on the
  // sheet to the nearest 10, the art pixels it is
  // drawn tall, its height on the screen at that sheet's ratio, and the words
  // for it.
  const sized = (art, like) => round10((art / like.art) * like.h);
  const fineness = (art, like) => Math.round((art / like.art) * like.fine);
  const shown = (art, like) =>
    `약 ${Math.round((art / like.art) * like.h * like.k)}px`;
  const times = (r) =>
    Math.abs(r - 1) < 0.05
      ? "as tall as"
      : `about ${r.toFixed(1)} times as tall as`;

  const IMAGE1_GAME =
    "IMAGE 1 (attached) is this character as the game draws it now: a small low-resolution picture with its main colours as swatches under it. Keep its design (silhouette, body plan, face, props and colour identity) and draw it anew at a much higher resolution, with more detail and shading. The swatches name its colours; they are no limit.";
  const image1Sheet = (what) =>
    `IMAGE 1 (attached) is this character's sprite sheet in the game. ${what}`;
  const image2 = (like) =>
    `IMAGE 2 (attached) is the ${like.name}'s sprite sheet from the same game. Follow its layout, its drawing style, its pixel density, its dark outline and its shading. Do not copy its character (its body, face, clothes, weapon or colours).`;
  // A twin: the character of IMAGE 2 over again in the colours of IMAGE 1.
  const TWIN_COLOURS =
    "IMAGE 1 (attached) shows its colours: the game's small low-resolution picture of it, its main colours as swatches under it (no limit, only its colour identity).";
  const twinSheet = (like, twin) =>
    `IMAGE 2 (attached) is the ${like.name}'s sprite sheet from the same game. Draw the very same ${twin.thing}, its body, poses, layout, size, drawing style and pixel density, only ${twin.how}.`;
  // An art pixel in sheet px: the hero's walk's about 3, the hero's 4.5 to 5,
  // the BAT's 5.4, the SLIME's 5.5, the GOBLIN's 6.2, the KING SLIME's about 6,
  // the FLAME DRAKE's 7 to 8, the TROLL KING's and the MOSS GOLEM's 10 (the
  // WOLF's and the WASP's sheets keep to none). A generator sets the px (the
  // head comment), so a card names the art pixels its standing figure is tall
  // instead, by its IMAGE 2's: a SLIME drawn as coarsely as the bosses (32 to
  // 46 art pixels for the 72 to 85 of their old grids) would be some 20 tall
  // beside the hero's 48.
  const pixelsLine = (fine) =>
    `PIXELS: crisp pixel art as fine as IMAGE 2, never chunkier: the standing character about ${fine} art pixels tall, a dark outline about one art pixel wide.`;
  const bodyPlan = (p) =>
    `BODY PLAN: ${p} Add no limbs, clothes, weapons or parts the design does not have.`;
  const VIEW =
    "VIEW: side view, slightly turned (3/4). Not top-down, not isometric.";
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
  const FEET =
    "FEET: the lowest point of every frame in a row (the feet; for a body that hovers, its bottom) sits on one level line, the character centred over it.";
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

  // ---- bosses and monsters: the received bosses' layout, 4x2, facing the hero on the left
  // The battle goes from charge to attack in one blow (foePoses.ts `blow`),
  // so the two are drawn as one move's wind-up and its landing. An ordinary
  // monster never enrages: its rage frame keeps the packer's eight and is
  // not shown.
  const FOE_FRAMES = ["idle idle2 charge attack", "hurt rage side back"];
  // `have`: its received sheet, drawn again. `like`: the received sheet a new
  // one's IMAGE 2 is (LIKE), `art` its old height beside that sheet's figure;
  // `twin`: the very character of that sheet in other colours.
  function foe(c) {
    const like = c.like;
    const h = c.h ?? (c.twin ? like.h : sized(c.art, like));
    const move = c.move ?? "walking";
    const rage = c.boss
      ? "enraged (roaring, at half health)"
      : "furious (a fiercer stance, angry eyes, roaring)";
    const images = c.have
      ? [
          image1Sheet(
            "Draw it again in the same design, drawing style, pixel density, size and layout.",
          ),
        ]
      : c.twin
        ? [TWIN_COLOURS, twinSheet(like, c.twin)]
        : [IMAGE1_GAME, image2(like)];
    // a received sheet, or a twin drawn as its IMAGE 2 is, keeps its own pixels
    const pixels = c.have || c.twin ? [] : [pixelsLine(fineness(c.art, like))];
    const beside = c.have
      ? AS_IMAGE1
      : c.twin
        ? `as tall as the ${like.name} in IMAGE 2`
        : `${times(c.art / like.art)} the standing ${like.name} in IMAGE 2`;
    // on the screen: a received sheet's by its own ratios, a twin's by its
    // IMAGE 2's, a new one's by its old height beside its IMAGE 2's figure
    const game = c.have
      ? `전투 ${onScreen(h, c.battle ?? BATTLE)} · 맵 ${onScreen(h, c.map ?? MAP)}`
      : `전투 ${c.twin ? `약 ${onScreen(h, like.k)}` : shown(c.art, like)}`;
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (${c.boss ? "boss" : "monster"}), ${c.look}.`,
      ...images,
      ...pixels,
      bodyPlan(c.plan),
      VIEW,
      "",
      sheetLine("4 columns x 2 rows of frames"),
      sizeLine(h, beside),
      FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      "FRAMES, left to right:",
      `Row 1, battle, facing LEFT toward the hero: idle (standing ready) | breathing out (the same pose a little lower and drawn in; not wider, not moved sideways) | charge (wound up the moment before its blow: ${c.charge}) | attack (the moment the blow lands: ${c.attack})`,
      `Row 2: hurt (flinching back, eyes shut) | ${rage} | ${move}, side view facing LEFT (for the map) | ${move} away, seen from behind (for the map)`,
    ].join("\n");
    return {
      id: c.id,
      group: c.group,
      ko: c.ko,
      en: c.en,
      ref: c.have ?? c.ref,
      style: c.have ? undefined : like.src,
      twin: !!c.twin,
      have: c.have,
      note: c.note ?? "",
      frames: FOE_FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "4x2",
        height: `${h}px`,
        game,
        bg: c.bg,
      },
      sheet,
    };
  }

  // ---- people: the hero's walking sheet sets the body plan, the height and
  // the style. It is the map hero's walk four ways, which a villager stands
  // beside, drawn finer than the first sheet (64 art pixels tall to its 48),
  // and a walker's sheet is laid out as it is.
  const CHIBI =
    "A two-head-tall chibi like the hero in IMAGE 2: the head about half the height, short body and legs.";
  const HERO_STYLE =
    "IMAGE 2 (attached) is the hero's walking sheet from the same game. Follow its drawing style, its pixel density, its dark outline and its shading, and give this character the hero's body plan and proportions. Do not copy the hero.";

  // A town NPC stands in one place facing the camera. The town's seven and
  // the field's PEDDLER came so (the head comment) and stand on their own
  // sheets now (`have`, each at its own `map` ratio, the one that stands it
  // as tall as its old grid; a mark drawn beside a frame left off); a new one
  // is asked this way.
  function npc(c) {
    const like = LIKE.walk;
    const h = c.h ?? sized(c.art * 2, like);
    // a received sheet is its own IMAGE 1 and keeps its own pixels
    const images = c.have
      ? [
          image1Sheet(
            "Draw it again in the same design, drawing style, pixel density, size and layout (4 frames in one row).",
          ),
        ]
      : [IMAGE1_GAME, HERO_STYLE, pixelsLine(fineness(c.art * 2, like))];
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (town NPC), ${c.look}.`,
      ...images,
      bodyPlan(c.have ? HERO_PLAN : CHIBI),
      `VIEW: facing the camera, slightly turned (3/4), ${c.have ? "as in IMAGE 1" : "as the hero stands in the first frame of IMAGE 2"}. Not top-down, not isometric.`,
      "",
      sheetLine("4 frames in one row across its middle"),
      sizeLine(
        h,
        c.have
          ? AS_IMAGE1
          : `${times((c.art * 2) / like.art)} the hero in IMAGE 2`,
      ),
      FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      "FRAMES, left to right, all facing the camera:",
      `idle | breathing out (shoulders a little lower) | blink (eyes closed) | talking (mouth open, free hand raised a little; no "!" or speech mark beside it).${c.held ? ` Keep the ${c.held} in every frame.` : ""}`,
    ].join("\n");
    return {
      id: c.id,
      group: "마을 NPC",
      ko: c.ko,
      en: c.en,
      ref: c.have,
      style: c.have ? undefined : like.src,
      have: c.have,
      note: c.note ?? "",
      frames: ["idle idle2 blink talk"],
      smeta: {
        canvas: CANVAS,
        grid: "4x1",
        height: `${h}px`,
        game: c.have
          ? `맵 ${onScreen(h, c.map)}`
          : `맵 ${shown(c.art * 2, like)}`,
        bg: c.bg,
      },
      sheet,
    };
  }

  // A walk on a map: a row a way, each a stand and one walk cycle of six,
  // the same step in the same column of every row so that a turn keeps the
  // stride. On each foot the six are a stride, the frame where the weight
  // comes down on the front foot (without it a walk snaps from a stride to
  // its passing step) and the passing step. The hero's walk sheet came of
  // these lines (the hero-walk card) and a villager's follows it. Its left
  // row came in profile, where the right is turned three quarters, so the
  // game mirrors the right; row 4 asks for the turn.
  const WALK_FEET =
    "FEET: in every frame of a row the planted foot (the lowest point) sits on one level line, the character centred over it; a lifted knee or heel stays above it.";
  const WALK_ROWS = [
    "ROWS, top to bottom: the same walk seen from four sides.",
    "Row 1: facing the camera, walking toward the viewer.",
    "Row 2: seen from behind, walking away from the viewer.",
    "Row 3: side view facing RIGHT, walking to the right.",
    "Row 4: side view facing LEFT, walking to the left: row 3 as in a mirror, column by column (so its left and right swap), turned to the camera as much as row 3 is, never a flat profile.",
  ];
  const walkColumns = (who) => [
    `COLUMNS, left to right, the same step in the same column of every row: ${who} standing, then ONE walk cycle of six frames that loops (column 7 leads back into column 2).`,
    "Column 1: standing still, feet together, arms at the sides.",
    "Column 2: stride: the left foot forward with its heel down, the right foot back on its toes, the legs at their widest; the right arm forward, the left arm back.",
    "Column 3: weight: the body comes down on the left foot (its knee bent, the body at its lowest) as the right foot leaves the ground.",
    "Column 4: passing: the left leg straight under the body (the body at its highest), the right knee lifted and passing it; the arms by the sides.",
    "Column 5: stride: the right foot forward with its heel down, the left foot back on its toes, the legs at their widest; the left arm forward, the right arm back.",
    "Column 6: weight: the body comes down on the right foot (its knee bent, the body at its lowest) as the left foot leaves the ground.",
    "Column 7: passing: the right leg straight under the body (the body at its highest), the left knee lifted and passing it; the arms by the sides.",
  ];
  // `sway`: what swings a frame behind the body; `kept`: what keeps its
  // shape with the head, the face and the body
  const walkMotion = (sway, kept) =>
    `MOTION: a calm, even walk: not a run (one foot is always on the ground), not a march, the body upright. In columns 2 to 7 each frame differs from the one before it in the legs and the arms, never the same legs redrawn. The head and body sink about 2 art pixels in columns 3 and 6 and rise again in columns 4 and 7. ${sway} sway a little with the step, a frame behind the body. Nothing else changes: the head, the face, the body and ${kept} keep one size and shape in every frame of a row, and the body stays over the middle of its frame (it walks in place and does not travel along the row).`;

  // A villager walks about the town as the hero does: IMAGE 2's layout, its
  // rows and its steps. The three came so (the head comment) and are drawn
  // again from their own sheets now (`have`, packed at VILLAGER_MAP, a side
  // row that came unlike the front and back left out and the other mirrored
  // for it); a new one is asked this way.
  function walker(c) {
    const like = LIKE.walk;
    const h = c.h ?? sized(c.art * 2, like);
    // a received sheet is its own IMAGE 1 and keeps its own pixels
    const images = c.have
      ? [
          image1Sheet(
            "Draw it again in the same design, drawing style, pixel density, size and layout (7 columns x 4 rows); it holds only standing and walking.",
          ),
        ]
      : [
          IMAGE1_GAME,
          `${HERO_STYLE} Lay this sheet out as IMAGE 2 is: walk this character through the same rows and the same steps.`,
          pixelsLine(fineness(c.art * 2, like)),
        ];
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (walking villager), ${c.look}.`,
      ...images,
      bodyPlan(c.have ? HERO_PLAN : CHIBI),
      ROW_VIEW,
      "",
      sheetLine("7 columns x 4 rows of frames, one direction in each row"),
      sizeLine(
        h,
        c.have
          ? AS_IMAGE1
          : `${times((c.art * 2) / like.art)} the hero in IMAGE 2`,
      ),
      WALK_FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      ...WALK_ROWS,
      "",
      ...walkColumns("the character"),
      "",
      walkMotion("The hair and any loose clothes", "the clothes"),
    ].join("\n");
    return {
      id: c.id,
      group: "마을 사람",
      ko: c.ko,
      en: c.en,
      ref: c.have,
      style: c.have ? undefined : like.src,
      have: c.have,
      note: c.note ?? "",
      frames: ["down0-6", "up0-6", "right0-6", "left0-6"],
      smeta: {
        canvas: CANVAS,
        grid: "7x4",
        height: `${h}px`,
        game: c.have
          ? `맵 ${onScreen(h, VILLAGER_MAP)}`
          : `맵 ${shown(c.art * 2, like)}`,
        bg: c.bg,
      },
      sheet,
    };
  }

  // ---- the hero
  const HERO_LOOK =
    "a young two-head-tall chibi fighter: big spiky brown hair, big blue eyes, a red scarf, a red cape lined in dark navy, blue-grey segmented armour with gold trim over a white chest plate, brown boots with gold cuffs, bare fists (no sword, no shield)";
  const HERO_PLAN =
    "A two-head-tall chibi: the head about half the height, short body and legs.";
  // its standing frames: down0 228 px, atk0 221
  const HERO_H = 225;
  const hero = {
    id: "hero-battle",
    group: "주인공",
    ko: "주인공 (전체 시트 28칸)",
    en: "HERO",
    ref: HERO_SHEET,
    have: HERO_SHEET,
    note: "받은 시트가 전투에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 옆 그림은 전투에 맞춰 오른쪽만 있습니다. 맵은 다음 카드의 네 방향 걷기 시트로 걷고, 그 시트가 안 불릴 때만 이 시트를 맵 크기로 줄여 1행의 앞·뒤 걷기(다리가 거의 안 움직임)와 2행의 달리기(옆걸음, 왼쪽은 뒤집음)로 걷습니다.",
    frames: ["down0-3 up0-2", "run0-6", "atk0-6", "hurt0-3 ko0-2"],
    smeta: {
      canvas: CANVAS,
      grid: "7x4",
      height: `${HERO_H}px`,
      game: `전투 ${onScreen(HERO_H, BATTLE)} · 맵 ${onScreen(HERO_H, MAP)}`,
      bg: "#00FF00",
    },
    sheet: [
      `Pixel-art sprite sheet of ONE game character: the HERO, ${HERO_LOOK}.`,
      image1Sheet(
        "Draw it again in the same design, drawing style, pixel density, size and layout.",
      ),
      bodyPlan(HERO_PLAN),
      ROW_VIEW,
      "",
      sheetLine("7 columns x 4 rows of frames"),
      sizeLine(HERO_H, AS_IMAGE1),
      "FEET: the feet of every frame in a row share one level line, the character centred over them. Only the flying knee kick (row 3) leaves it, and the last three frames of row 4 lie on the ground.",
      SPACING,
      background("#00FF00"),
      NO_EFFECTS,
      "",
      "FRAMES, left to right:",
      "Row 1: facing the camera, a walk toward the viewer in 4 frames (standing, left foot forward, standing, right foot forward) | seen from behind, a walk away in 3 frames (standing, left foot forward, right foot forward)",
      "Row 2, side view facing RIGHT: a running cycle in 7 frames",
      "Row 3, side view facing RIGHT, fighting with bare fists: ready stance (fists up, knees bent) | crouch (low, weight back, about to spring) | cast (one arm thrust forward, palm open) | punch (fist thrust forward, body behind it) | flying knee kick (off the ground) | stepping back (recovering) | guard (fists high)",
      "Row 4: struck (flinching back, eyes shut, mouth open) | knocked down (sitting hard on the ground) | falling back | getting up (crouched, one hand down) | lying face down | lying face down, slumped | lying still",
    ].join("\n"),
  };
  // The hero on a map, one sheet for the four ways it walks, asked on
  // the original hero.png's own grid (7x4) at its 225 px with the first walk sheet, down
  // and up in four steps, as its IMAGE 2. It came smaller, its stands 199 to
  // 202 sheet px (LIKE.walk), so it packs at 5/14 (HERO_WALK_MAP) to stand
  // 71px on a map as heroField's hero does, and took the first walk sheet's
  // place. Its left row came in profile, where the right is turned three
  // quarters with the chest's silver showing, and 2% taller, so the game
  // packs down, up and the right and mirrors the right for the left
  // (pack-sheets.py WALK); a redraw asks for the turn (WALK_ROWS).
  const heroWalk = {
    id: "hero-walk",
    group: "주인공",
    ko: "주인공 (맵 걷기 4방향)",
    en: "HERO",
    ref: HERO_WALK_SHEET,
    have: HERO_WALK_SHEET,
    note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(행마다 서 있기 1칸 + 걷기 6칸). 전체 시트보다 작게 와서(서 있는 키 약 200px) 맵 5/14 로 넣었습니다(맵 71px, 전체 시트의 맵 그림과 같은 키). 4행(왼쪽)은 옆모습으로 와서 3/4 로 돈 3행과 그림체가 달라 쓰지 않고 3행을 뒤집어 씁니다. 다시 뽑으면 같은 열의 네 방향이 같은 걸음인지, 머리·몸 크기가 칸마다 같은지, 4행이 3행처럼 돌아 있는지를 봅니다.",
    frames: ["down0-6", "up0-6", "right0-6", "left0-6"],
    smeta: {
      canvas: CANVAS,
      grid: "7x4",
      height: `${LIKE.walk.h}px`,
      game: `맵 ${onScreen(LIKE.walk.h, HERO_WALK_MAP)}`,
      bg: "#00FF00",
    },
    sheet: [
      `Pixel-art sprite sheet of ONE game character: the HERO walking on a map in its four directions, ${HERO_LOOK}.`,
      image1Sheet(
        "Draw it again in the same design, drawing style, pixel density, size and layout (7 columns x 4 rows); it holds only standing and walking.",
      ),
      `PIXELS: crisp pixel art as fine as IMAGE 1, never chunkier: the standing hero about ${LIKE.walk.fine} art pixels tall, a dark outline about one art pixel wide and as thick in every row.`,
      bodyPlan(HERO_PLAN),
      ROW_VIEW,
      "",
      sheetLine("7 columns x 4 rows of frames, one direction in each row"),
      sizeLine(LIKE.walk.h, AS_IMAGE1),
      WALK_FEET,
      SPACING,
      background("#00FF00"),
      NO_EFFECTS,
      "",
      ...WALK_ROWS,
      "",
      ...walkColumns("the hero"),
      "",
      walkMotion("The hair, the scarf's tail and the cape", "the armour"),
    ].join("\n"),
  };

  // ---- the received sheet a foe's IMAGE 2 is. An ordinary monster's is an
  // ordinary monster's, not a boss's: the monsters of a field stand together
  // in a pack, and the SLIME's and the GOBLIN's are near each other in
  // fineness (40 and 43 art pixels tall, 5.5 and 6.2 px an art pixel) and
  // keep their figures apart (78 px or more), where the bosses' sheets draw
  // up to 10 px an art pixel and stand as close as 8 to 30. A body of one
  // mass (jelly, flame) after the SLIME's, one with parts (limbs, wings, a
  // weapon) after the GOBLIN's, the richer drawing.
  const styled = (key, c) => ({ like: LIKE[key], ...c });
  const MONSTER = { group: "몬스터" };
  const VARIANT = { group: "변종" };
  // A variant whose kind's sheet is here: that sheet its IMAGE 2, the same
  // body and poses in its own colours (as the GLACIER GOLEM was asked as the
  // MOSS GOLEM's). The six variants came so and are drawn again from their
  // own sheets now; a new one is asked this way.
  const recoloured = (key, thing, c) => ({
    ...VARIANT,
    like: LIKE[key],
    twin: { thing, how: "in the colours IMAGE 1 shows" },
    note: `그림 2 로 받은 ${LIKE[key].name} 시트를 첨부해 같은 몸·자세를 색만 바꿔 그리게 합니다.`,
    ...c,
  });

  const cards = [
    hero,
    heroWalk,
    foe({
      id: "king",
      group: "보스·거인",
      ko: "킹 슬라임 (동굴 보스)",
      en: "KING SLIME",
      boss: true,
      have: `${SHEETS}king-slime.png`,
      h: 280,
      bg: "#00FF00",
      move: "hopping",
      look: "a huge royal-blue slime king: a glossy jelly dome with a wobbly drooping rim, two big black oval eyes, a white shine on top, a small gold crown set with a blue gem",
      plan: "A jelly blob only: no arms, no legs, no body, no neck, no clothes, no cape; the crown sits right on the jelly.",
      charge: "squashed flat and wide, gathering power",
      attack: "body slam: stretched forward and low, lunging to the LEFT",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    foe({
      id: "troll",
      group: "보스·거인",
      ko: "트롤 킹 (마을 거인)",
      en: "TROLL KING",
      boss: true,
      have: `${SHEETS}troll-king.png`,
      h: 360,
      battle: TROLL_BATTLE,
      bg: "#0000FF",
      look: "a hulking green troll king: olive-green skin with darker mossy patches, a small gold crown, red eyes under heavy brows, tusks, long arms, a ragged brown loincloth, a big wooden club in one hand",
      plan: "A hunched giant on two legs with long arms reaching to the knees. The weapon is a wooden club, not a hammer.",
      charge: "club raised high behind the head with both hands",
      attack: "club smashed down in front of him",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 거인은 이 하나뿐입니다.",
    }),
    foe({
      id: "mossGolem",
      group: "보스·거인",
      ko: "모스 골렘 (숲 보스)",
      en: "MOSS GOLEM",
      boss: true,
      have: `${SHEETS}moss-golem.png`,
      h: 330,
      bg: "#0000FF",
      look: "a stone golem built of rounded beige-grey boulders, green moss growing over the head, shoulders and arms, dark deep-set eyes, huge fists, short thick legs, hunched forward",
      plan: "Made only of stacked boulders: no skin, no clothes, no weapon.",
      charge: "fist drawn far back, body twisted",
      attack: "a straight punch, stone fist thrust forward to the LEFT",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    // Asked as the MOSS GOLEM's twin in ice (that sheet its IMAGE 2), so
    // drawn again from its own sheet as the MOSS GOLEM is
    foe({
      id: "iceGolem",
      group: "보스·거인",
      ko: "글레이셔 골렘 (설원 보스)",
      en: "GLACIER GOLEM",
      boss: true,
      have: `${SHEETS}glacier-golem.png`,
      h: 330,
      bg: "#FF00FF",
      look: "the MOSS GOLEM's twin in ice: a golem of rounded pale-blue ice boulders, glowing cyan crystal growing over the head, shoulders and arms where the moss golem has moss, dark deep-set eyes, huge fists, short thick legs, hunched forward",
      plan: "Made only of stacked ice boulders and crystal: no skin, no clothes, no weapon.",
      charge: "fist drawn far back, body twisted",
      attack: "a straight punch, ice fist thrust forward to the LEFT",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 숨결은 눈 아래 가면에서 나오게 맞췄으니 다시 받으면 그 자리를 다시 잽니다.",
    }),
    foe({
      id: "flameDrake",
      group: "보스·거인",
      ko: "플레임 드레이크 (화산 보스)",
      en: "FLAME DRAKE",
      boss: true,
      have: `${SHEETS}flame-drake.png`,
      h: 310,
      bg: "#00FF00",
      look: "a fiery red-orange dragon on four legs: bat-like wings, swept-back horns, a spiky crest, a long tail with a spiked tip, a pale yellow-orange belly, a toothy snout",
      plan: "A four-legged dragon with wings: no human body, no rider, no armour.",
      charge: "head pulled back, chest puffed, wings raised",
      attack: "breath pose: head thrust forward, jaws wide open; draw NO fire",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    foe({
      ...MONSTER,
      id: "slime",
      ko: "슬라임 (동굴)",
      en: "SLIME",
      have: LIKE.slime.src,
      h: LIKE.slime.h,
      battle: SLIME_BATTLE,
      map: SLIME_BATTLE / 2,
      bg: "#FF00FF",
      move: "hopping",
      look: "a green jelly slime shaped like a drop with a pointed tip, a glossy white shine, two big black oval eyes, a darker green base",
      plan: "A jelly blob only: no arms, no legs, no body, no clothes.",
      charge: "squashed flat, about to spring",
      attack: "leaping to the LEFT, body stretched long",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    foe({
      ...MONSTER,
      id: "goblin",
      ko: "고블린 (동굴)",
      en: "GOBLIN",
      have: LIKE.goblin.src,
      h: LIKE.goblin.h,
      battle: GOBLIN_BATTLE,
      map: GOBLIN_BATTLE / 2,
      bg: "#0000FF",
      look: "a small green goblin: big pointed ears, red eyes under angry brows, a smirk, a brown leather tunic and belt, bare feet, a wooden club in one hand",
      plan: "A small hunched humanoid, shorter than a child.",
      charge: "club raised behind the head",
      attack: "club swung down in front",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    // A flier's frames are packed about their whole spans, each on its own
    // lowest row (pack-sheets.py `flat`): a wing's tip is no foot.
    foe({
      ...MONSTER,
      id: "bat",
      ko: "박쥐 (동굴)",
      en: "BAT",
      have: `${SHEETS}bat.png`,
      h: 220,
      battle: BAT_BATTLE,
      map: BAT_BATTLE / 2,
      bg: "#00FF00",
      move: "flying",
      look: "a purple bat: wide spread wings, a round furry body, pointed ears, yellow eyes, two small fangs",
      plan: "A bat: a round body between two wings, tiny feet, no arms, no human body. It hovers: its body at the same height in every frame.",
      charge: "wings raised high, body pulled back",
      attack: "diving forward, fangs bared",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 옛 그림보다 몸통이 통통하게 와서(머리·몸이 날개폭의 2/5) 게임 안 크기는 키가 아니라 날개폭과 맵 그림 크기로 맞췄습니다(전투 1/3).",
    }),
    // Its leap (attack) came drawn 25 sheet px off the row's feet line, and
    // the packer keeps it there (its top row on one ground line, `ground`).
    foe({
      ...MONSTER,
      id: "wolf",
      ko: "늑대 (마을 들판)",
      en: "WOLF",
      have: `${SHEETS}wolf.png`,
      h: 280,
      battle: WOLF_BATTLE,
      map: WOLF_BATTLE / 2,
      bg: "#00FF00",
      look: "a grey wolf with a purple-blue tint, side on: shaggy fur, a pale muzzle and chest, a black nose, a narrowed yellow eye, bared fangs, a bushy tail",
      plan: "A wolf on four legs: no human body, no clothes.",
      charge: "crouched low, hackles up",
      attack: "leaping forward, jaws open",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 길고 낮던 옛 그림과 몸 비율이 달라 게임 안 크기는 키가 아니라 면적으로 맞췄습니다(전투 5/13, 고블린과 같은 배율). 도약(attack)은 땅에서 뜬 채로 와서 전투에서도 그만큼 떠서 덮칩니다.",
    }),
    // Its frames are packed about their whole spans, a row's on one line
    // (pack-sheets.py `flat` and `ground`): it stands on nothing.
    foe({
      ...MONSTER,
      id: "wasp",
      ko: "말벌 (숲)",
      en: "WASP",
      have: `${SHEETS}wasp.png`,
      h: 290,
      battle: WASP_BATTLE,
      map: WASP_BATTLE / 2,
      bg: "#00FF00",
      move: "flying",
      look: "a chubby wasp: yellow and black striped body, big black visor eyes with a shine, short antennae, a stinger, pale blue veined wings drawn fully opaque",
      plan: "An insect: head, thorax and striped abdomen, six thin legs, two wings; no human body. It hovers: its body at the same height in every frame.",
      charge: "abdomen curled under, stinger pulled back",
      attack: "stinger thrust forward",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 나는 몬스터는 커지는 만큼 위로만 자라 무리의 머리 위 판에 닿으므로 다른 몬스터보다 작게 넣었습니다(전투 10/29, 옛 그림의 1.04배).",
    }),
    // Its frames are packed about their whole spans (pack-sheets.py `flat`):
    // its raised front legs leave the back ones alone on the ground.
    foe({
      ...MONSTER,
      id: "spider",
      ko: "거미 (숲)",
      en: "SPIDER",
      have: `${SHEETS}spider.png`,
      h: 230,
      battle: SPIDER_BATTLE,
      map: SPIDER_BATTLE / 2,
      bg: "#00FF00",
      move: "crawling",
      look: "a purple spider: a round bulbous abdomen with a lighter hourglass mark, glossy red eyes (two big ones, small ones beside), curled fangs, eight long jointed legs",
      plan: "A spider: a round body and eight legs; no human body.",
      charge: "front legs raised high",
      attack: "pouncing forward, fangs open",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 다리를 등 위로 세웠던 옛 그림과 달리 다리를 벌리고 낮게 와서 게임 안 크기는 키가 아니라 그려진 면적으로 맞추되, 다섯 마리 무리에서 다리가 너무 겹치지 않게 다른 몬스터보다 조금 작게 넣었습니다(전투 5/12).",
    }),
    foe({
      ...MONSTER,
      id: "orc",
      ko: "오크 (숲)",
      en: "ORC",
      have: `${SHEETS}orc.png`,
      h: 330,
      battle: ORC_BATTLE,
      map: ORC_BATTLE / 2,
      bg: "#0000FF",
      look: "a stocky green orc: a black topknot, heavy brows, red eyes, two tusks, a bone-studded leather bandolier across the chest, a brown loincloth, a wooden club",
      plan: "A stocky humanoid, broad and short-legged.",
      charge: "club raised over the head with both hands",
      attack: "club smashed down in front",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 옛 그림 키의 1.19배로 넣었습니다(전투 4/11). 곤봉은 고블린처럼 돌진하는 동안 치켜들고 닿는 순간 내리칩니다.",
    }),
    // Its frames are packed about their whole spans, a row's on one line
    // (pack-sheets.py `flat` and `ground`), its embers with them.
    foe({
      ...MONSTER,
      id: "wisp",
      ko: "나이트 위스프 (밤 희귀종)",
      en: "NIGHT WISP",
      have: `${SHEETS}wisp.png`,
      h: 320,
      battle: WISP_BATTLE,
      map: WISP_BATTLE / 2,
      bg: "#00FF00",
      move: "floating",
      look: "a floating blue flame spirit: flickering blue fire with a white-hot core, a simple cute face (two eyes and a small smile) in the core, flame tips rising",
      plan: "A floating flame only: no arms, no legs, no body. It hovers: its bottom at the same height in every frame.",
      charge: "flame shrunk small and bright",
      attack: "flame stretched forward in a tongue to the LEFT",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 무리에 나오지 않는 나는 몬스터라 머리 위 판에 묶이지 않아 옛 그림 키의 1.22배로 넣었습니다(전투 1/3, 박쥐와 같은 배율).",
    }),
    // Its frames are packed about their whole spans, a row's on one line
    // (pack-sheets.py `flat` and `ground`), as the WASP's.
    foe({
      ...MONSTER,
      id: "frostMoth",
      ko: "서리 나방 (설원)",
      en: "FROST MOTH",
      have: LIKE.moth.src,
      h: LIKE.moth.h,
      battle: FROST_MOTH_BATTLE,
      map: FROST_MOTH_BATTLE / 2,
      bg: "#00FF00",
      move: "flying",
      look: "an icy moth: pale blue frosted wings with dark-blue eyespots, a grey segmented body, red eyes, feathery antennae",
      plan: "A moth: a small segmented body between four broad wings; no human body. It hovers: its body at the same height in every frame.",
      charge: "wings swept back",
      attack: "wings beating forward, body thrust ahead",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 말벌처럼 무리의 머리 위 판에 닿지 않게 다른 몬스터보다 작게 넣었습니다(전투 10/29, 옛 그림의 1.02배).",
    }),
    foe({
      ...MONSTER,
      id: "yeti",
      ko: "예티 (설원)",
      en: "YETI",
      have: `${SHEETS}yeti.png`,
      h: 280,
      battle: YETI_BATTLE,
      map: YETI_BATTLE / 2,
      bg: "#00FF00",
      look: "a round white furry yeti: layered shaggy white fur, a light blue face under shaggy bangs, round eyes, a grumpy mouth, short arms, stubby legs",
      plan: "A round ball of fur with short arms and stubby legs; no clothes.",
      charge: "both arms raised high",
      attack: "both arms slammed down forward",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 옛 그림 키의 1.18배로 넣었습니다(전투 10/23). 두 주먹을 든 charge 는 일격 돌진과 MAUL 예고(CHG)에 쓰고, 주먹은 닿는 순간 뻗습니다.",
    }),
    // Its swoop is packed about its whole span (pack-sheets.py `flat`): drawn
    // low with its feet trailing, it went 43px ahead on them.
    foe({
      ...MONSTER,
      id: "fireImp",
      ko: "파이어 임프 (화산)",
      en: "FIRE IMP",
      have: LIKE.imp.src,
      h: LIKE.imp.h,
      battle: FIRE_IMP_BATTLE,
      map: FIRE_IMP_BATTLE / 2,
      bg: "#00FF00",
      look: "a small chubby red imp: curled ivory horns, red bat wings, a pointed tail, yellow eyes, a mischievous grin",
      plan: "A tiny chubby imp with small arms and legs, wings and a tail; no clothes.",
      charge: "arms raised, wings spread",
      attack: "swooping forward, claws out",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 날개를 접었던 옛 그림과 달리 날개를 펼쳐 와서 게임 안 크기는 키가 아니라 그려진 면적으로 맞췄습니다(전투 4/9, 늑대와 같은 방식).",
    }),
    foe({
      ...MONSTER,
      id: "salamander",
      ko: "샐러맨더 (화산)",
      en: "SALAMANDER",
      have: `${SHEETS}salamander.png`,
      h: 230,
      battle: SALAMANDER_BATTLE,
      map: SALAMANDER_BATTLE / 2,
      bg: "#00FF00",
      look: "a fire salamander: a red-orange lizard with a jagged flame-shaped crest down its back, an orange belly, small clawed legs, a curled tail, a toothy mouth",
      plan: "A lizard on four short legs: no wings, no human body.",
      charge: "reared back, mouth shut",
      attack: "lunging forward, jaws wide; draw NO fire",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 키와 길이가 같던 옛 그림과 달리 길고 낮게 와서 게임 안 크기는 그려진 면적으로 맞추되, 다섯 마리 무리에서 꼬리가 너무 겹치지 않게 거미처럼 조금 작게 넣었습니다(전투 5/12). FLAME SPIT 은 idle 의 주둥이 끝에서 나가게 맞췄으니 다시 받으면 그 자리를 다시 잽니다.",
    }),
    // Asked as the SLIME's twin in gold (that sheet its IMAGE 2), so drawn
    // again from its own sheet as the SLIME is
    foe({
      ...VARIANT,
      id: "goldSlime",
      ko: "골든 슬라임 (동굴 희귀종)",
      en: "GOLDEN SLIME",
      have: `${SHEETS}golden-slime.png`,
      h: 230,
      battle: SLIME_BATTLE,
      map: SLIME_BATTLE / 2,
      bg: "#0000FF",
      move: "hopping",
      look: "the cave's rare golden slime: a jelly slime shaped like a drop with a pointed tip, in shining gold with deep amber shading and a cream-white shine, two big dark oval eyes",
      plan: "The SLIME in gold: the same jelly blob and poses, only its colours differ. A jelly blob only: no arms, no legs, no body, no clothes.",
      charge: "squashed flat, about to spring",
      attack: "leaping to the LEFT, body stretched long",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 슬라임 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 10/21). side 는 뛰어오른 채 아래에 착지 표시를 그려 와서, 맵에서는 표시를 떼고 땅에 세웁니다.",
    }),
    // Asked as the SLIME's twin in lava (that sheet its IMAGE 2), so drawn
    // again from its own sheet as the GOLDEN SLIME is; its hopping side came
    // over two landing ticks, packed without them (pack-sheets.py `bare`)
    foe({
      ...VARIANT,
      id: "magmaSlime",
      ko: "마그마 슬라임 (화산)",
      en: "MAGMA SLIME",
      have: `${SHEETS}magma-slime.png`,
      h: 220,
      battle: SLIME_BATTLE,
      map: SLIME_BATTLE / 2,
      bg: "#0000FF",
      move: "hopping",
      look: "the volcano's slime: a jelly slime shaped like a drop with a pointed tip, in molten orange with dark red-brown shading and a pale yellow shine, two big dark oval eyes",
      plan: "The SLIME in molten colours: the same jelly blob and poses, only its colours differ. A jelly blob only: no arms, no legs, no body, no clothes.",
      charge: "squashed flat, about to spring",
      attack: "leaping to the LEFT, body stretched long",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 슬라임 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 10/21). 골든 슬라임처럼 side 는 뛰어오른 채 아래에 착지 표시를 그려 와서, 맵에서는 표시를 떼고 땅에 세웁니다.",
    }),
    // Asked as the GOBLIN's twin (that sheet its IMAGE 2), so drawn again
    // from its own sheet as the GOBLIN is, set on its feet as the GOBLIN's
    foe({
      ...VARIANT,
      id: "cursedGoblin",
      ko: "저주받은 고블린 (동굴 희귀종)",
      en: "CURSED GOBLIN",
      have: `${SHEETS}cursed-goblin.png`,
      h: 260,
      battle: GOBLIN_BATTLE,
      map: GOBLIN_BATTLE / 2,
      bg: "#00FF00",
      look: "the cave's rare cursed goblin: a small violet-skinned goblin with big pointed ears, glowing gold eyes under angry brows, a smirk, a dark purple-grey leather tunic and belt, bare feet, an ashen grey-violet club in one hand",
      plan: "The GOBLIN in cursed colours: the same small hunched humanoid, shorter than a child, and the same poses; only its colours differ.",
      charge: "club raised behind the head",
      attack: "club swung down in front",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 고블린 시트와 같은 크기로 와서(눈 높이가 같고 팔다리·곤봉은 더 가늘게) 같은 배율로 넣었습니다(전투 5/13). 곤봉은 고블린처럼 돌진하는 동안 치켜들고 닿는 순간 휘두릅니다.",
    }),
    // Asked as the WASP's twin in steel (that sheet its IMAGE 2), so drawn
    // again from its own sheet, its frames packed as the WASP's (pack-sheets.py
    // `flat` and `ground`)
    foe({
      ...VARIANT,
      id: "silverWasp",
      ko: "실버 말벌 (숲 희귀종)",
      en: "SILVER WASP",
      have: `${SHEETS}silver-wasp.png`,
      h: 310,
      battle: WASP_BATTLE,
      map: WASP_BATTLE / 2,
      bg: "#00FF00",
      move: "flying",
      look: "the forest's rare silver wasp: a chubby wasp in polished steel silver with near-black bands, big black visor eyes with a shine, short antennae, a stinger, pale blue glassy wings drawn fully opaque",
      plan: "The WASP in silver: the same insect (head, thorax and striped abdomen, six thin legs, two wings) and poses, only its colours differ; no human body. It hovers: its body at the same height in every frame.",
      charge: "abdomen curled under, stinger pulled back",
      attack: "stinger thrust forward",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 말벌 시트와 같은 크기로 와서(날개만 조금 높게) 같은 배율로 넣었습니다(전투 10/29). 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만 맵에서 말벌과 같은 크기가 되게 두었습니다.",
    }),
    // Asked as the FROST MOTH's twin (that sheet its IMAGE 2), so drawn again
    // from its own sheet, its frames packed as the FROST MOTH's
    // (pack-sheets.py `flat` and `ground`)
    foe({
      ...VARIANT,
      id: "auroraMoth",
      ko: "오로라 나방 (설원 희귀종)",
      en: "AURORA MOTH",
      have: `${SHEETS}aurora-moth.png`,
      h: 290,
      battle: FROST_MOTH_BATTLE,
      map: FROST_MOTH_BATTLE / 2,
      bg: "#00FF00",
      move: "flying",
      look: "the snow field's rare aurora moth: broad wings in northern-lights colours (deep violet at the edges through mint green to a pale pink), a lilac segmented body, gold eyes, feathery antennae, a deep violet outline",
      plan: "The FROST MOTH in aurora colours: the same moth (a small segmented body between four broad wings) and poses, only its colours differ; no human body. It hovers: its body at the same height in every frame.",
      charge: "wings swept back",
      attack: "wings beating forward, body thrust ahead",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 서리 나방 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 10/29). 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만 맵에서 서리 나방과 같은 크기가 되게 두었습니다.",
    }),
    // Asked as the FIRE IMP's twin in gold (that sheet its IMAGE 2), so drawn
    // again from its own sheet, its swoop packed about its whole span as the
    // FIRE IMP's (pack-sheets.py `flat`)
    foe({
      ...VARIANT,
      id: "gildedImp",
      ko: "길디드 임프 (화산 희귀종)",
      en: "GILDED IMP",
      have: `${SHEETS}gilded-imp.png`,
      h: 280,
      battle: FIRE_IMP_BATTLE,
      map: FIRE_IMP_BATTLE / 2,
      bg: "#0000FF",
      look: "the volcano's rare gilded imp: a small chubby imp cast in gold, amber shading and amber bat wings, curled ivory horns, a pointed tail, a mischievous grin, pale aquamarine glints",
      plan: "The FIRE IMP in gold: the same tiny chubby imp with small arms and legs, wings and a tail, and the same poses; only its colours differ; no clothes.",
      charge: "arms raised, wings spread",
      attack: "swooping forward, claws out",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 파이어 임프 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 4/9). 땅에 붙어 그려진 덮치기(attack)는 파이어 임프처럼 발이 아니라 그림 전체의 가운데에 맞춥니다.",
    }),
    // Asked on green, it came on green; its breath out changes its eyes, not
    // its shoulders (pack-sheets.py elderNpc)
    npc({
      id: "elder",
      ko: "장로",
      en: "ELDER",
      art: 29,
      have: `${SHEETS}npc-elder.png`,
      h: 379,
      map: 2 / 13,
      bg: "#00FF00",
      held: "staff",
      look: "the village elder, an old man: white hair, bushy brows, a long white beard, a purple robe over a lavender front with bronze trim, a wooden staff with a curled head held in his right hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 200px)의 두 배쯤인 서 있는 키 약 379px 로 와서 옛 그림 키가 되는 맵 2/13 으로 넣었습니다(맵 58px). 숨 내쉬기는 어깨가 아니라 눈가만 조금 바뀌어 왔습니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Its talk came with a yellow "!" by the raised hand, which the packer
    // leaves off (pack-sheets.py shopNpc `bare`)
    npc({
      id: "shop",
      ko: "상점 주인",
      en: "SHOP",
      art: 28,
      have: `${SHEETS}npc-shop.png`,
      h: 425,
      map: 2 / 15,
      bg: "#00FF00",
      look: "the shop girl: long wavy brown hair with a lavender hairband, a blue dress with puffed sleeves, a white apron, brown shoes",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 190px)의 두 배쯤인 서 있는 키 약 425px 로 와서 옛 그림 키가 되는 맵 2/15 로 넣었습니다(맵 57px). 말하기 칸이 든 손 곁에 노란 '!' 를 그려 와서 게임에는 패커가 떼고 넣습니다(bare). 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Its talk came with a yellow "!" (left off, `bare`) and green smudges
    // inside the figure (erased, `key_hue`: pack-sheets.py guardNpc)
    npc({
      id: "guard",
      ko: "경비병",
      en: "GUARD",
      art: 30,
      have: `${SHEETS}npc-guard.png`,
      h: 458,
      map: 8 / 61,
      bg: "#00FF00",
      held: "spear",
      look: "the town guard, a knight: a crested steel-blue helmet open at the face, steel-blue plate armour with gold rivets and a gold belt, a short spear held in his right hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 210px)의 두 배쯤인 서 있는 키 약 458px 로 와서 옛 그림 키가 되는 맵 8/61 로 넣었습니다(맵 60px). 말하기 칸의 노란 '!' 는 패커가 떼고(bare), 말하기 칸 투구 곁과 다리 사이·창 곁에 남은 초록 얼룩은 패커 key_hue 가 지웁니다. 창 밑동이 발 곁에 서 있어 발로 세웁니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on magenta, it came on magenta; set on its head, as the bow's tip
    // and the cloak's hem reach its feet's row (pack-sheets.py hunterNpc)
    npc({
      id: "hunter",
      ko: "사냥꾼",
      en: "HUNTER",
      art: 29,
      have: `${SHEETS}npc-hunter.png`,
      h: 379,
      map: 2 / 13,
      bg: "#FF00FF",
      held: "bow",
      look: "the hunter, an elf archer: blond hair, pointed ears, a green hood and cloak, a leather tunic, a bow held in his left hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 200px)의 두 배쯤인 서 있는 키 약 379px 로 와서 옛 그림 키가 되는 맵 2/13 으로 넣었습니다(맵 58px). 활이 몸 왼쪽으로 뻗어 발이 아니라 머리로 세웁니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on green, it came on magenta, and the key took part of its violet
    // eyes (taken back, `refill`: pack-sheets.py gamblerNpc)
    npc({
      id: "gambler",
      ko: "도박꾼",
      en: "GAMBLER",
      art: 30,
      have: `${SHEETS}npc-gambler.png`,
      h: 457,
      map: 8 / 61,
      bg: "#FF00FF",
      held: "potion bottle",
      look: "the gambler, a young witch: a tall purple pointed hat with a pink band, wavy light-brown hair, a purple coat with gold trim, a small potion bottle in her left hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 210px)의 두 배쯤인 서 있는 키 약 457px 로 와서 옛 그림 키가 되는 맵 8/61 로 넣었습니다(맵 60px). 초록 배경을 요청했는데 자홍으로 와서, 자홍에 가까운 보라 눈이 키에 반쯤 지워졌고 패커 refill 이 되돌립니다. 다시 뽑을 때 초록으로 오면 refill 이 필요 없습니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on green, it came on magenta; the arc by its talk's hand is the
    // sheet's own line and stays (pack-sheets.py arenaNpc)
    npc({
      id: "arena",
      ko: "투기장 주인",
      en: "ARENA",
      art: 29,
      have: `${SHEETS}npc-arena.png`,
      h: 413,
      map: 8 / 57,
      bg: "#FF00FF",
      look: "the arena master, a young noble: fluffy blond hair, a blue cape with gold trim and a gold clasp, a blue tunic, dark trousers, brown boots",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 200px)의 두 배쯤인 서 있는 키 약 413px 로 와서 옛 그림 키가 되는 맵 8/57 로 넣었습니다(맵 58px). 초록 배경을 요청했는데 자홍으로 왔습니다. 말하기 칸 손 곁의 작은 호는 시트가 그린 동작 선이라 그대로 둡니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on green, it came on magenta; its breath out and blink crouched,
    // so it blinks on the breath out alone (npcSheets.ts BLINK_ON)
    npc({
      id: "blacksmith",
      ko: "대장장이",
      en: "BLACKSMITH",
      art: 28,
      have: `${SHEETS}npc-blacksmith.png`,
      h: 408,
      map: 4 / 29,
      bg: "#FF00FF",
      held: "hammer",
      look: "the blacksmith: a tan cloth cap, a full red-brown beard, grey sleeves over bare forearms, a leather apron to the knees, a hammer in his right hand, a work glove on the left",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 190px)의 두 배쯤인 서 있는 키 약 408px 로 와서 옛 그림 키가 되는 맵 4/29 로 넣었습니다(맵 56px). 초록 배경을 요청했는데 자홍으로 왔습니다. 숨 내쉬기·눈 감기 칸이 웅크린 자세로 와서(얼굴이 서 있기보다 1.4px 아래) 게임은 숨을 내쉬는 동안에만 깜빡입니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on magenta, it came on magenta, the key took part of its potion
    // (taken back, `refill`: pack-sheets.py peddlerNpc), and it came the old
    // grid's mirror image (ui/Peddler.ts turns the two the opposite ways)
    npc({
      id: "peddler",
      ko: "떠돌이 상인",
      en: "PEDDLER",
      art: 28,
      have: `${SHEETS}npc-peddler.png`,
      h: 373,
      map: 8 / 53,
      bg: "#FF00FF",
      held: "pack and the potion bottle",
      look: "the travelling peddler, a boy: a red bandana knotted at the side, brown hair, a brown tunic, a big pack on his back, a small potion bottle in his left hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 190px)의 두 배쯤인 서 있는 키 약 373px 로 와서 옛 그림 키가 되는 맵 8/53 으로 넣었습니다(맵 56px). 물약이 자홍과 같은 색조라 키에 일부 지워졌고 패커 refill 이 되돌립니다. 옛 그림과 좌우 반대로(물약이 왼쪽, 짐이 오른쪽) 와서 게임은 영웅 쪽으로 돌 때 옛 그림과 반대로 뒤집습니다. 숨 내쉬기 칸에서 머리가 반 px 가라앉고 눈 감기 칸이 그 자세로 와서 숨을 내쉬는 동안에만 깜빡입니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Its right row came squat (193 sheet px where the others stand 196 to
    // 205), so the game packs the left and mirrors it for the right
    walker({
      id: "farmer",
      ko: "농부 소년",
      en: "FARMER",
      art: 29,
      have: `${SHEETS}farmer-walk.png`,
      h: 204,
      bg: "#FF00FF",
      look: "the village farm boy: shaggy brown hair, a green tunic laced orange at the neck, olive trousers, brown boots",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(행마다 서 있기 1칸 + 걷기 6칸). 주인공 걷기 시트만 하게 와서(서 있는 키 약 204px) 주인공 배율(5/14)이면 주인공만큼 커지므로 옛 그림 키가 되는 맵 2/7 로 넣었습니다(맵 58px, 주인공의 0.82배). 3행(오른쪽)만 땅딸막하게 와서(193px, 나머지 196~205px) 옆으로 돌 때마다 키가 줄어 쓰지 않고 4행(왼쪽)을 뒤집어 씁니다. 다시 뽑으면 같은 열의 네 방향이 같은 걸음인지, 머리·몸 크기가 칸마다·행마다 같은지를 봅니다.",
    }),
    // Its left row came 4.5% taller than the right, so the game packs the
    // right and mirrors it for the left
    walker({
      id: "fisher",
      ko: "어부 요리사",
      en: "FISHER",
      art: 28,
      have: `${SHEETS}fisher-walk.png`,
      h: 196,
      bg: "#00FF00",
      look: "a fisherman cook: a yellow sou'wester hat with its back brim over the neck, short dark hair, a white moustache, a white jacket, a red neckerchief, navy trousers",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(행마다 서 있기 1칸 + 걷기 6칸). 주인공 걷기 시트만 하게 와서(서 있는 키 약 196px) 옛 그림 키가 되는 맵 2/7 로 넣었습니다(맵 56px, 주인공의 0.79배). 4행(왼쪽)은 3행처럼 돌아 있지만 4.5% 크게 와서 옆으로 돌 때 키가 튀므로 쓰지 않고 3행을 뒤집어 씁니다. 다시 뽑으면 같은 열의 네 방향이 같은 걸음인지, 머리·몸 크기가 칸마다·행마다 같은지를 봅니다.",
    }),
    // Its left row came 2% taller than the right, so the game packs the right
    // and mirrors it for the left; the right is set on its body's box, as its
    // swinging hem carried the head on the feet
    walker({
      id: "traveler",
      ko: "순례자 수녀",
      en: "TRAVELER",
      art: 29,
      have: `${SHEETS}traveler-walk.png`,
      h: 204,
      bg: "#00FF00",
      look: "a travelling nun: a charcoal veil edged in white over light-brown hair, a white wimple and front with a gold cross, a charcoal habit down to the ankles",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(행마다 서 있기 1칸 + 걷기 6칸). 주인공 걷기 시트만 하게 와서(서 있는 키 약 204px) 옛 그림 키가 되는 맵 2/7 로 넣었습니다(맵 58px, 주인공의 0.82배). 4행(왼쪽)은 2% 크게 와서 쓰지 않고 3행을 뒤집어 씁니다. 수도복 자락이 걸음마다 흔들려 옆걸음은 발이 아니라 몸 전체의 가운데에 맞춥니다. 다시 뽑으면 같은 열의 네 방향이 같은 걸음인지, 머리·몸 크기가 칸마다·행마다 같은지를 봅니다.",
    }),
  ];
  return cards.map((c, i) => ({ ...c, n: i + 1 }));
})();
