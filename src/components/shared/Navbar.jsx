import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu as MenuIcon, X, Search, LogOut, Settings2, Blocks, ShieldCheck, DoorClosed, SlidersHorizontal } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { demoForced, exitDemo } from '../../services/dataService'
import Avatar from './Avatar'

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/rooms', label: 'Data Rooms' },
  { to: '/reports', label: 'Reports', adminOnly: true },
  { to: '/users', label: 'People', adminOnly: true },
  { to: '/audit', label: 'Audit', adminOnly: true },
]

export default function Navbar({ onSearch }) {
  const { user, isAdmin, logout, isDemoMode } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024)
  const profileRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    const onResize = () => setIsMobile(window.innerWidth <= 1024)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  useEffect(() => {
    const onClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  const visible = links.filter((l) => !l.adminOnly || isAdmin)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const menuItem = (label, Icon, onClick, danger) => (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 10, width: '100%',
        background: 'none', border: 'none', cursor: 'pointer',
        padding: '10px 14px', fontSize: 13, fontWeight: 550,
        color: danger ? 'var(--bad-600)' : 'var(--ink-700)',
        borderRadius: 12, transition: 'background 0.14s ease', textAlign: 'left',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = danger ? 'var(--bad-100)' : 'var(--well)')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
    >
      <Icon size={15} strokeWidth={1.8} /> {label}
    </button>
  )

  return (
    <nav
      style={{
        position: 'fixed',
        top: scrolled ? 12 : 20,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 900,
        width: isMobile ? 'calc(100% - 24px)' : 'auto',
        maxWidth: 'calc(100% - 24px)',
        background: 'var(--glass-bg-strong)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        border: '1px solid var(--glass-border)',
        boxShadow: '0 0 0 1px rgba(14,21,38,0.05), 0 16px 44px -18px rgba(14,21,38,0.22)',
        borderRadius: isMobile ? 26 : 999,
        padding: isMobile ? '9px 14px' : '7px 10px',
        transition: 'top 0.3s ease, background 0.3s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 4 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '4px 12px 4px 8px' }}>
          <span
            style={{
              width: 28, height: 28, borderRadius: 9, flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'linear-gradient(135deg, var(--accent-500), var(--accent-700))',
              boxShadow: '0 6px 14px -6px rgba(44,83,212,0.6), inset 0 1px 0 rgba(255,255,255,0.3)',
            }}
          >
            <ShieldCheck size={15} color="white" strokeWidth={2} />
          </span>
          <span
            style={{
              fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 16.5,
              letterSpacing: '-0.01em', color: 'var(--ink-900)',
            }}
          >
            SmartShare
          </span>
          {isDemoMode && (
            <span className="chip chip-amber" style={{ fontSize: 10, padding: '2px 8px' }}>
              DEMO
            </span>
          )}
        </Link>

        {!isMobile && user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {visible.map((l) => {
              const active = l.to === '/' ? location.pathname === '/' : location.pathname.startsWith(l.to)
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  style={{
                    fontSize: 13, fontWeight: 570, letterSpacing: '0.005em',
                    color: active ? 'var(--accent-700)' : 'var(--ink-700)',
                    background: active ? 'var(--accent-100)' : 'transparent',
                    borderRadius: 999, padding: '8px 15px',
                    transition: 'all 0.16s ease',
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'var(--well)' }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
                >
                  {l.label}
                </Link>
              )
            })}
          </div>
        )}

        <div style={{ flex: 1, minWidth: isMobile ? 0 : 14 }} />

        {user && (
          <button
            onClick={onSearch}
            aria-label="Search"
            style={{
              display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
              border: '1px solid var(--line)',
              background: 'var(--bubble)',
              borderRadius: 999, padding: isMobile ? 8 : '7px 13px',
              color: 'var(--ink-400)', fontSize: 12.5, fontWeight: 500,
              transition: 'all 0.16s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--well)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--bubble)')}
          >
            <Search size={14} strokeWidth={1.9} />
            {!isMobile && (
              <>
                Search everything
                <span className="kbd">Ctrl K</span>
              </>
            )}
          </button>
        )}

        {user ? (
          <div ref={profileRef} style={{ position: 'relative', marginLeft: 4 }}>
            <button
              onClick={() => setProfileOpen((o) => !o)}
              aria-label="Account menu"
              style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}
            >
              <Avatar name={user.name} size={33} />
            </button>
            {profileOpen && (
              <div
                className="glass-strong"
                style={{
                  position: 'absolute', right: 0, top: 44, minWidth: 240, padding: 8,
                  borderRadius: 'var(--r-md)', animation: 'dropIn 0.18s ease both',
                  boxShadow: '0 0 0 1px var(--glass-edge), var(--shadow-lift)',
                }}
              >
                <div style={{ padding: '10px 14px 12px', borderBottom: '1px solid var(--line)', marginBottom: 4 }}>
                  <div style={{ fontWeight: 650, fontSize: 14 }}>{user.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-500)', marginTop: 1 }}>{user.email}</div>
                  <span className="chip chip-blue" style={{ marginTop: 8, textTransform: 'capitalize' }}>{user.role}</span>
                </div>
                {menuItem('Settings', SlidersHorizontal, () => { setProfileOpen(false); navigate('/settings') })}
                {isAdmin && menuItem('Integrations', Blocks, () => { setProfileOpen(false); navigate('/integrations') })}
                {isAdmin && menuItem('Administration', Settings2, () => { setProfileOpen(false); navigate('/admin') })}
                {demoForced &&
                  menuItem('Exit demo workspace', DoorClosed, () => {
                    exitDemo()
                    window.location.href = '/login'
                  })}
                {menuItem('Sign out', LogOut, handleLogout, true)}
              </div>
            )}
          </div>
        ) : (
          <Link to="/login" className="btn btn-primary btn-sm">Sign in</Link>
        )}

        {isMobile && user && (
          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Menu"
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: 'var(--ink-900)', padding: 4 }}
          >
            {mobileOpen ? <X size={21} strokeWidth={1.9} /> : <MenuIcon size={21} strokeWidth={1.9} />}
          </button>
        )}
      </div>

      {isMobile && mobileOpen && user && (
        <div style={{ paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 3, animation: 'dropIn 0.22s ease both' }}>
          {visible.map((l) => {
            const active = l.to === '/' ? location.pathname === '/' : location.pathname.startsWith(l.to)
            return (
              <Link
                key={l.to}
                to={l.to}
                style={{
                  fontSize: 14, fontWeight: 560,
                  color: active ? 'var(--accent-700)' : 'var(--ink-700)',
                  background: active ? 'var(--accent-100)' : 'transparent',
                  borderRadius: 13, padding: '11px 15px',
                }}
              >
                {l.label}
              </Link>
            )
          })}
          {isAdmin && (
            <>
              <Link to="/integrations" style={{ fontSize: 14, fontWeight: 560, color: 'var(--ink-700)', padding: '11px 15px', borderRadius: 13 }}>
                Integrations
              </Link>
              <Link to="/admin" style={{ fontSize: 14, fontWeight: 560, color: 'var(--ink-700)', padding: '11px 15px', borderRadius: 13 }}>
                Administration
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
