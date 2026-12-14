# TODO

완료되지 않은(진행 중) 작업과 앞으로 작업할 내용을 기록한다. 완료된 항목은 삭제한다.

## 진행 중

- 스프라이트 시트 전환(AGENTS.md "스프라이트 시트" 절). 받은 열일곱 장(주인공, 주인공 앞·뒤 걷기, KING SLIME, TROLL KING,
  MOSS GOLEM, GLACIER GOLEM, FLAME DRAKE, SLIME, GOBLIN, BAT, WOLF, WASP, SPIDER, ORC, NIGHT WISP, FROST MOTH, FIRE IMP)은
  전투, 필드의 주인공·보스, 보스 도감 아이콘과 일반 몬스터 열 종의 전투·맵·도감에 들어갔다. 남은 것:
  - 시트가 없는 캐릭터는 격자 그림이라 한 화면에 섞인다: 남은 일반 몬스터(YETI, SALAMANDER)와 희귀 변종(GOLDEN·MAGMA
    SLIME, CURSED GOBLIN, AURORA MOTH, GILDED IMP 포함: 한 무리에서 시트 종과 키 약 1.18배·그림체가 다르다), 거인, 동료,
    NPC·마을 사람. 시트를 받으면 `scripts/pack-sheets.py` 의 `SHEETS` 한 줄과 `sheets.ts`(일반 몬스터는
    `sheetMonsters.ts` 도)로 넣는다.
  - SILVER WASP·AURORA MOTH·GILDED IMP 은 원종의 격자를 제 팔레트로 그린 그대로라(`WASP_32`·`FROST_MOTH_32`·`FIRE_IMP_32`)
    필드에서 시트 원종과 그림체가 섞인다. `docs/sprite-prompts` 의 변종 카드로 원종 시트를 첨부해 받는다.
  - WASP·FROST MOTH 는 전투 키가 격자의 1.04·1.02배라 다른 종의 1.18배에 못 미친다(둘 다 10/29). 더 키우려면 나는 종의
    `FLY_LIFT` 나 `FoePlates` 의 판 배치를 바꿔야 한다(지금은 머리가 y 294 보다 높으면 판이 내려와 날개에 얹힌다).
  - 시트 주인공에는 무기·방패 겹쳐 그리기가 없다(타이틀 세이브 카드의 시트 그림에도 장비가 없다).
  - 전투 배경과 필드 타일·소품은 코드로 그린 그림 그대로다.
  - 주인공의 맵 걷기는 두 시트에서 온다(앞·뒤는 걷기 시트의 4걸음, 옆은 전체 시트의 달리기·전투 자세, 왼쪽은 오른쪽을
    뒤집음). 네 방향 한 장(`docs/sprite-prompts` 의 `hero-walk` 카드: 7x4, 행마다 서기 + 6걸음, `down`·`up`·`right`·`left`
    `0-6`)을 받으면 패커 `heroWalk`(칸 수·이름·배율), `sheets.ts` 의 `FIELD_WALKS`(옆도 제 행으로, 서 있기는 `atk0` 대신
    `right0`·`left0`, 왼쪽 행이 어긋났으면 오른쪽을 뒤집음), `hero-regions.py`, 카드의 `LIKE.walk` 를 고친다.
  - GOBLIN 의 FLEE 가 왼쪽을 본 채 오른쪽으로 미끄러진다: 시트의 `side` 를 뒤집어 쓴다.
  - HARDEN 동안 SLIME 이 `charge` 자세를 쥐게 한다(`enemyMove` 의 harden 분기).
  - HOWL 턴에 WOLF 가 `rage`(포효) 자세를 쥐게 한다(`enemyMove` 의 howl 분기). 프레임은 시트에 있고 `POSED_FOES.wolf` 의
    `poses` 에는 없다: 일반 종에 `rage` 가 없다는 `foePoses.test.ts` 의 기대를 같이 고친다.
  - `foePoses.test.ts` 의 "자세 없는 종" 예가 `yeti` 다. YETI 시트를 `POSED_FOES` 에 넣으면 시트 없는 다른 종으로 바꾼다.
  - BattleScene `FOE_XS` 위 주석의 무리 폭(그림 128px, 몸 100..124px, 다섯 마리 때 뒷줄이 앞줄 몸 뒤로 0..8px)은 격자 때
    값이다. 시트 종(SPIDER 는 다리까지 139px 로 다섯 마리면 이웃과 31px, FIRE IMP 은 날개까지 141px 로 33px 겹침)으로 다시
    재고 `FoePlates` 의 판 폭 근거도 본다.
  - 맵의 동료가 걷는 방향으로 옆·뒤 그림을 쓰게 한다(지금은 앞 그림을 좌우로만 뒤집는다. `faceRoamer` 를 같이 쓴다).
  - 전투의 동료는 맵 그림(`<키>`, 시트의 `idle`) 하나를 1배로 그린다. 시트 종 동료가 행동할 때 `charge`·`attack` 을 쓰게 한다.
  - 패커 `despill` 은 빈 곳에서 2px 안만 내린다. 그보다 안쪽에 남은 초록이 WOLF 에 81 sheet px(12곳, 가장 큰 것 26px. 전투
    시트 10텍셀, 맵 시트 1텍셀), WASP 전투 시트에 23텍셀이다(`charge` 의 날개 사이 조각 9, 다리 사이 틈 14). 범위를 시트별
    옵션으로 넓히거나 덩어리를 따로 지우고 전·후 텍셀 수를 견준다.
  - 보스 시트 셋(TROLL KING·MOSS GOLEM·FLAME DRAKE)은 아직 패커 `despill` 을 안 켰다(받은 시트의 테두리에 키 색이 남은 px:
    14393·13063·8920, GOBLIN 은 켜기 전 14548). 켜고 전투·맵에서 키 색이 남은 테두리 텍셀 수와 외곽선 색을 전·후로 견준다.

## 예정

(없음)
