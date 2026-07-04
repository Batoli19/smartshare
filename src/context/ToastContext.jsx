import { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(null)

const palette = {
  success: { background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' },
  error: { background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' },
  info: { background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const toast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              ...palette[t.type] || palette.info,
              borderRadius: 12,
              padding: '10px 16px',
              fontSize: 13,
              fontWeight: 500,
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              animation: 'fadeIn 0.2s ease',
              maxWidth: 360,
            }}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
