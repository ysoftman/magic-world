# 두 자세 사이의 빈칸을 생성기로 채우기

부위를 잘라 돌려 만든 컷(`scripts/battle-cuts.py`)은 손이 바뀌거나 목이 접히는 순간을 그리지 못한다. 그런 틈만 생성기에게 그려
달라고 한다. 카드(`cards/`)와 달리 시트를 통째로 새로 그리는 것이 아니라 우리 자세 둘 사이의 빈칸 둘을 채우는 요청이다.

## 방법

1. 빈칸 시트를 만든다. 4x2 칸(1248x832)의 1·4열에 앞뒤 자세를 두고 2·3열을 비운다.

   ```bash
   ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/battle-cuts.py troll --gaps /tmp/troll-gaps.png \
     --rows "draw - - draw2/swing - - swing2" --zoom 0.70
   ```

   바탕은 `--back green|magenta`(기본 `blue`)로 그 종에 없는 색을 고른다.

2. 그 그림 한 장과 프롬프트를 이미지 생성기에 넘긴다. 줄마다 1·4열이 무엇인지, 2·3열에서 팔·무기·머리가 어디 있는지 적는다.
3. 받은 그림을 고치지 않고 `art-src/sheets/<이름>-between.png` 로 둔다.
4. `scripts/battle_cuts/drawn.py` 의 `DRAWN` 에 칸마다 자리(`x`)와 크기, 뜬 칸이면 땅 위 높이를 적는다.
   `battle-cuts.py <키> --debug 폴더` 로 이어지는지 보고 `tests/unit/battleCuts` 의 표에도 새 칸을 넣는다.

## 알아 둔 것 (2026-12-28)

- 회색 인형으로 자세를 안내하면 얼굴까지 인형을 닮는다. 같은 캐릭터의 두 자세 사이를 비워 두면 같은 캐릭터로 온다.
- Gemini 무료 앱(`gemini.google.com/image`)은 보낸 크기 그대로 돌려주고 칸도 지킨다. Google Flow 는 4:3 으로 바꿔 돌려주고 1행 3칸이
  4칸과 거의 같게 왔다.
- PixelLab 체험판은 이 일에 못 쓴다: 두 그림 사이를 잇는 "Interpolate frames" 와 "Animate with text" 는 유료이고, 무료인 "Image to image"
  는 128x128 까지이며 자세는 그대로 둔 채 얼굴과 곤봉을 새로 그렸다.
- 옅은 별 워터마크가 2행 4열에 찍힌다. 그 칸에는 이미 있는 자세를 둔다.
- 발은 땅에 맞지만 좌우 자리는 칸 가운데이고, 몸이 8~20% 크게 올 때가 있다(MOSS GOLEM). 자리와 크기는 `DRAWN` 에서 맞춘다.
- 날개와 젤리도 잘 온다(2026-12-28 저녁, 열두 종 모두 첫 장을 썼다). 나는 종은 눈을 기준으로 놓는다. KING SLIME 의 위로 늘어난 둘째 칸만
  다음 자세보다 키가 커서 뺐다.
- 움직임이 충분히 벌어진 두 자세를 고른다. 이미 비슷한 두 자세 사이는 같은 그림이 온다(GLACIER GOLEM 의 `attack` 다음 칸).
- 조립한 컷이 어색하면 빈칸 하나를 그 컷 대신 쓴다: GILDED IMP 의 `lunge` 는 팔이 얼굴을 가려 `push` 와 `swing` 사이에 받은 둘째
  칸으로 바꿨다.

## 카드

종마다의 줄(`--rows`)·배율(`--zoom`)·바탕(`--back`)과 프롬프트의 문구는 `cards/gaps.js` 에 있고, `index.html` 의 ‘전투 빈칸’ 카드가
그 프롬프트와 빈칸 시트(`refs/between-<키>.png`), 받은 시트를 보여 준다. 받아서 게임에 넣으면 그 종에 `done: true` 를 적는다.
전투 자세나 컷을 고치면 빈칸 시트를 다시 만든다.
