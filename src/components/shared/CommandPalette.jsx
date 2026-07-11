import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Search, DoorOpen, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { dataService } from '../../services/dataService'
import FileIcon from './FileIcon'
import Spinner from './Spinner'

// Global Ctrl+K search across rooms, documents, folders and people.
export default function CommandPalette({ open, onClose, onOpen }) {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef(null)
  const debounce = useRef(null)

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open ? onClose() : onOpen()
      }
      if (e.key === 'Escape' && open) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, onOpen])

  useEffect(() => {
    if (open) {
      setQuery('')
      setResults(null)
      setCursor(0)
      setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    clearTimeout(debounce.current)
    if (!query.trim()) {
      setResults(null)
      return
    }
    setBusy(true)
    debounce.current = setTimeout(async () => {
      try {
        const r = await dataService.searchAll(query.trim(), user.id, isAdmin)
        setResults(r)
        setCursor(0)
      } catch {
        setResults({ rooms: [], items: [], users: [] })
      } finally {
        setBusy(false)
      }
    }, 180)
    return () => clearTimeout(debounce.current)
  }, [query, open, user?.id, isAdmin])

  const flat = useMemo(() => {
    if (!results) return []
    return [
      ...results.rooms.map((r) => ({ kind: 'room', data: r })),
      ...results.items.map((i) => ({ kind: 'item', data: i })),
      ...(isAdmin ? results.users.map((u) => ({ kind: 'user', data: u })) : []),
    ]
  }, [results, isAdmin])

  const go = (entry) => {
    onClose()
    if (entry.kind === 'room') navigate(`/rooms/${entry.data.id}`)
    if (entry.kind === 'item')
      entry.data.type === 'folder'
        ? navigate(`/rooms/${entry.data.roomId}?folder=${entry.data.id}`)
        : navigate(`/rooms/${entry.data.roomId}/view/${entry.data.id}`)
    if (entry.kind === 'user') navigate('/users')
  }

  const onInputKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, flat.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)) }
    if (e.key === 'Enter' && flat[cursor]) go(flat[cursor])
  }

  if (!open) return null

  const section = (label) => (
    <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-400)', padding: '12px 16px 6px' }}>
      {label}
    </div>
  )

  const rowStyle = (active) => ({
    display: 'flex', alignItems: 'center', gap: 12, width: '100%',
    border: 'none', cursor: 'pointer', textAlign: 'left',
    background: active ? 'rgba(61,102,230,0.09)' : 'transparent',
    borderRadius: 12, padding: '10px 14px', transition: 'background 0.12s ease',
  })

  let idx = -1

  return createPortal(
    <div
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, zIndex: 1200,
        background: 'rgba(30,38,60,0.3)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
        display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
        padding: '12vh 18px 18px', animation: 'fadeInSoft 0.15s ease both',
      }}
    >
      <div
        className="glass-strong anim-scale"
        style={{
          width: '100%', maxWidth: 620, borderRadius: 'var(--r-lg)', overflow: 'hidden',
          boxShadow: '0 0 0 1px var(--glass-edge), var(--shadow-pop)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px', borderBottom: '1px solid rgba(14,21,38,0.07)' }}>
          <Search size={17} strokeWidth={1.9} style={{ color: 'var(--ink-400)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Search rooms, documents, people…"
            style={{
              flex: 1, border: 'none', outline: 'none', background: 'transparent',
              fontSize: 15.5, color: 'var(--ink-900)',
            }}
          />
          {busy ? <Spinner size={15} /> : <span className="kbd">esc</span>}
        </div>

        <div style={{ maxHeight: '54vh', overflowY: 'auto', padding: 8 }}>
          {!results && (
            <div style={{ padding: '26px 16px', textAlign: 'center', color: 'var(--ink-400)', fontSize: 13 }}>
              Type to search across every room you have access to.
            </div>
          )}
          {results && flat.length === 0 && !busy && (
            <div style={{ padding: '26px 16px', textAlign: 'center', color: 'var(--ink-400)', fontSize: 13 }}>
              Nothing matches “{query}”.
            </div>
          )}

          {results?.rooms.length > 0 && section('Data rooms')}
          {results?.rooms.map((r) => {
            idx += 1
            const i = idx
            return (
              <button key={`r${r.id}`} style={rowStyle(cursor === i)} onMouseEnter={() => setCursor(i)} onClick={() => go({ kind: 'room', data: r })}>
                <span style={{ width: 34, height: 34, borderRadius: 11, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-100)', color: 'var(--accent-700)' }}>
                  <DoorOpen size={16} strokeWidth={1.8} />
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--ink-500)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflowe: 'ellipsis' }}>{r.description}</span>
                </span>
              </button>
            )
          })}

          {results?.items.length > 0 && section('Documents & folders')}
          {results?.items.map((it) => {
            idx += 1
            const i = idx
            return (
              <button key={`i${it.id}`} style={rowStyle(cursor === i)} onMouseEnter={() => setCursor(i)} onClick={() => go({ kind: 'item', data: it })}>
                <FileIcon mime={it.mime} name={it.name} folder={it.type === 'folder'} size={34} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--ink-500)' }}>{it.roomName}</span>
                </span>
              </button>
            )
          })}

          {isAdmin && results?.users.length > 0 && section('People')}
          {isAdmin &&
            results?.users.map((u) => {
              idx += 1
              const i = idx
              return (
                <button key={`u${u.id}`} style={rowStyle(cursor === i)} onMouseEnter={() => setCursor(i)} onClick={() => go({ kind: 'user', data: u })}>
                  <span style={{ width: 34, height: 34, borderRadius: 11, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--violet-100)', color: 'var(--violet-600)' }}>
                    <User size={16} strokeWidth={1.8} />
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 13.5 }}>{u.name}</span>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--ink-500)' }}>{u.email}</span>
                  </span>
                </button>
              )
            })}
        </div>
      </div>
    </div>,
    document.body
  )
}
