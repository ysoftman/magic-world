// Load order: after common.js, before foe.js. How a flame goes about a map: it
// floats, its fire flickering once a row in six moments.
//
// The picture guide (refs/gait-<id>.png, scripts/prompt_guides/flame.py) is
// drawn from these same moments (its POSES), so change both together.
//
// - A fire has no pose to copy, so a moment is told by three parts: the tall
//   tip and the tongue at each side of the core. The tip bends one way while
//   the tongue at the other side rises; that tongue takes the broken tip's
//   place and bends its own way in turn, the first tongue's side.
// - One way in the round: the tip bends first back and to the flame's own left
//   (the picture's RIGHT from the front and from the side, LEFT from behind),
//   then forward and to its own right.
// - The core and the face hang still: the packer sets a row's frames on one
//   line and centres them on their outlines, so a core drawn higher in one
//   frame would bob in the game.
// - Told as broken off, a tip would be drawn floating free, and the NIGHT
//   WISP's eight poses came with loose embers in other places in every frame:
//   the lines say that the lost end is not drawn.
(() => {
  const P = window.SPRITE_PACK;
  P.GAITS ??= {};
  P.GAITS.flame = {
    verb: "floating",
    guide:
      "IMAGE 2 (attached) is a pose guide in the same layout, not a character: this creature as a plain grey dummy in its own proportions, the core lightest. Copy its pose cell by cell: where the tall tip points and how high it reaches, which side tongue is up, how broad the flame is, where the core and the face sit. Do not copy its few plain tongues, its greys or its smooth lines: the fire's colours, small licks and glow are IMAGE 1's.",
    cycle:
      "THE FLICKER: column 1 is the creature hanging still in the air. Columns 2 to 7 are one flicker caught in mid-movement (tall, bent, broken, growing, bent the other way, gathering); column 7 leads back into column 2, and none of them is column 1 drawn again. A column is the same moment in rows 1 to 3. Only the fire moves, always licking UPWARD: THE TALL TIP over the core and a SIDE TONGUE at each side of it. As the tip bends to one side, the tongue at the other rises and grows into the next tip. Heights and widths are times column 1's. LEFT and RIGHT are the picture's sides.",
    feet: "HEIGHT: it touches no ground. The core has one height, size and shape in all seven frames of a row, its middle 0.3 of the standing height above the flame's lowest point, which stays on one level.",
    widest: "the broken flame at its broadest, both side tongues standing out",
    rows: {
      front: {
        title:
          "ROW 1, facing the camera, floating toward the viewer, in ALL SEVEN columns: the core is in the middle, the whole face on it, both eyes level, in columns 5, 6 and 7 as in columns 1 to 4. Never seen from behind.",
        columns: [
          "hanging still: the tall tip upright over the core with one soft curve in it, the two side tongues short and alike.",
          "tall: drawn up slim, 0.9 as wide; the tip straight and thin like a candle's, full height; both side tongues short and close.",
          "bent to the RIGHT: the tip, 0.9 as tall, leans over from its root, its end curling outward and down; the LEFT tongue has risen straight up to 0.6 of the height, the RIGHT one is low.",
          "broken: the tip's upper half is gone; 0.78 as tall, 1.15 as wide; two blunt points over the core, a notch between them, the LEFT (the risen tongue) higher than the RIGHT (the old stump); a short tongue stands out wide at each side.",
          "growing: the LEFT point is now a new tip, thick at its root, 0.88 as tall, leaning in over the core; the stump on the RIGHT is a low shoulder, the side tongues draw in.",
          "bent to the LEFT: the new tip, 0.9 as tall, leans over from its root, its end curling outward and down; the RIGHT tongue has risen straight up to 0.6 of the height, the LEFT one is low.",
          "gathering: the tip is back over the core, 0.97 as tall, its root upright, only its end trailing to the LEFT; the RIGHT tongue sinks to half the height; slim again, 0.95 as wide.",
        ],
      },
      back: {
        title:
          "ROW 2, seen from behind, floating away from the viewer, in ALL SEVEN columns: no face at all; the core is a plain bright glow, ragged at its top, no round disc. Row 1's moments from the other side: the tip bends the other way.",
        columns: [
          "hanging still: the tall tip upright over the glow with one soft curve in it, the two side tongues short and alike.",
          "tall: drawn up slim, 0.9 as wide; the tip straight and thin like a candle's, full height; both side tongues short and close.",
          "bent to the LEFT: the tip, 0.9 as tall, leans over from its root, its end curling outward and down; the RIGHT tongue has risen straight up to 0.6 of the height, the LEFT one is low.",
          "broken: the tip's upper half is gone; 0.78 as tall, 1.15 as wide; two blunt points over the glow, a notch between them, the RIGHT (the risen tongue) higher than the LEFT (the old stump); a short tongue stands out wide at each side.",
          "growing: the RIGHT point is now a new tip, thick at its root, 0.88 as tall, leaning in over the glow; the stump on the LEFT is a low shoulder, the side tongues draw in.",
          "bent to the RIGHT: the new tip, 0.9 as tall, leans over from its root, its end curling outward and down; the LEFT tongue has risen straight up to 0.6 of the height, the RIGHT one is low.",
          "gathering: the tip is back over the glow, 0.97 as tall, its root upright, only its end trailing to the RIGHT; the LEFT tongue sinks to half the height; slim again, 0.95 as wide.",
        ],
      },
      side: {
        title:
          "ROW 3, side view facing LEFT, floating to the LEFT, in ALL SEVEN columns: the core is at the front, in the LEFT half of the flame, both eyes on it; the fire is deeper on the RIGHT. The front tongue rises at the LEFT edge, never across the face.",
        columns: [
          "hanging still: the tall tip rises behind the core, leaning a little back to the RIGHT with one soft curve in it; the front and the back tongue short.",
          "tall: drawn up slim, 0.9 as wide; the tip straight and thin like a candle's, full height; both tongues short and close.",
          "bent back to the RIGHT: the tip, 0.9 as tall, leans over from its root, its end curling outward and down; the front tongue (LEFT) has risen straight up to 0.6 of the height, the back one is low.",
          "broken: the tip's upper half is gone; 0.78 as tall, 1.15 as wide; two blunt points, a notch between them, the front one (LEFT, the risen tongue) higher than the back one (the old stump); a short tongue stands out wide at each side.",
          "growing: the front point is now a new tip, thick at its root, 0.88 as tall, leaning in over the core from the LEFT; the stump at the RIGHT is a low shoulder, both tongues draw in.",
          "bent forward to the LEFT: the new tip, 0.9 as tall, leans over from its root, its end curling down well above the eyes; the back tongue (RIGHT) has risen straight up to 0.6 of the height, the front one is low.",
          "gathering: the tip is back over the core, 0.97 as tall, its root upright, only its end trailing to the LEFT; the back tongue sinks to half the height; slim again, 0.95 as wide.",
        ],
      },
    },
    rest: {
      breath:
        "breathed out: 0.94 as tall, 1.04 as wide, the tip's curve deeper, both side tongues spread a little; the core where it was.",
      blink: "only the eyes shut, each a short dark line curving down.",
      notice:
        "something on the LEFT catches its eye: the tip pricks up, its end bent to the LEFT, both tongues half raised; the eyes a quarter larger.",
      alert:
        "now it knows: flared up, the tip straight and thick at its full height, both tongues up to 0.7 of it; the eyes half as large again as at rest, the mouth small, round, open.",
      alert2:
        "about to dart: 0.8 as tall, the front pushed out round to the LEFT, the tip and the back tongue swept back to the RIGHT, their ends pointing up; the eyes narrowed, the mouth shut.",
    },
    motion:
      "MOTION: a slow, even flicker on the spot, never along the row. The tip and the side tongues change plainly every time; the core, the eyes and the mouth not at all in a row, as if one drawing of them lay under seven of the fire. Against a bent tip a low lick reaches out as far at the other side. The flame is one piece: an end that is gone is not drawn, and no spark or ember floats beside it.",
    check:
      "CHECK before finishing: the face in all seven columns of row 1, none in row 2. The core at one height and one size in each of rows 1 to 3. Columns 3 and 6 bend to opposite sides; column 4 is the lowest and broadest, with two points; column 2 is slim, its tip straight. No spark or ember floats free.",
    checkKo:
      "(1) 1행 일곱 칸에 모두 얼굴이 보이고 2행에는 없는지, (2) 밝은 심과 얼굴이 한 행 일곱 칸에서 같은 높이·같은 크기인지, (3) 3열과 6열의 불꽃 끝이 서로 반대쪽으로 휘는지(앞·옆은 오른쪽 다음 왼쪽, 뒤는 왼쪽 다음 오른쪽), (4) 4열이 가장 낮고 넓으며 두 갈래인지, (5) 2열과 7열이 1열과 같은 그림이 아닌지, (6) 옆 행에서 불꽃이 뒤로 흐르지 않고 위로 타는지, (7) 몸에서 떨어진 불씨가 없는지, (8) 양옆 불꽃이 팔처럼 그려지지 않았는지.",
  };
})();
