// Cards of the Sprite Prompt Pack (index.html reads this).
// sheet: the prompt for a sheet image generator, with its settings in smeta.
// tool: the short description for an 8-direction character tool, with its settings in tmeta.
// The reference picture of a card is ref/<id>.png.
window.SPRITE_CARDS = [
  {
    id: "hero-battle",
    n: 1,
    group: "주인공",
    ko: "주인공 (전투 24동작)",
    en: "HERO",
    note: "기준 그림은 지금 게임의 정면 주인공입니다. 앞서 받은 24칸 시트를 같이 첨부하면 자세 참고가 됩니다.",
    smeta: { canvas: "1536x1024", frame: "64x64", grid: "6x4", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: the hero (battle poses), a young two-head-tall chibi swordsman: spiky brown hair, big blue eyes, white chest plate, blue armour with gold trim, red scarf, red cape lined in dark navy, brown boots with gold cuffs.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: a two-head-tall chibi: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x1024, a 6-column x 4-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #734647 #b23238 #503136 #4f5da4 #f8cdb4 #343053 #6e4030 #e39c84 #832939 #f9f3f0 #f5b448 #96625b #3a4890 #7287b9 #3e407d #3a6ad8 #c95d53 #c1753c #936243 #9dafc6 #a88b81 #c8706a
SCALE & ANCHOR: the character is the same size in every frame, about 52x58 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 59 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
FACING: 3/4 view facing RIGHT in every frame unless noted.
SWORD: in the near hand in EVERY frame, drawn only in cyan (#00FFFF blade, #7FFFFF edge), hilt included; no other colour on it and no cyan anywhere else.
SHIELD: a small shield on the far arm in EVERY frame, drawn only in magenta (#FF00FF, #FF7FFF); no magenta anywhere else.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1: idle A | idle B (shoulders 1 art pixel lower, breathing) | ready stance (knees bent, sword forward on guard) | defend (crouched, shield raised in front) | parry (sword angled up deflecting, leaning back) | cast (free hand thrust forward, palm open, sword lowered)
Row 2: wind-up (sword drawn back over the shoulder) | dash (leaning far forward, one foot off the ground, cape trailing) | slash (sword swung level at chest height, arms extended) | follow-through (sword low in front, body twisted) | thrust (lunge, sword straight forward) | overhead (both hands, sword straight up)
Row 3: hurt (flinch, head back, eyes shut) | knocked back (off balance, arms out) | kneel (one knee down, sword planted, exhausted) | knocked out (lying flat on the baseline) | use item (lifting a small glass bottle to drink) | flee (facing LEFT, running away, looking back)
Row 4: victory A (sword raised high) | victory B (sword resting on the shoulder) | walk 1 | walk 2 | walk 3 | walk 4 (a right-facing walk cycle: contact, passing, contact, passing)`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "east(전투), 필요하면 south·north·west",
      anims: "idle, walk, attack(slash), hurt, death, victory",
    },
    tool: `A young two-head-tall chibi swordsman: spiky brown hair, big blue eyes, white chest plate, blue armour with gold trim, red scarf, red cape lined in dark navy, brown boots with gold cuffs.
A two-head-tall chibi: the head about half the height. A sword in the right hand and a small shield on the left arm.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "hero-field",
    n: 2,
    group: "주인공",
    ko: "주인공 (필드 걷기)",
    en: "HERO",
    note: "마을·필드에서 걷는 32칸 그림입니다. 칼과 방패는 게임이 따로 얹으니 그리지 않게 했습니다.",
    smeta: { canvas: "1024x768", frame: "32x32", grid: "4x3", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: the hero (field walking sprite), a young two-head-tall chibi swordsman: spiky brown hair, big blue eyes, white chest plate, blue armour with gold trim, red scarf, red cape lined in dark navy, brown boots with gold cuffs.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: a two-head-tall chibi: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x768, a 4-column x 3-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #734647 #b23238 #503136 #4f5da4 #832939 #f8cdb4 #343053 #6e4030 #e39c84 #96625b #f5b448 #7287b9 #f9f3f0 #3e407d #3a4890 #936243 #3a6ad8
SCALE & ANCHOR: the character is the same size in every frame, about 26x29 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
HANDS: no sword and no shield; both fists empty at the hips, at the same spot in every frame of a row (the game draws the gear into them).
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, facing the camera: stand | step (left foot forward) | stand | step (right foot forward)
Row 2, seen from behind: stand | step (left foot) | stand | step (right foot)
Row 3, side view facing RIGHT: stride | passing | stride (other leg) | passing`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south, north, east",
      anims: "walk",
    },
    tool: `A young two-head-tall chibi swordsman: spiky brown hair, big blue eyes, white chest plate, blue armour with gold trim, red scarf, red cape lined in dark navy, brown boots with gold cuffs.
A two-head-tall chibi: the head about half the height. Empty hands, no sword, no shield.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "king",
    n: 3,
    group: "보스·거인",
    ko: "킹 슬라임 (동굴 보스)",
    en: "KING SLIME",
    note: "",
    smeta: { canvas: "1536x768", frame: "96x96", grid: "4x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: KING SLIME (boss), a huge royal-blue slime king: a glossy jelly dome with a wobbly drooping rim, two big black oval eyes, a white shine on top, a small gold crown.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A jelly blob only: no arms, no legs, no body, no neck, no clothes, no cape; the crown sits right on the jelly. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x768, a 4-column x 2-row grid of 384x384 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 96x96 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #000217 around the whole silhouette.
PALETTE (use only these): #48a8fe #248efe #000217 #facc15 #1079fd #0155f5 #ebf7fe #0846c4 #fde68a #b45309 #001a88 #1d4ed8 #8bc8fd #38bdf8 #ffffff
SCALE & ANCHOR: the character is the same size in every frame, about 88x76 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 93 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower and wider) | charge (squashed flat and wide, gathering power) | attack (body slam: stretched forward and low, lunging to the LEFT)
Row 2: hurt (flinching back, eyes shut) | enraged (roaring, at half health) | hopping, side view facing LEFT | hopping away, seen from behind`,
    tmeta: {
      size: "96px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A huge royal-blue slime king: a glossy jelly dome with a wobbly drooping rim, two big black oval eyes, a white shine on top, a small gold crown.
A jelly blob only: no arms, no legs, no body, no neck, no clothes, no cape; the crown sits right on the jelly.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "troll",
    n: 4,
    group: "보스·거인",
    ko: "트롤 킹 (마을 거인)",
    en: "TROLL KING",
    note: "",
    smeta: { canvas: "1536x768", frame: "96x96", grid: "4x2", bg: "#0000FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: TROLL KING (boss), a hulking green troll king: olive-green skin with darker mossy patches, a small gold crown, red eyes under heavy brows, tusks, long arms, a ragged brown loincloth, a big wooden club in one hand.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A hunched giant on two legs with long arms reaching to the knees. The weapon is a wooden club, not a hammer. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x768, a 4-column x 2-row grid of 384x384 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 96x96 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #0000FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080606 around the whole silhouette.
PALETTE (use only these): #3d2c2b #080606 #a8b93d #899d30 #684139 #59612b #090808 #68772a #785a3b #484a27 #aa714a #fde68a #facc15 #b45309 #e5383b #efe9d4
SCALE & ANCHOR: the character is the same size in every frame, about 86x84 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 93 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower and wider) | charge (club raised high behind the head with both hands) | attack (club smashed down in front of him)
Row 2: hurt (flinching back, eyes shut) | enraged (roaring, at half health) | walking, side view facing LEFT | walking away, seen from behind`,
    tmeta: {
      size: "96px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A hulking green troll king: olive-green skin with darker mossy patches, a small gold crown, red eyes under heavy brows, tusks, long arms, a ragged brown loincloth, a big wooden club in one hand.
A hunched giant on two legs with long arms reaching to the knees. The weapon is a wooden club, not a hammer.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "mossGolem",
    n: 5,
    group: "보스·거인",
    ko: "모스 골렘 (숲 보스)",
    en: "MOSS GOLEM",
    note: "GLACIER GOLEM 은 이 그림을 색만 바꿔 씁니다.",
    smeta: { canvas: "1536x768", frame: "96x96", grid: "4x2", bg: "#0000FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: MOSS GOLEM (boss), a stone golem built of rounded beige-grey boulders, green moss growing over the head, shoulders and arms, dark deep-set eyes, huge fists, short thick legs, hunched forward.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: Made only of stacked boulders: no skin, no clothes, no weapon. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x768, a 4-column x 2-row grid of 384x384 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 96x96 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #0000FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #060508 around the whole silhouette.
PALETTE (use only these): #725b64 #a9887b #d3b096 #352e37 #060508 #5d8035 #e8c6a9 #6d943e #82ae3f #0b0a10 #999860 #cbc97f
SCALE & ANCHOR: the character is the same size in every frame, about 94x85 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 93 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower and wider) | charge (fist drawn far back, body twisted) | attack (a straight punch, stone fist thrust forward to the LEFT)
Row 2: hurt (flinching back, eyes shut) | enraged (roaring, at half health) | walking, side view facing LEFT | walking away, seen from behind`,
    tmeta: {
      size: "96px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A stone golem built of rounded beige-grey boulders, green moss growing over the head, shoulders and arms, dark deep-set eyes, huge fists, short thick legs, hunched forward.
Made only of stacked boulders: no skin, no clothes, no weapon.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "flameDrake",
    n: 6,
    group: "보스·거인",
    ko: "플레임 드레이크 (화산 보스)",
    en: "FLAME DRAKE",
    note: "",
    smeta: { canvas: "1536x768", frame: "96x96", grid: "4x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: FLAME DRAKE (boss), a fiery red-orange dragon on four legs: bat-like wings, swept-back horns, a spiky crest, a long tail with a spiked tip, a pale yellow-orange belly, a toothy snout.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A four-legged dragon with wings: no human body, no rider, no armour. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x768, a 4-column x 2-row grid of 384x384 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 96x96 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #0c0306 around the whole silhouette.
PALETTE (use only these): #c0343b #fc6037 #0c0306 #9a283d #e34938 #70245c #471d22 #fbad3b #732334 #b15f32 #f7f8fa
SCALE & ANCHOR: the character is the same size in every frame, about 94x72 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 93 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower and wider) | charge (head pulled back, chest puffed, wings raised) | attack (breath pose: head thrust forward, jaws wide open; draw NO fire)
Row 2: hurt (flinching back, eyes shut) | enraged (roaring, at half health) | walking, side view facing LEFT | walking away, seen from behind`,
    tmeta: {
      size: "96px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A fiery red-orange dragon on four legs: bat-like wings, swept-back horns, a spiky crest, a long tail with a spiked tip, a pale yellow-orange belly, a toothy snout.
A four-legged dragon with wings: no human body, no rider, no armour.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "slime",
    n: 7,
    group: "몬스터",
    ko: "슬라임 (동굴)",
    en: "SLIME",
    note: "GOLDEN SLIME, MAGMA SLIME 은 이 그림을 색만 바꿔 씁니다.",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#FF00FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: SLIME (monster), a green jelly slime shaped like a drop with a pointed tip, a glossy white shine, two big black oval eyes, a darker green base.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A jelly blob only: no arms, no legs, no body, no clothes. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #FF00FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #04130a around the whole silhouette.
PALETTE (use only these): #81f157 #47d355 #04130a #26b051 #138f43 #fdfefc #0d622f #05401c #befbab
SCALE & ANCHOR: the character is the same size in every frame, about 56x44 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 61 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (squashed flat, about to spring) | attack (leaping to the LEFT, body stretched long) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: hop LEFT, squashed | hop LEFT, stretched up | hop toward the camera, squashed | toward the camera, stretched up | hop away (seen from behind), squashed | away, stretched up`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A green jelly slime shaped like a drop with a pointed tip, a glossy white shine, two big black oval eyes, a darker green base.
A jelly blob only: no arms, no legs, no body, no clothes.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "goblin",
    n: 8,
    group: "몬스터",
    ko: "고블린 (동굴)",
    en: "GOBLIN",
    note: "CURSED GOBLIN 은 이 그림을 색만 바꿔 씁니다.",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#0000FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: GOBLIN (monster), a small green goblin: big pointed ears, red eyes under angry brows, a smirk, a brown leather tunic and belt, bare feet, a wooden club in one hand.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A small hunched humanoid, shorter than a child. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #0000FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #040403 around the whole silhouette.
PALETTE (use only these): #040403 #9fd040 #83b03a #608837 #9d5843 #3c2127 #733d39 #5b3233 #48602b #3d4626 #6b5e41 #c6694b #a28644 #d28549 #b3a847
SCALE & ANCHOR: the character is the same size in every frame, about 42x44 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 55 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (club raised behind the head) | attack (club swung down in front) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: walk LEFT, step A | walk LEFT, step B | walk toward the camera, step A | toward the camera, step B | walk away (seen from behind), step A | away, step B`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A small green goblin: big pointed ears, red eyes under angry brows, a smirk, a brown leather tunic and belt, bare feet, a wooden club in one hand.
A small hunched humanoid, shorter than a child.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "bat",
    n: 9,
    group: "몬스터",
    ko: "박쥐 (동굴)",
    en: "BAT",
    note: "",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: BAT (monster), a purple bat: wide spread wings, a round furry body, pointed ears, yellow eyes, two small fangs.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A bat: a round body between two wings, tiny feet, no arms, no human body. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #06020d around the whole silhouette.
PALETTE (use only these): #6b3aa2 #3d1f6d #06020d #8352c0 #f5c542 #c096e5 #fcf3dd
SCALE & ANCHOR: the character is the same size in every frame, about 62x29 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 37 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
It hovers: keep the body at the same height in every frame.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (wings raised high, body pulled back) | attack (diving forward, fangs bared) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: fly LEFT, wings up | fly LEFT, wings down | fly toward the camera, wings up | toward the camera, wings down | fly away (seen from behind), wings up | away, wings down`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A purple bat: wide spread wings, a round furry body, pointed ears, yellow eyes, two small fangs.
A bat: a round body between two wings, tiny feet, no arms, no human body.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "wolf",
    n: 10,
    group: "몬스터",
    ko: "늑대 (동굴·마을 들판)",
    en: "WOLF",
    note: "",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: WOLF (monster), a grey wolf with a purple-blue tint, side on: shaggy fur, a pale muzzle and chest, a black nose, a narrowed yellow eye, bared fangs, a bushy tail.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A wolf on four legs: no human body, no clothes. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #06030c around the whole silhouette.
PALETTE (use only these): #06030c #756592 #5e5081 #4a3c70 #cdb7c7 #f3e6e9 #a890ac #887ba7 #352953 #28232f #403745 #9e7480 #c5988e #f1a029
SCALE & ANCHOR: the character is the same size in every frame, about 61x39 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 55 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (crouched low, hackles up) | attack (leaping forward, jaws open) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: walk LEFT, step A | walk LEFT, step B | walk toward the camera, step A | toward the camera, step B | walk away (seen from behind), step A | away, step B`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A grey wolf with a purple-blue tint, side on: shaggy fur, a pale muzzle and chest, a black nose, a narrowed yellow eye, bared fangs, a bushy tail.
A wolf on four legs: no human body, no clothes.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "wasp",
    n: 11,
    group: "몬스터",
    ko: "말벌 (숲)",
    en: "WASP",
    note: "SILVER WASP 는 이 그림을 색만 바꿔 씁니다.",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: WASP (monster), a chubby wasp: yellow and black striped body, big black visor eyes with a shine, short antennae, a stinger, pale blue veined wings drawn fully opaque.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: An insect: head, thorax and striped abdomen, six thin legs, two wings; no human body. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #141414 around the whole silhouette.
PALETTE (use only these): #141414 #8ea2c6 #ffdd44 #2a1c05 #e8a20c #ffec95 #c7d4ee #b06f06 #eef3fb #3d3d3d #fffbe6 #ffffff
SCALE & ANCHOR: the character is the same size in every frame, about 56x48 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 59 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
It hovers: keep the body at the same height in every frame.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (abdomen curled under, stinger pulled back) | attack (stinger thrust forward) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: fly LEFT, wings up | fly LEFT, wings down | fly toward the camera, wings up | toward the camera, wings down | fly away (seen from behind), wings up | away, wings down`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A chubby wasp: yellow and black striped body, big black visor eyes with a shine, short antennae, a stinger, pale blue veined wings drawn fully opaque.
An insect: head, thorax and striped abdomen, six thin legs, two wings; no human body.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "spider",
    n: 12,
    group: "몬스터",
    ko: "거미 (숲)",
    en: "SPIDER",
    note: "",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: SPIDER (monster), a purple spider: a round bulbous abdomen with a lighter hourglass mark, glossy red eyes (two big ones, small ones beside), curled fangs, eight long jointed legs.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A spider: a round body and eight legs; no human body. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #1e0b3d around the whole silhouette.
PALETTE (use only these): #5b21b6 #9d6cf7 #7c3aed #1e0b3d #f0abfc #b99cfa #ef4444 #b91c1c #d8c8fd #ffffff #f5f3ff
SCALE & ANCHOR: the character is the same size in every frame, about 52x52 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 57 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (front legs raised high) | attack (pouncing forward, fangs open) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: walk LEFT, step A | walk LEFT, step B | walk toward the camera, step A | toward the camera, step B | walk away (seen from behind), step A | away, step B`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A purple spider: a round bulbous abdomen with a lighter hourglass mark, glossy red eyes (two big ones, small ones beside), curled fangs, eight long jointed legs.
A spider: a round body and eight legs; no human body.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "orc",
    n: 13,
    group: "몬스터",
    ko: "오크 (숲)",
    en: "ORC",
    note: "",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#0000FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: ORC (monster), a stocky green orc: a black topknot, heavy brows, red eyes, two tusks, a bone-studded leather bandolier across the chest, a brown loincloth, a wooden club.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A stocky humanoid, broad and short-legged. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #0000FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #10160a around the whole silhouette.
PALETTE (use only these): #10160a #7fa23a #5a7a2a #a6c65a #8b5a2b #5c3a1a #d2e69a #3a4d3f #ff5555 #9a6b3c #6b4423 #f1f5e0 #1f2e24 #ffffff
SCALE & ANCHOR: the character is the same size in every frame, about 50x50 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 57 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (club raised over the head with both hands) | attack (club smashed down in front) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: walk LEFT, step A | walk LEFT, step B | walk toward the camera, step A | toward the camera, step B | walk away (seen from behind), step A | away, step B`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A stocky green orc: a black topknot, heavy brows, red eyes, two tusks, a bone-studded leather bandolier across the chest, a brown loincloth, a wooden club.
A stocky humanoid, broad and short-legged.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "wisp",
    n: 14,
    group: "몬스터",
    ko: "나이트 위스프 (밤 희귀종)",
    en: "NIGHT WISP",
    note: "",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: NIGHT WISP (monster), a floating blue flame spirit: flickering blue fire with a white-hot core, a simple cute face (two eyes and a small smile) in the core, flame tips rising.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A floating flame only: no arms, no legs, no body. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #0a1240 around the whole silhouette.
PALETTE (use only these): #1d5ee8 #3f8cff #7cc4ff #0a1240 #c4ecff #ffffff #1238a8
SCALE & ANCHOR: the character is the same size in every frame, about 42x44 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 61 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
It hovers: keep the body at the same height in every frame.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (flame shrunk small and bright) | attack (flame stretched forward in a tongue to the LEFT) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: float LEFT, flame A | float LEFT, flame B (flickered) | float toward the camera, flame A | toward the camera, flame B (flickered) | float away (seen from behind), flame A | away, flame B (flickered)`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A floating blue flame spirit: flickering blue fire with a white-hot core, a simple cute face (two eyes and a small smile) in the core, flame tips rising.
A floating flame only: no arms, no legs, no body.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "frostMoth",
    n: 15,
    group: "몬스터",
    ko: "서리 나방 (설원)",
    en: "FROST MOTH",
    note: "AURORA MOTH 는 이 그림을 색만 바꿔 씁니다.",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: FROST MOTH (monster), an icy moth: pale blue frosted wings with dark-blue eyespots, a grey segmented body, red eyes, feathery antennae.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A moth: a small segmented body between four broad wings; no human body. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #1c4f6e around the whole silhouette.
PALETTE (use only these): #38bdf8 #bae6fd #1c4f6e #e0f2fe #6f9ab8 #f4fbff #0369a1 #daf2fe #ef4444 #ffffff
SCALE & ANCHOR: the character is the same size in every frame, about 60x48 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 51 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
It hovers: keep the body at the same height in every frame.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (wings swept back) | attack (wings beating forward, body thrust ahead) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: fly LEFT, wings up | fly LEFT, wings down | fly toward the camera, wings up | toward the camera, wings down | fly away (seen from behind), wings up | away, wings down`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `An icy moth: pale blue frosted wings with dark-blue eyespots, a grey segmented body, red eyes, feathery antennae.
A moth: a small segmented body between four broad wings; no human body.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "yeti",
    n: 16,
    group: "몬스터",
    ko: "예티 (설원)",
    en: "YETI",
    note: "",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: YETI (monster), a round white furry yeti: layered shaggy white fur, a light blue face under shaggy bangs, round eyes, a grumpy mouth, short arms, stubby legs.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A round ball of fur with short arms and stubby legs; no clothes. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #1e3a8a around the whole silhouette.
PALETTE (use only these): #cbd5e1 #f1f5f9 #8a9cbc #334155 #ffffff #93c5fd #60a5fa #1e3a8a #475569
SCALE & ANCHOR: the character is the same size in every frame, about 52x52 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 59 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (both arms raised high) | attack (both arms slammed down forward) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: walk LEFT, step A | walk LEFT, step B | walk toward the camera, step A | toward the camera, step B | walk away (seen from behind), step A | away, step B`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A round white furry yeti: layered shaggy white fur, a light blue face under shaggy bangs, round eyes, a grumpy mouth, short arms, stubby legs.
A round ball of fur with short arms and stubby legs; no clothes.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "fireImp",
    n: 17,
    group: "몬스터",
    ko: "파이어 임프 (화산)",
    en: "FIRE IMP",
    note: "GILDED IMP 는 이 그림을 색만 바꿔 씁니다.",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: FIRE IMP (monster), a small chubby red imp: curled ivory horns, red bat wings, a pointed tail, yellow eyes, a mischievous grin.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A tiny chubby imp with small arms and legs, wings and a tail; no clothes. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #140408 around the whole silhouette.
PALETTE (use only these): #fb2c3e #791935 #140408 #e02236 #b91938 #180610 #901936 #d8c8b4 #9b7876 #68434a #fff4ec
SCALE & ANCHOR: the character is the same size in every frame, about 50x56 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 57 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (arms raised, wings spread) | attack (swooping forward, claws out) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: walk LEFT, step A | walk LEFT, step B | walk toward the camera, step A | toward the camera, step B | walk away (seen from behind), step A | away, step B`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A small chubby red imp: curled ivory horns, red bat wings, a pointed tail, yellow eyes, a mischievous grin.
A tiny chubby imp with small arms and legs, wings and a tail; no clothes.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "salamander",
    n: 18,
    group: "몬스터",
    ko: "샐러맨더 (화산)",
    en: "SALAMANDER",
    note: "",
    smeta: { canvas: "1536x512", frame: "64x64", grid: "6x2", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: SALAMANDER (monster), a fire salamander: a red-orange lizard with a jagged flame-shaped crest down its back, an orange belly, small clawed legs, a curled tail, a toothy mouth.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A lizard on four short legs: no wings, no human body. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1536x512, a 6-column x 2-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 4x4 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 64x64 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #140204 around the whole silhouette.
PALETTE (use only these): #140204 #de432f #b82d2f #912329 #f76024 #400d19 #591a1b #f89d30 #f7f8fa
SCALE & ANCHOR: the character is the same size in every frame, about 50x50 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 51 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, battle, facing LEFT toward the hero: idle A | idle B (breathing: 1 art pixel lower) | wind-up (reared back, mouth shut) | attack (lunging forward, jaws wide; draw NO fire) | hurt (flinching back, eyes shut) | stunned (dazed, eyes half shut, tilted)
Row 2, field: walk LEFT, step A | walk LEFT, step B | walk toward the camera, step A | toward the camera, step B | walk away (seen from behind), step A | away, step B`,
    tmeta: {
      size: "64px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형 아님(동물·생물). 사람형 틀만 있으면 이 도구는 쓰지 말 것",
      dirs: "west(전투·필드 옆), north, south",
      anims: "idle, walk, attack, hurt",
    },
    tool: `A fire salamander: a red-orange lizard with a jagged flame-shaped crest down its back, an orange belly, small clawed legs, a curled tail, a toothy mouth.
A lizard on four short legs: no wings, no human body.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "elder",
    n: 19,
    group: "마을 NPC",
    ko: "장로",
    en: "ELDER",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: ELDER (town NPC), the village elder, an old man: white hair, bushy brows, a long white beard, a purple robe over a lavender front with bronze trim, a wooden staff with a curled head held in his right hand.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #dcdaea #a8a2dc #ffffff #5e52a8 #f6c9a8 #9a6236 #c08040 #3e3478 #dca080 #a8a6c0 #7e72c4 #8c86c4 #4a2f1a #6b3f22 #3a6ad8 #6e4a2a
SCALE & ANCHOR: the character is the same size in every frame, about 27x29 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The village elder, an old man: white hair, bushy brows, a long white beard, a purple robe over a lavender front with bronze trim, a wooden staff with a curled head held in his right hand.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "shop",
    n: 20,
    group: "마을 NPC",
    ko: "상점 주인",
    en: "SHOP",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: SHOP (town NPC), the shop girl: long wavy brown hair with a lavender hairband, a blue dress with puffed sleeves, a white apron, brown shoes.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #a0603f #5c66b8 #f6f2ea #f8cdb4 #6b3a28 #9a96d8 #e39c84 #8a94d8 #5a3828 #3c4488 #3a6ad8 #c98a5e #d8d4f4 #f59a8a #c8706a #d07a3a #7a5038
SCALE & ANCHOR: the character is the same size in every frame, about 24x28 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The shop girl: long wavy brown hair with a lavender hairband, a blue dress with puffed sleeves, a white apron, brown shoes.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "guard",
    n: 21,
    group: "마을 NPC",
    ko: "경비병",
    en: "GUARD",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: GUARD (town NPC), the town guard, a knight: a crested steel-blue helmet open at the face, steel-blue plate armour with gold rivets and a gold belt, a short spear held in his right hand.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #5a6aa8 #3a4478 #f8cdb4 #8a9ad0 #d8b048 #8b5a2b #3a6ad8 #d0d8e8 #8a96b0 #e39c84 #c0ccf0 #c8706a
SCALE & ANCHOR: the character is the same size in every frame, about 28x30 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The town guard, a knight: a crested steel-blue helmet open at the face, steel-blue plate armour with gold rivets and a gold belt, a short spear held in his right hand.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "hunter",
    n: 22,
    group: "마을 NPC",
    ko: "사냥꾼",
    en: "HUNTER",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#FF00FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: HUNTER (town NPC), the hunter, an elf archer: blond hair, pointed ears, a green hood and cloak, a leather tunic, a bow held in his left hand.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #FF00FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #4a9a3a #f8cdb4 #e8c060 #7cc65a #2c6228 #8a5a32 #e39c84 #4a5a32 #4a2f1a #8b5a2b #b88a30 #3a6ad8 #a8743e #36442a #6e4a2a #f8e08a #f59a8a #c8706a #b07a40 #4a2c18 #e0b060
SCALE & ANCHOR: the character is the same size in every frame, about 25x29 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The hunter, an elf archer: blond hair, pointed ears, a green hood and cloak, a leather tunic, a bow held in his left hand.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "gambler",
    n: 23,
    group: "마을 NPC",
    ko: "도박꾼",
    en: "GAMBLER",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: GAMBLER (town NPC), the gambler, a young witch: a tall purple pointed hat with a pink band, wavy light-brown hair, a purple coat with gold trim, a small potion bottle in her left hand.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #6a3aa0 #7a3aa8 #f8cdb4 #c8945a #e0a040 #4e2478 #9a6a3a #e8509a #8a5ac0 #4a2f2a #9a5ac8 #e39c84 #3a6ad8 #4a2478 #40d0e0 #f59a8a #c8706a #6e4a3a #f890c0 #b0f4f8
SCALE & ANCHOR: the character is the same size in every frame, about 26x30 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The gambler, a young witch: a tall purple pointed hat with a pink band, wavy light-brown hair, a purple coat with gold trim, a small potion bottle in her left hand.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "arena",
    n: 24,
    group: "마을 NPC",
    ko: "투기장 주인",
    en: "ARENA",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: ARENA (town NPC), the arena master, a young noble: fluffy blond hair, a blue cape with gold trim and a gold clasp, a blue tunic, dark trousers, brown boots.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #e0b050 #f8cdb4 #2e4a9a #e8b040 #b07a30 #4a6ac8 #3a50a8 #f8e08a #3a3448 #5a3a24 #e39c84 #3a6ad8 #f8d878 #2c2838 #5a74c8 #5a3a20 #7a5236 #f59a8a #c8706a
SCALE & ANCHOR: the character is the same size in every frame, about 20x29 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The arena master, a young noble: fluffy blond hair, a blue cape with gold trim and a gold clasp, a blue tunic, dark trousers, brown boots.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "blacksmith",
    n: 25,
    group: "마을 NPC",
    ko: "대장장이",
    en: "BLACKSMITH",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: BLACKSMITH (town NPC), the blacksmith: a tan cloth cap, a full red-brown beard, grey sleeves over bare forearms, a leather apron to the knees, a hammer in his right hand, a work glove on the left.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #b8783c #e8a878 #a05a30 #b07038 #5a3018 #7a3e20 #c8845a #7a4a24 #3e2618 #d09050 #6a6e7a #d09858 #8a8f9a #8a5a2a #9aa0aa #8a4a28 #3a6ad8 #3e3a48 #6a4030 #c8ccd4 #5e3c24 #8a5a3a #5a5e6a #2c2834
SCALE & ANCHOR: the character is the same size in every frame, about 29x28 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The blacksmith: a tan cloth cap, a full red-brown beard, grey sleeves over bare forearms, a leather apron to the knees, a hammer in his right hand, a work glove on the left.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "peddler",
    n: 26,
    group: "마을 NPC",
    ko: "떠돌이 상인",
    en: "PEDDLER",
    note: "",
    smeta: { canvas: "1024x256", frame: "32x32", grid: "4x1", bg: "#FF00FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: PEDDLER (town NPC), the travelling peddler, a boy: a red bandana knotted at the side, brown hair, a brown tunic, a big pack on his back, a small potion bottle in his left hand.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 1024x256, a 4-column x 1-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #FF00FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #9a6438 #c8322c #f8cdb4 #8a1c1c #6a4a34 #4e3020 #8a5a30 #8a6438 #5a3820 #e39c84 #e8604f #5e3a20 #5e4224 #4a2c18 #3a6ad8 #7a4a2a #54382a #b88050 #b08850 #7a5236 #3cc8a0 #f59a8a #c8706a #4a7ad8 #a8f0d8 #d8a848
SCALE & ANCHOR: the character is the same size in every frame, about 25x28 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, all facing the camera: idle A | idle B (breathing: shoulders 1 art pixel lower) | blink (eyes closed) | talking (mouth open, free hand raised a little). Keep the held item in every frame.`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south",
      anims: "idle",
    },
    tool: `The travelling peddler, a boy: a red bandana knotted at the side, brown hair, a brown tunic, a big pack on his back, a small potion bottle in his left hand.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "farmer",
    n: 27,
    group: "마을 사람",
    ko: "농부 소년",
    en: "FARMER",
    note: "",
    smeta: { canvas: "768x768", frame: "32x32", grid: "3x3", bg: "#FF00FF" },
    sheet: `Pixel-art sprite sheet of ONE game character: FARMER (walking villager), the village farm boy: shaggy brown hair, a green tunic laced orange at the neck, olive trousers, brown boots.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 768x768, a 3-column x 3-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #FF00FF everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #8a4f33 #080610 #7c9a3c #5d3022 #f8cdb4 #5a4a32 #6e3e26 #e39c84 #b0703f #556b2c #6e4030 #a3bf5a #463a28 #3a6ad8 #e0a048 #8e5a3a #f59a8a #c8706a
SCALE & ANCHOR: the character is the same size in every frame, about 22x29 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, facing the camera: stand | step (left foot forward) | step (right foot forward)
Row 2, seen from behind: stand | step (left foot) | step (right foot)
Row 3, side view facing RIGHT: stand | stride | stride (other leg)`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south, north, east",
      anims: "walk",
    },
    tool: `The village farm boy: shaggy brown hair, a green tunic laced orange at the neck, olive trousers, brown boots.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "fisher",
    n: 28,
    group: "마을 사람",
    ko: "어부 요리사",
    en: "FISHER",
    note: "",
    smeta: { canvas: "768x768", frame: "32x32", grid: "3x3", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: FISHER (walking villager), a fisherman cook: a yellow sou'wester hat with its back brim over the neck, short dark hair, a white moustache, a white jacket, a red neckerchief, navy trousers.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 768x768, a 3-column x 3-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #080610 #f0c020 #e6e6ee #f6c9a8 #b08010 #34405a #5a3a2a #4a2f1a #dca080 #b8b8cc #fde68a #ffffff #c8322c #3a2418 #242c40 #3a6ad8 #e8604f #6e4a2a #f0907a
SCALE & ANCHOR: the character is the same size in every frame, about 24x28 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, facing the camera: stand | step (left foot forward) | step (right foot forward)
Row 2, seen from behind: stand | step (left foot) | step (right foot)
Row 3, side view facing RIGHT: stand | stride | stride (other leg)`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south, north, east",
      anims: "walk",
    },
    tool: `A fisherman cook: a yellow sou'wester hat with its back brim over the neck, short dark hair, a white moustache, a white jacket, a red neckerchief, navy trousers.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
  {
    id: "traveler",
    n: 29,
    group: "마을 사람",
    ko: "순례자 수녀",
    en: "TRAVELER",
    note: "",
    smeta: { canvas: "768x768", frame: "32x32", grid: "3x3", bg: "#00FF00" },
    sheet: `Pixel-art sprite sheet of ONE game character: TRAVELER (walking villager), a travelling nun: a charcoal veil edged in white over light-brown hair, a white wimple and front with a gold cross, a charcoal habit down to the ankles.
Match the attached reference image exactly: same design, body plan, proportions, outline and colours (the squares under it are its palette). Redraw it cleaner and with more detail, but do not redesign it.
BODY PLAN: A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs. Add no arms, legs, hands, clothes, armour, capes or weapons the reference does not have.
VIEW: side view, slightly turned (3/4), as in the reference. Not top-down, not isometric.

CANVAS: 768x768, a 3-column x 3-row grid of 256x256 cells (no grid lines drawn).
PIXEL GRID: every art pixel is an exact 8x8 square block of one flat colour, the same block size over the whole canvas, so each cell holds a 32x32 pixel-art frame. No anti-aliasing, gradients, dithering, blur, semi-transparency, soft edges, colour noise or speckle: every pixel is exactly one palette colour.
BACKGROUND: one flat colour #00FF00 everywhere outside the character. No transparency.
OUTLINE: one art pixel of #080610 around the whole silhouette.
PALETTE (use only these): #4a4858 #080610 #44424f #e2dfea #2e2c3a #f8cdb4 #f6f4fa #6e6c80 #b4b0c4 #c89a5a #2a2430 #2a2834 #d8a040 #e39c84 #5e5c6c #3a6ad8 #48404e #e0b878 #f59a8a #c8706a
SCALE & ANCHOR: the character is the same size in every frame, about 22x29 art pixels as in the reference; never zoom a frame in or out. Its feet (lowest point) sit on art row 29 of every cell, the same row in all frames (only a leaping or falling frame may leave it), centred horizontally. Nothing crosses its cell.
NO EFFECTS: no slash trails, fire, breath, sparks, aura, magic, dust, speed lines, ground shadow, text, labels, numbers, grid lines, borders or watermark.

FRAMES, left to right:
Row 1, facing the camera: stand | step (left foot forward) | step (right foot forward)
Row 2, seen from behind: stand | step (left foot) | step (right foot)
Row 3, side view facing RIGHT: stand | stride | stride (other leg)`,
    tmeta: {
      size: "32px",
      view: "side (없으면 가장 낮은 각도)",
      template: "사람형",
      dirs: "south, north, east",
      anims: "walk",
    },
    tool: `A travelling nun: a charcoal veil edged in white over light-brown hair, a white wimple and front with a gold cross, a charcoal habit down to the ankles.
A two-head-tall chibi with the same body plan as the game's hero: the head about half the height, short body and legs.
Side view. Clean pixel art, one-pixel dark outline, flat shading, transparent background. Use the attached reference image for the design and colours.`,
  },
];
