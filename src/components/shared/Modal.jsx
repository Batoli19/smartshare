import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, subtitle, children, footer, width = 480 }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'rgba(30, 38, 60, 0.32)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        animation: 'fadeInSoft 0.2s ease both',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="glass-strong anim-scale"
        style={{
          width: '100%',
          maxWidth: width,
          maxHeight: 'calc(100vh - 48px)',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--r-xl)',
          boxShadow: '0 0 0 1px var(--glass-edge), var(--shadow-pop)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '24px 26px 0' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ fontSize: 18.5, fontWeight: 650, letterSpacing: '-0.015em' }}>{title}</h3>
            {subtitle && <p style={{ color: 'var(--ink-500)', fontSize: 13.5, marginTop: 5, lineHeight: 1.55 }}>{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="btn btn-ghost btn-icon-only"
            style={{ marginRight: -6, marginTop: -4 }}
          >
            <X size={17} strokeWidth={1.9} />
          </button>
        </div>
        <div style={{ padding: '20px 26px 26px', overflowY: 'auto' }}>{children}</div>
        {footer && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              padding: '16px 26px',
              borderTop: '1px solid rgba(14,21,38,0.06)',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
