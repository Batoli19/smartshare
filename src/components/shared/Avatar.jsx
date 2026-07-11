import { initials } from '../../utils/format'

// Deterministic soft gradient per name so people are recognisable at a glance.
const palettes = [
  ['#5b7ff0', '#3d54c9'],
  ['#8b6ce0', '#5f43ba'],
  ['#2fa98c', '#177a62'],
  ['#e0846b', '#c05a41'],
  ['#5a9fd6', '#3272a8'],
  ['#c96b9e', '#a04077'],
]

const hash = (s = '') => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) & 0xffff, 7)

export default function Avatar({ name, size = 34, style }) {
  const [from, to] = palettes[hash(name) % palettes.length]
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 650,
        fontSize: size * 0.36,
        letterSpacing: '0.02em',
        background: `linear-gradient(135deg, ${from}, ${to})`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 3px 8px -3px rgba(14,21,38,0.4)',
        ...style,
      }}
    >
      {initials(name)}
    </div>
  )
}
