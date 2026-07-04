# SmartShare — Architecture & Handoff Guide

**Audience:** any developer joining the project. Read this top-to-bottom before touching code.

## 1. The one-paragraph mental model

SmartShare is a React 19 + Vite single-page app. Every screen talks to **one object** —
`dataService` — which is either a localStorage-backed **demo adapter** (no setup, seeded data)
or a **Supabase adapter** (real auth, Postgres, object storage). Both adapters implement the
same interface, so pages never know which backend they are on. The switch is automatic: if
`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` exist in `.env`, you are on Supabase;
otherwise you are in demo mode.

## 2. Repository layout

```
smartshare/
├── index.html                  # Fonts + root div
├── vite.config.js
├── .env.example                # Copy to .env for Supabase mode
├── supabase/schema.sql         # Full DB schema + RLS policies + functions
├── docs/                       # You are here
└── src/
    ├── main.jsx                # Providers: Router > Auth > Toast
    ├── App.jsx                 # Routes (lazy-loaded) + PageLoader boot
    ├── styles/globals.css      # Reset + keyframe animations
    ├── lib/supabaseClient.js   # Creates client iff env vars present
    ├── services/
    │   ├── dataService.js      # THE switch — picks an adapter
    │   ├── demoAdapter.js      # localStorage implementation
    │   ├── supabaseAdapter.js  # Supabase implementation
    │   └── seed.js             # Demo data incl. generated sample PDFs
    ├── context/
    │   ├── AuthContext.jsx     # user, login(), logout(), isAdmin, useAuth()
    │   └── ToastContext.jsx    # useToast().toast(msg, type)
    ├── components/shared/      # Design-system components (see §5)
    ├── pages/                  # One file per route
    └── utils/format.js         # Dates, bytes, initials, email validation
```

## 3. Routes

| Path | Page | Guard |
|---|---|---|
| `/login` | LoginPage | public |
| `/` | DashboardPage | signed in |
| `/rooms` | RoomsPage | signed in |
| `/rooms/:roomId` | RoomDetailPage (Files / Permissions / Activity tabs) | signed in + room member |
| `/rooms/:roomId/view/:itemId` | ViewerPage (secure watermarked viewer) | signed in + view right |
| `/analytics`, `/users`, `/audit` | Admin pages | admin role |

Guards: `ProtectedRoute` (route level) + in-page membership checks (RoomDetail/Viewer
render an "Access denied" state when `getMembership` returns nothing).

## 4. The data interface (what both adapters implement)

```
signIn(email, password) → user          listItems(roomId, parentId) → items[]
signOut()                               getItem(itemId) → item
getCurrentUser() → user | null          createFolder(roomId, parentId, name, userId)
listUsers() → users[]                   uploadFile(roomId, parentId, File, userId)
createUser({name,email,role})           deleteItem(itemId)            // cascades
updateUserRole(userId, role)            getFileUrl(itemId) → url      // signed URL in prod
listRooms(userId, isAdmin) → rooms[]    trackView(itemId) / trackDownload(itemId)
getRoom(roomId)                         logAudit({userId,userName,action,roomId,detail})
createRoom({...}, creatorId)            listAudit({roomId?, limit?}) → events[]
listMembers(roomId)                     getStats() → analytics blob
getMembership(roomId, userId)           resetDemo()                   // demo only
addMember / updateMemberPerms / removeMember
```

**Rule: pages call `dataService.*` only.** Never import an adapter or the supabase client
in a page. If you need a new query, add it to *both* adapters.

**Audit convention:** any mutation or security-relevant read must be followed by
`logAudit`. Action names are `group.verb` (e.g. `file.download`) — the audit page's filter
chips and the analytics doughnut group by the prefix before the dot.

## 5. Design system (BOCRA-derived)

Shared components in `src/components/shared/` (barrel-exported from `index.js`):
`Button` (variants: primary/secondary/ghost/danger/teal/dark), `Card` (+Header/Body/Footer),
`Badge`, `Input`, `Modal`, `Spinner`, `EmptyState`, `Breadcrumb`, `KPICard`, `Navbar`
(floating pill, scroll-aware glassmorphism), `Footer`, `PageWrapper`, `PageLoader`,
`ProtectedRoute`.

Key tokens: primary navy `#1A3A6B`, light blue `#D6E4F7`, teal `#0F6E56`, page bg
`#f8fafc`, borders `#e2e8f0`. Headings use Plus Jakarta Sans (800, tight letter-spacing),
body uses Inter. Pills are `borderRadius: 999`; cards `16`. Semantic badge colours are in
`Badge.jsx`. Follow the existing inline-style idiom; hover effects via `onMouseEnter/Leave`
or the keyframes in `globals.css`.

## 6. Demo mode internals

- The whole database is one JSON blob under localStorage key `smartshare_db`; the session
  is `smartshare_session` (user id).
- First load seeds from `seed.js` — four users, three rooms, folders, and **sample PDFs
  generated at runtime** (`makeSamplePdf` builds a valid single-page PDF and base64-encodes
  it; keep its strings ASCII — the byte-offset math assumes single-byte chars).
- Uploads are stored as base64 data URLs, capped at 2 MB.
- To reset a demo machine: DevTools → `localStorage.clear()` → reload.

## 7. Supabase setup (production mode)

1. Create a project at supabase.com (free tier is fine for the pilot).
2. SQL editor → paste and run `supabase/schema.sql`. This creates `profiles`, `rooms`,
   `room_members`, `items`, `audit_log`, the `increment_views/downloads` functions, and
   **row-level-security policies that mirror every client-side check**.
3. Storage → create bucket `room-files`, **private**.
4. Auth → create your first user, then insert their profile row with role `admin`:
   ```sql
   insert into profiles (id, name, email, role)
   values ('<auth user uuid>', 'Your Name', 'you@company.com', 'admin');
   ```
5. Project Settings → API → copy URL + anon key into `.env` (see `.env.example`).
6. Restart `npm run dev`. The DEMO badge in the navbar disappears when you are live.

Notes:
- `createUser` in Supabase mode calls an edge function `invite-user` (service-role key
  creates the auth user + profile and emails an invite). Stub it or create users manually
  in the dashboard until that function is written — it is a phase-2 task.
- File access uses 5-minute signed URLs from the private bucket (`getFileUrl`).

## 8. Build, run, deploy

```bash
npm run dev        # local dev on :5173
npm run build      # production bundle in dist/
npm run preview    # serve the build locally
```

Deploy `dist/` to any static host (Netlify/Vercel/company IIS). For client-side routing,
add an SPA fallback (all paths → `index.html`). Set the two `VITE_*` env vars in the host's
build settings for production mode.

## 9. Known limitations & gotchas

- **Demo mode is not secure** — it is a pitch vehicle. All "enforcement" is client-side.
  Production security lives in the RLS policies in `schema.sql`.
- The watermark overlays the browser's native PDF viewer; a determined user can still
  screenshot. True per-page burn-in needs pdf.js rendering (phase 2, spec §6.5).
- `#toolbar=0` hides Chrome's PDF download button but is advisory — download rights are
  actually enforced by not issuing the file to view-only users in pdf.js mode (phase 2);
  today, treat "view-only" as deterrence + audit, matching the incumbent's realistic threat model.
- Analytics loads all audit rows for 14 days; fine for a pilot, paginate later.
- Room "colors" and names are unvalidated free text — sanitise before any server-rendered use.

## 10. Where to start as the second developer

1. Run the demo, click every page as Admin, then as Viewer (one-click logins).
2. Read `dataService.js` → `demoAdapter.js` (30 min, it is the whole backend contract).
3. Read `RoomDetailPage.jsx` — it exercises files, permissions and audit in one file.
4. Pick up your tasks from [03-task-allocation.md](03-task-allocation.md).
