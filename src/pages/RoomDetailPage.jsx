import { useEffect, useRef, useState, useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  FolderLock, Folder, FileText, Upload, FolderPlus, Eye, Download, Trash2,
  Users, History, ShieldCheck, Plus,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import {
  PageWrapper, Card, Button, Badge, Input, Modal, CenteredSpinner, EmptyState, Breadcrumb,
} from '../components/shared'
import { formatBytes, timeAgo } from '../utils/format'

const tabs = [
  { id: 'files', label: 'Files', icon: FileText },
  { id: 'permissions', label: 'Permissions', icon: Users },
  { id: 'activity', label: 'Activity', icon: History },
]

export default function RoomDetailPage() {
  const { roomId } = useParams()
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [room, setRoom] = useState(null)
  const [membership, setMembership] = useState(null)
  const [tab, setTab] = useState('files')
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    Promise.all([dataService.getRoom(roomId), dataService.getMembership(roomId, user.id)])
      .then(([r, m]) => {
        if (!m && !isAdmin) {
          setDenied(true)
        } else {
          setRoom(r)
          setMembership(m || { canView: true, canDownload: true, canUpload: true })
        }
      })
      .catch(() => setDenied(true))
  }, [roomId, user.id, isAdmin])

  if (denied)
    return (
      <PageWrapper>
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title="Access denied"
            description="You are not a member of this data room. Contact an administrator to request access."
            action={<Button variant="secondary" onClick={() => navigate('/rooms')}>Back to rooms</Button>}
          />
        </Card>
      </PageWrapper>
    )

  if (!room || !membership) return <PageWrapper><CenteredSpinner /></PageWrapper>

  return (
    <PageWrapper>
      <Breadcrumb items={[{ label: 'Data Rooms', to: '/rooms' }, { label: room.name }]} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 18, margin: '20px 0 28px', flexWrap: 'wrap' }}>
        <div style={{ width: 56, height: 56, borderRadius: 16, background: `${room.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FolderLock size={26} color={room.color} />
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800, color: '#0b1f3a', letterSpacing: '-0.03em' }}>
            {room.name}
          </h1>
          <p style={{ color: '#64748b', fontSize: 14, margin: '4px 0 0' }}>{room.description}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {membership.canView && <Badge color="green">view</Badge>}
          {membership.canDownload && <Badge color="blue">download</Badge>}
          {membership.canUpload && <Badge color="amber">upload</Badge>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e2e8f0', marginBottom: 24 }}>
        {tabs
          .filter((t) => t.id !== 'permissions' || isAdmin)
          .map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '12px 18px', fontSize: 14, fontWeight: 600,
                color: tab === t.id ? '#1A3A6B' : '#64748b',
                borderBottom: tab === t.id ? '2px solid #1A3A6B' : '2px solid transparent',
                marginBottom: -1,
              }}
            >
              <t.icon size={16} /> {t.label}
            </button>
          ))}
      </div>

      {tab === 'files' && <FilesTab room={room} membership={membership} />}
      {tab === 'permissions' && isAdmin && <PermissionsTab room={room} />}
      {tab === 'activity' && <ActivityTab roomId={room.id} />}
    </PageWrapper>
  )
}

/* ---------------- Files tab ---------------- */

function FilesTab({ room, membership }) {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const [path, setPath] = useState([]) // array of {id, name}
  const [items, setItems] = useState(null)
  const [folderModal, setFolderModal] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef(null)

  const parentId = path.length ? path[path.length - 1].id : null

  const load = useCallback(() => {
    dataService.listItems(room.id, parentId).then(setItems)
  }, [room.id, parentId])

  useEffect(() => { load() }, [load])

  const openFolder = (f) => setPath((p) => [...p, { id: f.id, name: f.name }])

  const createFolder = async () => {
    if (!folderName.trim()) return
    await dataService.createFolder(room.id, parentId, folderName.trim(), user.id)
    await dataService.logAudit({ userId: user.id, userName: user.name, action: 'folder.create', roomId: room.id, detail: `Created folder "${folderName.trim()}" in ${room.name}` })
    setFolderModal(false)
    setFolderName('')
    toast('Folder created', 'success')
    load()
  }

  const onUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      await dataService.uploadFile(room.id, parentId, file, user.id)
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'file.upload', roomId: room.id, detail: `Uploaded "${file.name}" to ${room.name}` })
      toast(`Uploaded ${file.name}`, 'success')
      load()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const download = async (item) => {
    try {
      const url = await dataService.getFileUrl(item.id)
      const a = document.createElement('a')
      a.href = url
      a.download = item.name
      a.click()
      await dataService.trackDownload(item.id)
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'file.download', roomId: room.id, detail: `Downloaded "${item.name}"` })
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return
    await dataService.deleteItem(item.id)
    await dataService.logAudit({ userId: user.id, userName: user.name, action: item.type === 'folder' ? 'folder.delete' : 'file.delete', roomId: room.id, detail: `Deleted "${item.name}" from ${room.name}` })
    toast('Deleted', 'success')
    load()
  }

  if (!items) return <CenteredSpinner />

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <Breadcrumb
          items={[
            { label: 'Root', onClick: () => setPath([]) },
            ...path.map((p, i) => ({
              label: p.name,
              onClick: () => setPath(path.slice(0, i + 1)),
            })),
          ]}
        />
        {membership.canUpload && (
          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="secondary" size="sm" icon={FolderPlus} onClick={() => setFolderModal(true)}>
              New folder
            </Button>
            <Button size="sm" icon={Upload} loading={uploading} onClick={() => fileInput.current?.click()}>
              Upload file
            </Button>
            <input ref={fileInput} type="file" hidden onChange={onUpload} />
          </div>
        )}
      </div>

      <Card>
        {items.length === 0 ? (
          <EmptyState
            icon={Folder}
            title="This folder is empty"
            description={membership.canUpload ? 'Upload a file or create a folder to get started.' : 'Nothing has been shared here yet.'}
          />
        ) : (
          items.map((item, i) => (
            <div
              key={item.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px',
                borderBottom: i < items.length - 1 ? '1px solid #f1f5f9' : 'none',
                cursor: item.type === 'folder' ? 'pointer' : 'default',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              onClick={item.type === 'folder' ? () => openFolder(item) : undefined}
            >
              <div
                style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  background: item.type === 'folder' ? '#D6E4F7' : '#f1f5f9',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {item.type === 'folder'
                  ? <Folder size={18} color="#1A3A6B" />
                  : <FileText size={18} color="#64748b" />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {item.type === 'folder'
                    ? `Folder · ${timeAgo(item.createdAt)}`
                    : `${formatBytes(item.size)} · ${item.uploaderName} · ${timeAgo(item.createdAt)} · ${item.views || 0} views`}
                </div>
              </div>
              {item.type === 'file' && (
                <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                  {membership.canView && (
                    <Link to={`/rooms/${room.id}/view/${item.id}`}>
                      <Button variant="secondary" size="sm" icon={Eye}>View</Button>
                    </Link>
                  )}
                  {membership.canDownload && (
                    <Button variant="ghost" size="sm" icon={Download} onClick={() => download(item)}>
                      Download
                    </Button>
                  )}
                  {(isAdmin || item.uploadedBy === user.id) && (
                    <Button variant="ghost" size="sm" onClick={() => remove(item)} style={{ borderColor: '#fecaca', color: '#dc2626' }}>
                      <Trash2 size={14} />
                    </Button>
                  )}
                </div>
              )}
              {item.type === 'folder' && (isAdmin || item.uploadedBy === user.id) && (
                <div onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="sm" onClick={() => remove(item)} style={{ borderColor: '#fecaca', color: '#dc2626' }}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </Card>

      <Modal
        open={folderModal}
        onClose={() => setFolderModal(false)}
        title="New folder"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFolderModal(false)}>Cancel</Button>
            <Button onClick={createFolder}>Create</Button>
          </>
        }
      >
        <Input label="Folder name" value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="e.g. Contracts" />
      </Modal>
    </div>
  )
}

/* ---------------- Permissions tab (admin) ---------------- */

function PermissionsTab({ room }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [members, setMembers] = useState(null)
  const [allUsers, setAllUsers] = useState([])
  const [addModal, setAddModal] = useState(false)

  const load = () => {
    dataService.listMembers(room.id).then(setMembers)
    dataService.listUsers().then(setAllUsers)
  }
  useEffect(() => { load() }, [])

  const toggle = async (m, key) => {
    const next = { [key]: !m[key] }
    await dataService.updateMemberPerms(room.id, m.userId, next)
    await dataService.logAudit({
      userId: user.id, userName: user.name, action: 'permission.change', roomId: room.id,
      detail: `${next[key] ? 'Granted' : 'Revoked'} ${key.replace('can', '').toLowerCase()} for ${m.user.name} in ${room.name}`,
    })
    load()
  }

  const addMember = async (userId) => {
    const u = allUsers.find((x) => x.id === userId)
    await dataService.addMember(room.id, userId)
    await dataService.logAudit({ userId: user.id, userName: user.name, action: 'permission.change', roomId: room.id, detail: `Added ${u?.name} to ${room.name} (view-only)` })
    toast('Member added with view-only access', 'success')
    setAddModal(false)
    load()
  }

  const removeMember = async (m) => {
    if (!window.confirm(`Remove ${m.user.name} from this room?`)) return
    await dataService.removeMember(room.id, m.userId)
    await dataService.logAudit({ userId: user.id, userName: user.name, action: 'permission.change', roomId: room.id, detail: `Removed ${m.user.name} from ${room.name}` })
    load()
  }

  if (!members) return <CenteredSpinner />
  const nonMembers = allUsers.filter((u) => !members.some((m) => m.userId === u.id))

  const Toggle = ({ on, onClick }) => (
    <button
      onClick={onClick}
      style={{
        width: 40, height: 22, borderRadius: 999, border: 'none', cursor: 'pointer',
        background: on ? '#0F6E56' : '#e2e8f0', position: 'relative', transition: 'background 0.2s ease',
      }}
    >
      <span
        style={{
          position: 'absolute', top: 3, left: on ? 21 : 3,
          width: 16, height: 16, borderRadius: '50%', background: 'white',
          transition: 'left 0.2s ease', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        }}
      />
    </button>
  )

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button size="sm" icon={Plus} onClick={() => setAddModal(true)} disabled={nonMembers.length === 0}>
          Add member
        </Button>
      </div>
      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px 90px 60px', gap: 8, padding: '12px 20px', borderBottom: '1px solid #f1f5f9', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8' }}>
          <span>Member</span><span>View</span><span>Download</span><span>Upload</span><span />
        </div>
        {members.map((m, i) => (
          <div
            key={m.userId}
            style={{
              display: 'grid', gridTemplateColumns: '1fr 90px 90px 90px 60px', gap: 8, alignItems: 'center',
              padding: '14px 20px', borderBottom: i < members.length - 1 ? '1px solid #f1f5f9' : 'none',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: '#0f172a' }}>{m.user.name}</div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{m.user.email} · <Badge status={m.user.role}>{m.user.role}</Badge></div>
            </div>
            <Toggle on={m.canView} onClick={() => toggle(m, 'canView')} />
            <Toggle on={m.canDownload} onClick={() => toggle(m, 'canDownload')} />
            <Toggle on={m.canUpload} onClick={() => toggle(m, 'canUpload')} />
            <Button variant="ghost" size="sm" onClick={() => removeMember(m)} style={{ borderColor: '#fecaca', color: '#dc2626' }}>
              <Trash2 size={14} />
            </Button>
          </div>
        ))}
      </Card>

      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add member" size="sm">
        {nonMembers.length === 0 ? (
          <EmptyState title="Everyone is already a member" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {nonMembers.map((u) => (
              <button
                key={u.id}
                onClick={() => addMember(u.id)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12,
                  padding: '12px 16px', cursor: 'pointer', textAlign: 'left',
                }}
              >
                <span>
                  <span style={{ fontWeight: 600, fontSize: 14, color: '#0f172a', display: 'block' }}>{u.name}</span>
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>{u.email}</span>
                </span>
                <Plus size={16} color="#1A3A6B" />
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ---------------- Activity tab ---------------- */

function ActivityTab({ roomId }) {
  const [rows, setRows] = useState(null)

  useEffect(() => {
    dataService.listAudit({ roomId, limit: 100 }).then(setRows)
  }, [roomId])

  if (!rows) return <CenteredSpinner />

  return (
    <Card>
      {rows.length === 0 ? (
        <EmptyState icon={History} title="No activity in this room yet" />
      ) : (
        rows.map((a, i) => (
          <div
            key={a.id}
            style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px',
              borderBottom: i < rows.length - 1 ? '1px solid #f1f5f9' : 'none',
            }}
          >
            <Badge color={a.action.startsWith('file') ? 'green' : a.action.startsWith('permission') ? 'amber' : 'blue'}>
              {a.action}
            </Badge>
            <span style={{ flex: 1, fontSize: 13, color: '#334155' }}>
              <strong>{a.userName}</strong> — {a.detail}
            </span>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>{timeAgo(a.ts)}</span>
          </div>
        ))
      )}
    </Card>
  )
}
