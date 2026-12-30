// Load order: after common.js, foe.js and monsters.js (`monsterData`, whose
// bodies, poses and sizes these take). The rare variants' cards.
(() => {
  const P = window.SPRITE_PACK;
  const { SHEETS, foeCards, monsterData, recoloured } = P;

  // Each present sheet was asked as its kind's twin, came at its kind's size
  // and is packed at its kind's ratio. The new ones are drawn by guides of its
  // own build, as tall as its kind's (refs/gait-<id>.png), or into its own
  // battle poses (refs/fill-<id>.png), so it stands in the game as large as its
  // kind does.
  // `same`, `seen` and `fill` are each one's own: its kind's leave out colours
  // and what the two do not share, so these name it (the CURSED GOBLIN's hood,
  // the AURORA MOTH's bands and its back with no collar), and a variant's
  // battle poses came otherwise than its kind's (the GOLDEN SLIME's attack is
  // in the air, the SLIME's on the ground).
  const variants = [
    recoloured(monsterData.slime, {
      id: "goldSlime",
      ko: "골든 슬라임 (동굴 희귀종)",
      en: "GOLDEN SLIME",
      have: `${SHEETS}golden-slime.png`,
      done: {
        battle: "golden-slime-battle.png",
        motion: "golden-slime-motion-1.png",
        map: "golden-slime-walk.png",
      },
      came: { map: "golden-slime-walk-1.png" },
      h: 230,
      bg: "#0000FF",
      look: "the cave's rare golden slime: a jelly slime shaped like a drop with a pointed tip, in shining gold with deep amber shading and a cream-white shine, two big dark oval eyes",
      same: "shining gold jelly with its deep amber shading, smooth drop shape with its one pointed tip, cream-white shine, two big dark oval eyes with a white glint in each, and smooth round base",
      seen: {
        what: "the pointed tip, the two eyes and the shine",
        front:
          "the one pointed tip grows out of the middle of the top; the two dark eyes are level and alike, one on each side of the middle, a white glint in each. The cream-white shine is at the upper LEFT, the deep amber shading low along the RIGHT, and the base is one smooth round line.",
        back: "the pointed tip grows out of the middle of the top and the jelly under it is plain gold, no eyes. The cream-white shine is at the upper LEFT, the amber shading low down, and the base is one smooth round line.",
        side: "both eyes are on the LEFT half, the farther one close to the edge, the shine above them; the RIGHT half is plain gold with the amber shading low on it. The base is one smooth round line, with no tail, no foot and no lump.",
      },
      fill: {
        who: "shining golden jelly drop: deep amber shading, the one pointed tip bending to the RIGHT, two big dark brown oval eyes with a white glint in each, the cream-white shine at the upper LEFT",
        exact:
          "One body, one tip, two eyes; no mouth, no arms, no legs, no loose drops. In the six new frames there are no brows, the top has only its one tip and the base is one smooth round line",
        blow: "LEAP",
        charge: "is squashed low and wide",
        lunge:
          "springing out of the squash: the body taller and narrower than column 1, slanting to the LEFT, its front end just off the ground, its weight on the back end at the RIGHT, the tip streaming back",
        attack:
          "the leap itself, stretched out in the air to the LEFT, a long tail of jelly down to the ground at the RIGHT",
        recover:
          "landing: the front end down on the ground at the LEFT, the tail drawn in, the body sagged long and low, the tip flopped forward to the LEFT",
        hurt: "the eyes squeezed shut",
        reel: "the body swung over to the LEFT past its middle, lopsided, a little taller than at rest, the tip left behind far over to the RIGHT",
        gather:
          "settled low and round, all the jelly of row 1 still in it: as tall as the squash of row 2 and nearly as wide, the sides bulging, the same smooth round base flat on the ground, the tip shorter, the two eyes open as in row 1, without brows, fixed ahead",
        rage: "its rage, with angry brows, small spikes and a ragged base",
      },
      note: {
        battle:
          "지금 attack 이 공중으로 뛴 그림이라 lunge 는 박차는 순간, recover 는 내려앉은 순간입니다. rage 의 꼭대기 가시와 갈라진 밑단이 새 여섯 칸에 옮지 않았는지 봅니다. attack 곁에 튀던 방울 셋은 그림 1 에서 뺐습니다.",
        map: "지금 side 는 뛰어오른 채 아래에 착지 표시를 그려 와서 표시를 떼고 땅에 세워 씁니다. 새 시트에는 그 표시가 없어야 합니다.",
      },
    }),
    recoloured(monsterData.slime, {
      id: "magmaSlime",
      ko: "마그마 슬라임 (화산)",
      en: "MAGMA SLIME",
      have: `${SHEETS}magma-slime.png`,
      done: {
        battle: "magma-slime-battle.png",
        motion: "magma-slime-motion-1.png",
        map: "magma-slime-walk.png",
      },
      came: { map: "magma-slime-walk-1.png" },
      h: 220,
      bg: "#0000FF",
      look: "the volcano's slime: a jelly slime shaped like a drop with a pointed tip, in molten orange with deep red patches like cooling crust and a pale yellow shine, two big dark oval eyes",
      same: "molten orange jelly with its deep red patches and the bright orange seams between them, smooth drop shape with its one pointed tip, pale yellow shine, two big dark oval eyes with a white glint in each, and smooth round base",
      seen: {
        what: "the pointed tip, the two eyes and the deep red patches",
        front:
          "the one pointed tip grows out of the middle of the top; the two dark eyes are level and alike, one on each side of the middle, a white glint in each. The pale yellow shine is at the upper LEFT, the deep red patches lie low on the jelly, the largest on the RIGHT, and the base is one smooth round line.",
        back: "the pointed tip grows out of the middle of the top and there are no eyes. The pale yellow shine is at the upper LEFT, one large deep red patch low on the RIGHT and a longer one along the base on the LEFT, bright orange seams between them; the base is one smooth round line.",
        side: "both eyes are on the LEFT half, bright orange round them, the farther one close to the edge, the shine above them; the deep red patches lie low on the RIGHT half. The base is one smooth round line, with no tail, no foot, no lump and no flame.",
      },
      fill: {
        who: "molten jelly drop: bright orange with deep red patches like cooling crust, the one pointed tip bending to the RIGHT, two big dark brown oval eyes with a white glint in each, the pale yellow shine at the upper LEFT",
        exact:
          "One body, one tip, two eyes; no mouth, no arms, no legs, no loose drops, no flames, no smoke. In the six new frames there are no brows, the top has only its one tip and the base is one smooth round line",
        blow: "LEAP",
        charge: "is squashed low and wide",
        lunge:
          "springing out of the squash: the body taller and narrower than column 1, slanting to the LEFT, its front end just off the ground, its weight on the back end at the RIGHT, the tip streaming back",
        attack:
          "the leap itself, stretched out in the air to the LEFT, small spikes on its back, a long tail of jelly down to the ground at the RIGHT",
        recover:
          "landing: the front end down on the ground at the LEFT, the tail drawn in, the body sagged long and low, the tip flopped forward to the LEFT",
        hurt: "the eyes squeezed shut",
        reel: "the body swung over to the LEFT past its middle, lopsided, a little taller than at rest, the tip left behind far over to the RIGHT",
        gather:
          "settled low and round, all the jelly of row 1 still in it: as tall as the squash of row 2 and nearly as wide, the sides bulging, the same smooth round base flat on the ground, the tip shorter, the two eyes open as in row 1, without brows, fixed ahead",
        rage: "its rage, with angry brows, small spikes and a ragged base",
      },
      note: {
        battle:
          "골든 슬라임과 같은 자세입니다. attack 의 등과 rage 의 꼭대기에 난 가시가 새 여섯 칸에 옮지 않았는지, 불꽃이나 연기가 없는지, 짙은 빨강 얼룩의 자리가 칸마다 비슷한지 봅니다.",
        map: "지금 side 는 골든 슬라임처럼 아래에 착지 표시를 그려 왔습니다. 새 시트에는 그 표시가 없어야 합니다.",
      },
    }),
    recoloured(monsterData.goblin, {
      id: "cursedGoblin",
      ko: "저주받은 고블린 (동굴 희귀종)",
      en: "CURSED GOBLIN",
      have: `${SHEETS}cursed-goblin.png`,
      done: {
        battle: "cursed-goblin-battle.png",
        motion: "cursed-goblin-motion-1.png",
        map: "cursed-goblin-walk.png",
      },
      h: 260,
      bg: "#00FF00",
      look: "the cave's rare cursed goblin: a small violet-skinned goblin with glowing gold eyes and a smirk, in dark purple-grey leather, an ashen grey-violet club in one hand",
      same: "violet skin, big pointed ears, tuft of violet hair, gold eyes under angry brows, one small fang, dark purple-grey tunic with a folded hood and ragged hem, leather belt with a square silver buckle, wristbands, bare feet and ashen grey-violet club with a blunt, chipped head",
      seen: {
        what: "the club, the ears and the hooded tunic",
        front:
          "an ear stands out to each side of the head, both alike, the tuft on the middle of the top. The folded hood lies round the neck, the silver buckle in the middle of the belt; the club is in the fist on the LEFT, its thick head up and out to the LEFT, clear of the body, and the fist on the RIGHT is empty.",
        back: "the head has the tuft on top and an ear out to each side, no face. The folded hood lies between the shoulders, the belt has no buckle; the club is in the fist on the RIGHT, its thick head up and out to the RIGHT, and the fist on the LEFT is empty.",
        side: "the face is on the LEFT, the NEAR ear swept back to the RIGHT. The FAR ear is as broad at its root as in IMAGE 1, a pointed ear leaning out to the LEFT from the side of the head, never a thin horn on the crown; the hair is one tuft swept back, not a crown of points. The hood lies behind the neck; the club is in the FAR hand ahead of the body, its thick head up and out to the LEFT, and the NEAR fist is empty.",
      },
      fill: {
        who: "small violet goblin: the big head with a tuft of violet hair and two long pointed ears, glowing golden eyes under angry brows, one small fang, the ragged dark purple-grey hooded tunic, the leather belt with its square silver buckle, wristbands, bare feet, the chipped ashen-grey stone club",
        exact:
          "Two arms, two hands, two legs, one club. In the six new frames the club is held in one hand, the one at the LEFT; the other hand is empty, at the RIGHT",
        blow: "BLOW",
        charge: "has the club raised over the head",
        lunge:
          "running in: the front foot striding to the LEFT, the rear foot pushing off on its toes, the body tipped forward, the club still high and just starting down, the empty hand swung back to the RIGHT, the ears and the rags streaming back, the mouth beginning to open",
        attack:
          "the moment it lands, a long low stride, the club swung out in front to the LEFT, the mouth open",
        recover:
          "just after the blow: bent low over the front knee, both feet down, the club's thick head resting on the ground in front at the LEFT, the empty arm hanging back at the RIGHT, the ears drooping, the mouth shut, the eyes coming up",
        hurt: "the eyes squeezed shut, the mouth open",
        reel: "a wide stance on two flat feet, the body swaying back to the RIGHT, the empty arm held out to the RIGHT for balance, the club hanging low at the LEFT, one ear bent, the mouth twisted",
        gather:
          "crouched low on wide bent knees, the head sunk into the hood, the ears laid back, the club held low at the LEFT, the empty fist on its knee, the golden eyes fixed ahead from under the brows",
        rage: "a roar, the mouth wide open",
        face: "the golden eyes of row 1 again, both open",
      },
      note: {
        battle:
          "처음 받은 charge 는 손이 셋이라 새 칸은 곤봉을 화면 왼쪽 손 하나로만 쥐게 했습니다. 손이 둘인지 셉니다. 팔다리와 곤봉이 고블린보다 가는 그대로인지도 봅니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지(앞모습은 왼쪽, 뒷모습은 오른쪽, 옆모습은 먼 쪽 손), 뒷모습의 어깨에 접힌 두건이 있는지, 팔다리와 곤봉이 고블린보다 가는지 봅니다.",
      },
    }),
    recoloured(monsterData.wasp, {
      id: "silverWasp",
      ko: "실버 말벌 (숲 희귀종)",
      en: "SILVER WASP",
      have: `${SHEETS}silver-wasp.png`,
      done: {
        battle: "silver-wasp-battle.png",
        motion: "silver-wasp-motion-1.png",
        map: "silver-wasp-walk.png",
      },
      second: { motion: "silver-wasp-motion-2.png" },
      came: { map: "silver-wasp-walk-1.png" },
      h: 310,
      bg: "#00FF00",
      look: "the forest's rare silver wasp: a chubby wasp in polished steel silver with near-black bands, big black visor eyes with a shine, short antennae, a stinger, pale blue glassy wings drawn fully opaque",
      same: "polished steel-silver head and body, near-black bands round the abdomen, big black visor eyes, two short curved dark antennae, six thin dark legs, pale silver stinger, and four pale blue veined wings, a large and a small one on each side",
      seen: {
        what: "the four wings, the antennae and the stinger",
        front:
          "a black visor eye fills each side of the silver face, the antennae curve up and outward, both alike. A large wing with the small one right under it is joined behind each shoulder; three thin legs hang on each side of the chest, the banded abdomen below it in the middle, the stinger lowest.",
        back: "the round back of the head shows between the wings, both antennae above it, no eyes: leave out the dark rims at its sides in IMAGE 1. A large wing and a small one under it are joined to the back on each side; the banded abdomen hangs down the middle, the stinger lowest, the legs curling out past both sides of it.",
        side: "the head is on the LEFT, one visor eye whole and an edge of the other, both antennae curving to the LEFT. The NEAR large wing and the small one are joined to the top of the chest, the FAR pair behind them; the abdomen hangs back to the RIGHT, the stinger at its end, the six legs under the chest.",
      },
      fill: {
        who: "steel-silver wasp: the pointed silver head with big glossy black visor eyes, two short curved dark antennae, the silver thorax, pale sky-blue veined wings, the abdomen banded in silver and near-black with its white sting, thin jointed dark legs",
        exact:
          "Exactly two antennae, the same wings, never more than six legs, one sting; the head is never a plain round ball",
        beat: [
          "the wings up to the RIGHT",
          "the same body, the wings swept down: they point down and back to the RIGHT past the thorax",
          "the same body, the wings on their way up again, level, pointing straight back to the RIGHT",
        ],
        blow: "ATTACK",
        charge:
          "is drawn back, the abdomen curled under, the sting pointing down to the LEFT, the wings high",
        lunge:
          "darting in to the LEFT, head first: the body tipping forward toward column 3, the abdomen uncurling, the sting pointing straight down, the wings swept back to the RIGHT, the antennae and the legs trailing, the mouth shut",
        attack:
          "the moment it strikes, the body stretched out level, the sting pointing back to the RIGHT, the mouth shut",
        recover:
          "just after: the abdomen dropping back under the body, the sting pointing down to the RIGHT, the head lifting, the wings spread wide to brake, the legs hanging loose",
        hurt: "the eye squeezed to a dark slash, the teeth gritted",
        reel: "tilted over to the RIGHT in the air, not standing, one pair of wings wide open and the other half shut, the legs dangling unevenly, one antenna up and one bent",
        gather:
          "the body curled together, the head low over the drawn-up legs, the abdomen pulled in under it, the wings laid back close together, the antennae low",
        rage: "its rage, the mouth wide open",
        face: "the big black visor eyes of row 1 again, the mouth shut",
      },
      note: {
        battle:
          "말벌과 달리 attack 에서 입을 다물고 있어 lunge 도 다문 입입니다. 침은 말린 charge(왼쪽 아래)에서 뻗은 attack(오른쪽)으로 펴지니 lunge 에서는 곧게 아래입니다. 지금 attack 에 셋이던 더듬이는 그림 1 에서 둘로 고쳤습니다. 더듬이가 둘인지, 다리 사이에 다른 초록이 남지 않았는지 봅니다.",
        map: "다리와 턱 밑 틈에 배경색이 다른 초록으로 남지 않았는지도 봅니다.",
      },
    }),
    recoloured(monsterData.frostMoth, {
      id: "auroraMoth",
      ko: "오로라 나방 (설원 희귀종)",
      en: "AURORA MOTH",
      have: `${SHEETS}aurora-moth.png`,
      done: {
        battle: "aurora-moth-battle.png",
        motion: "aurora-moth-motion-1.png",
        map: "aurora-moth-walk.png",
      },
      second: { motion: "aurora-moth-motion-2.png" },
      came: { map: "aurora-moth-walk-1.png" },
      h: 290,
      bg: "#00FF00",
      look: "the snow field's rare aurora moth: broad wings in northern-lights colours (mint green at the root, violet above, cream and pale pink below, a deep violet edge with small white spots), a lilac segmented body with a fluffy lilac collar, gold eyes, feathery antennae, a deep violet outline",
      same: "four broad wings with their colour bands in the same order (mint green at the root, violet above, cream and pale pink below, a deep violet edge with small white spots), lilac head, gold eyes, two cream feathery antennae, fluffy pale lilac collar and lilac segmented body with its pointed tip, no legs",
      seen: {
        what: "the four wings, the antennae and the collar",
        front:
          "both gold eyes are seen, the antennae stand up in a V, the fluffy collar lies under the chin. A large wing and a small one below it are joined to each side, the colour bands alike on both: mint green nearest the body, the violet edge outside; the abdomen hangs to its pointed tip, ringed all the way down. It has NO legs: the small brown ones of IMAGE 2 are not its own.",
        back: "the smooth back of the head shows under the V of the antennae, no eyes and no collar, only bare shoulders. A large wing and a small one below it are joined to the back on each side, the bands as from the front; the abdomen hangs down the middle to its tip.",
        side: "the face is on the LEFT, both gold eyes seen, the collar under it. The NEAR large wing is joined to the back with the small one below it, mint green at the root, the FAR pair beyond the body, never before the face; the abdomen hangs down, its tip toward the RIGHT, no legs ahead of it.",
      },
      fill: {
        who: "aurora moth: the smooth lilac head with two slanted golden yellow eyes, two cream feathery antennae in a V, the fluffy pale lilac collar, under it a short round dark violet belly with one large cone hanging from it at the RIGHT, ringed across by dark lines and ending in a point, and a second cone half as large at the LEFT, NO LEGS, wings banded in mint green at the root, violet, cream and pink, with a deep violet edge and white spots",
        exact:
          "Two antennae; at the RIGHT a large wing and a small one below it, both whole, the colour bands always in the same order; of the far wings only what shows past the head at the LEFT",
        beat: [
          "the large wing raised to the RIGHT, the small one below it",
          "the same body, the wings beaten down: the large wing sweeps down to the RIGHT over the small one, its tip as low as the tip of the body",
          "the same body, the wings on their way up: both raised steeply over the back, closer together, the tips high above the antennae",
        ],
        blow: "SWOOP",
        charge:
          "is drawn back, the head low, the wings swept back to the RIGHT",
        lunge:
          "setting off to the LEFT, head first: the body tipping level, the wings beaten down and back to the RIGHT, each still a whole wing, the antennae blown back, the large cone trailing",
        attack:
          "the moment it strikes, the large wing raised high at the RIGHT, the far one upright behind the antennae",
        recover:
          "just after: the body swinging upright, its tip hanging down again, the wings thrown wide open to brake, the head drawn back into the collar, the antennae springing up",
        hurt: "the eyes squeezed shut",
        reel: "tilted over to the RIGHT in the air, the large wing wide open, the small one half shut, one antenna up and one drooping, the two cones dangling",
        gather:
          "the wings folded up together close over the back, the head tucked down into the collar, the antennae laid back, the body curled under, the golden eyes fixed ahead",
        rage: "its rage, the eyes fierce, wings spread on both sides",
        face: "the golden eyes of row 1 again, both open",
      },
      note: {
        battle:
          "지금 자세는 먼 쪽 날개가 머리 뒤로 조금만 보이니 새 칸도 그대로 두고, 가까운 쪽 큰 날개와 작은 날개가 온전한지와 색 띠의 순서를 봅니다. 날개의 민트색이 초록 배경과 함께 지워지지 않았는지도 봅니다.",
        map: "날개의 색 띠가 칸마다 같은 순서인지, 뒷모습에 목 털이 없는지 봅니다.",
      },
    }),
    recoloured(monsterData.fireImp, {
      id: "gildedImp",
      ko: "길디드 임프 (화산 희귀종)",
      en: "GILDED IMP",
      have: `${SHEETS}gilded-imp.png`,
      done: {
        battle: "gilded-imp-battle.png",
        motion: "gilded-imp-motion-1.png",
        map: "gilded-imp-walk.png",
      },
      h: 280,
      bg: "#0000FF",
      look: "the volcano's rare gilded imp: a small chubby imp cast in gold, amber shading and amber bat wings, curled ivory horns, a pointed tail, a mischievous grin, glowing aquamarine eyes",
      same: "polished gold skin with its amber shading, curled ivory horns, small spike of gold between them, big pointed ears, slanted aquamarine eyes, toothy grin, round belly, amber bat wings on gold ribs, small clawed hands and feet, and thin gold tail with its arrowhead tip",
      seen: {
        what: "the horns, the wings and the tail",
        front:
          "a curled horn rises from each side of the head, both alike, their points turned in, a pointed ear under each. A half-open amber wing shows behind each shoulder, both alike; the tail comes out low behind the leg on the RIGHT and curls up on that side, its arrowhead clear of both legs.",
        back: "the round gold back of the head stands between the two horns, the small spike on top, no face. A half-open wing is joined to the back on each side of the spine, both alike; the tail leaves the rump and curls out to the RIGHT, its arrowhead up, clear of both feet.",
        side: "the face is on the LEFT, grinning with its teeth showing, both horns seen, the NEAR ear swept back to the RIGHT. The NEAR wing stands half open behind the shoulder on the RIGHT, the edge of the FAR one shows beyond the head on the LEFT; the tail runs out low behind to the RIGHT, its arrowhead up.",
      },
      fill: {
        who: "chubby imp cast in shining gold with amber shading: the big round head with two ringed ivory horns and a small spike of gold between them, pointed ears, slanted bright turquoise eyes, the toothy mouth, clawed hands and feet, two amber bat wings on gold ribs, the thin gold tail with its arrowhead",
        exact:
          "Two horns, two arms, two legs, two wings, one tail, always at the RIGHT; an arm never covers the face; no coins, no sparkles",
        stays: "the feet, the legs, the arms, the wings and the tail",
        blow: "POUNCE",
        charge: "is crouched, both fists up beside the head, grinning",
        lunge:
          "setting off: the body tipping forward to the LEFT, both fists opening and starting to reach out below the chin, the front foot off the ground, the rear foot pushing off on its toes, the wings sweeping up behind, the tail streaming, the mouth opening",
        attack:
          "the pounce itself, stretched out in the air to the LEFT, both hands reaching ahead, the legs trailing, the mouth wide open",
        recover:
          "landing: both feet down, crouched over the front foot, both hands low in front at the LEFT, the wings half open, the tail low, the mouth shut in a grin",
        hurt: "the eyes squeezed shut, both fists up",
        reel: "tottering on a wide stance, the body swaying back to the RIGHT, both arms held out for balance, one wing open and the other half shut, the tail swung low, the mouth crooked",
        gather:
          "crouched low on both feet, the elbows drawn in, the claws together before the belly, the wings drawn in behind the back, the head down so that both horns point to the LEFT, the eyes fixed ahead from under the brows",
        rage: "a shriek, the mouth wide open",
        face: "the turquoise eyes of row 1 again, both open",
      },
      note: {
        battle:
          "파이어 임프와 달리 두 손을 함께 뻗어 덮칩니다. 팔이 얼굴을 가리지 않는지 봅니다(사이 컷에서 한 번 가려 왔습니다). 지금 idle2 에 셋이던 발은 그림 1 에서 둘로 고쳤으니 새 칸의 발도 둘인지 셉니다.",
        map: "날지 않고 걷는 몬스터입니다. 발이 땅을 딛는지, 꼬리가 늘 오른쪽에 있는지 봅니다.",
      },
    }),
  ].flatMap(foeCards);

  Object.assign(P, {
    variants,
  });
})();
