const presets = {
  blue: { iconBg: 'rgba(26,58,107,0.1)', iconColor: '#1A3A6B' },
  teal: { iconBg: 'rgba(15,110,86,0.1)', iconColor: '#0F6E56' },
  amber: { iconBg: 'rgba(244,162,97,0.15)', iconColor: '#b45309' },
  red: { iconBg: 'rgba(230,57,70,0.1)', iconColor: '#E63946' },
}

export default function KPICard({ icon: Icon, label, value, sub, color = 'blue' }) {
  const preset = presets[color] || presets.blue
  return (
    <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e2e8f0', padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            background: preset.iconBg, borderRadius: 10, width: 40, height: 40,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon size={20} color={preset.iconColor} />
        </div>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>{label}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 700, color: '#0f172a', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>{sub}</div>}
    </div>
  )
}
