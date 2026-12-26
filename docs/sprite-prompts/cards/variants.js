// Load order: after common.js, foe.js and monsters.js (`monsterData`, whose
// bodies, poses and sizes these take). The rare variants' cards.
(() => {
  const P = window.SPRITE_PACK;
  const { SHEETS, foeCards, monsterData, recoloured } = P;

  // Each was asked as its kind's twin and came at its kind's size, so it is
  // asked so again, beside its kind's new sheets. Its battle ratio is its
  // kind's too, and it stands on a map as large as its kind does.
  const variants = [
    recoloured(monsterData.slime, {
      id: "goldSlime",
      ko: "골든 슬라임 (동굴 희귀종)",
      en: "GOLDEN SLIME",
      have: `${SHEETS}golden-slime.png`,
      h: 230,
      bg: "#0000FF",
      look: "the cave's rare golden slime: a jelly slime shaped like a drop with a pointed tip, in shining gold with deep amber shading and a cream-white shine, two big dark oval eyes",
      note: {
        battle:
          "슬라임과 같은 배율(전투 10/21)로 넣습니다. 지금 attack 에는 튄 방울 셋이 붙어 왔습니다.",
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
      look: "the volcano's slime: a jelly slime shaped like a drop with a pointed tip, in molten orange with dark red-brown shading and a pale yellow shine, two big dark oval eyes",
      note: {
        battle:
          "슬라임과 같은 배율(전투 10/21)로 넣습니다. 녹은 색만 다르고 불꽃이나 연기는 없어야 합니다.",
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
      look: "the cave's rare cursed goblin: a small violet-skinned goblin with big pointed ears, glowing gold eyes under angry brows, a smirk, a dark purple-grey leather tunic and belt, bare feet, an ashen grey-violet club in one hand",
      note: {
        battle:
          "고블린과 같은 배율(전투 5/13)로 넣습니다. 지금 시트는 눈 높이가 같고 팔다리와 곤봉이 고블린보다 가늘게 왔습니다. 곤봉은 charge 와 lunge 에서 머리 뒤에 있고 attack 에서만 내려와야 합니다.",
        map: "곤봉이 모든 칸에서 같은 손에 있는지 봅니다.",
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
      note: {
        battle:
          "말벌과 같은 배율(전투 10/29)로 넣습니다. 지금 시트는 날개만 말벌보다 조금 높게 왔습니다. 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만, 맵에서 말벌과 같은 크기가 되게 둡니다.",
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
      look: "the snow field's rare aurora moth: broad wings in northern-lights colours (deep violet at the edges through mint green to a pale pink), a lilac segmented body, gold eyes, feathery antennae, a deep violet outline",
      note: {
        battle:
          "서리 나방과 같은 배율(전투 10/29)로 넣습니다. 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만, 맵에서 서리 나방과 같은 크기가 되게 둡니다. 날개의 민트색이 초록 배경과 함께 지워지지 않았는지 봅니다.",
        map: "날개의 색 띠가 칸마다 같은 순서인지 봅니다.",
      },
    }),
    recoloured(monsterData.fireImp, {
      id: "gildedImp",
      ko: "길디드 임프 (화산 희귀종)",
      en: "GILDED IMP",
      have: `${SHEETS}gilded-imp.png`,
      h: 280,
      bg: "#0000FF",
      look: "the volcano's rare gilded imp: a small chubby imp cast in gold, amber shading and amber bat wings, curled ivory horns, a pointed tail, a mischievous grin, pale aquamarine glints",
      note: {
        battle:
          "파이어 임프와 같은 배율(전투 4/9)로 넣습니다. 이름과 달리 나는 몬스터가 아니라 발로 섭니다.",
        map: "날지 않고 걷는 몬스터입니다. 발이 땅을 딛는지 봅니다.",
      },
    }),
  ].flatMap(foeCards);

  Object.assign(P, {
    variants,
  });
})();
