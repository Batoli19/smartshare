# SmartShare — Functional Specification

**Version:** 0.1 (prototype) · **Date:** 4 July 2026 · **Status:** Working prototype

## 1. Purpose

The company currently licenses an outsourced virtual data room (SmartRoom) for secure
document sharing. SmartShare is an internally-built prototype demonstrating that the core
functionality in day-to-day use can be delivered in-house, eliminating recurring licence
costs and keeping sensitive data under company control.

This document describes exactly what the prototype does today, and what is planned next.

## 2. Feature map vs. the incumbent

| SmartRoom capability | SmartShare status |
|---|---|
| Secure workspaces (data rooms) | ✅ Implemented |
| Folder/file management, upload/download | ✅ Implemented |
| Per-user, per-room permissions (view/print/save) | ✅ Implemented (view / download / upload) |
| Watermarked secure viewing | ✅ Implemented |
| Full activity audit trail | ✅ Implemented |
| Usage analytics / reporting | ✅ Implemented (dashboard) |
| SmartLock (remote revocation) | 🔶 Partial — removing a member or revoking view rights immediately blocks access; downloaded copies are out of scope |
| External share links (expiring, password) | 🕐 Planned — phase 2 |
| Email-in (SmartMail) | 🕐 Planned — phase 2 |
| Desktop sync (SmartDrive) | ❌ Out of scope for prototype |
| Q&A workflows | ❌ Out of scope for prototype |

## 3. Roles

| Role | Rights |
|---|---|
| **Admin** | Everything: create rooms, manage users and roles, set permissions, see all rooms, analytics, full audit trail |
| **Contributor** | Member of assigned rooms; may upload/download where granted |
| **Viewer** | Member of assigned rooms; typically view-only (watermarked viewer, no download) |

Room-level permissions override nothing — they are the *only* source of access inside a
room. A user who is not a member of a room cannot see that it exists (admins excepted).

## 4. Functional requirements (implemented)

### 4.1 Authentication
- FR-1: Users sign in with email + password.
- FR-2: Sessions persist across browser restarts until sign-out.
- FR-3: Every sign-in and sign-out is written to the audit log.
- FR-4: Unauthenticated users are redirected to the login page; admin pages redirect non-admins.

### 4.2 Data rooms
- FR-5: Admins create data rooms with a name, description and accent colour.
- FR-6: Users see only rooms they are members of; admins see all rooms.
- FR-7: Room cards show live file and member counts.

### 4.3 Files & folders
- FR-8: Nested folder hierarchy per room, with breadcrumb navigation.
- FR-9: Members with upload rights can upload files and create folders.
- FR-10: Deleting a folder cascades to its contents. Only admins or the uploader may delete.
- FR-11: File rows show size, uploader, age and view count.
- FR-12: Demo mode caps uploads at 2 MB (localStorage limit); Supabase mode uses real object storage.

### 4.4 Permissions
- FR-13: Per member, per room, three independent toggles: **view**, **download**, **upload**.
- FR-14: Admins add/remove room members; new members start view-only.
- FR-15: Every permission change is audited with who/what/when.
- FR-16: Revoking view instantly blocks the room and its documents for that user.

### 4.5 Secure viewer
- FR-17: Documents open inside the app — PDFs, images and text render in-browser.
- FR-18: A tiled watermark shows the viewer's name, email, and timestamp across the document.
- FR-19: The Download button appears only when the member has download rights; view-only users see a "view-only" badge.
- FR-20: Right-click is disabled in the viewer; PDF toolbar is suppressed.
- FR-21: Every open is recorded (`file.view`) and increments the document's view counter.

### 4.6 Audit trail
- FR-22: All security-relevant events are recorded: `auth.login/logout`, `file.view/upload/download/delete`, `folder.create/delete`, `permission.change`, `room.create`, `user.invite`, `user.role`.
- FR-23: Admins have a global audit page with full-text search and category filters.
- FR-24: Each room has an Activity tab scoped to that room.

### 4.7 Users & roles (admin)
- FR-25: Admins invite users with a name, email and role.
- FR-26: Admins change user roles inline; the change is audited.

### 4.8 Analytics (admin)
- FR-27: KPIs: total documents, views, downloads, storage used, rooms, users.
- FR-28: 14-day activity line chart and activity-mix doughnut chart.
- FR-29: Most-viewed documents leaderboard.

## 5. Non-functional requirements

- NFR-1: **Zero-infrastructure demo** — with no environment variables the app runs a fully
  seeded in-browser demo; the pitch requires nothing but `npm run dev`.
- NFR-2: **Backend switch** — setting two env vars flips the identical UI onto Supabase
  (Postgres + row-level security + private object storage) with no code changes.
- NFR-3: Server-side enforcement in production mode: RLS policies mirror every client-side
  permission check (see schema.sql), so the API cannot be bypassed from devtools.
- NFR-4: Files in production are stored in a private bucket; the viewer uses short-lived
  (5-minute) signed URLs.
- NFR-5: Responsive UI down to 375 px wide; the design system is documented and reusable.

## 6. Phase 2 candidates (post-pitch)

1. **External share links** — expiring, optional password, view-only, watermarked with the recipient's email.
2. **Q&A module** — per-room question threads with permission-aware visibility (M&A workflow).
3. **Bulk upload & drag-drop folders**, ZIP export for permitted users.
4. **Email notifications** — new document, permission granted, weekly digest.
5. **PDF rendering via pdf.js** — removes reliance on the browser's native viewer, enables true print-blocking and per-page watermark burn-in.
6. **SSO** — Microsoft Entra ID via Supabase Auth for company accounts.
