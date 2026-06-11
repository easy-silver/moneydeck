'use client'

import { useState, useEffect, Suspense } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import questsData from '@/data/quests.json'
import conceptsData from '@/data/concepts.json'
import QuestStep from '@/components/QuestStep'
import ConceptCard from '@/components/ConceptCard'
import XPToast from '@/components/XPToast'
import { useProgress } from '@/lib/useProgress'
import { calcStars } from '@/lib/types'
import type { StepResult, HavrutaTurn, ConceptCard as ConceptCardType, Quest, PlayStyle, TrialStep } from '@/lib/types'

type Phase = 'intro' | 'playing' | 'trial_intro' | 'trial_playing' | 'trial_result' | 'card' | 'complete'

const DIFFICULTY_STYLE: Record<string, { label: string; color: string; bg: string }> = {
  beginner:     { label: '입문', color: '#c8940a', bg: 'rgba(200,148,10,0.12)' },
  intermediate: { label: '중급', color: '#4db89e', bg: 'rgba(77,184,158,0.12)' },
  advanced:     { label: '고급', color: '#a67ee8', bg: 'rgba(166,126,232,0.12)' },
}

const STAR_LABELS: Record<number, string> = {
  3: '완전 정복!',
  2: '잘 이해했어요',
  1: '조금 더 공부해볼까요',
  0: '다시 도전해보세요',
}

function StarDisplay({ stars, size = 20 }: { stars: number; size?: number }) {
  return (
    <span style={{ fontSize: size, color: '#c8940a', letterSpacing: 4 }}>
      {Array.from({ length: 3 }, (_, i) => (i < stars ? '★' : '☆')).join('')}
    </span>
  )
}

function QuestPageInner() {
  const params       = useParams()
  const searchParams = useSearchParams()
  const questId      = params.id as string
  const isRetryTrial = searchParams.get('retry_trial') === '1'

  const { addXP, saveQuestResult, unlockCard, getProgress, saveTrialResult } = useProgress()

  const quest       = questsData.quests.find((q) => q.id === questId) as Quest | undefined
  const conceptCard = quest
    ? ((conceptsData as ConceptCardType[]).find((c) => c.id === quest.concept_card_id))
    : undefined

  const playStyle = getProgress().play_style as PlayStyle | null

  const [phase, setPhase]               = useState<Phase>('intro')
  const [stepIndex, setStepIndex]       = useState(0)
  const [stepResults, setStepResults]   = useState<StepResult[]>([])
  const [conclusion, setConclusion]     = useState('')
  const [havrutaTurns, setHavrutaTurns] = useState<HavrutaTurn[]>([])
  const [sessionXP, setSessionXP]       = useState(0)
  const [toastXP, setToastXP]           = useState<number | null>(null)
  const [fading, setFading]             = useState(false)

  // Trial state
  const [trialStepIdx, setTrialStepIdx]   = useState(0)
  const [trialAnswers, setTrialAnswers]   = useState<Record<string, string>>({})
  const [trialScore, setTrialScore]       = useState(0)
  const [trialStars, setTrialStars]       = useState(0)

  useEffect(() => {
    if (isRetryTrial && quest?.trial_steps?.length) {
      setPhase('trial_intro')
    }
  }, [isRetryTrial, quest])

  if (!quest) {
    return (
      <div style={{
        minHeight: '100vh', background: '#1a1108',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#9a8060', marginBottom: 16 }}>퀘스트를 찾을 수 없습니다.</p>
          <Link href="/" style={{ color: '#c8940a' }}>홈으로 돌아가기</Link>
        </div>
      </div>
    )
  }

  const currentStep     = quest.steps[stepIndex]
  const isLastStep      = stepIndex === quest.steps.length - 1
  const progressPercent = phase === 'complete' ? 100 : (stepIndex / quest.steps.length) * 100
  const diffStyle       = DIFFICULTY_STYLE[quest.difficulty] ?? DIFFICULTY_STYLE.beginner

  const maxStepXP = quest.steps.reduce((sum, step) => {
    if (step.type === 'havruta') {
      return sum + (step.max_turns ?? 5) * (step.xp_per_turn ?? 10) + (step.xp_conclusion ?? 30)
    }
    return sum + step.xp
  }, 0)

  const handleStepComplete = (xp: number, chosenId?: string, text?: string, turns?: HavrutaTurn[]) => {
    const result: StepResult = { step_id: currentStep.id, chosen_id: chosenId ?? '', xp }
    const newResults = [...stepResults, result]
    setStepResults(newResults)
    if (text) setConclusion(text)
    if (turns) setHavrutaTurns(turns)
    addXP(xp)
    if (xp > 0) setToastXP(xp)
    setFading(true)

    setTimeout(() => {
      setToastXP(null)
      if (isLastStep) {
        const allMC     = quest.steps.filter((s) => s.type === 'multiple_choice')
        const isPerfect = allMC.every((s) => {
          const r = newResults.find((r) => r.step_id === s.id)
          return r?.chosen_id === s.correct_id
        })
        const bonus   = isPerfect ? quest.xp_reward.perfect_score : quest.xp_reward.completion
        addXP(bonus)
        const totalXP = newResults.reduce((sum, r) => sum + r.xp, 0) + bonus
        setSessionXP(totalXP)
        saveQuestResult(questId, {
          status: 'completed',
          completed_at: new Date().toISOString(),
          step_results: newResults,
          havruta_turns: turns ?? havrutaTurns,
          conclusion: text ?? conclusion,
          xp_earned: totalXP,
        })
        if (quest.concept_card_id) unlockCard(quest.concept_card_id)
        setFading(false)
        // Go to trial if available, otherwise card/complete
        if (quest.trial_steps?.length) {
          setPhase('trial_intro')
        } else {
          setPhase(conceptCard ? 'card' : 'complete')
        }
      } else {
        setStepIndex((i) => i + 1)
        setFading(false)
      }
    }, 1300)
  }

  const handleTrialAnswer = (stepId: string, chosenId: string) => {
    const newAnswers = { ...trialAnswers, [stepId]: chosenId }
    setTrialAnswers(newAnswers)

    const trialSteps = quest.trial_steps!
    if (trialStepIdx < trialSteps.length - 1) {
      setTrialStepIdx((i) => i + 1)
    } else {
      // All answered — calculate score
      const score = trialSteps.reduce((acc, ts) => {
        const chosen = newAnswers[ts.id]
        return acc + (chosen === ts.correct_id ? 1 : 0)
      }, 0)
      const stars = calcStars(score)
      setTrialScore(score)
      setTrialStars(stars)
      saveTrialResult(questId, score, stars)
      setPhase('trial_result')
    }
  }

  /* ── Intro ── */
  if (phase === 'intro') {
    return (
      <div style={{
        minHeight: '100vh', background: '#1a1108',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}>
        <div className="animate-fade-in-up" style={{
          width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 20,
        }}>
          <Link href="/" style={{ color: '#9a8060', fontSize: 13, textDecoration: 'none' }}>← 홈</Link>

          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#8b6914', fontSize: 10, fontWeight: 700, letterSpacing: 3, marginBottom: 10 }}>
              ⚔️ QUEST
            </p>
            <h1 className="rpg-serif" style={{ color: '#f5d06e', fontSize: 22, fontWeight: 700, lineHeight: 1.4 }}>
              {quest.title}
            </h1>
            <span style={{
              display: 'inline-block', marginTop: 10,
              background: diffStyle.bg, border: `1px solid ${diffStyle.color}`,
              borderRadius: 3, padding: '3px 10px',
              color: diffStyle.color, fontSize: 11, fontWeight: 700,
            }}>
              {diffStyle.label}
            </span>
          </div>

          {/* Narrative */}
          <div style={{
            background: '#241a0b', borderLeft: '3px solid #8b6914',
            borderRadius: '0 4px 4px 0', padding: '14px 16px',
          }}>
            {quest.narrative_intro.split('\n\n').map((para, i) => (
              <p key={i} className="rpg-serif" style={{
                color: '#d4b87a', fontSize: 13, lineHeight: 1.9,
                marginTop: i > 0 ? 10 : 0,
              }}>
                {para}
              </p>
            ))}
          </div>

          {/* Meta */}
          <div style={{
            display: 'flex',
            background: '#2a1f0e', border: '1.5px solid #8b6914',
            borderRadius: 4, overflow: 'hidden',
          }}>
            <div style={{
              flex: 1, textAlign: 'center', padding: '10px 0',
              borderRight: '1px solid #3a2a08',
            }}>
              <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 3 }}>단계</p>
              <p style={{ color: '#d4b87a', fontWeight: 700 }}>{quest.steps.length}단계</p>
            </div>
            <div style={{ flex: 1, textAlign: 'center', padding: '10px 0' }}>
              <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 3 }}>최대 XP</p>
              <p style={{ color: '#f5d06e', fontWeight: 700 }}>+{maxStepXP + quest.xp_reward.perfect_score}</p>
            </div>
          </div>

          <button
            onClick={() => setPhase('playing')}
            className="rpg-btn-cta"
            style={{ width: '100%', padding: '14px 0', fontSize: 15 }}
          >
            퀘스트 시작 →
          </button>
        </div>
      </div>
    )
  }

  /* ── Trial Intro ── */
  if (phase === 'trial_intro') {
    return (
      <div style={{
        minHeight: '100vh', background: '#1a1108',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}>
        <div className="animate-fade-in-up" style={{
          width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 20,
        }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#8b6914', fontSize: 10, fontWeight: 700, letterSpacing: 3, marginBottom: 10 }}>
              ⚖️ TRIAL
            </p>
            <h2 className="rpg-serif" style={{ color: '#f5d06e', fontSize: 20, fontWeight: 700 }}>
              왕립 경제 아카데미 평가
            </h2>
          </div>

          <div style={{
            background: '#241a0b', borderLeft: '3px solid #c8940a',
            borderRadius: '0 4px 4px 0', padding: '14px 16px',
            display: 'flex', flexDirection: 'column', gap: 8,
          }}>
            <p className="rpg-serif" style={{ color: '#d4b87a', fontSize: 13, lineHeight: 1.85 }}>
              조사는 끝났습니다.
            </p>
            <p className="rpg-serif" style={{ color: '#d4b87a', fontSize: 13, lineHeight: 1.85 }}>
              이제 당신의 추론을 검증합니다.
            </p>
            <p style={{ color: '#9a8060', fontSize: 11, marginTop: 4, lineHeight: 1.7 }}>
              힌트 없음 · 총 {quest.trial_steps!.length}문제 · 각 1점
            </p>
          </div>

          <div style={{
            background: '#2a1f0e', border: '1.5px solid #3a2a08',
            borderRadius: 4, padding: '10px 14px',
          }}>
            <p style={{ color: '#5a4020', fontSize: 11, lineHeight: 1.7 }}>
              ☆☆☆ 미응시 → ★☆☆ 3점 → ★★☆ 4점 → ★★★ 5점
            </p>
          </div>

          <button
            onClick={() => { setTrialStepIdx(0); setTrialAnswers({}); setPhase('trial_playing') }}
            className="rpg-btn-cta"
            style={{ width: '100%', padding: '14px 0', fontSize: 15 }}
          >
            시험 시작 →
          </button>

          {isRetryTrial && (
            <Link href="/" style={{ textDecoration: 'none' }}>
              <button
                className="rpg-btn"
                style={{ width: '100%', padding: '10px 0', fontSize: 13 }}
              >
                나중에 하기
              </button>
            </Link>
          )}
        </div>
      </div>
    )
  }

  /* ── Trial Playing ── */
  if (phase === 'trial_playing') {
    const trialSteps = quest.trial_steps!
    const ts: TrialStep = trialSteps[trialStepIdx]
    const totalTrialSteps = trialSteps.length

    return (
      <div style={{ minHeight: '100vh', background: '#1a1108' }}>
        <header style={{
          background: '#1a1108', borderBottom: '2px solid #8b6914',
          padding: '10px 16px', position: 'sticky', top: 0, zIndex: 10,
        }}>
          <div style={{ maxWidth: 480, margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <p style={{ color: '#8b6914', fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>⚖️ 검증 단계</p>
              <p className="rpg-serif" style={{
                flex: 1, textAlign: 'center', color: '#f5d06e', fontWeight: 700, fontSize: 13,
              }}>
                {quest.title}
              </p>
              <span style={{ color: '#9a8060', fontSize: 12, whiteSpace: 'nowrap' }}>
                {trialStepIdx + 1} / {totalTrialSteps}
              </span>
            </div>
            <div style={{ background: '#2a1f0e', borderRadius: 2, height: 4, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 2,
                background: 'linear-gradient(to right, #c8940a, #f5d06e)',
                width: `${((trialStepIdx) / totalTrialSteps) * 100}%`,
                transition: 'width 0.5s ease',
              }} />
            </div>
          </div>
        </header>

        <main style={{ maxWidth: 480, margin: '0 auto', padding: '24px 16px' }}>
          <TrialStepView key={ts.id} ts={ts} onAnswer={(chosenId) => handleTrialAnswer(ts.id, chosenId)} />
        </main>
      </div>
    )
  }

  /* ── Trial Result ── */
  if (phase === 'trial_result') {
    const total = quest.trial_steps!.length
    const goNext = () => {
      if (isRetryTrial) {
        window.location.href = '/'
      } else {
        setPhase(conceptCard ? 'card' : 'complete')
      }
    }

    return (
      <div style={{
        minHeight: '100vh', background: '#1a1108',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}>
        <div className="animate-fade-in-up" style={{
          width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#8b6914', fontSize: 10, fontWeight: 700, letterSpacing: 3, marginBottom: 10 }}>
              ⚖️ 심판의 시험
            </p>
            <div style={{ marginBottom: 8 }}>
              <StarDisplay stars={trialStars} size={36} />
            </div>
            <p className="rpg-serif" style={{ color: '#f5e4b0', fontSize: 16, fontWeight: 700 }}>
              {STAR_LABELS[trialStars]}
            </p>
          </div>

          <div style={{
            background: '#2a1f0e', border: '1.5px solid #8b6914',
            borderRadius: 4, padding: 16, textAlign: 'center',
          }}>
            <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 4 }}>정답 수</p>
            <p className="rpg-serif" style={{ color: '#f5d06e', fontSize: 36, fontWeight: 700 }}>
              {trialScore} / {total}
            </p>
          </div>

          {/* Per-question result */}
          <div style={{
            background: '#2a1f0e', border: '1.5px solid #8b6914',
            borderRadius: 4, overflow: 'hidden',
          }}>
            {quest.trial_steps!.map((ts, i) => {
              const chosen  = trialAnswers[ts.id]
              const correct = chosen === ts.correct_id
              return (
                <div key={ts.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 14px',
                  borderBottom: i < quest.trial_steps!.length - 1 ? '1px solid #3a2a08' : undefined,
                }}>
                  <span style={{ fontSize: 12, color: correct ? '#4db89e' : '#c0392b' }}>
                    {correct ? '✓' : '✗'}
                  </span>
                  <span style={{ color: '#9a8060', fontSize: 11, flex: 1 }}>{ts.goal}</span>
                  <span style={{ color: correct ? '#4db89e' : '#c0392b', fontSize: 11 }}>
                    {correct ? '정답' : `오답 (정답: ${ts.correct_id})`}
                  </span>
                </div>
              )
            })}
          </div>

          <button onClick={goNext} className="rpg-btn-cta" style={{ width: '100%', padding: '14px 0', fontSize: 14 }}>
            {isRetryTrial ? '홈으로 돌아가기' : (conceptCard ? '개념 카드 확인 →' : '완료 화면으로 →')}
          </button>
        </div>
      </div>
    )
  }

  /* ── Concept card ── */
  if (phase === 'card' && conceptCard) {
    return (
      <ConceptCard card={conceptCard} currentXP={getProgress().xp} onClose={() => setPhase('complete')} />
    )
  }

  /* ── Complete ── */
  if (phase === 'complete') {
    return (
      <CompletionScreen
        quest={quest} sessionXP={sessionXP}
        conclusion={conclusion} stepResults={stepResults}
        trialScore={trialScore} trialStars={trialStars}
        hasTrialSteps={!!(quest.trial_steps?.length)}
      />
    )
  }

  /* ── Playing ── */
  const stepTypeLabel =
    currentStep.type === 'multiple_choice' ? '객관식' :
    currentStep.type === 'scenario_choice' ? '시나리오' : '보스'

  return (
    <div style={{ minHeight: '100vh', background: '#1a1108' }}>
      {/* Namebar */}
      <header style={{
        background: '#1a1108', borderBottom: '2px solid #8b6914',
        padding: '10px 16px', position: 'sticky', top: 0, zIndex: 10,
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Link href="/" style={{ color: '#9a8060', fontSize: 18, textDecoration: 'none', lineHeight: 1 }}>←</Link>
            <p className="rpg-serif" style={{
              flex: 1, textAlign: 'center', color: '#f5d06e', fontWeight: 700, fontSize: 13,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {quest.title}
            </p>
            <span style={{ color: '#f5d06e', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap' }}>
              {sessionXP} XP
            </span>
          </div>
          <div style={{ background: '#2a1f0e', borderRadius: 2, height: 4, overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 2,
              background: 'linear-gradient(to right, #8b6914, #f5d06e)',
              width: `${progressPercent}%`, transition: 'width 0.7s ease',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ color: '#5a4020', fontSize: 10 }}>{stepIndex + 1} / {quest.steps.length}</span>
            <span style={{ color: '#5a4020', fontSize: 10 }}>{stepTypeLabel}</span>
          </div>
        </div>
      </header>

      <main style={{
        maxWidth: 480, margin: '0 auto', padding: '24px 16px',
        opacity: fading ? 0 : 1, transition: 'opacity 0.3s',
      }}>
        <QuestStep key={currentStep.id} step={currentStep} playStyle={playStyle} onComplete={handleStepComplete} />
      </main>

      {toastXP !== null && <XPToast xp={toastXP} />}
    </div>
  )
}

/* ── TrialStepView ── */
function TrialStepView({ ts, onAnswer }: { ts: TrialStep; onAnswer: (id: string) => void }) {
  const [selected, setSelected] = useState<string | null>(null)
  const LABELS = ['A', 'B', 'C', 'D']

  return (
    <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <span style={{
        display: 'inline-block', fontSize: 10, fontWeight: 700, letterSpacing: 1,
        padding: '3px 10px', background: 'rgba(200,148,10,0.12)',
        border: '1px solid #c8940a', borderRadius: 3, color: '#c8940a', alignSelf: 'flex-start',
      }}>검증</span>

      {ts.context && (
        <div style={{
          background: '#241a0b', borderLeft: '3px solid #8b6914',
          borderRadius: '0 4px 4px 0', padding: '10px 14px',
        }}>
          <p style={{ color: '#9a8060', fontSize: 13, lineHeight: 1.7, fontStyle: 'italic', whiteSpace: 'pre-line' }}>
            {ts.context}
          </p>
        </div>
      )}

      <p className="rpg-serif" style={{ color: '#f5e4b0', fontSize: 15, fontWeight: 700, lineHeight: 1.6 }}>
        {ts.question}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {ts.choices.map((choice, idx) => {
          const isSelected = selected === choice.id
          return (
            <button
              key={choice.id}
              onClick={() => setSelected(choice.id)}
              style={{
                width: '100%', textAlign: 'left',
                padding: '11px 14px', borderRadius: 4,
                display: 'flex', alignItems: 'flex-start', gap: 10,
                background: isSelected ? '#3a2a0e' : '#2a1f0e',
                border: `1.5px solid ${isSelected ? '#c8940a' : '#8b6914'}`,
                cursor: 'pointer',
                transition: 'background 0.15s, border-color 0.15s',
              }}
            >
              <span style={{ color: '#8b6914', fontWeight: 700, fontSize: 12, flexShrink: 0, paddingTop: 1 }}>
                {LABELS[idx]}.
              </span>
              <span style={{ color: '#d4b87a', fontSize: 13, lineHeight: 1.55 }}>{choice.text}</span>
            </button>
          )
        })}
      </div>

      <button
        onClick={() => selected && onAnswer(selected)}
        className="rpg-btn-cta"
        style={{
          width: '100%', padding: '12px 0', fontSize: 14,
          opacity: selected ? 1 : 0.35,
          cursor: selected ? 'pointer' : 'default',
        }}
        disabled={!selected}
      >
        제출하기
      </button>
    </div>
  )
}

/* ── CompletionScreen ── */
function CompletionScreen({
  quest, sessionXP, conclusion, stepResults, trialScore, trialStars, hasTrialSteps,
}: {
  quest: Quest; sessionXP: number; conclusion: string; stepResults: StepResult[]
  trialScore: number; trialStars: number; hasTrialSteps: boolean
}) {
  const allMC     = quest.steps.filter((s) => s.type === 'multiple_choice')
  const isPerfect = allMC.every((s) => {
    const r = stepResults.find((r) => r.step_id === s.id)
    return r?.chosen_id === s.correct_id
  })
  const stepLabel = (type: string) =>
    type === 'multiple_choice' ? '객관식' :
    type === 'scenario_choice' ? '시나리오' : '하브루타 토론'

  return (
    <div style={{
      minHeight: '100vh', background: '#1a1108',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }}>
      <div className="animate-fade-in-up" style={{
        width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column', gap: 16,
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>{isPerfect ? '🏆' : '⭐'}</div>
          <h1 className="rpg-serif" style={{ color: '#f5d06e', fontSize: 22, fontWeight: 700 }}>
            퀘스트 완료!
          </h1>
          {isPerfect && (
            <p style={{ color: '#c8940a', fontSize: 12, fontWeight: 700, marginTop: 4 }}>퍼펙트 클리어!</p>
          )}
          <p style={{ color: '#9a8060', fontSize: 12, marginTop: 4 }}>{quest.title}</p>
        </div>

        {/* Trial result block */}
        {hasTrialSteps && (
          <div style={{
            background: '#241a0b',
            borderTop: '1px solid #3a2a08',
            borderBottom: '1px solid #3a2a08',
            padding: '12px 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div>
              <p style={{ color: '#8b6914', fontSize: 10, fontWeight: 700, letterSpacing: 2, marginBottom: 4 }}>
                ⚖️ 심판의 시험
              </p>
              <StarDisplay stars={trialStars} size={18} />
            </div>
            <p className="rpg-serif" style={{ color: '#f5d06e', fontSize: 20, fontWeight: 700 }}>
              {trialScore} / {quest.trial_steps!.length}점
            </p>
          </div>
        )}

        <div style={{
          background: '#2a1f0e', border: '1.5px solid #8b6914',
          borderRadius: 4, padding: 16, textAlign: 'center',
        }}>
          <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 4 }}>이번 퀘스트에서 획득한 XP</p>
          <p className="rpg-serif" style={{ color: '#f5d06e', fontSize: 40, fontWeight: 700 }}>+{sessionXP}</p>
        </div>

        <div style={{
          background: '#2a1f0e', border: '1.5px solid #8b6914',
          borderRadius: 4, overflow: 'hidden',
        }}>
          {quest.steps.map((step, i) => {
            const r = stepResults.find((r) => r.step_id === step.id)
            return (
              <div key={step.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '11px 14px',
                borderBottom: i < quest.steps.length - 1 ? '1px solid #3a2a08' : undefined,
              }}>
                <span style={{ color: '#4db89e', fontSize: 12 }}>✓</span>
                <span style={{ color: '#d4b87a', fontSize: 13, flex: 1 }}>{stepLabel(step.type)}</span>
                <span style={{ color: '#f5d06e', fontSize: 12, fontFamily: 'monospace' }}>+{r?.xp ?? 0} XP</span>
              </div>
            )
          })}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '11px 14px', background: 'rgba(200,148,10,0.08)',
          }}>
            <span style={{ color: '#c8940a', fontSize: 12 }}>★</span>
            <span style={{ color: '#d4b87a', fontSize: 13, flex: 1 }}>
              {isPerfect ? '퍼펙트 보너스' : '완료 보너스'}
            </span>
            <span style={{ color: '#f5d06e', fontSize: 12, fontFamily: 'monospace' }}>
              +{isPerfect ? quest.xp_reward.perfect_score : quest.xp_reward.completion} XP
            </span>
          </div>
        </div>

        {conclusion && (
          <div style={{
            background: '#241a0b', borderLeft: '3px solid #f5d06e',
            borderRadius: '0 4px 4px 0', padding: '12px 14px',
          }}>
            <p style={{ color: '#9a8060', fontSize: 10, marginBottom: 6 }}>✦ 나의 최종 관점</p>
            <p className="rpg-serif" style={{ color: '#f5e4b0', fontSize: 13, lineHeight: 1.75 }}>
              {conclusion}
            </p>
          </div>
        )}

        <Link href="/" style={{ textDecoration: 'none' }}>
          <button className="rpg-btn-cta" style={{ width: '100%', padding: '14px 0', fontSize: 14 }}>
            홈으로 돌아가기
          </button>
        </Link>
      </div>
    </div>
  )
}

export default function QuestPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: '#1a1108', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#5a4020' }}>로딩 중...</p>
      </div>
    }>
      <QuestPageInner />
    </Suspense>
  )
}
