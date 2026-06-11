# MoneyDeck 실행 계획 — US-05 하브루타 토론

---

## 1. 목표

PRD의 사용자 스토리 **US-05**: *"나는 AI와 대화하면서 결론을 직접 알려주지 않아도 스스로 인과관계를 발견하고 싶다."* 를 구현한다.

구체적으로:
- 퀘스트 마지막 단계(보스)에서 AI와 소크라테스식 대화(3~5턴)를 진행한다.
- AI는 절대 결론을 먼저 말하지 않고, 사용자 답변에서 한 발 나아가는 질문만 던진다.
- 사용자의 플레이 스타일(관찰자/탐험가/분석가)에 따라 AI 질문 방향이 달라진다.
- min_turns 도달 후 한 줄 결론을 작성하면 AI가 다듬어서 확정본을 제시한다.

---

## 2. 기술 명세 (How)

### Frontend
- **Next.js 14 App Router** + **TypeScript** — 퀘스트 플레이 화면 (`/quest/[id]`)에서 `HavrutaChat` 컴포넌트를 마운트
- **React useState** — 채팅 턴(`HavrutaTurn[]`), 입력값, 페이즈(`chat → conclusion → refined`), 턴 카운터를 로컬 상태로 관리
- **localStorage** — 퀘스트 완료 시 `havruta_turns`, `conclusion`을 `moneydeck_progress`에 저장 (`useProgress` 훅)
- **CSS** — 카카오톡 스타일 말풍선 (AI 좌/사용자 우), `rpg-btn-cta animate-pulse-glow` (결론 버튼 활성화 연출)

### AI API
- **Anthropic Claude** `claude-haiku-4-5-20251001` — 빠른 응답 속도 + 저비용으로 대화 턴에 적합
- **Next.js API Route** (`/app/api/havruta/route.ts`) — 클라이언트가 API 키를 직접 노출하지 않도록 서버 측 프록시
- **두 가지 호출 모드**:
  - `chat`: 소크라테스 질문 생성
  - `refine_conclusion`: 사용자 결론을 한 문장으로 다듬기

### 데이터
- **`/data/quests.json`** — 각 퀘스트의 `havruta` 스텝에 `system_prompt`, `context`, `opening_question`, `min_turns`, `max_turns`, `xp_per_turn`, `xp_conclusion` 정의
- **`/lib/types.ts`** — `HavrutaTurn`, `PlayStyle`, `QuestStep` 타입 정의

---

## 3. 태스크 (What)

| # | 영역 | 작업 |
|---|------|------|
| T1 | **Data** | `quests.json`의 havruta 스텝 데이터 구조 설계 — `system_prompt`, `context`, `opening_question`, `min_turns`, `max_turns`, `xp_per_turn`, `xp_conclusion` 필드 정의 |
| T2 | **Types** | `lib/types.ts`에 `HavrutaTurn { role, content }`, `PlayStyle = 'observer' \| 'explorer' \| 'analyst'` 타입 추가 |
| T3 | **API Route** | `app/api/havruta/route.ts` 구현 — `systemPrompt + styleGuide[playStyle] + context`를 system으로 조립, Anthropic SDK 호출, `chat` / `refine_conclusion` 모드 분기 |
| T4 | **Component** | `components/HavrutaChat.tsx` — 말풍선 UI, 입력창, 전송 버튼, 턴 카운터 (`N/MAX 대화 중`) |
| T5 | **State Machine** | `HavrutaChat` 내부 페이즈 관리 — `chat` → `conclusion` (min_turns 도달 시 버튼 활성) → `refined` (AI 다듬기 후 확정본 표시) |
| T6 | **play_style 분기** | `app/api/havruta/route.ts`의 `styleGuide` 객체 — observer/explorer/analyst별 질문 방향 및 min_turns 지침 텍스트 정의 |
| T7 | **XP 연동** | 퀘스트 완료 시 `onComplete(totalXP, undefined, refinedConclusion, turns)` 콜백 → `useProgress.addXP`, `saveQuestResult`에 `havruta_turns`, `conclusion` 저장 |

---

## 4. 의존성 (Order)

```
T1 (데이터 구조)
  └─► T2 (타입) ──► T4 (UI 컴포넌트)
                         └─► T5 (State Machine) ──► T7 (XP 연동)
T3 (API Route) ──────────────────────┘
  └─► T6 (play_style 분기)
```

- **T1 → T2**: 데이터 필드가 확정되어야 TypeScript 타입을 정확히 정의할 수 있다.
- **T1, T2 → T4**: 컴포넌트 props 타입(`QuestStep`, `HavrutaTurn`)이 필요하다.
- **T3 → T5**: API Route가 없으면 채팅 턴을 end-to-end 테스트할 수 없다.
- **T3 → T6**: styleGuide는 API Route 내부에 위치한다.
- **T4, T5, T3 → T7**: UI 완성 + API 동작 확인 후 XP/저장 로직을 붙인다.

---

## 5. 검증

1. `npm run dev` 실행 후 인플레이션 퀘스트(`/quest/quest_inf_001`) 진입
2. 객관식 2단계를 완료해 하브루타 스텝 도달 확인
3. AI 첫 질문이 `opening_question`으로 하드코딩 표시되는지 확인
4. 답변 전송 → AI 소크라테스 질문이 결론을 말하지 않고 반문하는지 확인
5. `min_turns` 이전엔 "한 줄로 정리하기" 버튼이 비활성(`opacity 0.35`)인지 확인
6. `min_turns` 도달 후 버튼이 `pulse-glow` 활성화되는지 확인
7. 결론 입력 후 AI 다듬기 결과(refined)가 표시되고, "퀘스트 완료" 클릭 시 XPToast + 완료 화면으로 전환되는지 확인
8. localStorage의 `moneydeck_progress.quest_results`에 `havruta_turns`, `conclusion`이 저장되는지 확인
9. 탐험가 / 분석가로 스타일 변경 후 AI 질문 방향이 달라지는지 확인
