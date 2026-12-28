// Load order: after common.js, foe.js and monsters.js (`monsterData`, whose
// bodies, poses and sizes these take). The rare variants' cards.
(() => {
  const P = window.SPRITE_PACK;
  const { SHEETS, foeCards, monsterData, recoloured } = P;

  // Each present sheet was asked as its kind's twin, came at its kind's size
  // and is packed at its kind's ratio. The new ones are drawn by guides of its
  // own build, as tall as its kind's (refs/battle-<id>.png, gait-<id>.png), so
  // it stands in the game as large as its kind does.
  // `same`, `seen` and `fix` are each one's own: its kind's leave out colours
  // and what the two do not share, so these name it (the CURSED GOBLIN's hood,
  // the AURORA MOTH's bands and its back with no collar), and `fix` is of its
  // own present sheet.
  const variants = [
    recoloured(monsterData.slime, {
      id: "goldSlime",
      ko: "골든 슬라임 (동굴 희귀종)",
      en: "GOLDEN SLIME",
      have: `${SHEETS}golden-slime.png`,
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
      fix: "the base never splits into points like feet, and the top has its one tip, never a row of spikes",
      note: {
        battle:
          "슬라임과 같은 크기로 넣습니다(지금 시트의 배율은 전투 10/21). 지금 시트는 attack 에 튄 방울 셋이 붙고 rage 의 꼭대기와 밑단이 여러 갈래로 갈라져 왔으니, 새 그림의 꼭지가 하나이고 밑단이 매끈한지 봅니다.",
        map: "지금 side 는 뛰어오른 채 아래에 착지 표시를 그려 와서 표시를 떼고 땅에 세워 씁니다. 새 시트에는 그 표시가 없어야 합니다.",
      },
    }),
    recoloured(monsterData.slime, {
      id: "magmaSlime",
      ko: "마그마 슬라임 (화산)",
      en: "MAGMA SLIME",
      have: `${SHEETS}magma-slime.png`,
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
      fix: "the base never splits into points like feet, and the top has its one tip, never a row of spikes",
      note: {
        battle:
          "슬라임과 같은 크기로 넣습니다(지금 시트의 배율은 전투 10/21). 녹은 색만 다르고 불꽃이나 연기는 없어야 합니다. 지금 시트는 rage 의 꼭대기와 밑단이 불꽃처럼 갈라져 왔으니, 새 그림의 꼭지가 하나이고 밑단이 매끈한지 봅니다.",
        map: "지금 side 는 골든 슬라임처럼 아래에 착지 표시를 그려 왔습니다. 새 시트에는 그 표시가 없어야 합니다.",
      },
    }),
    recoloured(monsterData.goblin, {
      id: "cursedGoblin",
      ko: "저주받은 고블린 (동굴 희귀종)",
      en: "CURSED GOBLIN",
      have: `${SHEETS}cursed-goblin.png`,
      h: 260,
      bg: "#00FF00",
      look: "the cave's rare cursed goblin: a small violet-skinned goblin with glowing gold eyes and a smirk, in dark purple-grey leather, an ashen grey-violet club in one hand",
      same: "violet skin, big pointed ears, tuft of violet hair, gold eyes under angry brows, one small fang, dark purple-grey tunic with a folded hood and ragged hem, leather belt with a square silver buckle, wristbands, bare feet and ashen grey-violet club with a blunt, chipped head",
      seen: {
        what: "the club, the ears and the hooded tunic",
        front:
          "an ear stands out to each side of the head, both alike, the tuft on the middle of the top. The folded hood lies round the neck, the silver buckle in the middle of the belt; the club is in the fist on the LEFT, its thick head up and out to the LEFT, clear of the body, and the fist on the RIGHT is empty.",
        back: "the head has the tuft on top and an ear out to each side, no face. The folded hood lies between the shoulders, the belt has no buckle; the club is in the fist on the RIGHT, its thick head up and out to the RIGHT, and the fist on the LEFT is empty.",
        side: "the face is on the LEFT, the NEAR ear swept back to the RIGHT, only the tip of the FAR one past the brow. The hood lies behind the neck; the club is in the FAR hand ahead of the body, its thick head up and out to the LEFT, and the NEAR fist is empty.",
      },
      note: {
        battle:
          "고블린과 같은 크기로 넣습니다(지금 시트의 배율은 전투 5/13). 지금 시트는 눈 높이가 고블린과 같고 팔다리와 곤봉이 더 가늘게 왔습니다. 곤봉은 charge 와 lunge 에서 머리 뒤에 있고 attack 에서만 내려와야 합니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지(앞모습은 왼쪽, 뒷모습은 오른쪽, 옆모습은 먼 쪽 손), 뒷모습의 어깨에 접힌 두건이 있는지, 팔다리와 곤봉이 고블린보다 가는지 봅니다.",
      },
    }),
    recoloured(monsterData.wasp, {
      id: "silverWasp",
      ko: "실버 말벌 (숲 희귀종)",
      en: "SILVER WASP",
      have: `${SHEETS}silver-wasp.png`,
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
      fix: "it strikes with its stinger, never with its mouth",
      note: {
        battle:
          "말벌과 같은 크기로 넣습니다(지금 시트의 배율은 전투 10/29). 지금 시트는 날개만 말벌보다 조금 높게 왔고, attack 의 침이 뒤(오른쪽)를 향합니다. 새 그림은 침이 영웅 쪽(왼쪽)을 향하는지 봅니다. 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만, 맵에서 말벌과 같은 크기가 되게 둡니다.",
        map: "다리와 턱 밑 틈에 배경색이 다른 초록으로 남지 않았는지도 봅니다.",
      },
    }),
    recoloured(monsterData.frostMoth, {
      id: "auroraMoth",
      ko: "오로라 나방 (설원 희귀종)",
      en: "AURORA MOTH",
      have: `${SHEETS}aurora-moth.png`,
      h: 290,
      bg: "#00FF00",
      look: "the snow field's rare aurora moth: broad wings in northern-lights colours (mint green at the root, violet above, cream and pale pink below, a deep violet edge with small white spots), a lilac segmented body with a fluffy lilac collar, gold eyes, feathery antennae, a deep violet outline",
      same: "four broad wings with their colour bands in the same order (mint green at the root, violet above, cream and pale pink below, a deep violet edge with small white spots), lilac head, gold eyes, two cream feathery antennae, fluffy pale lilac collar, small lilac legs and lilac segmented body with its pointed tip",
      seen: {
        what: "the four wings, the antennae and the collar",
        front:
          "both gold eyes are seen, the antennae stand up in a V, the fluffy collar lies under the chin. A large wing and a small one below it are joined to each side, the colour bands alike on both: mint green nearest the body, the violet edge outside; the abdomen hangs to its pointed tip, two small legs before it.",
        back: "the smooth back of the head shows under the V of the antennae, no eyes and no collar, only bare shoulders. A large wing and a small one below it are joined to the back on each side, the bands as from the front; the abdomen hangs down the middle to its tip.",
        side: "the face is on the LEFT, both gold eyes seen, the collar under it. The NEAR large wing is joined to the back with the small one below it, mint green at the root, the FAR pair beyond the body, never before the face; the abdomen hangs down, the small legs ahead of it, its tip toward the RIGHT.",
      },
      fix: "the FAR pair of wings is as whole as the NEAR pair, never a sliver over the head",
      note: {
        battle:
          "서리 나방과 같은 크기로 넣습니다(지금 시트의 배율은 전투 10/29). 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만, 맵에서 서리 나방과 같은 크기가 되게 둡니다. 날개의 민트색이 초록 배경과 함께 지워지지 않았는지 봅니다.",
        map: "날개의 색 띠가 칸마다 같은 순서인지, 뒷모습에 목 털이 없는지 봅니다.",
      },
    }),
    recoloured(monsterData.fireImp, {
      id: "gildedImp",
      ko: "길디드 임프 (화산 희귀종)",
      en: "GILDED IMP",
      have: `${SHEETS}gilded-imp.png`,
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
      fix: "it has two feet, never three as in that sheet's second pose",
      note: {
        battle:
          "파이어 임프와 같은 크기로 넣습니다(지금 시트의 배율은 전투 4/9). 이름과 달리 나는 몬스터가 아니라 발로 섭니다.",
        map: "날지 않고 걷는 몬스터입니다. 발이 땅을 딛는지, 꼬리가 늘 오른쪽에 있는지 봅니다.",
      },
    }),
  ].flatMap(foeCards);

  Object.assign(P, {
    variants,
  });
})();
