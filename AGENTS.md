# Magic World 개발 규칙

## 커밋은 의미 단위로 그때그때

- 기능·수정·문서 한 단위가 끝나고 검증(`bunx tsc --noEmit`, `scripts/` 를 고쳤으면 `bunx tsc -p scripts --noEmit`,
  수정 파일 `biome check --write`, 그리드를 고쳤으면 `bun run check:art`, 효과음을 고쳤으면 `bun run check:sound`)을
  통과하면 **그 단위만 바로 커밋**한다. 한 커밋에 여러 기능을 섞지 않는다.
- 이 저장소에서는 사용자가 이 방식을 미리 승인했다(2026-10-28). 그래서 커밋마다 확인을 받지 않는다. **push 는
  여전히 사용자 확인 뒤에** 한다.
- 메시지는 `commit` 스킬 규칙대로: type 접두사 제목(`feat(help): name the S key HUD STATUS`, 설명은 영어 소문자 동사로
  시작, 70자 이내), 필요하면 짧은 본문, AI 트레일러 금지. 예전 이력의 접두사 없는 제목은 따르지 않는다(사용자 결정, 2026-12-13).
  `git add -A`/`.` 대신 파일을 지정하고, 한 파일에 다른 단위가 섞여 있으면 그 조각만 올린다.
- 팀 모드에서는 **리더만 커밋**한다. 팀원은 git 쓰기 명령(add·commit·stash·checkout·reset)을 쓰지 않고, 끝난 단위와
  바꾼 파일을 보고한다. 동시에 같은 파일을 고치는 중이면 리더가 끝난 단위의 조각만 올린다.

## 에이전트 스킬(Phaser 공식)

Phaser 4 API 를 쓰거나 고칠 때는 설치된 Phaser 공식 스킬(`phaserjs/phaser` 의 `skills/`, MIT)을 추측보다 먼저 불러
참고한다. 스킬 이름이 곧 주제다(아래 `-s` 목록). 덜 뻔한 것: PixelText·줄바꿈 `text-and-bitmaptext`, 리스너·SHUTDOWN
`events-system`, Rectangle 뒷판 `graphics-and-shapes`, v3 습관 피하기 `v4-new-features`·`v3-to-v4-migration`.

- 설치는 저장소 루트에서 아래 명령으로 한다(출처·해시는 `skills-lock.json`). `.claude` 가 개인 전역 gitignore 에
  걸리면 체크아웃마다 다시 설치하고, 새로 연 세션부터 불러온다. `-a claude-code` 는 `.claude/skills/` 에만, `--copy` 는
  링크 대신 복사, `-s` 는 스킬 이름들, `-y` 는 확인 생략, `-g` 는 전역 설치다. 앞의 두 환경변수는 익명 통계·보안 감사
  요청을 끈다. bun 이 없으면 `npx`. 목록은 `-l`, 관리는 `bunx skills list`·`check`·`update`·`remove <이름>` 이다.

  ```bash
  DISABLE_TELEMETRY=1 DO_NOT_TRACK=1 bunx skills add phaserjs/phaser -a claude-code --copy -y \
    -s input-keyboard-mouse-touch scenes text-and-bitmaptext scale-and-responsive tweens \
       render-textures filters-and-postfx audio-and-sound v4-new-features v3-to-v4-migration \
       animations cameras events-system time-and-timers graphics-and-shapes
  ```

- 효과음을 설계하거나 고칠 때는 `designing-retro-arcade-sound-kits`(abagames/agentic-gamedev-skills, MIT)를 먼저 불러 그
  절차를 따른다("효과음 키트" 절).

  ```bash
  DISABLE_TELEMETRY=1 DO_NOT_TRACK=1 bunx skills add abagames/agentic-gamedev-skills \
    --skill designing-retro-arcade-sound-kits -a claude-code --copy -y
  ```

- 카메라 필터(`camera.filters`)는 화면 전체 전환(`fx.ts` 의 `encounterOut`)에만 쓴다(필드는 HUD 도 같은 카메라라 글자까지
  바뀐다). 새 필터는 `warmEncounterOut` 처럼 타이틀에서 한 프레임 미리 걸어 첫 셰이더 생성 멈춤을 없앤다.
- `scene.start`/`scene.restart` 에는 데이터가 없어도 `{}` 를 넘긴다(없으면 Phaser 가 지난번 데이터를 다시 준다).
- 전체화면은 `scale.startFullscreen()` 대신 `SettingsUI` 의 `setFullscreen` 처럼 `document.documentElement` 에 직접
  요청하고 끄기는 `scale.stopFullscreen()` 이다(4.2.1 의 `startFullscreen` 은 거부가 uncaught rejection 이 되고 둘레가
  검다). 사용자 동작 뒤에만 되니 새 진입점에는 `navigator.userActivation.isActive` 가드와 거부 토스트를 둔다.
  ScaleManager 리스너는 SHUTDOWN 에서 뗀다. Phaser 를 올리면 `startFullscreen` 을 다시 본다.
- 브라우저 확인은 ego lite(`ego-browser` 스킬)가 먼저고, 게임 내부에 닿거나 자동으로 재야 하면 `magic-world-playtest`
  스킬을 쓴다("기타" 절).

## UI 텍스트가 패널/화면을 벗어나지 않는지 확인

패널·라벨·힌트 문구를 새로 넣거나 고칠 때는 **구현 시점에 폭을 계산해서** 확인한다.

- 두 글꼴 다 고정폭이다. `retroStyle(n)`(Press Start 2P) 폭은 **`문자수 x n x PIXEL(4)` px**, `bodyStyle(n)`(Departure
  Mono) 글자 폭은 **`size x 7/11`**(`pixelart.ts` 의 `BODY_GLYPH_W`)이다. body 는 22·33 만 쓰고 줄 높이는 13/11 em 이다.
- **긴 글은 `bodyStyle`, 짧은 글은 `retroStyle`.** 대화 본문·전투 메시지·INFO·msg 줄·도움말·업적 설명·퀘스트 상세는
  body, 제목·HUD·메뉴·이름표·선택지·토스트·키 안내 줄은 retro 다(retro 는 행간이 없어 여러 줄이 뭉친다).
- 아틀라스에는 출력 가능한 ASCII 와 `—` 만 있다(`pixelText.ts` 의 `CHARS`). 그 밖의 글자(★ 등)는 그려지지 않는다.
- 대화창(`ui/DialogueBox.ts`) 문구 폭은 **터치 한 줄 42글자**로 잰다. 터치 선택지 탭 띠(y 604..680, `fitChoiceHits`)와
  쪽 넘김 표시 자리(키보드 (1072, 662), 터치 (1226, 660) 둘레)에는 새 글자나 버튼을 놓지 않는다.
- 확인 순서
  1. 그릴 수 있는 **가장 긴 문자열**로 계산한다(이름, `12H00M`, 골드 `9999` 같은 동적 값은 최대 길이).
  2. `setOrigin` 을 반영해 좌/우 끝 좌표를 구한다 (0 = x부터, 0.5 = x ± w/2, 1 = x까지).
  3. 패널 안쪽 경계(`GAME_WIDTH / 2 ± PANEL_W / 2`)에서 **좌우 20px 이상** 남는지 본다. HUD·토스트는 `GAME_WIDTH` /
     `GAME_HEIGHT` 경계도 본다.
  4. 세로: 행 간격 x 행 수 + 제목/메시지/힌트 영역이 `PANEL_H` 안에 들어가야 한다.
- 넘치면 순서대로: 패널 폭을 키운다 → 문구를 줄인다 → 폰트 크기를 낮춘다. 길이를 모르는 문구는
  `setWordWrapWidth(PANEL_W - 60, true)` + `setAlign("center")` 로 감싼다(아래 줄과 겹치지 않는 자리에서만).
- 새 패널은 실제 게임에서 한 번 열어 눈으로도 확인한다.

### 글자 대비와 뒷판

- 흐린 글자(빈 칸·잠김·재고 0·키 안내 줄)는 `pixelart.ts` 의 `DIM_TEXT` 를 쓴다. 더 어두운 회색은 WCAG 4.5:1 미만이다.
- 그림(맵·전투 배경) 위에 바로 놓이는 글자는 외곽선(`setStroke("#1a1028", 4)` 등)이나 뒷판을 단다(지역 제목은
  `sceneCommon` 의 `fadeAreaTitle` 이 단다).
- 맵 이름표 가리기는 `sceneCommon` 의 `whilePanelUp(scene, () => this.uiBlocking())` 이 맡으니 새 필드 씬도 이 줄을
  넣는다. 패널·대화 중엔 숨기고, 토스트·고정 줄과 겹치면 흐리고(새 고정 줄은 `pixelart.ts` 의 `shadeTagsUnder` 로 표시),
  터치 원판에 닿으면 `TAG_UNDER_BUTTON_ALPHA` 로 물린다. 원판(`DISC_ALPHA`)은 뒷판 역할도 하니 옅게 하지 않는다.
- 토스트(`pixelart.ts` 의 `showToast`): 소식(업적·해금 팁)에는 `!` 를 넣고 상태 줄(`SAVED`)에는 넣지 않는다. `!` 소식은
  패널이 닫힐 때까지 기다리고 상태 줄은 패널 위에 바로 뜬다. 소식의 hold(`toastHold`)는 글 길이에 맞추고 줄이 길어져도
  깎지 않는다(결정, 2026-11).
- 패널 바탕은 **불투명(alpha 1)** 이다(0.95 에서도 뒤 글자가 비쳤다).
- 패널 top 은 `StatusHud` 의 `PANEL_TOP_OVER_HUD`(8) 또는 `PANEL_TOP_UNDER_HUD_ROW1`(40)만 쓴다. HUD 보다 좁은 패널은
  양 끝 덮개를 넣는다: top 40 은 `hudRow2Cover`(`showHudRow2Cover`), top 8 은 dim 바로 뒤 `coverHudUnder(scene, dim)`.
- 지역 제목 아래 남은 것 줄(`sceneCommon` 의 `areaLeft`)은 retroStyle(4) 최장 54글자 864px, y 208..224 다. 새 할 일을
  넣으면 조각을 더하고 최장 폭을 다시 잰다.
- 새 `retroStyle` 줄은 4 또는 6(짝수라 픽셀이 고르다)을 쓴다. 기존 5 는 폭이 맞춰져 있어 둔다.
- 글자는 `scene.add.pixelText(x, y, 글, style)`(`src/pixelText.ts` 의 `PixelText`)로 만들고 **`scene.add.text` 는 쓰지
  않는다.** 메서드는 Text 와 같다. 배경·padding 이 없으니 뒷판은 글자 뒤 Rectangle 을 `setSize` 로 맞추고, 누르는
  칩이면 클릭 범위도 뒷판에 건다(`Shop` 의 `modeChipBack`). 글자는 `instanceof PixelText` 로 찾는다.
- 화면 배율: 키보드는 `main.ts` 의 `scale.snap`(320x180), 터치(`isTouchDevice()`)는 snap 없는 FIT 다. 가로 폰에서 snap
  은 배율 0.25 로 떨어져, 점 굵기가 섞이는 대신 크기를 택했다(결정, 2026-11. 기기 픽셀 snap 은 더 작아진다).

- 새 패널은 `gridOutline` 대신 `ui/panelFrame.ts` 의 `panelFrame`, 목록의 커서에는 `pickBand`, 누르는 칩에는 `buttonFrame`, 전투 창처럼 자리가 빡빡한
  창에는 `plateFrame` 을 쓴다. 틀은 바깥으로만 6px 자란다.
- 패널 글자의 대비는 가장 밝은 바탕 `#12123a` 와 고른 줄 `#0a0a54` 에서 잰다. `DIM_TEXT` 는 4.64 와 4.60 이고, 버튼 바탕 `#1b1b4a` 에서는 4.18 이라
  버튼 글자에 쓰지 않는다.
- 패널의 작은 표식(메달·체크·고리·스위치·막대)은 `src/art/marks.ts` 의 격자와 도형이고 `ui/markArt.ts` 의 `addMark` 로 놓는다. 업적을 더하면
  `markArt.ts` 의 `MEDALS` 에 한 줄을 넣는다(문양과 색의 짝이 겹치면 단위 테스트가 잡는다).
- 도감의 못 만난 종은 실루엣, 보스·거인·희귀종은 `?` 고리다(결정: 이야기의 끝을 미리 보여 주지 않고, 희귀종은 원종과 윤곽이 같다).

### 패널 키 안내 표기

- `키: 동작` 묶음을 공백 3칸으로 잇는다: `JK: MOVE   Z: COOK   ESC: CLOSE`. 방향키는 적지 않는다.
- 이동 키는 걸린 vim 글자를 붙여 쓴다(격자 `HJKL`, 목록 `JK`, 좌우 `HL`). 동작 이름은 `MOVE`, 축마다 일이 다르면 그
  일을 쓴다(`JK: SELECT   HL: ADJUST`). 슬래시는 같은 동작의 대체 키에만 쓴다(`Q/ESC: CLOSE`).
- 터치 줄은 `D-PAD` 와 화면 버튼 글자로 쓰고, 그 높이에서 원판의 가로 범위를 피한다.
- 예외: 전투는 `HJKL:MOVE  Z:OK  ESC:BACK`(콜론 뒤 공백 없음, 묶음 사이 2칸).
- 전투에서 못 하는 행동은 `Sfx.error()` 만 부르지 않고 `BattleScene` 의 `refuse(이유, 버튼)` 로 이유(`NEED 4 MP`)를 띄운다.
- 키 안내 줄은 `ui/Gamepad.ts` 의 `bindKeyHint(text, () => keyHint(키보드 줄, 터치 줄))`, 문장 안의 키는 `keyNames` 로
  쓴다. 패드 표기 폭은 재지 않는다("필드 씬 입력" 절).

### 밤·해질녘·새벽 표현

- 밤과 하늘빛은 `NightOverlay` 의 MULTIPLY 사각형 하나로 그린다(전투는 `skyOverlay()`). 반투명 남색(NORMAL)은 외곽선을
  흐리게 하고 카메라 필터는 HUD 까지 바꾸므로 쓰지 않는다.
- `NIGHT_CAST` 는 파랑이 초록의 1.3배를 넘지 않게, SkyStop 은 단계마다 다음 단계보다 밝게 둔다. 씬이 더 얹는 gloom
  (`SNOW_EXTRA_GLOOM`)은 회색이다. 이 값들을 바꾸면 모든 씬 설정을 0.1분 간격으로 훑어 피부 hue 가 8~31° 인지 잰다.
- 밝은 바닥·하늘을 새로 넣으면 밤 평균 밝기를 전/후로 재고 추가 gloom 으로 맞춘다(multiply 는 밝은 픽셀을 덜 깎는다).
- 불빛(`NightOverlay.addLights`)은 게임에 하나인 `night-lightmap` DynamicTexture 와 씬마다의 `LightmapImage` 로 그린다.
  씬마다 RenderTexture 를 만들지 않는다(GPU 대기로 create 가 느려졌다). 램프 위치는 라이트맵 기록의 CALLBACK 에서
  카메라 스크롤로 맞춘다(update 는 늦다). `air: true` 는 낮에도 거의 검은 바닥 위의 빛(동굴·ABYSS)에만 쓴다.
- 새 빛은 같은 자리 낮 그림과 얼굴 대비·피부 hue 를 비교한다. 파란·보라 `air` 빛 안의 보랏빛 피부는 그대로 둔다(결정).

### 맵 이름표(라벨)끼리 겹치는지도 확인

라벨은 `setOrigin(0.5)` 이라 폭 `문자수 x n x 4`, 높이 약 `n x 4 x 1.3` 의 사각형이다. 지점(`*_POS`)을 넣거나 옮길
때마다 계산한다. 대화 반경(120px)이 떨어져 있어도 긴 라벨끼리는 겹친다.

- 사각형이 겹치거나 맵 경계(`MAP_W * TILE`, `MAP_H * TILE`)를 벗어나면 표지판/라벨을 한 타일 옮긴다.
- 같은 줄에서 가로 간격이 2글자 폭(`2 x n x 4`) 미만이어도 한 문구로 읽힌다(`GUARD FOREST`).
- 맵 맨 위 줄 근처 이름표를 아래로 뒤집는 `TownScene.labelY` 는 둔다. 없애면 토스트 줄(y 100)과 섞인다.
- 사람·몬스터·동료와 뒤로 지나갈 수 있는 물건은 `ui/standing.ts` 의 `stand(scene, 그림, 발 줄)` 로 세운다(깊이 10 이상 10.1 미만, 발이 아래일수록 앞). `setDepth(10)`·
  `setDepth(9)` 를 직접 쓰지 않는다. 물건에 붙은 그림은 `ON_PROP` 으로 같은 줄에, 잠깐 나는 입자는 `over(물건)` 깊이로 둔다.
- 이름표는 깊이 11 로 만들고, `whilePanelUp` 이 첫 프레임에 `TAG_DEPTH`(90.2: 밤 그늘 위, 등불 빛 90.4 아래)로 올려 `src/tagInk.ts` 의 색으로 칠한다(그늘 밑에서는 설원의
  23시에 대비가 2.6 까지 떨어졌다). 색은 그대로 `setColor` 로 바꾼다. 영웅 아래 두는 표식(9)은 올리지 않으니 그 씬의 가장 어두운 그늘에서 대비 4.5 를 직접 맞춘다.
- 깊이: 이름표 11, 영웅·NPC 10, 밤 그늘 90. 안내 그래픽(`GuideArrow` 10.5)은 이름표 아래에 둔다. 예외는 동굴·심연
  TOWN 표식(`addTownExitLabel`, 9)뿐이다.
- 확인: `src/levels.ts` 의 `*_POS` 로 AABB 겹침·줄 간격을 보는 일회용 스크립트를 `/tmp/pwcheck/` 에서 `bun` 으로
  돌린다. 라벨 목록은 각 씬 `create()` 의 `.pixelText(...)` 가 원본이다.

## 오버월드 맵 레이아웃

- 마을 지형과 랜드마크 위치는 **`src/overworldMap.ts` 한 파일**에 있다. 게임에서 `F2` 편집기를
  열고 `X` 를 누르면 dev 서버(`scripts/dev.ts` 의 `/__map`)가 이 파일을 **직접 덮어쓴다**.
- 마을은 26x17 이고(2026-12-31 에 28x20 에서 다시 짰다) `MAP_W`·`MAP_H` 는 이 파일의 줄 수에서 나온다. 거리 둘을 길 셋이 잇고, 가운데 칸에 HOME, 북쪽 거리에 상점들, 동쪽에
  싸움(HUNTER·ARENA·GUARD·ABYSS)이 있다. 배치를 바꾸면 `levels.ts` 의 `MONSTER_ZONES`, `Villagers.ts` 의 `area`·`home`, `TownScene` 의 `MEADOW_DECOR` 도 같이 옮긴다. 지점 간격·길·구역·
  물가는 `tests/unit/town` 이 본다.
- 길은 물에 대각선으로도 닿지 않게 하고(물가 그림이 사라져 네모나게 잘린다), 몬스터 구역은 맨 위 줄에 두지 않는다(큰 몬스터의 머리가 HUD 밑에 들어간다).
- 크기가 다른 F2 저장분은 쓰지 않고 `magic-world-map-<폭>x<높이>` 키로 옮겨 둔다.
- 랜드마크는 걸을 수 있는 타일 위(집 앵커 제외), 상호작용 지점끼리 120px 이상, 이름표 겹침 규칙(위 절)을 지킨다.
- 일을 맡은 NPC(`levels.ts` 의 `WORKPLACE_LANDMARKS`)는 위 2x2 건물이 따라붙으니(`workplaceCells()`), 옮기면 그 칸들이
  풀밭인지, 길을 끊지 않는지 본다. 길 남쪽 상인은 길에서 두 줄 아래에 둔다.
- 심연 관문(`ABYSS_GATE_POS`)은 48x64 가 막히니 길을 끊지 않는지, 동굴에서 나온 자리와 120px 이상인지 본다.
- 숲은 글자 지도 `levels.ts` 의 `FOREST_ROWS`(한 줄이 한 행)를 고친다. 필드의 걸음을 잴 때 제단·봉인·둥지·상인과 마을 출구(2x2칸)를 막힌
  칸으로 본다: 뚫고 재서 화산의 막힌 옆길을 놓쳤다. 제단과 봉인 돌은 2행 아래에 둔다(1행이면 `Z` 칩이 HUD 밑에 가린다).
- 물가 타일은 옆이나 대각선에 키 큰 풀이 닿으면 그려지지 않는다: 숲·설원의 몬스터 구역과 테두리는 물에서 한 칸 뗀다.
- 필드 길(`levels.ts` 의 `stamp` 로 놓는 `P`)은 몬스터 구역 상자·테두리에서 1칸 이상 떨어뜨린다(`markZones` 가 상자
  자리의 길·바위를 덮어쓴다). 길을 옮기면 `spotsFor` 가 바뀌는지, `resettleTreasureMaps` 가 옮겨 주는지 본다.

## 필드 씬 입력(종료 확인·터치·게임패드)

### 필드 씬 공통(`sceneCommon`)

- 필드 공통 키(S·CTRL+S·M·CTRL+M·I·B·A·Q·CTRL+O·`:q`, 필드의 W)는 `FieldKeys` 가 등록하고 큐에 담는다. 새 필드 씬은 create() 에서
  TouchControls 보다 먼저 `new FieldKeys(this)` 를 만들고 update() 에서 `takeSystemKeys(hud)` → `takeMapKey` → quitting 가드 →
  `takeQuitKey` 순으로 부른다(마을은 M 을 `:q` 다음에). `*Queued` 플래그를 씬에 만들지 않고 씬 전용 키(설원 Z, 마을 Z·SPACE·N·R·G·F2)만
  씬이 등록한다. 공통 키를 더하면 `FieldKey` 타입·생성자와 TouchControls 의 `MENU` 를 같이 고친다.
- 키를 누른 채 씬이 바뀌면 새 씬은 반복 keydown 을 첫 DOWN 으로 받는다. 그래서 `FieldKeys` 는 반복을 버리고 씬이 등록하는 키도
  `!e.repeat` 일 때만 담는다(I 를 누른 채 마을에 들어서면 가방이 열렸다).
- 종료는 vim 의 `:q`(`:` 바로 다음 `q`)이고 맨 `q`(대소문자, 터치 MENU 의 Q 포함)는 퀘스트 패널이다. 둘은 `FieldKeys` 의
  keydown 리스너 한 곳이 가른다(한 keydown 이 둘 다 담지 않게). `takeQuitKey` 가 대화창으로 묻고 `quit()` 은 `quitting = true` 뒤
  `saveAndQuit(this)` 다. 새 필드 씬도 DialogueBox 와 이 두 줄을 넣는다.
- W(마을 HOME 문 앞으로 워프)는 `new FieldKeys(this, { warp: true })` 로만 등록하고(마을은 안 함) `takeQuitKey` 바로 뒤
  `takeWarpKey(막힘 || 나가는 중 플래그, () => this.warpHome())` 로 받는다. `warpHome()` 은 `askWarpHome`(ESC 는 NO), YES 면
  `warpOut` 뒤 `scene.start("Town", { fromWarp: true })` 다(data 를 늘 새로 준다). 심연은 `portalOnLeave` 와 `run = null`. 새 필드
  씬은 이 세 곳과 도움말 줄 `["W", "WARP HOME"]` 을 넣는다.
- 맵 위 패널은 `FieldPanels` 에 만드는 자리에서 `add` 한다(I·B·A·Q·CTRL+O 는 키와 함께, 씬이 여는 대화창·상점 등은 키 없이).
  `uiBlocking()` 은 `panels.blocking()`, 막힌 분기는 영웅을 세운 뒤 `panels.update()`, 열기는 `panels.takeOpenKey()`. add 순서가
  같은 키(ESC·Z·방향키)를 먼저 듣는 순서다(마을은 대화창이 먼저라 대화로 연 상점이 같은 프레임에 돈다). `add` 하지 않은 패널은
  uiBlocking 에서 빠진다.
- 씬 전환은 카메라 fadeOut 하고 그 끝에서 씬을 바꾼다. 그동안 `FieldKeys.leaving()` 이 참이라 `:q`·패널 키를 버리고, 씬이 직접
  받는 입력(도움말, 보물 지도·설원 Z, 마을 Z·N·HOME 안내 탭)도 `leaving()` 을 본다(페이드 중 누른 I 가 가방을 연 채 전투로
  넘어갔다).
- 나머지 공통 도우미: `FieldToasts`(create() 맨 앞, 씬이 직접 알리는 저장은 `quietSave()`), `HeroWalk`, `addRoamer` 와 update() 의
  모든 분기(막힘·quitting 포함)의 `wanderRoamers`, `walkOut`, create() 끝의 `saveOnShutdown(this, [...])`. 조우 굴림은 조건이
  씬마다 달라 씬에 둔다.

### 게임패드·터치

- 게임패드는 고려하지 않는다(사용자 결정, 2026-10-29). 기존 매핑은 `src/ui/Gamepad.ts` 에 그대로 두고, 새 키·패널·전투 버튼에
  패드 매핑·표기·검증을 하지 않는다.
- 필드 패널 키나 전투 키를 새로 만들면 터치도 본다. 필드 오른쪽 열은 `TouchControls` 의 `MENU`(씬이 등록한 키만 버튼)이고
  `sendKey` 로 키 이벤트를 합성하므로 표에 없는 키는 터치로 못 누른다. 전투 화면에는 `TouchControls` 가 없으니 키(ESC 등)에만
  묶인 전투 동작은 탭 경로를 같이 만든다(아이템 목록을 닫는 길이 ESC 뿐이라 전투가 멈췄다).
- `MENU` 열의 탭 범위는 원판이 아니라 x `MENU_HIT_LEFT` 부터 화면 끝까지의 띠다(원판이 WCAG 2.5.8 의 24 CSS px 미만, 치수는 그
  상수 위 주석). 이 띠 안에 탭을 받는 패널 요소를 두지 않는다(열의 깊이 250 이 먼저 가져간다).
- 맵 오른쪽 아래 모서리(카메라가 붙는 자리)에 지점을 두면 터치 원판(Z (1128,584) r52, ESC (1000,668) r40, D-pad (150,616)±64
  r44)과 화면 좌표로 겹치는지 계산한다. 그래서 터치에서 동굴·화산·심연 카메라는 `TOUCH_CAMERA_FOOT`(두 타일)만큼 더
  내려간다(`boundCameraToMap(..., true)`). 상자·계단(심연 `chestSpots`)을 옮기거나 다른 필드 모서리에 지점을 두면 다시 잰다.

### 전투 메시지·도움말·메뉴

- 전투 메시지 창(`msgLayout`)은 대화창 기준이다: 키보드 bodyStyle(22)·60글자, 터치 bodyStyle(33)·54글자. 전투 문구는 터치
  54글자에 맞춘다(이 문서의 "54글자"는 그 한도다).
- 승리 결산은 say 한 번(2줄 x 54글자)이고 레벨업·보물 지도·보스 줄만 따로다. 결산에 문구를 더하면 `victory()` 의 최악 길이
  주석을 다시 잰다.
- 전투 줄(`say`)은 타자기(`TYPE_MS`)가 끝난 뒤 넘어가고(일반 줄의 자동 넘김은 "실시간 전투(ATB)" 절), 찍히는 중의 키는 줄을 다
  보여 주기만 한다(늦은 PARRY·PERFECT 입력이 여기 떨어진다). 당겨 본 줄은 `LINE_MIN_MS` 뒤에, 소식 줄(`say(text, true)`: 결산·
  LEVEL UP·보물 지도·보스 예고·CHG 경고·격노·FLEE·첫 안내 등)은 `NEWS_HOLD_MS` 를 더 머문 뒤 넘어간다. 일격의 줄은 닿는
  순간(`onContact`)부터 찍는다. 전투 흐름을 바꾸면 `/tmp/pwcheck/` 의 봇으로 기준 커밋과 라운드당 키 수·시간을 견준다.
- 한 턴의 한 사건은 줄 하나다(HOWL 과 물기, LEVEL UP 과 PERK 안내가 각각 한 줄). SNATCH 되찾기·`AGAIN!`·DEFEND·`FROZEN` 은
  팝업뿐이다. 새 문구는 그 턴의 기존 줄에 붙일 수 있는지 먼저 본다.
- 전투 도움말(`src/ui/BattleHelp.ts`)은 메뉴가 떠 있을 때 `?`(Shift+/, 터치는 힌트 줄 `HELP`)로만 연다(여섯째 메뉴 버튼은 Lv2~4 의 한 줄
  메뉴를 쪼갠다). 전투에 새 요소(게이지·태그·타이밍 입력·라벨)를 더하면 `rows()` 에 한 줄을 넣는다: 이름은 화면에 보이는 그대로
  10글자, 줄 60글자, 수치는 규칙 상수에서. 16행(`ROW_GAP` 2)으로 꽉 찼으니 행을 더하려면 두 행을 합친다(줄 간격은 더 줄이지
  않는다). 예: `TARGET` 자리는 `EVADE` 를 `ATK+ DEF+` 행에 합쳐 냈다(셋 다 `Foe.buff`).
- 전투 메뉴에 버튼을 더하면 `layoutMenu()` 위 폭 주석을 다시 잰다. 전투 규칙을 바꾸면 `scripts/sim-battle.ts` 의 같은
  자리(BattleScene 을 옮긴 곳)도 고친다.

### PARRY·PERFECT

- PARRY 는 `enemyLunge` 하나에 있다: 무작위 멈춤(`PARRY_HOLD_MS`) → 뒤로 빼기(`PARRY_BACK_MS`, 큐, BATTLE SPEED 와 무관한 실제
  ms) → 돌진, 닿을 때 첫 입력(`timedPress`)이 `PARRY_WINDOW_MS` 안인지 본다(피해 `parriedDamage`, 독·빙결 없음). 몸으로 치는 새
  공격은 `enemyLunge` 를 쓰고 숨결·원거리는 안 쓴다. 큐에서 타격까지는 반응 시간(200~330ms)보다, 멈춤 최소값은 연타 간격(약
  120ms)보다 길게 둔다. 힌트 `ANY KEY:PARRY` 는 큐와 함께 뜬다(멈춤과 함께면 보고 누른 입력이 EARLY 였다). 멈춤·뒤로 빼기와
  PERFECT 의 자세 유지는 줄이지 않는다. sim 은 성공 비율 `--parry P`.
- CHG 강타(`bossStrike`)를 PARRY 하면 적이 비틀거려(`staggered`, 보스 포함) 다음 턴을 잃는다. 숨결(`BREATHS`)은 PARRY 가 안 된다.
- PERFECT 는 같은 입력(`timedPress`·`timedInput`)을 FIGHT 에 쓴다: 자세(`strikeIn` 의 `hold`) 뒤 `PERFECT_RUN_MS` 에 닿고 조준
  틀(`strikeCue`)이 `PERFECT_GRACE_MS` 먼저 닫힌다. 성공하면 `perfectDamage` 와 MP(`perfectMp`)를 준다(MP 가 없으면 평소 전투가
  FIGHT 연타였다). 실패는 손해가 없어야 하고(결정) run 은 더 늘리지 않는다. 라벨(`timedNote`)·`+nMP`·`COUNTER!` 는 피해 숫자와
  돌진한 영웅을 비키고 서로 2글자 폭 떨어지게 둔다. 타이밍 입력을 다른 행동에 더하면 `timedPress` 를 null 로 여는 곳과 닿을 때
  undefined 로 닫는 곳을 짝짓는다.

### 원소 반응·몬스터 기술·보스

- 원소 반응(`battleRules.ts` 의 `REACTIONS`·`reactionOf`)은 BattleScene `react(element)` 한 곳에서 난다. 새 반응은 sim 의
  `react`·`reacted` 도 고치고 INFO 줄(이름 + 9 + info)이 54글자 안인지 잰다. 반응은 소모한 상태가 남겼을 피해보다 손해가 아니게
  한다. 냉기는 `chill()` 로만 건다. 반응은 어차피 쓸 기술의 부가 효과일 때만 이득이다(sim).
- 몬스터 기술(`monsters.ts` 의 `move`, 규칙 `MOVE_*`·`moveReady`)은 미리 굴려(`rollIntent`) `>이름` 태그로 예고하고 그 턴에
  `enemyMove` 가 일반 공격을 대신한다. 새 기술은 `move` 한 줄, `enemyMove`·sim 분기, `--foe 종 --level 입장레벨` 전/후. 몸으로
  치면 `enemyBlow` 로(PARRY 가 됨), 막힌 일격에는 부가 효과를 붙이지 않는다. 이름은 6글자. 버프 태그는 예고 태그와 같이 뜨지 않게
  한다. 상태 태그는 `layoutTags` 가 세 줄에 넣고 넘치면 `WEAK:` 를 덮으니, 태그를 더하면 `ENEMY_STATUS_MIN_X` 위 주석의 최악
  조합을 다시 센다. 강타 예고(`BOSS_TELLS`)가 있는 종에는 기술을 주지 않는다(예고는 종마다 하나). 일반 전투는 약 2라운드라 적이
  한두 번만 움직인다(턴을 쓰는 HOWL 은 WOLF 를 쉽게 만들어 같은 턴에 물게 했다).
- 둘째 기술(`move2`)은 어렵게가 아니라 지역마다 받는 법을 다르게 하려는 것이다. 예고는 `battleRules.nextMove` 가 정한다(빈도는
  기술 하나일 때와 같다). EVADE 가 뜬 동안은 예고하지 않는다(태그가 `WEAK:` 를 덮는다). 빗나간 대는 콤보가 끊기고 부가 효과가
  없다. FLEE 는 보통 필드 전투에서만(`MoveState.field`, 하루 한 번인 둥지 연전 등이 끝나 버려서). 새 종에 줄 때: 이름 6글자, 도감
  `CAN:` 17글자(`speciesNotes`), `MoveState` 조건, `enemyMove`·sim 분기, 전/후. 강타 예고 종과 보스·거인·희귀종에는 주지 않는다.
- 보스·거인의 두 번째 패턴도 `move` 다: `chance` 0 에 `at`(HP 비율)이면 그 선마다 한 번 예고되고(`moveDue`) 그 턴의 행동에
  얹힌다(대신하게 했더니 보스전이 쉬워졌다). `blast` 는 돌진이 없어 PARRY 없이 WARD·GUARD·DEFEND 만 통한다. 보스 기술 이름은
  도감 CAN 줄에 넣지 않는다.
- 보스 밸런스 기준(2026-11-18 사용자 승인): 의도 레벨·의도 장비에서 "대응 여부가 승패를 가른다". sim 4000판 이상으로 `--nobrace`
  는 WOLF+GEAR 약 50% 이하(KING SLIME 65% 이하), 기본(CHG 만 막음)은 WOLF+GEAR 70~85%(KING SLIME 85~92%), `--brace --parry 0.4
  --perfect 0.4 --limit 50` + 그 레벨 특성은 95% 이상, `--greedy`·`--skills` 라운드는 늘리지 않는다. 예외: KING SLIME 은 SOLO
  기본 70~80% 가 먼저(첫 보스), TROLL KING·GLACIER GOLEM 의 WOLF 기본은 알고 높게 둔다. 수단은 예고된 공격의
  배율(`BOSS_TELLS.mult`, blast `move.mult`)이 먼저고 HP·ATK 일괄 인상은 보조다.
- blast 상한은 `BOSS_MOVE_MAX_HP_SHARE`, 보스 flurry 는 `flurryCap`, HARD MODE·심연의 스케일된 ATK 에는 `scaleEnemy` 의
  `heavy` 를 곱한다. 보스 배율을 바꾸면 `--abyss 10,15,20 --level 30 --hipotions 3` 과 `--boss X --ng 1 --level 30 --forged
  --hipotions 3` 도 잰다. 보스 아닌 종의 강타 예고는 `chance` 를 낮추고 `mult` 는 입장 레벨에서 막지 않은 강타가 최대 HP
  15~25% 가 되게 한다.
- DEFEND 는 예고된 큰 한 방(`guardHit` 의 `heavy`)을 x0.5 로 받고 COUNTER(턴 없는 `playerAttack`)로 되받으며 콤보를 끊지 않는다
  (끊으면 잘 막을수록 전투가 길어졌다). 새 예고 공격은 PARRY 할 일격(`enemyBlow`)인지 DEFEND 할 큰 한 방(`heavy`)인지 하나로
  정한다. COUNTER 가 쓰러뜨릴 수 있어 `runBattle` 은 적 턴 뒤에도 승리를 본다.

### 정예·LIMIT·검의 성질·특성·업적·첫 안내

- 정예(`src/elite.ts`)는 `BattleScene.init` 이 굴리고 `scaleEnemy` 의 `elite` 옵션이 곱한다(sim 도 같은 옵션). 종 이름은 바꾸지
  않는다(도감·퀘스트·드롭표가 이름으로 종을 찾는다). 태그 6글자, `ELITE: <note>!` 의 note 13글자. 새 정예는 `ELITES` 한
  줄이고 `sim:battle --foe <키> --elite <종류> --level <입장 레벨> --gear ...` 로 본다(일반 전투의 약 3배 HP 를 잃는 수준).
- LIMIT(`src/limit.ts`)은 영웅 창의 게이지 자체가 버튼이다(L, 터치 `LIMIT_TAP`. 메뉴 폭 그대로). HP/MP 막대는 제 글자 바로
  아래(`statBar`)에 둔다(라벨이 막대 뒤일 때 다음 줄의 막대로 읽혔다). 충전은 `updateEnemyHp()`·`updatePlayerStats()` 끝의
  `syncLimit()` 이 HP 감소를 세므로 HP 를 바꾸는 새 코드는 그 두 함수로 갱신만 한다. 수치를 바꾸면 `--limit 0` 의 `L+nn` 과
  `--limit 100` 의 라운드 차를 본다. 새 전투 요소는 보스 다섯의 의도 레벨에서 옵션 없는 실행과 `--parry 0.4 --perfect 0.4
  --limit 50 --perks <그 레벨 특성>` 을 견준다(0.8 은 숙련 가정).
- 검의 성질(`WEAPON_NATURE`)은 검마다 하나고 FIGHT 와 무기 기술에만 듣는다. 값은 단 사이 ATK 차만큼: "제 상황에서는 윗단을
  이기고 평소에는 조금 진다". INFO 줄(`equipInfo`)은 55글자 안, sim 은 `Hero.edge`. 전투 화면에는 표시를 더하지 않고 일한
  순간만 기존 줄에 붙인다. 새 무기는 아이콘·필드 겹침·HD 격자 세 벌이 든다.
- 특성(`src/perks.ts`)은 마을 ELDER 가 먼저 묻고(`offerPerk`) 되돌리기가 없어 한 번 더 확인한다(ESC 는 마지막 선택지를 고른다).
  터치 질문 한 줄(42글자) 때문에 이름 5글자·효과 12글자다. 새 특성은 `PERK_TIERS`·`PERKS`, 읽는 곳 한 줄(`GameState.perk(키)`),
  sim `--perks` 를 같이 고친다.
- 업적 집계는 `GameState.feats`(`src/feats.ts`) 한 객체에 모으고(저장된 값으로 셀 수 있으면 훅 없이) 새 집계는
  `Feats`·`noFeats`·`loadFeats` 에 더한다. `LOOK_MILESTONES` 의 마지막은 38 고정이다(업적을 늘려도 열린 외형이 잠기지 않게).
  업적 이름 15글자·설명 34글자(`TEXT_W`, 넘으면 패널이 터치 메뉴 열에 닿는다), 쪽은 14개씩.
- 전투 첫 안내(`BattleScene.tip`)는 `GameState.seenTips` 에 id 를 적어 세이브당 한 번, 한 줄 54글자다. 때는 그 요소를 처음 쓸 수
  있는 메뉴·타격 직전이다(PARRY 를 적 턴 앞에 두었더니 타격 없는 턴에 소모됐다). PERFECT 는 PARRY 안내 뒤 다른 안내가 없는 전투에
  띄운다(첫 전투는 이미 안내로 여러 번 멈춘다). 숨결 보스에게는 PARRY 를 권하지 않는다.

### 심연 유물·훈련장

- 심연 유물(`src/relics.ts`)은 다이브 동안만 메모리에 있다(저장 안 함). 제안은 대화창 질문 하나(42글자)라 이름 5글자·효과
  11글자다. 전투는 BattleScene 의 네 곳(`openRelicBout`·`relicAtk`·`relicDef`·`relicWinHeal`)만 읽고 `this.abyss` 가 없으면
  중립이다. 새 유물은 `RELICS` 한 줄과 읽는 곳, HUD 줄(`RELIC_TAG_*`) 폭 주석. sim 에는 유물이 없다. 저주받은 상자(`CURSED_*`)의
  승패는 `GameState.battles` 증가와 `caught.length` 로 본다(포획은 battles 를 올리지 않는다).
- TRAINING YARD(`src/practice.ts`, `Battle { practice }`)는 HP/MP 를 채우고 보상·집계·도감 없이 다음 적을 넣으며,
  `endPracticeRun` 이 들어갈 때의 HP/MP·가방을 돌려놓는다. 새 보상·집계를 `victory()` 에 더하면 `practice` 가 그 앞에서 빠지는지
  본다.

### SKILL·ITEM 목록

- SKILL 목록은 3열 x 4행이다(`SKILLS_PER_ROW` 위 주석). 열린 동안 커서 기술의 INFO(`MoveBase.info`, 54글자)와 키 안내는 메시지
  창 안(`SKILL_INFO_Y`·`SKILL_HINT_Y`)에, ITEM 목록도 같은 자리에 `ITEM_INFO` 를 둔다. 무기 기술 MP 는 최대 MP 의
  비율(`mpShare`)이다(고정 MP 면 피해만 ATK 를 따라 커졌다).
- 새 스킬·기술은 `battleRules.ts` 의 이름 목록·`SKILLS`, `skillFx.ts`·`techFx.ts` 의 `*_HITS`·`PLAYS`·`*_SHEET_KEYS`(기술은
  `TECH_MELEE` 도), `skillSfx.ts` 의 `VOICES` 를 같이 맞춘다(빠지면 tsc, 대수가 어긋나면 dev 빌드의 console.error).
- 수치는 `bun run sim:battle --skill-table`: 제 레벨에서 MP 당 이득이 FIGHT 대비 1.2~1.7, Lv30 은 한 번 시전이 FIGHT 의 1.15배
  이상(`xFIGHT`)·GAIN 0.5~1.8. `--skills` 를 `--greedy` 와 견줘 보스전 라운드도 본다. 마법 위력은 스토리 뒤에만
  자란다(`grownPower`, 이유는 `MAGIC_BLOOM_LEVEL` 위 주석). 위력이 `MAGIC_PEAK` 를 넘으면 그 값도 올리고, 위력이나 이 상수를
  바꾸면 `--abyss 15,20`·`--ng 1` 의 Lv30 표도 잰다.

## 실시간 전투(ATB) (`src/atb.ts`, `src/ui/AtbGauges.ts`)

전투는 턴제가 아니라 시간 게이지(ATB)로 돈다(사용자 결정, 2026-11-26). 영웅·동료·적(무리면 적마다)이 저마다 게이지를 갖고 가득
차면 행동한다. 시계는 Phaser 없는 `atb.ts`, 스케줄러는 BattleScene `runBattle` 이다.
동시에 차면 영웅 → 동료 → `foe` → `foe1` → `foe2` 순으로 대기열(`atbQueue`)에 서서 무대가 빌 때마다 하나씩 나간다. 시계는
행동 중에도 돈다.
행동마다 패배를 승리보다 먼저 본다.

- 시계: 차는 시간·시작값은 `atb.ts` 상수(`HERO_FILL_MS`·`FOE_FILL_MS`·`HERO_START` 등)이고 첫 교환이 턴제 순서로 오게 맞췄다.
  보스·거인은 `BOSS_FILL_MULT`, 무리는 "무리 전투" 절. 한 프레임에 `MAX_STEP_MS` 까지만 나아간다(탭 복귀 때 한꺼번에 차지
  않게). 교환비는 (`HERO_FILL_MS` + 고르는 시간) : `FOE_FILL_MS` 다. 선입력 뒤 고르는 시간을 평균 0.3초로 잡아
  `HERO_FILL_MS` 를 `FOE_FILL_MS` 보다 250ms 짧게 둔다(x0.8 시계, 2026-11-28).
- 채움 편차: 적·동료 게이지는 행동이 시작될 때(`spendAtb`) 다음 채움 시간을 평균 x (1 ± 0.5)로 다시 뽑는다(`FOE_JITTER`·
  `COMPANION_JITTER`, 평균·첫 채움은 그대로). 작은 편차는 무대가 흡수해 영웅↔적 교대가 매 라운드 고정됐다. 영웅 막대는 예약의 기준이라
  흔들지 않는다(`HERO_JITTER` 0). 예고된 행동(CHG, `>MOVE`)의 채움은 편차 없이 평균이다(`announceAtb`: 예고 뒤 영웅이 한 번은
  움직이고 평균도 그대로). 새 예고를 만들면 그 자리에서 부른다. sim 은 무대가 없어 순서가 저절로 흘러 기본 편차를 따로 0.15 로
  둔다(`SIM_JITTER`: 적이 영웅 사이에 두 번 움직이는 비율이 게임의 0.5 와 가장 가깝다).
- Active 방식(사용자 결정): 메뉴·ITEM/SKILL 목록을 보는 동안에도 적·동료 게이지가 차고 행동한다. 시계는 인트로와 기습의
  일격(`holdClock`), 전투 도움말, 전투가 끝난 뒤에만 멈춘다(행동 연출·줄·첫 안내 말풍선 동안에는 돈다). BATTLE SPEED 는 연출만
  빠르게 하고 게이지는 그대로다(게이지까지 빨라지면 교환비가 적 쪽으로 기운다).
- 무대 겹치기(사용자 요청, 2026-11-28: 치고 걸어 돌아오기까지 기다리는 교대가 턴처럼 읽혔다): 행동은 마지막 타격의
  정지(`LINE_BEAT_MS`)에서 무대를 넘기고 `ACTION_REST_MS` 뒤 다음 행동이 시작된다. 걸어 돌아가기·밀림·시트 끝자락 같은 남는
  연출은 `tail`/`tailUntil` 로 스프라이트별로 등록해 다음 행동 밑에서 재생하고, 꼬리는 초점·HP 를 건드리지 않는다. 새 행동은
  상대를 지금 x 가 아니라 제자리(`HERO_X`·`COMPANION_X`·`FOE_XS`)로 겨누고, 자기 스프라이트를 움직이기 전에 제 꼬리를
  `TAIL_HURRY_MS` 안에 끝낸다(`clearTail`). 행동 하나의 무대 점유는 FIGHT 0.75초, 적 일격 0.75~0.83초다(예전 약 1.2초).
  타이밍 입력은 LATE 창을 먼저 본다(늦은 PERFECT 입력이 다음 PARRY 의 첫 입력으로 먹히지 않게).
- 대기 동작(`src/battleIdle.ts`, BattleScene `poseIdle`, 2026-11-28: 주고받은 뒤 무대가 0.8~1.9초 비어 턴처럼 읽혔다): 숨쉬기
  말고 tween 이 없는 전투원에게만 게이지 몫으로 자세를 입힌다. 적은 78% 부터 앞으로만 기울고 다가서며(뒤로 빼기는 PARRY 큐라 쓰지
  않음), 영웅은 READY·예약 동안 x·칼 각도로 자세를 잡고, 동료는 숙이며, 행동 뒤에는 숨을 고른다. 행동 tween 이 그 자세에서
  이어받고, 행동하는 적(`staged`)은 자세를 붙들어 큐 앞에 뒤로 돌아오지 않는다. 오래 머무는 자세는 x·칼 각도만 쓴다(기울기·
  배율은 2px 칸이 섞인다). 동작 줄이기면 끈다. 무대 연출을 바꾸면 `/tmp/pwcheck/atb-idle/` 같은 측정으로 움직임 비율을 다시 본다.
- 선입력(사용자 요청, 2026-11-28: READY 를 기다렸다 고르는 박자가 턴처럼 읽혔다): 메뉴는 게이지가 차는 동안에도 밝고(못 쓰는
  것만 `DIM_TEXT`, 얼었을 때만 전부 흐림), 차는 동안 고른 것은 예약(`reserve`, `choose`)되어 READY 에 `openReady` 가 다시
  검사한 뒤 실행한다(못 하면 `refuse`). 예약은 금색 버튼·힌트 줄(`... QUEUED  ESC:CANCEL`)·HERO 막대(`setReserved`)로
  보이고, ESC(터치는 그 줄 탭)로 취소, 목록을 열거나 얼면 지운다. 행동 하나가 나가면 비운다(자동 연타 없음). 훈련장 C/EXIT·
  ARENA QUIT 은 게이지를 안 써서 READY 를 기다리지 않는다. 키를 받는지는 `takesPress`(PARRY·PERFECT 의 `timedInput` 이 먼저)다.
- 줄 넘김: 일반 줄(`say` 의 둘째 인자 없음)은 `LINE_AUTO_MS`(BATTLE SPEED 로 나누되 `LINE_AUTO_MIN_MS` 이상) 뒤 저절로
  넘어간다: 줄마다 키를 기다리면 시계가 서서 흐름이 끊긴다. 소식 줄(`say(text, true)`, 위 "전투 줄(`say`)" 항목)과 결판 뒤의
  줄은 키를 기다린다: `endAtb` 가 `decided` 를 켜고 게이지 창을 숨기고 메뉴와 목록을 닫으며, 그 뒤 줄은 소식 줄로 다룬다.
- 턴 단위였던 지속은 그 주체의 행동 횟수로 센다(이 문서의 "N턴"·"적 턴" 도 그 주체의 행동 한 번). 영웅의 독은 영웅의 READY
  마다, WARD·적에게 건 BRN·PSN·CHG·ARMOR 는 적의 행동마다(SWIFT 의 `AGAIN!` 은 한 번). 무리면 WARD 는 어느 적의 행동이든 하나씩
  준다(결정: 막는 공격 수가 1마리와 같다). 지속 피해·CHG·ARMOR 는 걸린 적(`Foe`)의 행동으로만 준다.
- DEFEND 는 다음 행동 시작(`heroAct`)이나 얼어서 READY 를 잃을 때(`loseTurn`)까지 이어지고, 그동안 영웅 창 태그 맨 끝에 `DEF`
  가 뜬다(태그는 최대 넷이 두 줄 x 336..476, y 는 평소 102..146, 연승·축복 줄이 있으면 90..134). 다음 READY 에서 끊으면 늦게 오는 보스 강타를 못 막고, 적의 다음
  행동까지로 하면 빠른 플레이어가 DEFEND 뒤 FIGHT 까지 넣어 둘 다 얻는다. COUNTER 는 게이지를 쓰지 않는다.
- 빙결은 영웅의 다음 READY 하나를 잃는다(`loseTurn`, 메뉴가 열린 채 얼면 바로). 녹은 뒤 다음 READY 까지 PARRY 불가
  (`thawing`): 다음 행동까지로 하면 느린 플레이어만 더 벌받는다. 적의 `stuck`·`staggered` 는 적의 다음 행동 하나를 건너뛴다.
- 전투 막대(HP·MP·LIMIT·ATB·적의 판)는 `src/ui/barArt.ts` 의 `Bar` 하나로 그린다(홈, 3단 명암, 잃은 몫의 잔상). 홈·채움과 HP·MP 의 색은 `hudFx.ts` 의 것이라 상태창과 같다. HP 가
  낮을 때의 빨강은 맵에만 있다: 전투의 빨강은 적 HP 다. 다른 대상의 값으로 바뀔 때는 `set(값, 최대,
  true)` 로 잔상 없이 바꾼다. 영웅 창의 줄은 `HERO_ROWS` 와 연승·축복 줄이 있을 때의 `HERO_ROWS_FOOT` 두 벌이고 LIMIT 탭·태그·식사가 그 행을 따라간다.
- 전투의 고른 칸은 `src/ui/pickMark.ts` 다: 커서와 예약은 금색, 거절은 빨강 테두리이고 판의 색은 패널의 고른 줄(`PICK_FILL`)과 같다.
- 게이지 창(`AtbGauges.ts`): x 512..768, 바닥 y 200 에서 위로 줄마다(`HERO`·`ALLY`·`FOE`, 세 줄이면 y 124 부터), 막대는
  `0xe2e8f0`(초록·파랑·빨강·분홍은 이미 HP·MP·적 HP·LIMIT), 창 제목 없음. 무리면 `FOE` 줄은 목표 적이다. 창(바탕
  `#0b0b2b`)인 이유: 낮·밤 하늘 위에서는 대비를 잴 수 없다.
- **두 스탯 창 사이 틈(x 496..784·y 122..202)에는 새 글자·버튼·팝업을 놓지 않고, 전투 배경의 그림 중심(해·달·분화구)도 그
  뒤에 두지 않는다**(실제 사례(QA): 해·달·분화구가 창에 가려졌다).
- READY: 가득 차서 기다리는 줄의 막대 자리에 금색 `#fde047` `READY` 가 깜빡인다(어두운 끝 `BLINK_ALPHA` 도 4.5:1 이상, 동작
  줄이기면 멈춤. 막대 옆에는 자리가 없다). 영웅은 메뉴가 열린 동안, 동료·적은 대기열에서 기다리는 동안만이다.
- 첫 안내: 처음 READY 에 `TIP: pick any time. Each acts as its bar fills.`(seenTips id `atb`, 세이브당 한 번, 훈련장 제외, 독 틱
  다음·다른 첫 안내보다 먼저), 바로 다음이 `target`("무리 전투" 절). 도움말은 `READY`·`PSN BRN`·`DEFEND` 행이다.
- sim(`scripts/sim-battle.ts`)도 ATB 로 돈다(`--think MS`: 고르는 시간, 기본 300±300, `--turns`: ATB 전 턴제). x0.8 시계에서
  GLACIER GOLEM·FLAME DRAKE 는 턴제보다 쉽다(기본 SOLO 77/53 대 63/45, 턴제는 SPD 를 쓰지 않는다). 그래서 턴제에서 잰 `BOSSES`
  주석의 예전 수치는 참고만 하고, 기준 판정은 ATB 기본 실행으로 한다. sim 은 무대 시간을 세지 않아 비율만 본다(채움과 고르는 시간을 같은 배율로 줄이면 결과가 같다). 고르는 시간이 0.3초에서 0.6초로
  늘면 WOLF+GEAR `--nobrace` 가 12~20점, 기본이 4~21점 떨어져 `BOSS_FILL_MULT` 는 1 이고, 플레이테스트 평균(예약 포함)이
  0.3초에서 벗어나면 그만큼 `HERO_FILL_MS` 를 반대로 옮기는 것이 첫 후보다. 채움을 더 줄여도 무대(행동 하나 약 0.83초)가 주기를
  정해 WOLF 전투는 빨라지지 않는다(x0.7 도 한 바퀴 2.6초, `atb.ts` 주석). 재현: `bun run sim:battle` 과 `--turns`.

## 무리 전투 (`src/pack.ts`, `src/ui/FoePlates.ts`)

필드의 일반 조우는 적 2~3마리와 한 번에 싸운다(사용자 요청, 2026-11-26). 크기와 종은 Phaser 없는 `pack.ts`(`rollPack`·
`fieldFoe`)가 굴리고 필드 씬이 리더를 뺀 종 키를 Battle data 의 `pack` 으로 넘긴다. 판과 목표 표식은 `FoePlates.ts`(표시만)가
그린다.

- 범위: 동굴·숲·설원·화산의 일반 조우(풀밭 굴림, 로머 접촉). 리더가 보스·거인·희귀종·정예·keeper 이거나 ARENA·훈련장·심연·마을
  들판이면 1마리다(`rollPack` 이 빈 배열, BattleScene `init` 도 `pack` 을 버림). 압도는 닿은 한 마리로만 판정하고 필드에서
  빠지는 것도 그 하나다("압도" 절).
- 크기는 `PACK_SIZE_WEIGHTS`(2마리가 보통, 3마리가 고비), 나머지 종은 지역 표 `FIELD_FOES` 에서 굴린다(희귀 변종·정예 없음).
  풀밭 굴림도 같은 표를 읽으니 지역의 일반 종을 바꾸면 이 표 하나를 고친다. 각 적은 리더와 같은 `scaleEnemy` 옵션으로 커진다.
- ATB: 적 칸은 슬롯 순 `foe`(리더)·`foe1`·`foe2` 다. 무리면 채움 시간에 `PACK_FILL_MULT` 를 곱하고(압박이 마릿수보다 천천히
  늘게), 칸 i 는 `FOE_START - i x PACK_STAGGER` 에서 출발한다(첫 공격들이 겹치지 않게). `createAtb` 는 음수 stagger 를 0
  으로 자른다(1 이상에서 출발한 칸은 영영 차지 않는다). 빠진 적은 `dropFoe` → `dropAtb` 로 대기열과 판에서 뺀다.
- 노브 기준(WOLF+GEAR, sim 기본 고르는 시간 300±300, 네 지역의 입장·보스 레벨): 적 한 마리당 받은 피해가 1마리 전투의 1.3배
  이하 또는 마리당 +1%p 이하. 2마리를 1.75배 이상 늦추면 무리가 1마리보다 쉽다. sim 은 연속 전투의 누적 부담을 못 본다. 재현(노브는
  `--pack-*`): `bun run sim:battle --region forest --level 8 --gear sword,ironShield --pack 1,2,3,4,5,mix --n 8000`
- 배치는 `FOE_XS`(리더가 영웅 쪽)이고, `popNumber` 는 피해 숫자를 외곽선까지 화면 안으로 민다.
- 판(무리일 때만): 적 머리 위 작은 창에 HP·ATB 막대, 목표의 판 위에 오르내리는 금색 ▼. 발밑은 시계가 도는 동안 열리는
  ITEM/SKILL 목록에 걸쳐서 머리 위다. **판·CHG 칩·표식 묶음은 y 208 아래(`STACK_TOP_MIN`), 판 왼끝은 x 680 이상
  (`PLATE_LEFT_MIN`, `PARRY!` 가 x 676 까지. 기습의 `OFF GUARD!` 동안은 판을 숨긴다)이다**: 넘치면 `foePlateLayout` 이 옮긴다.
  깊이 0 이라 상태 팝·피해 숫자 아래다. 피해 숫자·상태 팝은 말풍선(맨 위 띠 y 208 에 고정)과 판 아래에서 뜨고(`popupTop`·
  `keepUnder`), 떠 있는 숫자와 겹치면 그 아래로 간다(`underNumbers`, 바닥 `POPUP_FOOT_MAX`).
- CHG 칩: 무리의 적이 기를 모으면(`bossTell`) 그 적의 판 위에 주황 `CHG` 칩을 띄우고 강타 뒤 끈다(`chargeTag` →
  `FoePlates.tag`). 칩 자리는 늘 비워 둬서 판이 움직이지 않는다. 목표 아닌 적의 강타도 미리 보이게 하려는 것이고, 같은
  까닭으로 `charge` 첫 안내도 어느 적이 기를 모아도 뜬다.
- 목표(`target`): 처음은 리더. `T`·`SHIFT+T` 나 적 클릭·탭으로 바꾸고, 메뉴·목록이 열려 있을 때 되며 게이지를 쓰지 않는다(열린
  목록은 다시 그림). `T` 는 메뉴·주문·목록 키와 겹치지 않는다. 목표가 빠지면 `FOE_XS` 로 가장 가까운 서 있는 적이다
  (`settleFoes`). 영웅과 동료의 공격·주문·스킬·STEAL·BOMB·LIMIT BREAK 는 목표 하나에 맞는다.
  예외는 `ALL` 이 붙은 기술(`battleRules.ts` 의 `aoe`: NOVA·MISSILES·SPEAR SWEEP·SPIN SLASH·QUAKE·FROST NOVA·STAR FALL)로, 나머지 적은 제 굴림의 `AOE_SPLASH` 만큼 받는다
  (QUAKE 는 나는 적을 뺀다). 값을 바꾸면 `bun run sim:battle --aoe-table` 로 잰다.
  적 창·`FOE` 줄·`>MOVE` 예고는 목표 적의 것만 보인다(목표 아닌 적의 CHG 는 칩).
- 탭 상자는 텍스처 프레임이 아니라 몸통 상자(`foeAt`)를 좌우·위로 `FOE_TAP_PAD` 넓힌 것이고 발 아래로는 늘리지 않는다. 목록이
  열려 있으면 목록의 탭이 먼저다(실제 사례(QA): 프레임 상자가 목록 첫 줄을 덮었다).
- 서 있는 적이 둘 이상인 첫 READY 에 `atb` 다음으로 `TIP: T or a click picks the foe you hit.` 를 띄운다(seenTips id
  `target`, 세이브당 한 번, 훈련장 제외). 전투 도움말의 `TARGET` 행은 1마리 전투에도 있다.
- 결산(`payout.ts` `settleWin` 의 `pack`): 골드·EXP·드롭·소재·처치 수·`noteWin` 은 쓰러뜨린 적마다, 연승·승리 회복·FISH STEW
  는 전투당 한 번이다. 연승·요리·축복 등의 % 는 무리 합계에 한 번 곱한다(리더 골드에만 걸면 무리가 손해). 같은 드롭은
  `2 POTION` 처럼 묶는다. 압도 경로(`share < 1`)는 rand 순서까지 예전 그대로다. 테스트: `tests/unit/payout/payout.test.ts`.
  LIMIT 의 가한 몫 분모는 무리 최대 HP 합(`packHp`)이다(`limit.ts` 의 "평범한 전투 한 번 = 22" 를 지킴).
- RUN 은 무리 전체에서 도망치고 쓰러뜨린 적의 몫도 없다. 적의 FLEE 는 그 적만 뺀다. 모두 빠졌는데 쓰러뜨린 적이 있으면 그
  몫으로 승리다: `endAtb` 가 목록을 닫고 `othersTurn` 은 메뉴를 다시 열지 않으며(결산이 목록 뒤에 숨지 않게), 적 창은
  마지막에 쓰러진 적(`lastDown`)을 보여 준다. SNATCH 한 골드는 그 적이 쓰러질 때 돌려준다(`snatchBack`: 뒤에 RUN 해도 남게).
  CANDY 는 서 있는 적이 하나일 때만 쓰인다. STEAL 은 목표에게 하고 `stolen`·WEAK 표시(`weakKnown`)는 적마다다.
- 대사: 첫 줄 `X and N more block your way!`, 도중의 `X falls!` 는 일반 줄이다. 결산 드롭이 한 줄(54글자)을 넘으면
  `packRows` 가 다음 쪽에 잇는다. 쓰러뜨린 적이 하나면 `X falls!` 가 두 번인데 둔다(결정).
- 구현 구조: BattleScene 의 `class Foe` 가 적 하나의 상태를, `this.foe` 가 지금 초점인 적을 든다. 행동 사이 초점은
  목표(`retarget`)이고 적 칸의 행동은 `asFoe`·`withFoe` 로 초점을 옮겼다 되돌린다. **적 단위 상태는 `Foe` 에 넣는다**: 씬
  필드에 두면 무리의 다른 적과 섞인다.

## 기습 (FIRST STRIKE, `sceneCommon` 의 `firstStrike`)

로머와 어떻게 만났는지가 첫 일격을 정한다. 판정은 `firstStrike(walk, roamer)` 한 곳이고, 다섯 필드 씬의 로머 overlap 이
Battle data 의 `opening: "hero" | "foe"` 로 넘긴다.

- `"hero"`(AMBUSH!): 영웅이 로머를 보고 있고 로머가 걷는(서 있으면 마지막으로 걸은) 방향이 영웅에게서 멀어지는 쪽(둘 다
  cos 0.5 이상). 영웅의 평소 FIGHT 한 번으로 시작한다. 달아나던 러너(`!` 뒤)에 닿으면 늘 AMBUSH 다.
- `"foe"`(OFF GUARD!): 영웅이 로머에게 등을 보인 채 닿음(cos −0.5 이하). 적의 평범한 일격 한 번(`enemyBlow`, PARRY 가능)으로
  시작한다.
- 그 밖(정면, 옆, 한 걸음도 안 걸은 로머)은 평소대로다. 보스·거인 로머, 풀밭 조우, 봉인 강적, 둥지, 아레나·심연·훈련장은
  기습이 없다. 무리에서 일격은 리더의 것이다.
- 로머에는 그려진 방향이 없어 "등"은 걷는 방향의 반대쪽이다(방향 그림을 넣으면 그 방향으로 바꾼다). 서 있는 로머도 세는 것은
  영웅이 대개 서 있는 로머에 닿아서다.
- 일격은 BattleScene `runBattle` 인트로 앞의 `openingBlow()` 가 시계가 돌기 전에 끝낸다. 말은 `flashStatus` 로 두 전투원 사이
  `OPENING_WORD_Y` 에 뜬다(맞은 쪽 머리 위에서는 피해 숫자가 얹혀 `AMBU7H!` 로 읽혔다).
- 효과: AMBUSH 는 라운드 약 1 을 줄이고 OFF GUARD 는 최대 HP 의 6~7% 를 더 잃게 한다(승률은 그대로). `sim-battle.ts` 에는
  기습이 없어 FIGHT·적 일격 규칙을 바꾸면 일회용 래퍼로 다시 잰다.

## 로머의 기질 (`src/temper.ts`, `sceneCommon` 의 `wanderRoamers`)

동굴·숲·설원·화산의 로머는 종마다 영웅을 대하는 법이 다르다. 수치 표는 `temper.ts` 의 `TEMPERS`, 상태 기계는
`wanderRoamers(roamers, delta, hunt?)` 한 곳이다(`Roamer.stalk`: roam → alert → chase/flee → home → roam).

- 알아챔(`sees`): 영웅이 `notice` 안이고 로머의 등 뒤 원뿔(AMBUSH 와 같은 `FIRST_STRIKE_COS`)이 아닐 때. 그래서 들키지 않고
  다가갈 쪽이 곧 AMBUSH 쪽이다. 알아채면 `windup` 동안 `!` 아래 서 있다가 `grit` 동안 `speed` 로 온다(달아나는 종은 반대로).
  끝나면 제 상자로 걸어 돌아가고(`home`, 그 등은 AMBUSH 자리) `TEMPER_CALM_MS` 동안 못 본다.
- 속도는 `WALK_SPEED` 에 맞춘다: 걸어 달아나는 영웅보다 빠른 것은 짧게만 달리는 SPIDER·YETI(`locked`: 직선만)뿐이라 걸어서
  벗어나는 길이 늘 있다. `WALK_SPEED` 나 러너 속도를 바꾸면 이 표를 다시 본다. 화산 구역은 용암 사이 통로라 화산 두 종만
  알아채는 거리가 짧다.
- 구역 밖으로는 `TEMPER_LEASH` 까지다. 나는 종(`flying`)만 벽을 넘고 나머지는 `isWalkableCell` 인 칸으로만 간다(돌아가는 길이
  3초를 넘으면 넘는다).
- 씬은 영웅이 자유롭게 걷는 분기에서만 `hunt`(`{ hero, level, haven }`)를 넘긴다(패널·대화·페이드·워프 동안에는 넘기지 않아
  쫓던 로머가 `home` 이 된다). 새 필드 씬은 `walk.step` 다음 줄에서
  `wanderRoamers(this.roamers, delta, hunted ? { hero: this.player, level, haven: 입구 } : undefined)` 를 부른다. `haven` 둘레
  `TEMPER_HAVEN` 은 못 본다(입구마다 곁에 구역이 있다).
- 압도되는 종(`overruns(kind)`)과 보스·거인은 기질이 없다(`temperOf` 가 null): "압도" 절의 벌이 계산은 쓸기를 가정한다.
- 달아나는 FROST MOTH 는 따라잡으면 러너처럼 AMBUSH 이고, 끈 끝이나 벽에서 막히면 돌아서서 마주 본다.
- 마을 들판과 심연은 `hunt` 를 넘기지 않는다. 심연은 결정(2026-11)이다: 좁은 통로라 구역을 비켜 갈 수 없고, HP·MP 가 전투
  사이에 돌아오지 않으며, 기습도 없다. 다시 넣으려면 층 생성(`abyss.ts`)이 구역 둘레에 돌아갈 길을 보장해야 한다. 심연은
  로머를 `{ ...addRoamer(), id }` 로 복사하므로 `stalk` 상태는 클로저가 붙잡는다(Roamer 에 펼치면 복사본과 어긋난다).
- `!`(`retroStyle(6)`, 깊이 11)는 쫓는 종이 빨강, 달아나는 종이 노랑이다. 소리 `roamer:alert` 는 쫓는 종만, 0.4초에 한
  번까지 나고 음량은 확인음 `buy` 와 같다(자주 날 경고라 `pickup`·`attack` 아래).
- 수치를 바꾸면 세 봇(`!` 를 피해 걷기, 가까운 로머로 곧장 걷기, 등 뒤에서 걸어 들어가기)으로 다시 본다. 봇은 일회용이라
  남아 있지 않다. 지금은 피하는 봇의 접촉이 대체로 풀밭 굴림 수준이고 등 뒤로 들어가면 AMBUSH 다.
- 화산 FIRE IMP 는 북동 주머니, 입구 아래 통로 끝은 MAGMA SLIME 이다(2026-11: DRAKE 굴로 가는 좁은 통로에서 피할 수 없었다).
  북동 구석은 여전히 IMP 와 자주 닿지만 곁가지라 둔다(결정). 봉인 둘째 발판(동쪽 벽, 수수께끼가 자리를 묶음)이 IMP 상자
  곁이라 IMP 의 `notice` 는 2타일이다(2.5 에서 피해 걷는 봇이 반은 잡혔다). 남쪽 주머니 길은 SALAMANDER 2.5타일이 맡는다.
- 새 종을 넣으면 `TEMPERS` 한 줄(없으면 기질 없음)을 같이 넣는다. 지역마다 하나는 일부러 비워 둔다(SLIME 류). 희귀 변종은
  원종과 같은 줄을 쓴다.

## 오늘의 이변 (`src/omen.ts`)

날마다(econDay 해시) 열린 필드 한 곳에 이변 하나가 걸린다(`omenOn(day, quest)`, 저장 없음). 필드에 들어설 때 붙잡아(`enterField`,
자정이 지나도 나갈 때까지 그대로) 마을에서 푼다(`leaveFields`). 해금 팁 `omens`(GLACIER GOLEM 처치) 전에는 `omenOn` 이 null 이다.

- 넷, 수치는 `OMEN_*`: GOLD RUSH(전투 골드 +30%), WILD HUNT(일반 전투 정예 확률 3배), CALM DAY(무작위 조우 절반·입장 때 러너 30%·
  별 조각 기척 x1.5, 로머는 그대로), HOLY DAY(제단 요금 절반, "필드 제단" 절). 러너 확률은 과제의 50% 와 큰 쪽(`Math.max`)이다.
- 훅은 `fadeAreaTitle`(`enterField`·토스트), 마을 `FieldToasts`(`leaveFields`·그날 한 번 토스트), `settleWin` 의 `omenGold()`,
  `meetFoe` 맨 앞의 `omenEliteExtra()`(`rollElite` 규칙 그대로)뿐이다. BattleScene·필드 씬·TownScene 에는 없다.
- 재대결·아레나·심연·훈련장은 무관. 압도는 GOLD RUSH 를 몫과 함께 받고, WILD HUNT 굴림은 압도 판정보다 먼저다. 둥지·봉인 강적은
  WILD HUNT 와 무관하고 전투 골드에만 GOLD RUSH 가 붙는다(purse·봉인 골드는 그대로).
- 벌이: GOLD RUSH 는 일지를 따르면 길게 +15% 쯤, WILD HUNT 는 사냥 골드·EXP +12% → +36%. 수치를 바꾸면 고친다.
- 알리는 곳: 일지 왼쪽 둘째 줄 `GOLD: VOLCANO`(y 36..52), 지역 제목 아래 줄 맨 앞, 두 토스트. 한도는 이름 9·태그 4·토스트 52글자.
- 마을 이벤트 토스트(TownScene `announcedDay`)는 첫 승리 뒤부터다(새 게임에서 설명보다 먼저 떴다).
- 새 이변은 `OmenKind`·`OMENS` 와 읽는 곳 한 줄(`omenHere()` 또는 getter). 종류 수가 바뀌면 날짜별 배정이 통째로 바뀐다.

## 필드 제단 (`src/shrine.ts`, `src/ui/Shrine.ts`)

제단(네 필드에 하나씩)에 Z 로 골드를 바치면 두 축복 중 하나를 `BLESSING_BATTLES` 전투 동안 받는다. 수치는 `shrine.ts` 의
`BLESSINGS`·`SHRINES`(Phaser 없음), 자리는 `levels.ts` 의 `*_SHRINE_POS`. 요리처럼 전투 시작 때 센다(`takeBlessingCharge`, 연습
제외). 한 번에 하나, 요리와 겹친다. 제단마다 하루 한 번(`GameState.shrineDays`).

- 새 필드 씬: 대화창 뒤에 `new Shrine(this, region, pos, this.player, this.dialogue, { ownKey: true, blocked: () => this.quitting ||
  this.fieldKeys.leaving() || this.uiBlocking(), prayed: () => this.holdFights() })`. 씬이 Z 를 직접 받으면(설원) `ownKey` 없이 그 Z
  처리에서 `tryDig()` 다음에 `tryPray()`. 미니맵 표식, `treasure.ts` 의 `keep`, `addCritters` 의 `avoid` 도 넣는다.
- Z 로 여는 필드 지점(제단·봉인 돌·상인·둥지)의 공통 규칙:
  - 전투 복귀 1.2초(`sceneCommon` 의 `justBackFromFight`)는 열지 않는다(결산을 넘기던 Z 가 옆 대화를 열었다). 새 지점도 맨 앞에서 본다.
  - `ownKey` 의 Z 는 keydown 에서 `blocked()` 가 아닐 때만 담고 POST_UPDATE 에서 연다(바로 열면 대화를 닫는 Z 가 다시 연다).
  - 반경 96px 안이면 이름표 위에 `Z` 칩(`addReachCue`)을 띄운다(`blocked()`·복귀 1.2초에는 숨김). `setVisible` 로만 켜고 끈다
    (`whilePanelUp` 이 alpha 를 되돌린다). 옮기면 반경 안 칸에서 칩 겹침을 다시 본다.
  - 대화는 선택지 둘(터치 한도) 뒤 YES/NO, 첫 ESC 는 `escPick` 2 로 떠난다.
- 자리 고르기(봉인·상인·둥지·별 조각도 이 계산): 몬스터 구역에서 한 타일 넘게, 상자에서 3칸 이상 떨어진 열린 바닥. 터치 원판은
  영웅이 설 수 있는 모든 칸의 카메라 스크롤(가로 0..맵−1280, 세로 −88..맵−720+터치 발)마다 돌·이름표 사각형을 D-pad·Z·ESC·MENU
  원판과 견준다(일회용 스크립트, 하네스 `audit()` 는 그림을 안 본다). 우선순위는 (1) 대화 반경 안(지금 모두 0칸), (2) 입장 화면,
  (3) 멀리서 지나가는 칸 수. (3)은 입구 위쪽 띠 말고는 0 이 안 되어 남긴다(결정).
- 문구: 첫 쪽 `Once a day: ...`(36글자, HOLY DAY 53글자)가 하루 한 번을 먼저 말하고, 축복은 줄마다 시작해 두 줄로 갈리지 않게
  한다(터치 42·키보드 60글자, 줄 끝 공백까지 센다). 터치 질문 앞에 `\n` 을 붙이지 않는다(d-pad 원판에 닿았다). 바꾸면 네 지역
  평소·HOLY 를 터치·키보드로 본다. 축복 이름 5글자, `info` 24글자. 새 효과는 `BlessingEffect`·BattleScene `this.blessing` 을 본다.
- GREED 는 그 전투 골드에만 걸린다. 싼 동굴 GREED 를 화산에서 쓰면 남는 것은 일부러다(결정: 돌아다닐 이유).

## 도망치는 희귀 몬스터 (`src/ui/Runner.ts`)

`create` 에서 `FieldRunner.roll` 이 들어설 때 `RUNNER_ARRIVAL_CHANCE`, 전투 복귀 때 `RUNNER_FIELDS[지역].back` 으로 희귀
몬스터를 구역 밖에 세운다. `NOTICE` 안에 오면 `!` 뒤 `FLEE_MS` 동안 달아나다 사라지고, 닿으면 `startBattle`. 저장 없음.

- 길 찾기 없이 영웅과 가장 먼 이웃 칸(`isWalkableCell`)으로 간다. 막다른 곳으로 모는 것이 잡는 법이다. 서 있을 때는 몬스터
  구역(한 타일 여유)에 안 들어간다. 쫓는 동안(`fleeing()`) 무작위 조우는 없고 로머는 그대로다(결정: 지름길의 위험).
- 속도(`RUNNER_FIELDS[].speed`)는 영웅(`WALK_SPEED`)의 가로·세로보다 빠르고 대각선보다 느리다. 직진 봇이 절반쯤 잡는 값이고 길이
  적은 화산만 더 빠르다. `WALK_SPEED` 를 바꾸면 다시 잰다.
- 그림과 걸음은 로머와 같은 `src/monsterWalk.ts` 가 고른다("스프라이트 시트" 절의 "맵 몬스터의 걸음").
- 새 필드 씬: `spawnMonsters()` 뒤 `this.runner = FieldRunner.roll(this, this.player, level, 텍스처, { region, back, walls, exits, zones,
  paused, caught })`, `checkEncounter` 의 `if (!moving) return;` 뒤 `if (this.runner?.fleeing()) return;`. `paused` 는 `uiBlocking() ||
  quitting || fieldKeys.leaving()`, `caught` 는 `encounterCooldown = 0` 뒤 `return this.startBattle(희귀 몬스터)`. 타일 아닌 벽은 `walls`.
- `back` 은 다 잡으면 그 지역 사냥 골드의 15%, 절반이면 7~8% 가 되게 둔다(`Runner.ts` 머리 주석의 표). 골드를 바꾸면 다시 계산한다.
- GILDED IMP(화산)는 러너로만 만난다. 새 희귀 몬스터는 종별 목록(`battleRules.ts` 의 `BURN_PROOF`, BattleScene `BURNAWAY_KIN` 등)·
  `drops.ts`·`hdMonsters.ts` 를 같이 본다.

## 별 조각 (`src/shards.ts`, `src/ui/StarShards.ts`)

네 필드에 3개씩(`SHARD_CELLS`, 주운 것 `GameState.shards`). `SEEN` 안에서만 보이고 밟으면 줍는다. `takeShard`: 지역 셋째에 최대 HP
+5·소재 2·CANDY, 열두째에 ATK +2·DEF +2(STARFALL), 영구. HARD MODE 는 `reset()`. 첫 판(ATK +1·DEF +1)으로 완성한 세이브는 그대로다.

- 칸 조건: 걸을 수 있고 입구에서 닿음, 구역 한 타일 밖, 입구·상자·제단에서 180px 밖(`build*()` 격자 BFS 일회용 스크립트), 보이는
  범위 모든 칸에서 조각·기척 반짝임이 터치 원판 밑이 아님("필드 제단" 절). id 는 순번(`forest-1`)이라 옮겨도 세이브는 그대로다.
- 미니맵 표식·이름표는 일부러 없다(찾는 재미). 남은 수는 지역 제목 아래 줄(`STARS 1/3`), 일지는 오른쪽 첫 줄 합계(`STARS 12/12`,
  y 10..26, 해금 팁 `shards` 뒤)다. 다 모으면 업적 STARGAZER.
- 그림은 `StarShards.ts` 안 격자(check:art 대상 아님)로 보물 십자와 다른 파란 조각이고, 눈 바닥은 짙은 `*-snow` 팔레트다.
- 기척(`hint`): 아직 안 보이는 조각이 `SENSE`(CALM DAY x1.5) 안이면 영웅 둘레 반짝임 `star-mote` 와 소리 `shard:near` 로 방향만
  준다. 간격·음량은 거리만으로, `STILL_MS` 넘게 서 있으면 멈춘다(입구 곁에서 끝없이 울렸다). Shrine 과 같은 `blocked` 를 넘긴다.
  깊이 10.45(밤 그늘 아래). `move`·`pickup` 을 안 쓰는 이유: 뭘 눌렀나 싶거나 주운 것으로 읽힌다.
- 토스트는 소식(`!`, 최장 49글자), 지역 이름(`SHARD_REGION_NAMES`)은 7글자.

## 떠돌이 상인 (`src/peddler.ts`, `src/ui/Peddler.ts`)

PEDDLER 는 `econDay` 해시로 열린 필드 한 곳(`peddlerRegion`)에 서서 그날 두 가지(`peddlerStock`: PIECES·DEAL)를 한 번씩 판다
(`GameState.peddler`). 자리는 `levels.ts` 의 `*_PEDDLER_POS`. 해금 팁 `seals` 전에는 서지 않는다.

- 되팔아 남지 않게: PIECES 는 `PIECE_GOLD` 의 1.5배, DEAL 은 상점 매입가보다 비싸다. `PIECE_GOLD`·`shopItems.ts` 정가를 바꾸면
  `DEALS` 를 맞춘다.
- 대화·Z 처리는 제단과 같다(설원은 `tryPray()` 다음 `tryTalk()`). 날짜는 씬을 만든 날로 고정한다.
- 새 필드 씬: 제단 다음에 `if (Peddler.here(region)) new Peddler(...)`, 자리를 `keep`·러너 `walls` 에(없는 날에도), 미니맵 청록
  네모는 `Peddler.here(region)` 일 때만.
- 일지 왼쪽 첫 줄 `PEDDLER: VOLCANO`(x 84..340, y 10..26). 지역 이름 7글자, 물건 라벨 13글자까지. 자리는 맵 가운데 쪽 길가(원판 밖)다.
- 그림은 서 있는 NPC 시트(`peddlerNpc`·`peddlerWalk`)이고 숨·깜빡임·말하기·걷기·그림자·영웅 쪽으로 돌기는 "스프라이트 시트" 절의 PEDDLER 항목이다.

## 필드 봉인 (`src/seals.ts`, `src/ui/Seal.ts`)

필드 퍼즐(`SEALS` 표): 붉은 돌과 룬 발판 셋을 `order` 대로 밟으면 풀려(`"open"`) 돌에서 Z 로 강적을 부른다. 이기거나 잡으면 `"done"`
이고 최대 MP +3·지역 골드를 한 번(`fellKeeper`, 넷째에 최대 MP +5 더). HARD MODE 는 `reset()`. MOSS GOLEM 처치(`fieldOpen("seal")`)
전에는 발판이 안 움직이고 돌은 `Not yet: ...` 만 말한다.

- 힌트는 돌의 `riddle`(줄마다 한 문장, 최장 45글자: 대화창은 줄 사이에서만 쪽을 넘긴다).
- 발판 진행은 저장하지 않지만 전투는 넘긴다(`litKept`, `back` 재생성 때만). 켠 동안 조우를 끄는 안은 발판 하나로 조우를 꺼 둘 수
  있어 버렸다(결정). 틀린 발판은 `Sfx.error()`·붉은 깜빡임(`Seal.refuse`)으로 답한다.
- 강적은 지역 희귀종을 정예로 강제하고 HP·ATK 배율을 곱한 것(`KeeperBout`, `keeperDef`)이다. 이름(최장 22글자)은 필드·전투 첫
  줄에만. BattleScene 훅은 data 의 `keeper` 하나다. 배율은 `sim:battle` 의 "90% 이기는 첫 레벨"이 그 지역 가장 센 일반 정예와 보스
  사이에 오게 둔다. 희귀종·정예 수치를 바꾸면 다시 잰다.
- 승리 판정은 복귀 후 씬 재생성 때 `GameState.battles`·`caught.length` 가 늘었는지로 한다(심연 수호자 방식). `fight` 는
  `encounterCooldown` 0 뒤 `startBattle`(거절되면 다음 아무 승리가 보상을 줬다).
- 지역 골드는 한 번뿐이라 지갑이 모자라면 질문 앞에 `YOUR PURSE TAKES ONLY nG.`(`purseRoom`)를 달고, 토스트는 받은 값(0 이면 `PURSE FULL`).
- 새 지역: `SEALS`·`SealRegion`, 씬에 `new Seal(this, region, this.player, this.dialogue, { back: !!back, fight, blocked, found })`,
  `startBattle(enemy?, keeper?)` 가 `keeper` 를 넘기게, 돌 칸을 `walls`·`keep` 에. 미니맵은 `tipTold("seals")` 이고 `done` 이 아닐 때
  빨강 `pillar`. 칸: 걷는 바닥, 돌을 벽으로 쳐도 맵이 안 끊김, 구역 한 타일 밖, 입구·상자·제단·상인·별 조각에서 180px, 발판까지
  터치 원판 계산. 설원에서는 다른 Z 지점에서 두 대화 반경(96+120px)보다 멀리 둔다(제 Z 리스너라서).
- 화산 발판 1 은 MENU 줄에 반쯤 걸리지만 옮기면 수수께끼 문구가 틀려져 둔다(결정). 보상을 최대 MP 로 둔 것도 결정이다(별 조각·
  제단과 안 겹치게). 업적은 SEALBREAKER 하나, 일지 오른쪽 둘째 줄 `SEALS 4/4`. 돌은 `SHRINE_TILE` 의 `seal` 팔레트, 발판 깊이 3.6.

## 둥지 연전 (`src/nest.ts`, `src/ui/Nest.ts`)

NEST(`NESTS` 표)는 Z → YES 로 세 전투를 잇는다. 이길 때마다 복귀하자마자 `ON`/`LEAVE`(ESC 는 LEAVE). 셋을 이기면
골드와 소재 `NEST_PIECES` 개, 물러나거나 도망치면 쌓인 `purse` 만, 쓰러지면 평소 패배. 사이 회복은 승리의 +5 HP·+2 MP 뿐. 하루 한
번(`GameState.nestDays`)이고 들어가는 순간 저장한다. KING SLIME 처치(`fieldOpen("nest")`) 전에는 `Not yet: ...` 만.

- 연전 질문은 복귀 1.2초(`justBackFromFight`) 동안 답을 받지 않고 다시 띄운다.
- BattleScene 훅 없음: 각 전투는 `KeeperBout` 이고 `startBattle(enemy, keeper)` 로 시작해 정예 골드·EXP·`feats.eliteWins` 를 준다.
  한 둥지는 정예 종류를 둘까지만 쓴다(한 번에 ELITE HUNTER 가 나오지 않게).
- 연전 상태 `run` 은 `ui/Nest.ts` 모듈 변수(저장 안 함). `{ fromBattle }` 재생성 때 전투·포획 수가 늘었으면 다음 질문이나 결산,
  아니면 쌓인 몫으로 끝내고, 그 밖의 진입은 버린다.
- 연전 중 레벨업은 최대치가 는 만큼만 채운다(`settleLevels` 가 `nestFightOn()` 을 봄, `fightOn` 이 켜고 그 전투 SHUTDOWN·Nest 재생성이
  끈다). 다 채우면 3판을 늘 HP 가득으로 시작했다.
- 셋째 적 배율은 일회용 연전 하네스로, 입장 레벨에서 최대 HP 1/3 쯤 남기고 열 번에 한 번쯤 쓰러지게 맞춘다(표는 `nest.ts`
  머리 주석, sim:battle 은 레벨업을 몰라 한 판 가늠에만). 골드는 그 지역 사냥 하루치의 1/3 쯤(화산 1/4). 수치를 바꾸면 다시 잰다.
- 새 지역: `NestRegion`·`NESTS`, 씬에 `new Nest(this, region, this.player, this.dialogue, { back: !!back, fight: (f) => {
  this.encounterCooldown = 0; this.startBattle(f.enemy, f.bout); }, blocked, found })`, 굴 칸을 `walls`·`keep`·미니맵에(`areaLeft` 는
  알아서). 칸·설원 Z 거리는 봉인과 같다(봉인 돌·발판에서도 180px).
- 들어가는 질문 둘째 줄(`Win all three for 450 G and 3 FROST SCALE.`)이 42글자(터치 한 줄)라 purse 가 네 자리면 넘친다.
- 그림은 `Nest.ts` 안 격자(check:art 대상 아님)다.

## 압도 (`src/overrun.ts`, `src/payout.ts`)

한참 약한 적은 필드에서 닿는 순간 전투 없이 쓰러진다(OVERRUN). 규칙·지급은 `overrun.ts`(Phaser 없음), 필드 쪽은 `sceneCommon` 의
`meetFoe`. 이긴 전투의 결산은 `payout.ts` 의 `settleWin`·`settleLevels` 한 곳이고 BattleScene `victory()` 와 압도(`share` =
`OVERRUN_SHARE`)가 같이 쓴다. 결산에 보상·집계를 더하면 그 함수에 넣고 압도에서도 줄지(`share < 1` 분기) 정한다.

- 판정(`outmatched`)은 전투 산식이다: 평균 굴림 FIGHT 가 적 최대 HP(밤·HARD 반영) 이상이고 적 최대 치명타가 영웅 최대 HP 의
  `OVERRUN_HURT_SHARE` 이하. 지금 SLIME 9·BAT 11·GOBLIN 14·WASP 18·WOLF 20 부터다. ATK·HP 를 바꾸면 다시 뽑는다.
- 정예는 `meet` 이 `rollElite` 를 먼저 굴려 정예면 싸우고 그 굴림을 Battle data `elite` 로 넘긴다(BattleScene `init` 은 다시 굴리지
  않음). 그래서 정예 빈도·과제·업적이 줄지 않는다. 필드에서 Battle 을 여는 새 길은 `meetFoe` 를 거치거나 `elite` 를 넘기지 않는다.
- 못 잡은 종도 압도한다(CANDY 를 조건으로 두면 늘 가방에 있어 압도가 거의 막혔다). 잡으려면 설정에서 끈다.
- `OVERRUN_SHARE` 의 근거(`overrun.ts` 머리 주석)는 무리 전투 전 계산이라 다시 재야 한다. 그때까지 근거로 쓰지 않는다.
  요리·축복 충전·보너스, 승리 회복·LIMIT·유대는 없다(요리·축복은 판정에만 든다).
- 압도된 로머는 필드가 다시 만들어질 때까지 안 돌아온다(결정: 다시 깔면 쓸고 다니는 사냥이 전투의 두 배를 넘는다).
- 새 필드 씬: `startBattle` 에서 종을 페이드 전에 고르고 `const met = keeper ? null : meetFoe(this, this.toasts, kind, this.player,
  this.roamers)` 가 `"overrun"` 이면 `encounterCooldown` 만 걸고 돌아오며, 아니면 `scene.start("Battle", { ..., elite: met })`(무리가
  나오면 그 앞에 `const pack = rollPack(지역, { kind, elite: met, keeper: !!keeper })` 를 굴려 `pack` 도 넘긴다). `meetFoe` 가 지급·
  저장·토스트·연출을 다 하고, 씬 전환이 없어 `exiting*` 플래그는 세우지 않는다.
- 연출은 `momentFx.ts` 의 `overrunHit` 하나다: 몬스터가 날아가고, 이어질수록(2·4·7번째) 충격의 색·크기와 동전이 커진다. 먼지는 영웅 아래
  깊이 9.9 다(위면 쓸 때 영웅이 가려졌다).
- 토스트는 상태 줄(52글자)이고 `OVERRUN_CHAIN_MS` 안의 연속 압도는 합계 줄로 바꾼다. 레벨업·보물 지도는 소식 줄(`overrunLines`,
  48글자). 첫 압도 뒤 줄이 비면 `OVERRUN_TIP` 을 한 번 띄운다(`tellOverrunOnce`, 대기 줄에 넣으면 밀려났다).
- 설정 `GameState.overrun`(기본 켬)은 SettingsUI 열두 번째 줄이다. 패널이 꽉 차 더 넣으려면 줄을 합치거나 쪽을 나눈다.

## 바운티의 과제 (`src/bounties.ts`)

일일 바운티는 `DEED_SHARE` 비율로 처치 의뢰 대신 과제(`DEEDS`)가 나온다. `BountyState` 의 `kind`·`snap` 은 과제에만 있다.

- 과제는 이미 있는 카운터(`GameState.deedCounters()`)로 센다. 게시 때 값을 `snap` 에 적고 그 뒤 늘어난 만큼이 진행이다(`have` 는
  `syncBounty()` 가 맞춘다). 그래서 전투·필드는 바운티를 모른다. 새 과제는 카운터 하나와 `DEEDS` 한 줄이다.
- 전투 안 카운터는 `feats.ts` 에 두고 BattleScene 에서 한 줄로 올린다. 훈련장(`practice`)에서는 세지 않는다. 정예는
  `payout.ts` `noteWin` 이라 쓰러뜨린 것만, LIMIT 마무리는 어떤 적이든 센다(업적의 `limitFinishes` 와 따로다).
- 나오는 조건은 `DEEDS` 의 `open` 이다. THORNS 의 learnLevel 이나 `reactionOf` 를 바꾸면 `REACTION_MIN_LEVEL` 과 힌트를
  맞춘다. 새 지역에 제단을 넣으면 `SHRINE_GATES` 에도 넣는다(바칠 제단이 없는 날 SHRINE PRAYER 가 걸리지 않게).
- 이변이 게시판을 기울인다(`OMEN_DEED`·`OMEN_FAVOR`, GOLD RUSH 는 `OMEN_FIELD_MONSTERS`). 이변이나 과제를 더하면 `OMEN_DEED` 를 본다.
- 글자 폭: 이름 14글자까지(일지 제목 한도 23, 힌트 `<힌트> - 9999G` 37). 게시판 줄이 터치 한 줄(42)에 들어가려면 12글자까지다.
- 보상은 `pay` x 바운티 풀 평균 골드 x `BOUNTY_MULT` 다. 어떤 과제도 처치 의뢰 평균(4.5)보다 낮게 두지 않는다(낮으면 처치
  의뢰의 최고와 견줘 꽝으로 읽혔다). `pay` 는 수고 순이다. 러너·정예 확률, 몬스터 골드·능력치, 압도 판정, 장비 수치를 바꾸면
  `/tmp/pwcheck/` 의 일회용 표로 평균을 다시 본다.
- 바운티 풀(`bountyPool`)은 지금 영웅이 압도하는 종(`overrun.ts` `outclasses`)을 뺀다(다 빠지면 원래 풀). 순환 import 를
  피하려고 `overrun.ts` 가 `setBountyOutclass` 로 넘기므로, `overrun.ts` 를 안 부르는 스크립트에서는 아무것도 빼지 않는다.
- CATCH A RUNNER 동안은 러너 도착 확률이 `RUNNER_WANTED_CHANCE` 다. 러너는 전투가 실제로 시작될 때만 센다(`startBattle` 의
  반환값. 예전에 `holdFights` 유예 중에 닿으면 전투 없이 카운터만 올랐다).
- 필드 부가 요소의 게이트는 `src/fieldGates.ts` `fieldOpen` 한 곳이다(HARD MODE 는 전부 열림). 새 필드 시스템은 여기에
  게이트, `unlockTips.ts` 에 마을 팁(44글자 이내)을 넣고 일지·필드 줄은 `tipTold` 로 가린다. ELDER·HUNTER 대사는 건드리지
  않는다(TownScene 대화 줄 폭을 다시 재지 않으려고).

## 게시판 등급 (`src/boardRank.ts`)

게시판의 일(끝낸 바운티 + 넘긴 납품)이 쌓이면 등급이 오른다(`BOARD_RANKS`). 게시판이 대화 한 번에 한 등급씩 건네며
(`takeBoardRank`, `GameState.boardRank`, HARD MODE 유지) 능력치를 바로 더하고, 그 뒤 걸리는 바운티 골드가 오른다(`boardPay`).
9999G 상한의 영웅에게도 일일 과제를 할 이유를 주려고 만들었다.

- 골드 상한에 걸리는 일은 거부하지 않고 들어가는 만큼만 받을지 묻는다(`TownScene.purseAsk`). 거부만 하던 때는 상한의
  영웅의 건수가 0 에서 멈췄다. 주민 부탁은 게시판의 일이 아니라 그대로 거부한다(`completeFavor` 의 `"full"`).
- 건수는 새 카운터가 아니다(`boardJobs` = `bountiesDone` + 오늘 받은 바운티 + `deliveriesDone`). 전투·필드에 훅이 없다.
- 속도는 하루(`econDay`) 약 1.5건으로 LEGEND 가 20일쯤이다. 문턱을 바꾸면 이 줄을 고친다.
- 능력치 합은 별 조각·봉인보다 작게 둔다. `sim-battle.ts` 에는 없다.
- 골드 배율은 바운티에만 건다. 납품에 걸면 상인 PIECES 의 되팔이 규칙("떠돌이 상인" 절)이 깨진다. "바운티의 과제" 절의
  수치는 등급 0 기준이다.
- 화면에는 `BOUNTY RANK`·`JOBS`·`SEE BOUNTY` 로 쓰고 `RANK`·`BOARD` 만으로는 쓰지 않는다(마을의 `RANK BOARD` 표지판으로 읽혔다).
- 알리는 곳은 게시판 대화(`TownScene.boardRankUp`, 일을 한 대화에만 줄을 더한다), 일지(`QuestLog`), HUD 칸(`currentObjective`,
  두 의뢰가 끝난 뒤에만), 도움말 목표 줄(`objectiveLine`)이다. 등급 줄과 납품 안내는 `\n` 으로 이은 한 문자열이라 쪽이 그
  안에서 갈리지 않는다.
- 새 등급은 `BOARD_RANKS` 한 줄이다. 이름 8글자까지, `boardGift` 13글자까지, 저장값은 `MAX_BOARD_RANK` 로 자른다.

## 작업 완료 후 중간 산출물 정리

- 작업 중 생성한 **중간 산출물**(디버그 스크린샷 png, 검증용 임시 파일, 임시 훅 등)은 작업이 끝나면 반드시 정리한다.
- 스크린샷/검증 산출물이 저장소 루트에 남지 않도록 확인하고, 필요 없어진 파일은 삭제하거나 `.gitignore`에 추가한다.
- 임시 디버그 훅(예: `Object.assign(window, { __game })`)은 커밋 전에 반드시 제거한다.
- `/tmp/pwcheck/` 등 임시 디렉터리의 파일은 저장소 정리 대상에서 제외한다.
- **쓰지 않는 파일은 커밋하지 않는다**(사용자 요청, 2026-12-30: 쓰지 않는 그림 198개, 56MB 를 지웠다. 지워도 이력에 남아 저장소는 줄지 않는다).
  - 커밋하기 전에 `git status` 의 새 파일마다 무엇이 그 파일을 쓰는지(코드, 스크립트, 문서에 적힌 할 일) 본다. 답이 없으면 올리지 않는다.
  - 스크립트로 다시 만들 수 있고 게임이나 문서가 바로 읽지 않는 것은 올리지 않고 `.gitignore` 에 넣는다.
  - 받은 시트는 칸을 가린 뒤에 올린다. 쓸 칸이 하나도 없는 장과 견주어 진 장은 올리지 않고 스크래치에 둔다. 새 장이 전의 장을 모두 대신하면
    같은 커밋에서 전의 장을 지운다.

## TODO.md

- 완료되지 않은(진행 중) 작업이나 앞으로 작업할 내용은 루트의 `TODO.md`에 기록한다.
- 작업을 완료하면 해당 항목을 `TODO.md`에서 삭제한다.
- 사람 눈·귀나 실기기로만 확인할 수 있는 항목은 `TODO.md` 에 넣지 않는다(사용자 결정, 2026-11-28).

## 기타

- 소모품 소지 한도는 `src/itemCaps.ts` 의 `ITEM_CAPS` 한 곳이다(포션 더미로 보스의 예고 공격을 무시할 수 있었다). 아이템은
  `inventory[key] += n` 대신 `GameState.gainItem`(순수 모듈은 `addItem`)으로 주고, 돌려받은 수로 문구를 정한다. 파는 곳(상점,
  `peddlerFits`)은 다 안 들어가면 통째로 거절한다. 장비·소재는 한도가 없고, 옛 세이브의 초과분은 깎지 않는다. 한도를 바꾸면
  `bun run sim:battle --potions 9 --hipotions 5 --elixirs 2 --nobrace` 로 SOLO·WOLF 승률을 잰다.
- 한 번뿐인 보상 아이템은 `favors.ts` `giveRewardItems` 를 지나 넘친 만큼을 골드로 바꾼다. 반복 보상은 넘치면 버린다.
- 빌드: `bun run build`. Phaser 는 `src/vendor.ts` 로 따로 청크가 되어 게임만 바꾼 배포에서 캐시가 남는다. dev 전용 코드는
  `process.env.NODE_ENV !== "production"` 으로 가른다. Bun 은 `import.meta.env` 를 바꿔 넣지 않는다(`import.meta.env.DEV` 를
  남긴 배포판이 마을 진입에서 죽었다).
- 타이틀 오른쪽 위 빌드 표시(`TitleScene` 의 `STAMP_X`)는 버전 태그 줄 아래 빌드 시각 줄이다. 해시와 시각(UTC ISO `BUILT_AT`)은
  `scripts/buildInfoPlugin.ts` 가 `src/buildInfo.ts` 를 바꿔 넣는다. 커밋 시각이 아니라 빌드 시각인 것은 CI 빌드가 곧 Pages 배포라
  같은 커밋을 다시 배포해도 바뀌어서다. 화면은 보는 사람의 로컬 24시간제(`2026-11-28 12:40`)이고, dev 서버는 첫 번들 시각에
  `DEV` 를 붙인다. 플러그인은 서버를 띄울 때 읽으니 고치면 dev 서버를 다시 띄운다. 글자는 키보드 retroStyle(2)·터치 3(snap 이
  없어 짝수의 이점이 없다)이고, 해시가 길어져도 별을 뺀 구석(x 1000 오른쪽·y 44 위)을 넘지 않게 한다.
- 에셋/디버그 검증 스크립트는 `/tmp/pwcheck/` 에 둔다.
- 캐릭터 그림을 다시 받는 방법은 `docs/sprite-prompts/between.md`, 받은 시트에 남은 흠과 다시 뽑을 칸은 같은 폴더의 `received.md` 다. 사람이
  그림과 프롬프트를 복사해 붙이던 카드 페이지와 회색 인형 자세 안내는 지웠다(사용자 결정, 2026-12-31: 이제 에이전트가 ego lite 로 직접 보내니
  필요 없다). 예전 문구와 인형은 커밋 `8676394` 에 있다(꺼내는 명령은 `between.md`).
  - 게임의 지금 자세를 두고 받을 칸만 비운 시트를 보내고, 문구는 비운 칸만 묘사한다. 시트는 `battle-cuts.py <키> --gaps`(자세와 컷의 이름으로
    4x2)와 `sprite-prompt-refs.py <폴더> --only fill-<키>,motion-<키>`(전투 4x3, 그리는 코드는 `scripts/prompt_guides/`)가 저장소 밖에 만든다.
  - 문구에는 크기·색 제한 대신 패커(`scripts/pack-sheets.py`)가 읽는 조건(배경, 그림 사이 간격, 같은 배율, 발 줄, 프레임 순서)을 적는다.
    생성기는 px 를 지키지 않고 칸을 채워 그리니 크기는 옆 칸과 견줘 적는다.
  - 좌우는 화면 기준(LEFT/RIGHT, 옆모습은 near/far)으로 적는다: "left hand"·"left foot" 은 행마다 다르게 그려져 왔다. "with the sides
    swapped" 처럼 몸을 돌리라는 말로 읽힐 문구는 쓰지 않는다.
  - 어느 쪽에서 본 그림인지는 칸마다 직접 적는다: "1행 1열의 잠시 뒤" 로만 적은 앞·뒤 칸이 받은 세 장 모두 옆모습으로 왔다. 번갈아 나와야 하는
    다리는 틀린 그림도 적는다(`WRONG: the NEAR foreleg under the shoulder in every column`).
  - 생성기는 보낸 그림의 자세만이 아니라 생김새도 베낀다. 그 캐릭터에 없는 모양·색과 문구에 어긋나는 부위는 지우고 보낸다(전투 자세의 흠은
    `fill.py` 의 `MENDS`): 인형의 공 같은 코와 손, 흰 동그라미 눈이 그대로 왔고, 엉덩이 옆에 앞다리가 나온 WOLF 의 뒷모습은 두 발로 선 늑대로 왔다.
  - 걷기의 옆모습은 몬스터와 NPC 가 왼쪽, 마을 사람이 오른쪽을 본다(반대쪽은 게임이 뒤집는다).
  - 프롬프트는 1만 자 안으로 쓴다: 받아 본 가장 긴 것이 그쯤이라 더 길면 칸별 문구가 지켜지는지 모른다. 다른 줄이 이미 말한 것부터 뺀다.
  - 받은 시트를 저장소에 올릴 때는 게임에 넣기 전이라도 같은 커밋에서 `received.md` 에 한 줄 적는다.
- `biome check --write` 가 만드는 `Object.hasOwn` 은 tsconfig `lib`(ES2020)에 없어 `tsc` 가 깨진다. biome 뒤에는
  `bunx tsc --noEmit` 을 다시 돌린다.
- Phaser 4.2.1 보정. Phaser 를 올리면 각각 아직 필요한지 다시 본다.
  - `src/keyboardQueueFix.ts`(main.ts 에서 게임 생성 전에 부른다): 한 스텝에 키 이벤트가 3개 이상이면 키가 두세 번
    처리됐다. 확인: keydown 3개를 한 번에 보내 씬 리스너가 각 1회만 받는지.
  - `src/shaderWarm.ts` `warmBatchShaders`: quad 배치 셰이더를 타이틀에서 미리 만들어 첫 방문 프레임 멈춤을 없앤다. 확인:
    맵을 돌며 `renderer.shaderProgramFactory.programs` 에 새 `STANDARD_..TexCount` 키가 생기지 않는지.
  - `src/renderTextureLeakFix.ts`(main.ts 에서 게임 생성 전에): RenderTexture 하나마다 GL 텍스처가 하나씩 남았다.
    확인: 보정 없이 renderTexture 를 만들고 destroy 해 `renderer.glTextureWrappers` 개수가 그대로인지.
  - `PixelText`(`src/pixelText.ts`)는 BitmapText 의 비공개 필드와 `renderWebGL` 에 기댄다. 확인: 같은 설정의 Text 와
    크기·줄바꿈을 비교하고 DPR1·2 스크린샷을 본다.
  - CanvasPool 은 `pixelArt` 에서 캔버스를 GPU 캔버스로 열어 읽기·`addCanvas` 가 GPU 를 기다린다. 그래서 그림·pixelfx 시트·
    타일셋은 `readableCanvas`(pixelart.ts)로 만들고 `texelsOf` 로 그 캔버스에서 바로 읽는다(새 캔버스에 drawImage 하면 다시
    기다린다). 새 캔버스 텍스처도 `textures.createCanvas` 대신 `readableCanvas` + `addCanvas` 로 만든다. 확인:
    CanvasPool.create 가 아직 `willReadFrequently: false` 로 여는지.
- playwright 를 직접 쓸 때(하네스에는 이미 들어 있다):
  - `page.evaluate` 에서 Phaser 객체를 돌려주는 호출(`scene.start(...)`)은 `void` 로 감싼다. 직렬화하느라 멈춘다.
  - `Math.random` 을 상수 함수로 덮지 않는다. 텍스처 키 UUID 가 모두 같아져 게임이 멈춘다. 여러 판 돌리거나 시드 난수를 쓴다.
  - 여럿이 소스를 고치는 중이면 HMR 이 페이지를 다시 불러 테스트가 끊긴다. init script 에서 `/_bun/hmr` WebSocket 을 가짜
    객체로 바꾼다. 저장소 코드는 건드리지 않는다.
- 브라우저는 ego lite(`ego-browser` 스킬)를 먼저 쓴다(화면을 보며 키를 눌러 보는 확인). 에이전트 전용 워크스페이스
  (`taskSpace`, 하나만)에서 하고 끝나면 `task.finish({ keep: [] })` 로 닫는다. 사용자와 같은 프로필이라 `localStorage` 를
  함께 쓰므로 저장 슬롯·설정을 지우거나 덮어쓰지 않고, 새 게임은 빈 슬롯에서만, 고른 슬롯은 끝에 되돌린다. 확대된 페이지는
  캔버스 `getBoundingClientRect()` x `outerWidth / innerWidth` 의 `clip` 으로 찍는다. dev 번들은 게임 객체를 내놓지 않는다.
- 게임 내부 접근·HMR 차단·세이브 주입·헤드리스 측정은 `.claude/skills/magic-world-playtest` 의 `scripts/harness.py` 를 쓴다
  (스모크: `python3 -I .claude/skills/magic-world-playtest/scripts/harness.py smoke`). `.claude` 가 개인 전역 gitignore 에
  걸린 환경이면 이 스킬 파일은 `git add -f` 로 올린다.

## 픽셀 그리드 검증 (`bun run check:art`)

`src/art/*.ts` 의 그리드를 손대면 **커밋 전에 `bun run check:art`** 를 돌린다. throw 없이 그림만 틀리는 버그(행 길이 어긋남,
팔레트에 없는 문자, 중복 variation)를 실제로 잡았다.

- 격자·팔레트와 굽는 `bake*` 함수는 영역별 파일(`tiles.ts`·`tilesets.ts`·`hero.ts`·`npcs.ts`·`monsters.ts`·`king.ts`·
  `troll.ts`·`props.ts`·`icons.ts`·`landmarks.ts`·`forged.ts`, 전투용 `hd*.ts`)에 함께 있고 BootScene 은 부르기만 한다. 새
  굽기는 `bake*` 안에 `makeTexture(this, "키", 격자, 팔레트)` 로 쓴다(check:art 는 `this` 호출만 읽는다). 계산된
  팔레트·격자는 `scene` 인자로 구워 검사에서 뺀다.
- 보스·주인공처럼 시트에서 다시 뽑아 자주 바뀌는 캐릭터는 자기 파일(`src/art/king.ts`·`troll.ts` 처럼 팔레트·필드·전투
  격자·굽기 함수를 한 파일)에 둔다. 여러 팀원이 동시에 고칠 수 있게(결정, 2026-12-04).
- 지형 바닥·물·용암·전환 격자는 `scripts/gen-terrain.ts` 가 만든다. `tiles.ts` 를 직접 고치지 말고 스크립트를 고쳐
  `bun run gen:terrain`(`--check` 로 확인)을 돌린다.

검사 항목:

- 행 길이가 균일한지, 쓰는 문자가 짝 팔레트 **모두**에 있는지(`.` 는 투명), variation 끼리 바이트 중복이 없는지
- 물 A·B 프레임이 같은 배치의 위상 차이인지
- 타일셋 폭이 **2048px 이하**인지(모바일 GPU 의 `GL_MAX_TEXTURE_SIZE` 하한)
- 전환 타일의 마스크 순서·불투명·두 지형 색·이음매, 지형 타일이 Scale2x 를 안 거치는지, 오버레이 풀 톤이 `GRASS_PALETTE` 와 같은지
- 지형 베이스 대비 **명도차 20 이하**(시끄러우면 위의 캐릭터가 묻힌다). 밀도 상한은 일부러 느슨하다: 피로는 대비에서 온다
- ART_PX 격자가 32·48 정사각인지(랜드마크는 32칸 배수), HD 격자가 원래의 2배·같은 팔레트인지
- 영웅 머리가 키의 49~55%(2등신)이고 걷기 다리가 발 줄에서 끝나는지

### 외곽 링 소실

- 링 소실 = 외곽 픽셀(투명 이웃이 있는 불투명 픽셀) 중 지면과 RGB 거리 40 미만인 비율. 가장자리 2px 소실 = 외곽 칸과 한 칸
  안쪽이 모두 40 미만인 비율. check:art 에 없어 `/tmp/pwcheck/` 의 일회용 스크립트로 잰다.
- 몬스터 외곽선은 서는 필드 지면 전부와 40 이상 떨어지게 한다. 어두운 전투 배경과 양립하는 색이 없어 필드를 우선하고, 어두운
  배경에서는 몸통과의 대비로 읽히는지 스크린샷으로 본다.
- 새 영웅 외형(`HERO_LOOKS`)은 머리 외곽 `d` 가 모든 지면·전투 배경과 갈라지는지 잰다(외형이 지정한 단계는 `heroLookPalette`
  가 램프 계산 뒤에 덮는다). 지면색이 크게 바뀌는 스킨을 넣을 때도 그 위의 스프라이트를 잰다.

### 그리드는 기본으로 Scale2x(2px)로 구워진다

- 16칸 그리드는 `makeTexture` 가 Scale2x 로 2px 칸으로 굽는다. 결과를 아틀라스로 눈으로 본다. 뜻이 바뀌는 격자(얼굴·1칸 점·
  가로 잔물결)는 `keepBlocky(...)` 를 격자 정의 뒤 파일 최상위에 둔다(앞에 두면 TDZ 로 부팅이 죽는다).
- 32칸(보스·거인 48칸) 격자와 지형·소품·랜드마크는 Scale2x 없이 ART_PX 로 굽는다. 2px 라고 바닥 무늬를 촘촘히 하지 않는다.
- 영웅은 2등신 치비이고 이동 시트에서 다시 뽑았다(2026-12-04: 머리를 눌러 52%, 옆걸음은 시트의 달리기, 칼은 그림에 없음). 서
  있는 NPC 와 마을 사람의 격자(둘 다 시트가 안 불릴 때만 쓴다)는 아직 예전 몸 설계(2026-11-27)라 머리카락 폭·몸 폭·3/4 얼굴이
  다르다. 장비 쥠점은 `GEAR_LAYOUT` 이다.
- 공유 격자(`SLIME_32`·`GOBLIN_32`)에 문자를 더하면 쓰는 팔레트 전부에 키를 넣는다. 희귀 변종은 tint 대신 전용 팔레트,
  보스·거인은 전용 격자다(키운 고블린 격자는 '큰 고블린'으로 읽혔다). 크게 그릴 때는 배율이 아니라 칸 수를 늘리고, 64px
  텍스처를 가정하던 곳(`addRoamer` 히트박스, `BestiaryUI` 아이콘 배율)은 텍스처 폭에 맞춘다. 시트 칸은 격자 크기가 아니라
  `sheetMonsters.ts` 의 `fieldStance` 로 잰다("스프라이트 시트" 절).
- 전투원은 HD 격자(`<key>@hd`, 64·96칸)를 원래 팔레트로 원래 텍스처와 같은 크기로 굽고 전투가 2배로 그린다. 원래 격자의
  정확한 2배 배치라 장비·`footingOf`·숨결 `focus` 가 맞는다. 팔레트는 키를 더하기만 한다(기존 값은 외곽 거리 규칙에 묶여
  있다). 새 몬스터·장비는 HD 격자도 같이 그린다(없으면 `battleTexture` 가 4px 사본을 준다).
- 코드 도형도 2px 격자를 따른다: 테두리는 `gridOutline`(같은 사각형에 `setStrokeStyle` 을 다시 걸지 않는다), 바닥 그림자는
  `stepEllipse`. Phaser 를 올리면 `RectangleWebGLRenderer` 의 테두리 모서리를 다시 본다. 도감 아이콘은 0.5배(1px 칸)다.
  아이템 아이콘·HUD 날씨 아이콘도 0.5배, 숲 빛줄기·날씨의 하늘 패스(pixelfx 가 4px 칸마다 계산)와 움직이는 스프라이트의 홀수 px
  위치 위상은 2px 칸이 아닌 채 둔다(결정, 도감 아이콘을 2px 로 하려면 64px 라 줄 배치를 다시 짜야 함).
- 아이템·요리를 새로 넣으면 `src/art/icons.ts` 에 `icon-<키>` 격자·팔레트와 `bakeIcons` 한 줄을 넣는다(빠지면 missing
  텍스처). 장비 아이콘은 `EQUIP_*_PALETTE` 로 칠한다.

## 스프라이트 그림 생성 (ChatGPT·Gemini 무료 + ego lite)

스프라이트 그림을 새로 만들 때는 **ChatGPT 나 Gemini 앱의 무료 한도**를 쓰고, 요청은 에이전트가 **ego lite**(`ego-browser` 스킬)로
사용자가 로그인해 둔 브라우저에서 직접 한다(사용자 결정, 2026-12-28). 한쪽 한도가 차면 다른 쪽으로 하고, 둘 다 차면 풀리는 때를
사용자에게 알린다. 다른 서비스나 유료 기능, 로컬 이미지 모델은 사용자가 말할 때만 쓴다.

무료 계정으로 써 본 비교다(2026-12-30 까지 저장소에 둔 그림 기준). 품질은 ChatGPT 가 가장 좋고, 장수까지 보면 Gemini 가 주력이다. **모두 Gemini 로
먼저 뽑고, ChatGPT 와 `agy` 는 한도가 풀릴 때마다 흠이 큰 것부터 다시 뽑아 나란히 놓고 더 나은 쪽을 고른다**(사용자 결정,
2026-12-30).

| 도구 | 품질 | 흠 | 받은 장수 | 무료 한도 |
| --- | --- | --- | --- | --- |
| ChatGPT(웹) | 가장 좋다. 같은 캐릭터와 크기, 숨 칸의 높이까지 맞음. 1536x1024, 워터마크 없음 | 채운 칸도 다시 그린다(윤곽 1~3%, FLAME DRAKE 는 머리가 세로로 1~7% 눌림): 눈에 띄게 바뀐 칸은 전의 시트 것을 쓴다. 발 줄이 칸마다 어긋난 장이 있다(SALAMANDER 19px) | 전투 4, 사이 컷 1 | 24시간에 두세 장 |
| Gemini(웹) | 좋다. 같은 캐릭터이고 한 방향 걷기의 발 순서가 앞·뒤는 대개 맞는다. 보낸 크기(1248x832) 그대로(한 장만 1152x864) | 별 워터마크 한 칸, 안내 인형의 손·코·띠를 베낌, 걷기는 칸 몇 개를 고쳐야 쓴다. 사람의 옆은 두 행이 같은 발로 오는 일이 많다(일곱 장 중 여섯) | 149 | 다섯 시간에 15~18장 |
| Antigravity CLI(`agy`) | 그림체와 크기는 Gemini 와 비슷하고 워터마크가 없다 | 인형 안내로만 써 봤다: 여섯 장 중 둘(GOBLIN 전투, SLIME 맵)만 게임에 넣었고 GOBLIN 맵은 홀쭉한 다른 몸으로 왔다 | 6 | 한 주에 여섯 장쯤 |
| Codex CLI | 그림을 못 그린다(무료 계정에는 그림 도구가 없음) | - | 0 | - |

장수는 에이전트가 직접 뽑은 것만 센다(사용자가 건넨 시트는 어느 도구의 것인지 몰라 뺐다). 흠이 있던 Gemini 석 장을 틀린 칸만 비우고
문구를 고쳐 ChatGPT 로 다시 받아 견줬더니(2026-12-30) AURORA MOTH 와 FLAME DRAKE 는 더 낫고(FLAME DRAKE 의 `draw` 한 칸은 Gemini 것) SPIDER 는 새 네 칸
중 둘만 나았다. 같은 방법으로 Gemini 에서 다시 받은 열 장은 비운 17칸 중 12칸을 썼다(같은 날, 여덟 장만 저장소에 있다). 새로 받으면 이 표를 고친다.

- 무엇을 보내나: 게임의 지금 자세를 두고 받을 칸만 비운 시트 한 장과 그 칸을 묘사한 프롬프트(만드는 법과 문구의 틀은
  `docs/sprite-prompts/between.md`). 그림과 프롬프트 말고 사용자·프로젝트 정보는 보내지 않는다.
- 로그인·가입·약관 동의·CAPTCHA 는 대신 하지 않고 `task.handOff()` 로 사용자에게 넘긴다. 계정·설정 화면의 글자는 읽지 않는다
  (비밀 키가 출력에 찍힌 적이 있다).
- Gemini(확인함, 2026-12-28): `https://gemini.google.com/image` 에서 `input[type=file][accept='image/*']` 에 그림을 넣고
  contenteditable 에 `keyboard.insertText` 로 프롬프트를 쓴다. `첨부파일 삭제` 버튼이 뜨고 올리기가 끝난 뒤 `메시지 보내기` 를
  누르고, `model-response img` 의 naturalWidth 가 700 을 넘을 때까지(1분 안팎) 기다려 canvas 로 원본 크기를 저장한다. 1248x832 를
  보내면 같은 크기로 오고(1152x864 로 온 `magma-slime-motion-1.png` 는 배율을 따로 읽는다), 옅은 별 워터마크가 오른쪽 아래 칸에 찍힌다.
- Gemini 의 무료 한도는 다섯 시간에 15~18장쯤이고(2026-12-28), 차면 입력창 위에 `한도에 도달함 · 오후 6:19에 초기화됩니다` 처럼 풀리는
  때가 뜬다. 두 탭에서 나란히 뽑으면 장당 30~50초다. 별은 2행 끝 칸에 찍히니 그 칸에는 이미 있는 자세나 안 쓸 칸을 둔다.
- Gemini 는 한도와 별개로 내용 심사로도 거절한다(`interests of third-party content providers`). HUNTER 의 앞과 옆, 서 있는 그림 석 장이
  그랬고 뒤는 왔다(2026-12-30). 다시 보내지 않고, 받지 못한 칸은 있는 칸에서 조립한다.
- 보내는 스크립트는 터미널에서 멈춰도 브라우저 안에서 계속 돈다(새로 띄운 것과 같은 탭을 다퉈 다른 종의 그림이 저장됐다). 멈춤 파일을
  매번 보게 하거나 작업 공간을 닫아 멈추고, 저장하기 전에 그 대화의 요청이 맞는지 본다. 놓친 그림은 그 대화에 남아 있어 한도를 쓰지
  않고 다시 받는다. `중지` 버튼은 그리는 중에도 잠깐 사라진다.
- 걷기는 7x4 한 장보다 **한 방향씩 4x2 로** 뽑는다(1248x832). 7x4 로 받은 GOBLIN·WOLF 는 다리가 번갈지 않았는데 한 방향만 뽑은 WOLF 의 뒤와
  옆은 첫 장에서 여섯 걸음이 다 맞았다. 다시 뽑을 때는 지금 걸음을 두고 틀린 칸만 비운다.
- 전투 4x3 은 안내 인형이 아니라 **게임의 지금 자세 여섯을 둔 시트의 빈칸을 채우게** 한다(`fill-<키>.png`, 2026-12-28 시험 세 장이 모두
  맞았다: 두었던 칸은 그대로 돌아오고 새 칸은 같은 얼굴·크기·발 줄). 회색 안내 인형으로 뽑은 열두 장은 일곱이 인형의
  머리나 몸으로, 다섯이 얇은 외곽선으로 와서 버렸다. 사이 컷(`motion-<키>.png`)도 같은 방식이다.
- 흠이 있는 장을 다시 뽑을 때는 **잘 온 칸을 채우고 틀린 칸만 비운 그림**을 보낸다(별이 찍힌 칸은 처음 시트의 것으로 채운다). 문구는 비운 칸만
  묘사하고 이번에 틀린 모습을 `WRONG:` 줄로 적는다. 받은 것은 다른 이름으로 두고 전의 것과 나란히 견줘 칸마다 더 나은 쪽을 쓴다.
- 크게 뽑은 디자인을 같이 보낸 한 방향 걷기도 안내 인형의 생김새(코·손·귀·머리털·발목 띠)를 베꼈다. 보내는 그림에는 그 캐릭터에 없는
  모양을 그리지 않는다. 받은 시트마다 고칠 칸은 `docs/sprite-prompts/received.md` 에 적고, 게임에 넣으면 그 줄을 지운다.
- 새로운 배치나 문구는 한 장을 받아 처음 시트와 나란히 크게 놓고 본 뒤에 나머지를 보낸다. 축소판으로는 얼굴과 외곽선이 달라진 것이
  보이지 않는다(그래서 한 창의 한도 열두 장을 버렸다).
- ChatGPT(확인함, 2026-12-29): `https://chatgpt.com/images` 에서 `accept` 가 `image/*` 이고 `multiple` 인 file input 에 그림을 넣고
  `.ProseMirror` 에 `keyboard.insertText` 로 프롬프트를 쓴다. 첨부의 `Remove ...` 버튼과 켜진 `Send` 버튼이 보이면 누르고, 내 메시지
  밖의 `main img` 가 naturalWidth 900 을 넘고 멈춤 버튼이 사라질 때까지(40초~2분 20초) 기다려 `page.fetch` 로 원본을 저장한다.
  1248x832 를 보내면 **1536x1024** 로 오고(배율·px 를 16/13 배로 읽는다) 워터마크가 없다. 전투 빈칸 채우기 두 장은 숨 칸의 높이까지
  맞았다.
- ChatGPT 의 무료 한도는 24시간에 두세 장이고(2026-12-29 두 장, 12-30 세 장), 차면 images 페이지에 `0 images left. Wait for your usage to reset
  at 12:37 PM` 이 뜬다. 한도가 차 있으면 첨부부터 거절된다(`Retry uploading`, 429). 거절되면 우회하지 않고 그 시각을 기다린다.
- Codex 의 무료 계정에는 그림 도구가 없다(OpenAI 요금 문서, 2026-12-29 확인). Antigravity CLI(`agy`)의 그림 한도는 `agy usage` 가 보여 주는
  글 한도와 따로이다. 차면 429 에 풀릴 때까지 남은 시간이 나온다.
- 쓰기로 한 원본은 고치지 않고 `art-src/sheets/` 에 두고, 게임에 넣기 전에 지금 그림과 나란히 놓고 얼굴·무기·크기·발 순서를 본다. 끝나면
  `task.finish({ keep: [] })` 로 작업 공간을 닫는다.

## 스프라이트 시트 (`src/sheets.ts`, `scripts/pack-sheets.py`)

사용자가 준 시트는 격자·팔레트로 다시 그리지 않고 그림 그대로 쓴다(사용자 결정, 2026-12-09: 32~96칸 격자와 15~24색 팔레트로
옮기던 것이 품질의 상한이었다). 시트가 있는 캐릭터는 그 프레임을, 없는 캐릭터는 예전 격자 그림을 쓴다.

- 원본은 `art-src/sheets/` 에 받은 그대로 두고 고치지 않는다. 패커(`~/.local/share/mise/installs/python/3.14/bin/python3 -I
  scripts/pack-sheets.py [--debug 폴더]`, numpy·opencv)가 프레임을 윤곽(연결 성분)으로 잘라 배경을 지우고 발을 한 줄에 세워
  `src/assets/sheets/<키>.png`·`sheets.json` 을 낸다. 줄이기는 한 번뿐이고(면적 필터) 색과 프레임은 줄이지 않는다. 격자로
  자르지 않는 이유: 생성기 시트는 그림이 칸 경계를 넘는다(그림끼리 닿으면 패커가 멈춘다).
- `--only 키[,키...]` 는 그 키와 `<키>Field`·`<키>Icon` 만 묶어 `sheets.json` 에 합친다(다른 키는 그대로, 합치기는 잠금 아래
  한 번에 하나, 그때 `SHEETS` 를 파일에서 다시 읽는다). 여럿이 동시에 시트를 넣을 때는 모두 `--only` 로 제 키만 묶는다:
  `--only` 없이 돌리면 잠금 없이 모든 시트를 다시 묶어 `sheets.json` 을 통째로 쓰니, 그 사이 다른 실행이 넣은 키가 빠진다.
- 새 배치의 시트는 GOBLIN 전투와 몬스터 23종 모두의 맵이고(아래 "새 배치의 시트" 항목), 처음 배치로 받은 것은 서른여섯 장이다(주인공,
  주인공 네 방향 걷기, KING SLIME, TROLL KING, MOSS GOLEM, GLACIER GOLEM, FLAME DRAKE,
  SLIME, GOLDEN SLIME, MAGMA SLIME, GOBLIN, CURSED GOBLIN, BAT, WOLF, WASP, SILVER WASP, SPIDER, ORC, NIGHT WISP, FROST MOTH,
  AURORA MOTH, YETI, FIRE IMP, GILDED IMP, SALAMANDER, 마을 사람 FARMER·FISHER·TRAVELER 의 걷기, 서 있는 NPC ELDER·SHOP·GUARD·
  HUNTER·GAMBLER·ARENA·BLACKSMITH·PEDDLER). 배율은 시트마다 `SHEETS` 의 `scale` 이다: 주인공·보스는 전투 5/8·필드 5/16(TROLL KING
  전투만 20/37), 일반 몬스터는 종마다 상수(`SLIME_BATTLE` 10/21, `GOBLIN_BATTLE` 5/13 — GOBLIN 의 새 전투 시트는 10/21, 새 맵
  시트는 5/18 이라 이제 CURSED GOBLIN 에만 쓴다 —, `BAT_BATTLE` 1/3, `WASP_BATTLE` 10/29,
  `WOLF_BATTLE` 5/13, `SPIDER_BATTLE` 5/12, `ORC_BATTLE` 4/11, `WISP_BATTLE` 1/3, `FROST_MOTH_BATTLE` 10/29, `YETI_BATTLE`
  10/23, `FIRE_IMP_BATTLE` 4/9, `SALAMANDER_BATTLE` 5/12, 변종 여섯은 원종의 상수)다. 생성기가 시트마다 다른 크기로 그려서(SLIME
  220px, GOBLIN 269px, BAT 216px, WASP 288px, WOLF 277px, ORC 327px, NIGHT WISP 323px, FROST MOTH 282px, YETI 282px, FIRE IMP
  278px, SALAMANDER 233px) 예전 격자 전투 키(88~112px)의 약 1.18배가 되는 20/n 꼴(칸 변이 `CELL_STEP` 배수이면서 시트 px 정수)을
  고른다. 필드·도감은 이 배율에서 나오니 그 `scale` 만 고친다.
- 1.18배의 예외(수치는 패커의 그 상수 위 주석). 격자와 몸 비율이 다르게 온 종은 키만으로 맞추지 않는다. WOLF 는 격자가 길고
  낮아(전투 122x78px) 키 1.18배(1/3)면 폭 0.91배·면적 1.06배라, 면적 1.42배(변 1.19배)인 5/13 이다(키 107·폭 128px). BAT 은
  시트의 몸통이 통통해(머리·몸이 날개폭의 2/5, 격자는 1/3 미만) 키 1.18배(20/63)면 날개폭이 격자의 0.92배라, 맵 그림(키 36·폭
  60px)이 맵 격자(키 36·폭 62px)와 같은 크기가 되는 1/3 이다(전투 키 72·폭 120px, 격자의 1.24·0.97배, 외곽선 4px). 나는 종의
  배율은 무리의 판(`FoePlates` 의 `STACK_TOP_MIN`)과 이웃 겹침이 정한다: 바닥이 y 392(BattleScene `FLY_LIFT`)에 고정이라 커지는
  만큼 위로만 가고, 머리가 y 294 보다 높으면 판이 내려와 그림에 얹힌다. WASP 은 판 밑에 날개가 들어가지 않는 가장 큰 20/n 인
  10/29 다(격자 키의 1.04배, 전투 키 100·폭 104px. 1.18배인 20/51 이면 판이 14px 내려와 날개에 얹히고 이웃과 11px 겹친다).
  NIGHT WISP 은 무리에 나오지 않아(마을 밤의 희귀종) 판 제약이 없고 1/3 이다(키 1.22배·텍셀 1.06배: 시트의 불꽃이 가늘어 키
  1.18배면 텍셀이 격자보다 적다). SPIDER 는 격자가 다리를 등 위로 세운 그림(104x104px)이고 시트는 다리를 벌리고 낮게 앉아(시트
  334x226px) 키로 맞추면 폭 182px 다. 그려진 텍셀로 다른 종처럼 변 1.19배(5/11)면 폭 152px 라 다섯 마리 무리(108px 간격)에서
  이웃 다리와 44px 겹쳐, 텍셀 1.18배(변 1.09배)인 5/12 다(139x94px, 이웃 다리와 31px, 몸통끼리는 떨어짐, 옆 ORC 텍셀의 0.96배).
  FROST MOTH 도 설원 무리의 나는 종이라 WASP 과 같은 10/29 다(격자 키의 1.02배, 전투 키 98·폭 100px. 판은 몸 격자로 읽은 머리
  296 에 놓여 띠가 y 286 까지이고, 20/57 이면 떠오름 꼭대기에서 맨 윗줄 11텍셀이 그 띠 밑에 들어간다). FIRE IMP 은 격자가 날개를
  등 뒤로 접은 그림(100x112px)이고 시트는 날개를 펼쳐(시트 316x278px) 키 1.18배(10/21)면 폭 152px·텍셀 1.64배라, WOLF 처럼
  텍셀 1.43배(변 1.2배)인 4/9 다(141x124px. 다섯 마리 무리에서 날개가 이웃과 33px 겹치고 그 밑의 몸끼리는 떨어짐).
  SALAMANDER 는 격자가 키와 길이가 같은 도마뱀(100x100px)이고 시트는 길고 낮게 엎드려(시트 338x233px) 키 1.18배(1/2)면 폭
  169px 다. 텍셀 1.43배(5/11)면 폭 154px 라 다섯 마리 무리에서 이웃과 46px 겹쳐(꼬리 말림이 옆의 머리 위), SPIDER 처럼 텍셀
  1.2배인 5/12 다(141x97px, 이웃과 33px). GOLDEN SLIME 은 SLIME 시트와 같은 크기로 그려져(같은 배율에서 텍셀 0.99배) SLIME 과
  같은 10/21 이다(키 110px: 물방울 끝이 SLIME 머리보다 5px 위). 나머지 변종 다섯도 원종 시트를 첨부해 같은 크기로 받아 원종의
  배율이다(맵에서 원종 로머와 같은 크기). MAGMA SLIME 은 쉬는 그림 텍셀이 SLIME 과 같아(8366 대 8355) 10/21(키 107·폭 113px,
  SLIME 105·115)이고, 화산 무리에 나와 다섯 마리에서 이웃과 5px 겹치며(SLIME 7) 머리가 y 349(앞줄 357, 뒷줄 333)로 판 한계
  294 아래다. CURSED GOBLIN 은 눈 높이가 같고(172 대 173 sheet px) 팔다리·곤봉이 가늘어 텍셀 0.8배로 5/13(키 102·폭 103px,
  GOBLIN 104·110), SILVER WASP 은 텍셀 0.98배로 10/29(쉴 때 108x106px, WASP 99x103: 날개를 23 sheet px 높이 그림), AURORA
  MOTH 는 텍셀 0.96배로 10/29(키 100·폭 102px, FROST MOTH 98·100), GILDED IMP 은 텍셀 0.97배로 4/9(키 126·폭 139px, FIRE IMP
  124·141)다. 이 넷은 혼자 싸우는 희귀종(`rollPack`, 봉인 강적도)이라 무리의 판·이웃 제약이 없다.
- 새 시트는 패커의 `SHEETS` 한 줄(파일·가로세로 칸 수·프레임 이름, 단색 배경이면 `despill`)과 `sheets.ts` 의 `URLS` 한 줄이다.
  적의 프레임 이름은 `idle idle2 charge attack hurt rage side back` 이고 자세로 쓰려면 `foePoses.ts` 의 `POSED_FOES` 에 한 줄을
  넣는다. 잘린 결과는 `--debug` 의 `<키>-over.png`·`<키>-onion.png` 로 본다. 받은 프레임 중 일부만 쓰면 `only` 에 쓸 프레임을
  적는다(주인공 걷기의 왼쪽 행, 보스의 필드·아이콘. 명령줄 `--only` 는 시트 키를,
  이것은 프레임을 고른다).
- 새 배치의 시트는 패커의 `BATTLES`(전투 4x3, `<지금 이름>-battle.png`)·`MAPS`(맵 7x4, `<지금 이름>-walk.png`)·`WALKS`(서 있는 NPC
  의 앞·뒤·옆 배율. `npc-<id>-motion.png` 7x4 → `<id>Npc`, `npc-<id>-walk.png` 7x3 → `<id>Walk`)에 한 줄씩 넣는다. 네 걸음(4x4)인 열 종(SLIME 셋, KING SLIME,
  말벌 둘, 나방 둘, NIGHT WISP, FLAME DRAKE)은 그 줄에 `MAP_OF_FOUR`(조립한 것은 `OF_FOUR`)를 넣어 읽는다. 예전 여덟 자세 항목(`SHEETS`)은 지우지 않는다: 새 시트가 없는
  쪽(박쥐의 전투)과 배율 맞추기, `sprite-prompt-refs.py` 가 읽는다. 실제로 묶는 표는 둘을 합친 `PACKED` 다.
  - 방향마다 따로 뽑아 조립한 시트는 한 행이 한 방향인 8x3 이다(`MAP_BY_WAY`: 서 있기, 여섯 걸음, 숨 또는 `alert`. WOLF 와 `by_way()` 를
    쓰는 열 종). 게임이 쓰지 않는 칸(숨, 영웅을 알아채지 않는 종의 `alert`)은 `only` 로 뺀다.
  - `scale` 을 빼고 `--only <키>` 로 돌리면 지금 키와 같아지는 배율 후보를 찍고 멈춘다. 아이콘·발 줄·칸은 자동이다. 지금은 GOBLIN
    전투 10/21(키 104px), SLIME 맵 3/8(키 52px, 발 줄 30px), BAT 맵 3/11(키 37px, 발 줄 6px),
    GOBLIN 맵 5/18(키 54px, 발 줄 30px), WOLF 맵은 앞 3/10·뒤 3/14·옆 3/11(키 54·56·54px, 발 줄 24px)이고
    나머지 종의 배율과 키는 `MAPS` 위 주석의 표다. 한 줄의 칸 수가 배치마다 다르니(`sheets.json` 의 `cols`) 칸 위치는 늘 `cols` 로
    계산한다.
  - 둘째 전투 시트는 `MOTIONS` 한 줄이다. 첫 시트와 같은 텍스처·칸·발 줄에 이어 묶고(`more`) 배율은 제 것이다: `blink` 의 키가 첫
    시트의 `idle` 과 같아지는 값을 `scale` 을 빼고 돌려 찾는다. 틀리게 온 칸은 `only` 에서 뺀다. 바닥에 닿은 곤봉은 `follow` 도
    `attack` 처럼 `stand` 가 든다.
  - 받은 시트의 걸음이 틀리면 버리기 전에 조립해 본다. GOBLIN 맵 `goblin-walk.png` 는 받은 `goblin-walk-1.png` 에서 서 있는 몸 하나에
    칸마다 맞는 다리를 받쳐 `scripts/goblin-walk-sheet.py`(3행은 `goblin_walk_side.py`)가 만든다: 받은 그림은 앞·뒤 여섯 걸음 중
    다섯이 같은 발이고 옆은 늘 가까운 다리가 앞이었다. 고치면 이 스크립트 → 패커 `--only goblin` 순으로 돌린다. 앞·뒤·옆의 몸이
    검은 외곽선으로 다리와 나뉘고 한 행의 몸이 1~2px 안에서 같을 때만 통한다.
  - 조립할 수 없는 행은 그 방향만 다시 뽑는다("스프라이트 그림 생성" 절). WOLF 맵 `wolf-walk.png` 는 `scripts/wolf-walk-sheet.py` 가
    셋에서 만든다: 앞은 7x4 로 받은 `wolf-walk-1.png` 을 조립하고, 뒤와 옆은 따로 뽑은 `wolf-walk-back.png`·`wolf-walk-side.png`
    그대로다. 이상한 눈과 워터마크가 찍힌 두 곳은 같은 시트의 다른 칸에 있는 같은 부위로 바꾼다(`MENDS`).
  - 맵 시트는 한 행이 한 지면선을 써서 뛰는 높이가 그림에 남는다(게임의 hop 을 겹치면 두 번 뛴다). 바닥에 닿은 무기가 발로 잡히는
    칸은 `stand` 에 발이 있는 시트 열 범위를 적는다(GOBLIN 의 `attack`). 팔·무기가 흔들려 몸이 좌우로 밀리는 칸은 `head` 에 넣는다.
    날개 때문에 `flat`·`head` 가 다 흔들리는 종은 칸마다 세울 점을 `at`(시트의 열과 발 줄의 행)으로 적고, 한 방향이 다른 크기로
    그려져 왔으면 그 칸들의 배율을 `scales` 에 따로 적는다. 견주는 것은 얼굴이 아니라 몸의 양이다: BAT 의 옆모습은 앞보다 1.25배 크게
    왔지만 날개가 하나만 보여, 귀 높이를 맞춘 3/14 에서는 돌 때마다 줄어 보였다. 날개막을 뺀 몸의 양이 앞과 같은 3/12 다.
  - 4행이 요청과 다른 그림으로 오면 그 칸에 부탁한 이름을 붙이지 않고 쓸 칸만 묶는다(`names`·`only`. BAT 의 4행은 옆 날갯짓의
    되풀이라 날개를 든 둘째 칸만 `alert` 다).
- 프레임을 세우는 기준은 기본이 발(아래 1/8 에서 불투명한 폭의 가운데)이고, `flat` 은 몸 상자 가운데, `head` 는 몸 위 40% 의
  불투명 x 평균이다. `head` 는 발도 몸 상자도 프레임마다 흔들리는 그림에 쓴다(주인공 걷기의 아래·위: 망토가 프레임마다 달리
  펼쳐진다).
- 땅에서 뜬 채 그려진 도약 공격은 그 줄을 `"ground": "row"`(한 줄의 프레임이 한 지면선)로 두고 그 프레임을 `flat`(발이 아니라 몸
  상자 가운데)에 넣는다. WOLF 의 `attack` 은 그려진 대로 10px 뜬다: `ground` 가 없으면 제 가장 낮은 줄(뒷발 하나)에 서서 10px
  내려앉고, `flat` 이 없으면 그 뒷발에 맞춰져 43px 앞으로 밀리고 칸이 240px 폭이 된다(지금 160). 한 지면선을 쓰지 않을
  프레임(WOLF 의 아랫줄 `hurt`·`rage`·`side`·`back`)은 `own` 에 넣는다. 땅에 거의 붙어 그려진 덮치기(FIRE IMP·GILDED IMP 의
  `attack`)는 `ground` 없이 `flat` 만 넣는다(발 기준이면 끌리는 발에 맞춰져 머리가 43px 앞으로 갔다). GOLDEN·MAGMA SLIME 의
  `attack` 도 `flat` 이다(아래 1/8 이 끌리는 꼬리 끝이라 발 기준이면 몸 앞이 쉴 때보다 65·64px 앞, 지금 23·25px. MAGMA SLIME 은
  칸도 260 → 180px).
- 프레임 곁 작은 조각(피격의 땀 표시, 튀는 물방울)은 48px 안이면 그 프레임에 붙는다(`frames_of`). 맵에서 오래 쥐는 그림에 붙은
  연출 표시는 `bare` 로 뗀다: GOLDEN·MAGMA SLIME 의 `side` 는 뛰어오른 채(줄보다 30·41 sheet px 위) 아래에 착지 표시 둘을
  그렸는데, 옆으로 걷는 내내 표시가 발밑에 매달려 보여 표시 없이 제 가장 낮은 줄(땅)에 세운다. 서 있는 NPC 의 처음 시트에서
  SHOP·GUARD `talk` 의 든 손 곁 노란 `!`(게임이 그리지 않는 연출)도 그렇게 뗐다.
- 나는 종은 모든 프레임을 `flat` 에 넣는다: 발을 찾는 아래 1/8 에 날개·침·다리가 들어와 발 기준으로 묶으면 몸통이 튄다(BAT 은
  전투 여섯 프레임 중 넷이 날개라 숨마다 6px·피격 때 16px 옆으로, WASP 은 찌를 때 7px 뒤로). 지면선은 시트가 그린 대로 고른다:
  BAT 은 `ground` 없이 프레임마다 제 가장 낮은 줄에 서고(전투가 나는 종을 그 줄로 매단다, BattleScene `FLY_LIFT`), WASP 은 한
  줄의 몸이 한 높이로 그려져 `"ground": "row"` 다(없으면 찌를 때 몸이 7px 가라앉고 맵의 옆 그림 머리가 8px 내려간다). NIGHT
  WISP 도 `"ground": "row"` 이고 옆 그림도 제 줄 지면선에 둔다(맵에서 5px 뜨지만 얼굴이 앞 그림과 2px 안, `own` 이면 3px 아래).
  FROST MOTH 도 `"ground": "row"` 다(그 줄에서 `idle2`·`charge`·`attack` 의 눈이 2 sheet px 안이고, 날개를 든 `idle` 은 22 위라
  숨마다 8px 오르내린다. 제 줄이면 넷이 40 갈리고 맵의 옆 얼굴이 앞보다 45 아래였다). SILVER WASP·AURORA MOTH 도 원종처럼 모든
  프레임 `flat` 에 `"ground": "row"` 다(SILVER WASP 은 발 기준이면 숨마다 눈이 17px 옆으로 갔고, AURORA MOTH 는 제 줄이면 맵의
  옆 얼굴이 앞보다 46 아래였다. 그 줄에서는 8 위).
- 다리를 벌린 SPIDER 도 모든 프레임을 `flat` 에 넣는다: 발 기준이면 앞다리를 든 `charge` 가 땅에 남은 뒷다리에 맞춰져 몸이
  영웅 쪽으로 17px 가고(격노 `rage` 는 28px) 칸이 220px 폭이었다(지금 160, 몸은 4px 안).
- 단색 배경 시트는 `"despill": True`(또는 0..1 몫)를 켠다: 키로 지우면 외곽선과 배경이 섞인 테두리에 배경색이 남는다(SLIME
  테두리 텍셀의 33% 가 자홍, GOBLIN 49% 가 파랑, 주인공 걷기 시트는 눈 바닥에서 초록 테). 켜면 `load()` 가 빈 곳에서 받은 시트
  2px 안만 배경의 키 채널(초록 G, 파랑 B, 자홍 R·B)을 내리고 알파는 그대로 둔다(Field·Icon 도 따라간다). 지금 켠 시트는
  `heroWalk`·`farmerWalk`·`fisherWalk`·`travelerWalk`·`slime`·`goldSlime`·`magmaSlime`·`goblin`·`cursedGoblin`·`bat`·`wasp`·
  `silverWasp`·`wolf`·`spider`·`orc`·`wisp`·`iceGolem`·`frostMoth`·`auroraMoth`·`yeti`·`fireImp`·`gildedImp`·`salamander`·
  `troll`·`mossGolem`·`flameDrake`·`elderNpc`·`shopNpc`·`guardNpc`·`hunterNpc`·`gamblerNpc`·`arenaNpc`·`blacksmithNpc`·`peddlerNpc` 와 그 여덟의 `<id>Walk` 다(주인공·KING SLIME 은 제
  알파가 있어 키잉을 안 거친다. 아래의 서 있는 NPC 수치는 처음 네 칸 시트의 것이고, 새 시트 16장도 배경색이 남은 테두리가 모두 0 이다). 배경과 같은 계열의 외곽선(파랑 배경의 남색)은 그 2px 가 검정이 되니 켜기 전·후로 키 색이 남은
  테두리 텍셀 수와 몸·외곽선 색을 견준다(GOBLIN·ORC 는 바깥 외곽선만 바뀌었고, MAGMA SLIME 의 외곽선은 (9, 2, 55) → (9, 2, 9),
  GILDED IMP 은 (1, 1, 39) → (1, 1, 1), 서 있는 NPC 는 ELDER (4, 53, 4) → (4, 5, 4), SHOP (2, 36, 1) → (2, 2, 1), GUARD (4, 54, 3) → (4,
  5, 3), HUNTER (68, 7, 67) → (11, 7, 10), GAMBLER (63, 3, 62) → (8, 3, 7), ARENA (72, 5, 70) → (11, 5, 9), BLACKSMITH (73, 6, 74)
  → (8, 6, 8), PEDDLER (72, 5, 69) → (12, 5, 9) 이다. 초록 배경의 주인공 걷기 시트는 테두리 7227 텍셀 중 763 → 0, 마을 사람 셋의 걷기는
  0 이 남고(수치는 패커의 각 항목 위 주석), ELDER 는 17233 중 5682 → 0, SHOP 은 14183 중 4853 → 0, GUARD 는
  23718 중 9052 → 0, BAT 은 8873 중 506 → 2, WASP 은 12443 중 662 → 5, SILVER WASP 은 12789 중 505 → 4, WOLF 는 12204 중 2030 → 2,
  SPIDER 는 36207 중 7460 → 0, NIGHT WISP 은 34346 중 4081 → 0, FROST MOTH 는 32874 중 6839 → 0, AURORA MOTH 는 28643 중 5162 → 0,
  YETI 는 23886 중 3680 → 0, FIRE IMP 은 40105 중 9316 → 0, SALAMANDER 는 32417 중 7553 → 0, CURSED GOBLIN 은 30204 중 6208 → 0,
  FLAME DRAKE 는 44926 중 8920 → 0, 파랑 배경의 TROLL KING 은 32137 중 14393 → 0, MOSS GOLEM 은 28043 중 13063 → 0,
  자홍 배경의 GLACIER GOLEM 은 34879 중 11000 → 0, HUNTER 는 7662 → 0, GAMBLER 는 22564 중 9933
  → 0, ARENA 는 17264 중 7814 → 0, BLACKSMITH 는 18559 중 11943 → 0, PEDDLER 는 15107 중 6529 → 0, 파랑 배경의 GOLDEN SLIME 은
  16993 중 4127 → 0, MAGMA SLIME 은 17580 중 4387 → 0, GILDED IMP 은 36077 중 11248 → 0 이고
  송곳니·눈·날개·불꽃·얼음·털·금빛·민트·청록 색과 마을 사람·서 있는 NPC 의 옷·머리·장신구 색은 그대로다. 가장 많이 바뀐 것은
  GAMBLER 의 보라 68217 sheet px 중 41·분홍 17296 중 56 이 바깥 테두리에서 회색이 된 것이고, PEDDLER 는 물약 2380 px 중 57(유리
  가장자리의 22 는 회색)·두건 59031 중 7 이다). 2px 보다 안쪽에 남은 배경색 덩어리에는 닿지 않는다(눈에 띄던 시트에는 아래의
  `key_hue` 를 켰다. 어둡고 작아 둔 것은 CURSED GOBLIN 전투 시트 8텍셀: 팔과 몸 사이, MAGMA SLIME 은 시트에 그려진 파란 점. 서 있는 NPC 는 ELDER 133·SHOP 12·HUNTER
  44 sheet px: 머리칼 틈·손·활 곁의 1~22px 점. ARENA 안쪽의 망토 안감 보라 58텍셀,
  BLACKSMITH 의 머리칼 자두색 69 sheet px, PEDDLER 왼뺨 곁 머리칼의 진홍 40 sheet px 는 배경이 아니라 시트 색이다). 주인공 걷기
  시트의 옵션을 바꾸면 `hero-regions.py` 도 다시 돌린다(`drawn()` 이 같은 값으로 읽는다).
- despill 이 닿지 않는 곳은 시트마다 켜는 옵션 둘로 고친다. 둘 다 그 시트에서 잰 임계로, 고칠 것이 있는 시트에만 켠다(근거는
  패커 `smudges`·`refilled` 위 주석과 그 시트 항목 위 주석). NPC 셋의 것은 처음 시트 항목에만 있다: 지금 묶는
  조립한 시트에서는 켜나 안 켜나 8단계 넘게 바뀌는 텍셀이 0 이라 켜지 않았다.
  - `key_hue`(몫): 생성기가 그림 안쪽(빈 곳에서 3~15 sheet px)에 남긴 배경색 얼룩을 통째로 지운다(`smudges()`: 키 채널이 다른
    채널보다 그 몫 넘게 큰 px 가 씨앗, 그 절반 넘는 이웃이 한 얼룩, 둘레 3px 의 키 색·반투명 px 까지). GUARD(0.1)의 `talk` 투구
    오른쪽 짙은 올리브 7텍셀과 다리 사이 3·창 곁 2텍셀이 그것이다: despill 처럼 키 색만 빼면 짙은 회색 혹이, 씨앗만 지우면 더
    어두운 가운데와 둘레 고리가 남았다. 지운 것은 2655 sheet px, 묶은 뒤 초록이 10단계 넘는 텍셀은 0 이다. 그림의 고유색에 키 색
    계열이 없는 시트에만 켠다(있으면 그 색도 지운다. GUARD 의 빨강·강철 파랑·금·살색·은에는 없다). 몬스터는 WOLF·WASP·FROST MOTH·
    YETI·FIRE IMP·GLACIER GOLEM·FLAME DRAKE 가 0.1, SILVER WASP 이 0.15 다(0.1 이면 `hurt` 의 노란 표시 외곽선이 뚫린다). 몬스터의 이 값이나
    `despill` 을 바꾸면 그 종의 컷(`battle-cuts.py <키>`)과 처음 시트에서 조립한 맵 시트(`<종>-walk-sheet.py` 등)도 다시 만든다.
  - `refill`(RGB 거리): 키는 배경과의 거리만 보므로 배경에 가까운 고유색도 뚫는다. GAMBLER(0.25, 자홍 배경)의 보라 홍채((220,
    76, 208), 배경에서 0.35)는 눈마다 2~4텍셀이 74~95% 불투명으로 묶였고 despill 이 그 둘레를 회색((94, 75, 90))으로 바꿨다. 빈
    곳과 이어지지 않고 배경에서 그 거리 안의 px 가 하나도 없는 키 구멍을 그린 색 그대로 되돌린다(`refilled()`: 홍채·브로치 보석·
    물약 분홍·모자 띠 2015 sheet px, 묶은 뒤 그 눈은 (175, 56, 172)). 임계는 그 시트의 진짜 틈(머리칼 사이 0.004~0.034, 곱슬과
    코르크 사이 0.157~0.194)과 고유색(0.295 이상) 사이에서 고른다. PEDDLER(0.35, 자홍 배경)의 물약은 자홍과 같은 색상((197, 68,
    141), 배경에서 0.40~0.50)이라 키가 프레임마다 1027~1054 px 중 158~288 을 덜어 내, despill 만으로는 물약 너머로 바닥이
    비쳤다(프레임마다 1~7텍셀이 알파 250 미만). 586 px(물약 583)를 되돌려 묶은 물약 텍셀이 모두 불투명이다. 임계는 틈(blink 의
    머리칼 0.314, 두건 매듭 0.210)과 물약(0.396 이상) 사이다. `key_hue` 는 물약까지 지워 켜지 않는다.
  - 두 옵션을 안 켠 시트의 결과는 그대로다: 두 옵션이 든 패커로 저장소 밖 사본에서 `--only` 없이 모든 시트를 다시
    묶었더니(2026-12-16) png 82장이 저장소의 것과 바이트까지 같았다(`sheets.json` 은 키 순서만 다르다).
- `outline`(몫)은 줄이기 뒤 외곽 텍셀(투명 이웃이 있는 불투명 텍셀)의 색을 그 칸 아래 가장 어두운 원본 px 로 옮긴다(`outlined()`, 근거는
  그 위 주석. 결정, 2026-12-30). 서 있는 NPC 의 `<id>Npc`·`<id>Walk` 열여섯에만 켠다(몫 1): 맵 크기에서
  외곽선이 1텍셀이라 줄이기가 안쪽 색과 섞었고, 따로 뽑아 외곽선이 더 가는 뒤·옆은 돌 때마다 외곽선이 옅어졌다(외곽 텍셀 평균 밝기 서기·앞
  14~34, 뒤 40~74, 옆 16~45 → 1~5, 6~13, 2~7).
  - 외곽선이 갈색으로 그려진 곳(ARENA 의 뒤)은 색상을 지키며 밝기 `INK` 까지 내린다. 폭이 네 텍셀 미만인 곳(창·지팡이·활과 시위·물약
    병목·머리칼 끝)은 몫을 `THIN`(절반)으로 줄인다: 다 옮기면 GAMBLER 옆모습의 병목이 검은 십자로 보였다. 알파는 그대로라 그림이
    굵어지지 않는다.
  - 마을 사람 셋의 걷기는 외곽 텍셀이 이미 7~12 라 켜지 않는다. 새 시트는 서기와 걷기의 외곽 텍셀 밝기를 견줘 보고 켠다.
- 전투: 프레임은 격자 굽기 뒤(`bakeSheets`) `<키>@hd`·`<키>@hd-<자세>` 자리에 들어간다. 텍스처는 해상도 2(`hiRes`:
  `source.resolution` 2 와 절반 크기의 프레임)라 2배로 그리는 전투 코드가 손대지 않고 1텍셀을 1px 로 그린다. 몸 격자
  (`<키>@body`·`@body-<자세>`)도 프레임에서 같이 구워 `footingOf` 와 statusFx 가 읽는다. 새 일반 몬스터 시트를 넣을 때 그 종이
  `art/monsters.ts` 의 `BATTLE_BODIES` 에 없으면 격자의 `<키>@body` 굽기 한 줄(`bakeMonsters`)과 함께 그 목록에 넣는다: 시트가
  불리면 `putFighter` 가 덮고, 전투 시트만 실패해도(맵 시트는 불려 `<키>` 가 크기·배율이 다른 맵 칸일 때) 격자 그림과 몸이
  맞는다. 지금 시트 종은 모두 그 목록에 있다(WASP·SILVER WASP·SPIDER·ORC·NIGHT WISP·FROST MOTH·AURORA MOTH·YETI·FIRE IMP·
  GILDED IMP·SALAMANDER 는 맵 격자를 `<키>@body` 로 한 번 더 굽는다. WASP 은 없을 때 전투에서 10px 떴다).
  `sheets.ts` 의 `sheetBody`(`<키>@hd` 와 `<키>@body` 가 둘 다 시트로 구워진 키만 참)는 그 줄이 빠진 종이 시트를 받았을 때
  `battleHd.ts` 의 `battleSource` 가 시트 몸을 읽게 하는 보조다. 전투원 텍스처의 크기는 `frame.cutWidth` 가 아니라
  `realWidth`·`sprite.width` 로 읽는다(실제 사례: 처치 시트가 몸보다 130px 위에 떴다).
- 주인공: 전투는 `SHEET_HERO`(BattleScene `heroPose`: 웅크림·달리기·주먹·차기·물러서기·피격·넘어짐·쓰러짐), 필드는 `heroWalk`
  (네 방향 걷기 시트, 방향마다 서 있기 `down0`·`up0`·`right0` 과 걷기 1~6, 12fps)다(`sheets.ts` 의 `FIELD_WALKS`, `sceneCommon` 의
  `createWalkAnimations`·`heroIdleTexture`·`setHeroBody`, 발은 칸 가운데에서 30px 아래). 12fps 는 두 걸음 0.5초로 예전 4걸음
  8fps 와 같은 보폭 시간이다(8fps 면 0.75초에 180px 를 가 발이 미끄러졌다). 걷기 시트의 영역 지도가 있으면
  그것을 쓰고, 없으면 `heroField` 로 돈다(`sheetLooks.ts` 의 `setWalkDressed`).
- 주인공 전투의 사이 컷 열(`battleBends.ts` 의 `HERO_CUTS`)도 "적 자세" 절처럼 조립한 컷이 먼저고 휜 컷이 대신한다. 박자마다 칸의 줄을
  `heroPlay(칸, ms)` 로 틀고(`HERO_WIND_UP`·`HERO_HOME`), 쉴 때의 숨(`HERO_BREATH`)은 `syncHero` 가 고른다. 새 자세를 넣을 때
  `setTexture` 를 직접 부르지 않는다: 다음 프레임에 `syncHero` 가 되돌린다. 쉬는 그림은 `HERO_REST_WAIT_MS` 뒤에 입고,
  고른 행동이 곧 시작하면 `HERO_KEPT_MS` 까지 마지막 칸을 쥔다(`battleIdle.ts` 의 `heroKeeps`. 그 사이 숨 칸이 한두 프레임 끼었다).
- 걷기 시트 `hero-walk.png` 는 받은 세 장(`hero-walk-1.png`·`-2.png`·`-3.png`, 원본 그대로)에서 칸을 골라 `scripts/hero-walk-sheet.py`
  가 조립한 것이다(사용자 요청, 2026-12-27). 세 장 모두 첫 줄 뒤쪽 칸이 뒷모습으로 왔고 앞 칸들은 같은 발이라 한 장으로는 걸음이
  안 된다. 칸은 그 스크립트의 `PICKS` 표에 있다: 아래는 한 걸음의 세 칸과 그 칸의 목 아래를 뒤집은 세 칸, 위는 두 걸음 다 그려진
  칸, 오른쪽은 세 장에서 칸 사이 상체 변화가 가장 적은 조합이다. 칸을 바꾸면 이 스크립트 → 패커 `--only heroWalk` →
  `hero-regions.py`(약 50초) 순으로 돌린다.
  - 걸음은 고른 칸 그대로가 아니라 그 부위로 다시 짠다(`scripts/hero_walk_steps.py`, 사용자 지적, 2026-12-28). 받은 옆 여섯 칸은 발을
    세 번 딛고(1·3·5칸) 먼 다리로 버티는 칸이 없어 절뚝였고, 먼 쪽 주먹이 늘 앞에 있었다. 지금은 착지·밀기·뜸을 다리를 바꿔 두
    번 돌고 팔이 다리와 반대로 흔들린다. 앞은 팔을 발 딛는 칸에 맞추고, 앞·뒤 모두 딛을 때 몸이 1~2px 내려앉는다. 옆과 뒤는
    여섯 칸이 한 머리를 쓴다(칸마다 새로 그린 머리는 걸을 때 어른거린다).
  - 먼 쪽 팔다리는 그늘지게 칠한다(`FAR_SHADE`·`SLEEVE_SHADE`). 금테에 닿은 갈색은 `hero-regions.py` 가 가죽으로 봐서 주먹이 외형
    하나에서 보라색이 됐다. 걸음을 고치면 디딘 발이 한 칸에 20px 쯤 뒤로 가는지 재고 은발 외형으로도 본다.
- `heroField` 의 아래·위 걷기(`FIRST_WALKS`, 걷기 시트를 못 쓸 때): `hero.png` 는 아래 네 칸이 모두 같은 발을 내밀어 다리가 바뀌지 않았고, 위는 같은
  발이 세 번 나오며 머리가 칸마다 5px 튀었다. 그래서 둘째 걸음은 첫 걸음의 목 아래(`NECK_ROW`)를 좌우로 뒤집은 칸(이름 끝 `~`)이고
  아래·위 칸은 머리를 칸 가운데에 맞춘다(`walkFrame`). 시트를 바꾸면 `NECK_ROW` 의 이음매를 다시 본다.
- 걷기 시트는 7x4(위에서부터 아래·위·오른쪽·왼쪽, 행마다 서 있기와 6걸음)이다. 패커는 아래·위·오른쪽만 묶고(`only`) 왼쪽은
  오른쪽을 뒤집는다: 받은 왼쪽 행은 키가 5% 크고(226 대 215 sheet px) 발을 허리까지 차올린다. 앞모습의 서 있는 키가 221 sheet px
  라 10/31 로 묶는다(맵에서 앞 71·뒤 66·옆 69px, `heroField` 는 69·67·65). 아래·위는 `head`, 오른쪽은 `flat` 이다: 한 행에서
  머리가 좌우로 아래 0.2·위 0.3·달리기 1.4px 움직인다(패커 `WALK` 위 주석).
- 맵 주인공 텍스처는 모두 한 크기(불린 시트 칸의 큰 변, 둘 다면 80x100, 걷기 시트만이면 70x100)로 굽는다(프레임 폭이 다르면
  걷는 중 히트박스가 어긋난다). 걷기 시트가 안 불리거나, 외형을 입힐 수 없거나(영역 지도가 없음), 묶인 프레임이 `FIELD_WALKS`
  가 부르는 것을 다 갖지 않으면 `heroField`(첫 시트를 맵 크기로: 아래·위 걷기, 옆은 달리기 `run`, 옆 서 있기 `atk0`)로 돈다.
  `heroField` 만 막히면 걷기 시트만, 둘 다 막히면 격자다. 시트 주인공에는 장비 겹쳐 그리기, 기울기·찌그러짐 tween, soulFx 를
  쓰지 않고(프레임이 곧 자세다), 상태 시트가 떠 있는 동안은 프레임을 바꾸지 않는다.
- 주인공 외형(`src/sheetLooks.ts`): `bakeHero` 가 `frameOf` 로 자른 프레임을 다시 칠해 같은 키에 제자리로 굽는다(`put`). 칠할 곳은
  영역 지도(`src/assets/heroRegions/`: 머리·갑옷·가죽·바지·망토와 그 몫)이고, OKLab 에서 밝기·채도는 BLUE 와 외형 색의
  차이만큼, 색상은 시트가 그린 색에서 외형 색으로 옮겨 명암을 지킨다(색상까지 BLUE 기준이던 때는 시트의 갈색이 BLUE 의 갈색과 22°
  달라 금발이 연두색이었다). 머리 안의 주황 빛점은 피부·금색과 색이 겹쳐 `glints()` 가 색의 세기와 둘레로 가른다: 빠지면 흰·검은
  머리에 주황 점으로 남는다(`tests/unit/heroLooks` 가 본다). 주인공 시트(걷기 시트 포함)를 다시 묶으면 `scripts/hero-regions.py` 를 돌리고 `regions.json` 에 biome 을 건다(`--check`
  는 값으로 견준다. 어긋난 프레임은 원래 색이고 dev 는 console.error). `heroWalk` 는 전투 짝 프레임이 없어 받은 원본에서 직접
  분류해 패커의 줄이기대로 내리고(10/31 이면 31 sheet px 를 10텍셀로), 조금 밝게 온 머리 색(`MATCHED`, `regions.json` 의
  `heroWalk.colours`: 전투와 OKLab 0.014 차이)을 전투 시트 색으로 옮긴다(BLUE 에서도).
  타이틀 카드·외형 고르기는 `sheetLookPicture`(지도가 없으면 격자)다.
- 마을 사람(`src/villagerSheets.ts`, `ui/Villagers.ts`): FARMER·FISHER·TRAVELER 는 `<who>-walk-ways.png`(7x3, 행은 아래·위·오른쪽,
  열은 서 있기와 6걸음)를 프레임마다 텍스처 `<who>Walk-<프레임>` 으로 굽는다(`bakeVillagerSheets`). 왼쪽은 오른쪽을 뒤집는다
  (`sheetWalk`: 묶인 옆 행은 제 쪽에, 없는 쪽은 뒤집어서). 시트는 `scripts/<who>-walk-sheet.py` 가 받은 그림에서 조립한다: 고치면
  이 스크립트 → 패커 `--only <who>Walk` 순으로 돌린다.
- 걷는 속도는 사람마다 다르다(`WALK_FRAMES`, 60Hz 프레임 수): 보폭이 큰 FARMER·TRAVELER 는 그림 한 장에 8프레임, FISHER 는 7프레임이다.
  48px/s 에서 옆걸음의 디딘 발이 한 걸음에 몸이 간 만큼 뒤로 가는 값이다(표는 그 상수 위 주석). 걷기는 발이 엇갈리는
  그림(`FIRST_STEP`)에서 시작하고, 서기 직전 `LAST_STEP_MS` 안에는 그림을 바꾸지 않는다(한두 프레임짜리 그림이 서기 앞에 끼었다).
- 맵 키는 FARMER 앞 59·뒤 57·옆 58px, FISHER 57px, TRAVELER 59px 다(주인공 71px). 방향마다 다른 크기로 그려져 와서 배율을 따로
  준다(`scales`): FARMER 7/36·뒤 7/24, FISHER 2/7·옆 7/37, TRAVELER 7/36. 칸은 42x84·56x84·56x84(`step` 14)이고 발 줄은 셋 다 칸
  가운데에서 28px 아래(`feet` 28, 격자 마을 사람의 발 줄·그림자 자리 `VILLAGER_FEET`)다. 게임은 sprite 의 originY 를 칸 높이와
  `foot` 으로 정해 칸이 달라도 발이 그 줄에 선다. 한 행의 일곱 칸은 머리가 한 그림이라 걸을 때 좌우로 0.3px 안이고 발을 디딜 때
  1px 내려앉는다.
- 시트가 안 불리거나 걷는 프레임이 하나라도 모자란 사람은 격자 그림(`art/npcs.ts` 의 `villager-<who>-<down|up|side>-<idle|0|1>`,
  두 걸음 200ms) 전부로 돈다(`villagerWalk`: 시트 프레임과 격자를 섞으면 돌 때마다 크기·그림체가 바뀐다). 확인은 아래 주인공과
  같은 하네스 방법으로 그 시트의 `.png` 를 막는다. 겹침을 재는 몸 상자(`Villagers.ts` 의 `BODY_H`)는 시트의 흐린
  가장자리(y −31..+29)까지 넣어 58 → 64 다(TRAVELER 구역에서 이름표 곁 두 칸이 빠져 갈 수 있는 칸이 64 → 62). 이름표 `LABEL_DY`
  48 은 그대로다(이름표 아래 끝 −35, 그림 꼭대기 −32). 새 마을 사람의 걷기 시트는 패커 `SHEETS` 한 줄과 `villagerSheets.ts` 의
  `URLS` 한 줄(키는 `VillagerKey`)이다.
- 서 있는 NPC(`src/npcSheets.ts`, TownScene `addNpc`, 필드의 `ui/Peddler.ts`): 마을의 ELDER·SHOP·GUARD·HUNTER·GAMBLER·ARENA·
  BLACKSMITH 와 필드의 PEDDLER 는 시트가 둘이다: 서 있는 `npc-<id>-motion.png`(7x4: 숨·깜빡임 / 말하기 / 고유 동작 / 옆·뒤. 4행은
  아직 안 묶는다)를 `<id>Npc` 로, 걷기 `npc-<id>-walk.png`(7x3: 앞·뒤·왼쪽, 행마다 서 있기와 6걸음)를 `<id>Walk` 로 묶어 프레임마다
  텍스처 하나로 굽는다(`bakeNpcSheets`). 두 시트는 `scripts/npc-stand-sheets.py`·`npc-walk-sheets.py` 가 조립한다: 고치면 이
  스크립트 → 패커 `--only <id>Npc,<id>Walk` 순으로 돌린다. 처음 네 칸 시트(`npc-<id>.png`)는 조립과 배율의 바탕이라 남긴다.
  움직임은 `NpcLife` 가 씬 update 에서 `setTexture` 만 바꿔 낸다: 대화 때 영웅 쪽으로 뒤집은 flipX 는 그대로이고, F2 편집기가
  옮기는 것도 같은 sprite 라 옮긴 자리에서 이어 움직인다.
- 배율은 맵 키가 격자의 키가 되는 값이고, `step` 은 발 줄(칸 가운데에서 28px 아래, 격자 NPC 의 그림자 자리
  `NPC_FEET`)이 시트 px 정수에 오게 고른다. 서 있는 시트의 배율은 처음 시트의 것 그대로이고(`keeper_stand`), 걷기는 방향마다
  다른 크기로 그려져 와서 셋을 따로 준다(`WALKS`, `keeper_walk`). 게임은 sprite 의 originY 를 칸 높이와 `foot` 으로 정해(`sheetLook`) 칸이 달라도 발과
  그림자(`addGroundShadow` 40x16)가 격자 때 자리에 선다. 그림 꼭대기도 격자와 1px 안이다(머리 위 이름표가 있는 GUARD 는 이름표
  아래 끝까지 3~4px, 격자는 4px). 수치는 패커의 각 항목 위 주석이다:

  | NPC | 서 있는 배율 | 칸 | 걷기 배율(앞·뒤·옆) | 걷기 칸 | 맵 키: 서 있기·앞·뒤·옆(격자) |
  | --- | --- | --- | --- | --- | --- |
  | ELDER | 2/13 | 56x64 | 8/47·4/21·4/23 | 48x72 | 58·58·58·57 (58) |
  | SHOP | 2/15 | 44x64 | 1/6·8/43·8/47 | 56x72 | 57·57·56·57 (56) |
  | GUARD | 8/61 | 56x72 | 8/45·1/5·2/11 | 56x72 | 60·60·60·60 (60) |
  | HUNTER | 2/13 | 72x64 | 2/13·4/21·2/13 | 56x72 | 58·58·58·58 (58) |
  | GAMBLER | 8/61 | 56x72 | 8/45·1/5·1/6 | 56x72 | 60·60·60·61 (60) |
  | ARENA | 8/57 | 48x72 | 8/47·4/21·8/47 | 56x72 | 58·58·57·57 (58) |
  | BLACKSMITH | 4/29 | 60x64 | 8/49·2/11·8/47 | 56x72 | 56·55·55·56 (56) |
  | PEDDLER | 8/53 | 56x72 | 1/6·8/43·8/47 | 48x72 | 56·57·56·56 (56) |

- 세우는 기준은 둘 다 시트 칸의 가운데(`at`)다: 조립할 때 몸을 칸 가운데에 두어, 발·몸 상자·머리로 다시 맞추면 들거나 기울인 물건이
  몸을 3px 까지 옆으로 끌었다. 걷는 한 행의 머리는 좌우로 0.3px 안이고 발을 디딜 때 1px 내려앉는다.
- 숨: `idle fall idle2 rise`(오가는 칸이 반 숨의 1/3)를 번갈아 보인다(한 숨 3.6~4.4초, 평균 4초로 분당 15번, 전투원 `idleBob` 의
  영웅 2.8초·적 3.4초 이상보다 느리다). 길이와 시작점은 마을 목록 순번의 황금비 걸음(`breathOf`)이라 NPC 마다 달라 일곱이 함께
  들썩이지 않는다(처음 60초 동안 일곱이 같은 반에 있는 때가 없다, 단위 테스트). PEDDLER 는 마을에 서지 않지만 일곱 다음
  순번(`PEDDLER_BREATH` 7)으로 제 숨을 쉰다.
- 깜빡임: 2.5~6초(`BLINK_GAP_*`) 간격으로 `blinkHalf`(50ms) `blink`(150ms, `BLINK_MS`) `blinkHalf` 이고, 내쉰 숨에서는 그 자세로
  그린 `blink2` 다. 숨이 바뀌는 순간에서 앞뒤 100ms(`BLINK_CLEAR_MS`) 안에는 두지 않는다(`blinkAt`).
- 말하기: 대화창(`DialogueBox`)의 이름표(`speaker()`)가 그 NPC 의 라벨이면 글이 찍히는 동안(`isTyping()`) 손을 든 채 입만
  0.1초(`MOUTH_MS`)마다 바꾼다(`talkFrame`). 손짓은 입을 다문 칸에서만 바꾸고, 글이 끝나면 입을 다물고 `HUSH_MS` 뒤 손을 내린다.
  입 모양은 글이 언제 끝나든 제 시간을 채운다(자르면 16~33ms 짜리 칸이 끼었다). 다음 쪽은 다문 입에서 잇는다(`talkOn`).
  SHOP·GAMBLER·BLACKSMITH 는 Z 로 대화창이 아니라 패널이 열려 말하기가 나오지 않는다(패널이 맵을 덮는다).
- 고유 동작(`act0..6`)은 14~34초에 한 번이고 칸별 시간은 `src/npcMotion.ts` 의 `ACTS` 다. 말을 걸면 끊기고, 하는 동안에는 걷지 않는다.
  걷기와 고유 동작은 숨을 들이쉰 `idle` 에 100ms 넘게 있었을 때만 시작한다(`NpcLife.rested`): 내쉰 칸에서 바로 걸으면 머리가 한
  프레임에 1.5px 튀었다. 끝나면 들이쉰 자세에서 다시 시작한다.
- OS 의 동작 줄이기(`prefers-reduced-motion`)면 숨·깜빡임·고유 동작·걷기 없이 `idle` 로 서고 말할 때 `talk` 한 장만 보인다(전투원
  `idleBob` 과 같다).
- 시트가 안 불리거나 네 칸 중 하나라도 없는 NPC 는 격자 `npc-<id>`(`art/npcs.ts`) 하나로 가만히 선다(그 NPC 만, all or nothing).
  확인은 마을 사람과 같은 하네스 방법으로 `<id>Npc.png` 를 막는다(모두 막으면 일곱 다 격자, 하나만 막으면 그것만). 텍스처 폭으로
  재는 곳은 없다(그림자는 고정 크기, 대화는 `talkSpots` 거리). `<id>Walk.png` 만 막으면 시트로 서서
  숨만 쉬고 걷지 않는다. 새 서 있는 NPC 는 패커 `SHEETS`(처음 시트의 배율)·`WALKS` 한 줄, `npcSheets.ts` 의 `NpcId`·`URLS`·`WALK_URLS` 와
  `npcMotion.ts` 의 `ACTS` 한 줄씩이다.
- 필드의 PEDDLER(`ui/Peddler.ts`)도 같은 `npcLook`·`NpcLife`(씬마다 하나)로 선다. 부딪히는 몸(`staticSprite`, 발 40x28, 선
  자리에서 2px 아래부터, 걸으면 따라간다)은 `displayOrigin` 에서 잰 offset 이라 시트(칸이 다른 서기와 걷기)든 격자(64x64)든 같은 자리이고, 발밑
  그림자는 마을처럼 `NPC_FEET` 에 둔다. 말을 걸면 마을처럼 영웅 쪽으로 돌고 대화가 끝나도 그대로 둔다. 시트가 격자와 좌우
  반대로(물약이 왼쪽, 짐이 오른쪽) 그려져 왼쪽을 보므로, 시트는 영웅이 오른쪽에 있을 때·격자는 왼쪽에 있을 때 뒤집는다(마을의
  `player.x < npc.x` 를 그대로 쓰면 시트가 등을 돌린다). 시트의 부츠는 두 부츠 사이 기준 가운데에서 1.2~1.4px 왼쪽이라 뒤집으면
  2~3px 옮겨지지만 그림자 안이라 둔다(결정). 격자로 도는지는 `peddlerNpc.png` 를 막아 본다.
- 서 있는 NPC 의 걷기(`src/npcWalk.ts` 의 `NpcStrolls`, 갈 수 있는 자리는 `src/strollGround.ts`): 여덟 모두 제자리에서 5~12초 서
  있다가 한두 타일을 걸어갔다 온다. PEDDLER 는 한 타일이고(화산은 위로는 못 간다), 동굴에서는 오른쪽으로 걷지 않는다(입장 화면에서
  이름표가 터치 MENU 원판 밑에 들어갔다). 저장하지 않는다.
  - 48px/s(`STROLL_SPEED`)에 그림 한 장이 60Hz 8프레임(133ms)이고 오른쪽은 왼쪽을 뒤집는다. 옆에서 디딘 발이 한 걸음에 17~22px 뒤로
    간다(몸은 19.2px). 마을 사람처럼 발이 엇갈리는 그림에서 떠나고 서기 직전 50ms 에는 그림을 바꾸지 않는다. 걷기 시트가 안
    불리거나 격자로 도는 NPC 는 걷지 않는다.
  - HUNTER 의 옆 걷기는 옆모습이 아니라 반쯤 왼쪽을 보고 선 몸에 다리만 번갈아 걷는다(옆 그림을 받지 못했다). 좌우를 막으면 갈 곳이
    한 타일 아래 하나뿐이라 좌우로도 걷게 둔다(결정).
  - 영웅이 대화 반경 + `HEED_REACH` 안이면 멈춰 영웅 쪽을 보고, 제자리에 영웅이 오면 돌아온다. 패널·대화·페이드·동작 줄이기면
    서 있고, F2 편집기를 열면 제자리로 간다.
  - Z 는 마을 NPC 의 제자리와 지금 자리 둘 다에서, PEDDLER 는 지금 자리에서만 받는다. 이름표·Z 칩·그림자·몸이 같이 움직인다
    (`addReachCue` 는 칩 자리를 매 프레임 이름표에서 잰다).
  - 영웅 쪽으로 돌리는 것은 `npcSheets.ts` 의 `turnTo` 하나다: 시트는 왼쪽, 격자는 오른쪽을 보고 그려져 뒤집는 때가 반대다.
  - 마을에 지점·이름표·건물을 더하면 `keeperStands` 가 갈 곳을 다시 고르니, 일곱이 아직 걷는지와 마을 사람이 갈 수 있는 칸(지금
    FARMER 32·FISHER 24·TRAVELER 19)을 본다. 필드 러너는 PEDDLER 의 제자리만 벽으로 본다(걸어 나온 동안 겹칠 수 있다).
- 대화창 곁의 얼굴과 패널에 서는 가게 주인(대장간, 상점 2쪽)은 `src/ui/speakerFace.ts` 가 그리고, 그림은 `scripts/pack-faces.py` 가 NPC·마을 사람 시트에서 묶는다
  (`src/assets/faces/`). 시트를 다시 조립하면 이 스크립트도 돌린다. 새로 말하는 사람은 `FACES` 와 `GROUND_OF` 에 한 줄씩이고, 말하기·눈 감기 칸이 없는
  마을 사람은 `PAINT` 에 입과 눈의 자리를 적는다. 게임 중에 늦게 받는 큰 그림은 `<img>` 를 바로 `addImage` 하지 말고 `createImageBitmap` 을 거쳐
  캔버스로 올린다(한 프레임에 32ms 가 4ms 로 줄었다).
- 마을 사람·서 있는 NPC 시트의 외곽 링 소실("외곽 링 소실" 절의 정의, 그려지는 마을 타일 색 위, 밤은 그림·바닥 모두
  `NightOverlay` 의 곱, 램프·발밑 그림자 제외): NPC 일곱은 서는 자리에서 서 있든 걷든 낮 1%·밤 4%(가을 ARENA 의 걷기) 이하, 겨울 0
  이고, 마을 사람 셋은 같은 자리에서 낮 0.4%·밤 4%, 길 바퀴자국에서 낮 1.6%·밤 4% 이하다. 마을의 가장 나쁜 바닥에서 NPC 는 길
  바퀴자국(`0x5e4c33`) 낮 2%·밤 4%, 가을 덤불(`0x42542a`) 낮 3%·밤 8% 이하다(가장 나쁜 것은 ARENA 의 걷기. `outline` 전에는 23~52%).
  길 무늬 `0x40331f` 는 어느 타일에도 없다. 패커의 서 있는 NPC 항목 위 수치는 처음 시트의 것이고, 재는 법은 `travelerWalk` 위 주석이다.
- 필드 상인 자리(`levels.ts` 의 `*_PEDDLER_POS`, 네 필드가 그리는 바닥, 12시·23시의 `NightOverlay` 곱, 램프 제외)에서 PEDDLER
  의 링 소실은 서기 / 걷기로 동굴 낮 9 / 10%·밤 26 / 22%(2px 4 / 3·13 / 11), 화산 1 / 2·14 / 12%, 숲 0 / 1·13 / 11%, 설원 0 이다. 같은
  동굴 자리의 SLIME·GOBLIN·BAT(11~15·26~32%), 주인공 걷기(11·24%)와 비슷하다. `outline` 전에는 동굴 55 / 70·83 / 88% 였다.
- 맵 몬스터의 걸음(`src/monsterWalk.ts`)은 로머·러너·동료가 같이 쓴다(`mapLook` → `faceByHeading` → `stepOn`, `!` 는
  `startled`). 맵 시트의 `down1..6 up1..6 side1..6`(네 걸음인 종은 1..4)과 `idle back side` 로 걷고(23종 모두), 시트가 안
  불리면 격자 한 장 + hop(`hopUnlessWalking`)으로 돈다.
  - 다리와 뛰기는 간 거리로(`PACES` 의 px, 한 바퀴의 1/4 당 최소 `MIN_STEP_MS`), 날개와 불꽃은 시간으로 돌고 서 있어도 멈추지 않는다. 동작
    줄이기면 다리만 걷는다. 새 종은 `PACES` 한 줄을 넣는다. 다리의 px 는 옆 그림에서 디딘 발이 두 걸음에 땅을 가는 거리다: 시트를
    바꾸면 다시 잰다.
  - 한 바퀴의 거리와 시간은 네 칸이든 여섯 칸이든 같다(`stepsDrawn`). 새 맵 시트의 4행 중 게임이 쓰는 것은 아직 `alert` 뿐이다.
  - 새 맵 시트의 앞 그림은 정면이라 뒤집지 않고 `side`·`alert` 만 뒤집는다. 로머의 종은 `texture.key` 가
    아니라 `kind` 로 읽는다.
- 몬스터의 필드·도감(`src/sheetMonsters.ts`): `<키>Field` 는 제 맵 시트(`<지금 이름>-walk.png`, SLIME 은 `slime-map.png`)이고 `<키>Icon` 은 첫
  전투 시트의 `idle` 을 다시 묶은 것이다(전투 배율의 1/4 에 가장 가까운 1/n, 보스 1/8). 맵의 발 줄은 칸 가운데에서 보스 50px(FLAME
  DRAKE 48), 일반 몬스터는 패커 `MONSTER_FEET` 를 시트 px 정수로 맞춘 줄이다(SLIME·GOLDEN SLIME·MAGMA SLIME·GOBLIN·CURSED
  GOBLIN·WASP·SILVER WASP·YETI·FIRE IMP·GILDED IMP 30px, NIGHT WISP 33, ORC 27, SPIDER 25, WOLF 24, FROST MOTH·AURORA MOTH·SALAMANDER 20, BAT 6). `MONSTER_FEET` 는 대신한 격자 그림의 발
  줄에서 정한다(로머 히트박스가 칸 가운데 기준이라 발에서 끝난다). 예외는 시트의 옆·뒤가 앞보다 키가 커 `!`(칸 가운데에서 40px
  위가 발, 잉크는 그 3px 위)에 닿는 종으로, 격자보다 4px 아래에 둔다(GOBLIN 24 → 28, FIRE IMP 26 → 30: 뿔이 잉크 밑에서
  끝난다). 변종은 원종 값을 써서 원종과 같이 서고 닿는다. `idle`·`back` 은
  격자의 `<키>`·`<키>-up` 자리에, `side` 는 `<키>-side` 에 들어가고 `monsterWalk.ts` 가 걷는 방향으로 고른다(옆은 뒤집음). 격자의
  `<키>-down` 은 시트가 들어갈 때 지운다. 칸이 격자 크기(64·96px)가 아니니 텍스처 크기로 재던 곳(로머 히트박스, 동료 그림자,
  압도 연기)은 `fieldStance`(대신한 격자의 변과 발 줄)로 잰다. 나는 종(`monsters.ts` 의 `flying`)은 칸이 그림의 가장 낮은 줄에
  맞춰 묶이는데 그 줄은 땅이 아니다: `bakeMonsterSheets` 가 `fieldStance().feet` 를 대신한 격자의 아래 줄(변의 절반, 32px)로
  두어 동료 그림자·압도 연기가 격자 때 자리에 남는다(로머 히트박스와 `!` 는 `feet` 를 읽지 않는다). 새로 나는 종의
  `MONSTER_FEET` 에는 격자 그림의 아래 끝만 적는다(BAT 6: 칸 가운데에서 6px 아래, WASP 28: `WASP_32` 의 다리 끝, NIGHT WISP
  32: 텍스처 맨 아래 줄, FROST MOTH 20: 배 끝). 도감은 `<키>@icon` 을 1배로 그린다(보스 48px, 일반 32px 자리 안. BAT 은
  30x18px, WASP 은 26x24px, SILVER WASP 은 26x26px, FROST MOTH 는 24x25px, AURORA MOTH 는 25x24px, GOLDEN SLIME 은 28x29px,
  MAGMA SLIME 은 30x28px, CURSED GOBLIN 은 28x27px, YETI 는 32x31px, ORC 는 28x30px, NIGHT WISP 은 20x26px, WOLF 는
  34x28px·SPIDER·SALAMANDER 는 34x23px·FIRE IMP 은 36x31px·GILDED IMP 은 36x32px 라 폭이 2~4px 넘고 커서와 13~14px 떨어진다).
  새 일반 몬스터 시트는 `MONSTER_FEET` 한 줄과 `FIELD_URLS`·`ICON_URLS` 한 줄씩이다. 격자를 나눠 쓰던 변종(GOLDEN·MAGMA SLIME,
  CURSED GOBLIN, SILVER WASP, AURORA MOTH, GILDED IMP)도 모두 제 시트를 받아 시트 없는 몬스터는 없다(격자는 시트가 안 불릴
  때의 그림이다).
- 시트가 안 불리면(`heroSheetOn`·`fieldHeroOn` 이 거짓) 격자 그림과 예전 동작으로 돈다. 주인공 그림을 쓰는 새 코드는 두 길을
  다 본다. 확인은 하네스에서 `ctx.route` 로 `.png` 를 막아 본다(dev 서버는 `/_bun/asset/<해시>.png` 로 내보내니 파일 이름이
  아니라 응답 바이트를 `src/assets/sheets/` 의 파일과 견줘 고른다).
- `hiRes` 는 Phaser 4.2.1 의 `TexturerImage`(쿼드를 `source.resolution` 으로 나눔)와 `Frame.realWidth` 에 기댄다. Phaser 를 올리면
  전투 스크린샷으로 크기와 발 줄을 다시 본다.
- 키 큰 프레임(실제 사례: 보스 CHG 예고 말풍선이 TROLL KING 의 곤봉과 머리를 덮었다): 혼자인 적의 머리가 말풍선 띠(y 208..)에
  닿으면 BattleScene `popBubble` 이 머리 옆(영웅 쪽)에 두 줄로 세운다. 피하는 몸은 `speakerBody` 가 몸 격자의 줄 폭으로 읽고
  `attack` 을 뺀 모든 자세와 격노 박동(`BUBBLE_GROW`)을 넣는다. 영웅의 말풍선과 겹치면 세 줄, 그래도 겹치면(터치) 머리 위다.
  자세·시트를 더하면 프레임 꼭대기를 다시 잰다(적 창은 테두리까지 y 202, 영웅 머리 y 308 둘레). 숨쉬기 4px 위에서 CHG 박동(1.08)·
  격노 박동(1.15)과 일격의 PARRY 큐(`FOE_REAR_SHAPE` 세로 1.1배, 14도 젖힘. 돌진 큐가 `charge` 인 종은 이때가 가장 높다)를 넣는다.
  TROLL KING 은 5/8 에서 큐의 곤봉이 38px 들어가 전투 시트만 20/37 이다(패커 `TROLL_BATTLE`, 수치는 그 위 주석). 일반 종은 적
  창에 닿지 않는다(변종의 가장 높은 꼭대기는 SILVER WASP 떠오름 y 275, AURORA MOTH 떠오름 284, GILDED IMP PARRY 큐 314 이고,
  CURSED GOBLIN 의 큐에서 치켜든 곤봉은 GOBLIN 보다 6px 아래다). 무리에서 PARRY 큐 동안 치켜든 것이 제 판을 가로지르는 것은
  알고 둔다: GOBLIN·ORC 의 곤봉, BAT 의 날개 끝(y 288 까지, 판은 y 286..310. 쉴 때 귀는 y 312..323 으로 판 아래), WASP 의 든
  날개(무리 y 267·1마리 271, 계산상 260 까지), FROST MOTH 의 젖힌 날개(계산상 y 274 까지), FIRE IMP 의 든 팔(계산상 y 306 까지),
  YETI 의 머리 위 두 주먹(계산상 y 320 안팎), SALAMANDER 의 일어선 몸(계산상 y 340 안팎). GLACIER GOLEM 은 5/8 그대로 가장 높은
  것이 격노 박동의 `rage`(y 206.5)이고 큐의 `charge` 는 211.7 이다(MOSS GOLEM 큐는 같은 계산으로 201.5, 패커 주석의 200.9).

## 배경·건물·자연물·소품 그림 (`art-src/scenery/`)

캐릭터처럼 배경, 건물, 나무·바위, 소품도 생성한 그림으로 그린다(사용자 요청, 2026-12-31). 원본은 `art-src/scenery/` 에 받은
그대로 두고, 영역마다 패커 하나와 모듈 하나가 `src/assets/scenery/` 의 게임용 그림을 만들고 싣는다. 코드·격자 그림은 지우지
않는다: 그림이 안 불리거나 아직 받지 못한 것은 그것으로 돈다. 확인은 하네스에서 그 그림을 막아 본다.

| 무엇 | 패커 | 모듈 | 새 그림을 넣는 법 |
| --- | --- | --- | --- |
| 전투 배경 열·타이틀 | `pack-backdrops.py` | `sceneryBackdrops.ts` | `PICTURES` 한 줄씩(패커는 자를 자리, 모듈은 import 와 키) |
| 마을 건물·동굴 입구 | `pack-landmarks.py` | `sceneryLandmarks.ts` | `SHEETS` 의 칸 이름과 `DRAWN` 의 지붕 선·등불·화덕 자리 |
| 나무·바위 | `pack-nature.py` | `sceneryNature.ts` | `LOOKS` 한 줄(계절과 지역은 한 그림에서 색만 옮긴다) |
| 소품 | `pack-props.py` | `sceneryProps.ts` | `SHEETS` 의 칸 이름, 색만 다른 것은 `LOOKS` |
| 필드 소품(통나무·덤불·고사리·눈더미) | `pack-field-props.py` | `sceneryField.ts` | `LOOKS` 한 줄(`<종류>-<계절 모습>`)과 `fieldPropSpots.ts` 의 자리. 격자가 없어 그림이 없으면 놓지 않는다 |
| 낚시 화면의 연못·호수·찌 | `pack-fishing.py` | `sceneryFishing.ts` | `PLACES` 의 자리. 찌 둘레의 물은 물 이펙트의 색(`#1A3594`)으로 고르게 칠한다 |
| 맵의 물·용암과 그 둔덕, 구역과 길의 바닥 | `pack-ground.py` | `sceneryGround.ts`·`sceneryFloors.ts` | `PANELS` 의 장과 칸, 물의 색은 지역마다 `LOOKS` 의 다섯 색 |
| 아이템 아이콘 | `pack-icons.py` | `sceneryIcons.ts` | `SHEETS` 의 칸 이름. 두 장이 다 있을 때만 바뀐다. 새 아이템은 격자(`art/icons.ts`)와 그림을 같이 넣는다 |

건물과 소품이 같이 쓰는 것은 `scripts/scenery_cut.py`·`src/scenerySheet.ts` 다. `pack-props.py` 는 `pack-nature.py` 의
`oklab`·`srgb`·`ramp`·`mean` 도 불러 쓰니 이름을 바꾸지 않는다.

- 그림은 대신하는 격자의 상자, 발 줄, 가운데에 놓는다. 그래서 충돌, 그림자, 이름표, `Z` 칩은 고치지 않는다. 맵 데이터와 타일
  번호도 그대로다.
- 한 화면에 같이 서는 것은 한 벌이 다 있을 때만 바꾼다(`SETS`: 일터 여섯, HOME 네 단계). 한 벌은 한 생성기의 한 장에서 받는다:
  생성기마다 외곽선 굵기와 색이 달라 섞으면 티가 난다.
  - 예외는 HOME 이다: 앞 세 단계와 표지판은 Gemini, 넷째 단계와 일터는 ChatGPT 의 그림이다. 외곽선이 가늘게 온 장은 `"outline": 1` 로 줄일 때 옅어지는 몫만
    되살리면 굵기가 맞는다.
- 배치 그림(보내는 그림 1)은 지금 게임의 그림을 제자리에 놓은 것이다. 생성기는 그 배치를 그대로 베끼니, 문구와 어긋나는 곳은
  문구가 아니라 그림을 고친다. 바탕은 그림에 없는 순색이고, 색만 다른 것(쓴 제단, 봉인, 겨울 지붕)은 받지 않고 패커가 만든다. 겨울 눈은 가을에 마른 그림 위에 쌓는다.
- 바위는 그림이 있을 때 네 모양이다: 제 타일과 `SCENERY_INDEXES`(28~30). 격자 타일셋에 없는 번호라 `TILE_VARIANTS` 에 넣지 않고,
  충돌은 `sceneCommon.ts` 가 건다. 빛이 모두 왼쪽 위에서 오니 나무와 바위를 뒤집지 않는다. 맵 테두리의 나무에는 폭이 좁은 셋째를
  쓰지 않는다(곁의 틈이 나가는 길로 보였다).
- 막는 필드 소품은 맵 안쪽의 나무 칸에만 놓는다: 나무 타일은 `setVisible(false)` 로 남아 충돌과 미니맵을 맡는다(나무 칸을 찾는 이펙트는 `tile.visible` 도 본다). 마을이나 필드의 배치를
  바꾸면 `tests/unit/fieldProps` 가 어긋난 자리를 알려 준다.
- 건물에 자란 초록(한 덩어리 300텍셀 이상)은 `pack-landmarks.py` 의 `turned` 가 가을 그림(`-autumn`)으로 물들인다. 일터와 HOME 의 계절 그림은
  `sceneryLandmarks.ts` 의 `workplaceTexture`·`houseCover` 가 고른다.
- HOME 넷째 단계의 그림에만 있는 문 옆 등은 `pack-landmarks.py` 의 `lanterns` 이고 `TownScene.lightBeds` 가 켠다.
- 두꺼운 바위벽(심연)의 틈은 `src/wallFill.ts` 가 어두운 바위 두 겹으로 메운다. 바위인 칸 안에만 놓고 충돌은 없다. 바위는 왼쪽 이웃과 다른 모양을
  고른다(`sceneCommon` 의 `putObject`).
- 맵의 물은 밝기만 묶고 지역마다 색을 입힌다. 물 그림을 바꾸면 `pack-ground.py` 의 `STEPS` 를 다시 맞춘다(넓고 밝은 얼룩이 물결의 색으로 올라온다). 둔덕의 폭은 `BANK_REACH` 이고, 물
  위에 그리는 것(물결, `ui/mirror.ts` 의 `BANK`)은 그 안쪽에만 둔다. 타일 번호와 충돌은 격자 그대로이고 그 위에 덮는 그림이다.
- 몬스터 구역과 길의 바닥은 `src/sceneryFloors.ts` 가 못(`sceneryGround.ts`)보다 먼저 깐다. 지역의 색은 `FLOORS` 이고 다섯 색은 가운데 색에서 명도 20 안에 둔다(단위 테스트가 본다). 그림은 물·용암과 같은
  한 장이고 `groundSheet.ts` 가 읽는다. 화면 밖의 조각도 매 프레임 그려지니 바닥은 `floorPieces` 로 큰 사각형에 묶는다.
  - 구역과 길은 한 칸 띄운다: 붙이면 길바닥이 풀밭으로 반 칸 번진다. 동굴은 바닥이 길 타일이라 해당 없다.
- 배경의 기준은 아래 "전투·타이틀 배경" 절과 같고 패커의 `LIMITS` 가 잰다(넘으면 `!`). 계절판은 같은 값(`horizon`, `width`)으로
  잘라 자리가 어긋나지 않게 한다. 메뉴 자리의 흰 눈둑과 풀포기는 `calm`, 글자 뒤만 밝으면 `dims` 로 낮춘다.
  눈 배경의 바닥은 `shade` 가 눈 그늘로 바꾼다(어두운 한 가지 색과 곧은 흰 경계는 호수로 읽혔다). 둔덕의 자리는 `BANKS`·`DRIFTS`, 밝기는
  `MARKS` 안이다.
- 전투 배경은 그 필드에 들어갈 때(`FieldToasts`) 받아 전투가 열릴 때 끼운다. 싸우는 중에는 바꾸지 않는다. 부팅 때 받는 배경은
  타이틀 하나다.
- 그림 배경에서는 날씨의 눈더미를 그리지 않고 안개는 지평선 위 12칸에 걸쳐 없앤다(`BattleWeather` 의 `ON_PICTURE`). 비와 폭풍은 `sparse`
  가 튀는 수를 줄이고 흩는다. 턱이 없는 그림의 땅 선에서 모두 끊긴 흰 줄로 보였다. 코드 배경에서는 그대로다. `sparse` 는 pixelfx 가
  빗방울을 그리는 순서(줄 둘, 머리, 튐)에 기대니 pixelfx 를 올리면 다시 본다. 땅 위에서 세 칸 넘게 이어진 가로줄은 `PixelWeather` 의
  `flat` 이 가운데를 비운다.
- 하늘 위 안내 글자(`NIGHT`·`ARENA`·`ABYSS`)는 외곽선만으로 읽힌다. 대비는 글자와 하늘이 아니라 글자와 외곽선, 외곽선과 하늘로 잰다.
- 받는 순서와 한도는 "스프라이트 그림 생성" 절과 같다. 작은 그림(아이콘·작물)은 "한 점이 4px" 라고 적어도 장마다 3.2~5.2px 로 와서, 받은 뒤 점 간격을 잰다.

## 전투·타이틀 배경 (`src/backdrops.ts`)

이 절은 코드로 그리는 배경과, 그림이든 코드든 배경이 지킬 기준이다. 지금은 열한 장 모두 그림이 먼저다(위 절). 코드 배경은 그림이
안 불릴 때의 것이고, 부팅 때 한 번 1280x720 텍스처로 굽는다. 칸은 필드·전투원과 같은 2px
(`C` = `ART_PX`)이고, 멀어 보이게 하는 것은 칸 크기가 아니라 낮은 채도·대비다. 길이는 4px 단위 `P` 로 적어 칸을 바꿔도 배치가
그대로이고, 한 칸짜리만 `C` 다.

- 금지 영역(뒤에 밝은 것을 두지 않음): 타이틀은 로고 y 168..264·부제 350..432·세이브 카드 455..555·안내 줄 645..675·버전
  (x 1000 오른쪽, y 44 위). 전투는 상태창 x 32..496, 784..1248 × y 24..200(채움 0.96 이라 4% 비침)·가운데 NIGHT/ARENA/ABYSS
  안내 x 518..762 × y 36..116·영웅 자리 x 256..384·적 자리 x 864..1056. 하늘보다 밝은 원경의 윤곽선도 창 뒤로 비친다(겨울
  숲은 `ForestLook.fog` 로 안개에 잠금).
- 지평선은 y 440 이다. 전투원은 lip(440..452) 아래 지면선(BattleScene `GROUND_Y`·`COMPANION_GROUND_Y`)에 발을 딛고
  그림자를 단다. 나는 몬스터는 `FLY_LIFT` 만큼 뜨고 그림자는 땅에 둔다. 발은 텍스처의 불투명 아래 끝(`footingOf`)으로 맞춘다.
  새 몬스터는 `src/monsters.ts` 의 `flying`(다리 없이 날개로 나는 것만)을 정한다.
- 바닥 y 474..586 에는 전투 메뉴·SKILL 목록 글자가 바로 그려지니 어둡고 무늬 없이 둔다. 풀·균열은 y 444..484 나 화면
  양 끝에만 둔다.
- 배경은 캐릭터보다 채도·대비가 낮아야 한다: 띠 y 204..436 에서 영웅(x 256..384, y 336..464)·적(x 864..1056, y 256..466)
  자리를 뺀 평균 chroma 가 0.37 미만, 명도 표준편차(모집단)가 42 미만. luma = 0.299R + 0.587G + 0.114B,
  chroma = (max − min) / 255 이고, 구운 텍스처를 `textures.getBase64` 로 받아 원본 픽셀로 잰다. 두 기준은 `hero-down-0`·
  `ENEMIES` 텍스처의 평균 chroma 와 최소 std(`king`)다.
- 밤·날씨는 배경에 그리지 않는다(BattleScene 하늘 오버레이, BattleWeather). 날씨는 지평선 위에 전부, 그 아래(y 472 까지)는
  front 층(가까운 빗방울·물보라)만 그린다.
- 비·폭풍·눈·눈보라는 시트로 굽지 않고 `src/ui/PixelWeather.ts` 가 15fps 로 캔버스에 다시 그리며(`hiresPaint` 의
  `rawCells`), 한 번을 여러 프레임에 나눈다. 줄은 한 칸(4px) 굵기에 계단만 2px 다(1텍셀 줄은 비가 약해져 버림, 결정).
  화산재는 Ambient 파티클과 스모그다(pixelfx snow 는 WHITE 가 남는다).
- pixelfx 날씨 팔레트는 밤하늘용이다. 눈·눈보라는 늘, 비·폭풍은 마을·겨울 숲에서 낮 팔레트(`RAIN_DAY` 등, 그 하늘보다 밝게)를
  쓴다. 반투명 볼륨(안개·장막)은 `haze` 로 줄여 그린다.
- 날씨 seed 는 바꾸지 않는다. seed 마다 굽는 노이즈 field 가 비우지 않는 캐시에 남아 멈춤과 누수가 난다. 시작 지점은 루프
  시각으로 고르고, field 는 타이틀이 `warmBattleWeather` 로 미리 굽는다.
- 폭풍 번개는 빛 `STORM_LIGHT` 로 그리고, FLASHES 를 끄거나 reduced motion 이면 번개 구간(`STORM_STRIKES`)을 건너뛴다.
  루프 시계를 1/15초 격자에 맞춰 한 획이 한 번만 번쩍이고, 1초에 최대 2번(필드 `addLightning` 과 같은 한도)이다.
- 타이틀에는 pixelfx 이펙트를 두지 않는다(결정, 2026-11): 하늘 루프의 빛 절반 안팎이 로고·카드·메뉴 뒤에 깔리고, 다시
  그리기가 warm 중인 타이틀의 가장 긴 프레임에 얹힌다.

## 직접 만드는 이펙트 (`src/fxPad.ts`, `src/ui/fxKit.ts`)

**새 이펙트는 pixelfx 없이 처음부터 직접 만든다**(사용자 결정, 2026-12-31). 이미 있는 pixelfx 이펙트는 두고, 직접 만든 것이 나란히 놓고
보아 더 나으면 바꾼다. 아래 "전투 이펙트"·"필드 소품"·"순간 이펙트" 절은 그 남아 있는 것의 규칙이다.

- 이펙트 하나는 `OwnFx`(칸 수, 앵커, 프레임 수, ms, `draw(pad, t)`)이고 `Pad` 에 px·선·원·고리로 그린다(1px = `ART_PX`). 흩어짐은
  `Math.random` 이 아니라 `dice(i, k)` 로 정한다(프레임마다 다시 뽑으면 끓는다).
- create 에서 `warmOwn(scene, ...)` 으로 미리 굽고(`fx.ts` 의 warm 큐를 같이 쓴다) `playOwn` 으로 튼다. 자주 나는 것은 `FxPool` 로 되쓴다.
- `calm()`(동작 줄이기)이면 떠다니는 것과 반복을 끄고, `soft()`(FLASHES 끔 포함)면 번쩍임을 옅게 한다.
- 전투의 타격과 주문은 `src/fxShapes.ts` 의 `Brush` 로 1px 칸(`BLOW_CELL`)에 그린다(`blowFx.ts`, BattleScene `blowOn`). 닿는 순간 모양이 다 나오고 세 번째 프레임이면 맞은 몸이
  드러나야 한다. 테두리는 눈 위에서도 보일 만큼 어둡게 하고, 그림 위에 뿌연 빛을 얹지 않는다.
  - 타격의 빛과 땅 자국은 카메라 번쩍임이 아니라 `blowLight.ts`(BattleScene `lightOn`)를 쓴다. 전투원 아래의 배경만 밝히고 `soft()` 면 0.3 배다.
  - 주문의 그림은 `src/spellFx.ts` 의 `SPELL_LOOKS` 한 줄이다(날아가는 것, 터짐, 빛, 물들임, 땅 자국). 새 원소는 여기에 넣고 시트는 `SPELL_SHEETS` 에 더한다.
  - 큰 스킬과 무기 기술의 그림은 `skillBlows.ts`·`techBlows.ts`, 재생과 닿는 ms 는 `ownMoves.ts`, 미리 굽는 표는 `moveSheets.ts` 의 `OWN` 이다(그 기술의 `*_SHEET_KEYS` 는 빈 배열). 새 것은 이 표에도 한 줄을 넣는다.
  - 먼지를 낱개로 늘어놓으면 구슬로 보인다: 겹치는 둥근 것 22~26개를 흩어 한 덩어리로 낸다.
  - 눈처럼 밝은 배경에서는 더하는 빛이 하얗게 날아가니 `blowLight.ts` 에 `stain`(옅은 물들임)을 같이 준다. 불꽃과 연기는 `Brush` 의 `smooth` 로 두 칸마다 재서 잇는다(1px
    마다 재면 한 프레임이 두 배 걸린다).
  - 전과 후는 같은 시드로 찍고 피해 숫자가 같은 짝끼리 견준다(시드가 같아도 굴림이 갈릴 때가 있다).
- 필드의 한순간(상자·압도·레벨업·`!`·러너)은 `src/ui/momentFx.ts` 이고, 날고 튀고 빨려 드는 조각(동전·반짝임·먼지·별)은 `src/ui/bits.ts` 의
  `bitsOf(scene).add(...)` 하나로 낸다(씬마다 하나, 최대 140개, 떠 있는 동안만 돈다). 새 필드 씬의 상자는 `watchChest`·`chestLoot` 두 줄이다.
- 맵에서 영웅 머리 위에 뜨는 말(`xN`·LEVEL UP)은 깊이 94 다: 밤 그늘(90)에 어두워지지 않고 지역 제목(95) 아래다.
- 필드 지점(제단·봉인·둥지·별 조각·상인·보물)의 이펙트는 `spotFx.ts`(공용)와 지점별 `*Fx.ts` 다. 지금 쓸 수 없는 지점은 빛나지 않는다. 룬과 눈의 빛은 켜진 그림과
  꺼진 그림의 차이에서 뽑으므로(`litTexture`) 소품 그림을 바꿔도 좌표를 고치지 않는다.
  - 지점에 얹는 빛의 깊이는 `돌의 depth + STAND_STEP * 0.1` 처럼 `standing.ts` 의 간격 안에 두고, 매 프레임 바꾸는 것은 `spotFx.ts` 의 `shine`·`loopOn` 으로 한다(같은 값의 `setDepth` 도 화면의 모든 물체를
    다시 정렬한다). 밤에 터지는 것은 `flash(scene, night, ...)` 로 둘레를 밝힌다(씬마다 등 하나). 눈 위의 반짝임은 밝은 색이 묻혀 `deep`·`brass` 색을 쓴다.
  - 봉인의 바닥 선은 `leyPath` 가 그 필드의 타일에서 길을 찾는다. 발판이나 돌을 옮기면 `tests/unit/spotFx` 가 길이 있는지 본다.
  - 꺼졌다 켜지는 밤 불빛은 `SpotLamp` 다. `NightOverlay` 가 alpha 를 매 프레임 쓰므로 tint 로 어둡게 한다.
- 상태창·토스트·대화창·미니맵의 움직임은 `src/ui/hudFx.ts`·`toastFx.ts`·`dialogueFx.ts`·`minimapFx.ts` 다.
  - 상태창은 `StatusHud.follow` 가 직전에 보인 값(`seen`, 씬이 바뀌어도 남음)과 견줘 바뀔 때만 다시 그린다. 패널이 덮은 동안의 변화는 닫힌 뒤에 보이니, HUD 를 덮는 새
    패널은 `hudRow2Cover`·`coverHudUnder` 를 쓴다. HP·MP·EXP 막대를 다른 곳에 그릴 때는 `drawGauge` 와 `*_LOOK` 을 쓴다.
  - 토스트의 뒤 그림은 `toastFx.ts` 의 `kindOf` 가 문구로 고른다. 새 종류의 소식을 넣으면 그 정규식을 본다.
  - 대화창의 연출은 입력을 막지 않는다: 펼치는 중에도 글이 찍히고 Z 를 받는다. 창 안 구석에 새로 두는 것은 `panelFrame` 의 모서리 징(안쪽 10px)에 닿지 않게 한다.
  - 미니맵 그림은 `minimapFx.ts` 의 `paintMap` 이 처음 열 때 칠한다. 새 타일은 `TILE_COLORS` 에 색을, 솟은 것·물·용암이면 그 파일의 집합에도 넣는다.
- 동굴·화산·심연의 바닥 빛은 `src/ui/deepGlow.ts` 의 셰이더 한 장(깊이 2.6)이고 그 위로 튀고 솟는 것은 `deepFx.ts`·`deepSheets.ts` 다. 셰이더는 맵에서 구운 마스크(R 웅덩이
  안쪽, G 둑, B 바위)를 읽고, 종류마다 렌더 노드 하나를 나눠 쓴다(방문마다 만들면 버퍼가 샌다). Phaser 를 올리면 첫 방문 멈춤과 `glBufferWrappers` 수를 다시 본다.
  - 맵만 떠는 연출은 `deepFx.ts` 의 `tremor` 다. 카메라의 FOLLOW_UPDATE 에서 `scrollX` 와 `matrixCombined` 를 같이 민다: PRE_RENDER 에서 밀면 맵 경계가 되돌려 보이지 않는다.
  - 필드의 프레임 비용은 `warmMoves` 의 굽기가 끝난 뒤(들어가고 6~7초 뒤)에 잰다. 섞이면 프레임이 5ms 대로 올라 차이가 묻힌다.
- 필드의 그림자(`src/ui/shadeFx.ts`), 구름 그늘·햇살 얼룩·빛띠(`skyShade.ts`), 물의 비침·반짝임·달빛(`waterFx.ts`)은 `NightOverlay` 생성자가 부른다. 시각마다의 해와 달은
  `sun.ts` 다.
  - 새로 서 있는 소품은 `shadeFx.ts` 의 `KINDS` 에 텍스처 키를 넣는다. 깊이: 햇살 얼룩 1.58, 물건의 그림자 1.6, 걷는 것 1.7, 몬스터 발밑 5, 빛띠 10.84, 구름 10.85.
  - 비침은 북쪽 물가에 선 것에만 생기고 물가 폭은 `mirror.ts` 의 `BANK` 다. 물가 그림의 폭을 바꾸면 같이 고친다. 빛띠의 색을 바꾸면 피부 hue 가 8~31° 인지 잰다.
  - 그림자의 농도를 바꾸면 외곽 링 소실을 다시 잰다. 카메라를 멈추고 한 실행 안에서 켠 것과 끈 것을 그려 잰다: 스크린샷 두 장이면 그 사이의 움직임이 섞인다.
- 등불 곁의 그림자는 `src/ui/lamplight.ts` 의 `castBy` 하나가 정하고 등불 목록은 `NightOverlay` 가 준다: 새 등불을 `addLights` 로 넣으면 그림자까지 따라온다. 스스로 빛나는 몬스터는 `shadeFx.ts` 의 `ALIGHT`
  처럼 그림자를 뺀다.
  - 밤의 피부색은 `HERO_GLOW`(영웅 둘레의 옅은 빛)가 지킨다. 이 값이나 `NIGHT_CAST` 를 바꾸면 피부 hue 를 다시 잰다. 해질녘(19:30)의 설원은 5.9° 로 기준(8~31°) 아래인데 하늘색 때문이라 둔다(결정).
  - 등불 없는 맵의 라이트맵은 바뀔 때만 다시 그린다. 거기에 움직이는 빛을 더하면 `lightmapStale` 의 비교 값에도 넣는다.
- 숲과 설원의 바람은 `src/ui/wind.ts` 의 `raiseWind`·`windIn` 하나이고 왼쪽으로만 분다. 바람에 움직일 것(잎·눈·안개·풀)은 이 값을 읽는다. 날씨가 하는 일은 `outdoorFx.ts`, 날리는 조각은 `airBits.ts`(깊이
  1.9 와 10.6), 땅에 나는 것은 `flora.ts` 다.
  - 나무는 `prerender` 와 `render` 사이에만 휜 타일로 바뀐다(`sway.ts`): 그 밖에서 `tile.index` 를 읽으면 늘 맵의 번호다. 타일셋으로도 쓰는 텍스처에 프레임을 더할 때는 전체를 덮는 프레임을 먼저 넣는다(없으면
    다음 방문에 타일이 어긋난다).
  - 지형 레이어에 심은 것은 그림 바닥(`sceneryFloors.ts`)에 가려진다. 몬스터 구역의 덤불은 그 위 깊이 1.02 의 Blitter 다.
- 필드 테두리의 전경(`src/ui/foreFx.ts`, 깊이 10.86)은 objects 레이어의 테두리 타일 그림을 2배로 쓴다. 테두리 한 칸이 막힌 필드에만 두고 화면 안으로 `REACH_MAX`(54px)까지만 나온다. 테두리를 걸을 수
  있게 바꾸는 필드는 뺀다.
- 패널의 움직임(열고 닫기, 줄의 빛, 고름·거절, 날아가는 조각)은 `src/ui/panelStage.ts` 의 `PanelStage(scene, 패널, { dim, band })` 로 낸다. 줄의 빛은 `pickBand` 가 돌려준
  사각형을 따라가니 자리를 따로 넘기지 않는다. 깊이는 바탕 151 과 글자 152 사이(`STAGE_DEPTH`)이고 글자는 움직이지 않는다. 대장간 패널의 모루 자리(x 847..911, y `PANEL_TOP`
  +272..+372)와 그 오른쪽 대장장이(x 932..1113)에는 글자를 놓지 않는다.
- 전투로 들어가고 나오는 덮개와 쓰러진 뒤의 깨어남은 `src/ui/wipes.ts`(늘 멈춰 있는 씬 "Wipe" 하나, 모양은 `src/wipeMaps.ts`)이고, 걸어서 드나드는 것은 아래 줄의
  `sceneWipe.ts` 다. 한 전환에 둘을 같이 부르지 않는다. 새 지역은 `wipes.ts` 의 `REGIONS`, 새 모양은 `LOOKS` 와 `drawWipe`, 지역 제목의 표식은 `areaTitle.ts` 의 `MARKS` 에 한 줄씩이다.
  - `closeOver` 가 돌려준 함수는 `scene.start` 바로 뒤에 부른다. 긴 프레임이 끼면 페이드가 덮개보다 먼저 끝나니 `release()` 는 닫히는 중에도 받는다(무시하면 검은 화면이 4초 남았다).
  - 필드의 먼지는 낱개로 뿌리지 않고 `bits.ts` 의 `cloud` 로 낸다(고르게 놓으면 구슬 고리로 보였다).
- 걸어서 드나드는 장면 전환은 `src/ui/sceneWipe.ts` 다: `walkOut` 이 `wipeOut`·`wipeInNext` 를 부르고, 새 지역은 `LOOKS` 에 씬 키 한 줄이다. 원의 중심은 씬의 `player` 다. 여는 쪽은 새 씬
  위에 덮일 뿐 입력을 막지 않는다. `camera.fadeOut` 은 `FieldKeys.leaving()` 이 읽으니 지우지 않는다.
- 타이틀의 움직임(`titleFx.ts`·`titleLift.ts`)은 `bg-title` 그림의 좌표에 묶여 있다: 그림을 바꾸면 다시 읽는다. 첫 프레임에는 그림을 읽거나 굽지 않고(첫 읽기만 10ms),
  글자 뒤에는 빛을 두지 않는다.
- 걸음의 땅 반응은 `src/ui/stepFx.ts` 하나가 맡는다: 바닥은 `groundsOf`(타일 번호와 지역·계절), 몬스터는 `TREADS` 한 줄(무게·걸음·발자국)이고 없는 종은
  반응이 없다. 걷는 쪽은 `stepWatch.ts` 의 `stepped` 로 알린다(몬스터는 `monsterWalk.ts` 의 `stepOn`).
  - 조각은 층마다 Blitter 하나의 bob 을 돌려쓰고 alpha 0 으로 끈다(`visible` 을 바꾸면 목록을 다시 만든다). 회색 그림에 tint 로 바닥 색을 입힌다.
  - 금색·주황 자국은 동전으로, 아랫단이 어두운 큰 먼지는 돌로 읽혀 쓰지 않는다. 영웅 발 앞의 풀은 영웅 바로 앞 순서로 줄에 선다(`ui/standing.ts`).
- LUCKY WHEEL 의 칸은 `LuckyWheel.ts` 의 확률 표에서 자른다(`wheelArt.ts` 의 `wedgesOf`). 표를 바꾸면 바퀴도 따라 바뀌니 칸을 따로 그리지 않는다. 새
  결과는 `LOOKS` 와 `RESULT_COLORS` 에 한 줄씩, 새 배수 숫자는 `GLYPHS` 에 넣는다. 바퀴는 스프라이트를 돌리지 않고 돌아간 각도로 매 프레임 다시
  그린다(`Disc.draw`): 돌리면 점이 기울고 빛 방향이 같이 돈다.
- 마을의 이펙트(`src/ui/townFx.ts`)는 Blitter 몇 장(`townAir.ts` 의 `LAYERS`)에 모아 그린다. 새 것은 아틀라스 프레임(`townFxArt.ts`)과 `Motes` 로
  더하고 Sprite 를 하나씩 만들지 않는다. 자리는 `EDITABLE_POS`·`landmarkMarks` 를 매번 읽는다(F2 편집기).
  - 창과 등불은 낮에 꺼져 있고 저녁에 저마다 다른 때 켜진다(`townHours.ts`. 그림은 늘 켜진 것이라 꺼진 유리를 덮는다).
  - 건물 그림을 바꾸면 움직이는 부분의 상자(`townParts.ts` 의 `BANNERS`·`PENNANT`·`WHEEL`·`AWNING`)를 다시 읽는다. 창은 램프 표식 둘레의 색으로(`townGlass.ts`, 12텍셀보다 작은 조각은 꽃이라 뺀다),
    굴뚝은 윤곽으로 저절로 찾는다.
  - 부분(`parts`)은 둘로 나뉘어 한 프레임씩 번갈아 돈다. `air.dt` 는 그 부분의 지난 차례부터의 시간이고, 걷는 사람을 따라가는 것처럼 매 프레임 옮길 것만 `each()` 에 둔다.
  - 연못과 새가 앉을 곳은 타일 번호에서, 출구·동굴·관문은 지점에서 찾는다. 연못 위의 것은 둔덕(`BANK_REACH`) 안쪽에만 두고, 물의 반짝임은 `waterFx.ts` 하나가 그린다(둘이 그려 겹쳤다).
  - 작물과 들꽃은 `<키>@lean` 텍스처로 흔들린다. 무슨 그림인지는 `texture.key` 가 아니라 `getData("picture")` 로 본다.
  - 말풍선은 영웅 150px 안, 이름표, 화면 위 160px(HUD·토스트), 패널·대화 중에는 뜨지 않는다. 게시판의 쪽지는 `townHours.ts` 의 `boardMark` 가 고른다.
  - 바닥에서 영웅이 건드리는 것(낙엽·꽃잎)은 나무 타일 바로 아래에 두고 정강이 높이로 잰다: 몸이 타일에 막혀 발바닥 거리로는 닿지 않는다.
  - 달력을 따르는 것은 `townSeason.ts` 에 둔다. 비 온 뒤의 웅덩이는 어제와 오늘의 날씨에서 정하고(저장 없음), 자리는 길 타일의 번호로 고른다. 겨울에는 언다.
  - 축제 날의 땅 위 장식은 `townSeason.ts` 의 `TownFeast` 다(하늘의 불꽃은 `NightSky.ts`). 깃발 줄이 걸리는 집은 `HUNG` 이고, 제 배너가 있는 ARENA 와 전구가 걸리는 GAMBLER 천막에는 걸지 않는다. 바닥에
    주울 것처럼 보이는 것은 놓지 않는다.
  - 이름표가 굴뚝을 덮는 건물의 연기는 어두운 색으로 하고 이름표 뒤에서도 이어지게 한다(`behind`): 옅게 끊으면 글자에서 연기가 나는 것처럼 보였다.

## 전투 이펙트 (`src/fx.ts`, `src/statusFx.ts`)

지금 있는 전투 이펙트는 pixelfx(커밋 고정 의존성, MIT)를 코드로 구운 스프라이트 시트다. PNG 시트·손그림 격자는 새로 넣지 않는다.

- 새 이펙트는 `fx.ts` 의 `PIXEL_SHEETS` 에 한 줄(모듈, `opts`, `span`, `frames`, `focus`, `directional`, `crop`)로 넣고
  `playFx`·`loopFx`·`fxOn` 으로 쓴다. 스킬·기술은 `skillSheets.ts`·`techSheets.ts`(자리·`onHit` 은 `skillFx.ts`·
  `techFx.ts`), 동료는 `COMPANION_SHEETS`(BattleScene `SKILL_FX`), 보스 기술은 `bossSheets.ts`(BattleScene `MOVE_FX`)이고
  모두 `SHEETS` 에 펼친다. 시트 표는 pixelfx·`sheetFx.ts`·`PixelSheet` 타입만 불러 fx.ts 와 순환하지 않게 한다.
- 배율: pixelfx 1px 이 아트 한 칸(전투 4px)이다. 전투 표는 `res: 2`(`battleRes()`)로 2x2 텍셀에 굽고 `fxSprite` 가 배율을
  res 로 나눠 계단이 전투원과 같은 2px 다(`src/hiresPaint.ts`). 보스·거인도 배율 2 라 `playFx` 에 2 보다 큰 배율을 넘기지
  않는다.
- 전투 표는 `smooth` 도 기본으로 켠다: 점·선·스프라이트 픽셀을 한 텍셀(2px)로 가늘게 그리고(`HiOptions.thin`) 텍스처를 LINEAR 로
  그린다(4px 점과 선이 1px 로 그린 전투원 옆에서 거칠었다, 사용자 요청, 2026-12-29). `res: 4` 는 텍스처 4배·굽기 2~3배에 점과 선이
  4px 로 남아 쓰지 않는다. `refresh()` 는 필터를 NEAREST 로 되돌리니 smooth 시트는 `setFilter` 로 올리고, 프레임 사이는 `GAP` 만큼
  띄운다. 입자가 너무 옅은 시트는 `smooth: false` 로 되돌린다.
- `playFx` 는 시트를 주어진 ms 에 펼친다. 꼬리는 `span` 으로 자르고 프레임은 15fps 안팎이면 된다. 전투 시트는
  `trimFrames` 로 묶는다(`fx-sk-beam` 은 `setCrop` 하므로 끈다).
- `directional` 은 영웅 위에서 음수 scaleX 로 뒤집는다. `flipX` 는 프레임 가운데를 축으로 돌아 원점이 움직이니 쓰지 않는다.
- 바닥에 서는 이펙트는 `fxOn` 대신 `playFx(scene, key, sprite.x, GROUND_Y, ...)` 로 땅에 둔다(나는 적·BOMB 도).
- 위쪽 금지선: 적 창(y 200 까지)·상태창으로 올라가지 않게 자른다. crop 은 `sheetFx.ts` 의 `around`(땅 위 `GROUND_UP`·적 발
  위 `FEET_UP`·아래 `DOWN` 칸), 동료 시트는 y 208(나는 적)·224(땅)부터 488 까지다. 잘린 가장자리 `EDGE_FADE` 칸은 글로우가
  흐려지니 그림이 같아야 하면 여유를 두고 픽셀 비교한다. 래퍼 `squeezeX`·`soften`(crop 가장자리 디더)은
  `sheetFx.ts` 에 있다.
- depth 층: 이펙트 시트 0, 주문 폭발 `SPELL_BURST_DEPTH` 0.5, 데미지 숫자 1, 상태창 `STAT_DEPTH` 10, 힌트 30,
  STREAK/COMBO·NIGHT/ARENA/ABYSS 안내 120.
- DEFEND·동료 BULWARK 가 받은 일격은 영웅 발밑 `fx-block`(`blockOn`, `guardHit` 의 `braced`)이다. WARD 가 받은 것은 빼고,
  색은 slate 다(WARD 의 파랑은 WARD 를 뜻한다).
- FIGHT(`lunge`)는 `WINDUP_MS` 뒤 돌진해 접촉 순간(`onContact`)에 피해·이펙트가 나고 `HIT_STOP_MS`(치명타 `CRIT_STOP_MS`)
  멈춘다. 밀림은 `nudge` 가 같은 원점으로 되돌리고, 몸은 x·기울기·배율로만 움직여 숨쉬기(y)·보스 박동과 겹치지 않는다.
- 회복 아이템은 영웅 발밑 고리(`ringOn`)이고 색은 InventoryUI `HEALS` 와 같다. 숨결 강타(`BREATHS`·`breathOn`)의 입 자리
  `focus` 는 숨결 때의 그림(원래 그림, `foeRear` 의 `upright`) 기준이라 그림(격자·시트)을 바꾸면 다시 맞춘다. GLACIER GOLEM 은
  시트의 눈 아래 가면에 맞췄고(격자 때 입 자리는 시트에서 이마의 수정이었다), FLAME DRAKE 는 격자 때 값이 시트의 입에도 맞는다.
  SALAMANDER 의 FLAME SPIT 은 시트 `idle` 의 주둥이 끝(그림 가운데에서 왼쪽 48px, 같은 높이, y 406)에서 나간다.
- pixelfx 를 올리면 시트를 전·후 픽셀 비교로, 2배 밀도는 res 1 대 2 의 ink 비·무게중심으로 다시 본다. 래퍼·
  `hiresPaint.ts`·statusFx 의 HD 굽기·`MOSS_SPIRAL`·`drawMeteor`·오로라 `starless` 는 pixelfx 내부나 옮긴 코드에 기댄다. `thin` 은 painter 의
  `blend`·`line`·`dot` 순서에 기대니 독·shatter 의 몸에 줄무늬가 없는지 본다.
- `fx.ts` 맨 위 `/*! pixelfx ... MIT License ... */` 줄은 지우지 않는다. Bun minify 가 남기는 배포 번들의 유일한 pixelfx
  고지다.

### 상태·처치 시트 (`statusFx.ts`)

- 몸을 다시 칠하는 actor 이펙트(상태·격노·HEAL·WARD)는 `STATUS_SHEETS` 에 두고, 전투원 텍스처를 `o.actor` 로 넘겨 전투원별로
  굽고 전투가 끝나면 지운다. HD 전투원은 `res: 2`·`hdBody` 로 굽는다(`o.actor.pixels` 인덱스 읽기와 결정적 draw/create 에
  기댐). 몸 뒤로 지나가는 것은 `layered`, 머리 기준은 `trim` 이다.
- 한 번은 `StatusFx.play`, 이어지는 상태는 `StatusFx.loop`(돌려받은 함수로 250ms 페이드아웃)다. loop 는 실시간이라 BATTLE
  SPEED 를 따르지 않고 reduced motion 이면 첫 프레임에 멈춘다. stuck 을 켜는 길을 새로 만들면 `showStun` 도 부른다.
- 격노는 한 박동만 보이고 루프하지 않는다(결정: 다시 칠하기가 타격 번쩍임을 덮었다). `ceiling` 위는 지우고, FLASHES 끄기·
  reduced motion 이면 glow 를 줄여(`soft`) 굽는다. 바닥 균열이 seed 캐시라 전투원마다 `ownSeed` 를 준다.
- 처치는 `deathOf` 가 고르고(`PETRIFY_KIN` petrify, 얼음 shatter, 불 dissolve, ABYSS disintegrate, 그 밖 fx-poof) `fells`
  시트라 적의 몸으로 굽는다. 코인은 몸이 다 사라지는 `breaks`(`breakOf`)에 떨어진다. 새 처치 이펙트는 `fells`·`breaks`·
  `ceiling` 을 같이 정한다. 루프 조각을 한 번 보일 때는 `rise`·`fade` 를 준다.
- 시트 전투원(`sheets.ts`)도 시트는 `res: 2`·`hdBody` 로 굽고(`quartersOf` 가 칸마다 텍셀 넷을 고른다), 몸을 몸 색으로 다시
  칠하는 시트(`repaints`)에만 `res: 4` 고운 시트(`fineBody`)를 앞 층 위에 얹는다(2px 칸만이면 1px 그림이 4px 덩어리가 됐다).
  고운 시트는 바로 굽지 않고 create 가 넣은 warm 뒤에(`flushFines`) 한 프레임을 `FINE_PIECES` 조각으로 나눠 굽는다(통째면
  처치 한 프레임이 15~25ms). 다 구워지기 전에는 아래 시트만 보이고 도는 loop 는 구워지면 얹는다. 처치는 `breaks` 앞만 굽는다.
  새 상태 시트는 `repaints` 를 정한다: 몸 색을 읽어 칠하면 켜고, 모양만 얹으면(freeze 의 얼음, burn) 끈다. 시트의 흐린 외곽
  텍셀(alpha < `SHEET_SOLID`)은 생성기 배경색이 남아 칸 색으로 칠한다.
  smooth 시트에서도 몸 색을 읽어 칠하는 칸은 `wholeCell` 로 통째 남긴다(가늘게 하면 몸에 점무늬가 생긴다). 고운 시트는 몸이 보이는
  칸의 텍셀을 모두 칠한다.

### 적 자세 (`src/foePoses.ts`)

- 자세는 `<key>@hd-<pose>`(`<key>@hd` 와 같은 크기·발 줄·몸 가운데)와 몸 격자 `<key>@body-<pose>` 둘 다 구워진 것만 쓰고
  `setTexture` 만 바꾼다(tween·tint 는 그대로). 없으면 예전 그림 하나다. 새 보스·시트 종은 `POSED_FOES` 한 줄(`{ poses, blow? }`)과
  자세마다 두 텍스처다.
- 전투 시트는 두 배치이고 종 이름이 아니라 구워진 프레임으로 가른다. 4x2 는 자세마다 한 장, 4x3(지금은 GOBLIN)은 동작이다: 숨
  `idle idle1 idle2 idle3`, 일격 `charge lunge attack recover`, 피격 `hurt reel`, `gather`, `rage`. 4x3 에만 있는
  프레임(`MOVE_POSES`)은 `POSED_FOES` 에 적지 않는다(`posesDrawn` 이 더한다).
  - 4x3 의 일격은 `blow` 와 무관하게 큐 `charge`, 돌진 `lunge`, 접촉·정지 `attack`, 돌아가는 길의 `RECOVER_SHARE` 까지 `recover`
    다. 피격은 `hurt` 뒤 `reel` 이다. `gather` 는 제 행동이 무대를 넘긴 뒤 숨 고르기에만 쓴다(연타 사이의 웅크림은 다음 PARRY
    큐로 읽힌다).
  - 숨 네 칸은 `idleBob` 의 위상으로 고른다(`breathOf`·`breathWorn`). `idle3` 가 `idle` 과 같은 키로 오면 오를 때 `idle1` 을
    거친다(GOBLIN 은 한 프레임에 10px 튀었다). 나는 종·불꽃은 숨이 아니라 날갯짓이다(`beatOf`, 아래). 젤리는 시트를 받으면
    박자를 본다.
  - 접촉 자리는 칸 폭으로 정해진다(`enemyLunge` 의 `targetX`). 새 시트는 칸 폭과 `attack` 이 뻗는 길이를 같이 본다.
  - 둘째 전투 시트(`<지금 이름>-motion.png`. 받은 것은 여섯 칸만 새 그림인 `-motion-1.png` 23종과 틀린 칸을 다시 받은 `-motion-2.png` 아홉이고, 그 칸은 조립한 컷 자리에 얹혀 있다)의 사이 컷 열둘(`BETWEEN_POSES`)은 그 사이에 끼운다. 자세
    하나를 쥐던 박자를 칸의 줄로 나누고(`Cells`, `cellAt` 이 진행률로 고른다) 박자의 길이와 PARRY 큐는 그대로다: 큐 `draw charge
    coil`, 돌진 `push lunge swing`, 접촉은 `attack` 하나, 귀가 `follow recover settle`(`blowCells`). 빠진 칸의 시간은 다음 칸이
    받으니(`cellsOf`) 컷이 아직 안 구워졌어도 있는 자세로 돈다.
  - 나머지는 피격 `hurt flung reel steady`(`flashCell`), CHG 예고 동안 `charge`·`coil` 번갈기(`windUpCell`), 숨을 고르고 일어나는
    `uncurl`, 게이지가 거의 찬 뒤 `ready`·`ready2`(`readyCell`, `getsSet`), `idle` 칸에서만 감는 `blink` 다. 자세를 고르는 것은
    그대로 `poseNow` 이고 이 함수들은 보이는 칸만 바꾼다.
  - 그 칸들 사이의 칸(`FINE_POSES`, 사용자 요청, 2026-12-28)은 조립한 컷에만 있다: 숨 `idle01 idle12 idle23 idle30`, 준비 `ready3`,
    일격 `draw2 coil2 swing2`, 웅크림 `gather2 uncurl2`, 피격 `steady2`(나는 종은 `idle12 idle23 gather2 uncurl2` 없이 일곱).
    생성기에는 부탁하지 않는다(1px 차이를 못 그린다). 박자의 길이와 PARRY 큐는 그대로이고 칸만 나누며, 한 칸은 60Hz 두
    프레임(33ms)보다 짧지 않게 둔다. 이 칸이 없으면 앞의 박자 그대로다.
    종마다 몇 칸은 없어도 된다(그 종 파일의 `LEFT_OUT`). 숨의 넷은 다 있거나 다 없어야 한다(하나라도 없으면 네 칸 숨으로 돈다).
  - 무대를 기다리는 적은 그림 하나를 쥐지 않고 제 박자(숨·준비·헐떡임)를 잇는다(`syncPose` 의 `holds`, 사이 칸이 하나라도 있는 종 `hasFine`): 쥐던 때는 300~600ms 씩
    멈춰 컷을 늘려도 끊겨 보였다. 박자를 고치면 매 프레임 텍스처를 적어 한 프레임짜리 칸이 되돌아오는지(`A > B > A`) 본다.
- 시트에 없는 사이 컷은 받은 전투 시트의 부위(팔·무기·머리·다리·꼬리·날개)를 원본 크기에서 잘라 관절로 돌려 조립한 그림이다
  (`src/assets/cuts/<키>.png`, 23종과 주인공). 그림 전체를 휘기만 한 컷은 팔과 무기가 따로 움직이지 않아 사용자가 부족하다고
  했다(2026-12-28). 부팅 때 싣는 시트가 그 칸을 가지면 그것이 먼저고, 이 그림의 칸(받은 칸이 조립한 칸을 대신한다)이 그다음, 휜 컷(아래 항목)이 마지막이다.
  - `~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/battle-cuts.py <키...> [--debug 폴더] [--grid 폴더]` 가 만든다.
    종마다 `scripts/battle_cuts/<키>.py` 의 `cuts(poses)` 가 컷을 돌려주고, 밑줄로 시작하는 파일과 `rig.py`·`puppet.py`·`pins.py`
    는 공용이다. 좌표는 원본 시트 px(발 가운데가 (320, 560))라 그 종의 전투 시트를 새로 받으면 `--grid` 로 다시 읽는다.
    `--debug` 의 play 그림으로 앞뒤 자세와 이어지는지 본다. 도구는 칸 넘침·발 줄·`charge` 보다 큰 `coil` 을 경고한다.
  - 부위를 돌려서는 안 되는 틈(손 바꿔 쥐기, 목 접기)은 생성기가 그린 칸을 둘씩 끼운다(`DRAWN_POSES`, 사용자 승인, 2026-12-28).
    `battle-cuts.py <키> --gaps` 로 두 자세 사이가 빈 시트를 만들어 채워 달라고 하고, 받은 그림은 `art-src/sheets/<이름>-between.png`
    에 그대로, 칸의 자리와 크기는 그 종 파일(`scripts/battle_cuts/<키>.py`)의 `BETWEEN` 에 둔다(방법과 프롬프트는
    `docs/sprite-prompts/between.md`). 23종 모두에 들어갔고 종마다 어느 틈인지는 `BETWEEN` 에 있다. 이름은 바로 앞 칸을 따른다(`dash`
    는 `draw` 에서 `push` 로 바로 가는 "dash" 종의 것). 큐는 `draw`·`coil`, 돌진은 `push`·`lunge`·`swing`, 귀가는 `attack`·`follow`·
    `recover` 뒤에 끼울 수 있다.
  - 나중에 받은 전투 시트와 사이 컷(`-battle.png`·`-motion-<n>.png`)의 새 칸은 같은 이름의 컷 자리에 얹는다: 그 종 파일의 `SHEETS`(파일·배율·
    칸 이름·세울 점), `redrawn`(고칠 칸과 새 칸에서 다시 만들 컷), `LEFT_OUT`(뺄 컷)만 쓴다. 방법은 `drawn.py` 머리 주석이고 23종 모두
    그렇게 돈다. 처음 시트의 여섯 자세는 그대로다(바꾸려면 패커의 `REDRAWN` 한 항목. 지금은 CURSED GOBLIN 의 `charge`). 칸 이름은 부탁한 이름이 아니라 게임에서 설 자리의 것이다(ORC 의 8번은 `follow`).
  - 나는 종은 날개까지 넣어 앞뒤 자세에 맞추면 몸이 튄다: 눈이 앞뒤 자세의 눈 사이를 지나게 자리와 높이(`up`, 지면선 아래면 음수)를
    잡는다. 칸보다 넓게 온 그림은 나아가는 쪽으로 옮기거나 조금 줄인다.
  - 그 칸이 있어도 박자의 길이는 그대로다: 큐는 `draw drawA drawB coil`, 돌진은 있는 칸을 나눠 여섯까지(첫 칸은 시계보다 한 프레임
    먼저 켜져 몫이 작다), 귀가는 다섯까지이고 접촉 뒤 첫 칸의 몫이 크다(`HOME_FIRST`, 몸이 떠난 뒤에야 켜진다). 몫을 고치면 실제 전투에서 한 프레임만 보이는
    칸이 없는지 잰다.
  - 돌진은 몸이 세로로 1.1배 늘어난 채 시작하니 키 큰 종은 `draw2`·`push` 의 꼭대기도 적 창(y 202) 아래인지 전투에서 잰다. 지금
    가장 높은 것은 TROLL KING `push`·MOSS GOLEM `charge` 의 y 203.6 이고 `drawB` 는 205.5·204.3 이다(`BETWEEN` 의 크기를 줄여 맞췄다).
  - 숨 칸은 머리 높이가 `idle` 에서 `idle2` 까지 되돌아가지 않고, 외곽선 비율(luma < 28)이 두 그림과 2%p 안이어야 한다(어기면
    숨마다 깜빡인다).
  - 적은 29칸(나는 종 23, GOBLIN 23. 생성기 칸이 있는 종은 셋이나 넷 더), 주인공은 18칸이다. 한 종이 0.3~2.2MB(합 23MB)라 부팅 때 싣지 않는다. 필드가 어두워질 때(`sceneCommon` 의 `askCuts`) 그 전투의 종과 주인공 것만
    부르고(`sheets.ts` 의 `wantCuts`), 받으면 warm 큐의 맨 앞에서 칸마다 굽는다(`bakeCuts`). 못 받으면 휜 컷으로 돈다. 전투를 여는
    새 길은 `encounterOut` 앞에서 `askCuts(종...)` 를 부른다(빼먹어도 전투가 부르지만 그만큼 늦게 나온다).
  - 주인공 컷은 외형 색을 입으므로 영역 지도가 따로 있다(`src/assets/heroRegions/heroCuts.png`). 주인공 컷이나 주인공 시트를 고치면
    `battle-cuts.py hero` → `scripts/hero-regions.py` 순으로 돌린다.
  - `tests/unit/battleCuts` 가 모든 종에 시트가 안 그린 칸이 다 있는지, 게임이 안 쓰는 칸이 없는지와 그림 크기를 본다(종마다의 표는 없다). 새 종은 컷 파일, `sheets.ts` 의 `CUT_URLS`
    한 줄이 든다.
- 조립한 컷이 없거나 못 받았을 때는 있는 그림을 휘어 만든다(`src/battleBends.ts`). `blink` 와 `FINE_POSES` 말고 모든 칸이 23종에 다 있다.
  - 두 그림을 섞지 않는다(겹쳐 비친다). 한 그림을 다른 그림이 선 자리·기울기·키(`stanceOf`)로 일부(`t`) 옮긴 것이라 종마다 적은
    수치가 없고, 시트를 다시 묶어도 고칠 좌표가 없다. 예외는 날개 다각형과 불꽃의 `BEATS` 로, 전투 칸의 px 라 그 종의 전투
    시트를 다시 묶으면 다시 읽는다.
  - `coil` 은 `charge` 보다 키가 커지지 않는다(`low`: 치켜든 곤봉이 적 창 y 202 에 닿는다). 휜 그림은 칸 밖으로 잘리지 않게
    옮기는 양을 줄인다(`kept`).
  - `"dash"` 종(KING SLIME·FLAME DRAKE)은 `charge` 가 CHG 예고의 뜻이라 PARRY 큐에 `draw` 만 쓴다(`draw2` 는 이미 `charge` 쪽이다). 이미 웅크린 채 나가는 강타는
    `woundUp` 이 그 자세에서 잇는다. 동료는 늘 `draw charge coil` 이다.
  - 나는 종과 불꽃(`beatsOf`)은 네 칸이 숨이 아니라 날갯짓이라 `PACES` 의 ms 로 시간에 따라 돌고(`Foe.beatMs`, `beatOf`) 서 있거나
    제 차례를 기다릴 때도 멈추지 않는다. `gather`·`uncurl` 은 없다(행동 뒤에는 예전처럼 눌렸다 편다).
  - 굽기는 어느 컷이든 전투의 warm 큐에서 한다(`warmCuts` → `warmWork(this, bakeCuts(...), done, true)`, 한 종에
    16~33칸·칸마다 1~3ms). 다 될 때까지는 시트의 자세로 돌고 끝나면 `readPoses` 가 다시 읽는다. 자세 텍스처가 종마다
    2~4MB(보스 11~14MB, 주인공 6MB)라 다음 전투의 create 가 그 전투에 없는 종의 것을 지운다(`dropCuts`). 외형을 바꾸면 주인공의 것도 지운다. 동료의 작은 사본(`<키>@pet-<자세>`)은 세션 동안 남는다.
  - 새 종은 `POSED_FOES` 한 줄이면 컷이 생긴다. 무거운 종·젤리는 `HEAVY`·`JELLIES` 에, 날개나 불꽃은 `BEATS` 에 넣는다.
    `tests/unit/battleBends` 가 모든 종의 시트로 빠진 칸·잘린 그림·`coil` 의 키를 본다.
- 전투의 동료는 맵 그림이고, 맵 시트에 걷기가 있는 종은 `<키>-side` 를 쓴다(`petPicture`, 새 맵 시트의 `idle` 은 정면). 일격은
  23종 모두 `<키>@pet-<자세>` 로 친다(`battleHd.ts` 의 `petPoses`: 전투 자세를 맵 그림의 크기와 발 줄로 줄여 굽는다. 나는 종은
  발 줄 대신 `charge` 의 위아래 가운데를 옆 그림의 가운데에 맞춘다: 발 줄이면 일격이 시작될 때 눈이 4~13px 내려갔다). 뒤로 뺄
  때는 어느 종이든 `draw charge coil` 이고(동료는 CHG 가 없다), 그 뒤는 적의 `blowCells` 를 따른다(`petCells`).
- 동료 자세의 배율은 절반이고 TROLL KING 만 37/64 다(`foePoses.ts` 의 `PET_SCALE`, 전투 시트만 20/37 로 묶여서). 패커의 전투·맵
  배율을 종마다 다르게 바꾸면 이 표도 고친다. 전투나 맵 시트가 안 불린 종은 맵 그림 하나로 돌진한다.
- 언제(BattleScene `syncPose`·`poseNow`): 행동이 쥔 것(`holdPose`: 돌진~접촉 정지 `attack`, CHG 강타의 돌진 전·blast 의 뒤로
  빼기 `charge`) > 순간(`flashPose`: HP 가 줄면 `hurt`, 격노 한 박동 `rage`) > CHG 예고 `charge` > 숨이 내려갈 때 `idle2`.
  쓰러짐·포획·결판이면 원래 그림(`restPose`), 격노 뒤 기본 자세는 그대로다(큰 그림이 그림자·시트와 어긋남).
- 몸으로 치는 일격(`enemyLunge`)의 `attack` 시점은 종마다 `blow`(`blowPoses`)다. 기본 `"dash"` 는 돌진부터, `"contact"`(무기를
  휘두르는 종, TROLL KING·CURSED GOBLIN·ORC 와 옛 시트의 GOBLIN, 주먹을 뻗는 MOSS·GLACIER GOLEM·YETI)는 PARRY 큐·돌진에 `charge` 이고
  접촉부터 `attack` 이다(돌진부터면 내리친 채 미끄러져 온다). `"leap"`(몸을 모았다 던지는 종, SLIME·GOLDEN SLIME·MAGMA SLIME·
  BAT·WASP·SILVER WASP·WOLF·SPIDER·NIGHT WISP·FROST MOTH·AURORA MOTH·FIRE IMP·GILDED IMP·SALAMANDER)은 PARRY 큐에만 `charge`
  이고 돌진부터 `attack` 이다(WASP 의 STINGS 연타도 대마다 같은 순서다). 일반 종은 격노가 없어 `rage` 를 `poses` 에 넣지
  않고(WOLF 의 `rage` 프레임은 포효 그림이지만 HOWL 턴에도 쓰지 않는다), `charge` 는 `blow` 가 `"contact"`·`"leap"` 일 때와
  일반 종 중 YETI·SALAMANDER 의 CHG 예고(`BOSS_TELLS`)에 쓰인다.
- 쥔 자세는 몸이 정지에서 벗어날 때(`letGoOnMove`) 풀고, 행동 끝 안전망(`letGoAfterTail`)은 꼬리 뒤다. `"contact"` 종의 접촉
  정지는 `CONTACT_STOP_*`(BATTLE SPEED 하한 포함)이고 귀가 때 키 큰 그림은 `riseFrom` 이 눌렀다 세운다(그냥 바꾸면 18px 튐).
- 순간 자세는 자기 행동의 자세까지 이어 쥐고(`flashKept`), `idle2` 는 숨이 바뀌는 순간에만 켠다(`breathShows`. 둘 다 사이에
  원래 그림이 1~7프레임 끼었다). 격노는 박동이 끝난 뒤 행동을 잇는다(박동 중 돌진은 `rage` 그림, 판에 한 번 무대를 더 쥔다).
- statusFx 시트는 시작할 때의 텍스처로 구워 몸을 다시 칠하니, 시트가 떠 있는 동안(`StatusFx.on`) 자세를 바꾸지 않고 시작
  전에 원래 그림으로 돌린다(`poseForSheet`, warm 이 원래 그림으로 구움). 격노는 `rage` 자세(warm `key`)와 원래 그림 둘 다
  굽는다(스턴 별·DOT 시트가 떠 있을 때의 격노는 원래 그림으로 친다).

### 미리 굽기 (warm)

- create 에서 `bakePixelSheet` 로 한꺼번에 굽지 않는다. `warmSheets(scene, 시트 표, done)` 에 넣고 `done(key)` 뒤에 쓴다.
  동기 `bakePixelSheet` 는 그 프레임에 꼭 있어야 하는 첫 사용(`fxSprite`, statusFx, `fieldFx.ts` 재생)에만 쓴다. 크기·시간은
  `span`·`frames`·`crop` 으로 줄인다(crop 은 텍스처만 줄이고 그리는 비용은 거의 못 줄인다).
- 큐는 씬마다 하나이고 프레임마다 `BAKE_BUDGET_MS` 를 쓰며 시트는 한 프레임에 하나만 완성한다. 다 그린 뒤에만 등록해
  `textures.exists` 가 덜 구운 시트를 보지 않고, SHUTDOWN 이면 굽던 시트를 버린다.
- 타이틀: `warmBattleFx(scene, after)` 가 `PIXEL_SHEETS` 와 `after`(`CRITTER_SHEETS`)를 넣고, 전투가 먼저 시작되면 남은 것은
  전투 큐로 간다(`bakeBattleFx`). 이어서 `warmBattleWeather` 가 날씨 field 를 한 프레임에 한 장, `BUSY_MS` 넘게 일한 프레임은
  건너뛰며 굽다가 게임이 시작되면 멈춘다.
- 시트가 아닌 일(전투의 사이 컷)은 `warmWork(scene, 조각마다 yield 하는 iterator, done, next)` 로 같은 큐에 넣는다(`next` 면 맨 앞).
- 전투: create 의 `warmStatuses` 가 그 판에 나올 수 있는 것만 고른다. 순서는 처치 → 사이 컷 → 보스 기술 → 상태 → `lastSkill` → 동료 →
  나머지 기술(learnLevel 높은 것부터)이고, soul-rise 는 HP 가 `SOUL_WARM_HP` 이하면 기술 앞, 아니면 뒤다. 처치를 뒤에 두면
  첫 턴 처치가 그 자리에서 구워져 멈췄다. 기술·보스 시트는 세션 내내 남는다.
- 필드: `warmMoves`(sceneCommon)가 `MOVES_WARM_MS` 뒤 배운 기술 시트를 같은 순서로 넣는다.
- 그 자리 굽기는 `pickSkill` 의 promise 체인에서 나서 rAF 간격으로만 잡힌다.

## 필드 생물 (`src/ui/Critters.ts`)

장식 생물은 pixelfx critters 루프 시트(`CRITTER_SHEETS`)다. create 에서
`addCritters(scene, region, { level, avoid, labels })` 한 줄로 넣고 정리는 SHUTDOWN 이 한다. 계절은 create 때, 시각·날씨는
매 프레임 읽는다.

- 나비(마을·숲 봄·여름 낮, 1~2마리. 셋은 떼로 읽혀 줄임, 결정)는 밤·비·폭풍이면 사라진다. 새(마을·숲 낮, 비 빼고)는
  `seasonal().birds` 확률로 가로지르고 y 는 HUD 띠(0~88) 아래·터치 원판 위다. 개구리(마을·숲, 겨울 빼고)는 물에 닿는
  `T_GRASS` 중 `avoid` 에서 2타일 떨어지고 `FROG_BOX` 가 고정 이름표와 겹치지 않는 칸이다. 그래서 마을은 이름표가 다 생긴 뒤
  Villagers 와 같은 `keepClear`·`fixedLabels` 로 부른다. 도깨비불은 ABYSS 에만, ADD 다.
- 배율 `setScale(ART_PX)`. 깊이: 개구리 5, 나비·새 `AMBIENT_DEPTH`(밤 그늘 90 아래, 이름표보다 아래), 도깨비불 `GLOW_DEPTH`(밤
  그늘 위·지역 제목 95 아래). 나비·새는 "맵 이름표" 절의 이름표 아래 규칙에 들지 않는다.
- 몬스터와 헷갈릴 생물은 넣지 않는다: 숲의 도깨비불(NIGHT WISP 로 읽힘, 결정), 필드 몬스터와 같은 종(bat·slime), 적으로
  읽히는 것(ghost·flying-skull·eyeball). fish-school 은 연못보다 커서 뺐다(결정).
- 시트는 타이틀이 굽고(`warmBattleFx` 의 `after`) 못 구운 것은 그 씬의 `warmSheets` 가 굽는다. 시트 값(팔레트·`frames`·
  `crop`)을 바꾸면 타이틀 warm 의 가장 긴 프레임과 critter 텍스처 합을 다시 잰다.

### 실시간 캔버스 (`lightCanvas.ts`)

긴 루프나 매번 다른 효과는 캔버스에 다시 그린다. `redrawLive(scene, stepMs, { draw, upload, active, maxMs })` 가 그리기와
업로드를 두 프레임에 나누고 `draw(dt)` 는 실제 경과 시간을 받는다. 새 실시간 효과도 step 루프를 따로 쓰지 않고 이것을 쓴다.
빛은 `addLightCanvas` 로 빛·불투명 픽셀만 ADD 로 그린다.

- 숲 빛줄기(`Ambient` 의 `addSunRays`): 맑은 낮(겨울 제외)만, 깊이 10.8(영웅·보물 위, 이름표 11·밤 그늘 아래).
- 축제 불꽃(NightSky `addFireworks`)·별똥별(`drawMeteor`, 옮긴 코드): 화면 전체 번쩍임은 없고, FLASHES 끄기·reduced
  motion 이면 light 0.35 다.
- 설원 오로라: 커튼이 영웅 자리로 내려오지 않게 하늘 한 띠만 쓰고 오른쪽 절반을 거울로 섞는다(`colAlpha`). 노이즈 field 는
  game PRE_STEP 부터 3ms 이하로 일한 프레임에 굽는다(씬 PRE_UPDATE 기준이면 create 프레임에 겹쳤다).

### 물 효과 (`Ambient`)

- 동굴·심연 물방울(`CAVE_DRIP`)과 연못 물결(`pondRing`)은 water/drip 시트다. 씬이 `addAmbient` 에 `{ level }` 을 넘겨야
  나온다. 물방울은 바닥·물 칸에만(`DRIP_RING`), 물결은 고리 전체(`POND_REACH`)가 물 위인 자리에 `POND_RING_CAP` 개까지,
  깊이 3.5(물가 위, 발자국 4 아래), 색 `POND_RAMPS`, 빛 0.5(1 이면 옅은 판이 깔렸다)다.

## 필드 소품 (`src/ui/propFx.ts`)

맵의 불·물 소품도 pixelfx 루프 시트다. `addProp(scene, fx, x, y, depth, phase)` 가 `warmSheets` 로 굽고 600ms 페이드로
들인다. 1px = `ART_PX`, `phase` 로 나란한 둘이 같이 움직이지 않게 한다.

- 동굴 출구 횃불: 깊이 9, 아치 그림 다음·TOWN 표식 전에 추가해 연기가 표식 뒤로 지나간다. 빛은 라이트맵 램프다.
- 화산 용암 기포(`lavaVents`)는 깊이 1.5(용암 전환 위, 바위 아래). 심연 수호자 방 기둥 불(`PILLAR_FIRE`)은 수호자가 살아 있는
  동안만, 깊이 9, 보라 air 빛. 대장간 화덕은 `WORKPLACES` 의 `hearth` 로 F2 편집기에서 건물과 같이 움직인다(`track`, 깊이 3).

## 필드·패널 순간 이펙트 (`src/ui/fieldFx.ts`)

낚시·마을 패널의 순간 연출은 `FieldFx`(`key`·`sheet`·`ms`·`loop`)로 적고 `playFieldFx`·`playFieldFxOnce` 로
튼다.

- 굽기: 낚시는 쓰는 쪽 생성자에서, 패널(`PanelFx`)은 열 때(`warm()`) `warmFieldFx` 로 굽는다. 열지 않는 패널의 시트는
  올리지 않고(마을 create 에서 함께 넣자 첫 진입이 끊겼다), 보물 파기(`digFx.ts` 의 `warmDig`)는 그 지역에 지도가 있을 때만 굽는다.
- 보물 파기는 직접 만든 `src/ui/digFx.ts` 다(상자 깊이 10.6: 영웅 위, 이름표 11 아래). 상자는 십자 위의 영웅 옆에, 양옆이 막혔으면 발 앞에 선다. 낚시: 1px·scrollFactor 0, 깊이 152.5(연못 152
  위, 찌·`!` 153 아래).
- 심연 입구 rift(`abyssRift.ts`, `GATE_RIFT`·`STAIR_RIFT`): 깊이 관문 9.5·계단 3.5, 밤 그늘 아래 보통 블렌드(ADD 로 그늘
  위에 두면 영웅·이름표 위에 그려진다), 빛 0.4(1 이면 돌이 분홍으로 씻겼다).
- 포탈 워프(`warpFx.ts` 의 `warpOut`·`warpIn`): 관문·계단·심연 아래 계단에만 쓰고 일반 출구는 `walkOut` 이다. 영웅 그림을
  외형·장비 해시 키로 굽고 `FieldKeys.leaving()` 이 입력을 막는다. 깊이 10.6, 빛 0.7(FLASHES 끄기·reduced motion 0.35),
  `warmWarp` 로 미리 굽는다.
- 패널 연출(`PanelFx`): 화면 고정, 닫으면 `clear()`, 깊이 151.5(바탕 151 위, 글자·아이콘 152 아래).
  - 배율은 효과가 패널 테두리 안에 머무는 쪽(아이콘·줄 끝은 1px, 행운의 바퀴·황금 수확은 `ART_PX`)이고, 닿는 거리만큼
    가장자리에서 뗀다.
  - 흰 섬광 버스트는 글자 줄이 아니라 줄 사이 틈에 중심을 둔다(섬광이 글자를 지웠다).
  - 글자 모양을 그리는 pixelfx 효과(status/sleep 의 Z 등)는 쓰지 않는다(결정).
  - 루프를 한 번 틀 때는 `FieldFx.fade`, 움직임은 `PanelFx.play` 의 스프라이트에 tween 으로 더한다. actor 이펙트를 아이콘에
    쓸 때는 빈 actor(`eyes: []`, 빈 mask)로 장식만 굽는다(`BestiaryUI` 의 `HEARTS`).
- 엔딩 다시 보기: ELDER `elderTalk` 의 RECALL 에서 `watchEnding` 이 `{ epilogue, replay: true }` 로 열고, EndingScene 은 저장·
  보상 없이 `Town {}` 으로 돌아온다. 터치 선택지는 둘까지라 질문을 나눈다.
- 엔딩의 배경은 `ui/endingPicture.ts` 의 `placeOf`(그림 키, 능선, 시간마다 곱하는 색)다. 그림이나 색을 바꾸면 네 계절에서 글자마다 대비 4.5 를 다시 잰다(버전 글자는 외곽선으로
  읽힌다). 별과 불꽃은 능선(`skyAt`) 위에만 그린다.
  - 에필로그는 제 그림(`bg-epilogue`, 지평선 y 530)이다. 능선(`FAR_HILLS`)과 분화구·창·굴뚝(`ui/eveningFx.ts`)의 자리는 그 그림의 px 라 그림을 바꾸면 다시 읽는다. 그림이 안 불리면 별하늘로 돈다.
- 엔딩의 움직임(`ui/endingFx.ts`)은 줄이 나타나는 때(`ENDING_AT`·`EPILOGUE_AT`)에 맞춰져 있고, 떠다니는 것은 글자 뒤에서 빛을 줄인다. 새 줄을 넣으면 `words` 에도 넣는다. 불꽃은
  요약 줄 양옆(`COLUMN`, 모든 글자에서 10px)과 에필로그의 위쪽 두 구석(`CORNER`, 작은 것)에만 터뜨린다.
- 전투가 아닌 화면의 배경은 `pack-backdrops.py` 의 `Picture` 에 `ground`(지평선을 놓을 줄)·`light`(밝기)·`mends`(틀린 곳에 덮을 조각)를 주고 글자의 대비 표를 `TEXT` 에 넣는다.

## 효과음 키트 (`src/sfxKit.ts`)

효과음은 전부 프로그램(소리 단계 목록)이고 합성기 하나가 재생한다. 소리 파일은 없다(`designing-retro-arcade-sound-kits` 스킬의
방식). 게임 코드는 이벤트 이름으로만 소리를 낸다: `Sfx.<이벤트>()`, 새 소리는 `Sfx.emit("tech:beam")`. 오실레이터를 직접
만드는 효과음은 새로 쓰지 않는다. BGM·날씨 bed·환경음·천둥은 `audio.ts` 에 있다.

- 효과음을 더하거나 고치면 커밋 전에 `bun run check:sound` 를 돌린다. 대상은 `registerSfx` 로 등록하는 모든 표(`sfxKit.ts`,
  `skillSfx.ts`)다. 표는 모듈 최상위에서 한 번 `registerSfx(표)` 로 등록하고, 그 모듈은 Phaser 를 값으로 import 하지
  않는다(`did not load under Bun`).
- 검사 항목: id 가 키와 같음, 1..24 단계, SE 0.6초·징글 1.6초 이하, 한 줄 `target`, `pitch` 선언, 같은 키를 두 표가 등록하지
  않음. dev 빌드의 `registerSfx` 도 같은 문제를 console.error 로 낸다.
- 징글은 드문 장면 전환(승리·레벨업·신기록·게임 오버·보스 등장·격노·밤)에만, 자주 나는 피드백은 SE 다. `nova` 는 드문
  궁극기라 징글 예산을 쓴다.
- `pitch` 는 "key"(흰 건반), "none"(잡음뿐), `{ offKey: "이유 한 줄" }` 이다. 음을 차례로 올릴 때는 같은 Hz 간격이 아니라
  음계를 따른다.
- "key" 프로그램은 지금 도는 BGM 의 조를 따라간다(`audio.ts` 의 `SFX_KEY_SHIFT`, `playBgm` 이 `setSfxKeyShift` 로 넘김).
  offKey·잡음·필터는 옮기지 않는다. 새 단조·선법 곡을 넣으면 키트의 잦은 음(C·E·G·A)이 곡이 치지 않는 음과 반음으로
  부딪히는지 보고 표에 한 줄 넣는다. 화성단조는 후보마다 잰다.
- 연달아 나는 소리끼리도 반음으로 부딪히지 않는지 본다(예: 결산의 `victory` 지속음 뒤 `pickup`).
- 재료는 정해진 것만 쓴다(square, pulse25·pulse12, triangle, sawtooth, sine, LFSR noise·metal, filter, drive, crush).
  모든 소리는 캐비닛(tone lowpass → soft clip, 천장 0.14)을 지나 sfxBus 로 간다. 천장은 master 2.8·리미터 -8dBFS 에 맞춘
  값이라 하나를 바꾸면 같이 바꾼다. 봉우리는 clip 이 다듬고 압축기는 BGM 과 겹칠 때만 일하게 둔다.
- 음량은 형제 소리와 견줘 정한다. 기준은 A 가중 50ms 최대(마스터 버스, 리미터 앞)이고 목표는 BGM -24~-25, 궁극기·보스 -18,
  전투 타격 -20, 주문·상태 -21~-22, 보상·장면 징글 -20~-23(타격을 덮지 않게), 확인·틱 -23~-25 다.
- 가장 잦은 소리는 음량 대신 대역으로 띄운다(메뉴 `move` 는 BGM 선율 대역 위의 고음 펄스). 낮은 소리에는 옥타브 위 square 를
  겹친다(노트북 스피커는 150Hz 아래를 거의 못 낸다).
- 같은 이벤트는 16ms 안에 2번까지만 난다(`emitSfx`).
- 재는 법: OfflineAudioContext 에 sfxBus → master 2.8 → 리미터 사본을 만들어 렌더하고, 소리 앞에 0.5초 무음을 둔다(없으면
  Chrome 압축기가 첫 순간의 짧은 소리를 12~14dB 깎는다).
