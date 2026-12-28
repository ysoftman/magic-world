// Load order: after common.js, before foe.js. How a foe on two legs goes about
// a map: goblin, orc, yeti, fireImp, troll, mossGolem, iceGolem.
//
// The six moments are the hero's walk's (walk.js theWalk, WALK_ROWS; what went
// wrong with the first walk sheets is told there), walked to the LEFT and by a
// heavier body: it leans over the foot that carries it. Its legs are short, a
// fifth to a third of its height, so a step shows less than the hero's and
// every column says what tells it apart: which foot is low and large, which
// one is off the ground, what is seen under or between them.
//
// Columns 5 to 7 are written out like 2 to 4. "As 2, 3 and 4 with the sides
// swapped" turned the hero round in them, on all three of its sheets.
//
// The pictures of these lines are refs/gait-<id>.png, a guide a foe in its own
// proportions (scripts/prompt_guides/biped.py): change a pose in both. No
// foe's own part is named here, as seven share the lines; where a club, a
// horn or a tail is seen is each one's `seen`.
(() => {
  const P = window.SPRITE_PACK;
  P.GAITS ??= {};
  P.GAITS.biped = {
    verb: "walking",
    cycle:
      "THE WALK: column 1 stands still. Columns 2 to 7 are one walk cycle of six frames, column 7 leading straight back into column 2: columns 2, 3 and 4 are a step with one foot (step, weight, passing), columns 5, 6 and 7 the same three moments with the OTHER foot. A column is the same moment in rows 1, 2 and 3. An arm that holds something does not swing, whatever a column says of it: it only goes up and down with the body. LEFT and RIGHT are the sides of the picture, not the character's own; in the side view NEAR is the arm or leg toward the viewer, FAR the other one.",
    feet: "FEET: the lowest foot of every frame in a row sits on one level line, column 1's too, the character centred over it. One foot is always on that line; the other may be off it, never both.",
    widest: "the step, the legs open wide",
    rows: {
      front: {
        title:
          "ROW 1, walking toward the viewer, in ALL SEVEN columns: the face, both eyes and the chest are seen in columns 5 to 7 just as in 1 to 4, never the back. A foot in front is lower in the picture and larger; one behind is higher, smaller, darker, half hidden.",
        columns: [
          "standing, facing the viewer: both feet flat side by side, equally large, the arms hanging at the sides.",
          "step: the leg on the RIGHT strides toward the viewer, its foot low and large; the foot on the LEFT is left behind on its toes. The hand on the LEFT swings forward, the other back.",
          "weight: the foot on the RIGHT flat, its knee bent outward, the body at its lowest over it; the foot on the LEFT just off the ground behind, small, background under it.",
          "passing: the leg on the RIGHT straight, the body at its highest, leaning a little over it; the knee on the LEFT lifted in front, its foot hanging clear of the ground beside the other shin.",
          "step, facing the viewer: the leg on the LEFT strides toward the viewer, its foot low and large; the foot on the RIGHT is left behind on its toes. The hand on the RIGHT swings forward, the other back.",
          "weight, facing the viewer: the foot on the LEFT flat, its knee bent outward, the body at its lowest over it; the foot on the RIGHT just off the ground behind, small, background under it.",
          "passing, facing the viewer: the leg on the LEFT straight, the body at its highest, leaning a little over it; the knee on the RIGHT lifted in front, its foot hanging clear of the ground beside the other shin.",
        ],
      },
      back: {
        title:
          "ROW 2, seen from behind, walking away, in ALL SEVEN columns: the back of the head and the back, never the face. Here a foot in front is farther off: higher, smaller, half hidden; one left behind is lowest and largest, its heel up, its sole showing.",
        columns: [
          "standing, seen from behind: both feet flat side by side, equally large, the arms hanging at the sides.",
          "step: the leg on the LEFT strides away, its foot flat, high and small; the foot on the RIGHT is left behind on its toes, low and large. The hand on the LEFT swings back, the other forward, half hidden.",
          "weight: the foot on the LEFT flat, its knee bent outward, the body at its lowest over it; the foot on the RIGHT just off the ground, its sole beside the other ankle, background under it.",
          "passing: the leg on the LEFT straight, the body at its highest, leaning a little over it; the foot on the RIGHT lifted to the other calf, its sole showing, its knee out of sight.",
          "step, from behind: the leg on the RIGHT strides away, its foot flat, high and small; the foot on the LEFT is left behind on its toes, low and large. The hand on the RIGHT swings back, the other forward, half hidden.",
          "weight, from behind: the foot on the RIGHT flat, its knee bent outward, the body at its lowest over it; the foot on the LEFT just off the ground, its sole beside the other ankle, background under it.",
          "passing, from behind: the leg on the RIGHT straight, the body at its highest, leaning a little over it; the foot on the LEFT lifted to the other calf, its sole showing, its knee out of sight.",
        ],
      },
      side: {
        title:
          "ROW 3, side view, facing and walking LEFT in ALL SEVEN columns. The NEAR arm and leg are drawn whole over the body, the FAR ones behind it, a shade darker. WRONG: the NEAR leg in front in column 5 too.",
        columns: [
          "standing: both feet flat under the body, the FAR one a little ahead so that both are seen; the arms hanging.",
          "step: the NEAR leg reaches forward to the LEFT, heel down, toes up; the FAR leg stretches back to the RIGHT on its toes, background between the feet. The FAR arm swings forward, the NEAR arm back.",
          "weight: the NEAR foot flat under the chest, its knee bent, the body at its lowest over it; the FAR foot just off the ground behind it to the RIGHT, heel up, toes hanging.",
          "passing: the NEAR leg straight under the body at its highest; the FAR knee swings forward past it, showing to the LEFT of it, its foot off the ground behind the NEAR shin.",
          "step: the FAR leg reaches forward to the LEFT, heel down, toes up; the NEAR leg stretches back to the RIGHT on its toes, background between the feet. The NEAR arm swings forward, the FAR arm back.",
          "weight: the FAR foot flat under the chest, its knee bent, the body at its lowest over it; the NEAR foot just off the ground behind it to the RIGHT, heel up, toes hanging.",
          "passing: the FAR leg straight under the body at its highest; the NEAR knee swings forward past it, drawn over it, its foot off the ground in front of the FAR shin.",
        ],
      },
    },
    rest: {
      breath:
        "the shoulders, the head and the hands 1 or 2 art pixels lower, the knees giving a little, both feet where they were",
      blink: "nothing changed but the eyes, shut to short dark lines",
      notice:
        "standing, the head lifted and pushed a little forward to the LEFT, the eyes wide, the body stiff, the hands stopped off the sides, both feet flat where they were",
      alert:
        "drawn up to its tallest, leaning back a little to the RIGHT, the eyes wide; the feet apart, the NEAR one a short step back, both flat; the elbows bent, the hands held out",
      alert2:
        "crouched to rush off to the LEFT: leaning far forward over the NEAR foot, flat in front, its knee bent deep, the FAR leg back on its toes; the head low, the NEAR arm drawn back, its elbow bent",
    },
    motion:
      "MOTION: a heavy walk in place, no running, marching or tiptoeing; no two columns of a row have the same legs. The body sinks about 2 art pixels in columns 3 and 6, rises again in 4 and 7, and rolls 2 or 3 art pixels over the foot that carries it. The arms swing against the legs, halfway back in the weight, at the sides in the passing. Head, body and hands keep one size, shape and turn along a row.",
    check:
      "CHECK before finishing: the face in all seven columns of row 1, in none of row 2; one foot carries the body in columns 2 to 4, the other in 5 to 7; the lifted foot of columns 3, 4, 6 and 7 has background under it; only column 1 has its feet together; row 3 and columns 3 to 7 of row 4 face LEFT.",
    checkKo:
      "(1) 1행 일곱 칸에 모두 얼굴이 보이는지(주인공 시트는 세 장 모두 5~7열에 뒷모습이 섞여 왔습니다), (2) 1~3행에서 2~4열과 5~7열의 딛는 발이 서로 반대인지, (3) 3·4·6·7열에서 든 발이 땅에서 떨어졌는지(다리가 짧은 몸이라 여기가 가장 안 읽힙니다), (4) 2열과 7열이 서 있는 그림이 아닌지, (5) 두 발이 다 뜬 칸이 없는지, (6) 몸이 3·6열에서 가장 낮고 4·7열에서 딛는 발 쪽으로 조금 기우는지, (7) 안내 그림의 파랑·주황이 옮지 않았는지 봅니다.",
  };
})();
