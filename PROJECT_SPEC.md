# TeamTrack — Student Team Project Tracker (MVP Spec)

> Working name: **TeamTrack** (easy to rename later).  
> Stack: **MERN** — MongoDB Atlas, Express.js, React (Vite, JavaScript), Tailwind CSS, Node.js.  
> Timeline: **4 Days** (strict scope freeze).

## 1. Problem Statement
Student teams typically coordinate projects across WhatsApp, Google Docs, and spreadsheets. That creates three concrete failures:
1. Unclear task ownership and last-minute pile-ups before deadlines.
2. No visibility into blocked work or at-risk deadlines until it is too late.
3. Evaluators/professors cannot verify individual contributions beyond the final demo.

## 2. Target Differentiation (vs. generic Kanban clones)
1. **Per-Member Contribution Breakdown** — auto-computed from actual tasks and activity logs (assigned, completed, overdue, blocked, actions taken).
2. **Blocker & Deadline Risk Flags** — explicit `isBlocked` + `blockedReason` and automatic `overdue` / `due_soon` (<48h) indicators.
3. **Read-Only Professor Share Link** — revocable public token URL (`/share/:token`) showing project progress, risks, and contribution summary without requiring evaluator login.
4. **Automatic Activity / Audit Trail** — every key state change (create, move, reassign, block, comment) appends an `ActivityLog` record.

## 3. Strict MVP Scope

### In Scope (Must Ship)
- Auth: Register, Login, Logout, `GET /api/auth/me` (bcrypt + JWT in `httpOnly` cookie with Bearer fallback note if needed for cross-site prod).
- Projects: Create, list user's projects, view details, edit, delete (owner only), add/remove members by email (owner only).
- Tasks: Create, edit, delete, move across 4 statuses (`todo`, `in_progress`, `review`, `done`), drag-and-drop persistent ordering (`position`), priority (`low`, `medium`, `high`), assignee, due date, blocker flag + reason, basic filters.
- Comments & Activity: Task comments + auto-generated project/task activity timeline.
- Contribution & Risk View: Server-aggregated metrics per member + overdue/blocked/due-soon summary.
- Public Share Link: Toggle/regenerate read-only `shareToken` (owner only) + public `/share/:token` page.
- Demo Readiness: Seed script with realistic student project data + API boundary verification + README.

### Out of Scope (Non-Negotiable Cut List for 4 Days)
- WebSockets / live multiplayer cursors
- File/image uploads (S3/Cloudinary)
- Email verification, password reset, or OAuth
- Gantt charts, time tracking, nested subtasks, or chat
- Billing, org tiers, or multi-workspace switching
- Full end-to-end Cypress/Playwright suites (keep to focused API smoke + auth-boundary tests)

## 4. MongoDB Data Model (Mongoose)

### `User`
- `name`: String (required, trimmed)
- `email`: String (required, unique, lowercase, trimmed)
- `passwordHash`: String (required, select: false)
- `createdAt`, `updatedAt`

### `Project`
- `title`: String (required, trimmed)
- `courseCode`: String (default `""`)
- `description`: String (default `""`)
- `dueDate`: Date (nullable)
- `ownerId`: ObjectId → `User` (required)
- `members`: `[{ userId: ObjectId → User, role: 'owner' | 'member', joinedAt: Date }]`
- `shareToken`: String (unique, sparse)
- `shareEnabled`: Boolean (default `false`)
- `createdAt`, `updatedAt`
- Indexes: `{ 'members.userId': 1 }`, `{ shareToken: 1 }` (sparse unique)

### `Task`
- `projectId`: ObjectId → `Project` (required)
- `title`: String (required, trimmed)
- `description`: String (default `""`)
- `status`: `'todo' | 'in_progress' | 'review' | 'done'` (default `'todo'`)
- `priority`: `'low' | 'medium' | 'high'` (default `'medium'`)
- `position`: Number (required, default `1000` increments)
- `assigneeId`: ObjectId → `User` (nullable)
- `createdBy`: ObjectId → `User` (required)
- `dueDate`: Date (nullable)
- `isBlocked`: Boolean (default `false`)
- `blockedReason`: String (default `""`)
- `completedAt`: Date (nullable — set when moved to `done`, cleared otherwise)
- `createdAt`, `updatedAt`
- Index: `{ projectId: 1, status: 1, position: 1 }`

### `Comment`
- `projectId`: ObjectId → `Project` (required)
- `taskId`: ObjectId → `Task` (required)
- `authorId`: ObjectId → `User` (required)
- `body`: String (required, trimmed, max 2000)
- `createdAt`, `updatedAt`
- Index: `{ taskId: 1, createdAt: 1 }`

### `ActivityLog`
- `projectId`: ObjectId → `Project` (required)
- `taskId`: ObjectId → `Task` (nullable)
- `actorId`: ObjectId → `User` (required)
- `action`: Enum (`project_created`, `member_added`, `member_removed`, `task_created`, `task_updated`, `task_moved`, `task_deleted`, `task_blocked`, `task_unblocked`, `comment_added`, `share_updated`)
- `summary`: String (required)
- `meta`: Mixed (default `{}`)
- `createdAt`
- Index: `{ projectId: 1, createdAt: -1 }`

## 5. Authorization Rules (Security Boundaries)
- **Public:** `/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/share/:token`
- **Authenticated user:** `/api/auth/me`, `/api/projects` (list/create only own member projects)
- **Project member (`owner` or `member`):** read project, tasks, comments, activity, analytics; create/update/move/comment on tasks (assignee must be a project member)
- **Project owner only:** edit/delete project, add/remove members (cannot remove owner), toggle/regenerate `shareToken`, delete any task (or task creator can delete their own)
- **No silent IDOR:** Every `:projectId` / `:taskId` route verifies project membership server-side and returns `403` / `404` appropriately.

## 6. API Contract Overview

| Group | Method & Path | Access |
|---|---|---|
| Health | `GET /api/health` | Public |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Public / Auth |
| Projects | `GET /api/projects`, `POST /api/projects` | Auth |
| Project Detail | `GET /api/projects/:projectId`, `PATCH /api/projects/:projectId`, `DELETE /api/projects/:projectId` | Member / Owner |
| Members | `POST /api/projects/:projectId/members`, `DELETE /api/projects/:projectId/members/:userId` | Owner |
| Tasks | `GET /api/projects/:projectId/tasks`, `POST /api/projects/:projectId/tasks` | Member |
| Task Item | `PATCH /api/projects/:projectId/tasks/:taskId`, `PATCH /api/projects/:projectId/tasks/:taskId/move`, `DELETE /api/projects/:projectId/tasks/:taskId` | Member / Owner |
| Comments | `GET /api/projects/:projectId/tasks/:taskId/comments`, `POST /api/projects/:projectId/tasks/:taskId/comments` | Member |
| Activity | `GET /api/projects/:projectId/activity` | Member |
| Analytics | `GET /api/projects/:projectId/analytics` | Member |
| Share Settings | `PATCH /api/projects/:projectId/share` | Owner |
| Public Share | `GET /api/share/:token` | Public (if enabled) |

## 7. 4-Day Execution Schedule
- **Day 1:** Spec + Git init + Express backend foundation + MongoDB Atlas connection + Auth & Project RBAC APIs.
- **Day 2:** Task CRUD/ordering/blockers + Comments + ActivityLog + Analytics + Share Token API + quick API verification.
- **Day 3:** Vite + React + Tailwind scaffold + Auth UI + Projects Dashboard + Kanban Board (DnD + filters) + Task Detail Drawer.
- **Day 4:** Contribution Dashboard + Public `/share/:token` page + Seed script + Auth-boundary test script + Deployment + README/viva prep.

## 8. Repository Structure
```text
ProjectManagment/
├── client/          # Vite + React + JS + Tailwind CSS
├── server/          # Express + Mongoose + Zod
├── docs/            # Specs / architecture notes
├── PROJECT_SPEC.md
├── .gitignore
└── README.md
```

## 9. Incremental Commit Plan (Real Step-by-Step History)
1. `docs: add MVP spec, data model, and 4-day roadmap`
2. `chore(server): bootstrap express app and mongodb atlas config`
3. `feat(auth): add user model, jwt auth routes, and middleware`
4. `feat(projects): add project crud, member management, and rbac`
5. `feat(tasks): add task crud, status ordering, blockers, and activity log`
6. `feat(analytics): add contribution metrics and public share link api`
7. `chore(client): scaffold vite react tailwind app and api helper`
8. `feat(client-auth): add auth context, login, register, and protected routes`
9. `feat(client-dashboard): add projects overview and create project modal`
10. `feat(client-board): add kanban board with drag-and-drop and filters`
11. `feat(client-drawer): add task detail drawer, comments, and activity feed`
12. `feat(client-share): add contribution stats and read-only professor view`
13. `test: add demo seed script and api boundary checks`
14. `docs: add readme, setup guide, and viva notes`
