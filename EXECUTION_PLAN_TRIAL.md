# MoneyDeck 실행 계획 — Trial Phase (검증 단계)

---

## 1. 목표

Learning Phase(객관식·시나리오·하브루타)를 완주한 뒤, 사용자가 배운 개념을 **새로운 맥락에서 스스로 적용**할 수 있는지 확인하는 Trial Phase를 구현한다.

- XP는 진행도, 별점(★)은 이해도로 명확히 분리한다.
- 학습 단계와 동일 소재 재사용 없이, 같은 원리를 다른 상황에 적용하는 문제를 출제한다.
- 사용자는 Learning 없이 Trial만 독립 재도전할 수 있다.

**퀘스트 플로우 변경:**
```
기존: intro → playing → card → complete
변경: intro → playing → trial_intro → trial_playing → trial_result → card → complete
```

---

## 2. 기술 명세 (How)

### 데이터
- **`/data/quests.json`** — 퀘스트 객체에 `trial_steps?: TrialStep[]` 배열 추가
  - 인플레이션 퀘스트에 먼저 적용 (5문제, 객관식)
  - 각 문제: Learning Phase와 다른 맥락, 같은 원리 적용

### 타입 (`/lib/types.ts`)
- `TrialStep` 인터페이스: `{ id, goal, context?, question, choices, correct_id }`
- `Quest.trial_steps?: TrialStep[]`
- `QuestResult`: `trial_completed?`, `trial_best_score?`, `trial_best_stars?` 필드
- `calcStars(score: number): number` — 5→3, 4→2, 3→1, 0~2→0

### 상태 저장 (`/lib/useProgress.ts`)
- `saveTrialResult(questId, score, stars)` — `Math.max`로 최고 기록만 갱신

### 퀘스트 페이지 (`/app/quest/[id]/page.tsx`)
- Phase 타입 확장: `'trial_intro' | 'trial_playing' | 'trial_result'` 추가
- URL 파라미터 `?retry_trial=1` → 마운트 시 `trial_intro`로 직행
- `useSearchParams` 사용 (Next.js `Suspense` 래퍼 필수)
- 내부 컴포넌트 3개:
  - `TrialIntroScreen`: "왕립 경제 아카데미 평가" 진입 화면
  - `TrialStepView`: 문제 1개 렌더링, 선택 후 0.4초 뒤 다음으로 진행 (즉각 피드백 없음)
  - `TrialResultScreen`: 별점 + 문제별 정오답 + 다음 버튼

### 홈 화면 (`/app/page.tsx`)
- `quest_results` localStorage에서 `trial_best_stars`, `trial_best_score`, `trial_completed` 읽기
- 완료 퀘스트 카드 하단에 별점(`StarDisplay`) + "★ 시험 보기 / 재도전" 버튼
- 별점 행: `trial_completed === true`이면 별 표시, 아니면 `☆☆☆ 시험 미응시`

---

## 3. 태스크 (What)

| # | 파일 | 작업 |
|---|------|------|
| T1 | `lib/types.ts` | `TrialStep` 인터페이스, `Quest.trial_steps?`, `QuestResult` trial 필드, `calcStars` 함수 |
| T2 | `data/quests.json` | 인플레이션 퀘스트에 `trial_steps` 5문제 추가 (새 맥락 5종) |
| T3 | `lib/useProgress.ts` | `saveTrialResult(questId, score, stars)` — 최고 기록 갱신 |
| T4 | `app/quest/[id]/page.tsx` | Phase 확장, `TrialIntroScreen` · `TrialStepView` · `TrialResultScreen` 컴포넌트, URL param 처리, `Suspense` 래퍼, 완료 화면에 trial 결과 블록 |
| T5 | `app/page.tsx` | `questResults` 읽기, 완료 카드에 별점 + 재도전 버튼 |

---

## 4. 의존성 (Order)

```
T1 (types)
  └─► T2 (data)
  └─► T3 (useProgress)
  └─► T4 (quest page)
        └─► T5 (home — trial_best_stars 표시)
```

- T1이 완료되어야 T2~T5에서 타입 참조 가능
- T4는 T3의 `saveTrialResult`를 호출하므로 T3 이후
- T5는 독립적으로 구현 가능하나 T4 완료 후 e2e 검증

---

## 5. 인플레이션 퀘스트 Trial 문제 설계

| # | 학습 목표 | Learning 소재 | Trial 소재 (차별화) |
|---|----------|--------------|-------------------|
| 1 | 인플레이션 식별 | 빵·우유·월세·버스 동시 상승 | 사과만 40% 상승 — 이것이 인플레이션인가? |
| 2 | 원인 이해 | 밀가루값 상승 → 빵값 인상 | AI 수요 폭발 → 반도체 가격 상승 |
| 3 | 영향 예측 | 김씨·박씨·이씨 3인 비교 | 준호·미래·동현 — 저축이자 1% vs 물가 4% |
| 4 | 정책 이해 | 물가 6%, 금리 낮음 → 인상 선택 | 물가 2% 안정, 경기 침체, 금리 7% → 어떻게? |
| 5 | 기사 해석 | 한국 물가·금리 인상 검토 | 미국 연준 CPI 7.9% → 금리 인상 → 집값 꺾임 인과 흐름 |

---

## 6. 검증

1. 인플레이션 퀘스트 전체 진행 → 하브루타 완료 후 **Trial Intro 화면** 등장 확인
2. "시험 시작" 클릭 → 5문제 순서대로 표시, **힌트 없음**, 선택 즉시 다음 문제 이동 확인
3. 모든 문제 완료 → **별점 결과 화면** (★/정답 수/문제별 정오답) 표시 확인
4. 결과 화면 "완료" → 개념 카드 모달 → 완료 화면 (trial 결과 블록 포함) 확인
5. localStorage `quest_results.quest_inflation_001.trial_best_score`, `trial_best_stars` 저장 확인
6. 홈 복귀 → 인플레이션 카드에 별점·재도전 버튼 표시 확인
7. "★ 재도전" 클릭 → `/quest/quest_inflation_001?retry_trial=1` → Trial Intro 바로 진입 확인
8. 재도전에서 낮은 점수 → 기존 별점 유지, 높은 점수 → 갱신 확인 (localStorage 직접 확인)
9. `trial_steps` 없는 퀘스트(기준금리·통화량·GDP)는 기존 플로우 그대로 확인
