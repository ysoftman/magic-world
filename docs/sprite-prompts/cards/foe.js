// Load order: after common.js. The builder of a foe's card (bosses.js,
// monsters.js and variants.js call it).
// "The head comment" in here is cards/common.js's.
(() => {
  const P = window.SPRITE_PACK;
  const {
    AS_IMAGE1,
    BATTLE,
    CANVAS,
    FEET,
    IMAGE1_GAME,
    LIKE,
    MAP,
    NO_EFFECTS,
    SPACING,
    TWIN_COLOURS,
    VIEW,
    background,
    bodyPlan,
    fineness,
    image1Sheet,
    image2,
    onScreen,
    pixelsLine,
    sheetLine,
    shown,
    sizeLine,
    sized,
    times,
    twinSheet,
  } = P;

  // ---- bosses and monsters: the received bosses' layout, 4x2, facing the hero on the left
  // The battle goes from charge to attack in one blow (foePoses.ts `blow`),
  // so the two are drawn as one move's wind-up and its landing. An ordinary
  // monster never enrages: its rage frame keeps the packer's eight and is
  // not shown.
  const FOE_FRAMES = ["idle idle2 charge attack", "hurt rage side back"];
  // `have`: its received sheet, drawn again. `like`: the received sheet a new
  // one's IMAGE 2 is (LIKE), `art` its old height beside that sheet's figure;
  // `twin`: the very character of that sheet in other colours.
  function foe(c) {
    const like = c.like;
    const h = c.h ?? (c.twin ? like.h : sized(c.art, like));
    const move = c.move ?? "walking";
    const rage = c.boss
      ? "enraged (roaring, at half health)"
      : "furious (a fiercer stance, angry eyes, roaring)";
    const images = c.have
      ? [
          image1Sheet(
            "Draw it again in the same design, drawing style, pixel density, size and layout.",
          ),
        ]
      : c.twin
        ? [TWIN_COLOURS, twinSheet(like, c.twin)]
        : [IMAGE1_GAME, image2(like)];
    // a received sheet, or a twin drawn as its IMAGE 2 is, keeps its own pixels
    const pixels = c.have || c.twin ? [] : [pixelsLine(fineness(c.art, like))];
    const beside = c.have
      ? AS_IMAGE1
      : c.twin
        ? `as tall as the ${like.name} in IMAGE 2`
        : `${times(c.art / like.art)} the standing ${like.name} in IMAGE 2`;
    // on the screen: a received sheet's by its own ratios, a twin's by its
    // IMAGE 2's, a new one's by its old height beside its IMAGE 2's figure
    const game = c.have
      ? `전투 ${onScreen(h, c.battle ?? BATTLE)} · 맵 ${onScreen(h, c.map ?? MAP)}`
      : `전투 ${c.twin ? `약 ${onScreen(h, like.k)}` : shown(c.art, like)}`;
    const sheet = [
      `Pixel-art sprite sheet of ONE game character: ${c.en} (${c.boss ? "boss" : "monster"}), ${c.look}.`,
      ...images,
      ...pixels,
      bodyPlan(c.plan),
      VIEW,
      "",
      sheetLine("4 columns x 2 rows of frames"),
      sizeLine(h, beside),
      FEET,
      SPACING,
      background(c.bg),
      NO_EFFECTS,
      "",
      "FRAMES, left to right:",
      `Row 1, battle, facing LEFT toward the hero: idle (standing ready) | breathing out (the same pose a little lower and drawn in; not wider, not moved sideways) | charge (wound up the moment before its blow: ${c.charge}) | attack (the moment the blow lands: ${c.attack})`,
      `Row 2: hurt (flinching back, eyes shut) | ${rage} | ${move}, side view facing LEFT (for the map) | ${move} away, seen from behind (for the map)`,
    ].join("\n");
    return {
      id: c.id,
      group: c.group,
      ko: c.ko,
      en: c.en,
      ref: c.have ?? c.ref,
      style: c.have ? undefined : like.src,
      twin: !!c.twin,
      have: c.have,
      note: c.note ?? "",
      frames: FOE_FRAMES,
      smeta: {
        canvas: CANVAS,
        grid: "4x2",
        height: `${h}px`,
        game,
        bg: c.bg,
      },
      sheet,
    };
  }

  // ---- the received sheet a foe's IMAGE 2 is. An ordinary monster's is an
  // ordinary monster's, not a boss's: the monsters of a field stand together
  // in a pack, and the SLIME's and the GOBLIN's are near each other in
  // fineness (40 and 43 art pixels tall, 5.5 and 6.2 px an art pixel) and
  // keep their figures apart (78 px or more), where the bosses' sheets draw
  // up to 10 px an art pixel and stand as close as 8 to 30. A body of one
  // mass (jelly, flame) after the SLIME's, one with parts (limbs, wings, a
  // weapon) after the GOBLIN's, the richer drawing.
  const styled = (key, c) => ({ like: LIKE[key], ...c });
  const MONSTER = { group: "몬스터" };
  const VARIANT = { group: "변종" };
  // A variant whose kind's sheet is here: that sheet its IMAGE 2, the same
  // body and poses in its own colours (as the GLACIER GOLEM was asked as the
  // MOSS GOLEM's). The six variants came so and are drawn again from their
  // own sheets now; a new one is asked this way.
  const recoloured = (key, thing, c) => ({
    ...VARIANT,
    like: LIKE[key],
    twin: { thing, how: "in the colours IMAGE 1 shows" },
    note: `그림 2 로 받은 ${LIKE[key].name} 시트를 첨부해 같은 몸·자세를 색만 바꿔 그리게 합니다.`,
    ...c,
  });

  Object.assign(P, {
    FOE_FRAMES,
    foe,
    styled,
    MONSTER,
    VARIANT,
    recoloured,
  });
})();
