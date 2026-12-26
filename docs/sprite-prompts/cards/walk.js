// Load order: after common.js. The walk's lines, the hero's two cards and the
// walking townsfolk's.
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    AS_IMAGE1,
    BATTLE,
    CANVAS,
    CHIBI,
    HERO_LOOK,
    HERO_PLAN,
    HERO_SHEET,
    HERO_STYLE,
    HERO_WALK_MAP,
    HERO_WALK_SHEET,
    IMAGE1_GAME,
    LIKE,
    MAP,
    NO_EFFECTS,
    ROW_VIEW,
    SHEETS,
    SPACING,
    VILLAGER_MAP,
    background,
    bodyPlan,
    fineness,
    image1Sheet,
    onScreen,
    pixelsLine,
    sheetLine,
    shown,
    sizeLine,
    sized,
    times,
  } = P;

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

  const villagers = [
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

  Object.assign(P, {
    WALK_FEET,
    WALK_ROWS,
    walkColumns,
    walkMotion,
    walker,
    hero,
    heroWalk,
    villagers,
  });
})();
