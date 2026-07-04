export default function Input({ label, error, icon: Icon, style, inputStyle, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, ...style }}>
      {label && (
        <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>{label}</label>
      )}
      <div style={{ position: 'relative' }}>
        {Icon && (
          <Icon
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
          />
        )}
        <input
          style={{
            width: '100%',
            border: `1px solid ${error ? '#f87171' : '#d1d5db'}`,
            borderRadius: 8,
            padding: '10px 12px',
            paddingLeft: Icon ? 34 : 12,
            fontSize: 14,
            background: '#fbfdff',
            outline: 'none',
            transition: 'all 0.2s ease',
            ...inputStyle,
          }}
          onFocus={(e) => {
            e.target.style.borderColor = '#1A3A6B'
            e.target.style.boxShadow = '0 0 0 2px #D6E4F7'
          }}
          onBlur={(e) => {
            e.target.style.borderColor = error ? '#f87171' : '#d1d5db'
            e.target.style.boxShadow = 'none'
          }}
          {...props}
        />
      </div>
      {error && <span style={{ fontSize: 12, color: '#dc2626' }}>{error}</span>}
    </div>
  )
}
