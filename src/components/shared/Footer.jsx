import { ShieldCheck } from 'lucide-react'

const badges = ['SSL Secured', 'AES-256 at rest', 'Full audit trail', 'Role-based access']

export default function Footer() {
  return (
    <footer
      style={{
        background:
          'radial-gradient(circle at top left, rgba(20,77,116,0.55), transparent 34%), linear-gradient(180deg, #0b1016 0%, #05080c 100%)',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 -24px 60px rgba(2,6,23,0.45)',
        marginTop: 64,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          height: 18,
          background: 'linear-gradient(90deg, #E63946, #F4A261, #2A9D8F, #1A3A6B)',
          opacity: 0.35,
        }}
      />
      <div className="page-container" style={{ padding: '48px 24px 32px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 40, justifyContent: 'space-between' }}>
          <div style={{ maxWidth: 380 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: '#1A3A6B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={18} color="white" />
              </div>
              <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 24, color: 'white' }}>
                SmartShare
              </span>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.68)', fontSize: 14, lineHeight: 1.8, margin: 0 }}>
              Secure virtual data room, built in-house. Share sensitive documents with granular
              permissions, watermarked viewing and a complete audit trail.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 64, flexWrap: 'wrap' }}>
            <div>
              <div style={{ color: 'white', fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>
                Product
              </div>
              {['Data Rooms', 'Secure Viewer', 'Audit Trail', 'Analytics'].map((l) => (
                <div key={l} style={{ color: 'rgba(255,255,255,0.68)', fontSize: 14, lineHeight: 1.9 }}>{l}</div>
              ))}
            </div>
            <div>
              <div style={{ color: 'white', fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>
                Project
              </div>
              {['Documentation', 'Handoff Guide', 'Timeline', 'GitHub'].map((l) => (
                <div key={l} style={{ color: 'rgba(255,255,255,0.68)', fontSize: 14, lineHeight: 1.9 }}>{l}</div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 36 }}>
          {badges.map((b) => (
            <span
              key={b}
              style={{
                background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.75)',
                borderRadius: 999, padding: '6px 14px', fontSize: 12, fontWeight: 500,
              }}
            >
              {b}
            </span>
          ))}
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 32, paddingTop: 20, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 13 }}>
            © {new Date().getFullYear()} SmartShare — internal prototype
          </span>
          <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 13 }}>
            Built to replace outsourced VDR licensing
          </span>
        </div>
      </div>
    </footer>
  )
}
