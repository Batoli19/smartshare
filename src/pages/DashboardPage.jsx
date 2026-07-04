import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderLock, FileText, Users, Eye, ArrowRight, History } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Card, KPICard, CenteredSpinner, EmptyState, Badge } from '../components/shared'
import { timeAgo, formatBytes } from '../utils/format'

const actionColor = {
  'auth': 'blue', 'file': 'green', 'permission': 'amber', 'room': 'gray', 'user': 'blue',
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const [rooms, setRooms] = useState(null)
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])

  useEffect(() => {
    dataService.listRooms(user.id, isAdmin).then(setRooms)
    dataService.getStats().then(setStats)
    dataService.listAudit({ limit: 8 }).then(setActivity)
  }, [user.id, isAdmin])

  if (!rooms || !stats) return <PageWrapper><CenteredSpinner /></PageWrapper>

  return (
    <PageWrapper>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', marginBottom: 6 }}>
          Dashboard
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: 800, color: '#0b1f3a', letterSpacing: '-0.03em' }}>
          Dumela, {user.name.split(' ')[0]} 👋
        </h1>
        <p style={{ color: '#64748b', fontSize: 16, marginTop: 8 }}>
          Here is what is happening across your secure data rooms.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 40 }}>
        <KPICard icon={FolderLock} label="Data rooms" value={rooms.length} color="blue" sub="You have access to" />
        <KPICard icon={FileText} label="Documents" value={stats.totalFiles} color="teal" sub={formatBytes(stats.totalBytes) + ' stored'} />
        <KPICard icon={Eye} label="Total views" value={stats.totalViews} color="amber" sub={`${stats.totalDownloads} downloads`} />
        <KPICard icon={Users} label="Users" value={stats.totalUsers} color="red" sub="Across the platform" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a' }}>Your data rooms</h2>
            <Link to="/rooms" style={{ fontSize: 13, fontWeight: 600, color: '#1A3A6B', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {rooms.length === 0 && (
              <Card><EmptyState title="No rooms yet" description="You have not been added to any data rooms." /></Card>
            )}
            {rooms.slice(0, 4).map((r) => (
              <Link key={r.id} to={`/rooms/${r.id}`}>
                <Card hover style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `${r.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <FolderLock size={20} color={r.color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{r.name}</div>
                    <div style={{ fontSize: 13, color: '#64748b' }}>
                      {r.fileCount} files · {r.memberCount} members
                    </div>
                  </div>
                  <ArrowRight size={16} color="#94a3b8" />
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a' }}>Recent activity</h2>
            {isAdmin && (
              <Link to="/audit" style={{ fontSize: 13, fontWeight: 600, color: '#1A3A6B', display: 'flex', alignItems: 'center', gap: 4 }}>
                Full audit trail <ArrowRight size={14} />
              </Link>
            )}
          </div>
          <Card>
            {activity.length === 0 ? (
              <EmptyState icon={History} title="No activity yet" />
            ) : (
              activity.map((a, i) => (
                <div
                  key={a.id}
                  style={{
                    padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12,
                    borderBottom: i < activity.length - 1 ? '1px solid #f1f5f9' : 'none',
                  }}
                >
                  <Badge color={actionColor[a.action.split('.')[0]] || 'gray'}>{a.action}</Badge>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <strong>{a.userName}</strong> — {a.detail}
                    </div>
                  </div>
                  <span style={{ fontSize: 12, color: '#94a3b8', flexShrink: 0 }}>{timeAgo(a.ts)}</span>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </PageWrapper>
  )
}
