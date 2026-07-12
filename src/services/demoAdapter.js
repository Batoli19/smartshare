// Demo-mode adapter: the whole "database" lives in localStorage, with
// documents encrypted at rest (AES-256-GCM via WebCrypto). Implements the
// same interface as supabaseAdapter so the UI never knows which backend
// it is talking to.

import { buildSeed } from './seed'
import { encryptString, decryptString } from './crypto'

const DB_KEY = 'smartshare_db'
const SESSION_KEY = 'smartshare_session'
const DB_VERSION = 3 // bump to force a reseed when the demo schema changes

let dbCache = null

async function ensureDb() {
  if (dbCache) return dbCache
  const raw = localStorage.getItem(DB_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed.version === DB_VERSION) {
        dbCache = parsed
        return dbCache
      }
    } catch {
      /* corrupted or outdated — reseed below */
    }
  }
  const db = buildSeed()
  // Encrypt every seeded document before anything is persisted.
  for (const item of db.items) {
    if (item.type === 'file' && item.dataUrl) {
      item.enc = await encryptString(item.dataUrl)
      delete item.dataUrl
    }
  }
  db.version = DB_VERSION
  dbCache = db
  saveDb(db)
  return db
}

function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

const uid = () => Math.random().toString(36).slice(2, 10)
const now = () => new Date().toISOString()
const stripPassword = ({ password, ...user }) => user

const shareState = (s) => {
  if (s.revoked) return 'revoked'
  if (s.expiresAt && new Date(s.expiresAt) < new Date()) return 'expired'
  return 'active'
}

export const demoAdapter = {
  mode: 'demo',

  // ---- auth ----
  async signIn(email, password) {
    const db = await ensureDb()
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
    if (!user || user.password !== password) throw new Error('Invalid email or password')
    if (user.status === 'pending') throw new Error('Your account is awaiting administrator approval')
    if (user.status === 'suspended') throw new Error('This account has been suspended')
    user.lastActive = now()
    saveDb(db)
    localStorage.setItem(SESSION_KEY, user.id)
    return stripPassword(user)
  },

  async register({ name, email, password, title }) {
    const db = await ensureDb()
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      throw new Error('An account with that email already exists')
    if (password.length < (db.settings.passwordMinLength || 8))
      throw new Error(`Password must be at least ${db.settings.passwordMinLength || 8} characters`)
    const status = db.settings.requireApproval ? 'pending' : 'active'
    const user = {
      id: uid(), name, email, password, title: title || '',
      role: 'viewer', status,
      createdAt: now(), lastActive: null,
    }
    db.users.push(user)
    saveDb(db)
    if (status === 'active') {
      localStorage.setItem(SESSION_KEY, user.id)
      user.lastActive = now()
      saveDb(db)
    }
    return { user: stripPassword(user), pending: status === 'pending', reason: 'approval' }
  },

  async signOut() {
    localStorage.removeItem(SESSION_KEY)
  },

  async getCurrentUser() {
    const id = localStorage.getItem(SESSION_KEY)
    if (!id) return null
    const db = await ensureDb()
    const user = db.users.find((u) => u.id === id)
    if (!user || user.status !== 'active') return null
    return stripPassword(user)
  },

  async resetDemo() {
    localStorage.removeItem(DB_KEY)
    localStorage.removeItem(SESSION_KEY)
    dbCache = null
    await ensureDb()
  },

  // ---- org settings ----
  async getSettings() {
    const db = await ensureDb()
    return { ...db.settings }
  },

  async updateSettings(patch) {
    const db = await ensureDb()
    Object.assign(db.settings, patch)
    saveDb(db)
    return { ...db.settings }
  },

  // ---- users ----
  async listUsers() {
    const db = await ensureDb()
    return db.users.map(stripPassword)
  },

  async createUser({ name, email, role, title }) {
    const db = await ensureDb()
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      throw new Error('A user with that email already exists')
    const user = {
      id: uid(), name, email, role, title: title || '',
      status: 'active', password: 'demo1234',
      createdAt: now(), lastActive: null,
    }
    db.users.push(user)
    saveDb(db)
    return stripPassword(user)
  },

  async changePassword(userId, currentPassword, newPassword) {
    const db = await ensureDb()
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new Error('User not found')
    if (user.password !== currentPassword) throw new Error('Current password is incorrect')
    if (newPassword.length < (db.settings.passwordMinLength || 8))
      throw new Error(`Password must be at least ${db.settings.passwordMinLength || 8} characters`)
    user.password = newPassword
    saveDb(db)
  },

  async updateUser(userId, patch) {
    const db = await ensureDb()
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new Error('User not found')
    const allowed = ['role', 'status', 'title', 'name']
    for (const k of allowed) if (k in patch) user[k] = patch[k]
    saveDb(db)
    return stripPassword(user)
  },

  // ---- rooms ----
  async listRooms(userId, isAdmin, { includeArchived = false } = {}) {
    const db = await ensureDb()
    let rooms = isAdmin
      ? db.rooms
      : db.rooms.filter((r) => db.members.some((m) => m.roomId === r.id && m.userId === userId))
    if (!includeArchived) rooms = rooms.filter((r) => !r.archived)
    return rooms.map((r) => ({
      ...r,
      fileCount: db.items.filter((i) => i.roomId === r.id && i.type === 'file').length,
      memberCount: db.members.filter((m) => m.roomId === r.id).length,
      openQuestions: db.questions.filter((q) => q.roomId === r.id && q.status === 'open').length,
    }))
  },

  async getRoom(roomId) {
    const db = await ensureDb()
    const room = db.rooms.find((r) => r.id === roomId)
    if (!room) throw new Error('Room not found')
    return { ...room }
  },

  async createRoom({ name, description, color }, creatorId) {
    const db = await ensureDb()
    const room = {
      id: uid(), name, description, color: color || '#3d66e6',
      createdAt: now(), createdBy: creatorId,
      archived: false, watermark: db.settings.watermarkDefault, allowDownload: true, expiresAt: null,
    }
    db.rooms.push(room)
    db.members.push({ roomId: room.id, userId: creatorId, canView: true, canDownload: true, canUpload: true })
    saveDb(db)
    return room
  },

  async updateRoom(roomId, patch) {
    const db = await ensureDb()
    const room = db.rooms.find((r) => r.id === roomId)
    if (!room) throw new Error('Room not found')
    const allowed = ['name', 'description', 'color', 'archived', 'watermark', 'allowDownload', 'expiresAt']
    for (const k of allowed) if (k in patch) room[k] = patch[k]
    saveDb(db)
    return { ...room }
  },

  // ---- members / permissions ----
  async listMembers(roomId) {
    const db = await ensureDb()
    return db.members
      .filter((m) => m.roomId === roomId)
      .map((m) => ({ ...m, user: stripPassword(db.users.find((u) => u.id === m.userId) || {}) }))
  },

  async getMembership(roomId, userId) {
    const db = await ensureDb()
    return db.members.find((m) => m.roomId === roomId && m.userId === userId) || null
  },

  async addMember(roomId, userId) {
    const db = await ensureDb()
    if (!db.members.some((m) => m.roomId === roomId && m.userId === userId)) {
      db.members.push({ roomId, userId, canView: true, canDownload: false, canUpload: false })
      saveDb(db)
    }
  },

  async updateMemberPerms(roomId, userId, perms) {
    const db = await ensureDb()
    const member = db.members.find((m) => m.roomId === roomId && m.userId === userId)
    if (!member) throw new Error('Member not found')
    Object.assign(member, perms)
    saveDb(db)
  },

  async removeMember(roomId, userId) {
    const db = await ensureDb()
    db.members = db.members.filter((m) => !(m.roomId === roomId && m.userId === userId))
    saveDb(db)
  },

  // ---- files & folders ----
  async listItems(roomId, parentId = null) {
    const db = await ensureDb()
    return db.items
      .filter((i) => i.roomId === roomId && (i.parentId || null) === (parentId || null))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1))
      .map((i) => ({
        ...i,
        enc: undefined,
        uploaderName: db.users.find((u) => u.id === i.uploadedBy)?.name || '—',
        commentCount: db.comments.filter((c) => c.itemId === i.id).length,
      }))
  },

  async getItem(itemId) {
    const db = await ensureDb()
    const item = db.items.find((i) => i.id === itemId)
    if (!item) throw new Error('File not found')
    return {
      ...item,
      enc: undefined,
      uploaderName: db.users.find((u) => u.id === item.uploadedBy)?.name || '—',
    }
  },

  async createFolder(roomId, parentId, name, userId) {
    const db = await ensureDb()
    const folder = {
      id: uid(), roomId, parentId: parentId || null, type: 'folder', name,
      createdAt: now(), uploadedBy: userId,
    }
    db.items.push(folder)
    saveDb(db)
    return folder
  },

  async uploadFile(roomId, parentId, file, userId) {
    if (file.size > 2 * 1024 * 1024)
      throw new Error('Demo mode caps uploads at 2 MB (browser storage limit). Connect Supabase for real storage.')
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    const enc = await encryptString(dataUrl)
    const db = await ensureDb()
    const item = {
      id: uid(), roomId, parentId: parentId || null, type: 'file',
      name: file.name, mime: file.type || 'application/octet-stream', size: file.size,
      enc, createdAt: now(), uploadedBy: userId, views: 0, downloads: 0,
    }
    db.items.push(item)
    saveDb(db)
    return { ...item, enc: undefined }
  },

  async renameItem(itemId, name) {
    const db = await ensureDb()
    const item = db.items.find((i) => i.id === itemId)
    if (!item) throw new Error('Item not found')
    item.name = name
    saveDb(db)
    return { ...item, enc: undefined }
  },

  async deleteItem(itemId) {
    const db = await ensureDb()
    const removeIds = new Set([itemId])
    // cascade folder deletes
    let changed = true
    while (changed) {
      changed = false
      for (const i of db.items) {
        if (i.parentId && removeIds.has(i.parentId) && !removeIds.has(i.id)) {
          removeIds.add(i.id)
          changed = true
        }
      }
    }
    db.items = db.items.filter((i) => !removeIds.has(i.id))
    db.comments = db.comments.filter((c) => !removeIds.has(c.itemId))
    db.shares = db.shares.filter((s) => !removeIds.has(s.itemId))
    saveDb(db)
  },

  async getFileUrl(itemId) {
    const db = await ensureDb()
    const item = db.items.find((i) => i.id === itemId)
    if (!item) throw new Error('File not found')
    if (item.enc) return decryptString(item.enc)
    return item.dataUrl // pre-encryption fallback
  },

  async trackView(itemId) {
    const db = await ensureDb()
    const item = db.items.find((i) => i.id === itemId)
    if (item) {
      item.views = (item.views || 0) + 1
      saveDb(db)
    }
  },

  async trackDownload(itemId) {
    const db = await ensureDb()
    const item = db.items.find((i) => i.id === itemId)
    if (item) {
      item.downloads = (item.downloads || 0) + 1
      saveDb(db)
    }
  },

  // ---- global search ----
  async searchAll(query, userId, isAdmin) {
    const db = await ensureDb()
    const q = query.toLowerCase()
    const accessible = new Set(
      (isAdmin ? db.rooms : db.rooms.filter((r) => db.members.some((m) => m.roomId === r.id && m.userId === userId)))
        .map((r) => r.id)
    )
    const roomName = (id) => db.rooms.find((r) => r.id === id)?.name || ''
    return {
      rooms: db.rooms
        .filter((r) => accessible.has(r.id) && !r.archived)
        .filter((r) => r.name.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q))
        .slice(0, 5),
      items: db.items
        .filter((i) => accessible.has(i.roomId) && i.name.toLowerCase().includes(q))
        .slice(0, 8)
        .map((i) => ({ ...i, enc: undefined, roomName: roomName(i.roomId) })),
      users: db.users
        .filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
        .slice(0, 4)
        .map(stripPassword),
    }
  },

  // ---- share links ----
  async createShare({ itemId, roomId, userId, userName, expiresInDays, allowDownload }) {
    const db = await ensureDb()
    const item = db.items.find((i) => i.id === itemId)
    if (!item) throw new Error('File not found')
    const slug = item.name.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 24)
    const share = {
      id: uid(),
      itemId, roomId,
      createdBy: userId, createdByName: userName,
      token: `${slug}-${uid().slice(0, 6)}`,
      expiresAt: expiresInDays ? new Date(Date.now() + expiresInDays * 86400000).toISOString() : null,
      allowDownload: !!allowDownload,
      revoked: false, views: 0, createdAt: now(),
    }
    db.shares.push(share)
    saveDb(db)
    return { ...share, state: shareState(share) }
  },

  async listShares(roomId = null) {
    const db = await ensureDb()
    const itemName = (id) => db.items.find((i) => i.id === id)?.name || '(deleted)'
    return db.shares
      .filter((s) => !roomId || s.roomId === roomId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((s) => ({ ...s, itemName: itemName(s.itemId), state: shareState(s) }))
  },

  async revokeShare(shareId) {
    const db = await ensureDb()
    const share = db.shares.find((s) => s.id === shareId)
    if (!share) throw new Error('Share link not found')
    share.revoked = true
    saveDb(db)
  },

  async getShareByToken(token) {
    const db = await ensureDb()
    const share = db.shares.find((s) => s.token === token)
    if (!share) throw new Error('This link does not exist')
    const state = shareState(share)
    if (state !== 'active') throw new Error(state === 'revoked' ? 'This link has been revoked' : 'This link has expired')
    const item = db.items.find((i) => i.id === share.itemId)
    if (!item) throw new Error('The shared document no longer exists')
    const room = db.rooms.find((r) => r.id === share.roomId)
    return {
      share: { ...share, state },
      item: { ...item, enc: undefined },
      room: room ? { id: room.id, name: room.name, watermark: room.watermark } : null,
    }
  },

  async getSharedFileUrl(item) {
    return this.getFileUrl(item.id)
  },

  async trackShareView({ shareId, roomId, itemName, visitorEmail }) {
    const db = await ensureDb()
    const share = db.shares.find((s) => s.id === shareId)
    if (share) {
      share.views = (share.views || 0) + 1
      saveDb(db)
      await this.logAudit({
        userId: null, userName: visitorEmail || 'External visitor',
        action: 'share.view', roomId,
        detail: `Opened share link for "${itemName || 'document'}"`,
      })
    }
  },

  // ---- comments ----
  async listComments(itemId) {
    const db = await ensureDb()
    return db.comments
      .filter((c) => c.itemId === itemId)
      .sort((a, b) => new Date(a.ts) - new Date(b.ts))
  },

  async addComment({ itemId, roomId, userId, userName, text }) {
    const db = await ensureDb()
    const comment = { id: uid(), itemId, roomId, userId, userName, text, ts: now() }
    db.comments.push(comment)
    saveDb(db)
    return comment
  },

  async deleteComment(commentId) {
    const db = await ensureDb()
    db.comments = db.comments.filter((c) => c.id !== commentId)
    saveDb(db)
  },

  // ---- Q&A ----
  async listQuestions(roomId) {
    const db = await ensureDb()
    return db.questions
      .filter((q) => q.roomId === roomId)
      .sort((a, b) => new Date(b.ts) - new Date(a.ts))
      .map((q) => ({
        ...q,
        answers: db.answers
          .filter((a) => a.questionId === q.id)
          .sort((a, b) => new Date(a.ts) - new Date(b.ts)),
      }))
  },

  async askQuestion({ roomId, userId, userName, text }) {
    const db = await ensureDb()
    const question = { id: uid(), roomId, userId, userName, text, ts: now(), status: 'open' }
    db.questions.push(question)
    saveDb(db)
    return { ...question, answers: [] }
  },

  async answerQuestion({ questionId, userId, userName, text }) {
    const db = await ensureDb()
    const question = db.questions.find((q) => q.id === questionId)
    if (!question) throw new Error('Question not found')
    const answer = { id: uid(), questionId, userId, userName, text, ts: now() }
    db.answers.push(answer)
    question.status = 'answered'
    saveDb(db)
    return answer
  },

  // ---- integrations (simulated providers, persisted state) ----
  async getIntegrations() {
    const db = await ensureDb()
    return db.integrations.map((i) => ({ ...i }))
  },

  async setIntegration(provider, patch) {
    const db = await ensureDb()
    const integ = db.integrations.find((i) => i.provider === provider)
    if (!integ) throw new Error('Unknown integration')
    if ('connected' in patch) integ.connected = patch.connected
    if (patch.config) integ.config = { ...integ.config, ...patch.config }
    if (patch.connectedBy !== undefined) integ.connectedBy = patch.connectedBy
    integ.connectedAt = patch.connected ? now() : integ.connectedAt
    saveDb(db)
    return { ...integ }
  },

  async sendEnvelope({ itemId, itemName, roomId, recipient, sentBy }) {
    const db = await ensureDb()
    const docusign = db.integrations.find((i) => i.provider === 'docusign')
    if (!docusign?.connected) throw new Error('Connect DocuSign in Integrations first')
    const envelope = {
      id: uid(), itemId, itemName, roomId, recipient,
      status: 'sent', sentBy, sentAt: now(), completedAt: null,
    }
    db.envelopes.unshift(envelope)
    saveDb(db)
    return envelope
  },

  async listEnvelopes() {
    const db = await ensureDb()
    return db.envelopes.map((e) => ({ ...e }))
  },

  async completeEnvelope(envelopeId) {
    const db = await ensureDb()
    const envelope = db.envelopes.find((e) => e.id === envelopeId)
    if (!envelope) throw new Error('Envelope not found')
    envelope.status = 'completed'
    envelope.completedAt = now()
    saveDb(db)
    return { ...envelope }
  },

  // ---- audit ----
  async logAudit({ userId, userName, action, roomId = null, detail }) {
    const db = await ensureDb()
    db.audit.unshift({ id: uid(), ts: now(), userId, userName, action, roomId, detail })
    if (db.audit.length > 1000) db.audit.length = 1000
    saveDb(db)
  },

  async listAudit({ roomId = null, action = null, q = null, limit = 200 } = {}) {
    const db = await ensureDb()
    let rows = [...db.audit].sort((a, b) => new Date(b.ts) - new Date(a.ts))
    if (roomId) rows = rows.filter((a) => a.roomId === roomId)
    if (action) rows = rows.filter((a) => a.action.startsWith(action))
    if (q) {
      const needle = q.toLowerCase()
      rows = rows.filter(
        (a) => a.detail?.toLowerCase().includes(needle) || a.userName?.toLowerCase().includes(needle)
      )
    }
    return rows.slice(0, limit)
  },

  // ---- analytics ----
  async getStats() {
    const db = await ensureDb()
    const files = db.items.filter((i) => i.type === 'file')
    const totalBytes = files.reduce((s, f) => s + (f.size || 0), 0)
    const topFiles = [...files].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5)

    const byDay = {}
    for (let d = 13; d >= 0; d--) {
      const day = new Date()
      day.setDate(day.getDate() - d)
      byDay[day.toISOString().slice(0, 10)] = 0
    }
    db.audit.forEach((a) => {
      const key = a.ts.slice(0, 10)
      if (key in byDay) byDay[key] += 1
    })

    const actionCounts = {}
    db.audit.forEach((a) => {
      const group = a.action.split('.')[0]
      actionCounts[group] = (actionCounts[group] || 0) + 1
    })

    const roomBreakdown = db.rooms
      .filter((r) => !r.archived)
      .map((r) => {
        const roomFiles = files.filter((f) => f.roomId === r.id)
        return {
          id: r.id, name: r.name, color: r.color,
          files: roomFiles.length,
          views: roomFiles.reduce((s, f) => s + (f.views || 0), 0),
          downloads: roomFiles.reduce((s, f) => s + (f.downloads || 0), 0),
          members: db.members.filter((m) => m.roomId === r.id).length,
          openQuestions: db.questions.filter((qn) => qn.roomId === r.id && qn.status === 'open').length,
        }
      })

    return {
      totalFiles: files.length,
      totalRooms: db.rooms.filter((r) => !r.archived).length,
      totalUsers: db.users.filter((u) => u.status === 'active').length,
      pendingUsers: db.users.filter((u) => u.status === 'pending').length,
      totalBytes,
      totalViews: files.reduce((s, f) => s + (f.views || 0), 0),
      totalDownloads: files.reduce((s, f) => s + (f.downloads || 0), 0),
      activeShares: db.shares.filter((s) => shareState(s) === 'active').length,
      openQuestions: db.questions.filter((qn) => qn.status === 'open').length,
      topFiles: topFiles.map((f) => ({ id: f.id, name: f.name, views: f.views || 0, roomId: f.roomId })),
      activityByDay: byDay,
      actionCounts,
      roomBreakdown,
    }
  },
}
