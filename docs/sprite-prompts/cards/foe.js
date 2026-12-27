// Load order: after common.js. The builder of a foe's cards (bosses.js,
// monsters.js and variants.js call it).
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    BATTLE,
    CANVAS,
    NO_EFFECTS,
    background,
    bodyPlan,
    onScreen,
    sheetLine,
  } = P;

  // ---- a foe's two sheets, its battle and its walks on a map
  // The received sheets are 4x2: a picture a pose, and on a map one a way,
  // hopped along. These two ask for movements. Two sheets, not one: the 28
  // frames on one canvas would leave a boss less than a sheet px a screen px
  // in battle. In a cell less the 40 px gap, the received sheets' largest
  // poses leave 1.3 to 1.55 (the bosses) and 2.1 to 2.9 (the others) in
  // battle at 4x3. On a map, at half its size, they are asked at 1.8 to 2.0
  // and 2.9 to 4.6 at 4x4, where the canvas's height is what holds every one
  // of them: four rows and the five gaps leave 206 px a row. Every row is
  // full, as the packer reads them, and the old eight names stay among the
  // new, so what reads those frames goes on finding them: `idle` to `rage`
  // on the battle's, `idle`, `back` and `side` on the map's.
  // The map's standing pictures have a row of their own: a stand at the head
  // of a walk's row had the first step drawn after it (the walk sheets).
  const BATTLE_FRAMES = [
    "idle idle1 idle2 idle3",
    "charge lunge attack recover",
    "hurt reel gather rage",
  ];
  const MAP_FRAMES = [
    "down1 down2 down3 down4",
    "up1 up2 up3 up4",
    "side1 side2 side3 side4",
    "idle back side alert",
  ];

  // ---- how each kind of body moves on a map (`body`)
  // Four moments of a walk, not six: the walk sheets asked for six came with
  // two or three poses a row that tell apart, and no front or back row of
  // theirs came as three frames on one foot and three on the other. Drawn 52
  // to 100 px tall, the frames between would differ by a pixel.
  //
  // What the walk sheets taught the lines:
  // - A side is the picture's LEFT or RIGHT, and in side view the NEAR or the
  //   FAR leg: "the left foot" was read another way in each row.
  // - A row is told by what its own side shows. Coming, the foot that steps
  //   is the lowest and largest; going, the one left behind is, its sole
  //   showing. "Heel down" is a side view's.
  // - The cycle is told as a loop with no standing pose in it: the first
  //   step came 78 to 87% the standing picture, a row drawn as a start, a
  //   walk and a stop. The second half is the first with the legs exchanged.
  // - Words did not get the legs to take turns, so they are shown too, on a
  //   pose guide (refs/gait-<body>.png, scripts/sprite-prompt-refs.py): its
  //   poses and these lines are the same, so change them together.
  // Facing LEFT, the NEAR leg is the one on the RIGHT from the front and on
  // the LEFT from behind, so a column is one moment in all three rows.
  // `still`: the standing pictures (row 4); `tallest`: the pose that sets the
  // sheet's scale.
  const LOOP =
    "The four frames of a row are ONE full turn of the movement, and it loops: frame 4 leads straight back into frame 1.";
  const ALERT = "the head up, the eyes wide, the body tensed";
  const LEGS = {
    guide: true,
    cycle: `${LOOP} It does not set off from the standing pose and does not come to rest in it: no frame of these rows stands still, and frame 1 is already in the middle of the movement. Frames 3 and 4 are frames 1 and 2 with the legs of the two sides exchanged, as clearly apart from them as a mirror image.`,
    feet: "FEET: the lowest foot of every frame stands on one level line along the row; a lifted foot is clearly above it, and no frame has every foot in the air.",
    tallest: "the body at its highest",
    alert: ALERT,
    check:
      "1~3행마다 네 칸이 서로 다른 자세인지, 3·4열이 1·2열과 다리가 좌우로 바뀌었는지, 1~3행에 서 있는 그림이 끼지 않았는지 봅니다.",
  };
  const GAITS = {
    biped: {
      ...LEGS,
      verb: "walking",
      still: "standing, both feet flat under the body",
      front: [
        "the leg on the RIGHT steps toward the viewer, its foot lowest on the canvas and largest; the leg on the LEFT is behind, its foot higher up, smaller, darker and half hidden; the body at its lowest",
        "all the weight on the leg on the RIGHT, straight under the body; the knee on the LEFT raised, its foot off the ground; the body at its highest, leaning a little to the RIGHT",
        "the leg on the LEFT steps toward the viewer, its foot lowest and largest; the leg on the RIGHT is behind, its foot higher up, smaller, darker and half hidden; the body at its lowest",
        "all the weight on the leg on the LEFT, straight under the body; the knee on the RIGHT raised, its foot off the ground; the body at its highest, leaning a little to the LEFT",
      ],
      back: [
        "the leg on the LEFT steps away, its foot higher up, smaller and half hidden; the leg on the RIGHT is left behind, its foot lowest and largest, up on its toes with the sole showing; the body at its lowest",
        "all the weight on the leg on the LEFT, straight under the body; the foot on the RIGHT lifted, its sole toward the viewer; the body at its highest, leaning a little to the LEFT",
        "the leg on the RIGHT steps away, its foot higher up, smaller and half hidden; the leg on the LEFT is left behind, its foot lowest and largest, up on its toes with the sole showing; the body at its lowest",
        "all the weight on the leg on the RIGHT, straight under the body; the foot on the LEFT lifted, its sole toward the viewer; the body at its highest, leaning a little to the RIGHT",
      ],
      side: [
        "the NEAR leg stretched forward, heel down; the FAR leg stretched back, up on its toes; the legs open in a wide triangle; the body at its lowest",
        "the NEAR leg straight under the body with all the weight on it; the FAR knee lifted forward, its foot off the ground; the body at its highest",
        "the FAR leg stretched forward, heel down; the NEAR leg stretched back, up on its toes; the legs open in a wide triangle; the body at its lowest",
        "the FAR leg straight under the body with all the weight on it; the NEAR knee lifted forward in front of it, its foot off the ground; the body at its highest",
      ],
    },
    // a trot: the legs in diagonal pairs, so the hind leg that steps is the
    // other side's
    quadruped: {
      ...LEGS,
      verb: "walking on four legs",
      still:
        "standing square on all four feet, all four legs seen from the side",
      front: [
        "the head and chest toward the viewer, the rump small behind them; the foreleg on the RIGHT steps toward the viewer, its foot lowest and largest; the foreleg on the LEFT is behind, higher up, smaller and darker; the body at its lowest",
        "standing on the foreleg on the RIGHT; the one on the LEFT folded, its foot off the ground; the body at its highest",
        "the foreleg on the LEFT steps toward the viewer, its foot lowest and largest; the foreleg on the RIGHT is behind, higher up, smaller and darker; the body at its lowest",
        "standing on the foreleg on the LEFT; the one on the RIGHT folded, its foot off the ground; the body at its highest",
      ],
      back: [
        "the rump and tail toward the viewer, the head beyond them; the hind leg on the RIGHT steps away, its foot higher up and smaller; the one on the LEFT is left behind, its foot lowest and largest, the sole showing; the body at its lowest",
        "standing on the hind leg on the RIGHT; the hind foot on the LEFT lifted, its sole toward the viewer; the body at its highest",
        "the hind leg on the LEFT steps away, its foot higher up and smaller; the one on the RIGHT is left behind, its foot lowest and largest, the sole showing; the body at its lowest",
        "standing on the hind leg on the LEFT; the hind foot on the RIGHT lifted, its sole toward the viewer; the body at its highest",
      ],
      side: [
        "the NEAR foreleg and the FAR hind leg stretched forward, the FAR foreleg and the NEAR hind leg stretched back, both pairs open wide; the body at its lowest",
        "the NEAR foreleg and the FAR hind leg straight under the body; the FAR foreleg and the NEAR hind leg folded, their feet off the ground; the body at its highest",
        "the FAR foreleg and the NEAR hind leg stretched forward, the NEAR foreleg and the FAR hind leg stretched back, both pairs open wide; the body at its lowest",
        "the FAR foreleg and the NEAR hind leg straight under the body; the NEAR foreleg and the FAR hind leg folded, their feet off the ground; the body at its highest",
      ],
    },
    // the legs in two sets of four, each side's first and third with the
    // other's second and fourth
    spider: {
      ...LEGS,
      verb: "crawling",
      still: "standing on all eight feet, the legs spread evenly",
      tallest: "the lifted legs' knees at their highest",
      front: [
        "the face toward the viewer; counted from the head, the first and third legs on the RIGHT and the second and fourth on the LEFT are lifted, their knees high, their tips off the ground; the other four stand",
        "those four are set down toward the viewer, the other four stretched back; all eight tips on the ground, the legs in uneven bunches; the body at its lowest",
        "the first and third legs on the LEFT and the second and fourth on the RIGHT are lifted, their knees high, their tips off the ground; the other four stand",
        "those four are set down toward the viewer, the other four stretched back; all eight tips on the ground, the legs in uneven bunches; the body at its lowest",
      ],
      back: [
        "the abdomen toward the viewer, the head hidden beyond it; the first and third legs on the LEFT and the second and fourth on the RIGHT are lifted, their knees high, their tips off the ground; the other four stand",
        "those four are set down away from the viewer, the other four stretched toward the viewer; all eight tips on the ground; the body at its lowest",
        "the first and third legs on the RIGHT and the second and fourth on the LEFT are lifted, their knees high, their tips off the ground; the other four stand",
        "those four are set down away from the viewer, the other four stretched toward the viewer; all eight tips on the ground; the body at its lowest",
      ],
      side: [
        "the first and third NEAR legs and the second and fourth FAR legs are lifted and reach forward, their knees high, their tips off the ground; the other four stand",
        "those four are set down far forward, the other four stretched far back; all eight tips on the ground; the body at its lowest",
        "the second and fourth NEAR legs and the first and third FAR legs are lifted and reach forward, their knees high, their tips off the ground; the other four stand",
        "those four are set down far forward, the other four stretched far back; all eight tips on the ground; the body at its lowest",
      ],
    },
    // the same four moments from every side, told once
    // One frame of four in the air: the packer takes a row's ground from the
    // middle of its frames' lowest points (`ground`), so it stays up there.
    jelly: {
      verb: "hopping",
      cycle: `${LOOP} The jelly keeps its volume: flatter is wider, taller is narrower.`,
      feet: "FEET: the base sits on one level line in frames 1, 2 and 4 of a row; only frame 3 is above it.",
      tallest: "the frame in the air, measured from the row's line",
      still: "at rest, its own shape, the base flat on the ground",
      alert: "drawn up a little taller, the eyes wide",
      moments: [
        "squash: pressed down to about three quarters of its height and wider, the base spread",
        "spring: stretched up to about a fifth taller and narrower, the base still touching the ground",
        "in the air: the whole body off the ground by about a quarter of its height, rounded, only the background under it",
        "landing: the base down again, a little lower than at rest, bulging at the rim",
      ],
      front: "both eyes level",
      back: "no face, only the jelly and its shine",
      check:
        "1~3행에서 3열만 땅에서 떠 있는지, 납작한 칸은 넓고 솟은 칸은 좁은지, 곁에 튀는 방울이나 착지 표시가 없는지 봅니다.",
    },
    wings: {
      verb: "flying",
      cycle: `${LOOP} Only the wings travel; the head and the body hang still.`,
      feet: "HEIGHT: it stands on nothing: the head and the body are drawn at one height in every frame of a row, whatever the wings do.",
      tallest: "the top of the wings' beat",
      still: "hanging in the air, the wings half way down",
      alert: ALERT,
      moments: [
        "the wings half way down, spread wide and level",
        "the bottom of the beat: the wings swept down, their tips below the body",
        "coming up: the wings folded at the joint, close to the body and narrow",
        "the top of the beat: the wings raised high, their tips above the head",
      ],
      front: "a wing to each side, the two always alike",
      back: "no face, a wing to each side, the two always alike",
      check:
        "1~3행에서 네 칸의 날개가 서로 다른지, 머리와 몸이 한 행에서 같은 높이인지 봅니다.",
    },
    flame: {
      verb: "floating",
      cycle: `${LOOP} Only the flame's tongues travel; the bright core hangs still.`,
      feet: "HEIGHT: it stands on nothing: the core is drawn at one height and one size in every frame of a row.",
      tallest: "the tall tip straight up",
      still: "hanging in the air, the tall tip straight up",
      alert: "drawn up a little taller, the eyes wide",
      moments: [
        "the tall tip straight up, short tongues at its sides",
        "the tip bent to the RIGHT, the tongue on the LEFT rising",
        "the tip broken: shorter and forked, the flame at its broadest",
        "the tip bent to the LEFT, the tongue on the RIGHT rising",
      ],
      front: "the face in the core",
      back: "no face, only the fire",
      check:
        "1~3행에서 불꽃 끝이 칸마다 다른지, 얼굴이 한 행에서 같은 자리·같은 크기인지, 몸에서 떨어진 불씨가 없는지 봅니다.",
    },
  };

  // ---- a body at rest in battle, four frames that loop. The received idle2
  // is the idle a little lower, and a flier's two hold their wings alike.
  const BREATH = (loose) =>
    `one slow breath in four frames that loops, the feet planted on the same spots: idle (breathed in, the body at its tallest) | half way down (the body a little lower; ${loose ? `${loose} still up` : "the shoulders sinking, the chest still full"}) | breathed out (the body at its lowest, about 3 art pixels down, the knees giving, drawn in; not wider, not moved sideways) | half way up (the body rising; ${loose ? `${loose} still down` : "the chest filling, the shoulders still low"})`;
  const RESTS = {
    biped: BREATH,
    quadruped: BREATH,
    spider: BREATH,
    jelly: (loose) =>
      `one slow wobble in four frames that loops, the base on the same spot: idle (its own shape) | sinking (a little lower, the rim bulging; ${loose} still up) | the lowest (about 3 art pixels down, a touch wider) | rising (a little taller and narrower than at first; ${loose} still down)`,
    wings: () =>
      "one beat of the wings in four frames that loops, the head and the body still: idle (the wings half way down, spread wide) | the bottom of the beat (the wings swept down, their tips below the body) | coming up (the wings folded at the joint, close and narrow) | the top of the beat (the wings raised high)",
    flame: () =>
      "one flicker in four frames that loops, the core still: idle (the tall tip straight up) | the tip bent to the right | the tip shorter and forked, the flame at its broadest | the tip bent to the left",
  };
  const GATHERS = {
    jelly: "sunk low and dense, the rim pulled in",
    wings: "the wings folded close, the head down",
    flame: "the flame sunk low and dense",
  };
  const hovers = (c) => c.body === "wings" || c.body === "flame";
  const battleFeet = (c) =>
    hovers(c)
      ? "HEIGHT: it stands on nothing: in a row the head and the body are drawn at one height; only the lunge and the attack may dip."
      : `FEET: every frame of a row stands on one level line, the character centred over it. Only the lunge (row 2, frame 2) may leave the ground; in the attack ${c.body === "jelly" ? "the base" : "at least one foot"} is down on the line.`;

  // ---- the lines of both sheets
  // The largest pose sets the scale and the px is what comes of it: asked
  // for a height alone, the received figures came to fill their cells, as
  // close as 8 px to each other.
  const sizeBy = (px, largest) =>
    `SIZE: one scale for every frame, never zoomed in or out, set by the largest pose (${largest}): that one fits its cell with the gap below, and every other frame is drawn at the same scale. At rest the character then comes about ${px} px tall on a ${CANVAS} canvas (scale it up with a larger canvas).`;
  // common.js SPACING's last line asks for the small marks that belong to a
  // frame. Of the 23 received hurts 20 came with two ticks by the head, and
  // the slimes' leaps with loose drops: these sheets ask for none.
  const APART =
    "SPACING: each frame is one figure on its own: no two figures touch or overlap (tails, wings and weapons included), with a clear gap of 40 px or more between them and from the canvas edge. If a wide or tall pose would not leave that gap, draw every frame smaller, never closer.";
  const ONLY_BODY = `${NO_EFFECTS} No marks beside a figure either: no sweat drops, stars, impact or landing lines, splashes or loose drops. A frame holds the character's own body and nothing else.`;
  // Four of the bosses (`coarse`) came 33 to 47 art pixels tall, where the
  // hero beside them is 48 and stands 0.7 times their height, so they are
  // asked for finer; the others as fine as they stand beside the GOBLIN in a
  // pack.
  const finenessLine = (c) =>
    `PIXELS: crisp pixel art, ${c.twinOf ? "as fine as IMAGE 2" : c.coarse ? "finer than IMAGE 1, whose pixels are coarse" : "as fine as IMAGE 1 or finer, never chunkier"}: the character at rest about ${c.fine} art pixels tall, a dark outline about one art pixel wide.`;
  const DESIGN =
    "Take the design from it: silhouette, proportions, face, props, colours, drawing style and outline.";
  const OLD_FRAMES =
    "top row idle, breathing out, charge, attack; bottom row hurt, rage, walking, seen from behind";
  // An attached sheet's poses are followed, not only its design. In battle
  // that is wanted, its poses being the movements' own; on a map it is not,
  // nor for a variant, whose poses are its kind's (its IMAGE 2).
  const IMAGE1_BATTLE = `IMAGE 1 (attached) is this character's present sheet in the game, 8 single poses: ${OLD_FRAMES}. ${DESIGN} Its idle, charge, attack, hurt and rage are the key poses of the new sheet, corrected as the lines below say; the frames between them are new drawings. Leave out the marks and loose drops beside its figures.`;
  // On a map IMAGE 1 is the new sheet with the two stands it has a drawing of
  // set in their cells (scripts/sprite-prompt-refs.py): the received sheet's
  // walking picture is one frozen moment, and every step would come like it.
  const TWO_STANDS =
    "on this sheet's own layout, with only two frames of row 4 drawn: seen from behind (frame 2) and from the side (frame 3)";
  // The backs of the TROLL KING, the GOBLIN, the ORC and the WOLF came in
  // mid-step and the SALAMANDER's idle with a foreleg up.
  const image1Map = (legs) =>
    `IMAGE 1 (attached) is this character ${TWO_STANDS}. ${DESIGN} Take the size and the places from it too. Draw those two again there, as row 4 says${legs ? " (every foot flat on the ground, also one that is lifted or shows its sole in IMAGE 1)" : ""}, and fill the other fourteen frames.`;
  const IMAGE1_TWIN = `IMAGE 1 (attached) is this character's present sheet in the game, 8 single poses. ${DESIGN} Take no pose and no layout from it: those are IMAGE 2's. Leave out the marks and loose drops beside its figures.`;
  const IMAGE1_TWIN_MAP = `IMAGE 1 (attached) is this character ${TWO_STANDS}. ${DESIGN} Take no pose from it: the poses are IMAGE 2's.`;
  const image2New = (name, sheet) =>
    `IMAGE 2 (attached) is the ${name}'s new ${sheet} sheet from the same game. Draw the same frames over again, frame by frame: its layout, poses, size and pixel density, with this character's own body and colours from IMAGE 1.`;
  const IMAGE2_GUIDE =
    "IMAGE 2 (attached) is a pose guide in the very same layout, not a character: a grey dummy, the limbs of its own left side blue, those of its own right side orange, a limb behind the body darker. Copy its legs frame by frame: which foot is in front, which is off the ground and how high, how high the body stands on them. Take nothing else from it: not its colours, its thin limbs, its shapes or its smooth lines; the body, its proportions and its limbs' thickness are IMAGE 1's.";
  // The GOBLIN's first map sheet (2026-12-26, Antigravity's generator) stepped
  // as asked but in the dummy's build, slim on long legs, and only its stands
  // in the goblin's own. Said as the hero's cape is (walk.js HERO_CAPE), which
  // that generator then kept; this line is not tried yet.
  const BODY_KEPT =
    "THE BODY IS IMAGE 1's IN ALL 16 FRAMES. The dummy of IMAGE 2 is slimmer and longer in the leg than this character: in rows 1 to 3 the head is as large, the body as wide and the legs as short and as thick as in IMAGE 1 and in row 4, the head's share of the height the same. A walking frame slimmer or longer in the leg than the standing ones is wrong.";
  // Told only to sway, a cape came drawn anew in every frame: so how far.
  const motion = (c, rows, how, more) =>
    `MOTION: the frames of ${rows} are played one after the other: each is a clearly different drawing of the next moment, never the same drawing twice. ${how} The same size, shape and colours in every frame: ${c.kept}.${c.loose ? ` Half a beat behind the body: ${c.loose}; each keeps the shape and the side it has in the first frame of the row and moves by no more than ${c.body === "jelly" ? 3 : 2} art pixels${more}.` : ""}`;

  // ---- the new sheets' files: beside the present one, which the game goes
  // on using (`have`), and not over it
  const REFS = "refs/";
  const newSheet = (c, which) => c.have.replace(/\.png$/, `-${which}.png`);
  const fileName = (path) => path.split("/").pop();
  const SHEET_KO = { battle: "전투", map: "맵 이동" };
  // One card of each kind of movement, to look at before the others are made:
  // no card of these layouts has been through a generator yet.
  const FIRST = [
    "goblin battle",
    "goblin map",
    "slime map",
    "bat map",
    "wolf map",
  ];
  const noteOf = (c, which, what, check) =>
    [
      FIRST.includes(`${c.id} ${which}`)
        ? "먼저 뽑아 볼 다섯 장(고블린 전투·맵, 슬라임·박쥐·늑대 맵) 가운데 하나입니다. 나머지는 이 결과를 보고 뽑습니다."
        : "",
      c.twinOf
        ? `원종 ${c.twinOf.name} 의 새 ${SHEET_KO[which]} 시트(${fileName(c.twinOf[which])})를 먼저 받아 그림 2 로 붙인 뒤에 뽑습니다. 옛 시트는 배치가 달라 대신 붙이지 않습니다.`
        : "",
      what,
      `받은 그림은 art-src/sheets/${fileName(newSheet(c, which))} 로 저장합니다. 지금 게임이 쓰는 ${fileName(c.have)} 는 덮어쓰지 않습니다.`,
      `받으면 ${check}`,
      c.note[which],
    ]
      .filter(Boolean)
      .join(" ");

  // ---- a foe's two cards: its battle (`id`) and its walks (`id`-map)
  // `body`: its GAITS; `fine`: the art pixels it is tall, `coarse`: its
  // present sheet has far fewer; `size`: its height at rest on each sheet;
  // `largest`: the pose that sets the battle sheet's scale (a map's is its
  // gait's `tallest`); `kept`: what never changes, `loose`: what trails, if
  // anything does; `manner`: how this one moves; `held`: the hand its weapon
  // is in, or where its tail goes, by view (row 4 has all three); `blow`: the
  // four frames of its blow; `rage`; `hurt` and `alert`, where the common one
  // does not fit the body; `fix`: what its present battle poses have wrong;
  // `note`: what is this one's only; `twinOf`: a variant's kind (recoloured).
  function foeCards(c) {
    const gait = GAITS[c.body];
    const who = `${c.en} (${c.boss ? "boss" : "monster"}), ${c.look}.`;
    const twin = c.twinOf;
    // a variant's poses are its kind's new sheet's
    const guide = gait.guide && !twin;
    const numbered = (list) =>
      list.map((t, i) => `(${i + 1}) ${t}`).join(" | ");
    const row = (n, way, view) =>
      gait.moments
        ? `Row ${n}, ${view}${gait[way] ? `, ${gait[way]}` : ""}.`
        : `Row ${n}, ${view}: ${numbered(gait[way])}.`;
    const battle = [
      `Pixel-art sprite sheet of ONE game character, its BATTLE ANIMATIONS: ${who}`,
      ...(twin
        ? [IMAGE1_TWIN, image2New(twin.name, "battle")]
        : [IMAGE1_BATTLE]),
      finenessLine(c),
      bodyPlan(c.plan),
      "VIEW: side view, slightly turned (3/4), facing LEFT toward the hero in every frame. Not top-down, not isometric.",
      "",
      sheetLine("4 columns x 3 rows of frames (12 frames)"),
      sizeBy(c.size.battle, c.largest),
      battleFeet(c),
      APART,
      background(c.bg),
      ONLY_BODY,
      "",
      "ROWS, each read left to right:",
      `Row 1, AT REST, ${RESTS[c.body](c.loose)}.`,
      `Row 2, ONE BLOW in four frames: charge (wound up, the moment before: ${c.blow.charge}) | lunge (on its way, not there yet: ${c.blow.lunge}) | attack (the moment the blow lands: ${c.blow.attack}) | recover (just after: ${c.blow.recover}).${c.fix ? ` Unlike IMAGE 1, ${c.fix}.` : ""}`,
      `Row 3, two short movements: hurt (${c.hurt ?? "struck: the head and body thrown back to the right, eyes squeezed shut"}) | reel (still off balance: the body swaying back upright, one eye opening) | gather (drawing itself together: ${GATHERS[c.body] ?? "crouched low, the weight back, the head down"}, the eyes fixed on the hero) | rage (${c.rage}).`,
      "",
      motion(
        c,
        "a row",
        "Row 1 is quiet and even; in row 2 the pose changes boldly from frame to frame.",
        ", further only in row 2",
      ),
    ].join("\n");
    const map = [
      `Pixel-art sprite sheet of ONE game character ${gait.verb.toUpperCase()} on a map in three directions: ${who}`,
      ...(twin
        ? [IMAGE1_TWIN_MAP, image2New(twin.name, "map")]
        : guide
          ? [image1Map(true), IMAGE2_GUIDE, BODY_KEPT]
          : [image1Map(false)]),
      finenessLine(c),
      bodyPlan(c.plan),
      "VIEW: row 1 straight from the front and row 2 straight from behind, the body turned to neither side; row 3 from the side, turned a little (3/4) toward the viewer, never a flat profile. Not top-down, not isometric.",
      "",
      sheetLine("4 columns x 4 rows of frames (16 frames)"),
      sizeBy(c.size.map, gait.tallest),
      gait.feet,
      APART,
      background(c.bg),
      ONLY_BODY,
      "",
      `CYCLE: rows 1 to 3 are the same movement seen from three sides, the same moment in the same column. ${gait.cycle}`,
      ...(gait.moments ? [`The four moments: ${numbered(gait.moments)}.`] : []),
      "",
      "ROWS, each read left to right (LEFT and RIGHT are the sides of the picture):",
      row(1, "front", "coming toward the viewer, seen straight from the front"),
      row(2, "back", "going away, seen straight from behind"),
      row(3, "side", "going to the LEFT, side view facing LEFT"),
      ...(gait.moments
        ? []
        : [
            "In side view (rows 3 and 4) NEAR is the side of the body toward the viewer, FAR the other, its limbs a shade darker.",
          ]),
      `Row 4, NOT part of the movement: four separate pictures. Three are the character ${gait.still}: (1) from the front, as row 1 sees it | (2) from behind, as row 2 sees it | (3) from the side facing LEFT, as row 3 sees it. The last, (4), is the side view again the moment it notices someone on the LEFT: ${c.alert ?? gait.alert}; no exclamation mark is drawn.`,
      ...(c.held ? [c.held] : []),
      "",
      motion(
        c,
        "each of rows 1 to 3",
        `${c.manner} It moves in place: the body stays over the middle of its frame and does not travel along the row.`,
        "",
      ),
    ].join("\n");
    const card = (which, own) => ({
      id: c.id,
      group: c.group,
      ko: `${c.ko} · ${SHEET_KO[which]}`,
      en: c.en,
      ref: c.have,
      style: twin?.[which],
      styleLabel: twin && `원종 ${twin.name} 의 새 ${SHEET_KO[which]} 시트`,
      twin: !!twin,
      have: c.have,
      redo: true,
      ...own,
      smeta: {
        canvas: CANVAS,
        height: `${c.size[which]}px`,
        bg: c.bg,
        ...own.smeta,
      },
    });
    const k = c.battle ?? BATTLE;
    return [
      card("battle", {
        note: noteOf(
          c,
          "battle",
          `자세마다 한 장이던 전투 그림을 대기 4장, 일격 4장(준비·돌진·타격·회수), 피격 2장, 격노 2장으로 잇는 새 배치입니다.${c.coarse ? ` 점이 굵던 지금 시트보다 곱게(키 ${c.fine}점) 요청합니다.` : ""}`,
          `대기 네 장이 서로 다른지${hovers(c) ? "(머리와 몸은 같은 높이)" : ""}, lunge 가 아직 치기 전이고 attack 이 닿은 순간인지, 그림 곁에 충격 표시나 방울이 없는지 봅니다.`,
        ),
        frames: BATTLE_FRAMES,
        smeta: { grid: "4x3", game: `전투 ${onScreen(c.h, k)}` },
        sheet: battle,
      }),
      card("map", {
        id: `${c.id}-map`,
        note: noteOf(
          c,
          "map",
          `방향마다 한 장이던 맵 그림을 앞·뒤·왼쪽 옆 네 칸씩의 이동 주기와 서 있는 그림 네 칸(앞, 뒤, 옆, 막 알아챈 순간)으로 늘린 새 배치입니다. 그림 1 은 새 배치에 지금 시트의 뒷모습과 서 있는 옆모습만 놓은 것${guide ? "이고, 그림 2 는 걸음 자세 안내입니다" : "입니다"}. 지금 게임의 시트는 걷는 칸이 굳은 한 순간이라 첨부하지 않습니다. 오른쪽은 게임이 왼쪽을 뒤집습니다.`,
          `${gait.check}${guide ? " 안내 그림의 파랑·주황이나 가는 다리가 옮지 않았는지도 봅니다." : ""}`,
        ),
        ref: `${REFS}foe-${c.id}.png`,
        refLabel: "서 있는 두 칸만 놓은 새 배치(디자인·크기 기준)",
        ...(guide && {
          style: `${REFS}gait-${c.body}.png`,
          styleLabel: "걸음 자세 안내",
        }),
        frames: MAP_FRAMES,
        smeta: { grid: "4x4", game: `맵 ${onScreen(c.h, c.map ?? k / 2)}` },
        sheet: map,
      }),
    ];
  }

  const MONSTER = { group: "몬스터" };
  const VARIANT = { group: "변종" };
  // A variant is its kind's body, poses and sizes in its own colours, which
  // only its `look` names, its new sheets asked beside its kind's: the six
  // came at their kinds' sizes when asked so (the head comment). Its poses
  // are its IMAGE 2's, so its kind's `fix`, of an IMAGE 1's, is not its own.
  const recoloured = (kind, c) => ({
    ...kind,
    ...VARIANT,
    fix: undefined,
    twinOf: {
      name: kind.en,
      battle: newSheet(kind, "battle"),
      map: newSheet(kind, "map"),
    },
    ...c,
  });

  Object.assign(P, {
    foeCards,
    MONSTER,
    VARIANT,
    recoloured,
  });
})();
