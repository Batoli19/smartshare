import { Inbox } from 'lucide-react'

export default function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 24px', textAlign: 'center' }}>
      <div
        style={{
          background: '#f1f5f9', borderRadius: 16, width: 64, height: 64,
          display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
        }}
      >
        <Icon size={28} color="#94a3b8" />
      </div>
      <div style={{ fontWeight: 600, color: '#374151', marginBottom: 6 }}>{title}</div>
      {description && (
        <div style={{ fontSize: 14, color: '#9ca3af', maxWidth: 280, lineHeight: 1.6 }}>{description}</div>
      )}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  )
}
