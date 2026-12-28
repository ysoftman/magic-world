// Load order: after common.js, before foe.js. A foe's second battle sheet, the
// drawings between the twelve poses of its first (foe.js motionSheet): a line
// for each of MOTION_FRAMES, by the foe's id. Slime, king, wisp.
// A variant takes its kind's.
//
// Which two poses a frame goes between is foe.js BETWEEN's to say, in the
// card: a line here says only the pose and the face. Its pictures are
// refs/motion-<id>.png (MOTIONS in scripts/prompt_guides/battle_soft.py): change
// a pose in both.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    slime: {
      ready:
        "pressed down a little and leaning forward to the LEFT, the RIGHT side one long slope, the tip standing straight up and stiff, the eyes narrowed to a slant and fixed on the hero",
      ready2:
        "the body pressed lower and wider, leaning as far to the LEFT, the tip still up and drawn out a little longer and thinner; nothing else is changed",
      draw: "sunk by about a sixth of its height and spreading, the weight going over to the RIGHT, the tip bending over to the RIGHT, the eyes open and on the hero",
      coil: "pressed to its lowest and longest, the front of the body a thin low wedge on the LEFT, the bulk heaped up at the RIGHT end, the tip laid back along it, the two eyes low and wide open, fixed on the hero",
      push: "the front of the body shot up and out to the LEFT, clear of the ground, the RIGHT end of the base still stuck to it, the jelly stretched slantwise between the two, the tip starting to stream back to the RIGHT, the eyes open at the very front",
      swing:
        "coming down front first, the jelly stretched slantwise: the front of the base just touching the ground on the LEFT, still round and not yet squashed, the RIGHT end high in the air, the tip streaming up and back to the RIGHT, the eyes low at the front and slanted",
      follow:
        "the jelly run on into the front, spread low and long to the LEFT, the RIGHT end coming down, its edge just off the ground, the tip swung up over the top, its point bent over to the LEFT, the eyes still slanted",
      settle:
        "the spread jelly drawing in from both sides and heaping up in the middle, the whole base on the ground, the tip lifted off the eyes, its point still bent to the LEFT, the eyes half shut",
      flung:
        "the whole body thrown over to the RIGHT and drawn up tall over that end of the base, the dent on the LEFT run out into one long slope, the base still on its spot, the tip whipping up over the top, both eyes still squeezed shut",
      steady:
        "almost its shape at rest, still a little tall and leaning a little to the LEFT, the tip coming back up, its point still bent to the RIGHT, both eyes open",
      uncurl:
        "swelling up out of the crouch, still lower and rounder than at rest, the rim still tucked in under it, the tip half drawn out again, the eyes open",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    king: {
      ready:
        "the dome pressed down a little and leaning forward to the LEFT, the RIGHT side one long slope down to the rim, the crown tipped a little forward with it, the eyes narrowed under level brows and fixed on the hero",
      ready2:
        "the dome pressed lower and wider, the rim spread a little farther, the crown still on its way down, a little higher on the top; nothing else is changed",
      draw: "sunk by about a sixth of its height and spreading, the bulk of the jelly going over to the RIGHT, the crown going down and back with the top, the eyes narrowing under level brows",
      coil: "pressed to its lowest and longest, the front of the dome a thin low wedge on the LEFT, the bulk heaped up at the RIGHT end, the crown sunk into the top there and tipped back to the RIGHT, the eyes slanted under angry brows and fixed on the hero",
      push: "the front of the dome heaved up and out to the LEFT, the rim under it clear of the ground, the RIGHT end of the rim still stuck to it, the jelly stretched slantwise between the two, the crown tipped back and pressed to the jelly, the eyes open at the front",
      swing:
        "coming down front first, the dome stretched slantwise: the front of the rim just touching the ground on the LEFT, still round and not yet squashed, the RIGHT end of the rim high in the air, the crown almost straight, sliding forward, the eyes low at the front, slanted and angry",
      follow:
        "the jelly run on into the front, spread low and long to the LEFT, the RIGHT end of the rim coming down, its edge just off the ground, the crown still tipped forward over the eyes, the eyes still slanted",
      settle:
        "the spread jelly drawing in from both sides, the middle rounded up into a dome again, the RIGHT end of the rim just settling, the crown tipped only a little forward, the eyes half shut",
      flung:
        "the whole dome thrown over to the RIGHT and drawn up tall over that end of the rim, the dent on the LEFT run out into one long slope, the LEFT end of the rim still curled up off the ground, the crown tipped the furthest to the RIGHT, one side of it still on the jelly, both eyes still squeezed shut",
      steady:
        "almost its shape at rest, leaning a little to the LEFT, the whole rim on the ground, the crown still a little crooked, tipped to the RIGHT, both eyes open",
      uncurl:
        "the dome swelling up out of the crouch, still lower than at rest, its sides still steep and the rim still pulled in, the crown straight and pressed down on the middle of the top, the eyes open",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    wisp: {
      ready:
        "the fire flaring up toward the hero: the tall tip leaning over to the LEFT, a side tongue standing up sharp on either side, the eyes slanted and fixed on the hero, the mouth a short line",
      ready2:
        "the fire lower and broader, the tall tip curled farther over to the LEFT, the side tongues spread out wider; the core and the face are not changed",
      draw: "the tall tip bending back to the RIGHT and coming down, the side tongues drawing in toward the core, the eyes slanted and fixed on the hero, the mouth a short line",
      coil: "the flame at its tightest round the core, the tall tip curled over to the RIGHT into a hook, its point hanging down behind the core, the side tongues pressed flat against the core, the eyes slanted and fixed on the hero, the mouth a short line",
      push: "the core darting out to the LEFT, the fire drawn out behind it: the tall tip and two tongues under it starting to stream back to the RIGHT, the licks under the core swept back with them, the eyes slanted, the mouth a short line",
      swing:
        "the core still at the front, the fire behind it catching up: the tall tip whipped up over the top, its point bent over to the LEFT, the two tongues under it still streaming back to the RIGHT, the eyes slanted, the mouth just opening",
      follow:
        "the thrown tongues gone slack: the tall tip hanging over to the LEFT, a tongue drooping under it beside the core, another trailing out low to the LEFT, a fourth falling back on the RIGHT, the core on its way back to the middle, the eyes open, the mouth still open",
      settle:
        "the drooping tongues drawn in close, one at each side of the core, the flame narrower, the new tip standing up short, the eyes open and on the hero, the mouth a short line",
      flung:
        "the whole flame blown over to the RIGHT, the core tilted back that way, its dent filling out, the tall tip and two ragged tongues under it streaming up and out to the RIGHT, a short tongue rising again on the LEFT, both eyes still squeezed shut, the mouth a wavy line",
      steady:
        "the flame almost upright, the two points of the tip running together again, the taller one leaning a little to the LEFT, the side tongues nearly even, the core level, both eyes open, the mouth a short line",
      uncurl:
        "the dense ball opening, the tall tip half grown again, a short tongue peeling off at each side, the eyes open, the mouth a short line",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
  });
})();
