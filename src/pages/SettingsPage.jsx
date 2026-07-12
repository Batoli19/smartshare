import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sun, Moon, MonitorSmartphone, KeyRound, Settings2, Blocks, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService, isDemoMode } from '../services/dataService'
import { getThemePreference, setThemePreference } from '../lib/theme'
import { PageWrapper, Panel, Button, Input, Avatar, Badge } from '../components/shared'

const themes = [
  { id: 'light', label: 'Light', hint: 'Bright frosted glass', icon: Sun },
  { id: 'dark', label: 'Dark', hint: 'Deep-ink glass for late sessions', icon: Moon },
  { id: 'system', label: 'System', hint: 'Follow this device', icon: MonitorSmartphone },
]

export default function SettingsPage() {
  const { user, isAdmin, updateProfile } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [theme, setTheme] = useState(getThemePreference())
  const [profile, setProfile] = useState({ name: user.name, title: user.title || '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [savingPw, setSavingPw] = useState(false)

  const pickTheme = (id) => {
    setTheme(id)
    setThemePreference(id)
  }

  const saveProfile = async () => {
    if (profile.name.trim().length < 2) return toast('Enter your name', 'error')
    setSavingProfile(true)
    try {
      await updateProfile({ name: profile.name.trim(), title: profile.title.trim() })
      toast('Profile saved', 'success')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  const savePassword = async () => {
    if (pw.next.length < 8) return toast('New password must be at least 8 characters', 'error')
    if (pw.next !== pw.confirm) return toast('New passwords do not match', 'error')
    if (isDemoMode && !pw.current) return toast('Enter your current password', 'error')
    setSavingPw(true)
    try {
      await dataService.changePassword(user.id, pw.current, pw.next)
      await dataService.logAudit({
        userId: user.id, userName: user.name, action: 'profile.password', detail: 'Changed their password',
      })
      setPw({ current: '', next: '', confirm: '' })
      toast('Password changed', 'success')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <PageWrapper>
      <div className="page-head">
        <div className="page-eyebrow">Preferences</div>
        <h1 className="page-title">Settings</h1>
        <p className="page-sub">How SmartShare looks and who you are in it. Changes apply immediately.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))', gap: 20, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Appearance */}
          <Panel>
            <h2 className="section-title" style={{ marginBottom: 6 }}>Appearance</h2>
            <p style={{ fontSize: 12.5, color: 'var(--ink-500)', marginBottom: 16, lineHeight: 1.6 }}>
              Pick a theme for this device.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {themes.map((t) => {
                const active = theme === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => pickTheme(t.id)}
                    style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                      padding: '18px 10px 14px', cursor: 'pointer',
                      borderRadius: 16, border: 'none', textAlign: 'center',
                      background: active ? 'var(--accent-100)' : 'var(--well)',
                      boxShadow: active ? '0 0 0 1.5px var(--accent-500)' : 'none',
                      color: 'var(--ink-900)',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    <t.icon size={20} strokeWidth={1.7} style={{ color: active ? 'var(--accent-600)' : 'var(--ink-400)' }} />
                    <span style={{ fontWeight: 650, fontSize: 13 }}>{t.label}</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-500)', lineHeight: 1.4 }}>{t.hint}</span>
                  </button>
                )
              })}
            </div>
          </Panel>

          {/* Password */}
          <Panel>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <KeyRound size={16} strokeWidth={1.9} style={{ color: 'var(--warn-700)' }} /> Password
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {isDemoMode && (
                <Input
                  label="Current password" type="password" value={pw.current}
                  onChange={(e) => setPw((f) => ({ ...f, current: e.target.value }))}
                  autoComplete="current-password"
                />
              )}
              <Input
                label="New password" type="password" value={pw.next}
                onChange={(e) => setPw((f) => ({ ...f, next: e.target.value }))}
                hint="At least 8 characters."
                autoComplete="new-password"
              />
              <Input
                label="Confirm new password" type="password" value={pw.confirm}
                onChange={(e) => setPw((f) => ({ ...f, confirm: e.target.value }))}
                autoComplete="new-password"
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button size="sm" loading={savingPw} onClick={savePassword}>Change password</Button>
              </div>
            </div>
          </Panel>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Profile */}
          <Panel>
            <h2 className="section-title" style={{ marginBottom: 16 }}>Profile</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
              <Avatar name={user.name} size={52} />
              <div>
                <div style={{ fontWeight: 650, fontSize: 15 }}>{user.name}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-500)', marginTop: 2 }}>{user.email}</div>
                <Badge color="blue" style={{ marginTop: 7, textTransform: 'capitalize' }}>{user.role}</Badge>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Input
                label="Full name" value={profile.name}
                onChange={(e) => setProfile((f) => ({ ...f, name: e.target.value }))}
              />
              <Input
                label="Role / organisation" value={profile.title}
                onChange={(e) => setProfile((f) => ({ ...f, title: e.target.value }))}
                placeholder="Head of Finance"
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button size="sm" loading={savingProfile} onClick={saveProfile}>Save profile</Button>
              </div>
            </div>
          </Panel>

          {/* Admin shortcuts */}
          {isAdmin && (
            <Panel>
              <h2 className="section-title" style={{ marginBottom: 6 }}>Workspace</h2>
              <p style={{ fontSize: 12.5, color: 'var(--ink-500)', marginBottom: 8, lineHeight: 1.6 }}>
                Organisation-wide controls live in their own consoles.
              </p>
              <div className="row row-hover" onClick={() => navigate('/admin')} style={{ padding: '13px 10px' }}>
                <span style={{ width: 36, height: 36, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-100)', color: 'var(--accent-700)', flexShrink: 0 }}>
                  <Settings2 size={16} strokeWidth={1.8} />
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 630, fontSize: 13.5 }}>Administration</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>Security policy, approvals, system health</div>
                </div>
                <ArrowRight size={15} strokeWidth={1.9} style={{ color: 'var(--ink-300)' }} />
              </div>
              <div className="row row-hover" onClick={() => navigate('/integrations')} style={{ padding: '13px 10px' }}>
                <span style={{ width: 36, height: 36, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--violet-100)', color: 'var(--violet-600)', flexShrink: 0 }}>
                  <Blocks size={16} strokeWidth={1.8} />
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 630, fontSize: 13.5 }}>Integrations</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>Email, Microsoft 365, DocuSign</div>
                </div>
                <ArrowRight size={15} strokeWidth={1.9} style={{ color: 'var(--ink-300)' }} />
              </div>
            </Panel>
          )}
        </div>
      </div>
    </PageWrapper>
  )
}
