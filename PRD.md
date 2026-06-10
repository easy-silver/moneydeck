# 머니덱 (MoneyDeck) — 제품 요구사항 정의서 (PRD)

**버전** v0.1 · **작성일** 2025-06-04  
**상태** MVP 개발 완료

---

## 1. 서비스 개요

### 한 줄 정의
경제 기사를 읽고 RPG 퀘스트처럼 플레이하며 **자신만의 관점을 형성하는 습관**을 만드는 서비스.

### 문제 정의
| 현상 | 원인 |
|------|------|
| 경제 기사를 읽어도 이해가 안 된다 | 개념을 텍스트로만 배워 맥락이 없음 |
| 알아도 금방 잊는다 | 수동적 학습, 자기 언어로 정리한 경험 없음 |
| 뉴스가 내 삶과 연결되지 않는다 | 추상적 지표와 일상의 연결 고리 부재 |

### 핵심 가설
> "개념을 먼저 외우게 하지 말고, 체험 후 개념을 획득하게 하면 기억에 남는다."  
> "AI와 소크라테스식 토론을 완주한 사람은 스스로 관점을 형성한다."

### North Star Metric
**하브루타 완주율** — 3회 이상 답변 + 한 줄 결론 작성 완료 비율

---

## 2. 핵심 설계 원칙

1. **체험 우선, 정의 나중** — 개념 카드는 퀘스트 완료 후에만 공개. 먼저 시나리오로 체험.
2. **AI는 질문만, 절대 정답 먼저 말하지 않는다** — 하브루타 AI는 소크라테스식 유도 질문만 던짐.
3. **한 번에 하나의 질문** — 여러 질문 동시 금지. 학습자가 한 생각을 끝낼 때까지 기다림.
4. **토론 완주 > 정답 맞히기** — 하브루타 완주 XP(30~50)가 객관식 정답(10)보다 높음.
5. **게임 요소는 수단, 목적이 아님** — XP·레벨·카드는 학습 지속성을 위한 장치.

---

## 3. 사용자 경험 플로우

```
홈 화면
  └─ 퀘스트 목록 (잠금/해금 상태 표시)
        │
        ▼
퀘스트 진입 (소개 화면)
  ├─ 제목 · 난이도 · 내러티브 소개
  └─ 최대 획득 가능 XP 표시
        │
        ▼
퀘스트 플레이 (단계별)
  ├─ 1단계: 객관식 (개념 확인)
  ├─ 2단계: 객관식 (응용)
  ├─ 3단계: 시나리오 선택 (인과관계 체험, 정답 없음)
  └─ 4단계: 하브루타 토론 (보스)
        │  AI 첫 질문 → 사용자 답변 (3~5회)
        │  → "한 줄로 정리하기" 버튼 활성화
        │  → 결론 작성 → AI가 한 문장으로 다듬어 확정
        │
        ▼
개념 카드 획득 (모달)
  └─ 정의 · 공식/메커니즘 · 비유 · 숙련도 표시
        │
        ▼
완료 화면
  ├─ XP 내역 상세 표시
  ├─ 퍼펙트 클리어 여부
  └─ 나의 최종 관점(결론) 표시
```

---

## 4. 기능 명세

### 4-1. 퀘스트 시스템

#### 단계 유형

| 유형 | 설명 | XP |
|------|------|----|
| `multiple_choice` | 객관식 4지선다. 정답/오답 즉시 피드백 + 해설 표시 | 정답 +10, 오답 0 |
| `scenario_choice` | 정답 없는 정책 선택. 선택 후 결과(outcome) 애니메이션 표시 | 선택 완료 +20 |
| `havruta` | AI와 소크라테스식 토론. 턴 수 표시, 결론 작성 유도 | 턴당 +10, 결론 +30 |

#### 퀘스트 완료 보너스

| 조건 | XP |
|------|----|
| 객관식 전체 정답 (퍼펙트) | +80 |
| 퀘스트 완료 (일반) | +50 |

#### 잠금 해제 조건
`unlock_condition.required_quest_id` — 선행 퀘스트 완료 시 자동 해금.  
잠긴 퀘스트는 홈에서 🔒 표시, 클릭 불가.

---

### 4-2. 하브루타 AI 동작 규칙

1. **절대 먼저 결론을 말하지 않는다**
2. **한 번에 질문 하나만** — 복수 질문 금지
3. **사용자 답변 인정 후 심화** — "맞아요, 그렇다면…" 형식
4. `min_turns` 도달 후 학습자가 인과관계를 말했으면 결론 작성 요청
5. 결론 제출 시 AI가 한 문장으로 다듬어 확정본 제시
6. `max_turns` 도달 시 강제로 결론 단계 진입

**Anthropic API**: `claude-haiku-4-5-20251001` 모델 사용 (모델 변경 시 `HavrutaChat.tsx` 한 줄만 수정)

---

### 4-3. XP · 레벨 시스템

| 레벨 | 명칭 | 누적 XP |
|------|------|---------|
| 1 | 경제 입문자 | 0 |
| 2 | 경제 관찰자 | 100 |
| 3 | 경제 탐험가 | 250 |
| 4 | 시장 분석가 | 500 |
| 5 | 투자 전략가 | 1,000 |

XP · 레벨은 `localStorage`에 저장 (key: `moneydeck_progress`). 로그인 없음.

---

### 4-4. 개념 카드

- 퀘스트 완료 후 모달로 등장 (체험 전 정의 노출 금지 원칙)
- 카드당 5단계 숙련도 (누적 XP 기반 진행바 표시)
- 표시 항목: 정의 · 공식/메커니즘 · 비유
- `concepts.json`에서 `id`로 연결 (`concept_card_id` → `concepts[].id`)

---

## 5. 콘텐츠 현황 (MVP)

### 퀘스트 체인

```
[1] 인플레이션 — 왕국의 빵값이 왜 오를까
    concept: inflation · 난이도: 입문
    unlock: 없음 (첫 퀘스트)
        │
        ▼
[2] 기준금리 — 왕국의 온도조절기를 찾아라
    concept: base_rate · 난이도: 입문
    unlock: 인플레이션 퀘스트 완료
        │
        ▼
[3] 통화량 — 왕국에 돈이 너무 많다
    concept: money_supply · 난이도: 중급
    unlock: 기준금리 퀘스트 완료
        │
        ▼
[4] GDP — 침체된 왕국을 살려라
    concept: gdp · 난이도: 입문
    unlock: 통화량 퀘스트 완료
```

### 퀘스트별 최대 획득 XP

| 퀘스트 | 객관식 | 시나리오 | 하브루타 | 퍼펙트 보너스 | 합계 |
|--------|--------|----------|----------|---------------|------|
| GDP | 20 | 20 | 50 | 80 | **170** |
| 기준금리 | 20 | 20 | 50 | 80 | **170** |
| 인플레이션 | 20 | 20 | 50 | 80 | **170** |
| 통화량 | 20 | 20 | 50 | 80 | **170** |

4개 퀘스트 전체 퍼펙트 완주 시 최대 **680 XP** (레벨 3 달성 가능)

---

## 6. 기술 명세

### 스택
| 항목 | 선택 |
|------|------|
| 프레임워크 | Next.js 15 (App Router) |
| 언어 | TypeScript |
| 스타일 | Tailwind CSS v4 |
| 상태 저장 | localStorage (백엔드 없음) |
| AI API | Anthropic Claude (Haiku 4.5) |
| 배포 | Vercel |

### 파일 구조
```
/app
  page.tsx                   # 홈 (퀘스트 목록, 레벨바)
  /quest/[id]/page.tsx       # 퀘스트 플레이 (4단계 상태 머신)
  /api/havruta/route.ts      # Anthropic API 프록시 (서버 전용)
/components
  QuestStep.tsx              # 단계 유형별 렌더러 (분기 처리)
  HavrutaChat.tsx            # 하브루타 채팅 UI
  ConceptCard.tsx            # 개념 카드 모달
  XPToast.tsx                # XP 획득 알림
/data
  articles.json              # 경제 기사 메타데이터 (현재 UI에서 미사용)
  quests.json                # 퀘스트 + 인라인 스텝 (4개)
  concepts.json              # 개념 카드 정의
/lib
  types.ts                   # 공통 TypeScript 타입 + 레벨 계산
  useProgress.ts             # localStorage 훅
```

### 퀘스트 플레이 상태 머신
```
intro → playing → card → complete
```
각 상태는 `app/quest/[id]/page.tsx`의 `phase` 상태값으로 관리.

### 환경 변수
```
ANTHROPIC_API_KEY=sk-ant-...   # .env.local (로컬) / Vercel 대시보드 (배포)
```

---

## 7. UI/UX 원칙

- **모바일 우선** — max-width 480px 기준 설계
- **퀘스트 진행 중 뒤로가기** — 진행 상태 보존
- **개념 카드** — 퀘스트 완료 후에만 노출 (체험 먼저 원칙)
- **XPToast** — 각 단계 완료 직후 우상단 1.3초 표시
- **하브루타 UI** — 카카오톡 스타일 말풍선 (AI 왼쪽 / 사용자 오른쪽)
- **턴 카운터** — "2 / 5 대화 중" 실시간 표시
- **결론 버튼** — `min_turns` 도달 후 활성화

---

## 8. 데이터 모델 요약

### UserProgress (localStorage)
```typescript
{
  xp: number
  level: number                         // 1~5
  streak: number
  completed_quests: string[]            // quest id 목록
  unlocked_cards: string[]              // concept id 목록
  quest_results: {
    [questId]: {
      status: 'completed'
      completed_at: string
      step_results: { step_id, chosen_id, xp }[]
      havruta_turns: { role: 'ai'|'user', content: string }[]
      conclusion: string                // AI가 다듬은 최종 한 줄 관점
      xp_earned: number
    }
  }
}
```

### Quest
```typescript
{
  id, article_id, concept_id, title, narrative_intro, difficulty
  steps: QuestStep[]                    // 인라인 (별도 파일 없음)
  xp_reward: { completion, perfect_score, perspective_written }
  concept_card_id: string              // concepts.json id와 매핑
  unlock_condition?: {
    type: 'required_quest'
    required_quest_id: string
  }
}
```

---

## 9. MVP 범위 (현재 구현 완료)

| 기능 | 상태 |
|------|------|
| 퀘스트 플레이 (객관식 / 시나리오 / 하브루타) | ✅ |
| 하브루타 AI (Anthropic API 연동) | ✅ |
| XP · 레벨 저장 (localStorage) | ✅ |
| 개념 카드 획득 모달 | ✅ |
| 잠금/해금 퀘스트 체인 | ✅ |
| 홈 화면 (기사 + 퀘스트 목록) | ✅ |
| Vercel 배포 | ✅ |
| 퀘스트 콘텐츠 4개 | ✅ |

---

## 10. 향후 로드맵 (Out of Scope)

| 기능 | 우선순위 |
|------|----------|
| 뉴스 API 연동 (실시간 기사) | 높음 |
| 로그인 · 유저 시스템 (서버 DB) | 높음 |
| 개념 스킬트리 전체 UI | 중간 |
| 소셜 기능 (관점 공유, 랭킹) | 낮음 |
| 추가 퀘스트 콘텐츠 (환율, 채권, 주식 등) | 중간 |
| 스트릭 · 알림 기능 | 낮음 |
