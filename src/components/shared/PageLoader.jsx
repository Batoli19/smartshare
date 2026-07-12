import { useEffect, useState } from 'react'

// Brief boot veil: aurora + wordmark shimmer, then lifts.
export default function PageLoader({ onDone }) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), 900)
    const t2 = setTimeout(() => onDone?.(), 1350)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [onDone])

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--page-bg)',
        opacity: leaving ? 0 : 1,
        transition: 'opacity 0.45s ease',
        pointerEvents: leaving ? 'none' : 'auto',
      }}
    >
      <div className="aurora" style={{ zIndex: -1 }}>
        <span className="blob" />
      </div>
      <div style={{ textAlign: 'center', animation: 'scaleUp 0.6s cubic-bezier(0.22,1,0.36,1) both' }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 34,
            fontWeight: 560,
            letterSpacing: '-0.01em',
            color: 'var(--ink-900)',
          }}
        >
          SmartShare
        </div>
        <div
          style={{
            marginTop: 10,
            height: 2,
            width: 120,
            marginLeft: 'auto',
            marginRight: 'auto',
            borderRadius: 99,
            background:
              'linear-gradient(90deg, transparent, var(--accent-500), transparent)',
            backgroundSize: '400px 100%',
            animation: 'shimmer 1.1s linear infinite',
          }}
        />
      </div>
    </div>
  )
}
