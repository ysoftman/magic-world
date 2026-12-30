// Load order: after common.js, before foe.js, whose motionSheet puts these
// together and says what each field is. The cards for the drawings between a
// foe's battle poses, by its id, a variant's its own. The foes with no limbs.
// Written with refs/motion-<id>.png open (scripts/prompt_guides/motion.py),
// and they name what is seen there: change the two together.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    slime: {
      who: "small green slime: one smooth drop of glossy jelly, dark green along its foot, with one soft tip drawn out of its top, one white shine at the upper LEFT, two upright black oval eyes",
      exact:
        "One lump of jelly, one tip, one shine, two eyes; no mouth, no arms, no feet, no loose drops. It always holds as much jelly: where it is lower it is as much wider, where it is taller it is as much narrower.",
      view: "the slime faces LEFT in every frame, both eyes on the LEFT half of the body",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO SPRING. Columns 1 and 4 are at rest, column 4 a little lower.",
          "leaning forward to the LEFT: the top of the body moved over to the LEFT, right above the eyes, the LEFT side steep and bulging, the RIGHT side one long straight slope down to the ground; the tip stiff and straight UP; the whole base on the ground. A little lower than column 1. The eyes plain ovals, without brows, as in column 1.",
          "the same lean as column 2, one bounce lower: pressed down to three quarters of the height of column 1 and spread wider by as much, the sides bulging out over the ground, the eyes lower with it, the tip still straight up and drawn out thinner.",
        ],
        [
          "idle draw push lunge",
          "IT SINKS BACK AND THROWS ITSELF UP. Column 1 is at rest. Column 4 is swollen up tall, leaning to the LEFT, with angry brows.",
          "sinking BACK: lower and wider than column 1, the jelly gone over to the RIGHT: the body is highest over its RIGHT half and runs out to the LEFT in one long low slope; the tip bent over to the RIGHT; the whole base on the ground; the eyes plain ovals without brows, low on the slope.",
          "heaving itself up and forward: the front of the body is lifted clear of the ground at the LEFT, round and full, the eyes on it with the angry brows of column 4; from there the jelly slants down to the RIGHT, where the end of the base still sticks to the ground; the tip streams back to the RIGHT. It is not column 4 yet: it is only about three quarters as tall, longer, slanting, and there is a gap of background under its LEFT half.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STILL AGAIN. Column 1 is struck, the eyes squeezed shut into > and <. Column 4 is at rest.",
          "thrown over the furthest to the RIGHT: the jelly heaped up over the RIGHT end of the base and leaning out past it, the LEFT side one long hollow slope, the LEFT edge of the base curled up off the ground, the tip whipped out to the RIGHT; the eyes still > and <, as in column 1.",
          "swinging back upright, almost at rest: a little taller and narrower than column 4, leaning a little to the LEFT, the whole base on the ground and smooth, the bump of column 1 gone, the tip straight up with only its end bent to the RIGHT. It does NOT have the eyes of column 1: it has the open oval eyes of column 4.",
        ],
      ],
      most: "No new frame is taller or wider than column 4 of row 2.",
      no: "sparks, drops",
    },
    goldSlime: {
      who: "small golden slime: one smooth drop of glossy golden jelly, bright yellow round the eyes, deep orange low on the RIGHT, one soft tip drawn out of its top, one pale shine at the upper LEFT, two big dark brown oval eyes with a white glint at the top of each",
      exact:
        "One lump of jelly, one tip, one shine, two eyes; no brows, no mouth, no arms, no feet, no spikes, no loose drops. It always holds as much jelly: where it is lower it is as much wider, where it is taller it is as much narrower.",
      view: "the slime faces LEFT in every frame, both eyes on the LEFT half of the body",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO SPRING. Columns 1 and 4 are at rest, column 4 lower.",
          "leaning forward to the LEFT: the top of the body moved over to the LEFT, right above the eyes, the LEFT side steep and bulging, the RIGHT side one long straight slope down to the ground; the tip stiff and straight UP; the whole base on the ground. The body a little lower than in column 1, the end of the tip no higher than there.",
          "the same lean as column 2, one bounce lower: pressed down to three quarters of the height of column 1 and a little wider, the sides bulging out over the ground, the eyes lower with it, the tip still straight up and drawn out thinner.",
        ],
        [
          "gather uncurl uncurl2 idle",
          "CROUCHED, THEN STANDING UP AGAIN. Column 1 is settled low and wide, the tip short. Column 4 is at rest.",
          "swelling up, half way in height between column 1 and column 4, round as a ball set on the ground: the widest part has moved up off the ground to the middle of the body, the base is drawing in under it; the tip half grown, thick and short, straight UP.",
          "carried on up past its rest: a little taller and clearly narrower than column 4, standing straight, the sides steep, the base narrow; the tip drawn out long and thin, straight UP, only its end bending to the RIGHT. It leans to neither side.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STILL AGAIN. Column 1 is struck, the eyes squeezed shut into > and <. Column 4 is at rest.",
          "thrown over the furthest to the RIGHT: the jelly heaped up over the RIGHT end of the base and leaning out past it, the LEFT side one long hollow slope, the LEFT edge of the base curled up off the ground, the tip whipped out to the RIGHT; the eyes still > and <, as in column 1.",
          "swinging back, almost at rest: the body upright and nearly the shape of column 4, only its top still a LITTLE over to the LEFT and the LEFT side a little rounder, the whole base on the ground; the tip trailing behind, its upper half bent over to the RIGHT, its end lower than in column 4. It does NOT have the eyes of column 1: it has the open eyes of column 4.",
        ],
      ],
      most: "No new frame is more than a tenth taller than column 4 of row 2.",
      no: "sparks, drops",
    },
    magmaSlime: {
      who: "small slime of molten lava: one smooth drop of glossy jelly, bright orange round the eyes, deep red patches like cooling crust low on the RIGHT with bright orange seams between them, one soft tip drawn out of its top, one pale yellow shine at the upper LEFT, two big dark brown oval eyes with a white glint at the top of each",
      exact:
        "One lump of jelly, one tip, one shine, two eyes; no brows, no mouth, no arms, no feet, no spikes, no flames, no smoke, no loose drops. It always holds as much jelly: where it is lower it is as much wider, where it is taller it is as much narrower. The red patches keep their places on the body and stretch with it.",
      view: "the slime faces LEFT in every frame, both eyes on the LEFT half of the body",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO SPRING. Columns 1 and 4 are at rest, column 4 lower.",
          "leaning forward to the LEFT: the top of the body moved over to the LEFT, right above the eyes, the LEFT side steep and bulging, the RIGHT side one long straight slope down to the ground; the tip stiff and straight UP; the whole base on the ground. The body a little lower than in column 1, the end of the tip no higher than there.",
          "the same lean as column 2, one bounce lower: pressed down to three quarters of the height of column 1 and a little wider, the sides bulging out over the ground, the eyes lower with it, the tip still straight up and drawn out thinner.",
        ],
        [
          "gather uncurl uncurl2 idle",
          "CROUCHED, THEN STANDING UP AGAIN. Column 1 is settled low and wide, the tip straight up. Column 4 is at rest.",
          "swelling up from below, round as a ball set on the ground: the shoulders higher and the body narrower than in column 1, the widest part moved up off the ground to the middle, the base drawing in under it; the tip pressed short and thick by the push, straight UP.",
          "carried on up past its rest: a little taller and clearly narrower than column 4, standing straight, the sides steep, the base narrow; the tip drawn out long and thin, straight UP, only its end bending to the RIGHT. It leans to neither side.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STILL AGAIN. Column 1 is struck, the eyes squeezed shut into > and <. Column 4 is at rest.",
          "thrown over the furthest to the RIGHT: the jelly heaped up over the RIGHT end of the base and leaning out past it, the LEFT side one long hollow slope, the LEFT edge of the base curled up off the ground, the tip whipped out to the RIGHT; the eyes still > and <, as in column 1.",
          "swinging back, almost at rest: the body upright and nearly the shape of column 4, only its top still a LITTLE over to the LEFT and the LEFT side a little rounder, the whole base on the ground; the tip trailing behind, its upper half bent over to the RIGHT, its end lower than in column 4. It does NOT have the eyes of column 1: it has the open eyes of column 4.",
        ],
      ],
      most: "No new frame is more than a tenth taller than column 4 of row 2.",
      no: "sparks, drops",
    },
    king: {
      who: "huge royal-blue slime king: one glossy dome of jelly with a wavy drooping hem edged in paler blue, one white shine at the upper LEFT, two upright black oval eyes, and the small gold crown with its three points and its blue gems, one big between two tiny",
      exact:
        "One dome, two eyes, one shine, one crown: the crown is always whole, the same size, and sits right ON the jelly, moving and tipping with the top of the dome. No brows, no mouth, no arms, no feet, no loose drops. It always holds as much jelly: where the dome is lower it is a little wider, where it is taller it is narrower.",
      view: "the slime faces LEFT in every frame, both eyes on the LEFT half of the dome",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO LEAP. Columns 1 and 4 are at rest, the crown on the middle.",
          "leaning forward to the LEFT: the top of the dome moved over to the LEFT, the LEFT side steep and bulging out over the hem, the RIGHT side one long slope down to the hem; the crown gone forward with the top, right above the eyes, tipped a little to the LEFT; the whole hem on the ground. A little lower than column 1.",
          "the same lean as column 2, one bounce lower: the dome pressed down to four fifths of the height of column 1, its sides bulging, the hem spread and its waves flatter, the eyes and the crown lower with it, the crown not squashed.",
        ],
        [
          "idle draw push lunge",
          "IT SINKS BACK AND HEAVES ITSELF UP. Column 1 is at rest. Column 4 is up tall and leaning to the LEFT, the crown tipped to the LEFT, the RIGHT end of the hem off the ground.",
          "sinking BACK: lower and wider than column 1, the jelly gone over to the RIGHT: the dome is highest over its RIGHT half and runs out to the LEFT in one long low slope; the crown slid back with the top, to the RIGHT of the middle, tipped to the RIGHT; the eyes low on the slope; the whole hem on the ground.",
          "swelling up out of it: taller and narrower than column 1, the sides steep, the hem drawn in under the dome; the front of the hem just curling up off the ground at the LEFT, its RIGHT end still stretched out ON the ground; the crown upright on the middle of the top. It is not column 4 yet: it is less tall, it hardly leans, the crown is not tipped, and it is the LEFT end of the hem that is off the ground, not the RIGHT.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STILL AGAIN. Column 1 is struck, the eyes squeezed shut into > and <, the crown slid to the RIGHT. Column 4 is at rest.",
          "thrown over the furthest to the RIGHT: the jelly heaped up over the RIGHT end of the hem, the LEFT side one long hollow slope, the LEFT end of the hem curled up off the ground; the crown slid further to the RIGHT than in column 1 and tipped the most, still sitting on the jelly; the eyes still > and <.",
          "swinging back upright, almost at rest: a little taller and narrower than column 4, leaning a little to the LEFT, the whole hem on the ground, the crown on the top and tipped only a little to the LEFT. It does NOT have the eyes of column 1: it has the open oval eyes of column 4.",
        ],
      ],
      most: "No new frame is taller than column 4 of row 2 or wider than column 4 of row 1.",
      no: "sparks, drops",
    },
    wisp: {
      who: "small ghost flame: one round pale face, near the LEFT side of a body of blue fire, that goes from white and light blue round the face to deep blue at the tips; the top of the fire drawn up to one curling tip, a few short tongues of fire at the RIGHT side",
      exact:
        "Count them in every frame: one face, two eyes, one small mouth; no arms, no legs, no wings. The fire IS its body: one single joined shape with the navy outline all the way round it, solid and sharp, never see-through, no glow round it, and no loose flame, ember or spark apart from it.",
      outline: "dark navy",
      also: "It hovers: the fire makes the big moves; the face keeps its size, and stays at the height it has in the frames on either side.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 hover at rest, two tall oval eyes and a smile. Columns 2 and 3 have the ANGRY face of column 1 of row 2, slanted eyes and a tiny mouth, on a body as big as in column 1.",
          "the body leans to the LEFT, the face pushed forward; the fire is blown back: its top bends over to the RIGHT, lower than in column 1, the tip pointing RIGHT.",
          "the same leaning body and angry face as column 2, but the fire flares up: its top tall and narrow, as high as in column 1, the tip curling over to the LEFT.",
        ],
        [
          "charge coil push lunge",
          "DRAWING IN, THEN SHOOTING OFF. Column 1 is drawn in, angry. Column 4 shoots to the LEFT, its body a comet, all the fire streaming out behind it to the upper RIGHT.",
          "drawn in the tightest: a squat round ball, lower and a little wider than column 1, sunk a little and rocked back to the RIGHT; the fire pulled down close to the head, its short thick tip rolled up in one curl at the RIGHT; the eyes narrowed to slits.",
          "setting off, half way to column 4: the body tipped forward to the LEFT and starting to stretch, the angry face of column 4 low and in front at the LEFT; the fire bent over to the upper RIGHT, steeper than in column 4 and about half as long, ending in one thick tip; the short tongues at the RIGHT side trailing to the RIGHT.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN STEADY AGAIN. Column 1 is struck, the eyes squeezed shut, the mouth a zigzag. Column 4 is at rest, smiling.",
          "thrown back the furthest, the squeezed eyes and the zigzag mouth of column 1: the body knocked over to the RIGHT, the face tipped up; the fire left behind by the blow, torn into two or three ragged tongues that all blow to the LEFT, still joined to the body.",
          "catching itself. It does NOT have the face of column 1: it has the face of column 4, two open oval eyes, the mouth small. The body is upright again; the fire swings back over to the RIGHT, shorter than in column 4, its tip pointing to the upper RIGHT.",
        ],
      ],
      most: "No new frame is wider than column 4 of row 2 and none is taller than column 1 of row 1, and none reaches out of its cell.",
      outside: "the figure",
      no: "smoke, sparks",
    },
  });
})();
