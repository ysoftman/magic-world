// Load order: after common.js and foe.js. The bosses' and the giant's cards.
(() => {
  const P = window.SPRITE_PACK;
  const { SHEETS, TROLL_BATTLE, foe } = P;

  const bosses = [
    foe({
      id: "king",
      group: "보스·거인",
      ko: "킹 슬라임 (동굴 보스)",
      en: "KING SLIME",
      boss: true,
      have: `${SHEETS}king-slime.png`,
      h: 280,
      bg: "#00FF00",
      move: "hopping",
      look: "a huge royal-blue slime king: a glossy jelly dome with a wobbly drooping rim, two big black oval eyes, a white shine on top, a small gold crown set with a blue gem",
      plan: "A jelly blob only: no arms, no legs, no body, no neck, no clothes, no cape; the crown sits right on the jelly.",
      charge: "squashed flat and wide, gathering power",
      attack: "body slam: stretched forward and low, lunging to the LEFT",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    foe({
      id: "troll",
      group: "보스·거인",
      ko: "트롤 킹 (마을 거인)",
      en: "TROLL KING",
      boss: true,
      have: `${SHEETS}troll-king.png`,
      h: 360,
      battle: TROLL_BATTLE,
      bg: "#0000FF",
      look: "a hulking green troll king: olive-green skin with darker mossy patches, a small gold crown, red eyes under heavy brows, tusks, long arms, a ragged brown loincloth, a big wooden club in one hand",
      plan: "A hunched giant on two legs with long arms reaching to the knees. The weapon is a wooden club, not a hammer.",
      charge: "club raised high behind the head with both hands",
      attack: "club smashed down in front of him",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 거인은 이 하나뿐입니다.",
    }),
    foe({
      id: "mossGolem",
      group: "보스·거인",
      ko: "모스 골렘 (숲 보스)",
      en: "MOSS GOLEM",
      boss: true,
      have: `${SHEETS}moss-golem.png`,
      h: 330,
      bg: "#0000FF",
      look: "a stone golem built of rounded beige-grey boulders, green moss growing over the head, shoulders and arms, dark deep-set eyes, huge fists, short thick legs, hunched forward",
      plan: "Made only of stacked boulders: no skin, no clothes, no weapon.",
      charge: "fist drawn far back, body twisted",
      attack: "a straight punch, stone fist thrust forward to the LEFT",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
    // Asked as the MOSS GOLEM's twin in ice (that sheet its IMAGE 2), so
    // drawn again from its own sheet as the MOSS GOLEM is
    foe({
      id: "iceGolem",
      group: "보스·거인",
      ko: "글레이셔 골렘 (설원 보스)",
      en: "GLACIER GOLEM",
      boss: true,
      have: `${SHEETS}glacier-golem.png`,
      h: 330,
      bg: "#FF00FF",
      look: "the MOSS GOLEM's twin in ice: a golem of rounded pale-blue ice boulders, glowing cyan crystal growing over the head, shoulders and arms where the moss golem has moss, dark deep-set eyes, huge fists, short thick legs, hunched forward",
      plan: "Made only of stacked ice boulders and crystal: no skin, no clothes, no weapon.",
      charge: "fist drawn far back, body twisted",
      attack: "a straight punch, ice fist thrust forward to the LEFT",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다. 숨결은 눈 아래 가면에서 나오게 맞췄으니 다시 받으면 그 자리를 다시 잽니다.",
    }),
    foe({
      id: "flameDrake",
      group: "보스·거인",
      ko: "플레임 드레이크 (화산 보스)",
      en: "FLAME DRAKE",
      boss: true,
      have: `${SHEETS}flame-drake.png`,
      h: 310,
      bg: "#00FF00",
      look: "a fiery red-orange dragon on four legs: bat-like wings, swept-back horns, a spiky crest, a long tail with a spiked tip, a pale yellow-orange belly, a toothy snout",
      plan: "A four-legged dragon with wings: no human body, no rider, no armour.",
      charge: "head pulled back, chest puffed, wings raised",
      attack: "breath pose: head thrust forward, jaws wide open; draw NO fire",
      note: "받은 시트가 전투와 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다.",
    }),
  ];

  Object.assign(P, {
    bosses,
  });
})();
