import { useEffect, useState } from 'react'
import { SendHorizonal, Trash2, MessageSquareText } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dataService } from '../../services/dataService'
import { Drawer, Avatar, EmptyState, Spinner } from '../shared'
import { timeAgo } from '../../utils/format'

export default function CommentsDrawer({ item, room, onClose, onChanged }) {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const [comments, setComments] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!item) return
    setComments(null)
    dataService.listComments(item.id).then(setComments)
  }, [item])

  const send = async () => {
    if (!text.trim()) return
    setBusy(true)
    try {
      await dataService.addComment({
        itemId: item.id, roomId: room.id,
        userId: user.id, userName: user.name, text: text.trim(),
      })
      await dataService.logAudit({
        userId: user.id, userName: user.name, action: 'comment.add', roomId: room.id,
        detail: `Commented on "${item.name}"`,
      })
      setText('')
      setComments(await dataService.listComments(item.id))
      onChanged?.()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (c) => {
    await dataService.deleteComment(c.id)
    setComments(await dataService.listComments(item.id))
    onChanged?.()
  }

  return (
    <Drawer
      open={!!item}
      onClose={onClose}
      title="Comments"
      subtitle={item?.name}
      footer={
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder="Add a comment for the room…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
          />
          <button className="btn btn-primary btn-icon-only" onClick={send} disabled={busy || !text.trim()} aria-label="Send">
            {busy ? <Spinner size={15} light /> : <SendHorizonal size={16} strokeWidth={1.9} />}
          </button>
        </div>
      }
    >
      {!comments ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>
      ) : comments.length === 0 ? (
        <EmptyState
          compact
          icon={MessageSquareText}
          title="No comments yet"
          description="Start the discussion — everyone in the room can see it."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 6 }}>
          {comments.map((c) => (
            <div key={c.id} style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
              <Avatar name={c.userName} size={30} style={{ marginTop: 2 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 640, fontSize: 13 }}>{c.userName}</span>
                  <span style={{ fontSize: 11, color: 'var(--ink-400)' }}>{timeAgo(c.ts)}</span>
                </div>
                <div
                  style={{
                    marginTop: 5, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-700)',
                    background: 'rgba(255,255,255,0.65)', borderRadius: '4px 14px 14px 14px',
                    padding: '10px 13px', boxShadow: '0 0 0 1px rgba(14,21,38,0.05)',
                  }}
                >
                  {c.text}
                </div>
              </div>
              {(isAdmin || c.userId === user.id) && (
                <button
                  className="btn btn-ghost btn-icon-only"
                  aria-label="Delete comment"
                  onClick={() => remove(c)}
                  style={{ color: 'var(--ink-300)' }}
                >
                  <Trash2 size={14} strokeWidth={1.8} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Drawer>
  )
}
