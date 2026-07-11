import { useEffect, useState } from 'react'
import { History } from 'lucide-react'
import { dataService } from '../../services/dataService'
import { Panel, Avatar, EmptyState, CenteredSpinner, Badge } from '../shared'
import { formatDateTime } from '../../utils/format'

const actionBadge = {
  auth: 'slate', file: 'blue', folder: 'blue', room: 'violet',
  permission: 'amber', share: 'green', qa: 'violet', comment: 'blue', integration: 'green',
}

export default function ActivityTab({ room }) {
  const [rows, setRows] = useState(null)

  useEffect(() => {
    dataService.listAudit({ roomId: room.id, limit: 100 }).then(setRows)
  }, [room.id])

  if (!rows) return <CenteredSpinner minHeight="30vh" />

  return (
    <Panel style={{ padding: '8px 8px' }}>
      {rows.length === 0 ? (
        <EmptyState compact icon={History} title="No activity yet" description="Everything that happens in this room lands here." />
      ) : (
        <div className="stagger">
          {rows.map((a) => (
            <div key={a.id} className="row" style={{ alignItems: 'flex-start' }}>
              <Avatar name={a.userName} size={30} style={{ marginTop: 2 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                  <span style={{ fontWeight: 630 }}>{a.userName}</span>{' '}
                  <span style={{ color: 'var(--ink-500)' }}>{a.detail}</span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-400)', marginTop: 3 }}>{formatDateTime(a.ts)}</div>
              </div>
              <Badge color={actionBadge[a.action.split('.')[0]] || 'slate'}>{a.action}</Badge>
            </div>
          ))}
        </div>
      )}
    </Panel>
  )
}
