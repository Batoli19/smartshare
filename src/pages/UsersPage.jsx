import { useEffect, useState } from 'react'
import { UserPlus, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Card, Button, Badge, Input, Modal, CenteredSpinner, EmptyState } from '../components/shared'
import { formatDate, timeAgo, validateEmail, initials } from '../utils/format'

const roles = ['admin', 'contributor', 'viewer']

export default function UsersPage() {
  const { user: me } = useAuth()
  const { toast } = useToast()
  const [users, setUsers] = useState(null)
  const [modal, setModal] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('viewer')
  const [saving, setSaving] = useState(false)

  const load = () => dataService.listUsers().then(setUsers)
  useEffect(() => { load() }, [])

  const invite = async () => {
    if (!name.trim()) return toast('Name is required', 'error')
    if (!validateEmail(email)) return toast('Enter a valid email', 'error')
    setSaving(true)
    try {
      await dataService.createUser({ name: name.trim(), email: email.trim(), role })
      await dataService.logAudit({ userId: me.id, userName: me.name, action: 'user.invite', detail: `Invited ${name.trim()} (${role})` })
      toast(`${name.trim()} invited as ${role}`, 'success')
      setModal(false)
      setName(''); setEmail(''); setRole('viewer')
      load()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const changeRole = async (u, newRole) => {
    await dataService.updateUserRole(u.id, newRole)
    await dataService.logAudit({ userId: me.id, userName: me.name, action: 'user.role', detail: `Changed ${u.name}'s role to ${newRole}` })
    toast(`${u.name} is now ${newRole}`, 'success')
    load()
  }

  if (!users) return <PageWrapper><CenteredSpinner /></PageWrapper>

  return (
    <PageWrapper>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', marginBottom: 6 }}>
            Access control
          </div>
          <h1 style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: 800, color: '#0b1f3a', letterSpacing: '-0.03em' }}>
            Users & Roles
          </h1>
        </div>
        <Button icon={UserPlus} onClick={() => setModal(true)}>Invite user</Button>
      </div>

      <Card>
        {users.length === 0 ? (
          <EmptyState icon={Users} title="No users" />
        ) : (
          users.map((u, i) => (
            <div
              key={u.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px',
                borderBottom: i < users.length - 1 ? '1px solid #f1f5f9' : 'none', flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  width: 42, height: 42, borderRadius: '50%', background: '#1A3A6B', color: 'white',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0,
                }}
              >
                {initials(u.name)}
              </div>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                  {u.name} {u.id === me.id && <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>(you)</span>}
                </div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{u.email}</div>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', minWidth: 140 }}>
                Joined {formatDate(u.createdAt)}
                <br />
                {u.lastActive ? `Active ${timeAgo(u.lastActive)}` : 'Never signed in'}
              </div>
              {u.id === me.id ? (
                <Badge status={u.role}>{u.role}</Badge>
              ) : (
                <select
                  value={u.role}
                  onChange={(e) => changeRole(u, e.target.value)}
                  style={{
                    border: '1px solid #d1d5db', borderRadius: 8, padding: '8px 12px',
                    fontSize: 13, fontWeight: 600, color: '#1A3A6B', background: '#fbfdff', cursor: 'pointer',
                  }}
                >
                  {roles.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              )}
            </div>
          ))
        )}
      </Card>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Invite user"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button>
            <Button loading={saving} onClick={invite}>Send invite</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kabo Moeng" />
          <Input label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kabo@company.com" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Role</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {roles.map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  style={{
                    flex: 1, padding: '10px 0', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13,
                    textTransform: 'capitalize',
                    background: role === r ? '#D6E4F7' : '#f8fafc',
                    color: role === r ? '#1A3A6B' : '#64748b',
                    border: role === r ? '1px solid #1A3A6B' : '1px solid #e2e8f0',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8', background: '#f8fafc', borderRadius: 10, padding: '10px 14px' }}>
            Demo mode: new users get the password <code>demo1234</code>. In production this sends a Supabase invite email.
          </div>
        </div>
      </Modal>
    </PageWrapper>
  )
}
