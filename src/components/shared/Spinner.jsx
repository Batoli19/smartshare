const sizes = { sm: 16, md: 32, lg: 48 }

export default function Spinner({ size = 'md', style }) {
  const s = sizes[size] || size
  return (
    <div
      style={{
        width: s, height: s,
        border: '3px solid #e2e8f0',
        borderTopColor: '#1A3A6B',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
        ...style,
      }}
    />
  )
}

export function CenteredSpinner() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
      <Spinner size="lg" />
    </div>
  )
}
