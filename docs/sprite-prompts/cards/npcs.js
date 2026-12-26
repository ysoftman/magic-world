// Load order: after common.js. The cards of the NPCs that stand in one place.
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    AS_IMAGE1,
    CANVAS,
    CHIBI,
    FEET,
    HERO_PLAN,
    HERO_STYLE,
    IMAGE1_GAME,
    LIKE,
    NO_EFFECTS,
    SHEETS,
    SPACING,
    background,
    bodyPlan,
    fineness,
    image1Sheet,
    onScreen,
    pixelsLine,
    sheetLine,
    shown,
    sizeLine,
    sized,
    times,
  } = P;

  // A town NPC stands in one place facing the camera. The town's seven and
  // the field's PEDDLER came so (the head comment) and stand on their own
  // sheets now (`have`, each at its own `map` ratio, the one that stands it
  // as tall as its old grid; a mark drawn beside a frame left off); a new one
  // is asked this way.
  function npc(c) {
    const like = LIKE.walk;
    const h = c.h ?? sized(c.art * 2, like);
    // a received sheet is its own IMAGE 1 and keeps its own pixels
    const images = c.have
      ? [
          image1Sheet(
            "Draw it again in the same design, drawing style, pixel density, size and layout (4 frames in one row).",
          ),
        ]
      : [IMAGE1_GAME, HERO_STYLE, pixelsLine(fineness(c.art * 2, like))];
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (town NPC), ${c.look}.`,
      ...images,
      bodyPlan(c.have ? HERO_PLAN : CHIBI),
      `VIEW: facing the camera, slightly turned (3/4), ${c.have ? "as in IMAGE 1" : "as the hero stands in the first frame of IMAGE 2"}. Not top-down, not isometric.`,
      "",
      sheetLine("4 frames in one row across its middle"),
      sizeLine(
        h,
        c.have
          ? AS_IMAGE1
          : `${times((c.art * 2) / like.art)} the hero in IMAGE 2`,
      ),
      FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      "FRAMES, left to right, all facing the camera:",
      `idle | breathing out (shoulders a little lower) | blink (eyes closed) | talking (mouth open, free hand raised a little; no "!" or speech mark beside it).${c.held ? ` Keep the ${c.held} in every frame.` : ""}`,
    ].join("\n");
    return {
      id: c.id,
      group: "마을 NPC",
      ko: c.ko,
      en: c.en,
      ref: c.have,
      style: c.have ? undefined : like.src,
      have: c.have,
      note: c.note ?? "",
      frames: ["idle idle2 blink talk"],
      smeta: {
        canvas: CANVAS,
        grid: "4x1",
        height: `${h}px`,
        game: c.have
          ? `맵 ${onScreen(h, c.map)}`
          : `맵 ${shown(c.art * 2, like)}`,
        bg: c.bg,
      },
      sheet,
    };
  }

  const npcs = [
    // Asked on green, it came on green; its breath out changes its eyes, not
    // its shoulders (pack-sheets.py elderNpc)
    npc({
      id: "elder",
      ko: "장로",
      en: "ELDER",
      art: 29,
      have: `${SHEETS}npc-elder.png`,
      h: 379,
      map: 2 / 13,
      bg: "#00FF00",
      held: "staff",
      look: "the village elder, an old man: white hair, bushy brows, a long white beard, a purple robe over a lavender front with bronze trim, a wooden staff with a curled head held in his right hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 200px)의 두 배쯤인 서 있는 키 약 379px 로 와서 옛 그림 키가 되는 맵 2/13 으로 넣었습니다(맵 58px). 숨 내쉬기는 어깨가 아니라 눈가만 조금 바뀌어 왔습니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Its talk came with a yellow "!" by the raised hand, which the packer
    // leaves off (pack-sheets.py shopNpc `bare`)
    npc({
      id: "shop",
      ko: "상점 주인",
      en: "SHOP",
      art: 28,
      have: `${SHEETS}npc-shop.png`,
      h: 425,
      map: 2 / 15,
      bg: "#00FF00",
      look: "the shop girl: long wavy brown hair with a lavender hairband, a blue dress with puffed sleeves, a white apron, brown shoes",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 190px)의 두 배쯤인 서 있는 키 약 425px 로 와서 옛 그림 키가 되는 맵 2/15 로 넣었습니다(맵 57px). 말하기 칸이 든 손 곁에 노란 '!' 를 그려 와서 게임에는 패커가 떼고 넣습니다(bare). 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Its talk came with a yellow "!" (left off, `bare`) and green smudges
    // inside the figure (erased, `key_hue`: pack-sheets.py guardNpc)
    npc({
      id: "guard",
      ko: "경비병",
      en: "GUARD",
      art: 30,
      have: `${SHEETS}npc-guard.png`,
      h: 458,
      map: 8 / 61,
      bg: "#00FF00",
      held: "spear",
      look: "the town guard, a knight: a crested steel-blue helmet open at the face, steel-blue plate armour with gold rivets and a gold belt, a short spear held in his right hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 210px)의 두 배쯤인 서 있는 키 약 458px 로 와서 옛 그림 키가 되는 맵 8/61 로 넣었습니다(맵 60px). 말하기 칸의 노란 '!' 는 패커가 떼고(bare), 말하기 칸 투구 곁과 다리 사이·창 곁에 남은 초록 얼룩은 패커 key_hue 가 지웁니다. 창 밑동이 발 곁에 서 있어 발로 세웁니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on magenta, it came on magenta; set on its head, as the bow's tip
    // and the cloak's hem reach its feet's row (pack-sheets.py hunterNpc)
    npc({
      id: "hunter",
      ko: "사냥꾼",
      en: "HUNTER",
      art: 29,
      have: `${SHEETS}npc-hunter.png`,
      h: 379,
      map: 2 / 13,
      bg: "#FF00FF",
      held: "bow",
      look: "the hunter, an elf archer: blond hair, pointed ears, a green hood and cloak, a leather tunic, a bow held in his left hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 200px)의 두 배쯤인 서 있는 키 약 379px 로 와서 옛 그림 키가 되는 맵 2/13 으로 넣었습니다(맵 58px). 활이 몸 왼쪽으로 뻗어 발이 아니라 머리로 세웁니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on green, it came on magenta, and the key took part of its violet
    // eyes (taken back, `refill`: pack-sheets.py gamblerNpc)
    npc({
      id: "gambler",
      ko: "도박꾼",
      en: "GAMBLER",
      art: 30,
      have: `${SHEETS}npc-gambler.png`,
      h: 457,
      map: 8 / 61,
      bg: "#FF00FF",
      held: "potion bottle",
      look: "the gambler, a young witch: a tall purple pointed hat with a pink band, wavy light-brown hair, a purple coat with gold trim, a small potion bottle in her left hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 210px)의 두 배쯤인 서 있는 키 약 457px 로 와서 옛 그림 키가 되는 맵 8/61 로 넣었습니다(맵 60px). 초록 배경을 요청했는데 자홍으로 와서, 자홍에 가까운 보라 눈이 키에 반쯤 지워졌고 패커 refill 이 되돌립니다. 다시 뽑을 때 초록으로 오면 refill 이 필요 없습니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on green, it came on magenta; the arc by its talk's hand is the
    // sheet's own line and stays (pack-sheets.py arenaNpc)
    npc({
      id: "arena",
      ko: "투기장 주인",
      en: "ARENA",
      art: 29,
      have: `${SHEETS}npc-arena.png`,
      h: 413,
      map: 8 / 57,
      bg: "#FF00FF",
      look: "the arena master, a young noble: fluffy blond hair, a blue cape with gold trim and a gold clasp, a blue tunic, dark trousers, brown boots",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 200px)의 두 배쯤인 서 있는 키 약 413px 로 와서 옛 그림 키가 되는 맵 8/57 로 넣었습니다(맵 58px). 초록 배경을 요청했는데 자홍으로 왔습니다. 말하기 칸 손 곁의 작은 호는 시트가 그린 동작 선이라 그대로 둡니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on green, it came on magenta; its breath out and blink crouched,
    // so it blinks on the breath out alone (npcSheets.ts BLINK_ON)
    npc({
      id: "blacksmith",
      ko: "대장장이",
      en: "BLACKSMITH",
      art: 28,
      have: `${SHEETS}npc-blacksmith.png`,
      h: 408,
      map: 4 / 29,
      bg: "#FF00FF",
      held: "hammer",
      look: "the blacksmith: a tan cloth cap, a full red-brown beard, grey sleeves over bare forearms, a leather apron to the knees, a hammer in his right hand, a work glove on the left",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 190px)의 두 배쯤인 서 있는 키 약 408px 로 와서 옛 그림 키가 되는 맵 4/29 로 넣었습니다(맵 56px). 초록 배경을 요청했는데 자홍으로 왔습니다. 숨 내쉬기·눈 감기 칸이 웅크린 자세로 와서(얼굴이 서 있기보다 1.4px 아래) 게임은 숨을 내쉬는 동안에만 깜빡입니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
    // Asked on magenta, it came on magenta, the key took part of its potion
    // (taken back, `refill`: pack-sheets.py peddlerNpc), and it came the old
    // grid's mirror image (ui/Peddler.ts turns the two the opposite ways)
    npc({
      id: "peddler",
      ko: "떠돌이 상인",
      en: "PEDDLER",
      art: 28,
      have: `${SHEETS}npc-peddler.png`,
      h: 373,
      map: 8 / 53,
      bg: "#FF00FF",
      held: "pack and the potion bottle",
      look: "the travelling peddler, a boy: a red bandana knotted at the side, brown hair, a brown tunic, a big pack on his back, a small potion bottle in his left hand",
      note: "받은 시트가 맵에 들어가 있습니다. 같은 배치로 다시 뽑을 때만 씁니다(한 줄 네 칸: 서 있기, 숨 내쉬기, 눈 감기, 말하기). 요청(약 190px)의 두 배쯤인 서 있는 키 약 373px 로 와서 옛 그림 키가 되는 맵 8/53 으로 넣었습니다(맵 56px). 물약이 자홍과 같은 색조라 키에 일부 지워졌고 패커 refill 이 되돌립니다. 옛 그림과 좌우 반대로(물약이 왼쪽, 짐이 오른쪽) 와서 게임은 영웅 쪽으로 돌 때 옛 그림과 반대로 뒤집습니다. 숨 내쉬기 칸에서 머리가 반 px 가라앉고 눈 감기 칸이 그 자세로 와서 숨을 내쉬는 동안에만 깜빡입니다. 다시 뽑으면 네 칸의 얼굴·몸이 같은 자리·크기인지, 말하기 칸 곁에 '!' 같은 표시가 없는지 봅니다.",
    }),
  ];

  Object.assign(P, {
    npc,
    npcs,
  });
})();
