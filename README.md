# 🏔 Himadri Hostel Complaint Portal

A complaint management portal for Himadri Hostel, catering to three verticals: **Mess**, **Maintenance**, and **SAC**. Built as a prototype for the House Secretary election SoP.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Control Flow](#control-flow)
4. [Database / Data Design](#database--data-design)
5. [Authentication & Security](#authentication--security)
6. [API Routes](#api-routes)
7. [Dummy Data & Login Credentials](#dummy-data--login-credentials)
8. [Environment Variables](#environment-variables)
9. [Local Setup](#local-setup)
10. [Deployment (Vercel)](#deployment-vercel)
11. [Migrating to Supabase (Production)](#migrating-to-supabase-production)
12. [Feature Summary](#feature-summary)

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 14** (App Router) | Full-stack in one project; server components + API routes |
| Language | **TypeScript** | Type safety across all data models |
| Styling | **Tailwind CSS** | Utility-first, easy to customise |
| Auth | **HMAC-signed cookies** (Web Crypto API) | No external dependency; works on Edge + Node |
| Database (prototype) | **JSON files** in `/data` | Zero setup; swap for Supabase with minimal changes |
| Database (production) | **Supabase** (PostgreSQL) | Free tier, hosted, Auth built-in, real-time |
| Deployment | **Vercel** | Native Next.js support, free tier, auto-deploy from GitHub |
| Fonts | **Outfit** (headings) + **Plus Jakarta Sans** (body) | Distinctive, readable, non-generic |

---

## Project Structure

```
himadri-portal/
│
├── app/                          ← Next.js App Router
│   ├── layout.tsx                ← Root layout (imports globals.css)
│   ├── page.tsx                  ← Redirects / → /login
│   │
│   ├── login/
│   │   └── page.tsx              ← Login form (public)
│   │
│   ├── (user)/                   ← Route group: resident-facing pages
│   │   ├── layout.tsx            ← Adds Navbar + FeedTabs
│   │   ├── feed/[vertical]/
│   │   │   └── page.tsx          ← Complaint feed per vertical
│   │   ├── new/[vertical]/
│   │   │   └── page.tsx          ← New complaint form
│   │   └── my-complaints/
│   │       └── page.tsx          ← Resident's own complaints tracker
│   │
│   ├── (admin)/                  ← Route group: admin-facing pages
│   │   ├── layout.tsx            ← Adds Navbar + AdminNav sidebar
│   │   └── admin/
│   │       ├── dashboard/
│   │       │   └── page.tsx      ← House Secy overview (all verticals)
│   │       └── manage/[vertical]/
│   │           └── page.tsx      ← Secy complaint manager with status editor
│   │
│   ├── globals.css               ← Global styles, CSS variables, animations
│   │
│   └── api/                      ← API routes (Node.js runtime)
│       ├── auth/
│       │   ├── login/route.ts    ← POST: authenticate, set cookie
│       │   └── logout/route.ts   ← POST: clear cookie
│       ├── complaints/
│       │   ├── route.ts          ← GET: list complaints | POST: create
│       │   └── [id]/
│       │       ├── route.ts      ← GET: single | PATCH: update | DELETE: remove
│       │       └── upvote/
│       │           └── route.ts  ← POST: toggle upvote
│       └── comments/
│           ├── route.ts          ← POST: add comment
│           └── [id]/
│               └── route.ts      ← DELETE: remove comment (house_secy only)
│
├── components/                   ← Shared React components
│   ├── Navbar.tsx                ← Top navigation bar
│   ├── FeedTabs.tsx              ← Active-aware vertical tab bar (client)
│   ├── AdminNav.tsx              ← Active-aware admin sidebar nav (client)
│   ├── Badges.tsx                ← StatusBadge, SeverityBadge, VerticalBadge
│   ├── UpvoteButton.tsx          ← Animated ++ upvote button (client)
│   ├── ComplaintCard.tsx         ← Expandable complaint card for residents (client)
│   ├── FeedList.tsx              ← Client wrapper for delete state on resident feed
│   ├── AdminComplaintCard.tsx    ← Admin card with inline status editor (client)
│   └── AdminComplaintList.tsx    ← Client wrapper for delete state on admin feed
│
├── lib/
│   ├── types.ts                  ← All TypeScript interfaces & enums
│   ├── auth.ts                   ← Token creation, verification, cookie helpers
│   └── data.ts                   ← JSON read/write data access layer
│
├── data/                         ← JSON "database" (prototype only)
│   ├── users.json
│   ├── complaints.json
│   └── comments.json
│
├── middleware.ts                 ← Edge-compatible route guard & header injection
├── .env.local.example            ← Template for env vars
├── .gitignore
├── next.config.js
├── tailwind.config.js
├── postcss.config.js
└── tsconfig.json
```

---

## Control Flow

### Authentication flow

```
User fills login form
  → POST /api/auth/login
    → Lookup entry_no in users.json
    → Compare password (plain text in prototype)
    → On match: create HMAC-signed token containing { id, entry_no, role, display_name }
    → Set HttpOnly SameSite=Strict cookie (himadri_session)
    → Return user object to client
  → Client-side: redirect based on role
      resident    → /feed/mess
      mess_secy   → /admin/manage/mess
      maint_secy  → /admin/manage/maintenance
      sac_secy    → /admin/manage/sac
      house_secy  → /admin/dashboard
```

### Request flow (every protected route)

```
Browser request arrives
  → middleware.ts (Edge runtime)
    → Reads himadri_session cookie
    → Verifies HMAC signature (Web Crypto API — no fs access needed)
    → If invalid/missing → redirect /login
    → If valid → inject headers:
        x-user-id, x-user-role, x-user-display-name, x-user-entry-no
    → Role-based route access checks:
        residents blocked from /admin/*
        individual secys blocked from other secys' /admin/manage/* routes
        house_secy has read access to all routes

Server components (layouts, pages)
  → Read injected headers via next/headers → headers()
  → No DB query for auth — zero latency, no round trip

API routes
  → Call getSession(req) which re-verifies the cookie
  → All business logic uses server-verified session (never client-provided values)
```

### Upvote flow

```
Resident clicks ++ button
  → Optimistic UI update (instant)
  → POST /api/complaints/[id]/upvote
    → Verify session cookie
    → Check role === "resident"
    → toggleUpvote(complaintId, userId) in data.ts
      → Reads complaints.json
      → Adds/removes userId from upvoted_by array
      → Increments/decrements upvotes integer
      → Writes back (upvoted_by is NEVER sent to client)
    → Returns { upvotes: number, has_upvoted: boolean }
  → Button updates with real count from server
```

### Admin update flow

```
Secretary changes status or adds comment
  → PATCH /api/complaints/[id]
    → Verify session cookie
    → Fetch complaint from server (vertical is server-determined, not from request)
    → Check canManageVertical(session.role, complaint.vertical)
      → mess_secy can only edit mess complaints
      → maint_secy can only edit maintenance complaints
      → house_secy can edit all
    → Apply patch (status, admin_comment)
    → admin_updated_at is always set server-side (clients cannot fake timestamps)
    → Return updated complaint
```

---

## Database / Data Design

### Prototype: JSON files

Three files in `/data/`. These behave like database tables. The data access layer in `lib/data.ts` wraps all reads/writes. Swapping to Supabase means replacing functions in `data.ts` only — no other files change.

### Schema

#### `users.json`

| Field | Type | Notes |
|---|---|---|
| `id` | string | e.g. `u_r1` |
| `entry_no` | string | Login ID (e.g. `resident_1`, `house`) |
| `password` | string | Plain text in prototype; hash with bcrypt in production |
| `display_name` | string | Fun username shown on complaints |
| `role` | enum | `resident`, `mess_secy`, `maint_secy`, `sac_secy`, `house_secy` |

#### `complaints.json`

| Field | Type | Notes |
|---|---|---|
| `id` | string | e.g. `c_001` or `c_<uuid8>` |
| `user_id` | string | FK → users.id |
| `vertical` | enum | `mess`, `maintenance`, `sac` |
| `header` | string | Max 100 chars |
| `description` | string | Max 1000 chars |
| `severity` | enum | `low`, `medium`, `high`, `critical` |
| `status` | enum | `open`, `in_progress`, `resolved`, `duplicate`, `frivolous` |
| `upvotes` | integer | Running count |
| `upvoted_by` | string[] | Array of user IDs — **never sent to clients** |
| `admin_comment` | string\|null | Latest admin note |
| `admin_updated_at` | ISO string\|null | Server-set timestamp |
| `created_at` | ISO string | |
| `updated_at` | ISO string | |

> **Security note:** `upvoted_by` is stripped from every response. Clients only receive `has_upvoted: boolean` (computed server-side). This prevents users from seeing who upvoted what.

#### `comments.json`

| Field | Type | Notes |
|---|---|---|
| `id` | string | e.g. `cm_001` |
| `complaint_id` | string | FK → complaints.id |
| `user_id` | string | FK → users.id |
| `display_name` | string | Denormalised for read performance |
| `body` | string | Max 500 chars |
| `created_at` | ISO string | |

### Supabase SQL schema (for production migration)

```sql
create type user_role as enum ('resident','mess_secy','maint_secy','sac_secy','house_secy');
create type vertical   as enum ('mess','maintenance','sac');
create type severity   as enum ('low','medium','high','critical');
create type status     as enum ('open','in_progress','resolved','duplicate','frivolous');

create table users (
  id           uuid primary key default gen_random_uuid(),
  entry_no     text unique not null,
  password     text not null,
  display_name text not null,
  role         user_role not null default 'resident',
  created_at   timestamptz default now()
);

create table complaints (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references users(id) on delete cascade,
  vertical         vertical not null,
  header           text not null check (char_length(header) <= 100),
  description      text check (char_length(description) <= 1000),
  severity         severity not null default 'medium',
  status           status not null default 'open',
  upvotes          integer not null default 0,
  upvoted_by       uuid[] not null default '{}',
  admin_comment    text,
  admin_updated_at timestamptz,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

create table comments (
  id           uuid primary key default gen_random_uuid(),
  complaint_id uuid references complaints(id) on delete cascade,
  user_id      uuid references users(id) on delete cascade,
  display_name text not null,
  body         text not null check (char_length(body) <= 500),
  created_at   timestamptz default now()
);

-- Row-level security: residents can read all complaints, insert their own
alter table complaints enable row level security;
alter table comments    enable row level security;
```

---

## Authentication & Security

### Session tokens

- Format: `base64(payload).base64(HMAC-SHA256-signature)`
- Payload contains: `{ id, entry_no, role, display_name }`
- Signed with `AUTH_SECRET` from environment variables using **Web Crypto API**
- Compatible with both Node.js runtime (API routes) and Edge runtime (middleware)
- **HttpOnly** — JavaScript in the browser cannot read the cookie
- **SameSite=Strict** — cookie is never sent on cross-origin requests (CSRF protection)
- Expires in 7 days

### Route protection layers

Three independent layers protect every route:

1. **Middleware** (`middleware.ts`, Edge runtime): Verifies cookie on every request. Redirects unauthenticated users to `/login`. Injects `x-user-*` headers.
2. **Server component header checks**: Layouts and pages read the injected headers. A missing header means an unauthenticated render cannot proceed.
3. **API route `getSession()`**: Every API handler re-verifies the cookie. Never trusts client-supplied user identity.

### Why changing the URL does NOT bypass access

The most sensitive route is `PATCH /api/complaints/[id]`. Here is why it is safe:

- The session cookie is verified first — no valid cookie means an immediate 401.
- The complaint's **vertical is fetched from the server** (`getComplaintById`). The client provides only the complaint ID.
- The role check is: `canManageVertical(session.role, complaint.vertical)` — the role comes from the verified cookie, the vertical comes from server data. Neither comes from the request body.
- A `mess_secy` sending a `PATCH` to `/api/complaints/<maintenance-complaint-id>` gets a **403 Forbidden** even though they are authenticated.

### Production security checklist

Before going live, do the following:

- [ ] Set a strong `AUTH_SECRET` (run: `openssl rand -base64 32`)
- [ ] Hash passwords with bcrypt before storing in Supabase (`bcryptjs` package)
- [ ] Add `Secure` flag to cookie header when `NODE_ENV === "production"` (HTTPS only)
- [ ] Enable Supabase Row Level Security on all tables
- [ ] Restrict CORS if using the API from external clients
- [ ] Consider rate-limiting the login endpoint

---

## API Routes

All routes require a valid `himadri_session` cookie except `/api/auth/login`.

### `POST /api/auth/login`
Authenticate and receive a session cookie.

**Body:** `{ entry_no: string, password: string }`
**Response:** `{ user: SessionUser }` + `Set-Cookie` header
**Errors:** `400` missing fields, `401` wrong credentials

---

### `POST /api/auth/logout`
Clear the session cookie.

**Response:** `{ message: "Logged out" }` + clears cookie

---

### `GET /api/complaints?vertical=mess&sort=recent`
Fetch complaints. Strips `upvoted_by`; injects `has_upvoted` and `display_name`.

**Query params:**
- `vertical`: `mess` | `maintenance` | `sac` (required for non-house_secy)
- `sort`: `recent` (default) | `upvotes` | `severity`

**Access:** All authenticated users. House secy can omit `vertical` to get all.

---

### `POST /api/complaints`
Create a new complaint.

**Access:** `resident` only
**Body:** `{ vertical, header, description, severity }`
**Validation:** header ≤ 100 chars, description ≤ 1000 chars, valid enum values
**Response:** `201` with created complaint

---

### `GET /api/complaints/[id]`
Fetch a single complaint + its comments.

**Access:** All authenticated users (the portal is shared — all residents can see all complaints)
**Response:** `{ complaint: ComplaintPublic, comments: Comment[] }`

---

### `PATCH /api/complaints/[id]`
Update status or admin comment.

**Access:** The secretary responsible for the complaint's vertical, or `house_secy`
**Body:** `{ status?: Status, admin_comment?: string }`
**Security:** Vertical is read server-side. Role is from the verified session. Client cannot override either.
**Response:** Updated complaint

---

### `DELETE /api/complaints/[id]`
Permanently delete a complaint and all its comments.

**Access:** `house_secy` only — hard-coded, no exceptions
**Response:** `{ message: "Deleted" }`

---

### `POST /api/complaints/[id]/upvote`
Toggle upvote on/off for the authenticated resident.

**Access:** `resident` only
**Response:** `{ upvotes: number, has_upvoted: boolean }`

---

### `POST /api/comments`
Add a comment to a complaint.

**Access:** `resident` only
**Body:** `{ complaint_id: string, body: string }`
**Validation:** body ≤ 500 chars
**Response:** `201` with created comment

---

### `DELETE /api/comments/[id]`
Delete a comment.

**Access:** `house_secy` only
**Response:** `{ message: "Comment deleted" }`

---

## Dummy Data & Login Credentials

All accounts use simple passwords for the prototype. **Change these before any real deployment.**

### Admins

| Role | Login ID | Password | Access |
|---|---|---|---|
| House Secretary | `house` | `house@123` | Dashboard + all 3 verticals (read + delete) |
| Mess Secretary | `mess_secy` | `mess@123` | Mess complaints only (edit status + comment) |
| Maintenance Secretary | `maint_secy` | `maint@123` | Maintenance complaints only |
| SAC Secretary | `sac_secy` | `sac@123` | SAC complaints only |

### Residents

| Login ID | Password | Display Name | Notes |
|---|---|---|---|
| `resident_1` | `res@123` | ChaiBrigade99 | Has several complaints across all verticals |
| `resident_2` | `res@123` | MidnightMaggi | Has mess & maintenance complaints |
| `resident_3` | `res@123` | WingWarrior | Has maintenance & SAC complaints |

### Seeded complaints (10 total)

| # | Vertical | Header | Status |
|---|---|---|---|
| c_001 | Mess | Food quality has drastically degraded this month | open |
| c_002 | Mess | No vegetarian protein options on weekdays | in_progress |
| c_003 | Mess | Mess closes at 9pm on weekends, too early | open |
| c_004 | Maintenance | Severe water leakage in West Wing 2nd floor corridor | in_progress |
| c_005 | Maintenance | Ceiling fan broken in Room 204 for over a week | resolved |
| c_006 | Maintenance | WiFi router down in Block B since Monday | open |
| c_007 | Maintenance | Common bathroom light flickering on Ground floor | resolved |
| c_008 | SAC | No system for booking the music room | open |
| c_009 | SAC | Sports equipment is outdated and unusable | in_progress |
| c_010 | SAC | Gym is dangerously overcrowded during evening hours | open |

---

## Environment Variables

Copy `.env.local.example` to `.env.local` before running locally.

```
# .env.local
AUTH_SECRET=himadri-super-secret-change-in-production-2024
```

| Variable | Required | Description |
|---|---|---|
| `AUTH_SECRET` | Yes | Secret key for HMAC session signing. Use any long random string. Minimum 32 chars. |

**How to generate a strong secret:**
```bash
openssl rand -base64 32
# or
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

> Never commit `.env.local` to Git. It is in `.gitignore`.

---

## Local Setup

### Prerequisites

- Node.js 18+ (`node --version`)
- npm or yarn

### Steps

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd himadri-portal

# 2. Install dependencies
npm install

# 3. Set up environment
cp .env.local.example .env.local
# Edit .env.local if you want a custom AUTH_SECRET (optional for local dev)

# 4. Run development server
npm run dev

# 5. Open in browser
# http://localhost:3000
```

No database setup needed for local development. The JSON files in `/data` are the database.

### Build for production locally

```bash
npm run build
npm run start
```

---

## Deployment (Vercel)

### First-time setup

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy (follow prompts)
vercel

# Or connect via GitHub:
# 1. Push code to GitHub
# 2. Go to vercel.com → New Project → Import your repo
# 3. Vercel auto-detects Next.js, no config needed
# 4. Add environment variables (see below)
# 5. Deploy
```

### Environment variables on Vercel

In the Vercel dashboard → your project → Settings → Environment Variables:

| Name | Value |
|---|---|
| `AUTH_SECRET` | A strong random string (run `openssl rand -base64 32`) |

### Important: JSON files on Vercel

Vercel's serverless functions have a **read-only filesystem** (except `/tmp`). This means the JSON-file database works for **reads** but **writes will fail silently** on Vercel.

**This is expected for the prototype.** The JSON files are seeded data for demonstration. For real usage, migrate to Supabase (see section below) before deploying to Vercel.

---

## Migrating to Supabase (Production)

When ready to go beyond a prototype:

### 1. Create Supabase project

- Go to [supabase.com](https://supabase.com) → New project (free tier)
- Run the SQL schema from the [Database Design](#database--data-design) section in the SQL editor
- Seed the users table with the dummy data (with hashed passwords)

### 2. Add env vars

```bash
# .env.local (add these)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Replace `lib/data.ts`

The entire migration is isolated to `lib/data.ts`. Replace the JSON read/write functions with Supabase queries. All other files (API routes, components, middleware) remain unchanged because they only call `lib/data.ts` functions.

Example replacement for `getComplaints()`:

```typescript
// Old (JSON)
export function getComplaints(): Complaint[] {
  return readJSON<Complaint[]>("complaints.json");
}

// New (Supabase)
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function getComplaints(): Promise<Complaint[]> {
  const { data } = await supabase.from('complaints').select('*');
  return data ?? [];
}
```

### 4. Make data functions async

Once you switch to Supabase, all `lib/data.ts` functions become `async`. You'll need to `await` them in API routes and add `async` to server components that call them. This is the only structural change required across the codebase.

### 5. Same Supabase project for local + production

Use the same Supabase project for both environments. Local dev reads from and writes to the live database. If you want isolated environments (recommended for a real app), create a second Supabase project for staging and use different env vars.

---

## Feature Summary

### Resident (user)

- View complaints per vertical (Mess / Maintenance / SAC)
- Sort complaints by latest, most upvoted, or severity
- Expand any complaint to see description, admin update, and comment thread
- **++ upvote** a complaint with animated particle feedback
- Add a comment to any complaint (GitHub-style thread)
- Submit a new complaint with header, description, and severity rating
- View all your own complaints in one place with status tracker

### Secretary (per vertical)

- View all complaints for their assigned vertical only
- Sort by latest, most upvoted, or severity
- Update complaint status: Open → In Progress → Resolved / Duplicate / Frivolous
- Add an admin comment (timestamp is server-generated — cannot be faked)
- View resident comments on each complaint

### House Secretary

- Overview dashboard: complaint counts per vertical (open / in progress / resolved)
- Critical complaint alert on the dashboard
- Recent activity feed across all verticals
- Access to all three verticals' complaint lists (read + manage)
- **Delete any complaint** (and all its comments) permanently
- **Delete any individual comment**

---

*Prototype built for Himadri Hostel House Secretary election SoP. All data is dummy data.*
