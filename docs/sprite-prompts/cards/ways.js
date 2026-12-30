// Load order: after common.js and gaits/*.js (`P.GAITS`), before foe.js. A
// foe's walk asked one way a sheet (P.WAYS, the foes' ids; foe.js foeCards
// makes the cards): the front, the back and the side of its map sheet, each on
// cells of its own.
//
// The whole map card (7x4) came with the wrong feet for the GOBLIN and the
// WOLF: one foot led both steps. One way alone, on larger cells and beside a
// guide of that way, came right the first time: the WOLF's back and side, the
// ORC's side and back, the YETI's side.
//
// A card attaches refs/foe-<id>-<way>.png, the foe seen that way (the front has
// both, as no sheet shows it: refs/foe-<id>.png), and refs/way-<id>-<way>.png,
// the guide's dummy in this layout (scripts/sprite-prompt-refs.py ONE_WAY and
// WAYS: the same foes and cells, change them in both). The words are the map
// card's, by the foe's gait (`rows`, `rest`) and its own `look`, `same`,
// `seen`, `rest` and `manner`; what the map card says of its seven columns is
// said of these cells in BODIES, by the foe's body.
//
// The ways whose sheets came and wait are in came.js (P.CAME). With a foe's three,
// one 8x3 sheet is put together of them for the packer (scripts/
// wolf-walk-sheet.py did the WOLF's; pack-sheets.py MAP_BY_WAY), and the foe's
// map card gets its `done`.
(() => {
  const P = window.SPRITE_PACK;
  P.WAYS = [
    "orc",
    "yeti",
    "troll",
    "mossGolem",
    "iceGolem",
    "fireImp",
    "gildedImp",
    "cursedGoblin",
    "salamander",
    "spider",
  ];

  // The cells of a way: a step's three moments by their column in the gait's
  // row, then what stands. The generator's star goes on the last cell, so that
  // is one the sheet has twice or can do without.
  const LAYS = {
    front: [
      [1, 2, 3, "stand"],
      [4, 5, 6, "breath"],
    ],
    back: [
      [1, 2, 3, "stand"],
      [4, 5, 6, "breath"],
    ],
    side: [
      [1, 2, 3, "stand", "alert"],
      [4, 5, 6, "blink", "stand"],
    ],
  };
  const COLOUR = {
    "#0000FF": "pure blue",
    "#00FF00": "pure green",
    "#FF00FF": "pure magenta",
  };
  const stop = (s) => s.replace(/[.\s]*$/, ".");
  // a gait's column says which way it is seen where a row could turn round;
  // here the whole sheet is seen one way
  const bare = (s) =>
    s.replace(
      /^([a-z ]+), (?:(?:still )?facing the viewer|(?:seen )?from behind): /,
      "$1: ",
    );
  // how the parts lie over each other, from the title of the gait's row: not
  // its first sentence, of the seven columns, nor what it says goes wrong there
  const layered = (title) =>
    title.replace(/^[^.]*\. /, "").replace(/ WRONG: .*$/, "");
  const VIEWS = {
    front: {
      walk: (going) =>
        `seen from the front, ${going} straight toward the viewer`,
      design:
        "IMAGE 1 is the character's design from two sides, the side and the back. It does not show the front: turn this same design round to face the viewer, the whole body and not the head alone.",
      wide: 270,
    },
    back: {
      walk: (going) =>
        `seen from behind, ${going} straight away from the viewer`,
      design:
        "IMAGE 1 is the character, seen from behind. A foot lifted there stands flat where a cell below says so.",
      wide: 270,
    },
    side: {
      walk: (going) => `side view (3/4), facing LEFT and ${going} to the LEFT`,
      design:
        "IMAGE 1 is the character, seen from the side. A foot lifted there stands flat where a cell below says so.",
      wide: 215,
    },
  };

  // What is said by the kind of body: `parts`, what to copy of IMAGE 1, and
  // `pose`, of IMAGE 2; `legs`, how the two rows go together (SIDE: RIGHT, or
  // NEAR from the side); `near`, what NEAR is said of; `keeps` and `sinks`
  // (SIZE); `gaps`, where the background shows; `check` and `checkKo`; and by
  // the way it is seen: `seen`, `wrong` and `feet`, what tells the rows apart
  // at a glance; `tells`, what else came wrong seen that way. `plan`: its
  // foe's own is said too, for a crest like fire and for legs that came off
  // the body.
  const BODIES = {
    biped: {
      parts: "head, face, colours, clothes, outline and pixel-art style",
      pose: "which foot is in front, which is off the ground, how low the body is",
      seen: {
        front:
          "The face, both eyes and the chest are seen in ALL, never the back.",
        back: "The back of the head and the back are seen in ALL, never a face.",
      },
      legs: "THE FEET, the part most often drawn wrong: columns 1, 2 and 3 are three moments of one step (step, weight, passing), row 1 with one foot and row 2 with the OTHER.",
      wrong: {
        front:
          "the same foot ahead in both rows. Row 2 is not a mirror image of row 1: what it holds and wears stays on its side, only the arms and legs change places.",
        side: "the NEAR leg in front in row 2 too.",
      },
      // five side sheets (the ORC's to the golems') came with the FAR leg of
      // row 2 as bright as the NEAR one, which reads as row 1 again, and with
      // the foot behind as a thin plate
      tells: {
        side: "In row 2 the leg ahead is the FAR one and dark, the leg behind the NEAR one and bright. In row 2 column 3 the NEAR leg is the lifted one, whole and bright, drawn over the darker FAR leg that stands. The foot stretched back or lifted is the same thick foot as one that stands, toes and all, never a thin plate.",
      },
      near: "arm or leg",
      more: "An arm that holds something does not swing, whatever is said of it below.",
      keeps: "Head, body and hands",
      sinks: "sinks 6 to 10 px in the weight and rises again in the passing",
      gaps: "between the legs and under the arms",
      feet: {
        front:
          "a face in every one; the large front foot is on the RIGHT in row 1 column 1 and on the LEFT in row 2 column 1",
        back: "no face in any; the sole that shows is on the RIGHT in row 1 and on the LEFT in row 2",
        side: "all facing LEFT; the NEAR foot is ahead in row 1 column 1 and the FAR foot in row 2 column 1",
      },
      check: "the lifted foot of columns 2 and 3 has background under it",
      checkKo: "1행과 2행이 서로 다른 발인지",
    },
    quadruped: {
      plan: true,
      parts: "head, face, colours, outline and pixel-art style",
      pose: "which of the four feet are in front, which are off the ground, how low the body is",
      seen: {
        front: "The face and both eyes are seen in ALL, never the rump.",
        back: "The rump and the back are seen in ALL, on all fours, never a face.",
      },
      legs: "THE LEGS, the part most often drawn wrong, move in DIAGONAL PAIRS, a foreleg with the hind leg of the OTHER side. Columns 1, 2 and 3 are three moments of one step: step (one pair reaches forward, the other is stretched back), weight (the first takes the body, the other just leaves the ground), passing (the first stands straight, the other swings past it, folded). Row 1 is with one pair, row 2 with the OTHER. Two feet or all four are on the ground, never fewer.",
      wrong: {
        front:
          "the same foreleg ahead in both rows. Row 2 is not a mirror image of row 1: only the legs change places.",
        back: "a foreleg held out beside the body like an arm, an animal upright on two legs, or the same hind leg ahead in both rows. Row 2 is not a mirror image of row 1: the tail stays on its side, only the legs change places.",
        side: "the NEAR foreleg under the shoulder in every picture. It reaches ahead in row 1 column 1, slants back in row 2 column 1 and is in the air in row 2 columns 2 and 3.",
      },
      near: "leg",
      keeps: "Head, body and tail",
      sinks:
        "sinks 4 to 10 px in the step and the weight, chest and rump together, and rises again in the passing",
      gaps: "between the legs and under the tail",
      feet: {
        front:
          "a face in every one; the large front forefoot is on the RIGHT in row 1 column 1 and on the LEFT in row 2 column 1",
        back: "no face and no arms in any; the sole that shows is on the LEFT in row 1 and on the RIGHT in row 2",
        side: "all facing LEFT; the NEAR foreleg reaches ahead in row 1 column 1 and the FAR one in row 2 column 1",
      },
      check:
        "four legs in every one, and the folded legs of column 3 have background under their feet",
      checkKo:
        "1행과 2행이 서로 다른 대각선 다리 쌍인지, 칸마다 다리가 넷인지(뒷모습은 앞발만 작게 보입니다)",
    },
    // its legs go by numbers, so its cells say Column
    spider: {
      plan: true,
      cell: "Column ",
      parts: "head, eyes, colours, outline and pixel-art style",
      pose: "which four of the eight legs are off the ground and how high, which are set far in front, how low the body hangs",
      seen: {
        front:
          "The head and the eyes are seen in ALL, the abdomen behind them.",
        back: "The abdomen hides the head in ALL: no eye is seen.",
      },
      legs: "THE LEGS, the part most often drawn wrong: EIGHT in every picture, four a side, numbered FROM THE HEAD, 1 to 4 (draw no number): SIDE 1 is the SIDE leg beside the head, SIDE 4 the one at the back end. Legs 1, 3 of one side move with 2, 4 of the OTHER. Columns 1, 2 and 3 are three moments of the crawl: reach (that set of four high in the air), set down (it lands far in front), carry (it bears the body, the other set just off the ground). Row 1 is with one set, row 2 with the OTHER.",
      wrong: {
        front:
          "the same legs lifted in both rows, two neighbours lifted together, or a leg left out.",
      },
      near: "leg",
      keeps: "Head, abdomen and legs",
      sinks: "sinks 6 to 10 px in the set down and rises again in the carry",
      gaps: "between the legs",
      feet: {
        front:
          "eyes in every one; the leg lifted beside the head is on the RIGHT in row 1 column 1 and on the LEFT in row 2 column 1",
        back: "no eye in any; the leg lifted below the abdomen is on the RIGHT in row 1 column 1 and on the LEFT in row 2 column 1",
        side: "all facing LEFT; the tips of NEAR 2 and 3 stand close together in row 1 column 2 and far apart in row 2 column 2",
      },
      check:
        "eight legs in every one, all joined to the body; four tips are off the ground in columns 1 and 3",
      checkKo:
        "1행과 2행에서 드는 다리가 서로 다른지, 칸마다 다리가 한쪽에 넷씩 여덟인지, 다리 번호가 숫자로 그려지지 않았는지",
    },
  };

  function waySheet(c, way) {
    const { rows, verb, ...gait } = P.GAITS[c.body];
    const { columns, title } = rows[way];
    const rest = { ...gait.rest, ...c.rest };
    const lay = LAYS[way];
    const view = VIEWS[way];
    const body = BODIES[c.body];
    const side = way === "side";
    const n = lay.flat().length;
    const cells = {
      stand: bare(columns[0]),
      breath: `standing as above it, breathed out: ${rest.breath}`,
      blink: `standing as above it: ${rest.blink}`,
      alert: `alert: ${rest.alert}. The eyes keep their own colour, only wider: never a white ring with a dot`,
    };
    const words = (cell) => stop(cells[cell] ?? bare(columns[cell]));
    const lines = (...said) => said.filter(Boolean).join(" ");
    return [
      "Generate ONE image now from the two attached pictures and the text below: landscape 3:2, 1248 x 832 px. Do not answer with text or a question.",
      "",
      `${view.design} Copy its ${body.parts}: ${c.same}.`,
      `IMAGE 2 is the pose guide, ${lay[0].length} columns x 2 rows, a dummy of this character's build. Copy the pose from it, cell by cell: ${body.pose}. Its blue and orange only tell its two sides apart: draw none of them, nor its flat shapes, nor its face.`,
      "",
      lines(
        `SUBJECT: a pixel-art sprite sheet of this one character, ${c.look}. ${n} pictures in ${lay[0].length} columns x 2 rows, ${view.walk(verb)} in all ${n}.`,
        body.plan && c.plan,
      ),
      lines(body.seen[way]?.replace("ALL", `ALL ${n}`), layered(title)),
      `IN EVERY PICTURE, on the same side from one to the next: ${stop(c.seen[way])}`,
      "",
      lines(
        `${body.legs.replaceAll("SIDE", side ? "NEAR" : "RIGHT")} WRONG: ${body.wrong[way] ?? body.wrong.front}`,
        body.tells?.[way],
      ),
      lines(
        `LEFT and RIGHT are the sides of the picture${side ? `; NEAR is the ${body.near} toward the viewer, FAR the other` : ""}.`,
        body.more,
      ),
      ...lay.flatMap((row, i) => [
        `Row ${i + 1}:`,
        ...row.map(
          (cell, j) =>
            `${body.cell ? `${body.cell}${j + 1}:` : `${j + 1}.`} ${words(cell)}`,
        ),
      ]),
      "",
      `SIZE: the character is as tall as the dummy of IMAGE 2 and one size in all ${n}, at most ${view.wide} px wide. ${body.keeps} keep one size, shape and turn; the body only ${body.sinks}. In a row the lowest foot of every picture is on one level line. Each picture is in the middle of its cell, with empty background to the next and to the edges.`,
      stop(c.manner),
      "",
      "STYLE: crisp square pixels of one size, hard edges, no blur, the shading and the thick dark outline of IMAGE 1.",
      `BACKGROUND: one flat colour, ${COLOUR[c.bg]} ${c.bg}, also ${body.gaps}. No ground, shadow, grid, frame, text, number or effect.`,
      "",
      `CHECK before finishing: ${n} pictures, ${body.feet[way]}; ${body.check}.`,
    ].join("\n");
  }

  // the cells' names as the packer has them (MAP_BY_WAY)
  const NAMES = {
    front: { step: "down", stand: "idle", breath: "idle2" },
    back: { step: "up", stand: "back", breath: "back2" },
    side: { step: "side", stand: "side", alert: "alert", blink: "sideBlink" },
  };
  const wayFrames = (way) =>
    LAYS[way].map((row) =>
      row
        .map((cell) => NAMES[way][cell] ?? `${NAMES[way].step}${cell}`)
        .join(" "),
    );
  const wayCheckKo = (c) => BODIES[c.body].checkKo;

  Object.assign(P, { waySheet, wayFrames, wayCheckKo });
})();
