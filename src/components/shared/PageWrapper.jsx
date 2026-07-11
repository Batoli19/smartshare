import { useState } from 'react'
import Navbar from './Navbar'
import CommandPalette from './CommandPalette'

// Standard chrome for every authenticated page: aurora backdrop, floating
// glass nav, global search palette and a consistent content column.
export default function PageWrapper({ children, wide = false }) {
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div className="aurora" aria-hidden>
        <span className="blob" />
      </div>
      <Navbar onSearch={() => setSearchOpen(true)} />
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} onOpen={() => setSearchOpen(true)} />
      <main
        className="page-container anim-fade"
        style={{ paddingTop: 104, paddingBottom: 56, flex: 1, maxWidth: wide ? 1400 : undefined }}
      >
        {children}
      </main>
      <footer
        style={{
          textAlign: 'center',
          padding: '18px 24px 26px',
          fontSize: 12,
          color: 'var(--ink-400)',
        }}
      >
        SmartShare — secure virtual data room · encrypted at rest · every action audited
      </footer>
    </div>
  )
}
