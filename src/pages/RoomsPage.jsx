import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, DoorOpen, Archive, FileText, Users, MessagesSquare, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Panel, Button, Input, Modal, Badge, CenteredSpinner, EmptyState } from '../components/shared'
import { formatDate } from '../utils/format'

const roomColors = ['#3d66e6', '#0d8a63', '#cf3f56', '#6d4fc4', '#c2762c', '#2b3650']

export default function RoomsPage() {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState(null)
  const [showArchived, setShowArchived] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', color: roomColors[0] })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const r = await dataService.listRooms(user.id, isAdmin, { includeArchived: true })
    setRooms(r)
  }

  useEffect(() => { load() }, [user.id, isAdmin]) // eslint-disable-line react-hooks/exhaustive-deps

  const create = async () => {
    if (form.name.trim().length < 3) return toast('Give the room a name (3+ characters)', 'error')
    setSaving(true)
    try {
      const room = await dataService.createRoom(
        { name: form.name.trim(), description: form.description.trim(), color: form.color },
        user.id
      )
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'room.create', roomId: room.id, detail: `Created room "${room.name}"` })
      toast('Room created — you are its first member', 'success')
      setCreateOpen(false)
      setForm({ name: '', description: '', color: roomColors[0] })
      navigate(`/rooms/${room.id}`)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!rooms) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const active = rooms.filter((r) => !r.archived)
  const archived = rooms.filter((r) => r.archived)
  const shown = showArchived ? archived : active

  return (
    <PageWrapper>
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap' }}>
        <div>
          <div className="page-eyebrow">Virtual data rooms</div>
          <h1 className="page-title">Data rooms</h1>
          <p className="page-sub">
            Each room is an isolated, permissioned workspace — its own people, its own documents,
            its own security posture.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {archived.length > 0 && (
            <Button variant="ghost" size="sm" icon={Archive} onClick={() => setShowArchived((s) => !s)}>
              {showArchived ? 'Active rooms' : `Archived (${archived.length})`}
            </Button>
          )}
          {isAdmin && (
            <Button icon={Plus} onClick={() => setCreateOpen(true)}>New room</Button>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <Panel>
          <EmptyState
            icon={showArchived ? Archive : DoorOpen}
            title={showArchived ? 'No archived rooms' : 'No rooms yet'}
            description={
              showArchived
                ? 'Rooms you archive will be kept here for record.'
                : isAdmin
                  ? 'Create a room to start sharing documents securely.'
                  : 'You have not been added to any rooms yet. An administrator can invite you.'
            }
            action={!showArchived && isAdmin && <Button icon={Plus} onClick={() => setCreateOpen(true)}>Create the first room</Button>}
          />
        </Panel>
      ) : (
        <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(330px, 100%), 1fr))', gap: 20 }}>
          {shown.map((r) => (
            <Panel
              key={r.id}
              hover
              onClick={() => navigate(`/rooms/${r.id}`)}
              style={{ cursor: 'pointer', padding: 0, overflow: 'hidden', opacity: r.archived ? 0.75 : 1 }}
            >
              <div style={{ height: 5, background: `linear-gradient(90deg, ${r.color}, ${r.color}55)` }} />
              <div style={{ padding: '20px 22px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <h3 style={{ fontSize: 16.5, fontWeight: 650, letterSpacing: '-0.015em', lineHeight: 1.3 }}>{r.name}</h3>
                  {r.archived && <Badge color="slate">Archived</Badge>}
                </div>
                <p
                  style={{
                    color: 'var(--ink-500)', fontSize: 13, lineHeight: 1.6, marginTop: 7,
                    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    minHeight: 42,
                  }}
                >
                  {r.description || 'No description.'}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 16, flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ink-500)', fontWeight: 570 }}>
                    <FileText size={13.5} strokeWidth={1.8} /> {r.fileCount}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ink-500)', fontWeight: 570 }}>
                    <Users size={13.5} strokeWidth={1.8} /> {r.memberCount}
                  </span>
                  {r.openQuestions > 0 && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--violet-600)', fontWeight: 600 }}>
                      <MessagesSquare size={13.5} strokeWidth={1.8} /> {r.openQuestions} open
                    </span>
                  )}
                  <span style={{ flex: 1 }} />
                  {r.watermark && (
                    <span title="Watermarked viewing enforced" style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--good-600)', fontWeight: 600 }}>
                      <ShieldCheck size={13} strokeWidth={1.9} /> Watermarked
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-400)', marginTop: 12 }}>
                  Created {formatDate(r.createdAt)}
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a data room"
        subtitle="An isolated, permissioned space. You decide who gets in and what they can do."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={create} loading={saving}>Create room</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input
            label="Room name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Project Sable — Series B"
            autoFocus
          />
          <Input
            label="Purpose (shown to members)"
            as="textarea"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Due diligence documents for…"
          />
          <div className="field">
            <span className="field-label">Accent</span>
            <div style={{ display: 'flex', gap: 10 }}>
              {roomColors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  aria-label={`Colour ${c}`}
                  style={{
                    width: 30, height: 30, borderRadius: 10, cursor: 'pointer',
                    background: c, border: 'none',
                    boxShadow: form.color === c ? `0 0 0 3px white, 0 0 0 5px ${c}` : 'inset 0 1px 0 rgba(255,255,255,0.3)',
                    transform: form.color === c ? 'scale(1.06)' : 'scale(1)',
                    transition: 'all 0.15s ease',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </PageWrapper>
  )
}
