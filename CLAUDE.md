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
- 2026-12-21: 1950·60년대생도 카드가 나오게(자료가 있는 첫 해부터 비교, "○년부터" 표시), 나이 카드는 "+○세"로, 막대 이름 잘림 수정, 링크 미리보기(og.png, ?y= 주소는 `functions/_middleware.ts`가 제목 변경).
- 2026-12-21: 옛날 국민소득 원 단위 표시, 첫 화면 예시 문구(Teaser), 내 나이로 본 짜장면값(LifeTimeline), 맞혀 보기 퀴즈(QuizBox) 추가. 로직은 `src/lib/extras.ts`.
- 2026-12-21: 월급 환산(SalaryBox, 입력값 저장 안 함), 친구와 비교(FriendCompare, 주소 `?f=연도`), 카드 한 장씩 넘겨 보기(CardDeck, 폰은 기본) 추가.
- 다음 할 일: 카톡 링크 미리보기 확인. 실제 폰에서 카드 넘기기 손맛 확인.
