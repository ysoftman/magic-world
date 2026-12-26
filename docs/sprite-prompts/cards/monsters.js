// Load order: after common.js and foe.js, before variants.js. The ordinary
// monsters' cards, two each (foe.js foeCards says what a field is).
(() => {
  const P = window.SPRITE_PACK;
  const {
    BAT_BATTLE,
    FIRE_IMP_BATTLE,
    FROST_MOTH_BATTLE,
    GOBLIN_BATTLE,
    LIKE,
    MONSTER,
    ORC_BATTLE,
    SALAMANDER_BATTLE,
    SHEETS,
    SLIME_BATTLE,
    SPIDER_BATTLE,
    WASP_BATTLE,
    WISP_BATTLE,
    WOLF_BATTLE,
    YETI_BATTLE,
    foeCards,
  } = P;

  // A variant takes its kind's lines (variants.js, foe.js recoloured), so a
  // colour, or a part the variant has not (the GOBLIN's fur collar, the FROST
  // MOTH's eyespots), is named in `look` only.
  // The blows, by how the game plays them (src/foePoses.ts `blow`): a weapon
  // or a pair of fists stays up through the lunge and falls in the attack
  // ("contact": GOBLIN, ORC, YETI); the others throw the body ("leap"), so the
  // leap their present sheets drew as the attack is the lunge here, and the
  // attack is its landing.
  // `held` goes by the view and not by the row: row 4 of a map sheet has all
  // three views. `alert` is written where the common line does not fit: eyes
  // that are narrow or a visor, a body with no neck to raise a head on.
  const data = [
    // Its charge, hurt and rage came with lumps at the rim like hands and
    // feet, its side view split like two feet
    {
      ...MONSTER,
      id: "slime",
      ko: "슬라임 (동굴)",
      en: "SLIME",
      have: LIKE.slime.src,
      h: LIKE.slime.h,
      battle: SLIME_BATTLE,
      bg: "#FF00FF",
      body: "jelly",
      fine: 44,
      size: { battle: 220, map: 170 },
      largest: "the lunge, its body stretched long",
      look: "a green jelly slime shaped like a drop with a pointed tip, a glossy white shine, two big black oval eyes, a darker green base",
      plan: "A jelly blob only, its rim one smooth round line: no arms, no legs, no feet, no tail, no clothes.",
      kept: "the two eyes and the glossy shine",
      loose: "the pointed tip",
      manner: "A light, springy hop.",
      blow: {
        charge: "squashed flat and wide, the tip laid back, about to spring",
        lunge:
          "sprung off the ground, the body stretched long to the LEFT, the base trailing behind",
        attack:
          "the front of the body slammed down on the hero's side, bulging forward to the LEFT, the back end still up behind",
        recover:
          "sagged into a low heap, the tip flopped forward, starting to round up again",
      },
      hurt: "struck: the whole body dented in from the left and bulging out to the right, eyes squeezed shut",
      rage: "swollen up tall, the eyes slanted and angry",
      fix: "the body flying through the air (its attack frame) is the lunge here and the attack is its landing, and the rim never swells into lumps like hands or feet",
      note: {
        battle:
          "지금 배율은 전투 10/21 입니다. 몸을 던지는 그림은 이제 lunge 이고 attack 은 내려찍은 순간이라 지금 시트의 attack 과 다릅니다. 지금 시트는 charge·hurt·rage 의 밑단에 손발 같은 혹이 있으니 새 그림의 밑단이 매끈한지 봅니다.",
        map: "지금은 옆 그림 한 장을 통통 튀게 옮깁니다. 새 시트는 튀는 동작이 그림에 들어 있습니다. 지금 옆 그림은 밑단이 두 발처럼 갈라져 왔으니 밑단도 봅니다.",
      },
    },
    {
      ...MONSTER,
      id: "goblin",
      ko: "고블린 (동굴)",
      en: "GOBLIN",
      have: LIKE.goblin.src,
      h: LIKE.goblin.h,
      battle: GOBLIN_BATTLE,
      bg: "#0000FF",
      body: "biped",
      fine: 43,
      size: { battle: 240, map: 200 },
      largest: "the charge, its club over its head",
      look: "a small green goblin: big pointed ears, red eyes under angry brows, a smirk, a brown leather tunic and belt, bare feet, a wooden club in one hand",
      plan: "A small hunched humanoid, shorter than a child.",
      kept: "the head, the short tuft of hair on it, the face, the belt and the club",
      loose: "the ears and the tunic's rags",
      manner:
        "A sneaking scurry: hunched, the knees always bent, the club carried low in the same hand in every frame, the free arm swinging against the step.",
      held: "The club is in its right hand, held low in front of the body: on the LEFT of the picture seen from the front, on the RIGHT seen from behind, on the FAR side in side view, where the club's head shows ahead of the body.",
      blow: {
        charge:
          "leaning back on the rear foot, the club raised behind the head",
        lunge:
          "running in, the front leg reaching, the body thrown forward, the club still up behind the head",
        attack:
          "the club swung down in front to the LEFT, the arm straight, the front foot stamped down, the mouth open",
        recover:
          "bent low over the front foot, the club's head by the ground, the eyes coming back up to the hero",
      },
      rage: "leaning forward and roaring, the mouth wide open, the club shaken at the hero",
      note: {
        battle:
          "지금 배율은 전투 5/13 입니다. 곤봉은 charge 와 lunge 에서 머리 뒤에 있고 attack 에서만 내려와야 합니다. 지금 시트는 머리털이 charge 와 rage 에서 길어졌으니 모든 칸에서 같은지 봅니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지 봅니다.",
      },
    },
    // Its frames are packed about their whole spans (pack-sheets.py `flat`):
    // a wing's tip is no foot.
    {
      ...MONSTER,
      id: "bat",
      ko: "박쥐 (동굴)",
      en: "BAT",
      have: `${SHEETS}bat.png`,
      h: 220,
      battle: BAT_BATTLE,
      bg: "#00FF00",
      body: "wings",
      fine: 40,
      size: { battle: 210, map: 170 },
      largest: "the idle, its wings spread wide",
      look: "a purple bat: wide spread wings, a round furry body, pointed ears, yellow eyes, two small fangs",
      plan: "A bat: a round body between two wings, tiny feet, no arms, no human body.",
      kept: "the head, the eyes, the fangs, the body and the size of the two wings",
      loose: "the points of the ears and the tiny feet",
      manner:
        "A quick, fluttering flight: the two wings beat together, each a whole wing joined to its shoulder, and the feet hang tucked under the body.",
      blow: {
        charge:
          "the body pulled back to the right, the wings raised high, the jaws shut",
        lunge:
          "diving in headfirst to the LEFT, the body slanted down, the wings swept back along it, the jaws just opening",
        attack:
          "the head thrust out to the LEFT, the jaws wide open in the bite, the wings flung up and back",
        recover:
          "the jaws shut again, the head drawn back, the wings swept down and forward to brake",
      },
      hurt: "struck: the head and body thrown back to the right, the wings half shut, eyes squeezed shut",
      rage: "the wings spread to their widest, the jaws wide open in a screech",
      fix: "the far wing is a whole wing joined to its shoulder in every frame, never a stump beside the face",
      note: {
        battle:
          "지금 배율은 전투 1/3 입니다. 옛 그림보다 몸통이 통통하게 와서(머리와 몸이 날개폭의 2/5) 키가 아니라 날개폭과 맵 그림 크기로 맞췄습니다. 지금 시트의 attack 은 먼 쪽 날개가 얼굴 곁에서 끊겨 왔으니 두 날개가 모든 칸에서 온전한지 봅니다.",
        map: "날개를 치켜든 칸이 높아 서 있는 키를 작게 요청합니다. 날개 끝이 위아래 칸의 그림과 닿지 않았는지 봅니다.",
      },
    },
    // Its leap came drawn 25 sheet px off the row's feet line, and the packer
    // keeps it there (its top row on one ground line, `ground`).
    {
      ...MONSTER,
      id: "wolf",
      ko: "늑대 (마을 들판)",
      en: "WOLF",
      have: `${SHEETS}wolf.png`,
      h: 280,
      battle: WOLF_BATTLE,
      bg: "#00FF00",
      body: "quadruped",
      fine: 45,
      size: { battle: 280, map: 200 },
      largest: "the lunge, its body stretched long",
      look: "a grey wolf with a purple-blue tint: shaggy fur, a pale muzzle and chest, a black nose, narrowed yellow eyes, bared fangs, a bushy tail",
      plan: "A wolf on four legs: no human body, no clothes.",
      kept: "the head, the muzzle, the fangs, the paws, the thickness of the legs and the length of the tail",
      loose: "the tip of the tail, the mane and the chest fur",
      manner:
        "A low, steady prowl: the back level, the head carried a little below the shoulders, the tail held out behind.",
      held: "The tail is hidden behind the body seen from the front, held to the RIGHT and clear of both hind legs seen from behind, straight out behind to the RIGHT in side view.",
      blow: {
        charge:
          "crouched low over all four feet, the weight on the haunches, the head down, the hackles up, the teeth bared",
        lunge:
          "in the leap, all four feet off the ground, the body stretched long to the LEFT, the forelegs reaching, the jaws opening",
        attack:
          "the forefeet slammed down in front, the neck thrust out to the LEFT, the jaws wide open in the bite, the rump still high behind",
        recover:
          "the jaws shut, the weight rocking back onto the haunches, the head low, the eyes on the hero",
      },
      rage: "the forelegs planted wide, the hackles up, the jaws wide open in a snarl",
      alert:
        "the head raised above the shoulders, the ears pricked, the body tensed",
      fix: "the leap (its attack frame) is the lunge here and the attack is its landing, and at rest all four legs are seen, the two far ones a shade darker",
      note: {
        battle:
          "지금 배율은 전투 5/13 입니다(고블린과 같음). 길고 낮던 옛 그림과 달리 귀와 꼬리를 세우고 와서 키가 아니라 그려진 면적으로 맞췄습니다. 지금 시트의 도약(attack)은 땅에서 뜬 채로 와서 전투에서도 그만큼 떠서 덮칩니다. 새 시트에서는 그 도약이 lunge 이고 attack 은 앞발로 내려앉아 무는 순간입니다. idle 에 네 다리가 다 보이는지(지금은 먼 쪽 뒷다리가 없습니다), 그림 안쪽 틈이 배경과 같은 초록인지(지금 시트는 열두 곳에 다른 초록이 남았습니다) 봅니다.",
        map: "지금 시트는 전투에서 꼬리를 세우고 옆모습에서 뒤로 뻗어 왔는데, 맵은 뻗은 쪽으로 정했습니다. 뒷모습의 꼬리가 뒷다리를 가리지 않는지 봅니다.",
      },
    },
    // Its frames are packed about their whole spans, a row's on one line
    // (pack-sheets.py `flat` and `ground`): it stands on nothing.
    // Asked for two wings it came with four, and asked for a thrust of the
    // stinger with a bite, the stinger pointing away from the hero.
    {
      ...MONSTER,
      id: "wasp",
      ko: "말벌 (숲)",
      en: "WASP",
      have: `${SHEETS}wasp.png`,
      h: 290,
      battle: WASP_BATTLE,
      bg: "#00FF00",
      body: "wings",
      fine: 47,
      size: { battle: 270, map: 190 },
      largest: "the top of the wings' beat",
      look: "a chubby wasp: yellow and black striped body, big black visor eyes with a shine, short antennae, a stinger, pale blue veined wings drawn fully opaque",
      plan: "An insect: head, thorax and striped abdomen, six thin legs, four wings (a large one and a small one on each side); no human body.",
      kept: "the head, the eyes, the stripes of the abdomen, the stinger, the six legs and the size of the four wings",
      loose: "the antennae and the dangling legs",
      manner:
        "A hovering, darting flight: the head high and the stinger low, the large and the small wing of a side beating together as one.",
      blow: {
        charge:
          "the body drawn back and upright, the abdomen hanging straight down, the stinger pointing at the ground, the wings raised high",
        lunge:
          "darting in to the LEFT, the body tipped back, the abdomen swinging forward under it, the stinger pointing down and to the LEFT, the wings swept back",
        attack:
          "the abdomen bent under the body and thrust out in front, the stinger pointing LEFT at the hero, further LEFT than the head, the head held back, the mouth shut",
        recover:
          "the abdomen dropping back under the body, the stinger pointing down again, the wings spread wide to brake",
      },
      hurt: "struck: the head and body thrown back to the right, the antennae bent back, the wings half shut, eyes squeezed shut",
      rage: "the abdomen curled under, the wings raised high and wide, the mouth open, the eyes narrowed, their colour unchanged",
      alert: "the head up, the body tilted upright, the wings raised",
      fix: "it strikes with its stinger and not with its mouth: the stinger points LEFT at the hero in the attack, never away to the right as in the attack frame there",
      note: {
        battle:
          "지금 배율은 전투 10/29 입니다(옛 그림의 1.04배). 나는 몬스터는 커지는 만큼 위로만 자라 무리의 머리 위 판에 닿으므로 다른 몬스터보다 작게 넣었습니다. 지금 시트의 attack 은 입으로 물고 침이 뒤(오른쪽)를 향하니, 새 그림은 침이 영웅 쪽(왼쪽)을 향하는지 봅니다. STINGS 연타가 준비부터 타격까지를 되풀이하므로 charge, lunge, attack 이 이어지는지도 봅니다. 지금 시트는 날개 사이와 다리 사이 틈에 다른 초록이 남았으니 틈이 배경과 같은 초록인지 봅니다.",
        map: "날개는 한쪽에 큰 것과 작은 것 두 장씩 네 장입니다. 다리 여섯 개와 날개 네 장이 칸마다 같은지 봅니다.",
      },
    },
    // Its frames are packed about their whole spans (pack-sheets.py `flat`):
    // its raised front legs leave the back ones alone on the ground.
    {
      ...MONSTER,
      id: "spider",
      ko: "거미 (숲)",
      en: "SPIDER",
      have: `${SHEETS}spider.png`,
      h: 230,
      battle: SPIDER_BATTLE,
      bg: "#00FF00",
      body: "spider",
      fine: 40,
      size: { battle: 230, map: 200 },
      largest: "the lunge, its legs reaching out",
      look: "a purple spider: a round bulbous abdomen with a lighter hourglass mark, glossy red eyes (two big ones, small ones beside), curled fangs, eight long jointed legs",
      plan: "A spider: a round body and eight legs, each joined to the body; no human body.",
      kept: "the head, the eyes, the fangs, the mark on the abdomen, and the eight legs with their length and thickness",
      loose: "the heavy abdomen and the tufts on the head",
      manner:
        "A low, creeping crawl: the body hung close to the ground between high, arched knees.",
      blow: {
        charge:
          "the front pair of legs raised high over the head, the body tilted back on the other six, the fangs shut",
        lunge:
          "pouncing in low, the body thrown to the LEFT, the front pair of legs still raised and reaching, the back legs pushing off behind",
        attack:
          "the front pair of legs stabbed down in front to the LEFT, the head thrust out between them, the fangs wide open in the bite",
        recover:
          "crouched flat behind its planted front legs, the fangs shut, the back legs drawn up under the body",
      },
      hurt: "struck: the body knocked back to the right and down between its knees, eyes squeezed shut",
      rage: "the front pair of legs raised and spread, the fangs wide open",
      alert:
        "the body raised a little on its legs, the front pair lifted off the ground",
      fix: "every leg is joined to the body from hip to tip in every frame, none of it floating loose over the head as in the charge there",
      note: {
        battle:
          "지금 배율은 전투 5/12 입니다. 다리를 등 위로 세웠던 옛 그림과 달리 다리를 벌리고 낮게 와서 키가 아니라 그려진 면적으로 맞추되, 다섯 마리 무리에서 다리가 너무 겹치지 않게 다른 몬스터보다 조금 작게 넣었습니다. 지금 시트의 charge 는 든 다리 한 토막이 몸에서 떨어져 왔으니 칸마다 다리 여덟 개가 몸에 이어졌는지 셉니다.",
        map: "칸마다 다리 여덟 개가 몸에 이어졌는지 셉니다.",
      },
    },
    {
      ...MONSTER,
      id: "orc",
      ko: "오크 (숲)",
      en: "ORC",
      have: `${SHEETS}orc.png`,
      h: 330,
      battle: ORC_BATTLE,
      bg: "#0000FF",
      body: "biped",
      fine: 50,
      size: { battle: 250, map: 200 },
      largest: "the charge, its club over its head",
      look: "a stocky green orc: a black topknot, heavy brows, red eyes, two tusks, a bone-studded leather bandolier across the chest, a brown loincloth, a wooden club",
      plan: "A stocky humanoid, broad and short-legged.",
      kept: "the head, the face, the two tusks, the bandolier with its bones, the thick arms and the club",
      loose: "the topknot and the loincloth's rags",
      manner:
        "A heavy, rolling stomp: the chest out, the shoulders swaying over the standing leg, the club carried low in the same hand in every frame, the free fist swinging against the step.",
      held: "The club is in its right hand, held low in front of the body: on the LEFT of the picture seen from the front, on the RIGHT seen from behind, on the FAR side in side view, where the club's head shows ahead of the body. The bandolier hangs from its left shoulder: the one on the RIGHT seen from the front, on the LEFT seen from behind, the NEAR one in side view.",
      blow: {
        charge:
          "the weight on the rear foot, the club raised high over the head in both hands, the teeth bared",
        lunge:
          "charging in, the front leg reaching, the body tipped forward, the club still high over the head in both hands",
        attack:
          "the club smashed down in front to the LEFT in both hands, the front foot stamped down, the back bent",
        recover:
          "bent over the club, its head resting on the ground in front, one hand letting go of it, the eyes coming up to the hero",
      },
      rage: "leaning forward and bellowing, the jaws wide open, the club held up in one hand, the other fist clenched",
      note: {
        battle:
          "지금 배율은 전투 4/11 입니다(옛 그림 키의 1.19배). 곤봉은 고블린처럼 charge 와 lunge 에서 치켜들고 닿는 순간인 attack 에서만 내리칩니다. 쉴 때는 한 손, 일격에서는 두 손으로 쥡니다. charge 는 CLUB SMASH 예고(CHG)에도 쓰여 오래 보입니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지, 가슴띠가 앞모습과 뒷모습에서 같은 어깨에 걸렸는지 봅니다.",
      },
    },
    // Its frames are packed about their whole spans, a row's on one line
    // (pack-sheets.py `flat` and `ground`), its embers with them: loose ones,
    // in other places in every frame, which played as a loop would flicker.
    {
      ...MONSTER,
      id: "wisp",
      ko: "나이트 위스프 (밤 희귀종)",
      en: "NIGHT WISP",
      have: `${SHEETS}wisp.png`,
      h: 320,
      battle: WISP_BATTLE,
      bg: "#00FF00",
      body: "flame",
      fine: 45,
      size: { battle: 300, map: 200 },
      largest: "the idle, its tip straight up",
      look: "a floating blue flame spirit: flickering blue fire with a white-hot core, a simple cute face (two eyes and a small smile) in the core, flame tips rising",
      plan: "A floating flame in one piece, and that flame is its whole body: no arms, no legs, no loose embers around it.",
      kept: "the face and the bright core",
      loose: "the short tongues under the core",
      manner:
        "A slow, gentle drift: the flame stands upright and licks upward from every side, never streaming behind it like a comet's tail.",
      blow: {
        charge:
          "the whole flame drawn in small, dense and bright around the face, the tall tip pulled down, the eyes narrowed",
        lunge:
          "shooting in to the LEFT face first, the body stretched into a comet, every tongue streaming back to the right",
        attack:
          "the flame burst open on the hero's side, its tongues thrown forward to the LEFT past the face, the mouth open",
        recover:
          "the tongues falling back around the core, the flame low and broad, a new tip starting to rise",
      },
      hurt: "struck: the core dented in from the left, the flame blown back to the right, eyes squeezed shut",
      rage: "the flame swollen to its broadest, the tongues standing out all round it, the eyes slanted and angry, the mouth wide open",
      fix: "no ember floats free of the body in any frame, and the comet (its attack frame) is the lunge here, the attack being the burst that follows",
      note: {
        battle:
          "지금 배율은 전투 1/3 입니다(옛 그림 키의 1.22배, 박쥐와 같은 배율). 무리에 나오지 않는 나는 몬스터라 머리 위 판에 묶이지 않습니다. 지금 시트는 몸에서 떨어진 불씨가 칸마다 다른 자리에 있어 이어 틀면 깜빡이므로 새 그림에서는 뺐습니다. 뒤로 흐르는 지금의 attack 은 이제 lunge 이고, attack 은 불꽃이 앞으로 터지는 순간입니다.",
        map: "지금 옆 그림은 불꽃이 뒤로 흐르지만, 1~3행이 같은 순간이 되도록 옆모습도 불꽃을 세워 그리게 했습니다.",
      },
    },
    // Its frames are packed about their whole spans, a row's on one line
    // (pack-sheets.py `flat` and `ground`), as the WASP's.
    {
      ...MONSTER,
      id: "frostMoth",
      ko: "서리 나방 (설원)",
      en: "FROST MOTH",
      have: LIKE.moth.src,
      h: LIKE.moth.h,
      battle: FROST_MOTH_BATTLE,
      bg: "#00FF00",
      body: "wings",
      fine: 42,
      size: { battle: 260, map: 200 },
      largest: "the top of the wings' beat",
      look: "an icy moth: pale blue frosted wings with dark-blue eyespots, a grey segmented body with a white fur collar, red eyes, feathery antennae",
      plan: "A moth: a small segmented body between four broad wings (a large one and a small one on each side); no human body.",
      kept: "the head, the eyes, the fur collar, the body, the size of the four wings and the pattern on them",
      loose: "the feathery antennae and the tip of the abdomen",
      manner:
        "A soft, slow flutter: the large and the small wing of a side beat together as one, the body hanging under them.",
      blow: {
        charge:
          "the body pulled back to the right, the head low, all four wings swept up and back behind it",
        lunge:
          "gliding in to the LEFT, the body stretched out level, the wings laid back along it",
        attack:
          "the body thrust out to the LEFT, the wings beaten down and forward to both sides of the head, the face clear between them",
        recover:
          "the body swinging back upright, the wings opening wide again to brake",
      },
      hurt: "struck: the head and body thrown back to the right, the antennae bent back, the wings half shut, eyes squeezed shut",
      rage: "the wings spread to their widest, the antennae up, the mouth open in a hiss",
      fix: "all four wings are whole and solid in every frame, with nothing blurred or see-through between them",
      note: {
        battle:
          "지금 배율은 전투 10/29 입니다(옛 그림의 1.02배). 말벌처럼 무리의 머리 위 판에 닿지 않게 다른 몬스터보다 작게 넣었습니다. 지금 시트의 charge 는 날개 사이에 흐린 빛이 번졌고 attack 은 먼 쪽 날개가 잘려 왔으니, 날개 네 장이 모든 칸에서 온전한지 봅니다.",
        map: "날개 네 장이 칸마다 다 있고 무늬가 같은지 봅니다.",
      },
    },
    // Asked for both arms slammed down, its attack came as a punch of one arm
    // on one foot
    {
      ...MONSTER,
      id: "yeti",
      ko: "예티 (설원)",
      en: "YETI",
      have: `${SHEETS}yeti.png`,
      h: 280,
      battle: YETI_BATTLE,
      bg: "#00FF00",
      body: "biped",
      fine: 52,
      size: { battle: 270, map: 200 },
      largest: "the attack, both arms stretched out in front",
      look: "a round white furry yeti: layered shaggy white fur, a light blue face under shaggy bangs, round eyes, a grumpy mouth, thick arms with dark blue hands, stubby legs with dark blue feet",
      plan: "A round ball of fur with thick arms and stubby legs; no clothes.",
      kept: "the face, the eyes, the hands, the feet and the round outline of the body",
      loose: "the shaggy bangs and the fringe of the fur",
      manner:
        "A heavy waddle: the whole round body tips from side to side over the short legs, which show clearly under the fur, the arms hanging and barely swinging.",
      blow: {
        charge:
          "both fists raised beside the top of the head, the body drawn up, the weight on the rear foot",
        lunge:
          "charging in, the front leg reaching, the body tipped forward, both fists still raised",
        attack:
          "both fists slammed down together in front to the LEFT, the body bent over them, the front foot stamped down, the mouth open",
        recover:
          "bent over its two fists on the ground, the head coming up, the eyes on the hero",
      },
      rage: "leaning forward and roaring, the mouth wide open, both arms held out low, the fists clenched, the eyes' colour unchanged",
      alert:
        "the whole round body drawn up straight, the eyes wide, the fists clenched",
      fix: "both fists come down side by side in the attack, with both feet on the ground, never a punch of one arm on one leg",
      note: {
        battle:
          "지금 배율은 전투 10/23 입니다(옛 그림 키의 1.18배). 두 주먹을 든 charge 는 일격의 준비와 MAUL 예고(CHG)에 쓰여 오래 보이고, 주먹은 닿는 순간인 attack 에서만 내려옵니다. 지금 시트의 attack 은 한 발로 서서 한 팔만 뻗어 와서 두 주먹 내리치기로 다시 요청합니다.",
        map: "몸이 둥글고 다리가 짧으니 다리의 네 자세가 털에 묻히지 않고 보이는지 봅니다.",
      },
    },
    // It walks in the game and never flies. Its swoop is packed about its
    // whole span (pack-sheets.py `flat`): drawn low with its feet trailing, it
    // went 43px ahead on them.
    {
      ...MONSTER,
      id: "fireImp",
      ko: "파이어 임프 (화산)",
      en: "FIRE IMP",
      have: LIKE.imp.src,
      h: LIKE.imp.h,
      battle: FIRE_IMP_BATTLE,
      bg: "#00FF00",
      body: "biped",
      fine: 52,
      size: { battle: 260, map: 180 },
      largest: "the rage, its wings spread wide",
      look: "a small chubby red imp: curled ivory horns, red bat wings, a pointed tail, yellow eyes, a mischievous grin",
      plan: "A tiny chubby imp with small arms and legs, wings and a tail; no clothes.",
      kept: "the head, the horns, the eyes, the claws, the size of the wings and the length of the tail",
      loose: "the tips of the wings and the tip of the tail",
      manner:
        "A cocky, springy strut: it walks on its two feet and never flies, the wings half open behind the back in every frame, neither beating nor folding, the arms swinging against the step.",
      held: "The tail curls out to the RIGHT of the picture in every frame, clear of both legs.",
      blow: {
        charge:
          "crouched on both feet, both arms thrown up with the claws spread, the wings raised",
        lunge:
          "swooping in low off the ground, the body stretched out level to the LEFT, one clawed hand reaching, the wings raised behind, the feet trailing",
        attack:
          "the front foot landed, the reaching hand raked down in front to the LEFT, the claws spread, the mouth open, the wings still up behind",
        recover:
          "crouched over the front foot, the arm swung past across the body, the wings coming down, the eyes on the hero",
      },
      rage: "leaning forward and shrieking, the mouth wide open, the wings spread wide, the claws out at both sides",
      fix: "the swoop (its attack frame) is the lunge here and the attack is its landing, the charge has both feet on the ground, and no stray specks lie over the horns or beside the body",
      note: {
        battle:
          "지금 배율은 전투 4/9 입니다. 날개를 접었던 옛 그림과 달리 날개를 펼쳐 와서 키가 아니라 그려진 면적으로 맞췄습니다(늑대와 같은 방식). 덮치는 그림은 이제 lunge 이고 attack 은 발을 딛고 할퀴는 순간입니다. 지금 시트는 뿔 위와 얼굴 곁에 검은 점과 초록 얼룩이 남았으니 새 그림에 없는지 봅니다.",
        map: "게임에서 날지 않고 걷습니다. 날개가 칸마다 펴졌다 접혔다 하지 않는지, 꼬리가 늘 오른쪽에 있는지 봅니다.",
      },
    },
    // At rest it came with a foreleg hung in the air
    {
      ...MONSTER,
      id: "salamander",
      ko: "샐러맨더 (화산)",
      en: "SALAMANDER",
      have: `${SHEETS}salamander.png`,
      h: 230,
      battle: SALAMANDER_BATTLE,
      bg: "#00FF00",
      body: "quadruped",
      fine: 42,
      size: { battle: 230, map: 200 },
      largest: "the lunge, its body stretched long",
      look: "a fire salamander: a red-orange lizard with a jagged flame-shaped crest down its back, an orange belly, small clawed legs, a curled tail, a toothy mouth",
      plan: "A lizard on four short legs: no wings, no human body. The crest is part of its body, jagged scales and no burning fire.",
      kept: "the head, the eyes, the claws, the thickness of the legs, the spikes of the crest and the curl of the tail",
      loose: "the points of the crest and the tip of the tail",
      manner:
        "A low, sliding lizard's walk: the belly near the ground, the elbows out, the tail carried behind in the same upward curl.",
      held: "The tail is hidden behind the body seen from the front, curled to the RIGHT and clear of both hind legs seen from behind, curled up behind on the RIGHT in side view.",
      blow: {
        charge:
          "reared up on its hind legs, the chest lifted, the forelegs drawn up, the head pulled back, the mouth shut",
        lunge:
          "springing in low, all four feet off the ground, the body stretched long to the LEFT, the forelegs reaching, the jaws opening",
        attack:
          "the forefeet slammed down in front, the neck thrust out to the LEFT, the jaws wide open in the bite, the mouth empty",
        recover:
          "the jaws shut, the neck drawing back, the forelegs braced wide, the belly low",
      },
      rage: "the forelegs braced wide, the neck raised, the jaws wide open in a roar, the mouth empty",
      fix: "the leap (its attack frame) is the lunge here and the attack is its landing, and at rest all four feet stand on the ground",
      note: {
        battle:
          "지금 배율은 전투 5/12 입니다. 키와 길이가 같던 옛 그림과 달리 길고 낮게 와서 그려진 면적으로 맞추되, 다섯 마리 무리에서 꼬리가 너무 겹치지 않게 거미처럼 조금 작게 넣었습니다. 몸을 일으킨 charge 는 FLAME SPIT 예고(CHG)에도 쓰여 오래 보입니다. FLAME SPIT 의 불은 게임이 idle 의 주둥이 끝에서 그리니, 입에 불이 그려지지 않았는지 보고 새 시트를 넣으면 그 자리를 다시 잽니다.",
        map: "뒷모습의 꼬리가 뒷다리를 가리지 않는지 봅니다.",
      },
    },
  ];
  // by id: a variant's card is made of its kind's
  const monsterData = Object.fromEntries(data.map((c) => [c.id, c]));
  const monsters = data.flatMap(foeCards);

  Object.assign(P, {
    monsterData,
    monsters,
  });
})();
