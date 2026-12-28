# 두 자세 사이의 빈칸을 생성기로 채우기

부위를 잘라 돌려 만든 컷(`scripts/battle-cuts.py`)은 손이 바뀌거나 목이 접히는 순간을 그리지 못한다. 그런 틈만 생성기에게 그려
달라고 한다. 카드(`cards/`)와 달리 시트를 통째로 새로 그리는 것이 아니라 우리 자세 둘 사이의 빈칸 둘을 채우는 요청이다.

## 방법

1. 빈칸 시트를 만든다. 4x2 칸(1248x832)의 1·4열에 앞뒤 자세를 두고 2·3열을 비운다.

   ```bash
   ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/battle-cuts.py troll --gaps /tmp/troll-gaps.png \
     --rows "draw - - draw2/swing - - swing2" --zoom 0.70
   ```

2. 그 그림 한 장과 아래 프롬프트를 이미지 생성기에 넘긴다. 줄마다 1·4열이 무엇인지, 2·3열에서 팔·무기·머리가 어디 있는지 적는다.
3. 받은 그림을 고치지 않고 `art-src/sheets/<이름>-between.png` 로 둔다.
4. `scripts/battle_cuts/drawn.py` 의 `DRAWN` 에 칸마다 자리(`x`)와 크기를 적고 `battle-cuts.py <키> --debug 폴더` 로 이어지는지 본다.

## 알아 둔 것 (2026-12-28)

- 회색 인형으로 자세를 안내하면 얼굴까지 인형을 닮는다. 같은 캐릭터의 두 자세 사이를 비워 두면 같은 캐릭터로 온다.
- Gemini 무료 앱(`gemini.google.com/image`)은 보낸 크기 그대로 돌려주고 칸도 지킨다. Google Flow 는 4:3 으로 바꿔 돌려주고 1행 3칸이
  4칸과 거의 같게 왔다.
- PixelLab 체험판은 이 일에 못 쓴다: 두 그림 사이를 잇는 "Interpolate frames" 와 "Animate with text" 는 유료이고, 무료인 "Image to image"
  는 128x128 까지이며 자세는 그대로 둔 채 얼굴과 곤봉을 새로 그렸다.
- 옅은 별 워터마크가 2행 4열에 찍힌다. 그 칸에는 이미 있는 자세를 둔다.
- 발은 땅에 맞지만 좌우 자리는 칸 가운데이고, 몸이 8~20% 크게 올 때가 있다(MOSS GOLEM). 자리와 크기는 `DRAWN` 에서 맞춘다.
- 움직임이 충분히 벌어진 두 자세를 고른다. 이미 비슷한 두 자세 사이는 같은 그림이 온다.

## 보낸 프롬프트

### TROLL KING

`--rows "draw - - draw2/swing - - swing2" --zoom 0.70`

```text
IMAGE 1 (attached) is a pixel-art sprite sheet of ONE game character, the TROLL KING, 4 columns x 2 rows, on a flat blue background. Columns 2 and 3 of both rows are still empty. Draw the four missing frames in them, so that each row plays from left to right as one smooth, evenly spaced motion of the same body. Keep the frames of columns 1 and 4 exactly as they are, pixel for pixel, in place.

The character in every new frame is the one already in the sheet: the same head at the same size, the gold crown, red eyes, two white tusks, the big olive-green arms and shoulders, the brown loincloth, two legs, bare feet, and ONE thick brown wooden club. The same colours, shading, dark outline and pixel size (as chunky as the two frames beside it, never finer or smoother). Exactly two arms, two hands, two legs, one club in every frame.

VIEW: the character faces LEFT, seen from the side and slightly turned, in every frame.

ROW 1, LIFTING THE CLUB OVERHEAD. Column 1 holds the club up in front of the face in one hand, the other arm hanging down at the right. Column 4 holds it over the head in both hands.
Column 2: the club has risen to beside the crown, its thick head up and to the LEFT; the hanging arm at the right has started up, its elbow bent, its fist in front of the chest; the shoulders rise.
Column 3: the club is just above the crown, its thick head pointing straight UP; the second hand is closing round the bottom of the handle, both elbows out to the LEFT of the face; the back is straight, the feet a little wider apart.

ROW 2, BRINGING IT DOWN. Column 1 swings the club in front with both arms, leaning into a wide stride. Column 4 is bent low over it with the club down in front of the feet.
Column 2: the body bends forward from the waist, the club swings down past the face to the LEFT, its thick head level with the tusks, both fists on the handle in front of the chest.
Column 3: bent lower still, the club slanting down to the LEFT, its thick head level with the belly, both fists in front of the loincloth, the rear foot drawn in under the body.

LAYOUT: a 1248x832 picture, the same as IMAGE 1. Each frame in the middle of its own cell, its feet on the same level line as the other frames of its row, no two frames touching, a clear gap between them.
BACKGROUND: the same flat #0000FF everywhere outside the figures. No grid lines, labels, numbers, text, shadows, motion trails, sparks or dust.
```

### MOSS GOLEM

`--rows "draw - - draw2/push - - lunge" --zoom 0.68`

```text
IMAGE 1 (attached) is a pixel-art sprite sheet of ONE game character, the MOSS GOLEM, 4 columns x 2 rows, on a flat blue background. Columns 2 and 3 of both rows are still empty. Draw the four missing frames in them, so that each row plays from left to right as one smooth, evenly spaced motion of the same body. Keep the frames of columns 1 and 4 exactly as they are, pixel for pixel, in place.

The character in every new frame is the one already in the sheet: the same stone head at the same size, black angry eyes, green moss on the crown and the shoulders, the big tan and grey boulder shoulders, two heavy arms ending in round boulder fists, two short stone legs with blocky feet. The same colours, shading, dark outline and pixel size (as chunky as the two frames beside it, never finer or smoother). Exactly two arms, two fists, two legs in every frame. No weapon.

VIEW: the character faces LEFT, seen from the side and slightly turned, in every frame.

ROW 1, DRAWING ITS FISTS BACK. Column 1 holds the far fist up in front of the face at the LEFT, the near fist hanging at the belly at the right. Column 4 has the far fist lifted behind the top of the head and the near fist drawn up in front of the chest.
Column 2: the far fist has risen to the LEFT of the forehead, its arm showing behind the head; the near fist has started up from the belly, its elbow bent out to the right; the body straightens.
Column 3: the far fist is above the top of the head, partly hidden behind it; the near fist is at the lower chest; both shoulders high, the back straight.

ROW 2, THROWING THE PUNCH. Column 1 leans forward with the far fist behind the head and the near fist at the chest. Column 4 leans forward with the far fist coming over at the LEFT of the forehead and the near fist swung down to the hip at the right.
Column 2: the far fist is over the top of the head, starting forward; the near fist has dropped to the ribs; the head and shoulders push to the LEFT.
Column 3: the far fist is above and just in front of the forehead at the LEFT; the near fist is at the belly, its elbow going back to the right; the rear leg pushes off.

LAYOUT: a 1248x832 picture, the same as IMAGE 1. Each frame in the middle of its own cell, its feet on the same level line as the other frames of its row, no two frames touching, a clear gap between them.
BACKGROUND: the same flat #0000FF everywhere outside the figures. No grid lines, labels, numbers, text, shadows, motion trails, sparks or dust.
```

### FLAME DRAKE

`--rows "draw - - push/attack - - follow" --zoom 0.68`

```text
IMAGE 1 (attached) is a pixel-art sprite sheet of ONE game character, the FLAME DRAKE, 4 columns x 2 rows, on a flat blue background. Columns 2 and 3 of both rows are still empty. Draw the four missing frames in them, so that each row plays from left to right as one smooth, evenly spaced motion of the same body. Keep the frames of columns 1 and 4 exactly as they are, pixel for pixel, in place.

The character in every new frame is the one already in the sheet: the same red dragon head at the same size, white eye, brown horns swept back, red spikes behind the cheek, yellow banded throat and belly, one dark red bat wing on the back, a long tail ending in a red arrow tip, short legs with white claws. The same colours, shading, dark outline and pixel size (as fine as the two frames beside it, never blurred). Exactly one head, one wing, one tail and the same legs in every frame.

VIEW: the character faces LEFT, seen from the side, in every frame.

ROW 1, SETTING OFF. Column 1 stands reared back, the neck upright, all feet on the ground, the tail low at the right. Column 4 has the head and neck thrust forward and down to the LEFT, one front leg lifted off the ground, the wing swept up, the tail tip raised at the right.
Column 2: the neck has begun to tip forward to the LEFT, the head a little lower; the front leg's heel comes off the ground; the wing starts to open upward; the tail begins to lift.
Column 3: the neck is half way down, the head further to the LEFT; the front leg is bent and just off the ground; the wing is most of the way up; the tail tip is half way up.

ROW 2, CLOSING ITS JAWS AFTER THE BITE. Column 1 has the mouth wide open, the neck stretched to the LEFT, the wing spread high. Column 4 has the mouth shut, the head bowed low, the wing drawn in.
Column 2: the mouth is half shut, teeth still showing; the head starts to sink; the wing begins to fold in.
Column 3: the mouth is all but shut; the head is most of the way down, the chin toward the chest; the wing is nearly drawn in.

LAYOUT: a 1248x832 picture, the same as IMAGE 1. Each frame in the middle of its own cell, its feet on the same level line as the other frames of its row, no two frames touching, a clear gap between them.
BACKGROUND: the same flat #0000FF everywhere outside the figures. No grid lines, labels, numbers, text, shadows, motion trails, flames, sparks or dust.
```
