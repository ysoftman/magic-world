// Load order: after common.js and gaits/*.js (`P.GAITS`). The builder of a
// foe's cards (bosses.js, monsters.js and variants.js call it).
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    BATTLE,
    CANVAS,
    GAITS,
    NO_EFFECTS,
    SHEETS,
    background,
    bodyKept,
    bodyPlan,
    onScreen,
    sheetLine,
  } = P;

  // ---- a foe's two sheets, its battle and its walks on a map
  // The received sheets are 4x2: a picture a pose, and on a map one a way,
  // hopped along. These two ask for movements. Two sheets, not one: the 40
  // frames on one canvas would leave a boss less than a sheet px a screen px
  // in battle. In a cell less the 40 px gap, the received sheets' largest
  // poses leave 1.3 to 1.55 (the bosses) and 2.1 to 2.9 (the others) in
  // battle at 4x3. Every row is full, as the packer reads them, and the old
  // eight names stay among the new, so what reads those frames goes on finding
  // them: `idle` to `rage` on the battle's, `idle`, `back` and `side` on the
  // map's (whose side breathed out is `sideOut`: `side2` is a step).
  //
  // The map's is the walk cards' 7x4 (walk.js): a stand and a cycle of six.
  // It was asked at 4x4 first, four moments a way, as the first walk sheets
  // had come with two or three poses a row that tell apart. The hero's three
  // of 2026-12-27, asked a line a column beside a guide that shows every one,
  // came with six in their side rows and both steps from behind, so a foe is
  // asked so too. Seven columns leave a figure 179 px across, so its width
  // sets the scale: 1.4 to 1.6 sheet px a screen px (the bosses) and 2.3 to
  // 3.8 (the others).
  const BATTLE_FRAMES = [
    "idle idle1 idle2 idle3",
    "charge lunge attack recover",
    "hurt reel gather rage",
  ];
  // Its second battle sheet, the drawings between those twelve, asked beside
  // the first once that one is in (`between`): four pictures carried a blow of
  // 0.7 s, each of them held 150 to 200 ms and gone at once for the next. Not
  // 24 frames on one canvas: in 6 columns a cell less its gap is 216 px wide,
  // and the GOBLIN's attack is 310 on the first sheet, so all of it would come
  // a third smaller. In the packer they are MOTION, in the game BETWEEN_POSES
  // (foePoses.ts), in the guides battle.py's MOTION.
  const MOTION_FRAMES = [
    "ready ready2 draw coil",
    "push swing follow settle",
    "flung steady uncurl blink",
  ];
  const MAP_FRAMES = [
    "idle down1 down2 down3 down4 down5 down6",
    "back up1 up2 up3 up4 up5 up6",
    "side side1 side2 side3 side4 side5 side6",
    "idle2 back2 sideOut sideBlink notice alert alert2",
  ];

  // a line of the data or of a gait ends in a full stop once, whoever wrote it
  const stop = (text) => (/[.!?]$/.test(text) ? text : `${text}.`);
  const stopKo = (text) =>
    text.endsWith("지") ? `${text} 봅니다.` : stop(text);
  const columns = (list) =>
    list.map((text, i) => `Column ${i + 1}: ${stop(text)}`);

  // ---- what is said by the kind of body (`body`), but for how it moves on a
  // map (gaits/<body>.js)
  // `build`: what of a walking frame must be as in the standing one, and
  // `wrong`: how it goes wrong (bodyKept); `rest`: what row 4 of a map does;
  // `gaps`: where the background shows inside a figure (common.js background),
  // unless the foe says its own; `dummy` and `copy`: what the battle's pose
  // guide draws it as and what to take from that (image2Battle).
  const GREY = "a grey dummy of this character's build";
  const LEGS = {
    build:
      "the head is as large, the body as wide and the legs as short and as thick",
    wrong: "slimmer or longer in the leg",
  };
  const BODIES = {
    biped: {
      ...LEGS,
      rest: "standing on both feet",
      gaps: "between its legs, under an arm",
      dummy: () => `${GREY}, its NEAR limbs blue, its FAR limbs orange`,
      copy: "how high the body is, which way it leans, where each hand, each foot and every other part is",
    },
    quadruped: {
      ...LEGS,
      build:
        "the head is as large, the trunk as long and as deep and the legs as short and as thick",
      rest: "standing square on its four feet",
      gaps: "between its legs, under the tail",
      dummy: () => `${GREY}, its NEAR legs blue, its FAR legs orange`,
      copy: "how high the head, the chest and the rump are, where each foot and every other part is",
    },
    spider: {
      build:
        "the head and the abdomen are as large and the eight legs as long and as thick",
      wrong: "smaller in the body or thinner in the legs",
      rest: "standing on all eight feet",
      gaps: "between its legs",
      dummy: () => `${GREY}, its NEAR legs blue, its FAR legs orange`,
      copy: "how high the body hangs, which way it tilts, where each of the eight legs bends and where its tip is",
    },
    jelly: {
      build: "the jelly has the same volume and the face is as large",
      wrong: "smaller, or with a smaller face,",
      rest: "sitting still on its base",
      gaps: "under a bent tip or a lifted rim",
      dummy: () => GREY,
      copy: "how tall and how wide the body is, which way it bulges, how far its base is off the ground, where the eyes and the piece on its top are",
    },
    wings: {
      build:
        "the head and the body are as large and a wing, where it is open, as long and as broad",
      wrong: "smaller in the body or shorter in the wing",
      rest: "hanging still in the air",
      gaps: "between its wings, between its legs",
      // a stiff wing is one of two on a side
      dummy: (c) => {
        const wing = c.stiff ? "wings" : "wing";
        return `${GREY}, its NEAR ${wing} blue, its FAR ${wing} orange`;
      },
      copy: "how the body is tilted, how open or folded each wing is, where its tip is, where every other part is",
    },
    flame: {
      build: "the core is as large and the face on it as large",
      wrong: "smaller in the core or the face",
      rest: "hanging still in the air",
      gaps: "between two of its tongues",
      dummy: () => `${GREY}, the core lightest`,
      copy: "how tall and how broad the flame is, which way its tip and its tongues point, where the core and the face are",
    },
  };
  const hasLegs = (c) => ["biped", "quadruped", "spider"].includes(c.body);
  const hovers = (c) => c.body === "wings" || c.body === "flame";
  // its whole outline moves, the jelly's top piece and the flame's tongues
  // from side to side with it
  const reshapes = (c) => c.body === "jelly" || c.body === "flame";

  // ---- the lines of both sheets
  // common.js SPACING's last line asks for the small marks that belong to a
  // frame. Of the 23 received hurts 20 came with two ticks by the head, and
  // the slimes' leaps with loose drops: these sheets ask for none.
  // Seven figures 179 px wide and 40 px apart leave a map's outer ones 20 px
  // (its guide's do too).
  const apart = (edge) =>
    `SPACING: each frame is one figure on its own: no two touch or overlap (tails, wings and weapons included), with a clear gap of 40 px or more between them and ${edge}from the canvas edge. If a wide or tall pose would not leave it, draw every frame smaller, never closer.`;
  // Fire is among the effects not to draw, and a flame's body is fire.
  const onlyBody = (c) =>
    `${NO_EFFECTS}${c.body === "flame" ? " The flame that is its body is no effect: draw it whole." : ""} No marks beside a figure either: no exclamation mark, sweat drops, stars, impact or landing lines, splashes or loose drops. A frame holds the character's own body and nothing else.`;
  const groundOf = (c) => background(c.bg, c.gaps ?? BODIES[c.body].gaps);
  // `bold`: in battle the columns shut an eye, bend an ear, fling a tail to the
  // other side, so there a column goes before both of these rules. On a map
  // each way's `seen` holds the side of what trails.
  const steady = (c, bold = false) => {
    const same = bold
      ? "The same size and colours in every frame, and the same shape but where a column changes it"
      : "The same size, shape and colours in every frame";
    const free = bold
      ? " and on the side of the row's first frame, unless a column says further or the other side"
      : "";
    return `${same}: ${c.kept}.${c.loose ? ` Half a beat behind the body: ${c.loose}, by no more than ${c.body === "jelly" ? 3 : 2} art pixels${free}.` : ""}`;
  };

  // ---- the GOBLIN's battle card, asked of all of them once: a design (IMAGE 1)
  // and a dummy in twelve poses (IMAGE 2). Its sheet of it is in the game. Of
  // the others twelve sheets came like their dummies, plain in the face and
  // thin in the outline, so those are asked as fillSheet has it, and these
  // lines are the GOBLIN's alone. Its breath came with the fourth frame as tall
  // as the first, 10px over the third: so the way up is told by the height of
  // the way down.
  const andLoose = (c, how) => (c.loose ? `; ${c.loose} ${how}` : "");
  const REST = {
    title:
      "ROW 1, AT REST: one slow breath in four frames that loops, column 4 leading straight back into column 1. The feet stay planted on the same spots and are drawn the same in all four.",
    columns: (c) => [
      "idle, breathed in: its plain stand, the body at its tallest, the eyes open and on the hero",
      `idle1, half way down: the body a little lower than in column 1, the shoulders sinking first, the chest still full${andLoose(c, "still up")}`,
      `idle2, breathed out: the body at its lowest, about 3 art pixels lower than in column 1, the shoulders down, the chest drawn in, the knees giving a little; not wider, not moved sideways${andLoose(c, "down with it")}`,
      `idle3, half way up: the body as low as in column 2 and not yet as tall as in column 1, the chest filling first, the shoulders still low${andLoose(c, "still down")}`,
    ],
  };
  // The feet are what the received sheets had wrong most often, and its
  // columns say only "the front foot": it is the FAR one, at rest in IMAGE 1
  // and in every cell of its guide. Not "the LEFT one": it is the body's own
  // right foot.
  const BATTLE_FEET =
    "FEET: every frame of a row stands on one level line, the character centred over it. The front foot is the FAR one in every frame. Only the lunge may leave the ground.";

  const image1Battle = (c) =>
    `IMAGE 1 (attached) is this character's present sheet in the game, 8 single poses. Take the design from it: silhouette, proportions, face, props, colours, drawing style and outline, with the same ${c.same} in all 12 frames. Take no pose, no layout and no size from it, and leave out the marks and loose drops beside its figures.`;
  // Its poses and the columns are the same twelve, so change them together.
  // Every cell faces LEFT, so the dummy's own left side is the NEAR one.
  const image2Battle = (c) =>
    `IMAGE 2 (attached) is a pose guide in this sheet's layout, not a character: ${BODIES[c.body].dummy(c)}. Copy its pose cell by cell: ${BODIES[c.body].copy}. The columns below put the same twelve poses in words and add the face. Do not copy its colours, its plain shapes or its smooth lines: how the character looks is IMAGE 1's.`;
  const battlePixels = (c) =>
    `PIXELS: crisp pixel art, as fine as IMAGE 1 or finer, never chunkier: the character at rest about ${c.fine} art pixels tall, a dark outline about one art pixel wide.`;
  // The largest pose sets the scale and the px is what comes of it: asked for
  // a height alone, the received figures came to fill their cells, as close as
  // 8 px to each other.
  const battleSize = (c) =>
    `SIZE: one scale for every frame, never zoomed in or out. At rest the character is as tall as the dummy in IMAGE 2's first cell, about ${c.size.battle} px on a ${CANVAS} canvas (more on a larger one), and the largest pose (${c.largest}) fits its cell with the gap below.`;
  const BATTLE_CHECK =
    "CHECK before finishing: every cell has the pose of that cell in IMAGE 2, and the four of row 1 are four different drawings; the character is one size in all 12 frames, no smaller where it stretches and no larger where it crouches; every frame has all of its parts and nothing is drawn beside it.";

  const battleSheet = (c) =>
    [
      `Pixel-art sprite sheet of ONE game character, its BATTLE ANIMATIONS: ${c.en} (${c.boss ? "boss" : "monster"}), ${c.look}.`,
      image1Battle(c),
      image2Battle(c),
      `${c.seen.what.toUpperCase()}, IN ALL 12 FRAMES. At rest, seen from this side, ${stop(c.seen.side)} They leave those places only where a column below says so.`,
      battlePixels(c),
      bodyPlan(c.plan),
      "VIEW: side view, slightly turned (3/4), facing LEFT toward the hero in every frame. Not top-down, not isometric. LEFT and RIGHT are the sides of the picture; NEAR is the side of the body toward the viewer, FAR the other, its limbs a shade darker.",
      "",
      sheetLine("4 columns x 3 rows of frames (12 frames)"),
      battleSize(c),
      BATTLE_FEET,
      apart(""),
      groundOf(c),
      onlyBody(c),
      "",
      REST.title,
      ...columns(REST.columns(c)),
      "",
      `ROW 2, ONE BLOW in four frames, the pose changing boldly from each to the next.`,
      ...columns([
        `charge, drawn back, the moment before: ${c.blow.charge}`,
        `lunge, on its way and not there yet: ${c.blow.lunge}`,
        `attack, the moment the blow lands: ${c.blow.attack}`,
        `recover, just after: ${c.blow.recover}`,
      ]),
      "",
      "ROW 3, two movements of two frames each: struck and catching itself, then gathering itself and raging.",
      ...columns([
        `hurt, ${c.hurt}`,
        `reel, still off balance: ${c.reel}`,
        `gather, drawing itself together: ${c.gather}`,
        `rage: ${c.rage}`,
      ]),
      "",
      `MOTION: the frames of a row are played one after the other. ${steady(c, true)}`,
      BATTLE_CHECK,
    ].join("\n");

  // ---- the battle card of all the others: a sheet that holds the six poses
  // the game has, in their own cells, and six empty ones (refs/fill-<id>.png,
  // scripts/prompt_guides/fill.py). Its own poses keep a character itself, as
  // they do on a gap's sheet (gapSheet), where a dummy makes it a dummy. The
  // generator's pale star lands on the last cell, the rage it was given.
  // The three tried first (ORC, WASP, GLACIER GOLEM) all took the struck face
  // of row 3 into the reel beside it, eyes shut or the mask gone, so a line of
  // that row says whose face it has. And the last of the breath came as tall as
  // the idle after it (204 px to 200, 228 to 230), so it is told how low it is.
  const BACK = { blue: "#0000FF", green: "#00FF00", magenta: "#FF00FF" };
  const backOf = (c) =>
    Object.keys(BACK).find((name) => BACK[name] === c.bg.toUpperCase());
  // Row 1 of a body: what its two drawn cells are, then its two new ones. The
  // received idle2 is the idle a little lower; a flier's and a flame's two hold
  // their wings and their tip alike, so each of those says its own (`beat`).
  //
  // Asked for "half way down" and "as low as column 2", the two came lower than
  // the breathed out frame itself (KING SLIME 192 px between 219 and 215, SLIME
  // 183 and 170 between 204 and 197), and the WOLF's as another pose, its tail
  // down and a fourth leg out. So each is one of the two drawn over again, what
  // stays where it is is named (`fill.stays`), and no line says low or sunk.
  const HALFWAY =
    "Their tops are both halfway between the tops of columns 1 and 3, never lower than column 3's.";
  const breathing = (stays, sinks, rises) => ({
    title: (c) =>
      `ROW 1, ONE SLOW BREATH that loops, so slight that the four frames look nearly alike. Column 1 is breathed in, column 3 breathed out. Columns 2 and 4 are these two drawn over again, NOT a new pose and NOT a crouch: ${c.fill.stays ?? stays} exactly as in column 1${c.fill.feet ? `, ${c.fill.feet}` : ""}. ${HALFWAY}`,
    down: () => `column 1 over again, ${sinks} a touch`,
    up: () =>
      `column 3 over again, risen a touch, not yet as tall as column 1: ${rises}`,
  });
  const FILL_RESTS = {
    biped: breathing(
      "the feet, the legs, the arms and the hands",
      "the shoulders settling",
      "the chest filling, the shoulders coming up",
    ),
    quadruped: breathing(
      "the legs that are seen and the raised tail",
      "the back and the head settling",
      "the chest filling, the back coming up",
    ),
    spider: breathing(
      "all the legs, their knees and their feet",
      "the head and the abdomen settling between the knees",
      "the head coming up first, then the abdomen",
    ),
    jelly: {
      title: (c) =>
        `ROW 1, ONE SLOW WOBBLE that loops, so slight that the four frames look nearly alike. Column 1 is its shape at rest, column 3 has settled a little. Columns 2 and 4 are these two drawn over again, NOT a new shape and NOT a squash: the same amount of jelly, as wide as column 1, the base, the eyes and ${c.loose} the same. ${HALFWAY}`,
      down: () => "column 1 over again, settling a touch",
      up: () =>
        "column 3 over again, risen a touch, not yet as tall as column 1",
    },
    wings: {
      title: "ROW 1, HOVERING, one beat of the wings that loops.",
      still:
        "The head and the body hang still, drawn the same in all four; only the wings travel.",
    },
    flame: {
      title: "ROW 1, HOVERING, one flicker that loops.",
      still:
        "The core and the face hang still, drawn the same in all four; only the fire travels.",
    },
  };
  const fillRest = (c) => {
    const rest = FILL_RESTS[c.body];
    if (!c.fill.beat) return [rest.title(c), rest.down(c), rest.up(c)];
    const [now, down, up] = c.fill.beat;
    return [
      `${rest.title} Columns 1 and 3 have ${stop(now)} ${rest.still}`,
      down,
      up,
    ];
  };
  const fillSheet = (c) => {
    const { fill } = c;
    const colour = backOf(c);
    const [rest, down, up] = fillRest(c);
    const row = (title, first, one, second, two) => [
      title,
      `Column ${first}: ${stop(one)}`,
      `Column ${second}: ${stop(two)}`,
      "",
    ];
    return [
      `IMAGE 1 (attached) is a pixel-art sprite sheet of ONE game character, the ${c.en}, 4 columns x 3 rows, on a flat ${colour} background. Six frames are drawn and six cells are still empty: columns 2 and 4 of row 1, columns 2 and 4 of row 2, columns 2 and 3 of row 3. Draw the six missing frames in them, so that each row plays from left to right as one smooth motion of the same body. Keep the six frames that are there exactly as they are, pixel for pixel, in place.`,
      "",
      `The character in every new frame is the one already in the sheet: the same ${stop(fill.who)} The same face, colours, markings, shading, pixel size and THICK near-black outline as the frames beside it, never simpler, smoother, finer or thinner, and the same bulk of body. ${stop(fill.exact)}`,
      "",
      "VIEW: the character faces LEFT, seen from the side and slightly turned, in every frame. LEFT and RIGHT are the sides of the picture.",
      "",
      ...row(rest, 2, down, 4, up),
      ...row(
        `ROW 2, ONE ${fill.blow}. Column 1 ${stop(fill.charge)} Column 3 is ${stop(fill.attack)}`,
        2,
        fill.lunge,
        4,
        fill.recover,
      ),
      ...row(
        `ROW 3. Column 1 is struck, ${stop(fill.hurt)} Column 4 is ${stop(fill.rage)} Columns 2 and 3 do NOT have the face of column 1: they have ${fill.face ?? "the face of row 1 again, both eyes open"}.`,
        2,
        `still off balance: ${fill.reel}`,
        3,
        `gathering itself: ${fill.gather}`,
      ),
      `LAYOUT: a 1248x832 picture, the same as IMAGE 1: twelve frames, one in the middle of each cell, all at one scale, ${hovers(c) ? "hovering at the same height as" : `the ${c.body === "jelly" ? "base" : "feet"} on the same level line as`} the other frames of the row, no two frames touching, a clear gap between them.`,
      `BACKGROUND: the same flat ${BACK[colour]} everywhere outside the figures. No grid lines, labels, numbers, text, shadows, motion trails, impact marks, sparks or dust.`,
    ].join("\n");
  };

  // ---- the lines of the second battle card, the drawings between
  // Unlike the first's, its IMAGE 1 is the sheet it goes on from, poses and
  // all: each column is named by the two cells of it that it goes between.
  const cell = (row, column) => `row ${row} column ${column}`;
  const BETWEEN = {
    ready: `a moment after IMAGE 1's ${cell(1, 1)}, set on the hero and about to strike`,
    ready2: "the same stance a bounce lower",
    draw: `between IMAGE 1's ${cell(1, 1)} and its ${cell(2, 1)}, on the way back`,
    coil: `past IMAGE 1's ${cell(2, 1)}, drawn back as far as it goes`,
    push: `between IMAGE 1's ${cell(2, 1)} and its ${cell(2, 2)}, shoving off`,
    swing: `between IMAGE 1's ${cell(2, 2)} and its ${cell(2, 3)}, the blow half way there`,
    follow: `between IMAGE 1's ${cell(2, 3)} and its ${cell(2, 4)}, the blow carried on through`,
    settle: `between IMAGE 1's ${cell(2, 4)} and its ${cell(3, 3)}, drawing back in`,
    flung: `between IMAGE 1's ${cell(3, 1)} and its ${cell(3, 2)}, thrown back the furthest`,
    steady: `between IMAGE 1's ${cell(3, 2)} and its ${cell(1, 1)}, nearly upright again`,
    uncurl: `between IMAGE 1's ${cell(3, 3)} and its ${cell(1, 1)}, standing up again`,
    blink: `IMAGE 1's ${cell(1, 1)} once more, the same drawing`,
  };
  // ...in words a body with no legs to stand on, or no head apart from it, has
  const between = (c, name) => {
    if (name === "ready2" && c.body === "wings")
      return "the same stance half a wingbeat later";
    if (name === "uncurl" && !hasLegs(c))
      return BETWEEN.uncurl.replace(
        "standing up",
        c.body === "wings" ? "opening up" : "rising",
      );
    return BETWEEN[name];
  };
  const headOf = (c) => (reshapes(c) ? "face" : "head");
  const MOTION_ROWS = [
    "ROW 1, GETTING SET AND WINDING UP.",
    "ROW 2, THROUGH THE BLOW AND BACK OUT OF IT.",
    "ROW 3, RECOVERING, four separate moments.",
  ];
  // The lunge, which may leave the ground, is on the first sheet.
  const motionFeet = (c) =>
    hovers(c)
      ? `HEIGHT: it stands on nothing: in a row ${c.body === "flame" ? "the core is drawn at one height" : "the body is at one height, the head as a column says"}; only push, swing and follow may dip.`
      : `FEET: every frame of a row stands on one level line, the character centred over it, ${c.body === "jelly" ? "its base" : "at least one foot"} always down on it.${c.body === "biped" ? " The front foot is the FAR one in every frame." : ""}`;
  const motionSheet = (c, lines) =>
    [
      `Pixel-art sprite sheet of ONE game character: the IN-BETWEEN FRAMES of the ${c.en}'s (${c.boss ? "boss" : "monster"}) battle animations, ${c.look}.`,
      `IMAGE 1 (attached) is this same character's sheet of 12 key poses, 4 columns x 3 rows. This new sheet holds the 12 drawings that go BETWEEN those, so that the two play as one smooth animation. Every frame is that very character: the same ${c.same}, the same colours, shading, outline and pixel size, as if one hand had drawn both sheets in one go. Do not draw any of its 12 poses again: each frame here is a new pose on the way from one of them to another.`,
      `IMAGE 2 (attached) is a pose guide in this sheet's layout, not a character: ${BODIES[c.body].dummy(c)}. Copy its pose cell by cell: ${BODIES[c.body].copy}. The columns below put the same twelve poses in words and add the face. Do not copy its colours, its plain shapes or its smooth lines: how the character looks is IMAGE 1's.`,
      `${c.seen.what.toUpperCase()}, IN ALL 12 FRAMES. At rest, seen from this side, ${stop(c.seen.side)} They leave those places only where a column below says so.`,
      `PIXELS: crisp pixel art, exactly as fine as IMAGE 1, never chunkier or smoother: the character at rest about ${c.fine} art pixels tall, a dark outline about one art pixel wide.`,
      bodyPlan(c.plan),
      "VIEW: as in IMAGE 1, side view, slightly turned (3/4), facing LEFT toward the hero in every frame. LEFT and RIGHT are the sides of the picture; NEAR is the side of the body toward the viewer, FAR the other, its limbs a shade darker.",
      "",
      sheetLine("4 columns x 3 rows of frames (12 frames)"),
      `SIZE: one scale for every frame, never zoomed in or out. ${hasLegs(c) ? "Standing" : "At rest"} (the last frame) the character is as tall as the dummy in IMAGE 2's last cell, about ${c.size.battle} px on a ${CANVAS} canvas (more on a larger one). The ${headOf(c)} is the same size in all 12 frames.`,
      motionFeet(c),
      apart(""),
      groundOf(c),
      onlyBody(c),
      "",
      ...MOTION_FRAMES.flatMap((row, r) => [
        MOTION_ROWS[r],
        ...columns(
          row
            .split(" ")
            .map((name) => `${name}, ${between(c, name)}: ${lines[name]}`),
        ),
        "",
      ]),
      `CHECK before finishing: every cell has the pose of that cell in IMAGE 2, and each could be slipped between the two cells of IMAGE 1 it names without a jump in the ${headOf(c)}'s size, the colours or ${c.kept}; every frame has all of its parts and nothing is drawn beside it.`,
    ].join("\n");

  // ---- the map card's lines, in the order of the hero's walk card (walk.js)
  // IMAGE 1 is the design drawn large and in no layout, as the hero's is: on
  // the new sheet's own layout its two stands gave the size and the places
  // too, and a guide of the species' own build gives those now. The backs of
  // the TROLL KING, the GOBLIN, the ORC and the WOLF came in mid-step and the
  // SALAMANDER's idle with a foreleg up.
  const image1Map = (c) =>
    `IMAGE 1 (attached) is this character's design, drawn large, from two sides: at rest in side view, facing LEFT, and from behind. Every one of the 28 frames is this same character: the same ${c.same}, the same colours and proportions, crisp pixel art in the same style. Do not copy its size or its poses${hasLegs(c) ? " (a foot lifted there stands flat in this sheet's standing frames)" : ""}. It does not show the front: for row 1 turn this same design round to face the viewer, the whole body and not the head alone.`;
  // A guide of the species' own (refs/gait-<id>.png, scripts/prompt_guides/):
  // its poses and the gait's columns are the same twenty-eight, so change them
  // together. The first ones had one build for every biped, and the GOBLIN's
  // first map sheet walked in it, slim on long legs.
  // A body with no legs has a line of its own (`guide` in its gait).
  const image2Guide = (c, gait) =>
    gait.guide ??
    `IMAGE 2 (attached) is a pose guide in the same layout, not a character: a grey dummy of this character's build, the limbs of its own left side blue, those of its own right side orange, a limb behind the body darker. Copy its pose cell by cell: which foot is in front, which is off the ground and how high, how low the body sinks${c.body === "biped" ? ", which arm swings forward" : ""}. Take nothing else from it, no colour, plain shape or smooth line: the looks are IMAGE 1's.`;
  const seenLines = (c) => [
    `${c.seen.what.toUpperCase()}, IN ALL 28 FRAMES, ${reshapes(c) ? "in these places except where a column below moves them" : "and never on another side from one column to the next"}.${hasLegs(c) ? ` Columns 5 to 7 are NOT mirror images of columns 2 to 4: only the ${c.body === "biped" ? "arms and legs" : "legs"} change places.` : ""}`,
    `- From the front (row 1; row 4, column 1) ${stop(c.seen.front)}`,
    `- From behind (row 2; row 4, column 2) ${stop(c.seen.back)}`,
    `- From the side (row 3; row 4, columns 3 to 7) ${stop(c.seen.side)}`,
  ];
  // The cells are narrow, so a map's figures are asked at the hero's 64 art
  // pixels for 200 px and not at the `fine` of its battle.
  const mapPixels = (c) => {
    const fine = Math.min(c.fine, Math.round(c.size.map / 3));
    return `PIXELS: crisp fine pixel art: the character at rest about ${fine} art pixels tall (about ${Math.round(c.size.map / fine)} px each here), a dark outline about one art pixel wide and as thick in every row.`;
  };
  const mapSize = (c, gait) =>
    `SIZE: one scale for every frame. At rest the character is as tall as the dummy in IMAGE 2, about ${c.size.map} px (more on a larger canvas). The widest pose (${gait.widest}) fits its narrow cell with the gap below; no frame is drawn larger to fill its row.`;
  // The first two columns say what they are seen from: told only as "row 1's
  // column 1 a moment later", they came from the side in all three sheets
  // received (the GOBLIN's, the BAT's, the WOLF's).
  const restRow = (c, gait) => {
    const rest = { ...gait.rest, ...c.rest };
    return [
      `ROW 4, seven pictures, NOT part of the movement: the character ${BODIES[c.body].rest}. THREE VIEWS: column 1 from the FRONT, column 2 from BEHIND, columns 3 to 7 from the side, facing LEFT. Wide eyes keep IMAGE 1's colours: never a white ring with a dot.`,
      ...columns([
        `FROM THE FRONT, the face to the viewer: row 1's column 1, breathed out: ${rest.breath.replace(/^breathed out: /, "")}`,
        "FROM BEHIND, no face: row 2's column 1, likewise",
        "row 3's column 1, likewise",
        `row 3's column 1 once more: ${rest.blink}`,
        `notice: ${rest.notice}`,
        `alert: ${rest.alert}`,
        `alert2: ${rest.alert2}`,
      ]),
    ];
  };
  const mapSheet = (c, gait) =>
    [
      `Pixel-art sprite sheet of ONE game character: the ${c.en} (${c.boss ? "boss" : "monster"}) ${gait.verb.toUpperCase()} on a map in three directions.`,
      image1Map(c),
      image2Guide(c, gait),
      bodyKept(BODIES[c.body].build, BODIES[c.body].wrong),
      ...seenLines(c),
      mapPixels(c),
      bodyPlan(c.plan),
      "VIEW: row 1 straight from the front and row 2 straight from behind, the body turned to neither side; row 3 from the side, turned a little (3/4) toward the viewer, never a flat profile. Not top-down, not isometric.",
      "",
      sheetLine(
        "7 columns x 4 rows of frames (28 frames), one direction in each of rows 1 to 3",
      ),
      mapSize(c, gait),
      gait.feet,
      apart("20 px or more "),
      groundOf(c),
      onlyBody(c),
      "",
      gait.cycle,
      "",
      ...["front", "back", "side"].flatMap((way) => [
        gait.rows[way].title,
        ...columns(gait.rows[way].columns),
        "",
      ]),
      ...restRow(c, gait),
      "",
      `${gait.motion} ${c.manner} ${steady(reshapes(c) ? { ...c, loose: "", kept: `${c.kept} (the eyes larger only where row 4 says so)` } : c)}`,
      gait.check,
    ].join("\n");

  // ---- the frames between two poses it has (cards/gaps.js), asked as the
  // empty cells of a sheet that holds those two: the pose guide of a dummy
  // changes the character, its own poses keep it. The generator's pale star
  // lands on the last cell, one that is kept anyway.
  const gapSheet = (c, gap) => {
    const row = ([title, second, third], i) => [
      `ROW ${i + 1}, ${title}`,
      `Column 2: ${second}`,
      `Column 3: ${third}`,
      "",
    ];
    return [
      `IMAGE 1 (attached) is a pixel-art sprite sheet of ONE game character, the ${c.en}, 4 columns x 2 rows, on a flat ${gap.back} background. Columns 2 and 3 of both rows are still empty. Draw the four missing frames in them, so that each row plays from left to right as one smooth, evenly spaced motion of the same body. Keep the frames of columns 1 and 4 exactly as they are, pixel for pixel, in place.`,
      "",
      `The character in every new frame is the one already in the sheet: ${gap.who}. The same colours, shading, dark outline and pixel size (as chunky as the two frames beside it, never finer, smoother or blurred), and the same bulk of body. ${gap.exact}`,
      "",
      `VIEW: the character faces LEFT, seen from the side${gap.flat ? "" : " and slightly turned"}, in every frame.`,
      "",
      ...gap.lines.flatMap(row),
      `LAYOUT: a 1248x832 picture, the same as IMAGE 1. Each frame in the middle of its own cell, ${hovers(c) ? "hovering at the same height" : "its lowest point on the same level line"} as the other frames of its row, no two frames touching, a clear gap between them.`,
      `BACKGROUND: the same flat ${BACK[gap.back]} everywhere outside the figures. No grid lines, labels, numbers, text, shadows, motion trails, ${gap.no ? `${gap.no}, ` : ""}sparks or dust.`,
    ].join("\n");
  };

  // The command that makes such a card's IMAGE 1, the sheet with its cells empty.
  const blankSheet = (id, gap) =>
    `~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/battle-cuts.py ${id} --gaps docs/sprite-prompts/${REFS}between-${id}.png --rows "${gap.rows.join("/")}" --zoom ${gap.zoom} --back ${gap.back}`;

  // ---- the new sheets' files: beside the present one, which the game goes
  // on using (`have`), and not over it. A map's is named as every walk sheet
  // is; the SLIME's 4x4 in the game is slime-map.png.
  const REFS = "refs/";
  const FILE = {
    battle: "battle",
    map: "walk",
    motion: "motion",
    between: "between",
  };
  const newSheet = (c, which) =>
    c.have.replace(/\.png$/, `-${FILE[which]}.png`);
  const fileName = (path) => path.split("/").pop();
  // the name the sheet that came is kept under: `came` gives it where a script
  // makes the sheet of the plain name from it
  const cameAs = (c, which) => c.came?.[which] ?? fileName(newSheet(c, which));
  const SHEET_KO = {
    battle: "전투",
    map: "맵 이동",
    motion: "전투 사이 컷",
    between: "전투 빈칸",
  };
  const WAY_KO = {
    front: ["앞", "앞모습"],
    back: ["뒤", "뒷모습"],
    side: ["옆", "옆모습"],
  };
  // where a sheet is to go, or that it is there (came.js)
  const keepAs = (id, file, also = "") =>
    P.CAME.has(id)
      ? `받은 시트(art-src/sheets/${file})가 있고 게임에는 아직 넣지 않았습니다.`
      : `받은 그림은 art-src/sheets/${file} 로 저장합니다.${also}`;
  // or that no one is to draw it: a script makes it (came.js, P.MADE), a map of
  // the foe's ways where they came
  const madeKo = (id) => {
    const ways = P.CAME.has(id.replace(/-map$/, "-way-front"));
    return P.MADE[id]
      ? `뽑지 않습니다. ${P.MADE[id]} 가 ${ways ? "한 방향씩 받은 시트 셋으로" : "지금 그림으로"} ${P.madeSheet(id)} 를 만듭니다.`
      : "";
  };
  const noteOf = (c, which, what, check) => {
    const file = fileName(newSheet(c, which));
    const id = which === "map" ? `${c.id}-map` : c.id;
    const made = madeKo(id);
    return [
      made,
      c.done?.[which] && !made
        ? `받은 시트(${c.done[which]})가 게임에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 쓰고, 다시 뽑은 그림은 art-src/sheets/${file.replace(/\.png$/, "-2.png")} 로 저장합니다. ${c.done[which]} 는 덮어쓰지 않습니다.`
        : "",
      what,
      c.done?.[which] || made
        ? ""
        : keepAs(
            id,
            cameAs(c, which),
            ` 지금 게임이 쓰는 ${fileName(inGame(c, which))} 는 덮어쓰지 않습니다.`,
          ),
      `받으면 볼 것: ${stopKo(check)}`,
      c.note[which],
    ]
      .filter(Boolean)
      .join(" ");
  };
  // the sheet its frames in the game are packed from
  const inGame = (c, which) => {
    const own = c.done?.[which] ?? c.inGame?.[which];
    return own ? `${SHEETS}${own}` : c.have;
  };

  // ---- a foe's cards: its battle (`id`), the drawings between that one's
  // (`id`-motion, of one with `between`), its walks (`id`-map) and those one
  // way a sheet (`id`-way-front, -back and -side, of one in ways.js)
  // `body`: its gait (gaits/<body>.js); `fine`: the art pixels it is tall;
  // `size`: its height at rest on each sheet; `same`: the parts of its design to
  // keep; `seen`: `what` it has beside a plain body, and where that is from the
  // `front`, the `back` and the `side`; `kept`: what never changes, `loose`:
  // what trails, if anything does; `manner`: how this one moves; `rest`: what of
  // row 4 of its map the common one does not fit; `note`: what is this one's
  // only; `gaps`: where the background shows inside it, if not where its `body`
  // says;
  // `fill`: its battle card, written with refs/fill-<id>.png open, so change it
  // when one of the six poses there changes. `who` it is, as its battle frames
  // show it, `exact`: what a new frame must not add, lose or move, `feet`: which
  // ones stand at rest (a quadruped's far hind foot is hidden, and asked for all
  // four a row would blink), `beat`: of a flier or a flame, what row 1 has in
  // its two drawn cells and in its two new ones; `blow`: what its row 2 is,
  // `charge`, `attack`, `hurt` and `rage`: what the drawn cells show, `lunge`,
  // `recover`, `reel` and `gather`: the new ones, `face`: whose face those last
  // two have, if not row 1's plain one;
  // `blow`, `hurt`, `reel`, `gather`, `rage` and `largest` (the pose that sets
  // the sheet's scale; a map's is its gait's `widest`): the GOBLIN's only, the
  // lines of its battle card (battleSheet);
  // `kin`, a variant's: the id of its kind, whose lines between it takes
  // (betweens/<body>.js, one's own by its own id first; none, no such card.
  // Its IMAGE 1 is the battle sheet that came of the card before it);
  // `stiff`: its wings have no joint to fold at; `done`: its sheets of these
  // layouts already in the game, `inGame`: one of another layout there;
  // `came`: a sheet's name as it came, if not the plain one (cameAs), a way's
  // by `front`, `back` or `side`.
  function foeCards(c) {
    const gait = GAITS[c.body];
    const k = c.battle ?? BATTLE;
    const card = (which, own) => ({
      id: c.id,
      group: c.group,
      ko: `${c.ko} · ${SHEET_KO[which]}`,
      en: c.en,
      ref: c.have,
      refLabel: "처음 받은 시트(디자인 기준)",
      // the name to keep it under in art-src/sheets, of one still to come
      file: c.done?.[which] ? undefined : cameAs(c, which),
      have: inGame(c, which),
      redo: !c.done?.[which],
      ...own,
      smeta: {
        canvas: CANVAS,
        height: `${c.size[which]}px`,
        bg: c.bg,
        ...own.smeta,
      },
    });
    const lines = P.BETWEENS[c.id] ?? P.BETWEENS[c.kin];
    const first = c.done?.battle ?? fileName(newSheet(c, "battle"));
    const motion = lines && {
      id: `${c.id}-motion`,
      group: c.group,
      ko: `${c.ko} · ${SHEET_KO.motion}`,
      en: c.en,
      note: `전투를 더 부드럽게 잇는 둘째 전투 시트입니다. 첫 전투 시트의 열두 자세 사이에 끼울 그림 열두 칸으로, 일격 한 번이 네 장에서 열 장이 됩니다. ${c.done?.battle ? `그림 1 은 게임에 들어간 그 전투 시트(${first})로,` : `앞의 전투 카드로 받은 새 전투 시트(${first})가 그림 1 이니 그 카드를 먼저 뽑습니다. 그림 1 은`} 디자인뿐 아니라 앞뒤 자세의 기준이고, 그림 2 는 사이 자세의 안내입니다. ${keepAs(`${c.id}-motion`, fileName(newSheet(c, "motion")))} 이 시트가 없거나 몇 칸이 빠지면 게임은 지금 그림을 휘어 만든 사이 컷으로 돕니다.${c.id === "goblin" ? " 인형 안내 없이 빈칸 여섯만 채우는 배치로 시험한 한 장(art-src/sheets/goblin-motion-1.png)이 맞게 왔으니, 이 카드는 그 방식으로 다시 쓰기 전에는 보내지 않습니다." : ""} 받으면 볼 것: ${reshapes(c) ? "얼굴" : "머리"} 크기와 색이 그림 1 과 같은지, 칸마다 자세가 그림 2 와 같은지, 그림 1 의 자세를 그대로 되풀이한 칸이 없는지, blink 가 그림 1 의 1행 1열에서 눈만 감은 그림인지 봅니다.`,
      file: fileName(newSheet(c, "motion")),
      ref: `${SHEETS}${first}`,
      refLabel: "새 전투 시트(디자인과 앞뒤 자세)",
      style: `${REFS}motion-${c.id}.png`,
      styleLabel: "사이 자세 안내",
      frames: MOTION_FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "4x3",
        height: `${c.size.battle}px`,
        bg: c.bg,
        game: `전투 ${onScreen(c.h, k)}`,
      },
      sheet: motionSheet(c, lines),
    };
    const gap = P.GAPS[c.id];
    const got = gap?.done && fileName(newSheet(c, "between"));
    // One in the game shows what came and how to make its blank sheet again:
    // there is no picture for its prompt to go with (between.md).
    const between = gap && {
      id: `${c.id}-between`,
      group: c.group,
      ko: `${c.ko} · ${SHEET_KO.between}`,
      en: c.en,
      ...(got
        ? {
            note: `받은 시트(${got})에서 쓸 칸을 골라 전투에 넣었습니다. 부위를 잘라 돌려서는 이어지지 않는 두 자세 사이에 끼운 그림이고, 1·4열이 게임의 자세, 2·3열이 받은 그림입니다. 붙일 그림과 프롬프트는 없습니다. 다시 뽑을 때만 아래 명령으로 빈칸 시트를 만들고 docs/sprite-prompts/between.md 의 ‘다시 뽑기’ 를 따릅니다.`,
            have: SHEETS + got,
            haveLabel: "2·3열이 받은 그림",
            remake: blankSheet(c.id, gap),
          }
        : {
            note: `부위를 잘라 돌려서는 이어지지 않는 두 자세 사이에 끼울 그림 네 장을 받는 카드입니다. 그림 1 은 게임의 자세 둘을 1·4열에 놓고 2·3열을 비운 시트이고, 생성기는 그 빈칸만 채웁니다. 받은 그림은 art-src/sheets/${fileName(newSheet(c, "between"))} 로 저장합니다. 받으면 볼 것: 빈칸 넷의 머리·눈·무기가 양옆 칸과 같은 캐릭터인지, 2열과 3열이 서로 다르고 양옆 사이의 자세인지, 몸이 양옆보다 커지지 않았는지 봅니다(크기와 자리는 넣을 때 칸마다 맞춥니다).`,
            file: fileName(newSheet(c, "between")),
            ref: `${REFS}between-${c.id}.png`,
            refLabel: "가운데를 비운 시트",
            sheet: gapSheet(c, gap),
          }),
      frames: gap.rows.map((row) => {
        const [first, , , last] = row.split(" ");
        return `${first} ${first}A ${first}B ${last}`;
      }),
      smeta: {
        canvas: "1248x832",
        grid: "4x2",
        bg: BACK[gap.back],
        game: `전투 ${onScreen(c.h, k)}`,
      },
    };
    // its walks one way a sheet (ways.js)
    const ways = Object.entries(P.WAYS.includes(c.id) ? WAY_KO : {}).map(
      ([way, [ko, view]]) => {
        const id = `${c.id}-way-${way}`;
        const file =
          c.came?.[way] ??
          fileName(newSheet(c, "map")).replace(/\.png$/, `-${way}.png`);
        const inMap = !!c.done?.map;
        const whole = P.MADE[`${c.id}-map`] && P.madeSheet(`${c.id}-map`);
        const made = madeKo(id);
        const used = inMap && !made;
        const came = used || P.CAME.has(id);
        return {
          id,
          group: c.group,
          ko: `${c.ko} · 맵 걸음 ${ko}`,
          en: c.en,
          note: `${made && `${made} `}${came ? `받은 시트(${file})입니다. ${used ? "조립해 맵에 넣었습니다. " : whole ? `앞·뒤·옆을 ${whole} 로 조립했고 게임에는 아직 넣지 않았습니다. ` : "앞·뒤·옆이 다 모이면 한 장으로 조립해 맵에 넣습니다. "}` : ""}맵 이동 시트의 ${view} 한 방향만 큰 칸에 받는 카드입니다. 7x4 한 장으로 받으면 다리가 번갈지 않는 일이 잦은데, 한 방향씩은 첫 장부터 맞게 왔습니다. 그림 1 은 ${way === "front" ? "크게 뽑은 옆모습과 뒷모습(받은 앞모습이 없어 돌려 그리게 합니다)" : `크게 뽑은 ${view}`}이고, 그림 2 는 그 방향의 자세 안내입니다. ${came || made ? "" : `받은 그림은 art-src/sheets/${file} 로 저장합니다. `}받으면 볼 것: ${P.wayCheckKo(c)}, 눈${c.seen.front.includes("club") ? "과 무기 든 손" : ""}이 칸마다 같은지, 머리와 몸의 크기가 같은지 봅니다.`,
          file,
          ref: `${REFS}foe-${c.id}${way === "front" ? "" : `-${way}`}.png`,
          refLabel:
            way === "front"
              ? "크게 뽑은 옆모습과 뒷모습(디자인 기준)"
              : `크게 뽑은 ${view}(디자인 기준)`,
          style: `${REFS}way-${c.id}-${way}.png`,
          styleLabel: "이 방향의 자세 안내",
          have: inMap && SHEETS + file,
          haveLabel: "받은 시트(첨부하지 않음)",
          frames: P.wayFrames(way),
          smeta: {
            canvas: "1248x832",
            grid: way === "side" ? "5x2" : "4x2",
            bg: c.bg,
            game: `맵 ${onScreen(c.h, c.map ?? k / 2)}`,
          },
          sheet: P.waySheet(c, way),
        };
      },
    );
    return [
      card("battle", {
        frames: BATTLE_FRAMES,
        ...(c.fill
          ? {
              note: noteOf(
                c,
                "battle",
                "전투 시트를 빈칸 채우기로 받는 카드입니다. 그림 1 은 게임이 지금 쓰는 자세 여섯(대기 둘, 준비, 타격, 피격, 격노)을 4x3 제자리에 놓고 나머지 여섯 칸을 비운 시트이고, 생성기는 그 빈칸(숨 1행 2·4열, 돌진과 거두기 2행 2·4열, 비틀거림과 웅크림 3행 2·3열)만 채웁니다. 회색 인형으로 자세를 안내했을 때는 캐릭터가 인형을 닮고 외곽선이 얇아져 이 방식으로 바꿨습니다.",
                `빈칸 여섯의 얼굴·외곽선·몸집이 있던 칸과 같은지, 1행 2·4열이 양옆 칸과 다른지${hovers(c) ? "(머리와 몸은 같은 높이)" : ""}, 2행 2열이 아직 치기 전인지, 3행 2열이 옆의 맞은 얼굴을 베끼지 않았는지, 있던 여섯 칸이 그대로인지 봅니다.`,
              ),
              ref: `${REFS}fill-${c.id}.png`,
              refLabel: "여섯 칸을 비운 시트",
              smeta: {
                canvas: "1248x832",
                grid: "4x3",
                height: undefined,
                game: `전투 ${onScreen(c.h, k)}`,
              },
              sheet: fillSheet(c),
            }
          : {
              note: noteOf(
                c,
                "battle",
                "자세마다 한 칸이던 전투 그림을 대기 네 칸, 일격 네 칸(준비·돌진·타격·거두기), 피격 두 칸, 웅크림과 격노로 잇는 배치입니다. 그림 1 은 처음 받은 시트(디자인만)이고, 그림 2 는 이 종의 체형으로 그린 자세 안내(배치·자세·크기)입니다.",
                "칸마다 자세가 그림 2 와 같은지, 대기 네 칸이 서로 다른지, lunge 가 아직 치기 전이고 attack 이 닿은 순간인지, 열두 칸의 크기가 같은지, 그림 곁에 충격 표시나 방울이 없는지 봅니다.",
              ),
              style: `${REFS}battle-${c.id}.png`,
              styleLabel: "이 종의 전투 자세 안내",
              smeta: { grid: "4x3", game: `전투 ${onScreen(c.h, k)}` },
              sheet: battleSheet(c),
            }),
      }),
      ...(motion ? [motion] : []),
      ...(between ? [between] : []),
      card("map", {
        id: `${c.id}-map`,
        note: noteOf(
          c,
          "map",
          `방향마다 한 칸이던 맵 그림을 주인공 걷기처럼 앞·뒤·왼쪽 옆의 서 있는 한 칸과 이동 여섯 칸으로 늘린 배치입니다. 4행은 이동이 아니라 숨 내쉰 세 칸(앞·뒤·옆), 눈 감은 칸, 누군가를 알아채는 세 칸입니다. 받은 시트 세 장이 모두 4행의 앞모습·뒷모습 칸을 옆모습으로 그려 왔으니 거기부터 봅니다. 그림 1 은 지금 시트의 옆모습과 뒷모습을 크게 뽑은 것(디자인만)이고, 그림 2 는 이 종의 체형으로 그린 자세 안내(배치·자세·크기)입니다. 오른쪽은 게임이 왼쪽을 뒤집습니다.`,
          gait.checkKo,
        ),
        ref: `${REFS}foe-${c.id}.png`,
        refLabel: "크게 뽑은 옆모습과 뒷모습(디자인 기준)",
        style: `${REFS}gait-${c.id}.png`,
        styleLabel: "이 종의 자세 안내",
        frames: MAP_FRAMES,
        smeta: { grid: "7x4", game: `맵 ${onScreen(c.h, c.map ?? k / 2)}` },
        sheet: mapSheet(c, gait),
      }),
      ...ways,
    ];
  }

  const MONSTER = { group: "몬스터" };
  const VARIANT = { group: "변종" };
  // A variant is its kind's body and sizes in its own colours, which only its
  // `look` names. Its battle poses came otherwise than its kind's, so its `fill`
  // is its own, and its map's guide is of its own build, as every foe's is, and
  // as tall as its kind's, so it waits for no sheet. The sheets its kind has, in
  // the game or come, are not its own.
  const recoloured = (kind, c) => ({
    ...kind,
    ...VARIANT,
    done: undefined,
    inGame: undefined,
    came: undefined,
    kin: kind.id,
    ...c,
  });

  Object.assign(P, {
    foeCards,
    MONSTER,
    VARIANT,
    recoloured,
  });
})();
