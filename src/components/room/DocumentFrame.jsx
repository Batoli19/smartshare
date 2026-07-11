import { useMemo } from 'react'
import { EyeOff } from 'lucide-react'
import { EmptyState } from '../shared'

// Renders a document (pdf / image / text) inside a white sheet with an
// optional tiled identity watermark. Shared by the in-app secure viewer
// and the external share-link page.
export default function DocumentFrame({ item, url, textContent, watermark, watermarkText }) {
  const overlay = useMemo(() => {
    if (!watermark) return null
    return (
      <div
        aria-hidden
        style={{
          position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none',
          display: 'flex', flexWrap: 'wrap', gap: 110, alignContent: 'flex-start',
          padding: 46, overflow: 'hidden',
        }}
      >
        {Array.from({ length: 30 }).map((_, i) => (
          <span
            key={i}
            style={{
              transform: 'rotate(-27deg)',
              color: 'rgba(31, 63, 174, 0.11)',
              fontSize: 14.5, fontWeight: 700, whiteSpace: 'nowrap', userSelect: 'none',
              letterSpacing: '0.02em',
            }}
          >
            {watermarkText}
          </span>
        ))}
      </div>
    )
  }, [watermark, watermarkText])

  const isPdf = item.mime === 'application/pdf'
  const isImage = item.mime?.startsWith('image/')
  const isText = item.mime?.startsWith('text/')

  return (
    <div
      style={{
        position: 'relative', width: '100%', maxWidth: 980,
        background: 'white', borderRadius: 18, overflow: 'hidden', minHeight: '72vh',
        boxShadow: '0 0 0 1px rgba(14,21,38,0.06), 0 40px 80px -30px rgba(14,21,38,0.4)',
      }}
    >
      {overlay}
      {isPdf && (
        <iframe
          title={item.name}
          src={`${url}#toolbar=0&navpanes=0`}
          style={{ width: '100%', height: '82vh', border: 'none', display: 'block' }}
        />
      )}
      {isImage && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
          <img src={url} alt={item.name} style={{ maxWidth: '100%', borderRadius: 8 }} draggable={false} />
        </div>
      )}
      {isText && (
        <pre
          style={{
            padding: 36, fontSize: 14, lineHeight: 1.75, color: '#1c2540',
            whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
        >
          {textContent ?? 'Loading…'}
        </pre>
      )}
      {!isPdf && !isImage && !isText && (
        <EmptyState
          icon={EyeOff}
          title="No in-browser preview"
          description={`“${item.mime}” can’t be previewed here. Download it if you have the right, or ask an admin.`}
        />
      )}
    </div>
  )
}
