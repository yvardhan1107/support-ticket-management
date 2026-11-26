# Support Ticket Management System

A full-stack Mini Helpdesk application built with the MERN stack. Users can raise support tickets, track status updates, and communicate with support administrators, while admins can filter, prioritize, respond to, and resolve tickets through a dedicated management dashboard.

All core ticket actions are wired to an in-process event-driven workflow (`Node.js EventEmitter`) that records an immutable activity log and dispatches in-app notifications.

---

## Core Capabilities

### User Portal
- Account registration and login with JWT authentication
- Create support tickets with category and priority
- Search, filter (status, priority), and paginate personal tickets
- Edit or soft-delete tickets while they are in `open` status
- Ticket detail view with chronological comment thread and activity timeline
- In-app notifications with unread badge and mark-as-read controls

### Admin Portal
- Role-protected admin workspace (seeded separately, never exposed via public signup)
- Dashboard with aggregated ticket counts, status distribution chart, and 7-day created vs. resolved activity chart
- Filterable and searchable table of all user tickets
- Inline status (`open`, `in_progress`, `waiting_for_user`, `resolved`, `closed`) and priority (`low`, `medium`, `high`, `urgent`) updates
- Direct ticket responses and customer detail view

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts, React Hot Toast, date-fns |
| **Backend** | Node.js, Express.js (ESM), Mongoose, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser` |
| **Security** | Helmet, CORS (credentials enabled), Express Rate Limit, Morgan |
| **Database** | MongoDB (MongoDB Atlas) |
| **Testing** | Jest, Supertest, `mongodb-memory-server` |

---

## Architecture & Folder Structure

The backend follows a **modular monolithic** structure with clear separation between HTTP handling, validation, business logic, data models, and event listeners:

```text
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB connection
│   │   ├── controllers/     # Request parsing and standardized responses
│   │   ├── events/          # EventEmitter instance, event constants, and listeners
│   │   ├── middlewares/     # JWT auth, RBAC role guard, Zod validator, error handler
│   │   ├── models/          # Mongoose schemas & compound indexes
│   │   ├── routes/          # Express v5 route definitions (/api/v1/*)
│   │   ├── scripts/         # Admin seed script
│   │   ├── services/        # Business logic, ownership checks, aggregations
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler
│   │   ├── validations/     # Zod request & query schemas
│   │   ├── app.js
│   │   └── server.js
│   └── tests/               # Jest + Supertest integration suite
├── frontend/
│   ├── src/
│   │   ├── components/      # Shared UI components (badges, stat cards)
│   │   ├── context/         # AuthContext
│   │   ├── layouts/         # Responsive sidebar & topbar layout
│   │   ├── pages/           # Auth, User, Admin, and Notification views
│   │   ├── routes/          # ProtectedRoute and AdminRoute guards
│   │   ├── services/        # Axios API client and resource modules
│   │   └── utils/           # Status/priority display mappings
│   └── vercel.json          # SPA rewrite rules
└── docs/
    ├── database-design.md
    └── postman_collection.json
```

---

## Database Design

Five MongoDB collections are used:
1. **`users`** — Stores user credentials (`bcryptjs`-hashed password) and role (`user` | `admin`).
2. **`tickets`** — Stores ticket metadata, `ticketCode`, `status`, `priority`, `createdBy`, `resolvedAt`, and `isDeleted`. Indexed on `{ createdBy: 1, createdAt: -1 }` and `{ status: 1, priority: 1, createdAt: -1 }`.
3. **`comments`** — Ticket conversation messages linked to `ticketId` and `userId`. Indexed on `{ ticketId: 1, createdAt: 1 }`.
4. **`activities`** — Immutable audit trail of ticket lifecycle events (`oldValue` / `newValue` snapshots). Indexed on `{ ticketId: 1, createdAt: -1 }`.
5. **`notifications`** — User/admin notifications linked to `recipient` and `ticketId`. Indexed on `{ recipient: 1, isRead: 1 }`.

Full schema details and indexing rationale are documented in [docs/database-design.md](docs/database-design.md).

---

## Event-Driven Workflow

Instead of coupling audit logging and notification logic inside controllers or services, ticket services emit domain events handled asynchronously by listeners in `backend/src/events/ticket.listeners.js`:

| Event | Activity Log Recorded | Notification Sent To |
| --- | --- | --- |
| `ticket.created` | Ticket creation | All admins |
| `ticket.updated` | Changed fields (`oldValue` → `newValue`) | All admins |
| `ticket.status_changed` | Old & new status | Ticket owner *(skipped when `resolved` to avoid duplicate)* |
| `ticket.priority_changed` | Old & new priority | Ticket owner |
| `ticket.comment_added` | Comment author role | Other participant (admins or ticket owner) |
| `ticket.resolved` | Resolution timestamped | Ticket owner |
| `ticket.deleted` | Soft deletion recorded | — |

---

## API Reference

Base URL: `/api/v1` (Health check at `GET /api/health`)

| Group | Method & Path | Access | Description |
| --- | --- | --- | --- |
| **Auth** | `POST /auth/register` | Public | Register a standard user |
| | `POST /auth/login` | Public | Authenticate and receive JWT |
| | `POST /auth/logout` | Authenticated | Clear auth cookie |
| | `GET /auth/me` | Authenticated | Fetch current user profile |
| **Tickets** | `POST /tickets` | User / Auth | Create a new ticket |
| | `GET /tickets` | User / Auth | List own tickets (search, filter, paginate) |
| | `GET /tickets/:id` | Owner / Admin | Get single ticket details |
| | `PATCH /tickets/:id` | Owner | Update ticket (only while `open`) |
| | `DELETE /tickets/:id` | Owner | Soft-delete ticket (only while `open`) |
| | `GET /tickets/:id/activity` | Owner / Admin | Get ticket activity timeline |
| **Comments** | `POST /tickets/:id/comments` | Owner / Admin | Add a comment |
| | `GET /tickets/:id/comments` | Owner / Admin | List ticket comments |
| **Admin** | `GET /admin/dashboard/stats` | Admin | Aggregated counts & 7-day trend |
| | `GET /admin/tickets` | Admin | List all tickets (search, filter, paginate) |
| | `GET /admin/tickets/:id` | Admin | View any ticket |
| | `PATCH /admin/tickets/:id/status` | Admin | Update status (sets `resolvedAt` on resolve) |
| | `PATCH /admin/tickets/:id/priority` | Admin | Update priority |
| **Notifications** | `GET /notifications` | Authenticated | List notifications & unread count |
| | `PATCH /notifications/:id/read` | Authenticated | Mark one notification as read |
| | `PATCH /notifications/read-all` | Authenticated | Mark all notifications as read |

A ready-to-import Postman collection is available at [docs/postman_collection.json](docs/postman_collection.json).

---

## Local Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB connection string and JWT secret:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/support_tickets?retryWrites=true&w=majority
JWT_SECRET=your_long_random_hex_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
ADMIN_EMAIL=admin@helpdesk.com
ADMIN_PASSWORD=Admin@123456
ADMIN_NAME=Support Admin
```

Seed the admin account and start the dev server:
```bash
npm run seed:admin
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`

---

## Testing

The backend includes a Jest + Supertest integration test suite (`backend/tests/api.test.js`) running against `mongodb-memory-server` so it executes cleanly without touching a live database.

```bash
cd backend
npm test
```

Covered scenarios:
- Public signup role-escalation rejection (`role: "admin"` blocked)
- Duplicate email rejection (`409`) and expired/missing JWT handling (`401`)
- Cross-user ticket ownership enforcement (`403`)
- Open-ticket-only edit/soft-delete rules (`400` on resolved tickets)
- Admin RBAC enforcement (`403` for normal users)
- Event-driven activity logging and non-duplicate resolution notifications
- Admin dashboard aggregation accuracy and notification read states

---

## Key Implementation Decisions

- **Ownership Verification Beyond Roles:** Every user-scoped ticket, comment, and activity query checks both `req.user.role` and `ticket.createdBy` to prevent horizontal privilege escalation (IDOR).
- **Soft Deletion:** Deleting an open ticket sets `isDeleted: true` rather than removing the document, preserving historical `Activity` logs.
- **Strict Registration Schema:** Zod `.strict()` combined with explicit `role: "user"` assignment in `auth.service.js` ensures admin accounts can only be provisioned via `npm run seed:admin`.
- **Dual Cookie + Bearer Auth:** Auth endpoints set an `httpOnly` cookie and also return the JWT in the JSON response, allowing the React client to attach `Authorization: Bearer <token>` seamlessly across separate frontend/backend origins (Vercel + Render).
- **In-Process `EventEmitter` Trade-off:** `EventEmitter` keeps event producers decoupled from logging/notification listeners without extra infrastructure. For multi-instance horizontal scaling with guaranteed delivery, this layer can be swapped for a transactional outbox + durable queue (e.g., BullMQ/Redis or RabbitMQ).

---

## Deployment Notes

- **Backend (Render):** Create a Web Service with root directory `backend`, build command `npm ci`, start command `npm start`. Set all environment variables from `backend/.env.example`, set `NODE_ENV=production`, and set `CLIENT_URL` to your deployed Vercel URL.
- **Frontend (Vercel):** Import the repository with root directory `frontend`, framework `Vite`, and set `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1`. SPA routing is handled by `frontend/vercel.json`.
