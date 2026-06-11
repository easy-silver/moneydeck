'use client'

import { useState } from 'react'
import type { QuestStep as QuestStepType, HavrutaTurn, PlayStyle } from '@/lib/types'
import HavrutaChat from './HavrutaChat'

interface Props {
  step: QuestStepType
  playStyle?: PlayStyle | null
  onComplete: (xp: number, chosenId?: string, conclusion?: string, turns?: HavrutaTurn[]) => void
}

export default function QuestStep({ step, playStyle, onComplete }: Props) {
  if (step.type === 'multiple_choice') return <MultipleChoiceView step={step} onComplete={onComplete} />
  if (step.type === 'scenario_choice') return <ScenarioChoiceView step={step} onComplete={onComplete} />
  if (step.type === 'havruta') return <HavrutaChat step={step} playStyle={playStyle ?? 'observer'} onComplete={onComplete} />
  return null
}

function StepBadge({ label, accent }: { label: string; accent: string }) {
  return (
    <span style={{
      display: 'inline-block',
      fontSize: 10, fontWeight: 700, letterSpacing: 1,
      padding: '3px 10px',
      background: accent + '18',
      border: `1px solid ${accent}`,
      borderRadius: 3,
      color: accent,
    }}>
      {label}
    </span>
  )
}

function ContextBlock({ text }: { text: string }) {
  return (
    <div style={{
      background: '#241a0b',
      borderLeft: '3px solid #8b6914',
      borderRadius: '0 4px 4px 0',
      padding: '10px 14px',
    }}>
      <p style={{ color: '#9a8060', fontSize: 13, lineHeight: 1.7, fontStyle: 'italic', whiteSpace: 'pre-line' }}>{text}</p>
    </div>
  )
}

const CHOICE_LABELS = ['A', 'B', 'C', 'D', 'E']

function MultipleChoiceView({ step, onComplete }: { step: QuestStepType; onComplete: Props['onComplete'] }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const correct = selected === step.correct_id
  const earnedXP = correct ? step.xp : 0

  const choiceStyle = (id: string): React.CSSProperties => {
    if (!submitted) {
      if (id === selected) return {
        background: '#3a2a0e', border: '1.5px solid #c8940a', cursor: 'pointer',
      }
      return {
        background: '#2a1f0e', border: '1.5px solid #8b6914',
        cursor: 'pointer',
      }
    }
    if (id === step.correct_id) return { background: '#0e1a14', border: '1.5px solid #4db89e', cursor: 'default' }
    if (id === selected)        return { background: '#1a0e0e', border: '1.5px solid #c0392b', cursor: 'default' }
    return { background: '#2a1f0e', border: '1.5px solid #3a2a08', opacity: 0.4, cursor: 'default' }
  }

  return (
    <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <StepBadge label="객관식" accent="#c8940a" />
        {step.hint && (
          <p style={{ color: '#5a4020', fontSize: 11 }}>힌트: {step.hint}</p>
        )}
      </div>

      {step.context && <ContextBlock text={step.context} />}

      <p className="rpg-serif" style={{ color: '#f5e4b0', fontSize: 15, fontWeight: 700, lineHeight: 1.6 }}>
        {step.question}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {step.choices?.map((choice, idx) => (
          <button
            key={choice.id}
            onClick={() => !submitted && setSelected(choice.id)}
            style={{
              ...choiceStyle(choice.id),
              width: '100%',
              textAlign: 'left',
              padding: '11px 14px',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              transition: 'background 0.15s, border-color 0.15s',
            }}
          >
            <span style={{ color: '#8b6914', fontWeight: 700, fontSize: 12, flexShrink: 0, paddingTop: 1 }}>
              {CHOICE_LABELS[idx]}.
            </span>
            <span style={{ color: '#d4b87a', fontSize: 13, lineHeight: 1.55 }}>{choice.text}</span>
          </button>
        ))}
      </div>

      {!submitted && selected && (
        <button
          onClick={() => setSubmitted(true)}
          className="rpg-btn-cta"
          style={{ width: '100%', padding: '12px 0', fontSize: 14 }}
        >
          제출하기
        </button>
      )}

      {submitted && (
        <div className="animate-fade-in-up" style={{
          background: '#241a0b',
          borderLeft: `3px solid ${correct ? '#4db89e' : '#c0392b'}`,
          borderRadius: '0 4px 4px 0',
          padding: '12px 14px',
        }}>
          <p style={{ fontWeight: 700, marginBottom: 6, fontSize: 13, color: correct ? '#4db89e' : '#c0392b' }}>
            {correct ? '✓ 정답입니다!' : '✗ 아쉬워요!'}
          </p>
          <p style={{ color: '#9a8060', fontSize: 13, lineHeight: 1.65 }}>{step.explanation}</p>
        </div>
      )}

      {submitted && (
        <button
          onClick={() => onComplete(earnedXP, selected ?? undefined)}
          className="rpg-btn-cta"
          style={{ width: '100%', padding: '12px 0', fontSize: 14 }}
        >
          {earnedXP > 0 ? `다음 단계 → (+${earnedXP} XP)` : '다음 단계 →'}
        </button>
      )}
    </div>
  )
}

function ScenarioChoiceView({ step, onComplete }: { step: QuestStepType; onComplete: Props['onComplete'] }) {
  const [selected, setSelected]   = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const outcome = submitted && selected ? step.outcome_by_choice?.[selected] : undefined

  return (
    <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <StepBadge label="시나리오" accent="#a67ee8" />

      {step.context && <ContextBlock text={step.context} />}

      <p className="rpg-serif" style={{ color: '#f5e4b0', fontSize: 15, fontWeight: 700, lineHeight: 1.6 }}>
        {step.question}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {step.choices?.map((choice, idx) => (
          <button
            key={choice.id}
            onClick={() => !submitted && setSelected(choice.id)}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '11px 14px',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              background: choice.id === selected ? '#3a2a0e' : '#2a1f0e',
              border: choice.id === selected
                ? '1.5px solid #c8940a'
                : submitted ? '1.5px solid #3a2a08' : '1.5px solid #8b6914',
              opacity: submitted && choice.id !== selected ? 0.4 : 1,
              cursor: submitted ? 'default' : 'pointer',
              transition: 'background 0.15s, border-color 0.15s',
            }}
          >
            <span style={{ color: '#8b6914', fontWeight: 700, fontSize: 12, flexShrink: 0, paddingTop: 1 }}>
              {CHOICE_LABELS[idx]}.
            </span>
            <div>
              <span style={{ color: '#d4b87a', fontSize: 13, lineHeight: 1.55 }}>{choice.text}</span>
              {choice.effect && (
                <span style={{ color: '#5a4020', fontSize: 11, fontFamily: 'monospace', marginLeft: 8 }}>
                  [{choice.effect}]
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {!submitted && (
        <button
          onClick={() => selected && setSubmitted(true)}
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
      )}

      {submitted && outcome && (
        <div className="animate-fade-in-up" style={{
          background: '#241a0b',
          borderLeft: '3px solid #c8940a',
          borderRadius: '0 4px 4px 0',
          padding: '12px 14px',
        }}>
          <p style={{ color: '#c8940a', fontSize: 11, fontWeight: 700, marginBottom: 5 }}>결과</p>
          <p style={{ color: '#d4b87a', fontSize: 13, lineHeight: 1.65 }}>{outcome}</p>
        </div>
      )}

      {submitted && (
        <button
          onClick={() => onComplete(step.xp, selected ?? undefined)}
          className="rpg-btn-cta"
          style={{ width: '100%', padding: '12px 0', fontSize: 14 }}
        >
          계속하기 → (+{step.xp} XP)
        </button>
      )}
    </div>
  )
}
