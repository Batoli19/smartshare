import { useEffect, useState } from 'react'
import { Link2, Archive, ArchiveRestore, ShieldCheck, Ban } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dataService } from '../../services/dataService'
import { Panel, Button, Input, Toggle, Badge, EmptyState, CenteredSpinner } from '../shared'
import { formatDate, formatDateTime } from '../../utils/format'

export default function SettingsTab({ room, onChanged }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [form, setForm] = useState({ name: room.name, description: room.description || '' })
  const [saving, setSaving] = useState(false)
  const [shares, setShares] = useState(null)

  const loadShares = async () => setShares(await dataService.listShares(room.id))
  useEffect(() => { loadShares() }, [room.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const audit = (action, detail) =>
    dataService.logAudit({ userId: user.id, userName: user.name, action, roomId: room.id, detail })

  const patch = async (changes, message) => {
    await dataService.updateRoom(room.id, changes)
    if (message) await audit('room.update', message)
    onChanged?.()
  }

  const saveDetails = async () => {
    if (form.name.trim().length < 3) return toast('Room name is too short', 'error')
    setSaving(true)
    try {
      await patch({ name: form.name.trim(), description: form.description.trim() }, `Updated details of "${room.name}"`)
      toast('Room details saved', 'success')
    } finally {
      setSaving(false)
    }
  }

  const revoke = async (s) => {
    await dataService.revokeShare(s.id)
    await audit('share.revoke', `Revoked share link for "${s.itemName}"`)
    toast('Link revoked — it stops working immediately', 'info')
    loadShares()
  }

  const securityRow = (title, text, control) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 0', borderTop: '1px solid rgba(14,21,38,0.06)' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 630, fontSize: 14 }}>{title}</div>
        <div style={{ fontSize: 12.5, color: 'var(--ink-500)', marginTop: 3, lineHeight: 1.55 }}>{text}</div>
      </div>
      {control}
    </div>
  )

  const shareStateBadge = { active: 'green', expired: 'amber', revoked: 'red' }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))', gap: 20, alignItems: 'start' }}>
      {/* Security posture */}
      <Panel>
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <ShieldCheck size={16} strokeWidth={1.9} style={{ color: 'var(--good-600)' }} /> Security posture
        </h2>
        <p style={{ fontSize: 12.5, color: 'var(--ink-500)', marginBottom: 10, lineHeight: 1.6 }}>
          Applies to everyone in this room, on top of per-person permissions.
        </p>
        {securityRow(
          'Identity watermark',
          'Every document page is overlaid with the viewer’s name, email and timestamp.',
          <Toggle on={room.watermark} onChange={(v) => patch({ watermark: v }, `${v ? 'Enabled' : 'Disabled'} watermarking in "${room.name}"`)} label="Watermark" />
        )}
        {securityRow(
          'Downloads',
          'Master switch. Off = the whole room is view-only, regardless of individual rights.',
          <Toggle on={room.allowDownload} onChange={(v) => patch({ allowDownload: v }, `${v ? 'Enabled' : 'Disabled'} downloads in "${room.name}"`)} label="Downloads" />
        )}
        {securityRow(
          'Access expiry',
          room.expiresAt ? `Access ends ${formatDate(room.expiresAt)}.` : 'No end date set for this room.',
          <input
            type="date"
            className="input"
            style={{ width: 160 }}
            value={room.expiresAt ? room.expiresAt.slice(0, 10) : ''}
            onChange={(e) =>
              patch(
                { expiresAt: e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : null },
                e.target.value ? `Set access expiry ${e.target.value} on "${room.name}"` : `Removed access expiry on "${room.name}"`
              )
            }
          />
        )}
        {securityRow(
          room.archived ? 'Restore room' : 'Archive room',
          room.archived
            ? 'Bring this room back into active use.'
            : 'Read-only shelf: hidden from active lists, retained for record.',
          <Button
            variant="secondary"
            size="sm"
            icon={room.archived ? ArchiveRestore : Archive}
            onClick={() => patch({ archived: !room.archived }, `${room.archived ? 'Restored' : 'Archived'} room "${room.name}"`)}
          >
            {room.archived ? 'Restore' : 'Archive'}
          </Button>
        )}
      </Panel>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Details */}
        <Panel>
          <h2 className="section-title" style={{ marginBottom: 16 }}>Room details</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input label="Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            <Input label="Purpose" as="textarea" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button size="sm" loading={saving} onClick={saveDetails}>Save details</Button>
            </div>
          </div>
        </Panel>

        {/* Share links */}
        <Panel>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Link2 size={16} strokeWidth={1.9} style={{ color: 'var(--accent-600)' }} /> External share links
          </h2>
          {!shares ? (
            <CenteredSpinner minHeight="80px" />
          ) : shares.length === 0 ? (
            <EmptyState
              compact
              icon={Link2}
              title="No share links"
              description="Create one from a document’s menu — Share link."
            />
          ) : (
            <div>
              {shares.map((s) => (
                <div key={s.id} className="row" style={{ padding: '11px 4px' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 620, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.itemName}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-400)', marginTop: 2 }}>
                      {s.createdByName} · {formatDateTime(s.createdAt)} · {s.views} {s.views === 1 ? 'view' : 'views'}
                      {s.expiresAt && ` · expires ${formatDate(s.expiresAt)}`}
                    </div>
                  </div>
                  <Badge color={shareStateBadge[s.state]} style={{ textTransform: 'capitalize' }}>{s.state}</Badge>
                  {s.state === 'active' && (
                    <button className="btn btn-ghost btn-icon-only" title="Revoke" onClick={() => revoke(s)} style={{ color: 'var(--bad-600)' }}>
                      <Ban size={15} strokeWidth={1.8} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
