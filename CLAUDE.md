# 머니덱 (MoneyDeck) — Claude Code 컨텍스트 파일

## 서비스 한 줄 정의
경제 기사를 읽고 RPG 퀘스트처럼 플레이하며 **자신만의 관점을 형성하는 습관**을 만드는 서비스.

## 핵심 철학 (코드 작성 시 항상 염두)
- 개념 정의를 먼저 보여주지 않는다. 사용자가 체험한 뒤 개념 카드를 획득하는 순서.
- 단순 정답 맞히기보다 하브루타 토론 완주에 더 높은 XP를 부여한다.
- 게임 요소(XP, 레벨, 카드)는 학습을 지속시키는 장치일 뿐, 목적이 아니다.
- AI는 절대 먼저 결론을 말하지 않는다. 학습자가 스스로 생각의 흐름을 발견하도록 질문으로만 이끈다.
- North Star Metric: 하브루타 완주율 (3회 이상 답변 + 한 줄 결론 작성 완료 비율)
- 플레이 스타일(관찰자/탐험가/분석가)에 따라 하브루타 토론의 질문 수준을 조절한다. 관찰자는 구체적 상황 중심, 탐험가는 인과관계 중심, 분석가는 정책 판단·반례 탐색 중심.

---

## MVP 범위 (이것만 만든다)

**포함**
- 퀘스트 4개 체인: 인플레이션 → 기준금리 → 통화량 → GDP (순서대로 해금)
- 객관식 문제 + 시나리오 선택 + 하브루타 토론
- 하브루타: AI가 소크라테스식 질문 3~5회 → 사용자 답변 → 한 줄 결론 도출
- XP · 레벨 저장 (localStorage)
- 개념 카드 획득 연출 (퀘스트 완료 후)

**제외 (나중에)**
- 뉴스 API 연동 (지금은 하드코딩 기사 사용)
- 로그인 · 유저 시스템
- 개념 스킬트리 전체 UI
- 소셜 기능

---

## 기술 스택
- **프레임워크**: Next.js 14 (App Router) + TypeScript
- **스타일**: Tailwind CSS
- **상태 저장**: localStorage (백엔드 없음)
- **패키지 매니저**: npm

---

## 파일 구조

```
/app
  page.tsx                  # 퀘스트 목록 (홈)
  /prologue/page.tsx        # 프롤로그 + 플레이 스타일 선택 화면
  /quest/[id]/page.tsx      # 퀘스트 플레이 화면
/components
  QuestStep.tsx             # 단계별 문제 렌더러 (type별 분기)
  HavrutaChat.tsx           # 하브루타 토론 UI (채팅 형식, Anthropic API 호출)
  ConceptCard.tsx           # 개념 카드 획득 연출
  XPToast.tsx               # XP 획득 알림 토스트
/data
  articles.json             # 경제 기사 메타데이터 (현재 UI에서 미사용)
  quests.json               # 퀘스트 시나리오 전체
  concepts.json             # 개념 카드 정의
/lib
  useProgress.ts            # localStorage 진행 상태 훅
  types.ts                  # 공통 TypeScript 타입 정의
```

---

## 핵심 행동 루프

```
퀘스트 목록 확인 (홈)
  → 퀘스트 진입 (잠금/해금 상태 표시)
  → 시나리오 미션 플레이 (3단계)
  → 보스: 하브루타 토론
      AI 질문 → 사용자 답변 (3~5회 반복)
      → 한 줄 결론 작성
  → XP 획득 + 개념 카드 해금
  → 다음 퀘스트 해금
```

---

## 데이터 구조

### Article (`/data/articles.json`)
```json
{
  "id": "article_gdp_001",
  "title": "한국 GDP 성장률 전망 1.8% → 1.2% 하향",
  "summary": "수출 둔화와 내수 위축으로 올해 성장 목표 달성이 어려울 전망",
  "published_at": "2025-06-02",
  "difficulty": "beginner",
  "category": "macro",
  "concepts": ["gdp"],
  "quest_ids": ["quest_gdp_001"],
  "reading_time_sec": 120
}
```

### Quest (`/data/quests.json`)
```json
{
  "id": "quest_gdp_001",
  "article_id": "article_gdp_001",
  "concept_id": "gdp",
  "title": "침체된 왕국을 살려라",
  "narrative_intro": "당신은 경제 탐험가입니다. 왕국의 GDP가 계속 감소하고 있습니다...",
  "difficulty": "beginner",
  "steps": ["step_gdp_01", "step_gdp_02", "step_gdp_03", "step_gdp_boss"],
  "xp_reward": {
    "completion": 50,
    "perfect_score": 80,
    "perspective_written": 30
  },
  "concept_card_id": "card_gdp_basic"
}
```

### QuestStep — type별 구조
```json
// type: "multiple_choice" — 개념 확인
{
  "id": "step_gdp_01",
  "quest_id": "quest_gdp_001",
  "order": 1,
  "type": "multiple_choice",
  "context": "빵집 매출 감소, 공장 생산 감소, 실업자 증가...",
  "question": "GDP가 감소했다는 것은 무엇이 줄어들었다는 의미일까요?",
  "choices": [
    { "id": "A", "text": "왕국의 금 보유량" },
    { "id": "B", "text": "생산된 재화와 서비스의 총가치" },
    { "id": "C", "text": "인구 수" },
    { "id": "D", "text": "세금 수입" }
  ],
  "correct_id": "B",
  "xp": 10,
  "explanation": "GDP는 한 나라 안에서 일정 기간 생산된 재화와 서비스의 총가치입니다.",
  "hint": "왕국 안에서 만들어낸 것의 총합을 생각해보세요."
}

// type: "scenario_choice" — 인과관계 체험 (정답 없음)
{
  "id": "step_gdp_03",
  "type": "scenario_choice",
  "question": "경제를 살리기 위해 한 가지 정책만 시행할 수 있습니다.",
  "choices": [
    { "id": "A", "text": "축제 개최",      "effect": "gov_spending +20" },
    { "id": "B", "text": "세금 인하",       "effect": "consumption +15" },
    { "id": "C", "text": "기업 투자 지원",  "effect": "investment +20" }
  ],
  "correct_id": null,
  "outcome_by_choice": {
    "A": "정부 지출은 늘었지만 지속 가능성이 낮습니다.",
    "B": "소비가 늘어 단기 성장에 도움이 됩니다.",
    "C": "투자 증가 → 고용 → 소득 → 소비 → GDP 상승 연쇄 효과"
  },
  "xp": 20
}

// type: "havruta" — 하브루타 토론 (보스 문제, Anthropic API 호출)
{
  "id": "step_gdp_boss",
  "type": "havruta",
  "havruta_level": 1,    // 사용자가 선택한 play_style에서 파생
  "context": "한국의 올해 GDP 성장률 전망이 1.8%에서 1.2%로 하향 조정됐다.",
  "opening_question": "GDP 성장률이 낮아졌다는 건 어떤 의미라고 생각하세요?",
  "min_turns": 3,
  "max_turns": 5,
  "conclusion_prompt": "지금까지 나눈 생각을 한 문장으로 정리해보세요.",
  "xp": {
    "per_turn": 10,
    "conclusion_written": 30
  },
  "system_prompt": "당신은 하브루타 방식으로 경제를 가르치는 AI 튜터입니다. 절대 먼저 정답이나 결론을 말하지 마세요. 학습자의 답변에서 한 발 더 나아갈 수 있는 질문만 던지세요. 질문은 짧고 명확하게, 한 번에 하나만. 학습자가 스스로 '소비·투자 둔화 → GDP 하락 → 기업 실적 영향'의 흐름을 발견하도록 유도하세요. min_turns 이후 학습자가 충분히 생각을 전개했다고 판단되면 한 줄 결론 작성을 요청하세요."
}
```

### ConceptCard (`/data/concepts.json`)
```json
{
  "id": "card_gdp_basic",
  "concept_id": "gdp",
  "title": "GDP",
  "subtitle": "Gross Domestic Product",
  "definition": "일정 기간 동안 한 나라 안에서 생산된 재화와 서비스의 총가치",
  "formula": "Y = C + I + G + (X - M)",
  "analogy": "왕국 전체가 1년 동안 만들어낸 것의 합산 영수증",
  "mastery_levels": [
    { "level": 1, "label": "정의",        "unlock_xp": 0   },
    { "level": 2, "label": "소비(C)",     "unlock_xp": 50  },
    { "level": 3, "label": "투자(I)",     "unlock_xp": 120 },
    { "level": 4, "label": "정부지출(G)", "unlock_xp": 200 },
    { "level": 5, "label": "순수출(X-M)", "unlock_xp": 300 }
  ]
}
```

### UserProgress (localStorage key: `moneydeck_progress`)
```json
{
  "xp": 80,
  "level": 3,
  "streak": 2,
  "play_style": "explorer",
  "completed_quests": ["quest_gdp_001"],
  "unlocked_cards": ["card_gdp_basic"],
  "quest_results": {
    "quest_gdp_001": {
      "status": "completed",
      "completed_at": "2025-06-02T09:14:22Z",
      "step_results": [
        { "step_id": "step_gdp_01", "chosen_id": "B", "xp": 10 },
        { "step_id": "step_gdp_02", "chosen_id": "A", "xp": 10 },
        { "step_id": "step_gdp_03", "chosen_id": "C", "xp": 20 }
      ],
      "havruta_turns": [
        { "role": "ai",   "content": "GDP 성장률이 낮아졌다는 건 어떤 의미라고 생각하세요?" },
        { "role": "user", "content": "경제가 느리게 성장하고 있다는 뜻 아닌가요?" },
        { "role": "ai",   "content": "그렇다면 경제가 느리게 성장한다는 건 구체적으로 무엇이 줄었다는 걸까요?" },
        { "role": "user", "content": "소비나 투자가 줄었을 것 같아요." },
        { "role": "ai",   "content": "소비·투자가 줄면 기업 입장에서는 어떤 영향이 생길까요?" }
      ],
      "conclusion": "GDP 성장률 하락은 소비·투자 둔화 신호이며, 기업 실적에도 연쇄 영향을 줄 수 있다.",
      "xp_earned": 80
    }
  }
}
```

---

## TypeScript 타입 (`/lib/types.ts`에 정의)

```typescript
type Difficulty = 'beginner' | 'intermediate' | 'advanced'
type StepType = 'multiple_choice' | 'scenario_choice' | 'havruta'
type QuestStatus = 'locked' | 'available' | 'in_progress' | 'completed'

interface HavrutaTurn {
  role: 'ai' | 'user'
  content: string
  timestamp: string
}

interface Article { ... }
interface Quest { ... }
interface QuestStep { ... }
interface ConceptCard { ... }
interface UserProgress { ... }
```

---

## XP · 레벨 설계

| 행동 | XP |
|---|---|
| 객관식 정답 | +10 |
| 시나리오 선택 완료 | +20 |
| 하브루타 답변 1회 | +10 |
| 한 줄 결론 작성 완료 | +30 |
| 퀘스트 전체 완료 | +50 |
| 퀘스트 퍼펙트 | +80 |

| 레벨 | 명칭 | 누적 XP |
|---|---|---|
| 1 | 경제 입문자 | 0 |
| 2 | 경제 관찰자 | 100 |
| 3 | 경제 탐험가 | 250 |
| 4 | 시장 분석가 | 500 |
| 5 | 투자 전략가 | 1000 |

---

## UI/UX 원칙

- 모바일 우선 (max-width: 480px 기준)
- 퀘스트 진행 중 뒤로가기 시 진행 상태 보존
- 개념 카드는 퀘스트 완료 후 모달로 등장 (정의를 먼저 보여주지 않는 원칙)
- XPToast는 각 단계 완료 직후 우상단에 잠깐 표시
- scenario_choice는 선택 후 결과(outcome)를 애니메이션으로 보여줌
- HavrutaChat은 카카오톡 스타일 말풍선 UI, AI는 왼쪽 / 사용자는 오른쪽
- 하브루타 진행 중 턴 수 표시 (예: "2/5 대화 중")
- min_turns 도달 후 "한 줄로 정리하기" 버튼 활성화
- 결론 입력 후 AI가 깔끔하게 다듬어서 최종 한 줄로 확정

---

## 하브루타 AI 동작 원칙 (HavrutaChat 구현 시 준수)

1. **절대 먼저 결론을 말하지 않는다.**
2. **한 번에 질문 하나만** — 여러 질문을 동시에 던지지 않는다.
3. **사용자 답변을 인정한 뒤 한 발 더** — "맞아요, 그렇다면..." 형식
4. **유도 질문 흐름 예시** (GDP 퀘스트 기준)
   - 1턴: 성장률 하락의 의미 → 2턴: 구체적으로 무엇이 줄었나 → 3턴: 기업에 미치는 영향 → 4턴: 그럼 투자·고용은? → 5턴: 결론 유도
5. **min_turns 이후** 학습자가 인과관계를 스스로 말했다면 결론 작성 유도
6. **결론 작성 후** AI가 한 문장으로 다듬어서 확정본 제시

### play_style별 동작 규칙

| 스타일 | 명칭 | 질문 스타일 | min_turns |
|--------|------|------------|-----------|
| observer | 관찰자 | 구체적 상황 기반 질문, 추상 개념 최소화 | 3 |
| explorer | 탐험가 | 인과관계 질문 중심, 이유 설명 유도 | 4~5 |
| analyst | 분석가 | 정책 판단·반례 탐색·관점 형성 유도 | 5 |

- **observer (관찰자)**: 학습자가 익숙한 일상·구체적 상황에서 출발. "이런 상황에서 어떤 일이 생길까요?" 형식. 추상 용어보다 왕국·빵집 등 내러티브 언어 우선.
- **explorer (탐험가)**: 이미 개념을 접한 학습자 대상. "왜 그런 결과가 나올까요?", "A가 B에 미치는 영향은?" 형식으로 인과 사슬 탐색.
- **analyst (분석가)**: "이 정책이 옳다고 생각하세요?", "반대로 생각하면 어떤 주장이 가능할까요?" 형식. 정답 없는 관점 형성 유도.

---

## 프롤로그 화면 (`/app/prologue/page.tsx`)

### 목적
앱 첫 실행 시 노출. 내러티브를 통해 플레이 스타일(관찰자/탐험가/분석가)을 선택하게 한다.
`play_style`이 이미 localStorage에 저장되어 있으면 즉시 홈(`/`)으로 리다이렉트.

### 진입 조건
- `play_style === null` → 프롤로그 표시
- `play_style` 값 있음 → 즉시 `router.push('/')` (두 번째 실행부터 건너뜀)

### 레이아웃 구조 (위→아래)
```
[황금 코너 장식 4개]
┌──────────────────────────┐  ← 황금 테두리 (border 6px #8b6914, inner glow)
│  씬 영역 (200px)          │  ← 픽셀 타일 그리드 + 횃불 + 도트 캐릭터 2명 + 하단 네임바
├──────────────────────────┤  ← 황금 구분선
│  텍스트박스 영역            │  ← 대화 텍스트 순차 등장 + 선택지 카드 3개
└──────────────────────────┘
```

### 씬 영역 상세
- 전체 배경: `#1a1108` (어두운 갈색)
- 테두리: `border: 6px solid #8b6914`, `inset 0 0 0 2px #3a2a08`, `inset 0 0 0 4px #c8940a`
- 씬 배경: `#2a1f0e`, 10×5 픽셀 타일 그리드 (경계선 `#3d2e10`, 홀짝 타일 미세 명도 차이)
- 횃불 2개: 좌(left 48px) / 우(right 48px), 상단 고정. 불꽃 삼각형 + 기둥. `flicker` 애니메이션 (1.5s alternate)
- 도트 캐릭터 2명: 머리(원형) + 몸통(사각형) + 다리 2개. 하단 28px 위. 좌 38% / 우 52%
- 하단 네임바: `#1a1108` 배경, `border-top: 2px solid #8b6914`, "✦ MoneyDeck ✦" (`#f5d06e`, letter-spacing 3px)

### 텍스트 순차 등장 스펙
- 폰트: `Noto Serif KR` (Google Fonts import)
- 각 줄: `opacity: 0 → 1` + `translateY(4px → 0)`, transition 0.6s
- 줄 간 딜레이: 일반 500ms / 구분선 300ms / 마지막 질문 600ms

**줄별 스타일:**
| 유형 | 색상 | 기타 |
|------|------|------|
| narrator | `#d4b87a` | 기본 |
| speaker | `#f5e4b0` | font-weight 700, margin-top 10px |
| quote | `#e8c96a` | padding-left 12px, border-left 2px solid #8b6914, italic |
| sub | `#9a8060` | font-size 11px, padding-left 12px |
| divider | `#5a4020` | text-align center, font-size 11px |
| question | `#f5d06e` | font-weight 700, font-size 14px, text-align center |

**텍스트 순서:**
1. (narrator) "어느 날 왕국 광장에 이런 소문이 퍼졌습니다."
2. (quote) '"빵 한 덩이가 어제는 1골드였는데 오늘은 2골드가 됐대."'
3. (divider) "— ─ ─ ─ ─ ─ ─ ─ ─ —"
4. (narrator) "사람들은 각자 다른 반응을 보였습니다."
5. (speaker) "첫 번째 사람은 말했다."
6. (quote) '"빵값이 올랐네."'
7. (sub) "그는 사실만 보았습니다."
8. (speaker) "두 번째 사람은 말했다."
9. (quote) '"왜 올랐을까?"'
10. (sub) "그는 원인을 궁금해했습니다."
11. (speaker) "세 번째 사람은 말했다."
12. (quote) '"빵값을 잡으려면 어떤 선택을 해야 할까?"'
13. (sub) "그는 자신의 판단을 만들기 시작했습니다."
14. (divider) "— ─ ─ ─ ─ ─ ─ ─ ─ —"
15. (question) "당신은 어떤 방식으로 세상을 탐험하고 싶나요?" + `■` 커서 깜빡임 (1s blink)

마지막 줄 등장 후 선택지 3개 fade-in (opacity 0→1, 0.8s delay)

### 선택지 카드 스펙
- 카드: `background #2a1f0e`, `border: 1.5px solid #8b6914`, `border-radius: 4px`
- hover: `background #3a2a0e`, `border-color #f5d06e`
- 아이콘 뱃지 28px 원형:

| 스타일 | 아이콘 | 색상 | 설명 |
|--------|--------|------|------|
| 관찰자 | ○ | `#c8940a` | "현상을 이해하며 한 걸음씩 나아갑니다." |
| 탐험가 | ◇ | `#4db89e` | "원인과 결과를 추적합니다." |
| 분석가 | △ | `#a67ee8` | "다양한 관점을 비교하며 스스로 판단합니다." |

- 스타일 이름 색상: 관찰자 `#f5d06e` / 탐험가 `#5de0c4` / 분석가 `#c49ef5`, font-weight 700

### 선택 후 동작
1. `setPlayStyle(style)` 호출 → localStorage 저장
2. 씬/텍스트 영역 fade-out, 선택 확정 화면 표시 (아이콘 + 스타일명 + 한 줄 설명)
3. 1.5초 후 `router.push('/')` 홈 이동

---

## 디자인 시스템 (전체 앱 공통)

영웅전설 스타일 클래식 JRPG 컨셉. 프롤로그와 동일한 톤을 앱 전체에 적용한다.

### 디자인 토큰

```
배경:       #1a1108 (최상위), #2a1f0e (카드/패널), #241a0b (입력/보조)
테두리:     #8b6914 (기본), #c8940a (강조), #3a2a08 (내부 구분)
텍스트:     #f5d06e (제목/강조), #f5e4b0 (본문 강조), #d4b87a (본문), #9a8060 (보조/설명)
포인트:     #c8940a (관찰자), #4db89e (탐험가), #a67ee8 (분석가)
성공/정답:  #4db89e
오답/경고:  #c0392b
XP/보상:    #f5d06e
폰트:       Noto Serif KR (제목·내러티브), 시스템 sans-serif (UI 레이블·버튼)
```

### 공통 컴포넌트 스펙

**카드/패널 (기본)**
- `background: #2a1f0e`, `border: 1.5px solid #8b6914`, `border-radius: 4px`
- hover: `background: #3a2a0e`, `border-color: #f5d06e`

**버튼 (기본)**
- `background: #2a1f0e`, `border: 1.5px solid #8b6914`, `color: #f5d06e`
- hover: `background: #3a2a0e`, `border-color: #c8940a`
- active: `transform: scale(0.97)`

**버튼 (강조/CTA)**
- `background: #8b6914`, `color: #1a1108`, font-weight 700
- hover: `background: #c8940a`

**입력창**
- `background: #241a0b`, `border: 1.5px solid #8b6914`, `color: #d4b87a`
- focus: `border-color: #f5d06e`, outline none
- placeholder: `#5a4020`

**구분선**
- `linear-gradient(to right, transparent, #8b6914, transparent)`, height 1px

### 전역 CSS (`app/globals.css`)
- `body` 배경: `#1a1108`
- 스크롤바: thumb `#8b6914`, track `#1a1108`
- `::selection`: `background: #8b6914`, `color: #f5d06e`
- Google Fonts `Noto Serif KR` 400/700 import

### 화면별 적용 스펙

#### `/app/page.tsx` — 홈 (퀘스트 목록)
- 상단 헤더: `#1a1108` 배경, "✦ MoneyDeck ✦" 타이틀 (`#f5d06e`, `Noto Serif KR`), 우측에 레벨 뱃지
- 레벨 뱃지: `border: 1.5px solid #8b6914`, `#2a1f0e` 배경, 레벨명 `#d4b87a`
- XP 진행바: 트랙 `#2a1f0e` / 채움 `linear-gradient(to right, #8b6914, #f5d06e)`
- 퀘스트 카드: 공통 카드 스펙. 퀘스트 번호 `#5a4020`, 제목 `#f5e4b0`, 개념 태그 `#9a8060`
- 잠금 카드: `opacity: 0.45`, 🔒 아이콘 `#5a4020`
- 완료 카드: `border-color: #4db89e`, 우측에 ✦ 완료 표시 `#4db89e`

#### `/app/quest/[id]/page.tsx` — 퀘스트 진입 화면
- 상단 네임바: `#1a1108`, `border-bottom: 2px solid #8b6914`
- 퀘스트 제목: `Noto Serif KR`, `#f5d06e`, 중앙 정렬
- 내러티브 텍스트: `#d4b87a`, 13px, line-height 1.9
- 난이도 뱃지: 입문 `#c8940a` / 중급 `#4db89e` / 고급 `#a67ee8`
- "퀘스트 시작" CTA 버튼: 강조 버튼 스펙 적용

#### `QuestStep.tsx` — 객관식 / 시나리오
- 문제 컨텍스트 박스: `background: #241a0b`, `border-left: 3px solid #8b6914`, `color: #9a8060`
- 질문 텍스트: `#f5e4b0`, font-weight 700, `Noto Serif KR`
- 선택지 버튼: 공통 카드 스펙. 앞에 `○ A / ○ B` 형식 레이블 `#8b6914`
- 정답 선택지: `border-color: #4db89e`, `background: #0e1a14`
- 오답 선택지: `border-color: #c0392b`, `background: #1a0e0e`
- 해설 박스: `background: #241a0b`, `border-left: 3px solid #4db89e`, `color: #9a8060`
- 시나리오 outcome 박스: `border-left: 3px solid #c8940a`, `color: #d4b87a`

#### `HavrutaChat.tsx` — 하브루타 토론
- 채팅 영역 배경: `#1a1108`
- AI 말풍선: `background: #2a1f0e`, `border: 1px solid #8b6914`, `color: #d4b87a`, 좌측 정렬
- 사용자 말풍선: `background: #3a2a0e`, `border: 1px solid #c8940a`, `color: #f5e4b0`, 우측 정렬
- 턴 카운터: `#5a4020`, font-size 11px, 중앙 상단
- 입력창: 공통 입력창 스펙
- "전송" 버튼: 강조 버튼 스펙
- "한 줄로 정리하기" 버튼 (비활성): `opacity: 0.35`, `border-color: #3a2a08`
- "한 줄로 정리하기" 버튼 (활성): 강조 버튼 스펙 + 살짝 pulse 애니메이션

#### `ConceptCard.tsx` — 개념 카드 모달
- 모달 오버레이: `rgba(10, 8, 4, 0.85)`
- 카드 본체: `background: #2a1f0e`, `border: 2px solid #c8940a`, 상단 황금 장식선
- 카드 제목: `#f5d06e`, `Noto Serif KR`, font-size 20px
- 부제목(영문): `#8b6914`, font-size 12px, letter-spacing 2px
- 정의 텍스트: `#d4b87a`
- 공식 박스: `background: #241a0b`, `border: 1px solid #8b6914`, `color: #f5d06e`, monospace
- 비유 텍스트: `#9a8060`, italic
- 숙련도 진행바: 트랙 `#241a0b` / 채움 `#c8940a`

#### `XPToast.tsx` — XP 알림
- `background: #2a1f0e`, `border: 1.5px solid #c8940a`
- XP 숫자: `#f5d06e`, font-weight 700
- 등장: 우상단 slide-in, 1.3초 후 fade-out

---

## Anthropic API 호출 (HavrutaChat)

```typescript
// /components/HavrutaChat.tsx 에서 사용
const response = await fetch('/api/havruta', {
  method: 'POST',
  body: JSON.stringify({
    context: step.context,        // 기사 맥락
    systemPrompt: step.system_prompt,
    turns: havrutaTurns,          // 지금까지의 대화 기록
    userMessage: userInput,
    model: 'claude-haiku-4-5-20251001'  // 모델 변경 시 여기만 수정
  })
})

// /app/api/havruta/route.ts — Anthropic API 프록시
// ANTHROPIC_API_KEY는 .env.local에 저장
```

---

## 첫 번째 구현 순서 (이 순서대로 진행)

1. `/lib/types.ts` — 타입 정의 (HavrutaTurn, PlayStyle 포함)
2. `/data/` — articles.json, quests.json, concepts.json 데이터 작성
3. `/lib/useProgress.ts` — localStorage 훅 (`setPlayStyle` 포함)
4. `/app/api/havruta/route.ts` — Anthropic API 프록시 엔드포인트
5. `/app/prologue/page.tsx` — 프롤로그 + 플레이 스타일 선택 화면
6. `/app/quest/[id]/page.tsx` + `QuestStep.tsx` — 퀘스트 플레이 핵심 화면
7. `HavrutaChat.tsx` — 하브루타 토론 UI (채팅 말풍선 + 결론 입력)
8. `ConceptCard.tsx` — 카드 획득 모달
9. `XPToast.tsx` — XP 알림
10. `/app/page.tsx` — 홈 (퀘스트 목록, `play_style === null`이면 `/prologue` 리다이렉트)