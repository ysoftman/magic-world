// Load order: after common.js, before foe.js. A foe's second battle sheet, the
// drawings between the twelve poses of its first (foe.js motionSheet): a line
// for each of MOTION_FRAMES, by the foe's id. Spider.
// A variant takes its kind's.
//
// Which two poses a frame goes between is foe.js BETWEEN's to say, in the
// card: a line here says only the pose and the face. Its pictures are
// refs/motion-<id>.png (MOTIONS in scripts/prompt_guides/battle_spider.py): change
// a pose in both.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    spider: {
      ready:
        "the body leaning at the hero, the front pair of legs (the first on each side) just off the ground, the FAR one reaching out to the LEFT, the NEAR one bent beside the cheek, the other six planted, the fangs just parting, the tufts up, every eye on the hero",
      ready2:
        "the body sunk between the knees, the knees standing out further, the tips of the front pair almost on the ground; the other six tips have not moved",
      draw: "the head starting up and back, the front pair of legs lifting, the FAR tip as high as the eyes, the NEAR knee high beside the head, its tip hanging by the cheek, the other six planted, the abdomen sinking, the fangs shut",
      coil: "the body reared the furthest, the face tilted up, the abdomen almost on the ground, the front pair of legs cocked straight UP over the head, only their ends bent to the LEFT, the other six planted, the fangs shut, every eye on the hero",
      push: "the body coming forward and down, the front pair of legs reaching over the head to the LEFT, their tips pointing at the hero, the second and the third pair planted, the last pair stretched out behind to the RIGHT and shoving, its tips on the ground, the fangs just parting",
      swing:
        "the body thrown to the LEFT, the head low, the front pair of legs coming down, the FAR one half way to the ground before the face, the NEAR one still over the brow, both tips pointing DOWN and to the LEFT, the other six planted, the abdomen swinging up, the fangs opening wide",
      follow:
        "the head carried on down to the ground between the front pair of legs, all eight tips planted, the fangs closing, the abdomen dropping behind, every eye on the hero",
      settle:
        "crouched, the legs drawn in one after another: the NEAR front leg off the ground, its knee high, its tip just over the top of the head, the other seven planted closer in, their knees high, the head and the abdomen low, the fangs shut",
      flung:
        "the head and the body thrown back to the RIGHT, the face tilted up, the front pair of legs knocked off the ground, the NEAR one up over the head, the FAR one out to the LEFT, the other six braced, every eye still squeezed shut, the fangs clamped",
      steady:
        "the body almost in its place, the FAR front leg coming down, its tip still off the ground, the other seven planted, the abdomen swinging back to the middle, the fangs shut, every eye open",
      uncurl:
        "the body rising between the knees, all eight tips planted and still close in, the knees coming down, the head lifting, the abdomen coming up, the fangs shut, every eye on the hero",
      blink:
        "every eye shut, each one short dark line, and not one other pixel changed",
    },
  });
})();
