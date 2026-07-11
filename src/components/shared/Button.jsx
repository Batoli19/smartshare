import Spinner from './Spinner'

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  fullWidth = false,
  className = '',
  ...props
}) {
  const cls = [
    'btn',
    variants[variant] || variants.primary,
    size === 'sm' && 'btn-sm',
    size === 'lg' && 'btn-lg',
    fullWidth && 'btn-full',
    !children && 'btn-icon-only',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={cls} disabled={loading || props.disabled} {...props}>
      {loading ? <Spinner size={15} light={variant === 'primary'} /> : Icon && <Icon size={15} strokeWidth={1.9} />}
      {children}
    </button>
  )
}
