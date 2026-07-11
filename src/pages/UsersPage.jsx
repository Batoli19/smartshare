import { useEffect, useState } from 'react'
import { UserPlus, Users, Check, X, ShieldAlert, RotateCcw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Panel, Button, Input, Modal, Avatar, Badge, EmptyState, CenteredSpinner } from '../components/shared'
import { timeAgo, validateEmail } from '../utils/format'

const roles = [
  { id: 'viewer', label: 'Viewer', hint: 'Watermarked viewing in assigned rooms' },
  { id: 'contributor', label: 'Contributor', hint: 'Can also upload and answer Q&A' },
  { id: 'admin', label: 'Administrator', hint: 'Full control of rooms, people and security' },
]

export default function UsersPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [users, setUsers] = useState(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invite, setInvite] = useState({ name: '', email: '', title: '', role: 'viewer' })
  const [saving, setSaving] = useState(false)

  const load = async () => setUsers(await dataService.listUsers())
  useEffect(() => { load() }, [])

  const audit = (detail) =>
    dataService.logAudit({ userId: user.id, userName: user.name, action: 'permission.change', detail })

  const setRole = async (u, role) => {
    await dataService.updateUser(u.id, { role })
    await audit(`Changed ${u.name}'s role to ${role}`)
    toast(`${u.name} is now ${role}`, 'success')
    load()
  }

  const setStatus = async (u, status, message) => {
    await dataService.updateUser(u.id, { status })
    await audit(message)
    load()
  }

  const doInvite = async () => {
    if (invite.name.trim().length < 2) return toast('Enter their name', 'error')
    if (!validateEmail(invite.email)) return toast('Enter a valid email', 'error')
    setSaving(true)
    try {
      await dataService.createUser({ ...invite, name: invite.name.trim(), email: invite.email.trim() })
      await audit(`Invited ${invite.name.trim()} as ${invite.role}`)
      toast(`${invite.name.trim()} invited — they can sign in straight away`, 'success')
      setInviteOpen(false)
      setInvite({ name: '', email: '', title: '', role: 'viewer' })
      load()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!users) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const pending = users.filter((u) => u.status === 'pending')
  const active = users.filter((u) => u.status === 'active')
  const suspended = users.filter((u) => u.status === 'suspended')

  return (
    <PageWrapper>
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap' }}>
        <div>
          <div className="page-eyebrow">User management</div>
          <h1 className="page-title">People</h1>
          <p className="page-sub">
            Platform-wide roles. What each person can do inside a specific room is set on that
            room's People tab.
          </p>
        </div>
        <Button icon={UserPlus} onClick={() => setInviteOpen(true)}>Invite person</Button>
      </div>

      {pending.length > 0 && (
        <Panel
          strong
          style={{ marginBottom: 22, padding: '18px 20px', boxShadow: '0 0 0 1px rgba(61,102,230,0.25), var(--shadow-soft)' }}
        >
          <h2 className="section-title" style={{ marginBottom: 4 }}>Access requests</h2>
          <p style={{ fontSize: 12.5, color: 'var(--ink-500)', marginBottom: 10 }}>
            These people registered themselves and are waiting for a decision.
          </p>
          {pending.map((u) => (
            <div key={u.id} className="row" style={{ paddingLeft: 4, paddingRight: 4 }}>
              <Avatar name={u.name} size={36} />
              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ fontWeight: 630, fontSize: 14 }}>{u.name}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-400)', marginTop: 1 }}>
                  {u.email}{u.title ? ` · ${u.title}` : ''} · requested {timeAgo(u.createdAt)}
                </div>
              </div>
              <Button size="sm" icon={Check} onClick={() => {
                setStatus(u, 'active', `Approved ${u.name}'s access request`)
                toast(`${u.name} approved — they can now sign in`, 'success')
              }}>
                Approve
              </Button>
              <Button variant="danger" size="sm" icon={X} onClick={() => {
                setStatus(u, 'suspended', `Declined ${u.name}'s access request`)
                toast(`${u.name} declined`, 'info')
              }}>
                Decline
              </Button>
            </div>
          ))}
        </Panel>
      )}

      <Panel style={{ padding: '8px 8px' }}>
        <div className="thead hide-mobile">
          <span style={{ flex: 1 }}>Person</span>
          <span style={{ width: 150 }}>Role</span>
          <span style={{ width: 110 }}>Last active</span>
          <span style={{ width: 100, textAlign: 'right' }} />
        </div>
        {active.length === 0 ? (
          <EmptyState compact icon={Users} title="No active users" />
        ) : (
          <div className="stagger">
            {active.map((u) => (
              <div key={u.id} className="row" style={{ flexWrap: 'wrap' }}>
                <Avatar name={u.name} size={36} />
                <div style={{ flex: 1, minWidth: 170 }}>
                  <div style={{ fontWeight: 630, fontSize: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
                    {u.name}
                    {u.id === user.id && <Badge color="glass">You</Badge>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-400)', marginTop: 1 }}>{u.title || u.email}</div>
                </div>
                <div style={{ width: 150 }}>
                  <select
                    className="input"
                    style={{ padding: '7px 11px', fontSize: 12.5, borderRadius: 11 }}
                    value={u.role}
                    disabled={u.id === user.id}
                    onChange={(e) => setRole(u, e.target.value)}
                  >
                    {roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </div>
                <div className="hide-mobile" style={{ width: 110, fontSize: 12, color: 'var(--ink-400)' }}>
                  {timeAgo(u.lastActive)}
                </div>
                <div style={{ width: 100, display: 'flex', justifyContent: 'flex-end' }}>
                  {u.id !== user.id && (
                    <Button
                      variant="ghost" size="sm" icon={ShieldAlert}
                      style={{ color: 'var(--bad-600)' }}
                      onClick={() => {
                        setStatus(u, 'suspended', `Suspended ${u.name}'s account`)
                        toast(`${u.name} suspended — all access cut immediately`, 'info')
                      }}
                    >
                      Suspend
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {suspended.length > 0 && (
        <Panel style={{ marginTop: 20, padding: '8px 8px', opacity: 0.85 }}>
          <div style={{ padding: '12px 14px 6px' }}>
            <h2 className="section-title">Suspended</h2>
          </div>
          {suspended.map((u) => (
            <div key={u.id} className="row">
              <Avatar name={u.name} size={34} style={{ filter: 'grayscale(0.7)' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 620, fontSize: 13.5 }}>{u.name}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-400)' }}>{u.email}</div>
              </div>
              <Badge color="red">Suspended</Badge>
              <Button
                variant="secondary" size="sm" icon={RotateCcw}
                onClick={() => {
                  setStatus(u, 'active', `Reinstated ${u.name}'s account`)
                  toast(`${u.name} reinstated`, 'success')
                }}
              >
                Reinstate
              </Button>
            </div>
          ))}
        </Panel>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite someone"
        subtitle="They get an active account immediately. Add them to specific rooms afterwards."
        footer={
          <>
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={doInvite}>Send invitation</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          <Input label="Full name" value={invite.name} onChange={(e) => setInvite((f) => ({ ...f, name: e.target.value }))} placeholder="Kabo Ntsima" autoFocus />
          <Input label="Email" type="email" value={invite.email} onChange={(e) => setInvite((f) => ({ ...f, email: e.target.value }))} placeholder="kabo@company.com" />
          <Input label="Role / organisation (optional)" value={invite.title} onChange={(e) => setInvite((f) => ({ ...f, title: e.target.value }))} placeholder="Corporate Development" />
          <div className="field">
            <span className="field-label">Platform role</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {roles.map((r) => (
                <label
                  key={r.id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer',
                    padding: '11px 14px', borderRadius: 13,
                    background: invite.role === r.id ? 'var(--accent-100)' : 'rgba(14,21,38,0.04)',
                    boxShadow: invite.role === r.id ? '0 0 0 1.5px var(--accent-400)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <input
                    type="radio" name="invite-role" checked={invite.role === r.id}
                    onChange={() => setInvite((f) => ({ ...f, role: r.id }))}
                    style={{ accentColor: 'var(--accent-600)' }}
                  />
                  <span>
                    <span style={{ fontWeight: 630, fontSize: 13.5, display: 'block' }}>{r.label}</span>
                    <span style={{ fontSize: 12, color: 'var(--ink-500)' }}>{r.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </PageWrapper>
  )
}
