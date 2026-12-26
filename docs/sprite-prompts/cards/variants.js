// Load order: after common.js and foe.js. The rare variants' cards.
(() => {
  const P = window.SPRITE_PACK;
  const {
    FIRE_IMP_BATTLE,
    FROST_MOTH_BATTLE,
    GOBLIN_BATTLE,
    SHEETS,
    SLIME_BATTLE,
    VARIANT,
    WASP_BATTLE,
    foe,
  } = P;

  const variants = [
    // Asked as the SLIME's twin in gold (that sheet its IMAGE 2), so drawn
    // again from its own sheet as the SLIME is
    foe({
      ...VARIANT,
      id: "goldSlime",
      ko: "골든 슬라임 (동굴 희귀종)",
      en: "GOLDEN SLIME",
      have: `${SHEETS}golden-slime.png`,
      h: 230,
      battle: SLIME_BATTLE,
      map: SLIME_BATTLE / 2,
      bg: "#0000FF",
      move: "hopping",
      look: "the cave's rare golden slime: a jelly slime shaped like a drop with a pointed tip, in shining gold with deep amber shading and a cream-white shine, two big dark oval eyes",
      plan: "The SLIME in gold: the same jelly blob and poses, only its colours differ. A jelly blob only: no arms, no legs, no body, no clothes.",
      charge: "squashed flat, about to spring",
      attack: "leaping to the LEFT, body stretched long",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 슬라임 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 10/21). side 는 뛰어오른 채 아래에 착지 표시를 그려 와서, 맵에서는 표시를 떼고 땅에 세웁니다.",
    }),
    // Asked as the SLIME's twin in lava (that sheet its IMAGE 2), so drawn
    // again from its own sheet as the GOLDEN SLIME is; its hopping side came
    // over two landing ticks, packed without them (pack-sheets.py `bare`)
    foe({
      ...VARIANT,
      id: "magmaSlime",
      ko: "마그마 슬라임 (화산)",
      en: "MAGMA SLIME",
      have: `${SHEETS}magma-slime.png`,
      h: 220,
      battle: SLIME_BATTLE,
      map: SLIME_BATTLE / 2,
      bg: "#0000FF",
      move: "hopping",
      look: "the volcano's slime: a jelly slime shaped like a drop with a pointed tip, in molten orange with dark red-brown shading and a pale yellow shine, two big dark oval eyes",
      plan: "The SLIME in molten colours: the same jelly blob and poses, only its colours differ. A jelly blob only: no arms, no legs, no body, no clothes.",
      charge: "squashed flat, about to spring",
      attack: "leaping to the LEFT, body stretched long",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 슬라임 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 10/21). 골든 슬라임처럼 side 는 뛰어오른 채 아래에 착지 표시를 그려 와서, 맵에서는 표시를 떼고 땅에 세웁니다.",
    }),
    // Asked as the GOBLIN's twin (that sheet its IMAGE 2), so drawn again
    // from its own sheet as the GOBLIN is, set on its feet as the GOBLIN's
    foe({
      ...VARIANT,
      id: "cursedGoblin",
      ko: "저주받은 고블린 (동굴 희귀종)",
      en: "CURSED GOBLIN",
      have: `${SHEETS}cursed-goblin.png`,
      h: 260,
      battle: GOBLIN_BATTLE,
      map: GOBLIN_BATTLE / 2,
      bg: "#00FF00",
      look: "the cave's rare cursed goblin: a small violet-skinned goblin with big pointed ears, glowing gold eyes under angry brows, a smirk, a dark purple-grey leather tunic and belt, bare feet, an ashen grey-violet club in one hand",
      plan: "The GOBLIN in cursed colours: the same small hunched humanoid, shorter than a child, and the same poses; only its colours differ.",
      charge: "club raised behind the head",
      attack: "club swung down in front",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 고블린 시트와 같은 크기로 와서(눈 높이가 같고 팔다리·곤봉은 더 가늘게) 같은 배율로 넣었습니다(전투 5/13). 곤봉은 고블린처럼 돌진하는 동안 치켜들고 닿는 순간 휘두릅니다.",
    }),
    // Asked as the WASP's twin in steel (that sheet its IMAGE 2), so drawn
    // again from its own sheet, its frames packed as the WASP's (pack-sheets.py
    // `flat` and `ground`)
    foe({
      ...VARIANT,
      id: "silverWasp",
      ko: "실버 말벌 (숲 희귀종)",
      en: "SILVER WASP",
      have: `${SHEETS}silver-wasp.png`,
      h: 310,
      battle: WASP_BATTLE,
      map: WASP_BATTLE / 2,
      bg: "#00FF00",
      move: "flying",
      look: "the forest's rare silver wasp: a chubby wasp in polished steel silver with near-black bands, big black visor eyes with a shine, short antennae, a stinger, pale blue glassy wings drawn fully opaque",
      plan: "The WASP in silver: the same insect (head, thorax and striped abdomen, six thin legs, two wings) and poses, only its colours differ; no human body. It hovers: its body at the same height in every frame.",
      charge: "abdomen curled under, stinger pulled back",
      attack: "stinger thrust forward",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 말벌 시트와 같은 크기로 와서(날개만 조금 높게) 같은 배율로 넣었습니다(전투 10/29). 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만 맵에서 말벌과 같은 크기가 되게 두었습니다.",
    }),
    // Asked as the FROST MOTH's twin (that sheet its IMAGE 2), so drawn again
    // from its own sheet, its frames packed as the FROST MOTH's
    // (pack-sheets.py `flat` and `ground`)
    foe({
      ...VARIANT,
      id: "auroraMoth",
      ko: "오로라 나방 (설원 희귀종)",
      en: "AURORA MOTH",
      have: `${SHEETS}aurora-moth.png`,
      h: 290,
      battle: FROST_MOTH_BATTLE,
      map: FROST_MOTH_BATTLE / 2,
      bg: "#00FF00",
      move: "flying",
      look: "the snow field's rare aurora moth: broad wings in northern-lights colours (deep violet at the edges through mint green to a pale pink), a lilac segmented body, gold eyes, feathery antennae, a deep violet outline",
      plan: "The FROST MOTH in aurora colours: the same moth (a small segmented body between four broad wings) and poses, only its colours differ; no human body. It hovers: its body at the same height in every frame.",
      charge: "wings swept back",
      attack: "wings beating forward, body thrust ahead",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 서리 나방 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 10/29). 혼자 싸우는 희귀종이라 무리의 판에 묶이지 않지만 맵에서 서리 나방과 같은 크기가 되게 두었습니다.",
    }),
    // Asked as the FIRE IMP's twin in gold (that sheet its IMAGE 2), so drawn
    // again from its own sheet, its swoop packed about its whole span as the
    // FIRE IMP's (pack-sheets.py `flat`)
    foe({
      ...VARIANT,
      id: "gildedImp",
      ko: "길디드 임프 (화산 희귀종)",
      en: "GILDED IMP",
      have: `${SHEETS}gilded-imp.png`,
      h: 280,
      battle: FIRE_IMP_BATTLE,
      map: FIRE_IMP_BATTLE / 2,
      bg: "#0000FF",
      look: "the volcano's rare gilded imp: a small chubby imp cast in gold, amber shading and amber bat wings, curled ivory horns, a pointed tail, a mischievous grin, pale aquamarine glints",
      plan: "The FIRE IMP in gold: the same tiny chubby imp with small arms and legs, wings and a tail, and the same poses; only its colours differ; no clothes.",
      charge: "arms raised, wings spread",
      attack: "swooping forward, claws out",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 파이어 임프 시트와 같은 크기로 와서 같은 배율로 넣었습니다(전투 4/9). 땅에 붙어 그려진 덮치기(attack)는 파이어 임프처럼 발이 아니라 그림 전체의 가운데에 맞춥니다.",
    }),
  ];

  Object.assign(P, {
    variants,
  });
})();
