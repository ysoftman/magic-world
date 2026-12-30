// Load order: after common.js, before foe.js, whose motionSheet puts these
// together and says what each field is. The cards for the drawings between a
// foe's battle poses, by its id, a variant's its own. The foes on wings.
// Written with refs/motion-<id>.png open (scripts/prompt_guides/motion.py),
// and they name what is seen there: change the two together.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    bat: {
      who: "small round bat: the shaggy purple body with the big head sunk in it, two tall pointed ears, pink inside, two yellow eyes under angry brows (a large one, and a narrow one at the LEFT edge of the face), a tiny pink nose, two white fangs, bat wings with purple arms and fingers and dark magenta skin between them, a small hook at the bend of each wing",
      exact:
        "Count them in every frame: two wings, two ears, two small dark feet, no arms, no tail. The wings are drawn solid and sharp, never blurred or doubled, and every wing is joined to the body.",
      view: "the character faces LEFT, seen from the side and slightly turned, in every frame; one wing is at the LEFT of the body and one at the RIGHT",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 hover at rest, both wings arched, the tips at the height of the mouth.",
          "leaning in: the head pushed forward to the LEFT and a little down, the rump raised behind it at the RIGHT, the feet tucked up under it. The wings are at the BOTTOM of their beat: both swept DOWN, the tips pointing down at the height of the feet.",
          "the same leaning body, head and feet as column 2, but the wings at the TOP of their beat: both raised, the bends above the head, the tips pointing UP and out, as high as the tips of the ears.",
        ],
        [
          "idle draw push lunge",
          "DRAWING BACK, THEN DARTING OFF. Column 1 is at rest. Column 4 darts to the LEFT, the mouth open, the body stretched out, the wings thrown up behind it.",
          "rearing back: the body upright and tipped back a little to the RIGHT, the chin lifted, the feet swung forward to the LEFT, the mouth as in column 1. The wings are on their way up: half raised, the bends as high as the ears, the tips at the height of the eyes.",
          "the beat that sends it off: the body tipped forward to the LEFT, half way to the flat body of column 4, the head low and in front, the mouth just opening, the feet kicked back to the RIGHT; both wings driven hard DOWN, narrow and close to the body, the tips pointing straight down, a little lower than the feet.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the eyes squeezed shut. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut, the same black lines as in column 1: the body tipped back to the RIGHT, the chin up, the shaggy belly showing, both feet kicked out to the LEFT, the ears blown flat to the RIGHT; both wings thrown UP, the tips pointing up.",
          "catching itself. It does NOT have the face of column 1: it has the face of column 4, both yellow eyes open. The body is almost level again, the feet hanging straight down, the ears upright; both wings pressed DOWN and spread, the tips lower than in column 4, at the height of the belly.",
        ],
      ],
      most: "No new frame is wider than column 1 of row 1: a wing that goes up or down is bent, not stretched out sideways. None reaches out of its cell.",
      outside: "the figures, between the wings and the body too",
    },
    wasp: {
      who: "chubby wasp: the big yellow head with a white spike on the back of it, the large dark navy eye with its white glint and the sliver of the other eye at the LEFT edge of the face, the small yellow beak, the yellow collar, the round abdomen striped yellow and dark brown, the white sting, the pale blue wings with darker blue veins",
      exact:
        "Count them in every frame: two antennae; one sting; one large pale wing with one small pale wing under it, and behind them at most one darker far wing; at most five thin brown jointed legs. The wings are drawn solid and sharp, with outline and veins, never blurred or doubled, and every wing is joined to the body.",
      also: "It hovers: the wings make the big moves, the body small ones, and the eye stays at the height it has in the frames on either side.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 hover at rest, the wings raised at a slant to the upper RIGHT, the sting down to the RIGHT.",
          "leaning in: the head pushed forward to the LEFT, the abdomen lifted out behind it to the RIGHT, the sting pointing RIGHT and a little down, the legs drawn up with bent knees. The wings are at the BOTTOM of their beat: the large wing slants DOWN to the RIGHT across the abdomen, its tip lower than the eye.",
          "the same leaning body, head and legs as column 2, but the wings at the TOP of their beat: the large wing almost upright, steeper than in column 1, its tip just above the antennae, the small wing slanting up to the RIGHT, the darker far wing showing at the LEFT of the large one.",
        ],
        [
          "attack recover settle idle",
          "COMING BACK FROM THE STING. Column 1 strikes, the mouth open, the abdomen straight out to the RIGHT. Column 4 is at rest again.",
          "pulling back: the face of column 4 again, the small yellow beak shut, no fangs; the abdomen sinking, half way between columns 1 and 4, the sting pointing to the lower RIGHT; the legs trailing to the LEFT; the wings level, stretched out to the RIGHT, the tip of the large one at the height of the eye.",
          "braking: the body more upright than in column 4, the abdomen swung in under it so that the sting points STRAIGHT DOWN; the legs hanging down; the wings on their way up, at a low slant to the upper RIGHT, lower than in column 4.",
        ],
        [
          "hurt flung reel idle",
          "STRUCK, THEN SWAYING BACK. Column 1 is struck, the eyes squeezed shut, the mouth a frown. Column 4 is at rest. Columns 2 and 3 have the head and the face of column 1, the eyes still squeezed shut, the white spike on the back of the head.",
          "thrown back the furthest: the body tipped back to the RIGHT, the face lifted, the abdomen swung forward under it, the sting pointing down to the LEFT, all the legs flung out to the LEFT, the antennae whipped back to the RIGHT, the wings limp, hanging level to the RIGHT.",
          "swung over the other way: the body tipped forward, the head lower at the LEFT, the abdomen up behind it, the sting pointing RIGHT and a little down, the legs dangling straight down, the antennae flopped forward to the LEFT, the wings at a low slant to the upper RIGHT, lower than in column 1.",
        ],
      ],
      most: "No new frame is wider than column 1 of row 2, and none reaches out of its cell.",
      outside: "the figures, between the legs and the wings too",
    },
    silverWasp: {
      who: "steel wasp: the big silver blue head, the large black almond eye with its white glint and the black rim of the other eye at the LEFT edge of the face, the small pointed silver beak, the round silver shoulders, the big round abdomen banded in dark grey and silver, the white sting, the sky blue wings with fine white veins",
      exact:
        "Count them in every frame: two dark curved antennae, never a third; one sting; two wings, an upper and a lower one, both at the RIGHT of the head, never one at its LEFT; at most four thin dark jointed legs. The wings are drawn solid and sharp, with their outline and pattern, never blurred or doubled, and every wing is joined to the body.",
      also: "It hovers: the wings make the big moves, the body small ones, and the eye stays at the height it has in the frames on either side.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 hover at rest, the wings raised at a slant to the upper RIGHT, the abdomen hanging, the sting down.",
          "leaning in: the head pushed forward to the LEFT, the abdomen lifted out behind it to the RIGHT, the sting pointing to the lower RIGHT, the legs drawn up with bent knees. The wings are at the BOTTOM of their beat: both slant DOWN to the RIGHT across the abdomen, the tips lower than the eye.",
          "the same leaning body, head and legs as column 2, but the wings at the TOP of their beat: the upper wing almost upright, steeper than in column 1, its tip a little above the antennae, the lower one close beside it at its RIGHT.",
        ],
        [
          "attack recover settle idle",
          "COMING BACK FROM THE STING. Column 1 strikes, the abdomen straight out to the RIGHT. Column 4 is at rest again.",
          "pulling back: the face of column 4, the small pointed beak shut in one point; the abdomen sinking, half way between columns 1 and 4, the sting pointing to the lower RIGHT; the legs trailing to the LEFT; the wings nearly level, stretched out to the RIGHT, the tip of the upper one at the height of the antennae.",
          "braking: the same face, the body more upright than in column 4, the abdomen swung in under it, the sting pointing down and a little to the LEFT, the legs hanging down; the wings on their way up, at a low slant to the upper RIGHT, lower than in column 4.",
        ],
        [
          "hurt flung reel idle",
          "STRUCK, THEN SWAYING BACK. Column 1 is struck, the eye squeezed shut to a black line, the teeth showing. Column 4 is at rest. Columns 2 and 3 have the head and the face of column 1, seen from the same side, the eye still squeezed shut.",
          "thrown back the furthest: the body tipped back to the RIGHT, the face lifted, the abdomen curled forward under it, the sting pointing LEFT, all the legs flung out to the LEFT, the antennae whipped back to the RIGHT, the wings limp, hanging level to the RIGHT.",
          "swung over the other way: the body tipped forward, the head lower at the LEFT, the abdomen up behind it, the sting pointing to the lower RIGHT, the legs dangling straight down, the antennae flopped forward to the LEFT, the wings at a low slant to the upper RIGHT, lower than in column 1.",
        ],
      ],
      most: "No new frame is wider than column 1 of row 2, and none reaches out of its cell.",
      outside: "the figures, between the legs and the wings too",
    },
    frostMoth: {
      who: "furry moth: the white head with one pointed tuft at the back, two big round red eyes, a small grey violet muzzle, dark feathered antennae with a pale fringe, the thick white fur collar, the violet grey abdomen in rings ending in a blunt point, small stubby arms, pale blue wings with blue veins, deep blue rims and dark blue ring marks",
      exact:
        "Count them in every frame: two antennae, never a third; four wings: at the RIGHT a large upper and a smaller lower one, at the LEFT the same two, partly hidden by the head and by each other; at most three stubby limbs. The wings are drawn solid and sharp, with their outline and pattern, never blurred or doubled, and every wing is joined to the body.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 hover at rest, the upper wings raised at a slant to both sides, the lower wings hanging.",
          "leaning in: the head pushed forward to the LEFT, the abdomen lifted out behind it to the lower RIGHT, the antennae pointing forward to the LEFT. The wings are at the BOTTOM of their beat, as in column 4 of row 2: the upper wings bowed DOWN on both sides, in front of the lower ones, the tips pointing down, lower than the collar.",
          "the same leaning body, head and antennae as column 2, but the wings at the TOP of their beat: the upper wings almost upright, steeper than in column 1, the tips above the antennae and nearer to each other, the lower wings spread level.",
        ],
        [
          "idle draw push lunge",
          "DRAWING BACK, THEN DARTING OFF. Column 1 is at rest. Column 4 darts to the LEFT, the body level behind the head, the wings beaten DOWN on both sides.",
          "rearing back: the head and the collar drawn back to the RIGHT, the chin lifted, the abdomen curled forward under it to the LEFT; all four wings closing upward behind the back, narrower than in column 1, the upper one at the LEFT standing upright behind the head, the upper one at the RIGHT slanting steeply up.",
          "the beat that sends it off: the body tipped forward to the LEFT, half way to the flat body of column 4, the head in front, the abdomen trailing to the lower RIGHT, the tips of the antennae blown back to the RIGHT; the wings half way through their stroke, between column 2 and column 4: the upper wings spread out LEVEL to both sides, the tips at the height of the eyes, the lower ones hidden under them but for their edge.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the eyes squeezed shut. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut, the same black lines as in column 1: the body tipped back to the RIGHT, the face lifted, the abdomen swung forward to the LEFT, both antennae whipped forward to the LEFT; all four wings limp and half folded, drooping, the tips bent down.",
          "catching itself. It does NOT have the face of column 1: it has the face of column 4, both red eyes open. The body is almost as in column 4, the antennae springing upright; the upper wings spread again to hold it up, wider and lower than in column 4, the tips at the height of the eyes.",
        ],
      ],
      most: "No new frame is wider than column 4 of row 2, and none reaches out of its cell.",
      outside: "the figures, between the wings and the body too",
      no: "snow, sparks",
    },
    auroraMoth: {
      who: "furry moth: the lilac head, two yellow eyes under dark brows (a large one, and a narrow one at the LEFT edge of the face), two broad feathery antennae in cream and violet, the thick lavender fur collar, the wings with a deep violet rim, cream spots, and long petals of turquoise, violet, pink and cream inside",
      same: "The same face, colours, shading, pixel size and THICK near-black outline as the frames beside it, never simpler, finer or thinner, the same size of head and bulk of body",
      // the first sheet came with a beast's thighs and feet for its cones
      exact: [
        "In every frame: two antennae; at the RIGHT one large upper wing and one smaller lower wing; of the far wing only one narrow dark violet piece, behind the head or the large wing. Every wing is solid, never blurred or doubled, and joined to the body.",
        "",
        "THE BODY BELOW THE COLLAR must match: a short round dark violet belly with ONE LARGE CONE hanging from it at the RIGHT, fat at the top, ringed across by dark lines, ending in a point; a second cone, half as large, hangs at the LEFT. That is all: it has NO LEGS.",
        "WRONG in any frame: thighs, knees, feet, paws or thin little legs; a smooth cone without its rings; a third cone.",
      ].join("\n"),
      also: "It hovers: the wings make the big moves, the body small ones, the eyes stay as high as in the frames on either side.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 hover at rest, the large wing raised at a slant to the upper RIGHT, the lower wing slanting to the lower RIGHT.",
          "leaning in: the head pushed forward to the LEFT, the large cone lifted out behind it to the RIGHT, the antennae pointing forward to the LEFT. The wings are at the BOTTOM of their beat: the large wing slants DOWN to the RIGHT, its tip below the eyes, over most of the lower wing.",
          "the same leaning body, head and antennae as column 2, but the wings at the TOP of their beat: the large wing almost upright, steeper than in column 1, its tip above the antennae, the lower wing spread level to the RIGHT.",
        ],
        [
          "idle draw push lunge",
          "DRAWING BACK, THEN DARTING OFF. Column 1 is at rest. Column 4 darts to the LEFT, the body level, the cone trailing behind it, both wings swept back to the RIGHT, long but whole.",
          "rearing back: the head and the collar drawn back to the RIGHT, the chin lifted, the large cone swung forward under it to the LEFT; the wings closing upward behind, narrower than in column 1: the large one slanting steeply up, the lower one drawn in close to the body.",
          "the beat that sends it off: the body tipped forward to the LEFT, the head low and in front, the large cone trailing, its point to the lower RIGHT, the small one hidden, the antennae blown back to the RIGHT; the large wing driven hard DOWN, broad and bowed over the body, its tip at the lower RIGHT, as low as the point of the cone, only the edge of the lower wing showing under it.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the large eye squeezed shut to a black line. Column 4 is at rest.",
          "thrown furthest back, the large eye shut to the same black line as in column 1: the body tipped back to the RIGHT, the face lifted, the cones swung forward to the LEFT, both antennae whipped forward to the LEFT; the wings limp and half folded, drooping to the RIGHT, the tip of the large one bent down.",
          "catching itself. It has the face of column 4, NOT of column 1: both yellow eyes open. The body and its two cones are almost as in column 4, the antennae upright; the wings spread to hold it up, the large one lower than in column 4, nearly level to the RIGHT, its tip at the height of the eyes.",
        ],
      ],
      most: "No new frame is wider than column 4 of row 2.",
    },
  });
})();
