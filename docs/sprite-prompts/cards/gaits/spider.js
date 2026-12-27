// Load order: after common.js, before foe.js. How a body on eight legs goes
// about a map: the rows of its map sheet, a stand and one turn of its crawl
// each. A kind's own marks are its `seen`'s and not named here.
//
// The eight legs go in two sets of four, each side's first and third with the
// other side's second and fourth. "Four of the legs" would leave it to the
// generator which, so every column names all eight, columns 5 to 7 too
// (cards/walk.js: what the first walk sheets drew when they did not). They are
// numbered from the head, which says it in a third of the words: the whole of
// this is held to 7,200 characters, a longer card being followed less closely.
//
// A set is on the ground for four columns of the six and in the air for two:
// it is set down far in front, goes back under the body a third of its way a
// column, leaves the ground behind and reaches forward again. So no foot
// slides, and the ground goes by evenly. In the air it is drawn twice, low
// and drawn in (`carry`) and then high and reaching (`reach`): at one height
// columns 4 and 5 would be alike, and so would 7 and 2.
//
// Each view has a pair that tells the sets apart at a glance: from the front
// the first legs beside the head, from behind the fourth below the abdomen,
// from the side which of the NEAR tips stand close together.
//
// The guide (refs/gait-spider.png, scripts/prompt_guides/spider.py) is these
// same twenty-eight poses, so change them together.
(() => {
  const P = window.SPRITE_PACK;
  P.GAITS ??= {};
  P.GAITS.spider = {
    verb: "crawling on eight legs",
    cycle:
      "THE CRAWL: column 1 stands still. Columns 2 to 7 are one turn of a crawl that loops, 7 leading back into 2; none has its legs spread evenly. LEFT and RIGHT are the picture's sides. Each side's legs are numbered FROM THE HEAD, 1 to 4: RIGHT 1 is the RIGHT leg beside the head, RIGHT 4 the one at the back end. Legs 1, 3 of one side move with 2, 4 of the OTHER. Columns 2, 3, 4: reach (that set high in the air), set down (it lands far in front), carry (it bears the body, the other set just off the ground). Columns 5, 6, 7: the same with the other set. A column is one moment in rows 1 to 3.",
    feet: "FEET: the lowest tip of every frame in a row is on one level line; in rows 1 to 3 four tips or all eight are on the ground, never fewer. A farther tip stands a little higher: distance, not a lifted leg.",
    widest: "the legs just set down, seen from the side",
    rows: {
      front: {
        title:
          "ROW 1, seen straight from the front, crawling toward the viewer, in ALL SEVEN columns: the head and eyes are seen in columns 5 to 7 as in 1 to 4, the abdomen behind them; no frame is seen from behind. Legs 1 are nearest, beside the head, lowest and largest; 2 and 3 farther out and higher up; 4 farthest, smallest, half hidden, their knees beside the top of the abdomen. Forward is lower and larger, back higher and smaller.",
        columns: [
          "standing, all eight tips on the ground, the two sides mirror images, knees arched.",
          "reach: RIGHT 1, 3 and LEFT 2, 4 are high in the air, reaching toward the viewer, knees at their highest; LEFT 1, 3 and RIGHT 2, 4 stand. Beside the head the RIGHT tip is up, the LEFT on the line.",
          "set down: all eight tips on the ground, RIGHT 1, 3 and LEFT 2, 4 far in front, LEFT 1, 3 and RIGHT 2, 4 left behind. Beside the head the RIGHT tip is on the line, the LEFT higher up. The body at its lowest.",
          "carry: RIGHT 1, 3 and LEFT 2, 4 bear the body, at its highest; LEFT 1, 3 and RIGHT 2, 4 hang just off the ground, folded and drawn in. Beside the head the RIGHT leg stands, the LEFT hangs.",
          "reach, still facing the viewer: LEFT 1, 3 and RIGHT 2, 4 are high in the air, reaching toward the viewer, knees at their highest; RIGHT 1, 3 and LEFT 2, 4 stand. Beside the head the LEFT tip is up, the RIGHT on the line.",
          "set down, still facing the viewer: all eight tips on the ground, LEFT 1, 3 and RIGHT 2, 4 far in front, RIGHT 1, 3 and LEFT 2, 4 left behind. Beside the head the LEFT tip is on the line, the RIGHT higher up. The body at its lowest.",
          "carry, still facing the viewer: LEFT 1, 3 and RIGHT 2, 4 bear the body, at its highest; RIGHT 1, 3 and LEFT 2, 4 hang just off the ground, folded and drawn in. Beside the head the LEFT leg stands, the RIGHT hangs.",
        ],
      },
      back: {
        title:
          "ROW 2, seen straight from behind, crawling away: the abdomen hides the head, no eye in any column. Still numbered from the head, so legs 4 are nearest, just below the abdomen, lowest and largest; 3 and 2 farther out and higher up; 1 farthest, smallest, half hidden, their knees beside the top of the abdomen. Forward is higher and smaller, back lower and larger.",
        columns: [
          "standing, all eight tips on the ground, the two sides mirror images, knees arched.",
          "reach: LEFT 1, 3 and RIGHT 2, 4 are high in the air, reaching away, knees at their highest; RIGHT 1, 3 and LEFT 2, 4 stand. Below the abdomen the RIGHT tip is up, the LEFT on the line.",
          "set down: all eight tips on the ground, LEFT 1, 3 and RIGHT 2, 4 far in front, RIGHT 1, 3 and LEFT 2, 4 left behind. Below the abdomen the LEFT tip is on the line, the RIGHT higher up. The body at its lowest.",
          "carry: LEFT 1, 3 and RIGHT 2, 4 bear the body, at its highest; RIGHT 1, 3 and LEFT 2, 4 hang just off the ground, folded and drawn in. Below the abdomen the RIGHT leg stands, the LEFT hangs.",
          "reach: RIGHT 1, 3 and LEFT 2, 4 are high in the air, reaching away, knees at their highest; LEFT 1, 3 and RIGHT 2, 4 stand. Below the abdomen the LEFT tip is up, the RIGHT on the line.",
          "set down: all eight tips on the ground, RIGHT 1, 3 and LEFT 2, 4 far in front, LEFT 1, 3 and RIGHT 2, 4 left behind. Below the abdomen the RIGHT tip is on the line, the LEFT higher up. The body at its lowest.",
          "carry: RIGHT 1, 3 and LEFT 2, 4 bear the body, at its highest; LEFT 1, 3 and RIGHT 2, 4 hang just off the ground, folded and drawn in. Below the abdomen the LEFT leg stands, the RIGHT hangs.",
        ],
      },
      side: {
        title:
          "ROW 3, side view facing LEFT, the abdomen at the RIGHT end. The NEAR legs are drawn over the body, from LEFT to RIGHT: 1 just behind the head, never across the face, 2 and 3 under the body, 4 out past the abdomen. The FAR legs are a shade darker, half hidden: 1 and 2 ahead of the head, 3 a knee above the head and a tip under the body, 4 at the end of the abdomen.",
        columns: [
          "standing, all eight tips on the ground, the NEAR tips evenly spaced, knees arched.",
          "reach: NEAR 1, 3 and FAR 2, 4 are in the air, reaching to the LEFT, knees at their highest; NEAR 2, 4 and FAR 1, 3 stand.",
          "set down: all eight tips on the ground, NEAR 1, 3 and FAR 2, 4 far to the LEFT, NEAR 2, 4 and FAR 1, 3 left behind to the RIGHT. So NEAR 2 and 3 stand close together, a wide gap on either side of them. The body at its lowest.",
          "carry: NEAR 1, 3 and FAR 2, 4 bear the body, at its highest; NEAR 2, 4 and FAR 1, 3 hang just off the ground behind, folded.",
          "reach: NEAR 2, 4 and FAR 1, 3 are in the air, reaching to the LEFT, knees at their highest; NEAR 1, 3 and FAR 2, 4 stand.",
          "set down: all eight tips on the ground, NEAR 2, 4 and FAR 1, 3 far to the LEFT, NEAR 1, 3 and FAR 2, 4 left behind to the RIGHT. So NEAR 1 stands close to 2 and 3 close to 4, one wide gap between the pairs. The body at its lowest.",
          "carry: NEAR 2, 4 and FAR 1, 3 bear the body, at its highest; NEAR 1, 3 and FAR 2, 4 hang just off the ground behind, folded.",
        ],
      },
    },
    rest: {
      breath:
        "the body about 2 art pixels lower between the knees, which give outward, the eight tips on the same spots",
      blink: "nothing changed but the eyes, all shut to short dark lines",
      notice:
        "stopped dead: FAR 1 caught in the air ahead of the head, half folded, the other seven tips on the ground, the eyes wider",
      alert:
        "reared up on legs 2, 3 and 4, the head and chest raised, both legs 1 thrown up over the head, apart, their tips the highest points and pointing LEFT, the eyes wide, the fangs apart",
      alert2:
        "about to rush: the body low and thrust to the LEFT, the head near the ground, FAR 1 set down far ahead, NEAR 1 under the chin, legs 3 and 4 drawn up close together behind, knees high, the eyes wide",
    },
    motion:
      "MOTION: it crawls in place, the body level, neither a hop nor a scuttle. The legs change plainly in every frame. The head and abdomen sink together about 2 art pixels in columns 3 and 6, rise in 4 and 7, and keep one size, shape and turn along a row. A lifted leg bends more at the knee; no leg grows shorter, thinner or loose from the body, or changes places.",
    check:
      "CHECK before finishing: eight legs in every frame, four a side, all joined to the body; eyes in every column of row 1, none in row 2; in rows 1 to 3 all eight tips down in columns 1, 3 and 6 alone, one set lifted in 2 and 7, the other in 4 and 5, never neighbours; row 3: NEAR 2 and 3 meet in column 3, part in 6.",
    checkKo:
      "(1) 칸마다 다리가 한쪽에 넷씩 여덟이고 모두 몸에 이어졌는지(몸 뒤로 간 다리는 무릎과 발끝으로 셉니다), (2) 1행 일곱 칸에 모두 눈이 보이고 5~7열이 뒷모습으로 돌아가지 않았는지, (3) 1행은 머리 양옆의 첫째 다리, 2행은 배 아래의 넷째 다리가 번갈아 드는지(1행 2열은 오른쪽, 5열은 왼쪽이 들리고, 2행도 2열은 오른쪽, 5열은 왼쪽입니다), (4) 3행에서 가까운 쪽 둘째·셋째 발끝이 3열은 모이고 6열은 벌어지는지, (5) 1~3행에서 여덟 발끝이 다 땅에 있는 칸이 1·3·6열뿐이고 뜬 다리가 네 개를 넘지 않는지, (6) 같은 쪽에서 이웃한 두 다리가 함께 들리지 않는지, (7) 2열과 7열이 서 있는 그림이 아닌지, (8) 다리 굵기와 길이가 칸마다 같은지, (9) 다리 번호가 숫자로 그려지지 않았는지 봅니다.",
  };
})();
