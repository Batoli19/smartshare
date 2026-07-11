import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Lock, ShieldCheck, CalendarClock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Panel, Tabs, Badge, Breadcrumb, CenteredSpinner, EmptyState, Button } from '../components/shared'
import DocumentsTab from '../components/room/DocumentsTab'
import MembersTab from '../components/room/MembersTab'
import QATab from '../components/room/QATab'
import ActivityTab from '../components/room/ActivityTab'
import SettingsTab from '../components/room/SettingsTab'
import { formatDate } from '../utils/format'

export default function RoomDetailPage() {
  const { roomId } = useParams()
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const [room, setRoom] = useState(null)
  const [membership, setMembership] = useState(null)
  const [denied, setDenied] = useState(false)
  const [counts, setCounts] = useState({})

  const tab = params.get('tab') || 'documents'
  const setTab = (t) => {
    const next = new URLSearchParams(params)
    next.set('tab', t)
    if (t !== 'documents') next.delete('folder')
    setParams(next, { replace: true })
  }

  const reload = async () => {
    try {
      const [r, m, questions] = await Promise.all([
        dataService.getRoom(roomId),
        dataService.getMembership(roomId, user.id),
        dataService.listQuestions(roomId),
      ])
      if (!isAdmin && (!m || !m.canView)) return setDenied(true)
      setRoom(r)
      setMembership(m)
      setCounts({ openQuestions: questions.filter((q) => q.status === 'open').length })
    } catch {
      setDenied(true)
    }
  }

  useEffect(() => { reload() }, [roomId, user.id, isAdmin]) // eslint-disable-line react-hooks/exhaustive-deps

  const perms = useMemo(() => ({
    canView: isAdmin || !!membership?.canView,
    canUpload: isAdmin || !!membership?.canUpload,
    canDownload: (isAdmin || !!membership?.canDownload) && (room?.allowDownload ?? true),
  }), [isAdmin, membership, room])

  if (denied)
    return (
      <PageWrapper>
        <Panel style={{ maxWidth: 480, margin: '10vh auto' }}>
          <EmptyState
            icon={Lock}
            title="No access to this room"
            description="You are not a member of this data room. An administrator can add you."
            action={<Button variant="secondary" onClick={() => navigate('/rooms')}>Back to rooms</Button>}
          />
        </Panel>
      </PageWrapper>
    )

  if (!room) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const expiresSoon = room.expiresAt && new Date(room.expiresAt) - Date.now() < 14 * 86400000

  const tabs = [
    { id: 'documents', label: 'Documents' },
    { id: 'qa', label: 'Q&A', count: counts.openQuestions || undefined },
    { id: 'members', label: 'People' },
    ...(isAdmin ? [{ id: 'activity', label: 'Activity' }, { id: 'settings', label: 'Security' }] : []),
  ]

  return (
    <PageWrapper>
      <div style={{ marginBottom: 20 }}>
        <Breadcrumb trail={[{ label: 'Data rooms', to: '/rooms' }, { label: room.name }]} />
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginTop: 14 }}>
          <div style={{ minWidth: 0 }}>
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span style={{ width: 13, height: 13, borderRadius: 5, background: room.color, boxShadow: `0 0 0 5px ${room.color}1e`, flexShrink: 0 }} />
              {room.name}
              {room.archived && <Badge color="slate">Archived</Badge>}
            </h1>
            {room.description && <p className="page-sub" style={{ marginTop: 8 }}>{room.description}</p>}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {room.watermark && (
              <Badge color="green"><ShieldCheck size={12} strokeWidth={2} /> Watermarked</Badge>
            )}
            {!perms.canDownload && <Badge color="amber">View-only for you</Badge>}
            {room.expiresAt && (
              <Badge color={expiresSoon ? 'amber' : 'glass'}>
                <CalendarClock size={12} strokeWidth={2} /> Access ends {formatDate(room.expiresAt)}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <Tabs tabs={tabs} active={tab} onChange={setTab} />
      </div>

      {tab === 'documents' && (
        <DocumentsTab room={room} perms={perms} folderId={params.get('folder')} onFolderChange={(fid) => {
          const next = new URLSearchParams(params)
          fid ? next.set('folder', fid) : next.delete('folder')
          setParams(next, { replace: true })
        }} />
      )}
      {tab === 'qa' && <QATab room={room} perms={perms} onChanged={reload} />}
      {tab === 'members' && <MembersTab room={room} />}
      {tab === 'activity' && isAdmin && <ActivityTab room={room} />}
      {tab === 'settings' && isAdmin && <SettingsTab room={room} onChanged={reload} />}
    </PageWrapper>
  )
}
