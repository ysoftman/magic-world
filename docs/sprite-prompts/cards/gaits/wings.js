// Load order: after common.js, before foe.js. How a body on wings goes about a
// map: one beat of the wings in six pictures, the body hanging still. The
// guides (refs/gait-<id>.png of the bat, the wasp and the frostMoth,
// scripts/prompt_guides/wings.py) draw these same poses: change them together.
//
// Kinds with a jointed wing and with stiff ones share the lines, so both ways
// of narrowing a wing are told, and a side's two wings are told as one.
//
// Why so much on where a wing is joined: the received bat's attack has its far
// wing cut off beside the face, the moth's a blur between its wings. The far
// wing is therefore asked for over the back or under the belly, where a whole
// one can be seen, and never in front of the head.
//
// The beat is not told by halves ("up", "down"): the way up drawn as the way
// down again would stop the loop, so its three pictures are narrow ones.
(() => {
  const P = window.SPRITE_PACK;
  P.GAITS ??= {};
  P.GAITS.wings = {
    verb: "flying",
    guide:
      "IMAGE 2 (attached) is a pose guide in the very same layout, not a character: a grey dummy of this build, its own left wings blue, its own right wings orange, a wing behind the body darker. Copy cell by cell how high each wing's tip is, how open or folded the wing is, where the far one shows and how the body hangs. Its grey and brown parts only mark where a part is. Do not copy its colours, its plain shapes or its smooth lines.",
    cycle:
      "THE FLIGHT: column 1 is a picture of its own, the wings HALF LOWERED. Columns 2 to 7 are one beat of the wings that loops, 7 leading straight into 2: TOP, LEVEL and BOTTOM with the wings wide open, then FOLDING and RISING with the wings narrow, then OPENING. To be narrow a jointed wing bends at its joint and a stiff one turns edge on, a slim blade. Two wings on a side move as one, the small one on the tail's side of the large one. A column is the same moment in rows 1, 2 and 3, and none of 2 to 7 is column 1 again.",
    feet: "HEIGHT: it touches no ground. The head and the body hang at one height in all seven columns of a row, whatever the wings do; only the wings reach above the head or below the body.",
    widest: "the wings open and level, stretched out to both sides",
    rows: {
      front: {
        title:
          "ROW 1, facing the camera, flying toward the viewer, in ALL SEVEN columns: the face, both eyes and the chest show in columns 5 to 7 as in 1 to 4; no frame is seen from behind. The wings are behind the body, LEFT and RIGHT always mirror images.",
        columns: [
          "hanging, HALF LOWERED: both wings open, sloping out and down from the shoulders, their tips out to the sides at belly height",
          "TOP: both wings raised wide open in a steep V behind the head, their tips the highest thing in the frame; neither covers the face",
          "LEVEL: both wings wide open, straight out to the LEFT and the RIGHT, their tips at shoulder height; the figure at its widest",
          "BOTTOM: both wings swept down, still wide open, round the body like a bell, their tips pointing at the ground beside its lower end or below it; the face and the belly clear between them",
          "FOLDING: both wings close to the body and narrow, a jointed one with its joint out at shoulder height; the tips still point down, beside the belly",
          "RISING: both wings still narrow, a jointed one hanging folded from its joint beside the head, a stiff one held straight out; the tips no lower than the chest",
          "OPENING: both wings above the shoulders, half as broad as in column 2, slanting up and out, their tips out to the sides at head height, not above it yet",
        ],
      },
      back: {
        title:
          "ROW 2, seen from behind, flying away from the viewer, in ALL SEVEN columns: the back of the head and the back, no face, no eye. The wings are nearest to the viewer, their roots in plain sight on the back, LEFT and RIGHT always mirror images.",
        columns: [
          "hanging, HALF LOWERED: both wings open, sloping out and down from their roots on the back, their tips out to the sides at hip height",
          "TOP: both wings raised wide open in a steep V, one on each side of the head, their tips the highest thing in the frame; the back bare below their roots",
          "LEVEL: both wings wide open, straight out to the LEFT and the RIGHT, their tips at shoulder height, the back bare between them; the figure at its widest",
          "BOTTOM: both wings swept down, still wide open, over the two sides of the back, their tips pointing at the ground beside its lower end or below it; a strip of the back bare between them",
          "FOLDING: both wings close to the back and narrow, a jointed one with its joint out at shoulder height; the tips still point down, beside the hips",
          "RISING: both wings still narrow, a jointed one hanging folded from its joint beside the head, a stiff one held straight out; the tips no lower than the middle of the back",
          "OPENING: both wings above the shoulders, half as broad as in column 2, slanting up and out, their tips out to the sides at head height, not above it yet",
        ],
      },
      side: {
        title:
          "ROW 3, side view facing LEFT, in all seven columns. The NEAR wing lies over the body, its root at the shoulder. The FAR wing, a shade darker, goes on behind the body to its own shoulder: never a stump, a loose piece or in front of the face.",
        columns: [
          "hanging, HALF LOWERED: the NEAR wing open, slanting back and down to the RIGHT over the flank, its tip low at the end of the body; the FAR wing's upper edge shows over the back",
          "TOP: the NEAR wing straight up from the shoulder, wide open, its tip above the head; the FAR wing upright just to the LEFT of it, behind the head, half covered, its tip as high",
          "LEVEL: the NEAR wing wide open, stretched back to the RIGHT across the flank and past the end of the body; the FAR wing shows above it, over the back",
          "BOTTOM: the NEAR wing straight down across the flank, wide open, its front edge to the LEFT, its tip below the belly; the FAR wing's lower half shows under the belly to the LEFT of it",
          "FOLDING: the NEAR wing narrow against the flank, a jointed one bent at its joint just above the back, its tip pointing down and back to the RIGHT; a narrow edge of the FAR wing shows along the back",
          "RISING: the NEAR wing still narrow, lifted clear above the back, its tip pointing back to the RIGHT; the FAR wing as narrow, just above and to the LEFT of it",
          "OPENING: the NEAR wing slanting up and back to the RIGHT, half as broad as in column 2, its tip at head height; the FAR wing as open, beside it to the LEFT",
        ],
      },
    },
    rest: {
      breath:
        "the wings as open but a little lower, the head and the body about 2 art pixels lower",
      blink: "the eyes shut, each a short dark line",
      notice:
        "just sensing something, the head lifted and pushed forward, the eyes wide, the wings stopped level and half open",
      alert:
        "startled, at its largest, the body reared upright, the head back, the eyes wide, the NEAR and the FAR wing flung up wide open, their tips above the head",
      alert2:
        "about to dart off to the LEFT, the head low and thrust forward, the body tipped in line behind it, the NEAR and the FAR wing swept back to the RIGHT and narrow, the eyes fixed ahead",
    },
    motion:
      "MOTION: a steady beat on the spot, not travelling along the row. Only the wings change, and plainly in every frame: another height, another breadth, never blurred or doubled. A wing keeps its length and its markings and is joined to its shoulder in every frame; a narrow one is folded or turned, not shrunk. What stands up from the head or hangs from the body only sways at its ends.",
    check:
      "CHECK before finishing: the face is in all seven columns of row 1 and in none of row 2; the tips are above the head in column 2, level in 3 and lowest in 4; the wings are narrow in 5 and 6; LEFT and RIGHT mirror each other in rows 1 and 2; no wing is missing, cut off or loose.",
    checkKo:
      "(1) 1행 일곱 칸에 모두 얼굴이 보이는지, (2) 2열(끝이 머리 위)·3열(수평)·4열(끝이 아래)이 분명히 다르고 5·6열의 날개가 접혀 좁은지, (3) 7열에서 2열로 이어지는지, (4) 1·2행의 왼쪽·오른쪽 날개가 대칭인지, (5) 3행과 4행에서 먼 쪽 날개가 등 위나 배 아래로 이어져 보이고 얼굴 곁에서 끊기지 않는지, (6) 머리와 몸이 한 행에서 같은 높이·같은 크기인지, (7) 날개 수와 무늬가 칸마다 같고 번지거나 비치지 않는지, (8) 안내 그림의 파랑·주황이 옮지 않았는지, (9) 날개 끝이 위아래·옆 칸의 그림과 닿지 않았는지.",
  };
})();
