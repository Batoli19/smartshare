import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload, FolderPlus, Search, MoreHorizontal, Eye, Download, Pencil, Trash2,
  Link2, MessageSquareText, PenLine, FileText, ChevronLeft,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { dataService } from '../../services/dataService'
import { Panel, Button, Input, Modal, Menu, FileIcon, EmptyState, CenteredSpinner, Badge, Breadcrumb } from '../shared'
import ShareModal from './ShareModal'
import CommentsDrawer from './CommentsDrawer'
import SignatureModal from './SignatureModal'
import { formatBytes, timeAgo } from '../../utils/format'

export default function DocumentsTab({ room, perms, folderId, onFolderChange }) {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [items, setItems] = useState(null)
  const [path, setPath] = useState([]) // [{id, name}]
  const [query, setQuery] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [folderModal, setFolderModal] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [shareTarget, setShareTarget] = useState(null)
  const [commentsTarget, setCommentsTarget] = useState(null)
  const [signTarget, setSignTarget] = useState(null)
  const fileInput = useRef(null)

  const load = async () => {
    const list = await dataService.listItems(room.id, folderId || null)
    setItems(list)
    // rebuild breadcrumb by walking up the folder chain
    if (folderId) {
      const trail = []
      let cursor = folderId
      let guard = 0
      while (cursor && guard < 12) {
        try {
          const f = await dataService.getItem(cursor)
          trail.unshift({ id: f.id, name: f.name })
          cursor = f.parentId
        } catch { break }
        guard++
      }
      setPath(trail)
    } else {
      setPath([])
    }
  }

  useEffect(() => { setItems(null); load() }, [room.id, folderId]) // eslint-disable-line react-hooks/exhaustive-deps

  const audit = (action, detail) =>
    dataService.logAudit({ userId: user.id, userName: user.name, action, roomId: room.id, detail })

  const uploadFiles = async (files) => {
    if (!perms.canUpload) return toast('You do not have upload rights in this room', 'error')
    setUploading(true)
    let ok = 0
    for (const file of files) {
      try {
        await dataService.uploadFile(room.id, folderId || null, file, user.id)
        await audit('file.upload', `Uploaded "${file.name}"`)
        ok++
      } catch (e) {
        toast(`${file.name}: ${e.message}`, 'error')
      }
    }
    setUploading(false)
    if (ok) toast(`${ok} ${ok === 1 ? 'document' : 'documents'} uploaded and encrypted`, 'success')
    load()
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files?.length) uploadFiles([...e.dataTransfer.files])
  }

  const createFolder = async () => {
    if (folderName.trim().length < 1) return
    await dataService.createFolder(room.id, folderId || null, folderName.trim(), user.id)
    await audit('folder.create', `Created folder "${folderName.trim()}"`)
    setFolderModal(false)
    setFolderName('')
    load()
  }

  const doRename = async () => {
    if (!renameValue.trim()) return
    await dataService.renameItem(renameTarget.id, renameValue.trim())
    await audit('file.rename', `Renamed "${renameTarget.name}" to "${renameValue.trim()}"`)
    setRenameTarget(null)
    load()
  }

  const doDelete = async () => {
    await dataService.deleteItem(deleteTarget.id)
    await audit('file.delete', `Deleted "${deleteTarget.name}"`)
    toast(`"${deleteTarget.name}" deleted`, 'info')
    setDeleteTarget(null)
    load()
  }

  const download = async (item) => {
    try {
      const url = await dataService.getFileUrl(item.id)
      const blob = await (await fetch(url)).blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = item.name
      a.click()
      URL.revokeObjectURL(a.href)
      await dataService.trackDownload(item.id)
      await audit('file.download', `Downloaded "${item.name}"`)
      toast('Download recorded in the audit trail', 'info')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const openItem = (item) => {
    if (item.type === 'folder') onFolderChange(item.id)
    else navigate(`/rooms/${room.id}/view/${item.id}`)
  }

  const filtered = items?.filter((i) => !query || i.name.toLowerCase().includes(query.toLowerCase()))

  const canManage = (item) => isAdmin || item.uploadedBy === user.id

  return (
    <>
      {/* toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 380 }}>
          <Search size={15} strokeWidth={1.9} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }} />
          <input
            className="input has-icon"
            placeholder="Search in this room…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ borderRadius: 999 }}
          />
        </div>
        <span style={{ flex: 1 }} />
        {perms.canUpload && (
          <>
            <Button variant="secondary" size="sm" icon={FolderPlus} onClick={() => setFolderModal(true)}>New folder</Button>
            <Button size="sm" icon={Upload} loading={uploading} onClick={() => fileInput.current?.click()}>Upload</Button>
            <input
              ref={fileInput}
              type="file"
              multiple
              hidden
              onChange={(e) => { uploadFiles([...e.target.files]); e.target.value = '' }}
            />
          </>
        )}
      </div>

      {/* breadcrumb inside the room */}
      {path.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Button variant="ghost" size="sm" icon={ChevronLeft} onClick={() => onFolderChange(path.length > 1 ? path[path.length - 2].id : null)}>
            Back
          </Button>
          <Breadcrumb
            trail={[
              { label: 'All documents', to: `/rooms/${room.id}`, onClick: (e) => { e.preventDefault(); onFolderChange(null) } },
              ...path.map((p, i) => ({
                label: p.name,
                to: i < path.length - 1 ? `/rooms/${room.id}?folder=${p.id}` : undefined,
                onClick: (e) => { e.preventDefault(); onFolderChange(p.id) },
              })),
            ]}
          />
        </div>
      )}

      {/* drop zone + list */}
      <Panel
        style={{
          padding: '8px 8px',
          outline: dragOver ? '2px dashed var(--accent-500)' : '2px dashed transparent',
          outlineOffset: -8,
          transition: 'outline-color 0.15s ease',
        }}
        onDragOver={(e) => { e.preventDefault(); if (perms.canUpload) setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={perms.canUpload ? onDrop : undefined}
      >
        {!items ? (
          <CenteredSpinner minHeight="30vh" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={query ? `Nothing matches “${query}”` : 'This space is empty'}
            description={
              query
                ? 'Try a different name.'
                : perms.canUpload
                  ? 'Drag documents anywhere onto this panel, or use Upload.'
                  : 'Documents will appear here once contributors upload them.'
            }
          />
        ) : (
          <div className="stagger">
            {filtered.map((item) => (
              <div key={item.id} className="row row-hover" onClick={() => openItem(item)}>
                <FileIcon mime={item.mime} name={item.name} folder={item.type === 'folder'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 620, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-400)', marginTop: 2, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {item.type === 'file' ? (
                      <>
                        <span>{formatBytes(item.size)}</span>
                        <span>·</span>
                        <span>{item.uploaderName}</span>
                        <span>·</span>
                        <span>{timeAgo(item.createdAt)}</span>
                      </>
                    ) : (
                      <span>Folder · {timeAgo(item.createdAt)}</span>
                    )}
                  </div>
                </div>
                {item.type === 'file' && (
                  <div className="hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--ink-400)', fontSize: 12 }}>
                    {item.commentCount > 0 && (
                      <Badge color="glass"><MessageSquareText size={11.5} strokeWidth={2} /> {item.commentCount}</Badge>
                    )}
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }} title="Views">
                      <Eye size={13.5} strokeWidth={1.8} /> {item.views || 0}
                    </span>
                  </div>
                )}
                <Menu
                  trigger={
                    <button className="btn btn-ghost btn-icon-only" aria-label="Actions" onClick={(e) => e.stopPropagation()}>
                      <MoreHorizontal size={17} strokeWidth={1.9} />
                    </button>
                  }
                  items={
                    item.type === 'folder'
                      ? [
                          { label: 'Open', icon: Eye, onClick: () => openItem(item) },
                          canManage(item) && { label: 'Rename', icon: Pencil, onClick: () => { setRenameTarget(item); setRenameValue(item.name) } },
                          canManage(item) && { divider: true },
                          canManage(item) && { label: 'Delete folder', icon: Trash2, danger: true, onClick: () => setDeleteTarget(item) },
                        ]
                      : [
                          { label: 'Secure view', icon: Eye, onClick: () => openItem(item) },
                          { label: 'Comments', icon: MessageSquareText, onClick: () => setCommentsTarget(item) },
                          perms.canDownload && { label: 'Download', icon: Download, onClick: () => download(item) },
                          (isAdmin || perms.canUpload) && { label: 'Share link…', icon: Link2, onClick: () => setShareTarget(item) },
                          (isAdmin || perms.canUpload) && item.mime === 'application/pdf' && { label: 'Send for signature', icon: PenLine, onClick: () => setSignTarget(item) },
                          canManage(item) && { divider: true },
                          canManage(item) && { label: 'Rename', icon: Pencil, onClick: () => { setRenameTarget(item); setRenameValue(item.name) } },
                          canManage(item) && { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleteTarget(item) },
                        ]
                  }
                />
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* modals & drawers */}
      <Modal
        open={folderModal}
        onClose={() => setFolderModal(false)}
        title="New folder"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFolderModal(false)}>Cancel</Button>
            <Button onClick={createFolder}>Create</Button>
          </>
        }
      >
        <Input label="Folder name" value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="Legal" autoFocus onKeyDown={(e) => e.key === 'Enter' && createFolder()} />
      </Modal>

      <Modal
        open={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        title={`Rename ${renameTarget?.type === 'folder' ? 'folder' : 'document'}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button onClick={doRename}>Rename</Button>
          </>
        }
      >
        <Input label="New name" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && doRename()} />
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={`Delete “${deleteTarget?.name}”?`}
        subtitle={
          deleteTarget?.type === 'folder'
            ? 'Everything inside this folder will be deleted too. This is recorded in the audit trail.'
            : 'This will also remove its comments and share links. This is recorded in the audit trail.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Keep it</Button>
            <Button variant="danger" onClick={doDelete}>Delete</Button>
          </>
        }
      />

      <ShareModal item={shareTarget} room={room} onClose={() => setShareTarget(null)} />
      <CommentsDrawer item={commentsTarget} room={room} onClose={() => setCommentsTarget(null)} onChanged={load} />
      <SignatureModal item={signTarget} room={room} onClose={() => setSignTarget(null)} />
    </>
  )
}
