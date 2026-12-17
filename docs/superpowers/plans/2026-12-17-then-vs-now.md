# 그때 vs 지금 개발 계획서

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 태어난 해를 입력하면 그해와 지금을 숫자 카드 12장으로 비교해 보여주는 사이트를 만든다.

**Architecture:** 서버(Cloudflare Pages Functions)가 KOSIS 4개 표와 ECOS 1개 표를 불러 연도별 숫자로 정리하고, 정리표(JSON)와 합쳐 `/api/series` 한 번으로 돌려준다(24시간 캐시). 화면은 이 한 번의 응답으로 어떤 연도든 바로 카드로 그린다. 구조와 디자인은 관계맵(relation-map)과 같다.

**Tech Stack:** React 19, Vite 8, TypeScript, Vitest 5, Cloudflare Pages + Functions, wrangler 4

**Spec:** 설계서 "그때 vs 지금 비교 사이트 설계서" https://claude.ai/artifact/R5RXmiFbvgZnB1VDf2j9zP

## Global Constraints

- 인증키는 Cloudflare 환경변수 `KOSIS_KEY`, `ECOS_KEY`(비밀 값)로만 읽는다. 코드·저장소·브라우저에 넣지 않는다.
- 외부 호출은 서버에서만, 성공한 응답만 24시간(86400초) 캐시한다.
- 입력 가능한 연도: 1950 ~ (올해 − 1). 입력값은 저장하지 않는다.
- "지금" 값은 그 카드 자료의 **마지막 실측 연도**(올해 이후 연도와 추계값은 쓰지 않음, 총인구는 올해 − 1까지).
- 숫자가 없는 카드는 빼고, 빠진 개수를 알린다. 카드마다 출처를 적는다. 짜장면은 "추정값"이라고 적는다.
- 디자인: 관계맵 우주 테마(배경 #070a1a), 움직임은 등장할 때 한 번만, `prefers-reduced-motion`이면 움직임 없음.
- 모든 화면 글자는 한국어.

## 카드 12장과 자료

| id | 카드 | 자료 | 조건 |
| --- | --- | --- | --- |
| births | 그해 태어난 아기 | KOSIS 101/DT_1B8000F, 항목명 `출생아수(명)` | objL1=ALL |
| lifeExp | 기대수명 | 같은 표 `기대수명(출생시 기대여명)(년)` | |
| tfr | 합계출산율 | 같은 표 `합계출산율(명)` | |
| marriages | 혼인 건수 | 같은 표 `혼인건수(건)` | |
| population | 총인구 | KOSIS 101/DT_1BPA002, C1 중위 추계, C2 `총인구(명)` | objL1=ALL&objL2=ALL |
| elderly | 65세 이상 비율 | 같은 표 C2 `- 구성비(%): 65세 이상` | |
| firstMarriage | 첫 결혼 나이(남·여) | KOSIS 101/DT_1B83A05, C1 `전국`, 항목 남편·아내 | 1990~ |
| cpi | 그해 1만 원은 지금 | KOSIS 101/DT_1J22003, C1 `전국` 총지수 | |
| usd | 원/달러 환율 | ECOS 731Y004/A, 항목 0000001(원/미국달러 매매기준율), 0000100(평균) | 1964~ |
| minWage | 최저시급 | `shared/data/minimum-wage.json` | 1988~ |
| cars | 자동차 등록 대수 | `shared/data/cars.json` | 1966~ |
| jjajang | 짜장면 한 그릇(추정) | KOSIS 101/DT_1J22112, objL1=T11(서울)&objL2=F01K01119 지수 × `shared/data/jjajang-anchor.json`(참가격 서울 평균가, 기준 연도) | 1975~ |

## Review Focus

1. **KOSIS·ECOS 중 하나가 실패할 때** — 성공한 카드만 보여주고 "일부 자료를 불러오지 못했어요"를 띄운다. 전체가 깨지면 안 된다. (작업 3 테스트)
2. **추계·미래 연도 섞임** — DT_1BPA002는 2026년 이후 추계값이 있다. "지금"이 올해 − 1을 넘지 않는다. (작업 1 테스트)
3. **이상한 입력** — `?y=abc`, `?y=1800`, `?y=2099`, 빈 입력은 안내 문구를 띄우고 카드를 그리지 않는다. (작업 4 테스트)
4. **값이 0이거나 숫자가 아닌 칸**(KOSIS의 `-`, 빈 문자열) — 그 해를 없는 값으로 처리한다. (작업 2 테스트)
5. **그해 = 지금인 경우**(예: 2025년생) — "N배" 대신 "올해와 같아요"를 보여준다. (작업 1 테스트)

---

### 작업 0: 프로젝트 뼈대

**Files:**
- Create: `package.json`, `vite.config.ts`(`/api` → localhost:8788 proxy), `tsconfig*.json`, `vitest.config.ts`, `index.html`(lang=ko, 제목 "그때 vs 지금"), `.dev.vars.example`(`KOSIS_KEY=""`, `ECOS_KEY=""`), `src/main.tsx`, `src/App.tsx`(빈 화면)
- Move: `data/*.json` → `shared/data/`
- Create: `shared/data/jjajang-anchor.json` — `{ "price": 7500, "year": 2025, "source": 한국소비자원 참가격 서울 자장면 평균(2025년 1월) }`
- Modify: `.gitignore`에 `node_modules`, `dist`, `.wrangler` 추가 (기존 `spike/kosis/`, `spike/ecos/`, `.dev.vars` 유지)

- [ ] `npm install` 후 `npm test`(0개 통과), `npm run build` 성공 확인
- [ ] `git init` → 커밋 "프로젝트 뼈대"

### 작업 1: 카드 정의와 비교 계산

**Files:** Create `src/lib/types.ts`, `src/lib/compare.ts`, `src/lib/format.ts` / Test `tests/compare.test.ts`, `tests/format.test.ts`

**Interfaces (Produces):**
- `type Series = Record<string, number>` (연도 문자열 → 값)
- `type SeriesBundle = { [id: string]: { series: Series; unit: string; source: { name: string; url: string } } ; }`
- `latestYear(s: Series, maxYear: number): number | null` — maxYear 이하 중 가장 큰 연도
- `compare(then: number, now: number): { ratio: number; diffPct: number; kind: 'up' | 'down' | 'same' }`
- `formatValue(id: string, v: number): string` — births "65만 5천 명", population "4,081만 명", cpi "39,450원", usd "1,421원", minWage "462.5원"(1988), cars "111만 대", jjajang "약 720원"
- `formatChange(r): string` — ratio ≥ 1.05 → "3.9배", 0.95 < ratio < 1.05 → "비슷해요", 그 외 "61% 줄었어요"

- [ ] 테스트: `latestYear({'2025':1,'2026':2}, 2025) === 2025`, `compare(100,100).kind === 'same'`, `formatChange(compare(29.555,116.61)) === '3.9배'`, `formatChange(compare(655489,254341)) === '61% 줄었어요'`, `formatValue('births',655489) === '65만 5천 명'`
- [ ] 실패 확인 → 구현 → 통과 → 커밋 "카드 비교 계산"

### 작업 2: 응답 해석(파서)

**Files:** Create `functions/_shared/parse.ts` / Test `tests/parse.test.ts`, `tests/fixtures/`(스파이크 결과에서 필요한 행만 잘라 넣기, 키 없음 확인)

**Interfaces:**
- `parseKosis(rows: KosisRow[], pick: { itm?: string; c1?: string; c2?: string }): Series` — `PRD_DE`→연도, `DT`→숫자, `-`·빈칸 제외
- `parseEcos(json: unknown, pick: { item1: string; item2?: string }): Series`

- [ ] 테스트: births 1985 = 655489, population 1985 = 40805744, usd(731Y004) 1964부터 값 존재, `DT:'-'` 행은 결과에 없음
- [ ] 구현 → 통과 → 커밋 "KOSIS·ECOS 응답 해석"

### 작업 3: `/api/series` 서버

**Files:** Create `functions/_shared/fetch.ts`(관계맵 `wikiFetch`처럼: 네트워크 오류 → `UpstreamError`, 성공만 캐시), `functions/_shared/sources.ts`(위 표 12개 정의), `functions/api/series.ts` / Test `tests/series.test.ts`(fetch 가짜)

**Interfaces:**
- `GET /api/series` → `{ bundle: SeriesBundle, failed: string[], maxYear: number }`
- 짜장면: `jjajang[y] = round(anchor.price × idx[y] / idx[anchor.year])`
- KOSIS 요청은 `format=json&jsonVD=Y&prdSe=Y`, 5개 원본을 `Promise.allSettled`로 동시에

- [ ] 테스트: 모두 성공 → 12개 id, ECOS 실패 → `failed:['usd']`이고 나머지 11개 존재, 응답에 키 문자열이 없음, 두 번째 호출은 캐시 사용
- [ ] 구현 → 통과 → 커밋 "통계 대행 API"

### 작업 4: 메인 보드 — 시간 재생 대시보드 (2026-12-17 결정: 안 A)

**Files:** Create `src/components/StarField.tsx`(관계맵에서 복사), `src/components/YearInput.tsx`, `src/components/Timeline.tsx`(큰 연도·나이·진행 막대), `src/components/HeroChart.tsx`(출생아 영역 그래프), `src/components/StatCard.tsx`, `src/components/charts/Sparkline.tsx`, `src/components/charts/Pictogram.tsx`(아기 100명), `src/components/charts/Gauge.tsx`, `src/components/RaceBars.tsx`(변화 순위 막대 경주), `src/hooks/usePlayback.ts`, `src/api/client.ts`, `src/App.css` / Modify `src/App.tsx` / Test `tests/playback.test.ts`, `tests/app.test.tsx`

**Interfaces:**
- `usePlayback(from: number, to: number, ms = 4500): { year: number; progress: number; replay(): void }` — 처음·끝이 느린 곡선, 동작 줄이기면 즉시 `progress = 1`
- `cardKind(id): 'spark' | 'pictogram' | 'gauge'` — 출생아·혼인·출산율 → pictogram, 기대수명·첫 결혼 나이 → gauge, 나머지 → spark
- 차트는 ECharts 하나만 쓰고 필요한 부품만 불러온다(`echarts/core` + LineChart, BarChart, GaugeChart, CanvasRenderer). 시안: 대화 속 "then_vs_now_mockup_timeline_v2", "then_vs_now_fancy_charts_1985"

- F-01: 큰 입력칸 "몇 년생이세요?" + 연도 칩, 주소 `?y=` 동기화
- 재생: 큰 연도가 태어난 해 → 마지막 연도로 4.5초 동안 흐르고, "N살이 되던 해" 표시, 카드 숫자·배지·꺾은선이 함께 자람. "다시 재생" 버튼
- 맨 위 출생아 영역 그래프, 카드 12장, 맨 아래 막대 경주(재생이 끝나면 자라남)
- F-04 빠진 카드 안내, F-06 연도 바꾸기, F-07 카드마다 출처
- 반복해서 번쩍이는 효과 금지(등장·재생 때만 움직임)

- [ ] 테스트: `usePlayback` 0→1 진행과 동작 줄이기, `?y=1985` → 카드 12장(첫 결혼·최저시급은 빠짐 안내), 재생 끝에 "3.9배", `?y=abc` → 안내 문구, API 실패 → 안내 문구
- [ ] 구현 → 통과 → 커밋 "메인 보드: 시간 재생 대시보드"

### 작업 5: 추가 기능 — 인스타용 스토리와 이미지 저장

**Files:** Create `src/lib/story.ts`(그 연도의 숫자로 스토리 5장 문장 만들기), `src/components/StoryViewer.tsx`(시안 "v4_story_slides_1985"), `src/lib/storyImage.ts`(Canvas로 1080×1920 PNG, 외부 라이브러리 없음, 아래에 사이트 주소), `src/components/ShareBar.tsx` / Test `tests/story.test.ts`

- 메인 보드의 "인스타용 스토리 만들기" 버튼 → 휴대폰 화면 모양으로 5장이 자동으로 넘어감
- 장마다 "이미지 저장", "5장 모두 저장", 휴대폰에서는 `navigator.share({ files })`로 인스타·카톡 공유(지원 안 하면 저장만)
- 문장은 숫자로 확인된 것만 쓴다(예: 자동차는 "두 사람에 한 대꼴", 인구 ÷ 대수로 계산)

- [ ] 테스트: 1985 → 5장, 첫 장 "65만 5천 명", 자료 없는 카드는 문장에서 빠짐, 1인당 자동차 계산
- [ ] 구현 → 통과 → 커밋 "인스타용 스토리"

### 작업 6: 배포

- [ ] KOSIS 인증키 재발급(스크린샷에 노출된 키 폐기)
- [ ] GitHub `woony5231/then-vs-now` 만들고 push
- [ ] Cloudflare Pages 프로젝트 생성(빌드 `npm run build`, 출력 `dist`, `NODE_VERSION=24`), `KOSIS_KEY`·`ECOS_KEY`는 **암호화** 변수로
- [ ] 배포 주소에서 `?y=1985` 확인, 휴대폰 확인

## 남은 결정

- 사이트 이름 (배포 전까지)
