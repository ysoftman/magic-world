# TODO

완료되지 않은(진행 중) 작업과 앞으로 작업할 내용을 기록한다. 완료된 항목은 삭제한다.

## 진행 중

- 스프라이트 시트 전환(AGENTS.md "스프라이트 시트" 절). 받은 서른여섯 장(주인공, 주인공 네 방향 걷기, KING SLIME, TROLL KING,
  MOSS GOLEM, GLACIER GOLEM, FLAME DRAKE, SLIME, GOLDEN SLIME, MAGMA SLIME, GOBLIN, CURSED GOBLIN, BAT, WOLF, WASP, SILVER WASP,
  SPIDER, ORC, NIGHT WISP, FROST MOTH, AURORA MOTH, YETI, FIRE IMP, GILDED IMP, SALAMANDER, 마을 사람 FARMER·FISHER·TRAVELER 의
  걷기, 서 있는 NPC ELDER·SHOP·GUARD·HUNTER·GAMBLER·ARENA·BLACKSMITH·PEDDLER)은 전투, 필드의 주인공·보스, 보스 도감 아이콘과
  일반 몬스터 열두 종·변종 여섯의 전투·맵·도감, 마을을 걷는 세 사람과 서 있는 일곱 NPC, 필드의 떠돌이 상인에 들어갔다. 시트가
  없는 캐릭터는 없다(격자는 시트가 안 불릴 때의 그림이다). 남은 것:
  - WASP·FROST MOTH 는 전투 키가 격자의 1.04·1.02배라 다른 종의 1.18배에 못 미친다(둘 다 10/29). 더 키우려면 나는 종의
    `FLY_LIFT` 나 `FoePlates` 의 판 배치를 바꿔야 한다(지금은 머리가 y 294 보다 높으면 판이 내려와 날개에 얹힌다).
  - 주인공 전투 시트의 그늘진 주먹(`run0`·`run1`·`run3..5`·`atk1`·`hurt3`)이 `hero-regions.py` 에서 가죽으로 분류되어 NIGHT 외형에서 흰
    주먹이 된다(금테에 닿은 갈색 규칙). 부츠·벨트의 가죽과 가르는 색이나 자리를 재서 피부로 둔다.
  - 시트 주인공에는 무기·방패 겹쳐 그리기가 없다(타이틀 세이브 카드의 시트 그림에도 장비가 없다).
  - GOBLIN 의 FLEE 가 왼쪽을 본 채 오른쪽으로 미끄러진다: 시트의 `side` 를 뒤집어 쓴다.
  - HARDEN 동안 SLIME 이 `charge` 자세를 쥐게 한다(`enemyMove` 의 harden 분기).
  - HOWL 턴에 WOLF 가 `rage`(포효) 자세를 쥐게 한다(`enemyMove` 의 howl 분기). 프레임은 시트에 있고 `POSED_FOES.wolf` 의
    `poses` 에는 없다: 일반 종에 `rage` 가 없다는 `foePoses.test.ts` 의 기대를 같이 고친다.
  - BattleScene `FOE_XS` 위 주석의 무리 폭(그림 128px, 몸 100..124px, 다섯 마리 때 뒷줄이 앞줄 몸 뒤로 0..8px)은 격자 때
    값이다. 시트 종(SPIDER 는 다리까지 139px 로 다섯 마리면 이웃과 31px, FIRE IMP 은 날개까지·SALAMANDER 는 꼬리까지 141px 로
    33px 겹침)으로 다시 재고 `FoePlates` 의 판 폭 근거도 본다.

- 움직임이 있는 새 시트로 바꾸기(방법은 `docs/sprite-prompts/between.md`). 몬스터의 맵 걸음 23종, 마을 사람 셋의 걷기, NPC 여덟의 서기와 걷기, 몬스터의 전투 23종은 게임에 넣었다(2026-12-30). 다시 뽑을 칸은 GOBLIN 전투의 `charge` 하나다(가까운 팔이 없다). 생성은 ChatGPT·Gemini 무료 한도와 ego
  lite 로 한다(AGENTS.md "스프라이트 그림 생성" 절). 사용자 결정(2026-12-30)으로
  모두 Gemini(다섯 시간에 15~18장)로 먼저 뽑고, ChatGPT(하루 두세 장)와 agy(한 주에 여섯 장쯤, 다음은 2027-01-02 23:48)는 한도가 풀리면
  흠이 큰 것부터 다시 뽑아 더 나은 쪽을 고른다. 2026-12-30 에 시트를 다 받아 새로 받을 것은 없다. 사이 컷을 다시
  뽑아 견주는 일은 열한 종 모두 끝났다(`received.md` 의 "다시 뽑을 칸"). 새 칸이 더 나을 때만 바꾸고 급하지 않다.
  걷기와 서 있는 NPC(뒤까지)도 다시 뽑을 때는 인형 안내 없이 게임의 지금 자세를 두고 빈칸만 받는다. 남은 흠과 쓰지 않은 칸의 까닭은
  `docs/sprite-prompts/received.md` 에 있다.
  - 걷기를 새로 받으면 발의 순서부터 보고, 조립할 수 없는 행만 짧은 프롬프트(한 방향, 큰 칸 여덟)로 다시 뽑는다: 7x4 로 받은 GOBLIN·WOLF 는
    앞·뒤의 여섯 걸음이 거의 같은 발이었고, 한 방향만 뽑은 WOLF 의 뒤와 옆은 맞게 왔다.
  - 받은 옆 시트의 눈 감은 칸과 알아챔 앞뒤 칸(GOBLIN 의 `notice alert2`)은 게임이 아직 쓰지 않는다: 서 있는 로머의 깜빡임과 `!` 의 앞뒤 자세로 쓸 수 있다. 쓸 수 있는
    종은 `received.md` 의 "게임에 넣은 맵 걸음에 남은 것" 에 있다. 서 있는 NPC 시트의 4행(왼쪽 옆 다섯 칸, 뒤 두 칸)도 아직 쓰지 않는다.

- 배경·건물·자연물을 생성 이미지로 바꾸기(사용자 요청, 2026-12-31. AGENTS.md "배경·건물·자연물·소품 그림" 절). 무료 한도가 풀릴 때마다 묻지 않고
  이어서 한다. Gemini 로 먼저 받고, ChatGPT(2027-01-01 17:45 뒤)와 `agy`(2027-01-02 23:48 뒤)의 무료 한도도 같이 쓴다(사용자 요청). 받은 원본, 배치 그림, 프롬프트와 끝내지 못한 작업은 `~/workspace/magic-world-work/pwcheck/` 에 옮겨 두었다. 이어서 할 때는
  `rsync -a ~/workspace/magic-world-work/pwcheck/ /tmp/pwcheck/` 로 되돌린다(스크립트의 경로가 `/tmp/pwcheck` 다). 보내는 방법은 `env-art/SEND.md`. 전투 배경 열 장, 타이틀,
  마을 일터 여섯과 동굴 입구, 나무·바위, 소품 열네 가지, HOME 네 단계·표지판·심연 관문·밭, 작물, 낚시 화면, 아이템 아이콘, 물과 용암, 구역과 길의 바닥, 필드 소품 넷, 엔딩의 그림은 넣었다. 남은 것:
  - 받을 그림: Gemini 는 `town-props-1`·`field-props-2`(동굴·화산·심연의 소품), ChatGPT 는 `town-home-gpt-1`(HOME 앞 세 단계를 한 생성기로), agy 는 흠이 큰
    소품 먼저, 그다음 `crops-agy-1`. 예약은 모두 꺼 두었다.
  - HOME 의 집 안 그림: 묶음은 끝났고 놓을 자리(새 HOME 패널)가 남았다. 합치는 법은 `env-art/landmarks/NEXT.md`. 쉴 때 방이 떠오르는 연출(`restRoom.ts`)도 거기에 있다.

- 직접 만든 이펙트와 화면 다듬기(2026-12-31 에 시작, 2027-01-01 에 멈춤). 자리는 위의 `pwcheck/` 기준이고, 끝난 팀의 인수인계는 `fx/out/<이름>/NEXT.md` 다. 남은 것:
  - **걷는 것의 그림자가 하나도 나오지 않는다(먼저 고칠 것)**: 영웅·NPC·몬스터의 드리운 그림자, 몬스터 발밑 자국, 물에 비친 영웅, 등불 곁 그림자. `shadeFx.ts` 의 `addGroundShade` 가 CREATE 에서 깊이로 걷는
    것을 고르는데, `standing.ts` 의 `stand()` 는 첫 POST_UPDATE 에서야 깊이를 준다. 고치던 사본은 `fx/shade/`. 고친 뒤 외곽 링 소실과 프레임 비용을 다시 잰다.
  - 글꼴 하나로(Press Start 2P 빼기): 고치던 사본은 `fx/trims/`. 폭 계산과 `AGENTS.md` 의 글꼴 규칙도 같이 바꾼다.
  - 농장·부엌·HOME 패널의 연출: 고치던 사본은 `fx/panels/`. 그다음이 나머지 패널이다.
  - 전투 이펙트 5~10묶음: `fxbg/bundle5.patch`~`bundle10.patch`(확인하지 않았다). 굽는 동안의 33ms 넘는 프레임(6배 감속에서 66 → 117개)과 텍스처 양(287 → 327MB)도 줄인다.
  - 축제 불꽃을 `shells.ts` 로(먼저 `glow` 에 `setScrollFactor(0)`). 새 필드 소품(고사리·갈대)의 바람.
  - 잴 것: 전경을 넣은 뒤의 맵 진입 시간, 설원 밤의 프레임 비용(6배 감속 0.75ms), 별 조각의 비용. 고를 것: 해질녘 설원의 피부색(`SKY`), 숲 구역의 짙기(`sceneryFloors.ts`).

- 전투에서 한 프레임만 보이는 칸.
  - 주인공이 맞은 뒤 `steady > steady2(1프레임) > dip` 이 잦다(예약해 싸운 725초에 58~71번, 전부터 있던 것).
  - 나는 종의 날갯짓에 한 프레임짜리 칸이 가끔 몇 초 몰린다(BAT 45초 기록 10번 중 2번). `BattleScene` 이 `this.time.now / (4 * f.beatMs)` 로 칸을 골라 칸 경계가 프레임
    경계와 겹치는 때로 보이지만 확정하지 않았다.

## 예정

(없음)
