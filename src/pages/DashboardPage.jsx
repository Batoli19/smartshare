import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, DoorOpen, FileText, Eye, Link2, UserCheck, MessagesSquare } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Panel, Badge, CenteredSpinner, EmptyState, Avatar } from '../components/shared'
import { timeAgo, formatBytes } from '../utils/format'

const actionColors = {
  auth: 'var(--ink-400)',
  file: 'var(--accent-600)',
  room: 'var(--violet-600)',
  permission: 'var(--warn-700)',
  share: 'var(--good-600)',
  qa: 'var(--violet-600)',
  comment: 'var(--accent-600)',
  integration: 'var(--good-600)',
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState(null)
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [r, s, a] = await Promise.all([
        dataService.listRooms(user.id, isAdmin),
        isAdmin ? dataService.getStats() : Promise.resolve(null),
        dataService.listAudit({ limit: 9 }),
      ])
      if (!cancelled) {
        setRooms(r)
        setStats(s)
        setActivity(a)
      }
    }
    load()
    return () => { cancelled = true }
  }, [user.id, isAdmin])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = user.name.split(' ')[0]

  if (!rooms) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const statItems = stats
    ? [
        { label: 'Documents', value: stats.totalFiles, icon: FileText, sub: formatBytes(stats.totalBytes) },
        { label: 'Data rooms', value: stats.totalRooms, icon: DoorOpen, sub: `${stats.totalUsers} active people` },
        { label: 'Document views', value: stats.totalViews, icon: Eye, sub: `${stats.totalDownloads} downloads` },
        { label: 'Active share links', value: stats.activeShares, icon: Link2, sub: `${stats.openQuestions} open questions` },
      ]
    : null

  return (
    <PageWrapper>
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap' }}>
        <div>
          <div className="page-eyebrow">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="page-title">{greeting}, {firstName}.</h1>
          <p className="page-sub">
            {isAdmin
              ? 'Here is what is moving across your data rooms.'
              : 'Here are the rooms you have access to and what changed recently.'}
          </p>
        </div>
        <Link to="/rooms" className="btn btn-secondary">
          All data rooms <ArrowRight size={15} strokeWidth={1.9} />
        </Link>
      </div>

      {isAdmin && stats?.pendingUsers > 0 && (
        <Panel
          strong
          className="anim-fade"
          style={{
            display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
            padding: '16px 22px', marginBottom: 22,
            boxShadow: '0 0 0 1px rgba(61,102,230,0.25), var(--shadow-soft)',
          }}
        >
          <span style={{ width: 38, height: 38, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-100)', color: 'var(--accent-700)', flexShrink: 0 }}>
            <UserCheck size={18} strokeWidth={1.8} />
          </span>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontWeight: 650, fontSize: 14 }}>
              {stats.pendingUsers} access {stats.pendingUsers === 1 ? 'request' : 'requests'} awaiting your approval
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-500)', marginTop: 2 }}>
              New registrations stay outside every room until you approve them.
            </div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/users')}>Review requests</button>
        </Panel>
      )}

      {statItems && (
        <Panel className="anim-fade" style={{ padding: 0, marginBottom: 26, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
            {statItems.map((s, i) => (
              <div
                key={s.label}
                style={{
                  padding: '22px 24px',
                  borderLeft: i > 0 ? '1px solid rgba(14,21,38,0.06)' : 'none',
                  display: 'flex', flexDirection: 'column', gap: 3,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-500)', fontSize: 12.5, fontWeight: 600 }}>
                  <s.icon size={14} strokeWidth={1.8} /> {s.label}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 560, letterSpacing: '-0.01em', marginTop: 4 }}>
                  {s.value.toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-400)' }}>{s.sub}</div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 22, alignItems: 'start' }}>
        {/* Rooms quick access */}
        <Panel style={{ padding: '10px 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px 8px' }}>
            <h2 className="section-title">Your data rooms</h2>
            <Badge color="glass">{rooms.length}</Badge>
          </div>
          {rooms.length === 0 ? (
            <EmptyState
              compact
              icon={DoorOpen}
              title="No rooms yet"
              description={isAdmin ? 'Create your first secure room to start sharing.' : 'You have not been added to any rooms yet.'}
            />
          ) : (
            <div className="stagger">
              {rooms.slice(0, 5).map((r) => (
                <div key={r.id} className="row row-hover" onClick={() => navigate(`/rooms/${r.id}`)}>
                  <span style={{ width: 10, height: 10, borderRadius: 4, background: r.color, flexShrink: 0, boxShadow: `0 0 0 4px ${r.color}22` }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 620, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-500)', marginTop: 1 }}>
                      {r.fileCount} {r.fileCount === 1 ? 'document' : 'documents'} · {r.memberCount} {r.memberCount === 1 ? 'person' : 'people'}
                    </div>
                  </div>
                  {r.openQuestions > 0 && (
                    <Badge color="violet"><MessagesSquare size={11} strokeWidth={2} /> {r.openQuestions}</Badge>
                  )}
                  <ArrowRight size={15} strokeWidth={1.9} style={{ color: 'var(--ink-300)', flexShrink: 0 }} />
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Recent activity */}
        <Panel style={{ padding: '10px 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px 8px' }}>
            <h2 className="section-title">Recent activity</h2>
            {isAdmin && (
              <Link to="/audit" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent-600)' }}>
                Full audit trail
              </Link>
            )}
          </div>
          {!activity || activity.length === 0 ? (
            <EmptyState compact icon={Eye} title="Quiet so far" description="Activity will appear here as people work." />
          ) : (
            <div className="stagger">
              {activity.map((a) => (
                <div key={a.id} className="row" style={{ alignItems: 'flex-start' }}>
                  <Avatar name={a.userName} size={30} style={{ marginTop: 2 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                      <span style={{ fontWeight: 630 }}>{a.userName}</span>{' '}
                      <span style={{ color: 'var(--ink-500)' }}>{a.detail}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
                      <span className="dot" style={{ background: actionColors[a.action.split('.')[0]] || 'var(--ink-300)' }} />
                      <span style={{ fontSize: 11.5, color: 'var(--ink-400)' }}>{timeAgo(a.ts)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </PageWrapper>
  )
}
