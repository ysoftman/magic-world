# TODO

완료되지 않은(진행 중) 작업과 앞으로 작업할 내용을 기록한다. 완료된 항목은 삭제한다.

## 진행 중

- 스프라이트 시트 전환(AGENTS.md "스프라이트 시트" 절). 받은 서른여섯 장(주인공, 주인공 네 방향 걷기, KING SLIME, TROLL KING,
  MOSS GOLEM, GLACIER GOLEM, FLAME DRAKE, SLIME, GOLDEN SLIME, MAGMA SLIME, GOBLIN, CURSED GOBLIN, BAT, WOLF, WASP, SILVER WASP,
  SPIDER, ORC, NIGHT WISP, FROST MOTH, AURORA MOTH, YETI, FIRE IMP, GILDED IMP, SALAMANDER, 마을 사람 FARMER·FISHER·TRAVELER 의
  걷기, 서 있는 NPC ELDER·SHOP·GUARD·HUNTER·GAMBLER·ARENA·BLACKSMITH·PEDDLER)은 전투, 필드의 주인공·보스, 보스 도감 아이콘과
  일반 몬스터 열두 종·변종 여섯의 전투·맵·도감, 마을을 걷는 세 사람과 서 있는 일곱 NPC, 필드의 떠돌이 상인에 들어갔다. 시트가
  없는 캐릭터는 없다(격자는 시트가 안 불릴 때의 그림이다). 남은 것:
  - NPC 시트 여덟(서 있는 NPC 의 `<id>Npc`)은 외곽선이 맵 크기에서 1텍셀이라 어두운 필드 바닥에서 묻힌다. 동굴 상인 자리에서
    PEDDLER 의 링 소실이 낮 54%·밤 84%다(같은 자리 동굴 몬스터 11~15·26~32%, 주인공 걷기 11·24%. 수치는 패커 `peddlerNpc`
    위 주석). 패커에서 외곽 텍셀에 그 칸 아래 가장 어두운 원본 px 를 쓰면 4.5·17%(화산 0·8%)로 준다. 여덟 시트에 같이 넣을지
    정하고, 넣으면 전·후 링 소실(AGENTS.md "외곽 링 소실" 절, 마을 서는 자리·필드 상인 자리)과 마을·동굴 스크린샷으로 본다.
  - WASP·FROST MOTH 는 전투 키가 격자의 1.04·1.02배라 다른 종의 1.18배에 못 미친다(둘 다 10/29). 더 키우려면 나는 종의
    `FLY_LIFT` 나 `FoePlates` 의 판 배치를 바꿔야 한다(지금은 머리가 y 294 보다 높으면 판이 내려와 날개에 얹힌다).
  - 주인공 전투 시트의 그늘진 주먹(`run0`·`run1`·`run3..5`·`atk1`·`hurt3`)이 `hero-regions.py` 에서 가죽으로 분류되어 NIGHT 외형에서 흰
    주먹이 된다(금테에 닿은 갈색 규칙). 부츠·벨트의 가죽과 가르는 색이나 자리를 재서 피부로 둔다.
  - 시트 주인공에는 무기·방패 겹쳐 그리기가 없다(타이틀 세이브 카드의 시트 그림에도 장비가 없다).
  - 전투 배경과 필드 타일·소품은 코드로 그린 그림 그대로다.
  - GOBLIN 의 FLEE 가 왼쪽을 본 채 오른쪽으로 미끄러진다: 시트의 `side` 를 뒤집어 쓴다.
  - HARDEN 동안 SLIME 이 `charge` 자세를 쥐게 한다(`enemyMove` 의 harden 분기).
  - HOWL 턴에 WOLF 가 `rage`(포효) 자세를 쥐게 한다(`enemyMove` 의 howl 분기). 프레임은 시트에 있고 `POSED_FOES.wolf` 의
    `poses` 에는 없다: 일반 종에 `rage` 가 없다는 `foePoses.test.ts` 의 기대를 같이 고친다.
  - BattleScene `FOE_XS` 위 주석의 무리 폭(그림 128px, 몸 100..124px, 다섯 마리 때 뒷줄이 앞줄 몸 뒤로 0..8px)은 격자 때
    값이다. 시트 종(SPIDER 는 다리까지 139px 로 다섯 마리면 이웃과 31px, FIRE IMP 은 날개까지·SALAMANDER 는 꼬리까지 141px 로
    33px 겹침)으로 다시 재고 `FoePlates` 의 판 폭 근거도 본다.
  - 패커 `despill` 은 빈 곳에서 2px 안만 내린다. 그보다 안쪽에 남은 초록이 WOLF 에 81 sheet px(12곳, 가장 큰 것 26px. 전투 시트
    10텍셀, 맵 시트 1텍셀), WASP 전투 시트에 23텍셀(`charge` 의 날개 사이 조각 9, 다리 사이 틈 14), SILVER WASP 에
    17텍셀이다(`charge` 의 턱 밑·앞다리 사이 14). GUARD 의 얼룩을 지운 `key_hue` 가 그 방법이니(키 색 계열의 고유색이 없는
    시트에만) 세 시트의 고유색에 초록 계열이 없는지 보고 켜서 전·후 텍셀 수와 날개·다리 색을 견준다.
  - 보스 시트 셋(TROLL KING·MOSS GOLEM·FLAME DRAKE)은 아직 패커 `despill` 을 안 켰다(받은 시트의 테두리에 키 색이 남은 px:
    14393·13063·8920, GOBLIN 은 켜기 전 14548). 켜고 전투·맵에서 키 색이 남은 테두리 텍셀 수와 외곽선 색을 전·후로 견준다.

- 움직임이 있는 새 시트로 다시 뽑기(`docs/sprite-prompts/`). 받은 것은 `goblin-battle.png`·`slime-map.png`·
  `bat-walk.png`·`goblin-walk-1.png`·`wolf-walk-*.png` 다섯 종류이고(게임에 넣었다) 주인공 걷기는 2026-12-27 에 넣었다. 네 걸음인 `slime-map.png` 는
  맞게 돌아 다시 뽑지 않는다. 생성은 ChatGPT·Gemini 무료 한도와 ego
  lite 로 한다(AGENTS.md "스프라이트 그림 생성" 절). 사용자 결정(2026-12-30)으로
  모두 Gemini(다섯 시간에 15~18장)로 먼저 뽑고, ChatGPT(하루 두세 장)와 agy(한 주에 여섯 장쯤, 다음은 2027-01-02 23:48)는 한도가 풀리면
  흠이 큰 것부터 다시 뽑아 더 나은 쪽을 고른다. 2026-12-30 에 카드의 시트를 다 받아 새로 받을 것은 없다. 다시 뽑아 견줄 것은 사이 컷에서
  안 쓰거나 많이 고칠 칸이 있는 열 종이다(ORC, AURORA MOTH, SILVER WASP, FROST MOTH, BAT, SALAMANDER, GLACIER GOLEM, FIRE IMP, TROLL KING, YETI. 칸은
  `received.md`). 새 칸이 더 나을 때만 바꾸고, 모두 지금 컷으로 이어지니 급하지 않다.
  몬스터 전투와 맵, 사람의 걷기는 다 받았고(HUNTER 의 앞·옆은 거절되어 조립한다), 서 있는 NPC 시트 여덟도 빈칸 없이 찼다. 걷기·서 있는 NPC 도 인형 안내 없이 게임의 지금 자세를 두고 빈칸만 받는다(NPC 의
  뒤만 카드 그대로 보낸다). 받은 카드는 `cards/came.js` 의 `P.CAME`, 스크립트가 지금 그림으로 만드는 것은 `P.MADE`, 다른 카드가 대신해
  뽑지 않는 것은 `P.COVERED` 에 있고, 시트마다 고칠 칸과 게임에 넣을 때의 값은 `docs/sprite-prompts/received.md` 에 있다.
  전투 4x3 과 사이 컷(`-motion`) 카드는 인형 안내 없이, 있는 자세 여섯을 두고 빈 여섯 칸만 받는다. `-motion` 카드는 23종에 다
  있고 모두 받았다.
  - 종마다의 체형으로 그린 안내 그림(`sprite-prompt-refs.py` 의 `gait-<id>`)과 체형 문구로 뽑은 첫 석 장(BAT·GOBLIN·WOLF)은 체형과 그림체는 맞게 왔지만
    GOBLIN·WOLF 의 발이 틀렸다: 앞·뒤의 여섯 걸음이 거의 같은 발이고, 옆은 가까운 다리가 늘 앞이다. 4행도 앞의 두 칸이 옆모습으로 왔다. 발의
    순서부터 보고, 조립할 수 없는 행만 짧은 프롬프트(한 방향, 큰 칸 여덟)로 다시 뽑는다: WOLF 의 뒤와 옆이 그렇게 맞게 왔다.
  - 조립한 맵 걸음 시트와 NPC 시트(`npc-<id>-walk.png`·`npc-<id>-motion.png`)는 게임에 아직 넣지 않았다. HUNTER 의 왼쪽
    걷기는 옆모습이 아니라 앞으로 선 몸의 대역이니 넣을 때 보고 정한다.
  - 걷기: 마을 사람은 새 시트를 받으면 패커를 다시 돌려 쓸 옆 행(`only`)·배율을 본다. 앞으로
    걷는 줄의 뒤쪽 칸이 뒷모습으로 오는 일이 잦으니(주인공 세 장 모두) 그런 시트는 `hero-walk-sheet.py` 처럼 여러 장에서 고른다.
  - NPC(7x4): 시트를 받으면 패커 항목의 배율·`step`·세우는 기준을 정하고 `src/npcMotion.ts` 의 `ACTS`(고유 동작의 칸별 시간)를
    그림에 맞춘다. 옆·뒤(4행)는 아직 게임이 쓰지 않는다. 걷기 시트는 패커 `WALKS` 와 `npcSheets.ts` 의 `WALK_URLS` 에 한 줄씩이다.
  - 몬스터 전투(4x3): 스물두 종을 모두 받았다. 패커 `BATTLES` 에 한 줄을 넣으면 게임이 새 동작으로 싸운다(GOBLIN 이 그렇다). 종마다 숨결
    `focus`·말풍선 높이·칸 폭(접촉 자리)·부팅 시간(종마다 약 10ms 는다)을 본다. 젤리는 네 칸이 숨처럼 읽히는지 보고
    아니면 박자를 따로 정한다. 나는 종은 날개 때문에 몸 상자 폭이 칸마다 달라 몸통에 맞춰 세우는 패커 옵션이 필요하고, 새 칸의
    px 로 `battleBends.ts` 의 `BEATS` 를 다시 읽거나(시트가 네 칸을 그리면) 그 줄이 쓰이지 않는지 본다.
    새 전투 시트를 넣은 종은 그 자세가 바뀌니 `scripts/battle_cuts/<키>.py` 의 조립한 컷도 다시 만들고, 별을 덮는 데
    쓴 `refs/fill-<id>.png` 는 지운다.
    시트를 통째로 갈기보다 새 여섯 칸만 `drawn.py` 의 `DRAWN` 처럼 지금 컷 위에 얹는 쪽이 낫다(ORC 를 정지 그림으로 해 봄: 배율 하나로
    맞고, 처음 시트의 좌표를 그대로 쓴다). `DRAWN` 이 종마다 둘째 파일과 4x3 을 읽게 하고 `tests/unit/battleCuts` 를 같이 본다.
  - 몬스터 전투의 사이 컷(4x3, `<id>-motion` 카드): 지금은 부위를 잘라 조립한 컷으로 돈다(새로 그려 온 칸이 있으면 그것이
    먼저다). 23종을 모두 받았다(`<지금 이름>-motion-1.png`). 종마다 쓸 칸·고칠 칸과 같이 뺄 조립 컷은 `received.md` 의 "전투 사이 컷" 에
    있다: 지금 컷 위에 얹고 전투를 본다. 패커의 `new_sheets` 는 `<이름>-motion.png` 한 장만 넣고 전투 줄(`BATTLES`)의 `more` 를
    덮어쓴다: 여러 장을 잇는 FLAME DRAKE(사이 컷 두 장)와 SPIDER·SALAMANDER(전투 두 장)를 넣기 전에 이어 붙이게 고친다.
    고칠 칸이 있는 종은 받은 시트를 그대로 묶지 않고, 고친 시트를 조립 스크립트로 만들어 묶는다. 같이 빼거나 다시 만들 컷도
    `received.md` 에 종마다 있다. `scripts/battle_cuts/drawn.py` 와 `tests/unit/battleCuts` 의 `DRAWN` 에서는 SALAMANDER `coilB`, SPIDER `pushA`,
    YETI `pushA pushB` 를 지우고 GLACIER GOLEM 의 `pushB` 를 `lungeA` 로 바꾼다. `ready3` 을 빼는 종(WOLF·SLIME·SPIDER 와 나는 종·불꽃 여섯)은 그
    테스트의 `FINE_POSES` 예외로 둔다. WOLF·SLIME·SPIDER 는 BattleScene `syncPose`·`restingPose` 가 `has("ready3")` 로 "무대를 기다릴 때도 움직이는
    종" 을 가려서, 그냥 빼면 다시 한 그림에 멈춘다: 그 검사를 남는 사이 칸(`idle01` 등)으로 바꾼다.
  - 몬스터 맵(7x4): 시트를 `<지금 이름>-walk.png` 로 받아 패커 `MAPS` 에 한 줄을 넣으면 게임이 그 칸으로 걷는다. 그 종의
    `MONSTER_STEPS` 줄을 지운다. 4행의 숨 내쉰 칸(`idle2 back2 sideOut`)·눈 감은 칸(`sideBlink`)·알아챔 앞뒤 칸(`notice alert2`)은
    게임이 아직 쓰지 않는다: 서 있는 로머의 숨·깜빡임과 `!` 의 앞뒤 자세로 쓸 수 있다.

## 예정

(없음)
