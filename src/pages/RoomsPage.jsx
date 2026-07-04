import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderLock, Plus, Users, FileText } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Card, Button, Input, Modal, CenteredSpinner, EmptyState } from '../components/shared'
import { formatDate } from '../utils/format'

const roomColors = ['#1A3A6B', '#0F6E56', '#E63946', '#F4A261', '#2A9D8F']

export default function RoomsPage() {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const [rooms, setRooms] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(roomColors[0])
  const [saving, setSaving] = useState(false)

  const load = () => dataService.listRooms(user.id, isAdmin).then(setRooms)
  useEffect(() => { load() }, [])

  const createRoom = async () => {
    if (!name.trim()) return toast('Room name is required', 'error')
    setSaving(true)
    try {
      const room = await dataService.createRoom({ name: name.trim(), description: description.trim(), color }, user.id)
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'room.create', roomId: room.id, detail: `Created room "${room.name}"` })
      toast('Data room created', 'success')
      setModalOpen(false)
      setName(''); setDescription('')
      load()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!rooms) return <PageWrapper><CenteredSpinner /></PageWrapper>

  return (
    <PageWrapper>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', marginBottom: 6 }}>
            Secure workspaces
          </div>
          <h1 style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: 800, color: '#0b1f3a', letterSpacing: '-0.03em' }}>
            Data Rooms
          </h1>
        </div>
        {isAdmin && (
          <Button icon={Plus} onClick={() => setModalOpen(true)}>New data room</Button>
        )}
      </div>

      {rooms.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderLock}
            title="No data rooms"
            description={isAdmin ? 'Create your first secure data room to get started.' : 'You have not been granted access to any data rooms yet.'}
            action={isAdmin && <Button icon={Plus} onClick={() => setModalOpen(true)}>Create room</Button>}
          />
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {rooms.map((r) => (
            <Link key={r.id} to={`/rooms/${r.id}`}>
              <Card hover style={{ padding: 24, height: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: `${r.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FolderLock size={22} color={r.color} />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 17, color: '#0f172a', letterSpacing: '-0.01em' }}>{r.name}</div>
                </div>
                <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6, margin: 0, flex: 1 }}>
                  {r.description || 'No description.'}
                </p>
                <div style={{ display: 'flex', gap: 18, borderTop: '1px solid #f1f5f9', paddingTop: 14 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#475569' }}>
                    <FileText size={14} /> {r.fileCount} files
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#475569' }}>
                    <Users size={14} /> {r.memberCount} members
                  </span>
                  <span style={{ marginLeft: 'auto', fontSize: 12, color: '#94a3b8' }}>{formatDate(r.createdAt)}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create data room"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={createRoom}>Create room</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Input label="Room name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Project Falcon — Due Diligence" />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this room for?" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Accent colour</div>
            <div style={{ display: 'flex', gap: 10 }}>
              {roomColors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  style={{
                    width: 32, height: 32, borderRadius: '50%', background: c, cursor: 'pointer',
                    border: color === c ? '3px solid #0b1f3a' : '3px solid transparent',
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
