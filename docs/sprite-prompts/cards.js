// Cards of the Sprite Prompt Pack (index.html reads this).
//
// A card asks an image generator for ONE character's sprite sheet in the
// form scripts/pack-sheets.py reads (AGENTS.md "스프라이트 시트"): a flat
// background (the sheet's top-left 16x16 px is taken for it) or a transparent
// one; every frame a figure of its own, clear of the others (the packer cuts
// the frames out by their outlines, the largest first); one scale for every
// frame and the feet of a row on one line; the frames in the packer's order
// (`frames`). Nothing is drawn on a grid or cut to a palette: the packer keeps
// the picture and resizes it once, a sheet px to 5/8 of a screen px in battle
// (the TROLL KING's 20/37) and 5/16 on a map, so a figure's height on the
// sheet is its size in the game.
//
// The heights: the five received sheets drew a character about 4 sheet px
// tall to an art px of its old battle grid (the hero 221/58, KING SLIME
// 280/76, MOSS GOLEM 327/85, TROLL KING 357/84, FLAME DRAKE 309/72), so a
// card asks for its old height (the figure in ref/<id>.png, art/*) times 4:
// the old sizes beside each other, a little larger, as those five came in.
// Their pixels are not one size (PIXELS below): a card asks for the hero's.
//
// A card: `sheet`, the prompt for a sheet image generator, its settings in
// `smeta`; `tool`, the short description for an 8-direction character tool,
// its settings in `tmeta`; `ref`, the picture attached first (ref/<id>.png
// unless given); `style`, a received sheet attached second for the drawing
// style and the pixel density; `have`, the received sheet already in the game;
// `frames`, the frames' names in the packer's order, a row a string.
window.SPRITE_CARDS = (() => {
  const SHEETS = "../../art-src/sheets/";
  const HERO_SHEET = `${SHEETS}hero.png`;
  // screen px a sheet px (scripts/pack-sheets.py: NUM/DEN, heroField's scale)
  const BATTLE = 5 / 8;
  // the TROLL KING's battle frames (pack-sheets.py TROLL_BATTLE): at 5/8 its
  // raised club went under the foe's window
  const TROLL_BATTLE = 20 / 37;
  const MAP = 5 / 16;
  const CANVAS = "1536x1024";
  // an old height in art px of the battle grid (a map grid's px are two of
  // them) to the sheet's, to the nearest 10
  const tall = (artPx) => Math.round((artPx * 4) / 10) * 10;
  const onScreen = (h, k) => `${Math.round(h * k)}px`;
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  const HUMAN = "사람형";
  const CREATURE =
    "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것";
  const BIGGEST = "도구가 주는 가장 큰 크기";
  const SIDE_VIEW = "side (없으면 가장 낮은 각도)";

  const IMAGE1_GAME =
    "IMAGE 1 (attached) is this character as the game draws it now: a small low-resolution picture with its main colours as swatches under it. Keep its design (silhouette, body plan, face, props and colour identity) and draw it anew at a much higher resolution, with more detail and shading. The swatches name its colours; they are no limit.";
  const image1Sheet = (what) =>
    `IMAGE 1 (attached) is this character's sprite sheet in the game. ${what}`;
  const image2 = (what) =>
    `IMAGE 2 (attached) is ${what} from the same game. Follow its layout, its drawing style, its dark outline and its shading. Do not copy its character (its body, face, crown, weapon or colours).`;
  // The hero's sheet draws an art pixel in 4 to 5 sheet px, the FLAME DRAKE's
  // in 7 to 8, the other bosses' in about 10: a figure of a monster's height
  // at 10 would be a few dozen pixels tall, so every new sheet takes the
  // hero's (who stands beside it in every fight) whatever its IMAGE 2.
  const PIXELS =
    "PIXELS: crisp pixel art drawn fine, an art pixel about 4 to 5 px of the sheet as in this game's hero sheet (never chunkier), a dark outline about one art pixel wide.";
  const bodyPlan = (p) =>
    `BODY PLAN: ${p} Add no limbs, clothes, weapons or parts the design does not have.`;
  const VIEW =
    "VIEW: side view, slightly turned (3/4). Not top-down, not isometric.";
  const ROW_VIEW =
    "VIEW: slightly turned (3/4), the way each row below says. Not top-down, not isometric.";
  const sheetLine = (layout) =>
    `SHEET: a ${CANVAS} canvas (or larger in the same proportions), ${layout}, in reading order. No grid lines, borders, labels or numbers.`;
  const sizeLine = (h, like = "") =>
    `SIZE: one scale for every frame, never zoomed in or out. Standing, the character is about ${h} px tall on a ${CANVAS} canvas${like} (top to lowest point; scale it up with a larger canvas). A pose may reach higher or lower (a raised arm, a crouch) while the body keeps its size.`;
  const FEET =
    "FEET: the lowest point of every frame in a row (the feet; for a body that hovers, its bottom) sits on one level line, the character centred over it.";
  const SPACING =
    "SPACING: each frame is one figure on its own: no two figures touch or overlap (tails, wings, capes and weapons included), with a clear gap of 40 px or more between them and from the canvas edge. A small mark that belongs to a frame (a sweat drop over a hurt head) sits right next to its own figure.";
  const background = (bg) =>
    `BACKGROUND: one flat colour ${bg} everywhere outside the figures, the top-left corner included: no gradient, texture, floor, shadow, frame or vignette, and nothing on the character in that colour or close to it. A truly transparent background (real alpha, not a drawn checkerboard) works as well.`;
  const NO_EFFECTS =
    "NO EFFECTS: no slash trails, fire, breath, sparks, magic, dust, speed lines, ground shadows, text or watermark.";
  const toolLine = (view) =>
    `${view} Crisp, detailed pixel art at the largest size, a dark outline, shaded, on a transparent background. Use the attached reference image for the design and colours.`;

  // ---- bosses and monsters: the received bosses' layout, 4x2, facing the hero on the left
  const FOE_FRAMES = ["idle idle2 charge attack", "hurt rage side back"];
  function foe(c) {
    const h = c.h ?? tall(c.art);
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
      : [c.image1 ?? IMAGE1_GAME, c.image2 ?? image2(c.styleName)];
    // a received sheet, or a twin drawn as its IMAGE 2 is, keeps its own pixels
    const pixels = c.have || c.twin ? [] : [PIXELS];
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (${c.boss ? "boss" : "monster"}), ${c.look}.`,
      ...images,
      ...pixels,
      bodyPlan(c.plan),
      VIEW,
      "",
      sheetLine("4 columns x 2 rows of frames"),
      sizeLine(h),
      FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      "FRAMES, left to right:",
      `Row 1, battle, facing LEFT toward the hero: idle (standing ready) | breathing out (the same pose a little lower and drawn in; not wider, not moved sideways) | charge (${c.charge}) | attack (${c.attack})`,
      `Row 2: hurt (flinching back, eyes shut) | ${rage} | ${move}, side view facing LEFT (for the map) | ${move} away, seen from behind (for the map)`,
    ].join("\n");
    return {
      id: c.id,
      group: c.group,
      ko: c.ko,
      en: c.en,
      ref: c.have ?? c.ref,
      style: c.have ? undefined : c.style,
      have: c.have,
      note: c.note ?? "",
      frames: FOE_FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "4x2",
        height: `${h}px`,
        game: `전투 ${onScreen(h, c.battle ?? BATTLE)}`,
        bg: c.bg,
      },
      sheet,
      tmeta: {
        size: BIGGEST,
        view: SIDE_VIEW,
        template: c.human ? HUMAN : CREATURE,
        dirs: "west(전투·맵 옆), north(맵 뒷모습)",
        anims: "idle, walk, attack, hurt",
      },
      tool: `${cap(c.look)}.\n${c.plan}\n${toolLine("Side view (3/4), facing LEFT.")}`,
    };
  }

  // ---- people: the hero's sheet sets the body plan, the height and the style
  const CHIBI =
    "A two-head-tall chibi like the hero in IMAGE 2: the head about half the height, short body and legs.";
  const CHIBI_TOOL =
    "A two-head-tall chibi like the game's hero: the head about half the height, short body and legs.";
  const HERO_STYLE =
    "IMAGE 2 (attached) is the hero's sprite sheet from the same game. Follow its drawing style, its pixel density, its dark outline and its shading, and give this character the hero's body plan and height. Do not copy the hero.";

  // A town NPC stands in one place facing the camera.
  function npc(c) {
    const h = tall(c.art * 2);
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (town NPC), ${c.look}.`,
      IMAGE1_GAME,
      HERO_STYLE,
      PIXELS,
      bodyPlan(CHIBI),
      "VIEW: facing the camera, slightly turned (3/4), as the hero's first frames in IMAGE 2. Not top-down, not isometric.",
      "",
      sheetLine("4 frames in one row across its middle"),
      sizeLine(h, ", as tall as the hero in IMAGE 2"),
      FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      "FRAMES, left to right, all facing the camera:",
      `idle | breathing out (shoulders a little lower) | blink (eyes closed) | talking (mouth open, free hand raised a little).${c.held ? ` Keep the ${c.held} in every frame.` : ""}`,
    ].join("\n");
    return {
      id: c.id,
      group: "마을 NPC",
      ko: c.ko,
      en: c.en,
      style: HERO_SHEET,
      note: c.note ?? "",
      frames: ["idle idle2 blink talk"],
      smeta: {
        canvas: CANVAS,
        grid: "4x1",
        height: `${h}px`,
        game: `맵 ${onScreen(h, MAP)}`,
        bg: c.bg,
      },
      sheet,
      tmeta: {
        size: BIGGEST,
        view: SIDE_VIEW,
        template: HUMAN,
        dirs: "south",
        anims: "idle",
      },
      tool: `${cap(c.look)}.\n${CHIBI_TOOL}\n${toolLine("Facing the camera, slightly turned (3/4).")}`,
    };
  }

  // A walk: a stand, then four steps whose legs show (the received hero's
  // walks toward and away from the camera barely move them).
  const WALK_FEET =
    "FEET: in every frame of a row the planted foot (the lowest point) sits on one level line, the character centred over it; a lifted knee or heel stays above it.";
  const WALK_INTRO =
    "FRAMES, left to right. Each row is a stand, then a walk cycle of four steps in which the legs clearly move (a long stride or a lifted knee, never the same legs redrawn):";
  const WALK_TOWARD =
    "Row 1, facing the camera, walking toward the viewer: standing, feet together | left foot forward | passing (left foot planted, right knee lifted) | right foot forward | passing (right foot planted, left knee lifted)";
  const WALK_AWAY =
    "Row 2, seen from behind, walking away: standing, feet together | left foot forward | passing (left foot planted, right knee lifted) | right foot forward | passing (right foot planted, left knee lifted)";
  const WALK_SIDE =
    "Row 3, side view facing RIGHT: standing | stride, left leg forward | passing (left leg planted, right knee lifted) | stride, right leg forward | passing (right leg planted, left knee lifted)";

  // A villager walks about the town.
  function walker(c) {
    const h = tall(c.art * 2);
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (walking villager), ${c.look}.`,
      IMAGE1_GAME,
      HERO_STYLE,
      PIXELS,
      bodyPlan(CHIBI),
      ROW_VIEW,
      "",
      sheetLine("5 columns x 3 rows of frames"),
      sizeLine(h, ", as tall as the hero in IMAGE 2"),
      WALK_FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      WALK_INTRO,
      WALK_TOWARD,
      WALK_AWAY,
      WALK_SIDE,
    ].join("\n");
    return {
      id: c.id,
      group: "마을 사람",
      ko: c.ko,
      en: c.en,
      style: HERO_SHEET,
      note: c.note ?? "",
      frames: ["down0-4", "up0-4", "side0-4"],
      smeta: {
        canvas: CANVAS,
        grid: "5x3",
        height: `${h}px`,
        game: `맵 ${onScreen(h, MAP)}`,
        bg: c.bg,
      },
      sheet,
      tmeta: {
        size: BIGGEST,
        view: SIDE_VIEW,
        template: HUMAN,
        dirs: "south, north, east",
        anims: "walk",
      },
      tool: `${cap(c.look)}.\n${CHIBI_TOOL}\n${toolLine("Side view (3/4).")}`,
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
    note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 앞·뒤 걷기만 새로 받으려면 다음 카드를 씁니다.",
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
      sizeLine(HERO_H),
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
    tmeta: {
      size: BIGGEST,
      view: SIDE_VIEW,
      template: HUMAN,
      dirs: "east(전투·맵 옆), south, north",
      anims: "idle, walk, run, attack(punch, kick), hurt, death",
    },
    tool: `${cap(HERO_LOOK)}.\n${HERO_PLAN}\n${toolLine("Side view (3/4), facing RIGHT.")}`,
  };
  const heroWalk = {
    id: "hero-walk",
    group: "주인공",
    ko: "주인공 (앞·뒤 걷기)",
    en: "HERO",
    ref: HERO_SHEET,
    note: "받은 시트 1행의 앞·뒤 걷기는 다리가 거의 안 움직입니다. 이 시트를 받으면 맵 걷기(sheets.ts FIELD_WALKS)를 바꿉니다. 그림 1 로 받은 주인공 시트를 첨부합니다.",
    frames: ["down0-4", "up0-4"],
    smeta: {
      canvas: CANVAS,
      grid: "5x2",
      height: `${HERO_H}px`,
      game: `맵 ${onScreen(HERO_H, MAP)}`,
      bg: "#00FF00",
    },
    sheet: [
      `Pixel-art sprite sheet of ONE game character: the HERO (walking frames), ${HERO_LOOK}.`,
      image1Sheet(
        "Draw this same hero, in its design, drawing style, pixel density and size, in new walking frames: the walks in its first row barely move the legs.",
      ),
      bodyPlan(HERO_PLAN),
      "VIEW: slightly turned (3/4), as in IMAGE 1. Not top-down, not isometric.",
      "",
      sheetLine("5 columns x 2 rows of frames, one row in each half"),
      sizeLine(HERO_H, ", as tall as in IMAGE 1"),
      WALK_FEET,
      SPACING,
      background("#00FF00"),
      NO_EFFECTS,
      "",
      WALK_INTRO,
      WALK_TOWARD,
      WALK_AWAY,
    ].join("\n"),
    tmeta: {
      size: BIGGEST,
      view: SIDE_VIEW,
      template: HUMAN,
      dirs: "south, north",
      anims: "walk",
    },
    tool: `${cap(HERO_LOOK)}.\n${HERO_PLAN}\n${toolLine("Facing the camera, slightly turned (3/4).")}`,
  };

  // ---- the received sheets a foe's style is matched to
  const STYLE = {
    king: [`${SHEETS}king-slime.png`, "the KING SLIME's sprite sheet"],
    troll: [`${SHEETS}troll-king.png`, "the TROLL KING's sprite sheet"],
    drake: [`${SHEETS}flame-drake.png`, "the FLAME DRAKE's sprite sheet"],
    golem: [`${SHEETS}moss-golem.png`, "the MOSS GOLEM's sprite sheet"],
  };
  const styled = (key, c) => ({
    style: STYLE[key][0],
    styleName: STYLE[key][1],
    ...c,
  });
  const MONSTER = { group: "몬스터" };
  const VARIANT = { group: "변종" };
  const baseNote = (base) =>
    `${base} 시트를 먼저 받았으면 그림 2 대신 그 시트를 첨부합니다. 같은 몸에 색만 다른 시트가 나옵니다.`;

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
      note: "받은 시트가 전투에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    foe({
      id: "troll",
      group: "보스·거인",
      ko: "트롤 킹 (마을 거인)",
      en: "TROLL KING",
      boss: true,
      human: true,
      have: `${SHEETS}troll-king.png`,
      h: 360,
      battle: TROLL_BATTLE,
      bg: "#0000FF",
      look: "a hulking green troll king: olive-green skin with darker mossy patches, a small gold crown, red eyes under heavy brows, tusks, long arms, a ragged brown loincloth, a big wooden club in one hand",
      plan: "A hunched giant on two legs with long arms reaching to the knees. The weapon is a wooden club, not a hammer.",
      charge: "club raised high behind the head with both hands",
      attack: "club smashed down in front of him",
      note: "받은 시트가 전투에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 거인은 이 하나뿐입니다.",
    }),
    foe({
      id: "mossGolem",
      group: "보스·거인",
      ko: "모스 골렘 (숲 보스)",
      en: "MOSS GOLEM",
      boss: true,
      human: true,
      have: `${SHEETS}moss-golem.png`,
      h: 330,
      bg: "#0000FF",
      look: "a stone golem built of rounded beige-grey boulders, green moss growing over the head, shoulders and arms, dark deep-set eyes, huge fists, short thick legs, hunched forward",
      plan: "Made only of stacked boulders: no skin, no clothes, no weapon.",
      charge: "fist drawn far back, body twisted",
      attack: "a straight punch, stone fist thrust forward to the LEFT",
      note: "받은 시트가 전투에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    foe(
      styled("golem", {
        id: "iceGolem",
        group: "보스·거인",
        ko: "글레이셔 골렘 (설원 보스)",
        en: "GLACIER GOLEM",
        boss: true,
        twin: true,
        human: true,
        h: 330,
        bg: "#FF00FF",
        look: "the MOSS GOLEM's twin in ice: a golem of rounded pale-blue ice boulders, glowing cyan crystal growing over the head, shoulders and arms where the moss golem has moss, dark deep-set eyes, huge fists, short thick legs, hunched forward",
        plan: "Made only of stacked ice boulders and crystal: no skin, no clothes, no weapon.",
        image1:
          "IMAGE 1 (attached) shows its colours: the game's small low-resolution picture of it, its main colours as swatches under it (no limit, only its colour identity).",
        image2:
          "IMAGE 2 (attached) is the MOSS GOLEM's sprite sheet from the same game. Draw the very same golem, its body, poses, layout, size, drawing style and pixel density, only in ice as IMAGE 1 shows it.",
        charge: "fist drawn far back, body twisted",
        attack: "a straight punch, ice fist thrust forward to the LEFT",
        note: "지금은 모스 골렘 그림을 색만 바꿔 씁니다. 그림 2 로 받은 MOSS GOLEM 시트를 첨부해 같은 몸·자세를 얼음으로 그리게 합니다.",
      }),
    ),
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
      note: "받은 시트가 전투에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    foe(
      styled("king", {
        ...MONSTER,
        id: "slime",
        ko: "슬라임 (동굴)",
        en: "SLIME",
        art: 44,
        bg: "#FF00FF",
        move: "hopping",
        look: "a green jelly slime shaped like a drop with a pointed tip, a glossy white shine, two big black oval eyes, a darker green base",
        plan: "A jelly blob only: no arms, no legs, no body, no clothes.",
        charge: "squashed flat, about to spring",
        attack: "leaping to the LEFT, body stretched long",
        note: "GOLDEN SLIME, MAGMA SLIME 은 '변종' 카드로 따로 뽑습니다.",
      }),
    ),
    foe(
      styled("troll", {
        ...MONSTER,
        id: "goblin",
        ko: "고블린 (동굴)",
        en: "GOBLIN",
        human: true,
        art: 44,
        bg: "#0000FF",
        look: "a small green goblin: big pointed ears, red eyes under angry brows, a smirk, a brown leather tunic and belt, bare feet, a wooden club in one hand",
        plan: "A small hunched humanoid, shorter than a child.",
        charge: "club raised behind the head",
        attack: "club swung down in front",
        note: "CURSED GOBLIN 은 '변종' 카드로 따로 뽑습니다.",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "bat",
        ko: "박쥐 (동굴)",
        en: "BAT",
        art: 29,
        bg: "#00FF00",
        move: "flying",
        look: "a purple bat: wide spread wings, a round furry body, pointed ears, yellow eyes, two small fangs",
        plan: "A bat: a round body between two wings, tiny feet, no arms, no human body. It hovers: its body at the same height in every frame.",
        charge: "wings raised high, body pulled back",
        attack: "diving forward, fangs bared",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "wolf",
        ko: "늑대 (동굴·마을 들판)",
        en: "WOLF",
        art: 39,
        bg: "#00FF00",
        look: "a grey wolf with a purple-blue tint, side on: shaggy fur, a pale muzzle and chest, a black nose, a narrowed yellow eye, bared fangs, a bushy tail",
        plan: "A wolf on four legs: no human body, no clothes.",
        charge: "crouched low, hackles up",
        attack: "leaping forward, jaws open",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "wasp",
        ko: "말벌 (숲)",
        en: "WASP",
        art: 48,
        bg: "#00FF00",
        move: "flying",
        look: "a chubby wasp: yellow and black striped body, big black visor eyes with a shine, short antennae, a stinger, pale blue veined wings drawn fully opaque",
        plan: "An insect: head, thorax and striped abdomen, six thin legs, two wings; no human body. It hovers: its body at the same height in every frame.",
        charge: "abdomen curled under, stinger pulled back",
        attack: "stinger thrust forward",
        note: "SILVER WASP 는 '변종' 카드로 따로 뽑습니다.",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "spider",
        ko: "거미 (숲)",
        en: "SPIDER",
        art: 52,
        bg: "#00FF00",
        move: "crawling",
        look: "a purple spider: a round bulbous abdomen with a lighter hourglass mark, glossy red eyes (two big ones, small ones beside), curled fangs, eight long jointed legs",
        plan: "A spider: a round body and eight legs; no human body.",
        charge: "front legs raised high",
        attack: "pouncing forward, fangs open",
      }),
    ),
    foe(
      styled("troll", {
        ...MONSTER,
        id: "orc",
        ko: "오크 (숲)",
        en: "ORC",
        human: true,
        art: 50,
        bg: "#0000FF",
        look: "a stocky green orc: a black topknot, heavy brows, red eyes, two tusks, a bone-studded leather bandolier across the chest, a brown loincloth, a wooden club",
        plan: "A stocky humanoid, broad and short-legged.",
        charge: "club raised over the head with both hands",
        attack: "club smashed down in front",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "wisp",
        ko: "나이트 위스프 (밤 희귀종)",
        en: "NIGHT WISP",
        art: 44,
        bg: "#00FF00",
        move: "floating",
        look: "a floating blue flame spirit: flickering blue fire with a white-hot core, a simple cute face (two eyes and a small smile) in the core, flame tips rising",
        plan: "A floating flame only: no arms, no legs, no body. It hovers: its bottom at the same height in every frame.",
        charge: "flame shrunk small and bright",
        attack: "flame stretched forward in a tongue to the LEFT",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "frostMoth",
        ko: "서리 나방 (설원)",
        en: "FROST MOTH",
        art: 48,
        bg: "#00FF00",
        move: "flying",
        look: "an icy moth: pale blue frosted wings with dark-blue eyespots, a grey segmented body, red eyes, feathery antennae",
        plan: "A moth: a small segmented body between four broad wings; no human body. It hovers: its body at the same height in every frame.",
        charge: "wings swept back",
        attack: "wings beating forward, body thrust ahead",
        note: "AURORA MOTH 는 '변종' 카드로 따로 뽑습니다.",
      }),
    ),
    foe(
      styled("troll", {
        ...MONSTER,
        id: "yeti",
        ko: "예티 (설원)",
        en: "YETI",
        art: 52,
        bg: "#00FF00",
        look: "a round white furry yeti: layered shaggy white fur, a light blue face under shaggy bangs, round eyes, a grumpy mouth, short arms, stubby legs",
        plan: "A round ball of fur with short arms and stubby legs; no clothes.",
        charge: "both arms raised high",
        attack: "both arms slammed down forward",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "fireImp",
        ko: "파이어 임프 (화산)",
        en: "FIRE IMP",
        art: 56,
        bg: "#00FF00",
        look: "a small chubby red imp: curled ivory horns, red bat wings, a pointed tail, yellow eyes, a mischievous grin",
        plan: "A tiny chubby imp with small arms and legs, wings and a tail; no clothes.",
        charge: "arms raised, wings spread",
        attack: "swooping forward, claws out",
        note: "GILDED IMP 는 '변종' 카드로 따로 뽑습니다.",
      }),
    ),
    foe(
      styled("drake", {
        ...MONSTER,
        id: "salamander",
        ko: "샐러맨더 (화산)",
        en: "SALAMANDER",
        art: 50,
        bg: "#00FF00",
        look: "a fire salamander: a red-orange lizard with a jagged flame-shaped crest down its back, an orange belly, small clawed legs, a curled tail, a toothy mouth",
        plan: "A lizard on four short legs: no wings, no human body.",
        charge: "reared back, mouth shut",
        attack: "lunging forward, jaws wide; draw NO fire",
      }),
    ),
    foe(
      styled("king", {
        ...VARIANT,
        id: "goldSlime",
        ko: "골든 슬라임 (동굴 희귀종)",
        en: "GOLDEN SLIME",
        art: 44,
        bg: "#0000FF",
        move: "hopping",
        look: "the cave's rare golden slime: a jelly slime shaped like a drop with a pointed tip, in shining gold with deep amber shading and a cream-white shine, two big dark oval eyes",
        plan: "The SLIME in gold: the same jelly blob and poses, only its colours differ. A jelly blob only: no arms, no legs, no body, no clothes.",
        charge: "squashed flat, about to spring",
        attack: "leaping to the LEFT, body stretched long",
        note: baseNote("SLIME"),
      }),
    ),
    foe(
      styled("king", {
        ...VARIANT,
        id: "magmaSlime",
        ko: "마그마 슬라임 (화산)",
        en: "MAGMA SLIME",
        art: 44,
        bg: "#0000FF",
        move: "hopping",
        look: "the volcano's slime: a jelly slime shaped like a drop with a pointed tip, in molten orange with dark red-brown shading and a pale yellow shine, two big dark oval eyes",
        plan: "The SLIME in molten colours: the same jelly blob and poses, only its colours differ. A jelly blob only: no arms, no legs, no body, no clothes.",
        charge: "squashed flat, about to spring",
        attack: "leaping to the LEFT, body stretched long",
        note: baseNote("SLIME"),
      }),
    ),
    foe(
      styled("troll", {
        ...VARIANT,
        id: "cursedGoblin",
        ko: "저주받은 고블린 (동굴 희귀종)",
        en: "CURSED GOBLIN",
        human: true,
        art: 44,
        bg: "#00FF00",
        look: "the cave's rare cursed goblin: a small violet-skinned goblin with big pointed ears, glowing gold eyes under angry brows, a smirk, a dark purple-grey leather tunic and belt, bare feet, an ashen grey-violet club in one hand",
        plan: "The GOBLIN in cursed colours: the same small hunched humanoid, shorter than a child, and the same poses; only its colours differ.",
        charge: "club raised behind the head",
        attack: "club swung down in front",
        note: baseNote("GOBLIN"),
      }),
    ),
    foe(
      styled("drake", {
        ...VARIANT,
        id: "silverWasp",
        ko: "실버 말벌 (숲 희귀종)",
        en: "SILVER WASP",
        art: 48,
        bg: "#00FF00",
        move: "flying",
        look: "the forest's rare silver wasp: a chubby wasp in polished steel silver with near-black bands, big black visor eyes with a shine, short antennae, a stinger, pale blue glassy wings drawn fully opaque",
        plan: "The WASP in silver: the same insect (head, thorax and striped abdomen, six thin legs, two wings) and poses, only its colours differ; no human body. It hovers: its body at the same height in every frame.",
        charge: "abdomen curled under, stinger pulled back",
        attack: "stinger thrust forward",
        note: baseNote("WASP"),
      }),
    ),
    foe(
      styled("drake", {
        ...VARIANT,
        id: "auroraMoth",
        ko: "오로라 나방 (설원 희귀종)",
        en: "AURORA MOTH",
        art: 48,
        bg: "#00FF00",
        move: "flying",
        look: "the snow field's rare aurora moth: broad wings in northern-lights colours (deep violet at the edges through mint green to a pale pink), a lilac segmented body, gold eyes, feathery antennae, a deep violet outline",
        plan: "The FROST MOTH in aurora colours: the same moth (a small segmented body between four broad wings) and poses, only its colours differ; no human body. It hovers: its body at the same height in every frame.",
        charge: "wings swept back",
        attack: "wings beating forward, body thrust ahead",
        note: baseNote("FROST MOTH"),
      }),
    ),
    foe(
      styled("drake", {
        ...VARIANT,
        id: "gildedImp",
        ko: "길디드 임프 (화산 희귀종)",
        en: "GILDED IMP",
        art: 56,
        bg: "#0000FF",
        look: "the volcano's rare gilded imp: a small chubby imp cast in gold, amber shading and amber bat wings, curled ivory horns, a pointed tail, a mischievous grin, pale aquamarine glints",
        plan: "The FIRE IMP in gold: the same tiny chubby imp with small arms and legs, wings and a tail, and the same poses; only its colours differ; no clothes.",
        charge: "arms raised, wings spread",
        attack: "swooping forward, claws out",
        note: baseNote("FIRE IMP"),
      }),
    ),
    npc({
      id: "elder",
      ko: "장로",
      en: "ELDER",
      art: 29,
      bg: "#00FF00",
      held: "staff",
      look: "the village elder, an old man: white hair, bushy brows, a long white beard, a purple robe over a lavender front with bronze trim, a wooden staff with a curled head held in his right hand",
    }),
    npc({
      id: "shop",
      ko: "상점 주인",
      en: "SHOP",
      art: 28,
      bg: "#00FF00",
      look: "the shop girl: long wavy brown hair with a lavender hairband, a blue dress with puffed sleeves, a white apron, brown shoes",
    }),
    npc({
      id: "guard",
      ko: "경비병",
      en: "GUARD",
      art: 30,
      bg: "#00FF00",
      held: "spear",
      look: "the town guard, a knight: a crested steel-blue helmet open at the face, steel-blue plate armour with gold rivets and a gold belt, a short spear held in his right hand",
    }),
    npc({
      id: "hunter",
      ko: "사냥꾼",
      en: "HUNTER",
      art: 29,
      bg: "#FF00FF",
      held: "bow",
      look: "the hunter, an elf archer: blond hair, pointed ears, a green hood and cloak, a leather tunic, a bow held in his left hand",
    }),
    npc({
      id: "gambler",
      ko: "도박꾼",
      en: "GAMBLER",
      art: 30,
      bg: "#00FF00",
      held: "potion bottle",
      look: "the gambler, a young witch: a tall purple pointed hat with a pink band, wavy light-brown hair, a purple coat with gold trim, a small potion bottle in her left hand",
    }),
    npc({
      id: "arena",
      ko: "투기장 주인",
      en: "ARENA",
      art: 29,
      bg: "#00FF00",
      look: "the arena master, a young noble: fluffy blond hair, a blue cape with gold trim and a gold clasp, a blue tunic, dark trousers, brown boots",
    }),
    npc({
      id: "blacksmith",
      ko: "대장장이",
      en: "BLACKSMITH",
      art: 28,
      bg: "#00FF00",
      held: "hammer",
      look: "the blacksmith: a tan cloth cap, a full red-brown beard, grey sleeves over bare forearms, a leather apron to the knees, a hammer in his right hand, a work glove on the left",
    }),
    npc({
      id: "peddler",
      ko: "떠돌이 상인",
      en: "PEDDLER",
      art: 28,
      bg: "#FF00FF",
      held: "pack and the potion bottle",
      look: "the travelling peddler, a boy: a red bandana knotted at the side, brown hair, a brown tunic, a big pack on his back, a small potion bottle in his left hand",
    }),
    walker({
      id: "farmer",
      ko: "농부 소년",
      en: "FARMER",
      art: 29,
      bg: "#FF00FF",
      look: "the village farm boy: shaggy brown hair, a green tunic laced orange at the neck, olive trousers, brown boots",
    }),
    walker({
      id: "fisher",
      ko: "어부 요리사",
      en: "FISHER",
      art: 28,
      bg: "#00FF00",
      look: "a fisherman cook: a yellow sou'wester hat with its back brim over the neck, short dark hair, a white moustache, a white jacket, a red neckerchief, navy trousers",
    }),
    walker({
      id: "traveler",
      ko: "순례자 수녀",
      en: "TRAVELER",
      art: 29,
      bg: "#00FF00",
      look: "a travelling nun: a charcoal veil edged in white over light-brown hair, a white wimple and front with a gold cross, a charcoal habit down to the ankles",
    }),
  ];
  return cards.map((c, i) => ({ ...c, n: i + 1 }));
})();
