import { useState } from 'react'
import { PenLine, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dataService } from '../../services/dataService'
import { Button, Modal, Input } from '../shared'
import { validateEmail } from '../../utils/format'

// Sends a document for e-signature through the (simulated) DocuSign
// connection. Envelope state is persisted and visible in Integrations.
export default function SignatureModal({ item, room, onClose }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [recipient, setRecipient] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const close = () => {
    setRecipient('')
    setNote('')
    setSent(false)
    onClose()
  }

  const send = async () => {
    if (!validateEmail(recipient)) return toast('Enter the signer’s email address', 'error')
    setBusy(true)
    try {
      await dataService.sendEnvelope({
        itemId: item.id, itemName: item.name, roomId: room.id,
        recipient: recipient.trim(), sentBy: user.name,
      })
      await dataService.logAudit({
        userId: user.id, userName: user.name, action: 'integration.docusign', roomId: room.id,
        detail: `Sent "${item.name}" for signature`,
      })
      setSent(true)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={!!item}
      onClose={close}
      title="Send for signature"
      subtitle={item ? `“${item.name}” via the DocuSign connection.` : ''}
      footer={
        sent ? (
          <Button variant="secondary" onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button icon={PenLine} loading={busy} onClick={send}>Send envelope</Button>
          </>
        )
      }
    >
      {sent ? (
        <div style={{ textAlign: 'center', padding: '18px 6px' }}>
          <CheckCircle2 size={38} strokeWidth={1.5} style={{ color: 'var(--good-600)', marginBottom: 12 }} />
          <div style={{ fontWeight: 650, fontSize: 15.5 }}>Envelope sent</div>
          <p style={{ color: 'var(--ink-500)', fontSize: 13.5, lineHeight: 1.65, marginTop: 8 }}>
            {recipient} will receive the signature request. Track its status under
            Integrations → DocuSign.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input
            label="Signer’s email"
            type="email"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="cfo@counterparty.com"
            autoFocus
          />
          <Input
            label="Message (optional)"
            as="textarea"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Please sign before Friday’s board sitting."
          />
        </div>
      )}
    </Modal>
  )
}
