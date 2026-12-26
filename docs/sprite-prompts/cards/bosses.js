// Load order: after common.js and foe.js. The bosses' and the giant's cards.
(() => {
  const P = window.SPRITE_PACK;
  const { MAP, SHEETS, TROLL_BATTLE, foeCards } = P;

  // As fine as the hero beside them in battle, some 3 screen px an art pixel.
  // The GLACIER GOLEM's sheet came fine already, on no lattice of art pixels.
  const BOSS = { group: "보스·거인", boss: true, fine: 64, coarse: true };

  const bosses = [
    {
      ...BOSS,
      id: "king",
      ko: "킹 슬라임 (동굴 보스)",
      en: "KING SLIME",
      have: `${SHEETS}king-slime.png`,
      h: 280,
      bg: "#00FF00",
      body: "jelly",
      size: { battle: 270, map: 160 },
      largest: "the lunge, its body stretched long",
      look: "a huge royal-blue slime king: a glossy jelly dome with a wobbly drooping rim, two big black oval eyes, a white shine on top, a small gold crown set with a blue gem",
      plan: "A jelly blob only: no arms, no legs, no body, no neck, no clothes, no cape; the crown sits right on the jelly.",
      kept: "the crown, the two eyes and the white shine",
      loose: "the crown",
      manner:
        "A slow, heavy hop: the great dome sags and swells, the crown never leaves its top.",
      blow: {
        charge:
          "squashed flat and wide, the eyes narrowed under angry brows, gathering itself",
        lunge:
          "heaved off the ground, the body stretched long and low to the LEFT, the rim streaming behind",
        attack:
          "the body slam: the front of the dome crushed down on the hero's side, bulging forward to the LEFT, the back of the rim still up",
        recover:
          "spread low and wide where it fell, the crown tipped forward, the dome starting to round up again",
      },
      hurt: "struck: the dome dented in from the left and bulging out to the right, the crown knocked askew, eyes squeezed shut",
      fix: "the body flying through the air (its attack frame) is the lunge here and the attack is its landing",
      rage: "swollen up tall, the eyes slanted and angry, the rim flared wide",
      note: {
        battle:
          "몸을 던지는 그림은 이제 lunge 이고 attack 은 내려찍은 순간이라, 지금 시트의 attack 과 다릅니다. 왕관이 열두 칸 모두에서 같은 크기인지 봅니다.",
        map: "지금은 옆 그림 한 장을 통통 튀게 옮깁니다. 새 시트는 튀는 동작이 그림에 들어 있습니다. 왕관이 젤리에서 떨어지지 않는지 봅니다.",
      },
    },
    // Its raised club is what its battle's ratio is held to (TROLL_BATTLE);
    // on a map it stands at the bosses' own
    {
      ...BOSS,
      id: "troll",
      ko: "트롤 킹 (마을 거인)",
      en: "TROLL KING",
      have: `${SHEETS}troll-king.png`,
      h: 360,
      battle: TROLL_BATTLE,
      map: MAP,
      bg: "#0000FF",
      body: "biped",
      size: { battle: 250, map: 200 },
      largest: "the charge, its club over its head",
      look: "a hulking green troll king: olive-green skin with darker mossy patches, a small gold crown, red eyes under heavy brows, tusks, long arms, a ragged brown loincloth, a big wooden club in one hand",
      plan: "A hunched giant on two legs with long arms reaching to the knees. The weapon is a wooden club, not a hammer.",
      kept: "the head, the crown, the tusks and the club",
      loose: "the ragged hem of the loincloth",
      manner:
        "A slow, heavy tread: hunched, the shoulders rolling over the leg that bears the weight, the club hanging low in the same hand in every frame, the free arm swinging against the step.",
      held: "The club is in its right hand: on the LEFT of the picture seen from the front, on the RIGHT seen from behind, on the FAR side in side view.",
      blow: {
        charge:
          "leaning back, the club raised high behind the head with both hands",
        lunge:
          "striding in, the front leg reaching, the chest thrown forward, the club still up behind the head",
        attack:
          "the club smashed down in front to the LEFT with both hands, its head on the ground line, the back bent over it",
        recover:
          "still bent over, the club dragged back along the ground line, the head coming up to glare at the hero",
      },
      fix: "the ground does not break under the club: no splinters, stones or cracks are drawn",
      rage: "the head thrown forward in a roar, the mouth wide open over the tusks, the arms spread, the club out to the side",
      note: {
        battle:
          "거인은 이 하나뿐입니다. 지금 전투 배율 20/37 은 치켜든 곤봉이 적 창에 들어가지 않게 잡은 값이니, 받은 charge 와 lunge 의 꼭대기를 다시 잽니다. 지금 attack 에 붙어 온 바닥 파편이 없는지도 봅니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지 봅니다.",
      },
    },
    {
      ...BOSS,
      id: "mossGolem",
      ko: "모스 골렘 (숲 보스)",
      en: "MOSS GOLEM",
      have: `${SHEETS}moss-golem.png`,
      h: 330,
      bg: "#0000FF",
      body: "biped",
      size: { battle: 270, map: 200 },
      largest: "the attack, its arm straight out",
      look: "a stone golem built of rounded beige-grey boulders, green moss growing over the head, shoulders and arms, dark deep-set eyes, huge fists, short thick legs, hunched forward",
      plan: "Made only of stacked boulders: no skin, no clothes, no weapon.",
      kept: "the head, the face, the two fists and the patches of moss",
      manner:
        "A slow, grinding tread: the boulders of the shoulders roll over the leg that bears the weight, the huge fists swing low beside the knees against the step.",
      blow: {
        charge:
          "the fist of the far arm (the one away from the viewer) drawn back high behind the head, the body twisted away to the right, the weight on the rear foot",
        lunge:
          "lumbering in, the front leg reaching, the shoulders thrown forward, the fist still cocked back",
        attack:
          "a straight punch, that same fist thrust out to the LEFT on a straight arm, the shoulder behind it, the front foot planted",
        recover:
          "the arm half drawn back, the body still leaning over the front foot, the other fist up on guard",
      },
      rage: "roaring, the mouth wide open, one fist shaken at the hero, the shoulders heaved up",
      // no neck to raise a head on, nor lids to open wide
      alert:
        "the hunched body drawn up a little, the face lifted, the two fists clenched",
      note: {
        battle:
          "주먹은 돌진하는 동안(charge, lunge) 뒤에 있다가 attack 에서만 뻗어야 합니다.",
        map: "다리가 짧고 굵어 걸음이 가장 안 읽히는 몸입니다. 무릎을 든 2열과 4열의 발이 땅에서 떨어졌는지 봅니다.",
      },
    },
    // Asked first as the MOSS GOLEM's twin in ice; it came with a body of its
    // own (its crystals, a masked face), so it is drawn from its own sheet
    {
      ...BOSS,
      id: "iceGolem",
      coarse: false,
      ko: "글레이셔 골렘 (설원 보스)",
      en: "GLACIER GOLEM",
      have: `${SHEETS}glacier-golem.png`,
      h: 330,
      bg: "#FF00FF",
      body: "biped",
      size: { battle: 280, map: 200 },
      largest: "the attack, its arm straight out",
      look: "an ice golem built of rounded pale-blue ice boulders, glowing cyan crystals growing over the head, shoulders and arms, bright eyes in a dark mask of a face, huge fists, short thick legs, hunched forward",
      plan: "Made only of stacked ice boulders and crystal: no skin, no clothes, no weapon.",
      kept: "the head, the masked face, the two fists and every crystal",
      manner:
        "A slow, stiff tread: the shoulders tip over the leg that bears the weight, the huge fists swing low beside the knees against the step, the crystals rigid.",
      blow: {
        charge:
          "the fist of the far arm (the one away from the viewer) raised high behind the head, the body twisted away to the right, the rear leg stretched back",
        lunge:
          "lumbering in, the front leg reaching, the shoulders thrown forward, the fist still up behind the head",
        attack:
          "a straight punch, that same fist thrust out to the LEFT on a straight arm, the shoulder behind it, the front foot planted",
        recover:
          "the arm half drawn back, the body still leaning over the front foot, the other fist up on guard",
      },
      rage: "the head thrust forward, the eyes wide and blazing, one fist shaken at the hero, the shoulders heaved up",
      alert:
        "the hunched body drawn up a little, the masked face lifted, the two fists clenched",
      note: {
        battle:
          "숨결은 눈 아래 가면에서 나오게 맞췄으니 받으면 그 자리를 다시 잽니다. 수정의 수와 자리가 칸마다 같은지도 봅니다.",
        map: "다리가 짧고 굵으니 무릎을 든 2열과 4열의 발이 땅에서 떨어졌는지, 수정의 수와 자리가 칸마다 같은지 봅니다.",
      },
    },
    // Its attack is its breath's pose, and its plain blow's too
    {
      ...BOSS,
      id: "flameDrake",
      ko: "플레임 드레이크 (화산 보스)",
      en: "FLAME DRAKE",
      have: `${SHEETS}flame-drake.png`,
      h: 310,
      bg: "#00FF00",
      body: "quadruped",
      size: { battle: 260, map: 190 },
      largest: "the charge, its wings raised and its tail out behind",
      look: "a fiery red-orange dragon on four legs: bat-like wings, swept-back horns, a spiky crest, a long tail with a spiked tip, a pale yellow-orange belly, a toothy snout",
      plan: "A four-legged dragon with wings: no human body, no rider, no armour.",
      kept: "the head, the horns, the crest and the belly",
      loose: "the tail and the wings' tips",
      manner:
        "A slow, prowling walk: the head low and level, the shoulders rolling, the wings half folded over the back and held there.",
      blow: {
        charge:
          "the head pulled back, the chest puffed out, the wings raised, the jaws shut",
        lunge:
          "springing forward off the hind legs, the neck reaching out low to the LEFT, the wings swept back, the jaws still shut",
        attack:
          "the head thrust forward to the LEFT, the jaws wide open and empty, the front feet planted",
        recover:
          "the neck drawing back, the jaws closing, the wings sinking half folded",
      },
      rage: "reared up in a roar, the jaws wide open and empty, one front claw raised, the wings spread",
      alert:
        "the head raised above the shoulders, the eyes narrowed, the jaws shut, the wings half open",
      note: {
        battle:
          "입에서 불이 나가는 연출은 게임이 그리니 attack 과 rage 의 입은 비어 있어야 합니다. 숨결이 나가는 입 자리는 받은 뒤 다시 잽니다.",
        map: "접은 날개가 칸마다 새로 그려지지 않고 같은 자리에 있는지 봅니다.",
      },
    },
  ].flatMap(foeCards);

  Object.assign(P, {
    bosses,
  });
})();
