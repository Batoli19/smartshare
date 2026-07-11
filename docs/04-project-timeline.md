# SmartShare — 3-Week Project Timeline

**Team:** Dev A (frontend & experience) + Dev B (data, security & pitch)
**Cadence:** work every day, 21 days total. Evening sync (15 min) daily; `main` always demoable.
**Start:** Day 1 = project kickoff. Adjust calendar dates when the start date is fixed.

> Status note: the scaffold committed to this repo already covers most of Week 1 and part
> of Week 2 (marked ✅ in [03-task-allocation.md](03-task-allocation.md)). Where a day's
> work is already done, use the day to review, harden and test that area instead —
> the checkpoints still apply.

## Week 1 — Foundation & core VDR

| Day | Dev A (frontend) | Dev B (data & security) | Checkpoint |
|---|---|---|---|
| 1 | Scaffold Vite + React, fonts, global CSS, folder structure | Define `dataService` contract; agree action names for audit events | Repo builds, contract signed off |
| 2 | Design-system components: Button, Card, Badge, Input | Demo adapter: DB load/save, seeding, users + sessions | Components render in a scratch page |
| 3 | Modal, Spinner, EmptyState, Breadcrumb, KPICard | Demo adapter: rooms, members, items CRUD | Adapter passes a manual test script |
| 4 | Navbar (floating pill, scroll-aware), Footer, PageWrapper, PageLoader | Seed realism: rooms/folders/files that mirror the company's real usage; sample PDF generator | App shell navigable |
| 5 | Login page + AuthContext + ProtectedRoute | Audit logging plumbed into every adapter mutation | Sign-in/out works, events recorded |
| 6 | Dashboard (KPIs, room shortcuts, recent activity) | `getStats()` aggregation for dashboard/analytics | Dashboard shows live seeded numbers |
| 7 | **QA pass together:** click every flow, fix breakages, responsive check at 375/768/1280 px | | **M1: demoable core shell** |

## Week 2 — Security features (the pitch differentiators)

| Day | Dev A (frontend) | Dev B (data & security) | Checkpoint |
|---|---|---|---|
| 8 | Rooms list + create-room modal | Membership checks: room visibility by membership | Non-members cannot see a room |
| 9 | Room detail: Files tab (breadcrumbs, folders, upload, delete) | Upload/delete in adapter incl. folder cascade | Files round-trip in demo mode |
| 10 | Secure viewer: blob URLs, PDF/image/text rendering | Permissions tab: member list, view/download/upload toggles, add/remove member | Toggles change behaviour live |
| 11 | Viewer: tiled identity watermark, right-click block, view-only state | Room Activity tab + global Audit page (search + filter chips) | Watermark shows viewer's name/email/time |
| 12 | Users & roles page UI | Supabase project: run schema.sql, private bucket, first admin user | Supabase project live |
| 13 | Analytics page: KPI row + 14-day line chart | Supabase adapter: auth, rooms, members, items | App boots against Supabase |
| 14 | Analytics: doughnut + top-documents leaderboard | Supabase adapter: storage upload/signed URLs, audit, stats | **M2: feature-complete in both modes** |

## Week 3 — Hardening, deployment & the pitch

| Day | Dev A (frontend) | Dev B (data & security) | Checkpoint |
|---|---|---|---|
| 15 | Responsive + micro-interaction polish across all pages | RLS verification: attempt every blocked action via devtools/API; record results | RLS checklist signed off |
| 16 | Empty/error states audit; loading states | `invite-user` edge function (or documented manual flow) | New user can be onboarded end-to-end |
| 17 | Fix list from Day 15–16 findings | Deploy to static host + SPA fallback + env vars | Preview URL shared internally |
| 18 | UI freeze — bug fixes only from here | Load sanitised realistic document set for the demo | **M3: pitch build frozen** |
| 19 | **QA pass together** on the deployed build (both modes, three roles) | | Zero known demo-blocking bugs |
| 20 | Dry-run #1 of the pitch; fix rough edges | Cost one-pager: licence spend vs. internal run-cost; 10-min walkthrough deck | Deck + demo script done |
| 21 | Dry-run #2 (timed, with Q&A practice) | Final fixes; tag `v0.1-pitch` | **M4: present to procurement** |

## Milestones

- **M1 (Day 7):** Core shell demoable — sign-in, dashboard, seeded data.
- **M2 (Day 14):** Feature-complete — permissions, watermarked viewer, audit, analytics, in demo *and* Supabase modes.
- **M3 (Day 18):** Pitch build frozen and deployed.
- **M4 (Day 21):** Pitch delivered to the procurement officer.

## Risks & buffers

| Risk | Mitigation |
|---|---|
| Supabase adapter surprises (RLS blocking legitimate queries) | Day 13–14 are paired-debug days if needed; demo mode is always the fallback for the pitch |
| Scope creep (Q&A module, share links, sync) | Parked in Functional Spec §6 — phase 2 only; nothing new after Day 14 |
| One dev unavailable a day | Ownership map has a backup per area; daily merges mean no long-lived branches to rescue |
| Demo-day environment issues | Demo mode runs offline from `npm run dev`; keep a laptop with the seeded build as backup |
| Pitch questions on security | Handoff §7 + RLS checklist results; be honest that screenshot prevention is deterrence-level, same as the incumbent |
