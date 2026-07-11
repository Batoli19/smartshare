import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ShieldCheck, Mail, Download, LinkIcon, AlertTriangle } from 'lucide-react'
import { dataService } from '../services/dataService'
import { Button, Input, Panel, CenteredSpinner, EmptyState, Badge } from '../components/shared'
import DocumentFrame from '../components/room/DocumentFrame'
import { validateEmail, formatDateTime, formatBytes } from '../utils/format'

// Public share-link viewer. No account needed: the visitor identifies
// themselves with an email (logged + watermarked), then reads in-browser.
export default function SharePage() {
  const { token } = useParams()
  const [state, setState] = useState('loading') // loading | gate | open | error
  const [error, setError] = useState('')
  const [payload, setPayload] = useState(null) // { share, item, room }
  const [email, setEmail] = useState('')
  const [emailErr, setEmailErr] = useState('')
  const [url, setUrl] = useState(null)
  const [textContent, setTextContent] = useState(null)

  useEffect(() => {
    let cancelled = false
    dataService
      .getShareByToken(token)
      .then((p) => { if (!cancelled) { setPayload(p); setState('gate') } })
      .catch((e) => { if (!cancelled) { setError(e.message); setState('error') } })
    return () => { cancelled = true }
  }, [token])

  const enter = async (e) => {
    e.preventDefault()
    if (!validateEmail(email)) return setEmailErr('Enter your email to continue')
    setEmailErr('')
    const rawUrl = await dataService.getSharedFileUrl(payload.item)
    const blob = await (await fetch(rawUrl)).blob()
    setUrl(URL.createObjectURL(new Blob([blob], { type: payload.item.mime || 'application/octet-stream' })))
    if (payload.item.mime?.startsWith('text/')) setTextContent(await blob.text())
    await dataService.trackShareView({
      shareId: payload.share.id,
      roomId: payload.share.roomId,
      itemName: payload.item.name,
      visitorEmail: email.trim(),
    })
    setState('open')
  }

  const download = async () => {
    const a = document.createElement('a')
    a.href = url
    a.download = payload.item.name
    a.click()
    await dataService.trackDownload(payload.item.id)
  }

  const shell = (children) => (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }} onContextMenu={(e) => e.preventDefault()}>
      <div className="aurora" aria-hidden><span className="blob" /></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '22px 28px' }}>
        <span
          style={{
            width: 30, height: 30, borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'linear-gradient(135deg, var(--accent-500), var(--accent-700))',
          }}
        >
          <ShieldCheck size={16} color="white" strokeWidth={2} />
        </span>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 17 }}>SmartShare</span>
        <Badge color="glass" style={{ marginLeft: 6 }}>Secure external share</Badge>
      </div>
      {children}
    </div>
  )

  if (state === 'loading') return shell(<CenteredSpinner minHeight="70vh" />)

  if (state === 'error')
    return shell(
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, padding: 24 }}>
        <Panel style={{ maxWidth: 440, width: '100%' }}>
          <EmptyState
            icon={AlertTriangle}
            title="This link is not available"
            description={`${error}. Ask the person who sent it to issue a new one.`}
          />
        </Panel>
      </div>
    )

  if (state === 'gate')
    return shell(
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, padding: 24 }}>
        <Panel className="anim-scale" style={{ maxWidth: 460, width: '100%', padding: 'clamp(26px, 4vw, 40px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <span style={{ width: 42, height: 42, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-100)', color: 'var(--accent-700)', flexShrink: 0 }}>
              <LinkIcon size={18} strokeWidth={1.8} />
            </span>
            <div>
              <div style={{ fontWeight: 650, fontSize: 15.5 }}>{payload.item.name}</div>
              <div style={{ fontSize: 12, color: 'var(--ink-400)', marginTop: 2 }}>
                {formatBytes(payload.item.size)} · shared by {payload.share.createdByName}
              </div>
            </div>
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--ink-500)', lineHeight: 1.65, marginBottom: 20 }}>
            You've been given secure access to this document. Enter your email to open it —
            your visit is recorded and the pages are watermarked with your identity.
          </p>
          <form onSubmit={enter} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input
              label="Your email" icon={Mail} type="email" value={email}
              onChange={(e) => setEmail(e.target.value)} error={emailErr}
              placeholder="you@company.com" autoFocus
            />
            <Button type="submit" fullWidth size="lg">Open document</Button>
          </form>
          <div style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--ink-400)', marginTop: 16 }}>
            {payload.share.expiresAt ? `Link expires ${formatDateTime(payload.share.expiresAt)}` : 'No expiry set'} ·{' '}
            {payload.share.allowDownload ? 'download allowed' : 'view-only'}
          </div>
        </Panel>
      </div>
    )

  // open
  const watermarkText = `${email} · via secure link · ${formatDateTime(new Date())}`
  return shell(
    <>
      <div
        className="glass-strong"
        style={{
          position: 'sticky', top: 14, zIndex: 100,
          margin: '0 auto', width: 'calc(100% - 28px)', maxWidth: 1040,
          display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
          padding: '10px 16px', borderRadius: 20,
        }}
      >
        <div style={{ flex: 1, minWidth: 180 }}>
          <div style={{ fontWeight: 650, fontSize: 14 }}>{payload.item.name}</div>
          <div style={{ color: 'var(--ink-400)', fontSize: 11.5 }}>Viewing as {email}</div>
        </div>
        <Badge color="green"><ShieldCheck size={12} strokeWidth={2} /> Watermarked</Badge>
        {payload.share.allowDownload ? (
          <Button size="sm" icon={Download} onClick={download}>Download</Button>
        ) : (
          <Badge color="amber">View-only</Badge>
        )}
      </div>
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '26px 16px 40px' }}>
        <DocumentFrame
          item={payload.item}
          url={url}
          textContent={textContent}
          watermark={payload.room?.watermark ?? true}
          watermarkText={watermarkText}
        />
      </div>
    </>
  )
}
