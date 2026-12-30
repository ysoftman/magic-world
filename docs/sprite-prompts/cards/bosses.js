// Load order: after common.js and foe.js. The bosses' and the giant's cards.
(() => {
  const P = window.SPRITE_PACK;
  const { MAP, SHEETS, TROLL_BATTLE, foeCards } = P;

  // As fine as the hero beside them in battle, some 3 screen px an art pixel.
  const BOSS = { group: "보스·거인", boss: true, fine: 64 };

  const bosses = [
    {
      ...BOSS,
      id: "king",
      ko: "킹 슬라임 (동굴 보스)",
      en: "KING SLIME",
      have: `${SHEETS}king-slime.png`,
      done: {
        battle: "king-slime-battle.png",
        motion: "king-slime-motion-1.png",
        map: "king-slime-walk.png",
      },
      came: { map: "king-slime-walk-1.png" },
      h: 280,
      bg: "#00FF00",
      body: "jelly",
      gaps: "under a lifted rim",
      size: { battle: 225, map: 125 },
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
      fill: {
        who: "glossy royal-blue jelly dome: the wavy drooping hem with its paler blue edge, two plain upright black oval eyes, one white shine at the upper LEFT, the gold crown with its three points and its blue gems",
        exact:
          "One dome, one crown always the same size and sitting right on the jelly, two eyes; no mouth, no arms, no legs, no loose drops",
        blow: "LEAP",
        charge: "is pressed flat and wide, the eyes fierce",
        lunge:
          "springing out of the squash: the dome swelling up taller than column 1 and leaning to the LEFT, the hem half drawn in under it, its back edge just leaving the ground at the RIGHT, the crown tipping to the LEFT with it, both eyes seen",
        attack:
          "the moment it strikes, thrown forward to the LEFT, the front of the hem on the ground, the back of the dome flung up and out to the RIGHT, one eye seen",
        recover:
          "just after: the back of the dome dropped down again, the whole hem on the ground, the body low, long and heavy toward the LEFT, the crown rocking back, both eyes seen",
        hurt: "the eyes squeezed shut, the crown slid to the RIGHT",
        reel: "the dome rocked over to the LEFT past its middle, lopsided, its RIGHT side drawn up higher, the hem rippling unevenly, the crown slid to the LEFT with it",
        gather:
          "sunk low and dense, narrower than the flat shape of row 2, the hem drawn in under it, the crown pressed down to just over the eyes, the eyes fixed ahead",
        rage: "its rage, swollen up tall, the eyes fierce",
      },
      note: {
        battle:
          "왕관의 크기와 세 갈래가 칸마다 같은지, 왕관이 젤리에서 떨어지지 않았는지 봅니다. 지금 attack 은 눈이 하나만 보이는 그림이라 새 칸에는 눈 둘을 요청합니다.",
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
      done: {
        battle: "troll-king-battle.png",
        motion: "troll-king-motion-1.png",
        map: "troll-king-walk.png",
      },
      second: { motion: "troll-king-motion-2.png" },
      h: 360,
      battle: TROLL_BATTLE,
      map: MAP,
      bg: "#0000FF",
      body: "biped",
      size: { battle: 250, map: 165 },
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
      fill: {
        who: "hunched olive-green giant with darker mossy patches: the small gold crown on the bald head, red eyes under heavy brows, two white tusks standing up from the lower jaw, pointed ears, huge shoulders, long thick arms, the ragged brown loincloth, bare feet, the ribbed brown wooden club",
        exact:
          "One crown and one club, its thick end away from the hands; two arms, two hands, two legs",
        blow: "BLOW",
        charge: "has the club raised high behind the head in both hands",
        lunge:
          "striding in: the front leg reaching to the LEFT, the rear foot pushing off on its toes, the chest thrown forward, the club still high in both hands and just coming over the crown, the whole face clear below the arms, the teeth clenched, the loincloth blown back to the RIGHT",
        attack:
          "the moment it lands, bent low, the club driven down on the ground in front at the LEFT with both hands",
        recover:
          "just after the blow: still bent over the front foot, the club's thick end resting on the ground at the LEFT, both hands low on its grip, both feet flat, the back beginning to rise, the red eyes coming up",
        hurt: "the head thrown back, both eyes shut",
        reel: "a wide stance on two flat feet, the heavy body swaying back to the RIGHT, the empty arm held out to the RIGHT for balance, the club hanging low in the other hand at the LEFT, the jaw slack, the crown still on the head",
        gather:
          "crouched low over two bent knees, the shoulders heaped up round the lowered head, the empty fist on the ground at the RIGHT, the club held low at the LEFT, the red eyes fixed ahead from under the brows",
        rage: "a roar, the mouth wide open",
      },
      note: {
        battle:
          "거인은 이 하나뿐입니다. 쉴 때와 3행에서는 곤봉이 화면 왼쪽 손에만 있고, 2행에서만 두 손으로 쥡니다. 지금 전투 배율 20/37 은 치켜든 곤봉이 적 창에 들어가지 않게 잡은 값이니, 새 lunge 의 꼭대기를 잽니다. 지금 attack 에 붙어 있던 바닥 파편은 그림 1 에서 지웠습니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지(앞모습은 왼쪽, 뒷모습은 오른쪽, 옆모습은 먼 쪽 손), 뒷모습에서 머리가 어깨에 가려 왕관만 보이는지 봅니다.",
      },
    },
    {
      ...BOSS,
      id: "mossGolem",
      ko: "모스 골렘 (숲 보스)",
      en: "MOSS GOLEM",
      have: `${SHEETS}moss-golem.png`,
      done: {
        battle: "moss-golem-battle.png",
        motion: "moss-golem-motion-1.png",
        map: "moss-golem-walk.png",
      },
      h: 330,
      bg: "#0000FF",
      body: "biped",
      size: { battle: 270, map: 150 },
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
      fill: {
        who: "golem of rounded tan and grey boulders: bright green moss on the head, the shoulders, the forearm and the knees, the jutting stone brow over dark slanting eye hollows with a pale glint in each, huge round boulder fists, short thick legs with blunt stone toes",
        exact:
          "Two arms, two fists, two legs, no weapon; the moss in the same places; the fists are boulders, never smooth balls",
        blow: "PUNCH",
        charge:
          "has the body twisted away to the RIGHT, one fist drawn up behind the head and the other before the chest",
        lunge:
          "lumbering in: the front leg striding to the LEFT, the rear foot pushing off, the shoulders thrown forward, the punching fist coming over the top of the head with its elbow bent, on its way and not there yet, the other fist dropping back to the hip at the RIGHT",
        attack:
          "the moment the punch lands, that arm thrust out to the LEFT as high as the face, the other fist low at the RIGHT",
        recover:
          "just after the punch: the weight on the bent front leg, the punching arm half drawn back and sunk to the height of the chest at the LEFT, the other fist low at the RIGHT, the head coming up",
        hurt: "the eyes squeezed shut, the mouth a crooked crack",
        reel: "both feet flat and wide, the body swaying back to the RIGHT, one fist hanging low at the LEFT, the other arm swung out to the RIGHT for balance, the head tipped",
        gather:
          "crouched low on bent legs, both fists set on the ground before the feet, the head sunk between the shoulders, the mossy back a round mound above it, the glints of the eyes fixed ahead",
        rage: "a roar, the mouth wide open",
        face: "the face of row 1 again, both eye hollows open with their glints, no mouth",
      },
      note: {
        battle:
          "주먹은 lunge 에서 아직 뒤에서 넘어오는 중이고 attack 에서만 뻗어야 합니다. 1행에는 입이 없으니 reel 과 gather 에 입이 생기지 않았는지, 이끼의 자리가 칸마다 같은지 봅니다.",
        map: "다리가 짧고 굵어 걸음이 가장 안 읽히는 몸입니다. 뒷발을 뗀 3열과 6열, 무릎을 든 4열과 7열의 발이 땅에서 떨어졌는지, 이끼의 자리가 칸마다 같은지 봅니다.",
      },
    },
    // Asked first as the MOSS GOLEM's twin in ice; it came with a body of its
    // own (its crystals, a masked face), so it is drawn from its own sheet.
    // Struck, that sheet lost the mask and grew a mouth.
    {
      ...BOSS,
      id: "iceGolem",
      ko: "글레이셔 골렘 (설원 보스)",
      en: "GLACIER GOLEM",
      have: `${SHEETS}glacier-golem.png`,
      done: {
        battle: "glacier-golem-battle.png",
        motion: "glacier-golem-motion-1.png",
        map: "glacier-golem-walk.png",
      },
      second: { motion: "glacier-golem-motion-2.png" },
      h: 330,
      bg: "#FF00FF",
      body: "biped",
      size: { battle: 280, map: 160 },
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
      fill: {
        who: "ice golem: the body and limbs of pale blue boulders, the crown and the back of sharp bright cyan crystals at the same size, the dark slanted eye mask with glowing cyan eyes, crystals on the forearms, broad boulder fists",
        exact:
          "The same crystals on the crown, the back and the forearms in every frame; the fists are boulders, never smooth balls",
        blow: "PUNCH",
        charge: "has one fist raised high behind the head",
        lunge:
          "lunging in: the front leg striding to the LEFT, the rear foot pushing off, the body tipped forward, the fist coming over the shoulder, the elbow still bent, on its way and not there yet",
        attack: "the moment the punch lands, that arm thrust out to the LEFT",
        recover:
          "just after the punch: the weight on the bent front leg, the punching arm dropping and half drawn back, the other fist low, the head coming up",
        hurt: "its eye mask lost and a mouth open",
        reel: "still wearing the mask, the feet wide, the body swaying back to the RIGHT, one arm flung out to the RIGHT for balance, the other hanging low, the glow of the two eyes dimmed",
        gather:
          "crouched low, both fists on the ground, the head sunk between the shoulders, the crystals of the back uppermost, the eyes glowing",
        rage: "its rage",
        face: "the dark eye mask of row 1 on again, both cyan eyes glowing in it, and no mouth",
      },
      note: {
        battle:
          "시험으로 받은 한 장에서 reel 이 옆 칸(hurt)처럼 가면 없이 입이 벌어져 와서, 그 두 칸이 어느 얼굴인지 적는 줄을 보탰습니다. 숨결은 눈 아래 가면에서 나오게 맞췄으니 넣을 때 그 자리를 다시 잽니다. 수정의 수와 자리가 칸마다 같은지도 봅니다.",
        map: "다리가 짧고 굵으니 뒷발을 뗀 3열과 6열, 무릎을 든 4열과 7열의 발이 땅에서 떨어졌는지, 수정의 수와 자리가 칸마다 같은지 봅니다.",
      },
    },
    // Its attack is its breath's pose, and its plain blow's too. At
    // rest it came on three legs, one hind leg left out. Its map sheet is put
    // together of the one that came (scripts/flame-drake-walk-sheet.py).
    {
      ...BOSS,
      id: "flameDrake",
      ko: "플레임 드레이크 (화산 보스)",
      en: "FLAME DRAKE",
      have: `${SHEETS}flame-drake.png`,
      done: {
        battle: "flame-drake-battle.png",
        motion: "flame-drake-motion-1.png",
        map: "flame-drake-walk.png",
      },
      second: { motion: "flame-drake-motion-2.png" },
      came: { map: "flame-drake-walk-1.png" },
      h: 310,
      bg: "#00FF00",
      body: "quadruped",
      gaps: "between its wings, between its legs",
      size: { battle: 260, map: 135 },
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
        back: "the back of the head rises in the middle, the two horns in a V, short spikes down the neck and the back, no face. A half-folded wing stands out on each side, both alike; the tail leaves the rump and curls low to the RIGHT, its arrowhead up beside the hip, clear of both hind feet. The forefeet show between them.",
        side: "the head is on the LEFT, both horns swept back to the RIGHT. The NEAR wing rises half folded from the shoulder, its top joint level with the horns, its points over the back, only an edge of the FAR one behind the neck; the tail runs out low to the RIGHT, its arrowhead curled up.",
      },
      fill: {
        who: "red-orange dragon: two long brown horns swept back, a short spike over the snout, the spiky crest and jaw frill, a white angry eye, the banded pale yellow throat and belly, one bat wing with dark red skin on the back, thick feet with pale claws, the long tail curling up at the RIGHT to its red arrowhead",
        exact:
          "One head, two long horns, one wing, one tail, feet only as many as the frames beside it show; the open mouth is empty, no fire, no smoke",
        feet: "the same three feet as in columns 1 and 3 flat on the same spots",
        blow: "BITE",
        charge: "has the neck drawn up high, the mouth shut, the wing raised",
        lunge:
          "striking: the neck tipping forward and reaching to the LEFT, the head half way down to its height in column 3, the jaws just parting, the shoulders leaning over the front feet, the wing swept back, the tail stretching out behind",
        attack:
          "the bite, the head thrust forward to the LEFT, the jaws wide open, the feet on the ground",
        recover:
          "just after the bite: the jaws shut, the head sunk low, the neck drawing back into its curve, the weight rocking back onto the hind legs, the wing sinking half folded, the tail low",
        hurt: "the eye shut, the teeth gritted, one front foot jerked up",
        reel: "every foot down again, set unevenly, the neck swayed back to the RIGHT over the body, the head tilted, the wing thrown out for balance, the tail swung low",
        gather:
          "crouched low, the belly near the ground, the neck drawn in, the head down before the chest, the wing folded close on the back, the tail laid low at the RIGHT, the mouth shut, the eye fixed ahead",
        rage: "a roar, one front claw raised",
        face: "the face of row 1 again, the white eye open",
      },
      note: {
        battle:
          "입에서 불이 나가는 연출은 게임이 그리니 입은 비어 있어야 합니다. 숨결이 나가는 입 자리는 넣을 때 다시 잽니다. 지금 그림은 쉴 때 날개 하나와 발 셋만 보이고(먼 뒷발은 가려짐), 네 발을 요청하면 숨마다 발이 깜빡이므로 1행은 보이는 발 셋 그대로 요청합니다.",
        map: "접은 날개가 칸마다 새로 그려지지 않고 같은 자리에 있는지, 뒷모습의 꼬리가 뒷다리를 가리지 않는지 봅니다.",
      },
    },
  ].flatMap(foeCards);

  Object.assign(P, {
    bosses,
  });
})();
