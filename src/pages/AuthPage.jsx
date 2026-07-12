import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, User, Briefcase, ShieldCheck, Fingerprint, KeyRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { unlockDemo, demoForced } from '../services/dataService'
import { Button, Input } from '../components/shared'
import { validateEmail } from '../utils/format'

const assurances = [
  { title: 'Watermarked viewing', text: 'Every page a guest sees carries their own identity — name, email, timestamp.' },
  { title: 'Permissions per person, per room', text: 'View, download and upload rights are granted individually and revoked instantly.' },
  { title: 'A complete audit trail', text: 'Every sign-in, view, download and change is recorded and exportable.' },
  { title: 'Encrypted at rest', text: 'Documents are stored encrypted with AES-256 and served over TLS.' },
]

export default function AuthPage() {
  const { login, register, isDemoMode } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [mode, setMode] = useState(location.pathname === '/register' ? 'register' : 'login')
  const [form, setForm] = useState({ name: '', title: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [pendingNotice, setPendingNotice] = useState(null) // 'approval' | 'confirm' | null
  // Demo sandbox is gated: personas stay hidden until the access code is
  // entered (skipped when this session already unlocked it).
  const [demoOk, setDemoOk] = useState(demoForced)
  const [demoCode, setDemoCode] = useState('')
  const [demoGateOpen, setDemoGateOpen] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const passwordStrength = (() => {
    const p = form.password
    if (!p) return null
    let score = 0
    if (p.length >= 8) score++
    if (p.length >= 12) score++
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++
    if (/\d/.test(p) || /[^A-Za-z0-9]/.test(p)) score++
    return score // 0..4
  })()

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (mode === 'register' && form.name.trim().length < 2) errs.name = 'Enter your full name'
    if (!validateEmail(form.email)) errs.email = 'Enter a valid email address'
    if (!form.password) errs.password = 'Password is required'
    if (mode === 'register' && form.password.length < 8) errs.password = 'Use at least 8 characters'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      if (mode === 'login') {
        await login(form.email, form.password)
        navigate(location.state?.from || '/', { replace: true })
      } else {
        const { pending, reason } = await register({
          name: form.name.trim(),
          title: form.title.trim(),
          email: form.email.trim(),
          password: form.password,
        })
        if (pending) {
          setPendingNotice(reason || 'approval')
        } else {
          toast('Welcome to SmartShare', 'success')
          navigate('/', { replace: true })
        }
      }
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const demoLogin = async (demoEmail) => {
    setLoading(true)
    try {
      await login(demoEmail, 'demo1234')
      navigate('/', { replace: true })
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (m) => {
    setMode(m)
    setErrors({})
    setPendingNotice(null)
  }

  const strengthColors = ['var(--bad-600)', 'var(--warn-700)', 'var(--warn-700)', 'var(--good-600)', 'var(--good-600)']
  const strengthLabels = ['Too short', 'Weak', 'Fair', 'Strong', 'Very strong']

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <div className="aurora" aria-hidden>
        <span className="blob" />
      </div>

      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(430px, 100%), 1fr))',
          alignItems: 'center',
          maxWidth: 1240,
          margin: '0 auto',
          padding: 'clamp(24px, 4vw, 56px)',
          gap: 'clamp(32px, 5vw, 72px)',
        }}
      >
        {/* Brand story */}
        <div className="anim-fade">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 34 }}>
            <span
              style={{
                width: 38, height: 38, borderRadius: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'linear-gradient(135deg, var(--accent-500), var(--accent-700))',
                boxShadow: '0 10px 22px -8px rgba(44,83,212,0.6), inset 0 1px 0 rgba(255,255,255,0.3)',
              }}
            >
              <ShieldCheck size={20} color="white" strokeWidth={2} />
            </span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 23, letterSpacing: '-0.01em' }}>
              SmartShare
            </span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 540,
              fontSize: 'clamp(2.4rem, 4.6vw, 3.6rem)',
              lineHeight: 1.06,
              letterSpacing: '-0.015em',
              fontVariationSettings: "'opsz' 60, 'SOFT' 30, 'WONK' 0",
            }}
          >
            The data room
            <br />
            your deal deserves.
          </h1>
          <p style={{ color: 'var(--ink-500)', fontSize: 16.5, lineHeight: 1.75, maxWidth: 470, marginTop: 20 }}>
            Share sensitive documents with exactly the right people — watermarked, permissioned,
            encrypted, and audited down to the last glance.
          </p>

          <div style={{ marginTop: 38, maxWidth: 470 }}>
            {assurances.map((a, i) => (
              <div
                key={a.title}
                style={{
                  padding: '16px 2px',
                  borderTop: i === 0 ? 'none' : '1px solid rgba(14,21,38,0.08)',
                  display: 'flex', gap: 16, alignItems: 'baseline',
                }}
              >
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--accent-600)', flexShrink: 0, width: 24 }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <div style={{ fontWeight: 630, fontSize: 14.5 }}>{a.title}</div>
                  <div style={{ color: 'var(--ink-500)', fontSize: 13.5, lineHeight: 1.6, marginTop: 3 }}>{a.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Auth panel */}
        <div className="glass anim-scale" style={{ padding: 'clamp(28px, 3.4vw, 44px)', borderRadius: 'var(--r-xl)', maxWidth: 500, width: '100%', justifySelf: 'center' }}>
          {pendingNotice ? (
            <div style={{ textAlign: 'center', padding: '28px 6px' }}>
              <span
                style={{
                  width: 58, height: 58, borderRadius: 20, margin: '0 auto 18px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'var(--accent-100)', color: 'var(--accent-700)',
                }}
              >
                <Fingerprint size={26} strokeWidth={1.6} />
              </span>
              <h2 style={{ fontSize: 21, fontWeight: 650 }}>
                {pendingNotice === 'confirm' ? 'Confirm your email' : 'Request received'}
              </h2>
              <p style={{ color: 'var(--ink-500)', fontSize: 14, lineHeight: 1.7, marginTop: 10 }}>
                {pendingNotice === 'confirm'
                  ? 'We sent a confirmation link to your inbox. Click it, then sign in here. If administrator approval is also required, an admin will clear you after that.'
                  : "Your access request is with the administrators. You'll be able to sign in as soon as it's approved — this keeps the data room invitation-grade secure."}
              </p>
              <Button variant="secondary" style={{ marginTop: 22 }} onClick={() => switchMode('login')}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <div className="tabs" style={{ marginBottom: 26, width: '100%', display: 'flex' }}>
                <button className={mode === 'login' ? 'tab active' : 'tab'} style={{ flex: 1, justifyContent: 'center' }} onClick={() => switchMode('login')}>
                  Sign in
                </button>
                <button className={mode === 'register' ? 'tab active' : 'tab'} style={{ flex: 1, justifyContent: 'center' }} onClick={() => switchMode('register')}>
                  Create account
                </button>
              </div>

              <h2 style={{ fontSize: 22, fontWeight: 650, letterSpacing: '-0.02em' }}>
                {mode === 'login' ? 'Welcome back' : 'Request access'}
              </h2>
              <p style={{ color: 'var(--ink-500)', fontSize: 13.5, marginTop: 6, marginBottom: 24, lineHeight: 1.6 }}>
                {mode === 'login'
                  ? 'Sign in to your secure workspace.'
                  : 'New accounts are reviewed by an administrator before activation.'}
              </p>

              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {mode === 'register' && (
                  <>
                    <Input label="Full name" icon={User} value={form.name} onChange={set('name')} error={errors.name} placeholder="Naledi Kgosi" autoComplete="name" />
                    <Input label="Role / organisation (optional)" icon={Briefcase} value={form.title} onChange={set('title')} placeholder="External Counsel — Phiri & Partners" />
                  </>
                )}
                <Input label="Email address" icon={Mail} type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="you@company.com" autoComplete="email" />
                <div>
                  <Input
                    label="Password" icon={Lock} type="password" value={form.password} onChange={set('password')}
                    error={errors.password} placeholder="••••••••"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  {mode === 'register' && passwordStrength != null && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 9 }}>
                      <div style={{ flex: 1, display: 'flex', gap: 4 }}>
                        {[0, 1, 2, 3].map((i) => (
                          <span
                            key={i}
                            style={{
                              flex: 1, height: 3.5, borderRadius: 99,
                              background: i < passwordStrength ? strengthColors[passwordStrength] : 'rgba(14,21,38,0.1)',
                              transition: 'background 0.25s ease',
                            }}
                          />
                        ))}
                      </div>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: strengthColors[passwordStrength] }}>
                        {strengthLabels[passwordStrength]}
                      </span>
                    </div>
                  )}
                </div>
                <Button type="submit" loading={loading} fullWidth size="lg" style={{ marginTop: 6 }}>
                  {mode === 'login' ? 'Sign in securely' : 'Request access'}
                </Button>
              </form>

              {isDemoMode && mode === 'login' && (
                <div style={{ marginTop: 24, borderTop: '1px solid rgba(14,21,38,0.07)', paddingTop: 20 }}>
                  {demoOk ? (
                    <>
                      <div style={{ fontSize: 12, color: 'var(--ink-400)', marginBottom: 12, textAlign: 'center' }}>
                        Demo workspace unlocked — enter as
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <Button variant="secondary" size="sm" onClick={() => demoLogin('admin@smartshare.demo')}>Administrator</Button>
                        <Button variant="ghost" size="sm" onClick={() => demoLogin('thabo@smartshare.demo')}>Contributor</Button>
                        <Button variant="ghost" size="sm" onClick={() => demoLogin('lesego@smartshare.demo')}>View-only guest</Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: 12, color: 'var(--ink-400)', marginBottom: 12, textAlign: 'center' }}>
                        Guided demo — requires an access code
                      </div>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                        <span className="input-wrap" style={{ maxWidth: 220 }}>
                          <span className="input-icon"><KeyRound size={15} strokeWidth={1.8} /></span>
                          <input
                            className="input has-icon"
                            placeholder="Demo access code"
                            value={demoCode}
                            onChange={(e) => setDemoCode(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                unlockDemo(demoCode) ? setDemoOk(true) : toast('That access code is not valid', 'error')
                              }
                            }}
                          />
                        </span>
                        <Button
                          variant="secondary" size="sm"
                          onClick={() => (unlockDemo(demoCode) ? setDemoOk(true) : toast('That access code is not valid', 'error'))}
                        >
                          Unlock
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {!isDemoMode && mode === 'login' && (
                <div style={{ marginTop: 22, borderTop: '1px solid rgba(14,21,38,0.07)', paddingTop: 16, textAlign: 'center' }}>
                  {demoGateOpen ? (
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                      <span className="input-wrap" style={{ maxWidth: 220 }}>
                        <span className="input-icon"><KeyRound size={15} strokeWidth={1.8} /></span>
                        <input
                          className="input has-icon"
                          placeholder="Demo access code"
                          autoFocus
                          value={demoCode}
                          onChange={(e) => setDemoCode(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              if (unlockDemo(demoCode)) window.location.reload()
                              else toast('That access code is not valid', 'error')
                            }
                          }}
                        />
                      </span>
                      <Button
                        variant="secondary" size="sm"
                        onClick={() => {
                          if (unlockDemo(demoCode)) window.location.reload()
                          else toast('That access code is not valid', 'error')
                        }}
                      >
                        Unlock
                      </Button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDemoGateOpen(true)}
                      style={{
                        border: 'none', background: 'none', cursor: 'pointer',
                        fontSize: 12, color: 'var(--ink-400)', fontWeight: 550,
                      }}
                    >
                      Partner walkthrough? Enter demo access code
                    </button>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 22, fontSize: 12, color: 'var(--ink-400)' }}>
                <Lock size={11.5} strokeWidth={2} />
                AES-256 at rest · TLS in transit · role-based access · fully audited
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
