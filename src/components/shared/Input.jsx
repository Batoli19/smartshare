export default function Input({
  label,
  icon: Icon,
  error,
  hint,
  as = 'input',
  className = '',
  style,
  ...props
}) {
  const Tag = as
  const inputCls = ['input', Icon && 'has-icon', error && 'has-error', className].filter(Boolean).join(' ')
  return (
    <label className="field" style={style}>
      {label && <span className="field-label">{label}</span>}
      <span className="input-wrap">
        {Icon && (
          <span className="input-icon">
            <Icon size={16} strokeWidth={1.8} />
          </span>
        )}
        <Tag className={inputCls} {...props} />
      </span>
      {error && <span className="field-error">{error}</span>}
      {!error && hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}
