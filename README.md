# SmartShare — Secure Virtual Data Room

SmartShare is a **virtual data room**: a secure platform for sharing sensitive documents with
granular permissions, watermarked viewing, encrypted storage, external share links, deal Q&A and
a complete audit trail. Built in-house as a replacement candidate for the outsourced SmartRoom
system.

## Feature map

| Module | What's included |
|---|---|
| **User management** | Self-registration with admin approval, invitations, roles (admin / contributor / viewer), suspension & reinstatement |
| **Virtual data rooms** | Isolated permissioned workspaces, room colours, archiving, access expiry dates |
| **Document management** | Drag-and-drop upload, folders, rename, delete, per-room search, global Ctrl+K search, view/download tracking |
| **Security** | AES-256-GCM encryption at rest (real, WebCrypto, even in demo mode), identity watermarking, per-room download master switch, per-person view/download/upload rights, right-click blocking |
| **Collaboration** | Document comments, structured room Q&A (open/answered workflow), secure external share links with email gate, expiry and revocation |
| **Reporting** | Executive dashboard, 14-day activity chart, activity mix, per-room breakdown, most-viewed documents, CSV export |
| **Audit** | Every sign-in, view, download, upload, permission change, share and Q&A event — filterable, searchable, exportable |
| **Integrations** | Email notifications, Microsoft 365, DocuSign e-signature envelopes (simulated connections, production-shaped flows) |
| **Mobile** | Fully responsive — pill navigation collapses, tables reflow, viewer works on a phone |
| **Administration** | Workspace settings, security policy (approval, watermark default, password length, session timeout), system health, demo reset |

## Quick start (demo mode — zero setup)

```bash
npm install
npm run dev
```

Open http://localhost:5173. With no configuration the app runs in **demo mode**: a seeded,
AES-encrypted localStorage database with sample rooms, documents, users, Q&A and share links.

One-click demo accounts on the login page:

| Account | Email | Role |
|---|---|---|
| Administrator | `admin@smartshare.demo` | Full control, all rooms |
| Contributor | `thabo@smartshare.demo` | Upload + download in assigned rooms |
| View-only guest | `lesego@smartshare.demo` | Watermarked viewing, no download |

All demo passwords: `demo1234`. Reset to the seeded state any time from **Administration → Reset
demo workspace**.

**The demo sandbox is code-gated.** The persona buttons stay hidden until the demo access code
is entered (default `PITCH-2026`, override with `VITE_DEMO_ACCESS_CODE`). On a live (Supabase)
build the sandbox is invisible entirely — a discreet "Partner walkthrough" link on the sign-in
page unlocks it with the same code, and "Exit demo workspace" in the account menu leaves it.
Real accounts and real data are never reachable through the sandbox.

Try the seeded external share link: `/share/thebe-spa-4f8a2c`.

## Production mode (Supabase)

1. Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) in the SQL editor
   (tables, RLS policies, triggers, counters).
2. Create a **private** storage bucket named `room-files`.
3. Copy `.env.example` to `.env`, fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. `npm run dev` — the app switches to the real backend automatically.

The UI talks to a single `dataService` interface with two interchangeable adapters
(`demoAdapter`, `supabaseAdapter`) — the pages never know which backend they're on.

## Documentation

| Doc | Purpose |
|---|---|
| [01 — Functional Specification](docs/01-functional-spec.md) | Feature-by-feature spec mapped against SmartRoom |
| [02 — Architecture & Handoff Guide](docs/02-architecture-handoff.md) | How the codebase works and how to extend it |
| [03 — Task Allocation](docs/03-task-allocation.md) | Team build plan |
| [04 — Project Timeline](docs/04-project-timeline.md) | Delivery plan |

## Tech stack

React 19 + Vite, react-router v7, Chart.js, lucide-react (thin-stroke icons), bundled variable
fonts (Fraunces + Inter — works offline), Supabase (auth, Postgres with row-level security,
storage), WebCrypto AES-256-GCM in demo mode. Light glassmorphism design system in
`src/styles/globals.css`.
