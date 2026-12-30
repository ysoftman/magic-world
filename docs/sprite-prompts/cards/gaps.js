// Load order: after common.js, before foe.js. The four frames a foe's blow is
// drawn on between two poses of its own that no turning of its parts gets
// across: a hand that changes its grip, a neck that folds (P.GAPS, by the
// foe's id; foe.js foeCards makes the card, between.md tells the method).
//
// A card still to come attaches one picture, refs/between-<id>.png: the two
// poses of a row in columns 1 and 4 and nothing in 2 and 3. It is made by
//   scripts/battle-cuts.py <id> --gaps docs/sprite-prompts/refs/between-<id>.png
//     --rows "<rows, joined by />" --zoom <zoom> --back <back>
// `done`: its sheet came and is in the game. Its card then shows that sheet and
// this command, no prompt, and the picture is deleted: without `done` the card
// asks for the frames again. Keep the lines of one that is done for that.
// `back`: the ground asked for, a colour the foe has nothing of (the foe's
// other cards have their own, `bg`).
// `who`: what it looks like, in the words that kept it the same foe. `exact`:
// the parts a generator adds or drops. `no`: what it would draw beside it.
// `lines`: a row's title and what columns 1 and 4 are, then columns 2 and 3.
// Those of the frames in the game are named in scripts/battle_cuts/drawn.py.
(() => {
  const P = window.SPRITE_PACK;
  P.GAPS = {
    troll: {
      done: true,
      rows: ["draw - - draw2", "swing - - swing2"],
      zoom: 0.7,
      back: "blue",
      who: "the same head at the same size, the gold crown, red eyes, two white tusks, the big olive-green arms and shoulders, the brown loincloth, two legs, bare feet, and ONE thick brown wooden club",
      exact: "Exactly two arms, two hands, two legs, one club in every frame.",
      lines: [
        [
          "LIFTING THE CLUB OVERHEAD. Column 1 holds the club up in front of the face in one hand, the other arm hanging down at the right. Column 4 holds it over the head in both hands.",
          "the club has risen to beside the crown, its thick head up and to the LEFT; the hanging arm at the right has started up, its elbow bent, its fist in front of the chest; the shoulders rise.",
          "the club is just above the crown, its thick head pointing straight UP; the second hand is closing round the bottom of the handle, both elbows out to the LEFT of the face; the back is straight, the feet a little wider apart.",
        ],
        [
          "BRINGING IT DOWN. Column 1 swings the club in front with both arms, leaning into a wide stride. Column 4 is bent low over it with the club down in front of the feet.",
          "the body bends forward from the waist, the club swings down past the face to the LEFT, its thick head level with the tusks, both fists on the handle in front of the chest.",
          "bent lower still, the club slanting down to the LEFT, its thick head level with the belly, both fists in front of the loincloth, the rear foot drawn in under the body.",
        ],
      ],
    },
    mossGolem: {
      done: true,
      rows: ["draw - - draw2", "push - - lunge"],
      zoom: 0.68,
      back: "blue",
      who: "the same stone head at the same size, black angry eyes, green moss on the crown and the shoulders, the big tan and grey boulder shoulders, two heavy arms ending in round boulder fists, two short stone legs with blocky feet",
      exact: "Exactly two arms, two fists, two legs in every frame. No weapon.",
      lines: [
        [
          "DRAWING ITS FISTS BACK. Column 1 holds the far fist up in front of the face at the LEFT, the near fist hanging at the belly at the right. Column 4 has the far fist lifted behind the top of the head and the near fist drawn up in front of the chest.",
          "the far fist has risen to the LEFT of the forehead, its arm showing behind the head; the near fist has started up from the belly, its elbow bent out to the right; the body straightens.",
          "the far fist is above the top of the head, partly hidden behind it; the near fist is at the lower chest; both shoulders high, the back straight.",
        ],
        [
          "THROWING THE PUNCH. Column 1 leans forward with the far fist behind the head and the near fist at the chest. Column 4 leans forward with the far fist coming over at the LEFT of the forehead and the near fist swung down to the hip at the right.",
          "the far fist is over the top of the head, starting forward; the near fist has dropped to the ribs; the head and shoulders push to the LEFT.",
          "the far fist is above and just in front of the forehead at the LEFT; the near fist is at the belly, its elbow going back to the right; the rear leg pushes off.",
        ],
      ],
    },
    flameDrake: {
      done: true,
      rows: ["draw - - push", "attack - - follow"],
      zoom: 0.68,
      back: "blue",
      who: "the same red dragon head at the same size, white eye, brown horns swept back, red spikes behind the cheek, yellow banded throat and belly, one dark red bat wing on the back, a long tail ending in a red arrow tip, short legs with white claws",
      exact:
        "Exactly one head, one wing, one tail and the same legs in every frame.",
      no: "flames",
      flat: true, // its sheet has it in profile
      lines: [
        [
          "SETTING OFF. Column 1 stands reared back, the neck upright, all feet on the ground, the tail low at the right. Column 4 has the head and neck thrust forward and down to the LEFT, one front leg lifted off the ground, the wing swept up, the tail tip raised at the right.",
          "the neck has begun to tip forward to the LEFT, the head a little lower; the front leg's heel comes off the ground; the wing starts to open upward; the tail begins to lift.",
          "the neck is half way down, the head further to the LEFT; the front leg is bent and just off the ground; the wing is most of the way up; the tail tip is half way up.",
        ],
        [
          "CLOSING ITS JAWS AFTER THE BITE. Column 1 has the mouth wide open, the neck stretched to the LEFT, the wing spread high. Column 4 has the mouth shut, the head bowed low, the wing drawn in.",
          "the mouth is half shut, teeth still showing; the head starts to sink; the wing begins to fold in.",
          "the mouth is all but shut; the head is most of the way down, the chin toward the chest; the wing is nearly drawn in.",
        ],
      ],
    },
    iceGolem: {
      done: true,
      rows: ["lunge - - swing", "attack - - follow"],
      zoom: 0.66,
      back: "magenta",
      who: "the same pale blue stone head at the same size with the crest of bright ice crystals, glowing narrow dark eyes, ice crystals on the shoulders, big round boulder fists, short thick stone legs",
      exact: "Exactly two arms, two fists, two legs in every frame. No weapon.",
      no: "ice chips, snow",
      lines: [
        [
          "THROWING THE PUNCH. Column 1 leans to the LEFT, one big fist raised high above and BEHIND the crest at the right, the other fist held out low at the LEFT, the rear leg stretched out to the right. Column 4 stands on both legs under the body, the far fist beside the crest at the LEFT of the head, the near fist down at the belly at the right.",
          "the raised fist comes forward over the top of the crest, still high; the other fist is drawn back to the chest; the rear leg begins to come in.",
          "the leading fist has come over to just above and in front of the crest at the LEFT; the other fist drops to the ribs at the right; the rear leg is nearly under the body.",
        ],
        [
          "THE FIST SINKING AFTER THE PUNCH. Column 1 holds the far arm straight out to the LEFT at the height of the face, the fist closed. Column 4 has the head lower and the same fist sunk to the height of the belly at the LEFT, the shoulders down.",
          "the arm begins to bend and the fist sinks to the height of the chin; the shoulders ease.",
          "the fist is at the height of the chest, the elbow bent; the head and the crest are a little lower.",
        ],
      ],
    },
    yeti: {
      done: true,
      rows: ["draw - - draw2", "push - - lunge"],
      zoom: 0.7,
      back: "green",
      who: "the same shaggy white fur with pale lilac shading, the blue face with angry eyes and small fangs at the same size, dark blue hands and feet",
      exact: "Exactly two arms, two hands, two legs in every frame. No weapon.",
      no: "snow",
      lines: [
        [
          "RAISING BOTH ARMS. Column 1 stands with both arms low and out to the sides, the hands at the height of the waist. Column 4 has both arms up, both dark blue fists level with the top of the head, one on each side.",
          "both arms swing outward and up, the fists at the height of the chest, elbows bent; the chest opens.",
          "both fists at the height of the face, elbows out and high; the body stretches a little taller.",
        ],
        [
          "BRINGING THEM DOWN AND FORWARD. Column 1 leans to the LEFT with both fists up beside the head, the rear leg stretched back to the right. Column 4 is bent forward with the mouth open, the far hand thrown out to the LEFT in front of the face, the near fist beside the head.",
          "the far fist starts forward past the forehead; the mouth begins to open; the back bends.",
          "the far arm is half stretched to the LEFT, the hand opening, level with the brow; the near fist is over the back of the head; the body is bent further.",
        ],
      ],
    },
    orc: {
      done: true,
      rows: ["lunge - - swing", "follow - - recover"],
      zoom: 0.72,
      back: "blue",
      who: "the same green head at the same size, the black topknot, red angry eyes, two white tusks, pointed ears, muscular green arms, the ragged brown loincloth with its belt, bare feet, and ONE knobbly brown wooden club",
      exact: "Exactly two arms, two hands, two legs, one club in every frame.",
      lines: [
        [
          "SWINGING THE CLUB DOWN. Column 1 strides to the LEFT holding the club upright in front of the face at the LEFT, its thick head at the top. Column 4 holds the club in both hands in front of the chest, slanting up to the LEFT, its thick head level with the eyes, both arms crossing the chest, the body turned.",
          "the club tips forward to the LEFT, its thick head level with the topknot, leading; the shoulders start to turn; the rear arm comes across toward the handle.",
          "the club slants up to the LEFT, its thick head a little above the eyes; the second hand closes on the bottom of the handle in front of the chest; the front foot takes the weight.",
        ],
        [
          "STRAIGHTENING UP AFTER THE BLOW. Column 1 is bent low over the club, which lies in front of the feet at the LEFT, the head down. Column 4 stands nearly upright with the club in both hands in front of the chest, slanting up to the LEFT.",
          "the back starts to rise, the club's thick head lifts to the height of the knees at the LEFT, the head comes up.",
          "the back is three quarters up, the club's thick head level with the waist at the LEFT, both hands in front of the belly.",
        ],
      ],
    },
    goblin: {
      done: true,
      rows: ["lunge - - swing", "follow - - recover"],
      zoom: 0.9,
      back: "blue",
      who: "the same green head at the same size with long pointed ears, red eyes, sharp teeth, the ragged brown tunic with its belt and buckle, bare feet, and ONE brown wooden club",
      exact: "Exactly two arms, two hands, two legs, one club in every frame.",
      lines: [
        [
          "SWINGING THE CLUB DOWN. Column 1 runs to the LEFT with the club raised above and behind the head, one foot off the ground. Column 4 stands wide with the mouth open, the club stretched out to the LEFT at the height of the face, its thick head at the far LEFT.",
          "the club comes over the forehead, pointing straight up, the raised foot reaching forward; the mouth begins to open.",
          "the club is in front of the face, slanting up to the LEFT, its thick head level with the ears; the front foot lands; the mouth is open.",
        ],
        [
          "DRAWING THE CLUB BACK AFTER THE BLOW. Column 1 is bent forward with the club low at the far LEFT near the ground, the other arm thrown back to the right, the mouth open. Column 4 stands more upright with the club held low in front of the belly at the LEFT, the other arm at the side, the mouth nearly shut.",
          "the back begins to straighten; the club lifts a little off the ground and draws in; the rear arm comes down.",
          "the back is most of the way up; the club is at knee height, closer to the body; the rear arm is at the waist; the mouth is half shut.",
        ],
      ],
    },
    cursedGoblin: {
      done: true,
      rows: ["lunge - - swing", "follow - - recover"],
      zoom: 0.8,
      back: "green",
      who: "the same purple head at the same size with long pointed ears, glowing yellow eyes, sharp teeth, the ragged dark brown tunic with its belt and buckle, bare feet, and ONE dark grey jagged stone club",
      exact: "Exactly two arms, two hands, two legs, one club in every frame.",
      lines: [
        [
          "SWINGING THE CLUB DOWN. Column 1 runs to the LEFT with the club raised upright at the LEFT of the head, one foot off the ground. Column 4 lunges with the mouth open, the club in front of the face at the LEFT, its thick end up, the body stretched forward.",
          "the club tips forward to the LEFT, still high; the raised foot reaches forward; the shoulders lean in; the mouth begins to open.",
          "the club is out in front, its thick end level with the ears at the LEFT; the front foot lands; the body leans further; the mouth is half open.",
        ],
        [
          "STRAIGHTENING UP AFTER THE BLOW. Column 1 is stretched low to the LEFT with the club flat along the ground at the far LEFT, the mouth open. Column 4 stands nearly upright with the club held low in front of the knees at the LEFT, the mouth shut.",
          "the back begins to rise, the rear foot draws in, the club's thick end lifts a little off the ground, the mouth starts to shut.",
          "the back is most of the way up, the feet closer together, the club at knee height and closer to the body, the mouth shut.",
        ],
      ],
    },
    wolf: {
      done: true,
      rows: ["lunge - - swing", "attack - - follow"],
      zoom: 0.7,
      back: "green",
      who: "the same slate blue fur with pale cream muzzle, chest and paws, yellow angry eyes, pointed ears, spiky mane, the bushy tail with its pale tip",
      exact: "Exactly four legs, one tail, one head in every frame.",
      lines: [
        [
          "LEAPING. Column 1 springs to the LEFT close to the ground, the mouth a little open, the front paws reaching low. Column 4 is higher off the ground with the head thrown up and the mouth wide open, the front paws stretched to the LEFT at the height of the chest.",
          "the front of the body lifts, the front paws rise, the head begins to tip up, the mouth opens wider.",
          "the front paws are nearly at chest height, the head higher and tipped back a little, the mouth nearly wide open, the hind legs stretched out behind.",
        ],
        [
          "LANDING. Column 1 is in the air, the mouth wide open, the front paws stretched to the LEFT. Column 4 has landed with the head down low at the LEFT, the mouth shut, the front paws on the ground, the hind legs still stretched back.",
          "the front paws drop toward the ground, the head starts down, the mouth half shut.",
          "the front paws touch the ground, the shoulders sink over them, the head is most of the way down, the mouth almost shut.",
        ],
      ],
    },
    fireImp: {
      done: true,
      rows: ["draw - - draw2", "attack - - follow"],
      zoom: 0.76,
      back: "green",
      who: "the same red head at the same size with two big cream horns, yellow eyes, small fangs, bat wings with dark red skin, clawed hands and feet, the thin tail with its arrow tip",
      exact:
        "Exactly two arms, two legs, two wings, two horns, one tail in every frame.",
      no: "flames, sparks",
      lines: [
        [
          "DRAWING BACK TO SPRING. Column 1 crouches with both feet on the ground, the clawed hands out at the sides at the height of the belly, the wings half open, the mouth shut. Column 4 is rising off the ground with one leg drawn up, both clawed hands up at the height of the horns' roots, the wing at the right spread wide, the mouth open.",
          "the hands are at the height of the chest; the wings open a little further; the heels leave the ground; the mouth begins to open.",
          "the hands are at the height of the chin, claws spread; the wings are three quarters open; one knee is coming up; the mouth is half open.",
        ],
        [
          "LANDING AFTER THE POUNCE. Column 1 is in the air, stretched to the LEFT, one arm reaching out, the legs trailing behind. Column 4 has landed crouched with both feet on the ground, the reaching hand down low at the LEFT, the wings up.",
          "the legs swing forward under the body, the reaching arm begins to sink.",
          "the first foot touches the ground, the knees bend, the reaching hand is at the height of the knees.",
        ],
      ],
    },
    gildedImp: {
      done: true,
      rows: ["push - - swing", "attack - - follow"],
      zoom: 0.76,
      back: "blue",
      who: "the same golden head at the same size with two big cream horns, bright turquoise eyes, small fangs, orange bat wings, clawed hands and feet, the thin tail with its arrow tip",
      exact:
        "Exactly two arms, two legs, two wings, two horns, one tail in every frame. The face is never covered by an arm.",
      no: "coins, sparkles",
      lines: [
        [
          "POUNCING. Column 1 has just sprung off the ground with both fists drawn in beside the chin, the legs under it. Column 4 flies to the LEFT stretched out long, both arms reaching forward in front of the chin, the wings swept up behind, the legs trailing.",
          "the body tips forward, the fists open and start forward below the chin, the legs begin to trail.",
          "the body is nearly level, both arms half stretched to the LEFT below the face, claws spread, the wings sweeping back and up.",
        ],
        [
          "LANDING AFTER THE POUNCE. Column 1 is in the air stretched to the LEFT with both arms reaching out, the mouth open, the legs trailing. Column 4 has landed crouched on its feet, both hands low in front at the LEFT, the wings up, the mouth open.",
          "the legs swing forward under the body, the arms begin to sink.",
          "the first foot touches the ground, the knees bend, the hands are at the height of the knees.",
        ],
      ],
    },
    king: {
      done: true,
      rows: ["draw - - push", "attack - - follow"],
      zoom: 0.72,
      back: "green",
      who: "the same glossy blue slime with a wavy hem, two plain black upright eyes, the white shine at the upper left, the orange and gold crown with its blue jewel, always the same size",
      exact: "One body, one crown, two eyes; no mouth, no arms, no legs.",
      no: "extra drops",
      lines: [
        [
          "SETTING OFF. Column 1 sits low and wide, a dome with its hem spread flat on the ground. Column 4 is a taller, narrower dome stretched up and leaning to the LEFT, the hem drawn in under it.",
          "the dome swells up a little, its top pushing to the LEFT, the crown lifting with it; the hem begins to draw in.",
          "the dome is nearly as tall as in column 4 and narrower than in column 1, leaning to the LEFT, the hem half drawn in.",
        ],
        [
          "LANDING AFTER THE LEAP. Column 1 is stretched out to the LEFT in flight, one eye showing, a tail of slime at the right with two drops beside it. Column 4 has come down flat, much lower and longer, the crown sunk with it, the tail and the two drops at the right.",
          "the body starts to sink, the front end touching the ground at the LEFT, the crown lower.",
          "the body is most of the way down, wide and low, the crown a little tilted.",
        ],
      ],
    },
    salamander: {
      done: true,
      rows: ["coil - - push", "follow - - recover"],
      zoom: 0.72,
      back: "green",
      who: "the same orange red lizard with the ridge of flame spikes from the head down the back, yellow eyes, yellow throat and belly, long tail curling up at the right, clawed feet",
      exact: "Exactly four legs, one tail, one head in every frame.",
      no: "loose flames",
      lines: [
        [
          "SPRINGING OUT OF THE CROUCH. Column 1 is reared up on its hind legs, the front claws drawn in to the chest, the neck pulled back. Column 4 is stretched long and low to the LEFT, one front leg reaching out in front, a hind leg pushing off at the right.",
          "the body tips forward, the front claws leave the chest and reach out, the neck begins to stretch to the LEFT.",
          "the body is half way down to level, the front legs reaching to the LEFT, the hind legs straightening, the tail swinging out behind.",
        ],
        [
          "DRAWING ITSELF TOGETHER AFTER THE BITE. Column 1 crouches long and low, the front leg stretched far to the LEFT, the belly near the ground. Column 4 stands higher on all four legs, the back arched up, the legs under the body.",
          "the front leg starts to draw back, the belly lifts a little off the ground.",
          "the front leg is almost under the chest, the back arching up, the hind leg stepping in.",
        ],
      ],
    },
    spider: {
      done: true,
      rows: ["push - - lunge", "recover - - settle"],
      zoom: 0.72,
      back: "green",
      who: "the same dark purple spider with the round abdomen and its pale hourglass mark, red eyes at the same size, two white fangs, thin jointed legs with a purple shine",
      exact:
        "Exactly EIGHT legs in every frame, four on each side; one head, one abdomen.",
      no: "webs",
      lines: [
        [
          "STRIKING OUT. Column 1 is reared up, the two front legs lifted high over the head, the body tall on the other legs. Column 4 is stretched low to the LEFT, the head thrust forward with the fangs open, the front legs reaching out to the LEFT.",
          "the lifted front legs start to come down and forward, the head pushes to the LEFT, the body begins to sink.",
          "the front legs are half way down, reaching to the LEFT; the head is lower and further forward, the fangs opening; the hind legs stretch.",
        ],
        [
          "SETTLING BACK. Column 1 stands high on bent legs with the head raised and the front legs lifted off the ground. Column 4 sits lower and wider, the head down between the front legs, all the feet on the ground.",
          "the body begins to sink, the front legs coming down, the feet sliding out a little.",
          "the body is most of the way down, the front feet touching the ground, the knees spreading, the head lower.",
        ],
      ],
    },
    wisp: {
      done: true,
      rows: ["push - - lunge", "follow - - recover"],
      zoom: 0.7,
      back: "green",
      who: "the same small ghost flame: a white face with two dark blue angry eyes and a small mouth at the same size, a body of layered blue and light blue flame, a few loose flakes of flame round it",
      exact: "One flame, one face, two eyes; no arms, no legs.",
      lines: [
        [
          "STREAKING OFF. Column 1 is upright, its flame rising in one tall tongue that bends to the right at the top. Column 4 is stretched flat to the LEFT like a comet, the face at the LEFT end, the flame streaming straight out to the right.",
          "the whole flame tilts, the face pushing to the LEFT, the tongue streaming up and to the right at a steep slant.",
          "the flame is a slanting teardrop, the face low at the LEFT, the tongue streaming back to the right at a shallow slant, longer.",
        ],
        [
          "GATHERING UPRIGHT AGAIN. Column 1 is a slanting comet, the face at the lower LEFT, the flame streaming up and to the right. Column 4 is a small upright flame again, one tongue rising straight up over the face.",
          "the stream shortens and swings up steeper, the face coming under it.",
          "the flame is nearly upright, one tongue rising with a slight bend to the right, the body rounding.",
        ],
      ],
    },
    slime: {
      done: true,
      rows: ["coil - - push", "follow - - recover"],
      zoom: 0.76,
      back: "blue",
      who: "the same glossy green slime with one small drop-shaped tip on top, two plain black upright eyes, the white shine at the upper left",
      exact: "One body, two eyes; no mouth, no arms, no legs.",
      no: "drops",
      lines: [
        [
          "SPRINGING OUT OF THE CROUCH. Column 1 is squashed very low and wide on the ground. Column 4 is stretched up and forward to the LEFT, its front end lifted off the ground, its tail end on the ground at the right.",
          "the body swells up, narrower, the tip rising, the front end starting to lift.",
          "the front end is clearly off the ground at the LEFT, the body slanting, taller, the weight on the tail end at the right.",
        ],
        [
          "GATHERING ITSELF AFTER THE LEAP. Column 1 is long and low, stretched out to the LEFT, a trailing lump at the right, the eyes narrowed. Column 4 is a rounded drop again, sitting upright, the eyes wide open.",
          "the trailing lump at the right is drawn in, the body shorter and a little taller, the eyes opening.",
          "the body is nearly round, a little wider than in column 4, the tip coming up straight, the eyes open.",
        ],
      ],
    },
    goldSlime: {
      done: true,
      rows: ["coil - - push", "attack - - follow"],
      zoom: 0.76,
      back: "blue",
      who: "the same glossy golden yellow slime with amber shading and one small drop-shaped tip on top, two big brown oval eyes with a white glint, the white shine at the upper left",
      exact: "One body, two eyes; no mouth, no arms, no legs.",
      lines: [
        [
          "SPRINGING OUT OF THE CROUCH. Column 1 is squashed very low and wide on the ground. Column 4 is stretched up and forward to the LEFT, its front end lifted off the ground, its tail end on the ground at the right.",
          "the body swells up, narrower, the tip rising, the front end starting to lift.",
          "the front end is clearly off the ground at the LEFT, the body slanting, taller, the weight on the tail end at the right.",
        ],
        [
          "LANDING AFTER THE LEAP. Column 1 is in flight, the face up at the LEFT, a long tail of slime down to the right, three round drops behind it. Column 4 has come down flat and long on the ground, the tip standing up, the three drops at the right.",
          "the front end drops, the body levels out, the tail shortens, the three drops still behind it at the right.",
          "the front end touches the ground at the LEFT, the body long and low, the tip lifting, the three drops at the right.",
        ],
      ],
    },
    magmaSlime: {
      done: true,
      rows: ["coil - - push", "attack - - follow"],
      zoom: 0.76,
      back: "blue",
      who: "the same glossy orange and red molten slime with dark red streaks and one small drop-shaped tip on top, two big brown oval eyes with a white glint, the pale shine at the upper left",
      exact: "One body, two eyes; no mouth, no arms, no legs.",
      no: "flames, smoke",
      lines: [
        [
          "SPRINGING OUT OF THE CROUCH. Column 1 is squashed very low and wide on the ground. Column 4 is stretched up and forward to the LEFT, its front end lifted off the ground, its tail end on the ground at the right.",
          "the body swells up, narrower, the tip rising, the front end starting to lift.",
          "the front end is clearly off the ground at the LEFT, the body slanting, taller, the weight on the tail end at the right.",
        ],
        [
          "LANDING AFTER THE LEAP. Column 1 is in flight, the face up at the LEFT, a long tail of slime down to the right, three round drops behind it. Column 4 has come down flat and long on the ground, the tip standing up, the three drops at the right.",
          "the front end drops, the body levels out, the tail shortens, the three drops still behind it at the right.",
          "the front end touches the ground at the LEFT, the body long and low, the tip lifting, the three drops at the right.",
        ],
      ],
    },
    bat: {
      done: true,
      rows: ["coil - - push", "attack - - follow"],
      zoom: 0.7,
      back: "green",
      who: "the same purple furry body and head at the same size with tall pointed ears, pink inside, yellow angry eyes, white fangs, bat wings with magenta skin, small feet",
      exact: "Exactly two wings, two ears, two feet in every frame.",
      lines: [
        [
          "THE DOWNSTROKE THAT SENDS IT OFF. Column 1 has both wings raised high, the tips pointing up. Column 4 has both wings swept down, the tips pointing down at the height of the feet.",
          "the wings are coming down, spread wide to both sides, the tips at the height of the ears.",
          "the wings are spread level and a little below the shoulders, the tips at the height of the chin, the body leaning to the LEFT.",
        ],
        [
          "ANOTHER STROKE AFTER THE BITE. Column 1 has the mouth wide open, the wings raised, the tip at the right high up. Column 4 has the mouth open, the wings swept down, the tips pointing down.",
          "the wings are coming down, the tip at the right at the height of the ears, the mouth open.",
          "the wings are level with the shoulders and curving down, the tips at the height of the chin, the mouth a little less open.",
        ],
      ],
    },
    wasp: {
      done: true,
      rows: ["coil - - push", "follow - - recover"],
      zoom: 0.8,
      back: "green",
      who: "the same yellow and brown wasp: the yellow head with big black eyes at the same size, two brown antennae with yellow tips, pale blue veined wings, the striped abdomen with its white sting, thin brown legs",
      exact:
        "Exactly two antennae, the same wings, six legs, one sting in every frame.",
      lines: [
        [
          "DARTING OFF. Column 1 has the wings raised steeply, the abdomen curled under the body so that the sting points down to the LEFT. Column 4 has the wings swept back level to the right, the abdomen half uncurled, the sting pointing down to the right.",
          "the wings are coming down, slanting up to the right at a middle height; the abdomen starts to uncurl, the sting pointing straight down.",
          "the wings are at a low slant to the right; the abdomen is nearly as in column 4, the sting pointing down and a little to the right.",
        ],
        [
          "COMING UPRIGHT AFTER THE STING. Column 1 is tipped forward with the abdomen stretched out straight to the right, the sting pointing right, the wings raised. Column 4 hovers more upright, the abdomen hanging down to the right, the sting pointing down to the right, the wings level.",
          "the abdomen begins to sink, the sting pointing right and a little down, the wings coming down.",
          "the abdomen hangs at a middle slant, the head lifts, the wings are nearly level.",
        ],
      ],
    },
    silverWasp: {
      done: true,
      rows: ["coil - - push", "follow - - recover"],
      zoom: 0.8,
      back: "green",
      who: "the same silver grey and black wasp: the silver head with big black eyes at the same size, two dark antennae, pale sky blue veined wings, the striped abdomen with its white sting, thin dark legs",
      exact:
        "Exactly two antennae, the same wings, six legs, one sting in every frame.",
      lines: [
        [
          "DARTING OFF. Column 1 has the wings raised steeply, the abdomen curled under the body so that the sting points to the LEFT. Column 4 has the wings swept back level to the right, the abdomen uncurled, the sting pointing down to the right.",
          "the wings are coming down, slanting up to the right at a middle height; the abdomen starts to uncurl, the sting pointing down to the LEFT.",
          "the wings are at a low slant to the right; the abdomen is nearly uncurled, the sting pointing straight down.",
        ],
        [
          "COMING UPRIGHT AFTER THE STING. Column 1 is tipped forward with the abdomen stretched out straight to the right, the sting pointing right, the wings swept back low to the right. Column 4 hovers more upright, the abdomen hanging down to the right, the sting pointing down, the wings raised at a slant.",
          "the abdomen begins to sink, the sting pointing right and a little down, the wings starting up.",
          "the abdomen hangs at a middle slant, the head lifts, the wings are half raised.",
        ],
      ],
    },
    frostMoth: {
      done: true,
      rows: ["coil - - push", "attack - - follow"],
      zoom: 0.78,
      back: "green",
      who: "the same moth: the white furry head and collar with big red eyes at the same size, two dark feathered antennae, the lilac grey body, wings in pale and deep blue with ring marks",
      exact:
        "Exactly two antennae and four wings, two on each side, in every frame.",
      no: "snow, sparkles",
      lines: [
        [
          "THE DOWNSTROKE THAT SENDS IT OFF. Column 1 has the wings raised together up and to the right, the body hanging. Column 4 has the wings swept down and spread to both sides, their tips below the body, the body level.",
          "the wings are coming down and opening, the front wing at the right slanting up at a middle height, the far wing coming into view at the LEFT.",
          "the wings are spread level to both sides at the height of the back, their tips starting to droop, the body tipping level.",
        ],
        [
          "ANOTHER STROKE AFTER THE BLOW. Column 1 has the big front wing raised high to the right and the far wing up at the LEFT, the body slanting. Column 4 has the wings swept down and spread to both sides, their tips below the body, the body level.",
          "the wings are coming down, the front wing slanting up to the right at a middle height.",
          "the wings are spread level to both sides at the height of the back, their tips starting to droop.",
        ],
      ],
    },
    auroraMoth: {
      done: true,
      rows: ["coil - - push", "attack - - follow"],
      zoom: 0.78,
      back: "green",
      who: "the same moth: the pale lilac furry head and collar with yellow eyes at the same size, two cream feathered antennae, the lilac body, wings in deep violet, turquoise, pink and cream with white dots along the edge",
      exact:
        "Exactly two antennae and four wings, two on each side, in every frame.",
      no: "sparkles",
      lines: [
        [
          "THE DOWNSTROKE THAT SENDS IT OFF. Column 1 has the wings raised together up and to the right, the body hanging. Column 4 has the wings swept back and down to the right, folded over the body like a cloak.",
          "the wings are coming down, the front wing slanting up to the right at a middle height.",
          "the wings are level to the right at the height of the back, beginning to close over the body.",
        ],
        [
          "ANOTHER STROKE AFTER THE BLOW. Column 1 has the big front wing raised high to the right and the far wing straight up, the wings wide open. Column 4 has the wings swept back and down to the right, folded over the body like a cloak.",
          "the wings are coming down, the front wing slanting up to the right at a middle height, the far wing tipping to the LEFT.",
          "the wings are level to the right at the height of the back, beginning to close over the body.",
        ],
      ],
    },
  };
})();
