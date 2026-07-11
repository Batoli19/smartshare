import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, AlertCircle, Info } from 'lucide-react'

const ToastContext = createContext(null)

const kinds = {
  success: { icon: CheckCircle2, color: 'var(--good-600)' },
  error: { icon: AlertCircle, color: 'var(--bad-600)' },
  info: { icon: Info, color: 'var(--accent-600)' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const toast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        style={{
          position: 'fixed', top: 18, right: 18, zIndex: 3000,
          display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 'calc(100vw - 36px)',
        }}
      >
        {toasts.map((t) => {
          const kind = kinds[t.type] || kinds.info
          const Icon = kind.icon
          return (
            <div
              key={t.id}
              role="status"
              className="glass-strong"
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 10,
                borderRadius: 16, padding: '12px 16px', maxWidth: 380,
                fontSize: 13, fontWeight: 550, color: 'var(--ink-900)', lineHeight: 1.5,
                boxShadow: '0 0 0 1px var(--glass-edge), var(--shadow-lift)',
                animation: 'dropIn 0.25s cubic-bezier(0.22,1,0.36,1) both',
              }}
            >
              <Icon size={17} strokeWidth={2} style={{ color: kind.color, flexShrink: 0, marginTop: 1 }} />
              {t.message}
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
