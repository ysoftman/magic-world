// Load order: after common.js, before foe.js. A foe's second battle sheet, the
// drawings between the twelve poses of its first (foe.js motionSheet): a line
// for each of MOTION_FRAMES, by the foe's id. Yeti, fireImp, mossGolem, iceGolem.
// A variant takes its kind's.
//
// Which two poses a frame goes between is foe.js BETWEEN's to say, in the
// card: a line here says only the pose and the face. Its pictures are
// refs/motion-<id>.png (MOTIONS in scripts/prompt_guides/battle_brute.py): change
// a pose in both.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    yeti: {
      ready:
        "leaning forward a little, the weight on the front foot, the rear heel off the ground, both fists lifted off the hips with the elbows out, the eyes narrowed on the hero, the mouth shut",
      ready2:
        "the knees bent deeper, the rear heel higher, the round body and both fists a little lower, the bangs and the fringe of the fur still on their way down; nothing else is changed",
      draw: "just starting to lean back, the front toes coming off the ground, both fists on their way up at the sides, as high as the shoulders, the elbows wide, the mouth shut",
      coil: "bent back to the RIGHT over the rear foot, only the front heel still down, the belly pushed out the furthest, both fists heaved up as high as the spikes of the crown, the NEAR one far back to the RIGHT, the teeth clenched",
      push: "the rear heel leaving the ground, the front foot reaching out low to the LEFT, the round body coming forward, both fists still up beside the head, the bangs and the fringe of the fur starting to stream back to the RIGHT, the mouth shut",
      swing:
        "the body thrown forward over the front foot, the rear foot on its toes far behind, both arms stretched out, the two fists coming down side by side to the LEFT of the chin and not on the ground yet, the mouth opening, the fur blown back to the RIGHT",
      follow:
        "both feet flat, both fists still on the ground to the LEFT, the body sinking after the blow, low over them, the elbows bending, the chin close above the fists, the mouth half shut, the fur of the back falling",
      settle:
        "crouched low, the weight coming back between the feet, the two fists dragged in before the knees, just off the ground, the mouth shut, the eyes on the hero from under the bangs",
      flung:
        "the round body bent back to the RIGHT, the weight on the rear foot, the front toes high off the ground, both hands open, the FAR one flung up beside the crown, the NEAR one far out to the RIGHT, both eyes still squeezed shut, the mouth twisted, the bangs flung to the LEFT",
      steady:
        "the round body almost straight, both feet flat, the FAR hand still open and coming down to the side, the NEAR arm hanging, both eyes open, the mouth shut, the bangs settling",
      uncurl:
        "the knees still bent, the round body rising, the two fists parted and on their way back to the hips, the face coming up out of the fur, the eyes on the hero",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    fireImp: {
      ready:
        "crouching a little, up on the rear toes, the weight on the front foot, both hands held out low and open, the claws spread, the wings lifted a little, the eyes narrowed on the hero, the mouth shut",
      ready2:
        "the knees bent deeper, the rear heel higher, the head and both hands a little lower, the tips of the wings and the tail still on their way down; nothing else is changed",
      draw: "sinking back on two flat feet, both arms coming up at the sides, the hands as high as the chin, the wings on their way up, the tail starting to curl, the mouth shut",
      coil: "crouched as low as it goes and leaning back to the RIGHT, only the front heel still down, both arms thrown up beside the horns, the claws spread, the wings swept up and back, the tail curled in tight, the teeth clenched",
      push: "springing off the rear toes, the front foot already up under the body, the body tipped forward, the FAR hand reaching out before the face, the NEAR one up behind, the wings raised, the tail starting to stream back, the teeth bared",
      swing:
        "the front heel touching the ground, the rear leg still in the air behind, the body stretched forward, the FAR arm straight out to the LEFT as high as the snout, the claws spread, the NEAR arm bent back, the wings raised, the tail streaming, the mouth opening",
      follow:
        "the FAR hand raked on down before the front shin, the body sinking after it over the front knee, the rear foot on its toes, the NEAR fist held back, the wings and the tail on their way down, the mouth half shut",
      settle:
        "crouched low on two flat feet, the weight coming back between them, the FAR hand drawn in before the belly, the NEAR one low beside the hip, the head starting to dip, the wings folding, the tail coming in closer, the mouth shut",
      flung:
        "the head and the body bent back to the RIGHT, the front foot kicked up off the ground, the FAR fist flung out to the LEFT, the NEAR one still up beside the chin, the FAR wing half shut, the tail trailing low, the fangs gritted, both eyes still squeezed shut",
      steady:
        "the body almost straight, both feet flat, both arms coming down, the claws still open, both wings half open again, the tail low, both eyes open, the mouth shut",
      uncurl:
        "the knees still bent, the head coming up, the horns tipping back up, the claws parted and on their way to the hips, the wings opening again behind the back, the tail uncurling, the eyes on the hero",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    // no lids to shut, as in its map's blink (bosses.js `rest`)
    mossGolem: {
      ready:
        "leaning forward a little, the weight on the front foot, the rear heel off the ground, both fists lifted off the sides with the elbows out, the brow low, the glints in the eye hollows fixed on the hero",
      ready2:
        "the knees bent deeper, the rear heel higher, the head and both fists a little lower; nothing else is changed",
      draw: "just starting to lean back, the front toes coming off the ground, the FAR fist swung up to the LEFT of the brow, its elbow out, the NEAR fist coming in at the waist, the chin starting to tuck in",
      coil: "leaning back to the RIGHT over the bent rear leg, only the front heel still down, the FAR fist far back behind the shoulders, the NEAR fist under the chin, the jaw set, the eye hollows narrowed on the hero",
      push: "the rear heel leaving the ground, the front foot reaching out low to the LEFT, the body coming upright, the FAR fist still up behind the head, the NEAR one dropping back to the hip, the jaw set",
      swing:
        "the front foot down, the rear foot on its toes far behind, the shoulders thrown forward, the FAR fist come past the head, now to the LEFT of the brow with its elbow still bent, the NEAR arm swung back to the RIGHT, the jaw set",
      follow:
        "the FAR arm still out to the LEFT and sinking, its fist level with the eye hollows, the body leaning after it over the bent front knee, the rear heel coming up, the NEAR fist at the hip, the brow low",
      settle:
        "crouched on two flat feet, the weight coming back between them, both fists on their way down in front, the NEAR one just off the ground, the head sunk between the shoulders",
      flung:
        "the head and the shoulders knocked back to the RIGHT, the front toes high off the ground, the FAR fist up beside the brow, the NEAR one swung far out to the RIGHT, the eye hollows still two dark creases, the mouth a crooked crack, every boulder in its place",
      steady:
        "the body almost straight, both feet flat, the head still tipped a little to the RIGHT, the glints back in both eye hollows, the crack of the mouth closed, both fists hanging, still swung out from the sides",
      uncurl:
        "the knees still bent, the back still round, both fists off the ground and parting toward the sides, the head coming up out of the shoulders",
      blink:
        "the pale glints gone out in the two dark eye hollows, and not one other pixel changed",
    },
    iceGolem: {
      ready:
        "leaning forward a little, the weight on the front foot, the rear heel off the ground, both fists lifted off the sides with the elbows out, the eyes narrowed on the hero in the mask, every crystal rigid",
      ready2:
        "the knees bent deeper, the rear heel higher, the head and both fists a little lower; nothing else is changed",
      draw: "the rear foot set back, both feet flat, the FAR fist swung up to the LEFT of the crystals on the head, its elbow out, the NEAR fist coming in at the hip, the masked face starting to dip",
      coil: "sunk as low as it goes over the bent front knee, the rear leg stretched back with its foot flat, the FAR fist far back behind the shoulders, the NEAR fist low before the belly, the masked face down, the eyes narrowed on the hero",
      push: "the rear heel leaving the ground, the front foot reaching out low to the LEFT, the body coming up and forward, the FAR fist still up behind the head, the NEAR one swinging back to the hip, the masked face coming up",
      swing:
        "the front foot down, the rear foot on its toes far behind, the shoulders thrown forward, the FAR fist come past the head, now to the LEFT of the crystals over the brow with its elbow still bent, the NEAR arm swung back stiffly to the RIGHT, the eyes widening",
      follow:
        "the FAR arm still out to the LEFT and sinking, its fist level with the mask, the body leaning after it over the bent front knee, the rear heel coming up, the NEAR fist at the hip, the eyes on the hero",
      settle:
        "crouched on two flat feet, the weight coming back between them, both fists on their way down in front, the NEAR one just off the ground, the masked face sunk between the shoulders",
      flung:
        "the head and the shoulders knocked back to the RIGHT, the front toes high off the ground, the FAR fist up beside the brow, the NEAR one swung far out to the RIGHT, the two eyes still thin slits in the black mask, every crystal whole and in its place",
      steady:
        "the body almost straight, both feet flat, the head still tipped a little to the RIGHT, both cyan eyes open, both fists hanging, still swung out from the sides",
      uncurl:
        "the knees still bent, both fists off the ground and parting toward the sides, the masked face coming up out of the shoulders, the crystals of the back tipping upright with it",
      blink:
        "the two cyan eyes gone out, the mask left all black, and not one other pixel changed",
    },
  });
})();
