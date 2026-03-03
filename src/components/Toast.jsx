import { useApp } from '../context/AppContext'

const icons = { success: '✓', error: '✕', info: 'ℹ' }
const colors = {
  success: { bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.3)', text: '#4ade80' },
  error:   { bg: 'rgba(255,68,68,0.1)',  border: 'rgba(255,68,68,0.3)',  text: '#ff4444' },
  info:    { bg: 'rgba(232,255,71,0.1)', border: 'rgba(232,255,71,0.3)', text: '#e8ff47' },
}

export default function Toast() {
  const { state } = useApp()
  const t = state.toast
  if (!t) return null
  const c = colors[t.type] || colors.info

  return (
    <div style={{
      position: 'fixed', bottom: 28, right: 28, zIndex: 400,
      background: c.bg,
      border: `1px solid ${c.border}`,
      color: c.text,
      borderRadius: 12,
      padding: '14px 20px',
      display: 'flex', alignItems: 'center', gap: 10,
      fontSize: 14, fontWeight: 500,
      backdropFilter: 'blur(12px)',
      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      animation: 'slideUp 0.25s ease',
      maxWidth: 320,
    }}>
      <span style={{ fontSize: 16, fontWeight: 700, color: c.text }}>
        {icons[t.type]}
      </span>
      {t.msg}
      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
