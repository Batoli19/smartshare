import { Loader2 } from 'lucide-react'

const variants = {
  primary: { background: '#1A3A6B', color: 'white', border: 'none' },
  secondary: { background: '#D6E4F7', color: '#1A3A6B', border: 'none' },
  ghost: { background: 'transparent', color: '#1A3A6B', border: '1px solid #1A3A6B' },
  danger: { background: '#dc2626', color: 'white', border: 'none' },
  teal: { background: '#0F6E56', color: 'white', border: 'none' },
  dark: { background: '#050505', color: 'white', border: 'none' },
}

const sizes = {
  sm: { padding: '6px 12px', fontSize: 12 },
  md: { padding: '10px 20px', fontSize: 14 },
  lg: { padding: '14px 28px', fontSize: 16 },
}

export default function Button({
  children, variant = 'primary', size = 'md', loading = false,
  disabled = false, fullWidth = false, icon: Icon, style, ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      style={{
        ...variants[variant],
        ...sizes[size],
        borderRadius: 10,
        fontWeight: 600,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: fullWidth ? '100%' : undefined,
        transition: 'all 0.2s ease',
        letterSpacing: '0.01em',
        ...style,
      }}
      {...props}
    >
      {loading ? (
        <Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} />
      ) : (
        Icon && <Icon size={16} />
      )}
      {children}
    </button>
  )
}
