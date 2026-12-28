// Load order: after common.js, before foe.js. A foe's second battle sheet, the
// drawings between the twelve poses of its first (foe.js motionSheet): a line
// for each of MOTION_FRAMES, by the foe's id. Goblin, orc, troll.
// A variant takes its kind's.
//
// Which two poses a frame goes between is foe.js BETWEEN's to say, in the
// card: a line here says only the pose and the face. Its pictures are
// refs/motion-<id>.png (MOTIONS in scripts/prompt_guides/battle_biped.py): change
// a pose in both.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    goblin: {
      ready:
        "up on its toes, leaning forward a little, the weight on the front foot, the rear heel off the ground, the club lifted nearly upright before the face, the NEAR fist held out behind, the ears pricked, the eyes narrowed on the hero, the mouth shut",
      ready2:
        "the knees bent deeper, the rear heel higher, the club's head tipped a little further to the LEFT, the ears and the rags still on their way down; nothing else is changed",
      draw: "just starting to lean back, the front toes coming off the ground, the club on its way up past the face, its thick head straight UP, the NEAR arm swinging back, the mouth shut",
      coil: "sunk low over the bent rear foot, only the front heel still down, the club right behind the head, its thick head pointing back to the RIGHT and a little down, the NEAR arm low behind, the teeth clenched, the ears laid back",
      push: "the rear heel leaving the ground, the front foot reaching out low to the LEFT, the body upright and coming forward, the club still up behind the head, the ears starting to stream back, the mouth shut",
      swing:
        "the body thrown forward over the front foot, the rear foot on its toes far behind, the club coming down in front of the face, its thick head up and out to the LEFT, the NEAR arm flung back, the mouth opening",
      follow:
        "both feet flat and wide apart, the body sinking after the blow over the front knee, the club's thick head on the ground to the LEFT, the NEAR arm on its way down, the mouth half shut",
      settle:
        "crouched low, the weight coming back between the feet, the club dragged in across the front, its head just off the ground, the NEAR fist beside the hip, the mouth shut, the eyes on the hero",
      flung:
        "the head and the body bent back to the RIGHT, the front toes off the ground, both eyes still squeezed shut, the teeth gritted, the club swung out low to the LEFT at the end of its arm, the NEAR fist before the chest, the NEAR ear standing up",
      steady:
        "the body almost straight, the front foot coming down flat, both eyes open, the mouth shut, the club on its way back up to its place, the NEAR arm bent and coming down to the side",
      uncurl:
        "the knees still bent, the back still round, the head coming up out of the shoulders, the club lifting off toward its place, the NEAR arm hanging, the ears coming up",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    // Two hands on the club for the blow, one for all the rest: the frames say
    // how the NEAR one comes to it and goes from it.
    orc: {
      ready:
        "leaning in over the bent front knee, the rear heel off the ground, the club hefted before the face in the FAR fist, its thick head nearly straight UP, the NEAR fist clenched out behind, the eyes narrowed on the hero, the mouth shut",
      ready2:
        "the knees bent deeper, the rear heel higher, the club's head tipped a little further to the LEFT, the topknot and the rags still on their way down; nothing else is changed",
      draw: "just starting to lean back, the front toes coming off the ground, the club on its way up before the face in the FAR fist, its thick head straight UP, the NEAR hand open and reaching across the belly for the grip, the mouth shut",
      coil: "sunk low over the bent rear foot, only the front heel still down, both hands over the crown with the club, its thick head level behind them and pointing back to the RIGHT, an elbow at each side of the face, the teeth clenched, the topknot hanging back to the RIGHT",
      push: "the rear heel leaving the ground, the front foot reaching out low to the LEFT, the body upright and coming forward, the club still high behind the head in both hands, the topknot starting to stream back, the mouth shut",
      swing:
        "the body thrown forward over the front foot, the rear foot on its toes far behind, both hands out ahead of the face, the club coming down in them, its thick head up and out to the LEFT, the topknot flying up behind, the teeth clenched",
      follow:
        "both feet flat and wide apart, the back bent lower over the front knee, both hands still on the club, its thick head on the ground to the LEFT, the topknot tipping forward to the LEFT, the mouth shut",
      settle:
        "crouched low, the weight coming back between the feet, the club dragged in across the shins in the FAR fist, its head just off the ground, the NEAR fist before the belly on its way to the knee, the mouth shut, the eyes on the hero",
      flung:
        "the head and the chest bent back to the RIGHT, the front toes off the ground, both eyes still squeezed shut, the teeth gritted, the club swung out low to the LEFT at the end of its arm, the NEAR arm thrown out to the RIGHT, its hand open, the topknot still tipped to the LEFT",
      steady:
        "the body almost straight, both feet flat, both eyes open, the mouth shut, the club on its way back up, its thick head level and out to the LEFT, the NEAR arm bent, its fist coming down to the side",
      uncurl:
        "the knees still bent, the back still round, the head coming up out of the shoulders, the club lifting off toward its place, the NEAR fist off its knee, at the side, the mouth shut",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
    troll: {
      ready:
        "heaved forward over the bent front knee, the rear heel off the ground, the club lifted ahead of the face in the FAR fist, its thick head up and out to the LEFT, the NEAR fist held out behind, the eyes narrowed on the hero, the jaw shut",
      ready2:
        "the knees bent deeper, the rear heel higher, the club's head tipped a little further to the LEFT, the hem of the loincloth still on its way down; nothing else is changed",
      draw: "just starting to lean back, the front toes coming off the ground, the club on its way up before the face in the FAR fist, its thick head straight UP, the NEAR hand open and coming across the belly to the grip, the jaw shut",
      coil: "sunk low over the bent rear foot, only the front heel still down, both hands over the crown with the club, its thick head level behind them and pointing back to the RIGHT, an elbow at each side of the face, the teeth clenched",
      push: "the rear heel leaving the ground, the front foot reaching out low to the LEFT, the body upright and coming forward, the club still high behind the head in both hands, the mouth starting to open",
      swing:
        "the chest thrown forward over the front foot, the rear foot on its toes far behind, both hands out ahead of the face, the club coming down in them, its thick head up and out to the LEFT, the mouth open",
      follow:
        "both feet flat and wide apart, the back bent over the front knee, the club's thick head on the ground to the LEFT, in the FAR hand alone, the NEAR fist just off the grip, on its way back to the knee, the teeth still clenched",
      settle:
        "sinking into the crouch, the weight coming back between the feet, the club pulled in low on the FAR side, its head just off the ground, the NEAR fist slid down past the knee to the ground, the jaw shut, the eyes on the hero",
      flung:
        "the head and the chest bent back to the RIGHT, the front foot up on its heel, both eyes still squeezed shut, the jaw hanging open between the tusks, the club swung out low to the LEFT at the end of its arm, the NEAR fist flung out to the RIGHT, as high as the ear",
      steady:
        "the body almost straight, both feet flat, both eyes open, the jaw shut, the club on its way back up, its thick head level and out to the LEFT, the NEAR arm bent and dropping to the side",
      uncurl:
        "the knees still bent, the hump of the shoulders rising, the head coming up from between them, the club lifting off toward its place, the NEAR fist off the ground, beside the knee, the jaw shut",
      blink:
        "the eyes shut, each one short dark line, and not one other pixel changed",
    },
  });
})();
