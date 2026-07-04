// Supabase adapter: same interface as demoAdapter, backed by a real
// Supabase project (Postgres + Auth + Storage). See supabase/schema.sql
// for the required tables, and docs/02-architecture-handoff.md for setup.

import { supabase } from '../lib/supabaseClient'

const BUCKET = 'room-files'

const profileFields = 'id, name, email, role, created_at, last_active'

const toUser = (p) =>
  p && {
    id: p.id, name: p.name, email: p.email, role: p.role,
    createdAt: p.created_at, lastActive: p.last_active,
  }

const toItem = (i) =>
  i && {
    id: i.id, roomId: i.room_id, parentId: i.parent_id, type: i.type, name: i.name,
    mime: i.mime, size: i.size, storagePath: i.storage_path,
    createdAt: i.created_at, uploadedBy: i.uploaded_by,
    views: i.views, downloads: i.downloads,
    uploaderName: i.uploader?.name || '—',
  }

async function one(query) {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

export const supabaseAdapter = {
  mode: 'supabase',

  // ---- auth ----
  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    const profile = await one(
      supabase.from('profiles').select(profileFields).eq('id', data.user.id).single()
    )
    await supabase.from('profiles').update({ last_active: new Date().toISOString() }).eq('id', data.user.id)
    return toUser(profile)
  },

  async signOut() {
    await supabase.auth.signOut()
  },

  async getCurrentUser() {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return null
    const profile = await one(
      supabase.from('profiles').select(profileFields).eq('id', data.session.user.id).single()
    )
    return toUser(profile)
  },

  async resetDemo() {
    /* no-op outside demo mode */
  },

  // ---- users ----
  async listUsers() {
    const rows = await one(supabase.from('profiles').select(profileFields).order('name'))
    return rows.map(toUser)
  },

  async createUser({ name, email, role }) {
    // Invitation flow: an edge function (service role) creates the auth user;
    // see docs. Here we call it via RPC.
    const { data, error } = await supabase.functions.invoke('invite-user', {
      body: { name, email, role },
    })
    if (error) throw new Error(error.message)
    return data
  },

  async updateUserRole(userId, role) {
    const row = await one(
      supabase.from('profiles').update({ role }).eq('id', userId).select(profileFields).single()
    )
    return toUser(row)
  },

  // ---- rooms ----
  async listRooms(userId, isAdmin) {
    let query = supabase
      .from('rooms')
      .select('id, name, description, color, created_at, created_by, room_members(count), items(count)')
    if (!isAdmin) {
      const memberships = await one(
        supabase.from('room_members').select('room_id').eq('user_id', userId)
      )
      query = query.in('id', memberships.map((m) => m.room_id))
    }
    const rows = await one(query.order('created_at', { ascending: false }))
    return rows.map((r) => ({
      id: r.id, name: r.name, description: r.description, color: r.color,
      createdAt: r.created_at, createdBy: r.created_by,
      memberCount: r.room_members?.[0]?.count ?? 0,
      fileCount: r.items?.[0]?.count ?? 0,
    }))
  },

  async getRoom(roomId) {
    const r = await one(supabase.from('rooms').select('*').eq('id', roomId).single())
    return { id: r.id, name: r.name, description: r.description, color: r.color, createdAt: r.created_at, createdBy: r.created_by }
  },

  async createRoom({ name, description, color }, creatorId) {
    const r = await one(
      supabase.from('rooms').insert({ name, description, color, created_by: creatorId }).select().single()
    )
    await supabase.from('room_members').insert({
      room_id: r.id, user_id: creatorId, can_view: true, can_download: true, can_upload: true,
    })
    return { id: r.id, name: r.name, description: r.description, color: r.color, createdAt: r.created_at, createdBy: r.created_by }
  },

  // ---- members / permissions ----
  async listMembers(roomId) {
    const rows = await one(
      supabase.from('room_members').select(`room_id, user_id, can_view, can_download, can_upload, user:profiles(${profileFields})`).eq('room_id', roomId)
    )
    return rows.map((m) => ({
      roomId: m.room_id, userId: m.user_id,
      canView: m.can_view, canDownload: m.can_download, canUpload: m.can_upload,
      user: toUser(m.user),
    }))
  },

  async getMembership(roomId, userId) {
    const { data } = await supabase
      .from('room_members').select('*').eq('room_id', roomId).eq('user_id', userId).maybeSingle()
    return data
      ? { roomId: data.room_id, userId: data.user_id, canView: data.can_view, canDownload: data.can_download, canUpload: data.can_upload }
      : null
  },

  async addMember(roomId, userId) {
    await one(
      supabase.from('room_members').upsert({
        room_id: roomId, user_id: userId, can_view: true, can_download: false, can_upload: false,
      }).select()
    )
  },

  async updateMemberPerms(roomId, userId, perms) {
    const payload = {}
    if ('canView' in perms) payload.can_view = perms.canView
    if ('canDownload' in perms) payload.can_download = perms.canDownload
    if ('canUpload' in perms) payload.can_upload = perms.canUpload
    await one(
      supabase.from('room_members').update(payload).eq('room_id', roomId).eq('user_id', userId).select()
    )
  },

  async removeMember(roomId, userId) {
    await one(supabase.from('room_members').delete().eq('room_id', roomId).eq('user_id', userId).select())
  },

  // ---- files & folders ----
  async listItems(roomId, parentId = null) {
    let query = supabase
      .from('items')
      .select('*, uploader:profiles(name)')
      .eq('room_id', roomId)
    query = parentId ? query.eq('parent_id', parentId) : query.is('parent_id', null)
    const rows = await one(query.order('type').order('name'))
    return rows.map(toItem)
  },

  async getItem(itemId) {
    const row = await one(supabase.from('items').select('*, uploader:profiles(name)').eq('id', itemId).single())
    return toItem(row)
  },

  async createFolder(roomId, parentId, name, userId) {
    const row = await one(
      supabase.from('items').insert({
        room_id: roomId, parent_id: parentId, type: 'folder', name, uploaded_by: userId,
      }).select().single()
    )
    return toItem(row)
  },

  async uploadFile(roomId, parentId, file, userId) {
    const path = `${roomId}/${crypto.randomUUID()}-${file.name}`
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file)
    if (upErr) throw new Error(upErr.message)
    const row = await one(
      supabase.from('items').insert({
        room_id: roomId, parent_id: parentId, type: 'file', name: file.name,
        mime: file.type || 'application/octet-stream', size: file.size,
        storage_path: path, uploaded_by: userId, views: 0, downloads: 0,
      }).select().single()
    )
    return toItem(row)
  },

  async deleteItem(itemId) {
    const item = await this.getItem(itemId)
    if (item.type === 'file' && item.storagePath) {
      await supabase.storage.from(BUCKET).remove([item.storagePath])
    }
    await one(supabase.from('items').delete().eq('id', itemId).select())
  },

  async getFileUrl(itemId) {
    const item = await this.getItem(itemId)
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(item.storagePath, 300)
    if (error) throw new Error(error.message)
    return data.signedUrl
  },

  async trackView(itemId) {
    await supabase.rpc('increment_views', { item_id: itemId })
  },

  async trackDownload(itemId) {
    await supabase.rpc('increment_downloads', { item_id: itemId })
  },

  // ---- audit ----
  async logAudit({ userId, userName, action, roomId = null, detail }) {
    await supabase.from('audit_log').insert({
      user_id: userId, user_name: userName, action, room_id: roomId, detail,
    })
  },

  async listAudit({ roomId = null, limit = 100 } = {}) {
    let query = supabase.from('audit_log').select('*').order('ts', { ascending: false }).limit(limit)
    if (roomId) query = query.eq('room_id', roomId)
    const rows = await one(query)
    return rows.map((a) => ({
      id: a.id, ts: a.ts, userId: a.user_id, userName: a.user_name,
      action: a.action, roomId: a.room_id, detail: a.detail,
    }))
  },

  // ---- analytics ----
  async getStats() {
    const [files, rooms, users, audit] = await Promise.all([
      one(supabase.from('items').select('id, name, size, views, downloads, room_id').eq('type', 'file')),
      one(supabase.from('rooms').select('id')),
      one(supabase.from('profiles').select('id')),
      one(supabase.from('audit_log').select('ts, action').gte('ts', new Date(Date.now() - 14 * 86400000).toISOString())),
    ])

    const byDay = {}
    for (let d = 13; d >= 0; d--) {
      const day = new Date()
      day.setDate(day.getDate() - d)
      byDay[day.toISOString().slice(0, 10)] = 0
    }
    audit.forEach((a) => {
      const key = a.ts.slice(0, 10)
      if (key in byDay) byDay[key] += 1
    })
    const actionCounts = {}
    audit.forEach((a) => {
      const group = a.action.split('.')[0]
      actionCounts[group] = (actionCounts[group] || 0) + 1
    })

    return {
      totalFiles: files.length,
      totalRooms: rooms.length,
      totalUsers: users.length,
      totalBytes: files.reduce((s, f) => s + (f.size || 0), 0),
      totalViews: files.reduce((s, f) => s + (f.views || 0), 0),
      totalDownloads: files.reduce((s, f) => s + (f.downloads || 0), 0),
      topFiles: [...files]
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 5)
        .map((f) => ({ id: f.id, name: f.name, views: f.views || 0, roomId: f.room_id })),
      activityByDay: byDay,
      actionCounts,
    }
  },
}
