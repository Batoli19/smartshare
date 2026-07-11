import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export default function Breadcrumb({ trail }) {
  return (
    <nav
      aria-label="Breadcrumb"
      style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 13, fontWeight: 550 }}
    >
      {trail.map((t, i) => {
        const last = i === trail.length - 1
        return (
          <Fragment key={i}>
            {i > 0 && <ChevronRight size={13} strokeWidth={2} style={{ color: 'var(--ink-300)' }} />}
            {last || !t.to ? (
              <span style={{ color: last ? 'var(--ink-900)' : 'var(--ink-400)' }}>{t.label}</span>
            ) : (
              <Link
                to={t.to}
                onClick={t.onClick}
                style={{ color: 'var(--ink-400)', transition: 'color 0.15s ease' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-600)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--ink-400)')}
              >
                {t.label}
              </Link>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}
