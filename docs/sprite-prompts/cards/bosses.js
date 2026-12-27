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
      gaps: "under a lifted rim",
      size: { battle: 225, map: 125 },
      largest: "the lunge, its body stretched long",
      look: "a huge royal-blue slime king: a glossy jelly dome with a wobbly drooping rim, two big black oval eyes, a white shine on top, a small gold crown set with a blue gem",
      same: "royal-blue jelly dome, wavy drooping rim with its paler blue edge, two tall black oval eyes, white shine, and gold crown with its three points (the middle one the tallest) and its blue gems, one big between two tiny",
      plan: "A jelly blob only: no arms, no legs, no body, no neck, no clothes, no cape; the crown sits right on the jelly.",
      kept: "the crown, the two eyes and the white shine",
      loose: "the crown",
      manner:
        "A slow, heavy hop: the great dome sags and swells, the crown never leaves its top.",
      // the crown and its gems are drawn alike from every side, its received
      // back view too
      seen: {
        what: "the crown, the two eyes and the wavy rim",
        front:
          "the crown sits on the middle of the dome's top, its big gem in the middle; the two eyes are level and alike, one on each side of the middle, halfway up the dome under it. The white shine is at the upper LEFT, and the rim droops in even waves from side to side.",
        back: "the same crown sits on the middle of the top, as large as from the front, and the white shine is at the upper LEFT. The dome under it is bare jelly, no eyes and no mouth, down to the same wavy rim.",
        side: "both eyes are on the LEFT half of the dome, the farther one close to its edge, and the RIGHT half is bare jelly. The crown sits on the middle of the top, the white shine beside it on the LEFT; the wavy rim runs all along the base.",
      },
      blow: {
        charge:
          "squashed flat and wide, about two thirds of its height at rest, the whole rim pressed to the ground, the bulk of the jelly drawn back to the right, the eyes narrowed under angry brows and fixed on the hero, the crown sunk low with the top, gathering itself",
        lunge:
          "heaved off the ground, the body stretched long and low to the LEFT, the face at its front end, the eyes wide open, the back of the dome drawn out long to the right, the rim streaming behind it in one piece, the crown tipped back but pressed to the jelly",
        attack:
          "the body slammed down, the front of the dome crushed on the hero's side and bulging forward to the LEFT, the front of the rim squeezed flat on the ground, the back of the rim still up in the air behind, the eyes slanted and angry, the crown jolted forward over them",
        recover:
          "spread low and wide where it fell, the whole rim on the ground again, the middle of the dome starting to round up, the eyes half shut, the crown tipped forward, the back of the rim the last to settle",
      },
      hurt: "struck: the dome dented in deep from the left and bulging out to the right, the rim curled up off the ground on the left, the eyes squeezed shut to two creases, the crown knocked askew to the right, one side of it still on the jelly",
      reel: "wobbling back upright, the dent filled out, the bulge rolled over to the left, the whole rim down again, one eye open and the other still shut, the crown crooked on the top",
      gather:
        "sunk low and dense, the rim pulled in tight all round, the sides of the dome steep, the eyes narrowed under level brows, the crown straight again on the middle of the top",
      fix: "the body flying through the air (its attack frame) is the lunge here and the attack is its landing",
      rage: "swollen up tall, the sides of the dome tight and bulging, the eyes slanted and angry under thick brows, the rim flared wide and its waves standing out stiff, the crown riding high and straight on the top",
      note: {
        battle:
          "몸을 던지는 그림은 이제 lunge 이고 attack 은 내려찍은 순간이라, 지금 시트의 attack 과 다릅니다. 왕관이 열두 칸 모두에서 같은 크기인지 봅니다.",
        map: "지금은 받은 그림을 눌렀다 늘인 네 칸으로 튑니다. 새 시트는 튀는 동작이 그림에 들어 있습니다. 왕관이 젤리에서 떨어지지 않는지, 스물여덟 칸 모두에서 같은 크기인지 봅니다.",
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
      size: { battle: 250, map: 165 },
      largest: "the charge, its club over its head",
      look: "a hulking green troll king: olive-green skin with darker mossy patches, a small gold crown, red eyes under heavy brows, tusks, long arms, a ragged brown loincloth, a big wooden club in one hand",
      same: "olive-green skin with its darker mossy patches, bald head sunk before the shoulders, small gold crown with its short points, heavy brows, red eyes, two tusks standing up from the lower jaw, pointed ears, long thick arms, ragged brown loincloth, bare feet and big ribbed wooden club",
      plan: "A hunched giant on two legs with long arms reaching to the knees. The weapon is a wooden club, not a hammer.",
      kept: "the head, the crown, the tusks and the club",
      loose: "the ragged hem of the loincloth",
      manner:
        "A slow, heavy tread: hunched, the shoulders rolling over the leg that bears the weight, the club held low in the same hand in every frame, its thick head up, the free arm swinging against the step.",
      seen: {
        what: "the club, the crown and the loincloth",
        front:
          "the head hangs low before the hunched shoulders, the crown on the middle of its bald top, an ear out to each side, a tusk at each corner of the mouth. The club is in the fist on the LEFT, low beside the knee, its thick head up and out to the LEFT, clear of the leg; the fist on the RIGHT is empty.",
        back: "the shoulders hide the head: only the crown stands above the middle of them, no face, ears or tusks. The club is in the fist on the RIGHT, its thick head up and out to the RIGHT past the forearm; the fist on the LEFT is empty, the loincloth short across the rump.",
        side: "the head hangs forward on the LEFT, lower than the hump of the shoulders, one ear and both tusks seen. The club is in the FAR hand, low ahead of the body, its thick head up and out to the LEFT, no higher than the belly; the NEAR fist is empty and reaches the knee.",
      },
      rest: {
        alert:
          "the hunched back heaved up, leaning back to the RIGHT, the jaw dropped; the NEAR foot a step back, the club still low",
        alert2:
          "crouched over the NEAR foot, the FAR leg back on its toes, the head thrust LEFT, the NEAR arm drawn back, teeth bared",
      },
      blow: {
        charge:
          "leaning back with the weight on the bent rear foot, the front foot flat ahead of it, the club raised high behind the head with both hands, an elbow on each side of the face, the belly stretched, the red eyes glaring at the hero from under the arms, the teeth clenched",
        lunge:
          "striding in, the front leg reaching with its foot about to come down, the rear foot pushing off on its toes, the chest thrown forward, the club still up behind the head in both hands, the mouth opening in a snarl, the loincloth swung back",
        attack:
          "the club smashed down in front to the LEFT with both hands, its head on the ground line, both arms straight, the front foot planted and its knee bent deep, the back bent over the club, the crown low, the jaw clenched, the hem of the loincloth thrown forward",
        recover:
          "still bent over the front foot, the club dragged back along the ground line in the far hand, the near hand let go of it and braced on the knee, the head coming up to glare at the hero, the loincloth hanging straight again",
      },
      hurt: "struck: the head and chest thrown back to the right, the weight on the rear heel, the toes of the front foot lifted, the eyes squeezed shut, the jaw hanging open between the tusks, the near arm flung up, the club swung low in the far hand, the crown still on the head",
      reel: "swaying back upright, both feet flat again, the shoulders still behind the hips, one red eye open and the other shut, the jaw closing, the near arm dropping, the club hanging low",
      gather:
        "sunk into a crouch over both feet, the knees apart, the shoulders heaped up around the lowered head, the knuckles of the near fist on the ground, the club low on the far side",
      fix: "the ground does not break under the club: no splinters, stones or cracks are drawn",
      rage: "the head thrown forward in a roar, the mouth wide open over the tusks, the eyes blazing under the brow, the arms spread wide, the club out to the side in the far hand, the near fist clenched, both feet planted wide, the loincloth swung out",
      note: {
        battle:
          "거인은 이 하나뿐입니다. 지금 전투 배율 20/37 은 치켜든 곤봉이 적 창에 들어가지 않게 잡은 값이니, 받은 charge 와 lunge 의 꼭대기를 다시 잽니다. 지금 attack 에 붙어 온 바닥 파편이 없는지도 봅니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지(앞모습은 왼쪽, 뒷모습은 오른쪽, 옆모습은 먼 쪽 손), 뒷모습에서 머리가 어깨에 가려 왕관만 보이는지 봅니다.",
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
      size: { battle: 270, map: 150 },
      largest: "the attack, its arm straight out",
      look: "a stone golem built of rounded beige-grey boulders, green moss growing over the head, shoulders and arms, dark deep-set eyes, huge fists, short thick legs, hunched forward",
      same: "rounded beige-grey boulders, green moss on the head, shoulders, arms and knees, jutting stone brow, dark slanting eye hollows with a pale glint in each, huge round fists, short thick legs and blunt stone toes",
      plan: "Made only of stacked boulders: no skin, no clothes, no weapon.",
      kept: "the head, the face, the two fists and the patches of moss",
      manner:
        "A slow, grinding tread: the boulders of the shoulders roll over the leg that bears the weight, the huge fists swing low beside the knees against the step.",
      seen: {
        what: "the moss, the face and the two fists",
        front:
          "the head sits low between the shoulders, moss on its top, the bare brow over two dark eye hollows, no mouth seen. The largest patch of moss is on the forearm on the RIGHT, just above the fist, small ones on the upper arm and the knee on the LEFT; both fists stay as low as the knees.",
        back: "the head is one small boulder, moss on its RIGHT half, no face. The stone back has three patches of moss: a wide one high up and one low down, both RIGHT of the middle, and one under the shoulder on the LEFT; a little is on the outside of each arm.",
        side: "the face is on the LEFT, both eye hollows seen, the moss running from the top of the head down behind it to the NEAR shoulder. The largest patch is on the NEAR forearm, just above the fist; of the FAR arm the fist shows past the body, as large and as low.",
      },
      // no neck to raise a head on, nor lids to shut
      rest: {
        blink:
          "the same in every line, only the pale glints gone out in the two dark eye hollows",
        notice:
          "the face just lifted to the LEFT, the glints in the eye hollows larger, both fists held off the sides, both feet flat",
        alert:
          "drawn up, leaning back to the RIGHT, the face lifted; the NEAR foot a step back, both fists clenched and held out",
        alert2:
          "crouched over the NEAR foot, the FAR leg back on its toes, the face thrust LEFT, the NEAR fist back, the FAR one up",
      },
      blow: {
        charge:
          "the body twisted away to the right with the weight on the bent rear foot, the front foot flat ahead of it, the fist of the far arm (the one away from the viewer) drawn back high behind the head, the near fist up before the chest, the chin tucked in, the eye hollows narrowed on the hero",
        lunge:
          "lumbering in, the front leg reaching with its foot about to come down, the rear foot pushing off on its toes, the shoulders thrown forward, the far fist still cocked back behind the head, the near arm swung back for balance, the jaw set",
        attack:
          "a straight punch, that same far fist thrust out to the LEFT on a straight arm as high as the face, the shoulder behind it, the front foot planted with all the weight on it, the rear leg stretched out behind, the near fist pulled back to the hip, the brow low",
        recover:
          "the punching arm half drawn back with its elbow bent, the body still leaning over the front foot, the near fist up on guard before the chest, the rear foot dragged in behind, the head sunk between the shoulders, the eye hollows on the hero",
      },
      hurt: "struck: the head and shoulders knocked back to the right, the weight on the rear heel, the toes of the front foot lifted, the eye hollows squeezed to two dark creases, the mouth a crooked crack, the far fist flung up beside the jaw, the near one swinging out behind, every boulder still in its place",
      reel: "rocking back upright, both feet flat again, the head still tipped to the right, the glint back in one eye hollow and the other still a crease, the two fists dropping to the sides",
      gather:
        "crouched low on bent legs, both fists set on the ground before the feet, the head sunk between the shoulders, the mossy back a round mound above it",
      rage: "roaring, the head thrust up and forward, the mouth wide open and dark with a small stone fang at each corner, one fist shaken at the hero, the other clenched at the hip, the shoulders heaved up, both feet planted wide",
      note: {
        battle:
          "주먹은 돌진하는 동안(charge, lunge) 뒤에 있다가 attack 에서만 뻗어야 합니다.",
        map: "다리가 짧고 굵어 걸음이 가장 안 읽히는 몸입니다. 뒷발을 뗀 3열과 6열, 무릎을 든 4열과 7열의 발이 땅에서 떨어졌는지, 이끼의 자리가 칸마다 같은지 봅니다.",
      },
    },
    // Asked first as the MOSS GOLEM's twin in ice; it came with a body of its
    // own (its crystals, a masked face), so it is drawn from its own sheet.
    // Struck, that sheet lost the mask and grew a mouth.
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
      size: { battle: 280, map: 160 },
      largest: "the attack, its arm straight out",
      look: "an ice golem built of rounded pale-blue ice boulders, glowing cyan crystals growing over the head, shoulders and arms, bright eyes in a dark mask of a face, huge fists, short thick legs, hunched forward",
      same: "rounded pale-blue ice boulders, tall crystal on the head with the fan of smaller ones round it, black mask with two slanting cyan eyes, jaw of pale facets, crystals on both shoulders, both forearms and the back, huge fists, short thick legs and blunt toes",
      plan: "Made only of stacked ice boulders and crystal: no skin, no clothes, no weapon.",
      kept: "the head, the masked face, the two fists and every crystal",
      manner:
        "A slow, stiff tread: the shoulders tip over the leg that bears the weight, the huge fists swing low beside the knees against the step, the crystals rigid.",
      seen: {
        what: "the crystals, the masked face and the two fists",
        front:
          "the tallest crystal stands straight up on the middle of the head, smaller ones fanned out on both sides and down to a point between the eyes; under them the black mask and the pale jaw, no mouth. A cluster stands on each shoulder and two crystals on the outside of each forearm, both sides alike.",
        back: "three large crystals cover the middle of the back, two side by side and one lower between them, the tallest of the head behind them. A cluster stands on each shoulder and one long crystal along each forearm, both sides alike; no mask, eyes or jaw.",
        side: "the face is on the LEFT, both eyes seen in the mask, the tallest crystal upright on the head, a ridge of them behind it down to the back. The NEAR shoulder has its whole cluster, the NEAR forearm two crystals on its RIGHT edge; of the FAR side only the crystals' tips and the fist show.",
      },
      // no neck to raise a head on, nor lids to shut
      rest: {
        blink:
          "the same in every line, only the two cyan eyes gone out, the mask left all black",
        notice:
          "the masked face just lifted to the LEFT, the cyan eyes wider, both fists held off the sides, both feet flat",
        alert:
          "drawn up, leaning back to the RIGHT, the eyes at their widest; the NEAR foot a step back, both fists held out",
        alert2:
          "crouched over the NEAR foot, the FAR leg back on its toes, the mask thrust LEFT, the NEAR fist back, the FAR one up",
      },
      blow: {
        charge:
          "the fist of the far arm (the one away from the viewer) raised high behind the head, the body twisted away to the right over the bent front knee, the rear leg stretched back with its foot flat, the near fist low before the belly, the masked face down, the eyes narrowed on the hero",
        lunge:
          "lumbering in, the front leg reaching with its foot about to come down, the rear foot pushing off on its toes, the shoulders thrown forward, the far fist still up behind the head, the near arm swung back stiffly, the crystals rigid",
        attack:
          "a straight punch, that same far fist thrust out to the LEFT on a straight arm as high as the face, the shoulder behind it, the front foot planted with all the weight on it, the rear leg stretched out behind, the near fist pulled back to the hip, the eyes wide in the mask",
        recover:
          "the punching arm half drawn back with its elbow bent, the body still leaning over the front foot, the near fist up on guard before the chest, the rear foot dragged in behind, the masked face low between the shoulders, the eyes on the hero",
      },
      hurt: "struck: the head and shoulders knocked back to the right, the weight on the rear foot, the toes of the front foot lifted, the two eyes squeezed to thin slits in the mask, the far fist flung up beside the jaw, the near one swinging out behind, every crystal whole and in its place",
      reel: "rocking back upright, both feet flat again, the head still tipped to the right, one cyan eye open and the other still a slit, the two fists dropping to the sides",
      gather:
        "crouched low on bent legs, both fists set on the ground before the feet, the masked face sunk between the shoulders, the crystals of the back standing up above it",
      fix: "the black mask and the crystals over the brow stay on the face when it is struck, and no mouth opens in the jaw in any frame",
      rage: "the head thrust forward, the eyes wide and blazing in the mask, one fist shaken at the hero, the other clenched at the hip, the shoulders heaved up with their crystals, both feet planted wide",
      note: {
        battle:
          "숨결은 눈 아래 가면에서 나오게 맞췄으니 받으면 그 자리를 다시 잽니다. 수정의 수와 자리가 칸마다 같은지도 봅니다. 지금 시트의 hurt 는 가면이 사라지고 입이 벌어져 왔으니 맞는 칸에도 가면이 있는지 봅니다.",
        map: "다리가 짧고 굵으니 뒷발을 뗀 3열과 6열, 무릎을 든 4열과 7열의 발이 땅에서 떨어졌는지, 수정의 수와 자리가 칸마다 같은지 봅니다.",
      },
    },
    // Its attack is its breath's pose, and its plain blow's too. At
    // rest it came on three legs, one hind leg left out.
    {
      ...BOSS,
      id: "flameDrake",
      ko: "플레임 드레이크 (화산 보스)",
      en: "FLAME DRAKE",
      have: `${SHEETS}flame-drake.png`,
      h: 310,
      bg: "#00FF00",
      body: "quadruped",
      gaps: "between its wings, between its legs",
      size: { battle: 260, map: 135 },
      largest: "the charge, its wings raised and its tail out behind",
      look: "a fiery red-orange dragon on four legs: bat-like wings, swept-back horns, a spiky crest, a long tail with a spiked tip, a pale yellow-orange belly, a toothy snout",
      same: "red-orange scales, pale yellow-orange belly plates, two long swept-back brown horns, short spike over the snout, spiky crest and jaw frill, angry eyes, toothy snout, two bat-like wings, pale claws and long tail with its arrowhead tip",
      plan: "A four-legged dragon with wings: no human body, no rider, no armour.",
      kept: "the head, the horns, the crest and the belly",
      loose: "the tail and the wings' tips",
      manner:
        "A slow, prowling walk: the head low and level, the shoulders rolling, the wings half folded over the back and held there.",
      seen: {
        what: "the wings, the horns and the tail",
        front:
          "the head is low before the chest, both eyes seen, the two long horns in a V behind them; the belly plates run down the chest between the forelegs. A half-folded wing stands out on each side, both alike, its top joint as high as the roots of the horns; the tail is hidden behind the body.",
        back: "the back of the head rises in the middle, the two horns in a V, short spikes down the neck and the back, no face. A half-folded wing stands out on each side, both alike; the tail leaves the rump and curls low to the RIGHT, its arrowhead up beside the hip, clear of both hind feet.",
        side: "the head is on the LEFT, both horns swept back to the RIGHT. The NEAR wing rises half folded from the shoulder, its top joint level with the horns, its points over the back, only an edge of the FAR one behind the neck; the tail runs out low to the RIGHT, its arrowhead curled up.",
      },
      blow: {
        charge:
          "the head pulled back high on a curved neck, the chest puffed out and its belly plates showing, the weight on the haunches, all four feet on the ground, the wings raised, the jaws shut, the eyes narrowed on the hero, the tail out behind with its arrowhead up",
        lunge:
          "springing forward off the hind legs, both forefeet off the ground and reaching, the neck reaching out low to the LEFT, the jaws still shut, the wings swept back along the body, the tail trailing straight behind",
        attack:
          "the head thrust forward to the LEFT on a straight neck, the jaws wide open and empty, all the teeth bared, the front feet planted wide with the weight on them, the wings flung up and back, the tail whipped up behind",
        recover:
          "the neck drawing back into its curve, the jaws closing, the weight rocking back onto the hind legs, the wings sinking half folded, the tail swinging down last",
      },
      hurt: "struck: the head and neck thrown back to the right, the eyes squeezed shut, the jaws clenched, the weight on the hind legs, one forefoot jerked off the ground, the wings half shut, the tail curled in low",
      reel: "the neck swaying back over the chest, one eye open and the other shut, the lifted forefoot down again, the wings half open for balance, the tail uncurling",
      gather:
        "crouched low over all four feet, the belly near the ground, the neck drawn in, the head down between the shoulders, the wings folded tight on the back, the tail low along the ground behind",
      fix: "all four legs are seen at rest, the two far ones a shade darker, never three",
      rage: "reared up in a roar, the jaws wide open and empty, one front claw raised, the other forefoot and the hind feet on the ground, the neck arched, the crest on end, the wings spread, the tail lashed up behind",
      note: {
        battle:
          "입에서 불이 나가는 연출은 게임이 그리니 attack 과 rage 의 입은 비어 있어야 합니다. 숨결이 나가는 입 자리는 받은 뒤 다시 잽니다. 지금 시트의 idle 은 뒷다리 하나가 빠져 세 다리로 왔으니 네 다리가 다 보이는지도 봅니다.",
        map: "접은 날개가 칸마다 새로 그려지지 않고 같은 자리에 있는지, 뒷모습의 꼬리가 뒷다리를 가리지 않는지 봅니다.",
      },
    },
  ].flatMap(foeCards);

  Object.assign(P, {
    bosses,
  });
})();
