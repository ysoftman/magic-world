// Load order: after common.js and gaits/*.js (`P.GAITS`), before foe.js. A
// foe's walk asked one way a sheet (P.WAYS, by the foe's id; foe.js foeCards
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
// the guide's dummy in this layout (scripts/sprite-prompt-refs.py WAYS: the same
// cells, change them in both). The words are the map card's, by the foe's gait
// (`rows`, `rest`) and its own `look`, `same`, `seen` and `manner`. They say
// NEAR and FAR foot, so a foe here is one on two legs.
//
// `came`: the ways whose sheets are in art-src/sheets, `<name>-walk-<way>.png`.
// With all three there, one 8x3 sheet is put together of them for the packer
// (scripts/wolf-walk-sheet.py did the WOLF's; pack-sheets.py MAP_BY_WAY), and
// the foe's map card gets its `done`.
(() => {
  const P = window.SPRITE_PACK;
  P.WAYS = {
    orc: { came: ["side", "back"] },
    yeti: { came: ["side"] },
  };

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
    s
      .replace(
        /^(step|weight|passing), (facing the viewer|from behind): /,
        "$1: ",
      )
      .replace(
        /^standing, (facing the viewer|seen from behind): /,
        "standing: ",
      );
  const VIEWS = {
    front: {
      walk: "seen from the front, walking straight toward the viewer",
      design:
        "IMAGE 1 is the character's design from two sides, the side and the back. It does not show the front: turn this same design round to face the viewer, the whole body and not the head alone.",
      seen: (n) =>
        `The face, both eyes and the chest are seen in ALL ${n}, never the back. A foot in front is lower in the picture and larger; one behind is higher, smaller, darker, half hidden.`,
      check: "a face in every one",
      feet: "the large front foot is on the RIGHT in row 1 column 1 and on the LEFT in row 2 column 1",
      wide: 270,
    },
    back: {
      walk: "seen from behind, walking straight away from the viewer",
      design:
        "IMAGE 1 is the character, seen from behind. A foot lifted there stands flat where a cell below says so.",
      seen: (n) =>
        `The back of the head and the back are seen in ALL ${n}, never a face. A foot in front is farther off: higher, smaller, half hidden; one left behind is lowest and largest, its heel up, its sole showing.`,
      check: "no face in any",
      feet: "the sole that shows is on the RIGHT in row 1 and on the LEFT in row 2",
      wide: 270,
    },
    side: {
      walk: "side view (3/4), facing LEFT and walking to the LEFT",
      design:
        "IMAGE 1 is the character, seen from the side. A foot lifted there stands flat where a cell below says so.",
      seen: () =>
        "The NEAR arm and leg are drawn whole over the body, the FAR ones behind it, a shade darker.",
      check: "all facing LEFT",
      feet: "the NEAR foot is ahead in row 1 column 1 and the FAR foot in row 2 column 1",
      wide: 215,
    },
  };

  function waySheet(c, way) {
    const { rows, rest } = P.GAITS[c.body];
    const { columns } = rows[way];
    const lay = LAYS[way];
    const view = VIEWS[way];
    const side = way === "side";
    const n = lay.flat().length;
    const cells = {
      stand: bare(columns[0]),
      breath: `standing as above it, breathed out: ${rest.breath}`,
      blink: `standing as above it: ${rest.blink}`,
      alert: `alert: ${rest.alert}. The eyes keep their own colour, only wider: never a white ring with a dot`,
    };
    const words = (cell) => stop(cells[cell] ?? bare(columns[cell]));
    return [
      "Generate ONE image now from the two attached pictures and the text below: landscape 3:2, 1248 x 832 px. Do not answer with text or a question.",
      "",
      `${view.design} Copy its head, face, colours, clothes, outline and pixel-art style: ${c.same}.`,
      `IMAGE 2 is the pose guide, ${lay[0].length} columns x 2 rows, a dummy of this character's build. Copy the pose from it, cell by cell: which foot is in front, which is off the ground, how low the body is. Its blue and orange only tell its two sides apart: draw none of them, nor its flat shapes, nor its face.`,
      "",
      `SUBJECT: a pixel-art sprite sheet of this one character, ${c.look}. ${n} pictures in ${lay[0].length} columns x 2 rows, ${view.walk} in all ${n}.`,
      view.seen(n),
      `IN EVERY PICTURE, on the same side from one to the next: ${stop(c.seen[way])}`,
      "",
      `THE FEET, the part most often drawn wrong: columns 1, 2 and 3 are three moments of one step (step, weight, passing), row 1 with one foot and row 2 with the OTHER. ${
        side
          ? "WRONG: the NEAR leg in front in row 2 too."
          : "WRONG: the same foot ahead in both rows. Row 2 is not a mirror image of row 1: what it holds and wears stays on its side, only the arms and legs change places."
      }`,
      `LEFT and RIGHT are the sides of the picture${side ? "; NEAR is the arm or leg toward the viewer, FAR the other" : ""}. An arm that holds something does not swing, whatever is said of it below.`,
      ...lay.flatMap((row, i) => [
        `Row ${i + 1}:`,
        ...row.map((cell, j) => `${j + 1}. ${words(cell)}`),
      ]),
      "",
      `SIZE: the character is as tall as the dummy of IMAGE 2 and one size in all ${n}, at most ${view.wide} px wide. Head, body and hands keep one size, shape and turn; the body only sinks 6 to 10 px in the weight and rises again in the passing. In a row the lowest foot of every picture is on one level line. Each picture is in the middle of its cell, with empty background to the next and to the edges.`,
      stop(c.manner),
      "",
      "STYLE: crisp square pixels of one size, hard edges, no blur, the shading and the thick dark outline of IMAGE 1.",
      `BACKGROUND: one flat colour, ${COLOUR[c.bg]} ${c.bg}, also between the legs and under the arms. No ground, shadow, grid, frame, text, number or effect.`,
      "",
      `CHECK before finishing: ${n} pictures, ${view.check}; ${view.feet}; the lifted foot of columns 2 and 3 has background under it.`,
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

  Object.assign(P, { waySheet, wayFrames });
})();
