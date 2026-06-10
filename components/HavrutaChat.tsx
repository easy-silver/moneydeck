'use client'

import { useState, useRef, useEffect } from 'react'
import type { QuestStep as QuestStepType, HavrutaTurn, PlayStyle } from '@/lib/types'

interface Props {
  step: QuestStepType
  playStyle: PlayStyle
  onComplete: (xp: number, chosenId?: string, conclusion?: string, turns?: HavrutaTurn[]) => void
}

type Phase = 'chat' | 'conclusion' | 'refined'

export default function HavrutaChat({ step, playStyle, onComplete }: Props) {
  const openingQ    = step.opening_question ?? ''
  const minTurns    = step.min_turns ?? 3
  const maxTurns    = step.max_turns ?? 5
  const perTurnXP   = step.xp_per_turn ?? 10
  const conclusionXP = step.xp_conclusion ?? 30

  const [turns, setTurns]               = useState<HavrutaTurn[]>([{ role: 'ai', content: openingQ }])
  const [input, setInput]               = useState('')
  const [isLoading, setIsLoading]       = useState(false)
  const [phase, setPhase]               = useState<Phase>('chat')
  const [conclusionInput, setConclusionInput] = useState('')
  const [refinedConclusion, setRefinedConclusion] = useState('')
  const [userTurnCount, setUserTurnCount] = useState(0)

  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns, phase, isLoading])

  const sendMessage = async () => {
    if (!input.trim() || isLoading || userTurnCount >= maxTurns) return
    const userMessage = input.trim()
    const newTurns: HavrutaTurn[] = [...turns, { role: 'user', content: userMessage }]
    setTurns(newTurns)
    setInput('')
    setIsLoading(true)
    const newCount = userTurnCount + 1
    setUserTurnCount(newCount)

    try {
      const res = await fetch('/api/havruta', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          context: step.context, systemPrompt: step.system_prompt,
          turns: newTurns, userMessage, mode: 'chat',
          model: 'claude-haiku-4-5-20251001', playStyle,
        }),
      })
      const data = await res.json()
      setTurns((prev) => [...prev, { role: 'ai', content: data.response ?? '잠시 후 다시 시도해주세요.' }])
    } catch {
      setTurns((prev) => [...prev, { role: 'ai', content: '연결 오류가 발생했습니다. 다시 시도해주세요.' }])
    } finally {
      setIsLoading(false)
    }
  }

  const submitConclusion = async () => {
    if (conclusionInput.trim().length < 10 || isLoading) return
    setIsLoading(true)
    try {
      const res = await fetch('/api/havruta', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          context: step.context, systemPrompt: step.system_prompt,
          turns, userMessage: conclusionInput.trim(), mode: 'refine_conclusion',
          model: 'claude-haiku-4-5-20251001',
        }),
      })
      const data = await res.json()
      setRefinedConclusion(data.response ?? conclusionInput.trim())
      setPhase('refined')
    } catch {
      setRefinedConclusion(conclusionInput.trim())
      setPhase('refined')
    } finally {
      setIsLoading(false)
    }
  }

  const totalXP  = userTurnCount * perTurnXP + conclusionXP
  const canConclude = userTurnCount >= minTurns && phase === 'chat'
  const atMax    = userTurnCount >= maxTurns

  return (
    <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Header */}
      <div>
        <span style={{
          display: 'inline-block', fontSize: 10, fontWeight: 700, letterSpacing: 1,
          padding: '3px 10px', border: '1px solid #c8940a', borderRadius: 3,
          color: '#c8940a', background: 'rgba(200,148,10,0.1)',
        }}>
          ⚔️ 보스: 하브루타 토론
        </span>
        <p style={{ color: '#5a4020', fontSize: 11, marginTop: 5 }}>
          AI와 대화하며 스스로 결론을 이끌어내세요. 정답은 없습니다.
        </p>
      </div>

      {/* Context */}
      {step.context && (
        <div style={{
          background: '#241a0b', borderLeft: '3px solid #8b6914',
          borderRadius: '0 4px 4px 0', padding: '10px 14px',
        }}>
          <p style={{ color: '#9a8060', fontSize: 13, lineHeight: 1.7, fontStyle: 'italic' }}>
            {step.context}
          </p>
        </div>
      )}

      {/* Turn counter */}
      <p style={{
        textAlign: 'center', fontSize: 11, color: '#5a4020',
        ...(userTurnCount >= minTurns ? { color: '#c8940a' } : {}),
      }}>
        {phase !== 'chat' ? '대화 완료' : `${userTurnCount} / ${maxTurns} 대화 중`}
      </p>

      {/* Chat bubbles */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 10,
        maxHeight: 280, overflowY: 'auto',
        padding: '2px 0',
      }}>
        {turns.map((turn, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: turn.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{
              maxWidth: '80%',
              padding: '10px 14px',
              borderRadius: turn.role === 'ai' ? '4px 12px 12px 12px' : '12px 4px 12px 12px',
              fontSize: 13,
              lineHeight: 1.65,
              ...(turn.role === 'ai'
                ? { background: '#2a1f0e', border: '1px solid #8b6914', color: '#d4b87a' }
                : { background: '#3a2a0e', border: '1px solid #c8940a', color: '#f5e4b0' }),
            }}>
              {turn.content}
            </div>
          </div>
        ))}

        {isLoading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              background: '#2a1f0e', border: '1px solid #8b6914',
              borderRadius: '4px 12px 12px 12px',
              padding: '10px 14px',
            }}>
              <span style={{ color: '#8b6914', letterSpacing: 3 }}>
                <span style={{ animation: 'pulse 1s infinite' }}>●</span>
                <span style={{ animation: 'pulse 1s infinite', animationDelay: '0.2s' }}>●</span>
                <span style={{ animation: 'pulse 1s infinite', animationDelay: '0.4s' }}>●</span>
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Chat input */}
      {phase === 'chat' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder={atMax ? '최대 대화 횟수에 도달했습니다' : '생각을 입력하세요...'}
              disabled={isLoading || atMax}
              className="rpg-input"
              style={{
                flex: 1, padding: '10px 14px', fontSize: 13,
                opacity: isLoading || atMax ? 0.5 : 1,
              }}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || isLoading || atMax}
              className="rpg-btn-cta"
              style={{ padding: '0 18px', fontSize: 13, flexShrink: 0 }}
            >
              전송
            </button>
          </div>

          {/* Conclude button — always visible, styles change with canConclude */}
          <button
            onClick={() => canConclude && setPhase('conclusion')}
            className={canConclude ? 'rpg-btn-cta animate-pulse-glow' : ''}
            style={canConclude
              ? { width: '100%', padding: '11px 0', fontSize: 13 }
              : {
                  width: '100%', padding: '11px 0', fontSize: 13,
                  background: 'transparent', border: '1.5px solid #3a2a08',
                  borderRadius: 4, color: '#5a4020', cursor: 'default',
                  opacity: 0.35,
                }
            }
          >
            한 줄로 정리하기 ✦
          </button>
        </div>
      )}

      {/* Conclusion input */}
      {phase === 'conclusion' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{
            background: '#241a0b', border: '1px solid #8b6914',
            borderRadius: 4, padding: '12px 14px',
          }}>
            <p style={{ color: '#d4b87a', fontSize: 13 }}>
              {step.conclusion_prompt ?? '지금까지 나눈 생각을 한 문장으로 정리해보세요.'}
            </p>
          </div>
          <textarea
            value={conclusionInput}
            onChange={(e) => setConclusionInput(e.target.value)}
            placeholder="나의 결론..."
            rows={3}
            className="rpg-input"
            style={{ width: '100%', padding: '12px 14px', fontSize: 13, lineHeight: 1.65, resize: 'none' }}
          />
          <button
            onClick={submitConclusion}
            disabled={conclusionInput.trim().length < 10 || isLoading}
            className="rpg-btn-cta"
            style={{ width: '100%', padding: '12px 0', fontSize: 14 }}
          >
            {isLoading ? '다듬는 중...' : '결론 제출하기'}
          </button>
        </div>
      )}

      {/* Refined conclusion */}
      {phase === 'refined' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{
            background: '#241a0b', borderLeft: '3px solid #f5d06e',
            borderRadius: '0 4px 4px 0', padding: '14px 16px',
          }}>
            <p style={{ color: '#9a8060', fontSize: 10, marginBottom: 6 }}>✦ 나의 최종 관점</p>
            <p className="rpg-serif" style={{ color: '#f5e4b0', fontSize: 14, lineHeight: 1.7 }}>
              {refinedConclusion}
            </p>
          </div>
          <button
            onClick={() => onComplete(totalXP, undefined, refinedConclusion, turns)}
            className="rpg-btn-cta"
            style={{ width: '100%', padding: '13px 0', fontSize: 14 }}
          >
            퀘스트 완료 → (+{totalXP} XP)
          </button>
        </div>
      )}
    </div>
  )
}
