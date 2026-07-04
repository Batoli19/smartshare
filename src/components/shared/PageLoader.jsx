import { useEffect, useState } from 'react'

const DOTS = ['#E63946', '#F4A261', '#2A9D8F', '#1A3A6B']

export default function PageLoader({ minDuration = 1400, onDone }) {
  const [progress, setProgress] = useState(0)
  const [label, setLabel] = useState('Loading...')
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setProgress(30), 100)
    const t2 = setTimeout(() => {
      setProgress(60)
      setLabel('Almost ready...')
    }, 700)
    const t3 = setTimeout(() => {
      setProgress(100)
      setLabel('Done.')
      setFading(true)
      setTimeout(() => onDone?.(), 400)
    }, minDuration)
    return () => [t1, t2, t3].forEach(clearTimeout)
  }, [minDuration, onDone])

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'white', zIndex: 5000,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        opacity: fading ? 0 : 1, transition: 'opacity 0.4s ease', pointerEvents: fading ? 'none' : 'auto',
      }}
    >
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {DOTS.map((c, i) => (
          <div
            key={c}
            style={{
              width: 14, height: 14, borderRadius: '50%', background: c,
              animation: `dotReveal 0.5s cubic-bezier(0.16,1,0.3,1) ${i * 120}ms both`,
            }}
          />
        ))}
      </div>
      <div
        style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 28,
          letterSpacing: '-0.03em', color: '#0b1f3a',
          animation: 'fadeIn 0.4s ease 500ms both',
        }}
      >
        Smart<span style={{ color: '#1A3A6B', animation: 'fadeIn 0.4s ease 700ms both', display: 'inline-block' }}>Share</span>
      </div>
      <div style={{ width: 120, height: 2, background: '#e2e8f0', borderRadius: 2, marginTop: 24, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%', width: `${progress}%`,
            background: 'linear-gradient(90deg, #E63946, #F4A261, #2A9D8F, #1A3A6B)',
            transition: 'width 0.4s ease',
          }}
        />
      </div>
      <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 12 }}>{label}</div>
    </div>
  )
}
