'use client'

import type { ConceptCard as ConceptCardType } from '@/lib/types'

interface Props {
  card: ConceptCardType
  currentXP: number
  onClose: () => void
}

export default function ConceptCard({ card, currentXP, onClose }: Props) {
  const unlockedLevel = card.mastery_levels.reduce((acc, l) => (currentXP >= l.unlock_xp ? l : acc))

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(10, 8, 4, 0.85)',
      display: 'flex', alignItems: 'center',
      justifyContent: 'center',
      zIndex: 50, padding: 16,
    }}>
      <div className="animate-fade-in-up" style={{
        background: '#2a1f0e',
        border: '2px solid #c8940a',
        borderRadius: 4,
        width: '100%', maxWidth: 380,
        boxShadow: '0 0 40px rgba(200,148,10,0.15)',
        overflow: 'hidden',
      }}>
        {/* Top golden accent */}
        <div style={{
          height: 2,
          background: 'linear-gradient(to right, transparent, #f5d06e, transparent)',
        }} />

        <div style={{ padding: '20px 20px 24px' }}>
          <p style={{
            color: '#c8940a', fontSize: 10, fontWeight: 700,
            textAlign: 'center', letterSpacing: 3, marginBottom: 16,
          }}>
            ✦ 개념 카드 획득 ✦
          </p>

          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <p className="rpg-serif" style={{ fontSize: 20, fontWeight: 700, color: '#f5d06e' }}>
              {card.name}
            </p>
            <p style={{ color: '#8b6914', fontSize: 11, letterSpacing: 2, marginTop: 4 }}>
              {card.full_name}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ background: '#241a0b', borderRadius: 4, padding: '10px 12px' }}>
              <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 4 }}>정의</p>
              <p style={{ color: '#d4b87a', fontSize: 13, lineHeight: 1.7 }}>{card.definition}</p>
            </div>

            {card.formula && (
              <div style={{
                background: '#241a0b', border: '1px solid #8b6914',
                borderRadius: 4, padding: '10px 12px',
              }}>
                <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 4 }}>공식 / 메커니즘</p>
                <p style={{ color: '#f5d06e', fontSize: 13, fontFamily: 'monospace', letterSpacing: 1 }}>
                  {card.formula}
                </p>
              </div>
            )}

            <div style={{ background: '#241a0b', borderRadius: 4, padding: '10px 12px' }}>
              <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 4 }}>비유</p>
              <p style={{ color: '#9a8060', fontSize: 13, fontStyle: 'italic', lineHeight: 1.65 }}>
                {card.analogy}
              </p>
            </div>
          </div>

          {/* Mastery bar */}
          <div style={{ marginTop: 16 }}>
            <p style={{ color: '#5a4020', fontSize: 10, marginBottom: 6 }}>숙련도</p>
            <div style={{ display: 'flex', gap: 4 }}>
              {card.mastery_levels.map((l) => (
                <div key={l.level} style={{
                  flex: 1, height: 5, borderRadius: 2,
                  background: currentXP >= l.unlock_xp ? '#c8940a' : '#241a0b',
                  transition: 'background 0.3s',
                }} />
              ))}
            </div>
            <p style={{ color: '#c8940a', fontSize: 11, marginTop: 4 }}>
              Lv.{unlockedLevel.level} {unlockedLevel.label}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rpg-btn-cta"
            style={{ width: '100%', marginTop: 20, padding: '12px 0', fontSize: 14 }}
          >
            확인
          </button>
        </div>
      </div>
    </div>
  )
}
