import { useEffect, useState } from 'react'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Tooltip, Legend, Filler,
} from 'chart.js'
import { Line, Doughnut } from 'react-chartjs-2'
import { FileText, Eye, Download, HardDrive } from 'lucide-react'
import { dataService } from '../services/dataService'
import { PageWrapper, Card, KPICard, CenteredSpinner } from '../components/shared'
import { formatBytes } from '../utils/format'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler)

export default function AnalyticsPage() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    dataService.getStats().then(setStats)
  }, [])

  if (!stats) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const days = Object.keys(stats.activityByDay)
  const lineData = {
    labels: days.map((d) => new Date(d).toLocaleDateString('en-BW', { day: 'numeric', month: 'short' })),
    datasets: [
      {
        label: 'Platform events',
        data: days.map((d) => stats.activityByDay[d]),
        borderColor: '#1A3A6B',
        backgroundColor: 'rgba(26,58,107,0.08)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#1A3A6B',
      },
    ],
  }

  const actionLabels = Object.keys(stats.actionCounts)
  const doughnutData = {
    labels: actionLabels.map((l) => ({ auth: 'Sign-ins', file: 'File actions', permission: 'Permission changes', room: 'Room admin', folder: 'Folder actions', user: 'User admin' }[l] || l)),
    datasets: [
      {
        data: actionLabels.map((l) => stats.actionCounts[l]),
        backgroundColor: ['#1A3A6B', '#2A9D8F', '#F4A261', '#E63946', '#2E5FA3', '#0F6E56'],
        borderWidth: 0,
      },
    ],
  }

  return (
    <PageWrapper>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', marginBottom: 6 }}>
          Executive overview
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: 800, color: '#0b1f3a', letterSpacing: '-0.03em' }}>
          Analytics
        </h1>
        <p style={{ color: '#64748b', fontSize: 16, marginTop: 8 }}>
          Usage and security activity across all data rooms.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 32 }}>
        <KPICard icon={FileText} label="Documents" value={stats.totalFiles} color="blue" sub={`across ${stats.totalRooms} rooms`} />
        <KPICard icon={Eye} label="Document views" value={stats.totalViews} color="teal" sub="all time" />
        <KPICard icon={Download} label="Downloads" value={stats.totalDownloads} color="amber" sub="all time" />
        <KPICard icon={HardDrive} label="Storage used" value={formatBytes(stats.totalBytes)} color="red" sub={`${stats.totalUsers} users`} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24, marginBottom: 32 }}>
        <Card>
          <Card.Header><span style={{ fontWeight: 700, color: '#0f172a' }}>Activity — last 14 days</span></Card.Header>
          <Card.Body>
            <Line
              data={lineData}
              options={{
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                  y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } },
                  x: { grid: { display: false } },
                },
              }}
            />
          </Card.Body>
        </Card>
        <Card>
          <Card.Header><span style={{ fontWeight: 700, color: '#0f172a' }}>Activity by type</span></Card.Header>
          <Card.Body style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ maxWidth: 300, width: '100%' }}>
              <Doughnut
                data={doughnutData}
                options={{ plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } } }, cutout: '65%' }}
              />
            </div>
          </Card.Body>
        </Card>
      </div>

      <Card>
        <Card.Header><span style={{ fontWeight: 700, color: '#0f172a' }}>Most viewed documents</span></Card.Header>
        {stats.topFiles.map((f, i) => (
          <div
            key={f.id}
            style={{
              display: 'flex', alignItems: 'center', gap: 14, padding: '14px 24px',
              borderBottom: i < stats.topFiles.length - 1 ? '1px solid #f1f5f9' : 'none',
            }}
          >
            <span style={{ fontWeight: 800, color: '#94a3b8', width: 22, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {i + 1}
            </span>
            <FileText size={16} color="#64748b" />
            <span style={{ flex: 1, fontWeight: 600, fontSize: 14, color: '#0f172a' }}>{f.name}</span>
            <span style={{ fontSize: 13, color: '#64748b' }}>{f.views} views</span>
            <div style={{ width: 120, height: 6, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${(f.views / (stats.topFiles[0]?.views || 1)) * 100}%`,
                  height: '100%', background: '#1A3A6B', borderRadius: 999,
                }}
              />
            </div>
          </div>
        ))}
      </Card>
    </PageWrapper>
  )
}
