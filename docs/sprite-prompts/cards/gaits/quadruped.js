// Load order: after common.js, before foe.js. How a body on four legs goes
// about a map: the rows of its map sheet, a stand and one walk cycle of six
// each. Shared by every four-legged foe, so no kind, colour or part that only
// one of them has is named: a foe's own `seen` says those, and on which side
// the tail is in each row.
//
// The gait is a trot's: a foreleg goes with the hind leg of the other side.
// So a column's leading leg is not on one side of the picture in every row, as
// a two-legged walk's is: in column 2 its own left foreleg leads (RIGHT from
// the front, NEAR from the side) with its own right hind leg, and from behind,
// where the hind legs are what is seen, that one is on the RIGHT too.
//
// The two pairs are told in each view by what tells them apart at a glance:
// from the front by the forelegs, from behind by the hind legs, and from the
// side by the feet under the belly, the FAR two close together in column 2 and
// the NEAR two in column 5. Row 1 says that it is seen from the front to its
// end, and columns 5 to 7 name every leg again (cards/walk.js: what the first
// walk sheets drew when they did not).
//
// Row 2 says where the forelegs are not: the first WOLF sheet of these words
// came with a wolf upright on two legs in all seven, its forelegs held out as
// arms. The guide had the forefeet outside the hind ones then, and the WOLF's
// design a foreleg out beside its rump (sprite-prompt-refs.py no_foreleg). Where
// the forefeet show is each foe's own (`seen.back`): between the hind feet, and
// outside them only where the elbows stand out (the SALAMANDER).
//
// Row 3 says where the NEAR foreleg is in the second half: in that same sheet
// it stood under the shoulder in all seven, and its cells said only that "the
// other two swing past".
//
// All of it is held to 6,500 characters, a longer card being followed less
// closely: what a row's title or the cycle has said is not said in a cell.
//
// The guides (refs/gait-<id>.png, scripts/prompt_guides/quadruped.py) are
// these same twenty-eight poses, so change them together.
(() => {
  const P = window.SPRITE_PACK;
  P.GAITS ??= {};
  P.GAITS.quadruped = {
    verb: "walking on four legs",
    cycle:
      "THE WALK: column 1 is a picture of its own, standing. Columns 2 to 7 are one walk cycle caught in mid-walk, 7 leading back into 2; none stands square on four straight legs. The legs move in DIAGONAL PAIRS, a foreleg with the hind leg of the OTHER side. Columns 2, 3, 4: step (one pair reaches forward, the other is stretched back), weight (the first takes the body, the other just leaves the ground), passing (the first stands straight, the other swings past it, folded). Columns 5, 6, 7: the same with the other pair. A column is one moment in rows 1 to 3. LEFT and RIGHT are the picture's sides.",
    feet: "FEET: the lowest foot of every frame in a row is on one level line; in rows 1 to 3 two feet or all four are down, never fewer. In rows 1 and 2 the farther feet stand a little higher: distance, not a lifted foot.",
    widest: "the side view, its tail out behind",
    rows: {
      front: {
        title:
          "ROW 1, straight from the front, walking toward the viewer, face and both eyes in ALL SEVEN columns, none from behind. The FORELEGS are nearest: in front is lower and larger, behind higher, smaller, darker. HIND feet show small and dark outside them.",
        columns: [
          "standing square: both forelegs straight down, the forefeet side by side on the line; a hind foot flat behind, outside each.",
          "step: the RIGHT foreleg reaches toward the viewer, foot low and large, toes up; the LEFT slants back under the chest on its toes. LEFT hind foot forward, RIGHT far back on its toes.",
          "weight: the RIGHT foreleg bent in front, foot flat, the chest on it; the LEFT forefoot just off the ground behind. LEFT hind foot flat, RIGHT just lifted. Body lowest.",
          "passing: the RIGHT foreleg straight under the chest; the LEFT folded before it, foot a third of the way up. LEFT hind foot down, RIGHT lifted. Body highest.",
          "step, facing the viewer: the LEFT foreleg reaches toward the viewer, foot low and large, toes up; the RIGHT slants back under the chest on its toes. RIGHT hind foot forward, LEFT far back on its toes.",
          "weight, facing the viewer: the LEFT foreleg bent in front, foot flat, the chest on it; the RIGHT forefoot just off the ground behind. RIGHT hind foot flat, LEFT just lifted. Body lowest.",
          "passing, facing the viewer: the LEFT foreleg straight under the chest; the RIGHT folded before it, foot a third of the way up. RIGHT hind foot down, LEFT lifted. Body highest.",
        ],
      },
      back: {
        title:
          "ROW 2, straight from behind, walking away on all fours, no face in ALL SEVEN columns. The HIND LEGS are nearest: in front is higher, smaller, darker, behind lower and larger. The body hides the forelegs: little but the FOREFEET shows, small and dark. WRONG: a foreleg held out beside the body like an arm, or an animal upright on two legs.",
        columns: [
          "standing square: both hind legs straight down, the hind feet side by side; a forefoot flat beyond each.",
          "step: the RIGHT hind leg reaches away, foot flat, higher up; the LEFT is stretched back on its toes, sole showing. LEFT forefoot far ahead, RIGHT left behind.",
          "weight: the RIGHT hind leg bent under the rump, foot flat; the LEFT hind foot just off the ground, sole showing. LEFT forefoot flat, RIGHT just lifted. Body lowest.",
          "passing: the RIGHT hind leg straight under the hip; the LEFT folded under the rump, foot a third of the way up, sole showing. LEFT forefoot down, RIGHT lifted, hardly seen. Body highest.",
          "step: the LEFT hind leg reaches away, foot flat, higher up; the RIGHT is stretched back on its toes, sole showing. RIGHT forefoot far ahead, LEFT left behind.",
          "weight: the LEFT hind leg bent under the rump, foot flat; the RIGHT hind foot just off the ground, sole showing. RIGHT forefoot flat, LEFT just lifted. Body lowest.",
          "passing: the LEFT hind leg straight under the hip; the RIGHT folded under the rump, foot a third of the way up, sole showing. RIGHT forefoot down, LEFT lifted, hardly seen. Body highest.",
        ],
      },
      side: {
        title:
          "ROW 3, side view, facing and walking LEFT in ALL SEVEN columns. The NEAR legs are drawn over the body, whole; the FAR ones behind it, a shade darker, partly hidden. WRONG: the NEAR foreleg under the shoulder in every column. It reaches ahead in 2, slants back in 5 and is in the air in 6 and 7.",
        columns: [
          "standing square, all four feet flat, the NEAR ones under the shoulder and the hip, each FAR one showing a little to the LEFT of it.",
          "step: the NEAR foreleg reaches far to the LEFT, toes up, the NEAR hind leg far back on its toes; under the belly the FAR hind foot stands close behind the FAR forefoot, that one on its toes.",
          "weight: the NEAR foreleg and FAR hind leg bent, feet flat, bearing the body; the FAR forefoot and NEAR hind foot just off the ground behind them, heels up. Body lowest.",
          "passing: the NEAR foreleg and FAR hind leg stand straight; the NEAR hind leg swings forward over the FAR one, the FAR foreleg past behind the NEAR one, both folded, feet a third of the way up. Body highest.",
          "step: the FAR foreleg reaches far to the LEFT, toes up, the FAR hind leg far back on its toes; under the belly the NEAR foreleg slants back on its toes, the NEAR hind foot flat close behind it.",
          "weight: the FAR foreleg and NEAR hind leg bent, feet flat, bearing the body; the NEAR forefoot in the air under the belly, the FAR hind foot at the back, both just off the ground, heels up. Body lowest.",
          "passing: the FAR foreleg and NEAR hind leg stand straight; the NEAR foreleg swings forward over the FAR one, folded, its paw in the air a third of the way up; the FAR hind leg past behind the NEAR one, folded. Body highest.",
        ],
      },
    },
    rest: {
      breath:
        "the chest and the head about 2 art pixels lower, the legs giving a little, the feet on the same spots",
      blink: "nothing changed but the eye, shut to a short dark line",
      notice:
        "stopped dead, the head just up, the eye wider, the NEAR forefoot caught in the air, its leg half folded, the other three feet flat",
      alert:
        "its tallest: the head high above the shoulders, the eye wide, the chest out, the forelegs straight and a little apart, all four feet flat, the tail up",
      alert2:
        "about to spring: sunk low on four bent legs, the shoulders below the rump, the head down and out to the LEFT, the hind feet set back on their toes, the tail low and still",
    },
    motion:
      "MOTION: an even walk on the spot, not travelling along the row, the back level, neither a gallop nor a hop. Only the four legs change, and plainly in every frame. The head and the body sink about 2 art pixels in columns 3 and 6 and rise in 4 and 7, chest and rump together, never tilted. Head, body and tail keep one size, shape and turn along a row; only the tail's tip sways.",
    check:
      "CHECK before finishing: the face in all seven columns of row 1; none in row 2, and no arms. In rows 1 and 2 the nearest pair stands on its RIGHT leg in columns 2 to 4, on its LEFT in 5 to 7. In row 3 the FAR feet meet under the belly in column 2, the NEAR in 5, and the NEAR forepaw is in the air in 6 and 7.",
    checkKo:
      "(1) 1행 일곱 칸에 모두 얼굴이 보이고 5~7열이 뒷모습으로 돌아가지 않았는지, (2) 1행은 앞다리, 2행은 뒷다리가 2~4열에서 오른쪽, 5~7열에서 왼쪽으로 몸을 받치는지, (3) 3행에서 배 밑에 모이는 두 발이 2열은 먼 쪽(어두움), 5열은 가까운 쪽이고 6·7열에서 가까운 앞발이 떠 있는지(가까운 앞다리가 일곱 칸 내내 어깨 밑에 서 있으면 다리가 번갈아 나오지 않은 것입니다. 늑대의 첫 시트가 그랬습니다), (4) 다리가 늘 넷인지(셋이나 다섯이 아닌지. 2행은 앞발만 작게 보이고, 두 발로 서서 앞다리를 팔처럼 벌린 칸이 없어야 합니다), (5) 2열과 7열이 서 있는 그림이 아닌지, (6) 네 발이 다 뜬 칸이 없는지, (7) 2행과 3행의 꼬리가 모두 오른쪽이고 뒷다리를 가리지 않는지, (8) 등 높이가 3·6열에서만 조금 내려가고 몸이 앞뒤로 기울지 않는지 봅니다.",
  };
})();
