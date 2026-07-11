export default function Spinner({ size = 18, light = false }) {
  return (
    <span
      aria-label="Loading"
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'inline-block',
        borderRadius: '50%',
        border: `2px solid ${light ? 'rgba(255,255,255,0.35)' : 'rgba(14,21,38,0.15)'}`,
        borderTopColor: light ? 'white' : 'var(--accent-600)',
        animation: 'spin 0.7s linear infinite',
      }}
    />
  )
}

export function CenteredSpinner({ minHeight = '50vh' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight }}>
      <Spinner size={26} />
    </div>
  )
}
