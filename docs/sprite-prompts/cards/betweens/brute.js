// Load order: after common.js, before foe.js, whose motionSheet puts these
// together and says what each field is. The cards for the drawings between a
// foe's battle poses, by its id, a variant's its own. The foes on two legs
// with bare fists.
// Written with refs/motion-<id>.png open (scripts/prompt_guides/motion.py),
// and they name what is seen there: change the two together.
(() => {
  const P = window.SPRITE_PACK;
  P.BETWEENS ??= {};
  Object.assign(P.BETWEENS, {
    yeti: {
      who: "round white furry yeti: shaggy layered fur with pale lilac shading, spikes of fur over the crown and down the back, the bare sky-blue face with angry white eyes under heavy black brows and small fangs, thick furry arms with big dark blue hands, stubby legs with dark blue feet",
      exact:
        "Two arms, two hands, two legs, no weapon; the round bulk of fur never slims.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with green background showing under the heel. Both fists clenched and lifted: the one at the LEFT out in front of the body, the one at the RIGHT drawn back behind the hip, the elbow bent; the mouth shut.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with green under it, both fists lower with it.",
        ],
        [
          "idle draw push lunge",
          "THE FISTS GO UP AND IT SETS OFF. Column 1 is at rest. Column 4 is already running, the mouth open: the near leg, the white one, in a long stride to the LEFT, the far leg, in shadow, behind at the RIGHT, the fist at the LEFT beside the cheek, the other arm swung down behind.",
          "still standing, both feet flat, leaning back a little to the RIGHT: both arms lifted half way, the elbows bent and out to the sides, both fists at the height of the chin, clear of the face; the fur of the chest whole down to the legs; the mouth shut.",
          "the first push, NOT a copy of column 4, but on the same legs. The far leg, in shadow, is at the RIGHT, its foot still ON the ground, on its toes; the near leg, the white one, is just coming forward, the knee lifted and bent, its foot only just off the ground, under the belly, not yet stretched out. Both fists are still UP, one on each side of the head, neither coming down yet. The round body only starts to tip to the LEFT; the mouth still shut.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes squeezed shut, the mouth open, one fist flung up at the RIGHT. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut and the mouth open as in column 1: the whole round body bent back to the RIGHT, the front foot higher off the ground with its sole showing, the rear foot flat, the hand at the LEFT flung out in front, the raised arm swung away from the head to the RIGHT.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, both white eyes open, the mouth shut. Both arms are coming down to the sides, the hands a little higher and further from the body than in column 4.",
        ],
      ],
      most: "No new frame, a raised fist included, is taller than column 4 of row 2.",
    },
    fireImp: {
      who: "chubby red imp: the big round head with two ringed ivory horns curling up, pointed ears, slanted yellow eyes, the scowling mouth with its white fangs, the paler round belly, clawed hands and feet, two dark red bat wings, the thin tail with its arrowhead",
      exact:
        "Two horns, two arms, two legs, two wings, one tail, always at the RIGHT; no fire; an arm never covers the face; the wings are seen beside the head, never between the horns.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with green background showing under the heel. Both hands open with the claws out: the one at the LEFT held out in front at the height of the belly, the one at the RIGHT drawn back beside the hip; the wings half lifted, the tail raised, the mouth shut.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with green under it, both hands lower with it, the tail swung out lower to the RIGHT.",
        ],
        [
          "idle draw push lunge",
          "THE CLAWS GO UP AND IT SETS OFF. Column 1 is at rest. Column 4 is already in the air, the body tipped forward head first, both legs trailing at the RIGHT, the clawed hand at the LEFT reaching ahead and down, the other arm swung back.",
          "still standing, both feet flat, leaning back a little to the RIGHT: both forearms lifted, the hands open at the height of the chest, one on each side of the body, both arms whole up to the shoulders; the wings starting to rise; the mouth only just opening.",
          "the first push, NOT a copy of column 4. The rear foot is still ON the ground, on its toes far out to the RIGHT, that leg straight; the front knee is lifted and bent, its foot only just off the ground, under the belly. The body only starts to lean to the LEFT, the head still over it; both clawed hands are still UP, one on each side of the head, neither reaching ahead yet; the wings spread up behind, the mouth open.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes squeezed shut, the mouth open, both fists up. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut and the mouth open as in column 1: the head and the body bent back to the RIGHT, both horns the size of column 1, the front foot off the ground with its toes up, the rear foot flat, the fist at the LEFT flung out in front, the other arm flung away from the body to the RIGHT, the wings knocked half shut.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, both yellow eyes open, the mouth shut over the fangs. Both fists are coming down to the hips, a little higher and further from the body than in column 4; the wings open again.",
        ],
      ],
      most: "No new frame, horns and wings included, is taller than column 1 of row 1.",
    },
    gildedImp: {
      who: "chubby imp cast in shining gold with amber shading: the big round head with two ringed ivory horns and a small spike of gold between them, pointed ears, slanted bright turquoise eyes, the toothy mouth, clawed hands and feet, two amber bat wings on gold ribs, the thin gold tail with its arrowhead",
      exact:
        "Two horns, two arms, two legs, two wings, one tail, always at the RIGHT; an arm never covers the face; the wings are seen beside the head, never between the horns; no coins, no sparkles.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with blue background showing under the heel. Both hands lifted with the claws curled: the one at the LEFT held out in front at the height of the belly, the one at the RIGHT drawn back beside the ribs; the wings half lifted, the tail raised, the toothy grin of column 1.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with blue under it, both hands lower with it, the tail swung out lower to the RIGHT.",
        ],
        [
          "idle draw push lunge",
          "THE FISTS GO UP AND IT SETS OFF. Column 1 is at rest. Column 4 is already in the air, the body stretched out to the LEFT, both legs trailing at the RIGHT, both hands reaching ahead.",
          "still standing, both feet flat, leaning back a little to the RIGHT: both forearms lifted, the fists at the height of the chest, one on each side of the body, both arms whole up to the shoulders; the wings starting to rise; the grin of column 1.",
          "the first push, NOT a copy of column 4. The rear foot is still ON the ground, on its toes far out to the RIGHT, that leg straight; the front knee is lifted and bent, its foot only just off the ground, under the belly. The body only starts to lean to the LEFT, the head still over it; both fists are still UP, one on each side of the head, neither reaching ahead yet; the wings spread up behind, the mouth half open.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes squeezed shut, both fists up. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut and the mouth crooked as in column 1: the head and the body bent back to the RIGHT, both horns the size of column 1, the front foot off the ground with its toes up, the rear foot flat, the fist at the LEFT flung out in front, the other arm flung away from the body to the RIGHT, the wings knocked half shut.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, both turquoise eyes open, the toothy grin. Both fists are coming down to the hips, a little higher and further from the body than in column 4; the wings open again.",
        ],
      ],
      most: "No new frame, horns and wings included, is taller than column 1 of row 1.",
    },
    mossGolem: {
      who: "golem of rounded tan and grey boulders: bright green moss on the head, the shoulders, the forearm and the knees, the jutting stone brow over dark slanting eye hollows with a pale glint in each, huge round boulder fists, short thick legs with blunt stone toes",
      exact:
        "Two arms, two fists, two legs, no weapon; each fist joined to its shoulder by a whole arm, never a loose stone; the moss in the same places; the fists are boulders, never smooth balls.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with blue background showing under the heel. Both fists clenched and lifted: the one at the LEFT out in front of the knee, the one at the RIGHT drawn back behind the hip, the elbow bent.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with blue under it, both fists lower with it.",
        ],
        [
          "idle draw push lunge",
          "THE FIST GOES BACK AND IT SETS OFF. Column 1 is at rest. Column 4 is lunging, bent low over the front leg: the arm at the LEFT comes over the top of the head with its fist already out in front of the brow, the other fist is swung low before the front knee.",
          "still standing, both feet flat, the back straightening: the arm at the LEFT lifted, its elbow bent and seen, its fist at the height of the jaw, just clear of the face; the other arm bent, its fist coming up before the hip at the RIGHT; the head up, looking to the LEFT.",
          "the first push, NOT a copy of column 4. The body is still upright, only starting to lean to the LEFT; the rear foot is on its toes far out to the RIGHT, that leg straight; the front foot is only just off the ground, the knee bent. The arm at the LEFT is folded up over the head, the elbow pointing UP, its fist still BEHIND the crown of the head, not yet out in front; the other fist is held at the chest, not yet swung low.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes squeezed shut. Column 4 is at rest.",
          "thrown back the furthest, the eyes still squeezed shut as in column 1: the head and the chest bent back to the RIGHT in one piece, the front foot off the ground with its toes up, the rear foot flat, the fist at the LEFT flung up before the jaw, the other arm flung away from the body to the RIGHT.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, both eye hollows dark and slanting with their pale glint. Both arms are coming down to the sides, the fists a little higher and further from the body than in column 4.",
        ],
      ],
      most: "No new frame, a raised arm included, is taller than column 4 of row 2.",
    },
    iceGolem: {
      who: "ice golem: the body and limbs of pale blue boulders, the crown and the back of sharp bright cyan crystals at the same size, the dark slanted eye mask with glowing cyan eyes, crystals on the forearms, broad boulder fists, short thick legs with blunt toes",
      exact:
        "Two arms, two fists, two legs, no weapon; the same crystals on the crown, the back and the forearms in every frame; the fists are boulders, never smooth balls; no frost, no breath.",
      rows: [
        [
          "idle ready ready2 idle2",
          "GETTING SET TO STRIKE. Columns 1 and 4 are at rest, both feet flat, column 4 a breath lower.",
          "plainly NOT column 1 again. The feet stay where they are, but the head and the chest are pushed forward to the LEFT, over the toes of the bent front leg; the rear leg is stretched and its heel is UP, only the toes on the ground, with magenta background showing under the heel. Both fists clenched and lifted: the one at the LEFT out in front of the knee, the one at the RIGHT drawn back behind the hip, the elbow bent.",
          "the same lean as column 2, one bounce lower: both knees bent deeper, the rear heel still up with magenta under it, both fists lower with it.",
        ],
        [
          "idle draw push lunge",
          "THE FIST GOES BACK AND IT SETS OFF. Column 1 is at rest. Column 4 is lunging in a wide stride: the arm at the RIGHT is bent up behind the head with its fist above the crystals, the other fist is out low at the LEFT.",
          "still standing, both feet flat, the back straightening, the head turning to the LEFT: the arm at the RIGHT lifted behind the head, the elbow bent and as thick as in column 1, its fist at the height of the eyes, the crystals still on its forearm; the other fist still low before the thigh at the LEFT.",
          "the first push, NOT a copy of column 4. The body is still upright, only starting to lean to the LEFT; the rear foot is on its toes far out to the RIGHT, that leg straight; the front foot is only just off the ground, the knee bent. The arm at the RIGHT is drawn further back to the RIGHT than in column 4, its fist behind the head and not over it; the other fist is close before the belly, not yet out at the LEFT.",
        ],
        [
          "hurt flung steady idle",
          "STRUCK, THEN UPRIGHT AGAIN. Column 1 is struck, the eyes narrowed to dark slits, the mouth open. Column 4 is at rest.",
          "thrown back the furthest, the eyes and the open mouth as in column 1: the head and the chest bent back to the RIGHT in one piece, the front foot off the ground with its toes up, the rear foot flat, the fist at the LEFT flung up before the jaw, the other arm flung away from the body to the RIGHT.",
          "almost upright, both feet flat. It does NOT have the face of column 1: it has the face of column 4, the crystals down over the brow, the dark mask with both cyan eyes glowing, the mouth shut. Both arms are coming down to the sides, the fists a little higher and further from the body than in column 4.",
        ],
      ],
      most: "No new frame, a raised fist included, is taller than column 1 of row 1.",
    },
  });
})();
