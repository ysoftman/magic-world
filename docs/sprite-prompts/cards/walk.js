// Load order: after common.js. The walk's lines, the hero's two cards and the
// walking townsfolk's; `walker` makes the walk cards of npcs.js too.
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
    bodyKept,
    bodyPlan,
    fineness,
    image1Sheet,
    onScreen,
    sheetLine,
    sizeLine,
    times,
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
  // are shown too, on a pose guide (IMAGE 2), and a received sheet is
  // attached with its stands alone (IMAGE 1), so its wrong steps are no
  // model. Both are scripts/sprite-prompt-refs.py's; the guide's poses and
  // WALK_ROWS are the same twenty-eight, so change them together.
  //
  // The hero's three sheets of 2026-12-27, asked with that guide, came with row
  // 2's two steps and row 3's six poses, but row 1 turned its back to the
  // viewer from column 5 on (the second sheet in column 6 alone), and the same
  // foot was in front in nearly all of its frames before that. "With the sides
  // swapped" had not said which sides, so row 1 says that it is seen from the
  // front to its end and that it is the two legs that swap, and WALK_CHECK
  // asks for the face again. Not tried yet.
  //
  // The rows need not be at the same step in the same column: the hero's
  // walk starts over at every turn. Row 4 is row 3 mirrored, as the game
  // mirrors the one of the two that came better for the other.
  const REFS = "refs/";
  const GUIDE = `${REFS}walk-guide.png`;
  const GUIDE_LABEL = "걸음 자세 안내";
  const STANDS_LABEL = "서 있는 칸만 남긴 지금 시트(디자인·크기 기준)";
  const WALK_FRAMES = ["down0-6", "up0-6", "right0-6", "left0-6"];

  const IMAGE1_STANDS =
    "IMAGE 1 (attached) is this character's sprite sheet with only its first column drawn: the character standing, seen from its four sides. Keep that column as it is, and fill columns 2 to 7 in the same design, drawing style, pixel density and size.";
  const IMAGE2_GUIDE =
    "IMAGE 2 (attached) is a pose guide in the very same layout, not a character: a grey dummy, its own left arm and leg blue, its own right arm and leg orange, a limb behind the body darker. Copy its pose cell by cell: which foot is in front, which is off the ground and how high, which arm swings forward. Take nothing else from it: not its colours, its thin limbs, its shapes or its smooth lines; the body, its limbs' thickness and the clothes are IMAGE 1's.";
  const WALK_VIEW =
    "VIEW: row 1 straight from the front and row 2 straight from behind, the chest turned to neither side in any frame; rows 3 and 4 from the side, turned a little (3/4) to the camera. Not top-down, not isometric.";
  const WALK_FEET =
    "FEET: the lowest foot of every frame in a row sits on one level line, column 1's too, the character centred over it. One foot is always on that line; the other may be off it, never both.";
  const theWalk = (who) =>
    `THE WALK: column 1 is a picture of its own, ${who} standing still. Columns 2 to 7 are one walk cycle of six frames caught in mid-walk, and column 7 leads straight back into column 2: the cycle does not start from the standing pose and does not come to rest in it, so no column from 2 to 7 has its feet side by side. Columns 2, 3 and 4 are a step with one foot (step, weight, passing). Columns 5, 6 and 7 are the same three with the OTHER foot: the legs and the arms of columns 2, 3 and 4 swapped, everything else as it was. Below, LEFT and RIGHT are the sides of the picture, not the character's own.`;
  const WALK_ROWS = [
    "ROW 1, facing the camera, walking toward the viewer, in ALL SEVEN columns: the face, both eyes and the chest are seen in columns 5, 6 and 7 just as in columns 1 to 4. No frame of this row is seen from behind; the back of the head is drawn in row 2 alone. Seen from here a foot in front is lower in the picture, larger and whole; a foot behind is higher, smaller, darker and half hidden by the other leg.",
    "Column 1: standing, both feet side by side, the arms hanging.",
    "Column 2, step: the RIGHT foot well out in front, low and large, its toe toward the viewer; the LEFT foot well behind, only its toe on the ground. The LEFT hand swung forward in front of the belly, the RIGHT hand back beside the hip, half hidden.",
    "Column 3, weight: the RIGHT leg still in front, its knee bent, its foot flat; the LEFT foot off the ground behind it, small. The body at its lowest, the arms swinging back toward the sides.",
    "Column 4, passing: the RIGHT leg straight under the body, its foot the only one on the ground; the LEFT knee lifted in front of the body, its foot hanging clear of the ground beside the other shin. The body at its highest, both arms at the sides.",
    "Columns 5 step, 6 weight, 7 passing: still facing the camera, as 2, 3 and 4 with the LEFT and the RIGHT leg swapped, and the arms with them; the body does not turn round. Now the LEFT foot is the low, large one on the ground, and the RIGHT leg is behind it, then off the ground, then its knee lifted; in column 5 the RIGHT hand is forward and the LEFT one back.",
    "",
    "ROW 2, seen from behind, walking away from the viewer. Seen from here it is the other way round: a foot in front is farther off, so higher in the picture and smaller; a foot left behind is nearer, so lower and larger, its heel up and its sole showing.",
    "Column 1: standing, both feet side by side, the arms hanging.",
    "Column 2, step: the LEFT foot in front, small and flat; the RIGHT foot behind, low and large, on its toes, its sole showing. The LEFT hand swung back toward the viewer, the RIGHT arm forward, mostly hidden by the body.",
    "Column 3, weight: the LEFT leg carries the body, its knee bent, its foot flat; the RIGHT foot has left the ground, its sole showing beside the other ankle. The body at its lowest, the arms swinging back toward the sides.",
    "Column 4, passing: the LEFT leg straight under the body, its foot the only one on the ground; the RIGHT foot lifted to the height of the other calf, its sole showing, its knee forward out of sight. The body at its highest, both arms at the sides.",
    "Columns 5 step, 6 weight, 7 passing: as 2, 3 and 4 with the sides swapped. Now the RIGHT leg is in front and carries the body, and the LEFT foot is the one behind that shows its sole and lifts; in column 5 the RIGHT hand is back toward the viewer and the LEFT arm forward.",
    "",
    "ROW 3, side view facing RIGHT. The NEAR arm and leg are the ones closer to the viewer, drawn over the body; the FAR ones are behind it, a shade darker.",
    "Column 1: standing, the feet together, the arms hanging.",
    "Column 2, step: the FAR leg reaches forward, its heel down and its toe up; the NEAR leg stretches back on its toes; the background shows between the two feet, a foot's length or more. The NEAR arm forward, the FAR arm back.",
    "Column 3, weight: the FAR foot flat under the chest, its knee bent; the NEAR foot just off the ground behind, its heel up. The body at its lowest, the arms swinging back toward the sides.",
    "Column 4, passing: the FAR leg straight under the body; the NEAR knee swings past in front of it, its foot off the ground at the other shin. The body at its highest, both arms at the sides.",
    "Column 5, step: the NEAR leg reaches forward, its heel down and its toe up; the FAR leg stretches back on its toes. The FAR arm forward, the NEAR arm back.",
    "Columns 6 weight, 7 passing: as 3 and 4 with NEAR and FAR swapped. The NEAR leg carries the body, and the FAR foot lifts behind it and swings past, mostly hidden.",
    "",
    "ROW 4, side view facing LEFT: row 3 flipped left to right, frame by frame, as tall and turned to the camera as much as row 3 is, never a flat profile.",
  ];
  // `gait`: how it walks. `sway`: what hangs loose, which keeps column 1's
  // shape; `kept`: what keeps its size with the head, the face and the body.
  const walkMotion = ({ gait, sway, kept }) =>
    `MOTION: ${gait}, the body upright, neither running nor marching. From frame to frame only the legs and the arms change, and they change plainly every time. The head and body sink about 2 art pixels in columns 3 and 6 and rise again in columns 4 and 7. The head, the face, the body and ${kept} keep one size, shape and turn in every frame of a row, over the middle of the frame (it walks in place and does not travel along the row). ${sway} keep the shape and the side they have in column 1 through the whole row, never blown out and never switched to the other side: only the lowest edge sways, by an art pixel or two.`;
  // a robe to the ankles hides the knees the rows speak of. The TRAVELER's
  // first sheet shows one foot alone in most of its rows 1 and 2.
  const skirtLine = (skirt) =>
    `SKIRT: the ${skirt} hides the knees, so the step shows at its hem: both feet are seen under it in every frame of rows 1 and 2, the foot in front with the hem pushed up over it, the lifted foot off the ground. A lifted knee pushes the front of the ${skirt} out a little; its length and its width stay as in column 1.`;
  // `what` it carries, `how`. The hands are the NPCs' (npcs.js), who all hold
  // theirs on the LEFT of the picture. From the side it is the far hand both
  // ways, as on their standing sheets: the game mirrors one side for the
  // other, and there it stands before the body and hides neither the legs nor
  // the arm that swings.
  const heldLine = ({ what, how }) =>
    `HELD: ${what} is in every frame, in one hand all along a row: in row 1 the hand on the LEFT of the picture, in row 2 the hand on the RIGHT, in rows 3 and 4 the FAR hand, before the body on the side it walks to. ${how} Whatever the rows above say of the arm that holds it, that arm keeps its place and only goes up and down with the body; the other swings as written.`;
  const WALK_CHECK =
    "CHECK before finishing: the face is seen in all seven columns of row 1 and in none of row 2. In rows 1 and 2: in columns 2, 3 and 4 one foot carries the body, in columns 5, 6 and 7 the other; no two columns have the same legs; none but column 1 stands with its feet together.";

  // the lines of every walk card from its layout down. `beside`: the figure
  // it stands as tall as (common.js sizeLine).
  const walkLines = (c) => [
    WALK_VIEW,
    "",
    sheetLine("7 columns x 4 rows of frames, one direction in each row"),
    sizeLine(c.h, c.beside),
    WALK_FEET,
    SPACING,
    background(c.bg),
    NO_EFFECTS,
    "",
    theWalk(c.who),
    "",
    ...WALK_ROWS,
    "",
    walkMotion(c),
    ...(c.skirt ? [skirtLine(c.skirt)] : []),
    ...(c.held ? [heldLine(c.held)] : []),
    WALK_CHECK,
  ];

  // a redraw's note on the page: what to attach, and what to look at in the
  // sheet that comes (`loose`: what must not jump from frame to frame)
  const REDO_NOTE =
    "맵에서 걸음이 어색해 걸음을 새로 적었습니다(지금 시트는 앞·뒤에서 본 행에서 좌우 발이 제대로 번갈아 나오지 않습니다). 그림 1 은 지금 시트에서 서 있는 칸만 남긴 것이고(3·4행은 게임이 쓰는 쪽과 그것을 뒤집은 것), 그림 2 는 걸음 자세 안내입니다. 지금 게임의 시트는 틀린 걸음까지 따라 그릴 수 있어 첨부하지 않습니다. 배치는 그대로입니다(행마다 서 있기 1칸 + 걷기 6칸).";
  const checkNote = (loose) =>
    `받으면 볼 것: (1) 1행 일곱 칸에 모두 얼굴이 보이는지(주인공은 세 장 모두 5~7열에 뒷모습이 섞여 왔습니다), (2) 1·2행에서 2~4열과 5~7열의 딛는 발이 서로 반대인지, (3) 2열과 7열이 서 있는 그림이 아닌지, (4) 두 발이 다 뜬 칸이 없는지, (5) 3행에서 앞으로 나가는 다리가 번갈아 바뀌는지, (6) ${loose} 모양이 칸마다 튀지 않는지, (7) 안내 그림의 파랑·주황이나 가는 팔다리가 옮지 않았는지, (8) 네 행의 키가 같은지. 3행과 4행은 하나만 잘 와도 됩니다(다른 쪽은 뒤집어 씁니다).`;

  // IMAGE 1 where no walk sheet has the design: a picture of it drawn large
  // (scripts/sprite-prompt-refs.py). `views`: what it shows, `same`: the parts
  // to keep, `not`: what of it is not to be copied.
  const image1Design = ({ views, same, not, more = "" }) =>
    `IMAGE 1 (attached) is this character's design, drawn large, ${views}. Every one of the 28 frames is this same character in this same design: the same ${same}, the same colours, the same two-head-tall body, drawn as crisp pixel art in the same style. Do not copy its ${not}.${more}`;
  // What the character wears and the guide's dummy does not, by row. The
  // hero's card with the design before (2026-12-26, Antigravity's generator):
  // the steps came as asked at the first try, but the walking frames had no
  // cape, as the dummy has none. Asked for by row it came in all 28 frames and
  // changed sides with the legs, until told that it does not.
  const wornLines = ({ title, who, first, stays, rows }) => [
    `${title} The dummy of IMAGE 2 wears nothing, ${who} does: every frame wears the whole outfit of IMAGE 1, ${first} first of all. Columns 5 to 7 are NOT mirror images of columns 2 to 4: only the arms and legs swap, ${stays}.`,
    ...rows.map((row) => `- ${row}`),
  ];

  // Someone who walks about a map as the hero does, the hero's layout, rows
  // and steps. One with a walk sheet in the game (`have`) is drawn again from
  // its stands (`stands`); one without from a picture of its one stand (`ref`;
  // `same`, image1Design's), so what it wears is said by row: `worn`, `what`
  // is in every frame, the `first` of it in full and the `rows`. It is asked
  // as tall as the guide's dummy (WALK_H).
  // `group` and `role`: the page's group and what the prompt calls it. `gait`,
  // `sway`, `kept` (walkMotion), `skirt` and `held` (their lines): a
  // villager's where not given.
  function walker(c) {
    const like = LIKE.walk;
    const h = c.h ?? WALK_H;
    const images = c.have
      ? [IMAGE1_STANDS, IMAGE2_GUIDE]
      : [
          image1Design({
            views:
              "one figure alone, standing, seen from the front and turned a little to the LEFT",
            same: c.same,
            not: "pose, its turn or its size",
            more: " It shows neither a side nor the back: for rows 2, 3 and 4 turn this same design round, the whole body and not the head alone, with every part that is seen from there.",
          }),
          IMAGE2_GUIDE,
          bodyKept(28, "columns 2 to 7", "column 1"),
          ...wornLines({
            title: `${c.worn.what.toUpperCase()} ARE IN ALL 28 FRAMES AND NEVER CHANGE SIDES WITHIN A ROW.`,
            who: "this character",
            first: c.worn.first,
            stays: `${c.worn.what} stay exactly where they were`,
            rows: c.worn.rows,
          }),
          `PIXELS: crisp pixel art, never chunkier than IMAGE 1: the standing character about ${fineness(c.art * 2, like)} art pixels tall, a dark outline about one art pixel wide.`,
        ];
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (${c.role ?? "walking villager"}), ${c.look}.`,
      ...images,
      bodyPlan(HERO_PLAN),
      ...walkLines({
        who: "the character",
        h,
        beside: c.have
          ? AS_IMAGE1
          : `${times((c.art * 2) / like.art)} the standing dummy in IMAGE 2`,
        bg: c.bg,
        gait: c.gait ?? "an easy stroll with short, clear steps",
        sway: c.sway ?? "The hair and any loose clothes",
        kept: c.kept ?? "the clothes",
        skirt: c.skirt,
        held: c.held,
      }),
    ].join("\n");
    return {
      id: c.id,
      group: c.group ?? "마을 사람",
      ko: c.ko,
      en: c.en,
      ref: c.stands ?? c.ref,
      refLabel: c.refLabel ?? (c.stands ? STANDS_LABEL : undefined),
      style: GUIDE,
      styleLabel: GUIDE_LABEL,
      have: c.have,
      redo: !!c.redo,
      note: c.note ?? "",
      frames: WALK_FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "7x4",
        height: `${h}px`,
        // one without a sheet: as tall as its old grid (`art`: half its px)
        game: c.have
          ? `맵 ${onScreen(h, VILLAGER_MAP)}`
          : `맵 약 ${c.art * 2}px`,
        bg: c.bg,
      },
      sheet,
    };
  }

  // its standing frames: down0 228 px, atk0 221
  const HERO_H = 225;
  const hero = {
    id: "hero-battle",
    group: "주인공",
    ko: "주인공 (전체 시트 28칸)",
    en: "HERO",
    ref: HERO_SHEET,
    have: HERO_SHEET,
    note: "받은 시트가 전투에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 옆 그림은 전투에 맞춰 오른쪽만 있습니다. 맵은 다음 카드의 네 방향 걷기 시트로 걷고, 그 시트를 쓸 수 없을 때만 이 시트를 맵 크기로 줄여 1행의 앞·뒤 칸(둘째 걸음은 목 아래를 좌우로 뒤집은 것)과 2행의 달리기(옆걸음, 왼쪽은 뒤집음)로 걷습니다.",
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
    who: "the hero",
    first: "the red cape lined in dark navy",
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
    note: `받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 이 카드로 뽑은 세 장(art-src/sheets/hero-walk-1.png, hero-walk-2.png, hero-walk-3.png)은 모두 1행 뒤쪽이 뒷모습으로 왔고(5~7열, 둘째 장은 6열만) 앞모습 칸들도 거의 같은 발이라, 한 장만으로는 걸음이 되지 않았습니다. 그래서 scripts/hero-walk-sheet.py 가 세 장에서 칸을 골라 hero-walk.png 로 조립했습니다. 앞모습의 둘째 걸음은 첫 걸음의 목 아래를 좌우로 뒤집은 것이고, 왼쪽은 오른쪽을 뒤집어 씁니다(4행은 키가 5% 크고 발을 허리까지 차올림). 서 있는 키는 요청한 200px 보다 크게 와서(앞 221·뒤 206·옆 215px) 맵 10/31 로 넣었습니다. 1행은 끝까지 앞모습이라는 문장은 그 뒤에 넣은 것이라 아직 뽑아 보지 않았습니다. 그림 1 은 전투 시트(hero.png)에서 앞·뒤·옆 한 칸씩을 크게 뽑은 것이고, 그림 2 는 걸음 자세 안내입니다. 전투 시트나 지금 걷기 시트를 통째로 첨부하면 그 걸음까지 따라 그릴 수 있어 첨부하지 않습니다. 다시 받은 시트는 hero-walk-4.png 처럼 다음 번호로 저장하고 그 스크립트의 PICKS 표에서 칸을 고릅니다. hero-walk.png 는 조립한 결과라 직접 덮어쓰지 않습니다. ${checkNote("망토·스카프·머리")} 더 볼 것: 옆 행이 달리기가 아니라 걷기인지(세 장 모두 달리기에 가까웠습니다).`,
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
        bg: "#00FF00",
        gait: "a brisk, springy walk with long steps and the knees lifted well up",
        sway: "The hair, the scarf's tail and the cape",
        kept: "the armour",
      }),
    ].join("\n"),
  };

  const villagers = [
    // Its right row came squat (193 sheet px where the others stand 196 to
    // 205), so the game packs the left and mirrors it for the right
    walker({
      id: "farmer",
      ko: "농부 소년",
      en: "FARMER",
      art: 29,
      stands: `${REFS}farmer-walk-stands.png`,
      have: `${SHEETS}farmer-walk.png`,
      redo: true,
      h: 204,
      bg: "#FF00FF",
      look: "the village farm boy: shaggy brown hair, a green tunic laced orange at the neck, olive trousers, brown boots",
      note: `${REDO_NOTE} 지난번에는 서 있는 키 약 204px 로 와서 맵 2/7 로 넣었고(맵 58px, 주인공의 0.82배), 3행만 땅딸막하게 와서(193px, 나머지 196~205px) 4행을 뒤집어 썼습니다. 옆걸음은 여섯 칸 모두 같은 다리가 앞이었습니다. ${checkNote("머리·옷")}`,
    }),
    // Its left row came 4.5% taller than the right, so the game packs the
    // right and mirrors it for the left
    walker({
      id: "fisher",
      ko: "어부 요리사",
      en: "FISHER",
      art: 28,
      stands: `${REFS}fisher-walk-stands.png`,
      have: `${SHEETS}fisher-walk.png`,
      redo: true,
      h: 196,
      bg: "#00FF00",
      look: "a fisherman cook: a yellow sou'wester hat with its back brim over the neck, short dark hair, a white moustache, a white jacket, a red neckerchief, navy trousers",
      note: `${REDO_NOTE} 지난번에는 서 있는 키 약 196px 로 와서 맵 2/7 로 넣었고(맵 56px, 주인공의 0.79배), 4행이 4.5% 크게 와서 3행을 뒤집어 썼습니다. ${checkNote("모자·손수건")}`,
    }),
    // Its left row came 2% taller than the right, so the game packs the right
    // and mirrors it for the left; the right is set on its body's box, as its
    // swinging hem carried the head on the feet
    walker({
      id: "traveler",
      ko: "순례자 수녀",
      en: "TRAVELER",
      art: 29,
      stands: `${REFS}traveler-walk-stands.png`,
      have: `${SHEETS}traveler-walk.png`,
      redo: true,
      h: 204,
      bg: "#00FF00",
      look: "a travelling nun: a charcoal veil edged in white over light-brown hair, a white wimple and front with a gold cross, a charcoal habit down to the ankles",
      sway: "The hair and the veil",
      skirt: "habit",
      note: `${REDO_NOTE} 수도복이 무릎을 가려 앞·뒤에서 발이 하나만 보이는 칸이 많았으므로, 자락 아래 두 발로 걸음을 보이라는 줄(SKIRT)이 더 있습니다. 지난번에는 서 있는 키 약 204px 로 와서 맵 2/7 로 넣었고(맵 58px, 주인공의 0.82배), 4행이 2% 크게 와서 3행을 뒤집어 썼습니다. 옆걸음은 자락이 흔들려 발이 아니라 몸 전체의 가운데에 맞춥니다. ${checkNote("베일·수도복 자락")}`,
    }),
  ];

  Object.assign(P, { checkNote, walker, hero, heroWalk, villagers });
})();
