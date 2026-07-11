import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Right-hand slide-over used for comments, sharing and detail panes.
export default function Drawer({ open, onClose, title, subtitle, children, footer, width = 420 }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(30, 38, 60, 0.28)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        animation: 'fadeInSoft 0.2s ease both',
        display: 'flex',
        justifyContent: 'flex-end',
        padding: 14,
      }}
    >
      <div
        className="glass-strong"
        style={{
          width: '100%',
          maxWidth: width,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--r-lg)',
          animation: 'slideRightIn 0.32s cubic-bezier(0.22,1,0.36,1) both',
          boxShadow: '0 0 0 1px var(--glass-edge), var(--shadow-pop)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '22px 24px 14px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ fontSize: 17, fontWeight: 650 }}>{title}</h3>
            {subtitle && (
              <p
                style={{
                  color: 'var(--ink-500)',
                  fontSize: 12.5,
                  marginTop: 4,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button onClick={onClose} aria-label="Close" className="btn btn-ghost btn-icon-only" style={{ marginRight: -6 }}>
            <X size={17} strokeWidth={1.9} />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 24px 20px' }}>{children}</div>
        {footer && <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(14,21,38,0.06)' }}>{footer}</div>}
      </div>
    </div>,
    document.body
  )
}
