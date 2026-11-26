# Database Design — Support Ticket Management System

The application uses **MongoDB** with **Mongoose** ODM and consists of **five collections**: three core collections (`users`, `tickets`, `comments`) and two event-driven collections (`activities`, `notifications`).

## 1. Collections & Schemas

### 1.1 `users`
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `name` | String | Required, 2–80 chars | Display name |
| `email` | String | Required, unique, lowercase | Login identifier |
| `password` | String | Required, `select: false` | Hashed with `bcryptjs` |
| `role` | String | `["user", "admin"]`, default `"user"` | Public registration always forces `"user"` |
| `createdAt`, `updatedAt` | Date | Auto-managed | Mongoose timestamps |

### 1.2 `tickets`
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `ticketCode` | String | Unique, indexed | Auto-generated (e.g. `TK-12345678`) |
| `title` | String | Required, 5–150 chars | Ticket subject |
| `description` | String | Required, 10–5000 chars | Detailed issue description |
| `category` | String | `technical`, `billing`, `account`, `general`, `other` | Ticket category |
| `priority` | String | `low`, `medium`, `high`, `urgent` | Default `medium` |
| `status` | String | `open`, `in_progress`, `waiting_for_user`, `resolved`, `closed` | Default `open` |
| `createdBy` | ObjectId | Ref `User`, required | Ticket owner |
| `resolvedAt` | Date | Nullable | Set when status becomes `resolved` |
| `isDeleted` | Boolean | Default `false` | Soft-deletion flag for audit retention |
| `createdAt`, `updatedAt` | Date | Auto-managed | Mongoose timestamps |

**Indexes:**
- `{ createdBy: 1, createdAt: -1 }` — Fast "My Tickets" pagination
- `{ status: 1, priority: 1, createdAt: -1 }` — Fast Admin filtering & sorting

### 1.3 `comments`
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `ticketId` | ObjectId | Ref `Ticket`, required | Parent ticket |
| `userId` | ObjectId | Ref `User`, required | Author (user or admin) |
| `message` | String | Required, 1–2000 chars | Comment body |
| `createdAt`, `updatedAt` | Date | Auto-managed | Mongoose timestamps |

**Index:** `{ ticketId: 1, createdAt: 1 }` — Chronological conversation loading

### 1.4 `activities` (Activity Logs)
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `ticketId` | ObjectId | Ref `Ticket`, required | Associated ticket |
| `performedBy` | ObjectId | Ref `User`, required | Actor |
| `eventType` | String | `TICKET_CREATED`, `TICKET_UPDATED`, `STATUS_CHANGED`, `PRIORITY_CHANGED`, `COMMENT_ADDED`, `TICKET_RESOLVED`, `TICKET_DELETED` | Emitted event type |
| `message` | String | Required | Human-readable summary |
| `oldValue` | Mixed | Nullable | Previous value (on updates) |
| `newValue` | Mixed | Nullable | New value (on updates) |
| `createdAt` | Date | Auto-managed | Immutable audit timestamp |

**Index:** `{ ticketId: 1, createdAt: -1 }` — Reverse-chronological audit timeline

### 1.5 `notifications`
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `recipient` | ObjectId | Ref `User`, required | Target user or admin |
| `ticketId` | ObjectId | Ref `Ticket`, required | Related ticket |
| `message` | String | Required | Notification text |
| `type` | String | Required | Event type |
| `isRead` | Boolean | Default `false` | Read status |
| `createdAt` | Date | Auto-managed | Timestamp |

**Index:** `{ recipient: 1, isRead: 1 }` — Fast unread badge count & notification list
