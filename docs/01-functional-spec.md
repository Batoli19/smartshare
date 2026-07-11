# SmartShare — Functional Specification

**Version:** 2.0 · **Date:** 11 July 2026 · **Status:** Pitch-ready working product

## 1. Purpose

The company currently licenses an outsourced virtual data room (SmartRoom) for secure document
sharing. SmartShare demonstrates that this capability can be delivered in-house — eliminating
recurring licence costs and keeping sensitive data under company control.

Version 2 covers the full requirement set: user management, virtual data rooms, document
management, security, collaboration, reporting, integrations, mobile access and administration.

## 2. Feature map vs. the incumbent

| SmartRoom capability | SmartShare v2 status |
|---|---|
| Secure workspaces (data rooms) | ✅ Implemented, with archiving and access expiry |
| Folder/file management, upload/download | ✅ Implemented (drag-and-drop, rename, per-room + global search) |
| Per-user, per-room permissions | ✅ Implemented (view / download / upload, plus room-level download master switch) |
| Watermarked secure viewing | ✅ Implemented (identity + timestamp tiling, right-click blocked) |
| Encryption at rest | ✅ Implemented (AES-256-GCM client-side in demo; storage-level in Supabase mode) |
| Full activity audit trail | ✅ Implemented (filterable, searchable, CSV export) |
| Usage analytics / reporting | ✅ Implemented (KPIs, 14-day activity, activity mix, per-room breakdown) |
| Remote revocation | ✅ Removing a member, suspending an account or revoking a share link blocks access immediately |
| External share links (expiring, revocable) | ✅ Implemented (email gate, expiry, view-only or download, revocation, view tracking) |
| Q&A workflows | ✅ Implemented (open/answered lifecycle, threaded answers) |
| Document comments | ✅ Implemented (per-document threads) |
| E-signature | ✅ DocuSign envelope flow (simulated connection, production-shaped) |
| Office 365 | ✅ Connection flow (simulated), open-in-Office positioning |
| Email notifications | ✅ Preference model (upload alerts, Q&A alerts, digest) |
| Self-registration + admin approval | ✅ Implemented |
| Mobile access | ✅ Fully responsive web app |
| Desktop sync (SmartDrive) | ❌ Out of scope |

## 3. Roles and access model

| Role | Rights |
|---|---|
| **Administrator** | Everything: rooms, people, security policy, reports, audit, integrations, administration |
| **Contributor** | Member of assigned rooms; may upload/download where granted; can answer Q&A |
| **Viewer** | Member of assigned rooms; typically watermarked view-only |

Account lifecycle: `pending` (self-registered, awaiting approval) → `active` → `suspended`
(reversible). Suspension cuts all access immediately.

Room access is by explicit membership only — non-members cannot see a room exists (admins
excepted). Within a room, each member carries independent **view / download / upload** flags.
Room-level security overlays personal rights: watermark toggle, download master switch, and an
optional access-expiry date.

## 4. Security controls

1. **Encryption at rest** — documents encrypted with AES-256-GCM before persistence (demo mode
   uses WebCrypto in the browser; Supabase mode inherits storage-level encryption + signed URLs).
2. **Identity watermarking** — viewer's name, email and timestamp tiled across every page.
3. **Download restriction** — per person and per room; view-only users read in the secure viewer.
4. **Share-link controls** — email identification gate, expiry, view-only default, one-click
   revocation, per-link view counts, full audit logging.
5. **Audit trail** — every sign-in, registration, view, download, upload, rename, delete,
   permission change, share event, Q&A event and admin change is recorded and exportable.
6. **Session policy** — configurable session timeout and minimum password length.

## 5. Modules

- **Dashboard** — greeting, pending-approval callout, workspace KPIs, room quick access, live activity.
- **Data rooms** — create (colour-coded), archive/restore, expiry; per-room tabs: Documents,
  Q&A, People, Activity (admin), Security (admin).
- **Secure viewer** — watermarked PDF/image/text rendering, comments, signature dispatch, gated download.
- **External share** — `/share/:token` public route with email gate and watermarked viewing.
- **People** — approvals, invitations, platform roles, suspension.
- **Reports** — KPI strip, activity chart, activity mix, per-room table, top documents, CSV export.
- **Audit** — full trail with action/room/text filters and CSV export.
- **Integrations** — Email, Microsoft 365, DocuSign; connection state persisted; DocuSign
  envelopes tracked (sent → signed).
- **Administration** — workspace name, security policy, system health, demo reset.
- **Global search** — Ctrl+K palette across rooms, documents, folders and people, scoped to the
  caller's access.

## 6. Modes of operation

| Mode | Backend | Use |
|---|---|---|
| **Demo** | Seeded, AES-encrypted localStorage | Pitching anywhere with zero infrastructure |
| **Production** | Supabase (Auth + Postgres RLS + Storage) | Real deployment; same UI, same adapter interface |

The switch is automatic: presence of `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` selects the
Supabase adapter. See `supabase/schema.sql` for the schema, RLS policies, triggers and counters.
