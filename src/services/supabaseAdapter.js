// Supabase adapter: same interface as demoAdapter, backed by a real
// Supabase project (Postgres + Auth + Storage). See supabase/schema.sql
// for the required tables and docs/02-architecture-handoff.md for setup.

import { supabase } from '../lib/supabaseClient'

const BUCKET = 'room-files'

const profileFields = 'id, name, email, role, title, status, created_at, last_active'

const toUser = (p) =>
  p && {
    id: p.id, name: p.name, email: p.email, role: p.role,
    title: p.title, status: p.status,
    createdAt: p.created_at, lastActive: p.last_active,
  }

const toRoom = (r) =>
  r && {
    id: r.id, name: r.name, description: r.description, color: r.color,
    createdAt: r.created_at, createdBy: r.created_by,
    archived: r.archived, watermark: r.watermark,
    allowDownload: r.allow_download, expiresAt: r.expires_at,
  }

const toItem = (i) =>
  i && {
    id: i.id, roomId: i.room_id, parentId: i.parent_id, type: i.type, name: i.name,
    mime: i.mime, size: i.size, storagePath: i.storage_path,
    createdAt: i.created_at, uploadedBy: i.uploaded_by,
    views: i.views, downloads: i.downloads,
    uploaderName: i.uploader?.name || '—',
    commentCount: i.comments?.[0]?.count ?? 0,
  }

const toShare = (s) =>
  s && {
    id: s.id, itemId: s.item_id, roomId: s.room_id,
    createdBy: s.created_by, createdByName: s.created_by_name,
    token: s.token, expiresAt: s.expires_at, allowDownload: s.allow_download,
    revoked: s.revoked, views: s.views, createdAt: s.created_at,
    itemName: s.item?.name,
    state: s.revoked ? 'revoked' : s.expires_at && new Date(s.expires_at) < new Date() ? 'expired' : 'active',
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
    const profile = await one(supabase.from('profiles').select(profileFields).eq('id', data.user.id).single())
    if (profile.status === 'pending') {
      await supabase.auth.signOut()
      throw new Error('Your account is awaiting administrator approval')
    }
    if (profile.status === 'suspended') {
      await supabase.auth.signOut()
      throw new Error('This account has been suspended')
    }
    await supabase.from('profiles').update({ last_active: new Date().toISOString() }).eq('id', data.user.id)
    return toUser(profile)
  },

  async register({ name, email, password, title }) {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { name, title: title || '' } },
    })
    if (error) throw new Error(error.message)
    // A DB trigger creates the profile row with status from org_settings.
    if (!data.session) {
      // Email confirmation is enabled on the project: no session until the
      // user clicks the link, and RLS blocks reading the profile as anon.
      return { user: { name, email }, pending: true, reason: 'confirm' }
    }
    const profile = await one(supabase.from('profiles').select(profileFields).eq('id', data.user.id).single())
    if (profile.status === 'pending') {
      await supabase.auth.signOut()
      return { user: toUser(profile), pending: true, reason: 'approval' }
    }
    return { user: toUser(profile), pending: false }
  },

  async signOut() {
    await supabase.auth.signOut()
  },

  async getCurrentUser() {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return null
    const profile = await one(supabase.from('profiles').select(profileFields).eq('id', data.session.user.id).single())
    if (profile.status !== 'active') return null
    return toUser(profile)
  },

  async resetDemo() {
    /* no-op outside demo mode */
  },

  // ---- org settings ----
  async getSettings() {
    const s = await one(supabase.from('org_settings').select('*').eq('id', 1).single())
    return {
      orgName: s.org_name, requireApproval: s.require_approval,
      sessionTimeoutMins: s.session_timeout_mins, watermarkDefault: s.watermark_default,
      emailNotifications: s.email_notifications, passwordMinLength: s.password_min_length,
    }
  },

  async updateSettings(patch) {
    const payload = {}
    if ('orgName' in patch) payload.org_name = patch.orgName
    if ('requireApproval' in patch) payload.require_approval = patch.requireApproval
    if ('sessionTimeoutMins' in patch) payload.session_timeout_mins = patch.sessionTimeoutMins
    if ('watermarkDefault' in patch) payload.watermark_default = patch.watermarkDefault
    if ('emailNotifications' in patch) payload.email_notifications = patch.emailNotifications
    if ('passwordMinLength' in patch) payload.password_min_length = patch.passwordMinLength
    await one(supabase.from('org_settings').update(payload).eq('id', 1).select())
    return this.getSettings()
  },

  // ---- users ----
  async listUsers() {
    const rows = await one(supabase.from('profiles').select(profileFields).order('name'))
    return rows.map(toUser)
  },

  async createUser({ name, email, role, title }) {
    // Invitation flow: an edge function (service role) creates the auth user.
    const { data, error } = await supabase.functions.invoke('invite-user', {
      body: { name, email, role, title },
    })
    if (error)
      throw new Error(
        'Direct invitations need the invite-user edge function deployed. ' +
          'For now, ask them to register themselves — they will appear under Access requests for your approval.'
      )
    return data
  },

  async changePassword(_userId, _currentPassword, newPassword) {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw new Error(error.message)
  },

  async updateUser(userId, patch) {
    const payload = {}
    for (const k of ['role', 'status', 'title', 'name']) if (k in patch) payload[k] = patch[k]
    const row = await one(
      supabase.from('profiles').update(payload).eq('id', userId).select(profileFields).single()
    )
    return toUser(row)
  },

  // ---- rooms ----
  async listRooms(userId, isAdmin, { includeArchived = false } = {}) {
    let query = supabase
      .from('rooms')
      .select('*, room_members(count), items(count), questions(count)')
    if (!isAdmin) {
      const memberships = await one(supabase.from('room_members').select('room_id').eq('user_id', userId))
      query = query.in('id', memberships.map((m) => m.room_id))
    }
    if (!includeArchived) query = query.eq('archived', false)
    const rows = await one(query.order('created_at', { ascending: false }))
    // open-question counts need a second pass (filtered count)
    const openQ = await one(supabase.from('questions').select('room_id').eq('status', 'open'))
    const openByRoom = {}
    openQ.forEach((q) => { openByRoom[q.room_id] = (openByRoom[q.room_id] || 0) + 1 })
    return rows.map((r) => ({
      ...toRoom(r),
      memberCount: r.room_members?.[0]?.count ?? 0,
      fileCount: r.items?.[0]?.count ?? 0,
      openQuestions: openByRoom[r.id] || 0,
    }))
  },

  async getRoom(roomId) {
    return toRoom(await one(supabase.from('rooms').select('*').eq('id', roomId).single()))
  },

  async createRoom({ name, description, color }, creatorId) {
    const settings = await this.getSettings()
    const r = await one(
      supabase.from('rooms').insert({
        name, description, color, created_by: creatorId,
        archived: false, watermark: settings.watermarkDefault, allow_download: true,
      }).select().single()
    )
    await supabase.from('room_members').insert({
      room_id: r.id, user_id: creatorId, can_view: true, can_download: true, can_upload: true,
    })
    return toRoom(r)
  },

  async updateRoom(roomId, patch) {
    const payload = {}
    if ('name' in patch) payload.name = patch.name
    if ('description' in patch) payload.description = patch.description
    if ('color' in patch) payload.color = patch.color
    if ('archived' in patch) payload.archived = patch.archived
    if ('watermark' in patch) payload.watermark = patch.watermark
    if ('allowDownload' in patch) payload.allow_download = patch.allowDownload
    if ('expiresAt' in patch) payload.expires_at = patch.expiresAt
    const r = await one(supabase.from('rooms').update(payload).eq('id', roomId).select().single())
    return toRoom(r)
  },

  // ---- members / permissions ----
  async listMembers(roomId) {
    const rows = await one(
      supabase
        .from('room_members')
        .select(`room_id, user_id, can_view, can_download, can_upload, user:profiles(${profileFields})`)
        .eq('room_id', roomId)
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
    await one(supabase.from('room_members').update(payload).eq('room_id', roomId).eq('user_id', userId).select())
  },

  async removeMember(roomId, userId) {
    await one(supabase.from('room_members').delete().eq('room_id', roomId).eq('user_id', userId).select())
  },

  // ---- files & folders ----
  async listItems(roomId, parentId = null) {
    let query = supabase
      .from('items')
      .select('*, uploader:profiles(name), comments(count)')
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

  async renameItem(itemId, name) {
    const row = await one(supabase.from('items').update({ name }).eq('id', itemId).select().single())
    return toItem(row)
  },

  async deleteItem(itemId) {
    const item = await this.getItem(itemId)
    if (item.type === 'file' && item.storagePath) {
      await supabase.storage.from(BUCKET).remove([item.storagePath])
    }
    // child rows cascade via FK constraints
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

  // ---- global search ----
  async searchAll(query, userId, isAdmin) {
    const like = `%${query}%`
    let roomIds = null
    if (!isAdmin) {
      const memberships = await one(supabase.from('room_members').select('room_id').eq('user_id', userId))
      roomIds = memberships.map((m) => m.room_id)
    }
    let roomQ = supabase.from('rooms').select('*').eq('archived', false).or(`name.ilike.${like},description.ilike.${like}`).limit(5)
    if (roomIds) roomQ = roomQ.in('id', roomIds)
    let itemQ = supabase.from('items').select('*, room:rooms(name)').ilike('name', like).limit(8)
    if (roomIds) itemQ = itemQ.in('room_id', roomIds)
    const [rooms, items, users] = await Promise.all([
      one(roomQ),
      one(itemQ),
      isAdmin
        ? one(supabase.from('profiles').select(profileFields).or(`name.ilike.${like},email.ilike.${like}`).limit(4))
        : Promise.resolve([]),
    ])
    return {
      rooms: rooms.map(toRoom),
      items: items.map((i) => ({ ...toItem(i), roomName: i.room?.name || '' })),
      users: users.map(toUser),
    }
  },

  // ---- share links ----
  async createShare({ itemId, roomId, userId, userName, expiresInDays, allowDownload }) {
    const item = await this.getItem(itemId)
    const slug = item.name.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 24)
    const token = `${slug}-${crypto.randomUUID().slice(0, 6)}`
    const row = await one(
      supabase.from('shares').insert({
        item_id: itemId, room_id: roomId,
        created_by: userId, created_by_name: userName,
        token,
        expires_at: expiresInDays ? new Date(Date.now() + expiresInDays * 86400000).toISOString() : null,
        allow_download: !!allowDownload, revoked: false, views: 0,
      }).select().single()
    )
    return toShare(row)
  },

  async listShares(roomId = null) {
    let query = supabase.from('shares').select('*, item:items(name)').order('created_at', { ascending: false })
    if (roomId) query = query.eq('room_id', roomId)
    const rows = await one(query)
    return rows.map(toShare)
  },

  async revokeShare(shareId) {
    await one(supabase.from('shares').update({ revoked: true }).eq('id', shareId).select())
  },

  async getShareByToken(token) {
    // Anonymous-safe: the definer RPC exposes exactly one share per valid
    // token — visitors never touch the RLS-protected tables directly.
    const { data, error } = await supabase.rpc('resolve_share', { share_token: token })
    if (error) throw new Error(error.message)
    if (!data) throw new Error('This link is invalid, expired or revoked')
    return {
      share: toShare(data.share),
      item: toItem(data.item),
      room: data.room,
    }
  },

  async getSharedFileUrl(item) {
    // The storage policy allows signing URLs only for objects with an
    // active share, so this works without a session.
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(item.storagePath, 300)
    if (error) throw new Error(error.message)
    return data.signedUrl
  },

  async trackShareView({ shareId, roomId, itemName, visitorEmail }) {
    await supabase.rpc('increment_share_views', { share_id: shareId })
    await this.logAudit({
      userId: null, userName: visitorEmail || 'External visitor',
      action: 'share.view', roomId,
      detail: `Opened share link for "${itemName || 'document'}"`,
    })
  },

  // ---- comments ----
  async listComments(itemId) {
    const rows = await one(
      supabase.from('comments').select('*').eq('item_id', itemId).order('ts', { ascending: true })
    )
    return rows.map((c) => ({
      id: c.id, itemId: c.item_id, roomId: c.room_id,
      userId: c.user_id, userName: c.user_name, text: c.text, ts: c.ts,
    }))
  },

  async addComment({ itemId, roomId, userId, userName, text }) {
    const c = await one(
      supabase.from('comments').insert({
        item_id: itemId, room_id: roomId, user_id: userId, user_name: userName, text,
      }).select().single()
    )
    return { id: c.id, itemId: c.item_id, roomId: c.room_id, userId: c.user_id, userName: c.user_name, text: c.text, ts: c.ts }
  },

  async deleteComment(commentId) {
    await one(supabase.from('comments').delete().eq('id', commentId).select())
  },

  // ---- Q&A ----
  async listQuestions(roomId) {
    const rows = await one(
      supabase.from('questions').select('*, answers(*)').eq('room_id', roomId).order('ts', { ascending: false })
    )
    return rows.map((q) => ({
      id: q.id, roomId: q.room_id, userId: q.user_id, userName: q.user_name,
      text: q.text, ts: q.ts, status: q.status,
      answers: (q.answers || [])
        .sort((a, b) => new Date(a.ts) - new Date(b.ts))
        .map((a) => ({ id: a.id, questionId: a.question_id, userId: a.user_id, userName: a.user_name, text: a.text, ts: a.ts })),
    }))
  },

  async askQuestion({ roomId, userId, userName, text }) {
    const q = await one(
      supabase.from('questions').insert({ room_id: roomId, user_id: userId, user_name: userName, text, status: 'open' }).select().single()
    )
    return { id: q.id, roomId: q.room_id, userId: q.user_id, userName: q.user_name, text: q.text, ts: q.ts, status: q.status, answers: [] }
  },

  async answerQuestion({ questionId, userId, userName, text }) {
    const a = await one(
      supabase.from('answers').insert({ question_id: questionId, user_id: userId, user_name: userName, text }).select().single()
    )
    await supabase.from('questions').update({ status: 'answered' }).eq('id', questionId)
    return { id: a.id, questionId: a.question_id, userId: a.user_id, userName: a.user_name, text: a.text, ts: a.ts }
  },

  // ---- integrations ----
  async getIntegrations() {
    const rows = await one(supabase.from('integrations').select('*'))
    return rows.map((i) => ({
      provider: i.provider, connected: i.connected,
      connectedBy: i.connected_by, connectedAt: i.connected_at, config: i.config || {},
    }))
  },

  async setIntegration(provider, patch) {
    const payload = {}
    if ('connected' in patch) payload.connected = patch.connected
    if (patch.config) {
      const current = await one(supabase.from('integrations').select('config').eq('provider', provider).single())
      payload.config = { ...(current.config || {}), ...patch.config }
    }
    if (patch.connectedBy !== undefined) payload.connected_by = patch.connectedBy
    if (patch.connected) payload.connected_at = new Date().toISOString()
    const i = await one(supabase.from('integrations').update(payload).eq('provider', provider).select().single())
    return { provider: i.provider, connected: i.connected, connectedBy: i.connected_by, connectedAt: i.connected_at, config: i.config || {} }
  },

  async sendEnvelope({ itemId, itemName, roomId, recipient, sentBy }) {
    const e = await one(
      supabase.from('envelopes').insert({
        item_id: itemId, item_name: itemName, room_id: roomId,
        recipient, status: 'sent', sent_by: sentBy,
      }).select().single()
    )
    return { id: e.id, itemId: e.item_id, itemName: e.item_name, roomId: e.room_id, recipient: e.recipient, status: e.status, sentBy: e.sent_by, sentAt: e.sent_at, completedAt: e.completed_at }
  },

  async listEnvelopes() {
    const rows = await one(supabase.from('envelopes').select('*').order('sent_at', { ascending: false }))
    return rows.map((e) => ({
      id: e.id, itemId: e.item_id, itemName: e.item_name, roomId: e.room_id,
      recipient: e.recipient, status: e.status, sentBy: e.sent_by,
      sentAt: e.sent_at, completedAt: e.completed_at,
    }))
  },

  async completeEnvelope(envelopeId) {
    const e = await one(
      supabase.from('envelopes').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', envelopeId).select().single()
    )
    return { id: e.id, status: e.status, completedAt: e.completed_at }
  },

  // ---- audit ----
  async logAudit({ userId, userName, action, roomId = null, detail }) {
    await supabase.from('audit_log').insert({
      user_id: userId, user_name: userName, action, room_id: roomId, detail,
    })
  },

  async listAudit({ roomId = null, action = null, q = null, limit = 200 } = {}) {
    let query = supabase.from('audit_log').select('*').order('ts', { ascending: false }).limit(limit)
    if (roomId) query = query.eq('room_id', roomId)
    if (action) query = query.like('action', `${action}%`)
    if (q) query = query.or(`detail.ilike.%${q}%,user_name.ilike.%${q}%`)
    const rows = await one(query)
    return rows.map((a) => ({
      id: a.id, ts: a.ts, userId: a.user_id, userName: a.user_name,
      action: a.action, roomId: a.room_id, detail: a.detail,
    }))
  },

  // ---- analytics ----
  async getStats() {
    const [files, rooms, users, audit, shares, questions, members] = await Promise.all([
      one(supabase.from('items').select('id, name, size, views, downloads, room_id').eq('type', 'file')),
      one(supabase.from('rooms').select('id, name, color, archived')),
      one(supabase.from('profiles').select('id, status')),
      one(supabase.from('audit_log').select('ts, action').gte('ts', new Date(Date.now() - 14 * 86400000).toISOString())),
      one(supabase.from('shares').select('id, revoked, expires_at')),
      one(supabase.from('questions').select('id, room_id, status')),
      one(supabase.from('room_members').select('room_id')),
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

    const activeRooms = rooms.filter((r) => !r.archived)
    const roomBreakdown = activeRooms.map((r) => {
      const roomFiles = files.filter((f) => f.room_id === r.id)
      return {
        id: r.id, name: r.name, color: r.color,
        files: roomFiles.length,
        views: roomFiles.reduce((s, f) => s + (f.views || 0), 0),
        downloads: roomFiles.reduce((s, f) => s + (f.downloads || 0), 0),
        members: members.filter((m) => m.room_id === r.id).length,
        openQuestions: questions.filter((qn) => qn.room_id === r.id && qn.status === 'open').length,
      }
    })

    return {
      totalFiles: files.length,
      totalRooms: activeRooms.length,
      totalUsers: users.filter((u) => u.status === 'active').length,
      pendingUsers: users.filter((u) => u.status === 'pending').length,
      totalBytes: files.reduce((s, f) => s + (f.size || 0), 0),
      totalViews: files.reduce((s, f) => s + (f.views || 0), 0),
      totalDownloads: files.reduce((s, f) => s + (f.downloads || 0), 0),
      activeShares: shares.filter((s) => !s.revoked && (!s.expires_at || new Date(s.expires_at) > new Date())).length,
      openQuestions: questions.filter((qn) => qn.status === 'open').length,
      topFiles: [...files]
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 5)
        .map((f) => ({ id: f.id, name: f.name, views: f.views || 0, roomId: f.room_id })),
      activityByDay: byDay,
      actionCounts,
      roomBreakdown,
    }
  },
}
