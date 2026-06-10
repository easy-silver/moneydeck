'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import questsData from '@/data/quests.json'
import conceptsData from '@/data/concepts.json'
import QuestStep from '@/components/QuestStep'
import ConceptCard from '@/components/ConceptCard'
import XPToast from '@/components/XPToast'
import { useProgress } from '@/lib/useProgress'
import type { StepResult, HavrutaTurn, ConceptCard as ConceptCardType, Quest, PlayStyle } from '@/lib/types'

type Phase = 'intro' | 'playing' | 'card' | 'complete'

const DIFFICULTY_STYLE: Record<string, { label: string; color: string; bg: string }> = {
  beginner:     { label: '입문', color: '#c8940a', bg: 'rgba(200,148,10,0.12)' },
  intermediate: { label: '중급', color: '#4db89e', bg: 'rgba(77,184,158,0.12)' },
  advanced:     { label: '고급', color: '#a67ee8', bg: 'rgba(166,126,232,0.12)' },
}

export default function QuestPage() {
  const params  = useParams()
  const questId = params.id as string
  const { addXP, saveQuestResult, unlockCard, getProgress } = useProgress()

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
        setPhase(conceptCard ? 'card' : 'complete')
      } else {
        setStepIndex((i) => i + 1)
        setFading(false)
      }
    }, 1300)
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

function CompletionScreen({
  quest, sessionXP, conclusion, stepResults,
}: {
  quest: Quest; sessionXP: number; conclusion: string; stepResults: StepResult[]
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
