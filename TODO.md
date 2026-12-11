# TODO

완료되지 않은(진행 중) 작업과 앞으로 작업할 내용을 기록한다. 완료된 항목은 삭제한다.

## 진행 중

- 스프라이트 시트 전환(AGENTS.md "스프라이트 시트" 절). 받은 여덟 장(주인공, 주인공 앞·뒤 걷기, KING SLIME, TROLL KING,
  MOSS GOLEM, FLAME DRAKE, SLIME, GOBLIN)은 전투, 필드의 주인공·보스, 보스 도감 아이콘과 SLIME·GOBLIN 의 전투·맵·도감에
  들어갔다. 남은 것:
  - 시트가 없는 캐릭터는 격자 그림이라 한 화면에 섞인다: GLACIER GOLEM, SLIME·GOBLIN 말고 일반 몬스터와 희귀 변종(GOLDEN·MAGMA
    SLIME, CURSED GOBLIN 포함: 한 무리에서 시트 종과 키 약 1.18배·그림체가 다르다), 거인, 동료, NPC·마을 사람. 시트를 받으면
    `scripts/pack-sheets.py` 의 `SHEETS` 한 줄과 `sheets.ts`(일반 몬스터는 `sheetMonsters.ts` 도)로 넣는다.
  - 시트 주인공에는 무기·방패 겹쳐 그리기가 없다(타이틀 세이브 카드의 시트 그림에도 장비가 없다).
  - 전투 배경과 필드 타일·소품은 코드로 그린 그림 그대로다.
  - 주인공의 맵 걷기는 두 시트에서 온다(앞·뒤는 걷기 시트의 4걸음, 옆은 전체 시트의 달리기·전투 자세, 왼쪽은 오른쪽을
    뒤집음). 네 방향 한 장(`docs/sprite-prompts` 의 `hero-walk` 카드: 7x4, 행마다 서기 + 6걸음, `down`·`up`·`right`·`left`
    `0-6`)을 받으면 패커 `heroWalk`(칸 수·이름·배율), `sheets.ts` 의 `FIELD_WALKS`(옆도 제 행으로, 서 있기는 `atk0` 대신
    `right0`·`left0`, 왼쪽 행이 어긋났으면 오른쪽을 뒤집음), `hero-regions.py`, 카드의 `LIKE.walk` 를 고친다.
  - GOBLIN 의 FLEE 가 왼쪽을 본 채 오른쪽으로 미끄러진다: 시트의 `side` 를 뒤집어 쓴다.
  - HARDEN 동안 SLIME 이 `charge` 자세를 쥐게 한다(`enemyMove` 의 harden 분기).
  - 맵의 동료가 걷는 방향으로 옆·뒤 그림을 쓰게 한다(지금은 앞 그림을 좌우로만 뒤집는다. `faceRoamer` 를 같이 쓴다).
  - 보스 시트 셋(TROLL KING·MOSS GOLEM·FLAME DRAKE)은 아직 패커 `despill` 을 안 켰다(받은 시트의 테두리에 키 색이 남은 px:
    14393·13063·8920, GOBLIN 은 켜기 전 14548). 켜고 전투·맵에서 키 색이 남은 테두리 텍셀 수와 외곽선 색을 전·후로 견준다.

## 예정

(없음)
