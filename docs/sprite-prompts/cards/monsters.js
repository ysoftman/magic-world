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
  // `look`, `same` and `seen`, so a colour, or a part the variant has not (the
  // GOBLIN's fur collar, the FROST MOTH's eyespots) or has in another way (the
  // FIRE IMP's shut mouth, a grin in gold), is named in those three only. The
  // SLIME's, the GOBLIN's, the WASP's, the FROST MOTH's and the FIRE IMP's
  // were written with their variants' sheets open too.
  // The blows, by how the game plays them (src/foePoses.ts `blow`): a weapon
  // or a pair of fists stays up through the lunge and falls in the attack
  // ("contact": GOBLIN, ORC, YETI); the others throw the body ("leap"), so the
  // leap their present sheets drew as the attack is the lunge here, and the
  // attack is its landing.
  // `seen`: no sheet has a front view, so `front` is worked out from the 3/4
  // `idle` and the back. The battle card reads its `side` as the body at rest,
  // so what goes for the walk alone (the WOLF's level tail) is in `manner`. It
  // names no place that the gait's columns move (a jelly's tip, a wing).
  // In battle an ear, a tail or a rag comes after the body: flung on in the
  // attack, back in the recover, so that the two do not look alike.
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
      inGame: { map: "slime-map.png" },
      h: LIKE.slime.h,
      battle: SLIME_BATTLE,
      bg: "#FF00FF",
      body: "jelly",
      fine: 44,
      size: { battle: 220, map: 140 },
      largest: "the attack, its front slammed down and bulging forward",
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
      blow: {
        charge:
          "squashed flat and wide, about two thirds of its height at rest, the weight pressed down and back to the RIGHT, the rim bulging evenly all round, the tip laid back over the body, the two eyes low and wide open, fixed on the hero, about to spring",
        lunge:
          "sprung off the ground, the body stretched long to the LEFT, the eyes at its very front, the middle drawn thinner, the base trailing behind on the RIGHT as one blunt round end, the tip streaming back over the top",
        attack:
          "the front of the body slammed down on the hero's side, bulging forward to the LEFT low over the ground, the eyes just above the bulge, slanted and fierce, the back end still up behind, the tip still streaming back to the RIGHT",
        recover:
          "sagged into a low, wide heap, the back end down again, the whole base on the ground, the tip flopped forward to the LEFT over the eyes, the eyes half shut, the middle starting to round up again",
      },
      hurt: "struck: the whole body dented in from the left and bulging out to the RIGHT, the base held on its spot, the tip left behind and whipped over to the LEFT, both eyes squeezed shut",
      reel: "the dent sprung out again, the body swung over to the LEFT past its middle and drawn up taller than at rest, the tip whipped to the RIGHT, one eye open, the other still shut",
      gather:
        "sunk low and dense, narrower than in the charge, the rim pulled in all round, the tip drawn down to a short point, the eyes half shut and fixed on the hero",
      rage: "swollen up tall, about a fifth taller than at rest, the sides tight and round, the tip straight up and stiff, the eyes slanted and angry under a hard line each, the base one smooth ring on the ground",
      fix: "the rim never swells into lumps like hands or feet",
      note: {
        battle:
          "지금 배율은 전투 10/21 입니다. 몸을 던지는 그림은 이제 lunge 이고 attack 은 내려찍은 순간이라 지금 시트의 attack 과 다릅니다. 지금 시트는 charge·hurt·rage 의 밑단에 손발 같은 혹이 있으니 새 그림의 밑단이 매끈한지 봅니다.",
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
      done: { battle: "goblin-battle.png", map: "goblin-walk.png" },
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
      between: {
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
      done: { map: "bat-walk.png" },
      h: 220,
      battle: BAT_BATTLE,
      bg: "#00FF00",
      body: "wings",
      fine: 40,
      gaps: "between a wing and the body, between its feet",
      size: { battle: 200, map: 105 },
      largest: "the rage, its wings spread to their widest",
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
      blow: {
        charge:
          "the body pulled back to the RIGHT and drawn upright, both wings raised high and wide open behind the shoulders, their tips above the ears, the tiny feet tucked up under the belly, the jaws shut, the eyes narrowed on the hero",
        lunge:
          "diving in headfirst to the LEFT, the body slanted down from the rump to the snout, both wings swept back along it and half folded, the ears laid flat, the feet trailing behind on the RIGHT, the jaws just opening, the eyes on the hero",
        attack:
          "the head thrust out to the LEFT on a stretched neck, the jaws wide open in the bite, both fangs showing, the body bunched up behind it, both wings flung up and back and fully open, the feet swung forward under the belly",
        recover:
          "the jaws shut again, the head drawn back over the body, the belly swinging forward under it, both wings swept down and forward to brake, the ears coming up again, the feet hanging, the eyes on the hero",
      },
      hurt: "struck: the head and the body thrown back to the RIGHT, both wings half shut and bent, both eyes squeezed shut, the teeth gritted, the ears left behind and flung to the LEFT, the feet kicked up",
      reel: "tilted over to the RIGHT, the NEAR wing thrown wide open to catch itself, the FAR one still half shut, both joined to their shoulders, the feet dangling, one eye open, the other still shut",
      gather:
        "both wings folded close along the sides of the body, their tips pointing down, the head sunk between the shoulders, the ears laid back, the feet drawn up, the jaws shut, the eyes fixed on the hero",
      rage: "the wings spread to their widest, level, every finger bone stretched, the head thrust forward, the jaws wide open in a screech, the ears standing up stiff, the tiny feet spread",
      fix: "the FAR wing is a whole wing joined to its shoulder, never a stump beside the face",
      note: {
        battle:
          "지금 배율은 전투 1/3 입니다. 옛 그림보다 몸통이 통통하게 와서(머리와 몸이 날개폭의 2/5) 키가 아니라 날개폭과 맵 그림 크기로 맞췄습니다. 지금 시트의 attack 은 먼 쪽 날개가 얼굴 곁에서 끊겨 왔으니 두 날개가 모든 칸에서 온전한지 봅니다.",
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
      h: 280,
      battle: WOLF_BATTLE,
      bg: "#00FF00",
      body: "quadruped",
      fine: 45,
      size: { battle: 270, map: 130 },
      largest: "the lunge, its body stretched long",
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
      blow: {
        charge:
          "crouched low over all four feet, the weight back on the bent haunches, the forelegs braced ahead, the head down by the forefeet, the hackles up, the ears laid back, the tail raised stiff, the teeth bared in a shut mouth, the eyes on the hero",
        lunge:
          "in the leap, all four feet off the ground, the body stretched long to the LEFT, the forelegs reaching side by side, the hind legs stretched out behind from the push, the head level with the back, the jaws opening, the mane and the tail streaming back to the RIGHT",
        attack:
          "the forefeet slammed down in front, their legs bent under the weight, the neck thrust out to the LEFT, the jaws wide open in the bite, the rump still high behind, the hind feet just touching down, the tail flung up over it, the chest fur swung forward",
        recover:
          "the jaws shut, all four feet down, the weight rocking back onto the haunches, the forelegs straight and braced, the head low between the shoulders, the ears coming up again, the eyes on the hero, the tail sinking",
      },
      hurt: "struck: the head and the shoulders thrown back to the RIGHT, the weight on the bent hind legs, the FAR forefoot jerked off the ground, both eyes squeezed shut, the teeth gritted, the ears flat, the mane and the chest fur left behind and flung to the LEFT, the tail tucked down",
      reel: "all four feet on the ground again, the forefeet set wide and crooked, the body swaying back to the LEFT, the head hanging low and tilted, the tail limp behind, one eye open, the other still shut",
      gather:
        "sunk down over all four legs, the belly close to the ground, the paws drawn in under the body, the back arched, the head pulled in between the shoulders, the ears flat, the tail curled low behind the hind feet, the jaws shut, the eyes fixed on the hero",
      rage: "the forelegs planted wide, the weight over them, the head thrust forward, the jaws wide open in a snarl with every fang showing, the nose wrinkled, the ears flat, the hackles up from the neck to the rump, the tail raised stiff and bristling",
      fix: "all four legs are seen at rest, never three",
      note: {
        battle:
          "지금 배율은 전투 5/13 입니다(고블린의 옛 시트와 같음). 길고 낮던 옛 그림과 달리 귀와 꼬리를 세우고 와서 키가 아니라 그려진 면적으로 맞췄습니다. 지금 시트의 도약(attack)은 땅에서 뜬 채로 와서 전투에서도 그만큼 떠서 덮칩니다. 새 시트에서는 그 도약이 lunge 이고 attack 은 앞발로 내려앉아 무는 순간입니다. idle 에 네 다리가 다 보이는지(지금은 먼 쪽 뒷다리가 없습니다), 그림 안쪽 틈이 배경과 같은 초록인지(지금 시트는 열두 곳에 다른 초록이 남았습니다) 봅니다.",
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
      h: 290,
      battle: WASP_BATTLE,
      bg: "#00FF00",
      body: "wings",
      stiff: true,
      fine: 47,
      size: { battle: 270, map: 150 },
      largest: "the charge, its body upright and its wings raised high",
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
      blow: {
        charge:
          "the body drawn back to the RIGHT and upright, the head high over the thorax, the abdomen hanging straight down, the stinger pointing at the ground, all four wings raised high, the six legs drawn up close, the antennae laid back, the mouth shut",
        lunge:
          "darting in to the LEFT, the body tipped back so that the belly leads, the abdomen swinging forward under it, the stinger pointing down and to the LEFT, all four wings swept back to the RIGHT, the legs and the antennae trailing, the mouth shut",
        attack:
          "the abdomen bent under the body and thrust out in front, the stinger pointing LEFT at the hero, further LEFT than the head, the head held back and up, the legs spread out of its way, all four wings thrown up and back, the mouth shut",
        recover:
          "the abdomen dropping back under the body, the stinger pointing down again, the head coming forward over it, all four wings spread wide to brake, the legs hanging loose, the antennae swinging forward to the LEFT",
      },
      hurt: "struck: the head and the body thrown back to the RIGHT, the abdomen left behind and swung forward under them, the antennae bent back, the wings half shut, the six legs curled in, both eyes squeezed shut",
      reel: "the body tilted over to the RIGHT, the abdomen swinging back under it, the NEAR pair of wings wide open, the FAR pair still half shut, the legs dangling unevenly, one antenna up and one still bent, one eye open, the other still shut",
      gather:
        "the body curled together, the head down over the drawn-up legs, the abdomen pulled in under it, the stinger pointing down, all four wings laid back close together, the antennae low, the eyes fixed on the hero",
      rage: "the abdomen curled under, the wings raised high and wide, the six legs spread, the antennae straight up, the mouth open, the eyes narrowed, their colour unchanged",
      fix: "it strikes with its stinger, never with its mouth",
      note: {
        battle:
          "지금 배율은 전투 10/29 입니다(옛 그림의 1.04배). 나는 몬스터는 커지는 만큼 위로만 자라 무리의 머리 위 판에 닿으므로 다른 몬스터보다 작게 넣었습니다. 지금 시트의 attack 은 입으로 물고 침이 뒤(오른쪽)를 향하니, 새 그림은 침이 영웅 쪽(왼쪽)을 향하는지 봅니다. STINGS 연타가 준비부터 타격까지를 되풀이하므로 charge, lunge, attack 이 이어지는지도 봅니다. 지금 시트는 날개 사이와 다리 사이 틈에 다른 초록이 남았으니 틈이 배경과 같은 초록인지 봅니다.",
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
      h: 230,
      battle: SPIDER_BATTLE,
      bg: "#00FF00",
      body: "spider",
      fine: 40,
      size: { battle: 220, map: 112 },
      largest: "the lunge, its legs reaching out",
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
      blow: {
        charge:
          "the body tilted back on the other six legs, the abdomen low behind, the front pair of legs raised high over the head, bent at the knee, their tips pointing at the hero, each still joined to the body, the fangs shut, every eye on the hero",
        lunge:
          "pouncing in low, the body thrown to the LEFT, the front pair of legs still raised and reaching ahead, the two middle pairs gathered under it, the back pair stretched out behind from the push, the heavy abdomen lagging behind on the RIGHT, the fangs just parting",
        attack:
          "the front pair of legs stabbed down in front to the LEFT, the head thrust out low between them, the fangs wide open in the bite, the weight on the front legs, the abdomen swung up behind, the back legs bent and spread",
        recover:
          "crouched flat behind its planted front legs, the fangs shut, the back legs drawn up under the body, the knees high on both sides, the abdomen sinking down again, every eye on the hero",
      },
      hurt: "struck: the body knocked back to the RIGHT and down between its knees, all eight tips still on the ground, the front legs bent in before the face, the abdomen pressed against the back legs, the fangs clamped, every eye squeezed shut",
      reel: "the body swaying up again and over to the LEFT, the legs set wide and unevenly, one front leg off the ground, the abdomen rocking after it to the RIGHT, one big eye open, the other still shut",
      gather:
        "flat on the ground, the eight legs drawn in close round the body, the knees standing high above it, the head tucked down between the front knees, the abdomen low, the fangs shut, the eyes fixed on the hero",
      rage: "the front pair of legs raised and spread wide to both sides of the head, the body reared up on the other six, the fangs wide open, the tufts on the head standing up, the abdomen lifted, every eye glaring",
      fix: "every leg is joined to the body from hip to tip, none of it floating loose over the head",
      note: {
        battle:
          "지금 배율은 전투 5/12 입니다. 다리를 등 위로 세웠던 옛 그림과 달리 다리를 벌리고 낮게 와서 키가 아니라 그려진 면적으로 맞추되, 다섯 마리 무리에서 다리가 너무 겹치지 않게 다른 몬스터보다 조금 작게 넣었습니다. 지금 시트의 charge 는 든 다리 한 토막이 몸에서 떨어져 왔으니 칸마다 다리 여덟 개가 몸에 이어졌는지 셉니다.",
        map: "다리를 벌린 폭이 키의 1.5배라 서 있는 키를 작게(112px) 요청합니다. 등의 모래시계 무늬와 머리 뒤의 털이 칸마다 같은지 봅니다.",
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
      size: { battle: 250, map: 170 },
      largest: "the reel, one arm held out and its club hanging low",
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
      blow: {
        charge:
          "the weight on the bent rear foot, the front foot flat ahead, the back arched to the RIGHT, the club raised high over the head in both hands, its thick head pointing back to the RIGHT, an elbow at each side of the face, the teeth bared round the tusks, the eyes on the hero",
        lunge:
          "charging in, the front leg reaching to the LEFT, the rear foot pushing off on its toes, the body tipped forward from the hips, the club still high over the head in both hands, the jaw clenched, the topknot and the loincloth streaming back to the RIGHT",
        attack:
          "the club smashed down in front to the LEFT in both hands, both arms straight, its head by the ground, the front foot stamped down with its knee bent deep, the back bent, the chin low, the teeth clenched, the topknot and the rags still flung up",
        recover:
          "bent over the club, its head resting on the ground in front, the NEAR hand letting go of it, the FAR one still on the grip, both feet flat, the topknot fallen forward to the LEFT, the eyes coming up to the hero",
      },
      hurt: "struck: the head and the broad chest thrown back to the RIGHT, the weight on the rear heel, the NEAR fist jerked up before the chest, the club sagging in the FAR hand, both eyes squeezed shut, the teeth gritted round the tusks, the topknot left behind and flung to the LEFT",
      reel: "caught on a wide stance, both feet flat, the body swaying back to the LEFT, the NEAR arm held out to the RIGHT for balance, the club's head hanging low, the mouth twisted, one eye open, the other still shut",
      gather:
        "crouched low on wide, bent knees, the weight back, the head sunk between the huge shoulders, the club held low across the shins, the NEAR fist on its knee, the tusks jutting, the eyes fixed on the hero from under the brows",
      rage: "leaning forward over the front foot and bellowing, the jaws wide open, the club held up beside the head in one hand, the other fist clenched low, the chest and the shoulders swollen, the topknot standing on end",
      note: {
        battle:
          "지금 배율은 전투 4/11 입니다(옛 그림 키의 1.19배). 곤봉은 고블린처럼 charge 와 lunge 에서 치켜들고 닿는 순간인 attack 에서만 내리칩니다. 쉴 때는 한 손, 일격에서는 두 손으로 쥡니다. charge 는 CLUB SMASH 예고(CHG)에도 쓰여 오래 보입니다.",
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
      h: 320,
      battle: WISP_BATTLE,
      bg: "#00FF00",
      body: "flame",
      fine: 45,
      size: { battle: 300, map: 200 },
      largest: "the idle, its tip straight up",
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
      blow: {
        charge:
          "the whole flame drawn back to the RIGHT and in, small, dense and bright around the face, about two thirds of its height, the tall tip pulled down and curled back, the side tongues tight against the core, the eyes narrowed on the hero, the mouth a short line",
        lunge:
          "shooting in to the LEFT face first, the body stretched into a comet, the core at its very front, the tall tip and every tongue streaming back to the RIGHT and all still joined to it, the eyes slanted, the mouth shut",
        attack:
          "the flame burst open on the hero's side, its tongues thrown forward to the LEFT past the face, above it and below it, the core pushed forward between them, the tall tip whipped over to the LEFT, the eyes slanted, the mouth open",
        recover:
          "the tongues falling back around the core, the flame low and broad, the core back in its middle, a new tip starting to rise, the eyes open again, the mouth closing",
      },
      hurt: "struck: the core dented in from the left, the flame blown back to the RIGHT, the tall tip bent over that way, the tongue on the LEFT pressed flat, both eyes squeezed shut, the mouth a wavy line",
      reel: "the flame swinging back over to the LEFT past its middle, the tip ragged and forked, the side tongues uneven, the core tilted, the mouth a wavy line, one eye open, the other still shut",
      gather:
        "the flame sunk to its smallest, a dense round ball close about the core, the tall tip only a short stub, every tongue folded in, the mouth a short line, the eyes half shut and fixed on the hero",
      rage: "the flame swollen to its broadest, the tongues standing out all round it, the tall tip thick and split in two, the eyes slanted and angry, the mouth wide open, the core as large as ever",
      fix: "no ember floats free of the body",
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
      stiff: true,
      fine: 42,
      size: { battle: 260, map: 145 },
      largest: "the idle1, its wings swept down below its body",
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
      blow: {
        charge:
          "the body pulled back to the RIGHT, the head low over the collar, all four wings swept up and back behind it, their tips high on the RIGHT, the tip of the body curled forward under it, the small legs tucked up, the antennae laid back, the eyes on the hero",
        lunge:
          "gliding in to the LEFT, the body stretched out level behind the head, all four wings laid back along it, one over the other but each a whole wing, the antennae streaming to the RIGHT, the small legs trailing, the mouth shut",
        attack:
          "the body thrust out to the LEFT, the collar first, the wings beaten down and forward to both sides of the head, the NEAR pair before the body and the FAR pair beyond it, the face clear between them, the antennae whipped forward, the tip of the body swung up behind",
        recover:
          "the body swinging back upright, its tip hanging down again, all four wings opening wide to brake, the head drawn back into the collar, the antennae springing back up, the eyes on the hero",
      },
      hurt: "struck: the head and the body thrown back to the RIGHT, the antennae bent back, all four wings half shut and crooked, the fur of the collar ruffled, the small legs curled in, both eyes squeezed shut",
      reel: "the body tilted over to the RIGHT, its tip swung to the LEFT, the NEAR pair of wings wide open, the FAR pair still half shut, all four whole, one antenna up and one drooping, one eye open, the other still shut",
      gather:
        "all four wings folded up together, close over the back, the head tucked down into the collar, the antennae laid back, the body curled under, the eyes fixed on the hero",
      rage: "the wings spread to their widest, all four flat toward the viewer, the antennae up and apart, the head thrust forward, the collar bristling, the mouth open in a hiss, the tip of the body curled under",
      fix: "all four wings are whole and solid, with nothing blurred or see-through between them",
      note: {
        battle:
          "지금 배율은 전투 10/29 입니다(옛 그림의 1.02배). 말벌처럼 무리의 머리 위 판에 닿지 않게 다른 몬스터보다 작게 넣었습니다. 지금 시트의 charge 는 날개 사이에 흐린 빛이 번졌고 attack 은 먼 쪽 날개가 잘려 왔으니, 날개 네 장이 모든 칸에서 온전한지 봅니다.",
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
      h: 280,
      battle: YETI_BATTLE,
      bg: "#00FF00",
      body: "biped",
      fine: 52,
      size: { battle: 265, map: 170 },
      largest: "the rage, both arms held out wide",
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
      blow: {
        charge:
          "both fists raised beside the top of the head, the elbows wide, the round body drawn up tall, the belly pushed out, the weight on the rear foot, the front foot flat ahead, the mouth shut tight, the eyes on the hero, the long fur of the arms hanging down from them",
        lunge:
          "charging in, the front leg reaching to the LEFT, the rear foot pushing off on its toes, the round body tipped forward, both fists still raised beside the head, the teeth bared, the bangs and the fringe of the fur blown back to the RIGHT",
        attack:
          "both fists slammed down together in front to the LEFT, side by side on the ground, both arms straight, the body bent over them, the front foot stamped down and the rear foot flat behind it, the mouth wide open, the bangs thrown forward, the fur of the back still flying up",
        recover:
          "bent over its two fists on the ground, both feet flat, the weight still on the arms, the elbows giving, the mouth closing, the head coming up, the eyes on the hero, the fur of the back settling",
      },
      hurt: "struck: the whole round body thrown back to the RIGHT, the weight on the rear foot, the toes of the front foot off the ground, both arms flung up loosely with the hands open, the mouth twisted, both eyes squeezed shut, the bangs and the fur left behind and flung to the LEFT",
      reel: "rocking back to the LEFT on two flat feet, the round body tilted, the FAR hand held out to the LEFT to catch itself, the NEAR arm hanging, the bangs across the brows, the mouth crooked, one eye open, the other still shut",
      gather:
        "sunk into a low, wide ball, the knees bent out, the weight back, both arms drawn in and the two fists pressed together before the belly, the face sunk into the fur, the eyes fixed on the hero from under the bangs",
      rage: "leaning forward and roaring, both feet planted wide, the mouth wide open with its fangs showing, both arms held out low, the fists clenched, the fur standing on end all over, the eyes' colour unchanged",
      note: {
        battle:
          "지금 배율은 전투 10/23 입니다(옛 그림 키의 1.18배). 두 주먹을 든 charge 는 일격의 준비와 MAUL 예고(CHG)에 쓰여 오래 보이고, 주먹은 닿는 순간인 attack 에서만 내려옵니다. 지금 시트의 attack 은 한 발로 서서 한 팔만 뻗어 와서 두 주먹 내리치기로 다시 요청합니다.",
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
      h: LIKE.imp.h,
      battle: FIRE_IMP_BATTLE,
      bg: "#00FF00",
      body: "biped",
      gaps: "between its wings, between its legs, under an arm",
      fine: 52,
      size: { battle: 245, map: 150 },
      largest: "the lunge, its body stretched out level",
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
      blow: {
        charge:
          "crouched on both feet, the knees bent deep, the weight back, both arms thrown up beside the head with the claws spread, the wings raised and open behind them, the tail curled up stiff, the teeth bared, the eyes on the hero",
        lunge:
          "swooping in low off the ground, the body stretched out level to the LEFT, the head first, one clawed hand reaching past the face, the other arm bent back, the wings raised behind, the feet trailing on the RIGHT, the tail streaming after them, the mouth opening",
        attack:
          "the front foot landed, its knee bent under the weight, the rear foot coming down behind, the reaching hand raked down in front to the LEFT, the claws spread, the shoulder turned in after it, the mouth open, the wings still up behind, the tail whipped up",
        recover:
          "crouched over the front foot, both feet down, the arm swung past across the body, the other hand held out low for balance, the wings coming down half open, the tail swinging low behind, the mouth shut, the eyes on the hero",
      },
      hurt: "struck: the head and the body thrown back to the RIGHT, the weight on the rear heel, both fists jerked up before the chest, the wings half shut, the fangs gritted, both eyes squeezed shut, the tail left behind and kinked under it",
      reel: "tottering, the front foot lifted a little off the ground, both arms held out for balance, the NEAR wing open, the FAR one still half shut, the tail swung low, the mouth crooked, one eye open, the other still shut",
      gather:
        "crouched low on both feet, the elbows drawn in, the claws together before the belly, the wings drawn in behind the back, the head down so that both horns point at the hero, the tail curled close behind, the eyes fixed on the hero from under the brows",
      rage: "leaning forward over bent knees and shrieking, the mouth wide open with every fang showing, the wings spread wide, the claws out at both sides, the ears laid back, the tail raised stiff",
      fix: "no stray specks lie over the horns or beside the face",
      note: {
        battle:
          "지금 배율은 전투 4/9 입니다. 날개를 접었던 옛 그림과 달리 날개를 펼쳐 와서 키가 아니라 그려진 면적으로 맞췄습니다(늑대와 같은 방식). 덮치는 그림은 이제 lunge 이고 attack 은 발을 딛고 할퀴는 순간입니다. 지금 시트는 뿔 위와 얼굴 곁에 검은 점과 초록 얼룩이 남았으니 새 그림에 없는지 봅니다.",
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
      h: 230,
      battle: SALAMANDER_BATTLE,
      bg: "#00FF00",
      body: "quadruped",
      fine: 42,
      size: { battle: 220, map: 112 },
      largest: "the reel, its neck swaying over and its tail swung out behind",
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
      blow: {
        charge:
          "reared up on its bent hind legs, the root of the tail braced behind them, the chest lifted, both forelegs drawn up before it with the claws hanging, the head pulled back over the shoulders, the crest standing up, the mouth shut, the eyes on the hero",
        lunge:
          "springing in low, all four feet off the ground, the body stretched long to the LEFT, the forelegs reaching with the claws spread, the hind legs stretched out behind from the push, the crest laid back, the tail streaming behind, the jaws opening, the mouth empty",
        attack:
          "the forefeet slammed down in front, the elbows bent under the weight, the neck thrust out to the LEFT, the jaws wide open in the bite, the mouth empty, the hind feet landing close behind, the rump still up, the tail whipped up over it",
        recover:
          "the jaws shut, the neck drawing back, all four feet down, the forelegs braced wide, the belly low, the weight sliding back onto the hind legs, the crest settling, the tail swinging down into its curl, the eyes on the hero",
      },
      hurt: "struck: the head and the chest thrown back to the RIGHT, the weight on the hind legs, both forefeet jerked off the ground and drawn in, both eyes squeezed shut, the teeth gritted, the crest pressed flat, the tail curled tight",
      reel: "the forefeet down again, set wide and unevenly, the neck swaying over to the LEFT, the head tilted, the belly sagging, the tail swung out loose behind, one eye open, the other still shut",
      gather:
        "pressed flat to the ground, the four legs drawn in with the elbows standing high, the neck bent and the head pulled back low, the crest laid flat, the tail wound tight behind, the mouth shut, the eyes fixed on the hero",
      rage: "the forelegs braced wide, the neck raised, the jaws wide open in a roar, the mouth empty, the chest pushed out, the crest standing up at its tallest, the tail raised stiff",
      note: {
        battle:
          "지금 배율은 전투 5/12 입니다. 키와 길이가 같던 옛 그림과 달리 길고 낮게 와서 그려진 면적으로 맞추되, 다섯 마리 무리에서 꼬리가 너무 겹치지 않게 거미처럼 조금 작게 넣었습니다. 몸을 일으킨 charge 는 FLAME SPIT 예고(CHG)에도 쓰여 오래 보입니다. FLAME SPIT 의 불은 게임이 idle 의 주둥이 끝에서 그리니, 입에 불이 그려지지 않았는지 보고 새 시트를 넣으면 그 자리를 다시 잽니다.",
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
