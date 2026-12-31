# 게임의 자세를 두고 빈칸만 받기

캐릭터 그림을 다시 뽑거나 두 자세 사이의 칸을 새로 받을 때 쓴다. 시트를 통째로 그려 달라고 하지 않는다. 게임의 지금 자세를 제 칸에
두고 **받을 칸만 비운 시트 한 장**을 보내고, 프롬프트는 비운 칸만 묘사한다. 그러면 같은 캐릭터가 같은 크기와 발 줄로 온다. 회색 인형으로
자세를 안내했을 때는 얼굴과 몸까지 인형을 닮아 왔다.

보내고 받는 일은 에이전트가 ego lite 로 한다(AGENTS.md "스프라이트 그림 생성" 절).

## 빈칸 시트 만들기

모두 1248x832 이고 저장소 밖의 폴더에 만든다. 자세를 그때그때 게임의 것으로 놓으니 보관하지 않는다.

- **두 자세 사이나 틀린 칸**(4x2): 이름은 그 종의 자세와 컷이고 `-` 가 빈칸이다. 바탕은 `--back green|magenta`(기본 `blue`)로 그 종에
  없는 색을 고른다. `--zoom` 은 그림끼리 닿지 않는 데까지 키운다.

  ```bash
  # 두 자세 사이의 두 칸씩
  ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/battle-cuts.py troll --gaps /tmp/troll-gaps.png \
    --rows "draw - - draw2/swing - - swing2" --zoom 0.70
  # 틀린 칸 하나만 비우고 나머지는 지금 것으로
  ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/battle-cuts.py goblin --gaps /tmp/goblin-charge.png \
    --rows "idle draw - push/lunge attack follow recover" --zoom 1.0
  ```

- **전투 시트**(4x3, `fill-<키>`)와 **사이 컷**(4x3, `motion-<키>`): 있는 자세 여섯을 두고 여섯 칸을 비운다. 자세에 묻은 흠은
  `prompt_guides/fill.py` 의 `MENDS` 가 지운다.

  ```bash
  ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/sprite-prompt-refs.py /tmp/blanks --only fill-troll,motion-troll
  ```

- **걷기와 서 있는 NPC**: 만드는 스크립트가 없다. 조립한 시트(`art-src/sheets/` 의 `<이름>-walk.png`, 마을 사람은
  `<이름>-walk-ways.png`, NPC 는 `npc-<id>-walk.png`·`npc-<id>-motion.png`)의 칸을 일회용 스크립트로 옮겨 놓고 틀린 칸만 비운다. 걷기는
  한 방향만 4x2 로 보낸다.

## 프롬프트

아래 틀의 `<...>` 만 바꾼다. 비운 칸마다 팔·무기·머리·발이 어디 있는지 적고, 다시 뽑을 때는 이번에 틀린 모습을 `WRONG:` 줄로 적는다.

```text
IMAGE 1 (attached) is a pixel-art sprite sheet of ONE game character, the <TROLL KING>, 4 columns x 2 rows, on a flat <blue> background. <Columns 2 and 3 of both rows> are still empty. Draw the <four> missing frames in them, so that each row plays from left to right as one smooth, evenly spaced motion of the same body. Keep the other frames exactly as they are, pixel for pixel, in place.

The character in every new frame is the one already in the sheet: <its face, colours, clothes and weapon>. The same colours, shading, THICK near-black outline and pixel size as the frames beside it, never finer, smoother or thinner, and the same bulk of body. Exactly <two arms, two hands, two legs, one club> in every frame.

VIEW: the character faces LEFT, seen from the side and slightly turned, in every frame. LEFT and RIGHT are the sides of the picture.

ROW 1, <LIFTING THE CLUB OVERHEAD>. Column 1 <what it shows>. Column 4 <what it shows>.
Column 2: <where the arms, the weapon, the head and the feet are>.
Column 3: <the same>.
WRONG: <what came last time>.

LAYOUT: a 1248x832 picture, the same as IMAGE 1. Each frame in the middle of its own cell, its lowest point on the same level line as the other frames of its row, no two frames touching, a clear gap between them.
BACKGROUND: the same flat <pure blue> everywhere outside the figures. No grid lines, labels, numbers, text, shadows, motion trails, sparks or dust.
```

종마다 보냈던 문구와 `--rows`·`--zoom`·`--back` 은 git 이력에 있다. 같은 칸을 다시 받을 때 꺼내 쓴다. 인형 안내를 그리던 코드도 같은
커밋의 `scripts/prompt_guides/` 에 있다.

```bash
# 두 자세 사이: 종마다의 줄, 배율, 바탕, 문구
git show 8676394:docs/sprite-prompts/cards/gaps.js
# 전투 시트의 칸별 문구(`fill`)와 사이 컷의 문구
git show 8676394:docs/sprite-prompts/cards/monsters.js
git show 8676394:docs/sprite-prompts/cards/betweens/biped.js
```

## 게임에 넣기

1. 받은 그림을 고치지 않고 `art-src/sheets/` 에 둔다. 두 자세 사이는 `<이름>-between.png`, 전투 시트는 `<이름>-battle.png`, 사이 컷은
   `<이름>-motion-<n>.png` 다. 다시 받은 것은 번호를 올린 이름(`-between-2`, `-battle-2`)으로 두고 지금 시트를 덮어쓰지 않는다.
2. 두 자세 사이의 칸은 그 종 파일(`scripts/battle_cuts/<키>.py`)의 `BETWEEN` 에 자리(`x`)와 크기, 뜬 칸이면 땅 위 높이를 적는다(뜻은
   `drawn.py` 의 `Frame`). 전투 시트와 사이 컷의 칸은 같은 파일의 `SHEETS` 에 적는다(방법은 `drawn.py` 머리 주석).
3. `battle-cuts.py <키> --debug 폴더` 로 앞뒤와 이어지는지 보고 `bun test tests/unit/battleCuts` 를 돌린다. 테스트에 적을 표는 없다.
4. 남은 흠과 쓰지 않은 칸의 까닭은 `received.md` 에 적는다.

## 알아 둔 것

- Gemini 는 옅은 별 워터마크를 2행 4열에 찍는다. 그 칸에는 이미 있는 자세를 둔다.
- 발은 땅에 맞지만 좌우 자리는 칸 가운데이고, 몸이 8~20% 크게 올 때가 있다(MOSS GOLEM). 자리와 크기는 `BETWEEN` 에서 맞춘다.
- 날개와 젤리도 잘 온다. 나는 종은 눈을 기준으로 놓는다.
- 움직임이 충분히 벌어진 두 자세를 고른다. 이미 비슷한 두 자세 사이는 같은 그림이 온다(GLACIER GOLEM 의 `attack` 다음 칸).
- 조립한 컷이 어색하면 빈칸 하나를 그 컷 대신 쓴다: GILDED IMP 의 `lunge` 는 팔이 얼굴을 가려 `push` 와 `swing` 사이에 받은 둘째
  칸으로 바꿨다.
- 틀린 자세로 만든 컷은 채울 칸에 두지 않는다: GOBLIN 의 `coil` 은 팔이 없는 `charge` 로 만들어 팔이 똑같이 없다.
- Google Flow 는 4:3 으로 바꿔 돌려주어 칸이 어긋났고, PixelLab 체험판은 두 그림 사이를 잇는 기능이 유료다.
