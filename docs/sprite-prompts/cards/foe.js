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

  // ---- a body at rest in battle: four frames that loop, a title and its four
  // columns. The received idle2 is the idle a little lower, and a flier's two
  // hold their wings alike. The GOBLIN's first 4x3 sheet came with its fourth
  // frame as tall as its first, 10px over the third: so the way up is told by
  // the height of the way down.
  const andLoose = (c, how) => (c.loose ? `; ${c.loose} ${how}` : "");
  const breath = ({ sinks, give, rises, feet }) => ({
    title: `ROW 1, AT REST: one slow breath in four frames that loops, column 4 leading straight back into column 1. ${feet} stay planted on the same spots and are drawn the same in all four.`,
    columns: (c) => [
      "idle, breathed in: its plain stand, the body at its tallest, the eyes open and on the hero",
      `idle1, half way down: the body a little lower than in column 1, ${sinks}${andLoose(c, "still up")}`,
      `idle2, breathed out: the body at its lowest, about 3 art pixels lower than in column 1, ${give}; not wider, not moved sideways${andLoose(c, "down with it")}`,
      `idle3, half way up: the body as low as in column 2 and not yet as tall as in column 1, ${rises}${andLoose(c, "still down")}`,
    ],
  });
  const RESTS = {
    biped: breath({
      feet: "The feet",
      sinks: "the shoulders sinking first, the chest still full",
      give: "the shoulders down, the chest drawn in, the knees giving a little",
      rises: "the chest filling first, the shoulders still low",
    }),
    quadruped: breath({
      feet: "The four feet",
      sinks: "the back sinking first, the chest still full",
      give: "the back and the belly down, the head with them, the legs giving a little",
      rises: "the chest filling first, the back still low",
    }),
    spider: breath({
      feet: "The eight feet",
      sinks: "the head sinking first",
      give: "the body hung low between the knees, the knees standing out a little",
      rises: "the head rising first",
    }),
    jelly: {
      title:
        "ROW 1, AT REST: one slow wobble in four frames that loops, column 4 leading straight back into column 1. The base stays on the same spot, and the jelly keeps its volume: lower is wider, taller is narrower.",
      columns: (c) => [
        "idle: its own shape at rest, the base flat, the eyes open and on the hero",
        `idle1, sinking: a little lower than in column 1, the rim bulging${andLoose(c, "still up")}`,
        `idle2, the lowest: about 3 art pixels lower than in column 1 and a touch wider, the face down with it${andLoose(c, "down with it")}`,
        `idle3, rising: drawn up a little taller and narrower than in column 1, the rim pulled in${andLoose(c, "still down")}`,
      ],
    },
    wings: {
      title:
        "ROW 1, AT REST: one beat of the wings in four frames that loops, column 4 leading straight back into column 1. The head and the body hang still, drawn the same and at one height in all four; only the wings travel.",
      // narrow on the way up, each kind of wing in its own way (gaits/wings.js)
      columns: (c) => [
        "idle, half way down: the wings spread wide and level, as broad as they ever are, the eyes on the hero",
        "idle1, the bottom of the beat: the wings swept down, their tips below the body",
        c.stiff
          ? "idle2, coming up: the wings turned edge on, each a slim blade, not bent anywhere, held out from the shoulders, the tips a little lower than the roots"
          : "idle2, coming up: the wings folded at the joint, close to the body and narrow, the tips trailing below the joint",
        "idle3, the top of the beat: the wings raised high, their tips above the head",
      ],
    },
    flame: {
      title:
        "ROW 1, AT REST: one flicker in four frames that loops, column 4 leading straight back into column 1. The core and the face hang still, drawn the same and at one height in all four; only the tongues of the fire travel.",
      columns: () => [
        "idle: the tall tip straight up, a short tongue at each side, the eyes on the hero",
        "idle1: the tip bent to the RIGHT, the tongue on the LEFT rising",
        "idle2: the tip broken, shorter and forked, the fire at its broadest",
        "idle3: the tip bent to the LEFT, the tongue on the RIGHT rising",
      ],
    },
  };
  const GATHERS = {
    jelly: "sunk low and dense, the rim pulled in",
    wings: "the wings folded close, the head down",
    flame: "the fire sunk low and dense round the core",
  };
  // The feet are what the received sheets had wrong most often, and a biped's
  // columns say only "the front foot": it is the FAR one, at rest in every
  // biped's IMAGE 1 and in every cell of its guide. Not "the LEFT one": it is
  // the body's own right foot. The rest of the line is short for the longest
  // card's sake: each biped's own attack column has that foot down.
  const battleFeet = (c) => {
    if (hovers(c))
      return `HEIGHT: it stands on nothing: in a row ${c.body === "flame" ? "the core is" : "the head and the body are"} drawn at one height; only the lunge and the attack may dip.`;
    const line =
      "FEET: every frame of a row stands on one level line, the character centred over it.";
    return c.body === "biped"
      ? `${line} The front foot is the FAR one in every frame. Only the lunge may leave the ground.`
      : `${line} Only the lunge (row 2, column 2) may leave the ground; in the attack ${c.body === "jelly" ? "the front of the base" : "at least one foot"} is down on the line.`;
  };

  // ---- the battle card's lines
  // IMAGE 1 was asked for its poses too, the columns correcting them, and a
  // variant's IMAGE 2 was its kind's new sheet, which it had to wait for. Every
  // foe has a guide of its own now (refs/battle-<id>.png, scripts/prompt_guides/
  // battle*.py): the poses are that one's, IMAGE 1 is the design only, and
  // `fix` what that design is drawn wrong in there.
  const image1Battle = (c) =>
    `IMAGE 1 (attached) is this character's present sheet in the game, 8 single poses. Take the design from it: silhouette, proportions, face, props, colours, drawing style and outline, with the same ${c.same} in all 12 frames. Take no pose, no layout and no size from it, and leave out the marks and loose drops beside its figures.${c.fix ? ` Unlike there, ${stop(c.fix)}` : ""}`;
  // Its poses and the columns are the same twelve, so change them together.
  // Every cell faces LEFT, so the dummy's own left side is the NEAR one.
  const image2Battle = (c) =>
    `IMAGE 2 (attached) is a pose guide in this sheet's layout, not a character: ${BODIES[c.body].dummy(c)}. Copy its pose cell by cell: ${BODIES[c.body].copy}. The columns below put the same twelve poses in words and add the face. Do not copy its colours, its plain shapes or its smooth lines: how the character looks is IMAGE 1's.`;
  // Four of the bosses (`coarse`) came 33 to 47 art pixels tall, where the
  // hero beside them is 48 and stands 0.7 times their height, so they are
  // asked for finer; the others as fine as they stand beside the GOBLIN in a
  // pack.
  const battlePixels = (c) =>
    `PIXELS: crisp pixel art, ${c.coarse ? "finer than IMAGE 1, whose pixels are coarse" : "as fine as IMAGE 1 or finer, never chunkier"}: the character at rest about ${c.fine} art pixels tall, a dark outline about one art pixel wide.`;
  // The largest pose sets the scale and the px is what comes of it: asked
  // for a height alone, the received figures came to fill their cells, as
  // close as 8 px to each other. Less its gap a cell is 344 x 301 px, and the
  // largest is the pose that takes most of either on the guide: the BAT's span
  // is 1.66 times its height, and the KING SLIME pressed to two thirds of its
  // height is some 1.2 times as wide as at rest.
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
      battleFeet(c),
      apart(""),
      groundOf(c),
      onlyBody(c),
      "",
      RESTS[c.body].title,
      ...columns(RESTS[c.body].columns(c)),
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
        `hurt, ${c.hurt ?? "struck: the head and body thrown back to the RIGHT, eyes squeezed shut"}`,
        `reel, still off balance: ${c.reel ?? "the body swaying back upright, one eye opening"}`,
        `gather, drawing itself together: ${c.gather ?? `${GATHERS[c.body] ?? "crouched low, the weight back, the head down"}, the eyes fixed on the hero`}`,
        `rage: ${c.rage}`,
      ]),
      "",
      `MOTION: the frames of a row are played one after the other. ${steady(c, true)}`,
      BATTLE_CHECK,
    ].join("\n");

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
  const BACK = { blue: "#0000FF", green: "#00FF00", magenta: "#FF00FF" };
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
  const SHEET_KO = {
    battle: "전투",
    map: "맵 이동",
    motion: "전투 사이 컷",
    between: "전투 빈칸",
  };
  const WAY_KO = { front: "앞", back: "뒤", side: "옆" };
  // One map card of each kind of movement, to look at before the others are
  // made. The bat's, the goblin's and the wolf's came, and are in the game
  // (`done`).
  const FIRST = ["slime"];
  // where a sheet is to go, or that it is there (came.js)
  const keepAs = (id, file, also = "") =>
    P.CAME.has(id)
      ? `받은 시트(art-src/sheets/${file})가 있고 게임에는 아직 넣지 않았습니다.`
      : `받은 그림은 art-src/sheets/${file} 로 저장합니다.${also}`;
  const noteOf = (c, which, what, check) => {
    const file = fileName(newSheet(c, which));
    return [
      c.done?.[which]
        ? `받은 시트(${c.done[which]})가 게임에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 쓰고, 다시 뽑은 그림은 art-src/sheets/${file.replace(/\.png$/, "-2.png")} 로 저장합니다. ${c.done[which]} 는 덮어쓰지 않습니다.`
        : "",
      which === "map" && FIRST.includes(c.id)
        ? "먼저 뽑아 볼 한 장입니다. 나머지는 이 결과를 보고 뽑습니다."
        : "",
      what,
      c.done?.[which]
        ? ""
        : keepAs(
            which === "map" ? `${c.id}-map` : c.id,
            file,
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
  // `body`: its gait (gaits/<body>.js); `fine`: the art pixels it is tall,
  // `coarse`: its present sheet has far fewer; `size`: its height at rest on
  // each sheet; `largest`: the pose that sets the battle sheet's scale (a
  // map's is its gait's `widest`); `same`: the parts of its design to keep;
  // `seen`: `what` it has beside a plain body, and where that is from the
  // `front`, the `back` and the `side`; `kept`: what never changes, `loose`:
  // what trails, if anything does; `manner`: how this one moves; `blow`: the
  // four frames of its blow; `hurt`, `reel`, `gather`, `rage`: the third row,
  // the first three where the common one does not fit; `rest`: likewise of row
  // 4 of its map; `fix`: what of its design its present sheet has wrong in
  // battle (its poses are the guide's); `note`: what is this one's only;
  // `gaps`: where the background shows inside it, if not where its `body` says;
  // `kin`, a variant's: the id of its kind, whose lines between it takes
  // (betweens/<body>.js, one's own by its own id first; none, no such card.
  // Its IMAGE 1 is the battle sheet that came of the card before it);
  // `stiff`: its wings have no joint to fold at; `done`: its sheets of these
  // layouts already in the game, `inGame`: one of another layout there.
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
      file: c.done?.[which] ? undefined : fileName(newSheet(c, which)),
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
      note: `전투를 더 부드럽게 잇는 둘째 전투 시트입니다. 첫 전투 시트의 열두 자세 사이에 끼울 그림 열두 칸으로, 일격 한 번이 네 장에서 열 장이 됩니다. ${c.done?.battle ? `그림 1 은 게임에 들어간 그 전투 시트(${first})로,` : `앞의 전투 카드로 받은 새 전투 시트(${first})가 그림 1 이니 그 카드를 먼저 뽑습니다. 그림 1 은`} 디자인뿐 아니라 앞뒤 자세의 기준이고, 그림 2 는 사이 자세의 안내입니다. ${keepAs(`${c.id}-motion`, fileName(newSheet(c, "motion")))} 이 시트가 없거나 몇 칸이 빠지면 게임은 지금 그림을 휘어 만든 사이 컷으로 돕니다.${c.id === "goblin" ? " 이 배치로는 아직 뽑아 본 적이 없으니 이 한 장을 먼저 받아 봅니다." : ""} 받으면 볼 것: ${reshapes(c) ? "얼굴" : "머리"} 크기와 색이 그림 1 과 같은지, 칸마다 자세가 그림 2 와 같은지, 그림 1 의 자세를 그대로 되풀이한 칸이 없는지, blink 가 그림 1 의 1행 1열에서 눈만 감은 그림인지 봅니다.`,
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
    const between = gap && {
      id: `${c.id}-between`,
      group: c.group,
      ko: `${c.ko} · ${SHEET_KO.between}`,
      en: c.en,
      note: `${got ? `받은 시트(${got})에서 쓸 칸을 골라 전투에 넣었습니다. ` : ""}부위를 잘라 돌려서는 이어지지 않는 두 자세 사이에 끼울 그림 네 장을 받는 카드입니다. 그림 1 은 게임의 자세 둘을 1·4열에 놓고 2·3열을 비운 시트이고, 생성기는 그 빈칸만 채웁니다. ${got ? "" : `받은 그림은 art-src/sheets/${fileName(newSheet(c, "between"))} 로 저장합니다. `}받으면 볼 것: 빈칸 넷의 머리·눈·무기가 양옆 칸과 같은 캐릭터인지, 2열과 3열이 서로 다르고 양옆 사이의 자세인지, 몸이 양옆보다 커지지 않았는지 봅니다(크기와 자리는 넣을 때 칸마다 맞춥니다).`,
      file: got ? undefined : fileName(newSheet(c, "between")),
      ref: `${REFS}between-${c.id}.png`,
      refLabel: "가운데를 비운 시트",
      have: got && SHEETS + got,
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
      sheet: gapSheet(c, gap),
    };
    // its walks one way a sheet (ways.js)
    const ways = Object.entries(P.WAYS.includes(c.id) ? WAY_KO : {}).map(
      ([way, ko]) => {
        const id = `${c.id}-way-${way}`;
        const file = fileName(newSheet(c, "map")).replace(
          /\.png$/,
          `-${way}.png`,
        );
        const used = !!c.done?.map;
        const came = used || P.CAME.has(id);
        return {
          id,
          group: c.group,
          ko: `${c.ko} · 맵 걸음 ${ko}`,
          en: c.en,
          note: `${came ? `받은 시트(${file})입니다. ${used ? "조립해 맵에 넣었습니다. " : "앞·뒤·옆이 다 모이면 한 장으로 조립해 맵에 넣습니다. "}` : ""}맵 이동 시트의 ${ko}모습 한 방향만 큰 칸에 받는 카드입니다. 7x4 한 장으로 받으면 다리가 번갈지 않는 일이 잦은데, 한 방향씩은 첫 장부터 맞게 왔습니다. 그림 1 은 ${way === "front" ? "크게 뽑은 옆모습과 뒷모습(받은 앞모습이 없어 돌려 그리게 합니다)" : `크게 뽑은 ${ko}모습`}이고, 그림 2 는 그 방향의 자세 안내입니다. ${came ? "" : `받은 그림은 art-src/sheets/${file} 로 저장합니다. `}받으면 볼 것: ${P.wayCheckKo(c)}, 눈${c.seen.front.includes("club") ? "과 무기 든 손" : ""}이 칸마다 같은지, 머리와 몸의 크기가 같은지 봅니다.`,
          file,
          ref: `${REFS}foe-${c.id}${way === "front" ? "" : `-${way}`}.png`,
          refLabel:
            way === "front"
              ? "크게 뽑은 옆모습과 뒷모습(디자인 기준)"
              : `크게 뽑은 ${ko}모습(디자인 기준)`,
          style: `${REFS}way-${c.id}-${way}.png`,
          styleLabel: "이 방향의 자세 안내",
          have: used && SHEETS + file,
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
        note: noteOf(
          c,
          "battle",
          `자세마다 한 칸이던 전투 그림을 대기 네 칸, 일격 네 칸(준비·돌진·타격·거두기), 피격 두 칸, 웅크림과 격노로 잇는 배치입니다. 그림 1 은 처음 받은 시트(디자인만)이고, 그림 2 는 이 종의 체형으로 그린 자세 안내(배치·자세·크기)입니다.${c.coarse ? ` 점이 굵던 지금 시트보다 곱게(키 ${c.fine}점) 요청합니다.` : ""}`,
          `칸마다 자세가 그림 2 와 같은지, 대기 네 칸이 서로 다른지${hovers(c) ? "(머리와 몸은 같은 높이)" : ""}, lunge 가 아직 치기 전이고 attack 이 닿은 순간인지, 열두 칸의 크기가 같은지, 그림 곁에 충격 표시나 방울이 없는지 봅니다.`,
        ),
        style: `${REFS}battle-${c.id}.png`,
        styleLabel: "이 종의 전투 자세 안내",
        frames: BATTLE_FRAMES,
        smeta: { grid: "4x3", game: `전투 ${onScreen(c.h, k)}` },
        sheet: battleSheet(c),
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
  // A variant is its kind's body, poses and sizes in its own colours, which
  // only its `look` names. Its two guides are of its own build, as every foe's
  // are, and as tall as its kind's, so it waits for no sheet: asked beside its
  // kind's, a card had no IMAGE 2 to show until that one was received. A `fix`
  // is of an IMAGE 1, so its kind's is not its own, and nor are the sheets its
  // kind has in the game.
  const recoloured = (kind, c) => ({
    ...kind,
    ...VARIANT,
    fix: undefined,
    done: undefined,
    inGame: undefined,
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
