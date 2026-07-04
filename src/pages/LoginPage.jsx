import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, ShieldCheck, FileLock2, Eye, History } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Button, Input } from '../components/shared'
import { validateEmail } from '../utils/format'

const features = [
  { icon: FileLock2, title: 'Granular permissions', text: 'Decide per person who can view, download or upload — per room.' },
  { icon: Eye, title: 'Watermarked viewing', text: 'Documents open in a secure viewer stamped with the viewer’s identity.' },
  { icon: History, title: 'Complete audit trail', text: 'Every view, download and change is recorded and reportable.' },
]

export default function LoginPage() {
  const { login, isDemoMode } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!validateEmail(email)) errs.email = 'Enter a valid email address'
    if (!password) errs.password = 'Password is required'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    try {
      await login(email, password)
      navigate(location.state?.from || '/', { replace: true })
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

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))' }}>
      {/* Left hero panel */}
      <div
        style={{
          background: 'radial-gradient(circle at 20% 20%, rgba(46,95,163,0.5), transparent 50%), linear-gradient(160deg, #0b1f3a 0%, #050505 100%)',
          padding: 'clamp(32px, 6vw, 80px)',
          display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 32,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: '#1A3A6B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={22} color="white" />
            </div>
            <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 22, color: 'white', letterSpacing: '-0.02em' }}>
              SmartShare
            </span>
          </div>
          <h1
            style={{
              color: 'white', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1,
              fontSize: 'clamp(2.2rem, 4vw, 3.4rem)', margin: 0,
            }}
          >
            Your data room.
            <br />
            <span style={{ color: '#D6E4F7' }}>In-house. In control.</span>
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 17, lineHeight: 1.75, maxWidth: 460, marginTop: 18 }}>
            A secure virtual data room prototype — everything the outsourced platform does,
            without the licence bill.
          </p>
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
            backdropFilter: 'blur(14px)', borderRadius: 24, padding: 28,
            display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 480,
          }}
        >
          {features.map((f) => (
            <div key={f.title} style={{ display: 'flex', gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(214,228,247,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <f.icon size={19} color="#D6E4F7" />
              </div>
              <div>
                <div style={{ color: 'white', fontWeight: 700, fontSize: 14 }}>{f.title}</div>
                <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13, lineHeight: 1.6 }}>{f.text}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(24px, 5vw, 64px)' }}>
        <div
          style={{
            background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(14px)',
            borderRadius: 30, border: '1px solid #e2e8f0',
            boxShadow: '0 32px 70px rgba(2,6,23,0.08)',
            padding: 'clamp(28px, 4vw, 48px)', width: '100%', maxWidth: 460,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', marginBottom: 8 }}>
            Welcome back
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 800, color: '#0b1f3a', letterSpacing: '-0.03em', marginBottom: 28 }}>
            Sign in to SmartShare
          </h2>

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <Input
              label="Email address" icon={Mail} type="email" value={email}
              onChange={(e) => setEmail(e.target.value)} error={errors.email}
              placeholder="you@company.com"
            />
            <Input
              label="Password" icon={Lock} type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} error={errors.password}
              placeholder="••••••••"
            />
            <Button
              type="submit" loading={loading} fullWidth size="lg"
              style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1a3a6b 100%)',
                boxShadow: '0 16px 32px rgba(26,58,107,0.28)',
                borderRadius: 16,
              }}
            >
              Sign in
            </Button>
          </form>

          {isDemoMode && (
            <div style={{ marginTop: 24, borderTop: '1px solid #f1f5f9', paddingTop: 20 }}>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12, textAlign: 'center' }}>
                Demo mode — one-click sign in
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Button variant="secondary" size="sm" onClick={() => demoLogin('admin@smartshare.demo')}>
                  Admin demo
                </Button>
                <Button variant="ghost" size="sm" onClick={() => demoLogin('thabo@smartshare.demo')}>
                  Contributor demo
                </Button>
                <Button variant="ghost" size="sm" onClick={() => demoLogin('lesego@smartshare.demo')}>
                  Viewer demo
                </Button>
              </div>
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 22, fontSize: 12, color: '#94a3b8' }}>
            🔒 SSL secured · role-based access · fully audited
          </div>
        </div>
      </div>
    </div>
  )
}
