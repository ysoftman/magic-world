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

- 움직임이 있는 새 시트로 바꾸기(`docs/sprite-prompts/`). 몬스터의 맵 걸음 23종, 마을 사람 셋의 걷기, NPC 여덟의 서기와 걷기, 몬스터의 전투 23종은 게임에 넣었다(2026-12-30). 다시 뽑을 칸은 GOBLIN 전투의 `charge` 하나다(가까운 팔이 없다). 생성은 ChatGPT·Gemini 무료 한도와 ego
  lite 로 한다(AGENTS.md "스프라이트 그림 생성" 절). 사용자 결정(2026-12-30)으로
  모두 Gemini(다섯 시간에 15~18장)로 먼저 뽑고, ChatGPT(하루 두세 장)와 agy(한 주에 여섯 장쯤, 다음은 2027-01-02 23:48)는 한도가 풀리면
  흠이 큰 것부터 다시 뽑아 더 나은 쪽을 고른다. 2026-12-30 에 카드의 시트를 다 받아 새로 받을 것은 없다. 사이 컷을 다시
  뽑아 견주는 일은 열한 종 모두 끝났다(`received.md` 의 "다시 뽑을 칸"). 새 칸이 더 나을 때만 바꾸고 급하지 않다.
  걷기와 서 있는 NPC 도 다시 뽑을 때는 인형 안내 없이 게임의 지금 자세를 두고 빈칸만 받는다(NPC 의 뒤만 카드 그대로 보낸다). 받은 카드는 `cards/came.js` 의 `P.CAME`, 스크립트가 지금 그림으로 만드는 것은 `P.MADE`, 다른 카드가 대신해
  뽑지 않는 것은 `P.COVERED` 에 있고, 남은 흠과 쓰지 않은 칸의 까닭은 `docs/sprite-prompts/received.md` 에 있다.
  전투 4x3 과 사이 컷(`-motion`) 카드는 인형 안내 없이, 있는 자세 여섯을 두고 빈 여섯 칸만 받는다. 23종을 모두 받았다.
  - 종마다의 체형으로 그린 안내 그림(`sprite-prompt-refs.py` 의 `gait-<id>`)과 체형 문구로 뽑은 첫 석 장(BAT·GOBLIN·WOLF)은 체형과 그림체는 맞게 왔지만
    GOBLIN·WOLF 의 발이 틀렸다: 앞·뒤의 여섯 걸음이 거의 같은 발이고, 옆은 가까운 다리가 늘 앞이다. 4행도 앞의 두 칸이 옆모습으로 왔다. 발의
    순서부터 보고, 조립할 수 없는 행만 짧은 프롬프트(한 방향, 큰 칸 여덟)로 다시 뽑는다: WOLF 의 뒤와 옆이 그렇게 맞게 왔다.
  - 받은 옆 시트의 눈 감은 칸과 알아챔 앞뒤 칸(GOBLIN 의 `notice alert2`)은 게임이 아직 쓰지 않는다: 서 있는 로머의 깜빡임과 `!` 의 앞뒤 자세로 쓸 수 있다. 쓸 수 있는
    종은 `received.md` 의 "게임에 넣은 맵 걸음에 남은 것" 에 있다. 서 있는 NPC 시트의 4행(왼쪽 옆 다섯 칸, 뒤 두 칸)도 아직 쓰지 않는다.

- 배경·건물·자연물을 생성 이미지로 바꾸기(사용자 요청, 2026-12-31. AGENTS.md "배경·건물·자연물·소품 그림" 절). 무료 한도가 풀릴 때마다 묻지 않고
  이어서 한다. 받은 원본, 배치 그림, 프롬프트는 `/tmp/pwcheck/env-art/` 의 `raw/`·`guides/`·`prompts/` 에 있다(재부팅하면 사라진다). 전투 배경 열 장, 타이틀,
  마을 일터 여섯과 동굴 입구, 나무·바위, 소품 열네 가지는 넣었다. 남은 것:
  - HOME 네 단계·심연 관문·표지판·밭 한 장(`town-home`), 작물 아홉 한 장(`crops`). Gemini 로 받는다. 집은 일터와 같은 그림체여야 한다.
  - 일터 여섯을 ChatGPT 로 받은 판(`raw/town-buildings-gpt-1.png`)과 견주어 하나로 정한다. 외곽선과 색은 ChatGPT 판이 캐릭터에 더 가깝다.
  - 제단과 봉인의 룬이 가는 십자가로 읽힌다: 눈은 크게, 줄기는 굵게 고친다.
  - 비와 눈이 땅 선(y 440)에 끊긴 흰 줄을 남긴다. 그림 배경에는 턱이 없어 떠 보인다(`BattleWeather.ts`·`PixelWeather.ts`).
  - 가을 낮의 `ARENA` 안내 글자가 하늘과 밝기가 비슷하다. 뒷판을 볼 것.
  - 바닥은 용암부터다. 밝은 주황에 옅은 껍질이 뜬 이어지는 무늬를 용암 칸 밑에 깔고 천천히 흘린다. 물도 같은 방법이 되는지 본다. 풀·길·눈·재는 그대로 둔다.

- 전투에서 한 프레임만 보이는 칸.
  - 주인공이 맞은 뒤 `steady > steady2(1프레임) > dip` 이 잦다(예약해 싸운 725초에 58~71번, 전부터 있던 것).
  - 나는 종의 날갯짓에 한 프레임짜리 칸이 가끔 몇 초 몰린다(BAT 45초 기록 10번 중 2번). `BattleScene` 이 `this.time.now / (4 * f.beatMs)` 로 칸을 골라 칸 경계가 프레임
    경계와 겹치는 때로 보이지만 확정하지 않았다.

## 예정

(없음)
