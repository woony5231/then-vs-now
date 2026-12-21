# then-vs-now (그때 vs 지금)

## 개요
- 태어난 해를 넣으면 그해와 지금의 물가·인구 통계를 비교해 보여주는 사이트. 주소: https://my-year.pages.dev
- 기술: React 19, Vite 8, TypeScript, Vitest, ECharts, canvas-confetti, Cloudflare Pages + Functions(`functions/`)
- 서버(`/api/series`)가 KOSIS·ECOS 통계를 모아 한 번에 돌려준다(24시간 캐시). 설계는 `docs/superpowers/plans/`에 있다.

## 명령어 [PC · PowerShell]
- 테스트: `npm test` / 린트: `npm run lint` / 빌드: `npm run build`
- 화면 개발: 한 창에서 wrangler(8788, API), 다른 창에서 `npm run dev` (`/api`는 8788로 넘어감)
- 배포: GitHub `main`에 push하면 Cloudflare Pages가 자동으로 빌드·배포한다.

## 주의
- 인증키 `KOSIS_KEY`, `ECOS_KEY`는 Cloudflare 암호화 변수와 `.dev.vars`(git 제외)에만 둔다. 코드·저장소에 넣지 않는다.
- 효과는 '동작 줄이기' 설정(`useReducedMotion`)을 지킨다.

## 현재 상태
- 2026-12-21: 재생이 끝나면 꽃가루 효과(canvas-confetti) 추가. CLAUDE.md 작성.
- 다음 할 일: 휴대폰에서 효과 확인.
