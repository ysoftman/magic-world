// Load order: after common.js, before foe.js. How a jelly goes about a map: it
// hops, one hop of six moments a row.
//
// Each picture guide (refs/gait-<id>.png, scripts/prompt_guides/jelly.py) is
// drawn from these same heights, widths and lifts (its POSES), so change both
// together.
//
// - Only columns 4 and 5 leave the ground. The packer takes a row's ground from
//   the middle one of its frames' lowest points (pack-sheets.py `ground`), so
//   more than half of a row has to stand on it.
// - The SLIME's first sheet to move (art-src/sheets/slime-map.png, four frames
//   a row, no guide) came with its hop as asked, only smaller: a squash 0.74 of
//   its height but 1.06 times as wide, a jump of 0.17 of it for the quarter
//   asked. So a width is written beside every height.
// - The squash and the landing are the two low frames, and came alike there:
//   one is flat all over, the other wide at the rim and narrow above.
// - What stands on top is a tip on one jelly and a crown on another, so it is
//   "the top piece" here. It goes to the picture's RIGHT from the front and
//   from the side and to the LEFT from behind, which is one way in the round:
//   back, and to the creature's own left.
// - No line marks the ground on the guide: the GOLDEN and the MAGMA SLIME's
//   sheets came with landing marks under a leaping body.
(() => {
  const P = window.SPRITE_PACK;
  P.GAITS ??= {};
  P.GAITS.jelly = {
    verb: "hopping",
    guide:
      "IMAGE 2 (attached) is a pose guide in the same layout, not a character: this creature as a plain grey dummy in its own proportions. Copy its pose cell by cell: how tall and how wide the body is and where it is widest, how far its base is off the ground, which way it leans, where the piece on its top is. Do not copy how its parts are drawn, its greys or its smooth lines: the design, the colours, the rim and the shine are IMAGE 1's.",
    cycle:
      "THE HOP: column 1 is the creature at rest. Columns 2 to 7 are one hop caught in mid-movement (squash, spring, rise, top, landing, rebound); column 7 leads back into column 2, and none of them is column 1 drawn again. A column is the same moment in rows 1 to 3. The jelly keeps its volume: lower is wider, taller is narrower. Heights and widths are times column 1's, the top piece included. THE TOP PIECE is what stands on its top in IMAGE 1: of one size, joined to the body and half a beat late, pressed down as the body shoots up, riding high as it drops. LEFT and RIGHT are the picture's sides.",
    feet: "FEET: it stands on its base, flat on one level line, in all but columns 4 and 5 of rows 1 to 3: there the whole body is in the air over plain background, no shadow or landing mark under it.",
    widest: "the squash, pressed flat and wide",
    rows: {
      front: {
        title:
          "ROW 1, facing the camera, hopping toward the viewer, in ALL SEVEN columns: both eyes are seen in columns 5, 6 and 7 as in columns 1 to 4, level, alike, one on each side of the middle. Never seen from behind. Its two halves are alike.",
        columns: [
          "standing: its own shape at rest, the base flat, the eyes a little below half its height, the top piece upright over the middle.",
          "squash: 0.75 as tall, 1.15 as wide, flat all over like a cushion, the sides bulging out low; the eyes low, the top piece sunk low and tipped to the RIGHT.",
          "spring: 1.2 as tall, only 0.85 as wide, a steep column, its narrow base on the line; the eyes up high, the top piece pressed into the body and tipped to the RIGHT.",
          "rise: IN THE AIR, an eighth of the standing height up; 1.12 as tall, 0.87 as wide, the underside drawn in to a narrow round end like a drop's; the eyes high, the top piece tipped a little to the RIGHT.",
          "top: IN THE AIR at its highest, a quarter of the standing height up; 1.05 as tall, 0.9 as wide, round on every side like a balloon; the eyes halfway up the body, the top piece upright, riding high.",
          "landing: the base down again; 0.82 as tall, 1.15 as wide, a thick rim spread out on both sides, the body above it still narrow, like a bell; the eyes low, the top piece upright and high.",
          "rebound: the base drawn in; 1.07 as tall, 0.95 as wide, the sides straight; the eyes a little higher than at rest, the top piece pressed down and tipped a little to the LEFT.",
        ],
      },
      back: {
        title:
          "ROW 2, seen from behind, hopping away from the viewer, in ALL SEVEN columns: no face and no eyes, only smooth jelly and the top piece. The outline does what row 1's does; the top piece tips to the other side of the picture.",
        columns: [
          "standing: its own shape at rest, the base flat, the back one plain curve, the top piece upright over the middle.",
          "squash: 0.75 as tall, 1.15 as wide, flat all over like a cushion, the sides bulging out low; the top piece sunk low and tipped to the LEFT.",
          "spring: 1.2 as tall, only 0.85 as wide, a steep column, its narrow base on the line; the top piece pressed into the body and tipped to the LEFT.",
          "rise: IN THE AIR, an eighth of the standing height up; 1.12 as tall, 0.87 as wide, the underside drawn in to a narrow round end like a drop's; the top piece tipped a little to the LEFT.",
          "top: IN THE AIR at its highest, a quarter of the standing height up; 1.05 as tall, 0.9 as wide, round on every side like a balloon; the top piece upright, riding high.",
          "landing: the base down again; 0.82 as tall, 1.15 as wide, a thick rim spread out on both sides, the back above it still narrow, like a bell; the top piece upright and high.",
          "rebound: the base drawn in; 1.07 as tall, 0.95 as wide, the sides straight; the top piece pressed down and tipped a little to the RIGHT.",
        ],
      },
      side: {
        title:
          "ROW 3, side view facing LEFT, hopping to the LEFT, in ALL SEVEN columns: its front is the LEFT edge. It is turned a little to the viewer: both eyes are seen, close together in the LEFT half of the body, the RIGHT half plain jelly.",
        columns: [
          "standing: its own shape at rest, the base flat; the eyes a little below half its height, the top piece over the middle or a little behind it, as in IMAGE 1.",
          "squash: 0.75 as tall, 1.15 as wide, the weight back: the highest point RIGHT of the middle, a long low slope down to the LEFT; the eyes low, the top piece sunk low and tipped back to the RIGHT.",
          "spring: 1.2 as tall, only 0.85 as wide, leaning forward to the LEFT, its narrow base on the line; the eyes up high, the top piece pressed into the body and tipped back to the RIGHT.",
          "rise: IN THE AIR, an eighth of the standing height up; 1.12 as tall, 0.87 as wide, leaning to the LEFT, the underside a narrow round end trailing to the RIGHT; the eyes high, the top piece tipped back to the RIGHT.",
          "top: IN THE AIR at its highest, a quarter of the standing height up; 1.05 as tall, 0.9 as wide, upright, round on every side like a balloon; the eyes halfway up the body, the top piece upright, riding high.",
          "landing: the base down again; 0.82 as tall, 1.15 as wide, a thick rim bulging out farthest at the front, to the LEFT, the body above it still narrow, like a bell; the eyes low, the top piece upright and high.",
          "rebound: the base drawn in; 1.07 as tall, 0.95 as wide, rocked back a little to the RIGHT; the eyes a little higher than at rest, the top piece pressed down and tipped forward to the LEFT.",
        ],
      },
    },
    rest: {
      breath:
        "breathed out: 0.94 as tall, 1.04 as wide, the rim fuller, the base where it was; the top piece sunk with it, upright.",
      blink: "only the eyes shut, each a short dark line curving down.",
      notice:
        "something on the LEFT catches its eye: 1.06 as tall, the upper part leaning to the LEFT, the base unmoved; the eyes a quarter larger, the top piece pricked up.",
      alert:
        "now it knows: bolt upright, 1.2 as tall, 0.87 as wide, the base flat; the eyes half as large again as at rest, the top piece straight up, riding high.",
      alert2:
        "about to leap: 0.78 as tall, 1.15 as wide, steep and bulging low at the front (LEFT), highest just behind it, one long slope down to the RIGHT; the eyes low, narrowed, the top piece laid back to the RIGHT.",
    },
    motion:
      "MOTION: an elastic bounce on the spot: straight up and straight down, never along the row. Height and width both change plainly from frame to frame. In rows 1 to 3 the eyes only ride up and down with the jelly: one size, one shape, one distance apart, never squashed or stretched. The outline is one closed curve, its rim as in IMAGE 1: no hands or feet, no split at the base, no drop thrown off.",
    check:
      "CHECK before finishing: both eyes in all seven columns of row 1, none in row 2. In rows 1 to 3 only columns 4 and 5 are off the ground, 5 higher than 4, nothing drawn under them. Column 2 is flat all over, column 6 wide at the rim and narrow above; column 3 is the tallest and narrowest.",
    checkKo:
      "(1) 1행 일곱 칸에 모두 두 눈이 보이고 2행에는 없는지, (2) 1~3행에서 4·5열만 땅에서 떠 있고 5열이 더 높은지, (3) 납작한 칸(2·6열)은 1열보다 넓고 솟은 칸(3·4열)은 좁은지, (4) 2열(전체가 납작)과 6열(밑단만 넓고 위는 좁음)이 다른 그림인지, (5) 눈의 크기와 간격이 칸마다 같은지, (6) 꼭대기의 것이 몸에서 떨어지거나 크기가 바뀌지 않는지, (7) 몸 밑이나 곁에 착지 표시·그림자·튀는 방울이 없는지, (8) 밑단이 손발처럼 갈라지지 않는지.",
  };
})();
