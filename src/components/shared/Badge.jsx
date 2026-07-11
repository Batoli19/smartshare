const colors = {
  blue: 'chip-blue',
  green: 'chip-green',
  amber: 'chip-amber',
  red: 'chip-red',
  violet: 'chip-violet',
  slate: 'chip-slate',
  glass: 'chip-glass',
}

export default function Badge({ children, color = 'slate', dot, className = '', style }) {
  return (
    <span className={['chip', colors[color] || colors.slate, className].filter(Boolean).join(' ')} style={style}>
      {dot && <span className="dot" style={{ background: 'currentColor' }} />}
      {children}
    </span>
  )
}
