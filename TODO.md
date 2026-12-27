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
  - 러너(`src/ui/Runner.ts` 의 `turn`·`picture`)가 가는 방향의 그림을 고르는 판정은 `sceneCommon` 의 `faceRoamer`·`roamerPicture`
    와 같은 것을 따로 둔 것이다(그때 `sceneCommon.ts` 를 다른 작업이 고치고 있었다). 하나로 합쳐 러너도 그것을 부르게 한다.
  - WASP·FROST MOTH 는 전투 키가 격자의 1.04·1.02배라 다른 종의 1.18배에 못 미친다(둘 다 10/29). 더 키우려면 나는 종의
    `FLY_LIFT` 나 `FoePlates` 의 판 배치를 바꿔야 한다(지금은 머리가 y 294 보다 높으면 판이 내려와 날개에 얹힌다).
  - 시트 주인공에는 무기·방패 겹쳐 그리기가 없다(타이틀 세이브 카드의 시트 그림에도 장비가 없다).
  - 전투 배경과 필드 타일·소품은 코드로 그린 그림 그대로다.
  - GOBLIN 의 FLEE 가 왼쪽을 본 채 오른쪽으로 미끄러진다: 시트의 `side` 를 뒤집어 쓴다.
  - HARDEN 동안 SLIME 이 `charge` 자세를 쥐게 한다(`enemyMove` 의 harden 분기).
  - HOWL 턴에 WOLF 가 `rage`(포효) 자세를 쥐게 한다(`enemyMove` 의 howl 분기). 프레임은 시트에 있고 `POSED_FOES.wolf` 의
    `poses` 에는 없다: 일반 종에 `rage` 가 없다는 `foePoses.test.ts` 의 기대를 같이 고친다.
  - BattleScene `FOE_XS` 위 주석의 무리 폭(그림 128px, 몸 100..124px, 다섯 마리 때 뒷줄이 앞줄 몸 뒤로 0..8px)은 격자 때
    값이다. 시트 종(SPIDER 는 다리까지 139px 로 다섯 마리면 이웃과 31px, FIRE IMP 은 날개까지·SALAMANDER 는 꼬리까지 141px 로
    33px 겹침)으로 다시 재고 `FoePlates` 의 판 폭 근거도 본다.
  - 맵의 동료가 걷는 방향으로 옆·뒤 그림을 쓰게 한다(지금은 앞 그림을 좌우로만 뒤집는다. `faceRoamer` 를 같이 쓴다).
  - 전투의 동료는 맵 그림(`<키>`, 시트의 `idle`) 하나를 1배로 그린다. 시트 종 동료가 행동할 때 `charge`·`attack` 을 쓰게 한다.
  - 패커 `despill` 은 빈 곳에서 2px 안만 내린다. 그보다 안쪽에 남은 초록이 WOLF 에 81 sheet px(12곳, 가장 큰 것 26px. 전투 시트
    10텍셀, 맵 시트 1텍셀), WASP 전투 시트에 23텍셀(`charge` 의 날개 사이 조각 9, 다리 사이 틈 14), SILVER WASP 에
    17텍셀이다(`charge` 의 턱 밑·앞다리 사이 14). GUARD 의 얼룩을 지운 `key_hue` 가 그 방법이니(키 색 계열의 고유색이 없는
    시트에만) 세 시트의 고유색에 초록 계열이 없는지 보고 켜서 전·후 텍셀 수와 날개·다리 색을 견준다.
  - 보스 시트 셋(TROLL KING·MOSS GOLEM·FLAME DRAKE)은 아직 패커 `despill` 을 안 켰다(받은 시트의 테두리에 키 색이 남은 px:
    14393·13063·8920, GOBLIN 은 켜기 전 14548). 켜고 전투·맵에서 키 색이 남은 테두리 텍셀 수와 외곽선 색을 전·후로 견준다.

- 움직임이 있는 새 시트로 다시 뽑기(`docs/sprite-prompts/`, `redo` 카드 58장). 받은 것은 `goblin-battle.png`·`slime-map.png` 둘이고
  (1248x832, 아직 게임에 안 넣음) 나머지는 없다. 다음은 주인공 걷기, 그다음 GOBLIN·BAT·WOLF 맵이다. 변종은 원종의 새 시트를 받은
  뒤다. 생성은 sprite-gen(`gen --provider antigravity` 또는 `codex --model gpt-6-luna`)으로 카드의 프롬프트와 그림 1·2 를 그대로
  넘기면 된다. 무료 한도: codex 는 2026-12-29 12:55 뒤, Antigravity 는 2027-01-03 쯤 풀린다.
  - GOBLIN 맵의 첫 시트는 걸음은 맞았지만 걷는 칸이 자세 안내 인형처럼 홀쭉했다. 카드에 체형 문구(`BODY_KEPT`)를 더했고 아직
    통하는지 모른다. 통하면 다른 다리 달린 종도 그대로 뽑는다.
  - 걷기: 주인공은 새 디자인 시트를 받으면 `hero-walk.png` 를 바꾸고 `sheetLooks.ts` 의 `setWalkDressed` 조건을 풀어 걷기 시트를
    쓰게 하고(지금은 `heroField` 의 뒤집은 걸음), 패커의 배율·`key_hue`, `hero-regions.py`(`drawn()` 이 `key_hue` 를 안 읽는다)를
    본다. 1248x832 로 오면 서 있는 키가 163px 쯤이라 10/23 이 71px 이고 칸이 70x100 그대로다. 마을 사람은 패커를 다시 돌려
    쓸 옆 행(`only`)·배율을 보고 `sprite-prompt-refs.py` 를 돌린다.
  - NPC(7x4): 패커 여덟 항목의 배율·`step`·세우는 기준, `npcSheets.ts` 의 숨 네 칸·반쯤 감기·입 여닫기·고유 동작·옆과 뒤,
    `BLINK_ON` 다시 재기. 새 프레임이 없으면 지금의 네 칸으로 돈다.
  - 몬스터 전투(4x3): `foePoses.ts` 의 새 이름, 대기 네 칸 순환, `lunge recover reel gather` 를 보일 때(`gather` 가 PARRY 큐로
    읽히지 않게), 숨결 `focus`·말풍선 높이·미리 굽기 시간. 나는 종은 날개 때문에 몸 상자 폭이 칸마다 달라 몸통에 맞춰
    세우는 패커 옵션이 필요하다.
  - 몬스터 맵(4x4): `<키>Field` 는 맵 시트, `<키>Icon` 은 전투 시트의 `idle`. 로머·러너·동료·TROLL KING 이 방향별 네 칸을 속도에
    맞춰 틀고, 서 있을 때 `idle back side`, `!` 때 `alert` 를 쓴다. 이동 칸이 있는 종은 `hop()` 을 끄고 앞 그림을 좌우로
    뒤집지 않는다. 전투의 동료는 맵의 `<키>`(새 `idle` 은 정면)를 쓰니 `side` 로 바꿔야 적을 본다.
- 마을 NPC 가 대화할 때 영웅 반대쪽을 보는 것으로 보인다: 시트 일곱이 모두 왼쪽을 보는데 `TownScene` 의
  `setFlipX(this.player.x < npc.x)` 는 영웅이 왼쪽일 때 뒤집는다(PEDDLER 는 `facesLeft` 로 이미 가렸다). 시트와 격자를 갈라
  고치고 게임에서 본다.

## 예정

(없음)
