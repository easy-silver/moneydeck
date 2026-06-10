'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useProgress } from '@/lib/useProgress'
import type { PlayStyle } from '@/lib/types'
import type { CSSProperties } from 'react'

type LineType = 'narrator' | 'speaker' | 'quote' | 'sub' | 'divider' | 'question'

interface TextLine {
  type: LineType
  content: string
  delay: number
}

const LINES: TextLine[] = [
  { type: 'narrator', content: '어느 날 왕국 광장에 이런 소문이 퍼졌습니다.', delay: 500 },
  { type: 'quote',    content: '"빵 한 덩이가 어제는 1골드였는데 오늘은 2골드가 됐대."', delay: 500 },
  { type: 'divider',  content: '— ─ ─ ─ ─ ─ ─ ─ ─ —', delay: 300 },
  { type: 'narrator', content: '사람들은 각자 다른 반응을 보였습니다.', delay: 500 },
  { type: 'speaker',  content: '첫 번째 사람은 말했다.', delay: 500 },
  { type: 'quote',    content: '"빵값이 올랐네."', delay: 500 },
  { type: 'sub',      content: '그는 사실만 보았습니다.', delay: 500 },
  { type: 'speaker',  content: '두 번째 사람은 말했다.', delay: 500 },
  { type: 'quote',    content: '"왜 올랐을까?"', delay: 500 },
  { type: 'sub',      content: '그는 원인을 궁금해했습니다.', delay: 500 },
  { type: 'speaker',  content: '세 번째 사람은 말했다.', delay: 500 },
  { type: 'quote',    content: '"빵값을 잡으려면 어떤 선택을 해야 할까?"', delay: 500 },
  { type: 'sub',      content: '그는 자신의 판단을 만들기 시작했습니다.', delay: 500 },
  { type: 'divider',  content: '— ─ ─ ─ ─ ─ ─ ─ ─ —', delay: 300 },
  { type: 'question', content: '당신은 어떤 방식으로 세상을 탐험하고 싶나요?', delay: 600 },
]

const CHOICES: { id: PlayStyle; icon: string; iconColor: string; label: string; labelColor: string; desc: string }[] = [
  { id: 'observer', icon: '○', iconColor: '#c8940a', label: '관찰자', labelColor: '#f5d06e', desc: '현상을 이해하며 한 걸음씩 나아갑니다.' },
  { id: 'explorer', icon: '◇', iconColor: '#4db89e', label: '탐험가', labelColor: '#5de0c4', desc: '원인과 결과를 추적합니다.' },
  { id: 'analyst',  icon: '△', iconColor: '#a67ee8', label: '분석가', labelColor: '#c49ef5', desc: '다양한 관점을 비교하며 스스로 판단합니다.' },
]

const SERIF: CSSProperties = { fontFamily: "'Noto Serif KR', serif" }

function lineStyle(type: LineType): CSSProperties {
  const base: CSSProperties = {
    ...SERIF,
    fontSize: 13,
    lineHeight: '1.75',
    transition: 'opacity 0.6s ease, transform 0.6s ease',
  }
  switch (type) {
    case 'narrator': return { ...base, color: '#d4b87a' }
    case 'speaker':  return { ...base, color: '#f5e4b0', fontWeight: 700, marginTop: 10 }
    case 'quote':    return { ...base, color: '#e8c96a', paddingLeft: 12, borderLeft: '2px solid #8b6914', fontStyle: 'italic' }
    case 'sub':      return { ...base, color: '#9a8060', fontSize: 11, paddingLeft: 12 }
    case 'divider':  return { ...base, color: '#5a4020', textAlign: 'center', fontSize: 11 }
    case 'question': return { ...base, color: '#f5d06e', fontWeight: 700, fontSize: 14, textAlign: 'center' }
  }
}

function Torch({ delay = '0s' }: { delay?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{
        width: 12, height: 16,
        background: 'linear-gradient(to bottom, #fff176, #ffb300, #e65100)',
        clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
        animation: `flicker 1.5s ease-in-out infinite alternate`,
        animationDelay: delay,
        transformOrigin: 'bottom center',
      }} />
      <div style={{ width: 5, height: 22, background: '#8b6914' }} />
    </div>
  )
}

function DotChar({ skin, cloth, leg }: { skin: string; cloth: string; leg: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: skin }} />
      <div style={{ width: 6, height: 10, background: cloth, marginTop: 1 }} />
      <div style={{ display: 'flex', gap: 1, marginTop: 1 }}>
        <div style={{ width: 3, height: 6, background: leg }} />
        <div style={{ width: 3, height: 6, background: leg }} />
      </div>
    </div>
  )
}

export default function ProloguePage() {
  const router = useRouter()
  const { getProgress, setPlayStyle } = useProgress()
  const [ready, setReady] = useState(false)
  const [visibleCount, setVisibleCount] = useState(0)
  const [showChoices, setShowChoices] = useState(false)
  const [hovered, setHovered] = useState<PlayStyle | null>(null)
  const [selected, setSelected] = useState<PlayStyle | null>(null)
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    const p = getProgress()
    if (p.play_style) {
      router.replace('/')
      return
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    const timers: ReturnType<typeof setTimeout>[] = []
    let cum = 0
    LINES.forEach((line, i) => {
      cum += line.delay
      timers.push(setTimeout(() => setVisibleCount(i + 1), cum))
    })
    timers.push(setTimeout(() => setShowChoices(true), cum + 800))
    return () => timers.forEach(clearTimeout)
  }, [ready])

  const handleSelect = (id: PlayStyle) => {
    setSelected(id)
    setPlayStyle(id)
    setConfirmed(true)
    setTimeout(() => router.push('/'), 1500)
  }

  const selectedConfig = CHOICES.find(c => c.id === selected)

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700&display=swap');
        @keyframes flicker {
          0%   { opacity: 0.85; transform: scaleX(1) scaleY(1); }
          100% { opacity: 1;    transform: scaleX(0.82) scaleY(1.06); }
        }
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        @keyframes confirmIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div style={{
        minHeight: '100vh',
        background: '#1a1108',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
      }}>

        {/* Confirmation screen */}
        {confirmed && selectedConfig && (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
            animation: 'confirmIn 0.5s ease',
            ...SERIF,
          }}>
            <div style={{ fontSize: 56, color: selectedConfig.iconColor, lineHeight: 1 }}>
              {selectedConfig.icon}
            </div>
            <p style={{ color: selectedConfig.labelColor, fontSize: 22, fontWeight: 700, margin: 0 }}>
              {selectedConfig.label}
            </p>
            <p style={{ color: '#9a8060', fontSize: 13, margin: 0 }}>
              {selectedConfig.desc}
            </p>
          </div>
        )}

        {/* Main prologue frame */}
        {!confirmed && (
          <div style={{ width: '100%', maxWidth: 480, position: 'relative' }}>

            {/* Corner decorations */}
            {([
              { top: -5, left: -5 },
              { top: -5, right: -5 },
              { bottom: -5, left: -5 },
              { bottom: -5, right: -5 },
            ] as CSSProperties[]).map((pos, i) => (
              <div key={i} style={{
                position: 'absolute', ...pos,
                width: 14, height: 14,
                background: '#f5d06e',
                zIndex: 10,
              }} />
            ))}

            {/* Golden border frame */}
            <div style={{
              border: '6px solid #8b6914',
              boxShadow: 'inset 0 0 0 2px #3a2a08, inset 0 0 0 4px #c8940a',
            }}>

              {/* ── Scene area ── */}
              <div style={{
                height: 200,
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: '#2a1f0e',
                backgroundImage: `
                  linear-gradient(rgba(61,46,16,0.55) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(61,46,16,0.55) 1px, transparent 1px)
                `,
                backgroundSize: '10px 5px',
              }}>

                {/* Left torch */}
                <div style={{ position: 'absolute', left: 48, top: 0 }}>
                  <Torch delay="0s" />
                </div>
                {/* Right torch */}
                <div style={{ position: 'absolute', right: 48, top: 0 }}>
                  <Torch delay="0.4s" />
                </div>

                {/* Character left */}
                <div style={{ position: 'absolute', left: '38%', bottom: 28 }}>
                  <DotChar skin="#d4a96a" cloth="#8b6914" leg="#5c4020" />
                </div>
                {/* Character right */}
                <div style={{ position: 'absolute', left: '52%', bottom: 28 }}>
                  <DotChar skin="#b08040" cloth="#6a4a1e" leg="#3a2a10" />
                </div>

                {/* Name bar */}
                <div style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0,
                  background: '#1a1108',
                  borderTop: '2px solid #8b6914',
                  padding: '3px 0',
                  textAlign: 'center',
                  color: '#f5d06e',
                  letterSpacing: 3,
                  fontSize: 11,
                  fontWeight: 700,
                  ...SERIF,
                }}>
                  ✦ MoneyDeck ✦
                </div>
              </div>

              {/* Golden divider */}
              <div style={{ height: 1, background: '#8b6914' }} />

              {/* ── Text box ── */}
              <div style={{
                background: '#1a1108',
                padding: '18px 20px 20px',
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {LINES.map((line, i) => (
                    <div
                      key={i}
                      style={{
                        ...lineStyle(line.type),
                        opacity: visibleCount > i ? 1 : 0,
                        transform: visibleCount > i ? 'translateY(0)' : 'translateY(4px)',
                      }}
                    >
                      {line.type === 'question' ? (
                        <>
                          {line.content}
                          {visibleCount > i && (
                            <span style={{ animation: 'blink 1s step-end infinite', marginLeft: 3 }}>■</span>
                          )}
                        </>
                      ) : line.content}
                    </div>
                  ))}
                </div>

                {/* Choice cards */}
                <div style={{
                  marginTop: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  opacity: showChoices ? 1 : 0,
                  transition: 'opacity 0.8s ease',
                }}>
                  {CHOICES.map((choice) => (
                    <button
                      key={choice.id}
                      onClick={() => handleSelect(choice.id)}
                      onMouseEnter={() => setHovered(choice.id)}
                      onMouseLeave={() => setHovered(null)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        width: '100%',
                        padding: '10px 14px',
                        background: hovered === choice.id ? '#3a2a0e' : '#2a1f0e',
                        border: `1.5px solid ${hovered === choice.id ? '#f5d06e' : '#8b6914'}`,
                        borderRadius: 4,
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background 0.15s, border-color 0.15s',
                      }}
                    >
                      {/* Icon badge */}
                      <div style={{
                        width: 28, height: 28,
                        borderRadius: '50%',
                        background: choice.iconColor + '28',
                        border: `1.5px solid ${choice.iconColor}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 14,
                        color: choice.iconColor,
                        flexShrink: 0,
                      }}>
                        {choice.icon}
                      </div>
                      <div>
                        <p style={{ margin: 0, color: choice.labelColor, fontWeight: 700, fontSize: 13, ...SERIF }}>
                          {choice.label}
                        </p>
                        <p style={{ margin: 0, marginTop: 2, color: '#9a8060', fontSize: 11, ...SERIF }}>
                          {choice.desc}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
