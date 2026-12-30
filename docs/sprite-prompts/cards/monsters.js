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

  // A variant takes its kind's lines (variants.js, foe.js recoloured) but for
  // `look`, `same`, `seen` and `fill`, so a colour, or a part the variant has
  // not (the GOBLIN's fur collar, the FROST MOTH's eyespots) or has in another
  // way (the FIRE IMP's shut mouth, a grin in gold), is named in those only. The
  // SLIME's, the GOBLIN's, the WASP's, the FROST MOTH's and the FIRE IMP's
  // were written with their variants' sheets open too.
  // The blows of `fill` go by the attack each has, which the game keeps: with a
  // weapon or a fist the lunge still has it up or on its way ("contact" of
  // src/foePoses.ts `blow`); where the attack is a leap, drawn in the air, the
  // lunge is the shove off the ground before it and the recover the landing.
  // The WASP's is a bite and the SILVER WASP's has its mouth shut: neither
  // strikes with the sting, which points back.
  // `seen`: no sheet has a front view, so `front` is worked out from the 3/4
  // `idle` and the back. Its `side` is the body at rest: what goes for the walk
  // alone (the WOLF's level tail) is in `manner`. It names no place that the
  // gait's columns move (a jelly's tip, a wing).
  // `rest` is written only where the gait's own lines (gaits/*.js) do not fit
  // (a club that keeps its place, a visor for eyes, four wings, a hooked tail)
  // or miss what this kind shows its alarm with. Its poses are the gait's, as
  // the guides draw them.
  // A map's card is held to 12,500 characters (the SPIDER's to 13,000), not far
  // over the longest that has been drawn from (the hero's walk): `seen` to
  // about 1,000 in all, a line of `rest` to 120.
  const data = [
    // Its charge, hurt and rage came with lumps at the rim like hands and
    // feet, its side view split like two feet
    {
      ...MONSTER,
      id: "slime",
      ko: "슬라임 (동굴)",
      en: "SLIME",
      have: LIKE.slime.src,
      done: { battle: "slime-battle.png", motion: "slime-motion-1.png" },
      inGame: { map: "slime-map.png" },
      h: LIKE.slime.h,
      battle: SLIME_BATTLE,
      bg: "#FF00FF",
      body: "jelly",
      fine: 44,
      size: { battle: 220, map: 140 },
      look: "a green jelly slime shaped like a drop with a pointed tip, a glossy white shine, two big black oval eyes, a darker green base",
      same: "drop shape with its one pointed tip, two big upright oval eyes, one glossy shine, shaded base and smooth round rim",
      plan: "A jelly blob only, its rim one smooth round line: no arms, no legs, no feet, no tail, no clothes.",
      kept: "the two eyes and the glossy shine",
      loose: "the pointed tip",
      manner: "A light, springy hop.",
      seen: {
        what: "the pointed tip, the shine and the smooth rim",
        front:
          "the two upright oval eyes are level, equally large and about two eyes' width apart, with no mouth, no nose and no brows; the one glossy shine lies on the upper LEFT, above the eyes. The pointed tip grows out of the middle of the top in one smooth curve, never a separate piece; the shaded base runs round below, its rim one unbroken line.",
        back: "there are no eyes, only one smooth round back of jelly; the glossy shine lies on the upper LEFT here too, the pointed tip grows out of the middle of the top in the same smooth curve, and the shaded base runs round below, flat on the ground, its rim one unbroken line. The lump at the lower RIGHT of IMAGE 1's back view is a mistake: leave it out.",
        side: "both eyes are in the LEFT half of the body, the far one a little narrower and close to the outline, the glossy shine above them; the pointed tip grows out of the top. The RIGHT half is plain jelly, and the base is one piece all along, never split like two feet.",
      },
      fill: {
        who: "glossy green jelly drop: the one pointed tip bending to the RIGHT, two plain upright black oval eyes, one white shine at the upper LEFT, the darker green shade along the base",
        exact:
          "One body, one tip, two eyes; no mouth, no arms, no legs, no loose drops. In the six new frames the base is one smooth round line, without the small lumps at the sides that rows 2 and 3 have",
        blow: "LEAP",
        charge: "is squashed low and wide",
        lunge:
          "springing out of the squash: the body taller and narrower than column 1, slanting to the LEFT, its front end lifted off the ground, its weight on the back end at the RIGHT, the tip streaming back, fierce brows coming down",
        attack:
          "the moment it strikes, thrown forward to the LEFT with fierce brows, its back end drawn out low to the RIGHT",
        recover:
          "just after: the back end drawn in again, the body sagged into a low, wide heap, the whole base on the ground, the tip flopped forward to the LEFT, the brows gone",
        hurt: "the eyes squeezed shut",
        reel: "the body swung over to the LEFT past its middle, lopsided, a little taller than at rest, the tip left behind far over to the RIGHT",
        gather:
          "sunk low and dense, narrower than the squash of row 2, the base drawn in all round, the tip pulled down to a short stub, the eyes narrowed and fixed ahead",
        rage: "its rage, swollen up with fierce brows",
      },
      note: {
        battle:
          "지금 자세 가운데 charge·hurt·rage 는 밑단에 손발 같은 혹이 있으니, 새 여섯 칸이 그 혹을 따라 그리지 않았는지 봅니다. 젤리라 숨은 내려앉았다가 살짝 솟는 출렁임입니다.",
        map: "지금 게임은 4x4 로 받은 slime-map.png 의 네 칸으로 튑니다. 새 시트는 한 번 뛰는 동작이 여섯 칸이고, 서 있는 그림이 넷에서 열로 늘어납니다. 전투 시트의 옆 그림은 밑단이 두 발처럼 갈라져 왔으니 밑단도 봅니다.",
      },
    },
    // Its battle sheet of the new layout is in the game (`done`), asked before
    // there was a pose guide, and these lines are what it drew. Its breath came
    // up at one go: idle3 stands as tall as idle. Its map sheet came with the
    // same foot in most of the steps and is put together from what came
    // (scripts/goblin-walk-sheet.py).
    {
      ...MONSTER,
      id: "goblin",
      ko: "고블린 (동굴)",
      en: "GOBLIN",
      have: LIKE.goblin.src,
      done: {
        battle: "goblin-battle.png",
        motion: "goblin-motion-1.png",
        map: "goblin-walk.png",
      },
      h: LIKE.goblin.h,
      battle: GOBLIN_BATTLE,
      bg: "#0000FF",
      body: "biped",
      fine: 43,
      size: { battle: 240, map: 160 },
      largest: "the attack, its club down in front",
      look: "a small green goblin: big pointed ears, red eyes under angry brows, a smirk, a ragged brown fur collar over the shoulders, a brown leather tunic and belt, bare feet, a wooden club in one hand",
      same: "big round head, wide pointed ears, short tuft of hair, angry brows, one-tusked smirk, ragged brown fur collar, ragged tunic, belt with its square buckle, wrist cords, bare feet and thick-headed club",
      plan: "A small hunched humanoid, shorter than a child.",
      kept: "the head, the short tuft of hair on it, the face, the belt and the club",
      loose: "the ears and the tunic's rags",
      manner:
        "A sneaking, springy walk: the back hunched, the head pushed forward, the club held low in the same hand in every frame, its thick head up, the free arm swinging against the step.",
      seen: {
        what: "the club, the ears and the tunic",
        front:
          "a wide pointed ear is out to each side of the big head, the short tuft on the middle of its top, the one small tusk on the RIGHT of the smirk. The fur collar lies round the neck and over both shoulders, the square buckle in the middle of the belt, the ragged hem over both thighs. The club is in the hand on the LEFT at belt height, its thick head up and out to the LEFT, clear of the legs; the hand on the RIGHT is empty.",
        back: "only the round back of the head is seen, the tuft on its top, an ear out to each side. The fur collar covers both shoulders and comes to a point down the middle of the back; the belt has no buckle. The club is in the hand on the RIGHT at belt height, its thick head up and out to the RIGHT; the hand on the LEFT is empty.",
        side: "the NEAR eye is large, the FAR one small beside the nose, the NEAR ear swept back to the RIGHT, the fur collar over the NEAR shoulder. The club is in the FAR hand, before the body at belt height, its thick head up and out to the LEFT; the NEAR hand is empty.",
      },
      rest: {
        notice:
          "the head just up and forward to the LEFT, ears pricked, eyes wide; the body stiff, the feet and the club where they were",
        alert:
          "its tallest, leaning back to the RIGHT: ears up, eyes wide, teeth bared, both feet flat and apart, the club where it was",
      },
      blow: {
        charge:
          "leaning back, the weight on the bent rear foot, the front foot flat ahead, the club raised behind the head in the FAR hand, its thick head over the crown and pointing back to the RIGHT, the NEAR arm held low behind, the teeth clenched, the eyes on the hero from under the brows",
        lunge:
          "running in, the front leg reaching to the LEFT with its heel about to land, the rear leg stretched out behind on its toes, the body thrown forward, the club still up behind the head, the NEAR arm swung back, the ears and the tunic's rags streaming back, the mouth shut",
        attack:
          "the front foot stamped down, both feet wide apart, the weight over the front knee, the club swung down in front to the LEFT, the arm straight, the club's head by the ground, the NEAR arm flung back, the mouth wide open in a yell, the rags still flying up behind",
        recover:
          "bent low over the front foot, the club still low in front, its head just lifting off the ground, its arm across the body, the NEAR hand on its way back to the side, the mouth closing, the eyes coming back up to the hero, the rags swinging forward",
      },
      hurt: "struck: the head and the body thrown back to the RIGHT, the weight on the rear heel, both eyes squeezed shut, the teeth gritted, the NEAR fist jerked up before the chest, the club still gripped but sagging, the ears and the rags left behind and flung to the LEFT",
      reel: "staggering, the weight on the rear foot, the front foot lifted a little off the ground, the body still leaning back, the NEAR hand spread out to the RIGHT for balance, the club swaying in front, the teeth gritted, one eye open, the other still shut",
      gather:
        "crouched low, the weight back on the rear foot, the head pulled down between the shoulders, the club held low across the front, the NEAR fist closed at the hip, the ears laid back, the mouth shut, the eyes fixed on the hero from under the brows",
      rage: "leaning forward over the front foot and roaring, both feet planted wide, the mouth wide open with all its teeth showing, the club held up beside the face and shaken at the hero, the NEAR fist clenched low, the ears standing up stiff",
      note: {
        battle:
          "받은 새 시트의 배율은 전투 10/21 입니다(옛 여덟 자세 시트는 5/13, 화면 키는 둘 다 104px). 곤봉은 charge 와 lunge 에서 머리 뒤에 있고 attack 에서만 내려와야 합니다. 받은 시트는 idle3 이 idle 과 같은 키로 와서 숨이 한 번에 올라오고, 머리털이 charge 와 rage 에서 길어졌으니, 다시 뽑으면 이 둘을 봅니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지(앞모습은 왼쪽, 뒷모습은 오른쪽, 옆모습은 먼 쪽 손), 머리가 크고 다리가 짧은 체형이 걷는 칸에서도 그대로인지 봅니다.",
      },
    },
    // Its frames are packed about their whole spans (pack-sheets.py `flat`):
    // a wing's tip is no foot. Its map sheet in the game (`done`) came with its
    // fourth row the side's beat over again, all but `alert` left out of it.
    {
      ...MONSTER,
      id: "bat",
      ko: "박쥐 (동굴)",
      en: "BAT",
      have: `${SHEETS}bat.png`,
      done: {
        battle: "bat-battle.png",
        motion: "bat-motion-1.png",
        map: "bat-walk.png",
      },
      second: { motion: "bat-motion-2.png" },
      h: 220,
      battle: BAT_BATTLE,
      bg: "#00FF00",
      body: "wings",
      fine: 40,
      gaps: "between a wing and the body, between its feet",
      size: { battle: 200, map: 105 },
      look: "a purple bat: wide spread wings, a round furry body, pointed ears, yellow eyes, two small fangs",
      same: "round furry head and body, big pointed ears, angry eyes, two small fangs, tiny feet, and two skin wings with their finger bones, hooked joints and scalloped edges",
      plan: "A bat: a round body between two wings, tiny feet, no arms, no human body.",
      kept: "the head, the eyes, the fangs, the body and the size of the two wings",
      loose: "the points of the ears and the tiny feet",
      manner:
        "A quick, fluttering flight: the two wings beat together, each a whole wing joined to its shoulder, and the feet hang tucked under the body.",
      seen: {
        what: "the two wings, the ears and the feet",
        front:
          "the two big ears stand up from the top of the round furry head, their inner sides showing; the angry eyes are level over a tiny snout with two small fangs, and two tiny feet hang side by side under the belly. The two wings are equally large: thin skin on long finger bones, a small hook at the joint, the lower edge in scallops.",
        back: "the head and the body are one rounded shape of fur, the ears up from it, their outer sides plain; both wings are joined to the shoulders, with bones, hooks and scallops as from the front, the two tiny feet under the rump.",
        side: "the snout points LEFT, the NEAR eye large, the FAR one small at the edge of the face, the fangs under the snout, the FAR ear just ahead of the NEAR one. The body slants down to the RIGHT behind the head, the two tiny feet at its lower end; both wings are whole and equally large.",
      },
      fill: {
        who: "purple furry bat: the round body and head in one, two tall pointed ears pink inside, slanted yellow eyes, two white fangs, two scalloped bat wings with magenta skin between purple fingers, two small feet",
        exact:
          "Two wings, two ears, two feet; each wing is one whole wing joined at its shoulder",
        beat: [
          "both wings held out to the sides, their tips hanging",
          "the same body, both wings swept down: they are cupped and point down, the tips as low as the feet",
          "the same body, both wings raised: they are spread wide and point up, the tips above the ears",
        ],
        blow: "BITE",
        charge: "is drawn up, both wings raised",
        lunge:
          "diving in to the LEFT, head first: the body tipping forward, both wings beaten down and back to the RIGHT, the ears blown back, the feet trailing, the jaws beginning to open",
        attack:
          "the bite, swooping to the LEFT, the mouth wide open, the wing at the RIGHT high, the other swept back behind the head",
        recover:
          "just after the bite: the body swinging upright, both wings thrown wide open to brake, the feet hanging, the mouth shut on its two fangs",
        hurt: "the eyes squeezed shut, the wings drooping",
        reel: "tilted over to the RIGHT in the air, the wing at the RIGHT thrown wide open, the other half folded, one ear bent, the feet dangling unevenly",
        gather:
          "hunched small in the air, both wings folded close round the body like a cloak, the head low over them, the ears laid back, the yellow eyes fixed ahead",
        rage: "a shriek, the mouth wide open",
      },
      note: {
        battle:
          "먼 쪽 날개가 attack 에서만 머리 뒤로 접혀 보이니, 새 칸의 날개 둘이 모두 온전한지 봅니다. 1행은 지금 두 칸의 날개가 같은 높이라 새 두 칸이 내린 날개와 든 날개입니다.",
        map: "날개폭이 키의 1.7배라 칸 폭에 맞추느라 서 있는 키를 가장 작게(105px) 요청합니다. 날개를 벌린 3열이 옆 칸에, 치켜든 2열과 내린 4열이 위아래 칸에 닿지 않았는지 봅니다.",
      },
    },
    // Its leap came drawn 25 sheet px off the row's feet line, and the packer
    // keeps it there (its top row on one ground line, `ground`).
    // It came with its tail raised in battle and level in the side view: on a
    // map it is level (`manner`), though IMAGE 1 there is the battle's idle.
    {
      ...MONSTER,
      id: "wolf",
      ko: "늑대 (마을 들판)",
      en: "WOLF",
      have: `${SHEETS}wolf.png`,
      done: {
        battle: "wolf-battle.png",
        motion: "wolf-motion-1.png",
        map: "wolf-walk.png",
      },
      h: 280,
      battle: WOLF_BATTLE,
      bg: "#00FF00",
      body: "quadruped",
      fine: 45,
      size: { battle: 270, map: 130 },
      look: "a wolf in shaggy purple-blue fur: a pale grey muzzle, chest and paws, a black nose, narrowed yellow eyes, bared fangs, a bushy tail",
      same: "purple-blue fur, long muzzle, bared fangs, narrowed eyes under heavy brows, pointed ears, spiky mane, shaggy chest fur, big paws and bushy tail with its light tip",
      plan: "A wolf on four legs: no human body, no clothes.",
      kept: "the head, the muzzle, the fangs, the paws, the thickness of the legs and the length of the tail",
      loose: "the tip of the tail, the mane and the chest fur",
      manner:
        "A low, steady prowl: the back level, the head carried a little below the shoulders, the tail held out behind, level with the back, not raised over it as in IMAGE 1.",
      seen: {
        what: "the bushy tail, the ears and the mane",
        front:
          "the head is nearest and largest, low before the shoulders, the muzzle foreshortened, the nose at its end, a fang at each side of the mouth; the narrowed eyes are level, a pointed ear up at each side. The mane stands out round the head like a ruff, the chest fur hangs between the forelegs, the tail is hidden.",
        back: "the tail starts in the middle of the rump and is held out to the RIGHT, its light tip outermost, clear of both hind legs. The forefeet show between the hind feet. Beyond the rump the spiky mane covers the neck, the two ears on top of it.",
        side: "the muzzle points LEFT, the fangs over the lower lip, the NEAR eye under its brow, the FAR ear just ahead of the NEAR one. The mane runs from the ears to the shoulders, its points back to the RIGHT, the chest fur hangs before the forelegs; the tail is behind on the RIGHT, its light tip at the end, clear of the hind legs.",
      },
      rest: {
        alert:
          "its tallest: the head high above the shoulders, ears pricked, eye wide, chest out, all four feet flat, the tail up",
      },
      fill: {
        who: "lean slate-blue wolf: the spiky mane, two pointed ears pink inside, a slanted yellow eye, the pale cream muzzle, chest fur and paws, the black nose, two white fangs, the bushy tail held up at the RIGHT with its pale tip",
        exact:
          "One head, one tail, never more than four legs; the yellow eye never has a white ring",
        feet: "the same three paws as in columns 1 and 3 flat on the same spots",
        blow: "LEAP",
        charge: "is crouched low, ready to spring",
        lunge:
          "springing off: the chest rising, the front paws just off the ground and reaching to the LEFT, the hind paws still on the ground at the RIGHT, their legs straightening, the mane and the tail streaming back, the jaws beginning to open",
        attack:
          "the bite in mid-air, all paws off the ground, the front ones reaching to the LEFT, the jaws wide open",
        recover:
          "landing: both front paws down on the ground at the LEFT, the elbows bent under the weight, the head low, the jaws shut, the hind legs coming down behind, the rump still high, the tail up",
        hurt: "the eye squeezed shut, the teeth bared, one front paw jerked up",
        reel: "every paw down again, set wide and unevenly, the body swaying back to the RIGHT, the head low and tilted, one ear bent, the tail swung down",
        gather:
          "lower than the crouch of row 2, the belly near the ground, the shoulder blades standing up, the head down over the front paws, the ears laid back, the tail low at the RIGHT, the mouth shut",
        rage: "its rage, the mouth wide open, one front paw raised",
        face: "the face of row 1 again, the yellow eye open",
      },
      note: {
        battle:
          "지금 attack 은 네 발이 다 뜬 도약이라, lunge 는 뒷발이 아직 땅에 있는 박차는 순간이고 recover 는 앞발로 내려앉는 순간입니다. 1행은 지금 보이는 발 셋 그대로입니다. 눈에 흰 고리가 생기지 않았는지 봅니다.",
        map: "지금 시트는 전투에서 꼬리를 세우고 옆모습에서 뒤로 뻗어 왔는데, 맵은 뻗은 쪽으로 정했습니다. 그림 1 의 옆모습은 꼬리를 세운 전투의 서 있는 그림이니, 3행의 꼬리가 등 높이로 뻗었는지 봅니다.",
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
      done: {
        battle: "wasp-battle.png",
        motion: "wasp-motion-1.png",
        map: "wasp-walk.png",
      },
      came: { map: "wasp-walk-1.png" },
      h: 290,
      battle: WASP_BATTLE,
      bg: "#00FF00",
      body: "wings",
      fine: 47,
      size: { battle: 270, map: 150 },
      look: "a chubby wasp: yellow and black striped body, big black visor eyes with a shine, short antennae, a stinger, pale blue veined wings drawn fully opaque",
      same: "round head, small pointed mouth, two visor eyes, two short bent antennae, six thin jointed legs, plump banded abdomen, long stinger and four veined wings",
      plan: "An insect: head, thorax and striped abdomen, six thin legs, four wings (a large one and a small one on each side); no human body.",
      kept: "the head, the eyes, the stripes of the abdomen, the stinger, the six legs and the size of the four wings",
      loose: "the antennae and the dangling legs",
      manner:
        "A hovering, darting flight: the head high and the stinger low, the large and the small wing of a side beating together as one.",
      seen: {
        what: "the four wings, the six legs and the stinger",
        front:
          "a big visor eye slants down to each side of the small pointed mouth, an antenna up from each side of the forehead. Three thin legs hang from each side of the thorax, the banded abdomen straight down behind them, the stinger lowest. Each side has a large veined wing with a small one just below it, both sides alike.",
        back: "the banded abdomen is nearest, straight down in the middle, the stinger lowest; above it are the bare thorax, where all four wings are joined, and the round back of the head. Of the legs only short ends show beside the abdomen.",
        side: "the pointed mouth is at the LEFT, the NEAR eye whole, the FAR one only an edge, both antennae bent forward to the LEFT. The legs hang in a row under the thorax; the abdomen hangs down and back to the RIGHT, the stinger at its end. The NEAR and the FAR pair are each a large wing with a small one just below it.",
      },
      rest: {
        blink:
          "the same picture, each big visor eye closed to one slanting line",
        alert:
          "the body tilted upright, the head up and back, the antennae up, all four wings high and wide open, the stinger down",
      },
      fill: {
        who: "yellow and brown wasp: the pointed yellow head with its dark brown mask round two large slanted navy eyes and the small white crest behind it, two curved antennae with orange-yellow tips, the brown and yellow thorax, pale blue veined wings, the banded abdomen with its white sting, jointed dark brown legs",
        exact:
          "Exactly two antennae, the same wings, six legs and one sting in every frame; the head is never a plain round ball",
        beat: [
          "the wings up to the RIGHT",
          "the same body, the wings swept down: they point down and back to the RIGHT past the thorax",
          "the same body, the wings on their way up again, level, pointing straight back to the RIGHT",
        ],
        blow: "ATTACK",
        charge: "is drawn back and upright, the wings high",
        lunge:
          "darting in to the LEFT: the body tipping forward toward column 3, the abdomen half way out behind, the sting pointing down and to the RIGHT, the wings swept back to the RIGHT, the antennae and the legs trailing, the jaws beginning to open",
        attack:
          "the bite, the body stretched out level, the sting pointing back to the RIGHT",
        recover:
          "just after: the abdomen dropping back under the body, the sting pointing down, the head lifting, the wings spread wide to brake, the legs hanging loose, the mouth shut",
        hurt: "the eyes squeezed shut",
        reel: "tilted over to the RIGHT in the air, not standing, one pair of wings wide open and the other half shut, the legs dangling unevenly, one antenna up and one bent",
        gather:
          "the body curled together, the head low over the drawn-up legs, the abdomen pulled in under it, the wings laid back close together, the antennae low, the eyes fixed ahead",
        rage: "its rage",
        face: "the navy eyes and the brown mask of row 1 again, both eyes open",
      },
      note: {
        battle:
          "지금 attack 은 침이 아니라 물기라서 침은 뒤(오른쪽)를 향합니다. 시험으로 받은 한 장에서 reel 이 두 눈을 감고 땅에 앉은 자세로 와서, 뜬 채 눈을 뜨라고 고쳤습니다. 날개 끝이 무리의 머리 위 판을 넘지 않게 다른 몬스터보다 작게 넣으니(전투 10/29) 새 칸의 날개 높이를 봅니다.",
        map: "날개는 한쪽에 큰 것과 작은 것 두 장씩 네 장입니다. 다리 여섯 개와 날개 네 장이 칸마다 같은지, 침이 늘 아래를 향하는지 봅니다.",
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
      done: {
        battle: "spider-battle.png",
        motion: "spider-motion-1.png",
        map: "spider-walk.png",
      },
      second: { battle: "spider-battle-2.png" },
      h: 230,
      battle: SPIDER_BATTLE,
      bg: "#00FF00",
      body: "spider",
      fine: 40,
      size: { battle: 220, map: 112 },
      look: "a purple spider: a round bulbous abdomen with a lighter hourglass mark, glossy red eyes (two big ones, small ones beside), curled fangs, eight long jointed legs",
      same: "round abdomen with its hourglass mark, small head, two big glossy eyes with a small one beside each, two curled fangs, spiky tufts behind the head and eight thick jointed legs with pointed tips",
      plan: "A spider: a round body and eight legs, each joined to the body; no human body.",
      kept: "the head, the eyes, the fangs, the mark on the abdomen, and the eight legs with their length and thickness",
      loose: "the heavy abdomen and the tufts on the head",
      manner:
        "A low, creeping crawl: the body hung close to the ground between high, arched knees.",
      seen: {
        what: "the marked abdomen, the eyes, the fangs and the tufts",
        front:
          "the small head is in front in the middle, the two big eyes level, a small one outside each, the two curled fangs below them, points down, the tufts up behind. The round abdomen rises behind the head, wider and higher, the top of its hourglass mark in sight.",
        back: "the round abdomen is nearest and covers the head, the whole hourglass mark in the middle of its upper half: no eyes, no fangs and no tufts are seen.",
        side: "the small head is low at the LEFT, both big eyes and a small one seen, the two curled fangs below them, the tufts pointing back to the RIGHT. The round abdomen is behind it, twice as large and higher, the hourglass mark on the side toward the viewer.",
      },
      fill: {
        who: "dark purple spider: the big round abdomen with its pale violet hourglass mark, the small head with spiky tufts, two big round red eyes and a small red one at the side, two white fangs, long jointed legs with a violet sheen",
        exact:
          "One head, one abdomen, never more than eight legs, each one whole and joined to the body",
        blow: "BITE",
        charge:
          "is drawn back and up, one front leg raised over the head, the fangs closed",
        lunge:
          "striking: the raised front leg coming down and forward to the LEFT, the head pushing forward and sinking, the fangs just parting, the abdomen still high behind, the legs at the RIGHT stretching",
        attack:
          "the bite, the head thrust out to the LEFT, the mouth wide open, the front legs reaching to the LEFT",
        recover:
          "just after the bite: the mouth shut on its two fangs, the head drawn back, the body low between the knees, the front legs bent and set down again at the LEFT",
        hurt: "the eyes squeezed shut, the body low",
        reel: "the body tilted, the abdomen swung over to the RIGHT, the legs at the RIGHT bent deep, those at the LEFT half straight, one foot off the ground, the head tipped",
        gather:
          "pressed flat to the ground, the legs drawn in close, the knees standing high round the body, the head low behind the front legs, the fangs closed, the red eyes fixed ahead",
        rage: "its rage, one front leg raised, the mouth wide open",
        face: "the red eyes of row 1 again, all open",
      },
      note: {
        battle:
          "여덟 다리가 모두 몸에 이어졌는지 셉니다. 지금 charge 의 치켜든 다리는 몸과 끊겨 보여 그림 1 에서 이었습니다(게임의 그림은 그대로입니다). 모래시계 무늬가 칸마다 있는지도 봅니다.",
        map: "다리를 벌린 폭이 키의 1.5배라 서 있는 키를 작게(112px) 요청합니다. 등의 모래시계 무늬와 머리 뒤의 털이 칸마다 같은지 봅니다.",
      },
    },
    {
      ...MONSTER,
      id: "orc",
      ko: "오크 (숲)",
      en: "ORC",
      have: `${SHEETS}orc.png`,
      done: {
        battle: "orc-battle.png",
        motion: "orc-motion-1.png",
        map: "orc-walk.png",
      },
      second: { motion: "orc-motion-2.png" },
      h: 330,
      battle: ORC_BATTLE,
      bg: "#0000FF",
      body: "biped",
      fine: 50,
      size: { battle: 250, map: 170 },
      look: "a stocky green orc: a black topknot, heavy brows, red eyes, two tusks, one bone-studded leather bandolier slung across the chest, a brown loincloth, a wooden club",
      same: "topknot, heavy brows, two tusks, short pointed ears, huge arms, one bone-studded bandolier, leather belly wrap and buckled belt, ragged loincloth, bare feet and thick knotted club",
      plan: "A stocky humanoid, broad and short-legged.",
      kept: "the head, the face, the two tusks, the bandolier with its bones, the thick arms and the club",
      loose: "the topknot and the loincloth's rags",
      manner:
        "A heavy, rolling stomp: the chest out, the shoulders swaying over the standing leg, the club held low in the same hand in every frame, its thick head up, the free fist swinging against the step.",
      seen: {
        what: "the club, the topknot and the bandolier",
        front:
          "the topknot stands up in the middle of the crown, a tusk at each corner of the mouth. The bandolier is one strap, crossed by no other: from the shoulder on the RIGHT across the chest to the hip on the LEFT, its largest bone in the middle. The club is in the fist on the LEFT, low before the hip, its thick head up and out to the LEFT; the fist on the RIGHT is empty.",
        back: "hair covers the back of the head up to the topknot. The bandolier runs from the shoulder on the LEFT to the hip on the RIGHT; the belt has no buckle. The club is in the fist on the RIGHT, its thick head up and out to the RIGHT; the fist on the LEFT is empty.",
        side: "both tusks are seen, the topknot falling back to the RIGHT, the bandolier one strap from the NEAR shoulder across the chest, none from the FAR shoulder. The club is in the FAR fist, low before the body, its thick head up and out to the LEFT; the NEAR arm, huge and empty-handed, is over the body.",
      },
      rest: {
        notice:
          "the head just up and forward to the LEFT, eyes wide; the body stiff, the feet and the club where they were",
        alert:
          "its tallest, leaning back to the RIGHT: eyes wide, both feet flat and apart, NEAR fist clenched, the club where it was",
      },
      fill: {
        who: "stocky green orc: the black topknot tied at its root and falling back, heavy brows, red eyes, two tusks, the bone-studded bandolier across the chest, the leather belly wrap and buckled belt, the ragged brown loincloth, the knotted wooden club",
        exact:
          "One club, always in the same hand; the other hand is empty; every hand has fingers",
        blow: "BLOW",
        charge: "has the club raised high over the head",
        lunge:
          "charging in: the front leg reaching to the LEFT, the rear foot pushing off on its toes, the body tipped forward, the club still high and just starting down, the topknot and the loincloth streaming back to the RIGHT, the jaws clenched",
        attack: "the moment it lands, the club swung down in front",
        recover:
          "just after the blow: bent low over the club, its thick head resting on the ground in front to the LEFT, both feet flat, the topknot fallen forward, the eyes coming up",
        hurt: "both eyes squeezed shut",
        reel: "a wide stance on two flat feet, the body swaying back to the RIGHT, the empty arm held out to the RIGHT for balance, the club hanging low, the mouth twisted",
        gather:
          "crouched low on wide bent knees, the head sunk between the huge shoulders, the club held low across the shins, the empty fist on its knee, the eyes fixed ahead from under the brows",
        rage: "a roar",
        face: "the red eyes of row 1 again, both open",
      },
      note: {
        battle:
          "시험으로 받은 한 장에서 reel 이 두 눈을 감고 앞발을 든 채 와서, 눈을 뜨고 두 발로 디디라고 고쳤습니다. 1열의 charge 는 CLUB SMASH 예고(CHG)에도 쓰여 오래 보입니다. 가슴띠와 상투가 칸마다 있는지 봅니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지, 가슴띠가 앞모습은 오른쪽·뒷모습은 왼쪽 어깨에 걸렸는지(같은 어깨입니다) 봅니다.",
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
      done: {
        battle: "wisp-battle.png",
        motion: "wisp-motion-1.png",
        map: "wisp-walk.png",
      },
      came: { map: "wisp-walk-1.png" },
      h: 320,
      battle: WISP_BATTLE,
      bg: "#00FF00",
      body: "flame",
      fine: 45,
      size: { battle: 300, map: 200 },
      look: "a floating blue flame spirit: flickering blue fire with a white-hot core, a simple cute face (two eyes and a small smile) in the core, flame tips rising",
      same: "bright core, two oval eyes, small smile, one tall wavy tip, short curled side tongues, small licks under the core, and shades from bright inside to deep at the rim",
      plan: "A floating flame in one piece, and that flame is its whole body: no arms, no legs, no loose embers around it.",
      kept: "the face and the bright core",
      loose: "the short tongues under the core",
      manner:
        "A slow, gentle drift: the flame stands upright and licks upward from every side, never streaming behind it like a comet's tail.",
      seen: {
        what: "the face, the tall tip and the side tongues",
        front:
          "the bright core is low in the middle of the flame, the whole face on it: two upright oval eyes, level, about two eyes' width apart, and one small curved smile below them. The tall tip is one wavy tongue with a hooked end, a short curled tongue is at each side of the core, two or three small licks hang under it, every one joined to the flame.",
        back: "there is no face: the core is only a round glow low in the middle, small licks of fire over its edge; the tall tip, the side tongues and the licks under the core are as from the front.",
        side: "the core is on the LEFT, the NEAR eye whole, the FAR one narrower at the core's edge, the small smile between them. Behind it, on the RIGHT, the fire is deeper: two or three curled tongues, all licking upward; the small licks hang under the core.",
      },
      fill: {
        who: "small blue flame spirit: the round white core with its simple face (two upright dark blue oval eyes, a small mouth), layers of pale, bright and deep blue fire round it, one tall wavy tip, short curled tongues at the sides, the thick deep navy outline",
        exact:
          "One flame in one piece, one core and one face low at the LEFT of it; no arms, no legs, nothing loose round it",
        beat: [
          "the tall tip curling up to the RIGHT",
          "the tip standing straight up and broader, the tongue at the RIGHT shrunk, a new one rising at the LEFT",
          "the tip shorter and forked, its end bent over to the LEFT, the tongue at the RIGHT rising high",
        ],
        blow: "STRIKE",
        charge: "is drawn together, narrow, the eyes fierce, the tip thin",
        lunge:
          "setting off: the whole flame tipping over to the LEFT, half way from upright to the comet of column 3, the face pushing forward, the tip and the tongues bent back to the RIGHT, the eyes fierce, the mouth a short line",
        attack:
          "the moment it strikes, stretched out like a comet, the face in front at the lower LEFT, all the fire streaming back up to the RIGHT",
        recover:
          "just after: the stream swinging up again, shorter and broad, the core back under it, the tongues falling round the core, the eyes wide",
        hurt: "the eyes squeezed shut, the mouth a wavy line",
        reel: "the flame swung over to the LEFT past its middle, the tip ragged and forked, the tongues uneven, the core tilted, the smile gone",
        gather:
          "sunk to its smallest, a dense round ball of fire close about the core, the tip only a short stub, the tongues folded in, the eyes narrowed and fixed ahead",
        rage: "its rage, the mouth wide open, tongues of fire on every side",
      },
      note: {
        battle:
          "얼굴의 크기와 자리가 칸마다 같은지, 몸에서 떨어진 불씨가 없는지 봅니다(칸마다 다른 자리의 불씨는 이어 틀면 깜빡입니다). 지금 attack 이 뒤로 흐르는 혜성 모양이라 lunge 는 선 불꽃에서 그리로 기우는 중간입니다.",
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
      done: {
        battle: "frost-moth-battle.png",
        motion: "frost-moth-motion-1.png",
        map: "frost-moth-walk.png",
      },
      second: { motion: "frost-moth-motion-2.png" },
      came: { map: "frost-moth-walk-1.png" },
      h: LIKE.moth.h,
      battle: FROST_MOTH_BATTLE,
      bg: "#00FF00",
      body: "wings",
      fine: 42,
      size: { battle: 260, map: 145 },
      look: "an icy moth: pale blue frosted wings with dark-blue eyespots, a grey segmented body with a white fur collar, red eyes, feathery antennae",
      same: "small head, two big eyes, feathery antennae, thick fur collar, segmented body tapering to a point, small legs, and four broad wings with their pattern and their rim",
      plan: "A moth: a small segmented body between four broad wings (a large one and a small one on each side); no human body.",
      kept: "the head, the eyes, the fur collar, the body, the size of the four wings and the pattern on them",
      loose: "the feathery antennae and the tip of the abdomen",
      manner:
        "A soft, slow flutter: the large and the small wing of a side beat together as one, the body hanging under them.",
      seen: {
        what: "the four wings, the antennae and the body",
        front:
          "the two big eyes are level, a feathery antenna up and out from each side of the forehead, the thick fur collar under the face, the segmented body straight down below it to its pointed tip. Each side has a large wing with a smaller one just below it, their pattern toward the viewer, the two sides mirror images.",
        back: "the segmented body hangs down the middle, the neck and the back of the head above it as in IMAGE 1. All four wings are joined to the middle of the back and nothing covers them: a large one and a smaller one below it on each side.",
        side: "the NEAR eye is whole, the FAR one at the edge of the head, both antennae up from the forehead, the collar fluffed out under the chin. The body hangs down and back to the RIGHT, its pointed tip at the end. The NEAR and the FAR pair are each a large wing with a smaller one just below it.",
      },
      rest: {
        alert:
          "the body reared upright, the head up and back, antennae straight up, eyes wide, all four wings flung up and wide open",
      },
      fill: {
        who: "ice moth: the small white furry head with two pointed tufts, two big round red eyes, two deep blue feathery antennae, the thick white fur collar, the lilac-grey segmented body with small legs, pale blue wings with deep blue ring marks and a deep blue edge",
        exact:
          "Two antennae and four wings, a large and a small one on each side, each a whole solid wing with its ring marks",
        beat: [
          "all four wings spread open, the large pair up, the small pair down",
          "the same body, the wings beaten down: the large pair sweeps down to both sides, the tips as low as the tip of the body, the small pair behind them",
          "the same body, the wings on their way up: all four raised steeply over the back, closer together, the tips high",
        ],
        blow: "SWOOP",
        charge:
          "is drawn back, the head low, the wings swept up and back to the RIGHT",
        lunge:
          "setting off to the LEFT, head first: the body tipping level, all four wings beaten down and back to the RIGHT, each still a whole wing, the antennae blown back, the small legs trailing, the mouth shut",
        attack:
          "the moment it strikes, gliding to the LEFT, the large wing raised high at the RIGHT, the tip of the body trailing",
        recover:
          "just after: the body swinging upright, its tip hanging down again, all four wings thrown wide open to brake, the head drawn back into the collar, the antennae springing up",
        hurt: "the eyes squeezed shut",
        reel: "tilted over to the RIGHT in the air, the wings at the RIGHT wide open, those at the LEFT half shut, one antenna up and one drooping, the small legs dangling",
        gather:
          "the four wings folded up together close over the back, the head tucked down into the collar, the antennae laid back, the body curled under, the red eyes fixed ahead",
        rage: "its rage, the mouth open, the wings at their widest",
        face: "the round red eyes of row 1 again, both open, the mouth shut",
      },
      note: {
        battle:
          "말벌처럼 무리의 머리 위 판에 닿지 않게 작게 넣으니(전투 10/29) 새 칸의 날개 높이를 봅니다. 지금 charge 의 흐린 날개 조각과 idle2 의 더듬이 같은 조각은 그림 1 에서 지웠습니다. 날개 네 장이 모든 새 칸에서 온전한지 봅니다.",
        map: "날개 네 장이 칸마다 다 있고 무늬가 같은지, 1·2행에서 왼쪽과 오른쪽 무늬가 대칭인지 봅니다.",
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
      done: {
        battle: "yeti-battle.png",
        motion: "yeti-motion-1.png",
        map: "yeti-walk.png",
      },
      h: 280,
      battle: YETI_BATTLE,
      bg: "#00FF00",
      body: "biped",
      fine: 52,
      size: { battle: 265, map: 170 },
      look: "a round white furry yeti: layered shaggy white fur, a light blue face under shaggy bangs, slanted white eyes, angry under a heavy black line each, a grumpy mouth, thick arms with dark blue hands, stubby legs with dark blue feet",
      same: "round body with no neck, layered shaggy fur, spiky crown, bangs, small bare face, slanted white eyes under heavy black lines, grumpy mouth with two small fangs, thick furry arms, big bare hands, stubby legs and bare feet",
      plan: "A round ball of fur with thick arms and stubby legs; no clothes.",
      kept: "the face, the eyes, the hands, the feet and the round outline of the body",
      loose: "the shaggy bangs and the fringe of the fur",
      manner:
        "A heavy waddle: the whole round body tips from side to side over the short legs, which show clearly under the fur, the arms hanging and barely swinging.",
      seen: {
        what: "the shaggy fur, the face, the hands and the feet",
        front:
          "the small bare face is set high in the middle of the round body, the shaggy bangs over it, the white eyes level, the heavy black line over each slanting down to the middle, a small fang at each end of the mouth. The fur stands in spikes on the crown and falls in ragged layers to its fringe; a big bare hand hangs at each hip, and both short legs show under the fringe.",
        back: "it is fur from top to bottom: the spikes of the crown, one long ragged layer over the shoulders, the broad round back. A big bare hand hangs at each hip, and both short legs show under the fringe, the bare heels toward the viewer.",
        side: "the bare face is at the LEFT in the front of the round body, the FAR eye at its edge; the spikes of fur run from the crown down the back, their points to the RIGHT. The NEAR arm is whole over the body, the FAR hand shows before the belly, and both short legs are seen under the fringe.",
      },
      rest: {
        alert:
          "the round body drawn up to its tallest, leaning back to the RIGHT, eyes wide, both feet flat and apart, fists clenched",
      },
      fill: {
        who: "round white furry yeti: shaggy layered fur with pale lilac shading, spikes of fur over the crown and down the back, the bare sky-blue face with angry white eyes under heavy black brows and small fangs, thick furry arms with big dark blue hands, stubby legs with dark blue feet",
        exact:
          "Two arms, two hands, two legs, no weapon; the round bulk of fur never slims",
        blow: "PUNCH",
        charge: "has both fists raised beside the head",
        lunge:
          "charging in: the front foot striding to the LEFT, the rear foot pushing off, the round body tipping forward, the leading fist coming down past the brow with its elbow bent, on its way and not there yet, the other fist dropping from beside the head, the mouth beginning to open",
        attack:
          "the moment the punch lands, one arm thrust out to the LEFT, the other fist low before the belly, the weight on the front foot, the rear foot off the ground behind",
        recover:
          "just after the punch: both feet flat again, the weight on the bent front leg, the punching arm half drawn back and sinking at the LEFT, the other fist low, the mouth shut, the head coming up",
        hurt: "the eyes squeezed shut, one fist flung up, one foot off the ground",
        reel: "both feet flat and wide, the round body swaying back to the RIGHT, one hand held out low to the LEFT, the other arm out to the RIGHT for balance, the mouth crooked",
        gather:
          "sunk into a low, wide ball on bent knees, both arms drawn in, the two fists together before the belly, the face sunk into the fur, the eyes fixed ahead from under the bangs",
        rage: "a roar, both arms held out low",
        face: "the white eyes of row 1 again, both open",
      },
      note: {
        battle:
          "지금 attack 은 두 주먹 내리치기가 아니라 한 팔 주먹질이라, lunge 와 recover 도 그 주먹질의 앞뒤로 요청합니다. 두 주먹을 든 charge 는 MAUL 예고(CHG)에도 쓰여 오래 보입니다.",
        map: "몸이 둥글고 다리가 짧으니 여섯 걸음의 두 다리가 털에 묻히지 않고 보이는지 봅니다.",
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
      done: {
        battle: "fire-imp-battle.png",
        motion: "fire-imp-motion-1.png",
        map: "fire-imp-walk.png",
      },
      second: { motion: "fire-imp-motion-2.png" },
      // its first two came bald
      came: {
        front: "fire-imp-walk-front-2.png",
        back: "fire-imp-walk-back-2.png",
      },
      h: LIKE.imp.h,
      battle: FIRE_IMP_BATTLE,
      bg: "#00FF00",
      body: "biped",
      gaps: "between its wings, between its legs, under an arm",
      fine: 52,
      size: { battle: 245, map: 150 },
      look: "a small chubby red imp: curled ivory horns, red bat wings, a pointed tail, yellow eyes, a scowling mouth with a white fang at each corner",
      same: "big round head, two ringed horns, pointed ears, slanted eyes, scowling mouth with a fang out at each corner, bare round belly, clawed hands and feet, two scalloped bat wings and thin tail with its arrow-shaped tip",
      plan: "A tiny chubby imp with small arms and legs, wings and a tail; no clothes.",
      kept: "the head, the horns, the eyes, the claws, the size of the wings and the length of the tail",
      loose: "the tips of the wings and the tip of the tail",
      manner:
        "A cocky, springy strut: it walks on its two feet and never flies, the wings half open behind the back in every frame, neither beating nor folding, the arms swinging against the step.",
      seen: {
        what: "the wings, the horns and the tail",
        front:
          "a ringed horn rises from each side of the crown and curls up and in, the two points toward each other, a pointed ear under each; the slanted eyes are level over the shut, scowling mouth, a fang out at each corner. A wing stands half open behind each shoulder, its top at ear height. The thin tail comes from behind the hips and curls up to the RIGHT, clear of both legs.",
        back: "a ringed horn curls up and in at each side of the round head. A wing stands half open from each shoulder blade, both alike. The thin tail starts in the middle of the rump and curls out to the RIGHT and up, clear of both legs.",
        side: "the NEAR eye is large, the FAR one small at the edge of the snout, the mouth shut in a scowl with both fangs out, the FAR horn ahead of the NEAR one. The NEAR wing stands half open behind the back on the RIGHT, the edge of the FAR one beyond the head; the tail curls out low behind to the RIGHT and up, clear of both legs.",
      },
      fill: {
        who: "chubby red imp: the big round head with two ringed ivory horns curling up, pointed ears, slanted yellow eyes, the scowling mouth with its white fangs, the paler round belly, clawed hands and feet, two dark red bat wings, the thin tail with its arrowhead",
        exact:
          "Two horns, two arms, two legs, two wings, one tail, always at the RIGHT; no fire",
        stays: "the feet, the legs, the arms, the wings and the tail",
        blow: "POUNCE",
        charge: "is rising, both clawed hands thrown up, the teeth bared",
        lunge:
          "setting off: the body tipping forward to the LEFT, head first, the rear foot just leaving the ground, one hand coming down past the face and starting to reach, the other swinging back, the wings sweeping up behind, the tail streaming, the mouth opening",
        attack:
          "the pounce itself, low and stretched out to the LEFT, one clawed hand reaching ahead, the other arm back, the feet trailing",
        recover:
          "landing: both feet down, crouched over the front foot, the reaching hand raked down low in front at the LEFT, the other arm held out behind for balance, the wings half open, the tail low, the mouth shut",
        hurt: "the eyes squeezed shut, both fists up",
        reel: "tottering on a wide stance, the body swaying back to the RIGHT, both arms held out for balance, one wing open and the other half shut, the tail swung low, the mouth crooked",
        gather:
          "crouched low on both feet, the elbows drawn in, the claws together before the belly, the wings drawn in behind the back, the head down so that both horns point to the LEFT, the eyes fixed ahead from under the brows",
        rage: "a shriek, the claws out, the wings spread",
        face: "the yellow eyes of row 1 again, both open",
      },
      note: {
        battle:
          "지금 attack 이 몸을 뻗어 덮치는 그림이라 lunge 는 뛰어나가는 순간, recover 는 내려앉는 순간입니다. 뿔 위와 팔 밑에 남아 있던 점과 얼룩은 그림 1 에서 지웠으니 새 칸에도 없는지 봅니다.",
        map: "게임에서 날지 않고 걷습니다. 날개가 칸마다 펴졌다 접혔다 하지 않는지, 꼬리가 세 방향 모두 오른쪽에 있고 다리를 가리지 않는지 봅니다.",
      },
    },
    // At rest it came with a foreleg hung in the air
    {
      ...MONSTER,
      id: "salamander",
      ko: "샐러맨더 (화산)",
      en: "SALAMANDER",
      have: `${SHEETS}salamander.png`,
      done: {
        battle: "salamander-battle.png",
        motion: "salamander-motion-1.png",
        map: "salamander-walk.png",
      },
      h: 230,
      battle: SALAMANDER_BATTLE,
      bg: "#00FF00",
      body: "quadruped",
      fine: 42,
      size: { battle: 220, map: 112 },
      look: "a fire salamander: a red-orange lizard with a jagged flame-shaped crest down its back, an orange belly, small clawed legs, a curled tail, a toothy mouth",
      same: "blunt head with its pointed frill behind the jaw, narrow eyes, wide toothy mouth, jagged crest from the crown to the tail, smooth belly, four short clawed legs and thick hooked tail",
      plan: "A lizard on four short legs: no wings, no human body. The crest is part of its body, jagged scales and no burning fire.",
      kept: "the head, the eyes, the claws, the thickness of the legs, the spikes of the crest and the curl of the tail",
      loose: "the points of the crest and the tip of the tail",
      manner:
        "A low, sliding lizard's walk: the belly near the ground, the elbows out, the tail carried behind in the same upward curl.",
      seen: {
        what: "the crest, the claws and the curled tail",
        front:
          "the blunt head is nearest and largest, low before the shoulders, a narrow eye at each side, the wide toothy mouth across the snout, a point of the frill out behind each cheek. The crest stands up from the middle of the crown, the rest of it behind; the elbows of the forelegs stand out, the tail is hidden.",
        back: "the crest runs up the middle of the back to the crown, a point of the frill at each side of the head. The thick tail starts in the middle of the rump, goes out to the RIGHT and curls up into its hook there, clear of both hind legs. The forefeet and the bent elbows show just outside the hind legs.",
        side: "the NEAR eye is seen, the long toothy mouth under it, the frill behind the jaw. The crest runs from the crown to the root of the tail, its points back to the RIGHT and smaller toward the tail. The tail is behind on the RIGHT and curls up into a hook, its tip turned back to the LEFT, clear of the hind legs.",
      },
      rest: {
        alert:
          "its tallest: neck stretched up, head high, crest on end, eye wide, all four feet flat, the tail up in its curl",
        alert2:
          "sunk low over four bent legs, the head down and out to the LEFT, crest laid back, hind feet on their toes, the tail low",
      },
      fill: {
        who: "red-orange lizard: the blunt head with a pointed frill behind the jaw, a slanted yellow eye, the long toothy mouth, the jagged crest of orange and yellow points from the crown to the tail, the smooth yellow-orange throat and belly, short clawed legs, the thick tail curling up at the RIGHT, its tip hooked back to the LEFT",
        exact:
          "One head, one tail, never more than four legs; the crest is part of the body, no loose flames, no fire at the mouth",
        stays: "the legs and the curled tail",
        feet: "the front foot at the LEFT a little off the ground, the others on the same spots",
        blow: "BITE",
        charge:
          "is reared up on its hind legs, the front claws drawn up, the mouth shut",
        lunge:
          "springing out of it: the body half way down from upright to level, the front claws reaching out to the LEFT, the neck stretching, the hind legs pushing, the crest laid back, the jaws beginning to open",
        attack:
          "the bite, stretched long and low to the LEFT, one front claw reaching, the jaws wide open, a hind foot pushing off",
        recover:
          "just after the bite: the jaws shut, every foot down, the front legs braced wide at the LEFT, the belly low, the weight sliding back onto the hind legs, the tail sinking in its curl",
        hurt: "the eye squeezed shut, the teeth gritted, the front claws drawn in",
        reel: "the front feet down, set wide and unevenly, the body swaying back to the RIGHT, the neck bent, the head tilted, the belly sagging, the tail swung out at the RIGHT",
        gather:
          "pressed flat to the ground, the legs drawn in with the elbows standing high, the head pulled back low, the crest laid flat, the tail wound tight, the mouth shut, the eye fixed ahead",
        rage: "a roar, every foot on the ground",
        face: "the face of row 1 again, the yellow eye open",
      },
      note: {
        battle:
          "지금 쉬는 두 칸은 먼 앞발이 조금 들려 있어, 새 숨 두 칸도 그대로 들게 요청합니다(디디게 하면 숨마다 발이 오르내립니다). FLAME SPIT 의 불은 게임이 그리니 입에 불이 없는지 봅니다. charge 는 그 예고(CHG)에도 쓰여 오래 보입니다.",
        map: "볏의 가시 수와 꼬리가 말린 모양이 칸마다 같은지, 볏에 불이 붙은 것처럼 그려지지 않았는지 봅니다.",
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
