import { useEffect, useState } from 'react'
import { MessagesSquare, SendHorizonal, CornerDownRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dataService } from '../../services/dataService'
import { Panel, Button, Avatar, Badge, EmptyState, CenteredSpinner, Input } from '../shared'
import { timeAgo } from '../../utils/format'

// Structured Q&A: the channel buyers and counsel actually use in a deal.
export default function QATab({ room, perms, onChanged }) {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const [questions, setQuestions] = useState(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [answering, setAnswering] = useState(null) // question id
  const [answerText, setAnswerText] = useState('')

  const load = async () => setQuestions(await dataService.listQuestions(room.id))
  useEffect(() => { load() }, [room.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const ask = async () => {
    if (draft.trim().length < 5) return toast('Write the question first', 'error')
    setBusy(true)
    try {
      await dataService.askQuestion({ roomId: room.id, userId: user.id, userName: user.name, text: draft.trim() })
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'qa.ask', roomId: room.id, detail: `Asked a question in ${room.name}` })
      setDraft('')
      await load()
      onChanged?.()
    } finally {
      setBusy(false)
    }
  }

  const answer = async (q) => {
    if (answerText.trim().length < 2) return
    setBusy(true)
    try {
      await dataService.answerQuestion({ questionId: q.id, userId: user.id, userName: user.name, text: answerText.trim() })
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'qa.answer', roomId: room.id, detail: `Answered a question in ${room.name}` })
      setAnswering(null)
      setAnswerText('')
      await load()
      onChanged?.()
    } finally {
      setBusy(false)
    }
  }

  if (!questions) return <CenteredSpinner minHeight="30vh" />

  const open = questions.filter((q) => q.status === 'open')
  const answered = questions.filter((q) => q.status === 'answered')

  const canAnswer = isAdmin || perms.canUpload

  const QuestionCard = ({ q }) => (
    <Panel style={{ padding: '20px 22px' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <Avatar name={q.userName} size={34} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 650, fontSize: 13.5 }}>{q.userName}</span>
            <span style={{ fontSize: 11.5, color: 'var(--ink-400)' }}>{timeAgo(q.ts)}</span>
            <span style={{ flex: 1 }} />
            <Badge color={q.status === 'open' ? 'amber' : 'green'}>
              {q.status === 'open' ? 'Awaiting answer' : 'Answered'}
            </Badge>
          </div>
          <p style={{ fontSize: 14.5, lineHeight: 1.65, marginTop: 8, color: 'var(--ink-900)' }}>{q.text}</p>

          {q.answers.map((a) => (
            <div key={a.id} style={{ display: 'flex', gap: 10, marginTop: 14, paddingLeft: 4 }}>
              <CornerDownRight size={15} strokeWidth={1.8} style={{ color: 'var(--ink-300)', marginTop: 4, flexShrink: 0 }} />
              <div
                style={{
                  flex: 1, background: 'rgba(255,255,255,0.6)', borderRadius: 14,
                  padding: '12px 15px', boxShadow: '0 0 0 1px rgba(14,21,38,0.05)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontWeight: 640, fontSize: 12.5 }}>{a.userName}</span>
                  <span style={{ fontSize: 11, color: 'var(--ink-400)' }}>{timeAgo(a.ts)}</span>
                </div>
                <p style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 5, color: 'var(--ink-700)' }}>{a.text}</p>
              </div>
            </div>
          ))}

          {canAnswer && (
            answering === q.id ? (
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <input
                  className="input"
                  autoFocus
                  placeholder="Write the answer…"
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && answer(q)}
                />
                <Button size="sm" icon={SendHorizonal} loading={busy} onClick={() => answer(q)}>Answer</Button>
              </div>
            ) : (
              <Button
                variant="ghost" size="sm" style={{ marginTop: 12 }}
                onClick={() => { setAnswering(q.id); setAnswerText('') }}
              >
                {q.status === 'open' ? 'Answer this' : 'Add follow-up'}
              </Button>
            )
          )}
        </div>
      </div>
    </Panel>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Panel strong style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Avatar name={user.name} size={34} style={{ marginTop: 3 }} />
          <div style={{ flex: 1 }}>
            <Input
              as="textarea"
              rows={2}
              placeholder={`Ask the ${room.name} team a question — everyone in the room sees the thread.`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
              <Button size="sm" icon={SendHorizonal} loading={busy && !answering} onClick={ask}>
                Submit question
              </Button>
            </div>
          </div>
        </div>
      </Panel>

      {questions.length === 0 && (
        <Panel>
          <EmptyState
            icon={MessagesSquare}
            title="No questions yet"
            description="Q&A keeps diligence out of email — every question and answer stays in the room, on the record."
          />
        </Panel>
      )}

      {open.length > 0 && (
        <>
          <h2 className="section-title" style={{ marginTop: 6 }}>Open — {open.length}</h2>
          {open.map((q) => <QuestionCard key={q.id} q={q} />)}
        </>
      )}
      {answered.length > 0 && (
        <>
          <h2 className="section-title" style={{ marginTop: 6 }}>Answered — {answered.length}</h2>
          {answered.map((q) => <QuestionCard key={q.id} q={q} />)}
        </>
      )}
    </div>
  )
}
