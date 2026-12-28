// Load order: after common.js. The walk's lines, the hero's two cards and the
// walking townsfolk's; `walker` makes the walk cards of npcs.js too, and
// people-ways.js asks for the same walks one way a sheet.
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    AS_IMAGE1,
    BATTLE,
    CANVAS,
    HERO_LOOK,
    HERO_PLAN,
    HERO_SHEET,
    HERO_WALK_MAP,
    HERO_WALK_SHEET,
    LIKE,
    MAP,
    NO_EFFECTS,
    ROW_VIEW,
    SHEETS,
    SPACING,
    VILLAGER_MAP,
    WALK_H,
    background,
    bodyPlan,
    fineness,
    image1Sheet,
    onScreen,
    sheetLine,
    sizeLine,
  } = P;

  // ---- a walk on a map: a row a way, each a stand and one walk cycle of six:
  // a step with one foot in three (the stride, the weight coming down on the
  // front foot, the passing step) and the same with the other.
  //
  // The first four sheets (the hero's, the FARMER's, the FISHER's and the
  // TRAVELER's) were asked in words from the side, the same for every row
  // ("the left foot forward with its heel down, the right foot back on its
  // toes"), and their walks came broken alike:
  // - None of the eight rows seen from the front or the back is a step with
  //   one foot and then the other's. Of their 24 pairs of columns (2 and 5,
  //   3 and 6, 4 and 7) two have legs more alike mirrored than as they are.
  //   The hero's walk away lifts its right foot in five frames of six, the
  //   FARMER's side row has one leg in front in all six.
  // - Column 2 came as good as the stand drawn again (the hero's, the
  //   FARMER's and the FISHER's row 1; by their legs' outlines, 78 to 87%
  //   alike, it is the step nearest to column 1 on all four sheets), a stop
  //   twice a second in the game. A row was drawn as setting off and coming
  //   to rest, not as a loop.
  // - The hero's down5 and up4 have both feet off the ground (5 to 9 sheet
  //   px), and its cape, shown on one side in down0 and down1, is on both
  //   from down2 on: asked to sway a frame behind the body, it was drawn
  //   anew.
  // What held is kept: the layout, the order, the feet line and the body's
  // sinking by 2 art pixels in columns 3 and 6 (the hero, the TRAVELER).
  //
  // So a row now says what is seen from its own side (from the front the
  // foot in front is low and large, from behind it is the high, small one),
  // by the picture's sides or by near and far and never by the character's
  // own left and right, and says that 5 to 7 are 2 to 4 swapped. The steps
  // are shown too, on a pose guide (IMAGE 2), and a received sheet is not
  // attached, so its wrong steps are no model: its stands are, drawn large
  // (IMAGE 1). Both are scripts/sprite-prompt-refs.py's; the guides' poses and
  // walkRows are the same twenty-eight, so change them together.
  //
  // The hero's three sheets of 2026-12-27, asked with that guide, came with row
  // 2's two steps and row 3's six poses, but row 1 turned its back to the
  // viewer from column 5 on (the second sheet in column 6 alone), and the same
  // foot was in front in nearly all of its frames before that. "With the sides
  // swapped" had not said which sides, so row 1 says that it is seen from the
  // front to its end and that it is the two legs that swap, and WALK_CHECK
  // asks for the face again. Not tried yet. Everyone else's rows go further
  // and tell columns 5 to 7 one by one, as 2 to 4 are (walkRows `held`).
  //
  // The rows need not be at the same step in the same column: the hero's
  // walk starts over at every turn. Row 4 is row 3 mirrored, as the game
  // mirrors the one of the two that came better for the other.
  const REFS = "refs/";
  const GUIDE = `${REFS}walk-guide.png`;
  const GUIDE_LABEL = "걸음 자세 안내";
  // Someone's own guide: the same dummy in the same steps, in grey stand-ins for
  // what they wear and hold.
  const dressedGuide = (id) => `${REFS}walk-guide-${id}.png`;
  const SIDES_LABEL = "지금 시트의 앞·뒤·옆(디자인 기준)";
  const DRESSED_LABEL = "걸음 자세 안내(이 사람의 옷·물건을 회색으로 입힘)";
  const WALK_FRAMES = ["down0-6", "up0-6", "right0-6", "left0-6"];

  const IMAGE2_GUIDE =
    "IMAGE 2 (attached) is a pose guide in the very same layout, not a character: a grey dummy, its own left arm and leg blue, its own right arm and leg orange, a limb behind the body darker. Copy its pose cell by cell: which foot is in front, which is off the ground and how high, which arm swings forward. Take nothing else from it: not its colours, its thin limbs, its shapes or its smooth lines; the body, its limbs' thickness and the clothes are IMAGE 1's.";
  // The hero's first walk in the new design came with no cape in its walking
  // frames, as the bare dummy has none (wornLines below), so the others' dummies
  // are dressed. Not tried yet.
  const image2Dressed = (held) =>
    `IMAGE 2 (attached) is a pose guide in the very same layout, not a character: a dummy in grey stand-ins for what this character wears${held ? " and holds" : ""}, its own left arm and leg blue, its own right arm and leg orange, a limb behind the body darker. Copy its pose cell by cell: which foot is in front, which is off the ground and how high, which arm swings forward. A grey piece says only where a thing sits, on which side and how far down it reaches; its shape, colours and detail are IMAGE 1's. Take neither the dummy's blue, orange and grey nor its smooth lines.`;
  // The GOBLIN's first map sheet took its dummy's build along with its steps
  // (common.js bodyKept).
  const BODY_IS_IMAGE1S =
    "THE BODY IS IMAGE 1's IN ALL 28 FRAMES, whatever the dummy's build: in columns 2 to 7 the head is as large, the body as wide and the limbs as short and as thick as in column 1. A walking frame slimmer or longer in the leg than the standing one is wrong.";
  const SIDES_ARE =
    "SIDES: from here on LEFT and RIGHT are the sides of the picture, never the character's own.";
  const WALK_VIEW =
    "VIEW: row 1 straight from the front and row 2 straight from behind, the chest turned to neither side in any frame; rows 3 and 4 from the side, turned a little (3/4) to the camera. Not top-down, not isometric.";
  const WALK_FEET =
    "FEET: the lowest foot of every frame in a row sits on one level line, column 1's too, the character centred over it. One foot is always on that line; the other may be off it, never both.";
  // common.js's SPACING without its last sentence, which gives a frame leave to
  // have a small mark beside it: the SHOP's and the GUARD's first sheets drew a
  // "!" by a raised hand (npcs.js)
  const FIGURE_SPACING =
    "SPACING: each frame is one figure on its own: no two figures touch or overlap (hair, clothes and props included), with a clear gap of 40 px or more between them and from the canvas edge. If a pose would not leave that gap, draw every frame smaller, never closer.";
  // `held`: the character holds something (HELD), so one arm alone swings.
  // `sides`: the hero's line for LEFT and RIGHT; the others' stands higher, over
  // what they wear by row (SIDES_ARE).
  const theWalk = (who, held, sides) =>
    `THE WALK: column 1 is a picture of its own, ${who} standing still. Columns 2 to 7 are one walk cycle of six frames caught in mid-walk, and column 7 leads straight back into column 2: the cycle does not start from the standing pose and does not come to rest in it, so no column from 2 to 7 has its feet side by side. Columns 2, 3 and 4 are a step with one foot (step, weight, passing). Columns 5, 6 and 7 are the same three with the OTHER foot: ${held ? "the legs of columns 2, 3 and 4 swapped and the free arm swung the other way" : "the legs and the arms of columns 2, 3 and 4 swapped"}, everything else as it was.${sides ? ` ${sides}` : ""}`;

  // The legs of a step, a weight and a passing, by the way the row is seen from:
  // `a`, the leg that steps out and then carries the body, and `b`, the other,
  // each by the side of the picture or as the near and the far one.
  const LEGS = {
    front: {
      step: (a, b) =>
        `the ${a} foot well out in front, low and large, its toe toward the viewer; the ${b} foot well behind, only its toe on the ground.`,
      weight: (a, b) =>
        `the ${a} leg still in front, its knee bent, its foot flat; the ${b} foot off the ground behind it, small.`,
      passing: (a, b) =>
        `the ${a} leg straight under the body, its foot the only one on the ground; the ${b} knee lifted in front of the body, its foot hanging clear of the ground beside the other shin.`,
    },
    back: {
      step: (a, b) =>
        `the ${a} foot in front, small and flat; the ${b} foot behind, low and large, on its toes, its sole showing.`,
      weight: (a, b) =>
        `the ${a} leg carries the body, its knee bent, its foot flat; the ${b} foot has left the ground, its sole showing beside the other ankle.`,
      passing: (a, b) =>
        `the ${a} leg straight under the body, its foot the only one on the ground; the ${b} foot lifted to the height of the other calf, its sole showing, its knee forward out of sight.`,
    },
    side: {
      step: (a, b) =>
        `the ${a} leg reaches forward, its heel down and its toe up; the ${b} leg stretches back on its toes`,
      weight: (a, b) =>
        `the ${a} foot flat under the chest, its knee bent; the ${b} foot just off the ground behind, its heel up.`,
      passing: (a, b) =>
        `the ${a} leg straight under the body; the ${b} knee swings past ${b === "NEAR" ? "in front of it" : "behind it, mostly hidden"}, its foot off the ground at the other shin.`,
    },
  };
  const GAP =
    "; the background shows between the two feet, a foot's length or more";
  // The arms go against the legs. Of one who holds something the other arm
  // alone is told of, by row (the hand it holds with: heldLine), and no line
  // has to take back what these say of both. From behind a hand swung back would
  // lie on the cape that covers the back, so it is told out past its edge
  // (`cape`: what covers it, a word).
  const FREE = { front: "RIGHT", back: "LEFT", side: "NEAR" };
  const SWING = {
    front: {
      fore: (x) => `The ${x} hand swung forward in front of the belly`,
      aft: (x) => `the ${x} hand back beside the hip, half hidden`,
    },
    back: {
      fore: (x) => `the ${x} arm forward, mostly hidden by the body`,
      aft: (x, cape) =>
        `The ${x} hand swung back toward the viewer${cape ? `, just past the ${cape}'s edge` : ""}`,
    },
    side: {
      fore: (x) => `The ${x} arm forward`,
      aft: (x) => `the ${x} arm back`,
    },
  };
  const capital = (s) => s[0].toUpperCase() + s.slice(1);
  function arms(view, held, cape) {
    const free = FREE[view];
    const { fore, aft } = SWING[view];
    return {
      stand: held ? `the ${free} arm hanging` : "the arms hanging",
      step: (a, b) =>
        held
          ? `${capital(free === a ? aft(a, cape) : fore(b))}.`
          : view === "back"
            ? `${aft(a, cape)}, ${fore(b)}.`
            : `${fore(b)}, ${aft(a)}.`,
      weight: held
        ? `the ${free} arm returning to the side`
        : "the arms returning to the sides",
      passing: held ? `the ${free} arm at the side` : "both arms at the sides",
    };
  }
  const LOW = (arm) => `The body at its lowest, ${arm}.`;
  const HIGH = (arm) => `The body at its highest, ${arm}.`;
  // The three moments of a step with `a` in front. `gap`: the side view says
  // what is between the feet.
  const momentsOf = (view, held, a, b, { opening, cape, gap } = {}) => {
    const legs = LEGS[view];
    const arm = arms(view, held, cape);
    const [first, second, third] = opening ?? ["", "", ""];
    const between = view === "side" ? (gap ? `${GAP}.` : ".") : "";
    return [
      `step: ${first}${legs.step(a, b)}${between} ${arm.step(a, b)}`,
      `weight: ${second}${legs.weight(a, b)} ${LOW(arm.weight)}`,
      `passing: ${third}${legs.passing(a, b)} ${HIGH(arm.passing)}`,
    ];
  };
  // A row's columns from `from` on
  const stepOf = (view, held, from, a, b, opening, cape) =>
    momentsOf(view, held, a, b, { opening, cape, gap: from === 2 }).map(
      (moment, i) => `Column ${from + i}, ${moment}`,
    );
  const ROW1 =
    "ROW 1, facing the camera, walking toward the viewer, in ALL SEVEN columns: the face, both eyes and the chest are seen in columns 5, 6 and 7 just as in columns 1 to 4. No frame of this row is seen from behind; the back of the head is drawn in row 2 alone. Seen from here a foot in front is lower in the picture, larger and whole; a foot behind is higher, smaller, darker and half hidden by the other leg.";
  const ROW2 =
    "ROW 2, seen from behind, walking away from the viewer. Seen from here it is the other way round: a foot in front is farther off, so higher in the picture and smaller; a foot left behind is nearer, so lower and larger, its heel up and its sole showing.";
  const ROW3 =
    "ROW 3, side view facing RIGHT. The NEAR arm and leg are the ones closer to the viewer, drawn over the body; the FAR ones are behind it, a shade darker.";
  const ROW4 =
    "ROW 4, side view facing LEFT: row 3 flipped left to right, frame by frame, as tall and turned to the camera as much as row 3 is, never a flat profile.";
  // The hero's, whose second step is told by its first, as its sheet was asked
  const WALK_ROWS = [
    ROW1,
    "Column 1: standing, both feet side by side, the arms hanging.",
    ...stepOf("front", false, 2, "RIGHT", "LEFT"),
    "Columns 5 step, 6 weight, 7 passing: still facing the camera, as 2, 3 and 4 with the LEFT and the RIGHT leg swapped, and the arms with them; the body does not turn round. Now the LEFT foot is the low, large one on the ground, and the RIGHT leg is behind it, then off the ground, then its knee lifted; in column 5 the RIGHT hand is forward and the LEFT one back.",
    "",
    ROW2,
    "Column 1: standing, both feet side by side, the arms hanging.",
    ...stepOf("back", false, 2, "LEFT", "RIGHT"),
    "Columns 5 step, 6 weight, 7 passing: as 2, 3 and 4 with the sides swapped. Now the RIGHT leg is in front and carries the body, and the LEFT foot is the one behind that shows its sole and lifts; in column 5 the RIGHT hand is back toward the viewer and the LEFT arm forward.",
    "",
    ROW3,
    "Column 1: standing, the feet together, the arms hanging.",
    ...stepOf("side", false, 2, "FAR", "NEAR"),
    stepOf("side", false, 5, "NEAR", "FAR")[0],
    "Columns 6 weight, 7 passing: as 3 and 4 with NEAR and FAR swapped. The NEAR leg carries the body, and the FAR foot lifts behind it and swings past, mostly hidden.",
    "",
    ROW4,
  ];
  // Everyone else's, every column told in full
  const walkRows = (held, cape) => {
    const stand = (view, feet) =>
      `Column 1: standing, ${feet}, ${arms(view, held).stand}.`;
    return [
      ROW1,
      stand("front", "both feet side by side"),
      ...stepOf("front", held, 2, "RIGHT", "LEFT"),
      ...stepOf("front", held, 5, "LEFT", "RIGHT", [
        "still facing the camera, now ",
        "still facing the camera, ",
        "still facing the camera, ",
      ]),
      "",
      ROW2,
      stand("back", "both feet side by side"),
      ...stepOf("back", held, 2, "LEFT", "RIGHT", ["", "", ""], cape),
      ...stepOf("back", held, 5, "RIGHT", "LEFT", ["now ", "", ""], cape),
      "",
      ROW3,
      stand("side", "the feet together"),
      ...stepOf("side", held, 2, "FAR", "NEAR"),
      ...stepOf("side", held, 5, "NEAR", "FAR", ["now ", "", ""]),
      "",
      ROW4,
    ];
  };
  // `gait`: how it walks, `manner`: the same in the feet, the weight and the
  // arms, a sentence. `sway`: what hangs loose, which keeps column 1's shape;
  // `kept`: what keeps its size with the head, the face and the body.
  const walkMotion = ({ gait, manner, sway, kept, held }) =>
    `MOTION: ${gait}, the body upright, neither running nor marching.${manner ? ` ${manner}` : ""} From frame to frame only the legs and the ${held ? "free arm" : "arms"} change, and they change plainly every time. The head and body sink about 2 art pixels in columns 3 and 6 and rise again in columns 4 and 7. The head, the face, the body${kept.includes(" and ") ? "," : " and"} ${kept} keep one size, shape and turn in every frame of a row, over the middle of the frame (it walks in place and does not travel along the row). ${sway} keep the shape and the side they have in column 1 through the whole row, never blown out and never switched to the other side: only the lowest edge sways, by an art pixel or two.`;
  // a robe to the ankles hides the knees the rows speak of. The TRAVELER's
  // first sheet shows one foot alone in most of its rows 1 and 2.
  const skirtLine = (skirt) =>
    `SKIRT: the ${skirt} hides the knees, so the step shows at its hem: both feet are seen under it in every frame of rows 1 and 2, the foot in front with the hem pushed up over it, the lifted foot off the ground. A lifted knee pushes the front of the ${skirt} out a little; its length and its width stay as in column 1.`;
  // `what` it carries, `how`. The hands are the NPCs' (npcs.js), who all hold
  // theirs on the LEFT of the picture. From the side it is the far hand both
  // ways, as on their standing sheets: the game mirrors one side for the
  // other, and there it stands before the body and hides neither the legs nor
  // the arm that swings.
  const HELD_BY_ROW =
    "in one hand all along a row: the hand on the LEFT in row 1, the hand on the RIGHT in row 2, the FAR hand in rows 3 and 4, before the body on the side it walks to";
  const heldLine = ({ what, how }, where = HELD_BY_ROW) =>
    `HELD: ${what}, ${where}. ${how} The arm that holds it does not swing: it keeps its place and only goes up and down with the body. The other, the free arm, swings as the rows below say.`;
  const WALK_CHECK =
    "CHECK before finishing: the face is seen in all seven columns of row 1 and in none of row 2. In rows 1 and 2: in columns 2, 3 and 4 one foot carries the body, in columns 5, 6 and 7 the other; no two columns have the same legs; none but column 1 stands with its feet together.";

  // the lines of every walk card from its layout down. `beside`: the figure
  // it stands as tall as (common.js sizeLine). `rows`, `spacing`, `check`: the
  // hero's where not given.
  const walkLines = (c) => [
    WALK_VIEW,
    "",
    sheetLine("7 columns x 4 rows of frames, one direction in each row"),
    sizeLine(c.h, c.beside),
    WALK_FEET,
    c.spacing ?? SPACING,
    background(c.bg),
    NO_EFFECTS,
    "",
    theWalk(
      c.who,
      c.held,
      c.rows
        ? ""
        : "Below, LEFT and RIGHT are the sides of the picture, not the character's own.",
    ),
    "",
    ...(c.rows ?? WALK_ROWS),
    "",
    walkMotion(c),
    ...(c.skirt ? [skirtLine(c.skirt)] : []),
    c.check ?? WALK_CHECK,
  ];

  // a redraw's note on the page: what to attach, and what to look at in the
  // sheet that comes (`loose`: what must not jump from frame to frame)
  const REDO_NOTE =
    "맵에서 걸음이 어색해 걸음을 새로 적었습니다(지금 시트는 앞·뒤에서 본 행에서 좌우 발이 제대로 번갈아 나오지 않습니다). 그림 1 은 지금 시트의 서 있는 칸에서 앞·뒤·옆을 크게 뽑은 디자인이고, 그림 2 는 이 사람의 옷을 회색으로 입힌 인형의 걸음 자세 안내입니다. 지금 게임의 시트는 틀린 걸음까지 따라 그릴 수 있어 첨부하지 않습니다. 배치는 그대로입니다(행마다 서 있기 1칸 + 걷기 6칸).";
  // The sheet that comes goes beside the one the game packs (`have`), not over
  // it: a villager's `file`
  const again = (who) => `${who}-walk-2.png`;
  const saveNote = (who) =>
    `받은 그림은 art-src/sheets/${again(who)} 로 저장합니다. 지금 게임이 쓰는 ${who}-walk.png 는 덮어쓰지 않습니다.`;
  const checkNote = (loose) =>
    `받으면 볼 것: (1) 1행 일곱 칸에 모두 얼굴이 보이는지(주인공은 세 장 모두 5~7열에 뒷모습이 섞여 왔습니다), (2) 1·2행에서 2~4열과 5~7열의 딛는 발이 서로 반대인지, (3) 2열과 7열이 서 있는 그림이 아닌지, (4) 두 발이 다 뜬 칸이 없는지, (5) 3행에서 앞으로 나가는 다리가 번갈아 바뀌는지, (6) ${loose} 모양이 칸마다 튀지 않는지, (7) 안내 그림의 파랑·주황이나 가는 팔다리가 옮지 않았는지, (8) 네 행의 키가 같은지. 3행과 4행은 하나만 잘 와도 됩니다(다른 쪽은 뒤집어 씁니다).`;

  // IMAGE 1 where no walk sheet has the design: a picture of it drawn large
  // (scripts/sprite-prompt-refs.py). `views`: what it shows, `same`: the parts
  // to keep, `not`: what of it is not to be copied.
  const image1Design = ({ views, same, not, more = "" }) =>
    `IMAGE 1 (attached) is this character's design, drawn large, ${views}. Every one of the 28 frames is this same character in this same design: the same ${same}, the same colours, the same two-head-tall body, drawn as crisp pixel art in the same style. Do not copy its ${not}.${more}`;
  // What the character wears, by row. The hero's card with the design before
  // (2026-12-26, Antigravity's generator): the steps came as asked at the first
  // try, but the walking frames had no cape, as the dummy has none. Asked for by
  // row it came in all 28 frames and changed sides with the legs, until told
  // that it does not. `every`: how the line comes to "every frame", `swap`: what
  // does change sides.
  const wornLines = ({ title, every, first, swap, stays, rows }) => [
    `${title} ${every} wears the whole outfit of IMAGE 1, ${first} first of all. Columns 5 to 7 are NOT mirror images of columns 2 to 4: only ${swap}, ${stays}.`,
    ...rows.map((row) => `- ${row}`),
  ];

  // Someone who walks about a map as the hero does, the hero's layout, rows
  // and steps. IMAGE 1 is a picture of the design (`ref`): of its three sides
  // for a villager (`sides`; the third faces RIGHT), cut from the stands of
  // its walk sheet in the game (`have`), and of its one stand for an NPC, whose
  // sheet shows no other. What it wears is said by row: `worn`, `what` is in
  // every frame and the `first` of it, and `views`, how it is seen from the
  // `front`, the `back` and the `side` (a function of the side it goes to and
  // the one it goes away from; npcs.js asks it for the standing sheet too). It
  // is asked as tall as the guide's dummy (WALK_H).
  // `same`: image1Design's. `he`: its pronoun. `guide`: whose dummy, where its
  // `id` is not. `came`: how tall its sheet in the game stands. `file`: the name
  // the sheet that comes is kept under in art-src/sheets. `group` and
  // `role`: the page's group and what the prompt calls it. `gait`, `manner`,
  // `sway`, `kept` (walkMotion), `skirt` and `held` (their lines). `cape`: what
  // it wears over the back and the arms, a word (SWING).
  function walker(c) {
    const he = c.he ?? "he";
    const held = !!c.held;
    const what = c.worn.what;
    const image1 = c.sides
      ? image1Design({
          views:
            "standing, from three sides: from the front, from behind and from the side, facing RIGHT",
          same: c.same,
          not: "size",
          more: " Its three views are column 1 of rows 1, 2 and 3, standing just so.",
        })
      : image1Design({
          views:
            "one figure alone, standing, seen from the front and turned a little to the LEFT",
          same: c.same,
          not: "pose, its turn or its size",
          more: " It shows neither a side nor the back: rows 2, 3 and 4 show this same design from there, the whole body and not the head alone, as the lines below say.",
        });
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (${c.role ?? "a villager walking on a map in its four directions"}), ${c.look}.`,
      image1,
      image2Dressed(held),
      BODY_IS_IMAGE1S,
      SIDES_ARE,
      ...wornLines({
        title: `${what.toUpperCase()} ARE IN ALL 28 FRAMES AND NEVER CHANGE SIDES WITHIN A ROW.`,
        every: "Every frame",
        first: c.worn.first,
        swap: held
          ? "the legs and the swing of the free arm change"
          : "the arms and legs swap",
        stays: `${what} stay exactly where they were`,
        rows: [
          `Row 1: in all seven columns ${c.views.front}`,
          `Row 2: in all seven columns ${c.views.back}`,
          `Rows 3 and 4: in all seven columns ${c.views.side(`the side ${he} walks to`, `the side ${he} walks away from`)}`,
        ],
      }),
      ...(held ? [heldLine(c.held)] : []),
      `PIXELS: crisp pixel art, never chunkier than IMAGE 1: the standing character about ${fineness(c.art * 2, LIKE.walk)} art pixels tall, a dark outline about one art pixel wide.`,
      bodyPlan(HERO_PLAN),
      ...walkLines({
        who: "the character",
        h: WALK_H,
        beside: "as tall as the standing dummy in IMAGE 2",
        spacing: FIGURE_SPACING,
        bg: c.bg,
        rows: walkRows(held, c.cape),
        gait: c.gait,
        manner: c.manner,
        sway: c.sway,
        kept: c.kept,
        skirt: c.skirt,
        held,
        check: `${WALK_CHECK} In all 28 frames ${what} are there, on one side all along a row.`,
      }),
    ].join("\n");
    return {
      id: c.id,
      group: c.group ?? "마을 사람",
      ko: c.ko,
      en: c.en,
      ref: c.ref,
      refLabel: c.refLabel ?? SIDES_LABEL,
      style: dressedGuide(c.guide ?? c.id),
      styleLabel: DRESSED_LABEL,
      have: c.have,
      file: c.file,
      redo: !!c.redo,
      note: c.note ?? "",
      frames: WALK_FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "7x4",
        height: `${WALK_H}px`,
        // one without a sheet: as tall as its old grid (`art`: half its px)
        game: c.came
          ? `맵 ${onScreen(c.came, VILLAGER_MAP)}`
          : `맵 약 ${c.art * 2}px`,
        bg: c.bg,
      },
      sheet,
    };
  }

  // its standing frames: down0 228 px, atk0 221
  const HERO_H = 225;
  // The received sheet, attached for the design, has one foot in front in all
  // of its walk toward the camera and one leg behind in all of its run, so the
  // poses are the guide's (scripts/prompt_guides/hero_battle.py: the same
  // twenty-eight as the rows below, change them together). Not tried yet.
  const HERO_IMAGE2 =
    "IMAGE 2 (attached) is a pose guide in the same layout and at the same size, not a character: a grey dummy of this character's build, its own left arm and leg blue, its own right arm and leg orange, a limb behind the body darker. Copy its pose cell by cell: which foot is in front, which is off the ground and how high, how low the body sinks, which arm is thrust out, where each arm and leg of a fallen body lies. Where a frame of IMAGE 1 has another pose (its walk toward the camera has the same foot in front in every step), follow IMAGE 2. Take nothing else from it: not its colours, its simple shapes or its smooth lines. The dummy wears no clothes and no cape: those, the hair and the face are IMAGE 1's, in every frame.";
  const hero = {
    id: "hero-battle",
    group: "주인공",
    ko: "주인공 (전체 시트 28칸)",
    en: "HERO",
    ref: HERO_SHEET,
    style: `${REFS}hero-battle-guide.png`,
    styleLabel: "전투 자세 안내",
    have: HERO_SHEET,
    note: "받은 시트가 전투에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 그림 1 은 디자인 기준인 그 시트이고, 그림 2 는 칸마다의 자세 안내입니다(회색 인형, 제 왼쪽 팔다리는 파랑·오른쪽은 주황). 받은 시트는 앞모습 걸음 네 칸이 모두 같은 발을 내밀고 달리기 일곱 칸이 모두 같은 다리를 뒤로 뻗고 있어, 자세는 그림 2 를 따르게 했습니다. 이 안내를 붙여서는 아직 뽑아 보지 않았습니다. 다시 받은 그림은 art-src/sheets/hero-2.png 로 저장합니다. 지금 전투와 걷기 카드의 디자인 그림이 쓰는 hero.png 는 덮어쓰지 않습니다. 옆 그림은 전투에 맞춰 오른쪽만 있습니다. 맵은 다음 카드의 네 방향 걷기 시트로 걷고, 그 시트를 쓸 수 없을 때만 이 시트를 맵 크기로 줄여 1행의 앞·뒤 칸(둘째 걸음은 목 아래를 좌우로 뒤집은 것)과 2행의 달리기(옆걸음, 왼쪽은 뒤집음)로 걷습니다.",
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
      HERO_IMAGE2,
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
      "Row 1: facing the camera, a walk toward the viewer in 4 frames (standing, the foot on the LEFT of the picture forward, standing, the foot on the RIGHT of the picture forward) | seen from behind, a walk away in 3 frames (standing, the foot on the LEFT of the picture forward, the foot on the RIGHT of the picture forward)",
      "Row 2, side view facing RIGHT: a running cycle in 7 frames",
      "Row 3, side view facing RIGHT, fighting with bare fists: ready stance (fists up, knees bent) | crouch (low, weight back, about to spring) | cast (one arm thrust forward, palm open) | punch (fist thrust forward, body behind it) | flying knee kick (off the ground) | stepping back (recovering) | guard (fists high)",
      "Row 4: struck (flinching back, eyes shut, mouth open) | knocked down (sitting hard on the ground) | falling back | getting up (crouched, one hand down) | lying face down | lying face down, slumped | lying still",
    ].join("\n"),
  };
  // The hero on a map, one sheet for the four ways it walks. The one in the
  // game is put together from the three this card gave on 2026-12-27
  // (art-src/sheets/hero-walk-1.png to -3.png, scripts/hero-walk-sheet.py): no
  // one of them walks by itself, their first rows as the walk's comment says.
  // Toward the camera its second step is the first with the body turned under
  // the head. The side rows came as a run for the walk asked; the left stands
  // 5% taller and kicks its foot up to the belt, so the game mirrors the right
  // (pack-sheets.py WALK).
  // It is asked for long steps where a villager strolls: it goes 240px a
  // second, 60px of ground a step at the walk's 12 pictures a second. (A
  // villager's step covers 12.)
  // The design is hero.png's (refs/hero-design.png), as it was for the three:
  // the walk sheet attached whole would lend a new one its turned step.
  const IMAGE1_DESIGN = image1Design({
    views:
      "from three sides: from the front, from behind and from the right side (there in a fighting stance)",
    same: "hair, face, scarf, cape, shoulder plates, coat, red belt, trousers and boots",
    not: "poses or its size",
  });
  // The design wears the cape on both sides of the body, and in all three
  // sheets it came so in every frame.
  const HERO_CAPE = wornLines({
    title: "THE CAPE IS IN ALL 28 FRAMES AND NEVER CHANGES SIDES.",
    every: "The dummy of IMAGE 2 wears nothing, the hero does: every frame",
    first: "the red cape lined in dark navy",
    swap: "the arms and legs swap",
    stays: "the cape stays exactly where it was",
    rows: [
      "Row 1: in all seven columns the cape hangs behind the body and shows on BOTH sides of it, a red edge with navy lining left and right of the hips, the same on both sides, as in IMAGE 1's front view.",
      "Row 2: in all seven columns the red cape covers the whole back from the scarf to the knees and flares evenly to both sides, as in IMAGE 1's back view. No chest plate or belt is seen on the back.",
      "Row 3: in all seven columns the cape hangs from the shoulders behind the back, its tail to the LEFT. Row 4: in all seven columns to the RIGHT.",
    ],
  });
  const heroWalk = {
    id: "hero-walk",
    group: "주인공",
    ko: "주인공 (맵 걷기 4방향)",
    en: "HERO",
    ref: `${REFS}hero-design.png`,
    refLabel: "지금 주인공의 앞·뒤·옆(디자인 기준)",
    style: GUIDE,
    styleLabel: GUIDE_LABEL,
    have: HERO_WALK_SHEET,
    note: `받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 이 카드로 뽑은 세 장(art-src/sheets/hero-walk-1.png, hero-walk-2.png, hero-walk-3.png)은 모두 1행 뒤쪽이 뒷모습으로 왔고(5~7열, 둘째 장은 6열만) 앞모습 칸들도 거의 같은 발이라, 한 장만으로는 걸음이 되지 않았습니다. 그래서 scripts/hero-walk-sheet.py 가 세 장에서 칸을 골라 hero-walk.png 로 조립했습니다. 옆모습은 여섯 칸에 발을 세 번 딛고 먼 쪽 주먹이 늘 앞에 있어, 그 부위로 걸음을 다시 짰습니다(scripts/hero_walk_steps.py). 앞모습의 둘째 걸음은 첫 걸음의 목 아래를 좌우로 뒤집은 것이고, 왼쪽은 오른쪽을 뒤집어 씁니다(4행은 키가 5% 크고 발을 허리까지 차올림). 서 있는 키는 요청한 200px 보다 크게 와서(앞 221·뒤 206·옆 215px) 맵 10/31 로 넣었습니다. 1행은 끝까지 앞모습이라는 문장은 그 뒤에 넣은 것이라 아직 뽑아 보지 않았습니다. 그림 1 은 전투 시트(hero.png)에서 앞·뒤·옆 한 칸씩을 크게 뽑은 것이고, 그림 2 는 걸음 자세 안내입니다. 전투 시트나 지금 걷기 시트를 통째로 첨부하면 그 걸음까지 따라 그릴 수 있어 첨부하지 않습니다. 다시 받은 시트는 hero-walk-4.png 처럼 다음 번호로 저장하고 그 스크립트의 PICKS 표에서 칸을 고릅니다. hero-walk.png 는 조립한 결과라 직접 덮어쓰지 않습니다. ${checkNote("망토·스카프·머리")} 더 볼 것: 옆 행이 달리기가 아니라 걷기인지(세 장 모두 달리기에 가까웠습니다).`,
    frames: WALK_FRAMES,
    smeta: {
      canvas: CANVAS,
      grid: "7x4",
      height: `${WALK_H}px`,
      game: `맵 ${onScreen(LIKE.walk.h, HERO_WALK_MAP)}`,
      bg: "#00FF00",
    },
    sheet: [
      `Pixel-art sprite sheet of ONE game character: the HERO walking on a map in its four directions, ${HERO_LOOK}.`,
      IMAGE1_DESIGN,
      IMAGE2_GUIDE,
      ...HERO_CAPE,
      `PIXELS: crisp fine pixel art: the standing hero about ${LIKE.walk.fine} art pixels tall, a dark outline about one art pixel wide and as thick in every row.`,
      bodyPlan(HERO_PLAN),
      ...walkLines({
        who: "the hero",
        h: WALK_H,
        beside: "as tall as the standing dummy in IMAGE 2",
        spacing: FIGURE_SPACING,
        bg: "#00FF00",
        gait: "a brisk, springy walk with long steps and the knees lifted well up",
        sway: "The hair, the scarf's tail and the cape",
        kept: "the armour",
      }),
    ].join("\n"),
  };

  const villagers = [
    // Its right row came squat (193 sheet px where the others stand 196 to
    // 205), so the game packs the left and mirrors it for the right. The side
    // in IMAGE 1 is that left stand mirrored too, and faces RIGHT as the others'.
    {
      id: "farmer",
      ko: "농부 소년",
      en: "FARMER",
      art: 29,
      ref: `${REFS}farmer-design.png`,
      sides: true,
      have: `${SHEETS}farmer-walk.png`,
      file: again("farmer"),
      redo: true,
      came: 204,
      bg: "#FF00FF",
      look: "the village farm boy: shaggy brown hair in big spikes, brown eyes, a short-sleeved green tunic with a red-brown collar laced orange at the neck, a thin brown belt, white wrist wraps, olive breeches, brown boots, empty hands",
      same: "spiky brown hair, face, green tunic with its collar and orange laces, belt, white wrist wraps, olive breeches and brown boots",
      worn: {
        what: "the tunic, its belt and the wrist wraps",
        first: "the laced green tunic and the white wrap on each wrist",
      },
      views: {
        front:
          "the hair stands out in spikes on BOTH sides of the head, one tuft up in the middle; the orange laces cross just under the chin, the small brass buckle is in the middle of the belt, and under the belt the tunic flares evenly to the thighs, a thin yellow line along its hem. A white wrap is on each wrist, under a short green sleeve.",
        back: "the spikes of the hair cover the head down to the nape, darker there, the edge of an ear at each side; the tunic is plain green from the collar to the belt and flares evenly under it, the same yellow line along its hem. No face, no laces and no buckle are seen on the back.",
        side: (fore, aft) =>
          `the fringe hangs over the brow on ${fore} and the long spikes point to ${aft}, the near ear clear of them; the orange laces show at the neck on ${fore}, the belt runs level round the waist, and the near arm in its short green sleeve and white wrap is drawn over the tunic.`,
      },
      gait: "a country boy's easy, loose stroll with short, clear steps",
      manner:
        "Each boot comes down on its heel and rolls flat as his weight goes over it, the knee behind it bending softly; the arms swing freely from the shoulders, the fists half open.",
      sway: "The tips of the hair and the tunic's hem",
      kept: "the tunic, the belt and the wraps",
      note: `${REDO_NOTE} 지난번에는 서 있는 키 약 204px 로 와서 맵 2/7 로 넣었고(맵 58px, 주인공의 0.82배), 3행만 땅딸막하게 와서(193px, 나머지 196~205px) 4행을 뒤집어 썼습니다. 옆걸음은 여섯 칸 모두 같은 다리가 앞이었습니다. 이번에는 안내 인형과 같은 200px 로 요청합니다. ${saveNote("farmer")} ${checkNote("머리·옷")} 더 볼 것: 목의 주황 끈과 버클이 2행(뒷모습)에 나오지 않는지, 흰 손목 천이 28칸 모두 양 손목에 있는지.`,
    },
    // Its left row came 4.5% taller than the right, so the game packs the
    // right and mirrors it for the left
    {
      id: "fisher",
      ko: "어부 요리사",
      en: "FISHER",
      art: 28,
      ref: `${REFS}fisher-design.png`,
      sides: true,
      have: `${SHEETS}fisher-walk.png`,
      file: again("fisher"),
      redo: true,
      came: 196,
      bg: "#00FF00",
      look: "a fisherman cook: a yellow sou'wester hat, its brim long over the neck, short dark hair, a big white moustache, a white jacket with rolled cuffs, a red neckerchief, navy trousers, brown boots, empty hands",
      same: "yellow hat, dark hair, white moustache, face, red neckerchief, white jacket, navy trousers and brown boots",
      worn: {
        what: "the hat, the moustache and the neckerchief",
        first: "the yellow hat with its wide brim",
      },
      views: {
        front:
          "the hat sits level, its brim out past both ears, as wide on one side as on the other, the dark hair under it alone (the two dark tufts above the brim in IMAGE 1 are strays, left out here); the white moustache covers the mouth from cheek to cheek; the red neckerchief is knotted in the middle under the chin, its two short ends on the chest.",
        back: "the round crown of the hat has one seam down its middle, and its brim hangs low over the nape, a ragged edge of dark hair under it; the red neckerchief shows as one curved band along the collar, and the white jacket has one seam down its middle. No face, no moustache and no knot are seen on the back.",
        side: (fore, aft) =>
          `the brim is short and tipped up on ${fore}, long and low over the neck on ${aft}; the moustache stands out past the cheek on ${fore}, the near ear and the dark hair are under the brim, and the neckerchief rings the neck, its knot and its ends on ${fore}. The near arm in its white sleeve is drawn over the jacket.`,
      },
      gait: "a sturdy man's unhurried walk with short, clear steps",
      manner:
        "Each boot comes down on its heel, then lies flat under his whole weight; the arms swing low, close to the jacket, and the hat stays level.",
      sway: "The hair and the ends of the neckerchief",
      kept: "the hat, its brim and the jacket",
      note: `${REDO_NOTE} 지난번에는 서 있는 키 약 196px 로 와서 맵 2/7 로 넣었고(맵 56px, 주인공의 0.79배), 4행이 4.5% 크게 와서 3행을 뒤집어 썼습니다. 이번에는 안내 인형과 같은 200px 로 요청합니다. ${saveNote("fisher")} ${checkNote("모자·손수건")} 더 볼 것: 모자챙이 1행에서 양쪽 같은 폭이고 옆 행에서 앞은 짧고 뒤는 긴지, 챙 위로 머리카락이 삐져나오지 않는지(지난 시트의 앞모습에 작은 조각이 있었습니다), 콧수염이 2행에 나오지 않는지.`,
    },
    // Its left row came 2% taller than the right, so the game packs the right
    // and mirrors it for the left; the right is set on its body's box, as its
    // swinging hem carried the head on the feet
    {
      id: "traveler",
      ko: "순례자 수녀",
      en: "TRAVELER",
      he: "she",
      art: 29,
      ref: `${REFS}traveler-design.png`,
      sides: true,
      have: `${SHEETS}traveler-walk.png`,
      file: again("traveler"),
      redo: true,
      came: 204,
      bg: "#00FF00",
      look: "a travelling nun: a charcoal veil edged in white and gold over a white headband and light-brown hair, a round white collar, a gold cross, a charcoal habit down to the ankles with a thin brown belt and white cuffs, dark shoes, empty hands",
      same: "charcoal veil with its white-and-gold edge, white headband, light-brown hair, face, white collar, gold cross, charcoal habit, white cuffs and dark shoes",
      worn: {
        what: "the veil, the habit and the white collar",
        first: "the charcoal veil and the long habit",
      },
      views: {
        front:
          "the veil frames the face and hangs to the shoulders on BOTH sides of it, as wide on one side as on the other, its light edge down each; the white band lies across the brow over the light-brown fringe, the white collar lies round the neck, and the gold cross hangs in the middle of the chest, over the belt.",
        back: "the veil covers the head, the neck and the back down to the elbows in one piece and flares evenly to both sides, white and gold along its hem; under it the skirt of the habit falls to the ankles with the same edge, a white cuff at each side. No face, hair, white band, collar or cross is seen on the back.",
        side: (fore, aft) =>
          `the veil falls from the white band behind the ear and the near shoulder down to the elbow, all of it on ${aft}, its light edge slanting back; the light-brown fringe is on ${fore}, the white collar goes round the neck, and the gold cross is on the chest on ${fore}. The near arm with its white cuff is drawn over the habit.`,
      },
      gait: "a pilgrim's calm, even walk with short, clear steps",
      manner:
        "Each shoe is lifted low and set down lightly under the hem, the weight passing smoothly from one to the other; the arms swing gently, the chin level.",
      sway: "The hair, the veil and the habit's hem",
      kept: "the headband, the collar and the cross",
      skirt: "habit",
      note: `${REDO_NOTE} 수도복이 무릎을 가려 앞·뒤에서 발이 하나만 보이는 칸이 많았으므로, 자락 아래 두 발로 걸음을 보이라는 줄(SKIRT)이 더 있습니다. 지난번에는 서 있는 키 약 204px 로 와서 맵 2/7 로 넣었고(맵 58px, 주인공의 0.82배), 4행이 2% 크게 와서 3행을 뒤집어 썼습니다. 옆걸음은 자락이 흔들려 발이 아니라 몸 전체의 가운데에 맞춥니다. 이번에는 안내 인형과 같은 200px 로 요청합니다. ${saveNote("traveler")} ${checkNote("베일·수도복 자락")} 더 볼 것: 베일이 1행에서 양쪽 같은 폭이고 3·4행에서 늘 등 쪽에 있는지, 흰 깃과 십자가가 2행에 나오지 않는지.`,
    },
  ];

  Object.assign(P, {
    FIGURE_SPACING,
    arms,
    momentsOf,
    heldLine,
    checkNote,
    walker,
    hero,
    heroWalk,
  });
  // Each one's walk and then the same one way a sheet. Made when ../cards.js
  // reads them, as people-ways.js loads after this file.
  Object.defineProperty(P, "villagers", {
    get: () => villagers.flatMap((c) => [walker(c), ...P.personWays(c)]),
  });
})();
