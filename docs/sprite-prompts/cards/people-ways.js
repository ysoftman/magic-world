// Load order: after walk.js, whose words these are, and before npcs.js. A
// person's walk asked one way a sheet (P.personWays): the front, the back and
// one side of a walk card (walk.js `walker`, whose data it takes), each on cells
// of its own, as ways.js asks for a foe's.
//
// The whole walk (7x4) never came right for the hero or the townsfolk: one foot
// led both steps, and the hero's row toward the viewer ended in his back. The
// foes' ways came right one at a time, at the first try (ways.js).
//
// A card attaches the design and refs/way-<id>-<way>.png, the dressed dummy of
// the walk guide in these cells (scripts/prompt_guides/people_ways.py: the same
// eight, change them in both). A villager's design is seen the way it is asked
// for (refs/way-<who>-<way>-design.png); an NPC's one picture is of its front, so
// its back and its side are turned out of that by words (`views`).
//
// A side is asked once and the game mirrors it. An NPC's goes to the LEFT, as its
// standing sheet is turned: npcWalk.ts leaves the sprite flipped as its walk was,
// so on a row to the right it would stop turned the other way (pack it with
// `only` its left row, pack-sheets.py WALKS). A villager's goes to the RIGHT, as
// the side in its design.
//
// The first two that came (2026-12-29: the FARMER's side, the GUARD's back) had
// every foot right and the dummy's looks: a nose and hands like balls, a body
// like a box, steel hands on bare arms. So the dummy of these cells has none of
// them (people.py `lifelike`) and the LOOKS line says what is there (`LOOKS`).
//
// `file`: what the sheet is kept as, npc-<id>-walk-<way>.png or
// <who>-walk-<way>.png. Whether it came is P.CAME's to say (came.js), and
// `done` of the walk card's data that the sheet of the three is in the game.
(() => {
  const P = window.SPRITE_PACK;
  const { HERO_PLAN, LIKE, arms, fineness, heldLine, momentsOf } = P;

  const REFS = "refs/";
  const { SHEETS } = P;
  // A step's three moments and the stand, then the same with the other foot. The
  // generator's star goes on the last cell, so that is one the sheet has twice.
  const COUNT = 8;
  const COLOUR = {
    "#00FF00": ["pure green", "초록"],
    "#FF00FF": ["pure magenta", "자홍"],
  };
  const stop = (s) => s.replace(/[.\s]*$/, ".");
  const NOT_MIRRORED =
    "WRONG: the same foot ahead in both rows. Row 2 is not a mirror image of row 1: what the character wears and holds stays on its side, only the arms and legs change places.";

  // `lead`: the foot in front in row 1, then the one in row 2. `feet`, `hand`,
  // `skirt`: the stand's feet, where a thing is held, how a long skirt shows the
  // step. `own`, `turned`: IMAGE 1 where it is seen this way, and where it is an
  // NPC's front (`to`: the side it walks to). `look`: what the page's note says
  // to look at in the sheet that comes.
  const VIEWS = {
    front: {
      ko: ["앞", "앞모습"],
      look: "여덟 칸 모두 얼굴이 보이는지",
      step: "down",
      lead: ["RIGHT", "LEFT"],
      walk: () => "seen from the front, walking straight toward the viewer",
      own: () => "IMAGE 1 is the character, seen from the front, standing.",
      turned:
        "IMAGE 1 is the character's design, standing, turned a little to the LEFT. Here the whole body faces the viewer straight on.",
      seen: `The face, both eyes and the chest are seen in ALL ${COUNT}, never the back. A foot in front is lower in the picture and larger; one behind is higher, smaller, darker, half hidden.`,
      feet: "both feet flat side by side, equally large",
      hand: `in the hand on the LEFT in all ${COUNT}`,
      skirt:
        "both feet are seen under it in every picture, the foot in front with the hem pushed up over it, the lifted foot off the ground. A lifted knee pushes the front out a little; its length and width stay.",
      wrong: NOT_MIRRORED,
      check:
        "a face in every one; the large front foot is on the RIGHT in row 1 column 1 and on the LEFT in row 2 column 1",
    },
    back: {
      ko: ["뒤", "뒷모습"],
      look: "얼굴이나 앞쪽 옷이 나오지 않는지",
      step: "up",
      lead: ["LEFT", "RIGHT"],
      walk: () => "seen from behind, walking straight away from the viewer",
      own: () => "IMAGE 1 is the character, seen from behind, standing.",
      turned:
        "IMAGE 1 is the character's design, seen from the front. It does not show the back: turn this same design round, the whole body and not the head alone, until the viewer looks at its back, as the lines below say.",
      seen: `The back of the head and the back are seen in ALL ${COUNT}, never a face. A foot in front is farther off: higher, smaller, half hidden; one left behind is lowest and largest, its heel up, its sole showing.`,
      feet: "both feet flat side by side, equally large",
      hand: `in the hand on the RIGHT in all ${COUNT}, seen past the edge of the body`,
      skirt:
        "both feet are seen under it in every picture, the one left behind with its sole at the hem, the lifted one off the ground. Its length and width stay.",
      wrong: NOT_MIRRORED,
      check:
        "no face in any; the sole that shows is on the RIGHT in row 1 and on the LEFT in row 2",
    },
    side: {
      ko: ["옆", "옆모습"],
      look: "여덟 칸이 모두 같은 쪽을 보는지, 코가 얼굴 밖으로 나온 공이나 네모로 오지 않았는지",
      lead: ["NEAR", "FAR"],
      walk: (to) =>
        `seen from the side, turned a little (3/4) to the viewer, facing ${to} and walking to the ${to}`,
      own: (to) =>
        `IMAGE 1 is the character, seen from the side, facing ${to}, standing.`,
      turned:
        "IMAGE 1 is the character's design, seen from the front. It does not show the side: turn this same design to the LEFT, the whole body and not the head alone, as the lines below say.",
      seen: "The NEAR arm and leg are drawn whole over the body, the FAR ones behind it, a shade darker.",
      feet: "both feet flat under the body, the FAR one a little ahead so that both are seen",
      hand: `in the FAR hand in all ${COUNT}, before the body on the side it walks to`,
      skirt:
        "both feet are seen under it, far apart in the step, the lifted one off the ground in the weight and the passing. Its length and width stay.",
      wrong: "WRONG: the NEAR leg in front in row 2 too.",
      check:
        "the NEAR foot is ahead in row 1 column 1 and the FAR foot in row 2 column 1",
    },
  };
  // What a generator took from the dummy, by the design: `hands` what is on them,
  // `round` what the one that holds is closed round, `never` what they came as;
  // `soles` their colour (an NPC's by its shoes: no picture shows one, the
  // villagers' by row 2 of the sheets that came); `back` how the back is made,
  // where `views` says what is on it.
  const BARE = "both hands are bare skin as in IMAGE 1";
  const LOOKS = {
    elder: {
      hands: BARE,
      round: "staff",
      soles: "near-black brown",
      back: "The robe is plain purple cloth, wider toward the hem as its sides are in IMAGE 1.",
    },
    shop: {
      hands: BARE,
      soles: "dark brown",
      back: "The hair hides the apron's ties, its ends curling at the waist as in IMAGE 1.",
    },
    guard: {
      hands: BARE,
      round: "shaft",
      never: "steel gloves or balls",
      soles: "dark brown",
      back: "The back plate is one smooth plate with a single ridge down the middle, no two round bulges.",
    },
    hunter: {
      hands: `${BARE}, below brown leather wrist guards`,
      round: "bow",
      soles: "dark brown",
      back: "The quiver is one brown leather tube, aslant from the shoulder on the LEFT down toward the hip on the RIGHT.",
    },
    gambler: {
      hands: BARE,
      round: "bottle",
      soles: "dark brown",
      back: "The coat is plain purple under the hair, IMAGE 1's small gold marks near its hem alone.",
    },
    arena: {
      hands: BARE,
      soles: "dark brown",
      back: "The cape is deep blue, IMAGE 1's small gold flecks near its trim alone; its wine-red lining is not seen from behind.",
    },
    blacksmith: {
      hands:
        "the hand with the hammer is bare skin, the other wears the one brown leather glove, as in IMAGE 1",
      round: "handle",
      soles: "dark brown",
      back: "The straps lie flat on the shirt, cross once between the shoulders and meet a thin leather tie at the waist.",
    },
    peddler: {
      hands:
        "both hands wear brown fingerless gloves, the fingertips bare skin, as in IMAGE 1",
      round: "bottle",
      soles: "dark brown",
      back: "The pack is one soft leather bag, its flap down to the clasp, its lower corners round.",
    },
    farmer: {
      hands: `${BARE}, below the white wraps`,
      soles: "dark brown",
      back: "The belt is one thin plain band, and each short sleeve ends in an orange-brown edge.",
    },
    fisher: {
      hands: `${BARE}, below the rolled cuffs`,
      soles: "dark brown",
      back: "The jacket is cream white and hangs loose to the hips.",
    },
    traveler: {
      hands: `${BARE}, below the white cuffs`,
      soles: "near-black brown",
      back: "The veil falls in long soft folds, darker between them.",
    },
  };
  // `at`: the side of the hand that holds. The nose of an NPC is in no picture
  // from the side.
  function looksLine(c, way) {
    const { hands, round, never, soles, back } = LOOKS[c.guide ?? c.id];
    const at = { front: "on the LEFT", back: "on the RIGHT", side: "far" }[way];
    const one = way === "side" ? `the ${at} one` : `the one ${at}`;
    return [
      `LOOKS come from IMAGE 1 alone, never from the dummy. HANDS: ${hands}, small loose fists with fingers${round ? `, ${one} closed round the ${round}` : ""}: never ${never ?? "balls"}.`,
      way === "back"
        ? `Every sole that shows is the same ${soles}. ${back}`
        : "The eyes are IMAGE 1's, not plain black ovals.",
      ...(way === "side"
        ? [
            `The nose is only ${c.sides ? "the tiny point in the outline of the face that IMAGE 1 shows" : "a tiny point in the outline of the face"}, never a ball or a block sticking out.`,
          ]
        : []),
    ].join(" ");
  }

  // `sides` (walk.js walker): a villager
  const goes = (c) => (c.sides ? "RIGHT" : "LEFT");

  // walk.js `walker`'s data. `cape` is told from behind alone, where a hand
  // swings out past it.
  function personSheet(c, way) {
    const view = VIEWS[way];
    const side = way === "side";
    const held = !!c.held;
    const to = goes(c);
    const [a, b] = view.lead;
    const stand = `standing: ${view.feet}, ${arms(way, held).stand}.`;
    const worn = side
      ? c.views.side(`the ${to}`, `the ${to === "LEFT" ? "RIGHT" : "LEFT"}`)
      : c.views[way];
    const row = (first, other, last) =>
      [...momentsOf(way, held, first, other, { cape: c.cape, gap: true }), last]
        .map((words, i) => `${i + 1}. ${words}`)
        .join("\n");
    return [
      "Generate ONE image now from the two attached pictures and the text below: landscape 3:2, 1248 x 832 px. Do not answer with text or a question.",
      "",
      `${c.sides ? view.own(to) : view.turned} Copy its head, face, colours, clothes, outline and pixel-art style: ${c.same}.`,
      `IMAGE 2 is the pose guide, 4 columns x 2 rows, a dummy in grey stand-ins for what this character wears${held ? " and holds" : ""}. Copy the pose from it, cell by cell: which foot is in front, which is off the ground, how low the body is, where each hand is. Its blue and orange only tell its two sides apart, its grey only where a thing sits: draw none of these colours or plain shapes.`,
      "",
      `SUBJECT: a pixel-art sprite sheet of this one character, ${c.look}. ${COUNT} pictures in 4 columns x 2 rows, ${view.walk(to)} in all ${COUNT}.`,
      view.seen,
      `IN EVERY PICTURE it wears the whole outfit, each thing on the same side from one to the next: ${stop(worn)}`,
      looksLine(c, way),
      ...(held ? [heldLine(c.held, view.hand)] : []),
      ...(c.skirt
        ? [
            `SKIRT: the ${c.skirt} hides the knees, so the step shows at its hem: ${view.skirt}`,
          ]
        : []),
      "",
      `THE FEET, the part most often drawn wrong: columns 1, 2 and 3 are three moments of one step (step, weight, passing), row 1 with one foot and row 2 with the OTHER. ${view.wrong}`,
      `LEFT and RIGHT are the sides of the picture, never the character's own${side ? "; NEAR is the arm or leg toward the viewer, FAR the other" : ""}.`,
      "Row 1:",
      row(a, b, stand),
      "Row 2:",
      row(b, a, "standing: the same picture as above it."),
      "",
      `SIZE: the character is as tall as the dummy of IMAGE 2 and one size in all ${COUNT}, at most 270 px wide${held ? " with what it holds" : ""}. Head, body and hands keep one size, shape and turn; the body only sinks 6 to 10 px in the weight and rises again in the passing. In a row the lowest foot of every picture is on one level line. Each picture is in the middle of its cell, with empty background to the next and to the edges.`,
      `BODY: ${HERO_PLAN} Shoulders and waist are IMAGE 1's, never a straight box. Nothing is added that the design does not have.`,
      `MOTION: ${c.gait}. ${c.manner} ${c.sway} hang as in the standing picture: only their lowest edge sways, by an art pixel or two.`,
      "",
      `STYLE: crisp square pixels of one size, the standing character about ${fineness(c.art * 2, LIKE.walk)} of them tall, hard edges, no blur, the shading and the dark outline of IMAGE 1.`,
      `BACKGROUND: one flat colour, ${COLOUR[c.bg][0]} ${c.bg}, also between the legs and under the arms. No ground, shadow, grid, frame, text, number or effect.`,
      "",
      `CHECK before finishing: ${COUNT} pictures, ${side ? `all facing ${to}; ` : ""}${view.check}; the lifted foot of columns 2 and 3 has background under it; ${c.worn.what} in every one.`,
    ].join("\n");
  }

  // The three cards of a walk card's data. `name`: who it is on the page, where
  // the card's own title says more.
  function personWays(c) {
    const who = c.guide ?? c.id;
    const name = c.name ?? c.ko;
    return Object.entries(VIEWS).map(([way, { ko, look, step }]) => {
      const [short, long] = ko;
      const id = `${who}-way-${way}`;
      const file = `${c.sides ? "" : "npc-"}${who}-walk-${way}.png`;
      const row = step ?? goes(c).toLowerCase();
      const whole = P.WALKED[who];
      const came = P.CAME.has(id) || (c.done && !P.MADE[id]);
      // no one is to draw it: a script makes it (came.js, P.MADE)
      const made = P.MADE[id]
        ? `뽑지 않습니다. ${P.MADE[id]} 가 처음 시트의 그림으로 ${P.madeSheet(id)} 를 만듭니다. ${c.done ? "게임에 들어가 있습니다. " : ""}${P.REFUSED[id] ? `${P.REFUSED[id]} ` : ""}`
        : "";
      const design = c.sides
        ? `처음 시트에서 크게 뽑은 ${long}`
        : `처음 시트의 서 있는 한 칸을 크게 뽑은 디자인${way === "front" ? "" : `(${long}이 없어 돌려 그리게 합니다)`}`;
      return {
        id,
        group: c.group ?? "마을 사람",
        ko: `${name} · 걷기 ${short}`,
        en: c.en,
        note: `${made}${came ? `받은 시트(${file})입니다. ${c.done ? `앞·뒤·옆을 ${whole} 로 조립해 맵에 넣었습니다. ` : whole ? `앞·뒤·옆을 ${whole} 로 조립했고 게임에는 아직 넣지 않았습니다. ` : "앞·뒤·옆이 다 모이면 한 장으로 조립해 맵에 넣습니다. "}` : ""}걷기 시트의 ${long} 한 방향만 큰 칸에 받는 카드입니다. 7x4 한 장으로 받으면 다리가 번갈지 않거나 앞모습 줄에 뒷모습이 섞여 왔는데, 몬스터는 한 방향씩 받으니 첫 장부터 맞게 왔습니다. 그림 1 은 ${design}이고, 그림 2 는 이 사람의 옷${c.held ? "과 든 물건" : ""}을 회색으로 입힌 인형의 이 방향 자세 안내입니다.${way === "side" ? ` ${goes(c) === "LEFT" ? "왼쪽만 받고 오른쪽" : "오른쪽만 받고 왼쪽"}은 게임이 뒤집습니다.` : ""} ${came || made ? "" : `받은 그림은 art-src/sheets/${file} 로 저장합니다. `}받으면 볼 것: 1행과 2행이 서로 다른 발인지, ${look}, ${c.loose ? `${c.loose} 모양이` : "머리와 옷이"} 칸마다 같은지, 손이 공이 아니라 손가락이 있는 주먹이고 디자인대로 맨손이나 장갑인지${c.held ? ", 든 물건이 여덟 칸 모두 같은 손에 있고 길이가 같은지" : ""}, 키가 같은지, 배경이 ${COLOUR[c.bg][1]}으로 왔는지 봅니다.`,
        ref: c.sides ? `${REFS}way-${who}-${way}-design.png` : c.ref,
        refLabel: c.sides
          ? `처음 시트의 ${long}(디자인 기준)`
          : "서 있는 한 칸을 크게 뽑은 그림(디자인만 따름)",
        style: `${REFS}way-${who}-${way}.png`,
        styleLabel: "이 방향의 자세 안내",
        file,
        have: c.done && SHEETS + file,
        haveLabel: "받은 시트(첨부하지 않음)",
        frames: [
          `${row}1 ${row}2 ${row}3 ${row}0`,
          `${row}4 ${row}5 ${row}6 ${row}0`,
        ],
        smeta: {
          canvas: "1248x832",
          grid: "4x2",
          bg: c.bg,
          game: `맵 약 ${c.art * 2}px`,
        },
        sheet: personSheet(c, way),
      };
    });
  }

  Object.assign(P, { personWays });
})();
