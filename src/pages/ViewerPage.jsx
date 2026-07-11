import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, ShieldCheck, EyeOff, MessageSquareText, PenLine } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import { Button, Badge, CenteredSpinner, EmptyState, Panel } from '../components/shared'
import DocumentFrame from '../components/room/DocumentFrame'
import CommentsDrawer from '../components/room/CommentsDrawer'
import SignatureModal from '../components/room/SignatureModal'
import { formatBytes, formatDateTime } from '../utils/format'

// Secure in-app viewer: watermarked, right-click disabled, download gated
// by room policy + personal rights, every open recorded in the audit trail.
export default function ViewerPage() {
  const { roomId, itemId } = useParams()
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [room, setRoom] = useState(null)
  const [item, setItem] = useState(null)
  const [url, setUrl] = useState(null)
  const [membership, setMembership] = useState(null)
  const [denied, setDenied] = useState(false)
  const [textContent, setTextContent] = useState(null)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [signOpen, setSignOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [m, r] = await Promise.all([
          dataService.getMembership(roomId, user.id),
          dataService.getRoom(roomId),
        ])
        const allowed = isAdmin || (m && m.canView)
        if (!allowed) return setDenied(true)
        const it = await dataService.getItem(itemId)
        const rawUrl = await dataService.getFileUrl(itemId)
        // Serve from a blob: URL — Chrome refuses large data: URLs in frames.
        const blob = await (await fetch(rawUrl)).blob()
        const fileUrl = URL.createObjectURL(new Blob([blob], { type: it.mime || 'application/octet-stream' }))
        if (cancelled) return
        setRoom(r)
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
      } catch {
        if (!cancelled) setDenied(true)
      }
    }
    load()
    return () => { cancelled = true }
  }, [roomId, itemId, user.id, isAdmin])

  const canDownload = (isAdmin || membership?.canDownload) && (room?.allowDownload ?? true)
  const canSign = (isAdmin || membership?.canUpload) && item?.mime === 'application/pdf'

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
      <div style={{ minHeight: '100vh' }}>
        <div className="aurora" aria-hidden><span className="blob" /></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 24 }}>
          <Panel style={{ maxWidth: 460, width: '100%' }}>
            <EmptyState
              icon={EyeOff}
              title="Access denied"
              description="You do not have view rights for this document."
              action={<Button variant="secondary" onClick={() => navigate(-1)}>Go back</Button>}
            />
          </Panel>
        </div>
      </div>
    )

  if (!item || !url)
    return (
      <div style={{ minHeight: '100vh' }}>
        <div className="aurora" aria-hidden><span className="blob" /></div>
        <CenteredSpinner minHeight="100vh" />
      </div>
    )

  const watermarkText = `${user.name} · ${user.email} · ${formatDateTime(new Date())}`

  return (
    <div
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="aurora" aria-hidden><span className="blob" /></div>

      {/* floating toolbar */}
      <div
        className="glass-strong"
        style={{
          position: 'sticky', top: 14, zIndex: 100,
          margin: '14px auto 0', width: 'calc(100% - 28px)', maxWidth: 1100,
          display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
          padding: '10px 16px', borderRadius: 20,
        }}
      >
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate(`/rooms/${roomId}`)}>
          {room?.name || 'Room'}
        </Button>
        <div style={{ flex: 1, minWidth: 180 }}>
          <div style={{ fontWeight: 650, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {item.name}
          </div>
          <div style={{ color: 'var(--ink-400)', fontSize: 11.5 }}>
            {formatBytes(item.size)} · uploaded by {item.uploaderName || '—'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {room?.watermark && (
            <Badge color="green">
              <ShieldCheck size={12} strokeWidth={2} /> Watermarked for {user.name.split(' ')[0]}
            </Badge>
          )}
          <Button variant="secondary" size="sm" icon={MessageSquareText} onClick={() => setCommentsOpen(true)}>
            Comments
          </Button>
          {canSign && (
            <Button variant="secondary" size="sm" icon={PenLine} onClick={() => setSignOpen(true)}>
              Signature
            </Button>
          )}
          {canDownload ? (
            <Button size="sm" icon={Download} onClick={download}>Download</Button>
          ) : (
            <Badge color="amber">View-only</Badge>
          )}
        </div>
      </div>

      {/* document */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '26px 16px 40px' }}>
        <DocumentFrame
          item={item}
          url={url}
          textContent={textContent}
          watermark={room?.watermark}
          watermarkText={watermarkText}
        />
      </div>

      <CommentsDrawer item={commentsOpen ? item : null} room={{ id: roomId }} onClose={() => setCommentsOpen(false)} />
      <SignatureModal item={signOpen ? item : null} room={{ id: roomId }} onClose={() => setSignOpen(false)} />
    </div>
  )
}
