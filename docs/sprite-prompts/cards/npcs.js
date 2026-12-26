// Load order: after common.js. The cards of the NPCs that stand in one place.
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    CANVAS,
    HERO_PLAN,
    IMAGE1_GAME,
    LIKE,
    NO_EFFECTS,
    SHEETS,
    background,
    bodyPlan,
    image1Sheet,
    sheetLine,
  } = P;

  // An NPC stands in one place and lives there: it breathes, blinks, talks,
  // has one act of its own and turns to the hero. The eight came first as a
  // row of four (idle, idle2, blink, talk; the head comment) and stand in the
  // game on those sheets (`have`); this layout asks for them again (`redo`).
  //
  // What the rows of four could not do, and the line here that is for it:
  // - "shoulders a little lower" hardly moved a body: of its 1500 to 1900
  //   texels on a map idle2 changed 31 of the ELDER's, 45 of the GUARD's, 79
  //   of the GAMBLER's, 94 of the SHOP's and 101 of the ARENA's, about the
  //   eyes. The walk sheets' "about 2 art pixels" came in the hero's front (7
  //   sheet px) and the TRAVELER's four rows (4 to 7), in part in the
  //   FISHER's, not in the FARMER's: so the breath is in art pixels, part by
  //   part, the head less than the shoulders.
  // - the BLACKSMITH's breath out came as a crouch, his blink with it, and the
  //   SHOP's with a foot put forward: so the feet stay (FEET), and the shut
  //   eyes are asked on both ends of the breath (blink, blink2).
  // - the talk raised a hand with the mouth, so the mouth could not open and
  //   shut by turns with idle: the hand's stand is held over four frames.
  // - a "!" by the SHOP's and the GUARD's talk, an arc by the ARENA's: see
  //   STANDING_SPACING and NO_MARKS.
  // - "left hand" was read as the picture's left (the HUNTER's bow, the
  //   GAMBLER's and the PEDDLER's bottle are in their right hands), so every
  //   hand is named by the side of the picture, and in the side view as the
  //   near or the far one.
  //
  // The layout is IMAGE 2's own, 7x4: the five sheets asked for so (the
  // hero's two, the townsfolk's three) all came with their 28 frames in
  // place. A row of four across the canvas came 373 to 458 sheet px tall;
  // here a figure is IMAGE 2's 200, and no coarser for it on a map: packed,
  // the townsfolk (196 to 204) are as sharp inside as the eight (their mean
  // Laplacian 67-84 for 63-84) under a thicker outline (1.4-2.0 texels for
  // 0.9-1.2). At 200 the widest frame received, the ELDER's talk, is 170
  // across, 49 from the next at seven columns and 22 at eight; a fifth row
  // would leave 165 px, some 55 art pixels for the map's 56 to 60. Four rows
  // of 200 leave about 45 px between them, so nothing goes over the head.
  //
  // One side only, to the LEFT, as the eight's front leans: the walk sheets'
  // two side rows never came alike, so the game mirrors one. The names keep
  // the first sheets' four, which the game reads (npcSheets.ts NPC_FRAMES).
  const FRAMES = [
    "idle fall idle2 rise blinkHalf blink blink2",
    "talkUp talk talkShut talkSmall talkBlink talk2 talk2Shut",
    "act0-6",
    "side side2 sideBlink sideTalk sideShut back back2",
  ];
  const GREEN = "#00FF00";
  const MAGENTA = "#FF00FF";
  const COLOUR = { [GREEN]: "green", [MAGENTA]: "magenta" };

  // The first sheet gives the design and the front stand; an attached sheet's
  // poses are copied too, so what of it is not to be is said.
  const REDO =
    "IMAGE 1 (attached) is this character's sprite sheet in the game now, 4 frames in one row. It is the design: keep its face, hair, clothes, props, colours, proportions and shading, and the stand of its FIRST frame. Do not copy its other three frames (their breath, blink and talk are drawn anew below; a mark beside a raised hand there is no part of the character), nor its layout, its size, its pixel size or its background.";
  const AGAIN = image1Sheet(
    "Draw it again in the same design, drawing style, pixel density, size and layout (7 columns x 4 rows).",
  );
  // For the fineness too: the HUNTER's first sheet draws an art pixel some 6
  // sheet px wide, which at half its height would leave 32 of them.
  const SCALE_SHEET =
    "IMAGE 2 (attached) is the hero's walking sheet from the same game, for the layout and the scale alone: the same grid of 7 columns x 4 rows, figures as tall, as fine and as far apart, a dark outline as thick. Do not copy the hero (his hair, face, clothes or cape) or his steps: nobody walks in this sheet.";
  // common.js's SPACING without its last sentence, which gives a frame leave
  // to have a small mark beside it
  const STANDING_SPACING =
    "SPACING: each frame is one figure on its own: no two figures touch or overlap (hair, clothes and props included), with a clear gap of 40 px or more between them and from the canvas edge. If a pose would not leave that gap, draw every frame smaller, never closer.";
  const NO_MARKS =
    'Nothing is drawn beside a figure: no "!" or "?", no speech marks, no strokes or arcs by a hand or a head, no sweat drop, no sparkle.';

  const columns = (list) =>
    list.map((what, i) => `Column ${i + 1}: ${what}`).join("\n");
  // `; the staff ...`, or nothing for one who holds nothing
  const also = (words) => (words ? `; ${words}` : "");

  // `look`: the design in a line. `bg`: the background asked for, `was` the
  // one its received sheet stands on. `top`: what its height is measured from.
  // `held`: what it holds in every frame (`what`), and that thing's place on
  // the ground (`rest`), at a breath out (`breath`), in the side view (`side`)
  // and from behind (`back`). `free`: the hand it talks with. `sway`: what
  // trails its body. `act`: its own act, a `title`, seven `columns`, what
  // stays as it is (`keep`), and a thing it has in that row alone (`prop`).
  function npc(c) {
    const { held, act } = c;
    const like = LIKE.walk;
    const design = c.redo ? REDO : c.have ? AGAIN : IMAGE1_GAME;
    const kept = held ? `, ${held.what}` : "";
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (an NPC who stands in one place), ${c.look}.`,
      design,
      SCALE_SHEET,
      `PIXELS: crisp pixel art as fine as IMAGE 2, never chunkier: the standing character about ${like.fine} art pixels tall (an art pixel is about 3 px here), with an unbroken dark outline as thick as the hero's in IMAGE 2.`,
      `${bodyPlan(HERO_PLAN)}${act.prop ? ` The one exception is ${act.prop}, in row 3 alone.` : ""}`,
      "VIEW: rows 1 to 3 face the camera, turned a little (3/4) to the LEFT of the picture, as IMAGE 1 stands. Row 4 is turned as it says. Not top-down, not isometric. LEFT and RIGHT are always the picture's, never the character's own.",
      "",
      sheetLine("7 columns x 4 rows of frames, one action in each row"),
      `SIZE: one scale for every frame, never zoomed in or out. Standing, the character is as tall as the hero in IMAGE 2: about ${like.h} px on a ${CANVAS} canvas, from the top of ${c.top} to the soles (scale it up with a larger canvas). Nothing is ever raised above ${c.top}, and an arm or a prop reaches out to a side by no more than a hand's length.`,
      `FEET: in every row both feet stand flat on one level line, the character centred over them. In rows 1 to 3 the feet stay in the very same place and are drawn the same in all 21 frames: no step, no lifted heel, no crouch.${held?.rest ? ` ${held.rest}` : ""}`,
      STANDING_SPACING,
      `${background(c.bg)}${c.redo && c.was !== c.bg ? ` IMAGE 1 stands on ${COLOUR[c.was]}; this sheet does not: its background is ${COLOUR[c.bg]}, ${c.bg}.` : ""}`,
      `${NO_EFFECTS} ${NO_MARKS}`,
      "",
      "ROWS, top to bottom. Draw row 1, column 1 first. Every other frame of rows 1 to 3 is that same drawing with only what its column names changed.",
      "",
      "Row 1, BREATHING AND BLINKING. Columns 1 to 4 are one slow breath that loops: column 4 leads straight back into column 1, and none of columns 2 to 4 is column 1 drawn again.",
      columns([
        "standing at ease, breathed in: the chest full, the shoulders at their highest, the eyes open, the mouth closed.",
        "breathing out: the shoulders, the chest and both arms 2 art pixels lower than in column 1, the head 1 lower.",
        `breathed out, the lowest: the shoulders, the chest and both arms 3 art pixels (about 9 px) lower than in column 1, the head 2 (about 6 px) lower, the chest flatter${also(held?.breath)}. The knees are as straight as in column 1. The face is drawn as in column 1: the body sinks, the expression does not change.`,
        `breathing in: the shoulders, the chest and both arms 1 art pixel lower than in column 1, the head 1 lower, the ends of ${c.sway} 1 art pixel behind them.`,
        "column 1 again with the eyelids half down.",
        "column 1 again with the eyes closed.",
        "column 3 again with the eyes closed.",
      ]),
      "In columns 5 to 7 the eyelids alone differ: the brows, the mouth, the head and the shoulders stay as in the column they repeat.",
      "",
      `Row 2, TALKING, with ${c.free}. Its frames are shown by turns, over and over, while the character speaks.`,
      columns([
        "that hand on its way up, before the waist, the mouth closed.",
        "that hand raised to the height of the chest, open, close by the body, the mouth open.",
        "column 2 again with the mouth closed.",
        "column 2 again with the mouth half open, small.",
        "column 2 again with the mouth closed and the eyes closed.",
        "a second gesture: the same hand turned palm up, a little lower and further out, the mouth open.",
        "column 6 again with the mouth closed.",
      ]),
      "Columns 2 to 5 are one drawing, and so are columns 6 and 7: the hand, the arm, the head and the body do not move between them, only the mouth or the eyelids do.",
      "",
      `Row 3, ${act.title}: one act in seven steps. Column 1 has already left row 1's stand, column 7 has almost come back to it, and no two columns are the same drawing.`,
      columns(act.columns),
      act.keep,
      "",
      "Row 4, TURNED TO THE SIDE AND TO THE BACK, standing, as tall as in row 1. IMAGE 1 has no such view: take the design from it and turn the whole body, not the head alone.",
      columns([
        `side view, the face, the chest and the feet pointing LEFT, turned a little to the camera (one eye shows), breathed in, the near arm at rest, the mouth closed${also(held?.side)}.`,
        "column 1 again breathed out: the shoulders and the arms 3 art pixels lower, the head 2.",
        "column 1 again with the eyes closed.",
        "column 1 again talking: the near hand raised before the chest, the mouth open.",
        "column 4 again with the mouth closed.",
        `seen straight from behind, breathed in: the back of the head, no face${also(held?.back)}.`,
        "column 6 again breathed out: the shoulders and the arms 3 art pixels lower, the head 2.",
      ]),
      "",
      `KEEP: it is one character drawn 28 times. The head, the face, the hair, the clothes${kept} and their colours keep one size and one shape in every frame of a row. The hair and the clothes hang as in column 1, on the same side; only the ends of ${c.sway} may move, by 1 or 2 art pixels at the most. A change is a small, clear move of the part its column names, never a new drawing of the rest.`,
    ].join("\n");
    return {
      id: c.id,
      group: "마을 NPC",
      ko: c.ko,
      en: c.en,
      ref: c.have,
      style: like.src,
      styleLabel: "크기·칸 배치 기준 시트",
      have: c.have,
      redo: c.redo,
      note: c.note ?? "",
      frames: FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "7x4",
        height: `${like.h}px`,
        // as tall as its old grid (`art`: half its px on a map)
        game: `맵 약 ${c.art * 2}px`,
        bg: c.bg,
      },
      sheet,
    };
  }

  // what each of the eight's notes says before and after its own
  const NOTE_WHY =
    "지금 게임의 시트(한 줄 네 칸)는 숨 쉬는 움직임이 작고 말할 때 입을 여닫지 못해, 주인공 걷기 시트와 같은 7열 x 4행으로 새로 뽑습니다. 1행 숨 네 칸과 눈 감기 세 칸, 2행 말하기, 3행 고유 동작, 4행 왼쪽 옆모습과 뒷모습입니다(오른쪽은 뒤집어 씁니다).";
  const NOTE_CHECK =
    "받으면 28칸이 서로 떨어져 있는지, 1행 1~4칸에서 어깨와 머리가 실제로 오르내리는지, 1~3행의 발이 같은 자리인지, 2행 2~5칸이 입과 눈만 다른지, 칸 곁에 '!' 같은 표시가 없는지, 4행이 1행과 같은 키로 왼쪽을 보는지 봅니다.";
  // The new sheet's file: beside the present one, which the game goes on
  // using (`have`), and not over it.
  const newSheet = (c) => c.have.replace(/\.png$/, "-motion.png");
  const fileName = (path) => path.split("/").pop();
  const again = (c) =>
    npc({
      ...c,
      redo: true,
      note: `${NOTE_WHY} ${c.note} 받은 그림은 art-src/sheets/${fileName(newSheet(c))} 로 저장합니다. 지금 게임이 쓰는 ${fileName(c.have)} 는 덮어쓰지 않습니다. ${NOTE_CHECK}`,
    });
  const RIGHT_HAND = "the empty hand, on the RIGHT of the picture";

  const npcs = [
    again({
      id: "elder",
      ko: "장로",
      en: "ELDER",
      art: 29,
      have: `${SHEETS}npc-elder.png`,
      was: GREEN,
      bg: GREEN,
      top: "the hair",
      look: "the village elder, an old man: white hair, bushy brows, a long white beard, a purple robe over a lavender front with bronze trim, a wooden staff with a curled head in the hand on the LEFT of the picture",
      held: {
        what: "the staff",
        rest: "The staff stands upright on that line beside them and never moves or tilts in rows 1 to 3; the hand slides on it.",
        breath: "the staff stays where it was, the hand lower on it",
        side: "the staff upright before him in the far hand",
        back: "the staff now at the RIGHT of the picture",
      },
      free: RIGHT_HAND,
      sway: "the beard and the sleeves",
      act: {
        title: "HE STROKES HIS BEARD AND NODS",
        columns: [
          "the empty hand comes up before the belt.",
          "the hand at the top of the beard, under the mouth.",
          "the hand halfway down the beard, the eyelids half down, the head bent forward 1 art pixel.",
          "the hand at the beard's tip, the eyes closed, the head bent forward 3 art pixels: a slow nod.",
          "the hand has let go of the beard, before the chest, the eyes open, the head up again.",
          "the hand lower, beside the belt.",
          "the hand almost down at his side.",
        ],
        keep: "The beard keeps its length and its shape under the hand.",
      },
      note: "3행은 빈손으로 수염을 쓸어내리며 끄덕이는 동작입니다. 지난 시트는 숨 내쉬기가 어깨가 아니라 눈가만 바뀌어 왔습니다. 지팡이가 1~3행에서 땅에 선 채 움직이지 않는지도 봅니다(발 곁에 서 있어 흔들리면 몸 전체가 밀립니다).",
    }),
    again({
      id: "shop",
      ko: "상점 주인",
      en: "SHOP",
      art: 28,
      have: `${SHEETS}npc-shop.png`,
      was: GREEN,
      bg: GREEN,
      top: "the hair",
      look: "the shop girl: long wavy brown hair with a lavender hairband, a blue dress with puffed sleeves, a white apron, brown shoes, empty hands",
      free: "the hand on the RIGHT of the picture",
      sway: "the hair and the skirt",
      act: {
        title: "SHE WAVES TO A PASSER-BY",
        columns: [
          "the hand on the RIGHT comes up before the apron.",
          "the hand up beside her cheek, open, its palm to the camera, the fingers straight up; she smiles.",
          "the hand tipped over to the RIGHT at the wrist, the smile kept.",
          "the hand tipped over to the LEFT at the wrist, the smile kept.",
          "the hand tipped over to the RIGHT again, the eyes closed in a smile.",
          "the hand on its way down before the chest, the eyes open.",
          "the hand almost down at her side.",
        ],
        keep: "She waves from the wrist, the hand in front of her hair and never out past it; the head, the hair and the other arm do not move. No strokes beside the waving hand.",
      },
      note: "3행은 뺨 옆에서 손을 흔드는 동작입니다. 지난 시트는 숨 내쉬기 칸이 발을 내디딘 그림으로 왔고, 말하기 칸은 든 손 곁에 노란 '!' 를 그려 와서 패커가 떼고 넣었습니다(bare). 흔드는 손 곁에 선이 없는지도 봅니다.",
    }),
    again({
      id: "guard",
      ko: "경비병",
      en: "GUARD",
      art: 30,
      have: `${SHEETS}npc-guard.png`,
      was: GREEN,
      bg: GREEN,
      top: "the plume",
      look: "the town guard, a knight: a steel-blue helmet with a red plume, open at the face, steel-blue plate armour with gold rivets and a gold belt, a short spear in the hand on the LEFT of the picture",
      held: {
        what: "the spear",
        rest: "The spear stands upright on that line beside them and never moves or tilts in rows 1 to 3; the hand slides on it.",
        breath: "the spear stays where it was, the hand lower on it",
        side: "the spear upright before him in the far hand",
        back: "the spear now at the RIGHT of the picture",
      },
      free: RIGHT_HAND,
      sway: "the plume",
      act: {
        title: "HE SALUTES",
        columns: [
          "the empty hand leaves his side, the elbow bending.",
          "the hand before the chest, on its way up.",
          "the hand flat at the edge of the helmet beside his eye, palm down, the elbow out: a salute; the chin up 1 art pixel.",
          "the salute held, the head bent forward 2 art pixels, the eyelids half down: a short nod.",
          "the head up again, the hand a hand's width off the helmet.",
          "the hand before the belt, on its way down.",
          "the hand almost down at his side.",
        ],
        keep: "The spear and the arm that holds it do not move in this row.",
      },
      note: "3행은 투구 챙에 손을 대는 경례입니다. 지난 시트는 말하기 칸의 노란 '!' 를 패커가 떼었고(bare), 투구 곁·다리 사이·창 곁에 남은 초록 얼룩을 지웠습니다(key_hue). 그런 짙은 초록 얼룩이 없는지, 창이 1~3행에서 땅에 선 채 움직이지 않는지도 봅니다(발 곁에 서 있어 흔들리면 몸 전체가 밀립니다).",
    }),
    // Its cloak is green, so on magenta, as its first sheet came
    again({
      id: "hunter",
      ko: "사냥꾼",
      en: "HUNTER",
      art: 29,
      have: `${SHEETS}npc-hunter.png`,
      was: MAGENTA,
      bg: MAGENTA,
      top: "the hood",
      look: "the hunter, an elf archer: blond hair, pointed ears, blue eyes, a green hood and cloak, a leather tunic, white-fletched arrows behind the shoulder, a wooden bow in the hand on the LEFT of the picture",
      held: {
        what: "the bow",
        breath: "the bow sinks with the hand that holds it",
        side: "the bow upright before him in the far hand",
        back: "the bow now at the RIGHT of the picture, the quiver on his back",
      },
      free: RIGHT_HAND,
      sway: "the cloak's hem",
      act: {
        title: "HE TRIES HIS BOWSTRING",
        columns: [
          "the bow is brought in before the body, still upright, the head bending toward it 1 art pixel.",
          "the bow upright before the chest, the fingers of the other hand on its string, his eyes on it.",
          "the string drawn back to the RIGHT by a hand's width, the bow bending a little, one eye shut.",
          "the string let go and straight again, that hand open beside the chest, both eyes open.",
          "he looks up from the bow with a small smile, the hand at the height of the belt.",
          "the bow on its way back to the LEFT, the other hand lower.",
          "the bow almost back in its place, the other hand almost down.",
        ],
        keep: "No arrow is laid on the string. The bow keeps one length, its string one thin line from tip to tip.",
      },
      note: "3행은 활을 앞으로 들어 시위를 조금 당겼다 놓는 동작입니다(화살은 없습니다). 망토가 초록이라 자홍 배경을 씁니다. 활 끝과 망토 자락이 발 높이까지 내려와, 지난 시트는 발이 아니라 머리를 기준으로 세웠습니다. 활 길이가 칸마다 같은지도 봅니다.",
    }),
    // Asked on green, its first sheet came on magenta, and the key took part
    // of its violet eyes (pack-sheets.py `refill`)
    again({
      id: "gambler",
      ko: "도박꾼",
      en: "GAMBLER",
      art: 30,
      have: `${SHEETS}npc-gambler.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the hat",
      look: "the gambler, a young witch: a tall purple pointed hat with a pink band, wavy light-brown hair, violet eyes, a purple coat with gold trim, a small corked potion bottle in the hand on the LEFT of the picture",
      held: {
        what: "the potion bottle",
        breath: "the bottle sinks with the hand that holds it",
        side: "the bottle before her in the far hand",
        back: "the bottle at the RIGHT of the picture, half hidden by the coat",
      },
      free: RIGHT_HAND,
      sway: "the hair and the coat's hem",
      act: {
        title: "SHE FLIPS A COIN",
        prop: "one gold coin",
        columns: [
          "the hand on the RIGHT comes up before the belt, closed, the coin hidden in it.",
          "the hand open before the chest, palm up, the gold coin lying on it.",
          "the coin tossed, a hand's width over the open hand, its round face to the camera, her eyes on it.",
          "the coin at its highest, level with her mouth, turned nearly edge-on (a narrow oval), her eyes on it.",
          "the coin falling, just over the hand, its round face to the camera again.",
          "the hand closed on the coin before the chest, a small smile, one eye shut in a wink.",
          "the hand almost down at her side, no coin to be seen, both eyes open.",
        ],
        keep: "The coin is one round gold coin a little wider than her eye (about 14 px), with the same dark outline, always in front of her hair or her coat and never over the background. The hat, the head and the bottle do not move.",
      },
      note: "3행은 동전 튕기기입니다. 동전은 디자인에 없던 소품이라 3행에만 나와야 하고, 머리카락이나 코트 앞을 벗어나지 않아야 합니다. 지난번에는 초록 배경을 요청했는데 자홍으로 와서 보라 눈이 키에 반쯤 지워졌고 패커 refill 로 되돌렸습니다. 이번에도 초록을 요청합니다. 또 자홍으로 오면 다시 뽑는 편이 낫습니다.",
    }),
    // Asked on green, its first sheet came on magenta
    again({
      id: "arena",
      ko: "투기장 주인",
      en: "ARENA",
      art: 29,
      have: `${SHEETS}npc-arena.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the hair",
      look: "the arena master, a young noble: fluffy blond hair, pointed ears, a blue cape with gold trim and a gold clasp, a blue tunic, dark trousers, brown boots, empty hands",
      free: "the hand on the RIGHT of the picture",
      sway: "the cape's hem",
      act: {
        title: "HE CHEERS THE FIGHTERS ON WITH A FIST",
        columns: [
          "the hand on the RIGHT comes out from under the cape before the belt and closes into a fist.",
          "the fist before the chest, the elbow bent.",
          "the fist raised beside his ear, a confident grin.",
          "the fist at its highest, level with his brow, the mouth open in a cheer.",
          "the fist pulled down to the shoulder, the mouth closed, the head bent forward 2 art pixels: a firm nod.",
          "the fist before the belt, opening, the head up again.",
          "the hand almost back under the cape.",
        ],
        keep: "In this row alone the arm lifts the cape's edge on the RIGHT a little; the rest of the cape keeps its shape. The other arm does not move.",
      },
      note: "3행은 주먹을 머리 옆까지 들어 응원하는 동작입니다. 지난번에는 초록 배경을 요청했는데 자홍으로 왔고, 말하기 칸의 손 곁에 작은 호(동작 선)를 그려 왔습니다. 주먹 곁에 그런 선이 없는지, 망토가 칸마다 다른 모양으로 바뀌지 않는지도 봅니다.",
    }),
    // Asked on green, its first sheet came on magenta
    again({
      id: "blacksmith",
      ko: "대장장이",
      en: "BLACKSMITH",
      art: 28,
      have: `${SHEETS}npc-blacksmith.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the cap",
      look: "the blacksmith: a tan cloth cap, a full red-brown beard, grey sleeves rolled over bare forearms, a leather apron to the knees, a hammer held upright in the hand on the LEFT of the picture, a brown work glove on the hand on the RIGHT",
      held: {
        what: "the hammer",
        breath: "the hammer sinks with the hand that holds it",
        side: "the hammer upright before him in the far hand",
        back: "the hammer now at the RIGHT of the picture",
      },
      free: "the gloved hand, on the RIGHT of the picture",
      sway: "the beard and the apron's hem",
      act: {
        title: "HE WEIGHS HIS HAMMER IN HIS GLOVE",
        columns: [
          "the gloved hand comes up before the apron, palm up; the hammer starts to tip toward it.",
          "the hammer slanted across the chest, its head a hand's width over the glove; he looks down at it.",
          "the hammer's head lies in the glove, which has sunk 2 art pixels under its weight.",
          "the hammer's head lifted off the glove again, by half a hand's width.",
          "the hammer's head in the glove again, his eyelids half down, the head bent forward 2 art pixels: a content nod.",
          "the hammer tipping back upright, the glove off it, he looks up.",
          "the hammer almost upright at his side, the gloved hand almost down.",
        ],
        keep: "The hammer keeps one size and one length, its head never higher than his eyes. No anvil, no sparks.",
      },
      note: "3행은 망치 머리를 장갑 낀 손바닥에 두 번 얹어 무게를 가늠하는 동작입니다. 지난번에는 초록 배경을 요청했는데 자홍으로 왔고, 숨 내쉬기와 눈 감기 칸이 웅크린 자세라(얼굴이 1.4px 아래) 게임이 숨을 내쉬는 동안에만 깜빡입니다. 이번에 다리를 굽히지 않는지, 망치 길이가 칸마다 같은지도 봅니다.",
    }),
    // The PEDDLER of the fields. Its first sheet, on magenta as asked, lost
    // part of the pink potion to the key (pack-sheets.py `refill`), so green.
    // It came the old grid's mirror image (ui/Peddler.ts turns the two the
    // opposite ways) and is asked for as it came.
    again({
      id: "peddler",
      ko: "떠돌이 상인",
      en: "PEDDLER",
      art: 28,
      have: `${SHEETS}npc-peddler.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the bandana",
      look: "the travelling peddler, a boy: a red bandana knotted at the side, brown hair, blue eyes, a brown tunic, a big pack with a bedroll on his back, a small corked bottle of pink potion in the hand on the LEFT of the picture",
      held: {
        what: "the pack, the potion bottle",
        breath: "the pack and the bottle sink with the shoulders",
        side: "the bottle before him in the far hand, the pack behind him at the RIGHT",
        back: "the pack covers his back, the bottle at the RIGHT of the picture",
      },
      free: RIGHT_HAND,
      sway: "the bandana's knot",
      act: {
        title: "HE HOLDS HIS POTION UP TO THE LIGHT",
        columns: [
          "the bottle lifted to the height of his chin, at the LEFT.",
          "the bottle at the height of his eyes, beside his face, his eyes on it.",
          "the bottle tipped over to the LEFT, the potion inside staying level.",
          "the bottle tipped over to the RIGHT, the potion inside staying level.",
          "the bottle upright again, the eyelids half down, a pleased smile.",
          "the bottle back at the height of his chin, his eyes to the camera.",
          "the bottle almost back in its place before the shoulder.",
        ],
        keep: "The bottle stays corked and one size, beside his face and never in front of it. The other arm, the head and the pack do not move. No bubbles, no shine, no drops.",
      },
      note: "3행은 물약을 눈높이로 들어 좌우로 기울여 보는 동작입니다. 지난번에는 물약이 자홍 배경과 같은 색조라 키에 일부 지워져 패커 refill 로 되돌렸으니, 이번에는 초록을 요청합니다. 물약은 왼쪽, 짐은 오른쪽이라 옛 그림과 좌우 반대이고, 게임이 그 방향에 맞춰 뒤집으니 그대로인지 봅니다.",
    }),
  ];

  Object.assign(P, {
    npc,
    npcs,
  });
})();
