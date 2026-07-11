import { useEffect, useState } from 'react'
import { Mail, PenLine, CheckCircle2, Circle, Plug, Unplug } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dataService } from '../services/dataService'
import { PageWrapper, Panel, Button, Input, Modal, Toggle, Badge, CenteredSpinner, EmptyState, Spinner } from '../components/shared'
import { timeAgo } from '../utils/format'

const MicrosoftMark = () => (
  <svg width="26" height="26" viewBox="0 0 23 23" aria-hidden>
    <rect x="0" y="0" width="10.5" height="10.5" fill="#f25022" rx="1" />
    <rect x="12.5" y="0" width="10.5" height="10.5" fill="#7fba00" rx="1" />
    <rect x="0" y="12.5" width="10.5" height="10.5" fill="#00a4ef" rx="1" />
    <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#ffb900" rx="1" />
  </svg>
)

const providers = {
  email: {
    name: 'Email notifications',
    tagline: 'Keeps everyone in the loop without leaving the audit trail.',
    mark: <Mail size={24} strokeWidth={1.7} style={{ color: 'var(--accent-600)' }} />,
    capabilities: ['Upload alerts to room members', 'Q&A activity digests', 'Access-request notifications for admins'],
  },
  office365: {
    name: 'Microsoft 365',
    tagline: 'Open Word, Excel and PowerPoint documents in Office for the web.',
    mark: <MicrosoftMark />,
    capabilities: ['Open documents in Office for the web', 'Co-authoring on working drafts', 'Calendar invites for deal milestones'],
  },
  docusign: {
    name: 'DocuSign',
    tagline: 'Send documents for legally binding e-signature, straight from a room.',
    mark: <PenLine size={24} strokeWidth={1.7} style={{ color: '#c2762c' }} />,
    capabilities: ['Send any PDF for signature', 'Envelope status tracked here', 'Completion recorded in the audit trail'],
  },
}

export default function IntegrationsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [integrations, setIntegrations] = useState(null)
  const [envelopes, setEnvelopes] = useState([])
  const [connectTarget, setConnectTarget] = useState(null) // provider id
  const [connectForm, setConnectForm] = useState({})
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const [ints, envs] = await Promise.all([dataService.getIntegrations(), dataService.listEnvelopes()])
    setIntegrations(ints)
    setEnvelopes(envs)
  }
  useEffect(() => { load() }, [])

  const audit = (detail) =>
    dataService.logAudit({ userId: user.id, userName: user.name, action: 'integration.change', detail })

  const connect = async () => {
    setBusy(true)
    // Simulated handshake — deliberately takes a beat so it feels real.
    await new Promise((r) => setTimeout(r, 900))
    await dataService.setIntegration(connectTarget, {
      connected: true,
      connectedBy: user.name,
      config: connectForm,
    })
    await audit(`Connected ${providers[connectTarget].name}`)
    toast(`${providers[connectTarget].name} connected`, 'success')
    setBusy(false)
    setConnectTarget(null)
    setConnectForm({})
    load()
  }

  const disconnect = async (provider) => {
    await dataService.setIntegration(provider, { connected: false })
    await audit(`Disconnected ${providers[provider].name}`)
    toast(`${providers[provider].name} disconnected`, 'info')
    load()
  }

  const setEmailPref = async (integ, key, value) => {
    await dataService.setIntegration('email', { config: { [key]: value } })
    load()
  }

  const completeEnvelope = async (env) => {
    await dataService.completeEnvelope(env.id)
    await dataService.logAudit({
      userId: user.id, userName: user.name, action: 'integration.docusign', roomId: env.roomId,
      detail: `Envelope for "${env.itemName}" signed by ${env.recipient}`,
    })
    toast('Envelope completed', 'success')
    load()
  }

  if (!integrations) return <PageWrapper><CenteredSpinner /></PageWrapper>

  const emailInteg = integrations.find((i) => i.provider === 'email')

  const emailPrefs = [
    { key: 'notifyUploads', label: 'New-upload alerts', hint: 'Members get an email when documents land in their rooms' },
    { key: 'notifyQA', label: 'Q&A alerts', hint: 'Question owners are emailed when answers arrive' },
    { key: 'dailyDigest', label: 'Daily digest', hint: 'One summary email per day instead of individual alerts' },
  ]

  return (
    <PageWrapper>
      <div className="page-head">
        <div className="page-eyebrow">Integrations</div>
        <h1 className="page-title">Connected services</h1>
        <p className="page-sub">
          SmartShare plugs into the tools your deals already run on. Connections are simulated in
          the demo workspace — the flows are exactly what production looks like.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {integrations.map((integ) => {
          const meta = providers[integ.provider]
          if (!meta) return null
          return (
            <Panel key={integ.provider} style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <span
                  style={{
                    width: 50, height: 50, borderRadius: 16, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(255,255,255,0.75)',
                    boxShadow: '0 0 0 1px rgba(14,21,38,0.07), 0 8px 20px -10px rgba(14,21,38,0.25)',
                  }}
                >
                  {meta.mark}
                </span>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: 16.5, fontWeight: 650 }}>{meta.name}</h2>
                    {integ.connected ? (
                      <Badge color="green" dot>Connected</Badge>
                    ) : (
                      <Badge color="slate">Not connected</Badge>
                    )}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--ink-500)', marginTop: 4, lineHeight: 1.6 }}>{meta.tagline}</p>
                  <div style={{ display: 'flex', gap: 14, marginTop: 12, flexWrap: 'wrap' }}>
                    {meta.capabilities.map((c) => (
                      <span key={c} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--ink-500)' }}>
                        {integ.connected
                          ? <CheckCircle2 size={13} strokeWidth={2} style={{ color: 'var(--good-600)' }} />
                          : <Circle size={12} strokeWidth={1.6} style={{ color: 'var(--ink-300)' }} />}
                        {c}
                      </span>
                    ))}
                  </div>
                  {integ.connected && integ.connectedBy && (
                    <div style={{ fontSize: 11.5, color: 'var(--ink-400)', marginTop: 10 }}>
                      Connected by {integ.connectedBy} {integ.connectedAt ? timeAgo(integ.connectedAt) : ''}
                    </div>
                  )}
                </div>
                <div>
                  {integ.connected ? (
                    <Button variant="ghost" size="sm" icon={Unplug} onClick={() => disconnect(integ.provider)}>
                      Disconnect
                    </Button>
                  ) : (
                    <Button size="sm" icon={Plug} onClick={() => { setConnectTarget(integ.provider); setConnectForm({}) }}>
                      Connect
                    </Button>
                  )}
                </div>
              </div>

              {/* email preferences */}
              {integ.provider === 'email' && integ.connected && (
                <div style={{ marginTop: 18, borderTop: '1px solid rgba(14,21,38,0.06)', paddingTop: 6 }}>
                  {emailPrefs.map((p) => (
                    <div key={p.key} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 620, fontSize: 13.5 }}>{p.label}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-500)', marginTop: 2 }}>{p.hint}</div>
                      </div>
                      <Toggle on={!!emailInteg.config[p.key]} onChange={(v) => setEmailPref(integ, p.key, v)} label={p.label} />
                    </div>
                  ))}
                </div>
              )}

              {/* docusign envelopes */}
              {integ.provider === 'docusign' && integ.connected && (
                <div style={{ marginTop: 18, borderTop: '1px solid rgba(14,21,38,0.06)', paddingTop: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 650, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-400)', marginBottom: 6 }}>
                    Envelopes
                  </div>
                  {envelopes.length === 0 ? (
                    <EmptyState compact icon={PenLine} title="No envelopes yet" description="Send any PDF for signature from its menu in a data room." />
                  ) : (
                    envelopes.map((e) => (
                      <div key={e.id} className="row" style={{ paddingLeft: 4, paddingRight: 4 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 620, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {e.itemName}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--ink-400)', marginTop: 2 }}>
                            To {e.recipient} · sent by {e.sentBy} {timeAgo(e.sentAt)}
                          </div>
                        </div>
                        <Badge color={e.status === 'completed' ? 'green' : 'amber'}>
                          {e.status === 'completed' ? 'Signed' : 'Awaiting signature'}
                        </Badge>
                        {e.status === 'sent' && (
                          <Button variant="secondary" size="sm" onClick={() => completeEnvelope(e)}>
                            Simulate signing
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </Panel>
          )
        })}
      </div>

      {/* connect modal */}
      <Modal
        open={!!connectTarget}
        onClose={() => !busy && setConnectTarget(null)}
        title={connectTarget ? `Connect ${providers[connectTarget].name}` : ''}
        subtitle="Demo workspace: the handshake is simulated, the resulting workflows are real."
        footer={
          <>
            <Button variant="ghost" disabled={busy} onClick={() => setConnectTarget(null)}>Cancel</Button>
            <Button loading={busy} onClick={connect}>{busy ? 'Authorising…' : 'Authorise & connect'}</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          {connectTarget === 'office365' && (
            <>
              <Input label="Microsoft 365 tenant" placeholder="yourcompany.onmicrosoft.com" value={connectForm.tenant || ''} onChange={(e) => setConnectForm((f) => ({ ...f, tenant: e.target.value }))} />
              <div style={{ fontSize: 12.5, color: 'var(--ink-500)', lineHeight: 1.6, background: 'rgba(14,21,38,0.04)', borderRadius: 12, padding: '11px 14px' }}>
                In production this opens the Microsoft consent screen and requests read-write
                access to files you choose. Nothing leaves the data room's permission model.
              </div>
            </>
          )}
          {connectTarget === 'docusign' && (
            <>
              <Input label="DocuSign account" placeholder="Thebe Deal Team" value={connectForm.account || ''} onChange={(e) => setConnectForm((f) => ({ ...f, account: e.target.value }))} />
              <div style={{ fontSize: 12.5, color: 'var(--ink-500)', lineHeight: 1.6, background: 'rgba(14,21,38,0.04)', borderRadius: 12, padding: '11px 14px' }}>
                In production this runs the DocuSign OAuth grant. Envelopes are sent under your
                account and completion lands back in the audit trail automatically.
              </div>
            </>
          )}
          {connectTarget === 'email' && (
            <>
              <Input label="Send from" placeholder="vault@yourcompany.com" value={connectForm.fromAddress || ''} onChange={(e) => setConnectForm((f) => ({ ...f, fromAddress: e.target.value }))} />
              <div style={{ fontSize: 12.5, color: 'var(--ink-500)', lineHeight: 1.6, background: 'rgba(14,21,38,0.04)', borderRadius: 12, padding: '11px 14px' }}>
                In production this verifies the sending domain (SPF/DKIM) so notifications land
                in inboxes, not spam.
              </div>
            </>
          )}
          {busy && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--ink-500)' }}>
              <Spinner size={15} /> Exchanging credentials…
            </div>
          )}
        </div>
      </Modal>
    </PageWrapper>
  )
}
