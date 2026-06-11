'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import questsData from '@/data/quests.json'
import { calcLevel, nextLevelInfo } from '@/lib/types'

type QuestResultMeta = {
  trial_completed?: boolean
  trial_best_stars?: number
  trial_best_score?: number
}

function StarDisplay({ stars }: { stars: number }) {
  return (
    <span style={{ fontSize: 14, color: '#c8940a', letterSpacing: 3 }}>
      {Array.from({ length: 3 }, (_, i) => (i < stars ? '★' : '☆')).join('')}
    </span>
  )
}

export default function HomePage() {
  const router = useRouter()
  const [xp, setXP]                     = useState(0)
  const [completedQuests, setCompletedQuests] = useState<string[]>([])
  const [questResults, setQuestResults]  = useState<Record<string, QuestResultMeta>>({})

  useEffect(() => {
    const s = localStorage.getItem('moneydeck_progress')
    if (!s) { router.replace('/prologue'); return }
    const p = JSON.parse(s)
    if (!p.play_style) { router.replace('/prologue'); return }
    setXP(p.xp ?? 0)
    setCompletedQuests(p.completed_quests ?? [])
    setQuestResults(p.quest_results ?? {})
  }, [])

  const currentLevel    = calcLevel(xp)
  const next            = nextLevelInfo(xp)
  const progressToNext  = next
    ? ((xp - currentLevel.xp) / (next.xp - currentLevel.xp)) * 100
    : 100

  return (
    <div style={{ minHeight: '100vh', background: '#1a1108' }}>

      {/* ── Header ── */}
      <header style={{
        background: '#1a1108',
        borderBottom: '2px solid #8b6914',
        padding: '14px 16px',
      }}>
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
            <h1 className="rpg-serif" style={{ color: '#f5d06e', fontSize: 20, fontWeight: 700, letterSpacing: 2 }}>
              ✦ MoneyDeck ✦
            </h1>
            <div style={{
              background: '#2a1f0e', border: '1.5px solid #8b6914',
              borderRadius: 4, padding: '4px 12px', textAlign: 'right',
            }}>
              <p style={{ color: '#f5d06e', fontSize: 15, fontWeight: 700 }}>{xp} XP</p>
              <p style={{ color: '#d4b87a', fontSize: 10 }}>Lv.{currentLevel.level} {currentLevel.label}</p>
            </div>
          </div>

          {next && (
            <div>
              <div style={{ background: '#2a1f0e', borderRadius: 2, height: 5, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 2,
                  background: 'linear-gradient(to right, #8b6914, #f5d06e)',
                  width: `${progressToNext}%`,
                  transition: 'width 0.7s ease',
                }} />
              </div>
              <p style={{ color: '#5a4020', fontSize: 10, marginTop: 4, textAlign: 'right' }}>
                다음 레벨까지 {next.xp - xp} XP
              </p>
            </div>
          )}
        </div>
      </header>

      {/* ── Quest list ── */}
      <main style={{ maxWidth: 480, margin: '0 auto', padding: '20px 16px' }}>
        <p style={{ color: '#5a4020', fontSize: 10, fontWeight: 700, letterSpacing: 3, marginBottom: 12 }}>
          QUEST
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {questsData.quests.map((quest, idx) => {
            const done   = completedQuests.includes(quest.id)
            const locked =
              quest.unlock_condition?.type === 'required_quest' &&
              !completedQuests.includes(quest.unlock_condition.required_quest_id)
            const maxXP  =
              quest.steps.reduce((s, step) => s + step.xp, 0) +
              quest.xp_reward.perfect_score
            const hasTrial = !!(quest as any).trial_steps?.length
            const meta: QuestResultMeta = questResults[quest.id] ?? {}
            const stars  = meta.trial_best_stars ?? 0
            const trialDone = !!meta.trial_completed

            if (locked) {
              return (
                <div key={quest.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: '#2a1f0e', border: '1.5px solid #3a2a08',
                  borderRadius: 4, padding: '12px 14px', opacity: 0.45,
                }}>
                  <span style={{ color: '#5a4020', fontSize: 16 }}>🔒</span>
                  <div>
                    <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 3 }}>
                      #{String(idx + 1).padStart(2, '0')}
                    </p>
                    <p style={{ color: '#9a8060', fontWeight: 700, fontSize: 13 }}>{quest.title}</p>
                    <p style={{ color: '#5a4020', fontSize: 11, marginTop: 2 }}>이전 퀘스트 완료 후 해금</p>
                  </div>
                </div>
              )
            }

            return (
              <div key={quest.id} style={{
                background: '#2a1f0e',
                border: `1.5px solid ${done ? '#4db89e' : '#8b6914'}`,
                borderRadius: 4,
                overflow: 'hidden',
              }}>
                <a href={`/quest/${quest.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '12px 14px',
                    transition: 'background 0.15s',
                  }}
                    onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.background = '#3a2a0e'}
                    onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 3 }}>
                        #{String(idx + 1).padStart(2, '0')}
                      </p>
                      <p style={{ color: '#f5e4b0', fontWeight: 700, fontSize: 13 }}>{quest.title}</p>

                      {/* Star rating row */}
                      {done && hasTrial && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <StarDisplay stars={stars} />
                          {!trialDone && (
                            <span style={{ color: '#5a4020', fontSize: 10 }}>시험 미응시</span>
                          )}
                        </div>
                      )}

                      {!done && (
                        <p style={{ color: '#9a8060', fontSize: 11, marginTop: 2 }}>
                          {quest.steps.length}단계 · 최대 +{maxXP} XP
                        </p>
                      )}
                    </div>
                    {done
                      ? <span style={{ color: '#4db89e', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>✦ 완료</span>
                      : <span style={{ color: '#c8940a', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>시작 →</span>
                    }
                  </div>
                </a>

                {/* Retry trial button */}
                {done && hasTrial && (
                  <div style={{
                    borderTop: '1px solid #3a2a08',
                    padding: '8px 14px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  }}>
                    <span style={{ color: '#5a4020', fontSize: 10 }}>
                      {trialDone ? `최고 기록 ${meta.trial_best_score ?? 0} / ${(quest as any).trial_steps?.length ?? 5}점` : '시험 미응시'}
                    </span>
                    {stars < 3 && (
                      <a
                        href={`/quest/${quest.id}?retry_trial=1`}
                        style={{ textDecoration: 'none' }}
                      >
                        <button style={{
                          background: 'transparent',
                          border: '1px solid #8b6914',
                          borderRadius: 3, padding: '3px 10px',
                          color: '#c8940a', fontSize: 11, fontWeight: 700,
                          cursor: 'pointer',
                        }}>
                          ★ {trialDone ? '재도전' : '시험 보기'}
                        </button>
                      </a>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* DEV reset */}
        {process.env.NODE_ENV === 'development' && (
          <div style={{ marginTop: 40, paddingTop: 14, borderTop: '1px solid #241a0b' }}>
            <p style={{ color: '#3a2a08', fontSize: 10, marginBottom: 6 }}>DEV</p>
            <button
              onClick={() => {
                localStorage.removeItem('moneydeck_progress')
                router.replace('/prologue')
              }}
              className="rpg-btn"
              style={{ fontSize: 11, padding: '5px 12px', color: '#5a4020', borderColor: '#3a2a08' }}
            >
              진행 초기화 (프롤로그로)
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
