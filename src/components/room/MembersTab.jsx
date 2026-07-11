import { useEffect, useState } from 'react'
import { UserPlus, Users, Trash2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dataService } from '../../services/dataService'
import { Panel, Button, Modal, Toggle, Avatar, Badge, EmptyState, CenteredSpinner } from '../shared'

const permCols = [
  { key: 'canView', label: 'View' },
  { key: 'canDownload', label: 'Download' },
  { key: 'canUpload', label: 'Upload' },
]

export default function MembersTab({ room }) {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const [members, setMembers] = useState(null)
  const [allUsers, setAllUsers] = useState([])
  const [addOpen, setAddOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)

  const load = async () => {
    const m = await dataService.listMembers(room.id)
    setMembers(m)
    if (isAdmin) setAllUsers(await dataService.listUsers())
  }

  useEffect(() => { load() }, [room.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const audit = (action, detail) =>
    dataService.logAudit({ userId: user.id, userName: user.name, action, roomId: room.id, detail })

  const setPerm = async (member, key, value) => {
    await dataService.updateMemberPerms(room.id, member.userId, { [key]: value })
    await audit('permission.change', `Set ${member.user.name} ${key.replace('can', '').toLowerCase()} = ${value ? 'yes' : 'no'} in ${room.name}`)
    load()
  }

  const addMember = async (u) => {
    await dataService.addMember(room.id, u.id)
    await audit('permission.change', `Added ${u.name} to ${room.name} (view-only)`)
    toast(`${u.name} added — view-only until you grant more`, 'success')
    setAddOpen(false)
    load()
  }

  const removeMember = async () => {
    await dataService.removeMember(room.id, removeTarget.userId)
    await audit('permission.change', `Removed ${removeTarget.user.name} from ${room.name}`)
    setRemoveTarget(null)
    load()
  }

  if (!members) return <CenteredSpinner minHeight="30vh" />

  const candidates = allUsers.filter(
    (u) => u.status === 'active' && !members.some((m) => m.userId === u.id)
  )

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <p style={{ color: 'var(--ink-500)', fontSize: 13.5, maxWidth: 560, lineHeight: 1.6 }}>
          Rights apply to this room only. View lets someone open documents in the watermarked
          viewer; Download and Upload are granted separately.
        </p>
        {isAdmin && <Button size="sm" icon={UserPlus} onClick={() => setAddOpen(true)}>Add person</Button>}
      </div>

      <Panel style={{ padding: '8px 8px' }}>
        {members.length === 0 ? (
          <EmptyState compact icon={Users} title="No members" description="Add people to give them access to this room." />
        ) : (
          <>
            <div className="thead hide-mobile">
              <span style={{ flex: 1 }}>Person</span>
              {permCols.map((c) => (
                <span key={c.key} style={{ width: 84, textAlign: 'center' }}>{c.label}</span>
              ))}
              {isAdmin && <span style={{ width: 44 }} />}
            </div>
            <div className="stagger">
              {members.map((m) => (
                <div key={m.userId} className="row" style={{ flexWrap: 'wrap' }}>
                  <Avatar name={m.user.name} size={36} />
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontWeight: 630, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                      {m.user.name}
                      {m.user.role === 'admin' && <Badge color="blue">Admin</Badge>}
                      {m.userId === user.id && <Badge color="glass">You</Badge>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-400)', marginTop: 1 }}>
                      {m.user.title || m.user.email}
                    </div>
                  </div>
                  {permCols.map((c) => (
                    <div key={c.key} style={{ width: 84, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
                      <span className="only-mobile" style={{ fontSize: 11, color: 'var(--ink-400)' }}>{c.label}</span>
                      <Toggle
                        on={!!m[c.key]}
                        disabled={!isAdmin || m.user.role === 'admin'}
                        onChange={(v) => setPerm(m, c.key, v)}
                        label={`${c.label} for ${m.user.name}`}
                      />
                    </div>
                  ))}
                  {isAdmin && (
                    <div style={{ width: 44, display: 'flex', justifyContent: 'flex-end' }}>
                      {m.user.role !== 'admin' && (
                        <button
                          className="btn btn-ghost btn-icon-only"
                          aria-label={`Remove ${m.user.name}`}
                          style={{ color: 'var(--ink-300)' }}
                          onClick={() => setRemoveTarget(m)}
                        >
                          <Trash2 size={15} strokeWidth={1.8} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add someone to this room"
        subtitle="They join view-only. Grant download or upload rights afterwards."
      >
        {candidates.length === 0 ? (
          <EmptyState
            compact
            icon={Users}
            title="Everyone is already here"
            description="All active users are members of this room. Invite new people from the People page."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {candidates.map((u) => (
              <div key={u.id} className="row row-hover" onClick={() => addMember(u)} style={{ padding: '10px 12px' }}>
                <Avatar name={u.name} size={32} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 620, fontSize: 13.5 }}>{u.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-400)' }}>{u.title || u.email}</div>
                </div>
                <Badge color="glass" style={{ textTransform: 'capitalize' }}>{u.role}</Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title={`Remove ${removeTarget?.user?.name}?`}
        subtitle="They lose all access to this room immediately. This is recorded in the audit trail."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoveTarget(null)}>Keep access</Button>
            <Button variant="danger" onClick={removeMember}>Remove</Button>
          </>
        }
      />
    </>
  )
}
