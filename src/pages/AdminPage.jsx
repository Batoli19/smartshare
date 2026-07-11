import { useEffect, useState } from 'react'
import { Settings2, ShieldCheck, Activity, RefreshCcw, Database } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService, isDemoMode } from '../services/dataService'
import { PageWrapper, Panel, Button, Input, Toggle, Badge, CenteredSpinner, Modal } from '../components/shared'
import { formatBytes } from '../utils/format'

export default function AdminPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [settings, setSettings] = useState(null)
  const [stats, setStats] = useState(null)
  const [orgName, setOrgName] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)

  const load = async () => {
    const [s, st] = await Promise.all([dataService.getSettings(), dataService.getStats()])
    setSettings(s)
    setOrgName(s.orgName)
    setStats(st)
  }
  useEffect(() => { load() }, [])

  const audit = (detail) =>
    dataService.logAudit({ userId: user.id, userName: user.name, action: 'admin.settings', detail })

  const patch = async (changes, message) => {
    const next = await dataService.updateSettings(changes)
    setSettings(next)
    if (message) await audit(message)
  }

  const saveOrgName = async () => {
    if (orgName.trim().length < 2) return toast('Workspace name is too short', 'error')
    await patch({ orgName: orgName.trim() }, `Renamed workspace to "${orgName.trim()}"`)
    toast('Workspace name saved', 'success')
  }

  const resetDemo = async () => {
    setResetting(true)
    await dataService.resetDemo()
    window.location.href = '/login'
  }

  if (!settings || !stats) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const policyRow = (title, text, control) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '15px 0', borderTop: '1px solid rgba(14,21,38,0.06)' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 630, fontSize: 14 }}>{title}</div>
        <div style={{ fontSize: 12.5, color: 'var(--ink-500)', marginTop: 3, lineHeight: 1.55 }}>{text}</div>
      </div>
      {control}
    </div>
  )

  return (
    <PageWrapper>
      <div className="page-head">
        <div className="page-eyebrow">Administration</div>
        <h1 className="page-title">Workspace administration</h1>
        <p className="page-sub">Organisation-wide configuration, security policy and system health.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))', gap: 20, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* org */}
          <Panel>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <Settings2 size={16} strokeWidth={1.9} style={{ color: 'var(--accent-600)' }} /> Organisation
            </h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <Input label="Workspace name" value={orgName} onChange={(e) => setOrgName(e.target.value)} style={{ flex: 1 }} />
              <Button size="sm" onClick={saveOrgName} style={{ marginBottom: 2 }}>Save</Button>
            </div>
          </Panel>

          {/* security policy */}
          <Panel>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <ShieldCheck size={16} strokeWidth={1.9} style={{ color: 'var(--good-600)' }} /> Security policy
            </h2>
            {policyRow(
              'Approve new registrations',
              'Self-registered accounts wait for an administrator before they can sign in.',
              <Toggle on={settings.requireApproval} onChange={(v) => patch({ requireApproval: v }, `${v ? 'Enabled' : 'Disabled'} registration approval`)} label="Approval" />
            )}
            {policyRow(
              'Watermark new rooms by default',
              'Rooms are created with identity watermarking already on.',
              <Toggle on={settings.watermarkDefault} onChange={(v) => patch({ watermarkDefault: v }, `${v ? 'Enabled' : 'Disabled'} default watermarking`)} label="Watermark default" />
            )}
            {policyRow(
              'Email notifications',
              'Workspace-wide master switch for all notification email.',
              <Toggle on={settings.emailNotifications} onChange={(v) => patch({ emailNotifications: v }, `${v ? 'Enabled' : 'Disabled'} email notifications`)} label="Email notifications" />
            )}
            {policyRow(
              'Minimum password length',
              'Applies to new registrations and password changes.',
              <select
                className="input" style={{ width: 90, padding: '8px 11px' }}
                value={settings.passwordMinLength}
                onChange={(e) => patch({ passwordMinLength: Number(e.target.value) }, `Set minimum password length to ${e.target.value}`)}
              >
                {[8, 10, 12, 14, 16].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            )}
            {policyRow(
              'Session timeout',
              'Idle sessions are signed out after this long.',
              <select
                className="input" style={{ width: 120, padding: '8px 11px' }}
                value={settings.sessionTimeoutMins}
                onChange={(e) => patch({ sessionTimeoutMins: Number(e.target.value) }, `Set session timeout to ${e.target.value} minutes`)}
              >
                {[15, 30, 60, 120, 480].map((n) => <option key={n} value={n}>{n} min</option>)}
              </select>
            )}
          </Panel>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* monitoring */}
          <Panel>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Activity size={16} strokeWidth={1.9} style={{ color: 'var(--violet-600)' }} /> System health
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              {[
                ['Backend', isDemoMode ? 'Demo (local, encrypted)' : 'Supabase cloud'],
                ['Storage used', formatBytes(stats.totalBytes)],
                ['Documents', stats.totalFiles],
                ['Active rooms', stats.totalRooms],
                ['Active people', stats.totalUsers],
                ['Active share links', stats.activeShares],
              ].map(([k, v]) => (
                <div key={k} style={{ padding: '11px 4px' }}>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-400)', fontWeight: 600 }}>{k}</div>
                  <div style={{ fontSize: 15, fontWeight: 650, marginTop: 3 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, borderTop: '1px solid rgba(14,21,38,0.06)', paddingTop: 14 }}>
              <Badge color="green" dot>Encryption at rest active</Badge>
              <Badge color="green" dot>Audit trail recording</Badge>
            </div>
          </Panel>

          {/* data */}
          <Panel>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Database size={16} strokeWidth={1.9} style={{ color: 'var(--warn-700)' }} /> Data
            </h2>
            {isDemoMode ? (
              <>
                <p style={{ fontSize: 13, color: 'var(--ink-500)', lineHeight: 1.65 }}>
                  This workspace runs in demo mode: everything lives encrypted in this browser.
                  Reset returns it to the seeded pitch state — useful before a demo.
                </p>
                <Button variant="danger" size="sm" icon={RefreshCcw} style={{ marginTop: 14 }} onClick={() => setResetOpen(true)}>
                  Reset demo workspace
                </Button>
              </>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--ink-500)', lineHeight: 1.65 }}>
                Connected to Supabase. Backups and point-in-time recovery are managed in the
                Supabase dashboard.
              </p>
            )}
          </Panel>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset the demo workspace?"
        subtitle="Everything you changed — uploads, rooms, people, settings — returns to the seeded state. You'll be signed out."
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>Keep my changes</Button>
            <Button variant="danger" loading={resetting} onClick={resetDemo}>Reset workspace</Button>
          </>
        }
      />
    </PageWrapper>
  )
}
