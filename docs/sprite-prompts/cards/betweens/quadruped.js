// Load order: after common.js, before foe.js, whose motionSheet puts these
// together and says what each field is. The cards for the drawings between a
// foe's battle poses, by its id, a variant's its own. The foes on four legs
// and more.
// Written with refs/motion-<id>.png open (scripts/prompt_guides/motion.py),
// and they name what is seen there: change the two together.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    wolf: {
      who: "slate-violet wolf: the big head low before heavy shoulders, two pointed ears pink inside, a slanted yellow eye, the pale muzzle with its fangs, the jagged dark mane down to the middle of the back, the pale ruff on the chest, pale paws, the bushy tail with its pale tip",
      exact:
        "One head, two ears, one tail, FOUR legs and never a fifth: two forelegs under the shoulders, two hind legs under the rump. Standing, three feet are seen, as in columns 1 and 4 of row 1, because the FAR hind leg is hidden.",
      view: "the wolf faces LEFT, seen from the side, in every frame",
      also: "The NEAR legs are the light ones on our side; the FAR legs are the darker ones behind them. Standing, from LEFT to RIGHT: the FAR forefoot, the NEAR forefoot, the NEAR hind foot.",
      rows: [
        [
          "idle ready ready2 idle2",
          "STALKING, ABOUT TO SPRING. Columns 1 and 4 are at rest, the head high.",
          "the weight gone forward over the bent forelegs: the head lowered and pushed out to the LEFT, its brow level with the back; both forefeet flat, the NEAR hind foot up on its toes, its heel off the ground, so that the rump is as high as the shoulders; the ears pricked up, the tail still up, the mouth as in column 1.",
          "the same stance as column 2, the feet on the same spots, one bounce lower: the elbows bent deeper, the chest close to the ground, the head lower than the back, the tail sinking out behind to the RIGHT.",
        ],
        [
          "idle draw push lunge",
          "IT DRAWS BACK AND SPRINGS. Column 1 is at rest. Column 4 is in the air, the jaws open.",
          "the weight gone BACK to the RIGHT: the rump sunk low over the folded hind leg, the forelegs stretched out straight and slanting to the LEFT, all three feet flat, the head drawn back over the forelegs, the chin down, the ears half laid back, the tail straight up, the mouth shut. Lower than column 1.",
          "shoving off, all four legs seen: both hind legs stretched out behind to the RIGHT, their toes still ON the ground; the chest thrown up, higher than the rump; both forelegs just off the ground and still FOLDED under the chest, the paws hanging down. It is not column 4 yet: the mouth is SHUT, no foreleg reaches out, the ears are laid back, the tail streams out behind.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the eye squeezed shut, the FAR forefoot lifted. Column 4 is at rest.",
          "thrown back the furthest: sat back to the RIGHT on its haunches, the rump almost on the ground, the hind foot flat, the head thrown up and back over the shoulders, the muzzle pointing up to the LEFT, the eye still squeezed shut and the teeth gritted as in column 1; the FAR forefoot in the air before the chest, the NEAR one just touching the ground, the ears flat, the tail knocked down, low along the ground at the RIGHT.",
          "almost at rest, the three feet flat as in column 4. It does NOT have the face of column 1: it has the face of column 4, the yellow eye open, the teeth as there. The head is a little lower than in column 4 and tipped down, the legs still a little bent, the ears half up, the tail on its way up, out behind to the RIGHT.",
        ],
      ],
      most: "No new frame is taller or wider than column 4 of row 2.",
      no: "sparks, drops",
    },
    salamander: {
      who: "red-orange fire lizard: the blunt head with a pointed frill behind the jaw, a slanted yellow eye, the long pale-edged mouth, the jagged crest of orange and yellow points from the crown to the tail, the smooth yellow-orange throat and belly, short legs with pale claws, the thick tail curling up at the RIGHT",
      exact:
        "One head, one eye seen, one tail, FOUR legs and never a fifth. The crest is part of the body, not fire; no flames, nothing in the mouth.",
      view: "the lizard faces LEFT, seen from the side, in every frame",
      also: "The NEAR legs are the light ones on our side; the FAR legs are the darker ones behind them. At rest three feet are seen, from LEFT to RIGHT: the FAR forefoot, lifted a little off the ground, the NEAR forefoot and the NEAR hind foot, both flat; the FAR hind leg is hidden.",
      rows: [
        [
          "idle ready ready2 idle2",
          "STALKING, ABOUT TO SPRING. Columns 1 and 4 are at rest.",
          "the weight gone forward over the bent NEAR foreleg: the head lowered and pushed out to the LEFT, level with the back; the FAR forefoot still lifted, reaching to the LEFT; the NEAR hind foot up on its toes; the crest on end, the tail raised in its curl, the mouth shut.",
          "the same stance as column 2, the feet on the same spots, one bounce lower: the elbow bent out deeper, the belly almost on the ground, the head lower than the back, the points of the crest and the tail sunk a little.",
        ],
        [
          "charge coil push lunge",
          "REARED UP, THEN SPRINGING. Column 1 is reared up on its hind legs, the front claws drawn up. Column 4 is in the air, the jaws open.",
          "reared BACK a notch further than column 1: the hips sunk low to the RIGHT over the bent hind legs, both hind feet flat, the FAR one at the LEFT of the NEAR one; the root of the tail pressed on the ground; the body nearly upright, the belly turned to the LEFT; both front claws pulled in tight against the chest; the head drawn back over the shoulders, the chin tucked, the mouth shut. No taller than column 1.",
          "shoving off: the body tipped forward, half way between column 2 and level, the chest higher than the rump; both hind feet still ON the ground, on their toes, the NEAR hind leg stretched out to the RIGHT; the FAR forearm swinging out to the LEFT, only half way, the NEAR forearm still bent under the chest. It is not column 4 yet: the mouth is SHUT, the hind feet touch the ground, the crest still stands.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the eye squeezed shut, the front claws drawn in. Column 4 is at rest.",
          "thrown back the furthest: tipped back to the RIGHT over both flat hind feet, the rump low, the head thrown up and back, the snout pointing up to the LEFT, the eye still squeezed shut and the teeth gritted as in column 1; both forefeet in the air, the FAR one flung out to the LEFT, the NEAR one before the belly; the tail knocked down, its curl opened out low at the RIGHT.",
          "almost at rest: the NEAR forefoot and the NEAR hind foot flat, the FAR forefoot a little off the ground, as in column 4. It does NOT have the face of column 1: it has the face of column 4, the yellow eye open, the mouth shut. The head is a little lower than in column 4 and tipped down, the legs still a little bent, the tail half way back into its curl.",
        ],
      ],
      most: "No new frame is taller than column 1 of row 2 or wider than column 1 of row 1.",
      no: "sparks, drops",
    },
    flameDrake: {
      who: "red-orange dragon: two long brown horns swept back, the spiky crest and jaw frill, an angry white eye, the banded pale yellow throat and belly, one bat wing with dark red skin on the back, thick legs with pale claws, the long tail with small dark spikes, ending in its red arrowhead at the RIGHT",
      exact:
        "One head, two long horns, ONE wing, one tail always with its arrowhead (only column 4 of row 2 leaves it out), FOUR legs and never a fifth. The mouth is empty: no fire, no smoke.",
      view: "the dragon faces LEFT, seen from the side, in every frame",
      also: "The NEAR legs are the light ones on our side; the FAR legs are the darker ones behind them. At rest three feet are seen, all flat, from LEFT to RIGHT: the FAR forefoot, the NEAR forefoot, the NEAR hind foot; the FAR hind leg is hidden.",
      rows: [
        [
          "idle ready ready2 idle2",
          "STALKING, ABOUT TO STRIKE. Columns 1 and 4 are at rest.",
          "the weight gone forward over the bent forelegs, the three feet flat on the same spots: the neck stretched out to the LEFT, the head lower than in column 1, its brow level with the root of the wing; the wing lifted higher and spread wider, the arrowhead of the tail raised, the jaws shut.",
          "the same stance as column 2, one bounce lower: the elbows bent deeper, the chest close to the ground, the head lower still, the wing sunk half folded, the tail lower.",
        ],
        [
          "idle draw push lunge",
          "IT DRAWS BACK AND LUNGES. Column 1 is at rest. Column 4 lunges on its two hind feet, both forefeet in the air, the jaws parting.",
          "drawing BACK: the neck bent up and back to the RIGHT in an S, the head held over the chest, the chin tucked in, the chest puffed out so that more of the pale belly bands show, the rump sunk, the three feet flat on the same spots; the wing opening upward; the jaws SHUT, the eye fixed to the LEFT. The horns come only a little higher than in column 1.",
          "setting off: the body tipping forward to the LEFT, the neck half way down and reaching out; the FAR forefoot lifted and bent, the NEAR forefoot just leaving the ground, the tips of its claws still ON it; the NEAR hind foot flat at the RIGHT, the darker FAR hind foot now seen between them; the tail lifting out behind. It is not column 4 yet: the jaws are SHUT, the head is higher, the NEAR forefoot still touches the ground.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the eye shut, the FAR forefoot jerked up. Column 4 is at rest.",
          "thrown back the furthest: sat back to the RIGHT on its bent hind legs, both hind feet flat, the darker FAR one at the LEFT of the NEAR one; both forefeet in the air, the FAR one out to the LEFT, the NEAR one before the belly; the neck bent back over the shoulders, the snout tipped up, the eye and the jaws still shut as in column 1; the wing knocked open, the tail down along the ground. No taller than column 1.",
          "almost at rest: come down on its front feet, the three feet flat as in column 4, the legs still bent. It does NOT have the face of column 1: it has the face of column 4, the white eye open, the jaws shut. The head is lower than in column 4 and coming up, the wing half folded, the arrowhead of the tail on its way up.",
        ],
      ],
      most: "No new frame is more than a tenth taller than column 1 of row 2 or wider than column 4 of row 2.",
      no: "sparks, drops",
    },
    spider: {
      who: "dark purple spider: the big round abdomen with its pale violet hourglass mark, the small head with spiky tufts, two big round red eyes and a small red one at the side, two white fangs, long jointed legs with a violet sheen",
      exact:
        "One head, one abdomen, EIGHT legs and never a ninth, each one whole, bent at its knee and joined to the body. In every new frame seven are seen, as in column 1 of row 1: three at the LEFT of the head, four at the RIGHT; the eighth is hidden. (Column 4 of row 2 hides one more at the RIGHT; do not copy that.) No web.",
      view: "the spider faces LEFT, seen from the side and slightly turned, in every frame: the head at the LEFT, the abdomen behind it at the RIGHT",
      also: "The CHEEK leg is the first of the four at the RIGHT, the one right beside the head.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO POUNCE. Columns 1 and 4 are at rest, column 4 a little lower.",
          "leaning at its prey: the body pushed forward to the LEFT between the knees, the head low and out in front, the abdomen tilted up behind; the outermost leg at the LEFT lifted off the ground, its tip reaching out to the LEFT; every other tip planted on the same spot as in column 1; the mouth shut. No higher than column 1.",
          "the same lean as column 2, one bounce lower: the body sunk between the knees, which stand out higher and wider; the fangs almost on the ground, the tip of the lifted leg just above it; no other tip has moved.",
        ],
        [
          "idle draw push lunge",
          "IT RISES AND SPRINGS. Column 1 is at rest. Column 4 strikes to the LEFT: the body high on its legs, the jaws wide open, the CHEEK leg thrust out along the ground under the chin.",
          "drawing back: the whole body risen on its straightening legs, half way up from column 1 to column 4, the head and the front of the body tilted UP and back to the RIGHT; the outermost leg at the LEFT raised, its knee over the brow, its tip hanging as high as the eyes; the CHEEK leg just lifted and bent, its tip hanging beside the fangs; the other tips on the ground, on the same spots as in column 1; the mouth shut, the two fangs as in column 1.",
          "shoving off: the body as high as in column 4 and tipped forward, the head coming down to the LEFT; the outermost leg at the LEFT stretched out over the brow to the LEFT, its tip pointing at the prey; the CHEEK leg swinging forward in the air, half way to where it lands in column 4; the other three legs at the RIGHT drawn out long behind, their tips still ON the ground. It is not column 4 yet: the mouth is still SHUT, and the CHEEK leg does not touch the ground.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the eyes squeezed shut into > and <. Column 4 is at rest.",
          "thrown back the furthest: the head and the front of the body knocked up and back to the RIGHT, the abdomen sunk low behind, no higher than in column 1; two legs at the LEFT flung off the ground, stretched out to the LEFT; the legs at the RIGHT bent deep, their knees high; the eyes still > and < as in column 1, the mouth shut.",
          "almost at rest: every tip planted as in column 4 but the outermost at the LEFT, which is just coming down, a little off the ground; the body a little lower than in column 4 and still tilted back to the RIGHT. It does NOT have the face of column 1: it has the face of column 4, the red eyes open.",
        ],
      ],
      most: "No new frame is taller or wider than column 4 of row 2.",
      no: "sparks, drops",
    },
  });
})();
