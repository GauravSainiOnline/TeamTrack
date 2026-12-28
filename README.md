# TeamTrack — Student Team Project Tracker

A fullstack **MERN** project management app built specifically for college team projects. It combines a simple Kanban board with features that matter during group evaluations: **per-member contribution stats**, **blocked/overdue task flags**, **activity history**, and a **read-only professor share link**.

## Features
- **Auth:** Register, login, logout, and session persistence using `bcryptjs` + JWT (`httpOnly` cookie or `Authorization: Bearer` header).
- **Projects & Team Management:** Create, view, edit, and delete projects. Project owners can add registered teammates by email and remove members.
- **Kanban Board:** Four columns (`To Do`, `In Progress`, `Review`, `Done`) with drag-and-drop status persistence, priority tags, overdue highlights, and assignee/priority/blocked filters.
- **Task Drawer & Comments:** Edit task details, toggle blocked status with a reason, delete tasks (owner or creator), and post task comments.
- **Contribution Dashboard:** Completion progress bar, risk counts (`Total`, `Completed`, `Overdue`, `Blocked`), and per-member breakdown (`Assigned`, `Completed`, `Overdue`, `Blocked`, `Actions`).
- **Activity Log:** Automatically records project creation, member changes, task moves, blocker toggles, and comments.
- **Professor Share Link:** Owners can enable, copy, disable, or regenerate a public read-only report link (`/share/:token`) that requires no login.

## Tech Stack
- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS v4, React Router, Lucide Icons
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs, dotenv, cors, cookie-parser, morgan
- **Database:** MongoDB Atlas

## Folder Structure
```text
ProjectManagment/
├── client/          # Vite + React + Tailwind frontend
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── api.js
│       └── App.jsx
├── server/          # Express + Mongoose backend
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── utils/
│       ├── app.js
│       ├── seed.js
│       └── server.js
└── PROJECT_SPEC.md
```

## Local Setup

### 1. Prerequisites
- Node.js 18+ (developed on Node 24)
- A free MongoDB Atlas cluster connection string

### 2. Backend Setup
```powershell
npm --prefix server install
Copy-Item server\.env.example server\.env
```
Edit `server/.env` and set your own `MONGODB_URI` and `JWT_SECRET` (at least 16 characters).

Start the API:
```powershell
npm --prefix server run dev
```
Runs at `http://localhost:5000` (health check: `GET /api/health`).

### 3. Frontend Setup
```powershell
npm --prefix client install
npm --prefix client run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5000`.

### 4. Optional Demo Data
Populate a sample student project (`Smart Attendance System (Demo)`) with 3 teammates, 6 tasks, a blocked/overdue task, comment, activity feed, and an active share link:
```powershell
npm --prefix server run seed
```
Demo credentials (password for all: `password123`):
- `aarav@demo.edu` (Owner)
- `priya@demo.edu` (Member)
- `rohan@demo.edu` (Member)

## Main API Routes
| Group | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Projects | `GET /api/projects`, `POST /api/projects`, `GET/PATCH/DELETE /api/projects/:projectId` |
| Members | `POST /api/projects/:projectId/members`, `DELETE /api/projects/:projectId/members/:userId` |
| Tasks | `GET/POST /api/projects/:projectId/tasks`, `PATCH/DELETE /api/projects/:projectId/tasks/:taskId`, `PATCH /api/projects/:projectId/tasks/:taskId/move` |
| Comments | `GET/POST /api/projects/:projectId/tasks/:taskId/comments` |
| Activity | `GET /api/projects/:projectId/activity` |
| Analytics | `GET /api/projects/:projectId/analytics` |
| Share | `PATCH /api/projects/:projectId/share`, `GET /api/share/:token` (public) |
