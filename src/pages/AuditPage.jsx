import { useEffect, useMemo, useState } from 'react'
import { History, Search } from 'lucide-react'
import { dataService } from '../services/dataService'
import { PageWrapper, Card, Badge, Input, CenteredSpinner, EmptyState } from '../components/shared'
import { formatDateTime } from '../utils/format'

const groups = ['all', 'auth', 'file', 'folder', 'permission', 'room', 'user']

const groupColor = {
  auth: 'blue', file: 'green', folder: 'green', permission: 'amber', room: 'gray', user: 'blue',
}

export default function AuditPage() {
  const [rows, setRows] = useState(null)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('all')

  useEffect(() => {
    dataService.listAudit({ limit: 300 }).then(setRows)
  }, [])

  const filtered = useMemo(() => {
    if (!rows) return null
    return rows.filter((a) => {
      if (group !== 'all' && !a.action.startsWith(group)) return false
      if (query) {
        const q = query.toLowerCase()
        return (
          a.userName?.toLowerCase().includes(q) ||
          a.detail?.toLowerCase().includes(q) ||
          a.action.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [rows, query, group])

  if (!filtered) return <PageWrapper><CenteredSpinner /></PageWrapper>

  return (
    <PageWrapper>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', marginBottom: 6 }}>
          Security & compliance
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: 800, color: '#0b1f3a', letterSpacing: '-0.03em' }}>
          Audit Trail
        </h1>
        <p style={{ color: '#64748b', fontSize: 16, marginTop: 8 }}>
          Every sign-in, view, download, upload and permission change — recorded.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
        <Input
          icon={Search} placeholder="Search user, file or action…"
          value={query} onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, minWidth: 240 }}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => setGroup(g)}
              style={{
                borderRadius: 999, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                textTransform: 'capitalize',
                background: group === g ? '#1A3A6B' : 'white',
                color: group === g ? 'white' : '#475569',
                border: group === g ? '1px solid #1A3A6B' : '1px solid #e2e8f0',
                transition: 'all 0.18s ease',
              }}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState icon={History} title="No matching events" description="Try a different search or filter." />
        ) : (
          filtered.map((a, i) => (
            <div
              key={a.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: '14px 24px',
                borderBottom: i < filtered.length - 1 ? '1px solid #f1f5f9' : 'none',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 12, color: '#94a3b8', width: 150, flexShrink: 0 }}>{formatDateTime(a.ts)}</span>
              <Badge color={groupColor[a.action.split('.')[0]] || 'gray'}>{a.action}</Badge>
              <span style={{ flex: 1, fontSize: 13, color: '#334155', minWidth: 200 }}>
                <strong>{a.userName}</strong> — {a.detail}
              </span>
            </div>
          ))
        )}
      </Card>
    </PageWrapper>
  )
}
