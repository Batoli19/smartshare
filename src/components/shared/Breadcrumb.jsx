import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Breadcrumb({ items }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 14, color: '#6b7280', flexWrap: 'wrap' }}>
      {items.map((item, i) => {
        const last = i === items.length - 1
        return (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {item.to && !last ? (
              <Link to={item.to} onClick={item.onClick} style={{ color: '#6b7280' }}>
                {item.label}
              </Link>
            ) : item.onClick && !last ? (
              <span onClick={item.onClick} style={{ cursor: 'pointer' }}>{item.label}</span>
            ) : (
              <span style={{ color: last ? '#111827' : undefined, fontWeight: last ? 500 : 400 }}>
                {item.label}
              </span>
            )}
            {!last && <ChevronRight size={14} color="#d1d5db" />}
          </span>
        )
      })}
    </div>
  )
}
