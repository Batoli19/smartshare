export default function Toggle({ on, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={on ? 'toggle on' : 'toggle'}
      onClick={() => onChange?.(!on)}
    />
  )
}
