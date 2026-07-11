export default function Panel({ children, strong, soft, hover, className = '', style, ...props }) {
  const base = strong ? 'glass-strong' : soft ? 'glass-soft' : 'glass'
  return (
    <div
      className={[base, hover && 'glass-hover', className].filter(Boolean).join(' ')}
      style={{ padding: 24, ...style }}
      {...props}
    >
      {children}
    </div>
  )
}
