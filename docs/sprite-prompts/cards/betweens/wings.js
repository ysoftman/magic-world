// Load order: after common.js, before foe.js. A foe's second battle sheet, the
// drawings between the twelve poses of its first (foe.js motionSheet): a line
// for each of MOTION_FRAMES, by the foe's id. Bat, wasp, frostMoth.
// A variant takes its kind's.
//
// Which two poses a frame goes between is foe.js BETWEEN's to say, in the
// card: a line here says only the pose and the face. Its pictures are
// refs/motion-<id>.png (MOTIONS in scripts/prompt_guides/battle_wings.py): change
// a pose in both.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    bat: {
      ready:
        "the body level, the head pushed out to the LEFT, both wings spread open and half way up, their tips as high as the ears, the FAR one out to the LEFT, the tiny feet tucked up, the ears pricked, the eyes narrowed on the hero, the jaws shut",
      ready2:
        "both wings beaten down, still spread open, their joints level with the back and their tips below the belly; nothing else is changed",
      draw: "the body starting to tip upright and back, both wings open and sweeping up, the FAR tip level with the ears, the NEAR one not yet, the tiny feet hanging under the belly, the jaws shut, the eyes narrowed",
      coil: "the body upright and bent back to the RIGHT, the chin up, both wings thrown as high as they go and wide open, the FAR one straight UP over the head, the ears tipped back, the tiny feet drawn up tight before the belly, the jaws shut",
      push: "the body tipping forward again, the head going down first to the LEFT, both wings swung over the back to the RIGHT, still open, the FAR one upright, the NEAR one slanting back, the ears starting to lie back, the feet swinging behind, the jaws shut",
      swing:
        "the head pushed out low to the LEFT, the neck stretching, the jaws half way open, both fangs showing, both wings up and back to the RIGHT and opening again, the feet hanging under the belly, the ears laid back, the eyes narrowed on the hero",
      follow:
        "the head drawing in, the jaws closing and still half open, both wings beaten down to level and wide open, the FAR one out to the LEFT, the NEAR one to the RIGHT, their tips hanging, the ears still tipped back, the feet hanging",
      settle:
        "the body upright and drawing together, the head sinking to the shoulders, both wings half shut and hanging, the FAR one on the LEFT, the NEAR one on the RIGHT, their tips pointing DOWN, the ears laid back, the jaws shut, the eyes on the hero",
      flung:
        "the head thrown right back, the snout tipped up, the body bent back to the RIGHT, the feet kicked out to the LEFT, the ears still left behind, both eyes squeezed shut, the teeth gritted, the NEAR wing half way open, the FAR one still half shut",
      steady:
        "the body coming back to its slant, the NEAR wing wide open, the FAR one opening and not yet as wide, the feet hanging straight DOWN, the ears up, both eyes open, the jaws shut",
      uncurl:
        "the head coming up out of the shoulders, both wings half unfolded, their joints out from the body and their tips still pointing DOWN, the ears coming up, the feet let down, both eyes open, the jaws shut",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    wasp: {
      ready:
        "the head tipped down at the hero, the antennae pricked forward to the LEFT, all four wings open and half way up, the six legs half drawn up, the abdomen swung in under the body, the stinger DOWN and a little to the LEFT, the eyes narrowed, the mouth shut",
      ready2:
        "all four wings beaten down, still open, the FAR pair low over the back, the NEAR pair slanting down across the abdomen; nothing else is changed",
      draw: "the body coming upright, the head going back over the thorax, the antennae swept back to the RIGHT, the six legs half drawn up, the abdomen still hanging back to the RIGHT, all four wings open and on their way up",
      coil: "the body bent like a bow, the belly out to the LEFT, the head and the abdomen back to the RIGHT, the stinger DOWN and to the RIGHT, away from the hero, the six legs folded tight, all four wings raised high and close together, the antennae laid back",
      push: "the abdomen starting forward under the body, the stinger DOWN and to the LEFT, the head still high, all four wings sweeping back to the RIGHT, the legs starting to trail, the antennae laid back",
      swing:
        "the abdomen curling up under the body, the stinger to the LEFT and still a little DOWN, the front legs opening out of its way, the others trailing, the head held back, all four wings rising again",
      follow:
        "the abdomen sinking again, the stinger to the LEFT and DOWN, the legs coming loose, the antennae thrown forward to the LEFT, all four wings open and coming down to level",
      settle:
        "the head going down over the legs, the antennae low ahead of it, the legs half drawn up, the stinger DOWN and a little to the LEFT, all four wings lying back to the RIGHT, the eyes on the hero",
      flung:
        "the head thrown right back, the mouth pointing to the LEFT, the six legs kicked out to the LEFT, the stinger DOWN and a little to the LEFT, the NEAR antenna up and back, the FAR one still bent over, the NEAR pair of wings opening, the FAR pair half shut, both eyes squeezed shut",
      steady:
        "the body almost in its place, the abdomen and the stinger back to the RIGHT, the legs hanging, the NEAR antenna curving forward to the LEFT, the FAR one straight UP, the FAR pair of wings not yet wide open, both eyes open",
      uncurl:
        "the head coming up off the legs, the legs half let down, the stinger straight DOWN, the antennae low ahead to the LEFT, all four wings lifting off the back, both eyes open",
      blink:
        "each big visor eye closed to one slanting line, and not one other pixel changed",
    },
    frostMoth: {
      ready:
        "the head low over the collar, the antennae pricked forward to the LEFT, all four wings open and half way up, the FAR pair behind the head, the legs half tucked, the tip of the body straight DOWN, the eyes narrowed on the hero, the mouth shut",
      ready2:
        "all four wings beaten down, still open, the FAR pair to the LEFT, the NEAR pair to the RIGHT across the body; nothing else is changed",
      draw: "the head sinking over the collar, the antennae upright, the FAR pair of wings swung up behind the head, the NEAR pair open to the RIGHT, the tip of the body starting to curl forward",
      coil: "the head pressed down into the collar, the legs tucked up, the antennae laid flat back, all four wings fanned wide open, the FAR pair straight UP, the NEAR pair to the RIGHT, the tip of the body curled right under it to the LEFT",
      push: "the body starting to stretch out, the head pushed to the LEFT, all four wings laid back to the RIGHT, the antennae streaming back, the legs let down, the tip of the body swinging back",
      swing:
        "the collar pushed out to the LEFT, all four wings thrown high, the FAR pair behind the head, the NEAR pair straight UP, the antennae upright, the legs hanging, the body stretched out behind to the RIGHT",
      follow:
        "all four wings carried on down, wide open, the FAR pair low to the LEFT, the NEAR pair under the body, the antennae still forward to the LEFT, the tip of the body sinking behind on the RIGHT",
      settle:
        "the head drawing down to the collar, all four wings rising to close, the FAR pair behind the head, the antennae upright, the tip of the body swinging DOWN and to the LEFT",
      flung:
        "the head thrown right back, the antennae blown back to the RIGHT, the NEAR pair of wings half open, the FAR pair still half shut and bent, the legs and the tip of the body flung to the LEFT, both eyes squeezed shut",
      steady:
        "the body almost in its place, its tip straight DOWN, the NEAR pair of wings wide open, the FAR pair not yet as wide, the NEAR antenna up, the FAR one still tipped to the LEFT, both eyes open",
      uncurl:
        "the head coming up out of the collar, all four wings opening, the FAR pair half way down to the LEFT, the antennae rising, the legs half let down, the tip of the body DOWN and a little to the LEFT, both eyes open",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
  });
})();
