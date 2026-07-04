// Demo-mode adapter: persists the whole "database" in localStorage.
// Implements the same interface as supabaseAdapter so the UI never knows
// which backend it is talking to.

import { buildSeed } from './seed'

const DB_KEY = 'smartshare_db'
const SESSION_KEY = 'smartshare_session'

function loadDb() {
  const raw = localStorage.getItem(DB_KEY)
  if (raw) {
    try {
      return JSON.parse(raw)
    } catch {
      /* corrupted — reseed */
    }
  }
  const db = buildSeed()
  saveDb(db)
  return db
}

function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

const uid = () => Math.random().toString(36).slice(2, 10)

const stripPassword = ({ password, ...user }) => user

export const demoAdapter = {
  mode: 'demo',

  // ---- auth ----
  async signIn(email, password) {
    const db = loadDb()
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
    if (!user || user.password !== password) throw new Error('Invalid email or password')
    user.lastActive = new Date().toISOString()
    saveDb(db)
    localStorage.setItem(SESSION_KEY, user.id)
    return stripPassword(user)
  },

  async signOut() {
    localStorage.removeItem(SESSION_KEY)
  },

  async getCurrentUser() {
    const id = localStorage.getItem(SESSION_KEY)
    if (!id) return null
    const user = loadDb().users.find((u) => u.id === id)
    return user ? stripPassword(user) : null
  },

  async resetDemo() {
    localStorage.removeItem(DB_KEY)
    loadDb()
  },

  // ---- users ----
  async listUsers() {
    return loadDb().users.map(stripPassword)
  },

  async createUser({ name, email, role }) {
    const db = loadDb()
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      throw new Error('A user with that email already exists')
    const user = {
      id: uid(), name, email, role,
      password: 'demo1234',
      createdAt: new Date().toISOString(),
      lastActive: null,
    }
    db.users.push(user)
    saveDb(db)
    return stripPassword(user)
  },

  async updateUserRole(userId, role) {
    const db = loadDb()
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new Error('User not found')
    user.role = role
    saveDb(db)
    return stripPassword(user)
  },

  // ---- rooms ----
  async listRooms(userId, isAdmin) {
    const db = loadDb()
    const rooms = isAdmin
      ? db.rooms
      : db.rooms.filter((r) => db.members.some((m) => m.roomId === r.id && m.userId === userId))
    return rooms.map((r) => ({
      ...r,
      fileCount: db.items.filter((i) => i.roomId === r.id && i.type === 'file').length,
      memberCount: db.members.filter((m) => m.roomId === r.id).length,
    }))
  },

  async getRoom(roomId) {
    const db = loadDb()
    const room = db.rooms.find((r) => r.id === roomId)
    if (!room) throw new Error('Room not found')
    return room
  },

  async createRoom({ name, description, color }, creatorId) {
    const db = loadDb()
    const room = {
      id: uid(), name, description, color: color || '#1A3A6B',
      createdAt: new Date().toISOString(), createdBy: creatorId,
    }
    db.rooms.push(room)
    db.members.push({ roomId: room.id, userId: creatorId, canView: true, canDownload: true, canUpload: true })
    saveDb(db)
    return room
  },

  // ---- members / permissions ----
  async listMembers(roomId) {
    const db = loadDb()
    return db.members
      .filter((m) => m.roomId === roomId)
      .map((m) => ({ ...m, user: stripPassword(db.users.find((u) => u.id === m.userId) || {}) }))
  },

  async getMembership(roomId, userId) {
    const db = loadDb()
    return db.members.find((m) => m.roomId === roomId && m.userId === userId) || null
  },

  async addMember(roomId, userId) {
    const db = loadDb()
    if (!db.members.some((m) => m.roomId === roomId && m.userId === userId)) {
      db.members.push({ roomId, userId, canView: true, canDownload: false, canUpload: false })
      saveDb(db)
    }
  },

  async updateMemberPerms(roomId, userId, perms) {
    const db = loadDb()
    const member = db.members.find((m) => m.roomId === roomId && m.userId === userId)
    if (!member) throw new Error('Member not found')
    Object.assign(member, perms)
    saveDb(db)
  },

  async removeMember(roomId, userId) {
    const db = loadDb()
    db.members = db.members.filter((m) => !(m.roomId === roomId && m.userId === userId))
    saveDb(db)
  },

  // ---- files & folders ----
  async listItems(roomId, parentId = null) {
    const db = loadDb()
    return db.items
      .filter((i) => i.roomId === roomId && (i.parentId || null) === (parentId || null))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1))
      .map((i) => ({ ...i, uploaderName: db.users.find((u) => u.id === i.uploadedBy)?.name || '—' }))
  },

  async getItem(itemId) {
    const db = loadDb()
    const item = db.items.find((i) => i.id === itemId)
    if (!item) throw new Error('File not found')
    return { ...item, uploaderName: db.users.find((u) => u.id === item.uploadedBy)?.name || '—' }
  },

  async createFolder(roomId, parentId, name, userId) {
    const db = loadDb()
    const folder = {
      id: uid(), roomId, parentId: parentId || null, type: 'folder', name,
      createdAt: new Date().toISOString(), uploadedBy: userId,
    }
    db.items.push(folder)
    saveDb(db)
    return folder
  },

  async uploadFile(roomId, parentId, file, userId) {
    if (file.size > 2 * 1024 * 1024)
      throw new Error('Demo mode caps uploads at 2 MB (localStorage limit). Connect Supabase for real storage.')
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    const db = loadDb()
    const item = {
      id: uid(), roomId, parentId: parentId || null, type: 'file',
      name: file.name, mime: file.type || 'application/octet-stream', size: file.size,
      dataUrl, createdAt: new Date().toISOString(), uploadedBy: userId, views: 0, downloads: 0,
    }
    db.items.push(item)
    saveDb(db)
    return item
  },

  async deleteItem(itemId) {
    const db = loadDb()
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
    saveDb(db)
  },

  async getFileUrl(itemId) {
    const item = await this.getItem(itemId)
    return item.dataUrl
  },

  async trackView(itemId) {
    const db = loadDb()
    const item = db.items.find((i) => i.id === itemId)
    if (item) {
      item.views = (item.views || 0) + 1
      saveDb(db)
    }
  },

  async trackDownload(itemId) {
    const db = loadDb()
    const item = db.items.find((i) => i.id === itemId)
    if (item) {
      item.downloads = (item.downloads || 0) + 1
      saveDb(db)
    }
  },

  // ---- audit ----
  async logAudit({ userId, userName, action, roomId = null, detail }) {
    const db = loadDb()
    db.audit.unshift({
      id: uid(), ts: new Date().toISOString(), userId, userName, action, roomId, detail,
    })
    if (db.audit.length > 500) db.audit.length = 500
    saveDb(db)
  },

  async listAudit({ roomId = null, limit = 100 } = {}) {
    const db = loadDb()
    let rows = [...db.audit].sort((a, b) => new Date(b.ts) - new Date(a.ts))
    if (roomId) rows = rows.filter((a) => a.roomId === roomId)
    return rows.slice(0, limit)
  },

  // ---- analytics ----
  async getStats() {
    const db = loadDb()
    const files = db.items.filter((i) => i.type === 'file')
    const totalBytes = files.reduce((s, f) => s + (f.size || 0), 0)
    const topFiles = [...files].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5)

    // activity by day for the last 14 days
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

    return {
      totalFiles: files.length,
      totalRooms: db.rooms.length,
      totalUsers: db.users.length,
      totalBytes,
      totalViews: files.reduce((s, f) => s + (f.views || 0), 0),
      totalDownloads: files.reduce((s, f) => s + (f.downloads || 0), 0),
      topFiles: topFiles.map((f) => ({ id: f.id, name: f.name, views: f.views || 0, roomId: f.roomId })),
      activityByDay: byDay,
      actionCounts,
    }
  },
}
