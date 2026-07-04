import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, ShieldCheck, LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { initials } from '../../utils/format'

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/rooms', label: 'Data Rooms' },
  { to: '/analytics', label: 'Analytics', adminOnly: true },
  { to: '/users', label: 'Users', adminOnly: true },
  { to: '/audit', label: 'Audit Trail', adminOnly: true },
]

export default function Navbar() {
  const { user, isAdmin, logout, isDemoMode } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [scrollProgress, setScrollProgress] = useState(0)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024)
  const profileRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrollProgress(Math.min(window.scrollY / 180, 1))
    const onResize = () => setIsMobile(window.innerWidth <= 1024)
    window.addEventListener('scroll', onScroll)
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

  const bgAlpha = 1 - scrollProgress * 0.78
  const borderAlpha = 0.07 - scrollProgress * 0.03
  const shadowAlpha = 0.09 - scrollProgress * 0.04
  const visible = links.filter((l) => !l.adminOnly || isAdmin)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <nav
      style={{
        position: 'fixed',
        top: scrollProgress > 0.3 ? 14 : 22,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 900,
        width: isMobile ? 'calc(100% - 24px)' : 'auto',
        maxWidth: 'calc(100% - 24px)',
        background: `rgba(255,255,255,${bgAlpha})`,
        backdropFilter: 'blur(18px) saturate(180%)',
        WebkitBackdropFilter: 'blur(18px) saturate(180%)',
        border: `1px solid rgba(2,6,23,${borderAlpha})`,
        borderRadius: isMobile ? 28 : 999,
        boxShadow: `0 12px 40px rgba(2,6,23,${shadowAlpha})`,
        padding: isMobile ? '10px 16px' : '8px 12px',
        transition: 'top 0.3s ease, background 0.3s ease, box-shadow 0.3s ease',
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 6 }}>
        <Link
          to="/"
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 12px 4px 6px', fontWeight: 700 }}
        >
          <div
            style={{
              width: 30, height: 30, borderRadius: 9, background: '#1A3A6B',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <ShieldCheck size={17} color="white" />
          </div>
          <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 15, color: '#0b1f3a', letterSpacing: '-0.02em' }}>
            SmartShare
          </span>
          {isDemoMode && (
            <span style={{ fontSize: 10, fontWeight: 600, background: '#fefce8', color: '#854d0e', border: '1px solid #fef08a', borderRadius: 999, padding: '2px 8px' }}>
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
                    fontSize: 13, fontWeight: 500, letterSpacing: '0.01em',
                    color: active ? '#1A3A6B' : '#334155',
                    background: active ? '#D6E4F7' : 'transparent',
                    borderRadius: 999, padding: '8px 14px',
                    transition: 'all 0.18s ease',
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#f1f5f9' }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
                >
                  {l.label}
                </Link>
              )
            })}
          </div>
        )}

        <div style={{ flex: 1 }} />

        {user ? (
          <div ref={profileRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setProfileOpen((o) => !o)}
              style={{
                width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer',
                background: '#1A3A6B', color: 'white', fontWeight: 700, fontSize: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              {initials(user.name)}
            </button>
            {profileOpen && (
              <div
                style={{
                  position: 'absolute', right: 0, top: 44, background: 'white',
                  borderRadius: 20, boxShadow: '0 16px 48px rgba(0,0,0,0.12)',
                  border: '1px solid #e2e8f0', minWidth: 220, padding: 8,
                  animation: 'mobileNavDropIn 0.2s ease',
                }}
              >
                <div style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{user.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{user.email}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'capitalize', marginTop: 2 }}>{user.role}</div>
                </div>
                <button
                  onClick={handleLogout}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                    background: 'none', border: 'none', cursor: 'pointer',
                    padding: '10px 14px', fontSize: 13, fontWeight: 500, color: '#dc2626',
                    borderRadius: 12,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fef2f2')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            to="/login"
            style={{
              background: '#050505', color: 'white', borderRadius: 999,
              padding: '9px 18px', fontSize: 13, fontWeight: 600,
            }}
          >
            Sign in
          </Link>
        )}

        {isMobile && user && (
          <button
            onClick={() => setMobileOpen((o) => !o)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: '#0b1f3a', padding: 4 }}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        )}
      </div>

      {isMobile && mobileOpen && user && (
        <div style={{ paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 4, animation: 'mobileNavDropIn 0.25s ease' }}>
          {visible.map((l) => {
            const active = l.to === '/' ? location.pathname === '/' : location.pathname.startsWith(l.to)
            return (
              <Link
                key={l.to}
                to={l.to}
                style={{
                  fontSize: 14, fontWeight: 500,
                  color: active ? '#1A3A6B' : '#334155',
                  background: active ? '#D6E4F7' : 'transparent',
                  borderRadius: 14, padding: '10px 14px',
                }}
              >
                {l.label}
              </Link>
            )
          })}
        </div>
      )}
    </nav>
  )
}
