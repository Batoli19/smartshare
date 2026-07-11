import { useEffect, useRef, useState } from 'react'

// Minimal anchored dropdown. items: [{ label, icon, danger, onClick }]
export default function Menu({ trigger, items, align = 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <span onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }} style={{ display: 'inline-flex' }}>
        {trigger}
      </span>
      {open && (
        <div
          className="glass-strong"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            [align]: 0,
            zIndex: 500,
            minWidth: 200,
            padding: 6,
            borderRadius: 'var(--r-md)',
            animation: 'dropIn 0.18s ease both',
            boxShadow: '0 0 0 1px var(--glass-edge), var(--shadow-lift)',
          }}
        >
          {items
            .filter(Boolean)
            .map((item, i) =>
              item.divider ? (
                <hr key={i} className="divider" style={{ margin: '5px 8px' }} />
              ) : (
                <button
                  key={i}
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpen(false)
                    item.onClick?.()
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    border: 'none',
                    cursor: 'pointer',
                    background: 'transparent',
                    borderRadius: 10,
                    padding: '9px 12px',
                    fontSize: 13,
                    fontWeight: 550,
                    textAlign: 'left',
                    color: item.danger ? 'var(--bad-600)' : 'var(--ink-700)',
                    transition: 'background 0.14s ease',
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = item.danger ? 'var(--bad-100)' : 'rgba(14,21,38,0.05)')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  {item.icon && <item.icon size={15} strokeWidth={1.8} />}
                  {item.label}
                </button>
              )
            )}
        </div>
      )}
    </div>
  )
}
