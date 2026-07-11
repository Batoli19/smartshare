import { FileText, Image, FileSpreadsheet, Presentation, File, Folder } from 'lucide-react'

// One quiet glyph per file family, tinted — no loud thumbnails.
const kinds = [
  { test: (m, n) => m === 'application/pdf', icon: FileText, tint: '#c05a41' },
  { test: (m) => m?.startsWith('image/'), icon: Image, tint: '#6d4fc4' },
  {
    test: (m, n) => /spreadsheet|excel/.test(m || '') || /\.(xlsx?|csv)$/i.test(n || ''),
    icon: FileSpreadsheet,
    tint: '#0d8a63',
  },
  {
    test: (m, n) => /presentation|powerpoint/.test(m || '') || /\.pptx?$/i.test(n || ''),
    icon: Presentation,
    tint: '#c2762c',
  },
  {
    test: (m, n) => /word|officedocument\.word/.test(m || '') || /\.docx?$/i.test(n || ''),
    icon: FileText,
    tint: '#2c53d4',
  },
  { test: (m) => m?.startsWith('text/'), icon: FileText, tint: '#5b6787' },
]

export function fileTint(mime, name) {
  return (kinds.find((k) => k.test(mime, name)) || { tint: '#5b6787' }).tint
}

export default function FileIcon({ mime, name, folder = false, size = 38 }) {
  if (folder) {
    return (
      <span
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.32,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(140deg, rgba(61,102,230,0.14), rgba(61,102,230,0.05))',
          color: 'var(--accent-600)',
        }}
      >
        <Folder size={size * 0.48} strokeWidth={1.7} />
      </span>
    )
  }
  const kind = kinds.find((k) => k.test(mime, name)) || { icon: File, tint: '#5b6787' }
  const Icon = kind.icon
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: `${kind.tint}18`,
        color: kind.tint,
      }}
    >
      <Icon size={size * 0.48} strokeWidth={1.7} />
    </span>
  )
}
