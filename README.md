# VITStay — Smart Hostel Management Agent

VITStay is an AI-powered university hostel management platform built for a hackathon presentation. It provides four role-isolated portals (**Student**, **Warden**, **Staff / Operations**, and **Admin**) backed by a React + TypeScript + Tailwind CSS frontend and an Express + TypeScript REST API powered by an in-memory relational store and strict Role-Based Access Control (RBAC).

---

## Technology Stack

### Frontend
- **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS** (navy/indigo SaaS design system, responsive desktop & mobile drawer)
- **React Router v7** (role-protected routes & portal layouts)
- **Lucide React** (icons)
- **Recharts** (occupancy, complaint SLA, and mess analytics charts)

### Backend
- **Node.js** + **Express** + **TypeScript** (`tsx` for dev, `tsc` for build)
- **In-Memory Store** with relational seed data (zero external database required)
- **Rule-Based AI Hostel Assistant Engine** (deterministic intent matching, multi-turn context, action confirmation & tool execution)
- **Session & RBAC Middleware** (bearer token sessions, role guards, hostel-scope & staff-assignment enforcement)

---

## Prerequisites & Installation

- **Node.js** 18+ and **npm**

From the project root (`VITstay/`):

```bash
npm run install:all
```

### Environment Configuration
Preconfigured `.env` files (and `.env.example` templates) are included:
- **Backend (`backend/.env`)**: `PORT=5000`, `CORS_ORIGIN=http://localhost:5173`, `SESSION_TTL_HOURS=24`
- **Frontend (`frontend/.env`)**: `VITE_API_BASE_URL=http://localhost:5000/api`, `VITE_APP_NAME=VITStay`

---

## Running Locally

Start both backend and frontend concurrently from the root:

```bash
npm run dev
```

Or run them separately in two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm --prefix backend run dev

# Terminal 2 — Frontend App (http://localhost:5173)
npm --prefix frontend run dev
```

### Production Build Check

```bash
npm run typecheck
npm run build
```

---

## Deploying to Production (Render + Vercel)

1. **Backend on Render** (Blueprint config included in `render.yaml`):
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: `NODE_ENV=production`, `SESSION_TTL_HOURS=24`, `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app` (supports comma-separated URLs or wildcard patterns like `https://*.vercel.app`). Leave `PORT` unset so Render injects it automatically.
2. **Frontend on Vercel** (SPA routing configured in `frontend/vercel.json`):
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`, `VITE_APP_NAME=VITStay`
3. After Vercel finishes building, set `CORS_ORIGIN` in Render to your exact Vercel URL and redeploy/restart the backend service.

---

## Demo Credentials

The primary login page (`/login`) presents **3 roles**: **Student**, **Warden**, and **Admin**. Maintenance staff sign in separately via the subtle **Staff Portal Sign In** link (`/staff/login`).

| Portal | Role | Identifier / Email | Password | Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Student** | `student` | `aarav.sharma@vitstay.edu` | `Password123!` | Sapphire Block (MH-A), Room A-101 |
| **Student** | `student` | `rohan.verma@vitstay.edu` | `Password123!` | Sapphire Block (MH-A) |
| **Warden (Men's)** | `warden` | `warden.mh1` (`rajesh.nair@vitstay.edu`) | `Password123!` | Sapphire Block (`hostel-1`) only |
| **Warden (Women's)** | `warden` | `warden.lh1` (`meera.iyer@vitstay.edu`) | `Password123!` | Pearl Block (`hostel-3`) only |
| **Admin** | `admin` | `admin` (`vikram.rao@vitstay.edu`) | `Password123!` | Campus-wide (all hostels & users) |
| **Staff (Electrical)** | `staff` | `STF-101` (`murugan.s@vitstay.edu`) | `Password123!` | `/staff/login` — Assigned tasks only |
| **Staff (Plumbing)** | `staff` | `STF-102` (`ramesh.k@vitstay.edu`) | `Password123!` | `/staff/login` — Assigned tasks only |

---

## Portal Architecture & Routes

1. **Student Portal (`/student/*`)**
   - `/student/dashboard` — Overview KPIs, quick actions, active notices
   - `/student/ai-assistant` — AI Hostel Assistant with quick prompts & confirmed agentic actions
   - `/student/profile` — Editable contact/emergency profile
   - `/student/room` — Room details, roommates, and Room Change Request submission
   - `/student/complaints` — Maintenance complaint submission, comments, cancel/reopen, SLA tracking
   - `/student/leave-outpass` — Leave/Outpass application form & cancellation
   - `/student/visitors` — Visitor pass pre-registration & cancellation
   - `/student/mess-menu` — Weekly menu, allergen/dietary filters, dining timings & meal feedback
   - `/student/announcements` — Scoped hostel & campus notices
   - `/student/requests` — Unified tracker across complaints, leave, visitors & room changes
2. **Warden Portal (`/warden/*`)** — Strictly scoped to assigned hostel block(s)
   - `/warden/dashboard`, `/warden/students`, `/warden/rooms`, `/warden/complaints`, `/warden/leave-approvals`, `/warden/visitors`, `/warden/mess`, `/warden/announcements`, `/warden/analytics`
3. **Staff / Operations Portal (`/staff/*`)** — Separate sign-in at `/staff/login`
   - `/staff/dashboard`, `/staff/tasks`, `/staff/tasks/:id`, `/staff/workload`, `/staff/notifications`, `/staff/profile`
4. **Admin Portal (`/admin/*`)** — Campus-wide governance
   - `/admin/dashboard`, `/admin/users`, `/admin/hostels`, `/admin/rooms-allocations`, `/admin/complaints`, `/admin/leave-requests`, `/admin/visitors`, `/admin/mess`, `/admin/announcements`, `/admin/analytics`, `/admin/settings`

---

## 6-Scene Hackathon Demo Script

1. **Scene 1 — Student Portal & Leave/Outpass (`/login` -> `/student/leave-outpass`)**
   - Sign in as **Student** (`aarav.sharma@vitstay.edu` / `Password123!`).
   - Submit a **Weekend Outpass** request (destination, dates, reason) and observe it enter `Pending` status.
2. **Scene 2 — AI Hostel Assistant (`/student/ai-assistant`)**
   - Ask `"Report fan not working in my room"`, review the structured preview card, and click **Confirm & Submit**.
   - A real maintenance ticket (`TKT-xxxx`) is created and immediately visible in `/student/complaints`.
3. **Scene 3 — Warden Portal (`/warden/leave-approvals`, `/warden/complaints`, `/warden/announcements`)**
   - Sign out and sign in as **Warden** (`warden.mh1` / `Password123!`).
   - Approve Aarav's outpass on `/warden/leave-approvals` with remarks.
   - Open the new complaint on `/warden/complaints` and assign it to **Murugan S. (`STF-101`)**.
   - Publish a block announcement on `/warden/announcements` and view live block KPIs on `/warden/analytics`.
4. **Scene 4 — Staff Operations Portal (`/staff/login` -> `/staff/tasks`)**
   - Sign out, click **Staff Portal Sign In** (`/staff/login`), and sign in as `STF-101` / `Password123!`.
   - Open the assigned ticket, click **Start Work**, log a progress note, and **Submit for Warden Review** with resolution notes.
5. **Scene 5 — Student Follow-up & Mobile View**
   - Resize to mobile (`390x844`) and sign back in as **Student**.
   - Verify the mobile drawer navigation, the **Approved** outpass on `/student/leave-outpass`, the updated complaint status, and the Warden's notice on `/student/announcements`.
6. **Scene 6 — Admin Executive Oversight (`/admin/*`)**
   - Sign in as **Admin** (`admin` / `Password123!`).
   - Showcase `/admin/analytics` (campus occupancy, maintenance workload, mess ratings), `/admin/users` (account activation/deactivation), and `/admin/settings` (live dining hours & SLA/RBAC governance).

---

## API Overview

All endpoints are prefixed with `/api`:
- `GET /api/health` — Server health check
- `POST /api/auth/login`, `POST /api/staff/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/dashboard/student`, `/warden`, `/admin`
- `GET/PATCH /api/complaints/*`, `POST /api/complaints/:id/assign`, `PATCH /api/complaints/:id/status`
- `GET/POST/PATCH /api/staff/*` — Staff tasks, progress updates, resolution submissions, workload & profile
- `GET/POST/PATCH /api/rooms/*`, `/api/room-change-requests/*`, `/api/allocations/*`
- `GET/POST/PATCH /api/visitors/*`
- `GET/POST/PATCH /api/mess-menu`, `/api/mess/*`
- `GET/POST/PATCH /api/leave-requests/*`
- `GET/POST/PATCH/DELETE /api/announcements/*`
- `GET /api/users`, `PATCH /api/users/:id/status`

---

## Demo & Architecture Notes

- **In-Memory Persistence**: Data lives in the Node.js process memory (`backend/src/data/store.ts`). Restarting the backend resets all records to the clean hackathon seed state.
- **Deterministic AI Assistant**: Uses an intent-and-entity engine with confirmation prompts rather than external LLM APIs, ensuring reliable, zero-latency offline demos.
