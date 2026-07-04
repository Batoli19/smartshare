# SmartShare — Task Allocation (2-person team)

**Team:** Dev A (Lead — frontend & design system) · Dev B (Backend, data & pitch materials)
**Cadence:** daily work for 3 weeks (see [04-project-timeline.md](04-project-timeline.md)),
15-minute sync every evening, code merged to `main` daily.

## Ownership map

| Area | Owner | Backup |
|---|---|---|
| Design system & shared components | Dev A | Dev B |
| Auth, routing, contexts | Dev A | Dev B |
| Data layer (adapters, seed, dataService contract) | Dev B | Dev A |
| Supabase project, schema, RLS, storage | Dev B | Dev A |
| Rooms + files UI (browse, upload, folders) | Dev A | Dev B |
| Permissions UI + enforcement | Dev B | Dev A |
| Secure viewer + watermarking | Dev A | Dev B |
| Audit trail (logging + pages) | Dev B | Dev A |
| Analytics dashboard | Dev A | Dev B |
| Users/roles admin | Dev B | Dev A |
| Docs, README, handoff | Shared — owner writes, other reviews | — |
| Pitch deck & demo script | Dev B | Dev A |
| QA passes & bug triage | Shared, alternating days | — |

## Detailed task list

### Dev A — Frontend & experience
- A1. Project scaffold: Vite + React, fonts, global CSS, folder structure ✅ *(done in scaffold)*
- A2. Design-system components: Button, Card, Badge, Input, Modal, Spinner, EmptyState, Breadcrumb, KPICard ✅
- A3. Shell: floating pill Navbar, Footer, PageWrapper, PageLoader, ProtectedRoute ✅
- A4. Login page (two-column hero + form, demo logins) ✅
- A5. Dashboard (KPIs, room shortcuts, recent activity) ✅
- A6. Rooms list + create-room modal ✅
- A7. Room detail — Files tab: breadcrumb navigation, folder create, upload, download, delete ✅
- A8. Secure viewer: blob URL loading, PDF/image/text rendering, tiled identity watermark, right-click block, view-only state ✅
- A9. Analytics page: KPI row, 14-day line chart, activity doughnut, top-documents leaderboard ✅
- A10. Responsive pass (375 px → 1440 px) and micro-interaction polish
- A11. Empty/error states audit across all pages
- A12. Demo-day UI freeze + bug-fix support

### Dev B — Data, security & pitch
- B1. Data contract: `dataService` interface definition ✅ *(done in scaffold)*
- B2. Demo adapter: localStorage DB, seeding, sample PDF generator ✅
- B3. Supabase adapter: full implementation against the same contract ✅ *(code written — needs live verification)*
- B4. Supabase project setup: run schema.sql, private bucket, first admin, `.env` wiring
- B5. RLS verification: prove each policy blocks what the UI blocks (checklist in handoff §7)
- B6. Permissions tab: member list, toggles, add/remove member ✅
- B7. Audit logging calls at every mutation + global audit page with search/filters ✅
- B8. Users & roles admin page + invite flow ✅ (demo) / `invite-user` edge function (production)
- B9. Seed data realism pass: rename rooms/files to match the company's real use case
- B10. Pitch materials: cost-comparison one-pager (licence spend vs. internal), demo script, 10-minute walkthrough deck
- B11. Deployment: static host + SPA fallback + env vars; share preview URL internally
- B12. Load a realistic document set (sanitised) for the live demo

### Shared
- S1. Daily evening sync + merge to `main`
- S2. Cross-review: every PR reviewed by the other dev within 24 h
- S3. QA passes on days 7, 14, 19–20 (see timeline)
- S4. Dry-run the pitch twice before presenting to procurement

## Working agreements

1. `main` is always demoable. Feature work in short-lived branches, merged daily.
2. Every data mutation ships with its `logAudit` call — no exceptions; reviewer checks this.
3. New queries are added to **both** adapters in the same PR, or the PR does not merge.
4. UI changes follow the design tokens in handoff §5 — no ad-hoc colors or fonts.
5. Anything demo-blocking found after day 18 is fixed, not redesigned.
