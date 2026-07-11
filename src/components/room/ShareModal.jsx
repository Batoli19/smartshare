import { useState } from 'react'
import { Copy, Link2, Check } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dataService } from '../../services/dataService'
import { Button, Modal, Toggle } from '../shared'

const expiries = [
  { label: '24 hours', days: 1 },
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: 'No expiry', days: null },
]

export default function ShareModal({ item, room, onClose }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [days, setDays] = useState(7)
  const [allowDownload, setAllowDownload] = useState(false)
  const [share, setShare] = useState(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const close = () => {
    setShare(null)
    setDays(7)
    setAllowDownload(false)
    setCopied(false)
    onClose()
  }

  const create = async () => {
    setBusy(true)
    try {
      const s = await dataService.createShare({
        itemId: item.id, roomId: room.id,
        userId: user.id, userName: user.name,
        expiresInDays: days, allowDownload,
      })
      await dataService.logAudit({
        userId: user.id, userName: user.name, action: 'share.create', roomId: room.id,
        detail: `Created share link for "${item.name}"`,
      })
      setShare(s)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const link = share ? `${window.location.origin}/share/${share.token}` : ''

  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <Modal
      open={!!item}
      onClose={close}
      title="Share outside the room"
      subtitle={item ? `“${item.name}” — a secure, revocable, watermarked link.` : ''}
      footer={
        share ? (
          <Button variant="secondary" onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button icon={Link2} loading={busy} onClick={create}>Create secure link</Button>
          </>
        )
      }
    >
      {!share ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="field">
            <span className="field-label">Link expires after</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {expiries.map((e) => (
                <button
                  key={e.label}
                  type="button"
                  className={days === e.days ? 'tab active' : 'tab'}
                  style={{ background: days === e.days ? 'rgba(255,255,255,0.92)' : 'rgba(14,21,38,0.05)' }}
                  onClick={() => setDays(e.days)}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
            <div>
              <div style={{ fontWeight: 620, fontSize: 13.5 }}>Allow download</div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-500)', marginTop: 2 }}>
                Off = watermarked in-browser viewing only.
              </div>
            </div>
            <Toggle on={allowDownload} onChange={setAllowDownload} label="Allow download" />
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-500)', lineHeight: 1.6, background: 'rgba(14,21,38,0.04)', borderRadius: 12, padding: '11px 14px' }}>
            Visitors identify themselves with an email before the document opens. Every view is
            logged, and you can revoke the link at any time from Security.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <span className="field-label">Secure link — ready to send</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} style={{ fontSize: 12.5 }} />
              <Button variant={copied ? 'secondary' : 'primary'} icon={copied ? Check : Copy} onClick={copy}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-500)', lineHeight: 1.6 }}>
            {share.expiresAt
              ? `Expires ${new Date(share.expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.`
              : 'No expiry set.'}{' '}
            {share.allowDownload ? 'Download allowed.' : 'View-only, watermarked.'} Manage or revoke it under Security.
          </div>
        </div>
      )}
    </Modal>
  )
}
