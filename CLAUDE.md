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
- 2026-12-21: 아파트 섹션(AptSection, 로직 `src/lib/apt.ts`) 추가. 서울/전국 고르기, 집 사려면 몇 년(국민소득·내 월급), 다른 물가와 경주, 나이별 아파트값. 서버가 `aptAll`(전국 아파트 지수)·`aptDec`(서울 12월 지수)를 더 돌려준다. 서울 실제 가격은 `APT_REF`(KB 2025년 12월 평균 15억 810만 원) × 지수 비율로 추정하니, 해가 바뀌면 기준값을 새 KB 발표로 갱신할 것.
- 2026-12-22: 구·시별 아파트값 배포. 서울 25개 구·경기 28개 시, 2006~ 국토부 실거래가(전용 84㎡ 환산 중위값), 그 전은 지수로 이어 붙인 추정. 수집 `scripts/apt-collect.ts`(키는 `.dev.vars`의 MOLIT_KEY, 상세 자료 서비스가 열림), 원자료 `.cache/apt/`(git 제외), 결과 `shared/data/apt-regions.json`. 화성·부천은 옛 거래도 새 구 코드로 나온다.
- 2026-12-22: 서울·경기 34평 집값 지도(CapitalMap, 경계 `shared/data/capital-map.json` = 통계청 SGIS 2018, 공공누리 1유형, southkorea-maps에서 서울·경기만 잘라 SVG로), 2024~2025년생 안내, 아파트 지역 `?r=` 주소 저장.
- 2026-12-22: 2차 점검 반영. 위에 붙는 바로가기 칩, 지도 키보드 선택, 5자리 이상 연도도 안내 문구.
- 2026-12-22: 인스타 스토리에 고른 지역 아파트값 장면 추가(최대 6장, `src/lib/aptRegion.ts`).
- 2026-12-22: 전세 준비(배포 전). `node scripts/apt-collect.ts --rent` 로 .cache/rent 에 받고, 같은 apt-regions.json 에 rent/rentTotals 로 들어간다. 화면은 자료가 있을 때만 "🔑 전세로 살면?" 칸. 전월세 서비스 활용신청 승인 대기.
- 다음 할 일: 한 달에 한 번 쯤 수집 다시 실행(받은 달은 건너뜀) 후 커밋·배포. 실행(프록시 환경):
  `$env:NODE_USE_ENV_PROXY=1; $env:HTTPS_PROXY="http://192.168.49.1:8282"; node scripts/apt-collect.ts`
  그다음 카톡 링크 미리보기 확인, `APT_REF` 연 1회 갱신, 관리비(K-apt 단지별 → 구 평균)는 선택.
