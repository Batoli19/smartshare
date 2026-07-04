const colors = {
  green: { background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' },
  amber: { background: '#fefce8', color: '#854d0e', border: '1px solid #fef08a' },
  blue: { background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' },
  red: { background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' },
  gray: { background: '#f9fafb', color: '#374151', border: '1px solid #e5e7eb' },
}

const statusColor = {
  admin: 'blue', contributor: 'green', viewer: 'gray',
  active: 'green', pending: 'amber', revoked: 'red',
}

export default function Badge({ children, color, status, style }) {
  const c = colors[color || statusColor[status] || 'gray']
  return (
    <span
      style={{
        ...c,
        borderRadius: 20,
        padding: '2px 10px',
        fontSize: 12,
        fontWeight: 500,
        display: 'inline-block',
        textTransform: 'capitalize',
        ...style,
      }}
    >
      {children}
    </span>
  )
}
