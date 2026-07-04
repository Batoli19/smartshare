# SmartShare — Secure Virtual Data Room

SmartShare is an in-house prototype of a **virtual data room (VDR)**: a secure platform for
sharing sensitive documents with granular permissions, watermarked viewing and a complete
audit trail. It is built as a working replacement candidate for the outsourced SmartRoom
system, to demonstrate that the core functionality the company pays for can be delivered
internally.

## What it does

| Capability | Detail |
|---|---|
| **Data rooms** | Isolated secure workspaces with folders and files |
| **Granular permissions** | Per member, per room: view / download / upload toggles |
| **Secure viewer** | In-browser document viewing with a tiled identity watermark; view-only users cannot download; right-click disabled |
| **Audit trail** | Every sign-in, view, download, upload, delete and permission change is recorded, searchable and filterable |
| **Roles** | Admin / Contributor / Viewer with route-level and action-level enforcement |
| **Analytics** | Executive dashboard: usage KPIs, 14-day activity chart, activity mix, most-viewed documents |

## Quick start (demo mode — zero setup)

```bash
npm install
npm run dev
```

Open http://localhost:5173. With no configuration the app runs in **demo mode**:
a seeded localStorage database with sample rooms, documents and users.

One-click demo accounts on the login page:

| Account | Email | Role |
|---|---|---|
| Admin | `admin@smartshare.demo` | Full control, all rooms |
| Contributor | `thabo@smartshare.demo` | Upload + download in assigned rooms |
| Viewer | `lesego@smartshare.demo` | View-only (watermarked, no download) |

All demo passwords: `demo1234`.

## Production mode (Supabase)

1. Create a Supabase project, run [supabase/schema.sql](supabase/schema.sql) in the SQL editor.
2. Create a **private** storage bucket named `room-files`.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. `npm run dev` — the app automatically switches from demo mode to the real backend.

Full walkthrough in [docs/02-architecture-handoff.md](docs/02-architecture-handoff.md).

## Documentation

| Doc | Purpose |
|---|---|
| [01 — Functional Specification](docs/01-functional-spec.md) | What the system does, feature by feature, mapped against SmartRoom |
| [02 — Architecture & Handoff Guide](docs/02-architecture-handoff.md) | How the codebase works, data model, how to extend it — **read this first if you are joining the project** |
| [03 — Task Allocation](docs/03-task-allocation.md) | Who builds what (2-person team) |
| [04 — Project Timeline](docs/04-project-timeline.md) | Day-by-day 3-week delivery plan |

Word (.docx) copies of every document are in [docs/word/](docs/word/).

## Tech stack

React 19 + Vite, react-router v7, lucide-react icons, Chart.js, Supabase (auth, Postgres with
row-level security, storage) — with a self-contained localStorage demo adapter for pitching
without infrastructure.
