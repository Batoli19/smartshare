import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, ShieldCheck, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import { Button, Badge, CenteredSpinner, EmptyState, Card } from '../components/shared'
import { formatBytes, formatDateTime } from '../utils/format'

// Secure document viewer: renders the file inside the app with a tiled
// identity watermark. Right-click is disabled; download only appears when
// the member has download rights.
export default function ViewerPage() {
  const { roomId, itemId } = useParams()
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [item, setItem] = useState(null)
  const [url, setUrl] = useState(null)
  const [membership, setMembership] = useState(null)
  const [denied, setDenied] = useState(false)
  const [textContent, setTextContent] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const m = await dataService.getMembership(roomId, user.id)
        const allowed = isAdmin || (m && m.canView)
        if (!allowed) return setDenied(true)
        const it = await dataService.getItem(itemId)
        const rawUrl = await dataService.getFileUrl(itemId)
        // Serve the document from a blob: URL — Chrome refuses large data:
        // URLs in frames, and blob keeps the address bar clean.
        const blob = await (await fetch(rawUrl)).blob()
        const fileUrl = URL.createObjectURL(new Blob([blob], { type: it.mime || 'application/octet-stream' }))
        if (cancelled) return
        setMembership(m || { canView: true, canDownload: true, canUpload: true })
        setItem(it)
        setUrl(fileUrl)
        if (it.mime?.startsWith('text/')) {
          const txt = await blob.text()
          if (!cancelled) setTextContent(txt)
        }
        dataService.trackView(itemId)
        dataService.logAudit({
          userId: user.id, userName: user.name, action: 'file.view', roomId,
          detail: `Viewed "${it.name}"`,
        })
      } catch (e) {
        if (!cancelled) setDenied(true)
      }
    }
    load()
    return () => { cancelled = true }
  }, [roomId, itemId, user.id, isAdmin])

  const watermarkText = `${user.name} · ${user.email} · ${formatDateTime(new Date())}`

  const watermark = useMemo(
    () => (
      <div
        aria-hidden
        style={{
          position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none',
          display: 'flex', flexWrap: 'wrap', gap: 90, alignContent: 'flex-start',
          padding: 40, overflow: 'hidden',
        }}
      >
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            style={{
              transform: 'rotate(-27deg)',
              color: 'rgba(26,58,107,0.13)',
              fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap',
              userSelect: 'none',
            }}
          >
            {watermarkText}
          </span>
        ))}
      </div>
    ),
    [watermarkText]
  )

  const download = async () => {
    const a = document.createElement('a')
    a.href = url
    a.download = item.name
    a.click()
    await dataService.trackDownload(item.id)
    await dataService.logAudit({ userId: user.id, userName: user.name, action: 'file.download', roomId, detail: `Downloaded "${item.name}"` })
    toast('Download recorded in the audit trail', 'info')
  }

  if (denied)
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Card style={{ maxWidth: 480, width: '100%' }}>
          <EmptyState
            icon={EyeOff}
            title="Access denied"
            description="You do not have view rights for this document."
            action={<Button variant="secondary" onClick={() => navigate(-1)}>Go back</Button>}
          />
        </Card>
      </div>
    )

  if (!item || !url) return <div style={{ minHeight: '100vh', background: '#f8fafc' }}><CenteredSpinner /></div>

  const isPdf = item.mime === 'application/pdf'
  const isImage = item.mime?.startsWith('image/')
  const isText = item.mime?.startsWith('text/')

  return (
    <div
      style={{ minHeight: '100vh', background: '#0b1016', display: 'flex', flexDirection: 'column' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Viewer toolbar */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px',
          background: 'rgba(255,255,255,0.04)', borderBottom: '1px solid rgba(255,255,255,0.08)',
          flexWrap: 'wrap',
        }}
      >
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate(`/rooms/${roomId}`)} style={{ color: 'white', borderColor: 'rgba(255,255,255,0.25)' }}>
          Back
        </Button>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ color: 'white', fontWeight: 700, fontSize: 15 }}>{item.name}</div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
            {formatBytes(item.size)} · uploaded by {item.uploaderName || '—'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#2A9D8F', fontSize: 12, fontWeight: 600 }}>
            <ShieldCheck size={14} /> Secure view — watermarked for {user.name}
          </span>
          {(isAdmin || membership.canDownload) ? (
            <Button size="sm" icon={Download} onClick={download}>Download</Button>
          ) : (
            <Badge color="amber">view-only</Badge>
          )}
        </div>
      </div>

      {/* Document area with watermark overlay */}
      <div style={{ flex: 1, position: 'relative', display: 'flex', justifyContent: 'center', padding: 24 }}>
        <div style={{ position: 'relative', width: '100%', maxWidth: 960, background: 'white', borderRadius: 12, overflow: 'hidden', minHeight: '80vh' }}>
          {watermark}
          {isPdf && (
            <iframe
              title={item.name}
              src={`${url}#toolbar=0&navpanes=0`}
              style={{ width: '100%', height: '85vh', border: 'none', display: 'block' }}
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
                padding: 32, fontSize: 14, lineHeight: 1.7, color: '#111827',
                whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'ui-monospace, monospace',
              }}
            >
              {textContent ?? 'Loading…'}
            </pre>
          )}
          {!isPdf && !isImage && !isText && (
            <EmptyState
              title="Preview not available"
              description={`No in-browser preview for "${item.mime}". ${membership.canDownload || isAdmin ? 'Use Download to open it locally.' : 'Ask an admin for download rights.'}`}
            />
          )}
        </div>
      </div>
    </div>
  )
}
