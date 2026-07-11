import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  ArcElement, Tooltip, Filler,
} from 'chart.js'
import { Line, Doughnut } from 'react-chartjs-2'
import { FileDown, TrendingUp, Eye, Download, FileText, Users } from 'lucide-react'
import { dataService } from '../services/dataService'
import { PageWrapper, Panel, Button, CenteredSpinner, Badge } from '../components/shared'
import { formatBytes } from '../utils/format'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Filler)

const mixPalette = ['#3d66e6', '#6d4fc4', '#0d8a63', '#c2762c', '#cf3f56', '#5b6787', '#2fa98c']
const mixLabels = {
  auth: 'Sign-ins', file: 'Documents', folder: 'Folders', room: 'Rooms',
  permission: 'Permissions', share: 'Share links', qa: 'Q&A', comment: 'Comments', integration: 'Integrations',
}

export default function ReportsPage() {
  const [stats, setStats] = useState(null)

  useEffect(() => { dataService.getStats().then(setStats) }, [])

  const exportCsv = async () => {
    const rows = await dataService.listAudit({ limit: 1000 })
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [
      'timestamp,user,action,room_id,detail',
      ...rows.map((r) => [r.ts, r.userName, r.action, r.roomId || '', r.detail].map(esc).join(',')),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `smartshare-activity-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  if (!stats) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const days = Object.keys(stats.activityByDay)
  const lineData = {
    labels: days.map((d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })),
    datasets: [{
      data: Object.values(stats.activityByDay),
      borderColor: '#3d66e6',
      borderWidth: 2.5,
      pointRadius: 0,
      pointHoverRadius: 5,
      pointHoverBackgroundColor: '#3d66e6',
      tension: 0.45,
      fill: true,
      backgroundColor: (ctx) => {
        const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, ctx.chart.height || 220)
        g.addColorStop(0, 'rgba(61,102,230,0.22)')
        g.addColorStop(1, 'rgba(61,102,230,0)')
        return g
      },
    }],
  }
  const lineOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { intersect: false, mode: 'index' } },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#8591ad', font: { size: 10.5 }, maxTicksLimit: 7 } },
      y: { beginAtZero: true, grid: { color: 'rgba(14,21,38,0.05)' }, ticks: { color: '#8591ad', font: { size: 10.5 }, precision: 0 }, border: { display: false } },
    },
  }

  const mixEntries = Object.entries(stats.actionCounts).sort((a, b) => b[1] - a[1])
  const doughnutData = {
    labels: mixEntries.map(([k]) => mixLabels[k] || k),
    datasets: [{
      data: mixEntries.map(([, v]) => v),
      backgroundColor: mixEntries.map((_, i) => mixPalette[i % mixPalette.length]),
      borderColor: 'rgba(255,255,255,0.9)',
      borderWidth: 2,
      hoverOffset: 6,
    }],
  }

  const kpis = [
    { label: 'Documents', value: stats.totalFiles, sub: formatBytes(stats.totalBytes), icon: FileText },
    { label: 'Views', value: stats.totalViews, sub: 'all time', icon: Eye },
    { label: 'Downloads', value: stats.totalDownloads, sub: 'all time', icon: Download },
    { label: 'Active people', value: stats.totalUsers, sub: `${stats.pendingUsers} pending`, icon: Users },
  ]

  return (
    <PageWrapper>
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap' }}>
        <div>
          <div className="page-eyebrow">Reporting</div>
          <h1 className="page-title">Reports</h1>
          <p className="page-sub">Usage, engagement and per-room posture — exportable for the record.</p>
        </div>
        <Button variant="secondary" icon={FileDown} onClick={exportCsv}>Export activity CSV</Button>
      </div>

      {/* KPI strip */}
      <Panel style={{ padding: 0, marginBottom: 22, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          {kpis.map((k, i) => (
            <div key={k.label} style={{ padding: '20px 24px', borderLeft: i > 0 ? '1px solid rgba(14,21,38,0.06)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--ink-500)', fontSize: 12.5, fontWeight: 600 }}>
                <k.icon size={14} strokeWidth={1.8} /> {k.label}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 560, marginTop: 6 }}>
                {k.value.toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-400)', marginTop: 2 }}>{k.sub}</div>
            </div>
          ))}
        </div>
      </Panel>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 20, marginBottom: 20 }}>
        <Panel style={{ gridColumn: 'span 1', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <TrendingUp size={16} strokeWidth={1.9} style={{ color: 'var(--accent-600)' }} />
            <h2 className="section-title">Activity — last 14 days</h2>
          </div>
          <div style={{ height: 220 }}>
            <Line data={lineData} options={lineOpts} />
          </div>
        </Panel>

        <Panel style={{ minWidth: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 16 }}>Activity mix</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
            <div style={{ width: 170, height: 170, flexShrink: 0 }}>
              <Doughnut data={doughnutData} options={{ plugins: { legend: { display: false } }, cutout: '68%' }} />
            </div>
            <div style={{ flex: 1, minWidth: 150, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {mixEntries.slice(0, 6).map(([k, v], i) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12.5 }}>
                  <span className="dot" style={{ background: mixPalette[i % mixPalette.length] }} />
                  <span style={{ color: 'var(--ink-700)', flex: 1 }}>{mixLabels[k] || k}</span>
                  <span style={{ fontWeight: 650 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 20 }}>
        {/* Per-room breakdown */}
        <Panel style={{ padding: '10px 8px' }}>
          <div style={{ padding: '10px 14px 8px' }}>
            <h2 className="section-title">Rooms</h2>
          </div>
          <div className="thead hide-mobile">
            <span style={{ flex: 1 }}>Room</span>
            <span style={{ width: 60, textAlign: 'right' }}>Docs</span>
            <span style={{ width: 60, textAlign: 'right' }}>Views</span>
            <span style={{ width: 70, textAlign: 'right' }}>People</span>
          </div>
          {stats.roomBreakdown.map((r) => (
            <Link key={r.id} to={`/rooms/${r.id}`} className="row row-hover" style={{ display: 'flex' }}>
              <span style={{ width: 9, height: 9, borderRadius: 3.5, background: r.color, flexShrink: 0 }} />
              <span style={{ flex: 1, fontWeight: 620, fontSize: 13.5, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {r.name}
                {r.openQuestions > 0 && <Badge color="violet" style={{ marginLeft: 8 }}>{r.openQuestions} open Q</Badge>}
              </span>
              <span style={{ width: 60, textAlign: 'right', fontSize: 13 }}>{r.files}</span>
              <span style={{ width: 60, textAlign: 'right', fontSize: 13 }}>{r.views}</span>
              <span style={{ width: 70, textAlign: 'right', fontSize: 13 }}>{r.members}</span>
            </Link>
          ))}
        </Panel>

        {/* Most viewed */}
        <Panel style={{ padding: '10px 8px' }}>
          <div style={{ padding: '10px 14px 8px' }}>
            <h2 className="section-title">Most viewed documents</h2>
          </div>
          {stats.topFiles.map((f, i) => (
            <Link key={f.id} to={`/rooms/${f.roomId}/view/${f.id}`} className="row row-hover" style={{ display: 'flex' }}>
              <span
                style={{
                  fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--ink-300)',
                  width: 26, flexShrink: 0,
                }}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <span style={{ flex: 1, fontWeight: 620, fontSize: 13.5, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {f.name}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: 'var(--ink-500)' }}>
                <Eye size={13} strokeWidth={1.8} /> {f.views}
              </span>
            </Link>
          ))}
        </Panel>
      </div>
    </PageWrapper>
  )
}
