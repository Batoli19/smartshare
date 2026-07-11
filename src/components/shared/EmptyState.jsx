export default function EmptyState({ icon: Icon, title, description, action, compact }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 6,
        padding: compact ? '30px 20px' : '58px 24px',
      }}
    >
      {Icon && (
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8,
            background: 'rgba(255,255,255,0.7)',
            boxShadow: '0 0 0 1px rgba(14,21,38,0.06), 0 10px 24px -12px rgba(14,21,38,0.2)',
            color: 'var(--ink-400)',
          }}
        >
          <Icon size={22} strokeWidth={1.6} />
        </div>
      )}
      <div style={{ fontWeight: 650, fontSize: 15.5, color: 'var(--ink-900)' }}>{title}</div>
      {description && (
        <p style={{ color: 'var(--ink-500)', fontSize: 13.5, lineHeight: 1.65, maxWidth: 380 }}>{description}</p>
      )}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  )
}
