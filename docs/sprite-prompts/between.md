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
- 움직임이 충분히 벌어진 두 자세를 고른다. 이미 비슷한 두 자세 사이는 같은 그림이 온다(GLACIER GOLEM 의 `attack` 다음 칸).
- 조립한 컷이 어색하면 빈칸 하나를 그 컷 대신 쓴다: GILDED IMP 의 `lunge` 는 팔이 얼굴을 가려 `push` 와 `swing` 사이에 받은 둘째
  칸으로 바꿨다.

## 보낸 프롬프트

프롬프트는 `between/<키>.txt` 에 있다. "아직" 은 시트와 프롬프트만 만들어 두고 받지 못한 종이다.

| 키             | `--rows`                             | `--zoom` | `--back` | 게임 |
| -------------- | ------------------------------------ | -------- | -------- | ---- |
| `troll`        | `draw - - draw2/swing - - swing2`    | 0.70     | blue     | 넣음 |
| `mossGolem`    | `draw - - draw2/push - - lunge`      | 0.68     | blue     | 넣음 |
| `flameDrake`   | `draw - - push/attack - - follow`    | 0.68     | blue     | 넣음 |
| `iceGolem`     | `push - - lunge/attack - - follow`   | 0.66     | magenta  | 넣음 |
| `yeti`         | `draw - - draw2/push - - lunge`      | 0.70     | green    | 넣음 |
| `orc`          | `lunge - - swing/follow - - recover` | 0.72     | blue     | 넣음 |
| `goblin`       | `lunge - - swing/follow - - recover` | 0.90     | blue     | 넣음 |
| `cursedGoblin` | `lunge - - swing/follow - - recover` | 0.80     | green    | 넣음 |
| `wolf`         | `lunge - - swing/attack - - follow`  | 0.70     | green    | 넣음 |
| `fireImp`      | `draw - - draw2/attack - - follow`   | 0.76     | green    | 넣음 |
| `gildedImp`    | `push - - swing/attack - - follow`   | 0.76     | blue     | 넣음 |
| `king`         | `draw - - push/attack - - follow`    | 0.72     | green    | 아직 |
| `salamander`   | `coil - - push/follow - - recover`   | 0.72     | green    | 아직 |
| `spider`       | `push - - lunge/recover - - settle`  | 0.72     | green    | 아직 |
| `wisp`         | `push - - lunge/follow - - recover`  | 0.70     | green    | 아직 |
| `slime`        | `coil - - push/follow - - recover`   | 0.76     | blue     | 아직 |
| `goldSlime`    | `coil - - push/attack - - follow`    | 0.76     | blue     | 아직 |
| `magmaSlime`   | `coil - - push/attack - - follow`    | 0.76     | blue     | 아직 |
| `bat`          | `coil - - push/attack - - follow`    | 0.70     | green    | 아직 |
| `wasp`         | `coil - - push/follow - - recover`   | 0.80     | green    | 아직 |
| `silverWasp`   | `coil - - push/follow - - recover`   | 0.80     | green    | 아직 |
| `frostMoth`    | `coil - - push/attack - - follow`    | 0.78     | green    | 아직 |
| `auroraMoth`   | `coil - - push/attack - - follow`    | 0.78     | green    | 아직 |
