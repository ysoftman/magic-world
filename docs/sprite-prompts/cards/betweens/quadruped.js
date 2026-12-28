// Load order: after common.js, before foe.js. A foe's second battle sheet, the
// drawings between the twelve poses of its first (foe.js motionSheet): a line
// for each of MOTION_FRAMES, by the foe's id. Wolf, salamander, flameDrake.
// A variant takes its kind's.
//
// Which two poses a frame goes between is foe.js BETWEEN's to say, in the
// card: a line here says only the pose and the face. Its pictures are
// refs/motion-<id>.png (MOTIONS in scripts/prompt_guides/battle_quadruped.py): change
// a pose in both.
//
// Four legs come with the wrong one ahead, so a line names the feet that are
// not flat on the ground, NEAR or FAR, and where they go.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    wolf: {
      ready:
        "stalking, the weight over the bent forelegs, the head low and level with the back, the NEAR hind heel off the ground, the other three feet flat, the ears pricked, the tail half raised behind, the eyes narrowed on the hero, the mouth shut",
      ready2:
        "the elbows bent deeper, the chest nearer the ground, the NEAR hind heel higher, the mane and the tip of the tail still on their way down; nothing else is changed",
      draw: "all four feet flat, the haunches sinking first, the chest still up, both forelegs braced out ahead, the head drawing back, the ears half laid back, the tail rising, the mouth shut",
      coil: "the body sunk back over the haunches, the belly just off the ground, the back round, the forefeet flat far out ahead with the chin over them, the NEAR hind heel up, the FAR hind foot flat ahead of it, the hackles on end down to the rump, the ears flat, the tail straight up, the teeth clenched",
      push: "both hind feet on their toes, the hind legs straightening, both forefeet just off the ground, the FAR one reaching further to the LEFT, the chest higher than the rump, the ears flat, the tail streaming up behind, the teeth clenched",
      swing:
        "coming down out of the leap, the rump higher than the chest; the FAR forefoot reaches the ground first, on its toes, the NEAR forefoot is still in the air behind it, both hind feet are in the air far behind, the jaws half open, the tail swinging up",
      follow:
        "both forefeet flat, their legs bent, the head driven on down to the LEFT, the jaws closing, the rump coming down, the FAR hind foot flat, the NEAR one on its toes, the mane swung forward, the tail still up",
      settle:
        "crouched halfway down, the NEAR forefoot lifted and stepping back in under the chest, the other three feet flat, the head drawing in, the ears half laid back, the tail bending over and sinking, the mouth shut, the eyes on the hero",
      flung:
        "sat back on its haunches, both hind feet flat, the NEAR forefoot on its heel, the FAR one in the air before the chest, the head up but tipping forward again, both eyes still squeezed shut, the teeth gritted, the tail out along the ground",
      steady:
        "the legs almost straight, the head coming up and still a little low, the NEAR forefoot setting down toes first under the chest, the other three feet flat, both eyes open, the mouth shut, the ears nearly up, the tail lifting",
      uncurl:
        "all four feet flat, the legs still bent, the back still round, the head coming up out of the shoulders, the ears half up, the tail lifting off the ground, its tip curling up, the mouth shut",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    salamander: {
      ready:
        "low over its bent forelegs, the head stretched out level with the back, the NEAR hind heel off the ground, the other three feet flat, the crest standing up, the hook of the tail raised, the eyes narrowed on the hero, the mouth shut",
      ready2:
        "the elbows bent deeper, the belly nearer the ground, the NEAR hind heel higher, the points of the crest and the tip of the tail still on their way down; nothing else is changed",
      draw: "starting to rear, both hind feet flat, the FAR forefoot already off the ground, the NEAR one still on the tips of its claws, the head and the crest rising, the tail pressing down behind, the mouth shut",
      coil: "the body nearly upright, sat on the root of its tail, both hind feet flat, both forefeet pulled in tight to the chest, the head back over the shoulders with the chin tucked, the crest at its tallest, the mouth shut",
      push: "both hind feet on their toes, the hind legs straightening, the chest still higher than the rump, both forefeet in the air and reaching to the LEFT, the FAR one further, the crest starting to lie back, the tail drawn out behind, the mouth shut",
      swing:
        "coming down out of the leap, the rump higher than the chest; the FAR forefoot reaches the ground first, on its claws, the NEAR forefoot is still in the air behind it, both hind feet are in the air behind, the jaws half open, the mouth empty, the tail swinging up",
      follow:
        "both forefeet flat, the elbows bent, the head driven on down to the LEFT, the jaws closing, the FAR hind foot flat, the NEAR one on its toes, the crest swung upright, the tail curled over the rump",
      settle:
        "the belly low, the NEAR forefoot lifted and stepping back in under the chest, the other three feet flat, the neck drawing back, the crest lying down, the tail winding into its curl, the mouth shut, the eyes on the hero",
      flung:
        "sat back over both flat hind feet, the FAR forefoot in the air, the NEAR one down again on the tips of its claws, the head up but tipping forward again, both eyes still squeezed shut, the teeth gritted, the crest laid back, the tail uncurling",
      steady:
        "the legs almost straight, the head coming up and still a little low, the NEAR forefoot setting down toes first under the chest, the other three feet flat, both eyes open, the mouth shut, the tail swinging back into its hook",
      uncurl:
        "all four feet flat, the legs still bent, the belly lifting off the ground, the neck reaching out again, the crest half up, the tail loosening, the mouth shut",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    flameDrake: {
      ready:
        "leaning over its forefeet, the elbows bent, the neck reaching out low to the LEFT, the NEAR hind heel off the ground, the other three feet flat, the wings lifted and half open, the eyes narrowed on the hero, the jaws shut",
      ready2:
        "the elbows bent deeper, the chest nearer the ground, the NEAR hind heel higher, the wings' points and the tail a little lower; nothing else is changed",
      draw: "all four feet flat, the weight going back, the neck starting to curve up and back, the chest filling, the wings opening, their points nearly level with the top joints, the jaws shut",
      coil: "sat back on its haunches, both hind feet flat, the FAR forefoot lifted before the chest, the NEAR one on its claws, the head pulled back over the shoulders with the chin tucked, the chest puffed out, the wings at their highest with the points up, the jaws shut",
      push: "both hind feet on their toes, both forefeet just off the ground, the FAR one reaching further to the LEFT, the neck uncurving forward, the wings beating down and back, the tail lifting off behind, the jaws shut",
      swing:
        "coming down, the neck stretched out low to the LEFT; the FAR forefoot reaches the ground first, on its claws, the NEAR forefoot is still in the air behind it, both hind feet on their toes, the jaws half open and empty, the wings starting up again, the tail rising",
      follow:
        "all four feet flat, the forelegs bent, the head driven on down to the LEFT, lower than the back, the jaws closing and empty, the wings still up with the points starting to droop, the tail up behind",
      settle:
        "crouched halfway down, the NEAR forefoot lifted and stepping back in under the chest, the other three feet flat, the neck drawing in, the wings folding, the tail sinking out behind, the jaws shut, the eyes on the hero",
      flung:
        "sat back on its haunches, both hind feet flat, the NEAR forefoot on its heel, the FAR one in the air before the chest, the head up but tipping forward again, both eyes still squeezed shut, the jaws clenched, the wings coming open, the tail out along the ground to the RIGHT",
      steady:
        "all four feet flat, the body almost straight, the head coming up and still a little low, both eyes open, the jaws shut, the wings folding back to their place, the arrowhead of the tail lifting",
      uncurl:
        "all four feet flat, the legs still bent, the head coming up out of the shoulders, the wings half unfolded, the arrowhead of the tail lifting off the ground, the jaws shut",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
  });
})();
