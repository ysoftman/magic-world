// Load order: after walk.js, whose `walker` makes the walk cards, and
// people-ways.js. The town's NPCs and the PEDDLER: a card of each standing
// (`id`), one walking (`id`-walk) and that walk one way a sheet (`id`-way-front,
// -back, -side).
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    CANVAS,
    FIGURE_SPACING,
    HERO_PLAN,
    IMAGE1_GAME,
    LIKE,
    NO_EFFECTS,
    SHEETS,
    WALK_H,
    background,
    bodyPlan,
    checkNote,
    image1Sheet,
    personWays,
    sheetLine,
    walker,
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
  //   eyes. The walk sheets' "about 2 art pixels" came in the hero's first front (7
  //   sheet px) and the TRAVELER's four rows (4 to 7), in part in the
  //   FISHER's, not in the FARMER's: so the breath is in art pixels, part by
  //   part, the head less than the shoulders.
  // - the BLACKSMITH's breath out came as a crouch, his blink with it, and the
  //   SHOP's with a foot put forward: so the feet stay (FEET), and the shut
  //   eyes are asked on both ends of the breath (blink, blink2).
  // - the talk raised a hand with the mouth, so the mouth could not open and
  //   shut by turns with idle: the hand's stand is held over four frames.
  // - a "!" by the SHOP's and the GUARD's talk, an arc by the ARENA's: see
  //   NO_MARKS and walk.js FIGURE_SPACING.
  // - "left hand" was read as the picture's left (the HUNTER's bow, the
  //   GAMBLER's and the PEDDLER's bottle are in their right hands), so every
  //   hand is named by the side of the picture, and in the side view as the
  //   near or the far one.
  //
  // IMAGE 2 is a pose guide of its own for each (scripts/prompt_guides/stand.py
  // and stand_<id>.py): the dummy of its walk card, dressed the same, in these
  // 28 frames. The words and the pictures say the same, so change them
  // together. It was the hero's walk sheet at first, for the layout and the size
  // alone, which left every pose here to the words. Not tried yet.
  //
  // The layout is 7x4: the five sheets asked for so (the hero's two, the
  // townsfolk's three) all came with their 28 frames in place. A row of four
  // across the canvas came 373 to 458 sheet px tall; here a figure is the
  // dummy's 200 (common.js WALK_H), and no coarser for it on a map: packed,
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

  // The first sheet gives the design alone; an attached sheet's poses are
  // copied too, so what of it is not to be is said.
  const REDO =
    "IMAGE 1 (attached) is this character's sprite sheet in the game now, 4 frames in one row. It is the design: keep its face, hair, clothes, props, colours, proportions and shading, as in its FIRST frame. Take no pose from it, nor its layout, its size, its pixel size or its background; a mark beside a raised hand there is no part of the character.";
  const AGAIN = image1Sheet(
    "Draw it again in the same design, drawing style, pixel density, size and layout (7 columns x 4 rows).",
  );
  // Of the dummy's own build and colours nothing is to come (walk.js
  // image2Dressed, BODY_IS_IMAGE1S).
  const poseGuide = (held) =>
    `IMAGE 2 (attached) is a pose guide in the very same layout, not a character: a dummy in grey stand-ins for what this character wears${held ? " and holds" : ""}, its own left arm and leg blue, its own right ones orange. Copy its layout, its size and its pose cell by cell: how low the shoulders and the head are, where each hand is and what its fingers do, how far the eyes and the mouth are open. A grey piece says only where a thing is and how far it reaches; its shape, colours and detail, and the build of the body, are IMAGE 1's. Take neither the dummy's blue, orange and grey nor its plain shapes and smooth lines.`;
  const NO_MARKS =
    'Nothing is drawn beside a figure: no "!" or "?", no speech marks, no strokes or arcs by a hand or a head, no sweat drop, no sparkle.';

  const columns = (list) =>
    list.map((what, i) => `Column ${i + 1}: ${what}`).join("\n");
  // `; the staff ...`, or nothing for one who holds nothing
  const also = (words) => (words ? `; ${words}` : "");

  // The design in a line with what is in its hands, and where those are: on the
  // walk sheet a hand's side changes with the way the character goes.
  const inHands = (c, holds, other) =>
    [
      c.look,
      c.held && `${c.held.look} in ${holds}`,
      c.glove && `${c.glove} on ${other}`,
    ]
      .filter(Boolean)
      .join(", ");

  // `look`: the design in a line, but for what is in its hands (`held.look`,
  // `glove`). `he`: its pronoun. `bg`: the background asked for, `was` the one
  // its received sheet stands on. `top`: what its height is measured from.
  // `views`: how it is seen from the front, the back and the side (walk.js
  // walker), its walk's rows and this sheet's fourth: no received picture shows
  // its side or its back, so both sheets are told the same.
  // `held`: what it holds in every frame (`what`), and that thing's place on
  // the ground (`rest`), at a breath out (`breath`), in the side view (`side`)
  // and from behind (`back`). `free`: the hand it talks with. `sway`: what
  // trails its body. `act`: its own act, a `title`, seven `columns` in the order
  // and the sense src/npcMotion.ts ACTS plays them, what stays as it is
  // (`keep`), a thing it has in that row alone (`prop`), and what of its
  // clothes goes with the arm there, for KEEP not to forbid it (`follows`).
  function npc(c) {
    const { held, act } = c;
    const design = c.redo ? REDO : c.have ? AGAIN : IMAGE1_GAME;
    const kept = held ? `, ${held.what}` : "";
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (an NPC who stands in one place), ${inHands(c, "the hand on the LEFT of the picture", "the hand on the RIGHT")}.`,
      design,
      poseGuide(held),
      // the HUNTER's first sheet draws an art pixel some 6 sheet px wide, which
      // at half its height would leave 32 of them
      `PIXELS: crisp fine pixel art: the standing character about ${LIKE.walk.fine} art pixels tall (an art pixel is about 3 px here), with an unbroken dark outline about one art pixel wide.`,
      `${bodyPlan(HERO_PLAN)}${act.prop ? ` The one exception is ${act.prop}, in row 3 alone.` : ""}`,
      "VIEW: rows 1 to 3 face the camera, turned a little (3/4) to the LEFT of the picture, as IMAGE 1 stands. Row 4 is turned as it says. Not top-down, not isometric. LEFT and RIGHT are always the picture's, never the character's own.",
      "",
      sheetLine("7 columns x 4 rows of frames, one action in each row"),
      `SIZE: one scale for every frame, never zoomed in or out. Standing, the character is as tall as the dummy in IMAGE 2: about ${WALK_H} px on a ${CANVAS} canvas, from the top of ${c.top} to the soles (scale it up with a larger canvas). Nothing is ever raised above ${c.top}, and an arm or a prop reaches out to a side by no more than a hand's length.`,
      `FEET: in every row both feet stand flat on one level line, the character centred over them. In rows 1 to 3 the feet stay in the very same place and are drawn the same in all 21 frames: no step, no lifted heel, no crouch.${held?.rest ? ` ${held.rest}` : ""}`,
      FIGURE_SPACING,
      `${background(c.bg)}${c.redo && c.was !== c.bg ? ` IMAGE 1 stands on ${COLOUR[c.was]}; this sheet does not: its background is ${COLOUR[c.bg]}, ${c.bg}.` : ""}`,
      `${NO_EFFECTS} ${NO_MARKS}`,
      "",
      "ROWS, top to bottom. Draw row 1, column 1 first. Every other frame of rows 1 to 3 is that same drawing with only what its column names changed.",
      "",
      "Row 1, BREATHING AND BLINKING. Columns 1 to 4 are one slow breath that loops: column 4 leads straight back into column 1, and none of columns 2 to 4 is column 1 drawn again.",
      columns([
        "standing at ease, breathed in: the chest full, the shoulders at their highest, the eyes open, the mouth closed.",
        "breathing out: the shoulders, the chest and both arms 2 art pixels lower than in column 1, the head 1 lower.",
        `breathed out, the lowest: the shoulders, the chest and both arms 3 art pixels lower than in column 1, the head 2 lower, the chest flatter${also(held?.breath)}. The face is drawn as in column 1.`,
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
      "Row 4, TURNED TO THE SIDE AND TO THE BACK, standing, as tall as in row 1. IMAGE 1 has no such view: it is the same design, the whole body seen from there and not the head alone.",
      `Seen from the side, columns 1 to 5: ${c.views.side("the LEFT", "the RIGHT")}${held ? ` ${held.side}` : ""}`,
      `Seen from behind, columns 6 and 7: ${c.views.back}${held ? ` ${held.back}` : ""}`,
      columns([
        "side view, the face, the chest and the feet pointing LEFT, turned a little to the camera (one eye shows), breathed in, the near arm at rest, the mouth closed.",
        "column 1 again breathed out: the shoulders and the arms 3 art pixels lower, the head 2.",
        "column 1 again with the eyes closed.",
        "column 1 again talking: the near hand raised before the chest, the mouth open.",
        "column 4 again with the mouth closed.",
        "seen straight from behind, breathed in: the back of the head, no face.",
        "column 6 again breathed out: the shoulders and the arms 3 art pixels lower, the head 2.",
      ]),
      "",
      `KEEP: it is one character drawn 28 times. The head, the face, the hair, the clothes${kept} and their colours keep one size and one shape in every frame of a row. The hair and the clothes hang as in column 1, on the same side; only the ends of ${c.sway} may move, by 1 or 2 art pixels at the most${also(act.follows)}.`,
      `CHECK before finishing: 28 separate figures, 7 in each of 4 rows, and nothing drawn beside any of them. In rows 1 to 3 both feet are in the same place in all 21 frames. Row 1, column 3 is plainly lower than column 1. In row 2, columns 2 to 5 differ in the mouth and the eyelids alone. In row 4 the face points LEFT in columns 1 to 5 and is not seen in columns 6 and 7.`,
    ].join("\n");
    return {
      id: c.id,
      group: "마을 NPC",
      ko: c.ko,
      en: c.en,
      ref: c.have,
      style: `refs/stand-guide-${c.id}.png`,
      styleLabel: "이 사람의 자세 안내",
      have: c.have,
      file: fileName(newSheet(c)),
      redo: c.redo,
      note: c.note ?? "",
      frames: FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "7x4",
        height: `${WALK_H}px`,
        // as tall as its old grid (`art`: half its px on a map)
        game: `맵 약 ${c.art * 2}px`,
        bg: c.bg,
      },
      sheet,
    };
  }

  // what each of the eight's notes says before and after its own
  const NOTE_WHY =
    "지금 게임의 시트(한 줄 네 칸)는 숨 쉬는 움직임이 작고 말할 때 입을 여닫지 못해, 주인공 걷기 시트와 같은 7열 x 4행으로 새로 뽑습니다. 1행 숨 네 칸과 눈 감기 세 칸, 2행 말하기, 3행 고유 동작, 4행 왼쪽 옆모습과 뒷모습입니다(오른쪽은 뒤집어 씁니다). 그림 1 은 지금 시트(디자인만)이고, 그림 2 는 이 사람의 옷과 든 물건을 회색으로 입힌 인형이 같은 28칸을 하는 자세 안내(배치·자세·크기만)입니다. 4행은 받은 그림이 없는 모습이라 보이는 것을 문구로 적었습니다.";
  const NOTE_CHECK =
    "받으면 28칸이 서로 떨어져 있고 칸마다 자세가 그림 2 와 같은지, 인형의 회색·파랑·주황이 그대로 오지 않았는지, 1행 1~4칸에서 어깨와 머리가 실제로 오르내리는지, 1~3행의 발이 같은 자리인지, 2행 2~5칸이 입과 눈만 다른지, 칸 곁에 '!' 같은 표시가 없는지, 4행이 1행과 같은 키로 왼쪽을 보고 뒷모습에 얼굴이나 앞쪽 옷이 나오지 않는지 봅니다.";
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

  // The walk, on the layout and in the steps of every walker's (walk.js). The
  // received row of four has no side and no back, and whole it would lend the
  // walk its raised hand, so IMAGE 1 is its stand alone, drawn large
  // (scripts/sprite-prompt-refs.py npc_design).
  // Three things the hero's and the GOBLIN's walks came with (2026-12-26,
  // Antigravity's generator) are met here: what the bare dummy does not wear was
  // gone from the walking frames, so each has a dummy dressed as it is
  // (walk.js image2Dressed); columns 5 to 7 mirrored what it wears to the other
  // side (`worn` and `views`, by row); and the body took the dummy's build
  // (BODY_IS_IMAGE1S). No NPC's walk has been drawn yet.
  // All are asked as tall as the dummy: a row of the guide has room for 200 px
  // and the gap, and the game's size is the packer's.
  const walkFile = (c) => c.have.replace(/\.png$/, "-walk.png");
  const onFoot = (c) => {
    const walk = {
      ...c.walk,
      id: `${c.id}-walk`,
      guide: c.id,
      he: c.he,
      views: c.views,
      group: "마을 NPC",
      ko: `${c.ko} · 걷기`,
      name: c.ko,
      en: c.en,
      role: "an NPC walking on a map in its four directions",
      art: c.art,
      ref: `refs/npc-${c.id}-design.png`,
      refLabel: "서 있는 한 칸을 크게 뽑은 그림(디자인만 따름)",
      file: fileName(walkFile(c)),
      bg: c.bg,
      look: inHands(c, "one hand", "the other"),
      note: `지금은 걷는 그림이 없어 새로 뽑는 시트입니다. 배치는 주인공·마을 사람의 걷기와 같습니다(위에서부터 아래·위·오른쪽·왼쪽, 행마다 서 있기 1칸 + 걷기 6칸). 그림 1 은 지금 시트의 서 있는 첫 칸만 크게 뽑은 것이고, 그림 2 는 이 사람의 옷과 든 물건을 회색으로 입힌 인형의 걸음 자세 안내입니다(회색은 자리와 길이만 뜻합니다). 지금 시트에는 옆모습과 뒷모습이 없어 이 디자인을 돌려 그리게 했고, 통째로 첨부하면 손을 든 말하기 칸까지 따라 그릴 수 있어 첨부하지 않습니다. 받은 그림은 art-src/sheets/${fileName(walkFile(c))} 로 저장합니다. ${fileName(c.have)} 와 ${fileName(newSheet(c))} 는 덮어쓰지 않습니다. ${checkNote(c.walk.loose)} 더 볼 것: ${c.walk.note}, 걷는 칸이 1열보다 홀쭉하거나 다리가 길지 않은지, 안내 그림의 회색 옷이나 물건이 회색 그대로 오지 않았는지.`,
    };
    return [walker(walk), ...personWays(walk)];
  };
  const npcCards = (c) => [again(c), ...onFoot(c)];
  const RIGHT_HAND = "the empty hand, on the RIGHT of the picture";

  const npcs = [
    npcCards({
      id: "elder",
      ko: "장로",
      en: "ELDER",
      art: 29,
      have: `${SHEETS}npc-elder.png`,
      was: GREEN,
      bg: GREEN,
      top: "the hair",
      he: "he",
      views: {
        front:
          "the long white beard lies on the chest, its tip just over the belt, the long hair shows on BOTH sides of the neck, and the purple robe hangs open over the lavender front, its two bronze edges straight down to the hem.",
        back: "the long hair, white over grey, falls to the shoulders and the purple robe covers the whole back in one piece down to the shoes, a bronze band along its hem and round both cuffs. No face, beard, belt or lavender front is seen on the back.",
        side: (fore, aft) =>
          `the beard hangs before the chest on ${fore}, the long hair behind the neck on ${aft}; the robe hangs evenly round the legs down to the shoes, a narrow strip of the lavender front on ${fore}, the wide near sleeve with its bronze cuff drawn over it.`,
      },
      look: "the village elder, an old man: white hair, bushy brows, a long white beard, a purple robe over a lavender front with bronze trim",
      held: {
        look: "a wooden staff with a curled head",
        what: "the staff",
        rest: "The staff stands upright on that line beside them and never moves or tilts in rows 1 to 3; the hand slides on it.",
        breath: "the staff stays where it was, the hand lower on it",
        side: "The staff stands upright before him in the far hand.",
        back: "The staff is now at the RIGHT of the picture.",
      },
      free: RIGHT_HAND,
      sway: "the beard and the sleeves",
      act: {
        title: "HE STROKES HIS BEARD AND NODS",
        columns: [
          "the empty hand on the RIGHT comes up before the belt, the elbow bent close to his side, the palm to the chest, the fingers loose; the head level, the eyes open.",
          "the hand round the top of the beard, just under the mouth, the thumb on one side of it and the fingers on the other; the elbow out to the RIGHT at the height of the chest, the wide sleeve hanging from the wrist; the eyes open.",
          "the same grip halfway down the beard, the elbow lower; the eyelids half down, the head bent forward 1 art pixel.",
          "the grip at the beard's tip, just over the belt, the elbow at his side; the eyes closed, the head bent forward 3 art pixels, the lowest of the row: a slow nod.",
          "the beard let go; the hand open before the chest beside its tip, the palm up; the head up again, the eyes open.",
          "the hand lower, beside the belt, the elbow opening, the fingers half closed; the eyes ahead.",
          "the hand beside the hip, a hand's width short of its place in row 1, loosely closed.",
        ],
        keep: "The mouth stays closed. The beard keeps its length and its shape under the hand, its tip never pulled aside; the staff and the arm that holds it do not move.",
        follows: "in row 3 the sleeve on the RIGHT goes with the arm as well",
      },
      note: "3행은 빈손으로 수염을 쓸어내리며 끄덕이는 동작입니다. 지난 시트는 숨 내쉬기가 어깨가 아니라 눈가만 바뀌어 왔습니다. 지팡이가 1~3행에서 땅에 선 채 움직이지 않는지도 봅니다(발 곁에 서 있어 흔들리면 몸 전체가 밀립니다).",
      walk: {
        same: "white hair, brows and beard, face, purple robe, lavender front, shoes and staff",
        worn: {
          what: "the robe and the staff",
          first: "the purple robe and the wooden staff",
        },
        gait: "an old man's slow, even walk with short steps",
        manner:
          "Each shoe is lifted low and set down softly under the hem, his weight settling on it; the free arm swings in its wide sleeve, the chin level.",
        sway: "The beard, the hair and the robe's hem",
        kept: "the robe",
        skirt: "robe",
        held: {
          what: "the wooden staff",
          how: "It is carried upright, as long as in IMAGE 1, its curled head beside his own, its lower end a little above the ground and clear of the feet: never planted, tilted or swung.",
        },
        loose: "수염·머리·로브 자락",
        note: "지팡이가 1행에서 왼쪽, 2행에서 오른쪽, 3·4행에서 몸 앞에 있고 5~7열에서 반대편으로 옮겨 가지 않는지, 로브가 무릎을 가려도 자락 아래로 두 발이 번갈아 보이는지",
      },
    }),
    npcCards({
      id: "shop",
      ko: "상점 주인",
      en: "SHOP",
      art: 28,
      have: `${SHEETS}npc-shop.png`,
      was: GREEN,
      bg: GREEN,
      top: "the hair",
      he: "she",
      views: {
        front:
          "the wavy brown hair falls to the waist on BOTH sides of the body, as full on one side as on the other; the lavender hairband lies across the top of the head, the blue bow sits at the neck, and the white apron with its frilled hem covers the front of the blue dress, whose skirt shows left and right of it and under it.",
        back: "the wavy brown hair covers the whole back down to the waist, the lavender hairband across the top of the head; below the hair the blue skirt flares evenly to both sides, a white line along its hem, a puffed sleeve and a white cuff at each side. No face, no bow and no apron front are seen on the back.",
        side: (fore, aft) =>
          `the hair hangs down her back to the waist, all of it on ${aft}, the near ear out of it, the hairband over the top of the head; the white apron is on ${fore} alone, the blue skirt behind it, and the near arm with its puffed blue sleeve and white cuff is drawn over both.`,
      },
      look: "the shop girl: long wavy brown hair with a lavender hairband, a blue dress with puffed sleeves, a white apron, brown shoes, empty hands",
      free: "the hand on the RIGHT of the picture",
      sway: "the hair and the skirt",
      act: {
        title: "SHE WAVES TO A PASSER-BY",
        columns: [
          "the hand on the RIGHT comes up before the waist of the apron, the elbow bent close to her side, the fingers loose; the mouth closed, the eyes open.",
          "the forearm upright, the elbow low at her side, the hand open beside her cheek, its palm to the camera, the fingers straight up and together; a smile with the mouth closed, the eyes open.",
          "the forearm as in column 2, the hand tipped over to the RIGHT at the wrist, the fingertips away from her face; the smile kept.",
          "the forearm as in column 2, the hand tipped over to the LEFT at the wrist, the fingertips toward her face; the smile kept.",
          "the hand tipped over to the RIGHT as in column 3, the eyes closed in a happy smile.",
          "the hand on its way down before the chest, the palm turned in, the fingers half closed; the eyes open, the smile smaller.",
          "the hand beside the skirt, a hand's width short of its place in row 1, loosely closed; the mouth as in row 1.",
        ],
        keep: "She waves from the wrist, the hand in front of her hair and never out past it; the head, the hair and the other arm do not move. No strokes beside the waving hand.",
      },
      note: "3행은 뺨 옆에서 손을 흔드는 동작입니다. 지난 시트는 숨 내쉬기 칸이 발을 내디딘 그림으로 왔고, 말하기 칸은 든 손 곁에 노란 '!' 를 그려 와서 패커가 떼고 넣었습니다(bare). 흔드는 손 곁에 선이 없는지도 봅니다.",
      walk: {
        same: "long wavy brown hair, lavender hairband, face, blue dress, white apron and brown shoes",
        worn: {
          what: "the dress and the long hair",
          first: "the blue dress, the white apron and the long wavy hair",
        },
        gait: "a shop girl's light, lively walk with short, clear steps",
        manner:
          "Each shoe is set down lightly and lifted at once, the knees soft under the skirt; the arms swing freely from the puffed sleeves, the hands open, the head high.",
        sway: "The hair and the dress's hem",
        kept: "the dress and the apron",
        skirt: "dress",
        loose: "긴 머리·치마·앞치마",
        note: "긴 머리가 1행에서 양쪽에 같은 부피로 있고 2행에서 등을 덮는지, 앞치마가 2행에 나오지 않는지, 말하기 칸에 그렸던 노란 '!' 같은 표시가 없는지",
      },
    }),
    npcCards({
      id: "guard",
      ko: "경비병",
      en: "GUARD",
      art: 30,
      have: `${SHEETS}npc-guard.png`,
      was: GREEN,
      bg: GREEN,
      top: "the plume",
      he: "he",
      views: {
        front:
          "the helmet covers the head down to the brows, its slotted visor pushed up over the forehead, a gold disc at each side of it, a few locks of brown hair under its rim; the red plume stands on the middle of its top and falls a little to the RIGHT; a round plate lies on each shoulder, a layered one on each hip, the gold buckle in the middle of the belt.",
        back: "the round steel back of the helmet and its flared neck guard hide the hair, the red plume falls down the middle of it; the back plate and the hip plates are steel blue edged in gold, the dark brown belt between them. No face, no visor and no buckle are seen on the back.",
        side: (fore, aft) =>
          `the red plume trails from the top of the helmet on ${aft}, the slotted visor juts out over the brow on ${fore}, its gold disc on the near side of the helmet; the round near shoulder plate lies over the near arm, the layered hip plate over the thigh.`,
      },
      look: "the town guard, a knight: a steel-blue helmet with a red plume, open at the face, steel-blue plate armour edged in gold, a dark brown belt with a gold buckle",
      held: {
        look: "a short spear",
        what: "the spear",
        rest: "The spear stands upright on that line beside them and never moves or tilts in rows 1 to 3; the hand slides on it.",
        breath: "the spear stays where it was, the hand lower on it",
        side: "The spear stands upright before him in the far hand.",
        back: "The spear is now at the RIGHT of the picture.",
      },
      free: RIGHT_HAND,
      sway: "the plume",
      act: {
        title: "HE SALUTES",
        columns: [
          "the empty hand on the RIGHT leaves his side, the elbow bending, the fist opening at the height of the belt; the head level, the eyes ahead.",
          "the hand before the chest plate on its way up, the fingers straight and together, the palm down, the elbow still low.",
          "the salute: the hand flat at the edge of the helmet beside his eye, covering the gold disc there, the palm down, the wrist straight, the elbow out to the RIGHT at the height of the shoulder; the chin up 1 art pixel, the eyes open.",
          "the salute held, the hand still at the helmet's edge; the head bent forward 2 art pixels and the hand with it, the eyelids half down: a short nod.",
          "the head up again, the eyes open; the hand still flat, a hand's width off the helmet and a little lower.",
          "the hand before the belt on its way down, the elbow back at his side, the fingers closing.",
          "the hand beside the hip plate, a hand's width short of its place in row 1, half closed.",
        ],
        keep: "The mouth stays closed. The spear and the arm that holds it do not move in this row.",
      },
      note: "3행은 투구 챙에 손을 대는 경례입니다. 지난 시트는 말하기 칸의 노란 '!' 를 패커가 떼었고(bare), 투구 곁·다리 사이·창 곁에 남은 초록 얼룩을 지웠습니다(key_hue). 그런 짙은 초록 얼룩이 없는지, 창이 1~3행에서 땅에 선 채 움직이지 않는지도 봅니다(발 곁에 서 있어 흔들리면 몸 전체가 밀립니다).",
      walk: {
        same: "helmet, red plume, face, steel-blue plates with their gold edges, dark brown belt, boots and spear",
        worn: {
          what: "the helmet, its plume and the spear",
          first: "the helmet with its red plume and the short spear",
        },
        gait: "a guard's steady round with firm, even steps",
        manner:
          "Each armoured boot comes down on its heel, then flat under his whole weight; the shoulders stay square, the free arm swings in a short, even arc.",
        sway: "The feathers of the plume",
        kept: "the helmet and the plates",
        held: {
          what: "the short spear",
          how: "It is carried upright, as long as in IMAGE 1, its point beside the helmet and never above the plume, its lower end a little above the ground and clear of the feet: never planted, tilted or swung.",
        },
        loose: "깃털·투구·갑옷 판",
        note: "창이 1행에서 왼쪽, 2행에서 오른쪽, 3·4행에서 몸 앞에 있고 5~7열에서 반대편으로 옮겨 가지 않는지, 창 길이가 칸마다 같은지, 창과 다리 사이에 지난 시트처럼 짙은 초록 얼룩이 없는지",
      },
    }),
    // Its cloak is green, so on magenta, as its first sheet came
    npcCards({
      id: "hunter",
      ko: "사냥꾼",
      en: "HUNTER",
      art: 29,
      have: `${SHEETS}npc-hunter.png`,
      was: MAGENTA,
      bg: MAGENTA,
      top: "the hood",
      he: "he",
      views: {
        front:
          "the green hood covers the head, blond hair over the brow, a pointed ear out at each side; the cloak is closed by the gold clasp at the neck and hangs behind the body to the calves, a green edge of it on BOTH sides of the hips, as wide on one side as on the other; the white fletching shows over the shoulder on the RIGHT, the gold buckle is in the middle of the belt.",
        back: "the green hood and cloak cover the head and the whole back down to the calves and flare evenly to both sides, a hand just past each edge, the tip of an ear at each side; the leather quiver lies on the cloak, its white fletching over the shoulder on the LEFT. No face, no clasp and no belt are seen on the back.",
        side: (fore, aft) =>
          `the cloak hangs from the shoulders down his back to the calves, all of it on ${aft}, the quiver with its white fletching over it behind the neck; the blond hair is over the brow on ${fore}, the near pointed ear out of the hood, the near arm in its leather bracer and both legs clear of the cloak.`,
      },
      look: "the hunter, an elf archer: blond hair, pointed ears, blue eyes, a green hood and cloak, a leather tunic, white-fletched arrows behind the shoulder",
      held: {
        look: "a wooden bow",
        what: "the bow",
        // its lower tip hangs 2 px over the soles, so sinking 9 with the hand it
        // went under the feet
        rest: "The bow's lower tip stays above that line in every frame, never under it.",
        breath: "the bow stays where it was, the hand lower on it",
        side: "The bow is upright before him in the far hand.",
        back: "The bow is now at the RIGHT of the picture.",
      },
      free: RIGHT_HAND,
      sway: "the cloak's hem",
      act: {
        title: "HE TRIES HIS BOWSTRING",
        columns: [
          "the bow brought in from the LEFT to before the shoulder and beginning to lean, its upper end to the LEFT, the elbow bending; the other hand leaves his side; the head bent toward the bow 1 art pixel.",
          "the bow slanted across the chest, held where row 1 holds it, leaning about 35 degrees: its upper end past the edge of the hood on the LEFT, under the ear, its lower end before the leg on the RIGHT; two fingers of the other hand, come in from the RIGHT, hooked on the string just above the bow hand, both elbows bent; his eyes down on them.",
          "the bow slanted as in column 2; the string drawn up to the RIGHT by a hand's width into a shallow V, the two fingers under the chin, the bow bending a little, the drawing elbow out to the RIGHT at the height of the chest; the LEFT eye shut, the other on the bow.",
          "the string let go, one straight line again, the bow unbent and slanted as in column 2; that hand open beside the chest, the fingers spread; both eyes open.",
          "the bow still slanted across the chest; the head up again, his eyes to the camera, a small smile with the mouth closed; the other hand at the height of the belt, half closed.",
          "the bow on its way back to the LEFT, before the shoulder, leaning half as far; the other hand lower, beside the belt; the mouth as in row 1.",
          "the bow almost upright, 2 art pixels short of its place in row 1, the other hand almost down at his side.",
        ],
        keep: "No arrow is laid on the string. The bow keeps one length, its string one thin line from tip to tip. It only ever leans to the LEFT and passes beside the face, over the hood: both eyes and the mouth are in plain sight in all seven columns, and only the drawn string of column 3 crosses the cheek.",
      },
      note: "3행은 활을 앞으로 들어 시위를 조금 당겼다 놓는 동작입니다(화살은 없습니다). 망토가 초록이라 자홍 배경을 씁니다. 활 끝과 망토 자락이 발 높이까지 내려와, 지난 시트는 발이 아니라 머리를 기준으로 세웠습니다. 활 길이가 칸마다 같은지, 숨 칸에서 활 아래 끝이 발밑으로 내려가지 않는지도 봅니다.",
      walk: {
        same: "blond hair, pointed ears, face, green hood and cloak, leather tunic, boots, arrows and bow",
        worn: {
          what: "the cloak, the arrows and the bow",
          first: "the green cloak, the quiver and the wooden bow",
        },
        cape: "cloak",
        gait: "a hunter's light, quiet walk with clear steps",
        manner:
          "Each boot rolls down softly from heel to toe, the knees springy; the shoulders hardly move, and the free arm swings close to the body.",
        sway: "The cloak and the hair",
        kept: "the hood, the quiver and the tunic",
        held: {
          what: "the wooden bow",
          how: "It is carried upright, as long as in IMAGE 1, its lower tip above the ankles and clear of the feet, its string one thin line from tip to tip: never drawn, tilted or swung.",
        },
        loose: "망토·두건",
        note: "활이 1행에서 왼쪽, 2행에서 오른쪽, 3·4행에서 몸 앞에 있고 5~7열에서 반대편으로 옮겨 가지 않는지, 화살 깃이 1행에서 오른쪽 어깨·2행에서 왼쪽 어깨 위인지, 망토가 걷는 칸에서 사라지지 않는지",
      },
    }),
    // Asked on green, its first sheet came on magenta, and the key took part
    // of its violet eyes (pack-sheets.py `refill`)
    npcCards({
      id: "gambler",
      ko: "도박꾼",
      en: "GAMBLER",
      art: 30,
      have: `${SHEETS}npc-gambler.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the hat",
      he: "she",
      views: {
        front:
          "the wide gold-edged brim of the hat reaches out over both shoulders, its bent tip hangs to the RIGHT and the square gold buckle is on its pink band; the wavy hair falls to the waist on BOTH sides, a gem clasps the collar at the neck, and the purple coat hangs open to the calves, a gold-edged side of it left and right of the legs, the belt and the short skirt between them.",
        back: "the bent tip of the hat hangs to the LEFT and its pink band has no buckle; the wavy hair falls down the back to the waist, and the purple coat covers the back under it to the calves, gold trim along its hem. No face, no gem, no belt and no skirt are seen on the back.",
        side: (fore, aft) =>
          `the bent tip of the hat hangs on ${aft}, the hair and the coat with it, down her back; the brim is as wide as from the front; the belt, the short skirt and both legs show in the open front of the coat on ${fore}, and the wide near sleeve is drawn over it.`,
      },
      look: "the gambler, a young witch: a tall purple pointed hat with a pink band, wavy light-brown hair, violet eyes, a purple coat with gold trim",
      held: {
        look: "a small corked potion bottle",
        what: "the potion bottle",
        breath: "the bottle sinks with the hand that holds it",
        side: "The bottle is before her in the far hand.",
        back: "The bottle is at the RIGHT of the picture, half hidden by the coat.",
      },
      free: RIGHT_HAND,
      sway: "the hair and the coat's hem",
      act: {
        title: "SHE FLIPS A COIN",
        prop: "one gold coin",
        columns: [
          "the hand on the RIGHT comes up before the belt in a loose fist, the coin hidden in it, the elbow close to her side; the eyes ahead.",
          "the hand open before the RIGHT side of the chest, the palm up, the gold coin lying on it; her eyes down on it.",
          "the coin tossed, a hand's width over the open hand, its round face to the camera; her eyes on it.",
          "the coin at its highest, level with her mouth, over the hair on the RIGHT of her face, turned nearly edge-on (a narrow oval), the open hand waiting where it was; her eyes on it.",
          "the coin falling, just over the open hand, its round face to the camera again; her eyes follow it down.",
          "the hand closed on the coin before the chest, the knuckles to the camera; a small smile with the mouth closed, one eye shut in a wink.",
          "the hand almost down at her side, half closed, no coin to be seen; both eyes open, the mouth as in row 1.",
        ],
        keep: "The coin is one round gold coin a little wider than her eye (about 14 px), with the same dark outline, always in front of her hair or her coat and never over the background. The hat, the head and the bottle do not move.",
      },
      note: "3행은 동전 튕기기입니다. 동전은 디자인에 없던 소품이라 3행에만 나와야 하고, 머리카락이나 코트 앞을 벗어나지 않아야 합니다. 지난번에는 초록 배경을 요청했는데 자홍으로 와서 보라 눈이 키에 반쯤 지워졌고 패커 refill 로 되돌렸습니다. 이번에도 초록을 요청합니다. 또 자홍으로 오면 다시 뽑는 편이 낫습니다.",
      walk: {
        same: "hat, wavy light-brown hair, violet eyes, face, purple coat, belt, boots and potion bottle",
        worn: {
          what: "the hat, the coat and the bottle",
          first: "the tall purple hat and the potion bottle",
        },
        gait: "an easy, unhurried stroll with short, clear steps",
        manner:
          "Her weight sinks loosely into each step, the passing knee coming through the open coat; the free arm swings slackly in its wide sleeve, the hat stays level.",
        sway: "The hair, the tip of the hat and the coat",
        kept: "the hat, the belt and the bottle",
        held: {
          what: "the small corked potion bottle",
          how: "It is held upright beside the chest, corked and one size, the pink potion in it level; from behind it shows past the elbow. Never raised, tilted or swung.",
        },
        loose: "모자 끝·머리·코트",
        note: "물약이 1행에서 왼쪽, 2행에서 오른쪽, 3·4행에서 몸 앞에 있고 5~7열에서 반대편으로 옮겨 가지 않는지, 모자챙 폭이 칸마다 같고 옆 칸과 닿지 않는지, 배경이 초록으로 왔는지(지난번에는 자홍으로 와서 보라 눈이 지워졌으니 또 그러면 다시 뽑는 편이 낫습니다)",
      },
    }),
    // Asked on green, its first sheet came on magenta
    npcCards({
      id: "arena",
      ko: "투기장 주인",
      en: "ARENA",
      art: 29,
      have: `${SHEETS}npc-arena.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the hair",
      he: "he",
      views: {
        front:
          "the blue cape lies over both shoulders and both upper arms, a short layer over the long one, closed by the gold clasp at the neck, and hangs open to the calves, a gold-edged side of it on BOTH sides of the body, as wide on one side as on the other; between them the blue tunic, the belt and the dark trousers, a hand just inside each edge. A pointed ear is out of the hair at each side.",
        back: "the blue cape covers the whole back from the neck to the calves and flares evenly to both sides, its short layer over the shoulders, gold trim along both hems, a hand just past each edge, the boots under it, the tip of a pointed ear at each side of the fluffy hair. No face, no clasp and no belt are seen on the back.",
        side: (fore, aft) =>
          `the cape hangs from the shoulders down his back to the calves, all of it on ${aft}, its short layer round the near shoulder; the front of the tunic, the belt, the near arm and both legs are clear of it on ${fore}, the near pointed ear out of the hair.`,
      },
      look: "the arena master, a young noble: fluffy blond hair, pointed ears, a blue cape with gold trim and a gold clasp, a blue tunic, dark trousers, brown boots, empty hands",
      free: "the hand on the RIGHT of the picture",
      sway: "the cape's hem",
      act: {
        title: "HE CHEERS THE FIGHTERS ON WITH A FIST",
        columns: [
          "the hand on the RIGHT comes out from under the cape before the belt and closes into a fist, the elbow still covered; the eyes ahead.",
          "the fist before the chest, the knuckles to the camera, the elbow bent at his side, the cape's edge over the forearm; the mouth closed.",
          "the fist raised beside his ear, the forearm upright, the elbow at the height of the chest; a confident grin with the mouth closed.",
          "the fist at its highest, level with his brow, the elbow out to the RIGHT at the height of the shoulder; the chin up 1 art pixel, the mouth open in a cheer.",
          "the fist pulled down to the shoulder, the elbow back at his side; the mouth closed, the head bent forward 2 art pixels: a firm nod, the eyes open.",
          "the fist before the belt, opening, the palm to the body; the head up again.",
          "the hand almost back under the cape, the fingertips alone seen at its edge; the face as in row 1.",
        ],
        keep: "In this row alone the cape's half on the RIGHT goes with that arm: in columns 3 and 4 it hangs from the raised elbow, in column 5 its edge lies behind the elbow, in column 7 over the hand; the rest of the cape keeps its shape. The other arm does not move.",
        follows:
          "in row 3 the cape's half on the RIGHT goes with the arm as well",
      },
      note: "3행은 주먹을 머리 옆까지 들어 응원하는 동작입니다. 지난번에는 초록 배경을 요청했는데 자홍으로 왔고, 말하기 칸의 손 곁에 작은 호(동작 선)를 그려 왔습니다. 주먹 곁에 그런 선이 없는지, 망토가 칸마다 다른 모양으로 바뀌지 않는지도 봅니다.",
      walk: {
        same: "fluffy blond hair, pointed ears, face, blue cape and tunic, gold clasp, belt, dark trousers and brown boots",
        worn: {
          what: "the cape and its gold trim",
          first: "the long blue cape",
        },
        cape: "cape",
        gait: "a young noble's proud, easy walk with clear steps",
        manner:
          "Each boot is set down on its heel with the back straight and the chin level, the weight rolling smoothly over it; the hands swing evenly at the cape's edges and never throw it open.",
        sway: "The hair and the cape",
        kept: "the tunic, the belt and the clasp",
        loose: "망토·머리",
        note: "망토가 걷는 칸에서 사라지거나 5~7열에서 반대쪽으로 넘어가지 않는지, 1행에서 양쪽에 같은 폭으로 보이는지, 손 곁에 동작 선이 없는지",
      },
    }),
    // Asked on green, its first sheet came on magenta
    npcCards({
      id: "blacksmith",
      ko: "대장장이",
      en: "BLACKSMITH",
      art: 28,
      have: `${SHEETS}npc-blacksmith.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the cap",
      he: "he",
      views: {
        front:
          "the tan cap covers the head down to the hair over the brows, its knot behind the ear on the RIGHT; the full red-brown beard lies on the chest, and the leather apron hangs from two brass buckles over the grey shirt down to the knees, the dark trousers and both boots under it. The glove is on the hand on the RIGHT.",
        back: "the knot of the cap sits at the back of the head, red-brown hair under it; the back shows the grey shirt, the leather straps of the apron over it and the dark trousers below. No face, no beard and no apron front are seen on the back. The glove is on the hand on the LEFT.",
        side: (fore, aft) =>
          `the beard is on ${fore}, the knot of the cap on ${aft}; the apron covers the front of the body alone, on ${fore}, a strap of it over the near shoulder, the grey shirt and the dark trousers seen behind it. The glove is on the NEAR hand, under a bare forearm and a rolled sleeve.`,
      },
      look: "the blacksmith: a tan cloth cap, a full red-brown beard, grey sleeves rolled over bare forearms, a dark leather band on the hammer hand's wrist, a leather apron to the knees",
      glove: "a brown work glove",
      held: {
        look: "a hammer held upright",
        what: "the hammer",
        breath: "the hammer sinks with the hand that holds it",
        side: "The hammer is upright before him in the far hand.",
        back: "The hammer is now at the RIGHT of the picture.",
      },
      free: "the gloved hand, on the RIGHT of the picture",
      sway: "the beard and the apron's hem",
      act: {
        title: "HE WEIGHS HIS HAMMER IN HIS GLOVE",
        columns: [
          "the gloved hand on the RIGHT comes up before the apron, palm up, the elbow at his side; the hammer starts to tip toward it, the grip where it was; the eyes ahead.",
          "the hammer slanted across the chest, the handle rising from the hand on the LEFT, its head a hand's width over the open glove; he looks down at it, the head bent 1 art pixel.",
          "the hammer's head lies in the glove before the apron, the handle nearly level; the glove and its forearm have sunk 2 art pixels under the weight; his eyes on it.",
          "the hammer's head lifted off the glove again by half a hand's width, the glove open under it, back up at its height in column 2; his eyes on it.",
          "the hammer's head in the glove again as in column 3, the fingers closed round it; the eyelids half down, the head bent forward 2 art pixels: a content nod.",
          "the hammer tipping back upright to the LEFT, the glove off it, open before the apron; the head up, his eyes to the camera.",
          "the hammer almost upright, a hand's width short of its place in row 1; the gloved hand almost down at his side, half closed.",
        ],
        keep: "The hammer keeps one size and one length, its head never higher than his eyes, the hand on its handle never sliding. No anvil, no sparks.",
      },
      note: "3행은 망치 머리를 장갑 낀 손바닥에 두 번 얹어 무게를 가늠하는 동작입니다. 지난번에는 초록 배경을 요청했는데 자홍으로 왔고, 숨 내쉬기와 눈 감기 칸이 웅크린 자세라(얼굴이 1.4px 아래) 게임이 숨을 내쉬는 동안에만 깜빡입니다. 이번에 다리를 굽히지 않는지, 망치 길이가 칸마다 같은지도 봅니다.",
      walk: {
        same: "tan cap, red-brown hair and beard, face, grey sleeves, leather apron, boots, work glove and hammer",
        worn: {
          what: "the cap, the hammer and the glove",
          first: "the leather apron, the hammer and the one work glove",
        },
        gait: "a strong man's heavy walk with short, firm steps",
        manner:
          "His weight drops into each step, the boot landing flat, a lifted knee pushing the apron's hem out a little; the shoulders stay level, and the gloved arm swings heavily.",
        sway: "The beard and the apron's hem",
        kept: "the cap, the apron and the glove",
        held: {
          what: "the hammer",
          how: "It is held upright, as long and its iron head as large as in IMAGE 1, the head at the height of the beard, the end of the handle clear of the knees: never raised, tilted or swung.",
        },
        loose: "수염·앞치마·두건 매듭",
        note: "망치가 1행에서 왼쪽, 2행에서 오른쪽, 3·4행에서 몸 앞에 있고 장갑은 늘 다른 손인지, 5~7열에서 둘이 손을 바꾸지 않는지, 망치 길이가 칸마다 같은지, 배경이 초록으로 왔는지",
      },
    }),
    // The PEDDLER of the fields. Its first sheet, on magenta as asked, lost
    // part of the pink potion to the key (pack-sheets.py `refill`), so green.
    // It came the old grid's mirror image (ui/Peddler.ts turns the two the
    // opposite ways) and is asked for as it came.
    npcCards({
      id: "peddler",
      ko: "떠돌이 상인",
      en: "PEDDLER",
      art: 28,
      have: `${SHEETS}npc-peddler.png`,
      was: MAGENTA,
      bg: GREEN,
      top: "the bandana",
      he: "he",
      views: {
        front:
          "the pack is on his back, its two straps over the shoulders, an end of the bedroll out behind the neck on BOTH sides and an edge of the pack on both sides of the waist, as wide on one side as on the other; the knot of the red bandana is behind the ear on the RIGHT, the pale buckle in the middle of the belt.",
        back: "the big brown pack covers the back from the neck to the hips, the tan bedroll lying across its top and out past it at both ends, the legs under it; the knot of the bandana is on the LEFT. No face, no straps and no belt buckle are seen on the back. The clasp in the middle of the pack is the pack's own.",
        side: (fore, aft) =>
          `the pack with the bedroll on top sticks out behind his back on ${aft}, as large as in IMAGE 1, the round end of the bedroll to the camera, a strap over the near shoulder; the knot of the bandana is at the back of the head on ${aft}, the brown hair over the brow on ${fore}.`,
      },
      look: "the travelling peddler, a boy: a red bandana knotted at the side, brown hair, blue eyes, a brown belted tunic over rolled white sleeves, brown fingerless gloves, a big pack with a bedroll on his back",
      held: {
        look: "a small corked bottle of pink potion",
        what: "the pack, the potion bottle",
        breath: "the pack and the bottle sink with the shoulders",
        side: "The bottle is before him in the far hand.",
        back: "The bottle is at the RIGHT of the picture, past the pack.",
      },
      free: RIGHT_HAND,
      sway: "the bandana's knot",
      act: {
        title: "HE HOLDS HIS POTION UP TO THE LIGHT",
        columns: [
          "the bottle lifted at the LEFT, its round body at the height of his chin, the elbow bending at his side; his eyes still ahead.",
          "the bottle upright at the height of his eyes, beside his face, the hand under its round body, the elbow at the height of the chest; the head level, both eyes turned to it.",
          "the bottle tipped over to the LEFT at the wrist, the cork to the upper LEFT and, in this frame alone, further out than SIZE says, the potion inside staying level; his eyes on it.",
          "the bottle tipped over to the RIGHT as far, the cork to the upper RIGHT, the potion inside staying level; his eyes on it.",
          "the bottle upright again where column 2 has it; the eyelids half down, a pleased smile with the mouth closed.",
          "the bottle's round body back at the height of his chin, the elbow lower; his eyes to the camera, the smile kept.",
          "the bottle just above where row 1 has it, beside the chest; the face as in row 1.",
        ],
        keep: "The bottle stays corked and one size, beside his face and never over it, its cork over the side of the hair at most. The other arm, the head and the pack do not move. No bubbles, no shine, no drops.",
      },
      note: "3행은 물약을 눈높이로 들어 좌우로 기울여 보는 동작입니다. 지난번에는 물약이 자홍 배경과 같은 색조라 키에 일부 지워져 패커 refill 로 되돌렸으니, 이번에는 초록을 요청합니다. 물약은 왼쪽, 짐은 오른쪽이라 옛 그림과 좌우 반대이고, 게임이 그 방향에 맞춰 뒤집으니 그대로인지 봅니다.",
      walk: {
        same: "red bandana, brown hair, face, brown tunic, belt, boots, big pack with its bedroll and potion bottle",
        worn: {
          what: "the pack, the bedroll and the bottle",
          first: "the big brown pack with the bedroll on top",
        },
        gait: "a boy's brisk, cheerful walk with short, clear steps under a heavy pack",
        manner:
          "Each boot steps out on its heel and springs off its toe; the pack goes up and down with his shoulders in one piece and never swings.",
        sway: "The hair and the knot of the bandana",
        kept: "the pack, the bedroll and the tunic",
        held: {
          what: "the small corked bottle of pink potion",
          how: "It is held upright beside the chest, corked and one size, the potion in it level; from behind it shows past the elbow. Never raised, tilted or swung.",
        },
        loose: "짐·침낭·두건 매듭",
        note: "짐과 침낭이 걷는 칸에서 사라지거나 크기가 바뀌지 않는지(3·4행에서는 등 뒤로 튀어나옴), 물약이 1행에서 왼쪽, 2행에서 오른쪽, 3·4행에서 몸 앞에 있는지, 배경이 초록으로 왔는지(자홍이면 분홍 물약이 지워집니다)",
      },
    }),
  ].flat();

  Object.assign(P, {
    npc,
    npcs,
  });
})();
