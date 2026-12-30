// Load order: after common.js, before foe.js, whose motionSheet puts these
// together and says what each field is. The cards for the drawings between a
// foe's battle poses, by its id, a variant's its own. The foes on two legs
// with a club.
// Written with refs/motion-<id>.png open (scripts/prompt_guides/motion.py),
// and they name what is seen there: change the two together.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    goblin: {
      who: "small green goblin: the big head with its short tuft and two long pointed ears, red eyes under angry brows, one small white fang, the ragged brown tunic with its torn collar, the leather belt with its square gold buckle, a wristband, bare feet, the knotty brown wooden club",
      exact:
        "Two arms, two hands, two legs, one club. The club is held in one hand, the one at the LEFT, in every frame; the other hand is an empty fist, at the RIGHT.",
      also: "",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE, up on its toes. Columns 1 and 4 are at rest, column 4 a little lower.",
          "leaning forward to the LEFT over the bent front knee, the heel of the rear foot lifted off the ground, on its toes; the club upright just in front of the face, both eyes still seen; the empty fist held out behind at the RIGHT, the ears pricked up, the mouth shut.",
          "the same stance as column 2, one bounce lower: both knees bent deeper, the rear heel still off the ground, the club's thick head tipped a little to the LEFT.",
        ],
        [
          "idle draw push lunge",
          "THE CLUB GOES UP AND IT SETS OFF. Column 1 is at rest. Column 4 runs in, the club over the head.",
          "leaning back a little to the RIGHT, the toes of the front foot lifted, its heel down; the hand with the club raised beside the face at the LEFT, the elbow bent, the arm as thick as in column 4, the club straight UP; the empty arm swinging back, the mouth shut.",
          "shoving off: the rear leg stretched out to the RIGHT, its heel off the ground, the front foot just off the ground, reaching out low to the LEFT; the hand with the club beside the brow, the club tipped back over the top of the head to the RIGHT; the mouth shut, the ears starting to stream back.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes squeezed shut. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut as in column 1: the head and the body bent back to the RIGHT, the front foot off the ground with its toes up, the rear foot flat, the club swung out low to the LEFT, the empty fist before the chest.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, both red eyes open, the mouth shut. The club is coming back up, lower than in column 4; the empty arm hangs at the side.",
        ],
      ],
      most: "No new frame is taller than column 4 of row 2.",
    },
    // its `charge` is asked for again: the game's has a third hand
    cursedGoblin: {
      who: "small violet goblin: the big head with a tuft of violet hair and two long pointed ears, glowing golden eyes under angry brows, one small white fang, the ragged dark purple-grey tunic with its hood lying on the shoulders, the olive leather belt with its square silver buckle, wristbands, bare feet, the chipped ashen-grey stone club",
      exact:
        "Exactly two arms, two hands, two legs, one club. ONE hand holds the club, the one at the LEFT, in every frame, never two; the other hand, at the RIGHT, is an empty fist.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with green background showing under the heel. The club upright just in front of the face, both eyes still seen; the empty fist drawn back at the RIGHT, behind the hip, the elbow bent; the ears pricked up, the mouth shut.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with green under it, the thick head of the club tipped a little to the LEFT.",
        ],
        [
          "idle draw charge lunge",
          "THE CLUB GOES UP AND ALL THE WAY BACK, THEN IT RUNS. Column 1 is at rest. Column 4 is already running, both legs flung wide, the mouth open, the club over the head.",
          "still standing: leaning back a little to the RIGHT, the rear foot flat, the front foot on its heel with the toes lifted; the hand with the club raised beside the cheek at the LEFT, the elbow bent, that arm as thick as in column 4, the club straight UP; the empty fist at the RIGHT starting to swing back; the mouth shut.",
          "the club drawn back as far as it goes, held there for a moment, NOT a copy of column 4: it is STANDING, not running. Both feet are flat on the ground, wide apart, both knees bent, the weight on the rear foot, the body upright and leaning a little back to the RIGHT. The arm at the LEFT is raised, its hand above the brow, the club laid back over the top of the head, further to the RIGHT and lower than in column 4. ONE fist is on the club; the other fist is empty, down beside the hip at the RIGHT; two hands in all, never a second fist on the handle. Both golden eyes seen under the arm, the mouth shut.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes squeezed shut, the mouth open. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut and the mouth open as in column 1: the head and the body bent back to the RIGHT, the front foot off the ground with its toes up, the rear foot flat, the club swung out low to the LEFT, the empty arm flung away from the body to the RIGHT.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, both golden eyes open, the mouth shut. The club is coming back up, lower than in column 4; the empty arm hangs at the side, a little away from it.",
        ],
      ],
      most: "No new frame, its club included, is taller than column 4 of row 2. Column 3 of row 2 is a little lower than it.",
    },
    orc: {
      who: "burly green orc: the black topknot tied with a brown band on a shaved crown, pointed ears, red eyes under angry brows, two white tusks standing up from the lower jaw, thick arms, the brown leather strap of pale teeth across the chest, the leather belt with its small gold buckle, the skirt of ragged brown leather strips, bare feet, the brown wooden club with its short pale studs",
      exact:
        "Two arms, two hands, two legs, one club. The club is always held by the hand at the LEFT; the other hand, at the RIGHT, is empty.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with blue background showing under the heel. The club upright just in front of the face, both eyes still seen; the empty fist drawn back at the RIGHT, behind the hip, the elbow bent; the mouth shut.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with blue under it, the thick head of the club tipped a little to the LEFT.",
        ],
        [
          "idle draw push lunge",
          "THE CLUB GOES UP AND IT SETS OFF. Column 1 is at rest. Column 4 is already running, both legs flung wide, the teeth bared, the club over the head.",
          "still standing: leaning back a little to the RIGHT, the rear foot flat, the front foot on its heel with the toes lifted; the hand with the club raised beside the cheek at the LEFT, the elbow bent, the club straight UP; the empty hand coming up across the chest towards the handle; the mouth shut.",
          "the first push, NOT a copy of column 4. The rear foot is still ON the ground, on its toes far out to the RIGHT, that leg one straight slanting line; the front knee is lifted and bent, its foot only just off the ground, below the belt. The body leans to the LEFT, the hand with the club beside the brow, the club laid further back over the head to the RIGHT than in column 4; the empty fist just swinging down past the belt; the mouth still shut, the topknot only starting to stream back.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes squeezed shut. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut and the teeth clenched as in column 1: the head and the body bent back to the RIGHT, the front foot off the ground with its toes up, the rear foot flat, the club swung out low to the LEFT, the empty arm flung away from the body to the RIGHT.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, both red eyes open, the mouth shut. The club is coming back up, lower than in column 4; the empty arm hangs at the side, a little away from it.",
        ],
      ],
      most: "No new frame, its club included, is taller than column 4 of row 2.",
    },
    troll: {
      who: "hunched olive-green giant with darker mossy patches: the small gold crown on the bald head, red eyes under heavy brows, two white tusks standing up from the lower jaw, pointed ears, huge shoulders, long thick arms, the ragged brown loincloth, bare feet, the ribbed brown wooden club",
      exact:
        "One crown and one club, its thick end away from the hands; two arms, two hands, two legs. The hand at the LEFT holds the club in every frame; the other hand, at the RIGHT, is an empty fist, except in columns 3 and 4 of row 2, where both hands hold the club.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with blue background showing under the heel. The club lifted off the knee and held up before the chest, its thick head beside the tusks, that forearm as thick as the other one; the other long arm drawn back at the RIGHT, the fist behind the hip; the mouth shut.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with blue under it, the thick head of the club tipped a little to the LEFT.",
        ],
        [
          "idle draw push lunge",
          "THE CLUB GOES UP AND IT SETS OFF. Column 1 is at rest. Column 4 is in a long stride, the front leg stretched out to the LEFT, the club over the crown in both hands.",
          "still standing, both feet flat, the back straightening: the hand at the LEFT has lifted the club to the height of the chest, the elbow bent, the whole arm seen and as thick as in column 1, the club straight UP beside the tusks, its top no higher than the crown; the empty fist at the RIGHT coming up in front of the hip.",
          "the first push, NOT a copy of column 4. The rear foot is flat and far out to the RIGHT, that leg straight, pushing; the front knee is lifted and bent, its foot only just off the ground, still under the loincloth, not yet stretched out to the LEFT. The body only starts to lean to the LEFT; both hands are on the handle beside the brow at the LEFT, both arms whole, the club laid back over the crown to the RIGHT, the eyes seen over the upper arm.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the chin thrown up, the eyes squeezed shut. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut as in column 1: the head and the chest bent back to the RIGHT in one curve, the neck and both shoulders joined to the body, the crown tipped to the RIGHT but still on the head, the front foot off the ground with its toes up, the rear foot flat, the club swung out low to the LEFT, the empty arm flung away from the body to the RIGHT.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, the head level again, both red eyes open, the crown straight. The back is not yet as bent as in column 4; the club hangs lower than in column 4, the empty arm a little away from the side.",
        ],
      ],
      most: "No new frame, its club included, is taller than column 4 of row 2.",
    },
  });
})();
