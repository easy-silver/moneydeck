# MoneyDeck 실행 계획 — US-01 플레이 스타일 선택 (프롤로그)

---

## 1. 목표

PRD의 사용자 스토리 **US-01**: *"나는 처음 앱을 열었을 때 나의 플레이 스타일을 선택하고 싶다. 그래야 AI가 나의 수준에 맞게 질문한다."* 를 구현한다.

구체적으로:
- 앱 최초 진입 시 `/prologue` 화면으로 이동해 JRPG 씬 연출과 내러티브 텍스트를 순차 표시한다.
- 관찰자 / 탐험가 / 분석가 중 하나를 선택하면 `play_style`을 localStorage에 저장한다.
- 두 번째 진입부터는 프롤로그를 건너뛰고 홈(`/`)으로 바로 이동한다.
- 선택된 `play_style`은 이후 하브루타 AI 질문 방향을 결정하는 핵심 값으로 사용된다.

---

## 2. 기술 명세 (How)

### Frontend
- **Next.js 15 App Router** + **TypeScript** — `/app/prologue/page.tsx` 에서 전체 UI 구현
- **React useState** — `visibleCount`(텍스트 순차 등장), `showChoices`(카드 fade-in), `selected`, `confirmed` 페이즈 관리
- **useEffect + setTimeout** — 각 줄의 `delay` 값을 누적해 순차 등장 타이머 구성; 컴포넌트 언마운트 시 `clearTimeout` 정리
- **`useRouter().replace('/')`** — 이미 `play_style` 있을 때 렌더 없이 즉시 홈 이동 (`replace`로 history 오염 방지)

### 상태 저장
- **`lib/useProgress.ts`** — `setPlayStyle(style: PlayStyle)` 함수가 `moneydeck_progress.play_style` 필드를 localStorage에 저장
- **`app/page.tsx`** — `useEffect` 내에서 `play_style` 미존재 시 `/prologue`로 리다이렉트

### 디자인
- **JRPG 씬 영역** (200px): 픽셀 타일 그리드 배경, 횃불 2개(`flicker` 애니메이션), 도트 캐릭터 2명, 하단 네임바
- **텍스트 순차 등장**: 15줄, 각 줄 `opacity 0→1` + `translateY(4px→0)` (transition 0.6s)
- **선택지 카드**: 3종 (관찰자/탐험가/분석가), 아이콘 뱃지 28px, hover 스타일 적용
- **확정 화면**: 선택 후 씬/텍스트 fade-out → 아이콘 + 스타일명 + 설명 (`confirmIn` 애니메이션), 1.5초 후 홈 이동

---

## 3. 태스크 (What)

| # | 영역 | 작업 |
|---|------|------|
| T1 | **Types** | `lib/types.ts`에 `PlayStyle = 'observer' \| 'explorer' \| 'analyst'` 타입 정의 |
| T2 | **Progress 훅** | `lib/useProgress.ts`에 `setPlayStyle(style: PlayStyle)` 함수 구현 — `moneydeck_progress.play_style` localStorage 저장 |
| T3 | **홈 리다이렉트** | `app/page.tsx` `useEffect`에서 `play_style` 미존재 시 `router.replace('/prologue')` 처리 |
| T4 | **씬 영역** | `app/prologue/page.tsx` — JRPG 씬 컨테이너 (황금 테두리, 픽셀 그리드, `Torch` 컴포넌트, `DotChar` 컴포넌트, 네임바) |
| T5 | **텍스트 등장** | `LINES` 배열 15줄 정의 + `visibleCount` 타이머 로직 — `opacity/transform` transition으로 순차 등장 |
| T6 | **선택지 카드** | `CHOICES` 배열 3종 + `showChoices` fade-in + hover/click 인터랙션 |
| T7 | **확정 화면** | `confirmed` 상태 시 아이콘·스타일명·설명 표시 → 1.5초 후 `router.push('/')` |
| T8 | **진입 조건** | `useEffect` 첫 실행 시 `getProgress().play_style` 확인 → 있으면 `router.replace('/')` |

---

## 4. 의존성 (Order)

```
T1 (PlayStyle 타입)
  └─► T2 (setPlayStyle 훅)
  └─► T6 (선택지 카드 타입 사용)
        └─► T7 (확정 화면)

T2 ──► T8 (진입 조건 — getProgress 사용)
T2 ──► T3 (홈 리다이렉트 — setPlayStyle 결과 읽기)

T4 (씬 영역)
  └─► T5 (텍스트 등장 — 씬 아래 텍스트박스)
        └─► T6 (선택지 카드 — 텍스트 완료 후 fade-in)
```

- **T1 → T2, T6**: `PlayStyle` 타입이 확정되어야 훅과 선택지 배열을 작성할 수 있다.
- **T4 → T5 → T6**: 씬·텍스트·카드가 위→아래 순서로 의존하는 레이아웃 구조.
- **T2 → T3, T8**: `setPlayStyle` / `getProgress`가 구현되어야 리다이렉트 로직을 붙일 수 있다.

---

## 5. 검증

1. localStorage `moneydeck_progress` 삭제 후 `/` 진입 → `/prologue`로 리다이렉트되는지 확인
2. `/prologue` 화면에서 씬 영역(횃불 깜빡임, 도트 캐릭터, 네임바)이 렌더링되는지 확인
3. 텍스트 15줄이 순차적으로 등장하는지 확인 (약 7초 소요)
4. 선택지 카드 3개가 마지막 줄 등장 후 fade-in되는지 확인
5. 카드 hover 시 배경/테두리 색상 변경되는지 확인
6. "탐험가" 선택 → 확정 화면 (◇ 아이콘 + "탐험가" + 설명)이 표시되는지 확인
7. 1.5초 후 홈(`/`)으로 이동하는지 확인
8. localStorage `moneydeck_progress.play_style`이 `"explorer"`로 저장되었는지 DevTools에서 확인
9. 홈에서 새로고침 → 프롤로그 건너뛰고 홈 유지 확인
10. 홈 DEV 버튼 "진행 초기화 (프롤로그로)" 클릭 → `play_style` 삭제 후 `/prologue` 이동 확인
