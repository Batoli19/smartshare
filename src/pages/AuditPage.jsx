import { useEffect, useState } from 'react'
import { Search, FileDown, History } from 'lucide-react'
import { dataService } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { PageWrapper, Panel, Button, Avatar, Badge, EmptyState, CenteredSpinner } from '../components/shared'
import { formatDateTime } from '../utils/format'

const filters = [
  { id: '', label: 'Everything' },
  { id: 'auth', label: 'Sign-ins' },
  { id: 'file', label: 'Documents' },
  { id: 'permission', label: 'Permissions' },
  { id: 'share', label: 'Share links' },
  { id: 'qa', label: 'Q&A' },
  { id: 'room', label: 'Rooms' },
]

const actionBadge = {
  auth: 'slate', file: 'blue', folder: 'blue', room: 'violet',
  permission: 'amber', share: 'green', qa: 'violet', comment: 'blue', integration: 'green',
}

export default function AuditPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState(null)
  const [rooms, setRooms] = useState([])
  const [action, setAction] = useState('')
  const [roomId, setRoomId] = useState('')
  const [q, setQ] = useState('')

  useEffect(() => {
    dataService.listRooms(user.id, true, { includeArchived: true }).then(setRooms)
  }, [user.id])

  useEffect(() => {
    setRows(null)
    const t = setTimeout(() => {
      dataService
        .listAudit({ action: action || null, roomId: roomId || null, q: q || null, limit: 300 })
        .then(setRows)
    }, q ? 200 : 0)
    return () => clearTimeout(t)
  }, [action, roomId, q])

  const exportCsv = async () => {
    const data = await dataService.listAudit({ action: action || null, roomId: roomId || null, q: q || null, limit: 1000 })
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [
      'timestamp,user,action,room_id,detail',
      ...data.map((r) => [r.ts, r.userName, r.action, r.roomId || '', r.detail].map(esc).join(',')),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `smartshare-audit-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const roomName = (id) => rooms.find((r) => r.id === id)?.name

  return (
    <PageWrapper>
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap' }}>
        <div>
          <div className="page-eyebrow">Compliance</div>
          <h1 className="page-title">Audit trail</h1>
          <p className="page-sub">
            The complete, immutable record — who signed in, who saw what, who changed what, and when.
          </p>
        </div>
        <Button variant="secondary" icon={FileDown} onClick={exportCsv}>Export CSV</Button>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="tabs">
          {filters.map((f) => (
            <button key={f.id} className={action === f.id ? 'tab active' : 'tab'} onClick={() => setAction(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <select className="input" style={{ width: 210, padding: '9px 12px', borderRadius: 999 }} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
          <option value="">All rooms</option>
          {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 320 }}>
          <Search size={15} strokeWidth={1.9} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }} />
          <input className="input has-icon" style={{ borderRadius: 999 }} placeholder="Search people or detail…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <Panel style={{ padding: '8px 8px' }}>
        {!rows ? (
          <CenteredSpinner minHeight="30vh" />
        ) : rows.length === 0 ? (
          <EmptyState compact icon={History} title="Nothing matches" description="Try widening the filters." />
        ) : (
          <div>
            {rows.map((a) => (
              <div key={a.id} className="row" style={{ alignItems: 'flex-start' }}>
                <Avatar name={a.userName} size={30} style={{ marginTop: 2 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                    <span style={{ fontWeight: 630 }}>{a.userName}</span>{' '}
                    <span style={{ color: 'var(--ink-500)' }}>{a.detail}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-400)', marginTop: 3 }}>
                    {formatDateTime(a.ts)}
                    {a.roomId && roomName(a.roomId) ? ` · ${roomName(a.roomId)}` : ''}
                  </div>
                </div>
                <Badge color={actionBadge[a.action.split('.')[0]] || 'slate'} className="hide-mobile">{a.action}</Badge>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </PageWrapper>
  )
}
