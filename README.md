# MAGIC WORLD

8비트 픽셀 감성의 판타지 RPG 브라우저 게임입니다. [Phaser 4](https://phaser.io/) + TypeScript + Bun 기반으로, 그래픽 에셋 없이 코드로 픽셀아트를 그려 넣은 것이 특징입니다.

![tech](https://img.shields.io/badge/Phaser-4.x-blue) ![tech](https://img.shields.io/badge/TypeScript-7.x-3178c6) ![tech](https://img.shields.io/badge/Bun-ready-f472b6)

## build / run

[Bun](https://bun.sh) 필요.

```bash
bun install

# 개발 서버 (http://localhost:5199)
bun run dev

# 프로덕션 빌드 (tsc + Bun.build → dist/)
bun run build

# 빌드 결과 미리보기 (http://localhost:4173)
bun run preview

# 픽셀 그리드 검사 (src/art 의 행 길이·팔레트·물 프레임·타일셋 폭)
bun run check:art

# 효과음 키트 검사 (registerSfx 로 등록한 모든 소리의 길이·단계 수·음계·중복 등록)
bun run check:sound

# 전투 밸런스 시뮬 (옵션은 --help)
bun run sim:battle
```
