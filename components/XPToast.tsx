'use client'

interface XPToastProps {
  xp: number
}

export default function XPToast({ xp }: XPToastProps) {
  if (xp === 0) return null
  return (
    <div className="fixed top-6 right-4 z-50 animate-toast">
      <div style={{
        background: '#2a1f0e',
        border: '1.5px solid #c8940a',
        borderRadius: 4,
        padding: '9px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        boxShadow: '0 4px 24px rgba(200,148,10,0.2)',
      }}>
        <span style={{ color: '#c8940a', fontSize: 13 }}>⚡</span>
        <span style={{ color: '#f5d06e', fontWeight: 700, fontSize: 14 }}>+{xp} XP</span>
      </div>
    </div>
  )
}
